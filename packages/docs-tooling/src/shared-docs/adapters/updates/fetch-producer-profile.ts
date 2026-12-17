import { createHash } from 'node:crypto'
import { parseLock } from '../../core/lock'
import { SHARED_DOC_GROUPS } from '../../core/groups'

export const pilotLockPath = 'shared-docs/guides/pages/json-field-overview/lock.yaml'
export const fetchTreeLimit = 32 * 1024 * 1024
export type FetchTreeEntry = Readonly<{ mode: string; type: 'tree' | 'blob'; oid: string; path: string }>
export const validFetchOid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value) && value !== '0'.repeat(40)

// The only symlinks a Fetch tree may carry, each pinned to its exact blob OID.
// Fetch authenticates a measured profile over this tree, so a symlink is a
// trusted alias only when both its path and its target blob are known here; a
// new symlink must be added explicitly (and its OID re-pinned) rather than
// inheriting trust from sharing a directory with a known one.
const TRUSTED_FETCH_SYMLINKS: ReadonlyMap<string, string> = new Map([
  ['CLAUDE.md', '47dc3e3d863cfb5727b87d785d09abf9743c0a72'],
  // Workspace skill aliases point into .agents/skills/ so a checkout sees the
  // same skill through the documented path (PR #2379).
  ['.claude/skills/zdoc-guides-writer', '56f1cdb0e012f0c3bdcbbb315d98b41ec063da64'],
])

const isTrustedFetchSymlink = (path: string, oid: string) => TRUSTED_FETCH_SYMLINKS.get(path) === oid
export const gitBlobOid = (bytes: Uint8Array) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')

// Authenticate these repository aliases by their literal link bytes. Never
// resolve a working-tree symlink or allow any other path to use the same blob.
const writerSkill = '.agents/skills/zdoc-guides-writer'
const aliases = new Map([
  ['CLAUDE.md', { oid: gitBlobOid(Buffer.from('AGENTS.md')), target: 'AGENTS.md' }],
  ['.claude/skills/zdoc-guides-writer', {
    oid: gitBlobOid(Buffer.from('../../' + writerSkill)), target: writerSkill + '/SKILL.md',
  }],
])

/** Raw Git bytes only. No pathname decoding, trimming or filesystem traversal. */
function parseTree(bytes: Uint8Array, requirePilot: boolean, check = () => {}): readonly FetchTreeEntry[] {
  if (!bytes.length || bytes.length > fetchTreeLimit || bytes[bytes.length - 1] !== 0) throw new Error('Invalid Fetch tree framing')
  const raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  const records = raw.slice(0, -1).split('\0')
  if (records.length > 20_000) throw new Error('Fetch tree entry limit')
  const entries = new Map<string, FetchTreeEntry>()
  for (const record of records) {
    check()
    const match = /^(040000 tree|100644 blob|100755 blob|120000 blob) ([0-9a-f]{40})\t(.+)$/u.exec(record)
    if (!match || !validFetchOid(match[2])) throw new Error('Invalid Fetch tree entry')
    const [mode, type] = match[1].split(' ') as [string, FetchTreeEntry['type']], path = match[3]
    if (/[\x00-\x1f\x7f\\]/u.test(path) || path.startsWith('/') || path.split('/').some(part => !part || part === '.' || part === '..' || part.toLowerCase() === '.git') || entries.has(path)) throw new Error('Unsafe Fetch tree path')
    if (mode === '120000' && (!isTrustedFetchSymlink(path, match[2]) || aliases.get(path)?.oid !== match[2])) throw new Error('Unsupported Fetch symlink')
    entries.set(path, Object.freeze({mode, type, oid: match[2], path}))
  }
  for (const entry of entries.values()) {
    check()
    // Each directory validates its own parent, establishing the full chain
    // transitively without rebuilding every ancestor for every shared prefix.
    const slash = entry.path.lastIndexOf('/')
    if (slash !== -1 && entries.get(entry.path.slice(0, slash))?.type !== 'tree') throw new Error('Missing Fetch parent directory')
    if (entry.mode === '120000') {
      const alias = aliases.get(entry.path)
      if (!alias || entries.get(alias.target)?.mode !== '100644') throw new Error('Missing Fetch alias target')
    }
  }
  const lock = entries.get(pilotLockPath)
  if (requirePilot && (!lock || lock.mode !== '100644' || lock.type !== 'blob')) throw new Error('Missing ordinary pilot lock')
  return Object.freeze([...entries.values()].sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path))))
}

