import { isDeepStrictEqual } from 'node:util'
import { buildPublicSpec } from '../reference/rest/specBundle.js'
import { mergeSpecification, resolveRefs } from '../reference/rest/specLoader.js'
import type { Candidate, DownloadCheck, SourceResult } from './additional.ts'
import { readFiles } from './git.ts'
import { fieldPath, generatedRestOperations, indexRestPages, restPageEvidence } from './rest-outputs.ts'
import { derivations, folder, fragments } from './rest-provenance.ts'
import { scanRestSources } from './rest-sources.ts'
import type { RestGate, RestUse } from './rest-types.ts'

const pageRoots = [
  'content/en/reference/api/restful', 'content/zh-CN/reference/api/restful',
  'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful',
]
// Mirrors scripts/build/generate-openapi-static-assets.mjs. These are computed
// from dev fragments, not evidence that an asset was deployed or downloaded.
const assets = [
  ['en-US', 'en/openapi/zilliz-v2.json'],
  ['zh-CN', 'zh-CN/openapi/zilliz-v2.json'],
  ['ja-JP', 'en/openapi/zilliz-v2-ja-JP.json'],
  ['ja-JP', 'en/ja-JP/openapi/zilliz-v2-ja-JP.json'],
]
type Spec = { paths: Record<string, Record<string, unknown>> }
const route = (use: RestUse) => use.method.toUpperCase() + ' ' + use.path
// Generated parameter indices vary by locale. Keep opposite channels and
// distinct parameter identities separate even when they occupy the same slot.
function gateId(gate: RestGate) {
  if (!gate.file.endsWith('.mdx')) return 'rest/' + gate.file + '#' + gate.pointer
  const [use] = gate.uses
  const position = use.parameter ? [use.parameter.in, use.parameter.name, ...use.location.slice(2)] : use.location
  return 'rest/generated/' + JSON.stringify([use.method, use.path, gate.kind, gate.channel, position])
}

// Follow loadSpecifications' file order and local-first resolution without
// checking out a revision or running any code from the supplied commits.
function merge(files: Map<string, string>) {
  let spec: Spec | undefined
  for (const path of [...files.keys()].sort()) {
    const raw = JSON.parse(files.get(path)!)
    const content = { ...raw, paths: resolveRefs(raw.paths || {}, raw, new Set(), 0, { silentUnresolved: true }) }
    if (spec) mergeSpecification(spec, content)
    else spec = content
  }
  return spec
}

function operation(spec: Spec | undefined, use: RestUse): unknown {
  const op = spec?.paths?.[use.path]?.[use.method]
  return op && resolveRefs(op, spec, new Set(), 0, { silentUnresolved: true })
}

function at(node: unknown, key: string) {
  if (node && typeof node === 'object' && Object.hasOwn(node, key)) return (node as Record<string, unknown>)[key]
}

// A removed earlier parameter shifts the array. Its index is not an identity.
function presence(spec: Spec, use: RestUse): DownloadCheck['status'] {
  let parent: unknown
  let value = operation(spec, use)
  if (!use.location.length) return value ? 'present' : 'absent'
  if (!value) return 'unverified'
  for (let i = 0; i < use.location.length; i++) {
    const key = use.location[i]
    if (key === 'parameters' && i === 0) {
      const params = at(value, key) ?? []
      if (!use.parameter || !Array.isArray(params)) return 'unverified'
      const matches = params.filter(p => at(p, 'name') === use.parameter!.name && at(p, 'in') === use.parameter!.in)
      if (matches.length > 1) return 'unverified'
      value = matches[0]
      i++
    } else {
      if (i === use.location.length - 1 && use.location[i - 1] === 'properties') {
        const required = at(parent, 'required')
        if (Array.isArray(required) && required.includes(key) && !at(value, key)) return 'unverified'
      }
      parent = value
      value = at(value, key)
    }
    if (value === undefined) return i === use.location.length - 1 ? 'absent' : 'unverified'
  }
  return 'present'
}

function location(use: RestUse) {
  if (use.parameter) return use.parameter.in + ' · ' + use.parameter.name + ' ' + use.location.slice(2).join(' → ')
  return use.location.join(' → ')
}

// A shared source may lose just one consumer or locale. Reconcile by
// operation and position, then keep the old uses under their original gate.
function reconcile(gates: RestGate[], old: RestGate[], pages: ReturnType<typeof indexRestPages>,
  selected: Spec | undefined, actual: Spec | undefined) {
  const retained = new Set<RestUse>()
  const byId = new Map(gates.map(gate => [gateId(gate), gate]))
  const known = new Set<string>()
  function identity(use: RestUse, language: string, spec?: Spec) {
    const op = spec && operation(spec, use)
    const path = op && typeof op === 'object'
      ? fieldPath(op as Record<string, unknown>, use.location, language) : use.location
    const position = use.parameter ? [use.parameter.in, use.parameter.name, ...path.slice(2)] : path
    return JSON.stringify([use.method, use.path, language, position])
  }
  for (const gate of gates) {
    for (const use of gate.uses) {
      for (const lang of use.languages) known.add(identity(use, lang, selected))
    }
  }
  function addMissing(gate: RestGate, spec?: Spec, locale?: string) {
    for (const use of gate.uses) {
      const languages = use.languages.filter(lang => {
        if (locale && locale !== lang) return false
        const key = identity(use, lang, spec)
        if (known.has(key)) return false
        known.add(key)
        return true
      })
      if (!languages.length) continue
      const key = gateId(gate)
      if (!byId.has(key)) {
        const entry = { ...gate, uses: [] }
        gates.push(entry)
        byId.set(key, entry)
      }
      const sibling = byId.get(key)!.uses.find(item =>
        retained.has(item) && identity(item, '') === identity(use, ''))
      if (sibling) {
        sibling.languages.push(...languages)
        continue
      }
      const prior = { ...use, languages }
      retained.add(prior)
      byId.get(key)!.uses.push(prior)
    }
  }
  for (const gate of old) addMissing(gate, actual)
  // If dev already contains new fragments, the generated MDX can still be
  // the only evidence of a pending change. Scan only its parsed JSON payload.
  for (const { file, operation: op, method, path, language } of generatedRestOperations(pages)) {
    if (!JSON.stringify(op).includes('"x-next-channel"')) continue
    const spec = { tags: [{ name: 'Output' }], paths: { [path]: { [method]: { ...op, tags: ['Output'] } } } }
    const prior = scanRestSources(new Map([[file, JSON.stringify(spec)]]))
    for (const gate of prior.gates) addMissing(gate, undefined, language)
  }
  return retained
}

