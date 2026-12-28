import { isDeepStrictEqual } from 'node:util'
import { JSON_SCHEMA, load } from 'js-yaml'
import { resolveIncludeSpans } from '../reference/rest/includeSpans.js'
import { resolveNextChannel } from '../reference/rest/refGen.js'
import type { Evidence } from './additional.ts'
import type { RestGate, RestUse } from './rest-types.ts'

type Node = Record<string, unknown>
type Page = { path: string } & (
  | { specs: Node; heading: string; language: string; method: string; endpoint: string }
  | { reason: string }
)
type Channel = 'current' | 'next'
const roots = {
  'content/en/reference/api/restful/restful/': 'en-US',
  'content/zh-CN/reference/api/restful/restful/': 'zh-CN',
  'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful/': 'ja-JP',
}
const identity = (language: string, method: string, endpoint: string) => JSON.stringify([language, method, endpoint])
const object = (value: unknown): value is Node => !!value && typeof value === 'object' && !Array.isArray(value)
const fields = (value: unknown) => object(value) ? value : {}
const localized = (node: Node, lang: string) => fields(fields(node['x-i18n'])[lang])
const summary = (node: Node, lang: string) => (lang !== 'en-US' && localized(node, lang).summary) || node.summary
const description = (node: Node, lang: string) =>
  resolveIncludeSpans(localized(node, lang).description || node.description || '', 'zilliz').replaceAll('<br>', '<br/>')

class Gap extends Error {}

function mark(node: Node) {
  const value = node['x-next-channel']
  if (value !== undefined && value !== 'include' && value !== 'exclude') throw new Gap('REST 通道标记无效')
  return value
}

// Read only the reference.mdx template. Never import, compile or evaluate a dev blob.
function readPage(path: string, text: string, lang: string, method: string, endpoint: string): Page {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)
  if (!match) return { path, reason: 'REST 页面缺少 frontmatter' }
  const [heading, component, render, data, url, verb, ...extra] = match[2].split('\n').filter(line => line.trim())
  if (component !== "import RestSpecs from '@site/src/components/RestSpecs';" ||
      render !== '<RestSpecs specs={specs} endpoint={endpoint} method={method} target="zilliz" lang="' + lang + '" />' ||
      !data?.startsWith('export const specs = ') || url !== 'export const endpoint = "' + endpoint + '"' ||
      verb !== 'export const method = "' + method + '"' || extra.length) {
    return { path, reason: 'REST 页面语言、组件或导出格式无效' }
  }
  try {
    const raw = data.slice('export const specs = '.length)
    const specs: unknown = JSON.parse(raw)
    // refGen emits compact JSON. A round trip also rejects duplicate keys.
    if (!object(specs) || JSON.stringify(specs) !== raw || typeof specs.summary !== 'string') {
      return { path, reason: 'REST 页面 specs 无效' }
    }
    const meta = fields(load(match[1], { schema: JSON_SCHEMA }))
    const sidebar = fields(meta.sidebar_custom_props)
    const channel = resolveNextChannel(mark(specs)) ?? undefined
    if (meta.channel !== channel || sidebar.channel !== channel) {
      return { path, reason: 'REST 页面、侧栏和操作通道不一致' }
    }
    const title = meta.sidebar_label
    const version = path.includes('/v1/') ? 'V1' : 'V2'
    if (typeof title !== 'string' || heading !== '# ' + title || !title.includes(version) ||
        (meta.title !== title + ' | RESTful' && meta.title !== title + '| RESTful') ||
        !isDeepStrictEqual(sidebar.badges, [method]) || meta.slug !== '/restful/' + path.split('/').at(-1)!.slice(0, -4)) {
      return { path, reason: 'REST 页面标题、路径或方法与元数据不符' }
    }
    return { path, specs, language: lang, method, endpoint, heading: title.replace(/ *[(（]V[12][)）]$/, '') }
  } catch {
    return { path, reason: 'REST 页面 frontmatter 或 specs 无法解析' }
  }
}

