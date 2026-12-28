import { createHash } from 'node:crypto'
import { CLOUD_PAGE_CHANNELS, CLOUD_PROPOSAL_BODY_KINDS } from './cloud-proposals'
import type { CloudPageChannel } from './cloud-proposals'
import { PAGE_METADATA_FIELDS } from './manual-config'
import { collectHeadings } from './links/anchors'
import { isRepositoryPath } from './yaml'

/**
 * PR-reply adjudication of cloud-content proposals (CA-WP7).
 *
 * The proposal documents produced by the two cloud lanes are advisory: a human must decide what
 * becomes a real byte change. This module is the whole deterministic contract behind that
 * decision. It owns, with no I/O of its own:
 *
 *   1. the snapshot a lane commits next to its staged content,
 *      `shared-docs/<group>/cloud-proposals-adjudication.json` (shared-page lane) or
 *      `shared-docs/<group>/cloud-pages-adjudication.json` (cloud-pages lane);
 *   2. the reply block a reviewer posts in a PR comment;
 *   3. the append-only decision ledger carried by that same file and re-read by both lanes next
 *      run, so a `reject` stays rejected and a `defer` is re-proposed;
 *   4. the surgical `manual.yaml` text edit a new-page `accept` performs.
 *
 * Two invariants drive every rule here.
 *
 * **Silence ships in staging mode, and it must not in report mode.** The two modes are inverted:
 * with `staged: true` the proposed bytes are already in the PR diff and already passed a full
 * build, so `accept` writes nothing and `reject`/`defer` *remove* the bytes; a PR that is merged
 * without a comment ships exactly what it contains. With `staged: false` nothing is written yet,
 * so `accept` lands the body and silence means "publish nothing". That is why the reply template
 * pre-fills `accept` in staging mode (posting it unchanged is a no-op) and `defer` in report
 * mode (posting it unchanged publishes nothing). Pre-filling `reject` would make a copied
 * template silently drop every cloud change; it is never generated.
 *
 * **Decisions bind to one revision of the proposals.** `proposals_sha256` hashes only the item
 * identity tuples — never the envelope (`model`, `base_pin`, `head_pin`) — because a lane re-run
 * that produces byte-identical proposals must not invalidate every pending reply (design rev 2).
 * `pr_head` binds the snapshot to the branch state it was written on top of: the snapshot ships
 * in the tip commit of the candidate branch, so the head it was written against is exactly the
 * tip's parent. Any later commit changes the tip's parent and every older reply is refused
 * wholesale, never reapplied to different bytes (design rev 9).
 */

/**
 * Schema v2 adds `manual_items` (L1 pending upstream additions and metadata proposals) and
 * optional advisory `metadata_draft`/`placement` suggestions. v1 snapshots remain strictly
 * readable: they may not carry any v2 field, and their `proposals_sha256` keeps the v1
 * identity-tuple shape (see `computeProposalsSha256`). New builders write v2.
 */
export const ADJUDICATION_SCHEMA_VERSION = 2 as const
export const ADJUDICATION_SUPPORTED_SCHEMA_VERSIONS = [1, 2] as const
export type AdjudicationSchemaVersion = (typeof ADJUDICATION_SUPPORTED_SCHEMA_VERSIONS)[number]
export const ADJUDICATION_MODES = ['shared-page', 'cloud-pages'] as const
export type AdjudicationMode = (typeof ADJUDICATION_MODES)[number]

export const ADJUDICATION_ACTIONS = ['accept', 'reject', 'defer'] as const
export type AdjudicationAction = (typeof ADJUDICATION_ACTIONS)[number]

/** Shared-applier kinds a manual_items entry can drive deterministically. */
export const ADJUDICATION_MANUAL_ITEM_KINDS = ['adopt_new_page'] as const
export type AdjudicationManualItemKind = (typeof ADJUDICATION_MANUAL_ITEM_KINDS)[number]

/** Placement suggestions are advisory only; the executor only mutates the current group. */
export const ADJUDICATION_PLACEMENT_MODES = ['transform_fragment', 'cloud_page', 'exclude', 'defer'] as const
export type AdjudicationPlacementMode = (typeof ADJUDICATION_PLACEMENT_MODES)[number]

/**
 * The channels a reply may *declare* in `manual.yaml`.
 *
 * Deliberately separate from `CLOUD_PAGE_CHANNELS`, which is the *descriptive* set used by the
 * proposal artifact: `both` there means "the manual declares no channel", i.e. the page is
 * visible on both channels. `both` is not writable — `parseManualConfig` only accepts
 * `current | next | retire-in-next` (`CONFIG_CHANNEL_UNSUPPORTED` otherwise). Writing the
 * descriptive value through would reject a page registration with an error far away from the
 * reviewer's input, so a reply that says `both` is refused here with that explanation.
 */
export const CLOUD_PAGE_DECLARABLE_CHANNELS = ['current', 'next', 'retire-in-next'] as const
export type DeclarableChannel = (typeof CLOUD_PAGE_DECLARABLE_CHANNELS)[number]

/** Decision D6: a newly registered cloud page is NEXT-only until the promotion lane flips it. */
export const DEFAULT_NEW_PAGE_CHANNEL: DeclarableChannel = 'next'

/**
 * Global review gap 5: the two lanes can hold a PR for the same group at the same time, so they
 * must never write one shared file. The file name is the mode namespace.
 */
export const ADJUDICATION_FILE_NAMES: Readonly<Record<AdjudicationMode, string>> = Object.freeze({
  'shared-page': 'cloud-proposals-adjudication.json',
  'cloud-pages': 'cloud-pages-adjudication.json',
})

export const ADJUDICATION_SNAPSHOT_KIND = 'shared-docs-cloud-proposals-snapshot'

/** The inert markers around the reply block. The executor parses comments only, so the copy in
 * the PR body can never be mistaken for a command (design: 模板里出现的标记是惰性文本). */
export const REPLY_BLOCK_BEGIN = '<!-- cloud-proposals-adjudication begin -->'
export const REPLY_BLOCK_END = '<!-- cloud-proposals-adjudication end -->'

/** Prefix of every executor-authored comment. The workflow rejects a comment starting with one
 * of these, so the executor can never interpret its own confirmation as a new command. */
export const ADJUDICATION_CONFIRMATION_PREFIX = 'Proposal adjudication applied'
export const ADJUDICATION_REJECTION_PREFIX = 'The proposal reply could not be applied'

/**
 * Short-command surface (PR-5 / plan §E.2, H.2): a reviewer may reply with one or more
 * `/adjudicate` lines instead of copying the JSON block. The commands parse into exactly the
 * same `AdjudicationDecision[]` and reuse every gate, hash and binding check; the snapshot's
 * `schema_version`/`group`/`proposals_sha256` are filled in automatically so a human never
 * hand-copies a hash. The JSON block stays the canonical, audit-compatible input — a comment
 * carrying both forms is refused wholesale.
 *
 *   /adjudicate accept all
 *   /adjudicate accept <id>[,<id>...] [content_file=<name.md>] [channel=next|current|retire-in-next]
 *                      [description="..."] [keywords="a,b"] [<other whitelisted metadata>=...]
 *   /adjudicate reject <id>[,<id>...] reason="..."
 *   /adjudicate defer <id>[,<id>...]
 *
 * Deterministic only (H.8): `revise` and every other verb do not exist. Any unknown id,
 * duplicate id, unknown option, option that is not allowed for the action (over-privileged), or
 * `reject` without a reason rejects the whole comment before anything is applied.
 */
export const ADJUDICATION_COMMAND_PREFIX = '/adjudicate'

const SHA256_HEX = /^[a-f0-9]{64}$/
const COMMIT_HEX = /^[a-f0-9]{40}$/
const SAFE_CONTENT_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

const compareStrings = (left: string, right: string): number => (left < right ? -1 : left > right ? 1 : 0)

export interface AdjudicationEvidence {
  source: string
  ref: string
}

/** Whitelisted page metadata fields (`PAGE_METADATA_FIELDS`). Host-validated before use. */
export type AdjudicationMetadataDraft = Record<string, string | number | boolean | string[]>

/** Advisory placement suggestion attached to an item or manual item. */
export interface AdjudicationPlacement {
  group: string
  page?: string
  mode: AdjudicationPlacementMode
  content_file?: string
  channel?: DeclarableChannel
  metadata?: AdjudicationMetadataDraft
  reasons?: string[]
}

/** One build-proven body proposal, as committed in the snapshot. */
export interface AdjudicationItem {
  id: string
  page: string
  kind: string
  target_file?: string
  /** Descriptive channel of the target cloud page; `both` means "not declared". */
  channel?: string
  new_page: boolean
  /** sha256 of exactly the bytes this item proposes. The executor refuses to revert a target
   * whose current bytes differ (design rev 5: "PR 在提案之后被改过"). */
  content_sha256: string
  /** CA-WP9 attribution: `semantic:<key> @ file:line`, `discovered: <id> @ file:line`, or
   * `path-only`. Echoed in the template and the confirmation so a reviewer sees why. */
  matched_by?: string
  summary: string
  evidence?: AdjudicationEvidence[]
  /** Human-readable proof, e.g. `build-proven (1 build)`. Advisory kinds say so explicitly. */
  gate?: string
  /** Global review gap 8: heading-set and byte delta of the staged body. */
  preservation?: PreservationDelta
  /** The source range this item's page was diffed over (the owning watcher's pin/head). A
   * `defer` records it so the next lane run can re-read exactly that range (gap 1). */
  base_pin?: string
  head_pin?: string
  /** Optional L2 metadata suggestion, written to `manual.yaml` on an accepted new page. */
  metadata_draft?: AdjudicationMetadataDraft
  /** Optional advisory placement suggestion; never executed across groups. */
  placement?: AdjudicationPlacement
}

/** One L1 pending upstream addition / manual ledger proposal (schema v2). */
export interface AdjudicationManualItem {
  id: string
  page: string
  kind: AdjudicationManualItemKind
  summary: string
  recommended_action?: AdjudicationAction
  action_options: AdjudicationAction[]
  metadata_draft?: AdjudicationMetadataDraft
  placement?: AdjudicationPlacement
  evidence?: AdjudicationEvidence[]
  reason?: string
  gate?: string
  matched_by?: string
  base_pin?: string
  head_pin?: string
  /** sha256 of `manual.yaml` the proposal was generated against (target revision guard). */
  manual_sha256?: string
  /** Stable proposal identity hash; derived from page/kind/metadata when omitted. */
  input_sha256?: string
}

/** One advisory proposal: it carries no bytes, so its decisions never remove anything. */
export interface AdjudicationAdvisory {
  id: string
  page: string
  kind: string
  summary: string
  matched_by?: string
  /** D2: the marker-only upstream injection request carried by `propose_upstream_marker`
   * items so a human-approved decision can be delivered without re-trusting any agent text.
   * Validated fail-closed at snapshot parse time. */
  upstream_marker_request?: UpstreamMarkerRequest
}

/** The narrow upstream-injection request a `propose_upstream_marker` advisory carries. */
export interface UpstreamMarkerRequest {
  repository: string
  file: string
  anchor_heading: string
  proposed_block_id: string
  transform_draft: { operation: 'add' | 'replace' | 'remove'; position?: 'before' | 'after' }
}

const UPSTREAM_MARKER_BLOCK_ID = /^[a-z0-9][a-z0-9-]*$/
const UPSTREAM_MARKER_REPOSITORY = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/
const UPSTREAM_MARKER_FILE = /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*\.md$/

/** Fail-closed shape validation for an advisory `upstream_marker_request`. Returns the
 * normalized request, or pushes one error per violation and returns undefined. */
export function parseUpstreamMarkerRequest(
  value: unknown,
  label: string,
  errors: string[],
): UpstreamMarkerRequest | undefined {
  if (!isPlainObject(value)) {
    errors.push(`${label} must be an object`)
    return undefined
  }
  checkUnknownKeys(value, new Set(['repository', 'file', 'anchor_heading', 'proposed_block_id', 'transform_draft']), label, errors)
  const problem = (message: string): undefined => {
    errors.push(`${label}: ${message}`)
    return undefined
  }
  if (!isNonEmptyString(value.repository) || !UPSTREAM_MARKER_REPOSITORY.test(value.repository)) {
    return problem('repository must be an owner/repo slug')
  }
  if (!isNonEmptyString(value.file) || !UPSTREAM_MARKER_FILE.test(value.file) ||
      value.file.split('/').some(part => part === '.' || part === '..')) {
    return problem('file must be a repository-relative .md path without traversal')
  }
  if (!isNonEmptyString(value.anchor_heading)) return problem('anchor_heading must be a nonempty string')
  if (!isNonEmptyString(value.proposed_block_id) || !UPSTREAM_MARKER_BLOCK_ID.test(value.proposed_block_id)) {
    return problem('proposed_block_id must match /^[a-z0-9][a-z0-9-]*$/')
  }
  const draft = value.transform_draft
  if (!isPlainObject(draft)) return problem('transform_draft must be an object')
  checkUnknownKeys(draft, new Set(['operation', 'position']), `${label}.transform_draft`, errors)
  const operation = draft.operation
  if (operation !== 'add' && operation !== 'replace' && operation !== 'remove') {
    return problem('transform_draft.operation must be add, replace or remove')
  }
  const position = draft.position
  if (operation === 'add' && position !== 'before' && position !== 'after') {
    return problem('transform_draft.position must be before or after for add')
  }
  if (operation !== 'add' && position !== undefined) {
    return problem('transform_draft.position is only allowed for add')
  }
  return {
    repository: value.repository,
    file: value.file,
    anchor_heading: value.anchor_heading,
    proposed_block_id: value.proposed_block_id,
    transform_draft: {
      operation,
      ...(position === 'before' || position === 'after' ? { position } : {}),
    },
  }
}

