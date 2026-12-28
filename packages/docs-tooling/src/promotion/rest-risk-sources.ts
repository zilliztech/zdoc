import { isDeepStrictEqual } from 'node:util'
import RefGen from '../reference/rest/refGen.js'
import { mergeSpecification, resolveRefs } from '../reference/rest/specLoader.js'
import { fragments, folder } from './rest-provenance.ts'
import { scanRestSources } from './rest-sources.ts'
import type { RestGate, RestUse } from './rest-types.ts'
import type { ScanIssue } from './types.ts'

export type Node = Record<string, unknown>
export const object = (value: unknown): value is Node =>
  !!value && typeof value === 'object' && !Array.isArray(value)
export function at(node: unknown, key: string): unknown {
  if (node && typeof node === 'object' && Object.hasOwn(node, key)) return (node as Node)[key]
}
export const route = (use: RestUse) => use.method.toUpperCase() + ' ' + use.path
export type SourceUse = RestUse & { baseUrls?: string[]; pathLevel?: true }
export function locator(use: SourceUse) {
  const position = use.parameter ? ['parameters', use.parameter.in, use.parameter.name, ...use.location.slice(2)] : [...use.location]
  if (use.baseUrls) position.push('x-base-url-target', ...use.baseUrls)
  return JSON.stringify([use.method, use.path, ...position])
}

// M1 indexes only marked nodes. Give its walker a private index copy with a
// marker at every candidate position. Never merge, project or infer visibility
// from this copy. A parameter $ref must retain its native component pointer.
function indexCopy(text: string) {
  const mark = (node: unknown) => {
    if (object(node)) node['x-next-channel'] = 'include'
  }
  const indexed = JSON.parse(text, (key, value) => {
    if (key === 'properties' && object(value)) Object.values(value).forEach(mark)
    if (key === 'parameters' && value && typeof value === 'object') {
      for (const param of Object.values(value)) if (!at(param, '$ref')) mark(param)
    }
    if (/^(get|post|put|patch|delete|options|head|trace)$/i.test(key)) mark(value)
    return value
  })
  // Let the same reference and locale walker enumerate path parameters for
  // every consumer. Restore native coordinates below; refGen itself does not
  // copy these entries into the operation's page payload.
  for (const item of Object.values(indexed.paths ?? {})) {
    if (!object(item) || !Array.isArray(item.parameters)) continue
    for (const [key, op] of Object.entries(item)) {
      if (/^(get|post|put|patch|delete|options|head|trace)$/.test(key) && object(op)) {
        op.parameters = [...(Array.isArray(op.parameters) ? op.parameters : []), ...item.parameters]
      }
    }
  }
  return JSON.stringify(indexed)
}

export function operation(spec: Node, use: RestUse) {
  const raw = at(at(spec.paths, use.path), use.method)
  if (object(raw)) return resolveRefs(raw, spec, new Set(), 0, { silentUnresolved: true }) as Node
}

const scoped = (node: Node) => {
  const targets = node['x-include-target']
  return Array.isArray(targets) && targets.includes('zilliz') && !targets.includes('milvus')
}

export interface Position {
  gate: Omit<RestGate, 'channel'> & { channel: RestGate['channel'] | undefined }
  use: SourceUse
  op: Node
  node: Node
  current: boolean
  next: boolean
  inherited: boolean
  required: boolean
  valid: boolean
}

function position(source: RestGate, use: SourceUse, op: Node, pathParams?: unknown[]): Position | undefined {
  const chain = [op]
  let node: unknown = op
  let required = false
  for (let i = 0; i < use.location.length; i++) {
    const edge = use.location[i]
    if (edge === 'properties' && i === use.location.length - 2) {
      const keys = at(node, 'required')
      required = Array.isArray(keys) && keys.includes(use.location[i + 1])
    }
    node = !i && use.pathLevel ? pathParams : at(node, edge)
    if (edge === 'properties' || edge === 'parameters') {
      node = at(node, use.location[++i])
      if (object(node)) chain.push(node)
    }
  }
  if (!object(node) || (source.kind === 'parameter' && !use.parameter)) return
  if (source.kind === 'parameter') required = node.required === true
  const marks = chain.map(parent => parent['x-next-channel'])
  // Only the original resolved node can supply M1's comparison channel.
  const channel = node['x-next-channel']
  const gate: Position['gate'] = { ...source, channel: channel === 'include' || channel === 'exclude' ? channel : undefined }
  const valid = chain.every((parent, i) => !marks[i] || !i || scoped(parent) || scoped(op)) &&
    !(channel && source.kind !== 'operation' && source.pointer.startsWith('/components/') && !scoped(node))
  const targets = use.parameter && chain[1]?.['x-base-url-target']
  const scopedUse = Array.isArray(targets) && targets.every(value => typeof value === 'string')
    ? { ...use, baseUrls: [...targets].sort() } : use
  return { gate, use: scopedUse, op, node, current: !marks.includes('include'), next: !marks.includes('exclude'),
    inherited: marks.slice(0, -1).includes('include'), required, valid }
}

