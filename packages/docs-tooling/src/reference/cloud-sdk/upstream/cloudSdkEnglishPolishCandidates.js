'use strict'

// Deterministic candidate table for the cloud-sdk English polish stage (H.10-
// H.12, plan PR-2). One candidate is one narrative field of one page:
//
//   * `summary`         — page summary (landing, client hub and method pages);
//   * `docstring`       — curated method docstring body (only methods whose
//                         mechanical fragment docstring body is non-null) or
//                         curated client-hub intro prose (bound to the hub
//                         summary seed, mirroring the PR-1 overlay contract);
//   * `paramDescription` — one visible (non-plumbing) parameter description of
//                         a method, keyed by method identity + parameter name.
//
// Examples, titles, sidebar labels, synopsis and static labels are never
// candidates. Shared transport-parameter prose stays single-sourced in
// meta/fragments/transport-parameters.md and is not an overlay section (PR-1
// rejects a `transportParameters` overlay field), so it is not a candidate.
//
// The candidate is pure data: no file paths, no examples and no credentials
// reach the model. `origin` records whether the field has no reviewed overlay
// entry (`uncovered`), a stale reviewed entry whose source moved (`changed`),
// or a current reviewed entry (offered only by `backfill` selection so a
// human can ask for a re-polish sweep). `reviewedText` carries the existing
// reviewed/previous wording as context when present.

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const {
  englishOverlayPath,
  loadPages,
  overlayDocstringSourceHash,
  pageIdentity,
  sha256Text,
} = require('../cloudSdkFragments')
const {decisionInputHash} = require('../../common/upstream/decision-store')
const {candidatePageFacts} = require('./cloudSdkEnglishPolishValidator')

const CONTRACTS_DIR = path.join(__dirname, '..', 'contracts')
const inputSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-english-polish-input.schema.json'), 'utf8'))
const overlaySchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-english-overlay.schema.json'), 'utf8'))
const validateCandidate = new Ajv2020({allErrors: true, strict: false}).compile(inputSchema)
const validateOverlay = new Ajv2020({allErrors: true, strict: false}).compile(overlaySchema)

const CANDIDATE_SELECTIONS = Object.freeze(['new-or-changed', 'backfill'])
const PAGINATION_KEYS = Object.freeze(['mode', 'page_param', 'size_param', 'items_field', 'next_cursor_field', 'count_field'])
const KIND_ORDER = Object.freeze({summary: 0, docstring: 1, paramDescription: 2})

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  return error
}

function formatAjvErrors(validate) {
  return (validate.errors ?? [])
    .map(error => `${error.instancePath || '/'} ${error.message || 'is invalid'}${error.params?.additionalProperty ? ` (${error.params.additionalProperty})` : ''}`)
    .join('; ')
}

function normalizeSelection(value) {
  const selection = typeof value === 'string' && value.trim() ? value.trim() : 'new-or-changed'
  if (!CANDIDATE_SELECTIONS.includes(selection)) {
    throw fail('CLOUD_SDK_ENGLISH_POLISH_SELECTION_INVALID', `selection must be one of ${CANDIDATE_SELECTIONS.join(', ')}; got ${JSON.stringify(selection).slice(0, 60)}`)
  }
  return selection
}

