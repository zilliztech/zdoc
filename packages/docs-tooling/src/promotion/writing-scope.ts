import { isDeepStrictEqual } from 'node:util'
import type { Feature, FeatureCatalog } from '../features/schema.ts'
import { assign, readGroups, segment } from './assignment.ts'
import { pinnedCatalog } from './git-reader.ts'
import type { GuideRiskItem } from './guide-risk.ts'
import type { readOpenDefinitions } from './open-definitions.ts'
import { fragments } from './rest-provenance.ts'
import type { RestRiskItem } from './rest-risk.ts'
import { scanRestSources } from './rest-sources.ts'
import { changedGuides, guideItem, guideSwitches } from './writing-scope-guides.ts'
import { restSwitches } from './writing-scope-rest.ts'

type Open = ReturnType<typeof readOpenDefinitions>
type State = 'new' | 'reuse' | 'available' | 'removed' | 'review'
type Group = ReturnType<typeof readGroups>[number] & { declaration?: Feature }
type Catalog = { sha: string; source: string; valid: boolean; native: FeatureCatalog; groups: Map<string, Group> }
type Snapshot = ReturnType<typeof snapshot>
type Unit = Snapshot['units'][number]

function catalog(root: string, sha: string, issues: string[], source: string): Catalog {
  try {
    const groups = readGroups(root, sha)
    const native: FeatureCatalog = groups.some(group => group.mode === 'extend') ? pinnedCatalog(root, sha) : new Map()
    return { sha, source, valid: true, native, groups: new Map(groups.map(group =>
      [group.id, { ...group, declaration: native.get(group.id) }])) }
  } catch {
    issues.push(source + '的特性定义或分组无效，请核对文件名、声明与依赖。')
    return { sha, source, valid: false, native: new Map(), groups: new Map() }
  }
}

// Ownership addresses an operation or a segment. It does not include the
// base URLs used to compare individual parameter projections.
const selector = (page: string, part?: string) => JSON.stringify([page, part])

function snapshot(root: string, { sha, groups, source, native, valid }: Catalog, issues: string[], risks: RestRiskItem[] = []) {
  let guides: ReturnType<typeof guideSwitches>['pages'] = new Map()
  let guidesComplete = false
  let rest: ReturnType<typeof restSwitches>
  try {
    const scan = guideSwitches(root, sha, native, issues, source)
    guides = scan.pages
    guidesComplete = scan.complete
  } catch {
    issues.push(source + '的指南开关待核实。')
  }
  let restComplete = false
  try {
    const scan = scanRestSources(fragments(root, sha))
    if (scan.issues.length) issues.push(source + '的接口来源不完整。')
    rest = restSwitches(root, sha, scan.gates, risks, issues)
    restComplete = !scan.issues.length
  } catch {
    issues.push(source + '的接口开关待核实。')
    rest = restSwitches(root, sha, [], [], issues)
  }
  const pages = [...guides.values()].map(({ id, source }) => ({ id, bindings: source.bindings }))
  let plan: ReturnType<typeof assign>
  try {
    plan = assign(pages, rest.refs, [...groups.values()])
  } catch {
    valid = false
    issues.push(source + '的分组无法匹配有效开关，请在本地清单核对认领冲突和依赖。')
    plan = assign(pages, rest.refs, [])
  }
  const verified = (id: string) => valid && (id.startsWith('rest/')
    ? restComplete && !rest.unverified.has(id) : guides.get(id)?.verified ?? guidesComplete)
  const references = new Map(rest.refs.map(({ id, rest: gate }) => [id, {
    id, file: gate.file,
    labels: gate.uses.map(use => [use.method.toUpperCase(), use.path, segment(use), ...(use.baseUrls ?? [])].join(' ')).sort(),
    audiences: [...new Set(gate.uses.flatMap(use => use.languages))],
  }]))
  const identities = rest.identities
  const key = (id: string) => identities.get(id) ?? id
  const claims = new Map<string, string>()
  const bindings = new Map<string, string>()
  for (const group of groups.values()) {
    for (const binding of group.bindings) {
      if (binding.kind === 'reference') bindings.set(selector(binding.page, binding.segment), group.id)
    }
  }
  const units = plan.releaseUnits.map(unit => {
    for (const gate of unit.switches) claims.set(key(gate), unit.feature)
    const prefix = unit.feature + '/switch/'
    if (unit.id.startsWith(prefix)) identities.set(unit.id, prefix + key(unit.id.slice(prefix.length)))
    const items = unit.targets.map(id => references.get(id) ?? guideItem(guides.get(id)!, unit.switches))
    return { ...unit, items }
  })
  const unclaimed = new Map<string, string[]>()
  const unassigned = [
    ...plan.unassigned.map(id => {
      const page = guides.get(id)!
      const gates = [...page.switches.keys()].filter(gate => !claims.has(gate))
      unclaimed.set(id, gates)
      return guideItem(page, gates)
    }),
    ...plan.unassignedRest.map(id => references.get(id)!),
  ]
  const consumers = new Map<string, Set<string>>()
  for (const { id, rest: gate } of rest.refs) {
    consumers.set(key(id), new Set(gate.uses.map(use => selector(use.method + ' ' + use.path, segment(use)))))
  }
  return { guides, key, claims, bindings, consumers, rest, units, unassigned, unclaimed, valid, verified }
}

