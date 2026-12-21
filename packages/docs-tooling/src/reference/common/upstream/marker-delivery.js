'use strict'

// Human-approved, marker-only upstream Draft PR delivery (US-06 / PR-6, D2).
//
// Cloud-only prose/pages/fragments are never written back to the upstream docs repository.
// What D2 permits is a single narrowly-scoped exception: after a human approves a
// `propose_upstream_marker` decision in the local decision store/PR, the shared delivery
// helper may open a *Draft* PR against `source.repository` whose diff contains ONLY an
// inserted pair of `<!-- doc:block:start id="..." -->` / `<!-- doc:block:end id="..." -->`
// markers at the declared anchor heading. The diff whitelist below rejects every other byte
// change (cloud prose, fragment text, transform content, unrelated files).
//
// Delivery rules mirror the shared non-upstream delivery contract:
//   * no automatic upstream PR before explicit human approval;
//   * deterministic branch from the lane config prefix, single-flight, stale-branch rearm
//     through `delivery.js`, Draft + label via the shared PR argument builders;
//   * never auto-merge;
//   * persist upstream PR URL/head/status; dedupe an already-present marker or open PR;
//   * an upstream PR that was closed without merging is recorded `rejected` and is never
//     automatically reopened;
//   * after merge, the local transform waits until the group's pin catches up to the merge
//     commit and the marker is present at that pin.

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const {
  DEFAULT_REARM_MODE,
  decideRearm,
  pullRequestCreateArgs,
  pushUrlFor,
  rearmBranch,
  validateBranch,
  validateRepository,
} = require('./delivery')
const { canonicalDecisionRecord } = require('./decision-store')

const MARKER_DELIVERY_SCHEMA_VERSION = 1
const MARKER_DELIVERY_KIND = 'shared-docs-upstream-marker-delivery'
const DEFAULT_MARKER_LABEL = 'cloud-marker'
const DEFAULT_BRANCH_PREFIX = 'cloud-marker/'
const DEFAULT_BASE_REF = 'master'
const BLOCK_ID = /^[a-z0-9][a-z0-9-]*$/
const REPOSITORY_PATH = /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/

class MarkerDeliveryError extends Error {
  constructor(code, message) {
    super(`${code}: ${message}`)
    this.name = 'MarkerDeliveryError'
    this.code = code
  }
}

const fail = (code, message) => {
  throw new MarkerDeliveryError(code, message)
}

const isPlainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)

function sha256(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex')
}

