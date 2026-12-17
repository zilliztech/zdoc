import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstat, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative } from 'node:path'
import {currentBatchLifetime} from './evidence'
import { sharedReceiptPath } from '../../core/handoff/source-state'
import { GitShaSchema, RepoPathSchema } from '../../core/updates/envelope'
import { REMOTE_IO_LIMITS as IO } from '../../core/updates/remote'
import {BatchReadError, BATCH_TREE_VISITS, batchRenderCommitSet, parseBatchGitCommit, parseBatchGitTree, stop, type Commit, type TreeEntry} from './batch-git-object'

export {BatchReadError, batchRenderCommitSet, stop} from './batch-git-object'

export function safeReason(error: unknown, fallback: string) {
  return error instanceof BatchReadError ? error.message : fallback
}
function remainingMilliseconds(deadline: number, requestLimit: number) {
  const ms = Math.floor(deadline - performance.now())
  if (ms < 1) stop('OBSERVATION_DEADLINE')
  return Math.min(ms, requestLimit, currentBatchLifetime()?.check() ?? Infinity)
}
function budgetUntil(deadline: () => number) {
  return { gitBytes: 0, receiptBytes: 0, apiBytes: 0, calls: 0,
    remaining() { return remainingMilliseconds(deadline(), IO.requestMilliseconds) } }
}
export function batchBudget() {
  const deadline = performance.now() + IO.inspectionMilliseconds
  return budgetUntil(() => deadline)
}

/** Whole-batch discovery inspects all configured pages and upstream PR history under a bounded 10-minute deadline. */
export function batchDiscoveryBudget() {
  const deadline = performance.now() + 600_000
  return budgetUntil(() => deadline)
}

/** A page keeps one set of byte counters and a deadline below the worker watchdog. */
export function batchPageBudget() {
  const started = performance.now(), pageDeadline = started + 540_000
  let phaseDeadline = started + IO.inspectionMilliseconds
  const deadline = () => Math.min(pageDeadline, phaseDeadline)
  const budget = budgetUntil(deadline)
  return Object.assign(budget, {
    remainingImageTime() { return remainingMilliseconds(deadline(), 120_000) },
    beginPhase() {
      const now = performance.now()
      budget.remaining()
      phaseDeadline = now + IO.inspectionMilliseconds
    },
  })
}
export type BatchBudget = ReturnType<typeof batchBudget>
const traversalLimit = BATCH_TREE_VISITS
const gitCommandBytes = 16 * 1024 * 1024
// Git TOC discovery authenticates a complete navigation-bearing receipt per page.
// Keep these bodies within half the 512 MiB discovery/closure CAS allowance.
// The tree walk, upstream history, command size and shared deadline stay bounded independently.
const gitReadLimits = {gitBytes: IO.objectBytes, receiptBytes: 256 * 1024 ** 2}
type GitReadAccount = keyof typeof gitReadLimits
const fragmentRoot = 'site/en/fragments'
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
export interface RawChange { path: string; before: string | null; after: string | null; beforeMode: string | null; afterMode: string | null }

export class BatchHistory {
  constructor(private readonly commits: Map<string, Commit>, private readonly budget: BatchBudget) {}
  private ancestors(tip: string, excluded = new Set<string>()) {
    const result = new Set<string>(), pending = [tip]
    while (pending.length) {
      this.budget.remaining()
      const oid = pending.pop()!
      if (result.has(oid) || excluded.has(oid)) continue
      result.add(oid)
      for (const parent of this.parents(oid)) pending.push(parent)
    }
    return result
  }
  parents(oid: string) { return (this.commits.get(oid) ?? stop('SOURCE_NOT_ANCESTOR')).parents }
  has(oid: string) { return this.commits.has(oid) }
  isAncestor(ancestor: string, descendant: string) {
    if (!this.commits.has(ancestor) || !this.commits.has(descendant)) return false
    if (ancestor === descendant) { this.budget.remaining(); return true }
    const visited = new Set<string>(), pending = [descendant]
    while (pending.length) {
      this.budget.remaining()
      const oid = pending.pop()!
      if (oid === ancestor) return true
      if (visited.has(oid)) continue
      visited.add(oid)
      for (const parent of this.parents(oid)) pending.push(parent)
    }
    return false
  }
  range(from: string, to: string) {
    if (from === to) { this.parents(to); return [] }
    if (!this.ancestors(to).has(from)) stop('SOURCE_NOT_ANCESTOR')
    return [...this.ancestors(to, this.ancestors(from))]
  }
  records() {return [...this.commits].map(([oid, value]) => ({oid, parents: [...value.parents]})).sort((a, b) => a.oid < b.oid ? -1 : a.oid > b.oid ? 1 : 0)}
  /** Additional merge edges needed to connect the lock to the target along an authenticated path.
   * Prefer first parents. The caller separately inspects every range member's first-parent delta. */
  lockSideParents(from: string, to: string, members: Set<string>) {
    const next = new Map<string, string>(), pending = [{ parent: to, child: to }]
    while (pending.length) {
      this.budget.remaining()
      const { parent, child } = pending.pop()!
      if (next.has(parent)) continue
      next.set(parent, child)
      if (parent === from) break
      for (const predecessor of [...this.parents(parent)].reverse()) {
        if (predecessor === from || members.has(predecessor)) pending.push({ parent: predecessor, child: parent })
      }
    }
    const extra = new Map<string, string>()
    for (let parent = from; parent !== to;) {
      const child = next.get(parent) ?? stop('SOURCE_NOT_ANCESTOR')
      if (this.parents(child)[0] !== parent) extra.set(child, parent)
      parent = child
    }
    return extra
  }
  importedBaseParents(oid: string, introduction: string, base: string) {
    const side = this.parents(oid).slice(1)
    if (oid === introduction || !side.length) return []
    const parents = this.parents(introduction)
    const baseHistory = this.ancestors(parents.length > 1 ? parents[0] : base)
    return side.filter(parent => baseHistory.has(parent))
  }
  /** merge_commit_sha is the merge, squash or last rebased commit on the base branch. */
  introduces(oid: string, merge: string, base: string, head: string, count: number) {
    if (!this.commits.has(merge)) return false
    const parents = this.parents(merge)
    if (parents.length > 1) {
      if (!parents.slice(1).includes(head)) return false
      return oid === merge || !this.ancestors(parents[0]).has(oid) && this.ancestors(head).has(oid)
    }
    if (oid === merge) return true
    // For a rebase the rewritten range ends at merge. The association API must also identify this exact commit.
    let cursor = merge
    let found = false
    for (let index = 0; index < count; index++) {
      this.budget.remaining()
      if (this.parents(cursor).length !== 1) return false
      found ||= cursor === oid
      cursor = this.parents(cursor)[0]
    }
    return found && cursor === base
  }
}

