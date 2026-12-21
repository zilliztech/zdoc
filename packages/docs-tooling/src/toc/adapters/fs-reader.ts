import { existsSync } from 'node:fs'
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { readFeatureFiles } from '../../features/adapters/catalog.ts'
import { parseFeatureCatalog } from '../../features/schema.ts'
import { formatChannelRoutesFile } from '../core/channel-routes.ts'
import { parseTocIndexYaml, parseTocSectionYaml } from '../core/schema.ts'
import type {
  TocCompileResult,
  TocDiagnostic,
  TocSectionDocument,
  TocSite,
  TocTreeDocument,
} from '../core/types.ts'
import { tocError } from '../core/types.ts'

export const withinPath = (parent: string, target: string): boolean => {
  const child = relative(parent, target)
  return child === '' || (!child.startsWith(`..${sep}`) && child !== '..' && !isAbsolute(child))
}

export const pathsOverlap = (a: string, b: string): boolean => withinPath(a, b) || withinPath(b, a)

export async function assertNoSymlinkedComponents(
  targetPath: string,
  label: string,
): Promise<'exists' | 'absent'> {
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

export function resolveTocSiteDir(
  tocRoot: string,
  site: TocSite,
  options: { allowFlatFallback?: boolean } = {},
): string {
  const resolved = resolve(tocRoot)
  const nested = join(resolved, site, 'guides')
  if (existsSync(join(nested, 'index.yaml'))) return nested
  if (options.allowFlatFallback !== false && existsSync(join(resolved, 'index.yaml'))) {
    return resolved
  }
  return nested
}

export interface ReadTocSiteResult {
  dir: string
  tree?: TocTreeDocument
  errors: TocDiagnostic[]
}

export async function readTocSite(
  tocRoot: string,
  site: TocSite,
  options: {
    allowFlatFallback?: boolean
    repositoryRoot?: string
    featureFiles?: ReadonlyMap<string, string>
  } = {},
): Promise<ReadTocSiteResult> {
  const dir = resolveTocSiteDir(tocRoot, site, options)
  const errors: TocDiagnostic[] = []

  let dirStat
  try {
    dirStat = await lstat(dir)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return {
        dir,
        errors: [
          tocError(
            'TOC_INDEX_FILE_MISMATCH',
            `TOC directory does not exist: ${dir}`,
            { site, file: 'index.yaml' },
            1,
          ),
        ],
      }
    }
    throw error
  }

  if (dirStat.isSymbolicLink()) {
    throw new Error(`TOC directory must not be a symbolic link: ${dir}`)
  }
  if (!dirStat.isDirectory()) {
    throw new Error(`TOC path must be a directory: ${dir}`)
  }

  const realDir = await realpath(dir)
  const entries = await readdir(realDir, { withFileTypes: true })
  const yamlFiles: string[] = []

  for (const entry of entries) {
    const fullPath = join(realDir, entry.name)
    const stat = await lstat(fullPath)
    if (stat.isSymbolicLink()) {
      errors.push(
        tocError(
          'TOC_SYMLINK_FORBIDDEN',
          `Symbolic link is forbidden inside TOC directory: ${entry.name}`,
          { site, file: entry.name },
          1,
        ),
      )
      continue
    }
    if (stat.isFile() && /\.ya?ml$/i.test(entry.name)) {
      yamlFiles.push(entry.name)
    }
  }
  yamlFiles.sort((a, b) => a.localeCompare(b, 'en'))

  if (!yamlFiles.includes('index.yaml')) {
    errors.push(
      tocError(
        'TOC_INDEX_FILE_MISMATCH',
        `Required index.yaml not found in ${dir}`,
        { site, file: 'index.yaml' },
        1,
      ),
    )
    return { dir: realDir, errors }
  }

  const indexText = await readFile(join(realDir, 'index.yaml'), 'utf8')
  const parsedIndex = parseTocIndexYaml(indexText, { site, file: 'index.yaml' })
  if ('errors' in parsedIndex) {
    errors.push(...parsedIndex.errors)
    return { dir: realDir, errors }
  }

  const repositoryRoot = options.repositoryRoot ?? dirname(resolve(tocRoot))
  const catalog = parseFeatureCatalog(options.featureFiles ?? readFeatureFiles(repositoryRoot))
  const indexDoc = parsedIndex.index
  const sections = new Map<string, TocSectionDocument>()
  const extraSidebars = new Map<string, TocSectionDocument>()
  const extraFiles = new Set<string>()
  if (indexDoc.extra_sidebars?.releasesSidebar) {
    extraFiles.add(indexDoc.extra_sidebars.releasesSidebar.file)
  }

  const sectionFiles = new Set(indexDoc.sections.map(s => s.file))

  for (const file of yamlFiles) {
    if (file === 'index.yaml') continue
    if (!sectionFiles.has(file) && !extraFiles.has(file)) continue
    const text = await readFile(join(realDir, file), 'utf8')
    const parsedSection = parseTocSectionYaml(file, text, { site, file }, catalog)
    if ('errors' in parsedSection) {
      errors.push(...parsedSection.errors)
      continue
    }
    if (extraFiles.has(file)) {
      extraSidebars.set(file, parsedSection.section)
    } else {
      sections.set(file, parsedSection.section)
    }
  }

  return {
    dir: realDir,
    tree: {
      site,
      index: indexDoc,
      sections,
      extraSidebars,
      allYamlFiles: yamlFiles,
    },
    errors,
  }
}

