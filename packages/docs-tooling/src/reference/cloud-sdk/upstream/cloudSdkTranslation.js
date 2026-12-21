'use strict'

// Shared zh-CN `summaries` translation stage wiring for the cloud-sdk refresh
// lane (US-08B / PR-8a, D1 + D8).
//
// The shared stage (`common/upstream/translation-stage.js`) owns missing /
// changed key planning, batching, cache, retry/degrade, placeholder/code-token
// validation and `translation-pending.json`. This adapter only supplies the
// cloud-sdk key model: one `summaries[slug]` entry per page (landing, client
// hub and method page alike — `methodSummaries` is never read or written), the
// staged overlay read/write-back, and the optional provenance sidecar that
// remembers the source hash of each accepted summary so a later refresh can
// detect a changed English summary instead of trusting presence alone.
//
// The module is pure with respect to the repository: it writes only inside the
// staged meta tree handed in and (when asked) the run `outDir` artifact. Model
// execution is injected (`client` / `createClient`) or resolved by the shared
// runtime from the D6 provider chain (`AGENTIC_PROVIDER_API_KEY` /
// `DEEPSEEK_API_KEY`, model/base-URL fallback chains).

const fs = require('node:fs')
const path = require('node:path')

const {
  buildTranslationPendingArtifact,
  evaluateTranslationGate,
  planPendingTranslations,
  runTranslationStage,
  sha256Hex,
  validateTranslationDefault,
} = require('../../common/upstream/translation-stage')
const {
  validateTranslationPendingArtifact,
} = require('../../common/upstream/production-schemas')
const {loadPages, loadTranslations} = require('../cloudSdkFragments')

const TRANSLATION_LOCALE = 'zh-CN'
const TRANSLATION_SCOPE = 'summaries'
const STAGE_ID = 'translate-zh'
const PROVENANCE_FILE = 'zh-CN.provenance.json'
const PROVENANCE_SCHEMA_VERSION = '1.0'
const PROVENANCE_VALUES = Object.freeze(['reviewed', 'translated', 'seed', 'pending'])
const SHA256_HEX = /^[0-9a-f]{64}$/u
const PENDING_ARTIFACT = 'translation-pending.json'

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  throw error
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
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
      // Best effort temp cleanup.
    }
    throw error
  }
}

function overlayPath(metaDir) {
  return path.join(metaDir, 'i18n', `${TRANSLATION_LOCALE}.json`)
}

function provenancePath(metaDir) {
  return path.join(metaDir, 'i18n', PROVENANCE_FILE)
}

/** Read the staged overlay, failing closed like the generator when the file is
 * absent (`CLOUD_SDK_TRANSLATION_MISSING`). Legacy `methodSummaries` sections
 * are tolerated on read and ignored (D8); they are never written back. */
function readTranslationOverlay(metaDir) {
  const file = overlayPath(metaDir)
  if (!fs.existsSync(file)) {
    fail('CLOUD_SDK_TRANSLATION_MISSING', `${TRANSLATION_LOCALE}: i18n/${TRANSLATION_LOCALE}.json`)
  }
  const overlay = loadTranslations(metaDir, TRANSLATION_LOCALE)
  if (!overlay || typeof overlay !== 'object' || Array.isArray(overlay)) {
    fail('CLOUD_SDK_TRANSLATION_SECTION', `${file}: overlay must be an object`)
  }
  if (overlay.summaries !== undefined && !isPlainObject(overlay.summaries)) {
    fail('CLOUD_SDK_TRANSLATION_SECTION', `${file}: summaries`)
  }
  return {overlay, summaries: overlay.summaries ?? {}}
}

/** Source entries: one `summaries[slug]` key per page, method pages included. */
function summarySourceEntries(metaDir) {
  const {pages} = loadPages(metaDir)
  return pages.map(page => ({key: page.slug, text: page.summary}))
}

/** Optional provenance sidecar: `{schemaVersion, locale, entries: {slug: {sourceHash, provenance}}}`.
 * Missing sidecar is the legacy compatible state (every overlay string counts
 * as reviewed). A malformed sidecar fails closed. */