export function indexRestPages(files: ReadonlyMap<string, string>): ReadonlyMap<string, Page[]> {
  const pages = new Map<string, Page[]>()
  for (const [path, raw] of files) {
    const lang = Object.entries(roots).find(([root]) => path.startsWith(root))?.[1]
    if (!lang || !path.endsWith('.mdx')) continue
    const text = raw.replaceAll('\r\n', '\n')
    const method = /^export const method = "([a-z]+)"$/m.exec(text)?.[1]
    const endpoint = /^export const endpoint = "(\/[^"\n]+)"$/m.exec(text)?.[1]
    if (!method || !endpoint) continue
    const key = identity(lang, method, endpoint)
    const matches = pages.get(key) ?? []
    matches.push(readPage(path, text, lang, method, endpoint))
    pages.set(key, matches)
  }
  return pages
}

/** Enumerate parsed MDX payloads, retaining each consumer's locale and file for historical scans. */
export function generatedRestOperations(index: ReturnType<typeof indexRestPages>) {
  return [...index.values()].flatMap(pages => pages.filter(page => 'specs' in page).map(page => ({
    language: page.language, method: page.method, path: page.endpoint, file: page.path, operation: page.specs,
  })))
}

const includes = (scope: unknown, value: string) =>
  scope === undefined || (Array.isArray(scope) ? scope.includes(value) : scope === value)
const applicable = (node: Node, lang: string) =>
  includes(node['x-include-langs'], lang) && includes(node['x-include-target'], 'zilliz') && includes(node['x-target-lang'], lang)
const visible = (node: Node, channel: Channel) => mark(node) !== (channel === 'next' ? 'exclude' : 'include')

function list(value: unknown): Node[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || !value.every(object)) throw new Gap('REST 参数或分支列表无效')
  return value
}

function options(node: Node, key: string, lang: string) {
  return list(node[key]).filter(item => includes(item['x-include-langs'], lang))
}

// refGen filters arrays and properties by x-include-langs, but leaves
// examples maps intact. RestSpecs selects their entries by x-target-lang.
function namedExample(item: Node, lang: string, writing: boolean) {
  if (!writing) return applicable(item, lang)
  return includes(item['x-include-target'], 'zilliz') &&
    (item['x-target-lang'] === undefined || item['x-target-lang'] === lang)
}

function parameter(node: Node, lang: string, writingOp?: Node) {
  if (!object(node.schema) || typeof node.schema.type !== 'string' || typeof node.name !== 'string' ||
      !['header', 'path', 'query'].includes(String(node.in)) || (!writingOp && node['x-base-url-target'])) {
    throw new Gap('无法核实该参数的位置、类型或基础 URL 限制')
  }
  const chosen = Object.values(fields(node.examples)).find(item => object(item) && namedExample(item, lang, !!writingOp))
  const example = localized(node, lang).example ?? fields(chosen).value ?? node.example
  const headerExample = node.in === 'header' && node.example !== example ? node.example : undefined
  return { name: node.name, in: node.in, description: description(node, lang), required: !!node.required,
    type: node.schema.type, enum: node.schema.enum, example, headerExample,
    ...(writingOp ? { baseUrls: baseKeys(writingOp, lang).filter(key => includes(node['x-base-url-target'], key)).sort() } : {}) }
}

