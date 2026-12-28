import { assign } from './assignment.ts'
import { isReservedCommand, type Group } from './ownership.ts'
import { createHash } from 'node:crypto'
import { buildSingleFileEnglishDiff, extractChannelDiffSections } from '../localized-docs/core/pr-body.ts'
import { sdkNames } from './sdk-manuals.ts'
import type { Evidence, SourceResult } from './additional.ts'
import type { GuideOutput, GuideScan, GuideSource } from './types.ts'

const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0
const digest = (text: string) => createHash('sha256').update(text).digest('hex')

function section(text: string) {
  const lines = text.split('\n')
  return { text: lines.slice(0, 60).join('\n'), omitted: Math.max(0, lines.length - 60) }
}

function compareView(output: GuideOutput | Evidence) {
  const view = 'manual' in output
    ? { product: output.manual === 'guides' ? 'SaaS' : 'BYOC', path: output.path }
    : { product: output.product, language: output.language, path: output.path, operation: output.operation }
  if (output.status !== 'verified') return { ...view, status: output.status, reason: output.reason }
  const { current, next } = output
  const hashes = { currentSha256: digest(current), nextSha256: digest(next) }
  const diff = buildSingleFileEnglishDiff(current, next, output.path ?? 'comparison')
  if (!diff) return { ...view, ...hashes, status: 'unchanged' as const }
  const change = !current ? 'added' : !next ? 'removed' : 'modified'
  const sections = change !== 'modified' ? [] : extractChannelDiffSections(current, next).map(s => ({
    label: s.label, current: section(s.currentMarkdown), next: section(s.nextMarkdown),
  }))
  return { ...view, ...hashes, status: 'changed' as const, change, diff, sections }
}

function additionalSource({ source, scanned, issues, candidates }: SourceResult) {
  const items = [...candidates].sort((a, b) => compare(a.id, b.id)).map(({ views, ...candidate }) => ({
    ...candidate, views: views.map(compareView),
  }))
  const comparable = items.filter(item => item.views.length &&
    item.views.every(v => v.status === 'changed' || v.status === 'unchanged')).length
  const unchanged = items.filter(item => item.views.length && item.views.every(v => v.status === 'unchanged')).length
  return { source, scanned, comparable, changed: comparable - unchanged, unchanged, incomplete: items.length - comparable,
    candidates: items, issues }
}

export function buildInventory(master: string, dev: string, scan: GuideScan,
  read: (source: GuideSource) => GuideOutput[], additional: SourceResult[] = [],
  plans: () => Group[] = () => []) {
  const targets = [...scan.sources].sort((a, b) => compare(a.page, b.page)).map(source => {
    const id = 'en/cloud/' + source.page
    const features = [...new Set(source.bindings.flatMap(b => b.feature ? [b.feature] : []))].sort()
    const views = read(source).sort((a, b) => compare(a.manual, b.manual)).map(compareView)
    const { page, file, sourceSha256, revision, channel, bindings } = source
    return { id, site: 'en', source: 'cloud-guide', page, file, sourceSha256, revision, channel, bindings, features, views }
  })
  const issues = [...scan.issues].sort((a, b) => compare(a.file, b.file) || compare(a.reason, b.reason))
  const sources = additional.map(additionalSource)
  const rest = sources.find(s => s.source === 'REST')?.candidates ?? []
  let plan
  try {
    plan = assign(targets, rest, plans())
  } catch (error) {
    // Preserve independently verified evidence but never publish an incomplete plan.
    const reason = error instanceof Error && /^(config|releases)\//.test(error.message)
      ? error.message : '无法核实归属配置或依赖，请检查固定提交中的分组文件'
    issues.push({ file: 'config/promotion/groups', reason })
    plan = assign(targets, rest, [])
  }
  const { features, unassigned, unassignedRest, releaseUnits } = plan
  const active = new Set(features.map(f => f.id))
  // Preserve old native attribution for the inventory until dev catches up.
  // Do not attach a new owner, planned version or release unit to it.
  for (const row of targets) {
    for (const binding of row.bindings) {
      if (!binding.revision || !binding.feature || active.has(binding.feature) || isReservedCommand(binding.feature)) continue
      const feature = features.find(f => f.id === binding.feature)
      if (!feature) features.push({ id: binding.feature, plannedVersion: null, targets: [row.id] })
      else if (!feature.targets.includes(row.id)) feature.targets.push(row.id)
    }
  }
  for (const row of targets) row.features = features.filter(f => f.targets.includes(row.id)).map(f => f.id)
  return {
    schemaVersion: 1, master, dev, sources,
    coverage: {
      englishCloudGuides: { pagesScanned: scan.pagesScanned, targets: targets.length, issues: issues.length },
      unsupported: ['REST', '共享指南', '中文指南', 'CLI', 'Terraform', 'Cloud SDK', ...sdkNames]
        .filter(name => !sources.some(row => row.source === name)),
    },
    features, unassigned, unassignedRest, releaseUnits, targets, issues,
  }
}

