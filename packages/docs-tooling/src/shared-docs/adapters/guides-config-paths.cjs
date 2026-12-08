'use strict'

const fs = require('node:fs')
const path = require('node:path')

const SHARED_CONFIG_LEGACY_DRIFT = 'SHARED_CONFIG_LEGACY_DRIFT'

const GUIDES_CANONICAL_CONFIG_DIR = Object.freeze({
  en: 'config/guides/en',
  'zh-CN': 'config/guides/zh-CN',
})

const GUIDES_LEGACY_GROUP_DIR = Object.freeze({
  en: 'shared-docs/guides',
  'zh-CN': 'localized-docs/zh-CN/guides',
})

const GUIDES_SHARED_CONFIG_FILES = Object.freeze({
  en: ['Variables.json', 'product-names.yaml'],
  'zh-CN': ['Variables.json'],
})

const GUIDES_SHARED_CONFIG_DIRS = Object.freeze({
  en: ['fragments'],
  'zh-CN': ['fragments'],
})

function assertValidSite(site) {
  if (site !== 'en' && site !== 'zh-CN') {
    throw new Error(`Unsupported guides config site: ${String(site)}`)
  }
}

function lstatIfPresent(targetPath) {
  try {
    return fs.lstatSync(targetPath)
  } catch (error) {
    if (error && error.code === 'ENOENT') return undefined
    throw error
  }
}

function withinPath(parent, target) {
  const rel = path.relative(parent, target)
  return rel === '' || (!rel.startsWith(`..${path.sep}`) && rel !== '..' && !path.isAbsolute(rel))
}

function toDisplayPath(targetPath, repositoryRoot) {
  if (!repositoryRoot) return targetPath.split(path.sep).join('/')
  const rel = path.relative(path.resolve(repositoryRoot), path.resolve(targetPath))
  const outside = rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)
  return (outside ? targetPath : rel).split(path.sep).join('/')
}

function createSharedConfigError(code, message, extra = {}) {
  const error = new Error(message)
  error.code = code
  Object.assign(error, extra)
  return error
}

function isLegacySharedConfigRelPath(site, relPath) {
  assertValidSite(site)
  const legacyDir = GUIDES_LEGACY_GROUP_DIR[site]
  for (const file of GUIDES_SHARED_CONFIG_FILES[site]) {
    if (relPath === `${legacyDir}/${file}`) return true
  }
  for (const dir of GUIDES_SHARED_CONFIG_DIRS[site]) {
    if (relPath === `${legacyDir}/${dir}` || relPath.startsWith(`${legacyDir}/${dir}/`)) return true
  }
  return false
}

function isCanonicalSharedConfigRelPath(site, relPath) {
  assertValidSite(site)
  const canonicalDir = GUIDES_CANONICAL_CONFIG_DIR[site]
  for (const file of GUIDES_SHARED_CONFIG_FILES[site]) {
    if (relPath === `${canonicalDir}/${file}`) return true
  }
  for (const dir of GUIDES_SHARED_CONFIG_DIRS[site]) {
    if (relPath === `${canonicalDir}/${dir}` || relPath.startsWith(`${canonicalDir}/${dir}/`)) return true
  }
  return false
}

function detectGuidesLegacyDriftSync({ site, canonicalDir, legacyDir }) {
  assertValidSite(site)
  const items = [...GUIDES_SHARED_CONFIG_FILES[site], ...GUIDES_SHARED_CONFIG_DIRS[site]]
  const canonicalPresent = []
  const legacyPresent = []
  for (const item of items) {
    if (lstatIfPresent(path.join(canonicalDir, item))) canonicalPresent.push(item)
    if (lstatIfPresent(path.join(legacyDir, item))) legacyPresent.push(item)
  }
  if (canonicalPresent.length > 0 && legacyPresent.length > 0) {
    return {
      drift: true,
      canonicalPresent,
      legacyPresent,
      message: `${SHARED_CONFIG_LEGACY_DRIFT}: Both ${GUIDES_CANONICAL_CONFIG_DIR[site]} (${canonicalPresent.join(', ')}) and legacy ${GUIDES_LEGACY_GROUP_DIR[site]} (${legacyPresent.join(', ')}) exist; remove the legacy copies`,
    }
  }
  return { drift: false, canonicalPresent: [], legacyPresent: [] }
}