/** No worktree reads, checkout, network protocol, lazy fetch, filter, text conversion or replacement object. */
export class BatchGitStore {
  private stamp = ''
  private commits = new Map<string, Commit>()
  private trees = new Map<string, Map<string, TreeEntry>>()
  private blobs = new Map<string, Buffer>()
  private regularObjects = new Set<string>()
  private proofObjects = new Map<string, {kind: 'commit' | 'tree' | 'blob'; bytes: Buffer}>()
  private readQueue = Promise.resolve()
  private constructor(private readonly root: string, private readonly spelling: string, private readonly budget: BatchBudget,
    private readonly localCandidateGit?: string) {}
  static async open(root: string, budget: BatchBudget, localCandidateGit?: string) {
    if (localCandidateGit !== undefined && !isAbsolute(localCandidateGit)) stop('GIT_METADATA_INVALID')
    const store = new BatchGitStore(await realpath(root), root, budget, localCandidateGit)
    store.stamp = await store.fingerprint()
    return store
  }
  private run(args: string[], input?: string, account: GitReadAccount = 'gitBytes'): Promise<Buffer> {
    // Reserve against the same aggregate byte budget when historical renders overlap.
    const next = this.readQueue.then(() => this.runBounded(args, input, account))
    this.readQueue = next.then(() => undefined, () => undefined)
    return next
  }
  private runBounded(args: string[], input: string | undefined, account: GitReadAccount): Promise<Buffer> {
    if (this.localCandidateGit && ++this.budget.calls > IO.calls) stop('GIT_BYTE_LIMIT')
    const limit = gitReadLimits[account]
    const exhausted = account === 'receiptBytes' ? 'GIT_RECEIPT_BYTE_LIMIT' : 'GIT_BYTE_LIMIT'
    const maximum = Math.min(gitCommandBytes, limit - this.budget[account])
    if (maximum < 1) stop(exhausted)
    const timeout = this.budget.remaining()
    return new Promise((resolve, reject) => {
      const child = execFile(this.localCandidateGit ?? 'git', ['--no-replace-objects', '-c', 'core.commitGraph=false', '-C', this.root, ...args], {
        env: { PATH: process.env.PATH, LC_ALL: 'C', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
          GIT_ALLOW_PROTOCOL: '', GIT_NO_LAZY_FETCH: '1', GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0' },
        encoding: 'buffer', timeout, maxBuffer: maximum, signal: currentBatchLifetime()?.signal,
      }, (error, stdout) => {
        this.budget[account] += stdout.length
        if (error || this.budget[account] > limit) {
          const reason = error?.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' || this.budget[account] >= limit ? exhausted : 'GIT_OBJECT_UNAVAILABLE'
          reject(new BatchReadError(reason))
        } else resolve(stdout)
      })
      child.stdin?.on('error', () => { /* exit callback reports the read failure */ })
      child.stdin?.end(input)
    })
  }
  private async fingerprint() {
    if (await realpath(this.spelling) !== this.root) stop('GIT_METADATA_CHANGED')
    const raw = await this.run(['rev-parse', '--path-format=absolute', '--git-dir', '--git-common-dir', '--is-shallow-repository'])
    const [gitdir, common, shallow, end, ...extra] = utf8.decode(raw).split('\n')
    if (shallow !== 'false' || end !== '' || extra.length) stop('GIT_METADATA_INVALID')
    const metadata: unknown[] = []
    async function identify(path: string, kind: 'dir' | 'pointer' | 'absent') {
      const stat = await lstat(path).catch(error => { if (error.code === 'ENOENT') return null; throw error })
      if (!stat) { if (kind === 'dir') stop('GIT_METADATA_INVALID'); metadata.push([path, null]); return null }
      if (kind === 'absent' || stat.isSymbolicLink() || await realpath(path) !== path ||
          (kind === 'dir' ? !stat.isDirectory() : !stat.isFile() && !stat.isDirectory())) stop('GIT_METADATA_INVALID')
      metadata.push([path, stat.dev, stat.ino, stat.mode, ...(stat.isFile() ? [stat.size, stat.ctimeMs] : [])])
      return stat
    }
    for (const dir of new Set([this.root, gitdir, common, join(common, 'objects')])) await identify(dir, 'dir')
    const pointer = await identify(join(this.root, '.git'), 'pointer')
    if (!pointer && this.root !== gitdir) stop('GIT_METADATA_INVALID')
    for (const name of ['commondir', 'gitdir']) await identify(join(gitdir, name), 'pointer')
    for (const path of ['info/grafts', 'shallow']) await identify(join(common, path), 'absent')
    if (this.localCandidateGit) {
      // A private candidate reads the examined store only. Do not allow an
      // ambient Git alternate or worktree configuration to redirect its reads.
      for (const path of ['objects/info', 'objects/pack']) await identify(join(common, path), 'dir')
      for (const path of ['objects/info/alternates', 'objects/info/http-alternates']) await identify(join(common, path), 'absent')
      for (const name of ['config', 'config.worktree']) for (const dir of new Set([common, gitdir])) await identify(join(dir, name), 'pointer')
      if (gitdir !== common) for (const name of ['info/grafts', 'shallow']) await identify(join(gitdir, name), 'absent')
    }
    if ((await this.run(['for-each-ref', '--count=1', '--format=%(objectname)', 'refs/replace/'])).length) stop('GIT_METADATA_INVALID')
    return JSON.stringify(metadata)
  }
  async verify() { if (await this.fingerprint() !== this.stamp) stop('GIT_METADATA_CHANGED') }

  private async objects(kind: 'commit' | 'tree' | 'blob', ids: string[], account: GitReadAccount = 'gitBytes') {
    if (ids.some(id => !GitShaSchema.safeParse(id).success)) stop('GIT_OBJECT_INVALID')
    const bytes = await this.run(['cat-file', '--batch'], ids.join('\n') + '\n', account)
    let at = 0
    const values = ids.map(id => {
      const end = bytes.indexOf(10, at)
      if (end < at) stop('GIT_OBJECT_UNAVAILABLE')
      const [name, type, size, ...extra] = bytes.subarray(at, end).toString('ascii').split(' ')
      if (name !== id || type !== kind || !/^(?:0|[1-9][0-9]*)$/.test(size) || extra.length) stop('GIT_OBJECT_UNAVAILABLE')
      at = end + 1
      const data = bytes.subarray(at, at + Number(size)); at += data.length
      if (data.length !== Number(size) || bytes[at++] !== 10 ||
          createHash('sha1').update(kind + ' ' + size + '\0').update(data).digest('hex') !== id) stop('GIT_OBJECT_INVALID')
      this.proofObjects.set(id, {kind, bytes: Buffer.from(data)})
      return data
    })
    if (at !== bytes.length) stop('GIT_OBJECT_INVALID')
    this.budget.remaining()
    return values
  }
  async read(oid: string, kind: 'commit' | 'tree' | 'blob') {
    this.budget.remaining()
    const cached = this.proofObjects.get(oid)
    if (cached && cached.kind !== kind) stop('GIT_OBJECT_INVALID')
    return Buffer.from(cached?.bytes ?? (await this.objects(kind, [oid]))[0])
  }

  async verifyCandidatePins(master: string, dev: string, checkLocalDev: boolean) {
    if (!this.localCandidateGit) stop('GIT_METADATA_INVALID')
    await this.verify()
    const refs = ['HEAD^{commit}', ...(checkLocalDev ? ['refs/heads/dev^{commit}'] : [])]
    const observed = utf8.decode(await this.run(['rev-parse', '--verify', refs[0]])).trim()
    if (observed !== master || checkLocalDev && utf8.decode(await this.run(['rev-parse', '--verify', refs[1]])).trim() !== dev) stop('BATCH_PIN_CHANGED')
    // Read both exact commit objects anew. Observed D is independently checked
    // against the production ref by the coordinator, and may not be a local ref.
    for (const oid of new Set([master, dev])) await this.objects('commit', [oid])
  }

  /** Hash-checked raw objects observed by this store; never reconstructed from a public report. */
  evidenceObjects() {return [...this.proofObjects].map(([oid, value]) => ({oid, kind: value.kind, bytes: Buffer.from(value.bytes)}))}
  private async loadCommits(ids: string[]) {
    const missing = ids.filter(id => !this.commits.has(id))
    if (!missing.length) return
    const bodies = await this.objects('commit', missing)
    bodies.forEach((bytes, i) => {
      this.commits.set(missing[i], parseBatchGitCommit(bytes))
    })
  }
  async history(target: string) {
    GitShaSchema.parse(target)
    // rev-list supplies batching hints only. Every edge below comes from a hashed commit;
    // a truncated/corrupt index cannot silently erase a branch from the range.
    const raw = await this.run(['rev-list', '--max-count=' + (traversalLimit + 1), target])
    const ids = raw.toString('ascii').split('\n')
    if (ids.pop() !== '' || ids[0] !== target || ids.length > traversalLimit) stop('SOURCE_HISTORY_LIMIT')
    for (let at = 0; at < ids.length; at += 2048) await this.loadCommits(ids.slice(at, at + 2048))
    const graph = new Map(ids.map(id => [id, this.commits.get(id)!]))
    const reachable = new Set<string>(), pending = [target]
    while (pending.length) {
      const oid = pending.pop()!
      if (reachable.has(oid)) continue
      reachable.add(oid)
      const commit = graph.get(oid) ?? stop('SOURCE_HISTORY_INCOMPLETE')
      for (const parent of commit.parents) pending.push(parent)
    }
    if (reachable.size !== graph.size) stop('SOURCE_HISTORY_INCOMPLETE')
    return new BatchHistory(graph, this.budget)
  }
  /** Compact proof with one big-endian length and raw commit body per ordered row. */
  commitProof(history: readonly {oid: string}[]) {
    const parts: Buffer[] = []
    for (const {oid} of history) {
      this.budget.remaining()
      const object = this.proofObjects.get(oid)
      if (!object || object.kind !== 'commit') stop('SOURCE_HISTORY_INCOMPLETE')
      const size = Buffer.alloc(4)
      size.writeUInt32BE(object.bytes.length)
      parts.push(size, object.bytes)
    }
    return Buffer.concat(parts)
  }
  private async prefetchObjects(kind: 'tree' | 'blob', ids: Iterable<string>) {
    const missing = [...new Set(ids)].filter(oid => {
      if (!GitShaSchema.safeParse(oid).success) stop('GIT_OBJECT_INVALID')
      const existing = this.proofObjects.get(oid)
      if (existing && existing.kind !== kind) stop('GIT_OBJECT_INVALID')
      return !existing
    })
    for (let at = 0; at < missing.length; at += 1024) {
      const chunk = missing.slice(at, at + 1024)
      if (chunk.length === 1) {
        await this.objects(kind, chunk)
        continue
      }
      // Size hints only group requests. The separately authenticated bodies populate the cache.
      const hints = await this.run(['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], chunk.join('\n') + '\n')
      const lines = hints.toString('latin1').split('\n')
      if (lines.pop() !== '' || lines.length !== chunk.length) stop('GIT_OBJECT_UNAVAILABLE')
      let batch: string[] = [], bytes = 0
      for (const [index, line] of lines.entries()) {
        const match = /^([a-f0-9]{40}) (tree|blob) (0|[1-9][0-9]*)$/.exec(line)
        if (!match || match[1] !== chunk[index] || match[2] !== kind) stop('GIT_OBJECT_UNAVAILABLE')
        const frameBytes = Number(match[3]) + line.length + 2
        if (!Number.isSafeInteger(frameBytes) || frameBytes > gitCommandBytes) stop('GIT_BYTE_LIMIT')
        if (bytes + frameBytes > gitCommandBytes) {
          await this.objects(kind, batch)
          batch = []; bytes = 0
        }
        batch.push(match[1]); bytes += frameBytes
      }
      await this.objects(kind, batch)
    }
  }
  private async loadTrees(ids: Set<string>) {
    const missing = [...ids].filter(oid => !this.trees.has(oid))
    await this.prefetchObjects('tree', missing)
    for (const oid of missing) this.trees.set(oid, parseBatchGitTree(this.proofObjects.get(oid)!.bytes))
  }
  private async tree(oid: string) {
    if (!this.trees.has(oid)) await this.loadTrees(new Set([oid]))
    return this.trees.get(oid)!
  }
  private async entriesAt(commits: readonly string[], path: string, recordTree?: (oid: string, bytes: Buffer) => void) {
    RepoPathSchema.parse(path)
    for (let at = 0; at < commits.length; at += 256) await this.loadCommits(commits.slice(at, at + 256))
    let entries: (TreeEntry | undefined)[] = commits.map(commit => ({ mode: '40000', oid: this.commits.get(commit)!.tree }))
    for (const part of path.split('/')) {
      const trees = new Set<string>()
      for (const entry of entries) if (entry) {
        if (entry.mode !== '40000') stop('GIT_PATH_TYPE_INVALID')
        trees.add(entry.oid)
      }
      await this.loadTrees(trees)
      if (recordTree) for (const oid of trees) recordTree(oid, this.proofObjects.get(oid)!.bytes)
      entries = entries.map(entry => entry && this.trees.get(entry.oid)!.get(part))
    }
    return entries
  }
  private async entry(commit: string, path: string) {
    const [entry] = await this.entriesAt([commit], path)
    return entry
  }
  async rootTree(commit: string) {
    await this.loadCommits([commit])
    return this.commits.get(commit)!.tree
  }
  async directory(commit: string, path: string) {
    const entry = await this.entry(commit, path)
    if (!entry || entry.mode !== '40000') stop('GIT_PATH_TYPE_INVALID')
    return this.tree(entry.oid)
  }
  /** Complete inventory from hash-checked trees. Absence is meaningful only after this walk succeeds. */
  async inventory(commit: string, root: string): Promise<{path: string; oid: string; mode: '100644' | '100755'}[]> {
    const entry = await this.entry(commit, root)
    if (!entry) return []
    if (entry.mode !== '40000') stop('GIT_PATH_TYPE_INVALID')
    return this.inventoryTree(root, entry.oid)
  }
  async sourceInventory(commit: string, recordTree: (oid: string, bytes: Buffer) => void) {
    const [entry] = await this.entriesAt([commit], 'site/en', recordTree)
    if (entry && entry.mode !== '40000') stop('GIT_PATH_TYPE_INVALID')
    const treeOid = this.commits.get(commit)!.tree
    return {treeOid, commitBytes: this.proofObjects.get(commit)!.bytes,
      entries: entry ? await this.inventoryTree('site/en', entry.oid, recordTree) : []}
  }
  async recordPathTrees(commit: string, path: string, recordTree: (oid: string, bytes: Buffer) => void) {
    const [entry] = await this.entriesAt([commit], path, recordTree)
    return entry
  }
  /** Fetch shared directory objects in bounded batches; each inventory still follows its full commit path. */
  async prefetchSourceInventoryTrees(commits: readonly string[]) {
    const roots = await this.entriesAt(commits, 'site/en')
    let frontier = new Set<string>()
    for (const root of roots) {
      if (!root) continue
      if (root.mode !== '40000') stop('GIT_PATH_TYPE_INVALID')
      frontier.add(root.oid)
    }
    const visited = new Set<string>()
    while (frontier.size) {
      this.budget.remaining()
      if (frontier.size + visited.size > traversalLimit) stop('SOURCE_TREE_LIMIT')
      await this.loadTrees(frontier)
      const next = new Set<string>()
      for (const oid of frontier) visited.add(oid)
      for (const oid of frontier) for (const child of this.trees.get(oid)!.values()) {
        if (child.mode === '40000' && !visited.has(child.oid)) next.add(child.oid)
      }
      frontier = next
    }
  }
  async readVerifiedBlobs(ids: readonly string[]) {
    await this.prefetchObjects('blob', ids)
    return new Map(ids.map(oid => [oid, Buffer.from(this.proofObjects.get(oid)!.bytes)]))
  }
  async sourceInventoryHas(commit: string, path: string) {
    let entry: TreeEntry = {mode: '40000', oid: this.commits.get(commit)!.tree}
    for (const component of path.split('/')) {
      if (entry?.mode !== '40000') return false
      entry = (await this.tree(entry.oid)).get(component)
    }
    return entry?.mode === '100644' || entry?.mode === '100755'
  }
  private async inventoryTree(root: string, oid: string, recordTree?: (oid: string, bytes: Buffer) => void) {
    // Prefetch all nested tree objects level by level so directory walks amortize git cat-file startup.
    let frontier = new Set<string>([oid])
    const prefetched = new Set<string>()
    while (frontier.size) {
      this.budget.remaining()
      if (frontier.size + prefetched.size > traversalLimit) stop('SOURCE_TREE_LIMIT')
      await this.loadTrees(frontier)
      const next = new Set<string>()
      for (const treeOid of frontier) prefetched.add(treeOid)
      for (const treeOid of frontier) for (const child of this.trees.get(treeOid)!.values()) {
        if (child.mode === '40000' && !prefetched.has(child.oid)) next.add(child.oid)
      }
      frontier = next
    }
    const entries: {path: string; oid: string; mode: '100644' | '100755'}[] = []
    let visits = 0
    const walk = async (path: string, oid: string) => {
      const tree = await this.tree(oid)
      recordTree?.(oid, this.proofObjects.get(oid)!.bytes)
      for (const [name, value] of tree) {
        this.budget.remaining()
        if (++visits > traversalLimit) stop('SOURCE_TREE_LIMIT')
        const child = path + '/' + name
        if (value.mode === '40000') await walk(child, value.oid)
        else if (value.mode === '100644' || value.mode === '100755') entries.push({path: child, oid: value.oid, mode: value.mode})
        else stop('GIT_PATH_TYPE_INVALID')
      }
    }
    await walk(root, oid)
    return entries.sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)))
  }
  private async blob(entry: TreeEntry) {
    if (!['100644', '100755'].includes(entry.mode)) stop('GIT_PATH_TYPE_INVALID')
    if (!this.blobs.has(entry.oid)) {
      const cached = this.proofObjects.get(entry.oid)
      if (cached && cached.kind !== 'blob') stop('GIT_OBJECT_INVALID')
      this.blobs.set(entry.oid, cached ? Buffer.from(cached.bytes) : (await this.objects('blob', [entry.oid]))[0])
    }
    return { oid: entry.oid, bytes: this.blobs.get(entry.oid)! }
  }
  async regularOid(commit: string, path: string) {
    const entry = await this.entry(commit, path)
    if (!entry || !['100644', '100755'].includes(entry.mode)) stop('GIT_PATH_TYPE_INVALID')
    if (!this.regularObjects.has(entry.oid)) {
      const raw = await this.run(['cat-file', '--batch-check=%(objectname) %(objecttype)'], entry.oid + '\n')
      if (raw.toString('ascii') !== entry.oid + ' blob\n') stop('GIT_OBJECT_UNAVAILABLE')
      this.regularObjects.add(entry.oid)
    }
    return entry.oid
  }
  /** Only receipt bodies use this allowance. An absent tree entry is the sole negative result. */
  async optionalGuidesReceipt(commit: string, pageId: string) {
    const entry = await this.entry(commit, sharedReceiptPath('guides', pageId))
    if (!entry) return null
    if (!['100644', '100755'].includes(entry.mode)) stop('GIT_PATH_TYPE_INVALID')
    // Keep the authenticated bytes in the replay proof, without a second long-lived blob copy.
    const cached = this.proofObjects.get(entry.oid)
    if (cached && cached.kind !== 'blob') stop('GIT_OBJECT_INVALID')
    const bytes = cached ? Buffer.from(cached.bytes) : (await this.objects('blob', [entry.oid], 'receiptBytes'))[0]
    return {oid: entry.oid, bytes}
  }
  async guidesReceipt(commit: string, pageId: string, path: string) {
    if (path !== sharedReceiptPath('guides', pageId)) stop('GIT_RECEIPT_PATH_MISMATCH')
    return await this.optionalGuidesReceipt(commit, pageId) ?? stop('GIT_PATH_MISSING')
  }
  async optionalFile(commit: string, path: string) {
    const entry = await this.entry(commit, path)
    return entry ? this.blob(entry) : null
  }
  async regularIdentity(commit: string, path: string) {
    const entry = await this.entry(commit, path)
    if (!entry || (entry.mode !== '100644' && entry.mode !== '100755')) return null
    await this.blob(entry)
    return {mode: entry.mode, oid: entry.oid}
  }
  async file(commit: string, path: string) { return await this.optionalFile(commit, path) ?? stop('GIT_PATH_MISSING') }