/** Append-only ledger entry. `base_pin`/`head_pin` are recorded on `defer` so the next lane run
 * can re-read exactly the deferred source range (global review gap 1). */
export interface AdjudicationDecisionEntry {
  comment_id: string
  decided_at: string
  proposals_sha256: string
  pr_head: string
  id: string
  page: string
  kind: string
  action: AdjudicationAction
  reason?: string
  target_file?: string
  content_file?: string
  channel?: string
  base_pin?: string
  head_pin?: string
}

export interface AdjudicationNotProposed {
  page: string
  target_file?: string
  status: string
  reason?: string
}

export interface PreservationDelta {
  page: string
  file?: string
  headings_before: number
  headings_after: number
  headings_added: string[]
  headings_removed: string[]
  heading_shrinkage: boolean
  bytes_before: number
  bytes_after: number
  bytes_delta: number
}

export interface AdjudicationSnapshot {
  schema_version: AdjudicationSchemaVersion
  kind: typeof ADJUDICATION_SNAPSHOT_KIND
  group: string
  mode: AdjudicationMode
  /** `true` when the proposed bytes are already committed on the candidate branch. */
  staged: boolean
  /** The commit this snapshot was written on top of; the tip's parent once it is committed. */
  pr_head: string
  base_pin?: string
  head_pin?: string
  proposals_sha256: string
  decisions: AdjudicationDecisionEntry[]
  items: AdjudicationItem[]
  advisory: AdjudicationAdvisory[]
  /** Schema v2: L1 pending additions / ledger proposals. */
  manual_items?: AdjudicationManualItem[]
  /** Bodies for new pages in both modes; for every body item in report mode (rev 8 / gap 2). */
  proposed_content?: Record<string, string>
  /** Pages the lane could not propose (global review gap 7); never counted as unreviewed. */
  not_proposed: AdjudicationNotProposed[]
}

/**
 * One parsed, snapshot-resolved decision. `target` is the item, manual item or advisory it
 * names; `body` says whether it carries bytes and `manual` whether it is an L1 manual item.
 */
export interface AdjudicationDecision {
  id: string
  action: AdjudicationAction
  reason?: string
  content_file?: string
  channel?: DeclarableChannel
  /** Short-command metadata override (`description="..."`, `keywords="a,b"`, …). Validated
   * against the same closed whitelist as `metadata_draft`; merged over the item's draft by the
   * executor, never written for JSON-block replies. */
  metadata?: AdjudicationMetadataDraft
  target: AdjudicationItem | AdjudicationAdvisory | AdjudicationManualItem
  body: boolean
  manual: boolean
}

export interface AdjudicationParseResult {
  decisions: AdjudicationDecision[]
}

export function adjudicationFileName(mode: AdjudicationMode): string {
  return ADJUDICATION_FILE_NAMES[mode]
}

export function isAdjudicationMode(value: unknown): value is AdjudicationMode {
  return typeof value === 'string' && ADJUDICATION_MODES.includes(value as AdjudicationMode)
}

export function isAdjudicationAction(value: unknown): value is AdjudicationAction {
  return typeof value === 'string' && ADJUDICATION_ACTIONS.includes(value as AdjudicationAction)
}