// Keep real switch IDs in the local report. Compare all references to them,
// including unit dependencies, in a stable order across parameter reordering.
function comparable(unit: Unit, { key }: Snapshot) {
  const keys = (ids: string[]) => ids.map(key).sort()
  return { ...unit, id: key(unit.id), targets: keys(unit.targets), switches: keys(unit.switches),
    dependsOn: keys(unit.dependsOn), unresolvedSwitches: keys(unit.unresolvedSwitches),
    items: unit.items.map(item => ({ ...item, id: key(item.id) })).sort((a, b) => a.id.localeCompare(b.id, 'en')) }
}

function collisions(before: Snapshot, after: Snapshot, target: Snapshot, issues: string[]) {
  const conflicts = new Set<string>()
  if (!before.valid || !after.valid || !target.valid) return conflicts
  for (const [gate, feature] of after.claims) {
    const owner = target.claims.get(gate)
    const prior = before.claims.get(gate)
    if (!owner || owner === feature || owner === prior || feature === prior) continue
    conflicts.add(owner)
    conflicts.add(feature)
  }
  // A new consumer may extend an existing claim without changing its owner.
  // Match both kinds of declared binding against the other side's new uses.
  function overlaps(declared: Snapshot, other: Snapshot) {
    for (const { id, rest } of other.rest.refs) {
      const gate = other.key(id)
      const feature = other.claims.get(gate)
      if (!feature) continue
      for (const use of rest.uses) {
        const page = use.method + ' ' + use.path
        const part = selector(page, segment(use))
        if (feature === before.claims.get(gate) && before.consumers.get(gate)?.has(part)) continue
        for (const binding of [selector(page), part]) {
          const owner = declared.bindings.get(binding)
          if (!owner || owner === feature || owner === before.bindings.get(binding)) continue
          conflicts.add(owner)
          conflicts.add(feature)
        }
      }
    }
  }
  overlaps(after, target)
  overlaps(target, after)
  if (conflicts.size) issues.push('目标分支与本分支有不同特性认领同一开关，请核对双方的绑定。')
  return conflicts
}