export function fetchProducerProfile(entries: readonly FetchTreeEntry[], lockBytes: Uint8Array): string {
  if (lockBytes.length > 64 * 1024) throw new Error('Oversized pilot lock')
  const text = new TextDecoder('utf8', {fatal: true}).decode(lockBytes), parsed = parseLock(text)
  if ('errors' in parsed || !validFetchOid(parsed.lock.current) || !validFetchOid(parsed.lock.next)) throw new Error('Invalid pilot lock')
  const lock = entries.find(entry => entry.path === pilotLockPath)
  if (!lock || lock.mode !== '100644' || lock.oid !== gitBlobOid(lockBytes)) throw new Error('Pilot lock blob mismatch')
  const canonical = Buffer.from(`schema_version: 1\ncurrent: ${parsed.lock.current}\nnext: ${parsed.lock.next}\n`)
  const normalize = canonical.equals(Buffer.from(lockBytes))
  const digest = createHash('sha256').update('zdoc/fetch-producer-profile-v1\0')
  for (const entry of entries) digest.update(`${entry.mode} ${entry.type} ${entry.type === 'tree' ? '<directory>' : entry.path === pilotLockPath && normalize ? '<pilot-lock-data>' : entry.oid}\t${entry.path}\0`)
  return digest.digest('hex')
}

export const parseFetchTree = (bytes: Uint8Array) => parseTree(bytes, true)
export const parseFetchTreeV2 = (bytes: Uint8Array, check = () => {}) => parseTree(bytes, false, check)

const GUIDES_FETCH_WORKFLOWS = new Set([
  'fetch-docs.yml',
  '_fetch-guides-sources.yml',
  '_render-guides-table.yml',
  '_assemble-guides.yml',
  '_verify-docs.yml',
  '_monitor-docs-progress.yml',
])

// Derived from the pinned group list instead of restated: this predicate answers
// "is this shared-docs path outside the Guides lane", which is exactly
// SHARED_DOC_GROUPS minus guides. `guides` keeps its own answer through
// GUIDES_FETCH_WORKFLOWS, so leaving it out here is deliberate.
const NON_GUIDES_SHARED_GROUPS = new Set(SHARED_DOC_GROUPS.filter(group => group !== 'guides'))

const NON_GUIDES_FETCH_EXACT = new Set([
  'README.md',
  'AGENTS.md',
  'CLAUDE.md',
  'deploy/contracts/path-filters.json',
  'scripts/lib/cloud-adjudication-state.js',
  'scripts/docs-workflow/test-matrix.json',
  'packages/docs-tooling/src/shared-docs/README.md',
  'packages/docs-tooling/src/shared-docs/AGENTS.md',
  'packages/docs-tooling/src/shared-docs/core/code-tokens.ts',
  'packages/docs-tooling/src/shared-docs/core/path-glob.ts',
  'packages/docs-tooling/src/shared-docs/adapters/manual-sidebar.ts',
  'packages/docs-tooling/src/shared-docs/commands/fetch-manual.ts',
])

const NON_GUIDES_FETCH_TREES = [
  '.claude',
  'runbook',
  'toc/zh-CN',
  'packages/docs-tooling/src/reference/cli',
  'packages/docs-tooling/src/reference/common',
  'packages/docs-tooling/src/shared-docs/adapters/updates',
  'packages/docs-tooling/src/shared-docs/core/updates',
  'packages/docs-tooling/src/shared-docs/testing',
  'packages/docs-tooling/src/shared-docs/fixtures',
  'packages/docs-tooling/src/shared-docs/spec',
  'packages/docs-tooling/src/shared-docs/adapters/contract',
  'scripts/reference',
  'scripts/docs-workflow/shared-guides-update',
]

const NON_GUIDES_FETCH_PREFIXES = [
  'packages/docs-tooling/src/shared-docs/core/cloud-',
  'packages/docs-tooling/src/shared-docs/adapters/cloud-',
  'scripts/docs-workflow/shared-docs-manual-',
  'scripts/docs-workflow/shared-docs-cloud-',
  'scripts/docs-workflow/shared-docs-adjudicate-',
  'scripts/docs-workflow/shared-docs-pin-drift',
  'scripts/docs-workflow/discover-manual-groups',
  'scripts/docs-workflow/select-tests-for-changes',
]