function readTranslationProvenance(metaDir) {
  const file = provenancePath(metaDir)
  if (!fs.existsSync(file)) return {exists: false, entries: {}}
  let document
  try {
    document = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: ${error.message}`)
  }
  if (!isPlainObject(document) || document.schemaVersion !== PROVENANCE_SCHEMA_VERSION ||
      document.locale !== TRANSLATION_LOCALE || !isPlainObject(document.entries)) {
    fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: expected schemaVersion ${PROVENANCE_SCHEMA_VERSION}, locale ${TRANSLATION_LOCALE} and an entries map`)
  }
  const entries = {}
  for (const [slug, entry] of Object.entries(document.entries)) {
    if (typeof slug !== 'string' || slug.length === 0 || !isPlainObject(entry) ||
        typeof entry.sourceHash !== 'string' || !SHA256_HEX.test(entry.sourceHash) ||
        !PROVENANCE_VALUES.includes(entry.provenance)) {
      fail('CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID', `${file}: ${slug}: entry must carry a sha256 sourceHash and provenance in ${PROVENANCE_VALUES.join(', ')}`)
    }
    entries[slug] = {sourceHash: entry.sourceHash, provenance: entry.provenance}
  }
  return {exists: true, entries}
}

/** Build the shared translation-stage inputs for a staged meta tree. Existing
 * overlay entries are passed through untouched (strings stay reviewed legacy
 * values); provenance seed/pending marks are pending inputs; a source-hash
 * mismatch (or an explicit lane `changedKeys` entry) marks a key changed. */
function planCloudSdkSummaryTranslation({metaDir, changedKeys = []} = {}) {
  if (!nonEmptyString(metaDir)) fail('CLOUD_SDK_TRANSLATION_META_REQUIRED', 'metaDir is required')
  if (!Array.isArray(changedKeys)) fail('CLOUD_SDK_TRANSLATION_CHANGED_KEYS_INVALID', 'changedKeys must be an array of page slugs')
  const sourceEntries = summarySourceEntries(metaDir)
  const {summaries} = readTranslationOverlay(metaDir)
  const provenance = readTranslationProvenance(metaDir)
  const provenanceByKey = {}
  const pendingChanged = new Set()
  for (const key of changedKeys) {
    if (typeof key !== 'string' || key.length === 0) {
      fail('CLOUD_SDK_TRANSLATION_CHANGED_KEYS_INVALID', 'changedKeys must contain non-empty page slugs')
    }
    pendingChanged.add(key)
  }
  for (const source of sourceEntries) {
    const recorded = provenance.entries[source.key]
    if (!recorded) continue
    if (recorded.provenance === 'seed' || recorded.provenance === 'pending') {
      provenanceByKey[source.key] = recorded.provenance
    }
    if (recorded.sourceHash !== sha256Hex(source.text)) pendingChanged.add(source.key)
  }
  return {
    sourceEntries,
    existingTranslations: summaries,
    provenanceByKey,
    changedKeys: [...pendingChanged].sort(),
    provenance,
  }
}

/** Cloud-sdk summary validator hook layered over the shared default
 * (placeholder/code-token/reference/structure parity). */
function validateSummaryTranslation({sourceText, translation}) {
  const result = validateTranslationDefault({sourceText, translation})
  if (!result.ok) return result
  if (typeof translation !== 'string' || translation.trim().length === 0) {
    return {ok: false, reason: 'empty-translation'}
  }
  return {ok: true}
}

function writeOverlay(metaDir, summaries) {
  // Canonical shape: `{locale, summaries}` only. A legacy `methodSummaries`
  // section is neither read nor re-introduced (D8).
  const document = {locale: TRANSLATION_LOCALE, summaries}
  writeJsonAtomic(overlayPath(metaDir), document)
  return document
}