function stableStringify(value) {
  if (value === undefined) return 'undefined'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(entry => stableStringify(entry)).join(',')}]`
  const keys = Object.keys(value).filter(key => value[key] !== undefined).sort()
  return `{${keys.map(key => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`
}

function markerLines(blockId) {
  if (typeof blockId !== 'string' || !BLOCK_ID.test(blockId)) {
    fail('MARKER_BLOCK_ID_INVALID', `proposed_block_id must match /^[a-z0-9][a-z0-9-]*$/: ${JSON.stringify(blockId)}`)
  }
  return {
    start: `<!-- doc:block:start id="${blockId}" -->`,
    end: `<!-- doc:block:end id="${blockId}" -->`,
  }
}

function normalizeMarkerRequest(input) {
  if (!isPlainObject(input)) fail('MARKER_REQUEST_INVALID', 'marker request must be an object')
  const {repository, file, anchor_heading: anchorHeading, proposed_block_id: blockId, transform_draft: transformDraft} = input
  if (typeof repository !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/.test(repository)) {
    fail('MARKER_REQUEST_INVALID', 'repository must be an owner/repo slug')
  }
  if (typeof file !== 'string' || !REPOSITORY_PATH.test(file) || !file.endsWith('.md') || file.split('/').some(part => part === '.' || part === '..')) {
    fail('MARKER_REQUEST_INVALID', 'file must be a repository-relative .md path without traversal')
  }
  if (typeof anchorHeading !== 'string' || !anchorHeading.trim()) {
    fail('MARKER_REQUEST_INVALID', 'anchor_heading must be a nonempty string')
  }
  const lines = markerLines(blockId)
  if (!isPlainObject(transformDraft) || !['add', 'replace', 'remove'].includes(transformDraft.operation)) {
    fail('MARKER_REQUEST_INVALID', 'transform_draft.operation must be add, replace or remove')
  }
  if (transformDraft.operation === 'add' && !['before', 'after'].includes(transformDraft.position)) {
    fail('MARKER_REQUEST_INVALID', 'transform_draft.position must be before or after for add')
  }
  if (transformDraft.operation !== 'add' && transformDraft.position !== undefined) {
    fail('MARKER_REQUEST_INVALID', 'transform_draft.position is only allowed for add')
  }
  return {
    repository,
    file,
    anchor_heading: anchorHeading,
    proposed_block_id: blockId,
    transform_draft: {
      operation: transformDraft.operation,
      ...(transformDraft.position !== undefined ? {position: transformDraft.position} : {}),
    },
    markers: lines,
  }
}

function detectEol(text) {
  return text.includes('\r\n') ? '\r\n' : '\n'
}

function splitFileLines(text) {
  return text.split(/\r?\n/)
}

function headingTextOfLine(line) {
  const match = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/.exec(line)
  return match ? match[1].trim() : null
}

function findAnchorHeadingIndex(lines, anchorHeading) {
  const target = anchorHeading.trim().replace(/^#{1,6}\s+/, '').trim()
  const matches = []
  for (let index = 0; index < lines.length; index += 1) {
    const heading = headingTextOfLine(lines[index])
    if (heading !== null && heading === target) matches.push(index)
  }
  if (matches.length === 0) fail('MARKER_ANCHOR_NOT_FOUND', `anchor heading not found: ${JSON.stringify(anchorHeading)}`)
  if (matches.length > 1) fail('MARKER_ANCHOR_AMBIGUOUS', `anchor heading appears ${matches.length} times: ${JSON.stringify(anchorHeading)}`)
  return matches[0]
}

function hasMarkerPair(text, blockId) {
  const {start, end} = markerLines(blockId)
  return text.includes(start) && text.includes(end)
}

function hasPartialMarker(text, blockId) {
  const {start, end} = markerLines(blockId)
  return text.includes(start) !== text.includes(end)
}

function insertionIndexFor(request, headingIndex) {
  if (request.transform_draft.operation === 'add' && request.transform_draft.position === 'before') return headingIndex
  return headingIndex + 1
}

function insertMarkerLines(baseText, request) {
  const normalized = normalizeMarkerRequest(request)
  const {start, end} = normalized.markers
  if (hasPartialMarker(baseText, normalized.proposed_block_id)) {
    fail('MARKER_PARTIAL_EXISTING', `upstream file carries only one half of marker ${normalized.proposed_block_id}`)
  }
  if (hasMarkerPair(baseText, normalized.proposed_block_id)) {
    return {status: 'already-present', text: baseText, request: normalized}
  }
  const eol = detectEol(baseText)
  const lines = splitFileLines(baseText)
  const headingIndex = findAnchorHeadingIndex(lines, normalized.anchor_heading)
  const insertionIndex = insertionIndexFor(normalized, headingIndex)
  const nextLines = [...lines.slice(0, insertionIndex), start, end, ...lines.slice(insertionIndex)]
  const nextText = nextLines.join(eol)
  const validation = validateMarkerOnlyDiff({
    baseText,
    nextText,
    request: normalized,
  })
  if (!validation.ok) fail('MARKER_DIFF_INVALID', validation.errors.join('; '))
  return {
    status: 'planned',
    text: nextText,
    request: normalized,
    insertion: {
      marker_anchor: normalized.anchor_heading,
      line: insertionIndex + 1,
      lines: [start, end],
    },
  }
}

/**
 * Hard diff whitelist: nextText must equal baseText with exactly the two marker lines
 * inserted at the declared anchor. Any prose, fragment, whitespace or other line edit is
 * rejected.
 */
function validateMarkerOnlyDiff({baseText, nextText, request}) {
  const errors = []
  if (typeof baseText !== 'string' || typeof nextText !== 'string') {
    return {ok: false, errors: ['baseText and nextText must be strings']}
  }
  let normalized
  try {
    normalized = normalizeMarkerRequest(request)
  } catch (error) {
    return {ok: false, errors: [error.message]}
  }
  const {start, end} = normalized.markers
  const baseLines = splitFileLines(baseText)
  const nextLines = splitFileLines(nextText)
  if (nextLines.length !== baseLines.length + 2) {
    return {ok: false, errors: [`diff must insert exactly the two marker lines (base ${baseLines.length} lines, next ${nextLines.length})`]}
  }
  let prefix = 0
  while (prefix < baseLines.length && baseLines[prefix] === nextLines[prefix]) prefix += 1
  let suffix = 0
  while (
    suffix < baseLines.length - prefix
    && baseLines[baseLines.length - 1 - suffix] === nextLines[nextLines.length - 1 - suffix]
  ) suffix += 1
  if (prefix + suffix !== baseLines.length) {
    return {ok: false, errors: ['base lines outside the marker insertion were modified or deleted']}
  }
  if (nextLines[prefix] !== start || nextLines[prefix + 1] !== end) {
    return {ok: false, errors: [`inserted lines must be exactly the paired markers ${JSON.stringify(start)} / ${JSON.stringify(end)}`]}
  }
  let headingIndex
  try {
    headingIndex = findAnchorHeadingIndex(baseLines, normalized.anchor_heading)
  } catch (error) {
    return {ok: false, errors: [error.message]}
  }
  const allowed = insertionIndexFor(normalized, headingIndex)
  if (prefix !== allowed) {
    return {ok: false, errors: [`markers must be inserted at the declared anchor ${JSON.stringify(normalized.anchor_heading)} (expected line ${allowed + 1}, got ${prefix + 1})`]}
  }
  return {ok: true, errors, insertionLine: prefix + 1}
}

function validateMarkerOnlyFileDiff({files, request}) {
  if (!Array.isArray(files) || files.length === 0) {
    return {ok: false, errors: ['marker-only delivery must mention exactly one changed file']}
  }
  if (files.length !== 1) {
    return {ok: false, errors: [`marker-only delivery changed ${files.length} files; only ${request.file} is allowed`]}
  }
  const [file] = files
  if (file.path !== request.file) {
    return {ok: false, errors: [`changed file ${JSON.stringify(file.path)} is not the declared upstream file ${JSON.stringify(request.file)}`]}
  }
  return validateMarkerOnlyDiff({baseText: file.baseText, nextText: file.nextText, request})
}

function markerStatePath(groupDir) {
  return path.join(groupDir, 'upstream-markers.json')
}

/**
 * Merge a restored (previous run artifact) marker state into the current one: per key the
 * entry with the newer `updated_at` wins, so dedupe, rejection and notification records
 * survive across runs. Both inputs are validated fail-closed before merging.
 */
function mergeMarkerState({statePath, restoredPath, now = new Date().toISOString()}) {
  const current = loadMarkerState(statePath)
  const restored = loadMarkerState(restoredPath)
  const byKey = new Map()
  for (const entry of [...restored.state.entries, ...current.state.entries]) {
    const existing = byKey.get(entry.key)
    if (existing === undefined || String(entry.updated_at ?? '') > String(existing.updated_at ?? '')) {
      byKey.set(entry.key, entry)
    }
  }
  return saveMarkerState(statePath, {entries: [...byKey.values()]})
}

function emptyMarkerState() {
  return {schema_version: MARKER_DELIVERY_SCHEMA_VERSION, kind: MARKER_DELIVERY_KIND, entries: []}
}

function parseMarkerState(text, {label = 'upstream-markers.json'} = {}) {
  if (text === undefined || text === null || text.trim() === '') return emptyMarkerState()
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    fail('MARKER_STATE_INVALID', `${label} is not valid JSON: ${error.message}`)
  }
  if (!isPlainObject(parsed) || parsed.schema_version !== MARKER_DELIVERY_SCHEMA_VERSION || parsed.kind !== MARKER_DELIVERY_KIND || !Array.isArray(parsed.entries)) {
    fail('MARKER_STATE_INVALID', `${label} is not a ${MARKER_DELIVERY_KIND} file`)
  }
  const seen = new Set()
  const entries = []
  for (const [index, entry] of parsed.entries.entries()) {
    const at = `${label}: entries[${index}]`
    if (!isPlainObject(entry)) fail('MARKER_STATE_INVALID', `${at} must be an object`)
    for (const field of ['key', 'repository', 'file', 'block_id']) {
      if (typeof entry[field] !== 'string' || !entry[field].trim()) fail('MARKER_STATE_INVALID', `${at}.${field} must be a nonempty string`)
    }
    if (!['planned', 'open', 'merged', 'rejected', 'already-present'].includes(entry.status)) {
      fail('MARKER_STATE_INVALID', `${at}.status is not a known marker delivery state`)
    }
    if (seen.has(entry.key)) fail('MARKER_STATE_CONFLICT', `${at}.key duplicates an existing entry: ${entry.key}`)
    seen.add(entry.key)
    entries.push(entry)
  }
  return {schema_version: MARKER_DELIVERY_SCHEMA_VERSION, kind: MARKER_DELIVERY_KIND, entries}
}

function loadMarkerState(statePath) {
  let text
  try { text = fs.readFileSync(statePath, 'utf8') } catch (error) {
    if (error.code === 'ENOENT') return {exists: false, path: statePath, state: emptyMarkerState()}
    throw error
  }
  return {exists: true, path: statePath, state: parseMarkerState(text, {label: statePath})}
}

function saveMarkerState(statePath, state) {
  const entries = [...state.entries].sort((left, right) => (left.key < right.key ? -1 : left.key > right.key ? 1 : 0))
  const normalized = {
    schema_version: MARKER_DELIVERY_SCHEMA_VERSION,
    kind: MARKER_DELIVERY_KIND,
    entries,
  }
  const text = `${JSON.stringify(normalized, null, 2)}\n`
  const existing = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8') : undefined
  if (existing === text) return {path: statePath, written: false, state: normalized}
  fs.mkdirSync(path.dirname(path.resolve(statePath)), {recursive: true})
  const temp = `${statePath}.tmp-${process.pid}`
  fs.writeFileSync(temp, text)
  fs.renameSync(temp, statePath)
  return {path: statePath, written: true, state: normalized}
}

function markerKey({repository, file, proposed_block_id: blockId}) {
  return `${repository}\u0000${file}\u0000${blockId}`
}

function upsertMarkerEntry(statePath, entry) {
  const loaded = loadMarkerState(statePath)
  if (!isPlainObject(entry) || typeof entry.key !== 'string' || !entry.key) {
    fail('MARKER_STATE_INVALID', 'marker state entry requires a nonempty key')
  }
  const entries = loaded.state.entries.filter(existing => existing.key !== entry.key)
  entries.push({...entry})
  const saved = saveMarkerState(statePath, {entries})
  return {path: statePath, written: saved.written, entry, state: saved.state}
}

function markerBranchName({branchPrefix = DEFAULT_BRANCH_PREFIX, blockId}) {
  if (typeof branchPrefix !== 'string' || !branchPrefix.endsWith('/')) {
    fail('MARKER_BRANCH_INVALID', `branch prefix must end with '/': ${JSON.stringify(branchPrefix)}`)
  }
  const branch = `${branchPrefix}${blockId}`
  try {
    return validateBranch(branch)
  } catch (error) {
    fail('MARKER_BRANCH_INVALID', error.message)
  }
}

/** H.9: several approved markers for the same upstream repository are delivered together on
 * one deterministic batch branch/PR. The name derives only from validated identifiers, so the
 * same batch always maps to the same branch (rearm/single-flight stays exact). */
function markerBatchBranchName({branchPrefix = DEFAULT_BRANCH_PREFIX, repository, keys}) {
  if (typeof branchPrefix !== 'string' || !branchPrefix.endsWith('/')) {
    fail('MARKER_BRANCH_INVALID', `branch prefix must end with '/': ${JSON.stringify(branchPrefix)}`)
  }
  if (typeof repository !== 'string') fail('MARKER_BRANCH_INVALID', 'batch branch requires a repository')
  if (!Array.isArray(keys) || keys.length < 2) fail('MARKER_BRANCH_INVALID', 'batch branch requires at least two markers')
  const sorted = [...keys].sort()
  const digest = sha256(stableStringify([repository, sorted])).slice(0, 10)
  const branch = `${branchPrefix}batch-${digest}`
  try {
    return validateBranch(branch)
  } catch (error) {
    fail('MARKER_BRANCH_INVALID', error.message)
  }
}

function markerBatchId({repository, keys}) {
  const sorted = [...keys].sort()
  return `batch-${sha256(stableStringify([repository, sorted])).slice(0, 10)}`
}

function isHumanApprovedMarkerDecision(decision) {
  let record
  try {
    record = canonicalDecisionRecord(decision)
  } catch {
    return false
  }
  if (record.details?.kind !== 'propose_upstream_marker' && record.stage !== 'propose_upstream_marker') return false
  if (!['accepted', 'applied'].includes(record.outcome)) return false
  if (record.actor?.type !== 'human') return false
  return true
}

function extractMarkerRequestFromDecision(decision) {
  const details = decision.details ?? {}
  const request = details.upstream_marker_request ?? details.marker_request ?? details.request ?? details
  return normalizeMarkerRequest(request)
}

/** Validate a decision and plan the marker-only Draft PR without touching any file/remote. */
function planMarkerDelivery({
  decision,
  sourceRepository,
  group,
  baseRef = DEFAULT_BASE_REF,
  label = DEFAULT_MARKER_LABEL,
  branchPrefix = DEFAULT_BRANCH_PREFIX,
  upstreamFileText,
  previousEntry,
  openPullRequest = false,
  remoteBranchExists = false,
  upstreamPrState,
  now = new Date().toISOString(),
}) {
  if (sourceRepository !== undefined) validateRepository(sourceRepository)
  if (!isHumanApprovedMarkerDecision(decision)) {
    return {
      status: 'blocked',
      approved: false,
      reason: 'APPROVAL_REQUIRED',
      detail: 'propose_upstream_marker requires an accepted/applied human decision before any upstream PR',
    }
  }
  const record = canonicalDecisionRecord(decision)
  const request = extractMarkerRequestFromDecision(record)
  const expectedRepository = sourceRepository ?? request.repository
  if (request.repository !== expectedRepository) {
    fail('MARKER_REPOSITORY_MISMATCH', `marker request names ${request.repository} but source.repository is ${expectedRepository}`)
  }
  const branch = markerBranchName({branchPrefix, blockId: request.proposed_block_id})
  const key = markerKey({repository: request.repository, file: request.file, proposed_block_id: request.proposed_block_id})
  const context = {
    key,
    group,
    repository: request.repository,
    file: request.file,
    block_id: request.proposed_block_id,
    branch,
    base_ref: baseRef,
    decision_id: record.id,
    request_hash: sha256(stableStringify(request)),
  }

  if (previousEntry?.status === 'rejected') {
    return {
      status: 'rejected',
      key,
      branch,
      repository: request.repository,
      file: request.file,
      noAutoReopen: true,
      reason: 'UPSTREAM_PR_CLOSED_UNMERGED',
      entry: previousEntry,
    }
  }
  if (previousEntry?.status === 'merged') {
    return {
      status: 'merged',
      key,
      branch,
      repository: request.repository,
      file: request.file,
      entry: previousEntry,
      detail: 'upstream PR merged; wait for the group pin to catch up before applying the local transform',
    }
  }
  if (previousEntry?.status === 'open') {
    if (upstreamPrState?.state === 'closed') {
      if (upstreamPrState.merged === true) {
        const entry = {
          ...previousEntry,
          ...context,
          status: 'merged',
          ...(upstreamPrState.url !== undefined ? {pr_url: upstreamPrState.url} : {}),
          ...(upstreamPrState.merge_commit_sha !== undefined ? {merge_commit_sha: upstreamPrState.merge_commit_sha} : {}),
          updated_at: now,
        }
        return {status: 'merged', key, branch, repository: request.repository, file: request.file, entry, event: 'upstream-merged'}
      }
      const entry = {
        ...previousEntry,
        ...context,
        status: 'rejected',
        reason: 'UPSTREAM_PR_CLOSED_UNMERGED',
        no_auto_reopen: true,
        ...(upstreamPrState.url !== undefined ? {pr_url: upstreamPrState.url} : {}),
        updated_at: now,
      }
      return {
        status: 'rejected',
        key,
        branch,
        repository: request.repository,
        file: request.file,
        noAutoReopen: true,
        reason: 'UPSTREAM_PR_CLOSED_UNMERGED',
        entry,
        event: 'upstream-closed-unmerged',
      }
    }
    if (upstreamPrState?.state === 'merged') {
      const entry = {
        ...previousEntry,
        ...context,
        status: 'merged',
        ...(upstreamPrState.merge_commit_sha !== undefined ? {merge_commit_sha: upstreamPrState.merge_commit_sha} : {}),
        ...(upstreamPrState.url !== undefined ? {pr_url: upstreamPrState.url} : {}),
        updated_at: now,
      }
      return {status: 'merged', key, branch, repository: request.repository, file: request.file, entry, event: 'upstream-merged'}
    }
    return {
      status: 'open-existing',
      key,
      branch,
      repository: request.repository,
      file: request.file,
      pr_url: previousEntry.pr_url,
      head_sha: previousEntry.head_sha,
      entry: previousEntry,
      deduped: true,
    }
  }
  if (upstreamFileText !== undefined) {
    if (hasPartialMarker(upstreamFileText, request.proposed_block_id)) {
      fail('MARKER_PARTIAL_EXISTING', `upstream file carries only one half of marker ${request.proposed_block_id}`)
    }
    if (hasMarkerPair(upstreamFileText, request.proposed_block_id)) {
      const entry = {
        ...context,
        status: 'already-present',
        ...(previousEntry?.pr_url !== undefined ? {pr_url: previousEntry.pr_url} : {}),
        ...(previousEntry?.pr_number !== undefined ? {pr_number: previousEntry.pr_number} : {}),
        ...(previousEntry?.head_sha !== undefined ? {head_sha: previousEntry.head_sha} : {}),
        updated_at: now,
      }
      return {status: 'already-present', key, branch, repository: request.repository, file: request.file, entry, deduped: true}
    }
  }
  if (openPullRequest) {
    return {
      status: 'open-existing',
      key,
      branch,
      repository: request.repository,
      file: request.file,
      pr_url: previousEntry?.pr_url,
      head_sha: previousEntry?.head_sha,
      entry: previousEntry,
      deduped: true,
    }
  }
  if (typeof upstreamFileText !== 'string') {
    fail('MARKER_UPSTREAM_FILE_REQUIRED', 'planMarkerDelivery needs the base upstream file text to build the marker patch')
  }
  const insertion = insertMarkerLines(upstreamFileText, request)
  if (insertion.status === 'already-present') {
    const entry = {...context, status: 'already-present', updated_at: now}
    return {status: 'already-present', key, branch, repository: request.repository, file: request.file, entry, deduped: true}
  }
  const rearm = decideRearm({branch, openPrCount: 0, remoteBranchExists: Boolean(remoteBranchExists), mode: DEFAULT_REARM_MODE})
  const title = `docs: add ${request.proposed_block_id} block markers in ${request.file}`
  const body = [
    '## Marker-only upstream injection block',
    '',
    `This Draft PR inserts only the paired marker lines for \`${request.proposed_block_id}\` at the declared anchor in \`${request.file}\`.`,
    'No Cloud-only prose, page content, transform fragment or generated reference content is included.',
    '',
    '### Allowed diff',
    '',
    '```diff',
    `+${request.markers.start}`,
    `+${request.markers.end}`,
    '```',
    '',
    `Approved by local decision \`${record.id}\` (${record.actor.id}).`,
    '',
    '_Draft only; this automation never merges or approves the upstream pull request._',
    '',
  ].join('\n')
  const bodyPath = `.cloud-marker-pr-body-${request.proposed_block_id}.md`
  const args = pullRequestCreateArgs({
    repository: request.repository,
    base: baseRef,
    head: branch,
    title,
    bodyFile: bodyPath,
    labels: [label],
    draft: true,
  })
  const entry = {
    ...context,
    status: 'planned',
    draft: true,
    label,
    title,
    rearm: rearm.deleteRemoteBranch ? 'delete-stale-when-no-open-pr' : 'none',
    requested_at: now,
    updated_at: now,
  }
  return {
    status: 'approved',
    approved: true,
    key,
    branch,
    repository: request.repository,
    file: request.file,
    baseRef,
    label,
    draft: true,
    noAutoMerge: true,
    request,
    record,
    insertion,
    baseText: upstreamFileText,
    nextText: insertion.text,
    prBody: body,
    prBodyFile: bodyPath,
    prArgs: args,
    rearm,
    entry,
  }
}

/**
 * H.9 batch planner: plan every human-approved `propose_upstream_marker` decision of one
 * group against one upstream repository. Markers that already have state (open PR, merged,
 * rejected, already-present) are deduped and never re-planned; the remaining pending markers
 * are grouped into ONE marker-only Draft PR per upstream repository with a deterministic
 * batch branch. Raw/agent proposals and any non-approved decision land in `blocked` and are
 * never delivered. The result is pure: no file, branch or remote is touched.
 */
function planMarkerDeliveryBatch({
  decisions,
  sourceRepository,
  group,
  baseRef = DEFAULT_BASE_REF,
  label = DEFAULT_MARKER_LABEL,
  branchPrefix = DEFAULT_BRANCH_PREFIX,
  upstreamFileTexts,
  stateEntries = [],
  remoteBranchExists = false,
  now = new Date().toISOString(),
}) {
  if (typeof sourceRepository !== 'string') fail('MARKER_REPOSITORY_MISMATCH', 'planMarkerDeliveryBatch requires the group source.repository')
  validateRepository(sourceRepository)
  if (!Array.isArray(decisions)) fail('MARKER_REQUEST_INVALID', 'decisions must be an array')
  if (!isPlainObject(upstreamFileTexts)) fail('MARKER_UPSTREAM_FILE_REQUIRED', 'upstreamFileTexts must map repository file paths to text')
  const entriesByKey = new Map()
  for (const entry of Array.isArray(stateEntries) ? stateEntries : []) {
    if (isPlainObject(entry) && typeof entry.key === 'string') entriesByKey.set(entry.key, entry)
  }
  const blocked = []
  const handled = []
  const pending = []
  const pendingKeys = new Set()
  for (const decision of decisions) {
    const decisionId = isPlainObject(decision) && typeof decision.id === 'string' ? decision.id : 'unknown'
    if (!isHumanApprovedMarkerDecision(decision)) {
      blocked.push({
        decision_id: decisionId,
        reason: 'APPROVAL_REQUIRED',
        detail: 'propose_upstream_marker requires an accepted/applied human decision before any upstream PR',
      })
      continue
    }
    let record
    let request
    try {
      record = canonicalDecisionRecord(decision)
      request = normalizeMarkerRequest(extractMarkerRequestFromDecision(record))
      if (request.repository !== sourceRepository) {
        fail('MARKER_REPOSITORY_MISMATCH', `marker request names ${request.repository} but source.repository is ${sourceRepository}`)
      }
    } catch (error) {
      blocked.push({
        decision_id: decisionId,
        reason: error instanceof MarkerDeliveryError ? error.code : 'MARKER_REQUEST_INVALID',
        detail: String(error?.message || error).slice(0, 500),
      })
      continue
    }
    const key = markerKey({repository: request.repository, file: request.file, proposed_block_id: request.proposed_block_id})
    const previousEntry = entriesByKey.get(key)
    if (previousEntry && ['rejected', 'merged', 'open'].includes(previousEntry.status)) {
      handled.push({
        key,
        status: previousEntry.status,
        decision_id: record.id,
        ...(previousEntry.status === 'rejected' ? {noAutoReopen: true} : {}),
        ...(previousEntry.pr_url !== undefined ? {pr_url: previousEntry.pr_url} : {}),
        entry: previousEntry,
        deduped: previousEntry.status !== 'rejected',
      })
      continue
    }
    if (pendingKeys.has(key)) {
      // Two approved decisions naming the same marker deliver exactly one marker PR; the
      // duplicate approval is recorded, not re-planned. A stale `planned` state entry from a
      // crashed run still re-plans here — that is the recovery path (shared rearm handles the
      // deterministic branch), and a merged/rejected/open entry never reaches this branch.
      handled.push({key, status: 'duplicate-decision', decision_id: record.id, deduped: true})
      continue
    }
    const text = upstreamFileTexts[request.file]
    try {
      if (typeof text !== 'string') {
        fail('MARKER_UPSTREAM_FILE_REQUIRED', `the upstream checkout does not carry ${request.file}`)
      }
      if (hasPartialMarker(text, request.proposed_block_id)) {
        fail('MARKER_PARTIAL_EXISTING', `upstream file carries only one half of marker ${request.proposed_block_id}`)
      }
      if (hasMarkerPair(text, request.proposed_block_id)) {
        const entry = {
          key,
          group,
          repository: request.repository,
          file: request.file,
          block_id: request.proposed_block_id,
          decision_id: record.id,
          status: 'already-present',
          updated_at: now,
        }
        handled.push({key, status: 'already-present', decision_id: record.id, entry, deduped: true})
        continue
      }
    } catch (error) {
      blocked.push({
        decision_id: record.id,
        reason: error instanceof MarkerDeliveryError ? error.code : 'MARKER_REQUEST_INVALID',
        detail: String(error?.message || error).slice(0, 500),
      })
      continue
    }
    pending.push({key, record, request})
    pendingKeys.add(key)
  }

  // Deterministic order: one marker per (repository, file, block id) tuple, sorted by key.
  pending.sort((left, right) => (left.key < right.key ? -1 : left.key > right.key ? 1 : 0))
  const deliveries = []
  if (pending.length > 0) {
    const repository = pending[0].request.repository
    const keys = pending.map(entry => entry.key)
    const isBatch = pending.length > 1
    const batchId = isBatch ? markerBatchId({repository, keys}) : null
    const branch = isBatch
      ? markerBatchBranchName({branchPrefix, repository, keys})
      : markerBranchName({branchPrefix, blockId: pending[0].request.proposed_block_id})
    const files = new Map()
    for (const entry of pending) {
      const baseText = upstreamFileTexts[entry.request.file]
      const insertion = insertMarkerLines(baseText, entry.request)
      const existing = files.get(entry.request.file) ?? {
        path: entry.request.file,
        baseText,
        nextText: baseText,
        blocks: [],
      }
      existing.nextText = insertion.text
      existing.blocks.push({
        key: entry.key,
        decision_id: entry.record.id,
        block_id: entry.request.proposed_block_id,
        anchor_heading: entry.request.anchor_heading,
        insertion: insertion.insertion,
      })
      files.set(entry.request.file, existing)
    }
    const fileList = [...files.values()].sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0))
    // Defense in depth: the combined per-file diff must be exactly the paired marker
    // insertions at their declared anchors — no prose, fragments or other files.
    for (const file of fileList) {
      const fileRequests = pending.filter(entry => entry.request.file === file.path).map(entry => entry.request)
      const check = validateMarkerOnlyBatchFileDiff({baseText: file.baseText, nextText: file.nextText, requests: fileRequests})
      if (!check.ok) fail('MARKER_DIFF_INVALID', check.errors.join('; '))
    }
    const title = isBatch
      ? `docs: add ${pending.length} Zilliz Cloud block markers`
      : `docs: add ${pending[0].request.proposed_block_id} block markers in ${pending[0].request.file}`
    const bodyLines = [
      '## Marker-only upstream injection block',
      '',
      isBatch
        ? `This Draft PR inserts only the paired marker comments for ${pending.length} approved blocks.`
        : `This Draft PR inserts only the paired marker comments for \`${pending[0].request.proposed_block_id}\`.`,
      'No Cloud-only prose, page content, transform fragment or generated reference content is included.',
      '',
      '### Allowed diff',
      '',
      '```diff',
      ...pending.flatMap(entry => [`+${entry.request.markers.start} (${entry.request.file})`, `+${entry.request.markers.end}`]),
      '```',
      '',
      ...pending.map(entry => `Approved by local decision \`${entry.record.id}\` (${entry.record.actor.id}).`),
      '',
      '_Draft only; this automation never merges or approves the upstream pull request._',
      '',
    ]
    const prBody = bodyLines.join('\n')
    const prBodyFile = isBatch
      ? `.cloud-marker-pr-body-${batchId}.md`
      : `.cloud-marker-pr-body-${pending[0].request.proposed_block_id}.md`
    const prArgs = pullRequestCreateArgs({
      repository,
      base: baseRef,
      head: branch,
      title,
      bodyFile: prBodyFile,
      labels: [label],
      draft: true,
    })
    const rearm = decideRearm({branch, openPrCount: 0, remoteBranchExists: Boolean(remoteBranchExists), mode: DEFAULT_REARM_MODE})
    const entries = pending.map(entry => ({
      key: entry.key,
      group,
      repository: entry.request.repository,
      file: entry.request.file,
      block_id: entry.request.proposed_block_id,
      branch,
      base_ref: baseRef,
      decision_id: entry.record.id,
      request_hash: sha256(stableStringify(entry.request)),
      status: 'planned',
      draft: true,
      label,
      title,
      ...(isBatch ? {batch_id: batchId, batch_branch: branch, batch_members: keys.slice()} : {}),
      rearm: rearm.deleteRemoteBranch ? 'delete-stale-when-no-open-pr' : 'none',
      requested_at: now,
      updated_at: now,
    }))
    deliveries.push({
      repository,
      batch: isBatch,
      ...(isBatch ? {batch_id: batchId} : {}),
      branch,
      baseRef,
      label,
      draft: true,
      noAutoMerge: true,
      files: fileList,
      markers: pending.map(entry => ({
        key: entry.key,
        decision_id: entry.record.id,
        block_id: entry.request.proposed_block_id,
        file: entry.request.file,
        request: entry.request,
      })),
      title,
      prBody,
      prBodyFile,
      prArgs,
      rearm,
      entries,
    })
  }
  return {sourceRepository, group, blocked, handled, deliveries}
}

