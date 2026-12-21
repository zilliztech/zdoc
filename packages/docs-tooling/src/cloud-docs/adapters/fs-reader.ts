import { loadFeatureCatalog } from '../../features/adapters/catalog.ts'
import { existsSync } from 'node:fs'
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { DOC_HEADING_TAGS } from '../../../../docs-ui/src/shared/utils/docHeadingTags.ts'
import { resolveGuidesSharedConfigSafe } from '../../shared-docs/adapters/guides-config.ts'
import { parseCloudPageConfig, parseCloudProductNames, parseCloudVariables, validateCloudPageId } from '../core/config.ts'
import { findForbiddenImageFiles } from '../core/images.ts'
import type { ProductNameRules } from '../../shared-docs/core/product-names/types.ts'
import type {
  CloudCompiledManualOutput,
  CloudDocsError,
  CloudPageConfig,
  CloudPageReceipt,
  Variables,
} from '../core/types.ts'
import { cloudError } from '../core/types.ts'

export const DEFAULT_CLOUD_BETA_VALUES: readonly string[] = DOC_HEADING_TAGS.filter(tag => tag !== 'BYOC')

export interface ReadCloudPageEntry {
  pageId: string
  pageDir: string
  pageYamlText: string
  config?: CloudPageConfig
  sourceMdText?: string
}

export interface ReadCloudGroupResult {
  features?: ReturnType<typeof loadFeatureCatalog>
  root: string
  realRoot: string
  sharedConfigRoot: string
  sharedConfigPath: string
  hasFragmentsDir: boolean
  variablesJsonText: string
  variables: Variables
  productNamesYamlText?: string
  productNames?: ProductNameRules
  tabsRulesYamlText?: string
  pages: ReadCloudPageEntry[]
  errors: CloudDocsError[]
}

export function cloudCompileConfig(group: ReadCloudGroupResult) {
  return {
    features: group.features,
    variablesJsonText: group.variablesJsonText,
    productNamesYamlText: group.productNamesYamlText,
    productNamesRules: group.productNames,
    tabsRulesYamlText: group.tabsRulesYamlText,
    betaValues: DEFAULT_CLOUD_BETA_VALUES,
  }
}

export const withinPath = (parent: string, target: string): boolean => {
  const child = relative(parent, target)
  return child === '' || (!child.startsWith(`..${sep}`) && child !== '..' && !isAbsolute(child))
}

export const pathsOverlap = (a: string, b: string): boolean => withinPath(a, b) || withinPath(b, a)

async function assertNoSymlinkedComponents(targetPath: string, label: string): Promise<'exists' | 'absent'> {
  const resolved = resolve(targetPath)
  const ancestors: string[] = []
  for (let current = resolved; ; current = dirname(current)) {
    ancestors.push(current)
    if (dirname(current) === current) break
  }
  let absent = false
  for (const current of ancestors.reverse()) {
    try {
      const stats = await lstat(current)
      if (stats.isSymbolicLink()) {
        throw new Error(`${label} must not use symlinks: ${current}`)
      }
      if (absent) {
        throw new Error(`Unexpected state under absent ancestor: ${current}`)
      }
      if (current !== resolved && !stats.isDirectory()) {
        throw new Error(`${label} ancestor must be a directory: ${current}`)
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      absent = true
    }
  }
  return absent ? 'absent' : 'exists'
}

export async function validateOutputDirectoryState(outPath: string): Promise<'absent' | 'empty'> {
  const state = await assertNoSymlinkedComponents(outPath, 'Output path')
  if (state === 'absent') return 'absent'
  const stats = await lstat(outPath)
  if (!stats.isDirectory()) {
    throw new Error(`Output path must be a directory: ${outPath}`)
  }
  const entries = await readdir(outPath)
  if (entries.length > 0) {
    throw new Error(`Output directory must be empty or absent: ${outPath}`)
  }
  return 'empty'
}

async function assertSafeFragmentsTree(fragmentsDir: string, realBase: string): Promise<void> {
  const visit = async (dir: string): Promise<void> => {
    const dirReal = await realpath(dir)
    if (!withinPath(realBase, dirReal)) {
      throw new Error(`fragments directory escapes shared config root: ${dir}`)
    }
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = join(dir, entry.name)
      const stat = await lstat(fullPath)
      if (stat.isSymbolicLink()) {
        throw new Error(`Symbolic link is forbidden inside fragments/: ${fullPath}`)
      }
      if (stat.isDirectory()) {
        await visit(fullPath)
      } else if (!stat.isFile()) {
        throw new Error(`fragments/ entries must be regular files or directories: ${fullPath}`)
      }
    }
  }
  await visit(fragmentsDir)
}

