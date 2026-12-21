'use strict'

// L1/L2 shared-docs decision query/record bridge (US-06 / PR-6).
//
// L1 (manual update/propose) and L2 (cloud-pages refresh) share one view over the
// canonical `shared-docs/<group>/decisions.jsonl` store and the read-only legacy
// ledger/adjudication files. New writes go to the canonical store only; legacy files are
// never modified here.

const fs = require('node:fs')
const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const {
  appendDecisionRecord,
  canonicalDecisionRecord,
  createSharedDocsDecisionRecord,
  latestDecisions,
  parseDecisionStoreText,
  queryDecisions,
  readDecisions,
} = require(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'decision-store'))

const LEGACY_FILE_NAMES = Object.freeze([
  'ledger.json',
  'cloud-proposals-adjudication.json',
  'cloud-pages-adjudication.json',
])

function legacyFilesForGroup(groupDir) {
  const files = []
  for (const name of LEGACY_FILE_NAMES) {
    const file = path.join(groupDir, name)
    if (fs.existsSync(file)) files.push(file)
  }
  return files
}

function decisionStorePath(groupDir) {
  return path.join(groupDir, 'decisions.jsonl')
}

/** Dual-read the group's canonical store + legacy files. `latest: true` reduces to one
 * record per subject, ordered deterministically. */
function readSharedDocsDecisions({groupDir, group, latest = false, ...filters} = {}) {
  if (!groupDir) throw new Error('readSharedDocsDecisions requires groupDir')
  const resolvedGroup = group ?? path.basename(path.resolve(groupDir))
  return queryDecisions({
    storePath: decisionStorePath(groupDir),
    legacyFiles: legacyFilesForGroup(groupDir),
    lane: `shared-docs/${resolvedGroup}`,
    scope: resolvedGroup,
    group: resolvedGroup,
    latest,
    ...filters,
  })
}

/** Query helper for one page (all revisions or latest only). */
function decisionsForPage({groupDir, group, page, latest = false, ...filters} = {}) {
  return readSharedDocsDecisions({groupDir, group, page, latest, ...filters})
}

/** Record one new final decision into the canonical store only (never a legacy file). */
function recordSharedDocsDecision({groupDir, group, ...input} = {}) {
  if (!groupDir) throw new Error('recordSharedDocsDecision requires groupDir')
  const resolvedGroup = group ?? path.basename(path.resolve(groupDir))
  const record = createSharedDocsDecisionRecord({group: resolvedGroup, ...input})
  return appendDecisionRecord(decisionStorePath(groupDir), record)
}

/**
 * Merge canonical-store decisions into a legacy adjudication state's decision list so
 * existing suppression/deferral logic sees both stores without double-writing. Records may
 * carry enough structured subject details to map back to the adjudication suppression key.
 */
function mergeCanonicalIntoAdjudicationState({groupDir, group, mode, snapshot}) {
  // The snapshot's own legacy decisions[] entries are already the base list; read only the
  // canonical store here so frozen legacy ledger/adjudication files can never add stale
  // duplicate or malformed rows to the adjudication state.
  const view = readDecisions({
    storePath: decisionStorePath(groupDir),
    legacyFiles: [],
    lane: `shared-docs/${group}`,
    scope: group,
    group,
  })
  const baseDecisions = Array.isArray(snapshot?.decisions) ? snapshot.decisions : []
  const knownComments = new Set(baseDecisions.map(entry => `${entry.id}\u0000${entry.comment_id ?? ''}`))
  const decisions = [...baseDecisions]
  for (const record of view.records) {
    const commentId = record.details?.legacy?.comment_id ?? `canonical:${record.id}`
    const proposalKind = record.details?.proposal_kind ?? record.details?.kind ?? record.stage
    // Legacy and canonical records with no explicit mode only join when the mode matches
    // (shared-page vs cloud-pages lanes keep separate proposal namespaces).
    const recordMode = record.details?.legacy?.mode
    if (recordMode !== undefined && recordMode !== mode) continue
    const key = `${record.proposalId}\u0000${commentId}`
    if (knownComments.has(key)) continue
    const action = record.outcome === 'accepted' || record.outcome === 'applied'
      ? 'accept'
      : record.outcome === 'rejected' ? 'reject' : record.outcome === 'deferred' ? 'defer' : undefined
    if (!action) continue
    const page = record.details?.page ?? (record.candidateId.endsWith('.md') ? record.candidateId : undefined)
    if (typeof page !== 'string') continue
    const targetFile = record.details?.target_file ?? record.details?.file
    knownComments.add(key)
    decisions.push({
      comment_id: commentId,
      decided_at: record.decidedAt,
      proposals_sha256: record.details?.legacy?.proposals_sha256 ?? record.inputHash,
      pr_head: record.details?.legacy?.pr_head ?? '0'.repeat(40),
      id: record.proposalId,
      page,
      kind: proposalKind,
      action,
      ...(record.details?.adjudication_reason !== undefined || record.reason !== undefined
        ? {reason: record.details?.adjudication_reason ?? record.reason}
        : {}),
      ...(targetFile !== undefined ? {target_file: targetFile} : {}),
      ...(record.details?.file !== undefined ? {content_file: record.details.file} : {}),
      ...(record.details?.channel !== undefined ? {channel: record.details.channel} : {}),
      ...(record.details?.legacy?.base_pin !== undefined ? {base_pin: record.details.legacy.base_pin} : {}),
      ...(record.details?.legacy?.head_pin !== undefined ? {head_pin: record.details.legacy.head_pin} : {}),
    })
  }
  return {records: view.records, decisions}
}

/** Latest canonical/legacy decision index used by L1/L2 applier planning. */
function latestDecisionIndex({groupDir, group, ...filters} = {}) {
  const {records, ...view} = readSharedDocsDecisions({groupDir, group, ...filters})
  const latest = latestDecisions(records)
  const byPage = new Map()
  for (const record of latest) {
    const page = record.details?.page ?? (record.candidateId.endsWith('.md') ? record.candidateId : undefined)
    if (!page) continue
    if (!byPage.has(page)) byPage.set(page, [])
    byPage.get(page).push(record)
  }
  return {...view, records: latest, byPage}
}

module.exports = {
  LEGACY_FILE_NAMES,
  canonicalDecisionRecord,
  decisionStorePath,
  decisionsForPage,
  latestDecisionIndex,
  legacyFilesForGroup,
  mergeCanonicalIntoAdjudicationState,
  parseDecisionStoreText,
  readSharedDocsDecisions,
  recordSharedDocsDecision,
}