/** Hard batch-level diff whitelist: nextText must equal baseText plus exactly the paired
 * marker lines of every request, inserted at each declared anchor, in deterministic order. */
function validateMarkerOnlyBatchFileDiff({baseText, nextText, requests}) {
  if (!Array.isArray(requests) || requests.length === 0) {
    return {ok: false, errors: ['marker-only batch delivery requires at least one marker request']}
  }
  const errors = []
  let expected = baseText
  for (const request of requests) {
    const insertion = insertMarkerLines(expected, request)
    if (insertion.status !== 'planned') {
      errors.push(`marker ${request.proposed_block_id} could not be inserted: ${insertion.status}`)
      continue
    }
    expected = insertion.text
  }
  if (errors.length > 0) return {ok: false, errors}
  if (nextText !== expected) {
    return {ok: false, errors: ['combined batch diff must be exactly the declared marker insertions at their declared anchors']}
  }
  return {ok: true, errors}
}

/** Persist a planned/opened/merged/rejected transition returned by planMarkerDelivery. */
function commitMarkerDeliveryPlan({plan, statePath, now = new Date().toISOString()}) {
  if (!plan || typeof plan.status !== 'string') fail('MARKER_PLAN_INVALID', 'commitMarkerDeliveryPlan requires a plan')
  if (!plan.entry) return {statePath, written: false, entry: undefined}
  const entry = {...plan.entry, updated_at: plan.entry.updated_at ?? now}
  const saved = upsertMarkerEntry(statePath, entry)
  return {statePath, written: saved.written, entry, state: saved.state}
}