async function readRegularFileIfPresent(
  filePath: string,
  realBaseDir: string,
): Promise<{ exists: true; text: string } | { exists: false }> {
  try {
    const stat = await lstat(filePath)
    if (stat.isSymbolicLink()) {
      throw new Error(`Symbolic link is forbidden: ${filePath}`)
    }
    if (!stat.isFile()) {
      throw new Error(`Expected regular file: ${filePath}`)
    }
    const resolved = await realpath(filePath)
    if (dirname(resolved) !== realBaseDir) {
      throw new Error(`File resolves outside expected directory: ${filePath}`)
    }
    return { exists: true, text: await readFile(resolved, 'utf8') }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { exists: false }
    }
    throw error
  }
}

async function collectRelativeFiles(dir: string, realBase: string, prefix = ''): Promise<string[]> {
  const results: string[] = []
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    const fullPath = join(dir, entry.name)
    const stat = await lstat(fullPath)
    if (stat.isSymbolicLink()) {
      throw new Error(`Symbolic link is forbidden: ${rel}`)
    }
    const resolved = await realpath(fullPath)
    if (!withinPath(realBase, resolved)) {
      throw new Error(`Path escapes directory root: ${rel}`)
    }
    if (stat.isDirectory()) {
      results.push(...(await collectRelativeFiles(fullPath, realBase, rel)))
    } else if (stat.isFile()) {
      results.push(rel)
    }
  }
  return results.sort()
}

const CLOUD_DOCS_GUIDES_SUFFIX = `${sep}cloud-docs${sep}guides`

export function inferCloudRepositoryRoot(root: string, explicitRepositoryRoot?: string): string | undefined {
  const resolvedRoot = resolve(root)
  const resolvedExplicit = explicitRepositoryRoot ? resolve(explicitRepositoryRoot) : undefined
  if (resolvedRoot.endsWith(CLOUD_DOCS_GUIDES_SUFFIX)) {
    const inferred = resolve(resolvedRoot, '../..')
    if (!resolvedExplicit || !withinPath(resolvedExplicit, resolvedRoot)) {
      return inferred
    }
    return resolvedExplicit
  }
  return resolvedExplicit
}