// Project the fields rendered by RestSpecs. Lifecycle keys and other locales never appear in these views.
function schemaView(node: Node, lang: string, channel: Channel): Node {
  if (node.allOf || node.$ref) throw new Gap('无法核实组合或递归引用的字段展示')
  const result: Node = { type: node.type, description: description(node, lang), label: node['x-tab-label'] ?? node.label }
  if (node.type === 'object') {
    const properties = Object.entries(fields(node.properties)).filter(([, prop]) =>
      object(prop) && applicable(prop, lang) && visible(prop, channel))
    result.properties = Object.fromEntries(properties.map(([name, prop]) => [name, schemaView(fields(prop), lang, channel)]))
    result.required = properties.map(([name]) => name).filter(name => Array.isArray(node.required) && node.required.includes(name))
  } else if (node.type === 'array') {
    result.items = schemaView(fields(node.items), lang, channel)
  } else if (node.oneOf || node.anyOf) {
    const key = node.oneOf ? 'oneOf' : 'anyOf'
    result[key] = list(node[key]).filter(option => applicable(option, lang)).map(option => schemaView(option, lang, channel))
  } else {
    if (!node.type) throw new Gap('缺少可展示的 REST 字段类型')
    Object.assign(result, { format: node.format, enum: node.enum, minimum: node.minimum, maximum: node.maximum,
      default: node.default, example: localized(node, lang).example || node.example })
  }
  return result
}

const jsonMedia = (body: unknown) => fields(fields(fields(body).content)['application/json'])

// RestSpecs renders JSON samples separately from the channel-filtered schema.
// Follow just this field's value through each array, never matching by leaf name.
function sampleAt(value: unknown, path: string[]): unknown {
  if (!path.length) return value
  const [edge, name] = path
  if (edge === 'items') {
    if (!Array.isArray(value)) return
    const items = value.map(item => sampleAt(item, path.slice(1)))
    return items.some(item => item !== undefined) ? items : undefined
  }
  if (edge === 'properties') return object(value) && Object.hasOwn(value, name) ? sampleAt(value[name], path.slice(2)) : undefined
  return sampleAt(value, path.slice(2))
}

type Sample = { label: unknown; value: unknown; option?: number }
function examples(media: Node, request: boolean, lang: string, path: string[], writing: boolean): Sample[] {
  if (request && media.example) {
    const value = sampleAt(media.example, path)
    return value === undefined ? [] : [{ label: 'example', value }]
  }
  const schema = fields(media.schema)
  const choice = schema.anyOf ? 'anyOf' : 'oneOf'
  if (!path.length && schema[choice]) {
    return options(schema, choice, lang).flatMap((item, index) => applicable(item, lang)
      ? examples(media, request, lang, [choice, String(index)], writing).map(sample => ({ option: index + 1, ...sample }))
      : [])
  }
  const branch = path[0] === 'oneOf' || path[0] === 'anyOf' ? Number(path[1]) : undefined
  const target = request ? 'x-target-request' : 'x-target-response'
  let entries = Object.entries(fields(media.examples)).filter(([, item]) =>
    object(item) && namedExample(item, lang, writing) && includes(item[target], 'OPTION ' + ((branch ?? 0) + 1)))
  if (!request && branch !== undefined) {
    const option = options(schema, path[0], lang)[branch]
    const label = String(option['x-tab-label'] ?? option.label ?? 'OPTION ' + (branch + 1)).trim().toLowerCase()
    const matching = entries.filter(([key, raw]) => {
      const item = fields(raw)
      return !item[target] && String(item.summary ?? item['x-tab-label'] ?? 'OPTION ' + key).trim().toLowerCase() === label
    })
    if (matching.length) entries = matching
  }
  const samples = entries.map(([key, raw]) => {
    const item = fields(raw)
    if (!Object.hasOwn(item, 'value')) throw new Gap('REST 示例缺少可核实的内联内容')
    return { label: item.summary ?? item['x-tab-label'] ?? key, value: sampleAt(item.value, path) }
  })
  return samples.filter(sample => sample.value !== undefined)
}

function requestSamples(op: Node, lang: string) {
  if (jsonMedia(op.requestBody).example) return []
  return list(op['x-request-examples']).filter(item => applicable(item, lang))
}