// The merge base defines the PR diff. The current target branch is a separate
// snapshot: definitions merged since branching cannot silently own this PR.
export function writingScope(root: string, base: string, head: string, target: string, open: Open,
  guides: GuideRiskItem[] = [], rest: RestRiskItem[] = []) {
  const issues: string[] = []
  const start = catalog(root, base, issues, '分支起点')
  const branch = head === base ? start : catalog(root, head, issues, '本分支')
  const upstream = target === base ? start : target === head ? branch : catalog(root, target, issues, '目标分支')
  const before = snapshot(root, start, issues)
  const after = branch === start && !rest.length ? before : snapshot(root, branch, issues, rest)
  const changed = changedGuides(before.guides, after.guides, guides, issues)
  for (const gate of after.rest.changed) changed.add(gate)

  const comparableTarget = (key: string) => before.verified(key) && after.verified(key)
  const old = new Map(before.units.map(unit => [before.key(unit.id), comparable(unit, before)]))
  const units = after.units.filter(unit => {
    if (!after.valid) return false
    if (unit.switches.some(gate => changed.has(gate))) return true
    if (!unit.targets.every(id => comparableTarget(after.key(id)))) return false
    const prior = start.groups.get(unit.feature)
    const next = branch.groups.get(unit.feature)
    return !isDeepStrictEqual(comparable(unit, after), old.get(after.key(unit.id))) ||
      prior?.summary !== next?.summary || prior?.declaration?.summary !== next?.declaration?.summary
  })
  const retained = new Set(after.units.map(unit => after.key(unit.id)))
  const removed = before.units.filter(unit => unit.targets.every(id => comparableTarget(before.key(id))) &&
    !retained.has(before.key(unit.id)))
  const existing = new Set(before.unassigned.map(item => before.key(item.id)))
  // An invalid catalog/plan is not evidence that all prior assignments vanished.
  const unassigned = after.valid ? after.unassigned : after.unassigned.flatMap(item => {
    if (!existing.has(after.key(item.id))) return []
    const page = after.guides.get(item.id)
    if (!page) return [item]
    const prior = before.unclaimed.get(item.id) ?? []
    const retained = after.unclaimed.get(item.id)!.filter(gate => prior.includes(gate))
    return retained.length ? [guideItem(page, retained)] : []
  })
  const pending = unassigned.flatMap(item => {
    if (!after.valid) return []
    const page = after.guides.get(item.id)
    if (!page) {
      const added = comparableTarget(after.key(item.id)) && !existing.has(after.key(item.id))
      return changed.has(item.id) || added ? [item] : []
    }
    const prior = before.unclaimed.get(item.id) ?? []
    const gates = after.unclaimed.get(item.id)!.filter(gate =>
      changed.has(gate) || comparableTarget(item.id) && !prior.includes(gate))
    return gates.length ? [guideItem(page, gates)] : []
  })

  const needsTarget = upstream !== branch && upstream !== start && upstream.valid &&
    (!isDeepStrictEqual(start.groups, upstream.groups) || !isDeepStrictEqual(start.groups, branch.groups))
  const targetPlan = needsTarget ? snapshot(root, upstream, issues) : before
  const incomplete = issues.length > 0
  const conflicts = collisions(before, after, targetPlan, issues)
  const involved = new Set([...units, ...removed].map(unit => unit.feature))
  const ids = [...new Set([...upstream.groups.keys(), ...branch.groups.keys(), ...start.groups.keys()])].sort()
  const definitions = ids.map(id => {
    const prior = start.groups.get(id)
    const next = branch.groups.get(id)
    const current = upstream.groups.get(id)
    let state: State
    if (incomplete || conflicts.has(id)) state = 'review'
    else if (!next) state = prior ? 'removed' : 'available'
    else if (!prior) state = current || open.candidates.some(c => c.id === id) ? 'review' : 'new'
    else if (!current || !isDeepStrictEqual(current, prior)) state = 'review'
    else if (!isDeepStrictEqual(prior, next) || involved.has(id)) state = 'reuse'
    else state = 'available'
    const group = state === 'available' ? current! : next ?? current ?? prior!
    return { id, state, file: group.file, mode: group.mode, plannedVersion: group.plannedVersion,
      revision: group === current ? target : next ? head : base, upstreamFile: current?.file }
  })
  return { target, catalog: definitions, open, units, removed, pending, unassigned, issues }
}

const status = { reuse: '复用', new: '本分支新建', available: '目标分支可复用', review: '待确认', removed: '本分支移除' }

function code(label: string) {
  return /^[\w .,:/{}~*$+-]{1,320}$/u.test(label) ? '\x60' + label + '\x60' : '详见本地 JSON'
}

function version(value: string | null) {
  return value === null ? '未排期' : code(value)
}

function describe(item: Unit['items'][number]) {
  return item.labels.map(code).join('、') + ' · ' + (item.audiences.join('、') || '适用范围待核实')
}

export function scopeSummary(scope: ReturnType<typeof writingScope>) {
  const root = 'https://github.com/zilliztech/zdoc/'
  const lines = ['## 特性归属', '',
    '本分支涉及已归组的 ' + scope.units.length + ' 个发布单元，另有 ' + scope.removed.length + ' 个原单元已移除或调整。' +
    '请作者确认后再提交关联，普通维护无需建特性。', '']
  for (const issue of scope.issues) lines.push('- 待核实 · ' + issue)
  for (const row of scope.catalog) {
    const comparison = row.state === 'review' && row.upstreamFile && row.revision !== scope.target
      ? ' · [目标分支声明](' + root + 'blob/' + scope.target + '/' + row.upstreamFile + ')' : ''
    lines.push('- ' + status[row.state] + ' · [' + row.id + '](' + root + 'blob/' + row.revision + '/' + row.file +
      ') · ' + version(row.plannedVersion) + comparison)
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
      lines.push('- ' + [code(unit.feature), version(unit.plannedVersion), unit.owners.map(code).join('、'),
        unit.unresolvedSwitches.length ? '上层开关尚未归组' : ''].filter(Boolean).join(' · '))
      for (const item of unit.items) lines.push('  - ' + describe(item))
    }
  }
  if (scope.pending.length) {
    lines.push('', '### 本次待确认 · 未归组', '')
    for (const item of scope.pending) lines.push('- ' + describe(item))
  }
  const pending = new Set(scope.pending.map(item => item.id))
  const existing = scope.unassigned.filter(item => !pending.has(item.id))
  if (existing.length) {
    lines.push('', '<details><summary>其他未归组的存量指南和 REST 开关 · ' + existing.length + '</summary>', '')
    for (const item of existing) lines.push('- ' + describe(item))
    lines.push('', '</details>')
  }
  return lines
}
