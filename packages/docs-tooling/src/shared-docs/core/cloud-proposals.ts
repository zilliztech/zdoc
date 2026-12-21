import type { ManualConfig } from './types'
import { isRepositoryPath } from './yaml'
import {
  upstreamContributionPolicyErrors,
  type CloudUpstreamContributionCapability,
} from './cloud-capabilities'

/**
 * Closed set of cloud-content proposal kinds (design 12 §2).
 *
 * Two kinds carry a body and share one validation path:
 * - `update_transform_fragment` targets a `transforms` content file that the build injects into
 *   an upstream page (the shared-page lane).
 * - `update_cloud_page` replaces the whole body of a `cloud_pages` page, whether it already
 *   exists or is being created — `new_page` distinguishes those two cases.
 * They are separate kinds because the target is different: a transform fragment never becomes a
 * published page, while a cloud page's content file *is* the page. Order is the renderer's
 * deterministic kind rank; new kinds go last so existing PR bodies keep their order.
 */
export const CLOUD_PROPOSAL_KINDS = [
  'update_transform_fragment',
  'propose_upstream_marker',
  'add_milvus_value',
  'update_metadata',
  'flag_cloud_incompatibility',
  'update_cloud_page',
] as const

/** Kinds whose item carries `target_file` + `proposed_content`. Exported because the
 * adjudication contract (CA-WP7) must recognise a body item without re-declaring the list. */
export const CLOUD_PROPOSAL_BODY_KINDS: readonly CloudProposalKind[] = ['update_transform_fragment', 'update_cloud_page']
const BODY_PROPOSAL_KINDS = CLOUD_PROPOSAL_BODY_KINDS
const BODY_KIND_LIST = BODY_PROPOSAL_KINDS.join(' or ')
/** Manual `cloud_pages[logical].channel`; absent in the manual means both channels. */
export const CLOUD_PAGE_CHANNELS = ['both', 'current', 'next', 'retire-in-next'] as const
export type CloudPageChannel = (typeof CLOUD_PAGE_CHANNELS)[number]

export type CloudProposalKind = (typeof CLOUD_PROPOSAL_KINDS)[number]

export const CLOUD_PROPOSAL_CONFIDENCES = ['high', 'medium', 'low'] as const
export type CloudProposalConfidence = (typeof CLOUD_PROPOSAL_CONFIDENCES)[number]

export type CloudProposalMode = 'shared-page' | 'cloud-pages'

export interface CloudProposalEvidence {
  source: string
  ref: string
}

export interface UpstreamMarkerTransformDraft {
  operation: 'add' | 'replace' | 'remove'
  position?: 'before' | 'after'
}

export interface UpstreamMarkerRequest {
  repository: string
  file: string
  anchor_heading: string
  proposed_block_id: string
  transform_draft: UpstreamMarkerTransformDraft
}

export interface CloudProposalValidation {
  passed: boolean
  errors: string[]
}

export interface CloudProposalItem {
  id: string
  kind: CloudProposalKind
  page: string
  target_file?: string
  confidence: CloudProposalConfidence
  evidence: CloudProposalEvidence[]
  summary: string
  proposed_content?: string
  upstream_marker_request?: UpstreamMarkerRequest
  /** True when the draft targets a cloud page the manual does not publish yet. Such a wrapper
   * is proposed freely and must be registered by a human before it can merge; the renderer
   * lists them in a separate section so they cannot be adopted by accident. */
  new_page?: boolean
  /** Publication channel of the target cloud page. A new page is always `next`; an existing
   * page reports the channel `manual.yaml` declares, with `both` for an absent declaration. */
  channel?: CloudPageChannel
  validation?: CloudProposalValidation
}

export interface CloudProposalsDocument {
  schema_version: 1
  group: string
  mode: CloudProposalMode
  base_pin: string
  head_pin: string
  model: string
  degraded: boolean
  degraded_reason?: string
  /** Explicit truncation/omission accounting when a cap or the audit artifact cut candidates. */
  truncation?: {
    omittedPages?: number
    auditTruncated?: boolean
    auditOmittedProposals?: number
    auditSkippedFiles?: number
  }
  items: CloudProposalItem[]
}