// ExampleRequests prints the exports above the curl command. Only include
// variables referenced by this parameter, leaving other query examples independent.
function querySamples(item: Node, name: string) {
  return new URLSearchParams(String(item.query ?? '')).getAll(name).map(value => {
    const names = new Set(Array.from(value.matchAll(/\$(?:\{([A-Za-z_]\w*)\}|([A-Za-z_]\w*))/g), m => m[1] ?? m[2]))
    if (!names.size) return value
    const entries = Object.entries(fields(item.exports)).filter(([key]) => names.has(key))
    return { value, exports: Object.fromEntries(entries) }
  })
}

function baseKeys(op: Node, lang: string) {
  return options(op, 'x-base-urls', lang).map(item => item.key).filter((key): key is string => typeof key === 'string')
}

function parameterApplies(param: Node, lang: string, writing: boolean) {
  return writing ? includes(param['x-include-langs'], lang) && includes(param['x-include-target'], 'zilliz')
    : applicable(param, lang)
}

function visibleParameters(op: Node, lang: string, channel: Channel, writing = false) {
  const bases = writing ? baseKeys(op, lang) : [list(op['x-base-urls'])[0]?.key]
  return list(op.parameters).filter(param => parameterApplies(param, lang, writing) && visible(param, channel) &&
    (!param['x-base-url-target'] || bases.some(base => typeof base === 'string' && includes(param['x-base-url-target'], base))))
}

// A hidden query parameter may still occur in a manually written curl. Only
// count tabs that render the request and have no public same-name parameter
// of their own to account for that query.
function exposesQuery(op: Node, lang: string, channel: Channel, name: string) {
  const bases = baseKeys(op, lang)
  const params = visibleParameters(op, lang, channel, true)
  return (bases.length ? bases : ['']).some(key => {
    const shown = params.filter(p => includes(p['x-base-url-target'], key))
    return (op.requestBody || shown.length > 0) && !shown.some(p => p.in === 'query' && p.name === name)
  })
}

function operationView(op: Node, lang: string, channel: Channel, writing = false) {
  const parameters = visibleParameters(op, lang, channel, writing)
  const requests = parameters.length || op.requestBody ? requestSamples(op, lang) : []
  function body(node: unknown, request: boolean) {
    const media = jsonMedia(node)
    return { description: request ? undefined : description(fields(node), lang),
      schema: object(media.schema) ? schemaView(media.schema, lang, channel) : undefined,
      examples: request && requests.length ? [] : examples(media, request, lang, [], writing) }
  }
  const responses = Object.entries(fields(op.responses)).filter(([code]) => /^([1-5]\d\d|default)$/.test(code))
  return { summary: summary(op, lang), description: description(op, lang),
    parameters: parameters.map(param => parameter(param, lang, writing ? op : undefined)),
    requestBody: op.requestBody ? body(op.requestBody, true) : undefined,
    responses: Object.fromEntries(responses.map(([code, response]) => [code, body(response, false)])),
    requests: requests.map(item => ({
      label: item.summary ?? item['x-tab-label'], query: item.query, exports: item.exports,
    })) }
}

// Translate the source array positions through refGen's language filter. The
// runtime's separate target filter retains the original generated tab indices.
export function fieldPath(operation: Node, location: string[], lang: string) {
  let node: unknown = operation
  return location.map(key => {
    if (Array.isArray(node)) {
      const index = Number(key)
      const before = node.slice(0, index).filter(item => includes(fields(item)['x-include-langs'], lang))
      node = node[index]
      return String(before.length)
    }
    node = fields(node)[key]
    return key
  })
}

type WritingScope = { baseUrls?: string[] }