/** Record the outcome of an upstream PR delivery: opened, merged, or closed unmerged. */
function recordMarkerPullRequestOutcome({
  statePath,
  key,
  outcome,
  prUrl,
  prNumber,
  headSha,
  mergeCommitSha,
  now = new Date().toISOString(),
}) {
  if (!['open', 'merged', 'closed-unmerged'].includes(outcome)) {
    fail('MARKER_OUTCOME_INVALID', `outcome must be open, merged or closed-unmerged: ${JSON.stringify(outcome)}`)
  }
  const loaded = loadMarkerState(statePath)
  const existing = loaded.state.entries.find(entry => entry.key === key)
  if (!existing) fail('MARKER_STATE_ENTRY_MISSING', `no marker state entry for ${JSON.stringify(key)}`)
  const status = outcome === 'closed-unmerged' ? 'rejected' : outcome === 'merged' ? 'merged' : 'open'
  const entry = {
    ...existing,
    status,
    ...(prUrl !== undefined ? {pr_url: prUrl} : {}),
    ...(prNumber !== undefined ? {pr_number: prNumber} : {}),
    ...(headSha !== undefined ? {head_sha: headSha} : {}),
    ...(outcome === 'merged' && mergeCommitSha !== undefined ? {merge_commit_sha: mergeCommitSha} : {}),
    ...(outcome === 'closed-unmerged' ? {reason: 'UPSTREAM_PR_CLOSED_UNMERGED', no_auto_reopen: true} : {}),
    updated_at: now,
  }
  const saved = upsertMarkerEntry(statePath, entry)
  return {statePath, written: saved.written, entry}
}