function buildProvenanceDocument({sourceEntries, summaries, appliedEntries, previousProvenance}) {
  const appliedByKey = new Map(appliedEntries.map(entry => [entry.key, entry]))
  const entries = {}
  for (const source of sourceEntries) {
    const prior = previousProvenance.entries[source.key] ?? null
    const applied = appliedByKey.get(source.key) ?? null
    const currentText = summaries[source.key]
    if (applied) {
      entries[source.key] = {
        sourceHash: sha256Hex(source.text),
        provenance: applied.provenance === 'reviewed' ? 'reviewed' : 'translated',
      }
    } else if (typeof currentText === 'string' && currentText.trim().length > 0) {
      if (prior) {
        // Never advance a pending/changed key's recorded hash without a
        // freshly accepted translation; report mode and fail-closed runs rely
        // on the previous hash to keep flagging it.
        entries[source.key] = prior
      } else {
        entries[source.key] = {sourceHash: sha256Hex(source.text), provenance: 'reviewed'}
      }
    } else if (prior) {
      entries[source.key] = prior
    }
  }
  return {
    schemaVersion: PROVENANCE_SCHEMA_VERSION,
    locale: TRANSLATION_LOCALE,
    entries,
  }
}

/** Execute the shared translation stage for cloud-sdk `summaries`.
 *
 * `mode` is the shared stage mode (`report` | `proposals` | `apply`). `report`
 * makes no model calls and writes nothing; `apply` writes accepted values back
 * into the staged `i18n/zh-CN.json` (preserving reviewed entries for unchanged
 * pages) and refreshes the provenance sidecar. Remaining missing/changed keys
 * are returned in the validated `translation-pending.json` document. */
async function runCloudSdkSummaryTranslation({
  metaDir,
  mode = 'report',
  changedKeys = [],
  client,
  createClient,
  env,
  limits,
  cache,
  provider,
  providerOptions,
  account,
  pricing,
  totalBudgetUsd,
  scopeBudgetsUsd,
  now,
  sleep,
  hooks,
  model,
  missingKey = 'degrade',
  stageId = STAGE_ID,
} = {}) {
  if (!nonEmptyString(metaDir)) fail('CLOUD_SDK_TRANSLATION_META_REQUIRED', 'metaDir is required')
  const plan = planCloudSdkSummaryTranslation({metaDir, changedKeys})
  const written = {done: false}
  let stagedSummariesAfter = plan.existingTranslations
  let appliedEntries = []

  const writeBack = ({accepted}) => {
    const merged = {...plan.existingTranslations}
    for (const entry of accepted) merged[entry.key] = entry.translation
    writeOverlay(metaDir, merged)
    stagedSummariesAfter = merged
    written.done = true
  }

  const result = await runTranslationStage({
    lane: 'cloud-sdk',
    scope: TRANSLATION_SCOPE,
    stageId,
    locale: TRANSLATION_LOCALE,
    mode,
    sourceEntries: plan.sourceEntries,
    existingTranslations: plan.existingTranslations,
    provenanceByKey: plan.provenanceByKey,
    changedKeys: plan.changedKeys,
    missingKey,
    validateTranslation: validateSummaryTranslation,
    writeBack,
    ...(client !== undefined ? {client} : {}),
    ...(createClient !== undefined ? {createClient} : {}),
    ...(env !== undefined ? {env} : {}),
    ...(limits !== undefined ? {limits} : {}),
    ...(cache !== undefined ? {cache} : {}),
    ...(provider !== undefined ? {provider} : {}),
    ...(providerOptions !== undefined ? {providerOptions} : {}),
    ...(account !== undefined ? {account} : {}),
    ...(pricing !== undefined ? {pricing} : {}),
    ...(totalBudgetUsd !== undefined ? {totalBudgetUsd} : {}),
    ...(scopeBudgetsUsd !== undefined ? {scopeBudgetsUsd} : {}),
    ...(now !== undefined ? {now} : {}),
    ...(sleep !== undefined ? {sleep} : {}),
    ...(hooks !== undefined ? {hooks} : {}),
    ...(model !== undefined ? {model} : {}),
  })

  if (mode === 'apply') {
    appliedEntries = result.applied ?? []
    // writeBack may not have run (no accepted entries): the staged overlay
    // still exists and its existing entries need provenance tracked.
    const {summaries} = readTranslationOverlay(metaDir)
    stagedSummariesAfter = summaries
    const provenance = buildProvenanceDocument({
      sourceEntries: plan.sourceEntries,
      summaries: stagedSummariesAfter,
      appliedEntries,
      previousProvenance: plan.provenance,
    })
    writeJsonAtomic(provenancePath(metaDir), provenance)
  }

  // The shared stage returns `pending: null` in `off` mode; the lane gate is
  // still fail-closed, so compute the exact pending artifact from the current
  // overlay inputs instead of treating off as complete.
  const pending = result.mode === 'off'
    ? buildTranslationPendingArtifact({
        lane: 'cloud-sdk',
        plan: planPendingTranslations({
          sourceEntries: plan.sourceEntries,
          existingTranslations: plan.existingTranslations,
          provenanceByKey: plan.provenanceByKey,
          changedKeys: plan.changedKeys,
          locale: TRANSLATION_LOCALE,
          scope: TRANSLATION_SCOPE,
        }),
      })
    : validateTranslationPendingArtifact(result.pending)
  return {
    result,
    pending,
    cache: result.cache,
    changedKeys: plan.changedKeys,
    sourceEntries: plan.sourceEntries,
    overlayPath: overlayPath(metaDir),
    provenancePath: provenancePath(metaDir),
    wroteOverlay: written.done,
  }
}

