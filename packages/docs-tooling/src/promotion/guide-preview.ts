import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { buildSingleFileEnglishDiff } from '../localized-docs/core/pr-body.ts'
import { assign, readGroups } from './assignment.ts'
import { pinned, pinnedCatalog } from './git-reader.ts'
import { guideLinkIssues, type GuideLinkRoute } from './guide-links.ts'
import { navigationIssues } from './guide-navigation.ts'
import { productText, templates } from './guide-risk.ts'
import { fragments } from './rest-provenance.ts'
import { scanRestSources } from './rest-sources.ts'
import { guideSnapshot, type GuideSelection } from './sources.ts'
import type { ScanIssue } from './types.ts'

type Snapshot = ReturnType<typeof guideSnapshot>
type Issue = { code: string; reason: string; unit?: string; target?: string; page?: string; manual?: string; line?: number }
type Unit = ReturnType<typeof assign>['releaseUnits'][number]

function options(args: string[]) {
  const usage = new Error('Usage: promotion preview-guides --master <commit> --unit <id>... [--target <id>...] [--format json|markdown]')
  try {
    const { values, tokens } = parseArgs({ args, tokens: true, options: {
      master: { type: 'string' }, unit: { type: 'string', multiple: true },
      target: { type: 'string', multiple: true }, format: { type: 'string' },
    } })
    const { master, unit = [], target = [], format = 'json' } = values
    if (!master || !pinned.test(master) || !unit.length || !['json', 'markdown'].includes(format) ||
        tokens.length !== 1 + unit.length + target.length + Number(!!values.format) ||
        [...unit, ...target].some(value => !value.trim()) ||
        new Set(unit).size !== unit.length || new Set(target).size !== target.length) throw usage
    return { master, unit: unit.sort(), target: target.sort(), format }
  } catch {
    throw usage
  }
}

function resolveUnits(root: string, master: string, before: Snapshot, issues: Issue[]) {
  const gates = scanRestSources(fragments(root, master))
  for (const issue of gates.issues) issues.push({ code: 'source', target: issue.file, reason: '接口依赖待核实' })
  const rest = gates.gates.map(gate => ({ id: 'rest/' + gate.file + '#' + gate.pointer, rest: gate }))
  const pages = before.scan.sources.map(source => ({ id: 'en/cloud/' + source.page, bindings: source.bindings }))
  return assign(pages, rest, readGroups(root, master)).releaseUnits
}

// Project precisely the requested switches. Never add a prerequisite or infer
// that a co-owner confirmed. Unsupported units remain visible as issues.
function selection(root: string, input: ReturnType<typeof options>, before: Snapshot, units: Unit[], issues: Issue[]) {
  const selected: Unit[] = []
  const switches: { unit: string; file: string; target: string; line?: number; tocNode?: string }[] = []
  const catalog = pinnedCatalog(root, input.master)
  const overlay: GuideSelection = { features: new Set(), nodes: new Set() }
  const pages = new Map(before.scan.sources.map(source => ['en/cloud/' + source.page, source]))
  for (const id of input.unit) {
    const unit = units.find(row => row.id === id)
    if (!unit) {
      issues.push({ code: 'unknown', unit: id, reason: '未找到该发布单元，请核对基线与归属。' })
      continue
    }
    if (unit.switches.some(key => !key.startsWith('feature/') && !key.startsWith('toc/'))) {
      issues.push({ code: 'unsupported', unit: id, reason: '该单元涉及其他手册，不能仅试算其中的指南。' })
      continue
    }
    selected.push(unit)
    for (const key of unit.switches) {
      if (key.startsWith('feature/')) {
        const native = catalog.get(unit.feature)
        if (!native || native.stage !== 'next') {
          issues.push({ code: 'source', unit: id, reason: '未找到对应的原生预览声明。' })
          continue
        }
        if (native.sites.includes('zh-CN')) {
          issues.push({ code: 'locale', unit: id, reason: '该声明也允许中文引用，需另行核实中文范围。' })
        }
        overlay.features.add(unit.feature)
        for (const target of unit.targets) {
          for (const binding of pages.get(target)?.bindings ?? []) {
            if (binding.feature === unit.feature) switches.push({ unit: id, target, file: binding.file, line: binding.line })
          }
        }
      } else {
        const row = pages.get(key.slice(4))
        for (const gate of row?.bindings ?? []) {
          if (gate.kind === 'channel' && gate.tocNode && gate.tocChannel === 'next') {
            switches.push({ unit: id, target: key.slice(4), file: gate.file, tocNode: gate.tocNode, line: gate.line })
            overlay.nodes.add(gate.file + '#' + gate.tocNode)
          }
        }
      }
    }
  }
  const ids = new Set(selected.map(row => row.id))
  for (const unit of selected) {
    const parentUnits = unit.featureDependencies.flatMap(id => {
      // A matching group does not by itself advance the native declaration.
      if (catalog.get(id)?.stage === 'next' && !overlay.features.has(id)) return ['feature/' + id]
      const parents = units.filter(candidate => candidate.feature === id)
      if (parents.length) return parents.map(parent => parent.id)
      return catalog.get(id)?.stage === 'current' ? [] : ['feature/' + id]
    })
    for (const target of new Set([...unit.dependsOn, ...parentUnits, ...unit.unresolvedSwitches])) {
      if (!ids.has(target)) issues.push({ code: 'dependency', unit: unit.id, target, reason: '前置开关未选中或未归组。' })
    }
  }
  const expected = new Set(selected.flatMap(row => row.targets))
  for (const target of input.target) {
    if (!expected.has(target)) issues.push({ code: 'missing', target, reason: '所选单元未覆盖该目标。' })
  }
  if (input.target.length) {
    for (const target of expected) {
      if (!input.target.includes(target)) issues.push({ code: 'extra', target, reason: '共用开关还会影响未选目标。' })
    }
  }
  return { selected, switches, expected, overlay }
}