export function scanRest(root: string, master: string, dev: string): SourceResult {
  const files = fragments(root, master)
  const { gates, issues } = scanRestSources(files)
  const result: SourceResult = { source: 'REST', candidates: [], scanned: files.size, issues }
  if (!files.size) issues.push({ file: folder, reason: '缺少 OpenAPI 来源' })
  let devFiles = new Map<string, string>()
  try {
    devFiles = master === dev ? files : fragments(root, dev)
  } catch {
    issues.push({ file: folder, reason: '无法读取 dev 的 OpenAPI 片段' })
  }
  if (!devFiles.size) issues.push({ file: folder, reason: '缺少 dev 的 OpenAPI 片段' })
  const prior = devFiles === files ? { gates: [], issues: [] } : scanRestSources(devFiles)
  for (const issue of prior.issues) issues.push({ ...issue, reason: 'dev · ' + issue.reason })
  const provenance = derivations(root, dev, devFiles)

  function loadSpec(sha: string) {
    try {
      return merge(sha === master ? files : devFiles)
    } catch {
      issues.push({ file: folder, reason: '无法合并 ' + (sha === master ? 'master' : 'dev') + ' 的 OpenAPI 片段' })
    }
  }
  const selected = loadSpec(master)
  const actual = master === dev ? selected : loadSpec(dev)
  let pages = indexRestPages(new Map())
  try {
    const generated = readFiles(root, dev, pageRoots, path => path.endsWith('.mdx'))
    pages = indexRestPages(generated)
    const indexed = new Set(generatedRestOperations(pages).map(row => row.file))
    for (const [file, text] of generated) {
      if (indexed.has(file)) continue
      if (text.includes('"x-next-channel"') || /^channel:\s*["']?(next|retire-in-next)/m.test(text)) {
        issues.push({ file, reason: '生成页仍有通道标记，但无法核对其接口、页头或定义' })
      }
    }
  } catch {
    issues.push({ file: pageRoots.join(' · '), reason: '无法读取 REST 生成页面' })
  }
  const retained = reconcile(gates, prior.gates, pages, selected, actual)
  if (!gates.length) {
    for (const language of new Set(assets.map(([lang]) => lang))) {
      const proof = provenance(language)
      if (proof.status !== 'verified') issues.push({ file: proof.file, reason: proof.reason })
    }
    if (!pages.size) issues.push({ file: pageRoots.join(' · '), reason: '缺少可核对的 REST 生成页面' })
    return result
  }
  const downloads = new Map<string, Spec>()
  if (actual) {
    for (const lang of new Set(assets.map(([language]) => language))) {
      try {
        downloads.set(lang, buildPublicSpec(actual, { target: 'zilliz', version: 'v2', lang }))
      } catch {
        issues.push({ file: folder, reason: '无法从 dev 重建当前版下载 · ' + lang })
      }
    }
  }
  for (const gate of gates) {
    const first = gate.uses[0]
    const historical = gate.uses.every(use => retained.has(use))
    const candidate: Candidate = {
      id: gateId(gate), file: gate.file, rest: gate, revision: historical ? dev : undefined,
      label: [route(first), location(first).trim()].filter(Boolean).join(' · '),
      evidence: [gate.pointer, 'x-next-channel · ' + gate.channel], views: [], downloads: [],
    }
    for (const use of gate.uses) {
      const pending = retained.has(use)
      const op = operation(selected, use)
      const devOp = operation(actual, use)
      for (const language of use.languages) {
        const proof = provenance(language)
        const detail = proof.file + ' · ' + (proof.status === 'verified' ? proof.toolingSha : proof.reason)
        if (!candidate.evidence.includes(detail)) candidate.evidence.push(detail)
        const view = restPageEvidence(pages, gate, use, language, pending ? devOp : op)
        const output = { product: view.product, path: view.path, language, operation: route(use) }
        if (pending) {
          candidate.views.push({ ...output, status: 'waiting-sync', reason: 'dev 仍保留旧标记，请核对变更或移除' })
        } else if (view.status === 'verified' && proof.status !== 'verified') {
          candidate.views.push({ ...output, status: proof.status, reason: proof.reason })
        } else {
          candidate.views.push({ ...view, operation: route(use) })
        }
        const spec = downloads.get(language)
        let status: DownloadCheck['status'] = 'unverified'
        if (pending || (op && actual && !isDeepStrictEqual(op, devOp))) status = 'waiting-sync'
        else if (spec && op) status = presence(spec, use)
        for (const [lang, asset] of assets) {
          if (lang === language) candidate.downloads!.push({ language, operation: route(use), asset, status })
        }
      }
    }
    result.candidates.push(candidate)
  }
  return result
}