export function isDeclarableChannel(value: unknown): value is DeclarableChannel {
  return typeof value === 'string' && CLOUD_PAGE_DECLARABLE_CHANNELS.includes(value as DeclarableChannel)
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

/** Stable JSON for hashing objects with deterministic key order. */
function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(entry => canonicalJson(entry)).join(',')}]`
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entry]) => entry !== undefined)
    .sort(([left], [right]) => compareStrings(left, right))
  return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`).join(',')}}`
}

/** Stable host-derived id for one L1 manual item: kind + page only, never display wording. */
export function manualItemId(input: { kind: string; page: string }): string {
  const slug = input.kind.replace(/_/g, '-')
  return `manual-${slug}-${sha256Hex(`${input.kind}\u0000${input.page}`).slice(0, 12)}`
}

/**
 * Canonical proposal identity. Only the item tuples participate, deliberately excluding the
 * envelope (`model`, `base_pin`, `head_pin`) and every presentational field (`summary`,
 * `evidence`, `matched_by`, `preservation`, `proposed_content`): a re-run that produces the same
 * proposals must leave every pending reply valid (design rev 2).
 *
 * Tuple layout, sorted by id (byte order):
 *   items        → [id, page, kind, target_file ?? null, channel ?? null, new_page, content_sha256]
 *   advisory     → [id, page, kind, summary]
 *   manual_items → [id, page, kind, metadata_draft ?? null] (v2 only; placement/metadata
 *                  suggestions are advisory/display except the metadata draft the accept applies)
 *
 * For schema v1 compatibility the v1 payload shape is preserved whenever there are no manual
 * items, so an old snapshot keeps verifying byte-for-byte.
 */
export function computeProposalsSha256(input: {
  items: readonly AdjudicationItem[]
  advisory: readonly AdjudicationAdvisory[]
  manual_items?: readonly AdjudicationManualItem[]
}): string {
  const items = [...input.items]
    .sort((left, right) => compareStrings(left.id, right.id))
    .map(item => [
      item.id,
      item.page,
      item.kind,
      item.target_file ?? null,
      item.channel ?? null,
      item.new_page === true,
      item.content_sha256,
    ])
  const advisory = [...input.advisory]
    .sort((left, right) => compareStrings(left.id, right.id))
    .map(entry => [entry.id, entry.page, entry.kind, entry.summary])
  const manualItems = [...(input.manual_items ?? [])]
    .sort((left, right) => compareStrings(left.id, right.id))
    .map(item => [
      item.id,
      item.page,
      item.kind,
      item.metadata_draft === undefined ? null : canonicalJson(item.metadata_draft),
    ])
  if (manualItems.length === 0) return sha256Hex(JSON.stringify({ items, advisory }))
  return sha256Hex(JSON.stringify({ items, advisory, manual_items: manualItems }))
}

const METADATA_DRAFT_KEYS = new Set<string>(PAGE_METADATA_FIELDS)

/** Validate the closed page-metadata draft shape. Run-time manual-config validation still runs
 * in the snapshot builder and the build proof before anything is written. */
function parseMetadataDraft(value: unknown, label: string, errors: string[]): AdjudicationMetadataDraft | undefined {
  if (!isPlainObject(value)) { errors.push(`${label} must be an object`); return undefined }
  const keys = Object.keys(value)
  if (keys.length === 0) { errors.push(`${label} must not be empty`); return undefined }
  const out: AdjudicationMetadataDraft = {}
  for (const key of keys) {
    const entry = value[key]
    if (!METADATA_DRAFT_KEYS.has(key)) { errors.push(`${label}: unknown page metadata field ${key}`); continue }
    if (key === 'sidebar_position') {
      if (typeof entry !== 'number' || !Number.isInteger(entry)) errors.push(`${label}.${key} must be an integer`)
      else out[key] = entry
    } else if (key === 'notebook') {
      if (typeof entry !== 'boolean') errors.push(`${label}.${key} must be a boolean`)
      else out[key] = entry
    } else if (key === 'keywords') {
      if (!Array.isArray(entry) || entry.length === 0 || entry.some(item => typeof item !== 'string' || item.trim() === '')) {
        errors.push(`${label}.${key} must be a nonempty array of nonempty strings`)
      } else out[key] = [...entry] as string[]
    } else if (key === 'deprecate_since' || key === 'beta') {
      if (typeof entry !== 'string' && entry !== false) { errors.push(`${label}.${key} must be a string or false`); continue }
      out[key] = entry
    } else {
      if (typeof entry !== 'string') { errors.push(`${label}.${key} must be a string`); continue }
      if (key === 'description' && (entry.startsWith('"') || entry.endsWith('"'))) {
        errors.push(`${label}.${key} must be plain prose without wrapping quotes`)
        continue
      }
      out[key] = entry
    }
  }
  if (Object.keys(out).length === 0) return undefined
  return Object.fromEntries(Object.entries(out).sort(([left], [right]) => compareStrings(left, right)))
}

const PLACEMENT_KEYS = new Set(['group', 'page', 'mode', 'content_file', 'channel', 'metadata', 'reasons'])

function parsePlacement(value: unknown, label: string, errors: string[]): AdjudicationPlacement | undefined {
  if (!isPlainObject(value)) { errors.push(`${label} must be an object`); return undefined }
  checkUnknownKeys(value, PLACEMENT_KEYS, label, errors)
  if (typeof value.group !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.group)) {
    errors.push(`${label}.group must be a lowercase slug`)
  }
  if (value.page !== undefined) {
    if (typeof value.page !== 'string' || !isRepositoryPath(value.page) || !value.page.endsWith('.md')) {
      errors.push(`${label}.page must be a repository-relative .md path`)
    }
  }
  if (typeof value.mode !== 'string' || !ADJUDICATION_PLACEMENT_MODES.includes(value.mode as AdjudicationPlacementMode)) {
    errors.push(`${label}.mode must be one of ${ADJUDICATION_PLACEMENT_MODES.join(', ')}`)
  }
  let contentFile: string | undefined
  if (value.content_file !== undefined) {
    if (typeof value.content_file !== 'string') errors.push(`${label}.content_file must be a string`)
    else {
      const normalized = value.content_file.startsWith('content/') ? value.content_file.slice('content/'.length) : value.content_file
      if (normalized.includes('/') || !SAFE_CONTENT_FILENAME.test(normalized)) {
        errors.push(`${label}.content_file must be a bare .md filename under content/`)
      } else contentFile = normalized
    }
  }
  let channel: DeclarableChannel | undefined
  if (value.channel !== undefined) {
    if (!isDeclarableChannel(value.channel)) errors.push(`${label}.channel must be one of ${CLOUD_PAGE_DECLARABLE_CHANNELS.join(', ')}`)
    else channel = value.channel
  }
  const metadata = value.metadata === undefined ? undefined : parseMetadataDraft(value.metadata, `${label}.metadata`, errors)
  let reasons: string[] | undefined
  if (value.reasons !== undefined) {
    if (!Array.isArray(value.reasons) || value.reasons.some(entry => !isNonEmptyString(entry))) {
      errors.push(`${label}.reasons must be an array of nonempty strings`)
    } else reasons = [...value.reasons]
  }
  return {
    group: String(value.group),
    ...(value.page !== undefined ? { page: String(value.page) } : {}),
    mode: value.mode as AdjudicationPlacementMode,
    ...(contentFile !== undefined ? { content_file: contentFile } : {}),
    ...(channel !== undefined ? { channel } : {}),
    ...(metadata !== undefined ? { metadata } : {}),
    ...(reasons !== undefined ? { reasons } : {}),
  }
}

const MANUAL_ITEM_ALLOWED_KEYS = new Set([
  'id', 'page', 'kind', 'summary', 'recommended_action', 'action_options', 'metadata_draft', 'placement',
  'evidence', 'reason', 'gate', 'matched_by', 'base_pin', 'head_pin', 'manual_sha256', 'input_sha256',
])

function parseEvidenceList(value: unknown, label: string, errors: string[]): AdjudicationEvidence[] {
  if (!Array.isArray(value)) { errors.push(`${label} must be an array`); return [] }
  const evidence: AdjudicationEvidence[] = []
  for (const [index, proof] of value.entries()) {
    if (!isPlainObject(proof) || !isNonEmptyString(proof.source) || !isNonEmptyString(proof.ref)) {
      errors.push(`${label}[${index}] must be {source, ref}`)
      continue
    }
    evidence.push({ source: proof.source, ref: proof.ref })
  }
  return evidence
}

function parseManualItem(value: unknown, label: string, errors: string[]): AdjudicationManualItem | undefined {
  if (!isPlainObject(value)) { errors.push(`${label} must be an object`); return undefined }
  checkUnknownKeys(value, MANUAL_ITEM_ALLOWED_KEYS, label, errors)
  for (const key of ['id', 'page', 'kind', 'summary']) {
    if (!isNonEmptyString(value[key])) errors.push(`${label}.${key} must be a nonempty string`)
  }
  if (typeof value.page === 'string' && (!isRepositoryPath(value.page) || !value.page.endsWith('.md'))) {
    errors.push(`${label}.page must be a repository-relative .md path`)
  }
  if (typeof value.kind === 'string' && !ADJUDICATION_MANUAL_ITEM_KINDS.includes(value.kind as AdjudicationManualItemKind)) {
    errors.push(`${label}.kind must be one of ${ADJUDICATION_MANUAL_ITEM_KINDS.join(', ')}`)
  }
  let actionOptions: AdjudicationAction[] = [...ADJUDICATION_ACTIONS]
  if (value.action_options !== undefined) {
    if (!Array.isArray(value.action_options) || value.action_options.length === 0) {
      errors.push(`${label}.action_options must be a nonempty array of ${ADJUDICATION_ACTIONS.join(', ')}`)
    } else {
      const unique = new Set<string>()
      let valid = true
      for (const action of value.action_options) {
        if (!isAdjudicationAction(action) || unique.has(action)) { valid = false; break }
        unique.add(action)
      }
      if (!valid) errors.push(`${label}.action_options must contain unique actions from ${ADJUDICATION_ACTIONS.join(', ')}`)
      else actionOptions = value.action_options as AdjudicationAction[]
    }
  }
  if (value.recommended_action !== undefined) {
    if (!isAdjudicationAction(value.recommended_action)) errors.push(`${label}.recommended_action must be one of ${ADJUDICATION_ACTIONS.join(', ')}`)
    else if (!actionOptions.includes(value.recommended_action)) errors.push(`${label}.recommended_action must be listed in action_options`)
  }
  const metadataDraft = value.metadata_draft === undefined ? undefined : parseMetadataDraft(value.metadata_draft, `${label}.metadata_draft`, errors)
  const placement = value.placement === undefined ? undefined : parsePlacement(value.placement, `${label}.placement`, errors)
  if (value.evidence !== undefined && !Array.isArray(value.evidence)) errors.push(`${label}.evidence must be an array`)
  const evidence = value.evidence === undefined ? [] : parseEvidenceList(value.evidence, `${label}.evidence`, errors)
  for (const key of ['reason', 'gate', 'matched_by']) {
    if (value[key] !== undefined && typeof value[key] !== 'string') errors.push(`${label}.${key} must be a string`)
  }
  if (value.matched_by !== undefined && !isNonEmptyString(value.matched_by)) errors.push(`${label}.matched_by must be a nonempty string`)
  for (const key of ['base_pin', 'head_pin']) {
    if (value[key] !== undefined && (typeof value[key] !== 'string' || !COMMIT_HEX.test(value[key] as string))) {
      errors.push(`${label}.${key} must be a 40-hex commit when provided`)
    }
  }
  for (const key of ['manual_sha256', 'input_sha256']) {
    if (value[key] !== undefined && (typeof value[key] !== 'string' || !SHA256_HEX.test(value[key] as string))) {
      errors.push(`${label}.${key} must be a lowercase sha256 when provided`)
    }
  }
  const kind = String(value.kind)
  const page = String(value.page)
  const id = String(value.id)
  const metadataJson = metadataDraft === undefined ? null : canonicalJson(metadataDraft)
  const inputSha256 = typeof value.input_sha256 === 'string'
    ? value.input_sha256
    : sha256Hex(JSON.stringify([id, page, kind, metadataJson]))
  return {
    id,
    page,
    kind: kind as AdjudicationManualItemKind,
    summary: String(value.summary),
    ...(value.recommended_action !== undefined ? { recommended_action: value.recommended_action as AdjudicationAction } : {}),
    action_options: actionOptions,
    ...(metadataDraft !== undefined ? { metadata_draft: metadataDraft } : {}),
    ...(placement !== undefined ? { placement } : {}),
    ...(evidence.length > 0 ? { evidence } : {}),
    ...(value.reason !== undefined ? { reason: String(value.reason) } : {}),
    ...(value.gate !== undefined ? { gate: String(value.gate) } : {}),
    ...(value.matched_by !== undefined ? { matched_by: String(value.matched_by) } : {}),
    ...(value.base_pin !== undefined ? { base_pin: String(value.base_pin) } : {}),
    ...(value.head_pin !== undefined ? { head_pin: String(value.head_pin) } : {}),
    ...(value.manual_sha256 !== undefined ? { manual_sha256: String(value.manual_sha256) } : {}),
    input_sha256: inputSha256,
  }
}

/** Byte length of a UTF-8 string without depending on Buffer. */
export function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length
}

/**
 * Heading-set and byte delta between the bytes a staged page had and the bytes the lane staged.
 * `collectHeadings` is the build's own heading extractor, so the signal matches what the site
 * publishes. A page that loses a heading is flagged for the reviewer (global review gap 8) —
 * the signal is advisory, it never blocks a stage.
 */
export function computePreservationDelta(
  before: string,
  after: string,
  context: { page: string; file?: string } = { page: '' },
): PreservationDelta {
  const beforeHeadings = collectHeadings(before).map(heading => `${heading.level} ${heading.text}`)
  const afterHeadings = collectHeadings(after).map(heading => `${heading.level} ${heading.text}`)
  const beforeCounts = new Map<string, number>()
  const afterCounts = new Map<string, number>()
  for (const heading of beforeHeadings) beforeCounts.set(heading, (beforeCounts.get(heading) ?? 0) + 1)
  for (const heading of afterHeadings) afterCounts.set(heading, (afterCounts.get(heading) ?? 0) + 1)
  const headingsAdded: string[] = []
  const headingsRemoved: string[] = []
  for (const [heading, count] of afterCounts) {
    const gained = count - (beforeCounts.get(heading) ?? 0)
    for (let index = 0; index < gained; index += 1) headingsAdded.push(heading)
  }
  for (const [heading, count] of beforeCounts) {
    const lost = count - (afterCounts.get(heading) ?? 0)
    for (let index = 0; index < lost; index += 1) headingsRemoved.push(heading)
  }
  const bytesBefore = utf8ByteLength(before)
  const bytesAfter = utf8ByteLength(after)
  return {
    page: context.page,
    ...(context.file ? { file: context.file } : {}),
    headings_before: beforeHeadings.length,
    headings_after: afterHeadings.length,
    headings_added: headingsAdded.sort(compareStrings),
    headings_removed: headingsRemoved.sort(compareStrings),
    heading_shrinkage: headingsRemoved.length > 0,
    bytes_before: bytesBefore,
    bytes_after: bytesAfter,
    bytes_delta: bytesAfter - bytesBefore,
  }
}

/** True when the body of this item is exactly what the snapshot recorded. */
export function matchesContentSha256(body: string | undefined, expected: string | undefined): boolean {
  if (typeof body !== 'string' || typeof expected !== 'string') return false
  return sha256Hex(body) === expected
}

const BODY_KINDS: ReadonlySet<string> = new Set(CLOUD_PROPOSAL_BODY_KINDS)

export function isBodyItem(item: Pick<AdjudicationItem, 'kind' | 'target_file'>): boolean {
  return BODY_KINDS.has(item.kind) && typeof item.target_file === 'string'
}

export interface BuildSnapshotInput {
  group: string
  mode: AdjudicationMode
  staged: boolean
  prHead: string
  basePin?: string
  headPin?: string
  items: readonly (Omit<AdjudicationItem, 'content_sha256' | 'new_page'> &
    Partial<Pick<AdjudicationItem, 'content_sha256' | 'new_page'>>)[]
  advisory: readonly AdjudicationAdvisory[]
  /** Schema v2 L1 pending additions / ledger proposals. */
  manualItems?: readonly AdjudicationManualItem[]
  /** id → the exact body bytes the item proposes. Required for every body item. */
  bodies: ReadonlyMap<string, string> | Readonly<Record<string, string>>
  decisions?: readonly AdjudicationDecisionEntry[]
  notProposed?: readonly AdjudicationNotProposed[]
  preservedContent?: Readonly<Record<string, string>>
}

export type SnapshotBuildResult = { snapshot: AdjudicationSnapshot } | { errors: string[] }

/**
 * Build the snapshot a lane commits. `content_sha256` is derived here, never taken on faith: the
 * staging lanes proved exactly the bytes they hand over, and the executor's revert precondition
 * compares the live file against this hash.
 *
 * `proposed_content` follows rev 8 corrected by global review gap 2:
 *   - a new page always carries its body (the lane never writes a new page's bytes, so the
 *     30-day artifact was the only copy);
 *   - report mode carries every body item's body (there is no diff to fall back on);
 *   - staging mode omits the body of an existing page (it is already in the PR diff).
 */
export function buildAdjudicationSnapshot(input: BuildSnapshotInput): SnapshotBuildResult {
  const errors: string[] = []
  if (!isNonEmptyString(input.group)) errors.push('group must be a nonempty string')
  if (!isAdjudicationMode(input.mode)) errors.push(`mode must be one of ${ADJUDICATION_MODES.join(', ')}`)
  if (typeof input.staged !== 'boolean') errors.push('staged must be a boolean')
  if (!COMMIT_HEX.test(input.prHead)) errors.push(`pr_head must be a 40-hex commit, got ${JSON.stringify(input.prHead)}`)
  if (input.basePin !== undefined && !isNonEmptyString(input.basePin)) errors.push('base_pin must be a nonempty string when provided')
  if (input.headPin !== undefined && !isNonEmptyString(input.headPin)) errors.push('head_pin must be a nonempty string when provided')
  if (errors.length > 0) return { errors }

  const bodies = input.bodies instanceof Map ? input.bodies : new Map(Object.entries(input.bodies))
  const proposedContent: Record<string, string> = {}
  const items: AdjudicationItem[] = []
  const seen = new Set<string>()
  for (const raw of input.items) {
    if (seen.has(raw.id)) {
      errors.push(`duplicate proposal id ${raw.id}`)
      continue
    }
    seen.add(raw.id)
    const body = bodies.get(raw.id)
    const bodyItem = isBodyItem(raw as AdjudicationItem)
    if (!bodyItem) {
      // Advisory kinds carry no bytes; they belong in `advisory` where their decisions can never
      // be mistaken for a file revert.
      errors.push(`item ${raw.id} of kind ${raw.kind} carries no body; advisory kinds go in advisory[]`)
      continue
    }
    if (typeof body !== 'string') {
      errors.push(`item ${raw.id} carries a body but no body text was supplied`)
      continue
    }
    const contentSha256 = sha256Hex(body)
    const itemLabel = `items[${items.length}]`
    const metadataDraft = raw.metadata_draft === undefined
      ? undefined
      : parseMetadataDraft(raw.metadata_draft, `${itemLabel}.metadata_draft`, errors)
    const placement = raw.placement === undefined
      ? undefined
      : parsePlacement(raw.placement, `${itemLabel}.placement`, errors)
    const item: AdjudicationItem = {
      id: raw.id,
      page: raw.page,
      kind: raw.kind,
      ...(raw.target_file !== undefined ? { target_file: raw.target_file } : {}),
      ...(raw.channel !== undefined ? { channel: raw.channel } : {}),
      new_page: raw.new_page === true,
      content_sha256: contentSha256,
      ...(raw.matched_by !== undefined ? { matched_by: raw.matched_by } : {}),
      summary: raw.summary,
      ...(raw.evidence !== undefined ? { evidence: raw.evidence } : {}),
      ...(raw.gate !== undefined ? { gate: raw.gate } : {}),
      ...(raw.preservation !== undefined ? { preservation: raw.preservation } : {}),
      ...(raw.base_pin !== undefined ? { base_pin: raw.base_pin } : {}),
      ...(raw.head_pin !== undefined ? { head_pin: raw.head_pin } : {}),
      ...(metadataDraft !== undefined ? { metadata_draft: metadataDraft } : {}),
      ...(placement !== undefined ? { placement } : {}),
    }
    items.push(item)
    if (input.staged === false || item.new_page) proposedContent[item.id] = body
  }
  for (const id of bodies.keys()) {
    if (!seen.has(id)) errors.push(`body supplied for unknown proposal id ${id}`)
  }
  const advisorySeen = new Set<string>()
  for (const entry of input.advisory) {
    if (seen.has(entry.id) || advisorySeen.has(entry.id)) {
      errors.push(`duplicate proposal id ${entry.id}`)
      continue
    }
    advisorySeen.add(entry.id)
  }
  const manualItems: AdjudicationManualItem[] = []
  const manualSeen = new Set<string>()
  for (const [index, raw] of (input.manualItems ?? []).entries()) {
    if (seen.has(raw.id) || advisorySeen.has(raw.id) || manualSeen.has(raw.id)) {
      errors.push(`duplicate proposal id ${raw.id}`)
      continue
    }
    const parsed = parseManualItem(raw, `manual_items[${index}]`, errors)
    if (parsed === undefined) continue
    manualSeen.add(parsed.id)
    manualItems.push(parsed)
  }
  if (errors.length > 0) return { errors }

  const snapshot: AdjudicationSnapshot = {
    schema_version: ADJUDICATION_SCHEMA_VERSION,
    kind: ADJUDICATION_SNAPSHOT_KIND,
    group: input.group,
    mode: input.mode,
    staged: input.staged,
    pr_head: input.prHead,
    ...(input.basePin !== undefined ? { base_pin: input.basePin } : {}),
    ...(input.headPin !== undefined ? { head_pin: input.headPin } : {}),
    proposals_sha256: computeProposalsSha256({ items, advisory: input.advisory, manual_items: manualItems }),
    decisions: [...(input.decisions ?? [])],
    items,
    advisory: [...input.advisory],
    ...(manualItems.length > 0 ? { manual_items: manualItems } : {}),
    ...(Object.keys(proposedContent).length > 0 ? { proposed_content: proposedContent } : {}),
    not_proposed: [...(input.notProposed ?? [])],
  }
  return { snapshot }
}

const SNAPSHOT_ALLOWED_KEYS_V1 = new Set([
  'schema_version', 'kind', 'group', 'mode', 'staged', 'pr_head', 'base_pin', 'head_pin',
  'proposals_sha256', 'decisions', 'items', 'advisory', 'proposed_content', 'not_proposed',
])
const SNAPSHOT_ALLOWED_KEYS = new Set([
  ...SNAPSHOT_ALLOWED_KEYS_V1,
  'manual_items',
])
const ITEM_ALLOWED_KEYS_V1 = new Set([
  'id', 'page', 'kind', 'target_file', 'channel', 'new_page', 'content_sha256', 'matched_by',
  'summary', 'evidence', 'gate', 'preservation', 'base_pin', 'head_pin',
])
const ITEM_ALLOWED_KEYS = new Set([
  ...ITEM_ALLOWED_KEYS_V1,
  'metadata_draft', 'placement',
])
const ADVISORY_ALLOWED_KEYS = new Set(['id', 'page', 'kind', 'summary', 'matched_by', 'upstream_marker_request'])
const DECISION_ALLOWED_KEYS = new Set([
  'comment_id', 'decided_at', 'proposals_sha256', 'pr_head', 'id', 'page', 'kind', 'action',
  'reason', 'target_file', 'content_file', 'channel', 'base_pin', 'head_pin',
])
const NOT_PROPOSED_ALLOWED_KEYS = new Set(['page', 'target_file', 'status', 'reason'])

function checkUnknownKeys(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  label: string,
  errors: string[],
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) errors.push(`${label}: unknown field ${key}`)
  }
}

function parsePreservation(value: unknown, label: string, errors: string[]): PreservationDelta | undefined {
  if (value === undefined) return undefined
  if (!isPlainObject(value)) {
    errors.push(`${label} must be an object`)
    return undefined
  }
  const strings = (key: string): string[] => {
    const entry = value[key]
    if (!Array.isArray(entry) || entry.some(item => typeof item !== 'string')) {
      errors.push(`${label}.${key} must be an array of strings`)
      return []
    }
    return entry as string[]
  }
  const numbers = (key: string): number => {
    const entry = value[key]
    if (typeof entry !== 'number' || !Number.isFinite(entry)) {
      errors.push(`${label}.${key} must be a number`)
      return 0
    }
    return entry
  }
  if (typeof value.heading_shrinkage !== 'boolean') errors.push(`${label}.heading_shrinkage must be a boolean`)
  return {
    page: typeof value.page === 'string' ? value.page : '',
    ...(typeof value.file === 'string' ? { file: value.file } : {}),
    headings_before: numbers('headings_before'),
    headings_after: numbers('headings_after'),
    headings_added: strings('headings_added'),
    headings_removed: strings('headings_removed'),
    heading_shrinkage: value.heading_shrinkage === true,
    bytes_before: numbers('bytes_before'),
    bytes_after: numbers('bytes_after'),
    bytes_delta: numbers('bytes_delta'),
  }
}

export type SnapshotParseResult = { snapshot: AdjudicationSnapshot } | { errors: string[] }

/**
 * Validate a committed adjudication file from untrusted input. Strict: unknown fields are
 * errors, because a snapshot the executor does not fully understand must never be applied. The
 * recorded hash is also recomputed, so a hand-edited item list cannot pass as the proposal a
 * reply was written against.
 */
export function parseAdjudicationSnapshot(
  value: unknown,
  context: { group: string; mode: AdjudicationMode },
): SnapshotParseResult {
  const errors: string[] = []
  if (!isPlainObject(value)) return { errors: ['the adjudication file must be a JSON object'] }
  if (!ADJUDICATION_SUPPORTED_SCHEMA_VERSIONS.includes(value.schema_version as AdjudicationSchemaVersion)) {
    errors.push(`schema_version must be one of ${ADJUDICATION_SUPPORTED_SCHEMA_VERSIONS.join(', ')}`)
  }
  const schemaVersion = ADJUDICATION_SUPPORTED_SCHEMA_VERSIONS.includes(value.schema_version as AdjudicationSchemaVersion)
    ? value.schema_version as AdjudicationSchemaVersion
    : ADJUDICATION_SCHEMA_VERSION
  const legacyV1 = schemaVersion === 1
  checkUnknownKeys(value, legacyV1 ? SNAPSHOT_ALLOWED_KEYS_V1 : SNAPSHOT_ALLOWED_KEYS, 'snapshot', errors)
  if (value.kind !== ADJUDICATION_SNAPSHOT_KIND) errors.push(`kind must be ${ADJUDICATION_SNAPSHOT_KIND}`)
  if (value.group !== context.group) {
    errors.push(`group ${JSON.stringify(value.group)} does not match ${JSON.stringify(context.group)}`)
  }
  if (value.mode !== context.mode) {
    errors.push(`mode ${JSON.stringify(value.mode)} does not match ${JSON.stringify(context.mode)}`)
  }
  if (typeof value.staged !== 'boolean') errors.push('staged must be a boolean')
  if (typeof value.pr_head !== 'string' || !COMMIT_HEX.test(value.pr_head)) errors.push('pr_head must be a 40-hex commit')
  if (value.base_pin !== undefined && !isNonEmptyString(value.base_pin)) errors.push('base_pin must be a nonempty string')
  if (value.head_pin !== undefined && !isNonEmptyString(value.head_pin)) errors.push('head_pin must be a nonempty string')

  const items: AdjudicationItem[] = []
  const seenProposalIds = new Set<string>()
  if (!Array.isArray(value.items)) errors.push('items must be an array')
  else {
    for (const [index, entry] of value.items.entries()) {
      const label = `items[${index}]`
      if (!isPlainObject(entry)) { errors.push(`${label} must be an object`); continue }
      checkUnknownKeys(entry, legacyV1 ? ITEM_ALLOWED_KEYS_V1 : ITEM_ALLOWED_KEYS, label, errors)
      for (const key of ['id', 'page', 'kind', 'summary']) {
        if (!isNonEmptyString(entry[key])) errors.push(`${label}.${key} must be a nonempty string`)
      }
      if (isNonEmptyString(entry.id)) {
        if (seenProposalIds.has(entry.id)) errors.push(`${label}.id ${JSON.stringify(entry.id)} duplicates another proposal id`)
        seenProposalIds.add(entry.id)
      }
      if (entry.target_file !== undefined && !isNonEmptyString(entry.target_file)) {
        errors.push(`${label}.target_file must be a nonempty string when provided`)
      }
      if (entry.channel !== undefined && !CLOUD_PAGE_CHANNELS.includes(entry.channel as CloudPageChannel)) {
        errors.push(`${label}.channel must be one of ${CLOUD_PAGE_CHANNELS.join(', ')}`)
      }
      if (typeof entry.new_page !== 'boolean') errors.push(`${label}.new_page must be a boolean`)
      if (typeof entry.content_sha256 !== 'string' || !SHA256_HEX.test(entry.content_sha256)) {
        errors.push(`${label}.content_sha256 must be a lowercase sha256`)
      }
      if (entry.matched_by !== undefined && !isNonEmptyString(entry.matched_by)) errors.push(`${label}.matched_by must be a nonempty string`)
      for (const key of ['base_pin', 'head_pin']) {
        if (entry[key] !== undefined && (typeof entry[key] !== 'string' || !COMMIT_HEX.test(entry[key]))) {
          errors.push(`${label}.${key} must be a 40-hex commit when provided`)
        }
      }
      const evidence: AdjudicationEvidence[] = []
      if (entry.evidence !== undefined) {
        if (!Array.isArray(entry.evidence)) errors.push(`${label}.evidence must be an array`)
        else for (const [entryIndex, proof] of entry.evidence.entries()) {
          if (!isPlainObject(proof) || !isNonEmptyString(proof.source) || !isNonEmptyString(proof.ref)) {
            errors.push(`${label}.evidence[${entryIndex}] must be {source, ref}`)
            continue
          }
          evidence.push({ source: proof.source, ref: proof.ref })
        }
      }
      const preservation = parsePreservation(entry.preservation, `${label}.preservation`, errors)
      const metadataDraft = legacyV1 || entry.metadata_draft === undefined
        ? undefined
        : parseMetadataDraft(entry.metadata_draft, `${label}.metadata_draft`, errors)
      const placement = legacyV1 || entry.placement === undefined
        ? undefined
        : parsePlacement(entry.placement, `${label}.placement`, errors)
      items.push({
        id: String(entry.id), page: String(entry.page), kind: String(entry.kind),
        ...(entry.target_file !== undefined ? { target_file: String(entry.target_file) } : {}),
        ...(entry.channel !== undefined ? { channel: String(entry.channel) } : {}),
        new_page: entry.new_page === true,
        content_sha256: String(entry.content_sha256),
        ...(entry.matched_by !== undefined ? { matched_by: String(entry.matched_by) } : {}),
        summary: String(entry.summary),
        ...(evidence.length > 0 ? { evidence } : {}),
        ...(entry.gate !== undefined && typeof entry.gate === 'string' ? { gate: entry.gate } : {}),
        ...(preservation !== undefined ? { preservation } : {}),
        ...(entry.base_pin !== undefined ? { base_pin: String(entry.base_pin) } : {}),
        ...(entry.head_pin !== undefined ? { head_pin: String(entry.head_pin) } : {}),
        ...(metadataDraft !== undefined ? { metadata_draft: metadataDraft } : {}),
        ...(placement !== undefined ? { placement } : {}),
      })
    }
  }

  const advisory: AdjudicationAdvisory[] = []
  if (!Array.isArray(value.advisory)) errors.push('advisory must be an array')
  else {
    for (const [index, entry] of value.advisory.entries()) {
      const label = `advisory[${index}]`
      if (!isPlainObject(entry)) { errors.push(`${label} must be an object`); continue }
      checkUnknownKeys(entry, ADVISORY_ALLOWED_KEYS, label, errors)
      for (const key of ['id', 'page', 'kind', 'summary']) {
        if (!isNonEmptyString(entry[key])) errors.push(`${label}.${key} must be a nonempty string`)
      }
      if (isNonEmptyString(entry.id)) {
        if (seenProposalIds.has(entry.id)) errors.push(`${label}.id ${JSON.stringify(entry.id)} duplicates another proposal id`)
        seenProposalIds.add(entry.id)
      }
      if (entry.matched_by !== undefined && !isNonEmptyString(entry.matched_by)) errors.push(`${label}.matched_by must be a nonempty string`)
      if (entry.upstream_marker_request !== undefined && entry.kind !== 'propose_upstream_marker') {
        errors.push(`${label}.upstream_marker_request is only allowed on propose_upstream_marker advisories`)
      }
      const markerRequest = entry.upstream_marker_request === undefined
        ? undefined
        : parseUpstreamMarkerRequest(entry.upstream_marker_request, `${label}.upstream_marker_request`, errors)
      advisory.push({
        id: String(entry.id), page: String(entry.page), kind: String(entry.kind),
        summary: String(entry.summary),
        ...(entry.matched_by !== undefined ? { matched_by: String(entry.matched_by) } : {}),
        ...(markerRequest !== undefined ? { upstream_marker_request: markerRequest } : {}),
      })
    }
  }

  const manualItems: AdjudicationManualItem[] = []
  if (!legacyV1 && value.manual_items !== undefined) {
    if (!Array.isArray(value.manual_items)) errors.push('manual_items must be an array')
    else for (const [index, entry] of value.manual_items.entries()) {
      const label = `manual_items[${index}]`
      if (!isPlainObject(entry)) { errors.push(`${label} must be an object`); continue }
      const parsed = parseManualItem(entry, label, errors)
      if (parsed === undefined) continue
      if (seenProposalIds.has(parsed.id)) errors.push(`${label}.id ${JSON.stringify(parsed.id)} duplicates another proposal id`)
      seenProposalIds.add(parsed.id)
      manualItems.push(parsed)
    }
  }

  const decisions: AdjudicationDecisionEntry[] = []
  if (!Array.isArray(value.decisions)) errors.push('decisions must be an array')
  else {
    for (const [index, entry] of value.decisions.entries()) {
      const label = `decisions[${index}]`
      if (!isPlainObject(entry)) { errors.push(`${label} must be an object`); continue }
      checkUnknownKeys(entry, DECISION_ALLOWED_KEYS, label, errors)
      for (const key of ['comment_id', 'decided_at', 'proposals_sha256', 'pr_head', 'id', 'page', 'kind']) {
        if (!isNonEmptyString(entry[key])) errors.push(`${label}.${key} must be a nonempty string`)
      }
      if (!isAdjudicationAction(entry.action)) errors.push(`${label}.action must be one of ${ADJUDICATION_ACTIONS.join(', ')}`)
      if (entry.reason !== undefined && typeof entry.reason !== 'string') errors.push(`${label}.reason must be a string`)
      if (entry.channel !== undefined && !isDeclarableChannel(entry.channel)) errors.push(`${label}.channel must be one of ${CLOUD_PAGE_DECLARABLE_CHANNELS.join(', ')}`)
      decisions.push({
        comment_id: String(entry.comment_id),
        decided_at: String(entry.decided_at),
        proposals_sha256: String(entry.proposals_sha256),
        pr_head: String(entry.pr_head),
        id: String(entry.id),
        page: String(entry.page),
        kind: String(entry.kind),
        action: entry.action as AdjudicationAction,
        ...(entry.reason !== undefined ? { reason: String(entry.reason) } : {}),
        ...(entry.target_file !== undefined ? { target_file: String(entry.target_file) } : {}),
        ...(entry.content_file !== undefined ? { content_file: String(entry.content_file) } : {}),
        ...(entry.channel !== undefined ? { channel: String(entry.channel) } : {}),
        ...(entry.base_pin !== undefined ? { base_pin: String(entry.base_pin) } : {}),
        ...(entry.head_pin !== undefined ? { head_pin: String(entry.head_pin) } : {}),
      })
    }
  }

  const proposedContent: Record<string, string> = {}
  if (value.proposed_content !== undefined) {
    if (!isPlainObject(value.proposed_content)) errors.push('proposed_content must be an object')
    else for (const [id, body] of Object.entries(value.proposed_content)) {
      if (!isNonEmptyString(body)) errors.push(`proposed_content.${id} must be a nonempty string`)
      else proposedContent[id] = body
    }
  }

  const notProposed: AdjudicationNotProposed[] = []
  if (value.not_proposed !== undefined) {
    if (!Array.isArray(value.not_proposed)) errors.push('not_proposed must be an array')
    else for (const [index, entry] of value.not_proposed.entries()) {
      const label = `not_proposed[${index}]`
      if (!isPlainObject(entry)) { errors.push(`${label} must be an object`); continue }
      checkUnknownKeys(entry, NOT_PROPOSED_ALLOWED_KEYS, label, errors)
      if (!isNonEmptyString(entry.page)) errors.push(`${label}.page must be a nonempty string`)
      if (!isNonEmptyString(entry.status)) errors.push(`${label}.status must be a nonempty string`)
      notProposed.push({
        page: String(entry.page),
        ...(entry.target_file !== undefined ? { target_file: String(entry.target_file) } : {}),
        status: String(entry.status),
        ...(entry.reason !== undefined ? { reason: String(entry.reason) } : {}),
      })
    }
  }

  if (errors.length > 0) return { errors }

  // The recorded hash is recomputed: a hand-edited item list cannot pass as the revision a
  // pending reply was written against.
  const recorded = value.proposals_sha256
  if (typeof recorded !== 'string' || !SHA256_HEX.test(recorded)) {
    errors.push('proposals_sha256 must be a lowercase sha256')
  } else if (computeProposalsSha256({ items, advisory, manual_items: manualItems }) !== recorded) {
    errors.push('proposals_sha256 does not match the snapshot items; the snapshot was modified after it was written')
  }

  // Body availability rules are part of the contract, not a caller convention.
  const bodies = new Map(Object.entries(proposedContent))
  for (const item of items) {
    if (!isBodyItem(item)) continue
    const body = bodies.get(item.id)
    if (body !== undefined && sha256Hex(body) !== item.content_sha256) {
      errors.push(`proposed_content.${item.id} does not match content_sha256`)
    }
    if (value.staged === false && body === undefined) {
      errors.push(`report mode requires proposed_content for body item ${item.id}`)
    }
    if (item.new_page && body === undefined) {
      errors.push(`new page ${item.id} must carry proposed_content in every mode`)
    }
    if (value.staged === true && !item.new_page && body !== undefined) {
      errors.push(`staging mode must not carry proposed_content for the staged page ${item.id}`)
    }
  }

  if (errors.length > 0) return { errors }
  return {
    snapshot: {
      schema_version: schemaVersion,
      kind: ADJUDICATION_SNAPSHOT_KIND,
      group: String(value.group),
      mode: value.mode as AdjudicationMode,
      staged: value.staged === true,
      pr_head: String(value.pr_head),
      ...(value.base_pin !== undefined ? { base_pin: String(value.base_pin) } : {}),
      ...(value.head_pin !== undefined ? { head_pin: String(value.head_pin) } : {}),
      proposals_sha256: String(recorded),
      decisions,
      items,
      advisory,
      ...(manualItems.length > 0 ? { manual_items: manualItems } : {}),
      ...(Object.keys(proposedContent).length > 0 ? { proposed_content: proposedContent } : {}),
      not_proposed: notProposed,
    },
  }
}

export function serializeAdjudicationSnapshot(snapshot: AdjudicationSnapshot): string {
  return `${JSON.stringify(snapshot, null, 2)}\n`
}

/** The body text a body item is expected to have, when the snapshot carries it. */
export function proposedBodyOf(snapshot: AdjudicationSnapshot, id: string): string | undefined {
  return snapshot.proposed_content?.[id]
}

const REPLY_TOP_LEVEL_KEYS = new Set(['schema_version', 'group', 'proposals_sha256', 'decisions'])
// `metadata` exists for the short-command surface (a copyable `description="..."` style
// override); the canonical JSON template never emits it, but a hand-written reply may use the
// same override and it is validated identically (accept-only, closed whitelist).
const REPLY_DECISION_KEYS = new Set(['id', 'action', 'reason', 'content_file', 'channel', 'metadata'])

export function extractAdjudicationBlock(text: string): { json: string } | { errors: string[] } {
  const beginCount = text.split(REPLY_BLOCK_BEGIN).length - 1
  const endCount = text.split(REPLY_BLOCK_END).length - 1
  if (beginCount === 0 && endCount === 0) {
    return { errors: [`the comment carries no adjudication block (${REPLY_BLOCK_BEGIN} … ${REPLY_BLOCK_END})`] }
  }
  if (beginCount !== 1 || endCount !== 1) {
    return { errors: [`the comment must carry exactly one adjudication block (found ${beginCount} begin and ${endCount} end markers)`] }
  }
  const begin = text.indexOf(REPLY_BLOCK_BEGIN)
  const end = text.indexOf(REPLY_BLOCK_END)
  if (end < begin) return { errors: ['the adjudication block end marker precedes its begin marker'] }
  return { json: text.slice(begin + REPLY_BLOCK_BEGIN.length, end) }
}

/** Index of every snapshot-proposable id, with the flags the per-decision rules need. */
function targetIndex(snapshot: AdjudicationSnapshot): Map<string, { target: AdjudicationItem | AdjudicationAdvisory | AdjudicationManualItem; body: boolean; manual: boolean }> {
  const byId = new Map<string, { target: AdjudicationItem | AdjudicationAdvisory | AdjudicationManualItem; body: boolean; manual: boolean }>()
  for (const item of snapshot.items) byId.set(item.id, { target: item, body: isBodyItem(item), manual: false })
  for (const entry of snapshot.advisory) byId.set(entry.id, { target: entry, body: false, manual: false })
  for (const entry of snapshot.manual_items ?? []) byId.set(entry.id, { target: entry, body: false, manual: true })
  return byId
}

/**
 * Resolve a validated list of raw decision entries against the snapshot. This is the single
 * validator behind both reply surfaces, so a short command and its JSON equivalent produce the
 * same `AdjudicationDecision[]` or the same refusal: unknown id, duplicated id, unknown action,
 * a `reject` without a reason, a `content_file`/`channel` outside a new-page accept (including
 * the descriptive `both`), or a metadata override outside `accept` — the whole comment is
 * refused and nothing is partially applied.
 */
function resolveReplyDecisions(
  entries: readonly unknown[],
  context: { snapshot: AdjudicationSnapshot },
  errors: string[],
  labelOf: (index: number) => string,
): AdjudicationDecision[] {
  const byId = targetIndex(context.snapshot)
  const decisions: AdjudicationDecision[] = []
  const seenIds = new Set<string>()
  entries.forEach((entry, index) => {
    const label = labelOf(index)
    if (!isPlainObject(entry)) { errors.push(`${label} must be an object`); return }
    checkUnknownKeys(entry, REPLY_DECISION_KEYS, label, errors)
    if (!isNonEmptyString(entry.id)) {
      errors.push(`${label}.id must be a nonempty string`)
      return
    }
    if (seenIds.has(entry.id)) {
      errors.push(`${label}.id ${JSON.stringify(entry.id)} is decided more than once`)
      return
    }
    seenIds.add(entry.id)
    const known = byId.get(entry.id)
    if (!known) {
      errors.push(`${label}.id ${JSON.stringify(entry.id)} is not an id in this pull request's proposals`)
      return
    }
    if (!isAdjudicationAction(entry.action)) {
      errors.push(`${label}.action must be one of ${ADJUDICATION_ACTIONS.join(', ')}`)
      return
    }
    if (entry.action === 'reject' && !isNonEmptyString(entry.reason)) {
      errors.push(`${label}.reason is required and must be nonempty when action is reject`)
    }
    if (entry.reason !== undefined && typeof entry.reason !== 'string') {
      errors.push(`${label}.reason must be a string`)
    }
    const item = known.target as AdjudicationItem
    const isNewPage = known.body && !known.manual && item.new_page === true
    let contentFile: string | undefined
    if (entry.content_file !== undefined) {
      if (!isNewPage) {
        errors.push(`${label}.content_file is only allowed when accepting a new page item`)
      } else if (entry.action !== 'accept') {
        errors.push(`${label}.content_file is only allowed on accept`)
      } else if (!isNonEmptyString(entry.content_file)) {
        errors.push(`${label}.content_file must be a nonempty string`)
      } else {
        const normalized = entry.content_file.startsWith('content/') ? entry.content_file.slice('content/'.length) : entry.content_file
        if (normalized.includes('/') || !SAFE_CONTENT_FILENAME.test(normalized)) {
          errors.push(`${label}.content_file must be a bare .md filename under content/: ${JSON.stringify(entry.content_file)}`)
        } else {
          contentFile = normalized
        }
      }
    }
    if (isNewPage && entry.action === 'accept' && contentFile === undefined) {
      errors.push(`${label}.content_file is required when accepting new page ${JSON.stringify(entry.id)}: the filename decides the published URL, so it must be chosen explicitly`)
    }
    let channel: DeclarableChannel | undefined
    if (entry.channel !== undefined) {
      if (!isNewPage) {
        errors.push(`${label}.channel is only allowed when accepting a new page item`)
      } else if (entry.action !== 'accept') {
        errors.push(`${label}.channel is only allowed on accept`)
      } else if (entry.channel === 'both') {
        errors.push(`${label}.channel "both" is the description of an absent declaration, not a declarable channel; choose ${CLOUD_PAGE_DECLARABLE_CHANNELS.join(', ')}`)
      } else if (!isDeclarableChannel(entry.channel)) {
        errors.push(`${label}.channel must be one of ${CLOUD_PAGE_DECLARABLE_CHANNELS.join(', ')}`)
      } else {
        channel = entry.channel
      }
    }
    // Metadata overrides exist only on the short-command surface, only on accept. They are
    // validated against the same closed whitelist as a snapshot `metadata_draft`; the executor
    // merges them over the item's draft, so an empty override is meaningless and refused.
    let metadata: AdjudicationMetadataDraft | undefined
    if (entry.metadata !== undefined) {
      if (entry.action !== 'accept') {
        errors.push(`${label}.metadata is only allowed on accept`)
      } else {
        metadata = parseMetadataDraft(entry.metadata, `${label}.metadata`, errors)
      }
    }
    decisions.push({
      id: entry.id,
      action: entry.action,
      ...(isNonEmptyString(entry.reason) ? { reason: entry.reason } : {}),
      ...(contentFile !== undefined ? { content_file: contentFile } : {}),
      ...(channel !== undefined ? { channel } : {}),
      ...(metadata !== undefined ? { metadata } : {}),
      target: known.target,
      body: known.body,
      manual: known.manual,
    })
  })
  return decisions
}

