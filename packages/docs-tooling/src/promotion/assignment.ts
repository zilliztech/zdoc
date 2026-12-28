import type { GuideSource } from './types.ts'
import type { RestGate, RestUse } from './rest-types.ts'
import { readFiles } from './git.ts'
import { pinnedCatalog, readGit } from './git-reader.ts'
import { checkDependencies, isReservedCommand, parseOwnership, type Binding, type Group } from './ownership.ts'

type Page = { id: string; bindings: GuideSource['bindings'] }
type Reference = { id: string; rest?: RestGate; revision?: string }
type RestSwitch = RestGate & { id: string }
type Switch = { id: string; targets: string[] }
type Claim = { file: string; unit: string }
type ReleaseUnit = {
  id: string; feature: string; targets: string[]; switches: string[]; plannedVersion: string | null
  owners: string[]; bindings: Binding[]; dependsOn: string[]; featureDependencies: string[]; file: string
  /** Active parent gates that must be assigned before a release can be planned. */
  unresolvedSwitches: string[]
}
const distinct = (values: string[]) => [...new Set(values)].sort()
const directory = 'config/promotion/groups'

export function readGroups(root: string, master: string) {
  for (const folder of ['config', 'config/promotion', directory]) {
    const entry = readGit(root, ['ls-tree', master, '--', folder]).toString()
    if (entry && !entry.startsWith('040000 tree ')) throw new Error(folder + ' · 归属目录无效')
  }
  const catalog = pinnedCatalog(root, master)
  const native = new Map([...catalog].map(([id, feature]) => [id, feature.depends_on]))
  const groups = parseOwnership(readFiles(root, master, [directory + '/']), native)
  const configured = new Set(groups.map(group => group.id))
  for (const [id, dependsOn] of native) {
    if (!configured.has(id)) groups.push({
      id, dependsOn, file: 'releases/features/' + id + '.yaml', mode: 'extend', plannedVersion: null,
      owners: [], bindings: [], units: [],
    })
  }
  return groups
}

// Keep named parameters and their descendants stable across array reordering.
function parts(use: RestUse) {
  return use.parameter ? ['parameters', use.parameter.in, use.parameter.name, ...use.location.slice(2)] : use.location
}

export function segment(use: RestUse) {
  if (!use.location.length) return '$operation'
  return parts(use).map(s => s.replaceAll('~', '~0').replaceAll('/', '~1')).join('/')
}

function switches(feature: string, binding: Binding, pages: Page[], rest: RestSwitch[], at: string): Switch[] {
  if (binding.kind === 'feature') {
    const targets = pages.filter(p => p.bindings.some(b => b.feature === feature)).map(p => p.id)
    return targets.length ? [{ id: 'feature/' + feature, targets }] : []
  }
  if (binding.kind === 'toc-page') {
    const id = 'en/cloud/' + binding.page
    const gates = pages.find(p => p.id === id)?.bindings.filter(b => b.kind === 'channel') ?? []
    for (const gate of gates) {
      const retired = gate.tocParents?.find(parent => parent.channel === 'retire-in-next')
      if (retired || gate.tocChannel === 'retire-in-next') {
        const node = retired?.tocNode ?? gate.tocNode ?? gate.line
        throw new Error(at + ' · ' + gate.file + '#' + node + ' · ' + id + ' 涉及 retire-in-next，不能作为 toc-page 发布')
      }
      if (gate.tocNavigationPeers?.length) {
        throw new Error(at + ' · ' + gate.file + '#' + gate.tocNode + ' · ' + id +
          ' 的目录开关还会改变链接或成对挂载，需另行核对 · ' + distinct(gate.tocNavigationPeers).join(', '))
      }
      if (gate.tocExternalPages?.length) {
        throw new Error(at + ' · ' + gate.file + '#' + gate.tocNode + ' · ' + id +
          ' 的共用目录开关还控制本次 Cloud 清单以外的页面，不能单独认领 · ' + gate.tocExternalPages.join(', '))
      }
    }
    if (!gates.length || gates.some(gate => gate.tocChannel !== 'next')) return []
    const manuals = distinct(gates.flatMap(gate => gate.tocManuals ?? []))
    if (manuals.length > 1) {
      const locations = gates.map(gate => gate.file + '#' + (gate.tocNode ?? gate.line))
      throw new Error(at + ' · ' + locations.join(', ') + ' · ' + id + ' 跨手册共用目录开关 · ' + manuals.join(', '))
    }
    return [{ id: 'toc/' + id, targets: [id] }]
  }
  const matches = rest.filter(row => {
    if (binding.segment === '$operation' && row.kind !== 'operation') return false
    return row.uses.some(use => use.method + ' ' + use.path === binding.page &&
      (binding.segment === undefined || binding.segment === segment(use)))
  })
  if (binding.segment !== undefined && matches.length !== 1) return []
  return matches.map(row => ({ id: row.id, targets: [row.id] }))
}

