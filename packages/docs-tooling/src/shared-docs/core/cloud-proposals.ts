import type { ManualConfig } from './types'
import { isRepositoryPath } from './yaml'

/** Closed set of cloud-content proposal kinds (design 12 §2). */
export const CLOUD_PROPOSAL_KINDS = [
  'update_transform_fragment',
  'propose_upstream_marker',
  'add_milvus_value',
  'update_metadata',
  'flag_cloud_incompatibility',
] as const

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
  validation?: CloudProposalValidation
}

export interface CloudProposalsDocument {
  schema_version: 1
  group: string
  mode: CloudProposalMode | string
  base_pin: string
  head_pin: string
  model: string
  degraded: boolean
  degraded_reason?: string
  items: CloudProposalItem[]
}

export interface CloudProposalValidationContext {
  /** Logical page paths relative to source.dir (e.g. "Collections/createCollection.md"). */
  pages: ReadonlySet<string> | readonly string[]
  /** Declared transform content.file names from manual.yaml (e.g. "foo.md" or "content/foo.md"). */
  transformContentFiles: ReadonlySet<string> | readonly string[]
}

const TRANSFORM_OPERATIONS: readonly UpstreamMarkerTransformDraft['operation'][] = ['add', 'replace', 'remove']
const TRANSFORM_POSITIONS: readonly NonNullable<UpstreamMarkerTransformDraft['position']>[] = ['before', 'after']

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

const normalizeContentFile = (value: string): string =>
  value.startsWith('content/') ? value.slice('content/'.length) : value

const toSet = (values: ReadonlySet<string> | readonly string[]): ReadonlySet<string> =>
  values instanceof Set ? values : new Set(values)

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

/** Validate a single cloud-content proposal item against the closed schema and manual context. */
export function validateCloudProposalItem(
  item: unknown,
  context: CloudProposalValidationContext,
): CloudProposalValidation {
  const errors: string[] = []
  if (!isPlainObject(item)) {
    return { passed: false, errors: ['item must be a JSON object'] }
  }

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
  } else if (!isRepositoryPath(item.page)) {
    errors.push('page must be a repository-relative path without traversal, backslashes, or leading slash')
  } else if (!item.page.endsWith('.md')) {
    errors.push('page must end with .md')
  } else if (!allowedPages.has(item.page)) {
    errors.push(`page "${item.page}" is not in the manual's logical page set`)
  }

  const allowedTransformFiles = new Set([...toSet(context.transformContentFiles)].map(normalizeContentFile))
  if (kind === 'update_transform_fragment' && item.target_file === undefined) {
    errors.push('target_file is required for update_transform_fragment')
  }
  if (item.target_file !== undefined) {
    if (!isNonEmptyString(item.target_file)) {
      errors.push('target_file must be a nonempty .md path')
    } else if (!isRepositoryPath(item.target_file)) {
      errors.push('target_file must be a repository-relative path without traversal, backslashes, or leading slash')
    } else if (!item.target_file.endsWith('.md')) {
      errors.push('target_file must end with .md')
    } else if (kind === 'update_transform_fragment' && !allowedTransformFiles.has(normalizeContentFile(item.target_file))) {
      errors.push(`target_file "${item.target_file}" is not declared in manual.yaml transforms`)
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
      if (!isNonEmptyString(entry.source)) errors.push(`evidence[${index}].source must be a nonempty string`)
      if (!isNonEmptyString(entry.ref)) errors.push(`evidence[${index}].ref must be a nonempty string`)
    })
  }

  if (item.proposed_content !== undefined) {
    if (kind !== 'update_transform_fragment') {
      errors.push('proposed_content is only allowed on update_transform_fragment items')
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
      if (!isNonEmptyString(req.repository)) errors.push('upstream_marker_request.repository must be a nonempty string')
      if (!isNonEmptyString(req.file)) {
        errors.push('upstream_marker_request.file must be a nonempty .md path')
      } else if (!isRepositoryPath(req.file) || !req.file.endsWith('.md')) {
        errors.push('upstream_marker_request.file must be a repository-relative .md path without traversal')
      }
      if (!isNonEmptyString(req.anchor_heading)) errors.push('upstream_marker_request.anchor_heading must be a nonempty string')
      if (!isNonEmptyString(req.proposed_block_id)) errors.push('upstream_marker_request.proposed_block_id must be a nonempty string')
      if (!isPlainObject(req.transform_draft)) {
        errors.push('upstream_marker_request.transform_draft must be an object')
      } else {
        const draft = req.transform_draft
        if (typeof draft.operation !== 'string' || !TRANSFORM_OPERATIONS.includes(draft.operation as UpstreamMarkerTransformDraft['operation'])) {
          errors.push(`upstream_marker_request.transform_draft.operation must be one of ${TRANSFORM_OPERATIONS.join(', ')}`)
        }
        if (draft.position !== undefined && (typeof draft.position !== 'string'
          || !TRANSFORM_POSITIONS.includes(draft.position as NonNullable<UpstreamMarkerTransformDraft['position']>))) {
          errors.push(`upstream_marker_request.transform_draft.position must be one of ${TRANSFORM_POSITIONS.join(', ')}`)
        }
        if (draft.operation === 'add' && draft.position === undefined) {
          errors.push('upstream_marker_request.transform_draft.position is required when operation is add')
        }
      }
    }
  } else if (kind === 'propose_upstream_marker') {
    errors.push('upstream_marker_request is required for propose_upstream_marker')
  }

  return { passed: errors.length === 0, errors }
}