export interface CloudProposalValidationContext {
  /** Logical page paths relative to source.dir (e.g. "Collections/createCollection.md"). */
  pages: ReadonlySet<string> | readonly string[]
  /** Declared transform content.file names from manual.yaml (e.g. "foo.md" or "content/foo.md"). */
  transformContentFiles: ReadonlySet<string> | readonly string[]
  /** Optional per-page declared transform content.file names. When provided, target_file must belong to item.page. */
  transformContentFilesByPage?:
    | ReadonlyMap<string, ReadonlySet<string> | readonly string[]>
    | Record<string, ReadonlySet<string> | readonly string[]>
  /** Lane-level D2 policy (`capabilities.upstream_contribution`). When present, marker proposals
   * are validated against it: cloud-only content stays disabled and upstream marker requests
   * must target the configured repository only when marker delivery is enabled. */
  upstreamContribution?: CloudUpstreamContributionCapability
}

const TRANSFORM_OPERATIONS: readonly UpstreamMarkerTransformDraft['operation'][] = ['add', 'replace', 'remove']
const TRANSFORM_POSITIONS: readonly NonNullable<UpstreamMarkerTransformDraft['position']>[] = ['before', 'after']

const ITEM_ALLOWED_KEYS = new Set([
  'id',
  'kind',
  'page',
  'target_file',
  'confidence',
  'evidence',
  'summary',
  'proposed_content',
  'upstream_marker_request',
  'new_page',
  'channel',
  'validation',
])
const EVIDENCE_ALLOWED_KEYS = new Set(['source', 'ref'])
const UPSTREAM_MARKER_REQUEST_ALLOWED_KEYS = new Set([
  'repository',
  'file',
  'anchor_heading',
  'proposed_block_id',
  'transform_draft',
])
const TRANSFORM_DRAFT_ALLOWED_KEYS = new Set(['operation', 'position'])
const VALIDATION_ALLOWED_KEYS = new Set(['passed', 'errors'])

const SAFE_CONTENT_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/
const BLOCK_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/
const REPOSITORY_SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

const isRepositorySlug = (value: string): boolean => {
  if (!REPOSITORY_SLUG_PATTERN.test(value)) return false
  const repoName = value.slice(value.indexOf('/') + 1)
  return repoName !== '.' && repoName !== '..'
}

const checkUnknownKeys = (
  obj: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  prefix: string,
  errors: string[],
): void => {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      errors.push(`unknown field ${prefix ? `${prefix}.${key}` : key}`)
    }
  }
}

const normalizeContentFile = (value: string): string =>
  value.startsWith('content/') ? value.slice('content/'.length) : value

const toSet = (values: ReadonlySet<string> | readonly string[]): ReadonlySet<string> =>
  values instanceof Set ? values : new Set(values)

const normalizeTransformFilesByPage = (
  input: CloudProposalValidationContext['transformContentFilesByPage'],
): Map<string, Set<string>> | undefined => {
  if (!input) return undefined
  const entries = input instanceof Map ? [...input.entries()] : Object.entries(input)
  const map = new Map<string, Set<string>>()
  for (const [page, files] of entries) {
    map.set(page, new Set([...toSet(files)].map(normalizeContentFile)))
  }
  return map
}

/** Collect all declared transform content.file names from a parsed manual.yaml config. */
export function collectTransformContentFiles(manualConfig: Pick<ManualConfig, 'transforms'>): Set<string> {
  const files = new Set<string>()
  for (const rules of Object.values(manualConfig.transforms ?? {})) {
    for (const rule of rules) {
      if (rule.content?.file) files.add(normalizeContentFile(rule.content.file))
    }
  }
  return files
}

/** Collect declared transform content.file names per logical page from a parsed manual.yaml config. */
export function collectTransformContentFilesByPage(
  manualConfig: Pick<ManualConfig, 'transforms'>,
): Map<string, Set<string>> {
  const byPage = new Map<string, Set<string>>()
  for (const [page, rules] of Object.entries(manualConfig.transforms ?? {})) {
    const files = new Set<string>()
    for (const rule of rules) {
      if (rule.content?.file) files.add(normalizeContentFile(rule.content.file))
    }
    if (files.size > 0) byPage.set(page, files)
  }
  return byPage
}

