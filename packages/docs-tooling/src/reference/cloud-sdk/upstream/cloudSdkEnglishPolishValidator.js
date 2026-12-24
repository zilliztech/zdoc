'use strict'

// Deterministic validator for the cloud-sdk English polish stage.
//
// The model only proposes replacement prose for one narrative field at a time
// (page summary, curated method/hub docstring body or one visible parameter
// description). Everything that makes a sentence safe to render or true to the
// pinned SDK is checked here, outside the model:
//
//   * closed decision schema (ajv) + exact candidate id/kind/source hash match;
//   * text bounds, single-line summaries/param descriptions, MDX safety
//     (reusing the reviewed-overlay prose guard in cloudSdkFragments);
//   * no placeholder text, no markdown headings/unsafe links, no untransformed
//     template markers, no-op/duplicate summary text;
//   * backticked code spans and links from the source seed are preserved;
//   * every number, backticked identifier, snake_case identifier, HTTP
//     method/path, uppercase enum/acronym and URL is grounded in the candidate
//     facts (fragment + skeleton facts passed as data) — invented values,
//     endpoints, parameters, defaults or limits fail closed;
//   * evidence entries must cite a fact the candidate actually carries.
//
// Provenance is never accepted from the model: the output decision schema is
// closed, so a decision cannot carry `provenance: "reviewed"`. The applier
// assigns `agent_proposed` in the proposal channel; only an explicit human
// promotion writes a reviewed entry.

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const {assertCuratedProse, pageIdentity} = require('../cloudSdkFragments')

const CONTRACTS_DIR = path.join(__dirname, '..', 'contracts')
const decisionSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-english-polish-decisions.schema.json'), 'utf8'))
const validateDecision = new Ajv2020({allErrors: true, strict: false}).compile(decisionSchema)

const TEXT_BOUNDS = Object.freeze({
  summary: {min: 8, max: 360},
  docstring: {min: 8, max: 4000},
  paramDescription: {min: 4, max: 400},
})

const PLACEHOLDER_PATTERNS = Object.freeze([
  /to be added/iu,
  /\bTBD\b/u,
  /\bTODO\b/u,
  /\bFIXME\b/u,
  /coming soon/iu,
  /\bplaceholder\b/iu,
  /lorem ipsum/iu,
  /\{\{[^{}]*\}\}/u,
])

const COMMON_ACRONYMS = new Set([
  'ACL', 'API', 'CPU', 'CRM', 'CSV', 'DNS', 'GPU', 'HTTP', 'HTTPS', 'ID', 'IDS',
  'JSON', 'JWT', 'PDF', 'RBAC', 'REST', 'SCIM', 'SDK', 'SQL', 'SSE', 'TCP', 'TLS',
  'UI', 'URL', 'URLS', 'UTC', 'UUID', 'YAML',
])

function formatAjvErrors(validate) {
  return (validate.errors ?? [])
    .map(error => `${error.instancePath || '/'} ${error.message || 'is invalid'}`)
    .join('; ')
}

function extractCodeSpans(text) {
  const lines = String(text ?? '').split(/\r?\n/u)
  let fence = null
  const proseLines = []
  for (const line of lines) {
    if (fence) {
      const close = line.match(/^[ \t]*(`{3,}|~{3,})[ \t]*$/u)
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null
      continue
    }
    const open = line.match(/^[ \t]*(`{3,}|~{3,})/u)
    if (open) {
      fence = open[1]
      continue
    }
    proseLines.push(line)
  }
  const prose = proseLines.join('\n')
  const spans = []
  let index = 0
  while (index < prose.length) {
    if (prose[index] !== '`') {
      index += 1
      continue
    }
    let open = index
    while (prose[open] === '`') open += 1
    const delimiter = prose.slice(index, open)
    const close = prose.indexOf(delimiter, open)
    if (close === -1) break
    spans.push(prose.slice(open, close).trim())
    index = close + delimiter.length
  }
  return spans
}

function extractMarkdownLinks(text) {
  const urls = []
  for (const match of String(text ?? '').matchAll(/\[[^\]]*\]\(([^)\s]+)\)/gu)) urls.push(match[1])
  return urls
}

