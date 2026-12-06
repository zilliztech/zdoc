import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import type { FragmentSnapshot, InspectionReader } from './types'
import type { BatchGitStore } from './updates/batch-source'
import { MilvusDocsReaderError, requireBranch, requireCommit, requirePath } from './reader-errors'

/** Reads local Git objects only; never fetches or changes a checkout or ref. */
export class GitMilvusDocsReader implements InspectionReader {
  constructor(private readonly repository: string) {}

  private async git(args: string[], input?: string): Promise<{ status: number; stdout: string; stderr: string }> {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
      !key.startsWith('GIT_') && key !== 'VDC_JENKINS_PREVIEW_API_TOKEN'))
    Object.assign(env, {
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_ALLOW_PROTOCOL: '',
      GIT_NO_LAZY_FETCH: '1',
      GIT_TERMINAL_PROMPT: '0',
    })
    return new Promise((resolve, reject) => {
      const child = execFile('git', ['--no-replace-objects', '-C', this.repository, ...args],
        { encoding: 'utf8', env, maxBuffer: 16 * 1024 * 1024, timeout: 30_000 }, (error, stdout, stderr) => {
          if (error && (typeof error.code !== 'number' || error.killed)) {
            reject(new MilvusDocsReaderError('GIT_ERROR', error.message))
          } else resolve({ status: error ? error.code as number : 0, stdout, stderr })
        })
      child.stdin?.on('error', () => { /* Process failures are reported by the callback. */ })
      child.stdin?.end(input)
    })
  }
  private async run(args: string[], input?: string): Promise<string> {
    const result = await this.git(args, input)
    if (result.status !== 0) throw new MilvusDocsReaderError('GIT_ERROR', result.stderr.trim() || `Git exited ${result.status}`)
    return result.stdout
  }
  private async commit(commit: string): Promise<void> {
    requireCommit(commit)
    // Batch mode distinguishes a missing object (successful query) from operational failures.
    const result = await this.run(['cat-file', '--batch-check=%(objectname) %(objecttype)'], `${commit}\n`)
    if (result.trim() === `${commit} missing` || (result.startsWith(`${commit} `) && result.trim() !== `${commit} commit`)) {
      throw new MilvusDocsReaderError('MISSING_COMMIT', `Commit not found: ${commit}`)
    }
    if (result.trim() !== `${commit} commit`) throw new MilvusDocsReaderError('GIT_ERROR', 'Unexpected Git object response')
  }
  async readFile(commit: string, path: string): Promise<string> {
    requirePath(path)
    await this.commit(commit)
    const entry = await this.run(['ls-tree', '-z', commit, '--', `:(literal)${path}`])
    const match = /^(100644|100755) blob ([a-f0-9]{40})\t[^\0]+\0$/.exec(entry)
    if (!match) throw new MilvusDocsReaderError('MISSING_FILE', `Regular file not found: ${commit}:${path}`)
    return this.run(['cat-file', 'blob', match[2]])
  }
  async isOnBranch(commit: string, branch: string): Promise<boolean> {
    await this.commit(commit)
    const head = await this.trackedHead(branch)
    return this.ancestor(commit, head)
  }
  async trackedHead(branch: string): Promise<string> {
    requireBranch(branch)
    const ref = `refs/heads/${branch}`
    const result = await this.git(['show-ref', '--verify', '--quiet', ref])
    if (result.status === 1) throw new MilvusDocsReaderError('MISSING_BRANCH', `Local branch not found: ${branch}`)
    if (result.status !== 0) throw new MilvusDocsReaderError('GIT_ERROR', result.stderr.trim())
    return (await this.run(['rev-parse', '--verify', ref])).trim()
  }
  /** Materialize only fragment objects, without changing any source checkout/ref. */
  async withFragments<T>(commit: string, use: (snapshot: FragmentSnapshot) => Promise<T>): Promise<T> {
    await this.commit(commit)
    const entries = (await this.run(['ls-tree', '-r', '-z', commit, '--', 'site/en']))
      .split('\0').filter(Boolean)
    const root = await mkdtemp(join(tmpdir(), 'shared-docs-fragments-'))
    const files = new Map<string, string>()
    try {
      for (const entry of entries) {
        const match = /^(\d+) (\w+) ([a-f0-9]{40})\t([\s\S]+)$/.exec(entry)
        if (!match) throw new MilvusDocsReaderError('GIT_ERROR', 'Unexpected Git tree entry')
        const [, mode, type, object, path] = match
        if (path !== 'site/en/fragments' && !path.startsWith('site/en/fragments/')) continue
        requirePath(path)
        const relative = path.slice('site/en/'.length)
        if (type !== 'blob') continue
        if (mode !== '120000' && !relative.endsWith('.md')) continue
        const content = await this.run(['cat-file', 'blob', object])
        const destination = join(root, relative)
        await mkdir(dirname(destination), { recursive: true })
        if (mode === '120000') await symlink(content, destination)
        else if (mode === '100644' || mode === '100755') {
          await writeFile(destination, content)
          files.set(relative, content)
        }
      }
      return await use({ root, files })
    } finally { await rm(root, { recursive: true, force: true }) }
  }
  async isAncestor(ancestor: string, descendant: string): Promise<boolean> {
    await this.commit(ancestor)
    await this.commit(descendant)
    return this.ancestor(ancestor, descendant)
  }
  /** Reject shallow clones without claiming every historical object is present. */
  async requireNonShallowHistory(): Promise<void> {
    if ((await this.run(['rev-parse', '--is-shallow-repository'])).trim() === 'true') {
      throw new MilvusDocsReaderError('GIT_ERROR', 'Shallow Git history is not supported')
    }
  }
  private async ancestor(ancestor: string, descendant: string): Promise<boolean> {
    await this.requireNonShallowHistory()
    const result = await this.git(['merge-base', '--is-ancestor', ancestor, descendant])
    if (result.status === 0) return true
    if (result.status === 1) return false
    throw new MilvusDocsReaderError('GIT_ERROR', result.stderr.trim())
  }
}

/** Historical batch observations bind every listing to its commit. The
 * page-owned store can reuse bytes of verified Git objects, but every
 * observation materializes and cleans its own fragment tree. */
export function createHistoricalFragmentReader(source: BatchGitStore, check: () => void): Pick<InspectionReader, 'withFragments'> {
  return {
    async withFragments<T>(commit: string, use: (snapshot: FragmentSnapshot) => Promise<T>): Promise<T> {
      requireCommit(commit)
      check()
      const entries = await source.inventory(commit, 'site/en/fragments')
      const root = await mkdtemp(join(tmpdir(), 'shared-docs-fragments-'))
      const files = new Map<string, string>()
      const directories = new Set<string>()
      try {
        for (const entry of entries) {
          check()
          if (!entry.path.endsWith('.md')) continue
          const relative = entry.path.slice('site/en/'.length)
          const file = await source.file(commit, entry.path)
          if (file.oid !== entry.oid) throw new MilvusDocsReaderError('GIT_ERROR', 'Fragment object changed after listing')
          const content = file.bytes.toString('utf8'), destination = join(root, relative), parent = dirname(destination)
          if (!directories.has(parent)) {
            await mkdir(parent, {recursive: true})
            directories.add(parent)
          }
          await writeFile(destination, content, {flag: 'wx'})
          files.set(relative, content)
        }
        check()
        return await use({root, files})
      } finally {
        await rm(root, {recursive: true, force: true})
      }
    },
  }
}
