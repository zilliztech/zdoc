'use strict'

// Non-reviewed English proposal channel for the cloud-sdk polish stage (PR-2,
// H.10/H.11). PR-1's reviewed overlay (`meta/i18n/en.json`) accepts only
// `provenance: "reviewed"` and stays the single render-time source. Agent
// output must never become reviewed output automatically, and it must never
// be rendered, translated or hashed as a derivation input before a human
// promotes it. Proposals therefore live in a separate, strictly closed file:
//
//   meta/i18n/en.proposals.json  ->  { schemaVersion, locale, proposals: {
//     summaries, docstrings, paramDescriptions } }
//
// Every entry is `provenance: "agent_proposed"` and binds to the current
// fragment source hash. The renderer, resolver, parity gate and derivation
// manifest never read this file: when the stage is off no file exists, and
// when it exists generated pages/sidebars/manifests stay byte-identical until
// an explicit human promotion re-validates the proposal against the current
// fragment facts and writes it into `meta/i18n/en.json` as `reviewed`.

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const {
  assertCuratedProse,
  englishOverlayPath,
  loadEnglishOverlay,
  loadPages,
  overlayDocstringSourceHash,
  pageIdentity,
  sha256Text,
} = require('../cloudSdkFragments')
const {buildEnglishPolishCandidates, proposalCandidateId} = require('./cloudSdkEnglishPolishCandidates')
const {validateEnglishPolishText} = require('./cloudSdkEnglishPolishValidator')

const CONTRACTS_DIR = path.join(__dirname, '..', 'contracts')
const proposalSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cloud-sdk-english-proposals.schema.json'), 'utf8'))
const validateProposalShape = new Ajv2020({allErrors: true, strict: false}).compile(proposalSchema)

const PROPOSALS_OVERLAY_FILE = 'i18n/en.proposals.json'
const REVIEWED_OVERLAY_FILE = 'i18n/en.json'
const PROPOSAL_PROVENANCE = 'agent_proposed'
const REVIEWED_PROVENANCE = 'reviewed'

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

function englishProposalsPath(fragmentRoot) {
  if (!fragmentRoot) throw fail('CLOUD_SDK_EN_PROPOSALS_ROOT_REQUIRED', 'fragmentRoot is required')
  return path.join(fragmentRoot, PROPOSALS_OVERLAY_FILE)
}

function emptySections() {
  return {summaries: {}, docstrings: {}, paramDescriptions: {}}
}

function normalizeSections(value) {
  const proposals = value && typeof value === 'object' && value.proposals ? value.proposals : value
  if (!proposals || typeof proposals !== 'object' || Array.isArray(proposals)) {
    throw fail('CLOUD_SDK_EN_PROPOSALS_SECTIONS_INVALID', 'proposal sections must be an object')
  }
  return {
    summaries: {...(proposals.summaries ?? {})},
    docstrings: {...(proposals.docstrings ?? {})},
    paramDescriptions: Object.fromEntries(Object.entries(proposals.paramDescriptions ?? {}).map(([identity, params]) => [identity, {...params}])),
  }
}

function countSections(sections) {
  let count = 0
  count += Object.keys(sections.summaries ?? {}).length
  count += Object.keys(sections.docstrings ?? {}).length
  for (const params of Object.values(sections.paramDescriptions ?? {})) count += Object.keys(params).length
  return count
}

function sortJson(value) {
  if (Array.isArray(value)) return value.map(sortJson)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort((left, right) => left.localeCompare(right, 'en')).map(key => [key, sortJson(value[key])]))
  }
  return value
}

function proposalDocument(sections) {
  const normalized = normalizeSections(sections)
  return {
    schemaVersion: '1.0',
    locale: 'en',
    proposals: {
      summaries: sortJson(normalized.summaries),
      docstrings: sortJson(normalized.docstrings),
      paramDescriptions: sortJson(normalized.paramDescriptions),
    },
  }
}

