'use strict'

// Authoring toolkit for hand-landing REST upstream refresh adjudications —
// the promoted, battle-tested version of the throwaway lib every manual lane
// used to re-derive in /tmp. Convention source: applier-mirrored fragments
// (36-private-endpoint) and the settled adjudication commits (#1583).
//
// Every helper here encodes a convention the gates now enforce:
// - buildResponses nests response examples UNDER the media type
//   (content['application/json'].examples). The pre-toolkit scratch lib
//   wrote content.examples — an invalid sibling — across 36 ops of #1583
//   before the fragment lint existed. Do not "simplify" the nesting back.
// - envelope prose is local convention, not upstream text (see ENV).
// - attachJa never touches example payloads (their nested description
//   fields are payload data, not prose) and never ja-tags the generic
//   envelope data line (see JA_EN_ONLY / PLACEHOLDER_DATA_DESCRIPTION —
//   that line is the upstream placeholder the fragment lint ratchets).
//
// Usage in a throwaway adjudication script:
//   const kit = createAdjudicationKit({
//     upstreamSpecPath: '/tmp/<pin>.json',
//     fragmentsDir: '<worktree>/packages/docs-tooling/src/reference/rest/meta/openapi',
//   })
//   kit.placeOp(kit.loadFragment('22-cluster-operations-v2.json'), '/v2/...', 'post', {...})

const fs = require('fs')
const path = require('path')

const PLACEHOLDER_DATA_DESCRIPTION = 'Response payload; the type varies by endpoint.'

// Standard envelope prose pinned to local convention (applier-normalized, NOT upstream text).
const ENV = {
  respDesc: 'Returns a successful result or an error message.',
  respZh: '返回成功结果或错误消息。',
  respJa: '成功した結果またはエラーメッセージを返します。',
  okDesc: 'A successful response.',
  okZh: '成功响应。',
  okJa: '成功したレスポンス。',
  codeDesc: 'The response code.',
  codeZh: '响应码。',
  codeJa: 'レスポンスコード。',
  failDesc: 'A failure response.',
  failZh: '失败响应。',
  failJa: '失敗したレスポンス。',
  msgDesc: 'The error message.',
  msgZh: '错误消息。',
  msgJa: 'エラーメッセージ。',
}

const AUTH_JA_STD = '認証トークンには、適切な権限を持つ API key を使用する必要があります。'

// `examples`/`example` payloads are data: their nested `description` fields
// are payload content, not prose. The generic envelope data line is the
// upstream placeholder — never ja-tag it.
const JA_SKIP_KEYS = new Set(['examples', 'example'])
const JA_EN_ONLY = new Set([PLACEHOLDER_DATA_DESCRIPTION])

