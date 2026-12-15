import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { lstat, mkdir, readFile, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { collectPageAnchors } from '../../cloud-docs/core/links.ts'
import { parseYaml } from '../../shared-docs/core/yaml.ts'
import { compileToc } from '../core/compile.ts'
import {
  buildTocControlPlaneView,
  toCompatibilitySnapshot,
  toIncrementalFetchPlan,
  toRawBaseRecords,
  toVirtualSourceStubs,
  type GuidesControlPlaneSource,
  type GuidesTocSource,
  type TocActiveSharedState,
  type TocControlPlaneIdFactory,
  type TocGuidesControlPlaneView,
} from '../core/control-plane.ts'
import { parseTocIndexYaml, parseTocSectionYaml } from '../core/schema.ts'
import type {
  TocDiagnostic,
  TocExpectedChannelRoutes,
  TocManual,
  TocPageInventory,
  TocPageMetadata,
  TocPagePublishEntry,
  TocSectionDocument,
  TocSite,
  TocTreeDocument,
} from '../core/types.ts'
import { hasInlineChannelDirectives, validateToc } from '../core/validate.ts'
import {
  assertNoSymlinkedComponents,
  formatSidebarJsModule,
  readTocSite,
  resolveTocSiteDir,
} from './fs-reader.ts'
import { extractMarkdownTitleAndMeta, loadTocPageInventory } from './page-inventory.ts'

const requireFromControlPlane = createRequire(import.meta.url)

const SHA40_RE = /^[0-9a-f]{40}$/u
const VALID_TOC_SOURCES = new Set<GuidesTocSource>(['feishu', 'git'])
const EN_ROOT_TOKEN = 'Tg6mwbRGDitPQ3kLUQzc44I7nth'
const ZH_ROOT_TOKEN = 'XyeFwdx6kiK9A6kq3yIcLNdEnDd'

function sha256Hex(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex')
}

function compareCodePoints(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0
}

export function resolveGuidesTocSource(env: NodeJS.ProcessEnv = process.env): GuidesTocSource {
  const raw = env?.GUIDES_TOC_SOURCE
  if (raw === undefined || raw === '') return 'feishu'
  const normalized = String(raw).trim()
  if (normalized === '') return 'feishu'
  if (VALID_TOC_SOURCES.has(normalized as GuidesTocSource)) {
    return normalized as GuidesTocSource
  }
  throw new Error(
    `Invalid GUIDES_TOC_SOURCE value "${raw}"; expected "feishu" or "git"`,
  )
}

export function resolveGuidesControlPlaneSource(
  options: {
    source?: string
    env?: NodeJS.ProcessEnv
    fallback?: GuidesControlPlaneSource
  } = {},
): GuidesControlPlaneSource {
  const { source, env = process.env, fallback = 'feishu-snapshot' } = options
  if (source !== undefined && source !== '') {
    const normalized = String(source).trim()
    if (normalized === 'git-toc' || normalized === 'git') return 'git-toc'
    if (normalized === 'feishu-snapshot' || normalized === 'feishu') return 'feishu-snapshot'
    throw new Error(
      `Invalid Guides control-plane source "${source}"; expected "git-toc", "feishu-snapshot", "git", or "feishu"`,
    )
  }
  const envRaw = env?.GUIDES_TOC_SOURCE
  if (envRaw !== undefined && String(envRaw).trim() !== '') {
    return resolveGuidesTocSource(env) === 'git' ? 'git-toc' : 'feishu-snapshot'
  }
  return fallback
}

/**
 * Deterministic alphanumeric synthetic record ID matching `/^[a-z0-9]+$/` (27 chars),
 * satisfying `shared-docs/adapters/updates/selected-lifecycle.ts` strict `/^[a-zA-Z0-9]+$/`.
 */
export function tocRecordId(site: TocSite, pageId: string): string {
  return `toc${sha256Hex(`guides-record:${site}:${pageId}`).slice(0, 24)}`
}

/**
 * Deterministic alphanumeric synthetic table ID matching `/^[a-z0-9]+$/` (24 chars),
 * satisfying `shared-docs/adapters/updates/selected-lifecycle.ts` strict `/^[a-zA-Z0-9]+$/`.
 */
export function tocTableId(site: TocSite, sectionFile: string): string {
  return `toctbl${sha256Hex(`guides-section:${site}:${sectionFile}`).slice(0, 18)}`
}

export function tocBaseAppToken(site: TocSite): string {
  return site === 'zh-CN' ? 'gittoczh' : 'gittocen'
}

export function tocRootToken(site: TocSite): string {
  return site === 'zh-CN' ? ZH_ROOT_TOKEN : EN_ROOT_TOKEN
}

export function createTocIdFactory(): TocControlPlaneIdFactory {
  return {
    recordId: tocRecordId,
    tableId: tocTableId,
    digest: sha256Hex,
  }
}

export interface LoadedTocGuidesControlPlane {
  readonly view: TocGuidesControlPlaneView
  readonly tocTreeSha256: string
  readonly tree: TocTreeDocument
  readonly inventory: TocPageInventory
  readonly baselineActive: TocActiveSharedState | null
}

export interface LoadTocGuidesControlPlaneOptions {
  readonly site: TocSite
  readonly repositoryRoot: string
  readonly tocRoot?: string
  readonly devRoot?: string
  readonly stagedRoot?: string
  readonly baselineActiveRoot?: string
  readonly checkOrphans?: boolean
}

export interface LoadTocGuidesControlPlaneFromGitOptions {
  readonly site: TocSite
  readonly masterRepository: string
  readonly masterCommit: string
  readonly devRepository?: string
  readonly devCommit?: string
  readonly devRoot?: string
  readonly stagedRoot?: string
  readonly checkOrphans?: boolean
}

async function canonicalizeExistingRootDir(dirPath: string, label: string): Promise<string> {
  const canonical = await realpath(resolve(dirPath))
  const stat = await lstat(canonical)
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new Error(`${label} must be a real directory: ${dirPath}`)
  }
  return canonical
}