function select(op: Node, kind: RestGate['kind'], use: RestUse, lang: string, location: string[], writing?: WritingScope) {
  if (!applicable(op, lang)) return
  const parents = [op]
  let present = true
  let currentPeers: Node[] = []
  let samples: unknown[] = []
  let view: (channel: Channel) => Node = channel => operationView(op, lang, channel, !!writing)
  if (kind === 'parameter') {
    const named = list(op.parameters).filter(param => parameterApplies(param, lang, !!writing) &&
      param.name === use.parameter?.name && param.in === use.parameter?.in)
    const matches = named.filter(param => {
      if (!writing) return true
      const targets = param['x-base-url-target']
      if (targets === undefined) return !writing.baseUrls
      if (!Array.isArray(targets) || !targets.every(key => typeof key === 'string')) throw new Gap('基础 URL 限制无效')
      return isDeepStrictEqual([...targets].sort(), writing.baseUrls)
    })
    // Keep the exact staged definition for provenance, even if a stale
    // page also contains a public copy with precisely the same targets.
    const exact = writing && matches.length > 1 ? matches.filter(param => mark(param) === 'include') : matches
    if (matches.length > 1 && exact.length !== 1) throw new Gap('REST 参数名称和位置重复')
    if (!matches.length && !writing) return
    if (matches.length) {
      const [param] = exact
      const targets = writing?.baseUrls
      if (targets && !baseKeys(op, lang).some(key => targets.includes(key))) {
        throw new Gap('无法核实参数适用的基础 URL')
      }
      parents.push(param)
      view = () => parameter(param, lang, writing ? op : undefined)
    } else present = false
    // RestSpecs renders every parameter enabled on the selected tab. An
    // unrestricted sibling also applies when there is no tab selector.
    if (writing && use.languages.includes(lang)) {
      const bases = baseKeys(op, lang).filter(key => !writing.baseUrls || writing.baseUrls.includes(key))
      currentPeers = named.filter(param => visible(param, 'current') &&
        ((!writing.baseUrls && !param['x-base-url-target']) || bases.some(key => includes(param['x-base-url-target'], key))))
    }
    const query = use.parameter
    if (query?.in === 'query') {
      samples = requestSamples(op, lang).flatMap(item => querySamples(item, query.name))
    }
  }
  if (kind === 'property') {
    const request = location[0] === 'requestBody'
    const start = request ? 1 : 2
    if ((!request && (location[0] !== 'responses' || !/^([1-5]\d\d|default)$/.test(location[1]))) ||
        location.slice(start, start + 3).join('/') !== 'content/application/json/schema') {
      throw new Gap('RestSpecs 不展示该参数、状态码或媒体类型下的字段')
    }
    const media = jsonMedia(request ? op.requestBody : fields(op.responses)[location[1]])
    const path = location.slice(start + 3)
    const branches: unknown[] = []
    let node = fields(media.schema)
    let required = false
    for (let i = 0; i < path.length; i++) {
      const key = path[i]
      if (key === 'properties') {
        if (node.type !== 'object' && node.properties) throw new Gap('无法确认父对象的字段展示')
        const name = path[++i]
        required = Array.isArray(node.required) && node.required.includes(name)
        node = fields(fields(node.properties)[name])
        parents.push(node)
      } else if (key === 'items') {
        if (path[i - 2] !== 'properties') throw new Gap('无法核实顶层或多维数组元素的实际展示')
        if (node.type !== 'array') return
        node = fields(node.items)
      } else if (key === 'anyOf' || key === 'oneOf') {
        const index = Number(path[++i])
        node = options(node, key, lang)[index]
        branches.push(node?.['x-tab-label'] ?? node?.label ?? 'OPTION ' + (index + 1))
      } else throw new Gap('无法核实该 REST 组合或动态属性路径')
      if (!node || !Object.keys(node).length || !applicable(node, lang)) {
        if (!writing) return
        // refGen can remove the entire definition for this language. The
        // example section still renders independently on the operation page.
        present = false
        break
      }
    }
    view = channel => ({ branches, field: path.at(-1), required, definition: schemaView(node, lang, channel) })
    if (!request || !requestSamples(op, lang).length) samples = examples(media, request, lang, path, !!writing)
  }

  function project(channel: Channel) {
    if (!visible(op, channel)) return
    let definition = present && parents.every(parent => visible(parent, channel)) ? view(channel) : undefined
    if (!definition && channel === 'current' && currentPeers.length) {
      definition = { required: currentPeers.some(param => param.required), parameters: currentPeers.map(p => parameter(p, lang, op)) }
    }
    if (!definition && !samples.length) return
    if (writing && !definition && kind === 'parameter' && use.parameter?.in === 'query' &&
        !exposesQuery(op, lang, channel, use.parameter.name)) return
    // The whole request section disappears with its last visible parameter unless it has a body.
    if (kind === 'parameter' && !op.requestBody && !visibleParameters(op, lang, channel, !!writing).length) return
    return { operation: use.method.toUpperCase() + ' ' + use.path, location: use.parameter ?? location, definition, examples: samples }
  }
  const gates = present ? parents.map(mark) : [mark(op)]
  // Opposing gates conceal a definition in both views. Check its freshness
  // separately without including any of it in the visible diff.
  const hidden = gates.includes('include') && gates.includes('exclude')
    ? view(gates.at(-1) === 'include' ? 'next' : 'current') : undefined
  return { gates, hidden, current: project('current'), next: project('next') }
}