/**
 * Parse and resolve one reply comment. The whole command is rejected when any part is wrong:
 * an unknown id, an unknown field, a duplicated id, a `reject` without a reason, an accept of a
 * new page without a content file, a channel outside the declarable set (including `both`, which
 * is a description, not a declaration). Nothing is partially applied.
 */
export function parseAdjudicationReply(
  text: string,
  context: { snapshot: AdjudicationSnapshot },
): { decisions: AdjudicationDecision[] } | { errors: string[] } {
  const block = extractAdjudicationBlock(text)
  if ('errors' in block) return block
  let parsed: unknown
  try {
    parsed = JSON.parse(block.json)
  } catch (error) {
    return { errors: [`the adjudication block is not valid JSON: ${error instanceof Error ? error.message : String(error)}`] }
  }
  if (!isPlainObject(parsed)) return { errors: ['the adjudication block must be a JSON object'] }

  const errors: string[] = []
  checkUnknownKeys(parsed, REPLY_TOP_LEVEL_KEYS, 'reply', errors)
  if (parsed.schema_version !== context.snapshot.schema_version) {
    errors.push(`reply.schema_version must match the snapshot schema version ${context.snapshot.schema_version}`)
  }
  if (parsed.group !== context.snapshot.group) {
    errors.push(`reply.group ${JSON.stringify(parsed.group)} does not match this pull request's group ${JSON.stringify(context.snapshot.group)}`)
  }
  if (typeof parsed.proposals_sha256 !== 'string' || !SHA256_HEX.test(parsed.proposals_sha256)) {
    errors.push('reply.proposals_sha256 must be a lowercase sha256')
  } else if (parsed.proposals_sha256 !== context.snapshot.proposals_sha256) {
    errors.push(`reply.proposals_sha256 ${parsed.proposals_sha256} does not match this pull request's proposals (${context.snapshot.proposals_sha256}); copy the current block from the pull request body`)
  }

  if (!Array.isArray(parsed.decisions)) errors.push('reply.decisions must be an array')
  else if (parsed.decisions.length === 0) errors.push('reply.decisions must not be empty')
  if (errors.length > 0) return { errors }

  const decisions = resolveReplyDecisions(parsed.decisions as unknown[], context, errors, index => `reply.decisions[${index}]`)
  if (errors.length > 0) return { errors }
  return { decisions }
}