async function assertNoSymlinkedRelativeComponents(
  canonicalRoot: string,
  relativePath: string,
  label: string,
): Promise<string> {
  const segments = relativePath.split(/[\\/]+/).filter(Boolean)
  let current = canonicalRoot
  for (const segment of segments) {
    if (segment === '.' || segment === '..') {
      throw new Error(`Unsafe ${label} path: ${relativePath}`)
    }
    current = join(current, segment)
    try {
      const stat = await lstat(current)
      if (stat.isSymbolicLink()) {
        throw new Error(`${label} must not use symlinks: ${current}`)
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') break
      throw error
    }
  }
  return resolve(canonicalRoot, ...segments)
}

async function writeAtomicExternalFile(
  targetPath: string,
  content: string,
  label: string,
): Promise<string> {
  const resolved = resolve(targetPath)
  const missing: string[] = []
  let cursor = resolved
  while (true) {
    try {
      const stat = await lstat(cursor)
      if (stat.isSymbolicLink() && missing.length === 0) {
        throw new Error(`${label} must not be a symlink: ${resolved}`)
      }
      break
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      const parent = dirname(cursor)
      if (parent === cursor) throw error
      missing.unshift(cursor.slice(parent.length).replace(/^[\\/]+/, ''))
      cursor = parent
    }
  }
  const canonicalAncestor = await realpath(cursor)
  const canonicalTarget = missing.length > 0 ? join(canonicalAncestor, ...missing) : canonicalAncestor
  if (missing.length > 0) {
    await assertNoSymlinkedRelativeComponents(canonicalAncestor, missing.join('/'), label)
    await mkdir(dirname(canonicalTarget), { recursive: true })
  } else {
    const stat = await lstat(canonicalTarget)
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(`${label} must be a regular non-symlink file: ${resolved}`)
    }
  }
  const tmp = `${canonicalTarget}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
  await writeFile(tmp, content, { encoding: 'utf8', flag: 'wx' })
  try {
    await rename(tmp, canonicalTarget)
  } catch (error) {
    await rm(tmp, { force: true }).catch(() => undefined)
    throw error
  }
  return canonicalTarget
}

function formatDiagnosticsError(prefix: string, diagnostics: readonly TocDiagnostic[]): Error {
  const lines = diagnostics.map(d => `${d.code}${d.file ? ` (${d.file})` : ''}: ${d.message}`)
  return new Error(`${prefix}:\n- ${lines.join('\n- ')}`)
}

function frameHashEntries(entries: ReadonlyArray<readonly [string, Buffer | string]>): string {
  const hash = createHash('sha256')
  hash.update('zdoc-toc-tree-v1\0')
  const sorted = [...entries].sort(([left], [right]) => compareCodePoints(left, right))
  for (const [name, bytes] of sorted) {
    const buf = typeof bytes === 'string' ? Buffer.from(bytes, 'utf8') : bytes
    hash.update(name)
    hash.update('\0')
    hash.update(String(buf.length))
    hash.update(':')
    hash.update(buf)
    hash.update('\0')
  }
  return hash.digest('hex')
}

export async function computeTocTreeSha256(tocRoot: string, site: TocSite): Promise<string> {
  const canonicalTocRoot = await canonicalizeExistingRootDir(tocRoot, 'TOC root')
  const dir = resolveTocSiteDir(canonicalTocRoot, site)
  await assertNoSymlinkedComponents(dir, `TOC directory (${site})`)
  const realDir = await realpath(dir)
  const dirEntries = await readdir(realDir, { withFileTypes: true })
  const pairs: Array<readonly [string, Buffer]> = []
  for (const entry of dirEntries) {
    const full = join(realDir, entry.name)
    const stat = await lstat(full)
    if (stat.isSymbolicLink()) {
      throw new Error(`TOC directory must not contain symlinks: ${full}`)
    }
    if (!stat.isFile() || !/\.ya?ml$/i.test(entry.name)) continue
    pairs.push([entry.name, await readFile(full)])
  }
  if (pairs.length === 0) {
    throw new Error(`TOC directory contains no YAML files: ${realDir}`)
  }
  return frameHashEntries(pairs)
}

function runGit(
  repository: string,
  args: readonly string[],
  options: { allowFailure?: boolean; encoding?: 'utf8' | 'buffer' } = {},
): { status: number; stdout: string | Buffer } {
  try {
    const stdout = execFileSync('git', ['-C', repository, '--no-replace-objects', ...args], {
      encoding: options.encoding ?? 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        GIT_NO_LAZY_FETCH: '1',
        GIT_TERMINAL_PROMPT: '0',
        GIT_OPTIONAL_LOCKS: '0',
      },
    })
    return { status: 0, stdout }
  } catch (error) {
    const err = error as { status?: number; stderr?: Buffer | string; message?: string }
    if (options.allowFailure) {
      return { status: err.status ?? 1, stdout: options.encoding === 'buffer' ? Buffer.alloc(0) : '' }
    }
    const stderr = Buffer.isBuffer(err.stderr) ? err.stderr.toString('utf8') : String(err.stderr || err.message || '')
    throw new Error(`git ${args.join(' ')} failed in ${repository}: ${stderr.trim()}`)
  }
}

function assertValidCommitSha(commit: string, label: string): void {
  if (typeof commit !== 'string' || !SHA40_RE.test(commit)) {
    throw new Error(`${label} must be a 40-character lowercase hexadecimal Git SHA: ${String(commit)}`)
  }
}

function listGitTreeBlobs(
  repository: string,
  commit: string,
  treePrefix: string,
): Array<{ mode: string; path: string }> {
  const result = runGit(repository, ['ls-tree', '-r', '-z', commit, '--', treePrefix], {
    allowFailure: true,
    encoding: 'utf8',
  })
  if (result.status !== 0) return []
  const out: Array<{ mode: string; path: string }> = []
  for (const line of String(result.stdout).split('\0')) {
    if (!line) continue
    const match = /^([0-7]{6}) (blob|tree|commit) ([a-f0-9]{40})\t(.+)$/u.exec(line)
    if (!match) continue
    const [, mode, type, , filePath] = match
    if (mode === '120000') {
      throw new Error(`Symbolic link entry is forbidden in Git tree ${commit}: ${filePath}`)
    }
    if (type === 'blob') {
      out.push({ mode, path: filePath })
    }
  }
  return out.sort((left, right) => compareCodePoints(left.path, right.path))
}

function readGitBlobIfExists(repository: string, commit: string, filePath: string): Buffer | null {
  const res = runGit(repository, ['cat-file', '-e', `${commit}:${filePath}`], { allowFailure: true })
  if (res.status !== 0) return null
  const blob = runGit(repository, ['show', `${commit}:${filePath}`], { encoding: 'buffer' })
  return Buffer.isBuffer(blob.stdout) ? blob.stdout : Buffer.from(String(blob.stdout), 'utf8')
}

export function computeTocTreeSha256FromGit(
  repository: string,
  commit: string,
  site: TocSite,
): string {
  assertValidCommitSha(commit, 'masterCommit')
  const prefix = `toc/${site}/guides`
  const blobs = listGitTreeBlobs(repository, commit, prefix)
  const pairs: Array<readonly [string, Buffer]> = []
  for (const blob of blobs) {
    const rel = blob.path.slice(`${prefix}/`.length)
    if (rel.includes('/') || !/\.ya?ml$/i.test(rel)) continue
    const bytes = readGitBlobIfExists(repository, commit, blob.path)
    if (bytes) pairs.push([rel, bytes])
  }
  if (pairs.length === 0) {
    throw new Error(`TOC tree ${prefix} at commit ${commit} contains no YAML files`)
  }
  return frameHashEntries(pairs)
}

async function readActiveSharedStateFromDir(
  root: string | undefined,
): Promise<TocActiveSharedState | null> {
  if (!root) return null
  const rel = 'generated/en/manifests/shared-pages/guides/active.json'
  const filePath = join(resolve(root), rel)
  const state = await assertNoSymlinkedComponents(filePath, 'Baseline active shared state')
  if (state === 'absent') return null
  const stat = await lstat(filePath)
  if (!stat.isFile()) {
    throw new Error(`Baseline active shared state must be a regular file: ${filePath}`)
  }
  const parsed = JSON.parse(await readFile(filePath, 'utf8')) as TocActiveSharedState
  if (!parsed || parsed.schema_version !== 1 || !Array.isArray(parsed.pages)) {
    throw new Error(`Invalid baseline active shared state schema: ${filePath}`)
  }
  return parsed
}

function readActiveSharedStateFromGit(
  repository: string | undefined,
  commit: string | undefined,
): TocActiveSharedState | null {
  if (!repository || !commit) return null
  assertValidCommitSha(commit, 'devCommit')
  const bytes = readGitBlobIfExists(repository, commit, 'generated/en/manifests/shared-pages/guides/active.json')
  if (!bytes) return null
  const parsed = JSON.parse(bytes.toString('utf8')) as TocActiveSharedState
  if (!parsed || parsed.schema_version !== 1 || !Array.isArray(parsed.pages)) {
    throw new Error(`Invalid baseline active shared state at ${commit}`)
  }
  return parsed
}

function parseActiveLocalizedPageUrls(rawText: string): Map<string, string> {
  const overrides = new Map<string, string>()
  try {
    const parsed = JSON.parse(rawText) as { pages?: Array<{ page?: unknown; page_url?: unknown }> }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pages)) return overrides
    for (const entry of parsed.pages) {
      if (typeof entry?.page === 'string' && entry.page && typeof entry?.page_url === 'string' && entry.page_url) {
        overrides.set(entry.page, entry.page_url)
      }
    }
  } catch {
    // Ignore malformed baseline active state; downstream localized validation handles integrity checks.
  }
  return overrides
}

async function readActiveLocalizedPageUrlsFromDir(rootDir: string | undefined): Promise<Map<string, string>> {
  if (!rootDir) return new Map()
  const activePath = join(resolve(rootDir), 'generated/zh-CN/manifests/localized-pages/guides/active.json')
  if (!existsSync(activePath)) return new Map()
  const stat = await lstat(activePath)
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`Active localized-pages manifest must be a regular non-symlink file: ${activePath}`)
  }
  return parseActiveLocalizedPageUrls(await readFile(activePath, 'utf8'))
}

function readActiveLocalizedPageUrlsFromGit(repository: string, commit: string): Map<string, string> {
  const bytes = readGitBlobIfExists(repository, commit, 'generated/zh-CN/manifests/localized-pages/guides/active.json')
  if (!bytes) return new Map()
  return parseActiveLocalizedPageUrls(bytes.toString('utf8'))
}

function buildRecordIdOverrides(
  site: TocSite,
  baselineActive: TocActiveSharedState | null,
): Map<string, string> {
  const overrides = new Map<string, string>()
  if (site !== 'en' || !baselineActive) return overrides
  for (const entry of baselineActive.pages) {
    if (typeof entry.page === 'string' && entry.page && typeof entry.record === 'string' && entry.record) {
      overrides.set(entry.page, entry.record)
    }
  }
  return overrides
}

function assertTreeSectionCompleteness(tree: TocTreeDocument): void {
  const missing: string[] = []
  const referenced = new Set<string>(['index.yaml'])
  for (const section of tree.index.sections) {
    referenced.add(section.file)
    if (!tree.sections.has(section.file)) {
      missing.push(section.file)
    }
  }
  const releases = tree.index.extra_sidebars?.releasesSidebar
  if (releases) {
    referenced.add(releases.file)
    if (!tree.extraSidebars.has(releases.file)) {
      missing.push(releases.file)
    }
  }
  const unreferenced = tree.allYamlFiles.filter(file => !referenced.has(file))
  if (missing.length > 0 || unreferenced.length > 0) {
    const parts: string[] = []
    if (missing.length > 0) parts.push(`missing section YAML file(s): ${missing.join(', ')}`)
    if (unreferenced.length > 0) parts.push(`unreferenced section YAML file(s): ${unreferenced.join(', ')}`)
    throw new Error(`TOC_INDEX_FILE_MISMATCH: invalid TOC files for site "${tree.site}": ${parts.join('; ')}`)
  }
}

function assertValidTocControlPlane(
  tree: TocTreeDocument,
  inventory: TocPageInventory,
  checkOrphans: boolean,
): void {
  const validation = validateToc({ tree, inventory, checkOrphans })
  if (validation.errors.length > 0) {
    throw formatDiagnosticsError(`TOC validation failed for site "${tree.site}"`, validation.errors)
  }
}

function assertMountedPagesResolvable(
  view: TocGuidesControlPlaneView,
  inventory: TocPageInventory,
): void {
  const missing: string[] = []
  const ambiguous: string[] = []
  for (const page of view.pages) {
    if (page.hidden) continue
    const meta = inventory.pages.get(page.pageId)
    if (!meta) {
      missing.push(page.pageId)
      continue
    }
    if (meta.ambiguousOwners && meta.ambiguousOwners.length > 1) {
      ambiguous.push(`${page.pageId} (${meta.ambiguousOwners.join(' & ')})`)
    }
  }
  if (ambiguous.length > 0) {
    throw new Error(
      `TOC_PAGE_AMBIGUOUS_OWNER: page(s) exist in multiple Git source roots for site "${view.site}": ${ambiguous.join(', ')}`,
    )
  }
  if (missing.length > 0) {
    throw new Error(
      `TOC_PAGE_NOT_FOUND: mounted TOC page(s) not found in inventory for site "${view.site}": ${missing.join(', ')}`,
    )
  }
}

export function assertZeroUnmigratedPages(view: TocGuidesControlPlaneView): void {
  if (view.unmigratedPages.length === 0) return
  const sample = view.unmigratedPages.slice(0, 15).map(page => page.pageId).join(', ')
  const suffix = view.unmigratedPages.length > 15
    ? ` (+${view.unmigratedPages.length - 15} more)`
    : ''
  throw new Error(
    `TOC_UNMIGRATED_PAGES: GUIDES_TOC_SOURCE=git requires 100% Git-authored pages for site "${view.site}", but found ${view.unmigratedPages.length} unmigrated dev-fallback page(s): ${sample}${suffix}`,
  )
}

export async function loadTocGuidesControlPlane(
  options: LoadTocGuidesControlPlaneOptions,
): Promise<LoadedTocGuidesControlPlane> {
  const { site, repositoryRoot, devRoot, stagedRoot, baselineActiveRoot, checkOrphans = true } = options
  const resolvedRepo = await canonicalizeExistingRootDir(repositoryRoot, 'Repository root')
  let tocRoot: string
  if (options.tocRoot) {
    tocRoot = await canonicalizeExistingRootDir(options.tocRoot, 'TOC root')
  } else {
    tocRoot = await assertNoSymlinkedRelativeComponents(resolvedRepo, 'toc', 'TOC root')
    await assertNoSymlinkedComponents(tocRoot, 'TOC root')
  }
  const resolvedDevRoot = devRoot ? await canonicalizeExistingRootDir(devRoot, 'Dev baseline root') : undefined
  const resolvedStagedRoot = stagedRoot ? await canonicalizeExistingRootDir(stagedRoot, 'Staged root') : undefined
  const resolvedBaselineActiveRoot = baselineActiveRoot
    ? await canonicalizeExistingRootDir(baselineActiveRoot, 'Baseline active root')
    : resolvedDevRoot

  const readResult = await readTocSite(tocRoot, site)
  if (readResult.errors.length > 0 || !readResult.tree) {
    throw formatDiagnosticsError(`Failed to load TOC for site "${site}"`, readResult.errors)
  }
  assertTreeSectionCompleteness(readResult.tree)

  const tocTreeSha256 = await computeTocTreeSha256(tocRoot, site)
  const inventory = await loadTocPageInventory({
    site,
    repositoryRoot: resolvedRepo,
    ...(resolvedDevRoot ? { devRoot: resolvedDevRoot } : {}),
    ...(resolvedStagedRoot ? { stagedRoot: resolvedStagedRoot } : {}),
  })
  assertValidTocControlPlane(readResult.tree, inventory, checkOrphans)

  const baselineActive = await readActiveSharedStateFromDir(resolvedBaselineActiveRoot)
  const pageUrlOverrides = site === 'zh-CN'
    ? await readActiveLocalizedPageUrlsFromDir(resolvedBaselineActiveRoot)
    : new Map<string, string>()
  const compiled = compileToc({ tree: readResult.tree, inventory })
  const view = buildTocControlPlaneView({
    tree: readResult.tree,
    inventory,
    compiled,
    idFactory: createTocIdFactory(),
    recordIdOverrides: buildRecordIdOverrides(site, baselineActive),
    pageUrlOverrides,
  })
  assertMountedPagesResolvable(view, inventory)

  return {
    view,
    tocTreeSha256,
    tree: readResult.tree,
    inventory,
    baselineActive,
  }
}

interface ParsedPageYamlMeta {
  publish: TocPagePublishEntry[]
  hasExplicitPublish: boolean
  title?: string
  unlisted: boolean
  enSource?: { manual?: TocManual; shared_page?: string; cloud_page?: string }
}

function parsePageYamlMeta(text: string): ParsedPageYamlMeta {
  const empty: ParsedPageYamlMeta = { publish: [], hasExplicitPublish: false, unlisted: false }
  const parsed = parseYaml(text, 'TOC_YAML_SYNTAX_INVALID', {})
  if ('errors' in parsed) return empty
  const value = parsed.document.value
  if (!value || typeof value !== 'object' || Array.isArray(value)) return empty
  const record = value as Record<string, unknown>
  const publish: TocPagePublishEntry[] = []
  let hasExplicitPublish = false
  if (Array.isArray(record.publish)) {
    for (const item of record.publish) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue
      const entry = item as Record<string, unknown>
      if ((entry.manual === 'guides' || entry.manual === 'guides-byoc') && typeof entry.path === 'string') {
        publish.push({ manual: entry.manual, path: entry.path })
        hasExplicitPublish = true
      }
    }
  }
  let title: string | undefined
  let unlisted = record.unlisted === true
  if (record.metadata && typeof record.metadata === 'object' && !Array.isArray(record.metadata)) {
    const meta = record.metadata as Record<string, unknown>
    if (typeof meta.title === 'string' && meta.title.trim()) title = meta.title.trim()
    if (meta.unlisted === true) unlisted = true
  }
  let enSource: ParsedPageYamlMeta['enSource']
  if (record.en_source && typeof record.en_source === 'object' && !Array.isArray(record.en_source)) {
    const src = record.en_source as Record<string, unknown>
    enSource = {
      ...(src.manual === 'guides' || src.manual === 'guides-byoc' ? { manual: src.manual } : {}),
      ...(typeof src.shared_page === 'string' ? { shared_page: src.shared_page } : {}),
      ...(typeof src.cloud_page === 'string' ? { cloud_page: src.cloud_page } : {}),
    }
  }
  return {
    publish,
    hasExplicitPublish,
    ...(title !== undefined ? { title } : {}),
    unlisted,
    ...(enSource !== undefined ? { enSource } : {}),
  }
}

function scanGitPagesFromCommit(
  repository: string,
  commit: string,
  prefix: string,
): Map<string, { info: ParsedPageYamlMeta; sourceMd?: string }> {
  const blobs = listGitTreeBlobs(repository, commit, prefix)
  const pageYamlById = new Map<string, string>()
  const sourceMdById = new Map<string, string>()
  for (const blob of blobs) {
    const rel = blob.path.slice(`${prefix}/`.length)
    const parts = rel.split('/')
    if (parts.length !== 2) continue
    const [pageId, fileName] = parts
    if (fileName === 'page.yaml') {
      const bytes = readGitBlobIfExists(repository, commit, blob.path)
      if (bytes) pageYamlById.set(pageId, bytes.toString('utf8'))
    } else if (fileName === 'source.md') {
      const bytes = readGitBlobIfExists(repository, commit, blob.path)
      if (bytes) sourceMdById.set(pageId, bytes.toString('utf8'))
    }
  }
  const result = new Map<string, { info: ParsedPageYamlMeta; sourceMd?: string }>()
  for (const [pageId, yamlText] of pageYamlById) {
    const sourceMd = sourceMdById.get(pageId)
    result.set(pageId, {
      info: parsePageYamlMeta(yamlText),
      ...(sourceMd !== undefined ? { sourceMd } : {}),
    })
  }
  return result
}

function readTocTreeFromGit(
  repository: string,
  commit: string,
  site: TocSite,
): { tree: TocTreeDocument; tocTreeSha256: string } {
  const prefix = `toc/${site}/guides`
  const blobs = listGitTreeBlobs(repository, commit, prefix)
  const yamlBlobs = blobs.filter(blob => {
    const rel = blob.path.slice(`${prefix}/`.length)
    return !rel.includes('/') && /\.ya?ml$/i.test(rel)
  })
  const yamlFiles = yamlBlobs.map(blob => blob.path.slice(`${prefix}/`.length)).sort(compareCodePoints)
  if (!yamlFiles.includes('index.yaml')) {
    throw new Error(`TOC_INDEX_FILE_MISMATCH: required ${prefix}/index.yaml not found at commit ${commit}`)
  }

  const hashPairs: Array<readonly [string, Buffer]> = []
  const textsByFile = new Map<string, string>()
  for (const fileName of yamlFiles) {
    const bytes = readGitBlobIfExists(repository, commit, `${prefix}/${fileName}`)
    if (!bytes) continue
    hashPairs.push([fileName, bytes])
    textsByFile.set(fileName, bytes.toString('utf8'))
  }

  const parsedIndex = parseTocIndexYaml(textsByFile.get('index.yaml')!, { site, file: 'index.yaml' })
  if ('errors' in parsedIndex) {
    throw formatDiagnosticsError(`Failed to parse ${prefix}/index.yaml at ${commit}`, parsedIndex.errors)
  }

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
    const parsedSection = parseTocSectionYaml(fileName, textsByFile.get(fileName)!, { site, file: fileName })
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
  if (errors.length > 0) {
    throw formatDiagnosticsError(`Failed to parse TOC sections at ${commit}`, errors)
  }

  const tree: TocTreeDocument = {
    site,
    index: indexDoc,
    sections,
    extraSidebars,
    allYamlFiles: yamlFiles,
  }
  assertTreeSectionCompleteness(tree)
  return {
    tree,
    tocTreeSha256: frameHashEntries(hashPairs),
  }
}

export async function loadTocGuidesControlPlaneFromGit(
  options: LoadTocGuidesControlPlaneFromGitOptions,
): Promise<LoadedTocGuidesControlPlane> {
  const { site, masterRepository, masterCommit, devRepository, devCommit, devRoot, stagedRoot, checkOrphans = true } = options
  const resolvedMaster = await canonicalizeExistingRootDir(masterRepository, 'Master repository')
  assertValidCommitSha(masterCommit, 'masterCommit')
  runGit(resolvedMaster, ['cat-file', '-e', `${masterCommit}^{commit}`])

  const resolvedDevRepo = devRepository
    ? await canonicalizeExistingRootDir(devRepository, 'Dev repository')
    : undefined
  if (devCommit) {
    assertValidCommitSha(devCommit, 'devCommit')
  }
  const resolvedDevRoot = devRoot
    ? await canonicalizeExistingRootDir(devRoot, 'Dev baseline root')
    : undefined
  const resolvedStagedRoot = stagedRoot
    ? await canonicalizeExistingRootDir(stagedRoot, 'Staged root')
    : undefined

  const { tree, tocTreeSha256 } = readTocTreeFromGit(resolvedMaster, masterCommit, site)
  const devFallbackInventory = resolvedDevRoot || resolvedStagedRoot
    ? await loadTocPageInventory({
        site,
        ...(resolvedDevRoot ? { devRoot: resolvedDevRoot } : {}),
        ...(resolvedStagedRoot ? { stagedRoot: resolvedStagedRoot } : {}),
      })
    : { site, pages: new Map<string, TocPageMetadata>() }

  const pages = new Map<string, TocPageMetadata>()
  if (site === 'en') {
    const sharedMap = scanGitPagesFromCommit(resolvedMaster, masterCommit, 'shared-docs/guides/pages')
    const cloudMap = scanGitPagesFromCommit(resolvedMaster, masterCommit, 'cloud-docs/guides/pages')

    for (const [pageId, entry] of sharedMap) {
      const dev = devFallbackInventory.pages.get(pageId)
      const title = entry.info.title ?? dev?.title
      pages.set(pageId, {
        pageId,
        owner: 'shared-docs',
        publish: entry.info.publish,
        ...(title !== undefined ? { title, defaultLabel: title } : {}),
        ...(entry.info.unlisted ? { unlisted: true } : {}),
        hasNextChannel: dev?.hasNextChannel ?? false,
        ...(dev?.token ? { token: dev.token } : {}),
        anchorsByManual: dev?.anchorsByManual,
      })
    }

    for (const [pageId, entry] of cloudMap) {
      const dev = devFallbackInventory.pages.get(pageId)
      const mdMeta = entry.sourceMd ? extractMarkdownTitleAndMeta(entry.sourceMd) : {}
      const title = entry.info.title ?? mdMeta.title ?? dev?.title
      const sourceAnchors = entry.sourceMd ? collectPageAnchors(entry.sourceMd) : null
      const hasNext = entry.sourceMd ? hasInlineChannelDirectives(entry.sourceMd) : (dev?.hasNextChannel ?? false)
      const anchorsByManual = new Map<TocManual, ReadonlySet<string> | null>()
      for (const pub of entry.info.publish) {
        anchorsByManual.set(pub.manual, sourceAnchors ?? dev?.anchorsByManual?.get(pub.manual) ?? null)
      }
      const existing = pages.get(pageId)
      if (existing) {
        existing.ambiguousOwners = ['shared-docs', 'cloud-docs']
        continue
      }
      pages.set(pageId, {
        pageId,
        owner: 'cloud-docs',
        publish: entry.info.publish,
        ...(title !== undefined ? { title, defaultLabel: title } : {}),
        ...(entry.info.unlisted ? { unlisted: true } : {}),
        hasNextChannel: hasNext,
        ...(dev?.token ? { token: dev.token } : {}),
        anchorsByManual,
      })
    }
  } else {
    const localizedMap = scanGitPagesFromCommit(resolvedMaster, masterCommit, 'localized-docs/zh-CN/guides/pages')
    const needsEnFallback = [...localizedMap.values()].some(entry => !entry.info.hasExplicitPublish)
    const enShared = needsEnFallback
      ? scanGitPagesFromCommit(resolvedMaster, masterCommit, 'shared-docs/guides/pages')
      : new Map<string, { info: ParsedPageYamlMeta; sourceMd?: string }>()
    const enCloud = needsEnFallback
      ? scanGitPagesFromCommit(resolvedMaster, masterCommit, 'cloud-docs/guides/pages')
      : new Map<string, { info: ParsedPageYamlMeta; sourceMd?: string }>()

    for (const [pageId, entry] of localizedMap) {
      const dev = devFallbackInventory.pages.get(pageId)
      const mdMeta = entry.sourceMd ? extractMarkdownTitleAndMeta(entry.sourceMd) : {}
      const title = entry.info.title ?? mdMeta.title ?? dev?.title
      const sourceAnchors = entry.sourceMd ? collectPageAnchors(entry.sourceMd) : null
      const hasNext = entry.sourceMd ? hasInlineChannelDirectives(entry.sourceMd) : (dev?.hasNextChannel ?? false)
      let publish: TocPagePublishEntry[] = entry.info.publish
      if (!entry.info.hasExplicitPublish) {
        if (dev && dev.publish.length > 0) {
          publish = [...dev.publish]
        } else if (entry.info.enSource?.shared_page && enShared.has(entry.info.enSource.shared_page)) {
          publish = enShared.get(entry.info.enSource.shared_page)!.info.publish
        } else if (entry.info.enSource?.cloud_page && enCloud.has(entry.info.enSource.cloud_page)) {
          publish = enCloud.get(entry.info.enSource.cloud_page)!.info.publish
        } else {
          publish = [{ manual: entry.info.enSource?.manual ?? 'guides', path: `tutorials/${pageId}` }]
        }
      }
      const anchorsByManual = new Map<TocManual, ReadonlySet<string> | null>()
      for (const pub of publish) {
        anchorsByManual.set(pub.manual, sourceAnchors ?? dev?.anchorsByManual?.get(pub.manual) ?? null)
      }
      pages.set(pageId, {
        pageId,
        owner: 'localized-docs',
        publish,
        ...(title !== undefined ? { title, defaultLabel: title } : {}),
        ...(entry.info.unlisted ? { unlisted: true } : {}),
        hasNextChannel: hasNext,
        ...(dev?.token ? { token: dev.token } : {}),
        anchorsByManual,
      })
    }
  }

  for (const [pageId, devMeta] of devFallbackInventory.pages) {
    if (!pages.has(pageId)) {
      pages.set(pageId, devMeta)
    }
  }

  const inventory: TocPageInventory = { site, pages }
  assertValidTocControlPlane(tree, inventory, checkOrphans)

  const baselineActive = resolvedDevRepo && devCommit
    ? readActiveSharedStateFromGit(resolvedDevRepo, devCommit)
    : await readActiveSharedStateFromDir(resolvedDevRoot)
  const pageUrlOverrides = site === 'zh-CN'
    ? (resolvedDevRepo && devCommit
        ? readActiveLocalizedPageUrlsFromGit(resolvedDevRepo, devCommit)
        : await readActiveLocalizedPageUrlsFromDir(resolvedDevRoot))
    : new Map<string, string>()
  const compiled = compileToc({ tree, inventory })
  const view = buildTocControlPlaneView({
    tree,
    inventory,
    compiled,
    idFactory: createTocIdFactory(),
    recordIdOverrides: buildRecordIdOverrides(site, baselineActive),
    pageUrlOverrides,
  })
  assertMountedPagesResolvable(view, inventory)

  return {
    view,
    tocTreeSha256,
    tree,
    inventory,
    baselineActive,
  }
}

async function writeAtomicFileUnderRoot(
  rootDir: string,
  relativePath: string,
  content: string,
  label: string,
): Promise<string> {
  if (!relativePath || relativePath.startsWith('/') || relativePath.includes('\\') || relativePath.split('/').some(seg => seg === '' || seg === '.' || seg === '..')) {
    throw new Error(`Unsafe ${label} path: ${relativePath}`)
  }
  const canonicalRoot = await realpath(resolve(rootDir))
  const target = resolve(canonicalRoot, relativePath)
  if (!target.startsWith(`${canonicalRoot}/`)) {
    throw new Error(`${label} escapes workspace: ${relativePath}`)
  }
  await assertNoSymlinkedComponents(target, label)
  await mkdir(dirname(target), { recursive: true })
  await assertNoSymlinkedComponents(dirname(target), `${label} parent`)
  const tmp = `${target}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
  await writeFile(tmp, content, { encoding: 'utf8', flag: 'wx' })
  try {
    await rename(tmp, target)
  } catch (error) {
    await rm(tmp, { force: true }).catch(() => undefined)
    throw error
  }
  return target
}