function routes(snapshot: Snapshot, expand: ReturnType<typeof templates>, issues: Issue[]) {
  const projected = new Map<string, Omit<GuideLinkRoute, 'before' | 'after'> & { text: string | null }>()
  const bindings = snapshot.view?.compiled.pageBindings ?? []
  for (const source of snapshot.scan.sources) {
    const { page, file } = source
    for (const { manual, path, routeChannel = source.channel } of source.publish) {
      const binding = bindings.find(b => !b.hidden && b.pageId === page && b.manual === manual)
      const projection = snapshot.projections.get(page)
      const route = binding?.route
      let text: string | null = null
      try {
        if (!projection || !route) throw new Error()
        if (routeChannel !== 'next') {
          const rendered = expand(productText(projection.currentMarkdown, file, manual), file)
          if (rendered.markdown === undefined) throw new Error()
          text = rendered.markdown
        }
      } catch {
        issues.push({ code: 'source', page, manual, target: file, reason: '当前版的目录、变量或片段无法核实。' })
        continue
      }
      projected.set(page + '/' + manual, { page, manual, route, path, text })
    }
  }
  return projected
}

function compare(root: string, master: string, before: Snapshot, after: Snapshot, expected: Set<string>, issues: Issue[]) {
  const folder = mkdtempSync(join(tmpdir(), 'guide-preview-'))
  try {
    const errors: ScanIssue[] = []
    const expand = templates(root, master, folder, '试算', errors)
    for (const { file, reason } of errors) issues.push({ code: 'source', target: file, reason })
    const a = routes(before, expand, issues)
    const b = routes(after, expand, issues)
    const links: GuideLinkRoute[] = []
    const changes = []
    for (const id of [...new Set([...a.keys(), ...b.keys()])].sort()) {
      const left = a.get(id)
      const right = b.get(id)
      const { page, manual, route, path } = (right ?? left)!
      const target = 'en/cloud/' + page
      // retired_by retains a hidden binding. An absent or malformed mount
      // without that proof must not be reported as a removal.
      const retired = left && !right && after.view?.compiled.pageBindings.some(binding =>
        binding.hidden && binding.route === route && binding.manual === manual && binding.pageId === page)
      if (!left || (!right && !retired) || (right && left.route !== right.route)) {
        issues.push({ code: 'mount', page, manual, target, reason: '目录挂载不一致或正文不完整，无法核对该产品。' })
        continue
      }
      const projected = right?.text ?? null
      links.push({ page, manual, route, path, before: left.text, after: projected })
      if (left.text === null && projected === null && expected.has(target) && right) {
        const original = before.projections.get(page)
        const changed = after.projections.get(page)
        const file = 'cloud-docs/guides/pages/' + page + '/source.md'
        try {
          if (original && changed &&
              productText(original.currentMarkdown, file, manual) !== productText(changed.currentMarkdown, file, manual)) {
            issues.push({ code: 'dependency', target, manual, reason: '该产品的正文有变化，但页面仍受目录开关限制。' })
          }
        } catch {
          issues.push({ code: 'source', target, manual, reason: '无法核对该产品的预览正文。' })
        }
      }
      if (left.text === projected) continue
      if (!expected.has(target)) issues.push({ code: 'extra', target, manual, reason: '未选页面也会变化。' })
      const diff = buildSingleFileEnglishDiff(left.text ?? '', projected ?? '', route)
      changes.push({ page, manual, route, path, current: left.text !== null, projected: projected !== null, diff })
    }
    const nav = before.view && after.view && navigationIssues(before.view, after.view, links)
    if (nav) issues.push(...nav.issues)
    for (const link of guideLinkIssues(links, nav?.retired)) issues.push({ ...link, code: 'link' })
    for (const target of expected) {
      if (!changes.some(change => target === 'en/cloud/' + change.page)) {
        issues.push({ code: 'unchanged', target, reason: '未观察到当前版文本变化，请核对目录限制和依赖。' })
      }
    }
    return changes
  } finally {
    rmSync(folder, { force: true, recursive: true })
  }
}