/**
 * Gate for applying the local transform/fragment: the upstream marker PR must be merged
 * and the group's pin must have caught up to the merge commit (and, when supplied, the
 * upstream file at that pin must contain the marker pair).
 */
function markerTransformGate({
  entry,
  markerId,
  pinCommit,
  pinIncludesMerge,
  upstreamFileTextAtPin,
}) {
  const blockId = markerId ?? entry?.block_id
  if (!entry) return {ready: false, reason: 'MARKER_DELIVERY_UNKNOWN'}
  if (entry.status === 'rejected' || entry.status === 'planned' || entry.status === 'open') {
    return {ready: false, reason: 'UPSTREAM_PR_NOT_MERGED', status: entry.status}
  }
  if (entry.status === 'merged') {
    const includesMerge = typeof pinIncludesMerge === 'boolean'
      ? pinIncludesMerge
      : Boolean(entry.merge_commit_sha && pinCommit && pinCommit === entry.merge_commit_sha)
    if (!includesMerge) return {ready: false, reason: 'PIN_NOT_CAUGHT_UP', mergeCommit: entry.merge_commit_sha ?? null}
    if (typeof upstreamFileTextAtPin === 'string') {
      if (!hasMarkerPair(upstreamFileTextAtPin, blockId)) return {ready: false, reason: 'MARKER_NOT_AT_PIN'}
    }
    return {ready: true, reason: 'PIN_CAUGHT_UP'}
  }
  if (entry.status === 'already-present') {
    if (typeof upstreamFileTextAtPin === 'string' && !hasMarkerPair(upstreamFileTextAtPin, blockId)) {
      return {ready: false, reason: 'MARKER_NOT_AT_PIN'}
    }
    if (pinIncludesMerge === false) return {ready: false, reason: 'PIN_NOT_CAUGHT_UP'}
    return {ready: true, reason: 'ALREADY_PRESENT'}
  }
  return {ready: false, reason: 'MARKER_DELIVERY_STATE_UNKNOWN'}
}