export interface WriteStagedSidebarsOptions {
  readonly site: TocSite
  readonly workspace: string
  readonly tocRoot?: string
  readonly devRoot?: string
  readonly stagedRoot?: string
  readonly baselineRoot?: string
  readonly requireZeroUnmigrated?: boolean
}

export interface WriteStagedSidebarsResult {
  readonly site: TocSite
  readonly outputs: readonly string[]
  readonly expectedChannelRoutes: TocExpectedChannelRoutes
  readonly tocTreeSha256: string
  readonly view: TocGuidesControlPlaneView
}

export async function writeStagedSidebars(
  options: WriteStagedSidebarsOptions,
): Promise<WriteStagedSidebarsResult> {
  const {
    site,
    workspace,
    tocRoot,
    devRoot,
    stagedRoot,
    baselineRoot,
    requireZeroUnmigrated = true,
  } = options
  const resolvedWorkspace = await canonicalizeExistingRootDir(workspace, 'Workspace')

  let effectiveStagedRoot = stagedRoot
  if (!effectiveStagedRoot) {
    const defaultStageDir = join(resolvedWorkspace, 'tmp', 'docs-tooling')
    if (existsSync(defaultStageDir)) {
      await assertNoSymlinkedRelativeComponents(resolvedWorkspace, 'tmp/docs-tooling', 'Default staged root')
      const stat = await lstat(defaultStageDir)
      if (!stat.isSymbolicLink() && stat.isDirectory()) {
        effectiveStagedRoot = defaultStageDir
      }
    }
  }

  const loaded = await loadTocGuidesControlPlane({
    site,
    repositoryRoot: resolvedWorkspace,
    tocRoot,
    devRoot: devRoot ?? baselineRoot,
    stagedRoot: effectiveStagedRoot,
    baselineActiveRoot: baselineRoot ?? devRoot,
  })

  if (requireZeroUnmigrated) {
    assertZeroUnmigratedPages(loaded.view)
  }

  const guidesSidebarRel = `tmp/docs-tooling/${site}/guides/generated/${site}/sidebars/guides.sidebar.js`
  const byocSidebarRel = `tmp/docs-tooling/${site}/guides-byoc/generated/${site}/sidebars/guides-byoc.sidebar.js`
  const releasesSidebarRel = `tmp/docs-tooling/${site}/guides/generated/${site}/sidebars/releases.sidebar.js`

  await writeAtomicFileUnderRoot(
    resolvedWorkspace,
    guidesSidebarRel,
    formatSidebarJsModule(loaded.view.compiled.guidesSidebar),
    'Staged Guides sidebar',
  )
  await writeAtomicFileUnderRoot(
    resolvedWorkspace,
    byocSidebarRel,
    formatSidebarJsModule(loaded.view.compiled.guidesByocSidebar),
    'Staged Guides BYOC sidebar',
  )
  await writeAtomicFileUnderRoot(
    resolvedWorkspace,
    releasesSidebarRel,
    formatSidebarJsModule(loaded.view.compiled.releasesSidebar),
    'Staged Guides releases sidebar',
  )

  return {
    site,
    outputs: [guidesSidebarRel, byocSidebarRel, releasesSidebarRel],
    expectedChannelRoutes: loaded.view.expectedChannelRoutes,
    tocTreeSha256: loaded.tocTreeSha256,
    view: loaded.view,
  }
}

