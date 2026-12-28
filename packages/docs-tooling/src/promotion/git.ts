import { decode, pinned, readGit } from './git-reader.ts'
import { decodeGitBlobs } from '../toc/adapters/git-blobs.ts'

// readGit caps stdout at 16 MiB. Bound each batch by both bytes and object count.
const maxBytes = 15 * 1024 * 1024

/** Read regular text files from an exact commit, never from the caller's checkout. */
export function readFiles(root: string, sha: string, paths: string[], include = (_path: string) => true) {
  if (!pinned.test(sha) || readGit(root, ['cat-file', '-t', sha]).toString().trim() !== 'commit') {
    throw new Error('Expected an exact commit')
  }
  const files = new Map<string, string>()
  const batch: { path: string; oid: string }[] = []
  let size = 0
  function flush() {
    if (!batch.length) return
    const data = readGit(root, ['cat-file', '--batch'], batch.map(item => item.oid + '\n').join(''))
    for (const { path, bytes } of decodeGitBlobs(data, batch)) {
      if (bytes.includes(0)) throw new Error('Expected a text file')
      files.set(path, decode(bytes))
    }
    batch.length = 0
    size = 0
  }
  for (let i = 0; i < paths.length; i += 256) {
    const args = paths.slice(i, i + 256)
    for (const path of args) {
      if (/[\\\0\r\n]/u.test(path) || path.replace(/\/$/u, '').split('/').some(part => !part || part === '.' || part === '..')) {
        throw new Error('Expected a repository-relative path')
      }
    }
    const tree = readGit(root, ['--literal-pathspecs', 'ls-tree', '-rlz', sha, '--', ...args])
    for (const row of decode(tree).split('\0').filter(Boolean)) {
      const tab = row.indexOf('\t')
      const path = row.slice(tab + 1)
      if (!include(path)) continue
      const match = /^100(?:644|755) blob ([0-9a-f]{40}) +(\d+)$/u.exec(row.slice(0, tab))
      if (!match || Number(match[2]) > maxBytes) throw new Error('Expected a bounded regular Git file')
      if (size + Number(match[2]) > maxBytes || batch.length === 128) flush()
      batch.push({ path, oid: match[1] })
      size += Number(match[2])
    }
  }
  flush()
  return files
}