// ---------------------------------------------------------------------------------------
// Short-command surface (PR-5 / §E.2). Deterministic only; one comment may carry several
// `/adjudicate` lines, but any ambiguity, unknown id/option, duplicate or over-privileged
// field rejects the whole comment before the executor plans a single byte.
// ---------------------------------------------------------------------------------------

/** Option keys allowed per action. `defer` deliberately accepts none: it re-proposes next run. */
const COMMAND_OPTION_KEYS: Readonly<Record<AdjudicationAction, ReadonlySet<string>>> = Object.freeze({
  accept: new Set(['content_file', 'channel', ...METADATA_DRAFT_KEYS]),
  reject: new Set(['reason']),
  defer: new Set([]),
})

const COMMAND_OPTION_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*=/

/** Split one command line into tokens, honouring `"`-quoted values (`reason="two words"`). */
function tokenizeCommand(line: string): { tokens: string[] } | { error: string } {
  const tokens: string[] = []
  let current = ''
  let quoted = false
  let pendingQuoted = false
  for (const character of line) {
    if (character === '"') {
      quoted = !quoted
      pendingQuoted = true
      continue
    }
    if (!quoted && /\s/.test(character)) {
      if (current !== '' || pendingQuoted) tokens.push(current)
      current = ''
      pendingQuoted = false
      continue
    }
    current += character
  }
  if (quoted) return { error: 'unterminated double-quoted value' }
  if (current !== '' || pendingQuoted) tokens.push(current)
  return { tokens }
}