const compareStrings = (left: string, right: string): number => (left < right ? -1 : left > right ? 1 : 0)

const kindRank = (kind: CloudProposalKind): number => {
  const index = CLOUD_PROPOSAL_KINDS.indexOf(kind)
  return index >= 0 ? index : CLOUD_PROPOSAL_KINDS.length
}

/** Deterministically render a CloudProposalsDocument into PR-body Markdown (no timestamps,
 * stable item ordering, byte-stable for equal input). */
export function renderCloudProposalsMarkdown(document: CloudProposalsDocument): string {
  const baseShort = document.base_pin.slice(0, 12)
  const headShort = document.head_pin.slice(0, 12)
  const lines: string[] = [
    `## Cloud-Content Proposals (${document.group})`,
    '',
  ]

  if (document.degraded) {
    const reason = document.degraded_reason?.trim()
    lines.push(
      `> **Degraded mode**: Cloud-content proposal generation did not complete normally${reason ? ` (${reason})` : ''}. Review changed pages manually.`,
      '',
    )
  }

  lines.push(
    `- Mode: \`${document.mode}\``,
    `- Range: \`${baseShort}..${headShort}\``,
    `- Model: \`${document.model}\``,
    `- Proposals: ${document.items.length}`,
  )

  if (document.items.length === 0) {
    lines.push('', 'No cloud-content proposals.')
    return lines.join('\n') + '\n'
  }

  const sorted = [...document.items].sort((left, right) => {
    const byKind = kindRank(left.kind) - kindRank(right.kind)
    if (byKind !== 0) return byKind
    const byPage = compareStrings(left.page, right.page)
    if (byPage !== 0) return byPage
    return compareStrings(left.id, right.id)
  })

  for (const item of sorted) {
    lines.push('', `### \`${item.id}\` · \`${item.kind}\` · \`${item.page}\``)
    lines.push(`- Confidence: \`${item.confidence}\``)
    if (item.target_file) lines.push(`- Target file: \`${item.target_file}\``)
    lines.push(`- Summary: ${item.summary}`)
    lines.push('- Evidence:')
    for (const entry of item.evidence) {
      lines.push(`  - \`${entry.source}\`: \`${entry.ref}\``)
    }
    if (item.upstream_marker_request) {
      const req = item.upstream_marker_request
      const position = req.transform_draft.position ? ` (${req.transform_draft.position})` : ''
      lines.push(
        `- Upstream marker request: \`${req.repository}\` \`${req.file}\` @ \`${req.anchor_heading}\` -> \`doc:block:${req.proposed_block_id}\` (\`${req.transform_draft.operation}\`${position})`,
      )
    }
    if (item.validation && !item.validation.passed) {
      lines.push(`- Validation: failed (${item.validation.errors.join('; ')})`)
    }
  }

  return lines.join('\n') + '\n'
}