function detectGuidesLegacyDriftInTree(site, treePaths) {
  assertValidSite(site)
  const canonicalPaths = []
  const legacyPaths = []
  for (const relPath of treePaths) {
    if (isCanonicalSharedConfigRelPath(site, relPath)) canonicalPaths.push(relPath)
    else if (isLegacySharedConfigRelPath(site, relPath)) legacyPaths.push(relPath)
  }
  if (canonicalPaths.length > 0 && legacyPaths.length > 0) {
    return {
      drift: true,
      canonicalPaths: canonicalPaths.sort(),
      legacyPaths: legacyPaths.sort(),
      message: `${SHARED_CONFIG_LEGACY_DRIFT}: Both ${GUIDES_CANONICAL_CONFIG_DIR[site]} (${canonicalPaths.join(', ')}) and legacy ${GUIDES_LEGACY_GROUP_DIR[site]} (${legacyPaths.join(', ')}) exist in tree`,
    }
  }
  return {
    drift: false,
    canonicalPaths: canonicalPaths.sort(),
    legacyPaths: legacyPaths.sort(),
  }
}

function inferTreeRoot(site, resolvedGroupRoot, resolvedRepoRoot) {
  const legacyRel = GUIDES_LEGACY_GROUP_DIR[site]
  const legacyPlatformSuffix = path.sep + legacyRel.split('/').join(path.sep)
  if (resolvedRepoRoot && resolvedGroupRoot === path.resolve(resolvedRepoRoot, legacyRel)) {
    return resolvedRepoRoot
  }
  if (resolvedGroupRoot.endsWith(legacyPlatformSuffix)) {
    return path.resolve(resolvedGroupRoot, site === 'en' ? '../..' : '../../..')
  }
  return null
}

function isRepositoryCheckout(treeRoot) {
  return Boolean(
    lstatIfPresent(path.join(treeRoot, 'deploy/contracts/path-filters.json'))
    || lstatIfPresent(path.join(treeRoot, 'config/guides')),
  )
}

