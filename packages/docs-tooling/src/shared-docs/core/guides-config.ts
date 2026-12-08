export type GuidesConfigSite = 'en' | 'zh-CN'

export interface PinnedGuidesPaths {
  mode: 'canonical' | 'legacy'
  baseDir: string
  variablesPath: string
  productNamesPath?: string
  fragmentsPrefix: string
}

export const SHARED_CONFIG_LEGACY_DRIFT = 'SHARED_CONFIG_LEGACY_DRIFT'

export const GUIDES_CANONICAL_CONFIG_DIR: Readonly<Record<GuidesConfigSite, string>> = {
  en: 'config/guides/en',
  'zh-CN': 'config/guides/zh-CN',
}

export const GUIDES_LEGACY_GROUP_DIR: Readonly<Record<GuidesConfigSite, string>> = {
  en: 'shared-docs/guides',
  'zh-CN': 'localized-docs/zh-CN/guides',
}

export const GUIDES_SHARED_CONFIG_FILES: Readonly<Record<GuidesConfigSite, readonly string[]>> = {
  en: ['Variables.json', 'product-names.yaml'],
  'zh-CN': ['Variables.json'],
}

export const GUIDES_SHARED_CONFIG_DIRS: Readonly<Record<GuidesConfigSite, readonly string[]>> = {
  en: ['fragments'],
  'zh-CN': ['fragments'],
}

export function isLegacySharedConfigRelPath(site: GuidesConfigSite, relPath: string): boolean {
  const legacyDir = GUIDES_LEGACY_GROUP_DIR[site]
  for (const file of GUIDES_SHARED_CONFIG_FILES[site]) {
    if (relPath === `${legacyDir}/${file}`) return true
  }
  for (const dir of GUIDES_SHARED_CONFIG_DIRS[site]) {
    if (relPath === `${legacyDir}/${dir}` || relPath.startsWith(`${legacyDir}/${dir}/`)) return true
  }
  return false
}

export function isCanonicalSharedConfigRelPath(site: GuidesConfigSite, relPath: string): boolean {
  const canonicalDir = GUIDES_CANONICAL_CONFIG_DIR[site]
  for (const file of GUIDES_SHARED_CONFIG_FILES[site]) {
    if (relPath === `${canonicalDir}/${file}`) return true
  }
  for (const dir of GUIDES_SHARED_CONFIG_DIRS[site]) {
    if (relPath === `${canonicalDir}/${dir}` || relPath.startsWith(`${canonicalDir}/${dir}/`)) return true
  }
  return false
}

export function detectGuidesLegacyDriftInTree(site: GuidesConfigSite, treePaths: Iterable<string>): {
  drift: boolean
  canonicalPaths: string[]
  legacyPaths: string[]
  message?: string
} {
  const canonicalPaths: string[] = []
  const legacyPaths: string[] = []
  for (const relPath of treePaths) {
    if (isCanonicalSharedConfigRelPath(site, relPath)) canonicalPaths.push(relPath)
    else if (isLegacySharedConfigRelPath(site, relPath)) legacyPaths.push(relPath)
  }
  canonicalPaths.sort()
  legacyPaths.sort()
  if (canonicalPaths.length > 0 && legacyPaths.length > 0) {
    return {
      drift: true,
      canonicalPaths,
      legacyPaths,
      message: `${SHARED_CONFIG_LEGACY_DRIFT}: Both ${GUIDES_CANONICAL_CONFIG_DIR[site]} (${canonicalPaths.join(', ')}) and legacy ${GUIDES_LEGACY_GROUP_DIR[site]} (${legacyPaths.join(', ')}) exist in tree`,
    }
  }
  return { drift: false, canonicalPaths, legacyPaths }
}

export function resolvePinnedGuidesPathsFromTree(site: GuidesConfigSite, treePaths: Iterable<string>): PinnedGuidesPaths {
  const drift = detectGuidesLegacyDriftInTree(site, treePaths)
  if (drift.drift) {
    throw Object.assign(new Error(drift.message), {
      code: SHARED_CONFIG_LEGACY_DRIFT,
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
