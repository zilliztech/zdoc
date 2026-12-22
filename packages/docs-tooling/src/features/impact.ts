import { decodeGitBlobs } from '../toc/adapters/git-blobs.ts'
import { execFileSync } from 'node:child_process'
import { isDeepStrictEqual } from 'node:util'
import { DEFAULT_CLOUD_BETA_VALUES } from '../cloud-docs/adapters/fs-reader.ts'
import { parseCloudPageConfig } from '../cloud-docs/core/config.ts'
import { buildTocTreeFromYamlBlobs } from '../toc/adapters/control-plane-blobs.ts'
import { readPinnedFeatureFiles } from './adapters/catalog.ts'
import { reportSources } from './report.ts'

type Git = (args: string[], input?: string) => Buffer
const sorted = (items: Iterable<string>) => [...new Set(items)].sort()

// Read blobs in bounded batches. Never check out a candidate, follow a symlink,
// execute a candidate tool or fetch missing objects from a partial clone.
function snapshot(root: string, git: Git, commit: string) {
  const tree = git(['ls-tree', '-rz', commit, '--', 'cloud-docs/guides/pages', 'toc/en/guides', 'toc/zh-CN/guides'])
  const reasons = new Set<string>()
  const inputs: { path: string; oid: string }[] = []
  for (const entry of tree.toString().split('\0').filter(Boolean)) {
    const index = entry.indexOf('\t')
    const file = entry.slice(index + 1)
    const [mode, type, oid] = entry.slice(0, index).split(' ')
    if (type !== 'blob' || !/^100(644|755)$/.test(mode)) throw new Error(`Unsupported input: ${file}`)
    if (file.startsWith('toc/')) {
      if (/^toc\/(en|zh-CN)\/guides\/[^/]+\.yaml$/.test(file)) inputs.push({ path: file, oid })
      else reasons.add('unsupported-toc-path')
    } else if (/\/(source\.md|page\.yaml)$/.test(file)) {
      if (!/^cloud-docs\/guides\/pages\/[a-z0-9]+(?:-[a-z0-9]+)*\/[^/]+$/.test(file)) {
        reasons.add('unsupported-page-path')
      } else inputs.push({ path: file, oid })
    }
  }
  const bodies = new Map<string, string>()
  const metadata = new Map<string, string>()
  const navigation = new Map<string, string>()
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  for (let offset = 0; offset < inputs.length; offset += 128) {
    const group = inputs.slice(offset, offset + 128)
    const batch = git(['cat-file', '--batch'], group.map(row => row.oid + '\n').join(''))
    for (const { path: file, bytes } of decodeGitBlobs(batch, group)) {
      const source = decoder.decode(bytes)
      if (file.startsWith('toc/')) navigation.set(file, source)
      else if (file.endsWith('/page.yaml')) metadata.set(file, source)
      else if (source.includes('Feature')) bodies.set(file, source)
    }
  }
  const declarations = readPinnedFeatureFiles(root, commit)
  const fingerprints: Record<string, string> = {}
  for (const site of ['en', 'zh-CN'] as const) {
    const prefix = `toc/${site}/guides/`
    const files = new Map<string, Buffer>()
    for (const [file, source] of navigation) {
      if (file.startsWith(prefix)) files.set(file.slice(prefix.length), Buffer.from(source))
    }
    if (!files.has('index.yaml')) reasons.add('missing-toc-index')
    else fingerprints[site] = buildTocTreeFromYamlBlobs(site, files, commit, declarations).tocTreeSha256
  }
  const report = reportSources(declarations, bodies, navigation)
  const manuals = new Map<string, string[]>()
  for (const file of new Set(report.features.flatMap(f => f.body))) {
    const yaml = metadata.get(file.replace(/source\.md$/, 'page.yaml'))
    if (!yaml) {
      reasons.add('missing-page-config')
      continue
    }
    const parsed = parseCloudPageConfig(file.split('/')[3], yaml, { betaValues: DEFAULT_CLOUD_BETA_VALUES })
    if ('errors' in parsed) throw new Error(`${file}: ${parsed.errors[0].message}`)
    manuals.set(file, parsed.config.publish.map(entry => entry.manual))
  }
  return { features: new Map(report.features.map(f => [f.id, f])), reasons, fingerprints, manuals }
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
  try {
    git(['merge-base', '--is-ancestor', base, head])
  } catch (cause) {
    throw new Error('Cannot confirm the feature comparison base is an ancestor of the head', { cause })
  }
  const diff = git(['diff', '--no-ext-diff', '--no-textconv', '--name-only', '-z', '--no-renames', base, head, '--'])
  const paths = new Set(diff.toString().split('\0').filter(Boolean))
  const previous = snapshot(root, git, base)
  const candidate = snapshot(root, git, head)
  const versions = [...previous.features.values(), ...candidate.features.values()]
  const reasons = new Set([...previous.reasons, ...candidate.reasons])
  const impacted = new Set<string>()
  const dependents = new Map<string, Set<string>>()
  const changed = sorted([...paths].filter(p => p.startsWith('releases/features/')))
  if (!changed.length) reasons.add('no-declaration-change')
  if (changed.length !== paths.size) reasons.add('other-files-changed')
  for (const file of changed) {
    const id = file.slice('releases/features/'.length, -'.yaml'.length)
    impacted.add(id)
    const old = previous.features.get(id)
    const next = candidate.features.get(id)
    if (!old || !next) reasons.add('added-or-removed')
    else if (old.stage === next.stage || !isDeepStrictEqual({ ...old, stage: next.stage }, next)) {
      reasons.add('not-stage-only')
    }
  }
  for (const f of versions) {
    const edited = f.body.some(file => paths.has(file) || paths.has(file.replace(/source\.md$/, 'page.yaml')))
    if (edited || f.navigation.some(n => paths.has(n.file))) impacted.add(f.id)
    for (const id of f.depends_on) {
      if (!dependents.has(id)) dependents.set(id, new Set())
      dependents.get(id)!.add(f.id)
    }
  }
  // Set iteration visits newly added dependents until the old/new union stabilizes.
  for (const id of impacted) for (const dependent of dependents.get(id) ?? []) impacted.add(dependent)
  const affected = versions.filter(f => impacted.has(f.id))
  const mounts = (revision: typeof previous) => [...revision.features.values()]
    .filter(feature => impacted.has(feature.id))
    .flatMap(feature => feature.navigation.map(entry => ({ featureId: feature.id, ...entry })))
  const bodies = sorted(affected.flatMap(f => f.body))
  const navigation = sorted(affected.flatMap(f => f.navigation.map(n => n.file)))
  if (!bodies.length || affected.some(f => !f.body.length)) reasons.add('missing-body')
  if (navigation.length) reasons.add('navigation')
  if (affected.some(f => f.sites.length !== 1 || f.sites[0] !== 'en')) reasons.add('site-scope')
  if (affected.some(f => f.depends_on.length)) reasons.add('dependency')
  return {
    base, head, changedPaths: sorted(paths), featureIds: sorted(impacted), bodies, navigation,
    mounts: { base: mounts(previous), head: mounts(candidate) },
    bodyManuals: bodies.map(file => ({
      file, manuals: sorted([...(previous.manuals.get(file) ?? []), ...(candidate.manuals.get(file) ?? [])]),
    })),
    tocFingerprints: { base: previous.fingerprints, head: candidate.fingerprints },
    experiment: reasons.size ? 'full' : 'english-body-only',
    fallbackReasons: sorted(reasons),
    requiredChecks: { manuals: ['guides', 'guides-byoc'], links: 'all', localization: 'all', translations: 'all' },
    production: 'unchanged',
  }
}