/**
 * Execute one approved marker delivery plan (single marker or same-upstream batch) against an
 * upstream repository checkout. All shell calls are injected (`spawn`) so tests can exercise
 * the full ordering without network; production uses the shared rearm helper, a non-forceful
 * branch push, and the shared Draft-PR argument builder. It never merges the PR and writes
 * exactly the whitelisted marker lines of the plan's files.
 */
function deliverMarkerBatchPullRequest({
  delivery,
  upstreamRepoDir,
  token,
  statePath,
  now = new Date().toISOString(),
  spawn,
  log,
}) {
  if (!isPlainObject(delivery) || !Array.isArray(delivery.files) || delivery.files.length === 0 ||
      typeof delivery.branch !== 'string' || typeof delivery.repository !== 'string') {
    fail('MARKER_PLAN_INVALID', 'deliverMarkerBatchPullRequest requires a planned batch delivery')
  }
  if (!upstreamRepoDir) fail('MARKER_UPSTREAM_REPO_REQUIRED', 'deliverMarkerBatchPullRequest requires upstreamRepoDir')
  const repoRoot = path.resolve(upstreamRepoDir)
  const plannedFiles = delivery.files.map(file => ({
    ...file,
    absolutePath: path.resolve(repoRoot, file.path),
  }))
  for (const file of plannedFiles) {
    if (file.absolutePath !== repoRoot && !file.absolutePath.startsWith(`${repoRoot}${path.sep}`)) {
      fail('MARKER_PATH_ESCAPE', `upstream file escapes the repository checkout: ${file.path}`)
    }
    if (typeof file.baseText !== 'string' || typeof file.nextText !== 'string') {
      fail('MARKER_DIFF_INVALID', `planned file ${file.path} must carry base and next text`)
    }
  }
  const runner = spawn ?? require('node:child_process').spawnSync
  const run = (command, args, options = {}) => {
    const result = runner(command, args, {encoding: 'utf8', ...options})
    if (result?.error || result?.status !== 0) {
      const detail = result?.error ? String(result.error.message || result.error) : String(result?.stderr || '').trim()
      fail('MARKER_DELIVERY_COMMAND_FAILED', `${command} ${args.join(' ')} failed: ${detail.slice(0, 500)}`)
    }
    return result
  }
  // Drift gate before any write: every planned base file must still be byte-identical, and
  // the composed patch must still satisfy the marker-only whitelist.
  const currentTexts = new Map()
  for (const file of plannedFiles) {
    const currentText = fs.readFileSync(file.absolutePath, 'utf8')
    if (currentText !== file.baseText) {
      fail('MARKER_BASE_DRIFT', `upstream file ${file.path} changed since the marker patch was planned`)
    }
    currentTexts.set(file.path, currentText)
  }
  const markersByFile = new Map()
  for (const marker of delivery.markers ?? []) {
    const list = markersByFile.get(marker.request.file) ?? []
    list.push(marker.request)
    markersByFile.set(marker.request.file, list)
  }
  for (const file of plannedFiles) {
    const diffCheck = validateMarkerOnlyBatchFileDiff({
      baseText: file.baseText,
      nextText: file.nextText,
      requests: markersByFile.get(file.path) ?? [],
    })
    if (!diffCheck.ok) fail('MARKER_DIFF_INVALID', diffCheck.errors.join('; '))
  }
  const pushUrl = pushUrlFor({repository: delivery.repository, token})
  // Fresh local branch in the caller's upstream checkout.
  run('git', ['-C', upstreamRepoDir, 'config', 'user.name', 'github-actions[bot]'])
  run('git', ['-C', upstreamRepoDir, 'config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'])
  run('git', ['-C', upstreamRepoDir, 'checkout', '-b', delivery.branch, delivery.baseRef ?? DEFAULT_BASE_REF])
  for (const file of plannedFiles) {
    fs.writeFileSync(file.absolutePath, file.nextText)
  }
  run('git', ['-C', upstreamRepoDir, 'add', '--', ...plannedFiles.map(file => file.path)])
  const staged = run('git', ['-C', upstreamRepoDir, 'diff', '--cached', '--name-only'])
  const stagedFiles = String(staged.stdout || '').trim().split('\n').filter(Boolean).sort()
  const expectedFiles = plannedFiles.map(file => file.path).sort()
  if (
    stagedFiles.length !== expectedFiles.length ||
    stagedFiles.some((file, index) => file !== expectedFiles[index])
  ) {
    fail('MARKER_DIFF_INVALID', `staged files ${JSON.stringify(stagedFiles)} do not match the marker-only whitelist ${JSON.stringify(expectedFiles)}`)
  }
  run('git', ['-C', upstreamRepoDir, 'commit', '-m', delivery.title])
  const head = run('git', ['-C', upstreamRepoDir, 'rev-parse', 'HEAD'])
  const headSha = String(head.stdout || '').trim()
  if (!/^[0-9a-f]{40}$/.test(headSha)) fail('MARKER_HEAD_INVALID', `git rev-parse HEAD returned ${JSON.stringify(headSha)}`)
  // Shared rearm: stale deterministic branch with no open PR is replaced before pushing;
  // an open PR is never deleted and blocks this delivery as single-flight.
  const rearm = rearmBranch({
    repository: delivery.repository,
    branch: delivery.branch,
    mode: DEFAULT_REARM_MODE,
    token,
    pushUrl,
    spawn: runner,
    log: log ?? (() => {}),
  })
  if (rearm.reason === 'open-pull-request') {
    for (const file of plannedFiles) {
      fs.writeFileSync(file.absolutePath, currentTexts.get(file.path))
    }
    return {status: 'open-existing', deduped: true, approved: true, branch: delivery.branch, entries: delivery.entries}
  }
  run('git', ['-C', upstreamRepoDir, 'push', pushUrl, `HEAD:refs/heads/${delivery.branch}`])
  const bodyPath = path.join(upstreamRepoDir, delivery.prBodyFile)
  fs.writeFileSync(bodyPath, delivery.prBody)
  let created
  try {
    created = run('gh', delivery.prArgs, {cwd: upstreamRepoDir})
  } finally {
    fs.rmSync(bodyPath, {force: true})
  }
  const prUrl = String(created.stdout || '').trim().split('\n').filter(Boolean).pop() ?? null
  const entries = (delivery.entries ?? []).map(entry => ({
    ...entry,
    status: 'open',
    ...(prUrl ? {pr_url: prUrl} : {}),
    head_sha: headSha,
    updated_at: now,
  }))
  if (statePath) {
    for (const entry of entries) upsertMarkerEntry(statePath, entry)
  }
  return {
    status: 'opened',
    approved: true,
    draft: true,
    batch: delivery.batch === true,
    ...(delivery.batch_id !== undefined ? {batchId: delivery.batch_id} : {}),
    branch: delivery.branch,
    prUrl,
    headSha,
    entries,
    prArgs: delivery.prArgs,
  }
}