/** Markdown link destinations with their [start, end) spans in the text, so
 * grounding scans can skip navigation URLs (a link destination is not a
 * factual claim about the API). */
function markdownLinkDestinationSpans(text) {
  const spans = []
  for (const match of String(text ?? '').matchAll(/\[[^\]]*\]\(([^)\s]+)\)/gu)) {
    spans.push({url: match[1], start: match.index + match[0].indexOf('(') + 1, end: match.index + match[0].length - 1});
  }
  return spans
}

function inSpans(index, spans) {
  return spans.some(span => index >= span.start && index < span.end)
}

function groundingText(candidate) {
  // Hashes are omitted on purpose: a hex digest contains every digit and many
  // short substrings, which would make invented numbers/identifiers pass.
  return JSON.stringify({
    facts: candidate.facts,
    kind: candidate.kind,
    seedText: candidate.seedText,
    reviewedText: candidate.reviewedText,
    id: candidate.id,
    identity: candidate.identity,
    slug: candidate.slug,
    mount: candidate.mount,
    method: candidate.method,
    param: candidate.param,
  })
}

function candidatePageFacts(page) {
  const signature = page.kind === 'method'
    ? `${page.name}(${(page.params ?? []).map(param => {
      const annotation = param.annotation ?? 'Any'
      if (param.variadic) return `**${param.name}`
      if (param.required) return `${param.name}: ${annotation}`
      const literal = param.default && Object.hasOwn(param.default, 'literal')
        ? JSON.stringify(param.default.literal)
        : param.default?.repr !== undefined
          ? param.default.repr
          : undefined
      return `${param.name}: ${annotation}${literal === undefined ? '' : ` = ${literal}`}`
    }).join(', ')}) -> ${page.returns ?? 'Any'}`
    : null
  return {
    page: {
      kind: page.kind,
      slug: page.slug,
      identity: pageIdentity(page),
      mount: page.mount,
      name: page.kind === 'method' ? page.name : null,
      title: page.title,
      summary: page.summary,
      clientClass: page.clientClass ?? null,
      module: page.module ?? null,
    },
    method: page.kind === 'method'
      ? {
          name: page.name,
          mount: page.mount,
          signature,
          params: (page.params ?? []).map(param => ({
            name: param.name,
            annotation: param.annotation ?? null,
            required: Boolean(param.required),
            default: param.default && Object.hasOwn(param.default, 'literal')
              ? param.default.literal
              : param.default?.repr !== undefined
                ? param.default.repr
                : null,
            plumbing: Boolean(param.plumbing),
            variadic: Boolean(param.variadic),
            description: typeof param.description === 'string' ? param.description : null,
          })),
          returns: page.returns ?? null,
          http: page.http ? {method: page.http.method, path: page.http.path} : null,
          pagination: page.pagination
            ? Object.fromEntries(Object.entries(page.pagination).filter(([, value]) => value !== undefined && value !== null))
            : null,
          iterVariant: page.iterVariant ?? null,
        }
      : null,
    docstring: page.kind === 'method' ? page.docstring ?? null : null,
  }
}

/** Validate one proposed text against its candidate facts. Returns
 * `{ok: true, text}` (trimmed) or `{ok: false, reason}`. Pure and deterministic. */
