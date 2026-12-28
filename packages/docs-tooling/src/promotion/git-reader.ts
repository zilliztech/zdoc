import { execFileSync } from 'node:child_process'
import { readPinnedFeatureFiles } from '../features/adapters/catalog.ts'
import { parseFeatureCatalog } from '../features/schema.ts'

export const pinned = /^(?!0{40}$)[0-9a-f]{40}$/
export const decode = (bytes: Uint8Array) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)

// Only object reads are needed here. Keep the manual Feature release adapters
// and their workflow dependencies out of the inventory.
export function readGit(root: string, args: string[], input?: string) {
  const command = args[0] === '--literal-pathspecs' ? args[1] : args[0]
  if (command !== 'ls-tree' && command !== 'cat-file') throw new Error('Expected a Git object read')
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  return execFileSync('git', ['--no-replace-objects', '-C', root, ...args], {
    env: { ...clean, GIT_NO_LAZY_FETCH: '1', GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0' },
    input, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], timeout: 30_000, maxBuffer: 16 * 1024 * 1024,
  })
}

export function pinnedCatalog(root: string, sha: string) {
  if (!pinned.test(sha) || readGit(root, ['cat-file', '-t', sha]).toString().trim() !== 'commit') {
    throw new Error('Expected an exact commit')
  }
  for (const directory of ['releases', 'releases/features']) {
    const entry = readGit(root, ['ls-tree', sha, '--', directory]).toString()
    if (entry && !entry.startsWith('040000 tree ')) throw new Error('FEATURE_SCHEMA_INVALID: expected a directory')
  }
  const files = readPinnedFeatureFiles(root, sha)
  for (const text of files.values()) {
    if (text.includes('\uFFFD') || text.includes('\0')) throw new Error('FEATURE_SCHEMA_INVALID: invalid text')
  }
  return parseFeatureCatalog(files)
}
