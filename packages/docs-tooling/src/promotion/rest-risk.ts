import { isDeepStrictEqual } from 'node:util'
import { sha256Hex } from '../cloud-docs/core/types.ts'
import { outputs, project, type AssetCheck, type PageCheck } from './rest-risk-outputs.ts'
import { changed, definition, locator, object, revision, route, type Node, type Position, type SourceUse } from './rest-risk-sources.ts'
import type { RestGate } from './rest-types.ts'
import type { ScanIssue } from './types.ts'

type Use = SourceUse & Pick<Position, 'current' | 'next' | 'required' | 'inherited'> & {
  change: 'added' | 'updated' | 'unchanged'
}

export interface RestRiskItem extends Pick<RestGate, 'file' | 'pointer' | 'kind'> {
  id: string
  fingerprint: string
  label: string
  change: 'added' | 'updated'
  /** Effective definition visibility inferred from source, never deployment evidence. */
  current: boolean
  next: boolean
  uses: Use[]
  views: PageCheck[]
  downloads: AssetCheck[]
  status: 'review' | 'unverified' | 'preview'
  reason: string
  fix: string
}

function label(use: SourceUse) {
  const position = use.parameter ? [use.parameter.in, use.parameter.name, ...use.location.slice(2)] : use.location
  return [route(use), ...position, ...(use.baseUrls ?? [])].join(' · ')
}

function examples(position: Position) {
  return position.pageLanguages.map(language => {
    const view = project(position, language)
    if (view.status !== 'verified') return view.reason
    return [view.current, view.next].map(text => text && JSON.parse(text).examples)
  })
}

// A field hint accounts only for that field's part of a sample. Keep edits
// to other values and to example metadata visible in mixed writing PRs.
function omitField(value: unknown, path: string[]) {
  const [edge, key, ...rest] = path
  if (edge === 'items' && Array.isArray(value)) {
    for (const item of value) omitField(item, path.slice(1))
  } else if (edge === 'properties' && object(value) && Object.hasOwn(value, key)) {
    if (rest.length) omitField(value[key], rest)
    else delete value[key]
  }
}

function remainingSamples(op: Node, changes: Use[]) {
  const result: Record<string, unknown> = {}
  // A property hint already includes its own examples. Schema roots, array
  // items and combinator branches have no separate entry in the source scan.
  function schemaSamples(node: unknown, path: string[], property = false) {
    if (!object(node)) return
    if (!property) {
      if ('example' in node || 'examples' in node) {
        result[JSON.stringify(path)] = [node.example, node.examples]
      }
      const translations = node['x-i18n']
      if (object(translations)) for (const [lang, text] of Object.entries(translations)) {
        if (object(text) && 'example' in text) result[JSON.stringify([...path, 'x-i18n', lang])] = text.example
      }
    }
    if (object(node.properties)) for (const [key, child] of Object.entries(node.properties)) {
      schemaSamples(child, [...path, 'properties', key], true)
    }
    for (const key of ['items', 'additionalProperties', 'not']) {
      if (node[key]) schemaSamples(node[key], [...path, key])
    }
    for (const key of ['allOf', 'oneOf', 'anyOf']) {
      const branches = node[key]
      if (Array.isArray(branches)) branches.forEach((child, i) => schemaSamples(child, [...path, key, String(i)]))
    }
  }
  function add(body: unknown, ...location: string[]) {
    if (!object(body) || !object(body.content)) return
    for (const [mime, media] of Object.entries(body.content)) {
      if (!object(media)) continue
      const prefix = [...location, 'content', mime, 'schema']
      schemaSamples(media.schema, prefix)
      if (!('example' in media || 'examples' in media)) continue
      const copy = structuredClone({ example: media.example, examples: media.examples })
      for (const use of changes) {
        if (!prefix.every((key, i) => key === use.location[i])) continue
        const path = use.location.slice(prefix.length)
        omitField(copy.example, path)
        if (object(copy.examples)) {
          for (const sample of Object.values(copy.examples)) if (object(sample)) omitField(sample.value, path)
        }
      }
      result[JSON.stringify([...location, 'content', mime])] = copy
    }
  }
  add(op.requestBody, 'requestBody')
  if (object(op.responses)) for (const [status, body] of Object.entries(op.responses)) add(body, 'responses', status)
  return result
}

function bodyChanged(before: Node, after: Node, changes?: Use[]) {
  if (isDeepStrictEqual(before.requestBody, after.requestBody) && isDeepStrictEqual(before.responses, after.responses)) return false
  return !changes || !isDeepStrictEqual(remainingSamples(before, changes), remainingSamples(after, changes))
}