export interface SynthesizeFetchInputsOptions {
  readonly site: TocSite
  readonly workspace: string
  readonly baselineRoot: string
  readonly masterSha: string
  readonly devBaselineSha: string
  readonly tocRoot?: string
  readonly sourceDir?: string
  readonly snapshotCandidatePath?: string
  readonly incrementalPlanPath?: string
  readonly sharedPreparationPath?: string | null
  readonly rootToken?: string
  readonly generatedAt?: string
}

export interface SynthesizeFetchInputsResult {
  readonly site: TocSite
  readonly controlPlaneSource: 'git-toc'
  readonly tocTreeSha256: string
  readonly sourceDir: string
  readonly snapshotPath: string
  readonly planPath: string
  readonly sharedPreparationPath: string | null
  readonly recordCount: number
  readonly sharedPageCount: number
  readonly cloudPageCount: number
  readonly localizedPageCount: number
  readonly expectedChannelRoutes: TocExpectedChannelRoutes
}

function isGitRepoWithCommit(directory: string, sha: string): boolean {
  if (!SHA40_RE.test(sha)) return false
  const res = runGit(directory, ['cat-file', '-e', `${sha}^{commit}`], { allowFailure: true })
  return res.status === 0
}

function readPreviousRetiredSharedPages(baselineRoot: string, site: TocSite): string[] {
  if (site !== 'en') return []
  const prevPath = join(resolve(baselineRoot), 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json')
  if (!existsSync(prevPath)) return []
  const stat = lstatSync(prevPath)
  if (stat.isSymbolicLink() || !stat.isFile()) return []
  try {
    const parsed = JSON.parse(readFileSync(prevPath, 'utf8')) as { retired_shared_pages?: unknown }
    if (!Array.isArray(parsed.retired_shared_pages)) return []
    return parsed.retired_shared_pages.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0)
  } catch {
    return []
  }
}

