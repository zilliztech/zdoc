/** Pure recovery preflight diagnostics for rebuilding a shared page from pinned Git inputs. */
import type { SharedReceipt } from './source-state'

export const RECOVER_INPUT_MISSING = 'RECOVER_INPUT_MISSING' as const

export type RecoveryMissingKind =
  | 'upstream-commit'
  | 'upstream-source'
  | 'config'
  | 'dev-commit'
  | 'dev-file'
  | 'image'

export interface RecoveryMissingInput {
  kind: RecoveryMissingKind
  page: string
  path: string
  commit?: string
  channel?: 'current' | 'next'
  source?: string
  sha256?: string
  reason: string
}

export interface RecoveryAvailability {
  zdocCommitPresent: boolean
  devCommitPresent: boolean
  upstreamCommitsPresent: { current: boolean; next: boolean }
  presentZdocPaths: ReadonlySet<string>
  presentDevPaths: ReadonlySet<string>
  presentUpstreamPaths: { current: ReadonlySet<string>; next: ReadonlySet<string> }
  missingImages: readonly { source: string; sha256: string; object: string; reason?: string }[]
}

export interface RecoverInputMissingError extends Error {
  code: typeof RECOVER_INPUT_MISSING
  detail: readonly RecoveryMissingInput[]
}

const REQUIRED_OVERLAY_LOCAL = [
  'source.yaml',
  'links.yaml',
  'presentation/cloud-sdk-tabs.yaml',
] as const

const REQUIRED_SHARED_CONFIG = [
  'Variables.json',
  'product-names.yaml',
] as const

export function requiredRecoveryConfigPaths(
  page: string,
  overlayRoot = 'shared-docs/guides',
  sharedConfigRoot?: string,
): string[] {
  const configRoot = sharedConfigRoot ?? (overlayRoot === 'shared-docs/guides' ? 'config/guides/en' : overlayRoot)
  return [
    ...REQUIRED_OVERLAY_LOCAL.map(file => `${overlayRoot}/${file}`),
    ...REQUIRED_SHARED_CONFIG.map(file => `${configRoot}/${file}`),
    `${overlayRoot}/pages/${page}/page.yaml`,
    `${overlayRoot}/pages/${page}/lock.yaml`,
  ]
}

function inferRecoverySharedConfigRoot(
  receipt: SharedReceipt,
  overlayRoot: string,
  explicit?: string,
): string {
  if (explicit) return explicit
  if (overlayRoot !== 'shared-docs/guides') return overlayRoot
  const receiptPaths = receipt.inputs.zdoc.files.map(file => file.path)
  const hasCanonical = receiptPaths.some(path => path.startsWith('config/guides/en/'))
  const hasLegacy = receiptPaths.some(
    path => path === 'shared-docs/guides/Variables.json'
      || path === 'shared-docs/guides/product-names.yaml'
      || path.startsWith('shared-docs/guides/fragments/'),
  )
  return hasLegacy && !hasCanonical ? 'shared-docs/guides' : 'config/guides/en'
}

export function auditRecoveryInputs(
  receipt: SharedReceipt,
  availability: RecoveryAvailability,
  options: { overlayRoot?: string; sharedConfigRoot?: string } = {},
): RecoveryMissingInput[] {
  const overlayRoot = options.overlayRoot ?? 'shared-docs/guides'
  const sharedConfigRoot = inferRecoverySharedConfigRoot(receipt, overlayRoot, options.sharedConfigRoot)
  const page = receipt.page
  const missing: RecoveryMissingInput[] = []

  if (!availability.zdocCommitPresent) {
    missing.push({
      kind: 'config',
      page,
      path: overlayRoot,
      commit: receipt.inputs.zdoc.commit,
      reason: `Pinned zdoc commit is missing: ${receipt.inputs.zdoc.commit}`,
    })
  } else {
    const requiredZdoc = new Set([
      ...requiredRecoveryConfigPaths(page, overlayRoot, sharedConfigRoot),
      ...receipt.inputs.zdoc.files.map(file => file.path),
    ])
    for (const filePath of [...requiredZdoc].sort((a, b) => a.localeCompare(b))) {
      if (!availability.presentZdocPaths.has(filePath)) {
        missing.push({
          kind: 'config',
          page,
          path: filePath,
          commit: receipt.inputs.zdoc.commit,
          reason: `Pinned zdoc configuration or Cloud content file is missing at ${receipt.inputs.zdoc.commit}: ${filePath}`,
        })
      }
    }
  }

  if (!availability.devCommitPresent) {
    missing.push({
      kind: 'dev-commit',
      page,
      path: 'dev',
      commit: receipt.inputs.dev.commit,
      reason: `Pinned dev baseline commit is missing: ${receipt.inputs.dev.commit}`,
    })
  } else {
    for (const file of [...receipt.inputs.dev.files].sort((a, b) => a.path.localeCompare(b.path))) {
      if (!availability.presentDevPaths.has(file.path)) {
        missing.push({
          kind: 'dev-file',
          page,
          path: file.path,
          commit: receipt.inputs.dev.commit,
          reason: `Pinned dev baseline file is missing at ${receipt.inputs.dev.commit}: ${file.path}`,
        })
      }
    }
  }

  for (const channel of ['current', 'next'] as const) {
    const commit = receipt.inputs.milvus_docs[channel]
    if (!availability.upstreamCommitsPresent[channel]) {
      missing.push({
        kind: 'upstream-commit',
        page,
        path: receipt.inputs.milvus_docs.repository,
        commit,
        channel,
        reason: `Pinned upstream ${channel} commit is missing: ${commit}`,
      })
      continue
    }
    const present = availability.presentUpstreamPaths[channel]
    for (const file of [...receipt.inputs.milvus_docs.files].sort((a, b) => a.path.localeCompare(b.path))) {
      if (file[channel] === null) continue
      if (!present.has(file.path)) {
        missing.push({
          kind: 'upstream-source',
          page,
          path: file.path,
          commit,
          channel,
          reason: `Pinned upstream ${channel} source or asset is missing at ${commit}: ${file.path}`,
        })
      }
    }
  }

  const orderedImages = [...availability.missingImages].sort((a, b) =>
    a.source.localeCompare(b.source) || a.object.localeCompare(b.object),
  )
  for (const image of orderedImages) {
    missing.push({
      kind: 'image',
      page,
      path: image.object,
      source: image.source,
      sha256: image.sha256,
      reason: image.reason || `Accepted image asset is missing: ${image.object}`,
    })
  }

  return missing
}

export function createRecoverInputMissingError(
  page: string,
  missing: readonly RecoveryMissingInput[],
): RecoverInputMissingError {
  const summary = missing
    .map(item => `${item.kind}:${item.path}${item.commit ? `@${item.commit.slice(0, 12)}` : ''}`)
    .join('; ')
  const error = new Error(`[${RECOVER_INPUT_MISSING}] ${page}: ${summary}`) as RecoverInputMissingError
  error.code = RECOVER_INPUT_MISSING
  error.detail = missing
  return error
}