function advice(uses: Use[], views: PageCheck[], downloads: AssetCheck[], valid: boolean, kind: RestGate['kind'], gap: boolean) {
  const added = uses.filter(use => use.change === 'added')
  const exposed = added.some(use => use.current || !use.next)
  const uncertain = gap || [...views, ...downloads].some(check => check.status === 'unverified')
  const mismatch = [...views, ...downloads].some(check => check.status === 'leak' || check.status === 'mismatch')
  const sample = views.some(view => !view.local?.current.definition && view.local?.current.example)
  const staged = new Set(uses.filter(use => !use.current).map(locator))
  const overlap = kind === 'parameter' && views.some(view => staged.has(view.locator) && view.local?.current.definition)
  const hazard = !valid || exposed || sample || overlap || mismatch
  const status: RestRiskItem['status'] = hazard || !added.length ? 'review' : uncertain ? 'unverified' : 'preview'
  const reason = [added.length ? '新增 REST 定义或引用' : '已有定义、必填关系或示例变更，仅提示',
    exposed && '预览限制未生效', !valid && '字段标记缺少 Zilliz 专用范围',
    sample && '当前版页面示例可能提前公开', overlap && '当前版同名参数的基础 URL 范围重叠',
    mismatch && '产物与预期不符', uncertain && '来源或产物证据不足，待核实',
    status === 'preview' && '提交内页面投影及适用下载符合预览限制'].filter(Boolean).join('。')
  let fix = '请核对全部引用方与必填关系，保留作者修订的示例，冲突或示例含义变化交作者确认。'
  if (!added.length) fix += '已上线纠错可共用定义，未上线行为请保留现有定义并另列待办。'
  else if (exposed) fix += kind === 'operation'
    ? '未上线接口请设置 x-next-channel: include，已上线补录由作者逐项确认。'
    : '仅在未受限的 Zilliz 专用参数或属性上使用 x-next-channel: include，已上线补录由作者逐项确认。'
  else if (added.every(use => use.inherited)) fix += '已有上层预览限制，无需重复标记。'
  else fix += '保留预览限制并复核两版结果。'
  if (!valid) fix += '核对 x-include-target，避免改变共享 Milvus 定义。'
  if (uses.some(use => use.pathLevel)) fix += '路径级参数请逐个核对引用接口和操作级覆盖。'
  if (uncertain || mismatch) fix += '请用同一提交重新核对所列页面和下载文件。'
  return { status, reason, fix }
}

/** Read-only PR hints. Neither a source mark nor a reconstruction certifies an artifact. */
export function restRisk(root: string, base: string, head: string): { items: RestRiskItem[]; issues: ScanIssue[] } {
  const items: RestRiskItem[] = []
  const issues: ScanIssue[] = []
  const before = revision(root, base, 'base', issues)
  const after = revision(root, head, 'head', issues)
  if (!before || !after) return { items, issues }
  let check: ReturnType<typeof outputs>
  const operations = new Map<string, boolean>()
  // Attribute edits to their fields first. Keep an operation-level hint for
  // body text and examples that do not correspond to any declared property.
  const nested = new Map<string, Use[]>()
  const sources = [...after.bySource].sort(([a], [b]) => Number(a.kind === 'operation') - Number(b.kind === 'operation'))
  for (const [gate, positions] of sources) {
    const uses: Use[] = positions.map(position => {
      const { use, current, next, required, inherited } = position
      const prior = before.positions.get(locator(use))
      let change: Use['change'] = 'added'
      if (prior) {
        const key = route(use)
        if (!operations.has(key)) operations.set(key, !isDeepStrictEqual(prior.op, position.op))
        const edited = changed(prior, position) || operations.get(key) && (gate.kind === 'operation'
          ? bodyChanged(prior.op, position.op, nested.get(key))
          : !isDeepStrictEqual(examples(prior), examples(position)))
        change = edited ? 'updated' : 'unchanged'
      }
      return { ...use, current, next, required, inherited, change }
    })
    const affected = uses.filter(use => use.change !== 'unchanged')
    if (!affected.length) continue
    for (const use of affected) {
      if (!use.location.length) continue
      const key = route(use)
      if (!nested.has(key)) nested.set(key, [])
      nested.get(key)!.push(use)
    }
    const { file, pointer, kind } = gate
    const first = uses[0]
    const id = 'rest/' + (pointer.startsWith('/components/') ? file + '#' + pointer
      : locator(first.pathLevel ? { ...first, method: '*' } : first))
    // One review decision belongs to the effective definition and its consumers.
    // Unrelated commits and parameter list ordering do not broaden that scope.
    const scope = positions.map(position => [
      locator(position.use), position.use.pathLevel, position.use.languages, position.pageLanguages, position.current, position.next,
      position.required, position.inherited, position.valid, definition(position), examples(position),
      kind === 'operation' ? [position.op.requestBody, position.op.responses] : undefined,
    ]).sort(([a], [b]) => String(a).localeCompare(String(b), 'en'))
    const fingerprint = sha256Hex(JSON.stringify([id, scope]))
    check ??= outputs(root, head, after.files, after.spec, issues)
    const { views, downloads } = check(positions)
    const change = affected.some(use => use.change === 'added') ? 'added' : 'updated'
    items.push({
      id, fingerprint, file, pointer, kind, change, label: label(affected[0]), uses, views, downloads,
      current: affected.some(use => use.current), next: affected.some(use => use.next),
      ...advice(uses, views, downloads, positions.every(position => position.valid), kind, issues.length > 0),
    })
  }
  items.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  return { items, issues }
}