/** Coerce one raw command value to the JSON type the metadata whitelist expects. `keywords`
 * arrives comma-separated; `sidebar_position` must be an integer; `notebook` must be
 * `true`/`false`; `beta`/`deprecate_since` accept the bare word `false` (the YAML no-tag). */
function coerceCommandMetadataValue(key: string, raw: string, label: string, errors: string[]): unknown {
  if (key === 'keywords') {
    const list = raw.split(',').map(entry => entry.trim()).filter(entry => entry !== '')
    if (list.length === 0) errors.push(`${label}.${key} must name at least one keyword: keywords="a,b"`)
    return list
  }
  if (key === 'sidebar_position') {
    if (!/^-?[0-9]+$/.test(raw)) { errors.push(`${label}.${key} must be an integer`); return undefined }
    return Number(raw)
  }
  if (key === 'notebook') {
    if (raw !== 'true' && raw !== 'false') { errors.push(`${label}.${key} must be true or false`); return undefined }
    return raw === 'true'
  }
  if ((key === 'beta' || key === 'deprecate_since') && raw === 'false') return false
  return raw
}

export function extractAdjudicationCommands(text: string): { commands: string[] } | { errors: string[] } {
  const commands = text.split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.startsWith(ADJUDICATION_COMMAND_PREFIX))
  if (commands.length === 0) {
    return { errors: [`the comment carries no ${ADJUDICATION_COMMAND_PREFIX} command`] }
  }
  return { commands }
}

/** True when the comment carries at least one `/adjudicate` line. The executor's gate uses this
 * to let command-only replies through; ambiguity with a JSON block is decided by
 * `parseAdjudicationCommentReply`. */
export function hasAdjudicationCommand(text: string): boolean {
  return text.split(/\r?\n/).some(line => line.trim().startsWith(ADJUDICATION_COMMAND_PREFIX))
}

/**
 * Parse a `/adjudicate` reply into the same `AdjudicationDecision[]` the JSON block produces.
 * Binding is auto-filled from the snapshot the executor has already authenticated, so a human
 * never hand-copies `proposals_sha256`. New-page accepts pre-fill the host-derived
 * `content_file` (and the executor's `next` channel default) exactly like the copyable JSON
 * template does; explicit `content_file=`/`channel=` options override them.
 */
export function parseAdjudicationCommandReply(
  text: string,
  context: { snapshot: AdjudicationSnapshot },
): { decisions: AdjudicationDecision[] } | { errors: string[] } {
  const extracted = extractAdjudicationCommands(text)
  if ('errors' in extracted) return extracted
  const errors: string[] = []
  const byId = targetIndex(context.snapshot)
  const entries: Record<string, unknown>[] = []
  const seenIds = new Set<string>()
  extracted.commands.forEach((line, commandIndex) => {
    const where = `command ${commandIndex + 1} (\`${line}\`)`
    const tokenized = tokenizeCommand(line)
    if ('error' in tokenized) { errors.push(`${where}: ${tokenized.error}`); return }
    const tokens = tokenized.tokens
    if (tokens.length < 3) {
      errors.push(`${where}: expected /adjudicate <accept|reject|defer> <id|all> [key=value ...]`)
      return
    }
    const action = tokens[1]
    if (!isAdjudicationAction(action)) {
      errors.push(`${where}: action must be one of ${ADJUDICATION_ACTIONS.join(', ')} (deterministic decisions only)`)
      return
    }
    // The first `key=value` token starts the option section; everything before it is an id.
    const optionStart = tokens.slice(2).findIndex(token => COMMAND_OPTION_PATTERN.test(token))
    const idTokens = optionStart < 0 ? tokens.slice(2) : tokens.slice(2, optionStart + 2)
    const optionTokens = optionStart < 0 ? [] : tokens.slice(optionStart + 2)
    const idList = idTokens.flatMap(token => token.split(',')).map(id => id.trim()).filter(id => id !== '')
    if (idList.length === 0) {
      errors.push(`${where}: name at least one proposal id, or the literal "all"`)
      return
    }
    const all = idList.includes('all')
    if (all && idList.length > 1) {
      errors.push(`${where}: "all" must be the only target — it cannot be mixed with explicit ids`)
      return
    }
    // Options: closed key set per action, comma-list and typed coercion for metadata values.
    const allowedKeys = COMMAND_OPTION_KEYS[action]
    const raw: Record<string, unknown> = { action }
    const metadataRaw: Record<string, unknown> = {}
    let hasMetadata = false
    for (const option of optionTokens) {
      const eq = option.indexOf('=')
      const key = option.slice(0, eq)
      const value = option.slice(eq + 1)
      if (!allowedKeys.has(key)) {
        errors.push(`${where}: option ${JSON.stringify(key)} is not allowed on ${action}; allowed: ${[...allowedKeys].sort().join(', ') || '(none)'}`)
        continue
      }
      if (value === '') {
        errors.push(`${where}: option ${key} needs a value (quote it when it contains spaces: ${key}="...")`)
        continue
      }
      if (raw[key] !== undefined || metadataRaw[key] !== undefined) {
        errors.push(`${where}: option ${key} is set more than once`)
        continue
      }
      if (key === 'content_file' || key === 'channel' || key === 'reason') {
        raw[key] = value
      } else {
        metadataRaw[key] = coerceCommandMetadataValue(key, value, `${where}.metadata`, errors)
        hasMetadata = true
      }
    }
    // Expand `all` to every proposable id, in the snapshot's own order (items, manual items,
    // advisory) so the resolved decisions match the JSON template's pre-fill order.
    const ids = all
      ? [
        ...context.snapshot.items.map(item => item.id),
        ...(context.snapshot.manual_items ?? []).map(item => item.id),
        ...context.snapshot.advisory.map(entry => entry.id),
      ]
      : idList
    for (const id of ids) {
      if (seenIds.has(id)) {
        errors.push(`${where}: id ${JSON.stringify(id)} is decided more than once in this comment`)
        continue
      }
      seenIds.add(id)
      const known = byId.get(id)
      // A new-page accept pre-fills the host-derived content file exactly like the JSON
      // template; the shared resolver still rejects an unknown id or a non-new-page override.
      const entry: Record<string, unknown> = { ...raw, id }
      if (action === 'accept' && known !== undefined && known.body && !known.manual
        && (known.target as AdjudicationItem).new_page === true && entry.content_file === undefined) {
        const targetFile = (known.target as AdjudicationItem).target_file
        if (typeof targetFile === 'string') entry.content_file = targetFile
      }
      if (hasMetadata) entry.metadata = metadataRaw
      entries.push(entry)
    }
  })
  if (errors.length > 0) return { errors }
  if (entries.length === 0) return { errors: ['the comment carries no resolvable adjudication decision'] }

  const commandErrors: string[] = []
  const decisions = resolveReplyDecisions(entries, context, commandErrors, index => `command decision ${index + 1}`)
  if (commandErrors.length > 0) return { errors: commandErrors }
  return { decisions }
}

/**
 * The single entry point the executor uses. Routes a PR comment to the canonical JSON block or
 * the short-command surface; a comment carrying both forms is ambiguous and refused wholesale
 * (§E.2) — never partially interpreted.
 */
export function parseAdjudicationCommentReply(
  text: string,
  context: { snapshot: AdjudicationSnapshot },
): { decisions: AdjudicationDecision[] } | { errors: string[] } {
  const hasBlock = text.includes(REPLY_BLOCK_BEGIN) || text.includes(REPLY_BLOCK_END)
  const hasCommand = hasAdjudicationCommand(text)
  if (hasBlock && hasCommand) {
    return { errors: [`the comment carries both an adjudication block and ${ADJUDICATION_COMMAND_PREFIX} commands; post exactly one form`] }
  }
  if (hasCommand) return parseAdjudicationCommandReply(text, context)
  return parseAdjudicationReply(text, context)
}

/** The suppression key of an item: a body item is suppressed per target file, an advisory entry
 * per (page, kind). Suppressing a whole page after one rejected fragment would be far too much
 * (global review gap 4). */
export interface SuppressionKey {
  page: string
  kind: string
  target_file?: string
}

export function suppressionKey(key: SuppressionKey): string {
  return key.target_file === undefined ? `${key.page}\u0000${key.kind}` : `${key.page}\u0000${key.kind}\u0000${key.target_file}`
}

export interface AdjudicationState {
  group: string
  mode: AdjudicationMode
  decisions: readonly AdjudicationDecisionEntry[]
  base_pin?: string
  head_pin?: string
}

export function adjudicationStateOf(snapshot: AdjudicationSnapshot): AdjudicationState {
  return {
    group: snapshot.group,
    mode: snapshot.mode,
    decisions: snapshot.decisions,
    ...(snapshot.base_pin !== undefined ? { base_pin: snapshot.base_pin } : {}),
    ...(snapshot.head_pin !== undefined ? { head_pin: snapshot.head_pin } : {}),
  }
}

function latestDecisionByKey(state: AdjudicationState): Map<string, AdjudicationDecisionEntry> {
  const latest = new Map<string, AdjudicationDecisionEntry>()
  for (const entry of state.decisions) {
    latest.set(suppressionKey({ page: entry.page, kind: entry.kind, ...(entry.target_file !== undefined ? { target_file: entry.target_file } : {}) }), entry)
  }
  return latest
}

/** True when the latest decision for this key is a `reject`: the lane must stop proposing it. */
export function isSuppressed(state: AdjudicationState, key: SuppressionKey): boolean {
  const entry = latestDecisionByKey(state).get(suppressionKey(key))
  return entry?.action === 'reject'
}

export interface DeferredEntry {
  page: string
  kind: string
  target_file?: string
  base_pin?: string
  head_pin?: string
  comment_id: string
  decided_at: string
}