export function restPageEvidence(index: ReturnType<typeof indexRestPages>, gate: RestGate, use: RestUse,
  language: string, operation: unknown, writing?: WritingScope): Evidence & { observed?: { current: string; next: string } } {
  const base = { product: 'REST 页面', language }
  const pages = index.get(identity(language, use.method, use.path))
  if (!pages?.length) return { ...base, status: 'unverified', reason: '缺少对应语言、方法和路径的 REST 页面' }
  if (pages.length !== 1) return { ...base, status: 'unverified', reason: '同一语言、方法和路径对应多个 REST 页面' }
  const [page] = pages
  const output = { ...base, path: page.path }
  if ('reason' in page) return { ...output, status: 'unverified', reason: page.reason }
  try {
    if (!object(operation) || (!writing && !use.languages.includes(language)) || (gate.kind === 'parameter' && !use.parameter)) {
      throw new Gap('无法核实 REST 来源或适用语言')
    }
    const location = fieldPath(operation, use.location, language)
    const source = select(operation, gate.kind, use, language, location, writing)
    if (!source || (use.languages.includes(language) && source.gates.at(-1) !== gate.channel)) {
      throw new Gap('REST 来源位置与标记不一致')
    }
    const actual = select(page.specs, gate.kind, use, language, location, writing)
    // Preserve the actual projection for the writing check. Re-selecting a
    // stale parameter by its source array index can pick a different tab.
    const text = (value: unknown) => value ? JSON.stringify(value, null, 2) : ''
    const stale = (reason: string) => ({ ...output, status: 'waiting-sync' as const, reason,
      ...(writing && actual ? { observed: { current: text(actual.current), next: text(actual.next) } } : {}) })
    if (!actual) return stale('REST 页面缺少该位置的适用定义')
    if (gate.kind === 'operation' && page.heading !== summary(operation, language)) return stale('REST 操作标题与来源不符')
    if (!isDeepStrictEqual(source.gates, actual.gates)) return stale('REST 定义或上层通道与来源不符')
    if (!isDeepStrictEqual(source.current?.examples, actual.current?.examples) ||
        !isDeepStrictEqual(source.next?.examples, actual.next?.examples)) return stale('REST 相关示例与来源不符')
    if (!isDeepStrictEqual(source, actual)) return stale('REST 页面定义或必填项与来源不符')
    return { ...output, status: 'verified', current: text(actual.current), next: text(actual.next) }
  } catch (error) {
    return { ...output, status: 'unverified', reason: error instanceof Gap ? error.message : '无法解析 REST 定义或示例' }
  }
}
