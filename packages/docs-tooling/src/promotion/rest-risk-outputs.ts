import { isDeepStrictEqual } from 'node:util'
import { assertNoDanglingLocalRefs } from '../reference/rest/componentGraph.js'
import { buildPublicSpec } from '../reference/rest/specBundle.js'
import { resolveRefs } from '../reference/rest/specLoader.js'
import { readFiles } from './git.ts'
import { fieldPath, indexRestPages, restPageEvidence } from './rest-outputs.ts'
import { derivations } from './rest-provenance.ts'
import { at, locator, object, operation, route, type Node, type Position, type SourceUse } from './rest-risk-sources.ts'
import type { ScanIssue } from './types.ts'

const pageRoots = [
  'content/en/reference/api/restful', 'content/zh-CN/reference/api/restful',
  'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful',
]
// Paths relative to the Git repository, matching generate-openapi-static-assets.mjs.
const assets = [
  ['en-US', 'build/en/openapi/zilliz-v2.json'],
  ['zh-CN', 'build/zh-CN/openapi/zilliz-v2.json'],
  ['ja-JP', 'build/en/openapi/zilliz-v2-ja-JP.json'],
  ['ja-JP', 'build/en/ja-JP/openapi/zilliz-v2-ja-JP.json'],
]

type Projection = { definition: boolean; required: boolean; example: boolean }
type PageView = { current: Projection; next: Projection }
type Check = { language: string; operation: string; locator: string; status: 'matched' | 'unverified' | 'mismatch' | 'leak'; reason: string }
export type PageCheck = Check & { path?: string; local?: PageView; actual?: PageView }
export type AssetCheck = Check & { asset: string; local?: Projection; actual?: Projection }

function visibility(text: string): Projection {
  const data = text && JSON.parse(text)
  return { definition: !!data?.definition, required: !!data?.definition?.required, example: !!data?.examples?.length }
}

// Reuse M1's RestSpecs projection on the resolved operation in memory. This
// input is only a prediction. A Git page and its derivation are checked below.
export function project(position: Position, language: string) {
  const { use, op, gate } = position
  const { method, path: endpoint } = use
  const localized = at(at(op['x-i18n'], language), 'summary')
  const heading = String(language !== 'en-US' && localized || op.summary)
  const page = { language, method, endpoint, heading, specs: op, path: gate.file }
  const index = new Map([[JSON.stringify([language, method, endpoint]), [page]]])
  return restPageEvidence(index, gate, use, language, op, use)
}

function pageCheck(position: Position, language: string, pages: ReturnType<typeof indexRestPages>,
  proof: ReturnType<ReturnType<typeof derivations>>): PageCheck {
  const { gate, use, op } = position
  const check: PageCheck = { language, operation: route(use), locator: locator(use), status: 'unverified', reason: '' }
  if (use.pathLevel) return { ...check, reason: '路径级参数无法由操作级页面投影验证，待核实' }
  const local = project(position, language)
  if (local.status === 'verified') check.local = { current: visibility(local.current), next: visibility(local.next) }
  const actual = restPageEvidence(pages, gate, use, language, op, use)
  if (actual.path) check.path = actual.path
  if (actual.status === 'verified') {
    check.actual = { current: visibility(actual.current), next: visibility(actual.next) }
  } else if (actual.status === 'waiting-sync') {
    // A single stale example may expose a staged field even when the table
    // still matches. Project the parsed page separately, never search MDX.
    const page = pages.get(JSON.stringify([language, use.method, use.path]))?.[0]
    if (page && 'specs' in page) {
      const location = fieldPath(op, use.location, language)
      const node = location.reduce<unknown>(at, page.specs)
      const channel = at(node, 'x-next-channel')
      const output = project({ ...position, op: page.specs, use: { ...use, location },
        gate: { ...gate, channel: channel === 'include' || channel === 'exclude' ? channel : undefined } }, language)
      if (output.status === 'verified') check.actual = { current: visibility(output.current), next: visibility(output.next) }
    }
  }
  const applicable = use.languages.includes(language)
  const current = applicable && position.current
  const next = applicable && position.next
  if (!current && check.actual && Object.values(check.actual.current).some(Boolean)) {
    const cause = check.actual.current.example ? '示例' : '定义'
    return { ...check, status: 'leak', reason: '当前版页面投影的' + cause + '仍包含待发项，请核对作者修订' }
  }
  if (check.actual && (check.actual.current.definition !== current || check.actual.next.definition !== next)) {
    return { ...check, status: 'mismatch', reason: '页面的两版可见范围与来源不一致' }
  }
  if (actual.status !== 'verified') {
    check.status = actual.status === 'waiting-sync' ? 'mismatch' : 'unverified'
    check.reason = actual.reason
  } else if (proof.status !== 'verified') {
    check.reason = '页面生成记录待核实 · ' + proof.file
  } else {
    check.status = 'matched'
    check.reason = '提交内页面的两版投影与片段一致'
  }
  if (!current && check.local?.current.example) check.reason += '。本地推导的当前版示例含待发项'
  return check
}