/**
 * Read-only upstream PR state refresh for marker entries whose PR is open (H.9 state
 * handling): a PR that upstream closed merged moves to `merged` with the merge commit; a PR
 * closed unmerged moves to `rejected` (`no_auto_reopen`) so the caller notifies the user once
 * and never reopens it. `spawn` is injected; production runs `gh pr view` with a read token.
 */
function refreshOpenMarkerEntries({statePath, spawn = require('node:child_process').spawnSync, now = new Date().toISOString()}) {
  const loaded = loadMarkerState(statePath)
  const transitions = {merged: [], rejected: [], open: []}
  for (const entry of loaded.state.entries) {
    if (entry.status !== 'open' || (entry.pr_number === undefined && entry.pr_url === undefined)) continue
    const prNumber = entry.pr_number ?? Number((entry.pr_url ?? '').split('/').pop())
    if (!Number.isInteger(prNumber) || prNumber <= 0) continue
    const result = spawn('gh', [
      'pr', 'view', String(prNumber),
      '--repo', entry.repository,
      '--json', 'state,mergedAt,url,mergeCommit',
    ], {encoding: 'utf8'})
    if (result?.error || result?.status !== 0) {
      fail('MARKER_UPSTREAM_STATE_QUERY_FAILED', `gh pr view ${prNumber} failed: ${String(result?.stderr || result?.error?.message || '').trim().slice(0, 500)}`)
    }
    let view
    try {
      view = JSON.parse(String(result.stdout || '{}'))
    } catch (error) {
      fail('MARKER_UPSTREAM_STATE_QUERY_FAILED', `gh pr view ${prNumber} returned invalid JSON: ${error.message}`)
    }
    const merged = view.state === 'MERGED' || view.mergedAt !== undefined && view.mergedAt !== null
    const closedUnmerged = view.state === 'CLOSED' && !merged
    if (!merged && !closedUnmerged) {
      transitions.open.push(entry.key)
      continue
    }
    const updated = {
      ...entry,
      status: merged ? 'merged' : 'rejected',
      ...(view.url !== undefined ? {pr_url: view.url} : {}),
      ...(merged && view.mergeCommit?.oid !== undefined ? {merge_commit_sha: view.mergeCommit.oid} : {}),
      ...(!merged ? {reason: 'UPSTREAM_PR_CLOSED_UNMERGED', no_auto_reopen: true} : {}),
      updated_at: now,
    }
    upsertMarkerEntry(statePath, updated)
    transitions[merged ? 'merged' : 'rejected'].push(updated)
  }
  return transitions
}