/** Validate a single cloud-content proposal item against the closed schema and manual context. */
export function validateCloudProposalItem(
  item: unknown,
  context: CloudProposalValidationContext,
): CloudProposalValidation {
  const errors: string[] = []
  if (!isPlainObject(item)) {
    return { passed: false, errors: ['item must be a JSON object'] }
  }

  checkUnknownKeys(item, ITEM_ALLOWED_KEYS, '', errors)

  if (!isNonEmptyString(item.id)) {
    errors.push('id must be a nonempty string')
  }

  const kind = item.kind
  const kindValid = typeof kind === 'string' && CLOUD_PROPOSAL_KINDS.includes(kind as CloudProposalKind)
  if (!kindValid) {
    errors.push(`kind must be one of ${CLOUD_PROPOSAL_KINDS.join(', ')}`)
  }

  if (typeof item.confidence !== 'string' || !CLOUD_PROPOSAL_CONFIDENCES.includes(item.confidence as CloudProposalConfidence)) {
    errors.push(`confidence must be one of ${CLOUD_PROPOSAL_CONFIDENCES.join(', ')}`)
  }

  if (!isNonEmptyString(item.summary)) {
    errors.push('summary must be a nonempty string')
  }

  const allowedPages = toSet(context.pages)
  if (!isNonEmptyString(item.page)) {
    errors.push('page must be a nonempty .md path')
  } else if (item.page !== item.page.trim() || !isRepositoryPath(item.page)) {
    errors.push('page must be a repository-relative path without traversal, backslashes, or leading slash')
  } else if (!item.page.endsWith('.md')) {
    errors.push('page must end with .md')
  } else if (!allowedPages.has(item.page)) {
    errors.push(`page "${item.page}" is not in the manual's logical page set`)
  }

  const bodyKind = typeof kind === 'string' && BODY_PROPOSAL_KINDS.includes(kind as CloudProposalKind)
  const allowedTransformFiles = new Set([...toSet(context.transformContentFiles)].map(normalizeContentFile))
  const perPageTransformFiles = normalizeTransformFilesByPage(context.transformContentFilesByPage)
  if (bodyKind && item.target_file === undefined) {
    errors.push(`target_file is required for ${String(kind)}`)
  }
  if (item.target_file !== undefined) {
    if (!bodyKind) {
      errors.push(`target_file is only allowed on ${BODY_KIND_LIST} items`)
    } else if (!isNonEmptyString(item.target_file)) {
      errors.push('target_file must be a nonempty .md path')
    } else if (item.target_file !== item.target_file.trim() || !isRepositoryPath(item.target_file)) {
      errors.push('target_file must be a repository-relative path without traversal, backslashes, or leading slash')
    } else if (!item.target_file.endsWith('.md')) {
      errors.push('target_file must end with .md')
    } else {
      const normalized = normalizeContentFile(item.target_file)
      if (normalized.includes('/') || !SAFE_CONTENT_FILENAME.test(normalized)) {
        errors.push('target_file must be a bare .md filename under content/')
      } else if (perPageTransformFiles) {
        const pageFiles = typeof item.page === 'string' ? perPageTransformFiles.get(item.page) : undefined
        if (!pageFiles || !pageFiles.has(normalized)) {
          errors.push(`target_file "${item.target_file}" is not declared in manual.yaml transforms for page "${String(item.page)}"`)
        }
      } else if (!allowedTransformFiles.has(normalized)) {
        errors.push(`target_file "${item.target_file}" is not declared in manual.yaml transforms`)
      }
    }
  }

  if (!Array.isArray(item.evidence) || item.evidence.length === 0) {
    errors.push('evidence must be a nonempty array')
  } else {
    item.evidence.forEach((entry, index) => {
      if (!isPlainObject(entry)) {
        errors.push(`evidence[${index}] must be an object`)
        return
      }
      checkUnknownKeys(entry, EVIDENCE_ALLOWED_KEYS, `evidence[${index}]`, errors)
      if (!isNonEmptyString(entry.source)) errors.push(`evidence[${index}].source must be a nonempty string`)
      if (!isNonEmptyString(entry.ref)) errors.push(`evidence[${index}].ref must be a nonempty string`)
    })
  }

  if (item.proposed_content !== undefined) {
    if (!bodyKind) {
      errors.push(`proposed_content is only allowed on ${BODY_KIND_LIST} items`)
    } else if (!isNonEmptyString(item.proposed_content)) {
      errors.push('proposed_content must be a nonempty string when provided')
    }
  }

  if (item.upstream_marker_request !== undefined) {
    if (kind !== 'propose_upstream_marker') {
      errors.push('upstream_marker_request is only allowed on propose_upstream_marker items')
    } else if (!isPlainObject(item.upstream_marker_request)) {
      errors.push('upstream_marker_request must be an object')
    } else {
      const req = item.upstream_marker_request
      checkUnknownKeys(req, UPSTREAM_MARKER_REQUEST_ALLOWED_KEYS, 'upstream_marker_request', errors)
      if (!isNonEmptyString(req.repository)) {
        errors.push('upstream_marker_request.repository must be a nonempty string')
      } else if (!isRepositorySlug(req.repository)) {
        errors.push('upstream_marker_request.repository must be an owner/repo slug')
      }
      if (!isNonEmptyString(req.file)) {
        errors.push('upstream_marker_request.file must be a nonempty .md path')
      } else if (req.file !== req.file.trim() || !isRepositoryPath(req.file) || !req.file.endsWith('.md')) {
        errors.push('upstream_marker_request.file must be a repository-relative .md path without traversal')
      }
      if (!isNonEmptyString(req.anchor_heading)) errors.push('upstream_marker_request.anchor_heading must be a nonempty string')
      if (!isNonEmptyString(req.proposed_block_id)) {
        errors.push('upstream_marker_request.proposed_block_id must be a nonempty string')
      } else if (!BLOCK_ID_PATTERN.test(req.proposed_block_id)) {
        errors.push('upstream_marker_request.proposed_block_id must match /^[a-z0-9][a-z0-9-]*$/')
      }
      if (!isPlainObject(req.transform_draft)) {
        errors.push('upstream_marker_request.transform_draft must be an object')
      } else {
        const draft = req.transform_draft
        checkUnknownKeys(draft, TRANSFORM_DRAFT_ALLOWED_KEYS, 'upstream_marker_request.transform_draft', errors)
        const opValid = typeof draft.operation === 'string'
          && TRANSFORM_OPERATIONS.includes(draft.operation as UpstreamMarkerTransformDraft['operation'])
        if (!opValid) {
          errors.push(`upstream_marker_request.transform_draft.operation must be one of ${TRANSFORM_OPERATIONS.join(', ')}`)
        }
        if (draft.position !== undefined) {
          if (opValid && draft.operation !== 'add') {
            errors.push('upstream_marker_request.transform_draft.position is only allowed when operation is add')
          } else if (typeof draft.position !== 'string'
            || !TRANSFORM_POSITIONS.includes(draft.position as NonNullable<UpstreamMarkerTransformDraft['position']>)) {
            errors.push(`upstream_marker_request.transform_draft.position must be one of ${TRANSFORM_POSITIONS.join(', ')}`)
          }
        }
        if (draft.operation === 'add' && draft.position === undefined) {
          errors.push('upstream_marker_request.transform_draft.position is required when operation is add')
        }
      }
    }
  } else if (kind === 'propose_upstream_marker') {
    errors.push('upstream_marker_request is required for propose_upstream_marker')
  }

  if (kind === 'propose_upstream_marker' && context.upstreamContribution !== undefined) {
    const policy = context.upstreamContribution
    errors.push(...upstreamContributionPolicyErrors(policy))
    const markers = policy.markers ?? {}
    if ((markers.mode ?? 'disabled') === 'disabled') {
      errors.push('propose_upstream_marker is disabled by capabilities.upstream_contribution.markers.mode')
    }
    const target = markers.target_repository
    if (typeof target === 'string' && target.length > 0 && isPlainObject(item.upstream_marker_request)
      && typeof item.upstream_marker_request.repository === 'string'
      && item.upstream_marker_request.repository !== target) {
      errors.push(`upstream_marker_request.repository must equal capabilities.upstream_contribution.markers.target_repository (${target})`)
    }
  }

  if (item.new_page !== undefined && typeof item.new_page !== 'boolean') {
    errors.push('new_page must be a boolean')
  }

  if (item.channel !== undefined
    && (typeof item.channel !== 'string' || !CLOUD_PAGE_CHANNELS.includes(item.channel as CloudPageChannel))) {
    errors.push(`channel must be one of ${CLOUD_PAGE_CHANNELS.join(', ')}`)
  }

  if (item.validation !== undefined) {
    if (!isPlainObject(item.validation)) {
      errors.push('validation must be an object')
    } else {
      checkUnknownKeys(item.validation, VALIDATION_ALLOWED_KEYS, 'validation', errors)
      if (typeof item.validation.passed !== 'boolean') {
        errors.push('validation.passed must be a boolean')
      }
      if (!Array.isArray(item.validation.errors) || !item.validation.errors.every(err => typeof err === 'string')) {
        errors.push('validation.errors must be an array of strings')
      }
    }
  }

  return { passed: errors.length === 0, errors }
}

