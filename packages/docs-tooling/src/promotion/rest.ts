import { isDeepStrictEqual } from 'node:util'
import { buildPublicSpec } from '../reference/rest/specBundle.js'
import { mergeSpecification, resolveRefs } from '../reference/rest/specLoader.js'
import type { Candidate, DownloadCheck, SourceResult } from './additional.ts'
import { readFiles } from './git.ts'
import { indexRestPages, restPageEvidence } from './rest-outputs.ts'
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
const gateId = (gate: RestGate) => 'rest/' + gate.file + '#' + gate.pointer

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
  // A promoted gate may disappear on master before the generated pages catch up.
  const active = new Set(gates.map(gateId))
  if (devFiles !== files) {
    const prior = scanRestSources(devFiles)
    for (const issue of prior.issues) issues.push({ ...issue, reason: 'dev · ' + issue.reason })
    gates.push(...prior.gates.filter(gate => !active.has(gateId(gate))))
  }
  if (!gates.length) return result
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
  let pages = indexRestPages(new Map())
  try {
    pages = indexRestPages(readFiles(root, dev, pageRoots, path => path.endsWith('.mdx')))
  } catch {
    issues.push({ file: pageRoots.join(' · '), reason: '无法读取 REST 生成页面' })
  }
  for (const gate of gates) {
    const first = gate.uses[0]
    const historical = !active.has(gateId(gate))
    const candidate: Candidate = {
      id: gateId(gate), file: gate.file, rest: gate, revision: historical ? dev : undefined,
      label: [route(first), location(first).trim()].filter(Boolean).join(' · '),
      evidence: [gate.pointer, 'x-next-channel · ' + gate.channel], views: [], downloads: [],
    }
    for (const use of gate.uses) {
      const op = operation(selected, use)
      const devOp = operation(actual, use)
      for (const language of use.languages) {
        const proof = provenance(language)
        const detail = proof.file + ' · ' + (proof.status === 'verified' ? proof.toolingSha : proof.reason)
        if (!candidate.evidence.includes(detail)) candidate.evidence.push(detail)
        const view = restPageEvidence(pages, gate, use, language, historical ? devOp : op)
        const output = { product: view.product, path: view.path, language, operation: route(use) }
        if (historical) {
          candidate.views.push({ ...output, status: 'waiting-sync', reason: 'dev 仍保留旧标记，请核对变更或移除' })
        } else if (view.status === 'verified' && proof.status !== 'verified') {
          candidate.views.push({ ...output, status: proof.status, reason: proof.reason })
        } else {
          candidate.views.push({ ...view, operation: route(use) })
        }
        const spec = downloads.get(language)
        let status: DownloadCheck['status'] = 'unverified'
        if (historical || (op && actual && !isDeepStrictEqual(op, devOp))) status = 'waiting-sync'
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