  async measureFragmentSnapshots(commits: readonly string[]) {
    const snapshots: {commit: string; bytes: number; count: number}[] = []
    const byTree = new Map<string, {bytes: number; count: number}>()
    const roots = await this.entriesAt(commits, fragmentRoot)
    for (const [index, root] of roots.entries()) {
      this.budget.remaining()
      const commit = commits[index]
      if (!root) {
        snapshots.push({commit, bytes: 0, count: 1})
        continue
      }
      if (root.mode !== '40000') stop('GIT_PATH_TYPE_INVALID')
      let measured = byTree.get(root.oid)
      if (!measured) {
        const entries = (await this.inventoryTree(fragmentRoot, root.oid)).filter(entry => entry.path.endsWith('.md'))
        const directories = new Set(['.'])
        let bytes = 0
        for (const entry of entries) {
          const raw = await this.blob(entry)
          // Match the worker reader's UTF-8 replacement-character expansion.
          bytes += Buffer.byteLength(raw.bytes.toString('utf8'))
          for (let path = dirname(entry.path.slice('site/en/'.length)); path !== '.'; path = dirname(path)) directories.add(path)
        }
        measured = {bytes, count: entries.length + directories.size}
        byTree.set(root.oid, measured)
      }
      snapshots.push({commit, ...measured})
    }
    return snapshots
  }