/**
 * Explicit fail-closed exclusion list for fetchProducerProfileV2.
 * Binds the Guides Fetch producer path (fetch-docs.yml -> produce_guides* ->
 * _verify-docs.yml / build:en) and excludes ONLY proven non-Guides paths
 * (manual/cloud-pages lanes, CLI reference agent sandbox, shared-guides-update
 * consumer code, docs/runbooks, and non-Guides shared-docs test/fixture trees).
 * Unknown/new runtime paths, shared-docs/guides/**, reference/rest, translation,
 * and Fetch readiness tests remain cryptographically bound by default.
 */
export function isNonGuidesFetchProfilePath(path: string, type: FetchTreeEntry['type']): boolean {
  if (type === 'blob' && NON_GUIDES_FETCH_EXACT.has(path)) return true
  if (NON_GUIDES_FETCH_TREES.some(root => path === root || path.startsWith(`${root}/`))) return true
  if (NON_GUIDES_FETCH_PREFIXES.some(prefix => path.startsWith(prefix))) return true
  if (path.startsWith('shared-docs/')) {
    const rest = path.slice('shared-docs/'.length)
    const slash = rest.indexOf('/')
    const group = slash === -1 ? rest : rest.slice(0, slash)
    if (NON_GUIDES_SHARED_GROUPS.has(group)) return true
  }
  if (type === 'blob' && path.startsWith('.github/workflows/')) {
    const name = path.slice('.github/workflows/'.length)
    if (!name.includes('/') && !GUIDES_FETCH_WORKFLOWS.has(name)) return true
  }
  return false
}

/** Only validated M registry paths may receive the v2 lock marker. */
export function fetchProducerProfileV2(entries: readonly FetchTreeEntry[], locks: ReadonlyMap<string, Buffer>, check = () => {}) {
  const normalized = new Set<string>(), byPath = new Map(entries.map(entry => [entry.path, entry]))
  for (const [path, bytes] of locks) {
    check()
    const entry = byPath.get(path)
    if (!entry || entry.mode !== '100644' || entry.type !== 'blob' || entry.oid !== gitBlobOid(bytes) || bytes.length > 65536) throw new Error('Invalid Guides lock blob')
    const parsed = parseLock(new TextDecoder('utf8', {fatal: true, ignoreBOM: true}).decode(bytes))
    if ('errors' in parsed || !validFetchOid(parsed.lock.current) || !validFetchOid(parsed.lock.next)) throw new Error('Invalid Guides lock')
    if (bytes.equals(Buffer.from(`schema_version: 1\ncurrent: ${parsed.lock.current}\nnext: ${parsed.lock.next}\n`))) normalized.add(path)
  }
  const hasChild = new Set<string>(), hasKeptDescendant = new Set<string>()
  const markAncestors = (path: string) => {
    for (let pos = path.lastIndexOf('/'); pos !== -1; pos = path.lastIndexOf('/', pos - 1)) {
      check()
      const parent = path.slice(0, pos)
      if (hasKeptDescendant.has(parent)) break
      hasKeptDescendant.add(parent)
    }
  }
  for (const entry of entries) {
    check()
    const slash = entry.path.lastIndexOf('/')
    if (slash !== -1) hasChild.add(entry.path.slice(0, slash))
    if (entry.type === 'blob' && !isNonGuidesFetchProfilePath(entry.path, 'blob')) {
      markAncestors(entry.path)
    }
  }
  for (const entry of entries) {
    check()
    if (entry.type === 'tree' && !hasChild.has(entry.path) && !isNonGuidesFetchProfilePath(entry.path, 'tree')) {
      markAncestors(entry.path)
    }
  }
  const digest = createHash('sha256').update('zdoc/fetch-producer-profile-v2\0')
  for (const entry of entries) {
    check()
    if (isNonGuidesFetchProfilePath(entry.path, entry.type)) continue
    if (entry.type === 'tree' && hasChild.has(entry.path) && !hasKeptDescendant.has(entry.path)) continue
    digest.update(`${entry.mode} ${entry.type} ${entry.type === 'tree' ? '<directory>' : normalized.has(entry.path) ? '<guides-lock-data>' : entry.oid}\t${entry.path}\0`)
  }
  return digest.digest('hex')
}