export async function readCloudGroup(options: {
  root: string
  pages?: readonly string[]
  repositoryRoot?: string
  sharedConfigRoot?: string
  betaValues?: readonly string[]
}): Promise<ReadCloudGroupResult> {
  const resolvedRoot = resolve(options.root)
  const errors: CloudDocsError[] = []
  const betaValues = options.betaValues ?? DEFAULT_CLOUD_BETA_VALUES

  let rootStat
  try {
    rootStat = await lstat(resolvedRoot)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`Cloud docs root does not exist: ${resolvedRoot}`)
    }
    throw error
  }
  if (rootStat.isSymbolicLink()) {
    throw new Error(`Cloud docs root must not be a symbolic link: ${resolvedRoot}`)
  }
  if (!rootStat.isDirectory()) {
    throw new Error(`Cloud docs root must be a directory: ${resolvedRoot}`)
  }
  const realRoot = await realpath(resolvedRoot)

  // Scan the cloud-docs root tree for forbidden binary image files when checking the whole group.
  if (!options.pages?.length) {
    try {
      const allFiles = await collectRelativeFiles(realRoot, realRoot)
      errors.push(...findForbiddenImageFiles(allFiles))
    } catch (error) {
      errors.push(
        cloudError('SYMLINK_FORBIDDEN', error instanceof Error ? error.message : String(error), { file: '.' }, 1),
      )
    }
  }

  const effectiveRepositoryRoot = inferCloudRepositoryRoot(resolvedRoot, options.repositoryRoot)
  let resolvedConfig = resolveGuidesSharedConfigSafe({
    site: 'en',
    groupRoot: resolvedRoot,
    repositoryRoot: effectiveRepositoryRoot,
    sharedConfigRoot: options.sharedConfigRoot,
  })

  if (
    options.sharedConfigRoot === undefined &&
    !('errors' in resolvedConfig) &&
    resolvedConfig.mode === 'isolated-fixture'
  ) {
    const isCloudGuidesTree =
      resolvedRoot.endsWith(CLOUD_DOCS_GUIDES_SUFFIX) || realRoot.endsWith(CLOUD_DOCS_GUIDES_SUFFIX)
    const isExplicitRepoTree =
      effectiveRepositoryRoot !== undefined &&
      withinPath(effectiveRepositoryRoot, resolvedRoot) &&
      !existsSync(join(realRoot, 'Variables.json'))
    const treeRoot = isCloudGuidesTree
      ? resolve(resolvedRoot.endsWith(CLOUD_DOCS_GUIDES_SUFFIX) ? resolvedRoot : realRoot, '../..')
      : isExplicitRepoTree
        ? effectiveRepositoryRoot
        : undefined

    if (treeRoot) {
      const canonicalConfigDir = join(treeRoot, 'config/guides/en')
      if (existsSync(canonicalConfigDir) || !existsSync(join(realRoot, 'Variables.json'))) {
        resolvedConfig = resolveGuidesSharedConfigSafe({
          site: 'en',
          groupRoot: join(treeRoot, 'shared-docs/guides'),
          repositoryRoot: treeRoot,
        })
      }
    }
  }

  let sharedConfigRoot = realRoot
  let sharedConfigPath = 'Variables.json'
  let sharedConfigResolved = false
  let variablesFileLabel = 'Variables.json'
  let productNamesFileLabel = 'product-names.yaml'
  let fragmentsFileLabel = 'fragments'

  if ('errors' in resolvedConfig) {
    for (const err of resolvedConfig.errors) {
      errors.push(cloudError(err.code, err.message, { ...(err.file ? { file: err.file } : {}) }, err.line ?? 1))
    }
  } else {
    sharedConfigRoot = resolvedConfig.realConfigRoot
    sharedConfigPath = resolvedConfig.configPath
    // Isolated fixture fallback: if no explicit sharedConfigRoot was passed and the resolved
    // canonical config dir lacks Variables.json while root itself contains Variables.json, use root.
    if (
      options.sharedConfigRoot === undefined &&
      !existsSync(join(sharedConfigRoot, 'Variables.json')) &&
      existsSync(join(realRoot, 'Variables.json'))
    ) {
      sharedConfigRoot = realRoot
      sharedConfigPath = '.'
      variablesFileLabel = 'Variables.json'
      productNamesFileLabel = 'product-names.yaml'
      fragmentsFileLabel = 'fragments'
    } else if (resolvedConfig.mode !== 'isolated-fixture') {
      variablesFileLabel = `${resolvedConfig.configPath}/Variables.json`
      productNamesFileLabel = `${resolvedConfig.configPath}/product-names.yaml`
      fragmentsFileLabel = `${resolvedConfig.configPath}/fragments`
    }
    sharedConfigResolved = true
  }

  let variablesJsonText = ''
  let variables: Variables = {}
  if (sharedConfigResolved) {
    const varsFile = await readRegularFileIfPresent(join(sharedConfigRoot, 'Variables.json'), sharedConfigRoot)
    if (!varsFile.exists) {
      errors.push(
        cloudError('CONFIG_FIELD_MISSING', `Required file not found: ${variablesFileLabel}`, {
          file: variablesFileLabel,
        }, 1),
      )
    } else {
      variablesJsonText = varsFile.text
      const parsedVars = parseCloudVariables(variablesJsonText, { file: variablesFileLabel })
      if ('errors' in parsedVars) {
        errors.push(...parsedVars.errors)
      } else {
        variables = parsedVars.variables
      }
    }
  }

  let productNamesYamlText: string | undefined
  let productNames: ProductNameRules | undefined
  if (sharedConfigResolved) {
    const namesFile = await readRegularFileIfPresent(join(sharedConfigRoot, 'product-names.yaml'), sharedConfigRoot)
    if (namesFile.exists) {
      productNamesYamlText = namesFile.text
      const parsedNames = parseCloudProductNames(productNamesYamlText, { file: productNamesFileLabel })
      if ('errors' in parsedNames) {
        errors.push(...parsedNames.errors)
      } else {
        productNames = parsedNames.rules
      }
    }
  }

  let hasFragmentsDir = false
  if (sharedConfigResolved) {
    const fragmentsPath = join(sharedConfigRoot, 'fragments')
    try {
      const fragStat = await lstat(fragmentsPath)
      if (fragStat.isSymbolicLink()) {
        errors.push(
          cloudError('SYMLINK_FORBIDDEN', 'fragments/ must not be a symbolic link', { file: fragmentsFileLabel }, 1),
        )
      } else if (!fragStat.isDirectory()) {
        errors.push(
          cloudError('CONFIG_FIELD_INVALID', 'fragments must be a directory when present', { file: fragmentsFileLabel }, 1),
        )
      } else {
        await assertSafeFragmentsTree(fragmentsPath, sharedConfigRoot)
        hasFragmentsDir = true
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        errors.push(
          cloudError(
            'SYMLINK_FORBIDDEN',
            error instanceof Error ? error.message : String(error),
            { file: fragmentsFileLabel },
            1,
          ),
        )
      }
    }
  }

  let tabsRulesYamlText: string | undefined
  if (options.repositoryRoot) {
    const tabsPath = join(resolve(options.repositoryRoot), 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml')
    if (existsSync(tabsPath)) {
      const stat = await lstat(tabsPath)
      if (!stat.isSymbolicLink() && stat.isFile()) {
        tabsRulesYamlText = await readFile(tabsPath, 'utf8')
      }
    }
  }

  // pages/ (required)
  const pagesDir = join(realRoot, 'pages')
  let pageIdsToInspect: string[] = []
  let pagesDirReal: string | undefined
  try {
    const pagesStat = await lstat(pagesDir)
    if (pagesStat.isSymbolicLink()) {
      errors.push(cloudError('SYMLINK_FORBIDDEN', 'pages/ must not be a symbolic link', { file: 'pages' }, 1))
    } else if (!pagesStat.isDirectory()) {
      errors.push(cloudError('CONFIG_FIELD_INVALID', 'pages must be a directory', { file: 'pages' }, 1))
    } else {
      pagesDirReal = await realpath(pagesDir)
      if (!withinPath(realRoot, pagesDirReal)) {
        errors.push(cloudError('PATH_TRAVERSAL', 'pages/ escapes cloud-docs root', { file: 'pages' }, 1))
      } else if (options.pages?.length) {
        for (const pageId of options.pages) {
          const idCheck = validateCloudPageId(pageId, { file: 'pages', page: pageId })
          if ('errors' in idCheck) errors.push(...idCheck.errors)
          else if (!pageIdsToInspect.includes(pageId)) pageIdsToInspect.push(pageId)
        }
      } else {
        const dirEntries = await readdir(pagesDirReal, { withFileTypes: true })
        pageIdsToInspect = dirEntries.map(entry => entry.name).sort((a, b) => a.localeCompare(b, 'en'))
      }
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      errors.push(cloudError('CONFIG_FIELD_MISSING', 'Required pages directory not found', { file: 'pages' }, 1))
    } else {
      throw error
    }
  }

  const pages: ReadCloudPageEntry[] = []
  if (pagesDirReal) {
    for (const pageId of pageIdsToInspect) {
      const idCheck = validateCloudPageId(pageId, { file: `pages/${pageId}`, page: pageId })
      if ('errors' in idCheck) {
        errors.push(...idCheck.errors)
        continue
      }

      const candidateDir = join(pagesDirReal, pageId)
      let pageStat
      try {
        pageStat = await lstat(candidateDir)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
          errors.push(
            cloudError('CONFIG_FIELD_MISSING', `Page directory not found: pages/${pageId}`, {
              file: `pages/${pageId}`,
              page: pageId,
            }, 1),
          )
          continue
        }
        throw error
      }

      if (pageStat.isSymbolicLink()) {
        errors.push(
          cloudError('SYMLINK_FORBIDDEN', `Page directory must not be a symbolic link: pages/${pageId}`, {
            file: `pages/${pageId}`,
            page: pageId,
          }, 1),
        )
        continue
      }
      if (!pageStat.isDirectory()) {
        errors.push(
          cloudError('CONFIG_FIELD_INVALID', `Expected directory under pages/: ${pageId}`, {
            file: `pages/${pageId}`,
            page: pageId,
          }, 1),
        )
        continue
      }

      const pageRealDir = await realpath(candidateDir)
      if (!withinPath(pagesDirReal, pageRealDir) || dirname(pageRealDir) !== pagesDirReal) {
        errors.push(
          cloudError('PATH_TRAVERSAL', `Page directory escapes pages/: ${pageId}`, {
            file: `pages/${pageId}`,
            page: pageId,
          }, 1),
        )
        continue
      }

      // When --page is passed, also check the selected page directory for forbidden image files.
      if (options.pages?.length) {
        try {
          const pageFiles = await collectRelativeFiles(pageRealDir, pageRealDir, `pages/${pageId}`)
          errors.push(...findForbiddenImageFiles(pageFiles, { page: pageId }))
        } catch (error) {
          errors.push(
            cloudError('SYMLINK_FORBIDDEN', error instanceof Error ? error.message : String(error), {
              file: `pages/${pageId}`,
              page: pageId,
            }, 1),
          )
          continue
        }
      }

      let pageYamlFile
      let sourceMdFile
      try {
        ;[pageYamlFile, sourceMdFile] = await Promise.all([
          readRegularFileIfPresent(join(pageRealDir, 'page.yaml'), pageRealDir),
          readRegularFileIfPresent(join(pageRealDir, 'source.md'), pageRealDir),
        ])
      } catch (error) {
        errors.push(
          cloudError(
            'SYMLINK_FORBIDDEN',
            error instanceof Error ? error.message : String(error),
            { file: `pages/${pageId}`, page: pageId },
            1,
          ),
        )
        continue
      }

      if (!pageYamlFile.exists) {
        errors.push(
          cloudError('CONFIG_FIELD_MISSING', `Required file not found: pages/${pageId}/page.yaml`, {
            file: `pages/${pageId}/page.yaml`,
            page: pageId,
          }, 1),
        )
        continue
      }

      if (!sourceMdFile.exists) {
        errors.push(
          cloudError('CONFIG_FIELD_MISSING', `Required file not found: pages/${pageId}/source.md`, {
            file: `pages/${pageId}/source.md`,
            page: pageId,
          }, 1),
        )
        continue
      }

      const parsedConfig = parseCloudPageConfig(pageId, pageYamlFile.text, {
        file: `pages/${pageId}/page.yaml`,
        page: pageId,
        betaValues,
      })
      if ('errors' in parsedConfig) {
        errors.push(...parsedConfig.errors)
        continue
      }

      pages.push({
        pageId,
        pageDir: pageRealDir,
        pageYamlText: pageYamlFile.text,
        config: parsedConfig.config,
        sourceMdText: sourceMdFile.text,
      })
    }
  }

  return {
    root: resolvedRoot,
    features: effectiveRepositoryRoot ? loadFeatureCatalog(effectiveRepositoryRoot) : undefined,
    realRoot,
    sharedConfigRoot,
    sharedConfigPath,
    hasFragmentsDir,
    variablesJsonText,
    variables,
    ...(productNamesYamlText !== undefined ? { productNamesYamlText } : {}),
    ...(productNames ? { productNames } : {}),
    ...(tabsRulesYamlText !== undefined ? { tabsRulesYamlText } : {}),
    pages,
    errors,
  }
}

