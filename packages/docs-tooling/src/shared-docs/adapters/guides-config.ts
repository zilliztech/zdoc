import { lstatSync, readdirSync, realpathSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { Channel, SharedDocsError } from '../core/types'
import {
  GUIDES_CANONICAL_CONFIG_DIR,
  GUIDES_LEGACY_GROUP_DIR,
  GUIDES_SHARED_CONFIG_DIRS,
  GUIDES_SHARED_CONFIG_FILES,
  SHARED_CONFIG_LEGACY_DRIFT,
  detectGuidesLegacyDriftInTree,
  isCanonicalSharedConfigRelPath,
  isLegacySharedConfigRelPath,
  resolvePinnedGuidesPathsFromTree,
  type GuidesConfigSite,
  type PinnedGuidesPaths,
} from '../core/guides-config'

export type { GuidesConfigSite, PinnedGuidesPaths }
export {
  GUIDES_CANONICAL_CONFIG_DIR,
  GUIDES_LEGACY_GROUP_DIR,
  SHARED_CONFIG_LEGACY_DRIFT,
  detectGuidesLegacyDriftInTree,
  isCanonicalSharedConfigRelPath,
  isLegacySharedConfigRelPath,
  resolvePinnedGuidesPathsFromTree,
}

export interface ResolvedGuidesSharedConfig {
  site: GuidesConfigSite
  configRoot: string
  realConfigRoot: string
  configPath: string
  mode: 'override' | 'canonical' | 'isolated-fixture'
  treeRoot: string | null
}

function lstatIfPresent(targetPath: string) {
  try {
    return lstatSync(targetPath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }
}

function withinPath(parent: string, target: string): boolean {
  const rel = relative(parent, target)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

function toDisplayPath(targetPath: string, repositoryRoot?: string | null): string {
  if (!repositoryRoot) return targetPath.split(sep).join('/')
  const rel = relative(resolve(repositoryRoot), resolve(targetPath))
  const outside = rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)
  return (outside ? targetPath : rel).split(sep).join('/')
}

function createSharedConfigError(code: string, message: string, extra: Record<string, unknown> = {}) {
  return Object.assign(new Error(message), { code, ...extra })
}

export function detectGuidesLegacyDriftSync(input: {
  site: GuidesConfigSite
  canonicalDir: string
  legacyDir: string
}) {
  const items = [...GUIDES_SHARED_CONFIG_FILES[input.site], ...GUIDES_SHARED_CONFIG_DIRS[input.site]]
  const canonicalPresent: string[] = []
  const legacyPresent: string[] = []
  for (const item of items) {
    if (lstatIfPresent(join(input.canonicalDir, item))) canonicalPresent.push(item)
    if (lstatIfPresent(join(input.legacyDir, item))) legacyPresent.push(item)
  }
  if (canonicalPresent.length > 0 && legacyPresent.length > 0) {
    return {
      drift: true,
      canonicalPresent,
      legacyPresent,
      message: `${SHARED_CONFIG_LEGACY_DRIFT}: Both ${GUIDES_CANONICAL_CONFIG_DIR[input.site]} (${canonicalPresent.join(', ')}) and legacy ${GUIDES_LEGACY_GROUP_DIR[input.site]} (${legacyPresent.join(', ')}) exist; remove the legacy copies`,
    }
  }
  return { drift: false, canonicalPresent: [] as string[], legacyPresent: [] as string[] }
}

function inferTreeRoot(site: GuidesConfigSite, resolvedGroupRoot: string, resolvedRepoRoot?: string): string | null {
  const legacyRel = GUIDES_LEGACY_GROUP_DIR[site]
  const legacyPlatformSuffix = sep + legacyRel.split('/').join(sep)
  if (resolvedRepoRoot && resolvedGroupRoot === resolve(resolvedRepoRoot, legacyRel)) {
    return resolvedRepoRoot
  }
  if (resolvedGroupRoot.endsWith(legacyPlatformSuffix)) {
    return resolve(resolvedGroupRoot, site === 'en' ? '../..' : '../../..')
  }
  return null
}

function isRepositoryCheckout(treeRoot: string): boolean {
  return Boolean(
    lstatIfPresent(join(treeRoot, 'deploy/contracts/path-filters.json'))
    || lstatIfPresent(join(treeRoot, 'config/guides')),
  )
}

export function resolveGuidesSharedConfig(input: {
  site: GuidesConfigSite
  groupRoot?: string
  repositoryRoot?: string
  sharedConfigRoot?: string
}): ResolvedGuidesSharedConfig {
  const { site, groupRoot, repositoryRoot, sharedConfigRoot } = input
  const baseRoot = repositoryRoot ? resolve(repositoryRoot) : process.cwd()
  const resolvedRepoRoot = repositoryRoot ? resolve(repositoryRoot) : undefined
  const resolvedGroupRoot = groupRoot ? resolve(baseRoot, groupRoot) : undefined
  const treeRoot = resolvedGroupRoot
    ? inferTreeRoot(site, resolvedGroupRoot, resolvedRepoRoot)
    : resolvedRepoRoot ?? null

  if (treeRoot !== null) {
    const canonicalDir = join(treeRoot, GUIDES_CANONICAL_CONFIG_DIR[site])
    const legacyDir = join(treeRoot, GUIDES_LEGACY_GROUP_DIR[site])
    const drift = detectGuidesLegacyDriftSync({ site, canonicalDir, legacyDir })
    if (drift.drift) {
      throw createSharedConfigError(SHARED_CONFIG_LEGACY_DRIFT, drift.message!, {
        file: `${GUIDES_LEGACY_GROUP_DIR[site]}/${drift.legacyPresent[0]}`,
        detail: drift,
      })
    }
  }

  if (sharedConfigRoot !== undefined) {
    const resolvedOverride = resolve(baseRoot, sharedConfigRoot)
    const stat = lstatIfPresent(resolvedOverride)
    const displayPath = toDisplayPath(resolvedOverride, resolvedRepoRoot ?? treeRoot)
    if (!stat) {
      throw createSharedConfigError('CONFIG_FIELD_MISSING', `Shared config directory does not exist: ${displayPath}`, { file: displayPath })
    }
    if (stat.isSymbolicLink()) {
      throw createSharedConfigError('SYMLINK_FORBIDDEN', `Shared config directory must not be a symbolic link: ${displayPath}`, { file: displayPath })
    }
    if (!stat.isDirectory()) {
      throw createSharedConfigError('CONFIG_FIELD_INVALID', `Shared config path must be a directory: ${displayPath}`, { file: displayPath })
    }
    return {
      site,
      configRoot: resolvedOverride,
      realConfigRoot: realpathSync(resolvedOverride),
      configPath: displayPath,
      mode: 'override',
      treeRoot,
    }
  }

  if (treeRoot !== null) {
    const canonicalDir = join(treeRoot, GUIDES_CANONICAL_CONFIG_DIR[site])
    const canonicalStat = lstatIfPresent(canonicalDir)
    if (canonicalStat) {
      const displayPath = toDisplayPath(canonicalDir, resolvedRepoRoot ?? treeRoot)
      if (canonicalStat.isSymbolicLink()) {
        throw createSharedConfigError('SYMLINK_FORBIDDEN', `Shared config directory must not be a symbolic link: ${displayPath}`, { file: displayPath })
      }
      if (!canonicalStat.isDirectory()) {
        throw createSharedConfigError('CONFIG_FIELD_INVALID', `Shared config path must be a directory: ${displayPath}`, { file: displayPath })
      }
      return {
        site,
        configRoot: canonicalDir,
        realConfigRoot: realpathSync(canonicalDir),
        configPath: displayPath,
        mode: 'canonical',
        treeRoot,
      }
    }

    if (isRepositoryCheckout(treeRoot)) {
      const displayPath = toDisplayPath(canonicalDir, resolvedRepoRoot ?? treeRoot)
      return {
        site,
        configRoot: canonicalDir,
        realConfigRoot: canonicalDir,
        configPath: displayPath,
        mode: 'canonical',
        treeRoot,
      }
    }
  }

  if (!resolvedGroupRoot) {
    const canonicalDir = join(baseRoot, GUIDES_CANONICAL_CONFIG_DIR[site])
    return {
      site,
      configRoot: canonicalDir,
      realConfigRoot: lstatIfPresent(canonicalDir) ? realpathSync(canonicalDir) : canonicalDir,
      configPath: toDisplayPath(canonicalDir, resolvedRepoRoot),
      mode: 'canonical',
      treeRoot: baseRoot,
    }
  }

  const realGroupRoot = lstatIfPresent(resolvedGroupRoot) ? realpathSync(resolvedGroupRoot) : resolvedGroupRoot
  return {
    site,
    configRoot: resolvedGroupRoot,
    realConfigRoot: realGroupRoot,
    configPath: toDisplayPath(resolvedGroupRoot, resolvedRepoRoot ?? treeRoot),
    mode: 'isolated-fixture',
    treeRoot,
  }
}

export function resolveGuidesSharedConfigSafe(input: {
  site: GuidesConfigSite
  groupRoot?: string
  repositoryRoot?: string
  sharedConfigRoot?: string
  channel?: Channel | 'both'
}): ResolvedGuidesSharedConfig | { errors: SharedDocsError[] } {
  try {
    return resolveGuidesSharedConfig(input)
  } catch (error) {
    const err = error as Error & { code?: string; file?: string; detail?: unknown }
    if (err.code) {
      return {
        errors: [{
          code: err.code,
          message: err.message,
          ...(err.file ? { file: err.file } : {}),
          line: 1,
          ...(input.channel ? { channel: input.channel } : {}),
          ...(err.detail !== undefined ? { detail: err.detail } : {}),
        }],
      }
    }
    throw error
  }
}

export function inspectFragmentsTree(configRoot: string, realConfigRoot?: string):
  | { exists: false }
  | { exists: true; fragmentsPath: string; realConfigRoot: string } {
  const fragmentsPath = join(configRoot, 'fragments')
  const fragStat = lstatIfPresent(fragmentsPath)
  if (!fragStat) {
    return { exists: false }
  }
  if (fragStat.isSymbolicLink()) {
    throw createSharedConfigError('SYMLINK_FORBIDDEN', 'fragments/ must not be a symbolic link', { file: 'fragments' })
  }
  if (!fragStat.isDirectory()) {
    throw createSharedConfigError('CONFIG_FIELD_INVALID', 'fragments must be a directory when present', { file: 'fragments' })
  }
  const baseReal = realConfigRoot || realpathSync(configRoot)
  const fragReal = realpathSync(fragmentsPath)
  if (!withinPath(baseReal, fragReal)) {
    throw createSharedConfigError('PATH_TRAVERSAL', 'fragments/ escapes shared config root', { file: 'fragments' })
  }

  function walk(dir: string) {
    const entries = readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = join(dir, entry.name)
      const stat = lstatSync(fullPath)
      if (stat.isSymbolicLink()) {
        throw createSharedConfigError('SYMLINK_FORBIDDEN', `Symbolic link is not allowed in fragments/: ${entry.name}`, {
          file: 'fragments',
        })
      }
      const entryReal = realpathSync(fullPath)
      if (!withinPath(fragReal, entryReal)) {
        throw createSharedConfigError('PATH_TRAVERSAL', `Path escapes fragments/: ${entry.name}`, {
          file: 'fragments',
        })
      }
      if (stat.isDirectory()) {
        walk(fullPath)
      } else if (!stat.isFile()) {
        throw createSharedConfigError('CONFIG_FIELD_INVALID', `fragments/ entry must be a regular file or directory: ${entry.name}`, {
          file: 'fragments',
        })
      }
    }
  }

  walk(fragReal)
  return { exists: true, fragmentsPath: fragReal, realConfigRoot: baseReal }
}