function createAdjudicationKit({upstreamSpecPath, fragmentsDir}) {
  const SPEC = JSON.parse(fs.readFileSync(upstreamSpecPath, 'utf8'))

  function loadFragment(file) {
    return JSON.parse(fs.readFileSync(path.join(fragmentsDir, file), 'utf8'))
  }

  // Canonical bytes: JSON.stringify(doc, null, 2) + trailing newline —
  // the byte form the canonical-bytes gate enforces.
  function writeFragment(file, doc) {
    fs.writeFileSync(path.join(fragmentsDir, file), JSON.stringify(doc, null, 2) + '\n')
  }

  // Deep-clone an upstream node resolving every $ref against components.schemas.
  function deref(node, seen = new Set()) {
    const components = SPEC.components
    if (Array.isArray(node)) return node.map((x) => deref(x, seen))
    if (!node || typeof node !== 'object') return node
    if (typeof node.$ref === 'string' && node.$ref.startsWith('#/components/schemas/')) {
      const name = node.$ref.split('/').pop()
      if (seen.has(name)) return {type: 'object', description: `See ${name}.`}
      const target = components.schemas && components.schemas[name]
      if (!target) throw new Error(`Unresolvable $ref: ${node.$ref}`)
      const resolved = deref({...target, 'x-upstream-schema': name}, new Set([...seen, name]))
      const {'x-upstream-schema': _drop, ...rest} = resolved
      return rest
    }
    const out = {}
    for (const [k, v] of Object.entries(node)) out[k] = deref(v, seen)
    return out
  }

  // Walk a subtree and attach zh/ja descriptions from a table keyed by the
  // exact en description text. Values: string (ja only) or {zh, ja}. Only
  // fills what is missing; unmapped prose is collected into the report so
  // the caller cannot silently skip a translation.
  function attachJa(node, jaTable, report, pathKey = 'root') {
    if (Array.isArray(node)) {
      node.forEach((x, i) => attachJa(x, jaTable, report, `${pathKey}[${i}]`))
      return
    }
    if (!node || typeof node !== 'object') return
    const en = typeof node.description === 'string' ? node.description : null
    const hasI18n = node['x-i18n'] && typeof node['x-i18n'] === 'object'
    if (en && en.length > 0 && !JA_EN_ONLY.has(en) && (!hasI18n || !node['x-i18n']['ja-JP'] || !node['x-i18n']['zh-CN'])) {
      const entry = jaTable[en]
      if (entry) {
        const add = {}
        const wantZh = !hasI18n || !node['x-i18n']['zh-CN']
        const wantJa = !hasI18n || !node['x-i18n']['ja-JP']
        if (wantZh && typeof entry === 'object' && entry.zh) add['zh-CN'] = {description: entry.zh}
        if (wantJa && (typeof entry === 'string' ? entry : entry.ja)) {
          add['ja-JP'] = {description: typeof entry === 'string' ? entry : entry.ja}
        }
        if (Object.keys(add).length) node['x-i18n'] = {...(node['x-i18n'] || {}), ...add}
        if (wantJa && !add['ja-JP'] && wantZh && !add['zh-CN']) report.push(`${pathKey}: table entry lacked needed langs for "${en.slice(0, 60)}"`)
      } else {
        report.push(`${pathKey}: missing table entry for "${en.slice(0, 80)}"`)
      }
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'x-i18n' || JA_SKIP_KEYS.has(k)) continue
      attachJa(v, jaTable, report, `${pathKey}.${k}`)
    }
  }

  // Report nodes that have ja but no zh (zh must be authored by us).
  function auditZh(node, report, pathKey = 'root') {
    if (Array.isArray(node)) {
      node.forEach((x, i) => auditZh(x, report, `${pathKey}[${i}]`))
      return
    }
    if (!node || typeof node !== 'object') return
    if (node['x-i18n'] && node['x-i18n']['ja-JP'] && !node['x-i18n']['zh-CN']) {
      report.push(`${pathKey}: ja without zh`)
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === 'x-i18n') continue
      auditZh(v, report, `${pathKey}.${k}`)
    }
  }

  // Standard success/failure response wrapper for one upstream op.
  // opts: { respJa, dataDescription, dataDescriptionZh, dataDescriptionJa, dataOverrides }.
  // The data description falls back to the upstream node's own, then to the
  // upstream placeholder — which the fragment lint ratchets, so real
  // adjudications should always pass dataDescription (or accept the upstream
  // description consciously).
  function buildResponses(upOp, opts = {}) {
    const r200 = upOp.responses && upOp.responses['200']
    if (!r200) throw new Error('op has no 200 response')
    let dataNodeOut = {type: 'object', description: PLACEHOLDER_DATA_DESCRIPTION}
    let examples
    if (r200.content && r200.content['application/json'] && r200.content['application/json'].schema) {
      const env = deref(r200.content['application/json'].schema)
      const dataNode = env.properties && env.properties.data
      if (dataNode) {
        const {description: dDesc, 'x-i18n': dI18n, ...payload} = dataNode
        const description = opts.dataDescription || dDesc || PLACEHOLDER_DATA_DESCRIPTION
        dataNodeOut = {
          ...payload,
          description,
          ...(opts.dataDescription && !opts.keepUpstreamDataI18n
            ? {
                'x-i18n': {
                  'zh-CN': {description: opts.dataDescriptionZh || opts.dataDescription},
                  'ja-JP': {description: opts.dataDescriptionJa || opts.dataDescription},
                },
              }
            : dI18n
              ? {'x-i18n': dI18n}
              : {}),
          ...(opts.dataOverrides || {}),
        }
      }
      if (r200.content['application/json'].examples) examples = deref(r200.content['application/json'].examples)
    }
    const success = {
      'x-tab-label': 'success',
      type: 'object',
      description: ENV.okDesc,
      'x-i18n': {'zh-CN': {description: ENV.okZh}, 'ja-JP': {description: ENV.okJa}},
      properties: {
        code: {
          type: 'integer',
          description: ENV.codeDesc,
          'x-i18n': {'zh-CN': {description: ENV.codeZh}, 'ja-JP': {description: ENV.codeJa}},
          example: 0,
        },
        data: dataNodeOut,
      },
    }
    const failure = {
      'x-tab-label': 'failure',
      type: 'object',
      description: ENV.failDesc,
      'x-i18n': {'zh-CN': {description: ENV.failZh}, 'ja-JP': {description: ENV.failJa}},
      properties: {
        code: {
          type: 'integer',
          description: ENV.codeDesc,
          'x-i18n': {'zh-CN': {description: ENV.codeZh}, 'ja-JP': {description: ENV.codeJa}},
        },
        message: {
          type: 'string',
          description: ENV.msgDesc,
          'x-i18n': {'zh-CN': {description: ENV.msgZh}, 'ja-JP': {description: ENV.msgJa}},
        },
      },
      required: ['code', 'message'],
    }
    const upDesc = typeof r200.description === 'string' ? r200.description : ''
    const upZh = r200['x-i18n'] && r200['x-i18n']['zh-CN'] && r200['x-i18n']['zh-CN'].description
    return {
      200: {
        description: upDesc || ENV.respDesc,
        'x-i18n': {
          'zh-CN': {description: upZh || ENV.respZh},
          'ja-JP': {description: opts.respJa || ENV.respJa},
        },
        // Examples belong INSIDE the media type — never on `content`.
        content: {
          'application/json': {
            schema: {oneOf: [success, failure]},
            ...(examples ? {examples} : {}),
          },
        },
      },
    }
  }

  // Standard placement: mirror an upstream op into a fragment with
  // next-channel gating. o: {ja, jaSummary, jaDesc, dataDescription,
  // dataDescriptionZh, dataDescriptionJa, dataOverrides, respJa, localTag,
  // extraResponses}. Returns the ja/zh audit report (empty = clean).
  function placeOp(frag, upstreamPath, method, o) {
    const up = SPEC.paths[upstreamPath][method]
    if (!up) throw new Error(`upstream op missing: ${method} ${upstreamPath}`)
    const {operationId: _op, ...src} = JSON.parse(JSON.stringify(up))
    if (o.localTag) src.tags = [o.localTag]
    const op = {
      summary: src.summary,
      description: src.description,
      tags: src.tags,
      parameters: src.parameters,
      responses: Object.assign(buildResponses(up, o), o.extraResponses || {}),
      'x-i18n': {
        'zh-CN': src['x-i18n'] && src['x-i18n']['zh-CN'],
        'ja-JP': {summary: o.jaSummary, description: o.jaDesc},
      },
      'x-next-channel': 'include',
    }
    if (src.requestBody) op.requestBody = deref(src.requestBody)
    if (src.deprecated !== undefined) op.deprecated = src.deprecated
    const report = []
    attachJa(op, {'The authentication token should be an API key with appropriate privileges.': AUTH_JA_STD, ...(o.ja || {})}, report)
    auditZh(op, report)
    frag.paths[upstreamPath] = {...(frag.paths[upstreamPath] || {}), [method]: op}
    return report
  }

  return {
    SPEC,
    fragmentsDir,
    loadFragment,
    writeFragment,
    deref,
    attachJa,
    auditZh,
    buildResponses,
    placeOp,
  }
}

const i18n = (zh, ja, en) => ({
  'zh-CN': {description: zh},
  'ja-JP': {description: ja},
  ...(en ? {'en-US': {description: en}} : {}),
})

module.exports = {
  ENV,
  AUTH_JA_STD,
  JA_SKIP_KEYS,
  JA_EN_ONLY,
  PLACEHOLDER_DATA_DESCRIPTION,
  createAdjudicationKit,
  i18n,
}
