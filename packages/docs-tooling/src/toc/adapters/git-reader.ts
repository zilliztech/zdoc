import { execFileSync } from 'node:child_process'
import { isAbsolute, relative, resolve } from 'node:path'
import { parseFeatureCatalog } from '../../features/schema.ts'
import { readPinnedFeatureFiles } from '../../features/adapters/catalog.ts'
import { parseTocIndexYaml, parseTocSectionYaml } from '../core/schema.ts'
import type {
  TocDiagnostic,
  TocSectionDocument,
  TocSite,
  TocTreeDocument,
} from '../core/types.ts'
import { tocError } from '../core/types.ts'

const SHA40_RE = /^[0-9a-f]{40}$/u
const SAFE_GIT_REF_RE = /^[^\s\x00-\x1f\x7f~^:?*[\]\\]+(?:[~^][0-9a-zA-Z~^@{}]*)*$/u

function runGit(
  repositoryRoot: string,
  args: readonly string[],
  options: { allowFailure?: boolean } = {},
): { status: number; stdout: string } {
  try {
    const stdout = execFileSync('git', ['-C', repositoryRoot, ...args], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return { status: 0, stdout }
  } catch (error) {
    const err = error as { status?: number; stderr?: Buffer | string; message?: string }
    if (options.allowFailure) {
      return { status: err.status ?? 1, stdout: '' }
    }
    const stderr = Buffer.isBuffer(err.stderr) ? err.stderr.toString('utf8') : String(err.stderr || err.message || '')
    throw new Error(`git ${args.join(' ')} failed: ${stderr.trim()}`)
  }
}

export function normalizeTocRootPosix(repositoryRoot: string, tocRoot: string): string {
  const resolvedRepo = resolve(repositoryRoot)
  const resolvedToc = resolve(resolvedRepo, tocRoot)
  const rel = relative(resolvedRepo, resolvedToc)
  if (rel === '..' || rel.startsWith('../') || rel.startsWith('..\\') || isAbsolute(rel)) {
    throw new Error(`--toc-root must resolve inside repository root: ${tocRoot}`)
  }
  return rel.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
}

export function resolveGitCommitRef(repositoryRoot: string, baseRef: string): string {
  const trimmed = baseRef.trim()
  if (!trimmed || trimmed.startsWith('-') || /\s|[\x00-\x1f\x7f]/.test(trimmed) || !SAFE_GIT_REF_RE.test(trimmed)) {
    throw new Error(`Invalid --base-ref value: "${baseRef}"`)
  }
  const result = runGit(repositoryRoot, ['rev-parse', '--verify', `${trimmed}^{commit}`], {
    allowFailure: true,
  })
  const sha = result.stdout.trim()
  if (result.status !== 0 || !SHA40_RE.test(sha)) {
    throw new Error(`Unable to resolve --base-ref "${baseRef}" to a Git commit`)
  }
  return sha
}

export interface ReadTocSiteFromGitResult {
  exists: boolean
  tree?: TocTreeDocument
  errors: TocDiagnostic[]
}

export function readTocSiteFromGitRef(options: {
  repositoryRoot: string
  baseCommitSha: string
  site: TocSite
  tocRootPosix?: string
}): ReadTocSiteFromGitResult {
  const { repositoryRoot, baseCommitSha, site } = options
  if (!SHA40_RE.test(baseCommitSha)) {
    throw new Error(`Invalid base commit SHA: "${baseCommitSha}"`)
  }
  const prefixBase = (options.tocRootPosix ?? 'toc').replace(/^\/+|\/+$/g, '')
  const sitePrefix = prefixBase ? `${prefixBase}/${site}/guides` : `${site}/guides`

  const listed = runGit(repositoryRoot, ['ls-tree', '-z', baseCommitSha, '--', `${sitePrefix}/`], {
    allowFailure: true,
  })
  if (listed.status !== 0 || !listed.stdout) {
    return { exists: false, errors: [] }
  }

  const blobPaths = new Map<string, string>()
  const prefixWithSlash = `${sitePrefix}/`
  for (const entry of listed.stdout.split('\0')) {
    if (!entry) continue
    const match = /^([0-7]{6}) (blob|tree|commit) ([0-9a-f]{40})\t(.+)$/u.exec(entry)
    if (!match) continue
    const [, mode, objectType, , fullPath] = match
    if (objectType !== 'blob' || mode === '120000') continue
    if (!fullPath.startsWith(prefixWithSlash)) continue
    const fileName = fullPath.slice(prefixWithSlash.length)
    if (!fileName || fileName.includes('/') || !/\.ya?ml$/i.test(fileName)) continue
    blobPaths.set(fileName, fullPath)
  }

  if (!blobPaths.has('index.yaml')) {
    return { exists: false, errors: [] }
  }

  const yamlFiles = [...blobPaths.keys()].sort((a, b) => a.localeCompare(b, 'en'))
  let indexText: string
  try {
    indexText = runGit(repositoryRoot, ['show', `${baseCommitSha}:${blobPaths.get('index.yaml')!}`]).stdout
  } catch (error) {
    return {
      exists: true,
      errors: [
        tocError(
          'TOC_GIT_READ_FAILED',
          `Failed to read base index.yaml at ${baseCommitSha.slice(0, 12)}: ${error instanceof Error ? error.message : String(error)}`,
          { site, file: 'index.yaml' },
          1,
        ),
      ],
    }
  }
  const parsedIndex = parseTocIndexYaml(indexText, { site, file: 'index.yaml' })
  if ('errors' in parsedIndex) {
    return { exists: true, errors: parsedIndex.errors }
  }

  // PR checkouts use blob:none. Read the base's declarations on demand just
  // like its TOC blobs above. Publication callers retain offline-only reads.
  const catalog = parseFeatureCatalog(readPinnedFeatureFiles(repositoryRoot, baseCommitSha, 'pr-diff'))
  const indexDoc = parsedIndex.index
  const sections = new Map<string, TocSectionDocument>()
  const extraSidebars = new Map<string, TocSectionDocument>()
  const extraFiles = new Set<string>()
  if (indexDoc.extra_sidebars?.releasesSidebar) {
    extraFiles.add(indexDoc.extra_sidebars.releasesSidebar.file)
  }
  const sectionFiles = new Set(indexDoc.sections.map(s => s.file))
  const errors: TocDiagnostic[] = []

  for (const fileName of yamlFiles) {
    if (fileName === 'index.yaml') continue
    if (!sectionFiles.has(fileName) && !extraFiles.has(fileName)) continue
    let text: string
    try {
      text = runGit(repositoryRoot, ['show', `${baseCommitSha}:${blobPaths.get(fileName)!}`]).stdout
    } catch (error) {
      errors.push(
        tocError(
          'TOC_GIT_READ_FAILED',
          `Failed to read base ${fileName} at ${baseCommitSha.slice(0, 12)}: ${error instanceof Error ? error.message : String(error)}`,
          { site, file: fileName },
          1,
        ),
      )
      continue
    }
    const parsedSection = parseTocSectionYaml(fileName, text, { site, file: fileName }, catalog)
    if ('errors' in parsedSection) {
      errors.push(...parsedSection.errors)
      continue
    }
    if (extraFiles.has(fileName)) {
      extraSidebars.set(fileName, parsedSection.section)
    } else {
      sections.set(fileName, parsedSection.section)
    }
  }

  return {
    exists: true,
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