// ---------------------------------------------------------------------------------------------
// Closed-unmerged notification (H.9): an upstream PR that was closed without merging is
// recorded `rejected` and never reopened; the user is notified through an idempotent,
// deduplicated issue. `github` is injected so tests never touch a real API.
// ---------------------------------------------------------------------------------------------

const CLOSED_UNMERGED_ISSUE_TITLE_PREFIX = '[shared-docs] upstream marker PR closed unmerged'

function rejectedMarkersAwaitingNotification(statePath) {
  return loadMarkerState(statePath).state.entries
    .filter(entry => entry.status === 'rejected' && !isPlainObject(entry.notification))
}

function closedUnmergedIssueContent(entry) {
  return {
    title: `${CLOSED_UNMERGED_ISSUE_TITLE_PREFIX}: ${entry.repository} ${entry.block_id}`,
    body: [
      `The upstream marker Draft PR for block \`${entry.block_id}\` in \`${entry.repository}\` (${entry.file}) was closed without merging.`,
      '',
      ...(entry.pr_url !== undefined ? [`Upstream PR: ${entry.pr_url}`, ''] : []),
      ...(entry.branch !== undefined ? [`Branch: \`${entry.branch}\``, ''] : []),
      ...(entry.decision_id !== undefined ? [`Local decision: \`${entry.decision_id}\``, ''] : []),
      'Per the marker-delivery policy this automation never reopens, re-pushes or merges an upstream PR that upstream closed.',
      '',
      'If the marker is still wanted, handle it upstream manually (reopen or merge the PR) or record a **new** human-approved `propose_upstream_marker` decision; a fresh decision may open a new marker-only Draft PR, but this rejection state is never auto-cleared.',
    ].join('\n'),
  }
}

function recordMarkerIssueNotification({statePath, key, issueUrl, issueNumber, now = new Date().toISOString()}) {
  if (typeof issueUrl !== 'string' || !issueUrl) fail('MARKER_NOTIFICATION_INVALID', 'issueUrl is required')
  const loaded = loadMarkerState(statePath)
  const existing = loaded.state.entries.find(entry => entry.key === key)
  if (!existing) fail('MARKER_STATE_ENTRY_MISSING', `no marker state entry for ${JSON.stringify(key)}`)
  const entry = {
    ...existing,
    notification: {
      kind: 'closed-unmerged-issue',
      ...(issueNumber !== undefined ? {issue_number: issueNumber} : {}),
      issue_url: issueUrl,
      notified_at: now,
    },
    updated_at: now,
  }
  upsertMarkerEntry(statePath, entry)
  return {statePath, entry}
}

/** Notify once per rejected marker: find an open issue with the exact deterministic title
 * (dedupe) or create it, then record the notification in the marker state so later runs are
 * no-ops (no spam). `github` is a synchronous adapter so the CLI can drive it with the
 * `gh` CLI without an event loop. */
function notifyRejectedMarkers({statePath, github, now = new Date().toISOString()}) {
  if (!isPlainObject(github) || typeof github.findOpenIssueByTitle !== 'function' || typeof github.createIssue !== 'function') {
    fail('MARKER_NOTIFICATION_INVALID', 'notifyRejectedMarkers requires a github adapter with findOpenIssueByTitle and createIssue')
  }
  const results = []
  for (const entry of rejectedMarkersAwaitingNotification(statePath)) {
    const {title, body} = closedUnmergedIssueContent(entry)
    const existingIssue = github.findOpenIssueByTitle(title)
    let issue = existingIssue
    let created = false
    if (!issue) {
      issue = github.createIssue({title, body})
      created = true
    }
    const recorded = recordMarkerIssueNotification({
      statePath,
      key: entry.key,
      issueUrl: issue.url,
      issueNumber: issue.number,
      now,
    })
    results.push({
      key: entry.key,
      block_id: entry.block_id,
      repository: entry.repository,
      title,
      issue_url: recorded.entry.notification.issue_url,
      ...(issue.number !== undefined ? {issue_number: issue.number} : {}),
      created,
      deduped: !created,
    })
  }
  return results
}


/** Single-marker compatibility wrapper: plan shape → batch delivery shape, one delegate. */
function deliverMarkerPullRequest({plan, upstreamRepoDir, token, statePath, now, spawn, log}) {
  if (!plan || plan.status !== 'approved' || plan.approved !== true) return plan
  const request = normalizeMarkerRequest(plan.request)
  const result = deliverMarkerBatchPullRequest({
    delivery: {
      repository: request.repository,
      batch: false,
      branch: plan.branch,
      baseRef: plan.baseRef ?? DEFAULT_BASE_REF,
      files: [{path: request.file, baseText: plan.baseText, nextText: plan.nextText}],
      markers: [{key: plan.key, decision_id: plan.record?.id, block_id: request.proposed_block_id, file: request.file, request}],
      title: plan.title,
      prBody: plan.prBody,
      prBodyFile: plan.prBodyFile,
      prArgs: plan.prArgs,
      entries: [plan.entry],
    },
    upstreamRepoDir,
    token,
    statePath,
    now,
    spawn,
    log,
  })
  if (result.status === 'opened') {
    return {
      status: 'opened',
      approved: true,
      draft: true,
      branch: result.branch,
      prUrl: result.prUrl,
      headSha: result.headSha,
      entry: result.entries[0],
      prArgs: result.prArgs,
    }
  }
  if (result.status === 'open-existing') {
    return {...result, entry: result.entries?.[0] ?? plan.entry}
  }
  return result
}

module.exports = {
  DEFAULT_BASE_REF,
  DEFAULT_BRANCH_PREFIX,
  DEFAULT_MARKER_LABEL,
  MARKER_DELIVERY_KIND,
  MARKER_DELIVERY_SCHEMA_VERSION,
  MarkerDeliveryError,
  closedUnmergedIssueContent,
  commitMarkerDeliveryPlan,
  deliverMarkerBatchPullRequest,
  deliverMarkerPullRequest,
  extractMarkerRequestFromDecision,
  hasMarkerPair,
  insertMarkerLines,
  isHumanApprovedMarkerDecision,
  loadMarkerState,
  markerBatchBranchName,
  markerBranchName,
  markerKey,
  markerLines,
  markerStatePath,
  markerTransformGate,
  mergeMarkerState,
  normalizeMarkerRequest,
  notifyRejectedMarkers,
  planMarkerDelivery,
  planMarkerDeliveryBatch,
  recordMarkerIssueNotification,
  recordMarkerPullRequestOutcome,
  rejectedMarkersAwaitingNotification,
  refreshOpenMarkerEntries,
  saveMarkerState,
  upsertMarkerEntry,
  validateMarkerOnlyBatchFileDiff,
  validateMarkerOnlyDiff,
  validateMarkerOnlyFileDiff,
}