type Inventory = ReturnType<typeof buildInventory>
type View = Inventory['targets'][number]['views'][number]

const escapeHtml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const blob = (sha: string, path: string, line?: number) =>
  'https://github.com/zilliztech/zdoc/blob/' + sha + '/' + path.split('/').map(encodeURIComponent).join('/') +
  (line ? '#L' + line : '')

function describe(view: View) {
  if (view.status === 'changed') {
    if (view.change === 'added') return '新增'
    if (view.change === 'removed') return '删除'
    return '修改'
  }
  if (view.status === 'unchanged') return '无可见变化'
  return view.status === 'waiting-sync' ? '等待同步' : '待核实'
}

function renderView(view: View, dev: string) {
  const product = inline([view.product, view.language, view.operation].filter(Boolean).join(' · '))
  const link = view.path ? '[' + product + ' 输出](' + blob(dev, view.path) + ')' : product
  if (view.status !== 'changed') {
    const reason = view.status === 'unchanged' ? '' : ' · <code>' + escapeHtml(view.reason) + '</code>'
    return [link + ' · ' + describe(view) + reason, '']
  }
  const { diff } = view
  // The report is local. Never interpret MDX, raw HTML or nested fences as report markup.
  const runs: string[] = diff.unifiedDiff.match(/`+/g) ?? []
  const fence = '`'.repeat(runs.reduce((size, run) => Math.max(size, run.length + 1), 3))
  const title = product + ' · ' + describe(view) + '（+' + diff.addedLines + ' / -' + diff.removedLines + '）'
  const lines = [
    diff.totalLines <= 30 ? '<details open>' : '<details>',
    '<summary>' + title + '</summary>', '', link, '',
    fence + 'diff', diff.unifiedDiff, fence, '',
  ]
  if (diff.omittedLines) lines.push('已省略 ' + diff.omittedLines + ' 行，完整内容见上方输出。', '')
  for (const part of view.sections) {
    lines.push('<details><summary>' + escapeHtml(part.label) + '</summary>', '')
    for (const [label, body] of [['当前版', part.current], ['预览版', part.next]] as const) {
      lines.push('**' + label + '**', '', '<pre>' + escapeHtml(body.text || '（此小节无内容）') + '</pre>', '')
      if (body.omitted) lines.push('已省略 ' + body.omitted + ' 行，完整内容见上方输出。', '')
    }
    lines.push('</details>', '')
  }
  return [...lines, '</details>', '']
}

export function renderMarkdown(report: Inventory) {
  const { master, dev, targets, coverage, features, unassigned, issues } = report
  const lines = [
    '# Cloud 文档发布清单', '',
    '本地核对 · 当前版与预览版 · 包含预览正文，请勿直接贴到公开评论。', '',
    '英文 Cloud 指南扫描 ' + coverage.englishCloudGuides.pagesScanned + ' 页，列出 ' + targets.length + ' 个目标，' +
      unassigned.length + ' 页含未归组内容。', '',
    '共 ' + features.length + ' 个特性，' + report.releaseUnits.length + ' 个发布单元，' +
      report.unassignedRest.length + ' 个 REST 开关未归组。', '',
    ...(coverage.unsupported.length ? ['尚未接入 · ' + coverage.unsupported.join('、'), ''] : []),
    '<details><summary>输入提交</summary>', '', '- master `' + master + '`', '- dev `' + dev + '`', '', '</details>', '',
  ]
  if (report.sources.length) {
    lines.push('| 其他来源 | 扫描数 | 候选 | 可比较 | 有变化 | 无变化 | 待核对 | 来源问题 |',
      '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
    for (const source of report.sources) {
      const count = source.issues.length && !source.scanned ? '待核实' : String(source.candidates.length)
      lines.push('| ' + [source.source, source.scanned, count, source.comparable, source.changed, source.unchanged,
        source.incomplete, source.issues.length].join(' | ') + ' |')
    }
    lines.push('')
  }
  if (issues.length) {
    lines.push('## 待核实的来源', '')
    for (const issue of issues) lines.push('- <code>' + escapeHtml(issue.file + ' · ' + issue.reason) + '</code>')
    lines.push('')
  }
  const byId = new Map(targets.map(row => [row.id, row]))
  const rest = report.sources.find(s => s.source === 'REST')?.candidates ?? []
  const api = new Map(rest.map(row => [row.id, row]))
  function summary(label: string, ids: string[]) {
    lines.push('## ' + label, '', '| 页面 | 产品与变化 |', '| --- | --- |')
    for (const id of ids) {
      const endpoint = api.get(id)
      if (endpoint) {
        const url = blob(endpoint.revision ?? master, endpoint.file)
        lines.push('| [' + inline(endpoint.label) + '](' + url + ') | ' +
          endpoint.views.map(v => v.language + ' ' + describe(v)).join('、') + ' |')
        continue
      }
      const row = byId.get(id)!
      const states = row.views.map(v => v.product + ' ' + describe(v))
      lines.push('| [' + row.page + '](#' + row.page + ') | ' + states.join('、') + ' |')
    }
    lines.push('')
  }
  for (const unit of report.releaseUnits) {
    const binding = unit.targets.flatMap(id => byId.get(id)?.bindings ?? []).find(b => b.feature === unit.feature)
    const revision = unit.file.startsWith('releases/') ? binding?.revision ?? master : master
    const link = '[' + unit.feature + '](' + blob(revision, unit.file) + ')'
    const label = [link, inline(unit.plannedVersion ?? '未排期'),
      unit.targets.length > 1 ? unit.switches.length === 1 ? '共用开关' : '联动发布' : '',
      unit.owners.join('、')].filter(Boolean).join(' · ')
    summary(label, unit.targets)
    const dependencies = [
      ['依赖特性', unit.featureDependencies],
      ['依赖单元', unit.dependsOn],
      ['上层开关尚未归组', unit.unresolvedSwitches],
    ] as const
    for (const [name, ids] of dependencies) {
      if (ids.length) lines.push(name + ' · ' + ids.map(inline).join('、'), '')
    }
  }
  if (report.unassignedRest.length) summary('未归组 · REST', report.unassignedRest)
  if (unassigned.length) summary('未归组', unassigned)
  for (const row of targets) {
    lines.push('### ' + row.page, '')
    const links = row.bindings.map(b => '[' + b.kind + (b.feature ? ' ' + b.feature : '') + '](' +
      blob(b.revision ?? master, b.file, b.line) + ')')
    lines.push(['[源文件](' + blob(row.revision ?? master, row.file) + ')', ...links].join(' · '), '')
    for (const view of row.views) lines.push(...renderView(view, dev))
  }
  for (const source of report.sources) lines.push(...renderSource(source, master, dev))
  return lines.join('\n')
}

// Source labels and binding details may contain raw markup, links or line breaks.
function inline(text: string) {
  return escapeHtml(text.replace(/[\r\n]/g, ' ')).replace(/[\x60\[\]*_|\\]/g, c => '&#' + c.charCodeAt(0) + ';')
}

function renderSource(source: Inventory['sources'][number], master: string, dev: string) {
  const lines = ['## ' + inline(source.source) + (source.source === 'REST' ? ' · 逐项核对' : ' · 未归组'), '']
  for (const issue of source.issues) lines.push('- <code>' + inline(issue.file + ' · ' + issue.reason) + '</code>')
  if (source.issues.length) lines.push('')
  if (!source.candidates.length && !source.issues.length) lines.push('暂无待提升内容。', '')
  if (source.source === 'REST' && source.candidates.length) {
    lines.push('下载范围按 dev 的 OpenAPI 片段在本地重建，未验证线上文件。', '')
  }
  const same = source.candidates.filter(row => row.views.length && row.views.every(v => v.status === 'unchanged'))
  const unchanged = new Set(same)
  for (const row of source.candidates) {
    if (unchanged.has(row)) continue
    const states = [...new Set(row.views.map(describe))]
    lines.push('<details><summary>' + inline(row.label) + ' · ' + (states.join('、') || '待核实') + '</summary>', '',
      '[源文件](' + blob(row.revision ?? master, row.file) + ')', '')
    for (const detail of row.evidence) lines.push('- <code>' + inline(detail) + '</code>')
    lines.push('')
    if (row.rest) {
      lines.push('| 接口 | 定义位置 | 适用语言 |', '| --- | --- | --- |')
      for (const use of row.rest.uses) {
        const location = use.location.length ? use.location.join(' → ') : '整个接口'
        lines.push('| ' + inline(use.method.toUpperCase() + ' ' + use.path) + ' | ' +
          inline(location) + ' | ' + use.languages.join('、') + ' |')
      }
      lines.push('')
    }
    if (row.downloads?.length) {
      const status = { absent: '未包含', present: '包含', 'waiting-sync': '等待同步', unverified: '待核实' }
      lines.push('| 接口 | 当前版下载 · 本地重建 | 定义 |', '| --- | --- | --- |')
      for (const item of row.downloads) {
        lines.push('| ' + inline(item.operation) + ' | ' + inline(item.asset) + ' | ' + status[item.status] + ' |')
      }
      lines.push('')
    }
    for (const view of row.views) lines.push(...renderView(view, dev))
    lines.push('</details>', '')
  }
  if (same.length) {
    lines.push('<details><summary>无可见变化 · ' + same.length + ' 项</summary>', '')
    for (const row of same) {
      lines.push('- [' + inline(row.label) + '](' + blob(row.revision ?? master, row.file) + ') · ' +
        row.views.map(view => view.path ? '[' + inline(view.product + ' ' + view.language) +
          '](' + blob(dev, view.path) + ')' : inline(view.product)).join('、'))
    }
    lines.push('', '</details>', '')
  }
  return lines
}