const compareStrings = (left: string, right: string): number => (left < right ? -1 : left > right ? 1 : 0)

const kindRank = (kind: CloudProposalKind): number => {
  const index = CLOUD_PROPOSAL_KINDS.indexOf(kind)
  return index >= 0 ? index : CLOUD_PROPOSAL_KINDS.length
}

const toSingleLine = (value: string): string =>
  value
    .replace(/(?:\r\n|\r|\n)+/g, ' ')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .trim()

const sanitizeInlineText = (value: string): string =>
  toSingleLine(value).replace(/</g, '&lt;').replace(/>/g, '&gt;')

const inlineCode = (value: string): string => {
  const clean = toSingleLine(value)
  let maxRun = 0
  for (const match of clean.matchAll(/`+/g)) {
    if (match[0].length > maxRun) maxRun = match[0].length
  }
  const fence = '`'.repeat(maxRun + 1)
  const needsPad = clean.startsWith('`')
    || clean.endsWith('`')
    || (clean.length > 0 && (clean.startsWith(' ') || clean.endsWith(' ')))
  return needsPad ? `${fence} ${clean} ${fence}` : `${fence}${clean}${fence}`
}

/** Deterministically render a CloudProposalsDocument into PR-body Markdown (no timestamps,
 * stable item ordering, byte-stable for equal input). */
export function renderCloudProposalsMarkdown(document: CloudProposalsDocument): string {
  const baseShort = toSingleLine(document.base_pin).slice(0, 12)
  const headShort = toSingleLine(document.head_pin).slice(0, 12)
  const lines: string[] = [
    `## Cloud-Content Proposals (${sanitizeInlineText(document.group)})`,
    '',
  ]

  if (document.degraded) {
    const reason = document.degraded_reason ? sanitizeInlineText(document.degraded_reason) : ''
    lines.push(
      `> **Degraded mode**: Cloud-content proposal generation did not complete normally${reason ? ` (${reason})` : ''}. Review changed pages manually.`,
      '',
    )
  }

  lines.push(
    `- Mode: ${inlineCode(document.mode)}`,
    `- Range: ${inlineCode(`${baseShort}..${headShort}`)}`,
    `- Model: ${inlineCode(document.model)}`,
    `- Proposals: ${document.items.length}`,
  )
  if (document.truncation) {
    const parts: string[] = []
    if ((document.truncation.omittedPages ?? 0) > 0) {
      parts.push(`${document.truncation.omittedPages} changed page(s) omitted over the cap`)
    }
    if (document.truncation.auditTruncated) parts.push('the audit artifact was truncated')
    if ((document.truncation.auditOmittedProposals ?? 0) > 0) {
      parts.push(`${document.truncation.auditOmittedProposals} audit proposal(s) omitted`)
    }
    if ((document.truncation.auditSkippedFiles ?? 0) > 0) {
      parts.push(`${document.truncation.auditSkippedFiles} audit source file(s) skipped`)
    }
    if (parts.length > 0) lines.push(`- Truncated: ${parts.join('; ')}.`)
  }

  if (document.items.length === 0) {
    lines.push('', 'No cloud-content proposals.')
    return lines.join('\n') + '\n'
  }

  const sorted = [...document.items].sort((left, right) => {
    const byKind = kindRank(left.kind) - kindRank(right.kind)
    if (byKind !== 0) return byKind
    const byPage = compareStrings(left.page, right.page)
    if (byPage !== 0) return byPage
    const byId = compareStrings(left.id, right.id)
    if (byId !== 0) return byId
    const byTarget = compareStrings(left.target_file ?? '', right.target_file ?? '')
    if (byTarget !== 0) return byTarget
    return compareStrings(left.summary, right.summary)
  })

  for (const item of sorted) {
    lines.push('', `### ${inlineCode(item.id)} · ${inlineCode(item.kind)} · ${inlineCode(item.page)}`)
    lines.push(`- Confidence: ${inlineCode(item.confidence)}`)
    if (item.target_file) lines.push(`- Target file: ${inlineCode(item.target_file)}`)
    lines.push(`- Summary: ${sanitizeInlineText(item.summary)}`)
    lines.push('- Evidence:')
    for (const entry of item.evidence) {
      lines.push(`  - ${inlineCode(entry.source)}: ${inlineCode(entry.ref)}`)
    }
    if (item.upstream_marker_request) {
      const req = item.upstream_marker_request
      const position = req.transform_draft.position ? ` (${sanitizeInlineText(req.transform_draft.position)})` : ''
      lines.push(
        `- Upstream marker request: ${inlineCode(req.repository)} ${inlineCode(req.file)} @ ${inlineCode(req.anchor_heading)} -> ${inlineCode(`doc:block:${toSingleLine(req.proposed_block_id)}`)} (${inlineCode(req.transform_draft.operation)}${position})`,
      )
    }
    if (item.validation && !item.validation.passed) {
      const validationErrors = Array.isArray(item.validation.errors)
        ? item.validation.errors.map(err => sanitizeInlineText(String(err))).filter(Boolean)
        : []
      lines.push(`- Validation: failed${validationErrors.length ? ` (${validationErrors.join('; ')})` : ''}`)
    }
  }

  return lines.join('\n') + '\n'
}