  /** Walk changed subtrees from both authenticated roots. Report regular-file transitions and hash both endpoint blobs. */
  delta(from: string | null, to: string): Promise<RawChange[]> {
    return this.walkDelta(from, to, 'verify-blobs')
  }

  /** Read-only scope evidence: a verified Git tree binds the name, mode and object ID, even
   * when a separate local blob is unavailable. This does not certify the contents of that blob. */
  treeIdentityDelta(from: string | null, to: string): Promise<RawChange[]> {
    return this.walkDelta(from, to, 'tree-identities')
  }

  private async walkDelta(from: string | null, to: string, evidence: 'verify-blobs' | 'tree-identities'): Promise<RawChange[]> {
    await this.loadCommits(from ? [from, to] : [to])
    const changes: RawChange[] = []
    let visits = 0
    const walk = async (prefix: string, before?: string, after?: string) => {
      if (before === after) return
      const left = before ? await this.tree(before) : new Map<string, TreeEntry>()
      const right = after ? await this.tree(after) : new Map<string, TreeEntry>()
      for (const name of new Set([...left.keys(), ...right.keys()])) {
        this.budget.remaining()
        if (++visits > traversalLimit) stop('SOURCE_TREE_LIMIT')
        const path = prefix + name, a = left.get(name), b = right.get(name)
        if (a?.oid === b?.oid && a?.mode === b?.mode) continue
        if (a?.mode === '40000' || b?.mode === '40000') {
          if (a && b && a.mode !== b.mode) stop('GIT_PATH_TYPE_INVALID')
          await walk(path + '/', a?.oid, b?.oid); continue
        }
        for (const entry of [a, b]) {
          if (!entry) continue
          if (evidence === 'verify-blobs') await this.blob(entry)
          else if (!['100644', '100755'].includes(entry.mode)) stop('GIT_PATH_TYPE_INVALID')
        }
        changes.push({ path, before: a?.oid ?? null, after: b?.oid ?? null, beforeMode: a?.mode ?? null, afterMode: b?.mode ?? null })
      }
    }
    await walk('', from ? this.commits.get(from)!.tree : undefined, this.commits.get(to)!.tree)
    return changes
  }
}