export async function writeCloudBuildOutput(options: {
  root: string
  sharedConfigRoot: string
  out: string
  outputs: readonly CloudCompiledManualOutput[]
  receipts: readonly CloudPageReceipt[]
}): Promise<void> {
  const resolvedRoot = resolve(options.root)
  const realRoot = await realpath(resolvedRoot)
  const resolvedOut = resolve(options.out)

  if (
    pathsOverlap(resolvedOut, resolvedRoot) ||
    pathsOverlap(resolvedOut, realRoot) ||
    pathsOverlap(resolvedOut, options.sharedConfigRoot)
  ) {
    throw new Error(`Output directory must not overlap cloud-docs or shared-config roots: ${resolvedOut}`)
  }

  const state = await validateOutputDirectoryState(resolvedOut)
  if (state === 'empty') {
    const realOut = await realpath(resolvedOut)
    if (pathsOverlap(realOut, realRoot) || pathsOverlap(realOut, options.sharedConfigRoot)) {
      throw new Error(`Output directory must not overlap cloud-docs or shared-config roots: ${resolvedOut}`)
    }
  }

  await mkdir(dirname(resolvedOut), { recursive: true })
  const stage = await mkdtemp(join(dirname(resolvedOut), '.cloud-docs-build-'))
  try {
    for (const output of options.outputs) {
      const target = resolve(stage, `${output.manual}/${output.publishPath}.mdx`)
      if (!withinPath(stage, target)) {
        throw new Error(`Output escapes staging directory: ${target}`)
      }
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, output.mdx, { flag: 'wx' })
    }

    for (const receipt of options.receipts) {
      const target = resolve(stage, `cloud-pages/${receipt.page_id}.json`)
      if (!withinPath(stage, target)) {
        throw new Error(`Receipt escapes staging directory: ${target}`)
      }
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, `${JSON.stringify(receipt, null, 2)}\n`, { flag: 'wx' })
    }

    if ((await validateOutputDirectoryState(resolvedOut)) === 'empty') {
      await rmdir(resolvedOut)
    }
    await rename(stage, resolvedOut)
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}