/**
 * Body items whose latest decision is `defer`, with the source range they were deferred at.
 *
 * A `defer` in staging mode removes the bytes, and merging the PR consumes the source range, so
 * without this the next run would diff nothing and `defer` would silently equal `reject`
 * (global review gap 1). The lane re-reads `base_pin..head_pin` for exactly these pages; the
 * entry disappears as soon as a later decision supersedes it.
 */
export function deferredEntries(state: AdjudicationState): DeferredEntry[] {
  const deferred: DeferredEntry[] = []
  for (const entry of latestDecisionByKey(state).values()) {
    if (entry.action !== 'defer') continue
    // Advisory deferrals record nothing, so any entry here is a body item.
    deferred.push({
      page: entry.page,
      kind: entry.kind,
      ...(entry.target_file !== undefined ? { target_file: entry.target_file } : {}),
      ...(entry.base_pin !== undefined ? { base_pin: entry.base_pin } : {}),
      ...(entry.head_pin !== undefined ? { head_pin: entry.head_pin } : {}),
      comment_id: entry.comment_id,
      decided_at: entry.decided_at,
    })
  }
  return deferred.sort((left, right) => compareStrings(`${left.page}\u0000${left.target_file ?? ''}`, `${right.page}\u0000${right.target_file ?? ''}`))
}

export interface SuppressedFilterResult<TItem extends AdjudicationItem, TAdvisory extends AdjudicationAdvisory> {
  items: TItem[]
  advisory: TAdvisory[]
  suppressed_items: number
  suppressed_advisory: number
}

/** Drop every proposal a previous `reject` suppressed. Both propose stages call this before any
 * model turn, so a rejected item never consumes budget again. */
export function filterSuppressed<TItem extends AdjudicationItem, TAdvisory extends AdjudicationAdvisory>(
  state: AdjudicationState,
  input: { items: readonly TItem[]; advisory: readonly TAdvisory[] },
): SuppressedFilterResult<TItem, TAdvisory> {
  const items: TItem[] = []
  const advisory: TAdvisory[] = []
  for (const item of input.items) {
    if (isSuppressed(state, { page: item.page, kind: item.kind, ...(item.target_file !== undefined ? { target_file: item.target_file } : {}) })) continue
    items.push(item)
  }
  for (const entry of input.advisory) {
    if (isSuppressed(state, { page: entry.page, kind: entry.kind })) continue
    advisory.push(entry)
  }
  return {
    items,
    advisory,
    suppressed_items: input.items.length - items.length,
    suppressed_advisory: input.advisory.length - advisory.length,
  }
}

function quote(value: string): string {
  const clean = value.replace(/(?:\r\n|\r|\n)+/g, ' ').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').trim()
  const fence = clean.includes('`') ? '``' : '`'
  return clean === '' ? '``' : `${fence}${clean}${fence}`
}

function sanitizeInline(value: string): string {
  return value.replace(/(?:\r\n|\r|\n)+/g, ' ').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').trim()
    .replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function renderPreservation(delta: PreservationDelta): string {
  const headings = `headings +${delta.headings_added.length}/-${delta.headings_removed.length}`
  const bytes = `bytes ${delta.bytes_delta >= 0 ? '+' : ''}${delta.bytes_delta}`
  const flagged = delta.heading_shrinkage ? ' **— heading shrinkage, check for dropped sections**' : ''
  return `${headings}, ${bytes}${flagged}`
}

/**
 * The PR-body section a reviewer copies from. Deterministic: no timestamps, items in a stable
 * order, and only the snapshot's own fields.
 *
 * The top of the section is a short status (pending counts) plus the two-line review recipe and
 * the copyable `/adjudicate` command (PR-5 / §E.2, H.2). The reply block is pre-filled `accept`
 * in staging mode (posting it unchanged changes nothing) and `defer` in report mode (posting it
 * unchanged publishes nothing) — never `reject`. Advisory findings sit in their own section
 * because they carry no bytes: a `reject` there suppresses a finding, it does not remove a
 * paragraph (design rev 3). The JSON block stays the canonical, audit-compatible input; the
 * commands are an equivalent surface, and PR-body checkboxes/controls stay inert (they are
 * never wired to the executor).
 */
export function renderAdjudicationTemplate(snapshot: AdjudicationSnapshot): string {
  const staging = snapshot.staged
  const defaultAction: AdjudicationAction = staging ? 'accept' : 'defer'
  const items = [...snapshot.items].sort((left, right) => compareStrings(left.id, right.id))
  const manualItems = [...(snapshot.manual_items ?? [])].sort((left, right) => compareStrings(left.id, right.id))
  const advisory = [...snapshot.advisory].sort((left, right) => compareStrings(left.id, right.id))
  const crossGroup = (placement: AdjudicationPlacement | undefined): boolean =>
    placement !== undefined && placement.group !== snapshot.group
  const decisions: Array<Record<string, string>> = []
  for (const item of items) {
    const action: AdjudicationAction = defaultAction === 'accept' && !crossGroup(item.placement) ? 'accept' : 'defer'
    if (action === 'accept' && item.new_page) {
      decisions.push({
        id: item.id,
        action,
        content_file: item.target_file ?? '',
        channel: DEFAULT_NEW_PAGE_CHANNEL,
      })
    } else {
      decisions.push({ id: item.id, action })
    }
  }
  for (const item of manualItems) {
    // A pending addition without a metadata draft cannot be accepted (H.4); pre-filling defer
    // keeps the copied template honest instead of proposing an accept that would stay pending.
    const actionable = staging && item.metadata_draft !== undefined && !crossGroup(item.placement)
    decisions.push({ id: item.id, action: actionable ? 'accept' : 'defer' })
  }
  for (const entry of advisory) decisions.push({ id: entry.id, action: defaultAction })
  const block = {
    schema_version: snapshot.schema_version,
    group: snapshot.group,
    proposals_sha256: snapshot.proposals_sha256,
    decisions,
  }

  const status = [
    `${items.length} change${items.length === 1 ? '' : 's'}`,
    `${manualItems.length} pending upstream addition${manualItems.length === 1 ? '' : 's'}`,
    `${advisory.length} advisory finding${advisory.length === 1 ? '' : 's'}`,
    `${snapshot.not_proposed.length} page${snapshot.not_proposed.length === 1 ? '' : 's'} not proposed`,
  ].join(' · ')

  if (items.length === 0 && manualItems.length === 0 && advisory.length === 0) {
    // Lead with the notice: an empty candidate has no command target, so the
    // how-to must not teach adjudication commands the executor cannot act on.
    return [
      '## How to adjudicate',
      '',
      `**Status:** ${status}.`,
      '',
      '**No adjudicable cloud-content proposals in this candidate.** `/adjudicate` commands have no target on this pull request; this round\'s review-needed findings are summarized in the sections above.',
      '',
    ].join('\n')
  }

  const defaultCommand = `${ADJUDICATION_COMMAND_PREFIX} ${defaultAction === 'accept' ? 'accept all' : 'defer all'}`

  const lines: string[] = ['## How to adjudicate', '']
  if (staging) {
    lines.push(
      "The changes below are **already in this pull request's diff** and already pass a full `shared-docs build`. Review them like any other change.",
      '',
      `**Status:** ${status}.`,
      '',
      '**Nothing to drop?** Merge as usual — everything below stays.',
      '**To drop one item:** post a **comment** — `/adjudicate reject <id> reason="why"` (never proposed again) or `/adjudicate defer <id>` (re-proposed next round). Everything left as accept stays.',
      `**All good?** Nothing to do — or post \`${defaultCommand}\` to record the review explicitly.`,
    )
  } else {
    lines.push(
      'This run is **report only**: nothing below has been written to the branch yet.',
      '',
      `**Status:** ${status}.`,
      '',
      '**To land items:** post a **comment** — `/adjudicate accept <id>` for one item, `accept all` for every item.',
      '**Drop or postpone one item:** `/adjudicate reject <id> reason="why"` or `/adjudicate defer <id>`.',
      `**Publish nothing:** post \`${defaultCommand}\` — it is pre-filled below, so posting it unchanged publishes nothing. Silence must never mean "publish".`,
    )
  }
  lines.push(
    '',
    '> Editing this pull request body does nothing: the executor reads comments only.',
    '> Any new commit on this pull request invalidates earlier replies (they bind to this exact proposal revision) — copy the current command or block again.',
    '',
    '<details>',
    '<summary><strong>Decision block</strong> — canonical JSON; or use the one-line <code>/adjudicate</code> commands above</summary>',
    '',
    REPLY_BLOCK_BEGIN,
    JSON.stringify(block, null, 2),
    REPLY_BLOCK_END,
    '',
    '</details>',
    '',
  )

  if (items.length === 0 && manualItems.length === 0 && advisory.length === 0) {
    lines.push('No adjudicable cloud-content proposals in this candidate.', '')
  }
  for (const item of items) {
    const identity = item.new_page
      ? `${quote(item.id)} · new page · ${quote(item.page)} · ${quote(`content/${item.target_file ?? ''}`)}`
      : `${quote(item.id)} · ${quote(item.page)} · ${quote(`content/${item.target_file ?? ''}`)}`
    lines.push(`### ${identity}`)
    if (item.new_page) {
      lines.push(`- Channel: ${quote(DEFAULT_NEW_PAGE_CHANNEL)} — registers NEXT-only; the next promotion flips it to both channels.`)
      lines.push(`- Content file ${quote(item.target_file ?? '')} becomes the published slug. Change \`content_file\` in the block to pick another one.`)
    } else if (item.channel !== undefined) {
      lines.push(`- Channel: ${quote(item.channel)}${item.channel === 'both' ? ' (no channel declared in `manual.yaml`)' : ' (declared in `manual.yaml`)'}`)
    }
    if (item.evidence && item.evidence.length > 0) {
      lines.push(`- Evidence: ${item.evidence.map(entry => `${quote(entry.source)} ${quote(entry.ref)}`).join(', ')}`)
    }
    if (item.metadata_draft !== undefined) {
      const fields = Object.entries(item.metadata_draft)
        .map(([field, value]) => `${field}=${Array.isArray(value) ? value.join(', ') : String(value)}`)
        .join('; ')
      lines.push(`- Metadata draft: ${sanitizeInline(fields)} — an \`accept\` also writes these page fields into \`manual.yaml\`.`)
    }
    if (item.gate !== undefined) lines.push(`- Gate: ${sanitizeInline(item.gate)}`)
    if (item.matched_by !== undefined) lines.push(`- Matched by: ${quote(item.matched_by)}`)
    if (item.preservation !== undefined) lines.push(`- Preservation: ${renderPreservation(item.preservation)}`)
    lines.push(`- Summary: ${sanitizeInline(item.summary)}`, '')
  }

  if (manualItems.length > 0) {
    lines.push('## Pending upstream additions — manual.yaml', '')
    lines.push('These upstream pages are currently excluded from `manual.yaml`. `accept` removes the exclusion and writes the metadata draft through the shared deterministic applier, then proves the whole manual with a full build. Without a metadata draft, `accept` leaves the item pending; `reject` keeps it excluded and suppresses it; `defer` keeps it excluded and re-proposes it next round.')
    lines.push('')
    for (const item of manualItems) {
      lines.push(`### ${quote(item.id)} · ${quote(item.page)} · ${quote(item.kind)}`)
      if (item.recommended_action !== undefined) lines.push(`- Recommended action: ${quote(item.recommended_action)}`)
      lines.push(`- Summary: ${sanitizeInline(item.summary)}`)
      if (item.reason !== undefined) lines.push(`- Proposal reason: ${sanitizeInline(item.reason)}`)
      if (item.metadata_draft !== undefined) {
        const fields = Object.entries(item.metadata_draft)
          .map(([field, value]) => `${field}=${Array.isArray(value) ? value.join(', ') : String(value)}`)
          .join('; ')
        lines.push(`- Metadata draft: ${sanitizeInline(fields)}`)
      } else {
        lines.push('- Metadata draft: none — an `accept` stays pending until metadata is supplied.')
      }
      if (item.placement !== undefined) {
        const target = item.placement.group !== snapshot.group
          ? `${item.placement.group} (cross-group — advisory only, not executed)`
          : `${item.placement.group}${item.placement.page ? `/${item.placement.page}` : ''} (${item.placement.mode})`
        lines.push(`- Placement suggestion: ${sanitizeInline(target)}`)
      }
      if (item.evidence && item.evidence.length > 0) {
        lines.push(`- Evidence: ${item.evidence.map(entry => `${quote(entry.source)} ${quote(entry.ref)}`).join(', ')}`)
      }
      if (item.gate !== undefined) lines.push(`- Gate: ${sanitizeInline(item.gate)}`)
      if (item.base_pin !== undefined || item.head_pin !== undefined) {
        lines.push(`- Source range: ${quote(`${(item.base_pin ?? '?').slice(0, 12)}..${(item.head_pin ?? '?').slice(0, 12)}`)}`)
      }
      lines.push('')
    }
  }

  if (advisory.length > 0) {
    lines.push('## Advisory findings — no bytes to remove', '')
    lines.push('These carry no body. `accept` records that you reviewed the finding; `reject` records a suppression so the lane stops proposing it; `defer` leaves it for the next round. `reject` here removes no paragraph.', '')
    for (const entry of advisory) {
      lines.push(`### ${quote(entry.id)} · ${quote(entry.page)} · ${quote(entry.kind)}`)
      if (entry.matched_by !== undefined) lines.push(`- Matched by: ${quote(entry.matched_by)}`)
      lines.push(`- Summary: ${sanitizeInline(entry.summary)}`, '')
    }
  }

  if (snapshot.not_proposed.length > 0) {
    lines.push('## Pages not proposed', '')
    lines.push('These pages were candidates but produced no adjudicable item. They are **not** part of the "unreviewed" arithmetic and no decision applies to them.', '')
    for (const entry of snapshot.not_proposed) {
      const target = entry.target_file ? ` → ${quote(`content/${entry.target_file}`)}` : ''
      const reason = entry.reason ? `: ${sanitizeInline(entry.reason)}` : ''
      lines.push(`- ${quote(entry.page)}${target} — ${quote(entry.status)}${reason}`)
    }
    lines.push('')
  }

  return `${lines.join('\n').replace(/\n+$/, '')}\n`
}

export type AdjudicationOutcomeKind =
  | 'removed'
  | 'accepted'
  | 'deferred'
  | 'reviewed'
  | 'suppressed'
  | 'unchanged'
  | 'pending'
  | 'failed'

export interface AdjudicationOutcome {
  id: string
  page: string
  kind: string
  action: AdjudicationAction
  target_file?: string
  content_file?: string
  channel?: string
  matched_by?: string
  preservation?: PreservationDelta
  outcome: AdjudicationOutcomeKind
  detail?: string
  /** Structured reason for `pending`: absent metadata or an advisory-only cross-group placement. */
  pending_reason?: 'metadata_required' | 'cross_group_placement'
  needs_metadata?: boolean
}

export interface AdjudicationCounts {
  reviewed: number
  removed: number
  deferred: number
  unchanged: number
  failed: number
  pending: number
  /** Report-mode accepts that landed bytes. Kept apart from `removed`, which counts reverts. */
  accepted: number
}

export function countAdjudicationOutcomes(outcomes: readonly AdjudicationOutcome[]): AdjudicationCounts {
  const counts: AdjudicationCounts = { reviewed: outcomes.length, removed: 0, deferred: 0, unchanged: 0, failed: 0, pending: 0, accepted: 0 }
  for (const outcome of outcomes) {
    if (outcome.outcome === 'removed') counts.removed += 1
    else if (outcome.outcome === 'accepted') counts.accepted += 1
    else if (outcome.outcome === 'deferred') counts.deferred += 1
    else if (outcome.outcome === 'failed') counts.failed += 1
    else if (outcome.outcome === 'pending') counts.pending += 1
    else counts.unchanged += 1
  }
  return counts
}

const OUTCOME_LABEL: Record<AdjudicationOutcomeKind, string> = {
  removed: 'bytes removed',
  accepted: 'landed',
  deferred: 'deferred (re-proposed next round)',
  reviewed: 'reviewed, no bytes',
  suppressed: 'suppressed (never proposed again)',
  unchanged: 'unchanged',
  pending: 'pending — needs metadata or an executable placement',
  failed: 'FAILED — left untouched',
}

/**
 * The confirmation (or rejection) comment. Starts with a prefix the workflow gate refuses, so
 * the executor can never interpret its own output as a command.
 */
export function renderAdjudicationConfirmation(input: {
  applied: boolean
  commentId: string
  snapshotPath: string
  proposalsSha256: string
  prHead: string
  newHead?: string
  duplicate?: boolean
  outcomes?: readonly AdjudicationOutcome[]
  counts?: AdjudicationCounts
  problems?: readonly string[]
  notes?: readonly string[]
}): string {
  const lines: string[] = []
  if (!input.applied) {
    lines.push(`${ADJUDICATION_REJECTION_PREFIX}. Nothing was changed.`, '')
    lines.push(`- Comment: \`${sanitizeInline(input.commentId)}\``)
    lines.push(`- Snapshot: \`${sanitizeInline(input.snapshotPath)}\``)
    for (const problem of input.problems ?? []) lines.push(`- ${sanitizeInline(problem)}`)
    lines.push('', 'Copy the current block from the pull request body and post it again as a new comment.', '')
    return lines.join('\n')
  }
  if (input.duplicate) {
    lines.push(`${ADJUDICATION_CONFIRMATION_PREFIX} — this comment was already applied; nothing changed.`, '')
    lines.push(`- Comment: \`${sanitizeInline(input.commentId)}\``)
    lines.push(`- Proposals: \`${input.proposalsSha256}\``)
    lines.push(`- Head: \`${input.prHead}\``)
    return `${lines.join('\n')}\n`
  }
  const counts = input.counts ?? { reviewed: 0, removed: 0, deferred: 0, unchanged: 0, failed: 0, pending: 0, accepted: 0 }
  lines.push(`${ADJUDICATION_CONFIRMATION_PREFIX} (comment \`${sanitizeInline(input.commentId)}\`).`, '')
  lines.push(`- Snapshot: \`${sanitizeInline(input.snapshotPath)}\``)
  lines.push(`- Proposals: \`${input.proposalsSha256}\``)
  lines.push(`- Head: \`${input.prHead}\`${input.newHead ? ` → \`${input.newHead}\`` : ' (unchanged)'}`)
  lines.push(`- reviewed ${counts.reviewed} / removed ${counts.removed} / deferred ${counts.deferred} / unchanged ${counts.unchanged}${counts.accepted > 0 ? ` / landed ${counts.accepted}` : ''}${counts.pending > 0 ? ` / pending ${counts.pending}` : ''}${counts.failed > 0 ? ` / failed ${counts.failed}` : ''}`)
  lines.push('')
  for (const outcome of input.outcomes ?? []) {
    const target = outcome.target_file ? ` · \`content/${sanitizeInline(outcome.content_file ?? outcome.target_file)}\`` : ''
    lines.push(`- \`${sanitizeInline(outcome.id)}\` · \`${sanitizeInline(outcome.page)}\` · \`${sanitizeInline(outcome.kind)}\`${target} — **${sanitizeInline(outcome.action)}**: ${OUTCOME_LABEL[outcome.outcome]}`)
    if (outcome.channel) lines.push(`  - Effective channel: \`${sanitizeInline(outcome.channel)}\``)
    if (outcome.matched_by) lines.push(`  - Matched by: \`${sanitizeInline(outcome.matched_by)}\``)
    if (outcome.pending_reason) lines.push(`  - Pending reason: \`${sanitizeInline(outcome.pending_reason)}\``)
    if (outcome.preservation) lines.push(`  - Preservation: ${renderPreservation(outcome.preservation)}`)
    if (outcome.detail) lines.push(`  - ${sanitizeInline(outcome.detail)}`)
  }
  if ((input.notes ?? []).length > 0) {
    lines.push('')
    for (const note of input.notes ?? []) lines.push(`> ${sanitizeInline(note)}`)
  }
  lines.push('', 'Duplicate deliveries of this comment are ignored; a reply whose proposals or head no longer match is refused wholesale.', '')
  return lines.join('\n')
}

