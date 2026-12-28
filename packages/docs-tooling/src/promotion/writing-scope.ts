import { isDeepStrictEqual } from 'node:util'
import { assign, readGroups, segment } from './assignment.ts'
import { pinnedCatalog } from './git-reader.ts'
import type { GuideRiskItem } from './guide-risk.ts'
import type { readOpenDefinitions } from './open-definitions.ts'
import { fragments } from './rest-provenance.ts'
import type { RestRiskItem } from './rest-risk.ts'
import { scanRestSources } from './rest-sources.ts'
import { scanGuides } from './sources.ts'

type Open = ReturnType<typeof readOpenDefinitions>
type Group = ReturnType<typeof readGroups>[number]
type Item = { id: string; file: string; labels: string[]; audiences: string[] }
type State = 'new' | 'reuse' | 'available' | 'removed' | 'review'

function catalog(root: string, sha: string, issues: string[], source: string) {
  try {
    const native = pinnedCatalog(root, sha)
    return new Map<string, Group>(readGroups(root, sha).map(group =>
      [group.id, { ...group, declaration: native.get(group.id) }]))
  } catch {
    issues.push(source + '的特性定义或分组无效，请核对文件名、声明与依赖。')
    return new Map<string, Group>()
  }
}

function snapshot(root: string, sha: string, groups: Map<string, Group>, issues: string[], source: string) {
  const index = new Map<string, Item>()
  const pages: Parameters<typeof assign>[0] = []
  const rest: Parameters<typeof assign>[1] = []
  try {
    const guides = scanGuides(root, sha)
    if (guides.issues.length) issues.push(source + '的指南来源不完整。')
    for (const page of guides.sources) {
      const id = 'en/cloud/' + page.page
      index.set(id, { id, file: page.file, labels: [page.page],
        audiences: page.publish.map(row => row.manual === 'guides' ? 'en SaaS' : 'en BYOC') })
      pages.push({ id, bindings: page.bindings })
    }
  } catch {
    issues.push(source + '的指南开关待核实。')
  }
  try {
    const scan = scanRestSources(fragments(root, sha))
    if (scan.issues.length) issues.push(source + '的接口来源不完整。')
    for (const gate of scan.gates) {
      const id = 'rest/' + gate.file + '#' + gate.pointer
      index.set(id, { id, file: gate.file,
        labels: gate.uses.map(use => use.method.toUpperCase() + ' ' + use.path + ' ' + segment(use)),
        audiences: [...new Set(gate.uses.flatMap(use => use.languages))] })
      rest.push({ id, rest: gate })
    }
  } catch {
    issues.push(source + '的接口开关待核实。')
  }
  function resolve(groups: Group[]) {
    const plan = assign(pages, rest, groups)
    const rows = (ids: string[]) => ids.map(id => index.get(id)!)
    const units = plan.releaseUnits.map(unit => ({ ...unit, items: rows(unit.targets) }))
    return { units, unassigned: rows([...plan.unassigned, ...plan.unassignedRest]) }
  }
  try {
    return resolve([...groups.values()])
  } catch {
    issues.push(source + '的分组无法匹配有效开关，请在本地清单核对认领冲突和依赖。')
    return resolve([])
  }
}

