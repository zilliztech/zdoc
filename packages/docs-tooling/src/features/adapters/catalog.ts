import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseFeatureCatalog, type FeatureCatalog } from '../schema.ts'

const directory = 'releases/features'

// Interactive checks see the working copy. A publication must never read this
// mutable view in place of the exact Git revision used for its other inputs.
export function readFeatureFiles(root: string): Map<string, string> {
  const files = new Map<string, string>()
  for (const part of ['releases', directory]) {
    const stat = lstatSync(join(root, part), { throwIfNoEntry: false })
    if (!stat) return files
    if (!stat.isDirectory()) throw new Error(`FEATURE_SCHEMA_INVALID: expected directory ${part}`)
  }
  for (const name of readdirSync(join(root, directory)).sort()) {
    const path = `${directory}/${name}`
    const file = join(root, path)
    if (!lstatSync(file).isFile()) throw new Error(`FEATURE_SCHEMA_INVALID: expected regular file ${path}`)
    files.set(path, readFileSync(file, 'utf8'))
  }
  return files
}

export function readPinnedFeatureFiles(root: string, commit: string, mode: 'offline' | 'pr-diff' = 'offline'): Map<string, string> {
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Feature inputs require a pinned Git commit')
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  const git = (...args: string[]) => execFileSync('git', ['--no-replace-objects', '-C', root, ...args], {
    encoding: 'utf8',
    env: { ...clean, ...(mode === 'offline' ? { GIT_NO_LAZY_FETCH: '1' } : {}), GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' },
  })
  const files = new Map<string, string>()
  for (const entry of git('ls-tree', '-rz', commit, '--', directory).split('\0')) {
    if (!entry) continue
    const match = /^100(?:644|755) blob ([a-f0-9]{40})\t(releases\/features\/[^/]+\.yaml)$/.exec(entry)
    if (!match) throw new Error(`FEATURE_SCHEMA_INVALID: invalid entry in ${directory} at ${commit}`)
    files.set(match[2], git('cat-file', 'blob', match[1]))
  }
  return files
}

export function loadFeatureCatalog(root: string, commit?: string): FeatureCatalog {
  return parseFeatureCatalog(commit === undefined ? readFeatureFiles(root) : readPinnedFeatureFiles(root, commit))
}