export async function writeFilesAtomic(
  outPath: string,
  files: ReadonlyMap<string, string>,
  options: { forbiddenOverlapRoots?: readonly string[]; stagePrefix?: string } = {},
): Promise<string> {
  const resolvedOut = resolve(outPath)
  for (const root of options.forbiddenOverlapRoots ?? []) {
    const resolvedRoot = resolve(root)
    if (pathsOverlap(resolvedOut, resolvedRoot)) {
      throw new Error(`Output directory must not overlap input root: ${resolvedOut}`)
    }
  }

  const state = await validateOutputDirectoryState(resolvedOut)
  if (state === 'empty') {
    const realOut = await realpath(resolvedOut)
    for (const root of options.forbiddenOverlapRoots ?? []) {
      if (existsSync(root)) {
        const realRoot = await realpath(root)
        if (pathsOverlap(realOut, realRoot)) {
          throw new Error(`Output directory must not overlap input root: ${resolvedOut}`)
        }
      }
    }
  }

  const parentDir = dirname(resolvedOut)
  await mkdir(parentDir, { recursive: true })
  const stage = await mkdtemp(join(parentDir, options.stagePrefix ?? '.toc-stage-'))
  try {
    for (const [relPath, content] of files) {
      if (isAbsolute(relPath) || relPath.split(/[\\/]/).includes('..')) {
        throw new Error(`Unsafe relative output path: ${relPath}`)
      }
      const target = resolve(stage, relPath)
      if (!withinPath(stage, target)) {
        throw new Error(`Output file escapes staging directory: ${relPath}`)
      }
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, content, { flag: 'wx', encoding: 'utf8' })
    }

    if ((await validateOutputDirectoryState(resolvedOut)) === 'empty') {
      await rmdir(resolvedOut)
    }
    await rename(stage, resolvedOut)
    return await realpath(resolvedOut)
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}

export function formatSidebarJsModule(items: readonly unknown[]): string {
  return `module.exports = ${JSON.stringify(items, null, 2)};\n`
}

export async function writeTocBuildOutput(
  outDir: string,
  result: TocCompileResult,
  options: { forbiddenOverlapRoots?: readonly string[] } = {},
): Promise<string> {
  const files = new Map<string, string>()
  files.set('guides.sidebar.js', formatSidebarJsModule(result.guidesSidebar))
  files.set('guides-byoc.sidebar.js', formatSidebarJsModule(result.guidesByocSidebar))
  files.set('releases.sidebar.js', formatSidebarJsModule(result.releasesSidebar))
  files.set('page-bindings.json', `${JSON.stringify(result.pageBindings, null, 2)}\n`)
  files.set(
    'release-channel-routes.txt',
    formatChannelRoutesFile(result.expectedChannelRoutes.nextRoutes),
  )
  files.set(
    'release-channel-retired-routes.txt',
    formatChannelRoutesFile(result.expectedChannelRoutes.retiredRoutes),
  )
  files.set(
    'build-manifest.json',
    `${JSON.stringify(
      {
        schema_version: 1,
        site: result.site,
        counts: {
          guidesSections: result.guidesSidebar.length,
          guidesByocSections: result.guidesByocSidebar.length,
          releasesItems: result.releasesSidebar.length,
          pageBindings: result.pageBindings.length,
          nextRoutes: result.expectedChannelRoutes.nextRoutes.length,
          retiredRoutes: result.expectedChannelRoutes.retiredRoutes.length,
        },
        expectedChannelRoutes: result.expectedChannelRoutes,
      },
      null,
      2,
    )}\n`,
  )

  return writeFilesAtomic(outDir, files, {
    forbiddenOverlapRoots: options.forbiddenOverlapRoots,
    stagePrefix: '.toc-build-',
  })
}