import {mkdir, writeFile, statfs} from 'node:fs/promises'
import {dirname} from 'node:path'
import {batchAllocatedTree, checkBatchAllocation, reserveBatchAllocation, type EvidenceStore} from './evidence'
import {detectGuidesControlPlaneSource, GUIDES_TOC_DIR} from '../toc-guides-store'
const exportBlobLimit = 32 * 1024 * 1024
const exportBatchBytes = 4 * 1024 * 1024
async function verifyExportParent(parent: string, root: string) {
  for (let cursor = parent; ; cursor = dirname(cursor)) {
    const stat = await lstat(cursor).catch(error => {
      if (error.code === 'ENOENT') return null
      throw error
    })
    if (stat) {
      if (!stat.isDirectory() || await realpath(cursor) !== cursor) stop('BATCH_EXPORT_INVALID')
      return
    }
    if (cursor === root) stop('BATCH_EXPORT_INVALID')
  }
}
async function exportRead(repository: string, args: string[], maximum = exportBlobLimit, input?: string): Promise<Buffer> {
  const lifetime = currentBatchLifetime()
  const timeout = Math.min(30_000, lifetime?.check() ?? 30_000)
  return new Promise((resolve, reject) => {
    const child = execFile('git', ['--no-replace-objects', '-C', repository, ...args], {
      env: {PATH: process.env.PATH, LC_ALL: 'C', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_ALLOW_PROTOCOL: '', GIT_NO_LAZY_FETCH: '1', GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0'},
      timeout, signal: lifetime?.signal, encoding: 'buffer', maxBuffer: maximum}, (error, stdout) => {
      if (error) reject(error)
      else resolve(stdout)
    })
    child.stdin?.once('error', reject)
    child.stdin?.end(input)
  })
}
export async function measureBatchExport(repository: string, commit: string, roots: string[]) {
  if (!GitShaSchema.safeParse(commit).success) stop('BATCH_EXPORT_INVALID')
  const listing = await exportRead(repository, ['ls-tree', '-r', '-l', '-z', commit, '--', ...roots])
  const entries = utf8.decode(listing).split('\0').filter(Boolean).map(line => {
    const match = /^(100644|100755) blob ([a-f0-9]{40}) +([0-9]+)\t([^\0]+)$/.exec(line)
    if (!match || !RepoPathSchema.safeParse(match[4]).success) stop('BATCH_EXPORT_INVALID')
    const bytes = Number(match[3])
    if (!Number.isSafeInteger(bytes) || bytes > exportBlobLimit) stop('BATCH_EXPORT_BLOB_LIMIT')
    return {oid: match[2], bytes, path: match[4]}
  })
  if (!entries.length || entries.length > 20_000) stop('BATCH_EXPORT_ENTRY_LIMIT')
  const directories = new Set(['.'])
  for (const entry of entries) for (let p = dirname(entry.path); p !== '.'; p = dirname(p)) directories.add(p)
  return {entries, bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0), count: entries.length + directories.size}
}