export interface CloudPageRegistration {
  logical: string
  file: string
  channel: DeclarableChannel
}

interface CloudPagesBlock {
  /** Index of the `cloud_pages:` line. */
  header: number
  /** Index one past the last line of the block. */
  end: number
  lines: string[]
}

const NO_CLOUD_PAGES_SECTION = 'manual.yaml has no top-level `cloud_pages:` section, so a new page cannot be registered'

function locateCloudPagesBlock(text: string): { block: CloudPagesBlock } | { error: string } {
  const lines = text.split('\n')
  const header = lines.findIndex(line => /^cloud_pages:\s*$/.test(line))
  if (header < 0) {
    const inline = lines.find(line => /^cloud_pages:\s*\S/.test(line))
    return {
      error: inline === undefined
        ? NO_CLOUD_PAGES_SECTION
        : 'manual.yaml declares `cloud_pages` inline; a surgical registration needs the block form',
    }
  }
  let end = lines.length
  for (let index = header + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (line.trim() === '') continue
    if (!/^\s/.test(line)) { end = index; break }
  }
  return { block: { header, end, lines } }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Insert one `cloud_pages` registration as exact text lines, inside the existing section.
 *
 * Deliberately not a YAML parse-and-reserialize: `manual.yaml` is 3 500+ lines, a round trip
 * would reorder and requote the whole file and turn the review diff unreadable (design rev 7).
 * Every byte outside the inserted lines is preserved; the caller's tests assert that.
 */
export function insertCloudPageRegistration(
  text: string,
  registration: CloudPageRegistration,
): { text: string } | { error: string } {
  const { logical, file, channel } = registration
  if (!isNonEmptyString(logical) || !logical.endsWith('.md') || !isRepositoryPath(logical)) {
    return { error: `page must be a repository-relative .md path: ${JSON.stringify(logical)}` }
  }
  if (!isNonEmptyString(file) || file.includes('/') || !SAFE_CONTENT_FILENAME.test(file)) {
    return { error: `content file must be a bare safe .md filename under content/: ${JSON.stringify(file)}` }
  }
  if (!isDeclarableChannel(channel)) {
    return { error: `channel must be one of ${CLOUD_PAGE_DECLARABLE_CHANNELS.join(', ')}` }
  }
  const located = locateCloudPagesBlock(text)
  if ('error' in located) {
    // A group that has never published a Cloud page has no section yet; rust's first page is
    // exactly that case. Append the block rather than refusing the registration. The inline
    // form stays a hard error: rewriting authored YAML in place would restructure the file.
    if (located.error !== NO_CLOUD_PAGES_SECTION) return located
    const base = text === '' || text.endsWith('\n') ? text : `${text}\n`
    return { text: `${base}cloud_pages:\n  ${logical}:\n    file: ${file}\n    channel: ${channel}\n` }
  }
  const { block } = located
  const entryPattern = new RegExp(`^  ${escapeRegExp(logical)}:\\s*$`)
  for (let index = block.header + 1; index < block.end; index += 1) {
    if (entryPattern.test(block.lines[index] ?? '')) {
      return { error: `manual.yaml already registers ${logical} under cloud_pages` }
    }
  }
  const insertion = [`  ${logical}:`, `    file: ${file}`, `    channel: ${channel}`]
  const lines = block.lines
  // Insert after the last entry line, before any blank separator lines that precede the next
  // top-level key: the registration reads as part of the map, and every byte outside the inserted
  // three lines (including those blank lines and a trailing newline) survives unchanged.
  let insertionAt = block.end
  while (insertionAt > block.header + 1 && (lines[insertionAt - 1] ?? '').trim() === '') insertionAt -= 1
  const merged = [...lines.slice(0, insertionAt), ...insertion, ...lines.slice(insertionAt)]
  return { text: merged.join('\n') }
}

/**
 * Remove one `cloud_pages` registration byte-exactly: the key line, its indented fields, and
 * nothing else. Used when a new page the executor itself registered is rejected afterwards.
 */
export function removeCloudPageRegistration(
  text: string,
  logical: string,
): { text: string; removed: boolean } | { error: string } {
  if (!isNonEmptyString(logical)) return { error: 'logical page is required' }
  const located = locateCloudPagesBlock(text)
  if ('error' in located) {
    // Nothing to remove from a group that never had a section. The inline form still fails:
    // it is authored YAML this executor will not restructure.
    return located.error === NO_CLOUD_PAGES_SECTION ? { text, removed: false } : { error: located.error }
  }
  const { block } = located
  const entryPattern = new RegExp(`^  ${escapeRegExp(logical)}:\\s*$`)
  const start = block.lines.slice(block.header + 1, block.end).findIndex(line => entryPattern.test(line))
  if (start < 0) return { text, removed: false }
  const absoluteStart = block.header + 1 + start
  let absoluteEnd = absoluteStart + 1
  while (absoluteEnd < block.end && /^\s{4,}\S/.test(block.lines[absoluteEnd] ?? '')) absoluteEnd += 1
  const merged = [...block.lines.slice(0, absoluteStart), ...block.lines.slice(absoluteEnd)]
  // A section whose last entry was just removed must not survive empty: `cloud_pages:` with no
  // entries parses as null and makes the manual invalid. Dropping the header restores the
  // appended form byte-exactly, including a lane-created first registration. The section runs
  // until the next top-level key (a non-blank, non-indented line), so an entry that follows the
  // removed one keeps the header.
  let sectionEnd = block.header + 1
  while (sectionEnd < merged.length) {
    const line = merged[sectionEnd] ?? ''
    if (line.trim() !== '' && !/^\s/.test(line)) break
    sectionEnd += 1
  }
  const hasEntry = merged.slice(block.header + 1, sectionEnd).some(line => (line ?? '').trim() !== '')
  if (!hasEntry) merged.splice(block.header, 1)
  return { text: merged.join('\n'), removed: true }
}