export async function synthesizeFetchInputs(
  options: SynthesizeFetchInputsOptions,
): Promise<SynthesizeFetchInputsResult> {
  const {
    site,
    workspace,
    baselineRoot,
    masterSha,
    devBaselineSha,
    tocRoot,
    generatedAt = new Date().toISOString(),
  } = options

  assertValidCommitSha(masterSha, 'masterSha')
  assertValidCommitSha(devBaselineSha, 'devBaselineSha')

  const resolvedWorkspace = await canonicalizeExistingRootDir(workspace, 'Workspace')
  const resolvedBaseline = await canonicalizeExistingRootDir(baselineRoot, 'Baseline root')

  const defaultIdentity = site === 'zh-CN' ? 'guides-zh-CN' : 'guides'
  const sourceDirRel = options.sourceDir ?? `packages/docs-tooling/src/lark/meta/sources/${defaultIdentity}`
  const snapshotRel = options.snapshotCandidatePath ?? 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json'
  const planRel = options.incrementalPlanPath ?? `packages/docs-tooling/src/lark/meta/reports/guides-${site}-incremental-fetch-plan.json`
  const rootToken = options.rootToken ?? tocRootToken(site)

  const usePinnedGit = !tocRoot && isGitRepoWithCommit(resolvedWorkspace, masterSha)
  const loaded = usePinnedGit
    ? await loadTocGuidesControlPlaneFromGit({
        site,
        masterRepository: resolvedWorkspace,
        masterCommit: masterSha,
        devRepository: isGitRepoWithCommit(resolvedBaseline, devBaselineSha) ? resolvedBaseline : undefined,
        devCommit: isGitRepoWithCommit(resolvedBaseline, devBaselineSha) ? devBaselineSha : undefined,
        devRoot: resolvedBaseline,
      })
    : await loadTocGuidesControlPlane({
        site,
        repositoryRoot: resolvedWorkspace,
        tocRoot,
        devRoot: resolvedBaseline,
        baselineActiveRoot: resolvedBaseline,
      })

  assertZeroUnmigratedPages(loaded.view)

  // Clean and materialize virtual source stubs (zero Lark API calls)
  const sourceDirAbs = resolve(resolvedWorkspace, sourceDirRel)
  if (!sourceDirAbs.startsWith(`${resolvedWorkspace}/`)) {
    throw new Error(`Source directory escapes workspace: ${sourceDirRel}`)
  }
  await assertNoSymlinkedComponents(sourceDirAbs, 'Virtual source directory')
  await rm(sourceDirAbs, { recursive: true, force: true })
  await mkdir(sourceDirAbs, { recursive: true })

  const stubs = toVirtualSourceStubs(loaded.view, {
    rootToken,
    digest: sha256Hex,
  })
  for (const stub of stubs) {
    await writeAtomicFileUnderRoot(
      resolvedWorkspace,
      `${sourceDirRel}/${stub.fileName}`,
      `${JSON.stringify(stub.payload, null, 2)}\n`,
      `Virtual source stub ${stub.fileName}`,
    )
  }

  const { createSourceSnapshot, validateCandidateSnapshot } = requireFromControlPlane(
    '../../lark/sourceSnapshot.js',
  ) as {
    createSourceSnapshot: (input: Record<string, unknown>) => Record<string, unknown>
    validateCandidateSnapshot: (candidate: unknown, expected?: Record<string, unknown>) => unknown
  }

  const rawRecords = toRawBaseRecords(loaded.view)
  const sharedPreparationPath = site === 'en'
    ? (options.sharedPreparationPath !== undefined
        ? options.sharedPreparationPath
        : (process.env.DOCS_TOOLING_SHARED_PREPARATION || null))
    : null

  let snapshot: Record<string, unknown>
  let writtenPreparationPath: string | null = null

  if (site === 'en') {
    const sharedPageFetch = requireFromControlPlane('../../lark/sharedPageFetch.js') as {
      prepareSharedSources: (input: Record<string, unknown>) => {
        context: Record<string, unknown>
        data: Record<string, unknown>
      } | null
    }
    const prepared = sharedPageFetch.prepareSharedSources({
      repositoryRoot: resolvedWorkspace,
      baselineRoot: resolvedBaseline,
      masterCommit: masterSha,
      devCommit: devBaselineSha,
      records: rawRecords,
      sourceDir: sourceDirAbs,
      rootToken,
      group: 'guides',
      site: 'en',
    })

    if (sharedPreparationPath) {
      const resolvedPrep = resolve(sharedPreparationPath)
      if (prepared) {
        writtenPreparationPath = await writeAtomicExternalFile(
          resolvedPrep,
          `${JSON.stringify(prepared.data, null, 2)}\n`,
          'Shared preparation file',
        )
      } else if (existsSync(resolvedPrep)) {
        const stat = await lstat(resolvedPrep)
        if (stat.isSymbolicLink() || !stat.isFile()) {
          throw new Error(`Unsafe stale preparation file: ${resolvedPrep}`)
        }
        await rm(resolvedPrep, { force: true })
      }
    }

    if (prepared) {
      const built = createSourceSnapshot({
        manualName: 'guides',
        targetsBuilt: [],
        buildEnv: 'uat',
        sourceBranch: null,
        publishUrl: null,
        linkCheckRemote: 'https://docs.zilliz.com',
        docSourceDir: sourceDirRel,
        baseAppToken: tocBaseAppToken('en'),
        records: rawRecords,
        routingContext: prepared.context,
      })
      // Enforce TOC-narrowed targets and publish manuals over raw page.yaml defaults
      // populated by sharedPageFetch/createSourceSnapshot (P1-6).
      const pagesByRecordId = new Map(loaded.view.pages.map(page => [page.recordId, page]))
      if (Array.isArray(built.records)) {
        for (const rec of built.records as Array<Record<string, unknown>>) {
          const tocPage =
            pagesByRecordId.get(String(rec.record_id ?? ''))
            ?? loaded.view.pagesById.get(String(rec.slug ?? ''))
          if (!tocPage) continue
          if ('targets' in rec) {
            rec.targets = [...tocPage.publishTargets]
          }
          rec.publish_targets = [...tocPage.publishTargets]
          if (rec.cloud_page && typeof rec.cloud_page === 'object') {
            const cloudMeta = rec.cloud_page as Record<string, unknown>
            cloudMeta.publish = tocPage.publish.map(entry => ({ manual: entry.manual, path: entry.path }))
          }
        }
      }
      if (Array.isArray(built.navigation_records)) {
        for (const navRow of built.navigation_records as Array<Record<string, unknown>>) {
          if (navRow.placement_type !== 'canonical') continue
          const tocPage =
            pagesByRecordId.get(String(navRow.record_id ?? ''))
            ?? loaded.view.pagesById.get(String(navRow.slug ?? ''))
          if (!tocPage) continue
          navRow.targets = [...tocPage.publishTargets]
        }
      }
      const liveSharedPages = new Set(
        loaded.view.pages
          .filter(page => !page.hidden && page.owner === 'shared-docs')
          .map(page => page.pageId),
      )
      const retiredSharedPages = readPreviousRetiredSharedPages(resolvedBaseline, 'en')
        .filter(page => !liveSharedPages.has(page))
        .sort(compareCodePoints)
      snapshot = {
        ...built,
        control_plane_source: 'git-toc',
        toc_tree_sha256: loaded.tocTreeSha256,
        generated_at: generatedAt,
        ...(retiredSharedPages.length > 0 ? { retired_shared_pages: retiredSharedPages } : {}),
      }
    } else {
      snapshot = toCompatibilitySnapshot(loaded.view, {
        tocTreeSha256: loaded.tocTreeSha256,
        generatedAt,
        sourceDir: sourceDirRel,
        baseAppToken: tocBaseAppToken('en'),
        idFactory: createTocIdFactory(),
      }) as unknown as Record<string, unknown>
    }
  } else {
    snapshot = toCompatibilitySnapshot(loaded.view, {
      tocTreeSha256: loaded.tocTreeSha256,
      generatedAt,
      sourceDir: sourceDirRel,
      baseAppToken: tocBaseAppToken('zh-CN'),
      idFactory: createTocIdFactory(),
    }) as unknown as Record<string, unknown>
  }

  validateCandidateSnapshot(snapshot, {
    manual: 'guides',
    buildEnv: 'uat',
    allowEmptySharedEffective: false,
  })

  const snapshotAbs = await writeAtomicFileUnderRoot(
    resolvedWorkspace,
    snapshotRel,
    `${JSON.stringify(snapshot, null, 2)}\n`,
    'Guides candidate snapshot',
  )

  const plan = toIncrementalFetchPlan({
    tocTreeSha256: loaded.tocTreeSha256,
    generatedAt,
  })
  const planAbs = await writeAtomicFileUnderRoot(
    resolvedWorkspace,
    planRel,
    `${JSON.stringify(plan, null, 2)}\n`,
    'Guides incremental fetch plan',
  )

  const activePages = loaded.view.pages.filter(page => !page.hidden)
  return {
    site,
    controlPlaneSource: 'git-toc',
    tocTreeSha256: loaded.tocTreeSha256,
    sourceDir: sourceDirAbs,
    snapshotPath: snapshotAbs,
    planPath: planAbs,
    sharedPreparationPath: writtenPreparationPath,
    recordCount: activePages.length,
    sharedPageCount: activePages.filter(p => p.owner === 'shared-docs').length,
    cloudPageCount: activePages.filter(p => p.owner === 'cloud-docs').length,
    localizedPageCount: activePages.filter(p => p.owner === 'localized-docs').length,
    expectedChannelRoutes: loaded.view.expectedChannelRoutes,
  }
}