/** Endpoint observations retain one snapshot per distinct commit concurrently. */
export async function measureBatchFragmentSnapshots(repository: string, commits: readonly string[]) {
  const store = await BatchGitStore.open(repository, batchBudget())
  let bytes = 0, count = 0
  const distinct = [...new Set(commits)]
  for (const measured of await store.measureFragmentSnapshots(distinct)) {
    bytes += measured.bytes; count += measured.count
  }
  await store.verify()
  return {bytes, count, snapshots: distinct.length}
}
export const BATCH_HISTORICAL_WINDOW = 4
/** Endpoints dispose before intermediate rendering. Reserve the largest possible
 * window of intermediate snapshots in addition to the live M/D exports. */
export async function measureBatchRenderFragments(repository: string, commits: readonly string[]) {
  if (commits.length !== 3) stop('BATCH_FRAGMENT_BINDING_INVALID')
  const [current, oldNext, target] = commits
  const store = await BatchGitStore.open(repository, batchBudget())
  const history = await store.history(target)
  const required = batchRenderCommitSet(history.records(), current, oldNext, target)
  const endpoints = [...new Set(commits)], intermediate = required.filter(commit => !endpoints.includes(commit))
  const measured = await store.measureFragmentSnapshots([...endpoints, ...intermediate])
  let endpointBytes = 0, endpointCount = 0
  for (const endpoint of measured.slice(0, endpoints.length)) {
    endpointBytes += endpoint.bytes; endpointCount += endpoint.count
  }
  const intermediates = measured.slice(endpoints.length)
  const peak = (field: 'bytes' | 'count') => intermediates.map(snapshot => snapshot[field])
    .sort((a, b) => b - a).slice(0, BATCH_HISTORICAL_WINDOW).reduce((sum, value) => sum + value, 0)
  await store.verify()
  return {bytes: Math.max(endpointBytes, peak('bytes')), count: Math.max(endpointCount, peak('count')),
    snapshots: endpoints.length + intermediates.length, endpoints: {bytes: endpointBytes, count: endpointCount}, intermediates}
}
type BatchContentStores = {masterRepository: string; master: string; devRepository: string; dev: string; sourceRepository: string}

