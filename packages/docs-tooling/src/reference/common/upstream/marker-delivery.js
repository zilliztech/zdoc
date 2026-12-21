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
 * Execute one approved marker delivery against an upstream repository checkout. All shell
 * calls are injected (`spawn`) so tests can exercise the full ordering without network;
 * production uses the shared rearm helper, a non-forceful branch push, and the shared
 * Draft-PR argument builder. It never merges the PR.
 */
function deliverMarkerPullRequest({
  plan,
  upstreamRepoDir,
  token,
  statePath,
  now = new Date().toISOString(),
  spawn,
  log,
}) {
  if (!plan || plan.status !== 'approved' || plan.approved !== true) return plan
  if (!upstreamRepoDir) fail('MARKER_UPSTREAM_REPO_REQUIRED', 'deliverMarkerPullRequest requires upstreamRepoDir')
  const request = normalizeMarkerRequest(plan.request)
  const baseRef = plan.baseRef ?? DEFAULT_BASE_REF
  const filePath = path.resolve(upstreamRepoDir, request.file)
  const repoRoot = path.resolve(upstreamRepoDir)
  if (filePath !== repoRoot && !filePath.startsWith(`${repoRoot}${path.sep}`)) {
    fail('MARKER_PATH_ESCAPE', `upstream file escapes the repository checkout: ${request.file}`)
  }
  const currentText = fs.readFileSync(filePath, 'utf8')
  if (currentText !== plan.baseText) {
    fail('MARKER_BASE_DRIFT', `upstream file ${request.file} changed since the marker patch was planned`)
  }
  const diffCheck = validateMarkerOnlyDiff({baseText: currentText, nextText: plan.nextText, request})
  if (!diffCheck.ok) fail('MARKER_DIFF_INVALID', diffCheck.errors.join('; '))
  const runner = spawn ?? require('node:child_process').spawnSync
  const run = (command, args, options = {}) => {
    const result = runner(command, args, {encoding: 'utf8', ...options})
    if (result?.error || result?.status !== 0) {
      const detail = result?.error ? String(result.error.message || result.error) : String(result?.stderr || '').trim()
      fail('MARKER_DELIVERY_COMMAND_FAILED', `${command} ${args.join(' ')} failed: ${detail.slice(0, 500)}`)
    }
    return result
  }
  const pushUrl = pushUrlFor({repository: request.repository, token})
  // Fresh local branch in the caller's upstream checkout.
  run('git', ['-C', upstreamRepoDir, 'config', 'user.name', 'github-actions[bot]'])
  run('git', ['-C', upstreamRepoDir, 'config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'])
  run('git', ['-C', upstreamRepoDir, 'checkout', '-b', plan.branch, baseRef])
  fs.writeFileSync(filePath, plan.nextText)
  run('git', ['-C', upstreamRepoDir, 'add', '--', request.file])
  const staged = run('git', ['-C', upstreamRepoDir, 'diff', '--cached', '--name-only'])
  const stagedFiles = String(staged.stdout || '').trim().split('\n').filter(Boolean)
  if (stagedFiles.length !== 1 || stagedFiles[0] !== request.file) {
    fail('MARKER_DIFF_INVALID', `staged files ${JSON.stringify(stagedFiles)} do not match the marker-only whitelist`)
  }
  run('git', ['-C', upstreamRepoDir, 'commit', '-m', `docs: add ${request.proposed_block_id} block markers in ${request.file}`])
  const head = run('git', ['-C', upstreamRepoDir, 'rev-parse', 'HEAD'])
  const headSha = String(head.stdout || '').trim()
  if (!/^[0-9a-f]{40}$/.test(headSha)) fail('MARKER_HEAD_INVALID', `git rev-parse HEAD returned ${JSON.stringify(headSha)}`)
  // Shared rearm: stale deterministic branch with no open PR is replaced before pushing;
  // an open PR is never deleted and blocks this delivery as single-flight.
  const rearm = rearmBranch({
    repository: request.repository,
    branch: plan.branch,
    mode: DEFAULT_REARM_MODE,
    token,
    pushUrl,
    spawn: runner,
    log: log ?? (() => {}),
  })
  if (rearm.reason === 'open-pull-request') {
    fs.writeFileSync(filePath, currentText)
    return {status: 'open-existing', deduped: true, approved: true, branch: plan.branch, entry: plan.entry}
  }
  run('git', ['-C', upstreamRepoDir, 'push', pushUrl, `HEAD:refs/heads/${plan.branch}`])
  const bodyPath = path.join(upstreamRepoDir, plan.prBodyFile)
  fs.writeFileSync(bodyPath, plan.prBody)
  let created
  try {
    created = run('gh', plan.prArgs, {cwd: upstreamRepoDir})
  } finally {
    fs.rmSync(bodyPath, {force: true})
  }
  const prUrl = String(created.stdout || '').trim().split('\n').filter(Boolean).pop() ?? null
  const entry = {
    ...plan.entry,
    status: 'open',
    ...(prUrl ? {pr_url: prUrl} : {}),
    head_sha: headSha,
    updated_at: now,
  }
  if (statePath) {
    upsertMarkerEntry(statePath, entry)
  }
  return {status: 'opened', approved: true, draft: true, branch: plan.branch, prUrl, headSha, entry, prArgs: plan.prArgs}
}

module.exports = {
  DEFAULT_BASE_REF,
  DEFAULT_BRANCH_PREFIX,
  DEFAULT_MARKER_LABEL,
  MARKER_DELIVERY_KIND,
  MARKER_DELIVERY_SCHEMA_VERSION,
  MarkerDeliveryError,
  commitMarkerDeliveryPlan,
  deliverMarkerPullRequest,
  extractMarkerRequestFromDecision,
  hasMarkerPair,
  insertMarkerLines,
  isHumanApprovedMarkerDecision,
  loadMarkerState,
  markerBranchName,
  markerKey,
  markerLines,
  markerStatePath,
  markerTransformGate,
  normalizeMarkerRequest,
  planMarkerDelivery,
  recordMarkerPullRequestOutcome,
  saveMarkerState,
  upsertMarkerEntry,
  validateMarkerOnlyDiff,
  validateMarkerOnlyFileDiff,
}
