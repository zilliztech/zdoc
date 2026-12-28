import * as z from 'zod'
import { FEATURE_ID } from '../features/schema.ts'
import { parseYaml } from '../shared-docs/core/yaml.ts'
import { TOC_PAGE_ID_PATTERN } from '../toc/core/schema.ts'

export type Binding = {
  key: string
  plannedVersion: string | null
  owners: string[]
  sourcePr?: number
} & (
  | { kind: 'feature' }
  | { kind: 'toc-page'; site: 'en'; page: string }
  | { kind: 'reference'; manual: 'rest'; page: string; segment?: string }
)

export interface Unit {
  id: string
  bindings: string[]
  dependsOn: string[]
}

export interface Group {
  id: string
  mode: 'standalone' | 'extend'
  file: string
  summary?: string
  dependsOn: string[]
  plannedVersion: string | null
  owners: string[]
  bindings: Binding[]
  units: Unit[]
}

const text = z.string().trim().min(1)
const featureId = z.string().regex(FEATURE_ID)
export const isReservedCommand = (id: string) => id === 'refresh' || id === 'undo'
const login = z.string().max(39).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, 'Expected a GitHub login without @')
const metadata = {
  planned_version: text.nullable().optional(),
  owners: z.array(login).superRefine((values, context) => {
    const seen = new Set<string>()
    values.forEach((value, index) => {
      const key = value.toLowerCase()
      if (seen.has(key)) context.addIssue({ code: 'custom', path: [index], message: 'Duplicate owner' })
      seen.add(key)
    })
  }).optional(),
}
const fields = { ...metadata, key: text.optional(), source_pr: z.int().positive().optional() }
const binding = z.discriminatedUnion('kind', [
  z.strictObject({ ...fields, kind: z.literal('feature') }),
  z.strictObject({ ...fields, kind: z.literal('toc-page'), site: z.literal('en'), page: z.string().regex(TOC_PAGE_ID_PATTERN) }),
  z.strictObject({
    ...fields, kind: z.literal('reference'), manual: z.literal('rest'),
    page: z.string().regex(/^(get|post|put|patch|delete|options|head|trace) \/[^\s?#]*$/, 'Expected a REST operation such as get /v2/projects'),
    segment: text.optional(),
  }),
])
const unit = z.strictObject({
  id: text,
  bindings: z.array(text).min(1),
  depends_on: z.array(text).default([]),
})
const common = {
  ...metadata,
  schema_version: z.literal(1),
  id: featureId.refine(id => !isReservedCommand(id), 'Reserved promotion command'),
  units: z.array(unit).default([]),
}
const declaration = z.discriminatedUnion('mode', [
  z.strictObject({
    ...common, mode: z.literal('standalone'), summary: text,
    depends_on: z.array(featureId).default([]), bindings: z.array(binding).min(1),
  }),
  z.strictObject({ ...common, mode: z.literal('extend'), bindings: z.array(binding).default([]) }),
])
type Config = z.infer<typeof declaration>
type Locate = (...path: (string | number)[]) => string
type Dependencies = Map<string, { dependsOn: readonly string[]; at(index: number): string }>

export function checkDependencies(graph: Dependencies, kind: 'feature' | 'unit') {
  const visiting = new Set<string>()
  const visited = new Set<string>()
  function visit(id: string) {
    if (visited.has(id)) return
    visiting.add(id)
    const node = graph.get(id)!
    const seen = new Set<string>()
    node.dependsOn.forEach((dependency, index) => {
      if (seen.has(dependency)) throw new Error(`${node.at(index)}: Duplicate ${kind} dependency ${dependency}`)
      if (!graph.has(dependency)) throw new Error(`${node.at(index)}: Unknown ${kind} dependency ${dependency}`)
      if (visiting.has(dependency)) {
        throw new Error(`${node.at(index)}: ${kind} dependency cycle: ${[...visiting, dependency].join(' -> ')}`)
      }
      seen.add(dependency)
      visit(dependency)
    })
    visiting.delete(id)
    visited.add(id)
  }
  for (const id of graph.keys()) visit(id)
}

function parseBindings(config: Config, at: Locate): Binding[] {
  const keys = new Set<string>()
  const targets = new Set<string>()
  const segmented = new Set<string>()
  return config.bindings.map(({ key, planned_version, owners, source_pr, ...target }, index) => {
    if (target.kind === 'feature' && config.mode !== 'extend') {
      throw new Error(`${at('bindings', index, 'kind')}: Only extend can bind its native feature`)
    }
    // Encode a tuple so field order, metadata and delimiters inside segments cannot change the identity.
    const parts = [config.id, target.kind]
    if (target.kind === 'toc-page') parts.push(target.site, target.page)
    if (target.kind === 'reference') {
      parts.push(target.manual, target.page)
      if (target.segment ? targets.has(JSON.stringify(parts)) : segmented.has(target.page)) {
        throw new Error(`${at('bindings', index)}: Overlapping REST page and segment for ${target.page}`)
      }
      if (target.segment) {
        segmented.add(target.page)
        parts.push(target.segment)
      }
    }
    const locator = JSON.stringify(parts)
    if (targets.has(locator)) throw new Error(`${at('bindings', index)}: Duplicate binding for ${locator}`)
    targets.add(locator)
    key ??= locator
    if (keys.has(key)) throw new Error(`${at('bindings', index, 'key')}: Duplicate binding key ${key}`)
    keys.add(key)
    return {
      ...target, key,
      plannedVersion: planned_version === undefined ? config.planned_version ?? null : planned_version,
      owners: owners ?? config.owners?.slice() ?? [],
      ...(source_pr === undefined ? {} : { sourcePr: source_pr }),
    }
  })
}

function parseUnits(config: Config, bindings: Binding[], at: Locate): Unit[] {
  const graph: Dependencies = new Map()
  const available = new Set(bindings.map(binding => binding.key))
  const assigned = new Set<string>()
  const units = config.units.map(({ id, bindings, depends_on }, index) => {
    if (graph.has(id)) throw new Error(`${at('units', index, 'id')}: Duplicate unit ${id}`)
    graph.set(id, { dependsOn: depends_on, at: i => at('units', index, 'depends_on', i) })
    bindings.forEach((key, i) => {
      if (!available.has(key)) throw new Error(`${at('units', index, 'bindings', i)}: Unknown binding ${key}`)
      if (assigned.has(key)) throw new Error(`${at('units', index, 'bindings', i)}: Already assigned binding ${key}`)
      assigned.add(key)
    })
    return { id, bindings, dependsOn: depends_on }
  })
  checkDependencies(graph, 'unit')
  return units
}

export function parseOwnership(
  files: ReadonlyMap<string, string>,
  native: ReadonlyMap<string, readonly string[]>,
): Group[] {
  const graph: Dependencies = new Map()
  for (const [id, dependsOn] of native) {
    if (isReservedCommand(id)) throw new Error(`releases/features/${id}.yaml: id: Reserved promotion command ${id}`)
    graph.set(id, { dependsOn, at: i => `releases/features/${id}.yaml:depends_on[${i}]` })
  }
  const groups: Group[] = []
  for (const file of [...files.keys()].sort()) {
    const parsed = parseYaml(files.get(file)!, 'PROMOTION_YAML_INVALID', { file })
    if ('errors' in parsed) {
      const { line, message } = parsed.errors[0]
      throw new Error(`${file}:${line}: ${message}`)
    }
    const { document } = parsed
    const at: Locate = (...path) => {
      const field = path.map(key => typeof key === 'number' ? `[${key}]` : `.${key}`).join('').slice(1)
      return `${file}:${document.line(path)}: ${field || 'document'}`
    }
    const result = declaration.safeParse(document.value)
    if (!result.success) {
      const issue = result.error.issues[0]
      const path = issue.path.map(key => typeof key === 'number' ? key : String(key))
      if (issue.code === 'unrecognized_keys') path.push(issue.keys[0])
      throw new Error(`${at(...path)}: ${issue.message}`)
    }
    const config = result.data
    const { id, mode } = config
    if (file !== `config/promotion/groups/${id}.yaml`) throw new Error(`${at('id')}: Filename must match ${id}`)
    if (mode === 'standalone') {
      if (native.has(id)) throw new Error(`${at('id')}: Cannot redefine native feature ${id}`)
      graph.set(id, { dependsOn: config.depends_on, at: i => at('depends_on', i) })
    } else if (!native.has(id)) {
      throw new Error(`${at('id')}: Missing native feature ${id}`)
    }
    const bindings = parseBindings(config, at)
    groups.push({
      id, mode, file, ...(mode === 'standalone' ? { summary: config.summary } : {}),
      dependsOn: [...graph.get(id)!.dependsOn],
      plannedVersion: config.planned_version ?? null, owners: config.owners ?? [],
      bindings, units: parseUnits(config, bindings, at),
    })
  }
  checkDependencies(graph, 'feature')
  return groups
}
