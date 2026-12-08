import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { lstat, readFile, readdir, realpath } from 'node:fs/promises'
import { dirname, isAbsolute, join, posix, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import slugify from 'slugify'
import type { FaqRawSubpageFile, FaqsContainerRecordInput } from '../core/faq-splitter.ts'
import type {
  ActivePageAliasInput,
  FeishuSnapshotInput,
  FeishuSnapshotRecordInput,
} from '../core/feishu-link-rewriter.ts'
import { collectPageAnchors, normalizeRoutePath } from '../core/links.ts'
import type { CloudManual } from '../core/types.ts'

const execFileAsync = promisify(execFile)
const require = createRequire(import.meta.url)

const { guidesTableSlug } = require('../../lark/guidesTableSlugs.js') as {
  guidesTableSlug: (site: string, tableName: string) => string
}

export const SNAPSHOT_REPO_PATH =
  'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
export const SHARED_ACTIVE_REPO_PATH =
  'generated/en/manifests/shared-pages/guides/active.json'
export const GUIDES_SIDEBAR_REPO_PATH = 'generated/en/sidebars/guides.sidebar.js'
export const GUIDES_BYOC_SIDEBAR_REPO_PATH = 'generated/en/sidebars/guides-byoc.sidebar.js'

const MAX_GIT_BUFFER = 64 * 1024 * 1024

export interface DevManualMdxEntry {
  manual: CloudManual
  publishPath: string
  repoPath: string
  rawMdx: string
}

export interface DevSnapshotRecordView extends FeishuSnapshotRecordInput {
  record_id: string
  slug: string
  title: string
  table_id?: string
  table_name?: string | null
  parent_record_ids?: readonly string[]
  release_channel?: string
}

export interface LoadedDevSnapshot {
  mode: 'git' | 'dir'
  devRef: string
  commitSha?: string
  snapshot: Omit<FeishuSnapshotInput, 'records' | 'navigation_records'> & {
    records: DevSnapshotRecordView[]
    navigation_records?: DevSnapshotRecordView[]
  }
  activePages: ActivePageAliasInput[]
  sidebarDocIdsByManual: Map<CloudManual, string[]>
  navPathByRecordId: Map<string, string>
}

function withinPath(parent: string, target: string): boolean {
  const child = relative(parent, target)
  return child === '' || (!child.startsWith(`..${sep}`) && child !== '..' && !isAbsolute(child))
}

function assertSafeRepoRelativePath(repoPath: string): string {
  const normalized = posix.normalize(repoPath.replace(/\\/g, '/'))
  if (!normalized || normalized.startsWith('/') || normalized === '..' || normalized.startsWith('../') || /[\0\r\n]/.test(normalized)) {
    throw new Error(`Unsafe repository-relative path: ${repoPath}`)
  }
  return normalized
}

async function assertNoSymlinksOnRelativePath(baseDir: string, relPath: string): Promise<string> {
  const safeRel = assertSafeRepoRelativePath(relPath)
  const target = resolve(baseDir, safeRel)
  if (!withinPath(baseDir, target)) {
    throw new Error(`Path escapes dev root: ${relPath}`)
  }
  let current = baseDir
  for (const segment of safeRel.split('/')) {
    current = join(current, segment)
    const st = await lstat(current)
    if (st.isSymbolicLink()) {
      throw new Error(`Symbolic link is forbidden in dev source: ${relPath}`)
    }
  }
  return target
}

function assertSafeGitRef(ref: string): void {
  if (!ref || ref.startsWith('-') || /[\s\0\r\n]/.test(ref)) {
    throw new Error(`Unsafe git ref: ${ref}`)
  }
}

function parseSidebarDocIds(jsSource: string): string[] {
  let parsed: unknown
  const trimmed = jsSource.trim()
  const stripped = trimmed
    .replace(/^module\.exports\s*=\s*/, '')
    .replace(/;\s*$/, '')
  try {
    parsed = JSON.parse(stripped)
  } catch {
    const sandbox: { module: { exports: unknown }; exports: unknown } = {
      module: { exports: [] },
      exports: [],
    }
    runInNewContext(jsSource, sandbox, { timeout: 1000 })
    parsed = sandbox.module.exports
  }

  const ids: string[] = []
  const visit = (items: unknown) => {
    if (!Array.isArray(items)) return
    for (const item of items) {
      if (!item || typeof item !== 'object') continue
      const rec = item as { type?: string; id?: string; link?: { type?: string; id?: string }; items?: unknown }
      if (rec.type === 'doc' && typeof rec.id === 'string') {
        ids.push(rec.id)
      }
      if (rec.link?.type === 'doc' && typeof rec.link.id === 'string') {
        ids.push(rec.link.id)
      }
      if (Array.isArray(rec.items)) {
        visit(rec.items)
      }
    }
  }
  visit(parsed)
  return [...new Set(ids)]
}

function computeNavPathsByRecordId(
  navigationRecords: readonly DevSnapshotRecordView[],
): Map<string, string> {
  const byId = new Map<string, DevSnapshotRecordView>()
  for (const rec of navigationRecords) {
    if (rec.record_id) byId.set(rec.record_id, rec)
  }

  const segmentOf = (rec: DevSnapshotRecordView): string =>
    (rec.slug && rec.slug.trim()) ||
    slugify(rec.title || rec.record_id, { lower: true, strict: true }) ||
    rec.record_id

  const relativeDir = (rec: DevSnapshotRecordView, seen = new Set<string>()): string => {
    if (seen.has(rec.record_id)) {
      throw new Error(`Cycle in snapshot navigation_records at ${rec.record_id}`)
    }
    const tableName = rec.table_name || rec.table_id
    const tableSlug = tableName ? guidesTableSlug('en', tableName) : 'tutorials'
    const parentId = (rec.parent_record_ids ?? []).find(id => byId.has(id))
    if (!parentId) return tableSlug
    seen.add(rec.record_id)
    const parent = byId.get(parentId)!
    return posix.join(relativeDir(parent, seen), segmentOf(parent))
  }

  const out = new Map<string, string>()
  for (const rec of navigationRecords) {
    if (!rec.record_id) continue
    try {
      const dir = relativeDir(rec)
      const seg = segmentOf(rec)
      out.set(rec.record_id, posix.join('tutorials', dir, seg))
    } catch {
      // Skip malformed table names cleanly
    }
  }
  return out
}

export class DevSnapshotReader {
  readonly mode: 'git' | 'dir'
  readonly devRef: string
  readonly repositoryRoot: string
  readonly dirRoot?: string
  private resolvedCommitSha?: string

  private constructor(options: {
    mode: 'git' | 'dir'
    devRef: string
    repositoryRoot: string
    dirRoot?: string
    commitSha?: string
  }) {
    this.mode = options.mode
    this.devRef = options.devRef
    this.repositoryRoot = options.repositoryRoot
    this.dirRoot = options.dirRoot
    this.resolvedCommitSha = options.commitSha
  }

  static async create(options: {
    devRef: string
    repositoryRoot: string
    explicitDevSha?: string
  }): Promise<DevSnapshotReader> {
    const repoRoot = resolve(options.repositoryRoot)
    const maybeDir = isAbsolute(options.devRef)
      ? options.devRef
      : resolve(repoRoot, options.devRef)

    if (existsSync(maybeDir)) {
      const stat = await lstat(maybeDir)
      if (stat.isSymbolicLink()) {
        throw new Error(`--dev-ref directory must not be a symbolic link: ${maybeDir}`)
      }
      if (stat.isDirectory()) {
        const realDir = await realpath(maybeDir)
        let commitSha = options.explicitDevSha
        if (!commitSha && existsSync(join(realDir, '.git'))) {
          try {
            const { stdout } = await execFileAsync('git', ['rev-parse', '--verify', 'HEAD^{commit}'], {
              cwd: realDir,
              encoding: 'utf8',
            })
            commitSha = stdout.trim()
          } catch {
            // Optional for non-git local fixtures
          }
        }
        return new DevSnapshotReader({
          mode: 'dir',
          devRef: options.devRef,
          repositoryRoot: repoRoot,
          dirRoot: realDir,
          commitSha,
        })
      }
    }

    assertSafeGitRef(options.devRef)
    let commitSha: string
    try {
      const { stdout } = await execFileAsync(
        'git',
        ['rev-parse', '--verify', `${options.devRef}^{commit}`],
        { cwd: repoRoot, encoding: 'utf8' },
      )
      commitSha = stdout.trim()
    } catch (error) {
      throw new Error(
        `Failed to resolve --dev-ref "${options.devRef}" as a directory or Git commit in ${repoRoot}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      )
    }

    return new DevSnapshotReader({
      mode: 'git',
      devRef: options.devRef,
      repositoryRoot: repoRoot,
      commitSha: options.explicitDevSha ?? commitSha,
    })
  }

  getCommitSha(): string | undefined {
    return this.resolvedCommitSha
  }

  async readFile(repoRelativePath: string): Promise<string | undefined> {
    const safeRel = assertSafeRepoRelativePath(repoRelativePath)

    if (this.mode === 'dir') {
      const fullPath = resolve(this.dirRoot!, safeRel)
      if (!withinPath(this.dirRoot!, fullPath)) {
        throw new Error(`Path escapes --dev-ref directory: ${repoRelativePath}`)
      }
      if (!existsSync(fullPath)) return undefined
      await assertNoSymlinksOnRelativePath(this.dirRoot!, safeRel)
      const stat = await lstat(fullPath)
      if (!stat.isFile()) return undefined
      return await readFile(fullPath, 'utf8')
    }

    const ref = this.resolvedCommitSha ?? this.devRef
    try {
      const { stdout } = await execFileAsync('git', ['show', `${ref}:${safeRel}`], {
        cwd: this.repositoryRoot,
        encoding: 'utf8',
        maxBuffer: MAX_GIT_BUFFER,
      })
      return stdout
    } catch (error) {
      const stderr = (error as { stderr?: string }).stderr ?? ''
      if (
        stderr.includes('does not exist in') ||
        stderr.includes('exists on disk, but not in') ||
        stderr.includes('Path ')
      ) {
        return undefined
      }
      throw error
    }
  }

  async listDirectoryEntries(repoRelativeDir: string): Promise<string[]> {
    const safeRel = assertSafeRepoRelativePath(repoRelativeDir)

    if (this.mode === 'dir') {
      const fullDir = resolve(this.dirRoot!, safeRel)
      if (!withinPath(this.dirRoot!, fullDir) || !existsSync(fullDir)) return []
      await assertNoSymlinksOnRelativePath(this.dirRoot!, safeRel)
      const stat = await lstat(fullDir)
      if (!stat.isDirectory()) return []
      const entries = await readdir(fullDir, { withFileTypes: true })
      return entries
        .filter(e => e.isFile() && !e.isSymbolicLink())
        .map(e => e.name)
        .sort()
    }

    const ref = this.resolvedCommitSha ?? this.devRef
    try {
      const { stdout } = await execFileAsync(
        'git',
        ['ls-tree', '--name-only', `${ref}:${safeRel}`],
        { cwd: this.repositoryRoot, encoding: 'utf8', maxBuffer: MAX_GIT_BUFFER },
      )
      return stdout
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .sort()
    } catch {
      return []
    }
  }

  async loadSnapshot(): Promise<LoadedDevSnapshot> {
    const rawSnapshot = await this.readFile(SNAPSHOT_REPO_PATH)
    if (!rawSnapshot) {
      throw new Error(`Certified snapshot not found at ${this.devRef}:${SNAPSHOT_REPO_PATH}`)
    }
    const parsed = JSON.parse(rawSnapshot) as LoadedDevSnapshot['snapshot']
    if (!parsed || !Array.isArray(parsed.records)) {
      throw new Error(`Invalid snapshot JSON at ${this.devRef}:${SNAPSHOT_REPO_PATH}`)
    }

    let activePages: ActivePageAliasInput[] = []
    const rawActive = await this.readFile(SHARED_ACTIVE_REPO_PATH)
    if (rawActive) {
      try {
        const parsedActive = JSON.parse(rawActive) as { pages?: ActivePageAliasInput[] }
        if (Array.isArray(parsedActive.pages)) {
          activePages = parsedActive.pages
        }
      } catch {
        // Ignore malformed optional active.json
      }
    }

    const sidebarDocIdsByManual = new Map<CloudManual, string[]>()
    for (const [manual, sidebarPath] of [
      ['guides', GUIDES_SIDEBAR_REPO_PATH],
      ['guides-byoc', GUIDES_BYOC_SIDEBAR_REPO_PATH],
    ] as const) {
      const rawSidebar = await this.readFile(sidebarPath)
      if (rawSidebar) {
        try {
          sidebarDocIdsByManual.set(manual, parseSidebarDocIds(rawSidebar))
        } catch {
          // Ignore malformed optional sidebar
        }
      }
    }

    const navPathByRecordId = computeNavPathsByRecordId(parsed.navigation_records ?? [])

    return {
      mode: this.mode,
      devRef: this.devRef,
      commitSha: this.resolvedCommitSha,
      snapshot: parsed,
      activePages,
      sidebarDocIdsByManual,
      navPathByRecordId,
    }
  }

  async resolveManualMdxForRecord(
    loaded: LoadedDevSnapshot,
    record: DevSnapshotRecordView,
  ): Promise<DevManualMdxEntry[]> {
    const results: DevManualMdxEntry[] = []
    const slug = record.slug

    const manualSpecs: { manual: CloudManual; contentRoot: string }[] = [
      { manual: 'guides', contentRoot: 'content/en/guides' },
      { manual: 'guides-byoc', contentRoot: 'content/en/byoc' },
    ]

    for (const spec of manualSpecs) {
      const candidateRelPaths: string[] = []

      // 1. Explicit output_paths from snapshot
      for (const outPath of record.output_paths ?? []) {
        if (outPath.startsWith(`${spec.contentRoot}/`)) {
          candidateRelPaths.push(outPath.slice(spec.contentRoot.length + 1).replace(/\.mdx?$/i, ''))
        }
      }

      // 2. Derived navigation path (+ category landing page `<navPath>/<slug>`)
      const navPath = loaded.navPathByRecordId.get(record.record_id)
      if (navPath) {
        candidateRelPaths.push(navPath)
        candidateRelPaths.push(`${navPath}/${slug}`)
      }

      // 3. Sidebar doc IDs ending with `/<slug>` or equal to `<slug>`
      const sidebarIds = loaded.sidebarDocIdsByManual.get(spec.manual) ?? []
      for (const id of sidebarIds) {
        if (id === slug || id.endsWith(`/${slug}`)) {
          candidateRelPaths.push(id)
        }
      }

      const uniqueCandidates = [...new Set(candidateRelPaths)]
      for (const publishPath of uniqueCandidates) {
        for (const ext of ['.md', '.mdx']) {
          const repoPath = `${spec.contentRoot}/${publishPath}${ext}`
          const rawMdx = await this.readFile(repoPath)
          if (rawMdx !== undefined) {
            results.push({
              manual: spec.manual,
              publishPath,
              repoPath,
              rawMdx,
            })
            break
          }
        }
        if (results.some(r => r.manual === spec.manual)) break
      }
    }

    return results
  }

  async resolveManualMdxByPublishTargets(
    publishTargets: readonly { manual: CloudManual; path: string }[],
  ): Promise<DevManualMdxEntry[]> {
    const results: DevManualMdxEntry[] = []
    for (const target of publishTargets) {
      const contentRoot = target.manual === 'guides-byoc' ? 'content/en/byoc' : 'content/en/guides'
      for (const ext of ['.md', '.mdx']) {
        const repoPath = `${contentRoot}/${target.path}${ext}`
        const rawMdx = await this.readFile(repoPath)
        if (rawMdx !== undefined) {
          results.push({
            manual: target.manual,
            publishPath: target.path,
            repoPath,
            rawMdx,
          })
          break
        }
      }
    }
    return results
  }

  async resolveFaqSubpages(
    loaded: LoadedDevSnapshot,
    containerRecord: FaqsContainerRecordInput & { record_id: string },
  ): Promise<FaqRawSubpageFile[]> {
    const navPath = loaded.navPathByRecordId.get(containerRecord.record_id)
    const files: FaqRawSubpageFile[] = []

    const manualSpecs: { manual: CloudManual; contentRoot: string }[] = [
      { manual: 'guides', contentRoot: 'content/en/guides' },
      { manual: 'guides-byoc', contentRoot: 'content/en/byoc' },
    ]

    for (const spec of manualSpecs) {
      const candidateDirs = new Set<string>()
      if (navPath) candidateDirs.add(navPath)
      const sidebarIds = loaded.sidebarDocIdsByManual.get(spec.manual) ?? []
      for (const id of sidebarIds) {
        if (id.includes('/faqs/')) {
          candidateDirs.add(id.slice(0, id.lastIndexOf('/faqs/') + '/faqs'.length))
        }
      }
      if (candidateDirs.size === 0) {
        candidateDirs.add('tutorials/get-started/faqs')
      }

      const candidateRelPaths = new Set<string>()
      for (const id of sidebarIds) {
        if (id.includes('/faqs/') || id.endsWith('/faqs')) {
          candidateRelPaths.add(`${id}.md`)
        }
      }
      for (const dir of candidateDirs) {
        const entries = await this.listDirectoryEntries(`${spec.contentRoot}/${dir}`)
        for (const name of entries) {
          if (/\.mdx?$/i.test(name)) {
            candidateRelPaths.add(`${dir}/${name}`)
          }
        }
      }

      for (const relPath of [...candidateRelPaths].sort()) {
        const repoPath = `${spec.contentRoot}/${relPath}`
        const rawMdx = await this.readFile(repoPath)
        if (rawMdx !== undefined) {
          files.push({
            manual: spec.manual,
            relativePath: relPath,
            rawMdx,
          })
        }
      }
    }

    return files
  }

  async buildDevRouteMap(loaded: LoadedDevSnapshot): Promise<Map<string, ReadonlySet<string> | null>> {
    const routes = new Map<string, ReadonlySet<string> | null>()

    const registerFromDocIds = (manual: CloudManual, docIds: readonly string[]) => {
      const prefix = manual === 'guides-byoc' ? '/docs/byoc' : '/docs'
      for (const id of docIds) {
        const slug = id.split('/').at(-1)
        if (!slug) continue
        const route = normalizeRoutePath(`${prefix}/${slug}`)
        if (!routes.has(route)) {
          routes.set(route, null)
        }
      }
    }

    registerFromDocIds('guides', loaded.sidebarDocIdsByManual.get('guides') ?? [])
    registerFromDocIds('guides-byoc', loaded.sidebarDocIdsByManual.get('guides-byoc') ?? [])

    for (const rec of loaded.snapshot.records) {
      const slug = rec.shared_page?.page || rec.slug
      if (!slug) continue
      const targets = (rec.publish_targets ?? []).map(t => t.toLowerCase())
      if (targets.length === 0 || targets.includes('zilliz.saas')) {
        const r = normalizeRoutePath(`/docs/${slug}`)
        if (!routes.has(r)) routes.set(r, null)
      }
      if (targets.includes('zilliz.paas')) {
        const r = normalizeRoutePath(`/docs/byoc/${slug}`)
        if (!routes.has(r)) routes.set(r, null)
      }
    }

    return routes
  }

  async populateAnchorsForRoute(
    loaded: LoadedDevSnapshot,
    routes: Map<string, ReadonlySet<string> | null>,
    targetRoute: string,
  ): Promise<void> {
    const norm = normalizeRoutePath(targetRoute)
    if (routes.get(norm) !== null && routes.has(norm)) return
    const isByoc = norm.startsWith('/docs/byoc/')
    const manual: CloudManual = isByoc ? 'guides-byoc' : 'guides'
    const slug = norm.replace(/^\/docs(?:\/byoc)?\//, '')
    if (!slug || slug.includes('/')) return

    const contentRoot = isByoc ? 'content/en/byoc' : 'content/en/guides'
    const rec = loaded.snapshot.records.find(r => (r.shared_page?.page || r.slug) === slug)
    const candidates: string[] = []
    if (rec) {
      const nav = loaded.navPathByRecordId.get(rec.record_id)
      if (nav) candidates.push(nav, `${nav}/${slug}`)
    }
    for (const id of loaded.sidebarDocIdsByManual.get(manual) ?? []) {
      if (id === slug || id.endsWith(`/${slug}`)) candidates.push(id)
    }

    for (const candidate of [...new Set(candidates)]) {
      for (const ext of ['.md', '.mdx']) {
        const raw = await this.readFile(`${contentRoot}/${candidate}${ext}`)
        if (raw !== undefined) {
          routes.set(norm, collectPageAnchors(raw))
          return
        }
      }
    }
  }
}

export async function readSharedDocsPageIds(repositoryRoot: string): Promise<Set<string>> {
  const pagesDir = join(resolve(repositoryRoot), 'shared-docs/guides/pages')
  const ids = new Set<string>()
  if (!existsSync(pagesDir)) return ids
  const st = await lstat(pagesDir)
  if (st.isSymbolicLink() || !st.isDirectory()) return ids
  for (const entry of await readdir(pagesDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      ids.add(entry.name)
    }
  }
  return ids
}
