import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  buildTocGuidesControlPlaneFromBlobs,
  resolveGuidesControlPlaneSource,
  tocBaseAppToken,
  tocRecordId,
  tocTableId,
  type LoadedTocGuidesControlPlane,
} from '../../toc/adapters/control-plane-blobs'
import type { GuidesControlPlaneSource, TocActiveSharedState } from '../../toc/core/control-plane'
import { guidesSnapshotPath } from './guides-snapshot'

export type { GuidesControlPlaneSource, LoadedTocGuidesControlPlane }
export { tocBaseAppToken, tocRecordId, tocTableId }

export const GUIDES_TOC_DIR = 'toc/en/guides'
// Keep temporary exports and their disk reservations aligned with the pinned reader.
export const GUIDES_TOC_EXPORT_ROOTS = [GUIDES_TOC_DIR, 'cloud-docs/guides/pages', 'releases/features'] as const
export const GUIDES_TOC_INDEX_PATH = `${GUIDES_TOC_DIR}/index.yaml`
export const GUIDES_SHARED_ACTIVE_PATH = 'generated/en/manifests/shared-pages/guides/active.json'

const SHA40_RE = /^[0-9a-f]{40}$/u

function sanitizedGitEnv(): NodeJS.ProcessEnv {
  const base = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.startsWith('GIT_') && key !== 'VDC_JENKINS_PREVIEW_API_TOKEN',
    ),
  )
  return {
    ...base,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_ALLOW_PROTOCOL: '',
    GIT_NO_LAZY_FETCH: '1',
    GIT_TERMINAL_PROMPT: '0',
    GIT_OPTIONAL_LOCKS: '0',
  }
}

function gitBlobExists(repository: string, commit: string, relativePath: string): boolean {
  if (!SHA40_RE.test(commit)) return false
  try {
    execFileSync('git', ['--no-replace-objects', '-C', repository, 'cat-file', '-e', `${commit}:${relativePath}`], {
      stdio: 'ignore',
      env: sanitizedGitEnv(),
    })
    return true
  } catch {
    return false
  }
}

export interface DetectGuidesControlPlaneSourceOptions {
  readonly source?: string
  readonly repositoryRoot?: string
  readonly devRoot?: string
  readonly masterRepository?: string
  readonly masterCommit?: string
  readonly devRepository?: string
  readonly devCommit?: string
  readonly hasDevSnapshot?: boolean
  readonly hasMasterTocIndex?: boolean
  readonly env?: NodeJS.ProcessEnv
}

/**
 * Determine the Guides control-plane source with strict backwards-compatible precedence:
 * 1. Explicit `source` option (`'git-toc' | 'feishu-snapshot' | 'git' | 'feishu'`) wins.
 * 2. `GUIDES_TOC_SOURCE` environment variable (`'git' | 'feishu'`) wins over filesystem probing.
 * 3. When neither is set: keep `'feishu-snapshot'` whenever `guides-uat-last-success.json` exists
 *    on `dev`; only select `'git-toc'` when `guides-uat-last-success.json` is absent on `dev` AND
 *    `toc/en/guides/index.yaml` exists on `master`.
 */
export function detectGuidesControlPlaneSource(
  options: DetectGuidesControlPlaneSourceOptions = {},
): GuidesControlPlaneSource {
  const {
    source,
    repositoryRoot,
    devRoot,
    masterRepository,
    masterCommit,
    devRepository,
    devCommit,
    hasDevSnapshot,
    hasMasterTocIndex,
    env = process.env,
  } = options

  if (source !== undefined && source !== '') {
    return resolveGuidesControlPlaneSource({ source, env })
  }
  const envRaw = env?.GUIDES_TOC_SOURCE
  if (envRaw !== undefined && String(envRaw).trim() !== '') {
    return resolveGuidesControlPlaneSource({ env })
  }

  const devHasSnapshot = hasDevSnapshot !== undefined
    ? hasDevSnapshot
    : devRepository && devCommit
      ? gitBlobExists(devRepository, devCommit, guidesSnapshotPath)
      : devRoot
        ? existsSync(join(devRoot, guidesSnapshotPath))
        : false

  if (devHasSnapshot) {
    return 'feishu-snapshot'
  }

  const masterHasToc = hasMasterTocIndex !== undefined
    ? hasMasterTocIndex
    : masterRepository && masterCommit
      ? gitBlobExists(masterRepository, masterCommit, GUIDES_TOC_INDEX_PATH)
      : repositoryRoot
        ? existsSync(join(repositoryRoot, GUIDES_TOC_INDEX_PATH))
        : false

  return masterHasToc ? 'git-toc' : 'feishu-snapshot'
}

export interface TocBlobStoreLike {
  inventory(commit: string, root: string): Promise<readonly { path: string; oid: string; mode: '100644' | '100755' }[]>
  readVerifiedBlobs(ids: readonly string[]): Promise<Map<string, Buffer>>
  optionalFile(commit: string, path: string): Promise<{ oid: string; bytes: Buffer } | null>
}