function contains(value: unknown, path: string[]): boolean {
  if (!path.length) return value !== undefined
  const [edge, key] = path
  if (edge === 'properties') return contains(at(value, key), path.slice(2))
  if (edge === 'items') return Array.isArray(value) && value.some(item => contains(item, path.slice(1)))
  if (edge === 'additionalProperties') return object(value) && Object.values(value).some(v => contains(v, path.slice(1)))
  if (['allOf', 'anyOf', 'oneOf'].includes(edge)) return contains(value, path.slice(2))
  return false
}

function hasSample(node: unknown, path: string[]) {
  const examples = at(node, 'examples')
  const values = object(examples) ? Object.values(examples).map(example => at(example, 'value')) : []
  return [at(node, 'example'), at(node, 'default'), ...values].some(value => contains(value, path))
}

function parameters(value: unknown): Node[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || !value.every(object)) throw new Error()
  return value
}

function sameParameter(left: Node, right: Node) {
  return left.in === right.in && left.name === right.name
}

// OpenAPI path parameters apply to every operation except where explicitly
// overridden. Compare the effective operation, including inherited $refs.
function downloadOperation(spec: Node, use: SourceUse) {
  const op = operation(spec, use)
  const inherited = at(at(spec.paths, use.path), 'parameters')
  if (!op || inherited === undefined) return op
  const own = parameters(op.parameters)
  const path = parameters(resolveRefs(inherited, spec, new Set(), 0, { silentUnresolved: true }))
  const extra = path.filter(p => !own.some(other => sameParameter(p, other)))
  return extra.length ? { ...op, parameters: [...own, ...extra] } : op
}

// The bundler removes staged parameters before stripping x-base-url-target.
// Map surviving same-name variants in source order. For a hidden variant,
// account for the public siblings before attributing an extra occurrence.
function downloadParameter(op: Node, position: Position, expected?: Node) {
  const { use } = position
  const matches = (value?: Node) => parameters(value?.parameters).filter(p =>
    p.name === use.parameter?.name && p.in === use.parameter?.in)
  const candidates = matches(op)
  const variants = matches(position.op)
  if (use.pathLevel || !variants.some(p => p['x-base-url-target'])) return candidates[0]
  const source = parameters(position.op.parameters)[Number(use.location[1])]
  const survivors = variants.filter(param => param['x-next-channel'] !== 'include')
  const index = survivors.indexOf(source)
  if (index >= 0) return candidates[index]
  if (candidates.length <= survivors.length) return
  const peers = matches(expected)
  for (const peer of peers.slice(0, survivors.length)) {
    const found = candidates.findIndex(p => isDeepStrictEqual(p, peer))
    if (found >= 0) candidates.splice(found, 1)
  }
  return candidates[0]
}

// Static JSON has no runtime switch. Inspect the actual keys (even if a
// surviving x-next-channel says otherwise), plus required and example data
// independently of the definition. Follow the exact body, status and branch.
function inspect(op: Node | undefined, position: Position, expected?: Node): Projection {
  const { use, gate } = position
  const result = { definition: !!op, required: false, example: false }
  if (!op || gate.kind === 'operation') return result
  let node: unknown = op
  const path = use.location
  for (let i = 0; i < path.length; i++) {
    const key = path[i]
    if (!i && key === 'parameters') {
      node = downloadParameter(op, position, expected)
      result.required = at(node, 'required') === true
      i++
    } else {
      if (key === 'schema') result.example ||= hasSample(node, path.slice(i + 1))
      if (key === 'properties') {
        const name = path[++i]
        const required = at(node, 'required')
        if (required !== undefined && !Array.isArray(required)) throw new Error()
        if (i === path.length - 1) result.required = Array.isArray(required) && required.includes(name)
        node = at(at(node, key), name)
      } else node = at(node, key)
    }
    result.example ||= hasSample(node, path.slice(i + 1))
  }
  result.definition = node !== undefined
  return result
}