function writeJsonAtomic(filePath, value) {
  const directory = path.dirname(filePath)
  const temp = path.join(directory, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
  try {
    fs.mkdirSync(directory, {recursive: true})
    fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`)
    fs.renameSync(temp, filePath)
  } catch (error) {
    try {
      fs.rmSync(temp, {force: true})
    } catch {
      // Best effort; staging file lives next to the target.
    }
    throw error
  }
}

function snapshotFile(filePath) {
  try {
    return {exists: true, content: fs.readFileSync(filePath)}
  } catch (error) {
    if (error.code === 'ENOENT') return {exists: false, content: null}
    throw error
  }
}

function restoreFile(filePath, snapshot) {
  if (snapshot.exists) {
    fs.mkdirSync(path.dirname(filePath), {recursive: true})
    fs.writeFileSync(filePath, snapshot.content)
  } else {
    fs.rmSync(filePath, {force: true})
  }
}

/** Validate a full proposal overlay document against the closed schema, the
 * loaded pages and the current source hashes. `allowStale` is only for the
 * merge path that drops stale entries before writing; promotion and strict
 * loads keep it false. */
function validateEnglishProposalDocument(value, {pages, allowStale = false} = {}) {
  if (!validateProposalShape(value)) {
    throw fail('CLOUD_SDK_EN_PROPOSALS_SCHEMA_INVALID', `en.proposals.json: ${formatAjvErrors(validateProposalShape)}`)
  }
  if (!Array.isArray(pages)) throw fail('CLOUD_SDK_EN_PROPOSALS_PAGES_REQUIRED', 'pages are required')
  const bySlug = new Map(pages.map(page => [page.slug, page]))
  const byIdentity = new Map(pages.map(page => [pageIdentity(page), page]))
  const sections = normalizeSections(value)
  for (const [slug, entry] of Object.entries(sections.summaries)) {
    const page = bySlug.get(slug)
    if (!page) throw fail('CLOUD_SDK_EN_PROPOSALS_UNKNOWN_SLUG', slug)
    assertCuratedProse(entry.text, `proposals.summaries[${slug}]`)
    if (!allowStale && entry.sourceHash !== sha256Text(page.summary)) {
      throw fail('CLOUD_SDK_EN_PROPOSALS_STALE', `proposals.summaries[${slug}]: sourceHash does not match the fragment summary`)
    }
  }
  for (const [identity, entry] of Object.entries(sections.docstrings)) {
    const page = byIdentity.get(identity)
    if (!page || (page.kind !== 'method' && page.kind !== 'service')) {
      throw fail('CLOUD_SDK_EN_PROPOSALS_UNKNOWN_DOCSTRING', identity)
    }
    assertCuratedProse(entry.text, `proposals.docstrings[${identity}]`)
    if (!allowStale && entry.sourceDocstringSha256 !== overlayDocstringSourceHash(page)) {
      throw fail('CLOUD_SDK_EN_PROPOSALS_STALE', `proposals.docstrings[${identity}]: sourceDocstringSha256 does not match the source`)
    }
  }
  for (const [identity, params] of Object.entries(sections.paramDescriptions)) {
    const page = byIdentity.get(identity)
    if (!page || page.kind !== 'method') throw fail('CLOUD_SDK_EN_PROPOSALS_UNKNOWN_PARAM', `${identity}: unknown method`)
    for (const [name, entry] of Object.entries(params)) {
      const param = page.params.find(candidate => candidate.name === name)
      if (!param) throw fail('CLOUD_SDK_EN_PROPOSALS_UNKNOWN_PARAM', `${identity}.${name}`)
      if (param.plumbing) throw fail('CLOUD_SDK_EN_PROPOSALS_PLUMBING_PARAM', `${identity}.${name}`)
      assertCuratedProse(entry.text, `proposals.paramDescriptions[${identity}].${name}`)
      if (!allowStale && entry.sourceHash !== sha256Text(param.description ?? '')) {
        throw fail('CLOUD_SDK_EN_PROPOSALS_STALE', `proposals.paramDescriptions[${identity}].${name}: sourceHash does not match the fragment description`)
      }
    }
  }
  return proposalDocument(sections)
}

function loadEnglishProposals(metaDir, {pages = null, allowStale = false} = {}) {
  const file = englishProposalsPath(metaDir)
  if (!fs.existsSync(file)) return null
  let value
  try {
    value = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    throw fail('CLOUD_SDK_EN_PROPOSALS_INVALID', `${file}: ${error.message}`)
  }
  const loadedPages = pages ?? loadPages(metaDir).pages
  return validateEnglishProposalDocument(value, {pages: loadedPages, allowStale})
}

/** Filter existing proposal entries to those whose source hashes still match
 * the current tree. Used before merging a new run so a changed source drops
 * the stale proposal instead of blocking or resurrecting old prose. */
function filterCurrentProposalSections(sectionsValue, {pages}) {
  const sections = normalizeSections(sectionsValue ?? emptySections())
  const bySlug = new Map(pages.map(page => [page.slug, page]))
  const byIdentity = new Map(pages.map(page => [pageIdentity(page), page]))
  const filtered = emptySections()
  for (const [slug, entry] of Object.entries(sections.summaries)) {
    const page = bySlug.get(slug)
    if (page && entry.sourceHash === sha256Text(page.summary)) filtered.summaries[slug] = {...entry}
  }
  for (const [identity, entry] of Object.entries(sections.docstrings)) {
    const page = byIdentity.get(identity)
    if (!page || (page.kind !== 'method' && page.kind !== 'service')) continue
    if (entry.sourceDocstringSha256 === overlayDocstringSourceHash(page)) filtered.docstrings[identity] = {...entry}
  }
  for (const [identity, params] of Object.entries(sections.paramDescriptions)) {
    const page = byIdentity.get(identity)
    if (!page || page.kind !== 'method') continue
    for (const [name, entry] of Object.entries(params)) {
      const param = page.params.find(candidate => candidate.name === name)
      if (!param || param.plumbing) continue
      if (entry.sourceHash !== sha256Text(param.description ?? '')) continue
      if (!filtered.paramDescriptions[identity]) filtered.paramDescriptions[identity] = {}
      filtered.paramDescriptions[identity][name] = {...entry}
    }
  }
  return filtered
}

function mergeProposalSections({existing = null, additions, pages}) {
  const base = existing
    ? filterCurrentProposalSections(normalizeSections(existing), {pages})
    : emptySections()
  const incoming = normalizeSections(additions ?? emptySections())
  const merged = {
    summaries: {...base.summaries, ...incoming.summaries},
    docstrings: {...base.docstrings, ...incoming.docstrings},
    paramDescriptions: Object.fromEntries([...new Set([...Object.keys(base.paramDescriptions), ...Object.keys(incoming.paramDescriptions)])].map(identity => [
      identity,
      {...(base.paramDescriptions[identity] ?? {}), ...(incoming.paramDescriptions[identity] ?? {})},
    ])),
  }
  return merged
}

/** Validate and atomically write the proposal overlay. An empty proposal set
 * removes the staging file (so off/empty keeps the tree byte-identical). */
function writeEnglishProposalDocument(metaDir, value, {pages = null} = {}) {
  const loadedPages = pages ?? (fs.existsSync(path.join(metaDir, 'landing.json')) ? loadPages(metaDir).pages : null)
  if (countSections(normalizeSections(value)) === 0) {
    const file = englishProposalsPath(metaDir)
    fs.rmSync(file, {force: true})
    return null
  }
  if (!Array.isArray(loadedPages)) throw fail('CLOUD_SDK_EN_PROPOSALS_PAGES_REQUIRED', 'pages are required to write proposals')
  const document = validateEnglishProposalDocument(proposalDocument(value), {pages: loadedPages})
  const file = englishProposalsPath(metaDir)
  writeJsonAtomic(file, document)
  return file
}

/** Explicit human promotion: re-validate proposal entries against the current
 * fragment facts/source hashes and move them into the reviewed `en.json`
 * overlay with `provenance: "reviewed"`. Never called by the agent stage or
 * workflow; a human runs it (or edits the overlay directly) on a reviewed PR. */
function promoteEnglishProposals({metaDir, keys = null} = {}) {
  const pages = loadPages(metaDir).pages
  const proposals = loadEnglishProposals(metaDir, {pages, allowStale: false})
  if (!proposals) return {promoted: [], remaining: 0, changed: false, reviewedPath: englishOverlayPath(metaDir), proposalPath: englishProposalsPath(metaDir)}
  const sections = normalizeSections(proposals)
  if (countSections(sections) === 0) return {promoted: [], remaining: 0, changed: false, reviewedPath: englishOverlayPath(metaDir), proposalPath: englishProposalsPath(metaDir)}
  const requested = keys === null || keys === undefined
    ? null
    : new Set(Array.isArray(keys) ? keys : [keys])
  const requestedSeen = new Set()
  const {candidateById} = buildEnglishPolishCandidates({metaDir, pages, selection: 'backfill'})
  const reviewed = loadEnglishOverlay(metaDir, {pages})
  const nextReviewed = {
    summaries: {...(reviewed?.summaries ?? {})},
    docstrings: {...(reviewed?.docstrings ?? {})},
    paramDescriptions: Object.fromEntries(Object.entries(reviewed?.paramDescriptions ?? {}).map(([identity, params]) => [identity, {...params}])),
  }
  const remaining = emptySections()
  const promoted = []

  const promoteEntry = ({section, key, param, entry, candidateId}) => {
    if (requested) {
      if (!requested.has(candidateId)) {
        if (section === 'summaries') remaining.summaries[key] = entry
        else if (section === 'docstrings') remaining.docstrings[key] = entry
        else {
          if (!remaining.paramDescriptions[key]) remaining.paramDescriptions[key] = {}
          remaining.paramDescriptions[key][param] = entry
        }
        return
      }
      requestedSeen.add(candidateId)
    }
    const candidate = candidateById.get(candidateId)
    if (!candidate) throw fail('CLOUD_SDK_EN_PROMOTION_UNKNOWN_PROPOSAL', candidateId)
    if (entry.sourceHash !== candidate.sourceHash && entry.sourceDocstringSha256 !== candidate.sourceHash) {
      throw fail('CLOUD_SDK_EN_PROMOTION_STALE', `${candidateId}: proposal source hash does not match the current source`)
    }
    const validation = validateEnglishPolishText({text: entry.text, candidate})
    if (!validation.ok) {
      throw fail('CLOUD_SDK_EN_PROMOTION_VALIDATION', `${candidateId}: ${validation.reason}`)
    }
    const text = validation.text
    if (section === 'summaries') {
      if (entry.sourceHash !== candidate.sourceHash) throw fail('CLOUD_SDK_EN_PROMOTION_STALE', candidateId)
      const existing = nextReviewed.summaries[candidate.slug]
      if (existing && existing.text !== text) {
        throw fail('CLOUD_SDK_EN_PROMOTION_CONFLICT', `${candidateId}: reviewed summary already exists with different text`)
      }
      nextReviewed.summaries[candidate.slug] = {text, sourceHash: candidate.sourceHash, provenance: REVIEWED_PROVENANCE}
    } else if (section === 'docstrings') {
      const existing = nextReviewed.docstrings[candidate.identity]
      if (existing && existing.text !== text) {
        throw fail('CLOUD_SDK_EN_PROMOTION_CONFLICT', `${candidateId}: reviewed docstring already exists with different text`)
      }
      nextReviewed.docstrings[candidate.identity] = {text, sourceDocstringSha256: candidate.sourceHash, provenance: REVIEWED_PROVENANCE}
    } else {
      if (!nextReviewed.paramDescriptions[candidate.identity]) nextReviewed.paramDescriptions[candidate.identity] = {}
      const existing = nextReviewed.paramDescriptions[candidate.identity][candidate.param]
      if (existing && existing.text !== text) {
        throw fail('CLOUD_SDK_EN_PROMOTION_CONFLICT', `${candidateId}: reviewed parameter description already exists with different text`)
      }
      nextReviewed.paramDescriptions[candidate.identity][candidate.param] = {text, sourceHash: candidate.sourceHash, provenance: REVIEWED_PROVENANCE}
    }
    promoted.push(candidateId)
  }

  for (const [slug, entry] of Object.entries(sections.summaries)) {
    promoteEntry({section: 'summaries', key: slug, param: null, entry, candidateId: proposalCandidateId({section: 'summaries', key: slug})})
  }
  for (const [identity, entry] of Object.entries(sections.docstrings)) {
    promoteEntry({section: 'docstrings', key: identity, param: null, entry, candidateId: proposalCandidateId({section: 'docstrings', key: identity})})
  }
  for (const [identity, params] of Object.entries(sections.paramDescriptions)) {
    for (const [param, entry] of Object.entries(params)) {
      promoteEntry({section: 'paramDescriptions', key: identity, param, entry, candidateId: proposalCandidateId({section: 'paramDescriptions', key: identity, param})})
    }
  }
  if (requested) {
    for (const key of requested) {
      if (!requestedSeen.has(key)) throw fail('CLOUD_SDK_EN_PROMOTION_UNKNOWN_KEY', key)
    }
  }
  if (promoted.length === 0) {
    return {promoted: [], remaining: countSections(remaining), changed: false, reviewedPath: englishOverlayPath(metaDir), proposalPath: englishProposalsPath(metaDir)}
  }

  const reviewedPath = englishOverlayPath(metaDir)
  const proposalPath = englishProposalsPath(metaDir)
  const reviewedSnapshot = snapshotFile(reviewedPath)
  const proposalSnapshot = snapshotFile(proposalPath)
  try {
    const reviewedDocument = {
      schemaVersion: '1.0',
      locale: 'en',
      summaries: sortJson(nextReviewed.summaries),
      docstrings: sortJson(nextReviewed.docstrings),
      paramDescriptions: sortJson(nextReviewed.paramDescriptions),
    }
    writeJsonAtomic(reviewedPath, reviewedDocument)
    loadEnglishOverlay(metaDir, {pages})
    writeEnglishProposalDocument(metaDir, remaining, {pages})
  } catch (error) {
    restoreFile(reviewedPath, reviewedSnapshot)
    restoreFile(proposalPath, proposalSnapshot)
    throw error
  }
  return {
    promoted,
    remaining: countSections(remaining),
    changed: true,
    reviewedPath,
    proposalPath,
  }
}

module.exports = {
  PROPOSALS_OVERLAY_FILE,
  PROPOSAL_PROVENANCE,
  REVIEWED_OVERLAY_FILE,
  REVIEWED_PROVENANCE,
  countSections,
  emptySections,
  englishProposalsPath,
  filterCurrentProposalSections,
  loadEnglishProposals,
  mergeProposalSections,
  normalizeSections,
  promoteEnglishProposals,
  proposalDocument,
  validateEnglishProposalDocument,
  writeEnglishProposalDocument,
}