function resolveGuidesSharedConfigSync({ site, groupRoot, repositoryRoot, sharedConfigRoot }) {
  assertValidSite(site)
  const baseRoot = repositoryRoot ? path.resolve(repositoryRoot) : process.cwd()
  const resolvedRepoRoot = repositoryRoot ? path.resolve(repositoryRoot) : undefined
  const resolvedGroupRoot = groupRoot ? path.resolve(baseRoot, groupRoot) : undefined
  const treeRoot = resolvedGroupRoot
    ? inferTreeRoot(site, resolvedGroupRoot, resolvedRepoRoot)
    : resolvedRepoRoot ?? null

  if (treeRoot !== null) {
    const canonicalDir = path.join(treeRoot, GUIDES_CANONICAL_CONFIG_DIR[site])
    const legacyDir = path.join(treeRoot, GUIDES_LEGACY_GROUP_DIR[site])
    const drift = detectGuidesLegacyDriftSync({ site, canonicalDir, legacyDir })
    if (drift.drift) {
      throw createSharedConfigError(SHARED_CONFIG_LEGACY_DRIFT, drift.message, {
        file: `${GUIDES_LEGACY_GROUP_DIR[site]}/${drift.legacyPresent[0]}`,
        detail: drift,
      })
    }
  }

  if (sharedConfigRoot !== undefined && sharedConfigRoot !== null) {
    const resolvedOverride = path.resolve(baseRoot, sharedConfigRoot)
    const stat = lstatIfPresent(resolvedOverride)
    if (!stat) {
      throw createSharedConfigError(
        'CONFIG_FIELD_MISSING',
        `Shared config directory does not exist: ${toDisplayPath(resolvedOverride, resolvedRepoRoot ?? treeRoot)}`,
        { file: toDisplayPath(resolvedOverride, resolvedRepoRoot ?? treeRoot) },
      )
    }
    if (stat.isSymbolicLink()) {
      throw createSharedConfigError(
        'SYMLINK_FORBIDDEN',
        `Shared config directory must not be a symbolic link: ${toDisplayPath(resolvedOverride, resolvedRepoRoot ?? treeRoot)}`,
        { file: toDisplayPath(resolvedOverride, resolvedRepoRoot ?? treeRoot) },
      )
    }
    if (!stat.isDirectory()) {
      throw createSharedConfigError(
        'CONFIG_FIELD_INVALID',
        `Shared config path must be a directory: ${toDisplayPath(resolvedOverride, resolvedRepoRoot ?? treeRoot)}`,
        { file: toDisplayPath(resolvedOverride, resolvedRepoRoot ?? treeRoot) },
      )
    }
    return {
      site,
      configRoot: resolvedOverride,
      realConfigRoot: fs.realpathSync(resolvedOverride),
      configPath: toDisplayPath(resolvedOverride, resolvedRepoRoot ?? treeRoot),
      mode: 'override',
      treeRoot,
    }
  }

  if (treeRoot !== null) {
    const canonicalDir = path.join(treeRoot, GUIDES_CANONICAL_CONFIG_DIR[site])
    const canonicalStat = lstatIfPresent(canonicalDir)
    if (canonicalStat) {
      const displayPath = toDisplayPath(canonicalDir, resolvedRepoRoot ?? treeRoot)
      if (canonicalStat.isSymbolicLink()) {
        throw createSharedConfigError(
          'SYMLINK_FORBIDDEN',
          `Shared config directory must not be a symbolic link: ${displayPath}`,
          { file: displayPath },
        )
      }
      if (!canonicalStat.isDirectory()) {
        throw createSharedConfigError(
          'CONFIG_FIELD_INVALID',
          `Shared config path must be a directory: ${displayPath}`,
          { file: displayPath },
        )
      }
      return {
        site,
        configRoot: canonicalDir,
        realConfigRoot: fs.realpathSync(canonicalDir),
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
    const canonicalDir = path.join(baseRoot, GUIDES_CANONICAL_CONFIG_DIR[site])
    return {
      site,
      configRoot: canonicalDir,
      realConfigRoot: lstatIfPresent(canonicalDir) ? fs.realpathSync(canonicalDir) : canonicalDir,
      configPath: toDisplayPath(canonicalDir, resolvedRepoRoot),
      mode: 'canonical',
      treeRoot: baseRoot,
    }
  }

  const realGroupRoot = lstatIfPresent(resolvedGroupRoot) ? fs.realpathSync(resolvedGroupRoot) : resolvedGroupRoot
  return {
    site,
    configRoot: resolvedGroupRoot,
    realConfigRoot: realGroupRoot,
    configPath: toDisplayPath(resolvedGroupRoot, resolvedRepoRoot ?? treeRoot),
    mode: 'isolated-fixture',
    treeRoot,
  }
}

function inspectFragmentsTreeSync(configRoot, realConfigRoot) {
  const fragmentsPath = path.join(configRoot, 'fragments')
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
  const baseReal = realConfigRoot || fs.realpathSync(configRoot)
  const fragReal = fs.realpathSync(fragmentsPath)
  if (!withinPath(baseReal, fragReal)) {
    throw createSharedConfigError('PATH_TRAVERSAL', 'fragments/ escapes shared config root', { file: 'fragments' })
  }

  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      const stat = fs.lstatSync(fullPath)
      if (stat.isSymbolicLink()) {
        throw createSharedConfigError('SYMLINK_FORBIDDEN', `Symbolic link is not allowed in fragments/: ${entry.name}`, {
          file: 'fragments',
        })
      }
      const entryReal = fs.realpathSync(fullPath)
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

function resolvePinnedGuidesPathsFromTree({ site, treePaths }) {
  assertValidSite(site)
  const drift = detectGuidesLegacyDriftInTree(site, treePaths)
  if (drift.drift) {
    throw createSharedConfigError(SHARED_CONFIG_LEGACY_DRIFT, drift.message, {
      file: drift.legacyPaths[0],
      detail: drift,
    })
  }
  const useLegacy = drift.canonicalPaths.length === 0 && drift.legacyPaths.length > 0
  const baseDir = useLegacy ? GUIDES_LEGACY_GROUP_DIR[site] : GUIDES_CANONICAL_CONFIG_DIR[site]
  return {
    mode: useLegacy ? 'legacy' : 'canonical',
    baseDir,
    variablesPath: `${baseDir}/Variables.json`,
    ...(site === 'en' ? { productNamesPath: `${baseDir}/product-names.yaml` } : {}),
    fragmentsPrefix: `${baseDir}/fragments/`,
  }
}

module.exports = {
  SHARED_CONFIG_LEGACY_DRIFT,
  GUIDES_CANONICAL_CONFIG_DIR,
  GUIDES_LEGACY_GROUP_DIR,
  GUIDES_SHARED_CONFIG_FILES,
  GUIDES_SHARED_CONFIG_DIRS,
  isLegacySharedConfigRelPath,
  isCanonicalSharedConfigRelPath,
  detectGuidesLegacyDriftSync,
  detectGuidesLegacyDriftInTree,
  resolveGuidesSharedConfigSync,
  inspectFragmentsTreeSync,
  resolvePinnedGuidesPathsFromTree,
}