function loadDownloads(root: string, head: string, spec: Node) {
  const local = new Map<string, Node>()
  const actual = new Map<string, Node>()
  for (const lang of new Set(assets.map(([language]) => language))) {
    try {
      local.set(lang, buildPublicSpec(spec, { target: 'zilliz', version: 'v2', lang }))
    } catch { /* Report the affected paths separately below. */ }
  }
  // Read the four paths together. If the Git reader rejects one blob,
  // isolate that path without discarding the other three observations.
  let files: Map<string, string> | undefined
  try {
    files = readFiles(root, head, assets.map(([, asset]) => asset))
  } catch { /* Retry each independent read below. */ }
  for (const [, asset] of assets) {
    try {
      const text = (files ?? readFiles(root, head, [asset])).get(asset)
      if (!text) continue
      const parsed = JSON.parse(text)
      if (!object(parsed?.paths) || typeof parsed.openapi !== 'string') continue
      assertNoDanglingLocalRefs(parsed)
      actual.set(asset, parsed)
    } catch { /* A missing or invalid artifact cannot stand in for its sibling. */ }
  }
  return (position: Position, language: string, asset: string): AssetCheck => {
    const check: AssetCheck = { asset, language, operation: route(position.use), locator: locator(position.use),
      status: 'unverified', reason: '' }
    const expected = local.get(language)
    const found = actual.get(asset)
    try {
      const sourceOp = expected && downloadOperation(expected, position.use)
      const actualOp = found && downloadOperation(found, position.use)
      if (expected) check.local = inspect(sourceOp, position, sourceOp)
      if (found) check.actual = inspect(actualOp, position, sourceOp)
      if (!position.current && check.actual && Object.values(check.actual).some(Boolean)) {
        const exposed = [check.actual.definition && '定义', check.actual.required && 'required', check.actual.example && '示例']
        return { ...check, status: 'leak', reason: '当前版下载含待发项 · ' + exposed.filter(Boolean).join('、') }
      }
      if (position.use.pathLevel) return { ...check, reason: '路径级参数不在操作级下载生成范围内，待核实' }
      if (!expected || !found) {
        check.reason = !found ? '缺少下载 JSON 或引用无效，待核实' : '无法从片段重建下载，待核实'
      } else if (!isDeepStrictEqual(sourceOp, actualOp)) {
        check.status = 'mismatch'
        check.reason = '下载中的接口、必填关系或示例与本地推导不一致'
      } else {
        check.status = 'matched'
        check.reason = '提交内下载的接口与本地推导一致'
      }
      if (!position.current && check.local && Object.values(check.local).some(Boolean)) check.reason += '。本地推导仍含待发项'
    } catch {
      check.reason = '无法核对下载中的引用、参数或必填关系'
    }
    return check
  }
}

export function outputs(root: string, head: string, files: Map<string, string>, spec: Node, issues: ScanIssue[]) {
  let pages = indexRestPages(new Map())
  try {
    pages = indexRestPages(readFiles(root, head, pageRoots, file => file.endsWith('.mdx')))
  } catch {
    issues.push({ file: pageRoots.join(' · '), reason: '候选提交中的 REST 页面待核实' })
  }
  const proof = derivations(root, head, files)
  const download = loadDownloads(root, head, spec)
  return (positions: Position[]) => {
    const views: PageCheck[] = []
    const downloads: AssetCheck[] = []
    for (const position of positions) {
      for (const language of position.pageLanguages) views.push(pageCheck(position, language, pages, proof(language)))
      // The v2 bundler selects by target and tag, not by page language.
      const tag = at(position.op.tags, '0')
      if (typeof tag === 'string' && (tag.includes('(V2)') || tag.includes('v2'))) {
        for (const [language, asset] of assets) downloads.push(download(position, language, asset))
      }
    }
    return { views, downloads }
  }
}
