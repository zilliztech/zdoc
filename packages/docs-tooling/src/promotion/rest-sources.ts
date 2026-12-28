import { resolveJsonPointer } from '../reference/rest/componentGraph.js'
import type { RestGate, RestScan, RestUse } from './rest-types.ts'

const methods = new Set(['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace'])
const languages = ['en-US', 'zh-CN', 'ja-JP']
const origin = Symbol('gate source')
type Source = Pick<RestGate, 'file' | 'pointer'>
type Node = Record<string, unknown> & { [origin]?: Source }
type Kind = RestGate['kind'] | 'body' | 'schema'

function object(value: unknown): value is Node {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

// A sibling on a $ref wrapper can replace the mark from the referenced node.
// Keep its source attached through the same shallow spread as specLoader.
function indexMarks(value: unknown, file: string, writing: boolean, pointer = '') {
  if (!value || typeof value !== 'object') return
  if (object(value) && (writing || Object.hasOwn(value, 'x-next-channel'))) value[origin] = { file, pointer }
  for (const [key, child] of Object.entries(value)) {
    if (!child || typeof child !== 'object') continue
    indexMarks(child, file, writing, pointer + '/' + key.replaceAll('~', '~0').replaceAll('/', '~1'))
  }
}

function targetsCloud(node: Node) {
  const targets = node['x-include-target']
  return !targets || (Array.isArray(targets) ? targets.includes('zilliz') : targets === 'zilliz')
}

function visibleLanguages(node: Node, inherited: string[]) {
  if (!targetsCloud(node)) return []
  const filters = [node['x-include-langs'], node['x-target-lang']]
  return inherited.filter(lang => filters.every(scope =>
    !scope || (Array.isArray(scope) ? scope.includes(lang) : scope === lang)))
}

export function scanRestSources(files: ReadonlyMap<string, string>, { writing = false } = {}): RestScan {
  const issues: RestScan['issues'] = []
  const gates = new Map<Source, RestGate>()
  const fragments = new Map<string, Node>()
  const tags = new Map<string, Node>()
  const components: Record<string, Node> = Object.create(null)
  const merged = { components, paths: {} }
  for (const file of [...files.keys()].sort()) {
    try {
      const spec: unknown = JSON.parse(files.get(file)!)
      if (!object(spec) || (!object(spec.paths) && !object(spec.components) && !Array.isArray(spec.tags))) throw new Error()
      indexMarks(spec, file, writing)
      fragments.set(file, spec)
      if (Array.isArray(spec.tags)) {
        for (const tag of spec.tags) if (object(tag) && typeof tag.name === 'string') tags.set(tag.name, tag)
      }
      if (object(spec.paths)) merged.paths = { ...merged.paths, ...spec.paths }
      if (object(spec.components)) {
        for (const [key, entries] of Object.entries(spec.components)) {
          if (object(entries)) components[key] = { ...components[key], ...entries }
        }
      }
    } catch {
      issues.push({ file, reason: 'Invalid OpenAPI fragment' })
    }
  }

  // Resolve in the fragment first. Only references left over after local
  // expansion use the merged components. Cycles stop on this branch alone.
  function resolve(node: Node, scope: Node, active = new Set<Node>()) {
    while (Object.hasOwn(node, '$ref')) {
      const { $ref, ...siblings } = node
      let target: unknown = resolveJsonPointer(scope, $ref)
      if (target === undefined && scope !== merged) {
        scope = merged
        target = resolveJsonPointer(scope, $ref)
      }
      if (!object(target)) return { node, scope, active, unresolved: true }
      if (active.has(target)) break
      active = new Set(active).add(target)
      // An unmarked wrapper points at the shared switch when the target can
      // itself be staged. A bare schema root cannot carry a property switch.
      if (writing && !Object.hasOwn(siblings, 'x-next-channel') &&
          /\/(properties|parameters)\/[^/]+$/.test(target[origin]?.pointer ?? '')) delete siblings[origin]
      node = { ...target, ...siblings }
    }
    return { node, scope, active, unresolved: false }
  }

  for (const [file, spec] of fragments) {
    const missing = new Set<string>()
    function visit(raw: unknown, kind: Kind, use: RestUse, parent: ReturnType<typeof resolve>, download = false) {
      if (!object(raw)) return
      const resolved = resolve(raw, parent.scope, parent.active)
      const { node, unresolved } = resolved
      let allowed = visibleLanguages(node, use.languages)
      if (kind === 'operation') {
        const tag = Array.isArray(node.tags) && tags.get(node.tags[0])
        if (!tag) return
        allowed = visibleLanguages(tag, allowed)
        // specBundle selects v2 by tag and operation. It strips nested
        // target/language extensions without excluding the definitions.
        download = writing && targetsCloud(tag) && targetsCloud(node) &&
          ['get', 'post', 'put', 'delete', 'patch'].includes(use.method) && /\(V2\)|v2/.test(String(tag.name))
      }
      if (!allowed.length && !download) return
      if (unresolved) {
        const route = /^\/[\w./{}~-]{0,180}$/u.test(use.path) ? ' ' + use.path : ''
        missing.add(use.method.toUpperCase() + route)
      }
      use = { ...use, languages: allowed }
      if (kind === 'parameter' && typeof node.name === 'string' && typeof node.in === 'string') {
        use.parameter = { name: node.name, in: node.in }
      }
      const source = node[origin]
      // In writing mode gates are only a position index. The caller reads
      // the real mark (including an absent/invalid one) from the resolved op.
      const channel = writing ? 'include' : node['x-next-channel']
      if (source && kind !== 'body' && kind !== 'schema') {
        if (channel === 'include' || channel === 'exclude') {
          const gate = gates.get(source) ?? { ...source, kind, channel, uses: [] }
          gate.uses.push(use)
          gates.set(source, gate)
        } else {
          issues.push({ file: source.file, reason: 'Invalid OpenAPI x-next-channel' })
        }
      }

      // Only follow OpenAPI edges. An example or default can itself contain
      // "properties", "parameters" and even "$ref" as ordinary payload keys.
      const child = (value: unknown, type: Kind, ...parts: string[]) =>
        visit(value, type, { ...use, location: [...use.location, ...parts] }, resolved, download)
      if (kind === 'operation') {
        if (Array.isArray(node.parameters)) {
          node.parameters.forEach((param, i) => child(param, 'parameter', 'parameters', String(i)))
        }
        child(node.requestBody, 'body', 'requestBody')
        if (object(node.responses)) {
          for (const [code, response] of Object.entries(node.responses)) {
            if (!code.startsWith('x-')) child(response, 'body', 'responses', code)
          }
        }
      } else if (kind === 'body' || kind === 'parameter') {
        if (kind === 'parameter') child(node.schema, 'schema', 'schema')
        if (object(node.content)) {
          for (const [mime, media] of Object.entries(node.content)) {
            if (object(media)) child(media.schema, 'schema', 'content', mime, 'schema')
          }
        }
      } else {
        if (object(node.properties)) {
          for (const [key, field] of Object.entries(node.properties)) child(field, 'property', 'properties', key)
        }
        for (const key of ['items', 'additionalProperties', 'not']) child(node[key], 'schema', key)
        for (const key of ['allOf', 'oneOf', 'anyOf']) {
          const branches = node[key]
          if (Array.isArray(branches)) branches.forEach((branch, i) => child(branch, 'schema', key, String(i)))
        }
      }
    }

    if (!object(spec.paths)) continue
    for (const [path, item] of Object.entries(spec.paths)) {
      if (!object(item) || !path.startsWith('/')) continue
      const resolved = resolve(item, spec)
      if (resolved.unresolved) issues.push({ file, reason: 'Unresolved OpenAPI path item $ref' })
      for (const [key, operation] of Object.entries(resolved.node)) {
        const method = key.toLowerCase()
        if (methods.has(method)) visit(operation, 'operation', { method, path, location: [], languages }, resolved)
      }
    }
    for (const operation of missing) issues.push({ file, reason: `Unresolved OpenAPI $ref in ${operation}` })
  }
  return { gates: [...gates.values()], issues }
}