function run(root: string, input: ReturnType<typeof options>) {
  const { master, unit: requested, target: targets } = input
  const issues: Issue[] = []
  const before = guideSnapshot(root, master)
  const units = resolveUnits(root, master, before, issues)
  const { selected, switches, expected, overlay } = selection(root, input, before, units, issues)
  const after = guideSnapshot(root, master, 'all', overlay)
  for (const snapshot of [before, after]) {
    if (!snapshot.view) issues.push({ code: 'source', reason: '目录无法编译。' })
    for (const { file, reason } of snapshot.scan.issues) issues.push({ code: 'source', target: file, reason })
  }
  const changes = compare(root, master, before, after, expected, issues)
  const unique = [...new Map(issues.map(issue => [JSON.stringify(issue), issue])).values()]
  return { schemaVersion: 1, master, site: 'en', requested, targets, selected, switches, changes, issues: unique }
}

export function previewGuides(root: string, args: string[]) {
  const input = options(args)
  const result = run(root, input)
  if (input.format === 'json') return JSON.stringify(result, null, 2) + '\n'
  const lines = ['# 英文 Cloud 指南发布试算', '', '仅供本地核对 · 含预览内容 · 未保存任何发布决定。', '',
    '基线 ' + result.master, '', '选中 ' + result.selected.length + ' 个单元，预计变化 ' +
    result.changes.length + ' 个产品页面，待核实 ' + result.issues.length + ' 项。', '']
  for (const row of result.selected) {
    lines.push('- ' + row.id + ' · ' + (row.owners.join('、') || '待确认作者') + ' · ' + row.targets.join('、'))
    for (const gate of result.switches.filter(gate => gate.unit === row.id)) {
      lines.push('  - ' + gate.target + ' · ' + gate.file + (gate.line ? '#L' + gate.line : '') +
        (gate.tocNode ? ' · ' + gate.tocNode : ''))
    }
  }
  for (const issue of result.issues) {
    lines.push('', '> ' + [issue.unit, issue.page, issue.manual, issue.line ? '试算后第 ' + issue.line + ' 行' : '', issue.target, issue.reason].filter(Boolean).join(' · '))
  }
  for (const row of result.changes) {
    const diff = row.diff?.unifiedDiff ?? ''
    const fence = '\x60'.repeat(Math.max(3, ...Array.from(diff.matchAll(/\x60+/gu), m => m[0].length + 1)))
    lines.push('', '## ' + row.page + ' · ' + (row.manual === 'guides' ? 'SaaS' : 'BYOC'), '',
      row.route, '', '<details><summary>当前版文本差异</summary>', '', fence + 'diff', diff, fence, '')
    if (row.diff?.omittedLines) lines.push('已省略后续 ' + row.diff.omittedLines + ' 行，请核对完整源码。', '')
    lines.push('</details>')
  }
  return lines.join('\n') + '\n'
}
