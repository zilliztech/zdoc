import type { GuideSource } from './types.ts'
import type { RestGate, RestUse } from './rest-types.ts'
import { readFiles } from './git.ts'
import { pinnedCatalog, readGit } from './git-reader.ts'
import { parseOwnership, type Binding, type Group } from './ownership.ts'

type Page = { id: string; bindings: GuideSource['bindings'] }
type Reference = { id: string; rest?: RestGate }
type Switch = { id: string; targets: string[] }
type Claim = { file: string; unit: string }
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

// Keep query parameters stable across array reordering. JSON Pointer escaping
// preserves media types and property names containing slashes or tildes.
export function segment(use: RestUse) {
  const parts = use.parameter ? ['parameters', use.parameter.in, use.parameter.name, ...use.location.slice(2)] : use.location
  return parts.map(s => s.replaceAll('~', '~0').replaceAll('/', '~1')).join('/')
}

function switches(feature: string, binding: Binding, pages: Page[], rest: Reference[]): Switch[] {
  if (binding.kind === 'feature') {
    const targets = pages.filter(p => p.bindings.some(b => b.feature === feature)).map(p => p.id)
    return targets.length ? [{ id: 'feature/' + feature, targets }] : []
  }
  if (binding.kind === 'toc-page') {
    const id = 'en/cloud/' + binding.page
    return pages.find(p => p.id === id)?.bindings.some(b => b.kind === 'channel')
      ? [{ id: 'toc/' + id, targets: [id] }] : []
  }
  const matches = rest.filter(row => row.rest?.uses.some(use =>
    use.method + ' ' + use.path === binding.page &&
    (binding.segment === undefined || binding.segment === segment(use))))
  if (binding.segment !== undefined && matches.length !== 1) return []
  return matches.map(row => ({ id: row.id, targets: [row.id] }))
}

export function assign(pages: Page[], rest: Reference[], groups: Group[]) {
  const native = distinct(pages.flatMap(p => p.bindings.flatMap(b => b.feature ? [b.feature] : [])))
  const ids = distinct([...groups.map(g => g.id), ...native])
  const claims = new Map<string, Claim>()
  const features: { id: string; plannedVersion: string | null; targets: string[] }[] = []
  const releaseUnits: {
    id: string; feature: string; targets: string[]; switches: string[]; plannedVersion: string | null
    owners: string[]; bindings: Binding[]; dependsOn: string[]; featureDependencies: string[]; file: string
  }[] = []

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
      const matches = switches(id, binding, pages, rest)
      const at = file + ' · bindings[' + index + ']'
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

  // A channel inherited from a TOC section cannot be independently released
  // per page. Require an explicit linked unit covering every affected page.
  const mounts = new Map<string, string[]>()
  for (const page of pages) {
    for (const binding of page.bindings) {
      if (binding.kind !== 'channel' || !binding.line) continue
      const key = [binding.revision ?? '', binding.file, binding.line].join(':')
      const mounted = mounts.get(key) ?? []
      mounted.push(page.id)
      mounts.set(key, mounted)
    }
  }
  for (const [mount, targets] of mounts) {
    const units = new Set(targets.map(id => claims.get('toc/' + id)?.unit))
    if (units.size > 1) {
      const owner = targets.map(id => claims.get('toc/' + id)).find(Boolean)
      throw new Error(owner!.file + ' · ' + mount + ' · 共用目录开关，需完整关联到同一单元 · ' + targets.join(', '))
    }
  }
  const unassigned = pages.filter(page => !page.bindings.length ||
    page.bindings.some(b => !b.feature && (b.kind !== 'channel' || !claims.has('toc/' + page.id)))).map(p => p.id)
  const unassignedRest = rest.filter(r => !claims.has(r.id)).map(r => r.id)
  return { features, unassigned, unassignedRest, releaseUnits }
}