/** Each simultaneous worker owns separate exports and fragment snapshots, even
 * for identical Git objects. Check their combined peak before launching any of
 * them. The coordinator waits for every child to exit before retaining CAS. */
export async function reserveBatchContentWindow(store: EvidenceStore, inputs: BatchContentStores, pages: readonly (readonly string[])[]) {
  if (pages.length < 1 || pages.length > 2 || pages.some(commits => commits.length !== 3)) stop('BATCH_CONTENT_WINDOW_INVALID')
  const controlPlaneSource = detectGuidesControlPlaneSource({
    masterRepository: inputs.masterRepository,
    masterCommit: inputs.master,
    devRepository: inputs.devRepository,
    devCommit: inputs.dev,
  })
  const master = await measureBatchExport(inputs.masterRepository, inputs.master, [
    'shared-docs/guides',
    'config/guides/en',
    ...(controlPlaneSource === 'git-toc' ? [GUIDES_TOC_DIR, 'cloud-docs/guides/pages'] : []),
  ])
  const dev = await measureBatchExport(inputs.devRepository, inputs.dev, ['content/en/guides', 'content/en/byoc',
    'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json', 'generated/en/manifests/shared-pages/guides/active.json'])
  let bytes = pages.length * (master.bytes + dev.bytes)
  let entries = pages.length * (master.count + dev.count + 4)
  const fragments = []
  for (const commits of pages) {
    const peak = await measureBatchRenderFragments(inputs.sourceRepository, commits)
    bytes += peak.bytes
    entries += peak.count
    fragments.push(peak)
  }
  await reserveBatchAllocation(store, bytes, entries)
  return {master, dev, fragments}
}
export async function reserveBatchContentAllocation(store: EvidenceStore, inputs: BatchContentStores & {commits: readonly string[]}) {
  if (inputs.commits.length !== 3) stop('BATCH_FRAGMENT_BINDING_INVALID')
  const {master, dev, fragments: [fragments]} = await reserveBatchContentWindow(store, inputs, [inputs.commits])
  return {master, dev, fragments}
}
/** Bound the whole export, then reserve each chunk from the physical tree.
 * Check free space before each exclusive file creation. */
