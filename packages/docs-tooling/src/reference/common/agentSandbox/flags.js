'use strict'

// The advisory half of a writing unit (CA-WP8): `out/flags.json` carries the findings that do
// not rewrite a body — a Cloud incompatibility, a cross-repo marker request, a Milvus value
// that should become a variable, a metadata update.
//
// The document is deliberately tiny and strict. It has no id, page, confidence or body: the
// host derives all of those from the unit it belongs to, so a flag can never claim to be about
// another page and can never smuggle a replacement body past the draft channel.
//
//   {"items":[{"kind":"...","summary":"...","evidence":[{"source":"...","ref":"..."}]}]}
//
// `kind` is restricted to the advisory kinds the calling lane advertises, and each kind has an
// exact key set. `propose_upstream_marker` additionally requires `upstream_marker_request`.
// Anything else is a hard failure (the caller turns it into a repair diagnostic): an advisory
// document that half-parses would otherwise put ungrounded text in front of a reviewer.

const BODY_FIELDS = ['target_file', 'proposed_content', 'new_page', 'channel']
const ITEM_KEYS = Object.freeze({
  propose_upstream_marker: Object.freeze(['evidence', 'kind', 'summary', 'upstream_marker_request']),
  add_milvus_value: Object.freeze(['evidence', 'kind', 'summary']),
  update_metadata: Object.freeze(['evidence', 'kind', 'summary']),
  flag_cloud_incompatibility: Object.freeze(['evidence', 'kind', 'summary']),
})
const DOCUMENT_KEYS = ['items']
const EVIDENCE_KEYS = ['ref', 'source']

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

const isPlainObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

function assertPath(document, path, expected) {
  if (!document || Object.keys(document).sort().join(',') !== [...expected].sort().join(',')) {
    fail('AGENT_SANDBOX_FLAGS_KEYS', `${path} must have exactly [${[...expected].sort().join(', ')}], found [${Object.keys(document ?? {}).sort().join(', ')}]`)
  }
}

/**
 * Build the `validateFlags(parsed, manifest)` hook for one lane.
 *
 * `allowedKinds` is the lane's restored vocabulary; an unknown or body-carrying kind in the
 * document is refused here, so the same document cannot be interpreted as a draft.
 */
function createFlagsValidator({ allowedKinds }) {
  if (!Array.isArray(allowedKinds) || allowedKinds.length === 0) fail('AGENT_SANDBOX_FLAGS_KINDS', 'allowedKinds must be non-empty')
  const allowed = new Set(allowedKinds)
  for (const kind of allowed) {
    if (!ITEM_KEYS[kind]) fail('AGENT_SANDBOX_FLAGS_KINDS', `no advisory contract for kind ${kind}`)
  }
  return function validateFlags(parsed, manifest) {
    if (!isPlainObject(parsed)) fail('AGENT_SANDBOX_FLAGS_SHAPE', 'flags.json must be a JSON object')
    assertPath(parsed, 'flags.json', DOCUMENT_KEYS)
    if (!Array.isArray(parsed.items)) fail('AGENT_SANDBOX_FLAGS_SHAPE', 'flags.json.items must be an array')
    if (parsed.items.length === 0) fail('AGENT_SANDBOX_FLAGS_EMPTY', 'flags.json.items must not be empty; omit the file when there is nothing to flag')
    parsed.items.forEach((item, index) => {
      const path = `flags[${index}]`
      if (!isPlainObject(item)) fail('AGENT_SANDBOX_FLAGS_SHAPE', `${path} must be an object`)
      for (const field of BODY_FIELDS) {
        if (Object.hasOwn(item, field)) fail('AGENT_SANDBOX_FLAGS_BODY', `${path} must not carry the body field ${field}`)
      }
      const kind = item.kind
      if (typeof kind !== 'string' || !allowed.has(kind)) {
        fail('AGENT_SANDBOX_FLAGS_KIND', `${path}.kind must be one of ${[...allowed].join(', ')}; got ${JSON.stringify(kind)}`)
      }
      assertPath(item, path, ITEM_KEYS[kind])
      if (typeof item.summary !== 'string' || item.summary.trim() === '') fail('AGENT_SANDBOX_FLAGS_SUMMARY', `${path}.summary must be a nonempty string`)
      if (!Array.isArray(item.evidence) || item.evidence.length === 0) fail('AGENT_SANDBOX_FLAGS_EVIDENCE', `${path}.evidence must be a nonempty array`)
      item.evidence.forEach((entry, entryIndex) => {
        const entryPath = `${path}.evidence[${entryIndex}]`
        if (!isPlainObject(entry)) fail('AGENT_SANDBOX_FLAGS_EVIDENCE', `${entryPath} must be an object`)
        assertPath(entry, entryPath, EVIDENCE_KEYS)
        if (typeof entry.source !== 'string' || entry.source.trim() === '') fail('AGENT_SANDBOX_FLAGS_EVIDENCE', `${entryPath}.source must be a nonempty string`)
        if (typeof entry.ref !== 'string' || entry.ref.trim() === '') fail('AGENT_SANDBOX_FLAGS_EVIDENCE', `${entryPath}.ref must be a nonempty string`)
      })
      if (kind === 'propose_upstream_marker') {
        if (!isPlainObject(item.upstream_marker_request)) fail('AGENT_SANDBOX_FLAGS_MARKER', `${path}.upstream_marker_request must be an object`)
      }
    })
    return parsed
  }
}

module.exports = {
  BODY_FIELDS,
  ITEM_KEYS,
  createFlagsValidator,
}