// Only direct inheritors share a switch. Removing a nested override exposes
// its ancestors, so those switches are prerequisites, not co-owners.
function linkTocDependencies(pages: Page[], claims: Map<string, Claim>, units: ReleaseUnit[]) {
  const mounts = new Map<string, Set<string>>()
  const parents = new Map<string, Set<string>>()
  for (const page of pages) {
    const claim = claims.get('toc/' + page.id)
    for (const binding of page.bindings) {
      if (binding.kind !== 'channel' || binding.tocChannel !== 'next') continue
      const key = binding.file + '#' + (binding.tocNode ?? binding.line)
      const mounted = mounts.get(key) ?? new Set<string>()
      mounted.add(page.id)
      mounts.set(key, mounted)
      if (!claim || !binding.tocParents) continue
      const required = parents.get(claim.unit) ?? new Set<string>()
      for (const parent of binding.tocParents) required.add(binding.file + '#' + parent.tocNode)
      parents.set(claim.unit, required)
    }
  }
  const owners = new Map<string, string>()
  for (const [mount, targets] of mounts) {
    const ids = [...targets]
    const assigned = ids.map(id => claims.get('toc/' + id))
    const owner = assigned.find(Boolean)
    if (!owner) continue
    if (assigned.some(claim => claim?.unit !== owner.unit)) {
      throw new Error(owner.file + ' · ' + mount + ' · 共用目录开关，需完整关联到同一单元 · ' + ids.join(', '))
    }
    owners.set(mount, owner.unit)
  }
  for (const unit of units) {
    for (const parent of parents.get(unit.id) ?? []) {
      const owner = owners.get(parent)
      if (!owner) unit.unresolvedSwitches.push(parent)
      else if (owner !== unit.id) unit.dependsOn.push(owner)
    }
  }
}

// A shared mark changes every live consumer. Use exact path components and
// language so unrelated operations, sibling fields and retired parents stay out.
function linkRestDependencies(rest: RestSwitch[], claims: Map<string, Claim>, units: ReleaseUnit[]) {
  const includes = new Map<string, string[]>()
  const coordinate = (use: RestUse, lang: string, path: string[]) =>
    JSON.stringify([use.method, use.path, lang, path])
  for (const gate of rest) {
    if (gate.channel !== 'include') continue
    for (const use of gate.uses) {
      for (const lang of use.languages) {
        const key = coordinate(use, lang, parts(use))
        const ids = includes.get(key) ?? []
        ids.push(gate.id)
        includes.set(key, ids)
      }
    }
  }

  function* parents(use: RestUse) {
    const path = parts(use)
    for (const lang of use.languages) {
      for (let i = 0; i < path.length; i++) {
        yield* includes.get(coordinate(use, lang, path.slice(0, i))) ?? []
      }
    }
  }

  const byId = new Map(units.map(unit => [unit.id, unit]))
  for (const gate of rest) {
    const claim = claims.get(gate.id)
    if (!claim) continue
    const unit = byId.get(claim.unit)!
    for (const use of gate.uses) {
      for (const parent of parents(use)) {
        const owner = claims.get(parent)
        if (!owner) unit.unresolvedSwitches.push(parent)
        else if (owner.unit !== unit.id) unit.dependsOn.push(owner.unit)
      }
    }
  }
}

