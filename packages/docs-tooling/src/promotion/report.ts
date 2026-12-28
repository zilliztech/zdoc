import { createHash } from 'node:crypto'
import { buildSingleFileEnglishDiff, extractChannelDiffSections } from '../localized-docs/core/pr-body.ts'
import type { GuideOutput, GuideScan, GuideSource } from './types.ts'

const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0
const digest = (text: string) => createHash('sha256').update(text).digest('hex')

function section(text: string) {
  const lines = text.split('\n')
  return { text: lines.slice(0, 60).join('\n'), omitted: Math.max(0, lines.length - 60) }
}

function compareView(output: GuideOutput) {
  const product = output.manual === 'guides' ? 'SaaS' : 'BYOC'
  const view = { product, path: output.path }
  if (output.status !== 'verified') return { ...view, status: output.status, reason: output.reason }
  const { current, next } = output
  const hashes = { currentSha256: digest(current), nextSha256: digest(next) }
  const diff = buildSingleFileEnglishDiff(current, next, output.path)
  if (!diff) return { ...view, ...hashes, status: 'unchanged' as const }
  const change = !current ? 'added' : !next ? 'removed' : 'modified'
  const sections = change !== 'modified' ? [] : extractChannelDiffSections(current, next).map(s => ({
    label: s.label, current: section(s.currentMarkdown), next: section(s.nextMarkdown),
  }))
  return { ...view, ...hashes, status: 'changed' as const, change, diff, sections }
}

export function buildInventory(master: string, dev: string, scan: GuideScan, read: (source: GuideSource) => GuideOutput[]) {
  const groups = new Map<string, string[]>()
  const unassigned: string[] = []
  const targets = [...scan.sources].sort((a, b) => compare(a.page, b.page)).map(source => {
    const id = 'en/cloud/' + source.page
    const features = [...new Set(source.bindings.flatMap(b => b.feature ? [b.feature] : []))].sort()
    for (const key of features) {
      const pages = groups.get(key) ?? []
      pages.push(id)
      groups.set(key, pages)
    }
    if (!features.length || source.bindings.some(b => !b.feature)) unassigned.push(id)
    const views = read(source).sort((a, b) => compare(a.manual, b.manual)).map(compareView)
    const { page, file, sourceSha256, revision, channel, bindings } = source
    return { id, site: 'en', source: 'cloud-guide', page, file, sourceSha256, revision, channel, bindings, features, views }
  })
  const features = [...groups.keys()].sort().map(id => ({ id, plannedVersion: null, targets: groups.get(id)! }))
  const issues = [...scan.issues].sort((a, b) => compare(a.file, b.file) || compare(a.reason, b.reason))
  return {
    schemaVersion: 1, master, dev,
    coverage: {
      englishCloudGuides: { pagesScanned: scan.pagesScanned, targets: targets.length, issues: issues.length },
      unsupported: ['REST', '共享指南', '中文指南', 'CLI', 'Terraform', 'Cloud SDK', 'SDK 手册及其云端页面'],
    },
    features, unassigned, targets, issues,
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
  const link = '[' + view.product + ' 输出](' + blob(dev, view.path) + ')'
  if (view.status !== 'changed') {
    const reason = view.status === 'unchanged' ? '' : ' · <code>' + escapeHtml(view.reason) + '</code>'
    return [link + ' · ' + describe(view) + reason, '']
  }
  const { diff } = view
  // The report is local. Never interpret MDX, raw HTML or nested fences as report markup.
  const runs: string[] = diff.unifiedDiff.match(/`+/g) ?? []
  const fence = '`'.repeat(runs.reduce((size, run) => Math.max(size, run.length + 1), 3))
  const title = view.product + ' · ' + describe(view) + '（+' + diff.addedLines + ' / -' + diff.removedLines + '）'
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
    '# 英文 Cloud 指南发布清单', '',
    '本地核对 · 当前版与预览版 · 包含预览正文，请勿直接贴到公开评论。', '',
    '扫描 ' + coverage.englishCloudGuides.pagesScanned + ' 页，列出 ' + targets.length + ' 个目标，' +
      features.length + ' 个特性，' + unassigned.length + ' 页含未归组内容。', '',
    '尚未接入 · ' + coverage.unsupported.join('、'), '',
    '<details><summary>输入提交</summary>', '', '- master `' + master + '`', '- dev `' + dev + '`', '', '</details>', '',
  ]
  if (issues.length) {
    lines.push('## 待核实的来源', '')
    for (const issue of issues) lines.push('- <code>' + escapeHtml(issue.file + ' · ' + issue.reason) + '</code>')
    lines.push('')
  }
  const byId = new Map(targets.map(row => [row.id, row]))
  function summary(label: string, ids: string[]) {
    lines.push('## ' + label, '', '| 页面 | 产品与变化 |', '| --- | --- |')
    for (const id of ids) {
      const row = byId.get(id)!
      const states = row.views.map(v => v.product + ' ' + describe(v))
      lines.push('| [' + row.page + '](#' + row.page + ') | ' + states.join('、') + ' |')
    }
    lines.push('')
  }
  for (const group of features) {
    const binding = group.targets.flatMap(id => byId.get(id)!.bindings).find(b => b.feature === group.id)
    const label = '[' + group.id + '](' + blob(binding?.revision ?? master, 'releases/features/' + group.id + '.yaml') + ')'
    summary(label + ' · 未排期' + (group.targets.length > 1 ? ' · 共用开关' : ''), group.targets)
  }
  if (unassigned.length) summary('未归组', unassigned)
  for (const row of targets) {
    lines.push('### ' + row.page, '')
    const links = row.bindings.map(b => '[' + b.kind + (b.feature ? ' ' + b.feature : '') + '](' +
      blob(b.revision ?? master, b.file, b.line) + ')')
    lines.push(['[源文件](' + blob(row.revision ?? master, row.file) + ')', ...links].join(' · '), '')
    for (const view of row.views) lines.push(...renderView(view, dev))
  }
  return lines.join('\n')
}