function normalizePaths(value) {
  if (value === undefined || value === null) return []
  let raw
  if (Array.isArray(value)) raw = value
  else if (typeof value === 'string') raw = value.trim() === '' ? [] : value.split(',')
  else throw fail('CLOUD_SDK_ENGLISH_POLISH_PATHS_INVALID', 'paths must be an array or a comma-separated string')
  const paths = []
  for (const entry of raw) {
    if (typeof entry !== 'string') throw fail('CLOUD_SDK_ENGLISH_POLISH_PATHS_INVALID', 'each path must be a string')
    const token = entry.trim()
    if (!token) continue
    if (!/^(?:(?:summary|docstring|param):)?[A-Za-z0-9_./#-]+$/u.test(token) || token.includes('..')) {
      throw fail('CLOUD_SDK_ENGLISH_POLISH_PATHS_INVALID', `path filter ${JSON.stringify(token).slice(0, 80)} must be a slug, mount, page identity or candidate id`)
    }
    if (!paths.includes(token)) paths.push(token)
  }
  return paths
}

/** Parse the reviewed overlay tolerantly for candidate classification only.
 * Strict PR-1 validation still owns rendering: a stale reviewed entry is left
 * to the polish stage as a `changed` candidate (its source hash moved), while
 * schema-invalid files still fail closed. */
function readReviewedOverlayEntries(metaDir) {
  const file = englishOverlayPath(metaDir)
  if (!fs.existsSync(file)) return null
  let value
  try {
    value = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    throw fail('CLOUD_SDK_EN_POLISH_REVIEWED_OVERLAY_INVALID', `${file}: ${error.message}`)
  }
  if (!validateOverlay(value)) {
    throw fail('CLOUD_SDK_EN_POLISH_REVIEWED_OVERLAY_INVALID', `${file}: ${formatAjvErrors(validateOverlay)}`)
  }
  return {
    summaries: value.summaries ?? {},
    docstrings: value.docstrings ?? {},
    paramDescriptions: value.paramDescriptions ?? {},
  }
}

function candidateId(kind, {slug, identity, param}) {
  if (kind === 'summary') return `summary:${slug}`
  if (kind === 'docstring') return `docstring:${identity}`
  if (kind === 'paramDescription') return `param:${identity}.${param}`
  throw fail('CLOUD_SDK_ENGLISH_POLISH_KIND_INVALID', kind)
}

function proposalCandidateId({section, key, param = null}) {
  if (section === 'summaries') return `summary:${key}`
  if (section === 'docstrings') return `docstring:${key}`
  if (section === 'paramDescriptions') return `param:${key}.${param}`
  throw fail('CLOUD_SDK_ENGLISH_POLISH_SECTION_INVALID', section)
}

function proposalTarget(candidate) {
  if (candidate.kind === 'summary') return {section: 'summaries', key: candidate.slug, param: null}
  if (candidate.kind === 'docstring') return {section: 'docstrings', key: candidate.identity, param: null}
  if (candidate.kind === 'paramDescription') return {section: 'paramDescriptions', key: candidate.identity, param: candidate.param}
  throw fail('CLOUD_SDK_ENGLISH_POLISH_KIND_INVALID', candidate.kind)
}

function matchesPathFilter(candidate, page, paths) {
  if (paths.length === 0) return true
  for (const filter of paths) {
    if (filter === candidate.id || filter === page.slug || filter === page.mount || filter === pageIdentity(page)) return true
    if (filter.startsWith('/cloud-sdk')) {
      const prefix = filter.endsWith('/') ? filter : `${filter}/`
      if (page.slug === filter || page.slug.startsWith(prefix)) return true
    }
    if (page.mount === filter || page.mount.startsWith(`${filter}.`)) return true
  }
  return false
}

function candidateFromPageField({kind, page, seedText, sourceHash, entry, entryMatches, param = null}) {
  const origin = entry ? (entryMatches ? 'reviewed' : 'changed') : 'uncovered'
  const identity = pageIdentity(page)
  const record = {
    id: candidateId(kind, {slug: page.slug, identity, param: param?.name ?? null}),
    kind,
    identity,
    slug: page.slug,
    pageKind: page.kind,
    mount: page.mount,
    method: page.kind === 'method' ? page.name : null,
    param: kind === 'paramDescription' ? param.name : null,
    origin,
    seedText,
    reviewedText: entry ? entry.text : null,
    sourceHash,
    facts: candidatePageFacts(page),
  }
  const candidate = {...record, inputHash: decisionInputHash(record)}
  if (!validateCandidate(candidate)) {
    throw fail('CLOUD_SDK_ENGLISH_POLISH_CANDIDATE_INVALID', `${candidate.id}: ${formatAjvErrors(validateCandidate)}`)
  }
  return candidate
}

/** Build the deterministic candidate table for a meta tree. Reads only. */
function buildEnglishPolishCandidates({
  metaDir,
  pages = null,
  selection = 'new-or-changed',
  paths = [],
  limit = null,
} = {}) {
  if (!metaDir) throw fail('CLOUD_SDK_ENGLISH_POLISH_META_REQUIRED', 'metaDir is required')
  const effectiveSelection = normalizeSelection(selection)
  const filters = normalizePaths(paths)
  const loaded = pages ?? loadPages(metaDir).pages
  const reviewed = readReviewedOverlayEntries(metaDir)
  const records = []

  const consider = (candidate, page) => {
    if (effectiveSelection === 'new-or-changed' && candidate.origin === 'reviewed') return
    if (!matchesPathFilter(candidate, page, filters)) return
    records.push({candidate, page})
  }

  for (const page of loaded) {
    const summaryEntry = reviewed?.summaries?.[page.slug] ?? null
    const summarySeed = page.summary ?? ''
    consider(candidateFromPageField({
      kind: 'summary',
      page,
      seedText: summarySeed,
      sourceHash: sha256Text(summarySeed),
      entry: summaryEntry,
      entryMatches: Boolean(summaryEntry && summaryEntry.sourceHash === sha256Text(summarySeed)),
    }), page)

    // Hub (service) and method docstring candidates; landing pages are
    // generator-curated and PR-1 rejects landing docstring entries.
    if (page.kind === 'service' || (page.kind === 'method' && typeof page.docstring === 'string' && page.docstring.length > 0)) {
      const docstringSeed = page.kind === 'method' ? page.docstring : page.summary
      const docstringEntry = reviewed?.docstrings?.[pageIdentity(page)] ?? null
      const sourceHash = overlayDocstringSourceHash(page)
      consider(candidateFromPageField({
        kind: 'docstring',
        page,
        seedText: docstringSeed,
        sourceHash,
        entry: docstringEntry,
        entryMatches: Boolean(docstringEntry && docstringEntry.sourceDocstringSha256 === sourceHash),
      }), page)
    }

    if (page.kind === 'method') {
      for (const param of page.params ?? []) {
        if (param.plumbing) continue
        const seed = typeof param.description === 'string' ? param.description : ''
        const identity = pageIdentity(page)
        const entry = reviewed?.paramDescriptions?.[identity]?.[param.name] ?? null
        consider(candidateFromPageField({
          kind: 'paramDescription',
          page,
          param,
          seedText: seed,
          sourceHash: sha256Text(seed),
          entry,
          entryMatches: Boolean(entry && entry.sourceHash === sha256Text(seed)),
        }), page)
      }
    }
  }

  records.sort((left, right) => {
    const pageOrder = (left.page.order ?? 0) - (right.page.order ?? 0)
    if (pageOrder !== 0) return pageOrder
    const kindOrder = (KIND_ORDER[left.candidate.kind] ?? 9) - (KIND_ORDER[right.candidate.kind] ?? 9)
    if (kindOrder !== 0) return kindOrder
    return left.candidate.id.localeCompare(right.candidate.id, 'en')
  })
  const selected = limit !== null && limit !== undefined ? records.slice(0, limit) : records
  const candidates = selected.map(entry => entry.candidate)
  const candidateById = new Map(candidates.map(candidate => [candidate.id, candidate]))
  const candidateByProposalKey = new Map()
  for (const candidate of candidates) {
    const target = proposalTarget(candidate)
    candidateByProposalKey.set(`${target.section}:${target.key}${target.param ? `.${target.param}` : ''}`, candidate)
  }
  return {
    candidates,
    candidateById,
    candidateByProposalKey,
    pages: loaded,
    selection: effectiveSelection,
    paths: filters,
    reviewedOverlayPresent: reviewed !== null,
    counts: {
      total: records.length,
      selected: candidates.length,
      summaries: candidates.filter(candidate => candidate.kind === 'summary').length,
      docstrings: candidates.filter(candidate => candidate.kind === 'docstring').length,
      paramDescriptions: candidates.filter(candidate => candidate.kind === 'paramDescription').length,
      uncovered: candidates.filter(candidate => candidate.origin === 'uncovered').length,
      changed: candidates.filter(candidate => candidate.origin === 'changed').length,
      reviewed: candidates.filter(candidate => candidate.origin === 'reviewed').length,
    },
  }
}

module.exports = {
  CANDIDATE_SELECTIONS,
  PAGINATION_KEYS,
  buildEnglishPolishCandidates,
  candidateId,
  matchesPathFilter,
  normalizePaths,
  normalizeSelection,
  proposalCandidateId,
  proposalTarget,
  readReviewedOverlayEntries,
}