// Check explicit feature prerequisites against the active units only for
// cycle detection. Keep them separate from concrete unit edges in the report.
function checkReleaseUnits(units: ReleaseUnit[]) {
  const byFeature = new Map<string, string[]>()
  for (const unit of units) {
    const ids = byFeature.get(unit.feature) ?? []
    ids.push(unit.id)
    byFeature.set(unit.feature, ids)
    unit.dependsOn = distinct(unit.dependsOn)
    unit.unresolvedSwitches = distinct(unit.unresolvedSwitches)
  }
  checkDependencies(new Map(units.map(unit => {
    const prerequisites = unit.featureDependencies.flatMap(feature => byFeature.get(feature) ?? [])
    const dependsOn = distinct([...unit.dependsOn, ...prerequisites])
    return [unit.id, { dependsOn, at: () => unit.file + ' · ' + unit.id }]
  })), 'unit')
}

export function assign(input: Page[], rest: Reference[], groups: Group[]) {
  // Retained bindings describe a historical output, never a live switch.
  const pages = input.map(page => ({ ...page, bindings: page.bindings.filter(b => b.revision === undefined) }))
  // The report retries with an empty plan on invalid configuration. Never
  // synthesize a forbidden native declaration from its page references.
  const native = distinct(pages.flatMap(p => p.bindings.flatMap(b =>
    b.feature && !isReservedCommand(b.feature) ? [b.feature] : [])))
  const currentRest = rest.flatMap(({ id, rest: gate, revision }) => !gate || revision !== undefined ? [] :
    [{ ...gate, id, uses: gate.uses.filter(use => use.revision === undefined) }])
  const ids = distinct([...groups.map(g => g.id), ...native])
  const claims = new Map<string, Claim>()
  const features: { id: string; plannedVersion: string | null; targets: string[] }[] = []
  const releaseUnits: ReleaseUnit[] = []

  for (const id of ids) {
    const group = groups.find(g => g.id === id)
    const file = group?.file ?? 'releases/features/' + id + '.yaml'
    const plannedVersion = group?.plannedVersion ?? null
    const bindings = [...(group?.bindings ?? [])]
    if (native.includes(id) && !bindings.some(b => b.kind === 'feature')) {
      bindings.push({ kind: 'feature', key: 'feature/' + id, plannedVersion, owners: group?.owners ?? [] })
    }
    const targets: string[] = []
    const unitId = (name: string) => id + '/unit/' + name
    for (const [index, binding] of bindings.entries()) {
      const at = file + ' · bindings[' + index + ']'
      const matches = switches(id, binding, pages, currentRest, at)
      if (!matches.length) throw new Error(at + ' · 未找到唯一的待发布开关，请核对目录、接口或字段')
      const explicit = group?.bindings.includes(binding)
        ? group.units.find(u => u.bindings.includes(binding.key)) : undefined
      for (const gate of matches) {
        const previous = claims.get(gate.id)
        if (previous) throw new Error(at + ' · 开关已由 ' + previous.file + ' 认领 · ' + gate.id)
        const key = explicit ? unitId(explicit.id) : id + '/switch/' + gate.id
        claims.set(gate.id, { file: at, unit: key })
        let unit = releaseUnits.find(row => row.id === key)
        if (!unit) {
          unit = {
            id: key, feature: id, file, targets: [], switches: [], plannedVersion: binding.plannedVersion,
            owners: [], bindings: [], dependsOn: explicit?.dependsOn.map(unitId) ?? [], featureDependencies: group?.dependsOn ?? [],
            unresolvedSwitches: [],
          }
          releaseUnits.push(unit)
        }
        if (unit.plannedVersion !== binding.plannedVersion) throw new Error(at + ' · 联动单元的计划版本不一致 · ' + key)
        unit.targets = distinct([...unit.targets, ...gate.targets])
        unit.switches.push(gate.id)
        unit.owners = distinct([...unit.owners, ...binding.owners.map(login => login.toLowerCase())])
        if (!unit.bindings.includes(binding)) unit.bindings.push(binding)
        targets.push(...gate.targets)
      }
    }
    if (targets.length) features.push({ id, plannedVersion, targets: distinct(targets) })
  }

  linkTocDependencies(pages, claims, releaseUnits)
  linkRestDependencies(currentRest, claims, releaseUnits)
  checkReleaseUnits(releaseUnits)
  const unassigned = pages.filter(page => !page.bindings.length ||
    page.bindings.some(b => b.feature ? !claims.has('feature/' + b.feature) :
      b.kind !== 'channel' || !claims.has('toc/' + page.id))).map(p => p.id)
  const unassignedRest = rest.filter(r => !claims.has(r.id)).map(r => r.id)
  return { features, unassigned, unassignedRest, releaseUnits }
}