export interface LoadTocGuidesControlPlaneFromStoreOptions {
  readonly store: TocBlobStoreLike
  readonly masterCommit: string
  readonly devStore?: TocBlobStoreLike
  readonly devCommit?: string
  readonly checkOrphans?: boolean
}

function parseActiveSharedStateJson(bytes: Buffer): TocActiveSharedState {
  const parsed = JSON.parse(bytes.toString('utf8')) as TocActiveSharedState
  if (!parsed || parsed.schema_version !== 1 || !Array.isArray(parsed.pages)) {
    throw new Error('Invalid baseline active shared state schema')
  }
  return parsed
}

/**
 * Load the English Guides Git TOC control plane directly from a verified `BatchGitStore`
 * so every Git object read is hash-checked and recorded in store evidence.
 * Kept free of `markdown-it` / workspace-local transitive dependencies so isolated
 * esbuild contract bundles (`batch-report.mjs`) compile with `preserveSymlinks: true`.
 */
export async function loadTocGuidesControlPlaneFromStore(
  options: LoadTocGuidesControlPlaneFromStoreOptions,
): Promise<LoadedTocGuidesControlPlane> {
  const { store, masterCommit, devStore = store, devCommit, checkOrphans = false } = options
  const [tocEntries, sharedEntries, cloudEntries, featureEntries, activeEntry] = await Promise.all([
    store.inventory(masterCommit, GUIDES_TOC_DIR),
    store.inventory(masterCommit, 'shared-docs/guides/pages'),
    store.inventory(masterCommit, 'cloud-docs/guides/pages'),
    store.inventory(masterCommit, 'releases/features'),
    devCommit ? devStore.optionalFile(devCommit, GUIDES_SHARED_ACTIVE_PATH) : Promise.resolve(null),
  ])

  const tocYamlEntries = tocEntries.filter(entry => {
    const rel = entry.path.slice(`${GUIDES_TOC_DIR}/`.length)
    return !rel.includes('/') && /\.ya?ml$/i.test(rel)
  })
  const sharedPageEntries = sharedEntries.filter(entry => {
    const parts = entry.path.slice('shared-docs/guides/pages/'.length).split('/')
    return parts.length === 2 && parts[1] === 'page.yaml'
  })
  const cloudPageEntries = cloudEntries.filter(entry => {
    const parts = entry.path.slice('cloud-docs/guides/pages/'.length).split('/')
    return parts.length === 2 && (parts[1] === 'page.yaml' || parts[1] === 'source.md')
  })

  const oids = [
    ...tocYamlEntries.map(e => e.oid),
    ...sharedPageEntries.map(e => e.oid),
    ...cloudPageEntries.map(e => e.oid),
    ...featureEntries.map(e => e.oid),
  ]
  const blobs = await store.readVerifiedBlobs(oids)

  const featureFiles = new Map<string, string>()
  for (const entry of featureEntries) {
    const bytes = blobs.get(entry.oid)
    if (!bytes) throw new Error(`Missing verified feature blob: ${entry.path}`)
    featureFiles.set(entry.path, bytes.toString('utf8'))
  }

  const tocYamlBlobs = new Map<string, Buffer>()
  for (const entry of tocYamlEntries) {
    const rel = entry.path.slice(`${GUIDES_TOC_DIR}/`.length)
    const bytes = blobs.get(entry.oid)
    if (bytes) tocYamlBlobs.set(rel, bytes)
  }

  const sharedPageFiles = new Map<string, { pageYaml: string }>()
  for (const entry of sharedPageEntries) {
    const pageId = entry.path.slice('shared-docs/guides/pages/'.length).split('/')[0]
    const bytes = blobs.get(entry.oid)
    if (bytes) sharedPageFiles.set(pageId, { pageYaml: bytes.toString('utf8') })
  }

  const cloudYamlById = new Map<string, string>()
  const cloudSourceById = new Map<string, string>()
  for (const entry of cloudPageEntries) {
    const [pageId, fileName] = entry.path.slice('cloud-docs/guides/pages/'.length).split('/')
    const bytes = blobs.get(entry.oid)
    if (!bytes) continue
    if (fileName === 'page.yaml') cloudYamlById.set(pageId, bytes.toString('utf8'))
    else if (fileName === 'source.md') cloudSourceById.set(pageId, bytes.toString('utf8'))
  }
  const cloudPageFiles = new Map<string, { pageYaml: string; sourceMd?: string }>()
  for (const [pageId, pageYaml] of cloudYamlById) {
    const sourceMd = cloudSourceById.get(pageId)
    cloudPageFiles.set(pageId, { pageYaml, ...(sourceMd !== undefined ? { sourceMd } : {}) })
  }

  const baselineActive = activeEntry ? parseActiveSharedStateJson(activeEntry.bytes) : null
  return buildTocGuidesControlPlaneFromBlobs({
    site: 'en',
    tocYamlBlobs,
    featureFiles,
    sharedPageFiles,
    cloudPageFiles,
    baselineActive,
    checkOrphans,
  })
}