function validateEnglishPolishText({text, candidate}) {
  if (!candidate || typeof candidate !== 'object') return {ok: false, reason: 'candidate-missing'}
  if (typeof text !== 'string') return {ok: false, reason: 'text-not-string'}
  const kind = candidate.kind
  const bounds = TEXT_BOUNDS[kind]
  if (!bounds) return {ok: false, reason: `unknown-kind: ${kind}`}
  const trimmed = text.trim()
  if (trimmed.length < bounds.min || trimmed.length > bounds.max) {
    return {ok: false, reason: `length: ${trimmed.length} not in ${bounds.min}-${bounds.max}`}
  }
  if ((kind === 'summary' || kind === 'paramDescription') && /[\r\n\t]/u.test(trimmed)) {
    return {ok: false, reason: 'multiline-not-allowed'}
  }
  try {
    assertCuratedProse(trimmed, candidate.id)
  } catch (error) {
    return {ok: false, reason: `mdx: ${error.message}`}
  }
  if (PLACEHOLDER_PATTERNS.some(pattern => pattern.test(trimmed))) {
    return {ok: false, reason: 'placeholder'}
  }
  if (/^[ \t]{0,3}#{1,6}[ \t]/mu.test(trimmed)) return {ok: false, reason: 'markdown-heading'}
  if (trimmed === String(candidate.seedText ?? '').trim()) return {ok: false, reason: 'same-as-seed'}
  if (kind !== 'summary' && trimmed === String(candidate.facts?.page?.summary ?? '').trim()) {
    return {ok: false, reason: 'duplicates-summary'}
  }
  if (kind === 'paramDescription' && /^The `[^`]+` argument\.$/u.test(trimmed)) {
    return {ok: false, reason: 'parameter-fallback-shape'}
  }

  const seedSpans = extractCodeSpans(candidate.seedText)
  for (const span of seedSpans) {
    if (span && !trimmed.includes(span)) return {ok: false, reason: `code-span-dropped: ${span}`}
  }
  const proposalLinks = extractMarkdownLinks(trimmed)
  const destinationSpans = markdownLinkDestinationSpans(trimmed)
  for (const url of proposalLinks) {
    if (!/^(?:https?:\/\/|\/|#)/iu.test(url)) return {ok: false, reason: `invalid-link: ${url}`}
    // Relative destinations are navigation into this documentation site; only
    // the reference/docs roots are allowed, and ungrounded http(s) URLs stay
    // rejected by the unknown-url scan below.
    if (/^\//iu.test(url) && !/^(?:\/(?:reference|docs)(?:\/|$))/iu.test(url)) return {ok: false, reason: `invalid-link: ${url}`}
    if (/^(?:https?:\/\/)?(?:url|link|\.\.\.)$/iu.test(url)) return {ok: false, reason: `invalid-link: ${url}`}
  }
  for (const url of extractMarkdownLinks(candidate.seedText)) {
    if (!trimmed.includes(url)) return {ok: false, reason: `link-dropped: ${url}`}
  }

  const grounding = groundingText(candidate)
  for (const literal of trimmed.match(/\d+(?:\.\d+)?/gu) ?? []) {
    if (!grounding.includes(literal)) return {ok: false, reason: `invented-number: ${literal}`}
  }
  // A period after the exact SDK path may be sentence punctuation. Keep
  // internal dots and check the verb when prose includes one.
  const http = candidate.facts?.method?.http
  const endpointGroundingExempt = index => inSpans(index, destinationSpans)
  for (const token of extractCodeSpans(trimmed)) {
    if (!token) return {ok: false, reason: 'empty-code-span'}
    // JSON grounding escapes quotes and backslashes in literal SDK examples.
    if (seedSpans.includes(token)) continue
    if (!grounding.includes(token)) return {ok: false, reason: `unknown-identifier: ${token}`}
  }
  for (const token of trimmed.match(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/gu) ?? []) {
    if (!grounding.includes(token)) return {ok: false, reason: `unknown-identifier: ${token}`}
  }
  for (const token of trimmed.match(/\b[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*\b/gu) ?? []) {
    if (!grounding.includes(token)) return {ok: false, reason: `unknown-identifier: ${token}`}
  }
  for (const token of trimmed.match(/\b(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/gu) ?? []) {
    if (!grounding.includes(token)) return {ok: false, reason: `unknown-http-method: ${token}`}
  }
  for (const match of trimmed.matchAll(/\b(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\/[A-Za-z0-9_{}/.:-]+/gu)) {
    if (http?.path && match[0] === `${http.method} ${http.path}.`) continue
    if (!grounding.includes(match[0]) && !endpointGroundingExempt(match.index)) return {ok: false, reason: `invented-endpoint: ${match[0]}`}
  }
  for (const match of trimmed.matchAll(/(?:^|[\s`(])(\/[A-Za-z0-9][A-Za-z0-9_{}/.:-]*)/gu)) {
    const endpoint = match[1]
    if (endpoint.startsWith('//')) continue
    if (http?.path && endpoint === `${http.path}.`) continue
    if (!grounding.includes(endpoint) && !endpointGroundingExempt(match.index + 1)) return {ok: false, reason: `invented-endpoint: ${endpoint}`}
  }
  for (const token of trimmed.match(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/gu) ?? []) {
    if (!grounding.includes(token)) return {ok: false, reason: `unknown-enum: ${token}`}
  }
  for (const token of trimmed.match(/\b[A-Z]{4,}\b/gu) ?? []) {
    if (!COMMON_ACRONYMS.has(token) && !grounding.includes(token)) {
      return {ok: false, reason: `unknown-identifier: ${token}`}
    }
  }
  for (const match of trimmed.matchAll(/https?:\/\/[^\s`)]+/gu)) {
    if (!grounding.includes(match[0])) return {ok: false, reason: `unknown-url: ${match[0]}`}
  }
  return {ok: true, text: trimmed}
}

function validateEvidence(evidence, candidate) {
  const method = candidate.facts?.method ?? null
  for (const entry of evidence ?? []) {
    const source = entry.source
    const ref = entry.ref
    if (source === 'summary') continue
    if (source === 'docstring') {
      if (candidate.facts?.docstring === null && candidate.facts?.page?.kind === 'landing') {
        return `evidence-docstring-unavailable`
      }
      continue
    }
    if (source === 'identity') {
      if (ref !== undefined) {
        if (ref === 'page.clientClass' && candidate.facts?.page?.clientClass) continue
        const allowed = [candidate.id, candidate.identity, candidate.slug, candidate.mount, candidate.method, candidate.param].filter(Boolean)
        if (!allowed.includes(ref) && !groundingText(candidate).includes(ref)) return `evidence-identity-unknown: ${ref}`
      }
      continue
    }
    if (!method) return `evidence-${source}-unavailable`
    if (source === 'signature') continue
    if (source === 'returns') {
      if (method.returns === null || method.returns === undefined) return 'evidence-returns-unavailable'
      continue
    }
    if (source === 'http') {
      if (!method.http) return 'evidence-http-unavailable'
      if (ref !== undefined && ref !== `${method.http.method} ${method.http.path}`) return `evidence-http-ref-mismatch: ${ref}`
      continue
    }
    if (source === 'pagination') {
      if (!method.pagination) return 'evidence-pagination-unavailable'
      continue
    }
    if (source === 'parameter') {
      if (typeof ref !== 'string' || ref.length === 0) return 'evidence-parameter-ref-required'
      const param = method.params.find(entryParam => entryParam.name === ref)
      if (!param) return `evidence-parameter-unknown: ${ref}`
      if (param.plumbing) return `evidence-parameter-plumbing: ${ref}`
      continue
    }
    return `evidence-source-invalid: ${source}`
  }
  return null
}

function validateEnglishPolishDecision(decision, candidate) {
  if (!decision || typeof decision !== 'object' || Array.isArray(decision)) return {ok: false, reason: 'invalid-decision'}
  if (!validateDecision(decision)) return {ok: false, reason: `schema: ${formatAjvErrors(validateDecision)}`}
  if (decision.id !== candidate.id) return {ok: false, reason: 'id-mismatch'}
  if (decision.kind !== candidate.kind) return {ok: false, reason: 'kind-mismatch'}
  if (decision.sourceHash !== candidate.sourceHash) return {ok: false, reason: 'source-hash-mismatch'}
  const textResult = validateEnglishPolishText({text: decision.text, candidate})
  if (!textResult.ok) return textResult
  const evidenceError = validateEvidence(decision.evidence, candidate)
  if (evidenceError) return {ok: false, reason: evidenceError}
  return {ok: true, decision: {...decision, text: textResult.text}}
}

module.exports = {
  COMMON_ACRONYMS,
  PLACEHOLDER_PATTERNS,
  TEXT_BOUNDS,
  candidatePageFacts,
  extractCodeSpans,
  extractMarkdownLinks,
  groundingText,
  validateEnglishPolishDecision,
  validateEnglishPolishText,
  validateEvidence,
}