// The merge base defines the PR diff. The current target branch is a separate
// snapshot: definitions merged since branching cannot silently own this PR.
export function writingScope(root: string, base: string, head: string, target: string, open: Open,
  guides: GuideRiskItem[] = [], rest: RestRiskItem[] = []) {
  const issues: string[] = []
  const start = catalog(root, base, issues, '分支起点')
  const branch = catalog(root, head, issues, '本分支')
  const upstream = target === base ? start : catalog(root, target, issues, '目标分支')
  const ids = [...new Set([...upstream.keys(), ...branch.keys(), ...start.keys()])].sort()
  const definitions = ids.map(id => {
    const prior = start.get(id)
    const next = branch.get(id)
    const current = upstream.get(id)
    const group = next ?? current ?? prior!
    let state: State
    if (issues.length) state = 'review'
    else if (!next) state = prior ? 'removed' : 'available'
    else if (!prior) state = current || open.candidates.some(c => c.id === id) ? 'review' : 'new'
    else state = current && isDeepStrictEqual(current, prior) ? 'reuse' : 'review'
    return { id, state, file: group.file, mode: group.mode, plannedVersion: group.plannedVersion,
      revision: next ? head : current ? target : base, upstreamFile: current?.file }
  })
  const before = snapshot(root, base, start, issues, '分支起点')
  const after = snapshot(root, head, branch, issues, '本分支')
  const changed = new Set([
    ...guides.map(item => 'en/cloud/' + item.page),
    ...rest.map(item => 'rest/' + item.file + '#' + item.pointer),
  ])
  const old = new Map(before.units.map(unit => [unit.id, unit]))
  const units = after.units.filter(unit => !isDeepStrictEqual(unit, old.get(unit.id)) ||
    unit.targets.some(id => changed.has(id)) || !isDeepStrictEqual(start.get(unit.feature)?.summary, branch.get(unit.feature)?.summary))
  const pending = after.unassigned.filter(item => changed.has(item.id) ||
    !before.unassigned.some(previous => previous.id === item.id))
  const retained = new Set(after.units.map(unit => unit.id))
  const removed = before.units.filter(unit => !retained.has(unit.id))
  for (const row of definitions) {
    if (row.state === 'reuse' && !units.some(unit => unit.feature === row.id) &&
        !removed.some(unit => unit.feature === row.id) && isDeepStrictEqual(start.get(row.id), branch.get(row.id))) {
      row.state = 'available'
    }
    if (issues.length && (row.state === 'reuse' || row.state === 'new')) row.state = 'review'
  }
  return { target, catalog: definitions, open, units, removed, pending, unassigned: after.unassigned, issues }
}

const status = { reuse: '复用', new: '本分支新建', available: '目标分支可复用', review: '待确认', removed: '本分支移除' }

function code(label: string) {
  return /^[\w .,:/{}~*$+-]{1,320}$/u.test(label) ? '\x60' + label + '\x60' : '详见本地 JSON'
}

function describe(item: Item) {
  return item.labels.map(code).join('、') + ' · ' + item.audiences.join('、')
}

export function scopeSummary(scope: ReturnType<typeof writingScope>) {
  const root = 'https://github.com/zilliztech/zdoc/'
  const lines = ['## 特性归属', '',
    '本分支涉及已归组的 ' + scope.units.length + ' 个发布单元，另有 ' + scope.removed.length + ' 个原单元已移除或调整。' +
    '请作者确认后再提交关联，普通维护无需建特性。', '']
  for (const issue of scope.issues) lines.push('- 待核实 · ' + issue)
  for (const row of scope.catalog) {
    lines.push('- ' + status[row.state] + ' · [' + row.id + '](' + root + 'blob/' + row.revision + '/' + row.file +
      ') · ' + code(row.plannedVersion ?? '未排期'))
  }
  for (const candidate of scope.open.candidates) {
    lines.push('- 待确认 · [' + candidate.id + ' #' + candidate.number + (candidate.draft ? ' 草稿' : '') +
      '](' + root + 'pull/' + candidate.number + ') · [声明路径](' + root + 'blob/' + candidate.head + '/' + candidate.file + ')')
  }
  if (!scope.open.complete) lines.push('- 其他写作 PR 检索不完整，新建前请核对是否已有同名特性。')
  if (scope.open.candidates.length) lines.push('', '其他 PR 的声明路径只作线索。可先保留预览限制，等原声明合入后再关联。')
  for (const [title, rows] of [['本次范围', scope.units], ['原有范围已移除或调整', scope.removed]] as const) {
    if (!rows.length) continue
    lines.push('', '### ' + title, '')
    for (const unit of rows) {
      lines.push('- ' + [code(unit.feature), code(unit.plannedVersion ?? '未排期'), unit.owners.map(code).join('、'),
        unit.unresolvedSwitches.length ? '上层开关尚未归组' : ''].filter(Boolean).join(' · '))
      for (const item of unit.items) lines.push('  - ' + describe(item))
    }
  }
  if (scope.pending.length) {
    lines.push('', '### 本次待确认 · 未归组', '')
    for (const item of scope.pending) lines.push('- ' + describe(item))
  }
  const existing = scope.unassigned.filter(item => !scope.pending.includes(item))
  if (existing.length) {
    lines.push('', '<details><summary>其他未归组的存量指南和 REST 开关 · ' + existing.length + '</summary>', '')
    for (const item of existing) lines.push('- ' + describe(item))
    lines.push('', '</details>')
  }
  return lines
}