export function revision(root: string, sha: string, side: 'base' | 'head', issues: ScanIssue[]) {
  const problem = (file: string, reason: string) => issues.push({ file, reason: side + ' 待核实 · ' + reason })
  let files: Map<string, string>
  try {
    files = fragments(root, sha)
  } catch (error) {
    if (error instanceof Error && error.message === 'Expected an exact commit') throw new Error('Expected an exact local ' + side + ' commit')
    problem(folder, '无法读取固定提交的 OpenAPI 片段')
    return
  }
  if (!files.size) {
    problem(folder, '缺少 OpenAPI 片段')
    if (side === 'head') return
  }
  let spec: Node = {}
  const index = new Map<string, string>()
  // Match loadSpecifications: expand local paths before merging component
  // dictionaries, then resolve outstanding references in the merged scope.
  for (const file of [...files.keys()].sort()) {
    try {
      const text = files.get(file)!
      index.set(file, indexCopy(text))
      const raw = JSON.parse(text)
      const part = { ...raw, paths: resolveRefs(raw.paths || {}, raw, new Set(), 0, { silentUnresolved: true }) }
      if (index.size > 1) mergeSpecification(spec, part)
      else spec = part
    } catch {
      problem(file, '无法解析或合并 OpenAPI 片段，请核对引用和重复定义')
      return
    }
  }
  // Invoke only the generator's pure validator. Its constructor would read
  // auxiliary metadata from the checkout and is unnecessary here.
  if (object(spec.paths) && Object.keys(spec.paths).length) {
    try {
      RefGen.prototype.validateSpec(spec)
    } catch {
      problem(folder, '生成器无法验证标签、通道位置或目标范围，请核对原生 OpenAPI 定义')
    }
    const tags = new Set(Array.isArray(spec.tags) ? spec.tags.map(tag => at(tag, 'name')) : [])
    for (const [path, item] of Object.entries(spec.paths)) {
      if (!object(item)) continue
      for (const [method, op] of Object.entries(item)) {
        if (/^(get|post|put|patch|delete|options|head|trace)$/.test(method) && !tags.has(at(at(op, 'tags'), '0'))) {
          problem(folder, method.toUpperCase() + ' ' + path + ' · 找不到适用的接口标签')
        }
      }
    }
  }
  const scan = scanRestSources(index)
  for (const issue of scan.issues) problem(issue.file, issue.reason)
  const positions = new Map<string, Position>()
  const bySource = new Map<RestGate, Position[]>()
  const originals = new Map<string, RestGate>()
  const operations = new Map<string, Node>()
  for (const gate of scan.gates) {
    for (const consumer of gate.uses) {
      let use: SourceUse = consumer
      let source = gate
      const opKey = route(use)
      if (!operations.has(opKey)) operations.set(opKey, operation(spec, use))
      const op = operations.get(opKey)
      let pathParams: unknown[]
      const params = Array.isArray(op?.parameters) ? op.parameters : []
      const inheritedIndex = Number(use.location[1]) - params.length
      if (use.parameter && inheritedIndex >= 0) {
        // OpenAPI lets an operation override a path parameter by (in, name).
        if (params.some(param => param.in === use.parameter.in && param.name === use.parameter.name)) continue
        const raw = at(at(spec.paths, use.path), 'parameters')
        pathParams = resolveRefs(raw, spec, new Set(), 0, { silentUnresolved: true })
        use = { ...use, pathLevel: true, location: ['parameters', String(inheritedIndex), ...use.location.slice(2)] }
        if (source.pointer.startsWith('/paths/')) {
          const from = '/' + use.method + '/parameters/' + consumer.location[1]
          source = { ...source, pointer: source.pointer.replace(from, '/parameters/' + inheritedIndex) }
        }
      }
      const entry = op && position(source, use, op, pathParams)
      const key = entry && locator(entry.use)
      if (!entry || positions.has(key)) {
        problem(source.file, opKey + ' · 定义缺失或位置重复，请核对 ' + source.pointer)
        continue
      }
      if (Object.hasOwn(entry.node, 'x-next-channel') && !entry.gate.channel) {
        problem(source.file, opKey + ' · 无效的 x-next-channel · ' + source.pointer)
      }
      positions.set(key, entry)
      const origin = JSON.stringify([source.file, source.pointer])
      if (!originals.has(origin)) originals.set(origin, source)
      const native = originals.get(origin)!
      if (!bySource.has(native)) bySource.set(native, [])
      bySource.get(native)!.push(entry)
    }
  }
  return { spec, files, positions, bySource }
}

// Adding a child does not rewrite each enclosing schema. Required membership
// is compared on the individual field, including changes to the parent list.
export function definition({ gate, node }: Position) {
  if (gate.kind === 'parameter') return node
  const omit = gate.kind === 'operation' ? ['parameters', 'requestBody', 'responses']
    : ['properties', 'required', 'oneOf', 'anyOf', 'allOf', 'items', 'additionalProperties']
  return Object.fromEntries(Object.entries(node).filter(([key]) => !omit.includes(key)))
}

export function changed(before: Position, after: Position) {
  return before.required !== after.required || before.current !== after.current || before.next !== after.next ||
    before.use.pathLevel !== after.use.pathLevel ||
    !isDeepStrictEqual(before.use.languages, after.use.languages) || !isDeepStrictEqual(definition(before), definition(after))
}