/** Fail-closed gate shared by stage/apply (and publish validation): report may
 * expose the pending list, every write/install mode throws when complete is
 * false. */
function assertCloudSdkTranslationComplete({pending, mode = 'apply'} = {}) {
  const gate = evaluateTranslationGate({mode, pending, lane: 'cloud-sdk'})
  if (gate.ok) return gate
  const entries = Array.isArray(pending?.pending) ? pending.pending : []
  const keys = entries.map(entry => entry.key)
  const sample = keys.slice(0, 10).join(', ')
  throw fail(
    'CLOUD_SDK_TRANSLATION_PENDING',
    `TRANSLATION_INCOMPLETE: cloud-sdk ${TRANSLATION_LOCALE} ${TRANSLATION_SCOPE} has ${gate.pendingCount} pending key(s) in ${mode} mode${sample ? `: ${sample}${keys.length > 10 ? ` (+${keys.length - 10})` : ''}` : ''}`,
  )
}

function writeTranslationPendingArtifact(pending, outDir) {
  const document = validateTranslationPendingArtifact(pending)
  if (!nonEmptyString(outDir)) return null
  const file = path.join(outDir, PENDING_ARTIFACT)
  writeJsonAtomic(file, document)
  return file
}

function buildTranslationReport({result, pending, gate = null, gateMode = 'report', artifactPath = null} = {}) {
  const complete = pending?.complete === true
  const evaluated = gate ?? evaluateTranslationGate({mode: gateMode, pending, lane: 'cloud-sdk'})
  return {
    stageId: result?.stageId ?? STAGE_ID,
    mode: result?.mode ?? 'report',
    status: result?.status ?? 'report',
    reason: result?.reason ?? null,
    complete,
    code: complete ? null : 'CLOUD_SDK_TRANSLATION_PENDING',
    gate: evaluated,
    counts: result?.counts ?? null,
    pending: Array.isArray(pending?.pending) ? pending.pending : [],
    artifact: pending ?? null,
    ...(artifactPath ? {artifacts: {translationPending: artifactPath}} : {}),
  }
}

module.exports = {
  PENDING_ARTIFACT,
  PROVENANCE_FILE,
  PROVENANCE_SCHEMA_VERSION,
  STAGE_ID,
  TRANSLATION_LOCALE,
  TRANSLATION_SCOPE,
  assertCloudSdkTranslationComplete,
  buildTranslationReport,
  overlayPath,
  planCloudSdkSummaryTranslation,
  provenancePath,
  readTranslationOverlay,
  readTranslationProvenance,
  runCloudSdkSummaryTranslation,
  summarySourceEntries,
  validateSummaryTranslation,
  writeJsonAtomic,
  writeTranslationPendingArtifact,
}