export async function exportBatchTree(repository: string, commit: string, roots: string[], destination: string, ownedRoot: string) {
  const measured = await measureBatchExport(repository, commit, roots)
  const physicalRoot = await realpath(ownedRoot)
  const rootIdentity = await lstat(physicalRoot)
  if (!rootIdentity.isDirectory()) stop('BATCH_EXPORT_INVALID')
  const destinationPath = join(physicalRoot, relative(ownedRoot, destination))
  if (!destinationPath.startsWith(physicalRoot + '/')) stop('BATCH_EXPORT_INVALID')
  const reserve = async (bytes: number, entries: number) => {
    const currentRoot = await lstat(physicalRoot)
    if (!currentRoot.isDirectory() || currentRoot.dev !== rootIdentity.dev || currentRoot.ino !== rootIdentity.ino)
      stop('BATCH_EXPORT_INVALID')
    const fs = await statfs(physicalRoot, {bigint: true})
    checkBatchAllocation({available: Number(fs.bavail * fs.bsize), blockSize: Number(fs.bsize), existing: await batchAllocatedTree(physicalRoot)}, bytes, entries)
  }
  await reserve(measured.bytes, measured.count)
  // Amortize process startup without retaining the entire export in memory.
  // A single large blob keeps the original per-blob limit, plus its exact frame.
  for (let offset = 0; offset < measured.entries.length;) {
    const frames = []
    let batchBytes = 0
    while (offset < measured.entries.length && frames.length < 1024) {
      const entry = measured.entries[offset]
      const header = Buffer.from(`${entry.oid} blob ${entry.bytes}\n`, 'ascii')
      const frameBytes = header.length + entry.bytes + 1
      if (frames.length && batchBytes + frameBytes > exportBatchBytes) break
      frames.push({entry, header})
      batchBytes += frameBytes
      offset++
    }
    const raw = await exportRead(repository, ['cat-file', '--batch'], batchBytes,
      frames.map(({entry}) => entry.oid).join('\n') + '\n')
    if (raw.length !== batchBytes) stop('BATCH_EXPORT_BINDING_INVALID')
    // Summing each path's full depth conservatively charges new directories even if they are shared.
    await reserve(frames.reduce((sum, {entry}) => sum + entry.bytes, 0),
      frames.reduce((sum, {entry}) => sum + entry.path.split('/').length, 1))
    let at = 0
    for (const {entry, header} of frames) {
      const start = at + header.length, end = start + entry.bytes
      const bytes = raw.subarray(start, end)
      if (!raw.subarray(at, start).equals(header) || raw[end] !== 10 ||
          createHash('sha1').update(`blob ${entry.bytes}\0`).update(bytes).digest('hex') !== entry.oid) stop('BATCH_EXPORT_BINDING_INVALID')
      currentBatchLifetime()?.check()
      const fs = await statfs(physicalRoot, {bigint: true})
      checkBatchAllocation({available: Number(fs.bavail * fs.bsize), blockSize: Number(fs.bsize), existing: 0}, bytes.length, entry.path.split('/').length)
      const target = join(destinationPath, entry.path), parent = dirname(target)
      await verifyExportParent(parent, physicalRoot)
      await mkdir(parent, {recursive: true, mode: 0o700})
      if (await realpath(parent) !== parent) stop('BATCH_EXPORT_INVALID')
      await writeFile(target, bytes, {flag: 'wx', mode: 0o600})
      at = end + 1
    }
  }
  await reserve(0, 1)
  return measured.entries.length
}

/** Fixed boundary rechecks only. No caller-selected ref, child credential or
 * unbounded read session is needed after discovery has proved the ancestry. */
export async function recheckBatchStoreHeads(repository: string, pins: {master: string; dev: string}) {
  for (const [branch, expected] of [['master', pins.master], ['dev', pins.dev]]) {
    const raw = await exportRead(repository, ['rev-parse', '--verify', `refs/heads/${branch}^{commit}`], 41)
    if (!raw.equals(Buffer.from(expected + '\n'))) stop('BATCH_PIN_CHANGED')
  }
}
export async function recheckBatchSourceHead(repository: string, expected: string) {
  if (!GitShaSchema.safeParse(expected).success) stop('BATCH_PIN_CHANGED')
  const raw = await exportRead(repository, ['rev-parse', '--verify', 'refs/heads/v3.0.x^{commit}'], 41)
  if (!raw.equals(Buffer.from(expected + '\n'))) stop('BATCH_PIN_CHANGED')
}

/** Hash-addressed read-only custody for a local candidate. It never certifies
 * receiver connectivity or supplies Git with an alternate object directory. */
export async function openLocalBatchBaseline(input: {repository: string; git: string; master: string; dev: string; checkLocalDev: boolean}) {
  const {repository, git, master, dev, checkLocalDev} = input
  const store = await BatchGitStore.open(repository, batchBudget(), git)
  const verifyPins = async (expectedMaster: string, expectedDev: string) => {
    if (expectedMaster !== master || expectedDev !== dev) stop('BATCH_PIN_CHANGED')
    await store.verifyCandidatePins(master, dev, checkLocalDev)
  }
  await verifyPins(master, dev)
  return Object.freeze({verifyPins, read: store.read.bind(store),
    masterTree: () => store.rootTree(master),
    inventory: async () => [...await store.inventory(master, 'config/guides/en'), ...await store.inventory(master, 'shared-docs/guides')]})
}
