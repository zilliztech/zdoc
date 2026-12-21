import { execFileSync } from 'node:child_process'
import { isDeepStrictEqual } from 'node:util'
import { readPinnedFeatureFiles } from './adapters/catalog.ts'
import { reportSources } from './report.ts'

type Git = (args: string[], input?: string) => Buffer
const sorted = (items: Iterable<string>) => [...new Set(items)].sort()

// Read blobs in one batch. Never check out a candidate, follow a symlink,
// execute a candidate tool or fetch missing objects from a partial clone.
function snapshot(root: string, git: Git, commit: string) {
  const tree = git(['ls-tree', '-rz', commit, '--', 'cloud-docs/guides/pages', 'toc/en/guides', 'toc/zh-CN/guides'])
  const inputs: { file: string; oid: string }[] = []
  for (const entry of tree.toString().split('\0').filter(Boolean)) {
    const index = entry.indexOf('\t')
    const file = entry.slice(index + 1)
    const [mode, type, oid] = entry.slice(0, index).split(' ')
    if (type !== 'blob' || !/^100(644|755)$/.test(mode)) throw new Error(`Unsupported input: ${file}`)
    if (file.startsWith('toc/') ? file.endsWith('.yaml') : file.endsWith('/source.md')) inputs.push({ file, oid })
  }
  const bodies = new Map<string, string>()
  const navigation = new Map<string, string>()
  const batch = git(['cat-file', '--batch'], inputs.map(f => f.oid + '\n').join(''))
  let offset = 0
  const decoder = new TextDecoder('utf-8', { fatal: true })
  for (const { file, oid } of inputs) {
    const end = batch.indexOf(10, offset)
    const [object, type, size] = batch.toString('ascii', offset, end).split(' ')
    const next = end + 1 + Number(size)
    if (end < 0 || object !== oid || type !== 'blob' || batch[next] !== 10) {
      throw new Error(`Incomplete feature input: ${file} at ${commit}`)
    }
    const source = decoder.decode(batch.subarray(end + 1, next))
    if (file.startsWith('toc/')) navigation.set(file, source)
    else if (source.includes('Feature')) bodies.set(file, source)
    offset = next + 1
  }
  const report = reportSources(readPinnedFeatureFiles(root, commit), bodies, navigation)
  return new Map(report.features.map(feature => [feature.id, feature]))
}

// Diagnostic only. The returned paths are never supplied to the production writer.
export function featureImpact(root: string, base: string, head: string) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  const git: Git = (args, input) => execFileSync('git', ['--no-replace-objects', '-C', root, ...args], {
    input, maxBuffer: 64 * 1024 * 1024,
    env: { ...clean, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' },
  })
  for (const sha of [base, head]) {
    if (!/^[a-f0-9]{40}$/.test(sha) || git(['cat-file', '-t', sha]).toString().trim() !== 'commit') {
      throw new Error('Feature impact requires two pinned commit SHAs')
    }
  }
  git(['merge-base', '--is-ancestor', base, head])
  const paths = new Set(git(['diff', '--name-only', '-z', '--no-renames', base, head, '--']).toString().split('\0').filter(Boolean))
  const before = snapshot(root, git, base)
  const after = snapshot(root, git, head)
  const versions = [...before.values(), ...after.values()]
  const reasons = new Set<string>()
  const impacted = new Set<string>()
  const dependents = new Map<string, Set<string>>()
  const changed = sorted([...paths].filter(p => p.startsWith('releases/features/')))
  if (!changed.length) reasons.add('no-declaration-change')
  if (changed.length !== paths.size) reasons.add('other-files-changed')
  for (const file of changed) {
    const id = file.slice('releases/features/'.length, -'.yaml'.length)
    impacted.add(id)
    const old = before.get(id)
    const next = after.get(id)
    if (!old || !next) reasons.add('added-or-removed')
    else if (old.stage === next.stage || !isDeepStrictEqual({ ...old, stage: next.stage }, next)) {
      reasons.add('not-stage-only')
    }
  }
  for (const f of versions) {
    if (f.body.some(file => paths.has(file)) || f.navigation.some(n => paths.has(n.file))) impacted.add(f.id)
    for (const id of f.depends_on) {
      if (!dependents.has(id)) dependents.set(id, new Set())
      dependents.get(id)!.add(f.id)
    }
  }
  // Set iteration visits newly added dependents until the old/new union stabilizes.
  for (const id of impacted) for (const dependent of dependents.get(id) ?? []) impacted.add(dependent)
  const affected = versions.filter(f => impacted.has(f.id))
  const bodies = sorted(affected.flatMap(f => f.body))
  const navigation = sorted(affected.flatMap(f => f.navigation.map(n => n.file)))
  if (!bodies.length || affected.some(f => !f.body.length)) reasons.add('missing-body')
  if (navigation.length) reasons.add('navigation')
  if (affected.some(f => f.sites.length !== 1 || f.sites[0] !== 'en')) reasons.add('site-scope')
  if (affected.some(f => f.depends_on.length)) reasons.add('dependency')
  return {
    base, head, changedPaths: sorted(paths), featureIds: sorted(impacted), bodies, navigation,
    experiment: reasons.size ? 'full' : 'english-body-only',
    fallbackReasons: sorted(reasons),
    requiredChecks: { manuals: ['guides', 'guides-byoc'], links: 'all', localization: 'all', translations: 'all' },
    production: 'unchanged',
  }
}
