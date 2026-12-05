// @vitest-environment node
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { expect, it, onTestFinished, vi } from 'vitest'
import {
  isPagePathCovered,
  parseCloudSourceConfig,
  planCloudSourceAnchorProbes,
  resolveCloudSourceWatches,
  validateCloudSourceAnchorKeys,
  validateCloudSourceAnchors,
} from '../../core/cloud-source'
import {
  CloudSourceDiffError,
  anchorSpellings,
  attributeCloudSourceHunks,
  extractCloudSourceDiff,
} from '../../adapters/cloud-source-diff'
import { loadCloudParamLexicon, type CloudParamLexicon } from '../../core/cloud-param-lexicon'
import type { SharedDocsError } from '../../core/types'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 })

const exec = promisify(execFile)

const LEXICON_FILE = new URL('../../core/cloud-param-lexicon.yaml', import.meta.url)

async function realLexicon(): Promise<CloudParamLexicon> {
  const parsed = loadCloudParamLexicon(await readFile(LEXICON_FILE, 'utf8'))
  if ('errors' in parsed) throw new Error(parsed.errors.map(error => error.message).join('\n'))
  return parsed.lexicon
}

function errorsOf(result: unknown): SharedDocsError[] {
  if (!result || typeof result !== 'object' || !('errors' in result)) {
    throw new Error(`expected errors, got ${JSON.stringify(result)}`)
  }
  return (result as { errors: SharedDocsError[] }).errors
}

function gitEnvironment(): NodeJS.ProcessEnv {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
  Object.assign(env, {
    GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_AUTHOR_NAME: 'Attribution Fixture', GIT_AUTHOR_EMAIL: 'attribution@example.test',
    GIT_COMMITTER_NAME: 'Attribution Fixture', GIT_COMMITTER_EMAIL: 'attribution@example.test',
  })
  return env
}

async function git(repository: string, ...args: string[]): Promise<string> {
  return (await exec('git', ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', '-c', 'core.autocrlf=false',
    '-C', repository, ...args], { env: gitEnvironment(), maxBuffer: 8 * 1024 * 1024 })).stdout.trim()
}

/** One SDK checkout with a "before" commit and an "after" commit, and the pins that name them. */
interface Fixture {
  root: string
  upstream: string
  before: string
  after: string
  write: (path: string, text: string) => Promise<void>
}

async function writeFixture(root: string, files: Record<string, { before: string; after: string }>): Promise<Fixture> {
  const upstream = join(root, 'sdk')
  await mkdir(upstream, { recursive: true })
  await git(upstream, 'init', '--quiet', '--initial-branch=master', '--object-format=sha1', '--template=')
  const write = async (file: string, text: string) => {
    await mkdir(dirname(join(upstream, file)), { recursive: true })
    await writeFile(join(upstream, file), text)
  }
  for (const [file, content] of Object.entries(files)) await write(file, content.before)
  await git(upstream, 'add', '.')
  await git(upstream, 'commit', '--quiet', '--allow-empty', '-m', 'before')
  const before = await git(upstream, 'rev-parse', 'HEAD')
  for (const [file, content] of Object.entries(files)) await write(file, content.after)
  await git(upstream, 'add', '.')
  await git(upstream, 'commit', '--quiet', '--allow-empty', '-m', 'after')
  const after = await git(upstream, 'rev-parse', 'HEAD')
  return { root, upstream, before, after, write }
}

async function tempFixture(files: Record<string, { before: string; after: string }>): Promise<Fixture> {
  const root = await mkdtemp(join(tmpdir(), 'cloud-attribution-'))
  const fixture = await writeFixture(root, files)
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  return fixture
}

const lockOf = (names: string[], commit: string) => ({
  schema_version: 1 as const,
  watchers: Object.fromEntries(names.map(name => [name, { commit }])),
})

const V2_CONFIG = `schema_version: 1
sources:
  - id: sdk
    repository: milvus-io/milvus-sdk-node
    track: master
    paths:
      - milvus/**
watchers:
  - name: client-session
    source: sdk
    paths:
      - milvus/MilvusClient.ts
    symbols:
      - semantic:session
      - semantic:cluster
    cloud_pages:
      - Client/session.md
  - name: volume-manager
    source: sdk
    paths:
      - milvus/bulkwriter/VolumeManager.ts
    symbols:
      - semantic:volume
    cloud_pages:
      - Volume/VolumeManager.md
`

/**
 * The pin already carries every anchor the configuration declares — that is what the anchor
 * gate checks — and the later commit changes the behaviour. A fixture whose pin lacked the
 * anchor would (correctly) fail closed before any attribution ran.
 */
const FILES = {
  'milvus/MilvusClient.ts': {
    before: [
      'export class MilvusClient {',
      '  /** Creates a session pinned to a target cluster and injects cluster_id. */',
      '  session(clusterId: string): MilvusClientSession {',
      '    return new MilvusClientSession(this, clusterId)',
      '  }',
      '}',
      'export class MilvusClientSession {}',
      '',
    ].join('\n'),
    after: [
      'export class MilvusClient {',
      '  /** Creates a session pinned to a target cluster and injects cluster_id. */',
      '  session(clusterId: string): MilvusClientSession {',
      '    if (clusterId.length === 0) throw new Error("clusterId must be a non-empty string")',
      '    return new MilvusClientSession(this, clusterId)',
      '  }',
      '}',
      'export class MilvusClientSession {}',
      '',
    ].join('\n'),
  },
  'milvus/bulkwriter/VolumeManager.ts': {
    before: ['export class VolumeManager {', '  createVolume(volumeName: string) { return volumeName }', '}', ''].join('\n'),
    after: ['export class VolumeManager {', '  createVolume(volumeName: string) { return volumeName }',
      '  deleteVolume(volumeName: string) { return volumeName }', '}', ''].join('\n'),
  },
  'milvus/http/Import.ts': {
    before: 'export const importPrefix = 1\n',
    after: 'export const importPrefix = 2\n',
  },
}

async function extract(configText: string, fixture: Fixture, options: Record<string, unknown> = {}) {
  const parsed = parseCloudSourceConfig(configText)
  if ('errors' in parsed) throw new Error(errorsOf(parsed).map(error => error.message).join('\n'))
  const names = parsed.config.watchers.map(watcher => watcher.name)
  return extractCloudSourceDiff({
    config: parsed.config,
    lock: lockOf(names, fixture.before),
    upstream: fixture.upstream,
    lexicon: await realLexicon(),
    ...options,
  })
}

// ---------------------------------------------------------------------------
// Configuration: v2 and v1
// ---------------------------------------------------------------------------

it('reads a v2 config, resolves each watcher against its source and keeps the lock watcher-keyed', async () => {
  const parsed = parseCloudSourceConfig(V2_CONFIG)
  if ('errors' in parsed) throw new Error(errorsOf(parsed).map(error => error.message).join('\n'))
  const watches = resolveCloudSourceWatches(parsed.config)
  expect(watches.map(watch => [watch.sourceId, watch.repository, watch.track, watch.legacy])).toEqual([
    ['sdk', 'milvus-io/milvus-sdk-node', 'master', false],
    ['sdk', 'milvus-io/milvus-sdk-node', 'master', false],
  ])
  expect(watches[0].scopes).toEqual(['milvus/**'])
  expect(watches[0].symbols).toEqual(['semantic:session', 'semantic:cluster'])
  expect(watches[0].discovery).toBe(true)
  expect(watches[1].paths).toEqual(['milvus/bulkwriter/VolumeManager.ts'])
})

it('keeps the v1 watcher shape readable and semantically identical', () => {
  const legacy = `schema_version: 1
watchers:
  - name: node
    repository: milvus-io/milvus-sdk-node
    track: main
    source_globs:
      - milvus/**
    cloud_pages:
      - Volume/VolumeManager.md
`
  const parsed = parseCloudSourceConfig(legacy)
  if ('errors' in parsed) throw new Error(errorsOf(parsed).map(error => error.message).join('\n'))
  const [watch] = resolveCloudSourceWatches(parsed.config)
  expect(watch.legacy).toBe(true)
  expect(watch.repository).toBe('milvus-io/milvus-sdk-node')
  expect(watch.track).toBe('main')
  expect(watch.scopes).toEqual(['milvus/**'])
  // v1 has no discovery: it declared no anchors, so inventing candidates would be a new
  // behaviour rather than a compatible read.
  expect(watch.discovery).toBe(false)
})

it('rejects mixing the two generations and narrowing outside the source scope', () => {
  const mixed = errorsOf(parseCloudSourceConfig(V2_CONFIG.replace('    source: sdk\n    paths:\n      - milvus/MilvusClient.ts',
    '    source: sdk\n    repository: milvus-io/milvus-sdk-node\n    paths:\n      - milvus/MilvusClient.ts')))
  expect(mixed.map(error => error.code)).toContain('CLOUD_SOURCE_WATCHER_INVALID')
  expect(mixed.map(error => error.message).join('\n')).toContain('not allowed when sources[] is declared')

  const missingSource = errorsOf(parseCloudSourceConfig(V2_CONFIG.replace('    source: sdk\n    paths:\n      - milvus/MilvusClient.ts', '    paths:\n      - milvus/MilvusClient.ts')))
  expect(missingSource.map(error => error.code)).toContain('CLOUD_SOURCE_FIELD_MISSING')

  const unknown = errorsOf(parseCloudSourceConfig(V2_CONFIG.replace('    source: sdk\n    paths:\n      - milvus/MilvusClient.ts', '    source: nope\n    paths:\n      - milvus/MilvusClient.ts')))
  expect(unknown.map(error => error.code)).toContain('CLOUD_SOURCE_SOURCE_UNKNOWN')

  const widened = errorsOf(parseCloudSourceConfig(V2_CONFIG.replace('      - milvus/bulkwriter/VolumeManager.ts', '      - other/bulkwriter/VolumeManager.ts')))
  expect(widened.map(error => error.code)).toContain('CLOUD_SOURCE_GLOB_INVALID')
  expect(widened.map(error => error.message).join('\n')).toContain('may not widen the watch')

  const badAnchor = errorsOf(parseCloudSourceConfig(V2_CONFIG.replace('      - semantic:volume', '      - volume')))
  expect(badAnchor.map(error => error.code)).toContain('CLOUD_SOURCE_SYMBOL_INVALID')
  const duplicateAnchor = errorsOf(parseCloudSourceConfig(V2_CONFIG.replace('      - semantic:cluster', '      - semantic:session')))
  expect(duplicateAnchor.map(error => error.code)).toContain('CLOUD_SOURCE_SYMBOL_INVALID')
})

it('proves a page path stays inside the scope without evaluating Git pathspecs', () => {
  expect(isPagePathCovered(['milvus/**'], 'milvus/MilvusClient.ts')).toBe(true)
  expect(isPagePathCovered(['milvus/**'], 'milvus/bulkwriter/*.ts')).toBe(true)
  expect(isPagePathCovered(['milvus/bulkwriter/**'], 'milvus/bulkwriter/*.ts')).toBe(true)
  expect(isPagePathCovered(['milvus/bulkwriter/**'], 'milvus/types/*.ts')).toBe(false)
  expect(isPagePathCovered(['milvus/bulkwriter/*.ts'], 'milvus/bulkwriter/nested/*.ts')).toBe(false)
  expect(isPagePathCovered(['milvus/**'], 'other/file.ts')).toBe(false)
})

it('names the semantic classes a group binds and refuses an unknown class key', () => {
  const parsed = parseCloudSourceConfig(V2_CONFIG)
  if ('errors' in parsed) throw new Error('expected a config')
  expect(planCloudSourceAnchorProbes(parsed.config).map(request => request.anchor)).toEqual([
    'semantic:cluster', 'semantic:session', 'semantic:volume',
  ])
  expect(validateCloudSourceAnchorKeys(parsed.config, new Set(['cluster', 'session', 'volume']))).toEqual([])
  const unknown = validateCloudSourceAnchorKeys(parsed.config, new Set(['cluster', 'session']))
  expect(unknown.map(error => error.code)).toEqual(['CLOUD_SOURCE_SYMBOL_UNKNOWN'])
  expect(unknown[0].message).toContain('semantic:volume')
})

// ---------------------------------------------------------------------------
// Anchor gates
// ---------------------------------------------------------------------------

it('derives every spelling a declared key may take in source code', () => {
  expect(anchorSpellings(['cluster'])).toEqual(['CLUSTER', 'Cluster', 'cluster'])
  expect(anchorSpellings(['import', 'job'])).toEqual([
    'IMPORT_JOB', 'ImportJob', 'import-job', 'importJob', 'import_job', 'importjob',
  ])
})

it('fails closed when a declared anchor does not exist at the pin', async () => {
  const fixture = await tempFixture(FILES)
  const config = V2_CONFIG.replace('      - semantic:volume', '      - semantic:telemetry')
  const failure = await extract(config, fixture).then(() => undefined, error => error)
  expect(failure).toBeInstanceOf(CloudSourceDiffError)
  expect(failure.code).toBe('CLOUD_SOURCE_SYMBOL_NOT_FOUND')
  expect(failure.message).toContain('semantic:telemetry')
})

it('accepts an anchor that only exists as a concatenated identifier', async () => {
  const fixture = await tempFixture({
    ...FILES,
    'milvus/types/Volume.ts': {
      before: 'export interface VolumeCreateReq { projectId: string }\n',
      after: 'export interface VolumeCreateReq { projectId: string; regionId: string }\n',
    },
  })
  const config = V2_CONFIG.replace('      - semantic:volume\n', '      - semantic:volume\n      - semantic:project\n')
  const diff = await extract(config, fixture)
  const probe = diff.anchors.find(anchor => anchor.anchor === 'semantic:project')
  expect(probe?.via).toBe('normalized')
  expect(probe?.evidence).toContain('milvus/types/Volume.ts')
})

it('reports a word-exact anchor as word evidence', async () => {
  const fixture = await tempFixture(FILES)
  const diff = await extract(V2_CONFIG, fixture)
  const probe = diff.anchors.find(anchor => anchor.anchor === 'semantic:session')
  expect(probe?.via).toBe('word')
})

it('validates probe facts independently of Git', () => {
  const found = validateCloudSourceAnchors([
    { watcher: 'a', page: 'A.md', anchor: 'semantic:cluster', classKey: 'cluster', via: 'word' },
    { watcher: 'b', page: 'B.md', anchor: 'semantic:session', classKey: 'session', via: 'missing' },
  ])
  expect(found.map(error => error.code)).toEqual(['CLOUD_SOURCE_SYMBOL_NOT_FOUND'])
  expect(found[0].message).toContain('semantic:session')
  expect(found[0].message).toContain('b')
})

it('finds a short-key anchor after many substring-only matches in one file', async () => {
  // `cu` is a two-letter key; `constructor` and `custom` contain it on dozens of lines. A
  // per-file cap on the concatenated-form probe would stop before `cuSize` and call a live
  // anchor dead, failing the run closed for no reason.
  // Every noise line contains a substring match for both probe tokens (`cu` in `custom`, and
  // `size`, the alias token), without ever normalizing to the `cu` class itself.
  const noise = Array.from({ length: 40 }, (_, index) => `  constructor${index}() { return custom${index} + size${index} }`).join('\n')
  const file = [
    // The class name must not itself normalize to a `cu` token: otherwise the first matching
    // line satisfies the key and the cap starvation this test guards against never happens.
    'export class NoiseBox {',
    noise,
    '}',
    'export interface ComputeUnits {',
    '  cuSize?: string;',
    '}',
    '',
  ].join('\n')
  const fixture = await tempFixture({
    'milvus/bulkwriter/ComputeUnits.ts': { before: file, after: `${file}// touched\n` },
  })
  const config = `schema_version: 1
sources:
  - id: sdk
    repository: milvus-io/milvus-sdk-node
    track: master
    paths:
      - milvus/**
watchers:
  - name: compute-units
    source: sdk
    paths:
      - milvus/bulkwriter/ComputeUnits.ts
    symbols:
      - semantic:cu
    cloud_pages:
      - Volume/ComputeUnits.md
`
  const diff = await extract(config, fixture)
  const probe = diff.anchors.find(anchor => anchor.anchor === 'semantic:cu')
  expect(probe?.via).toBe('normalized')
  expect(probe?.evidence).toContain('milvus/bulkwriter/ComputeUnits.ts')
})

// ---------------------------------------------------------------------------
// T0 / T1 / T2 attribution
// ---------------------------------------------------------------------------

it('gives each page only the hunks that hit it, never the whole watcher diff', async () => {
  const fixture = await tempFixture(FILES)
  const diff = await extract(V2_CONFIG, fixture)
  const session = diff.watchers.find(watcher => watcher.name === 'client-session')
  const volume = diff.watchers.find(watcher => watcher.name === 'volume-manager')
  if (!session || !volume) throw new Error('expected both watchers')

  // The scope really did change in three files, and the watcher-level diff still shows all
  // of them: the subsetting happens per page, not by shrinking the extraction.
  expect([...new Set(session.changed.map(change => change.path))].sort()).toEqual([
    'milvus/MilvusClient.ts', 'milvus/bulkwriter/VolumeManager.ts', 'milvus/http/Import.ts',
  ])
  expect(session.diffText).toContain('milvus/http/Import.ts')

  const sessionPage = session.attributions.find(attribution => attribution.page === 'Client/session.md')
  const volumePage = volume.attributions.find(attribution => attribution.page === 'Volume/VolumeManager.md')
  if (!sessionPage || !volumePage) throw new Error('expected one attribution per page')
  expect(sessionPage.paths).toEqual(['milvus/MilvusClient.ts'])
  expect(volumePage.paths).toEqual(['milvus/bulkwriter/VolumeManager.ts'])
  // Neither page is handed the other page's file, nor the file that hit neither page.
  expect(sessionPage.hunks.every(hunk => hunk.path === 'milvus/MilvusClient.ts')).toBe(true)
  expect(volumePage.hunks.every(hunk => hunk.path === 'milvus/bulkwriter/VolumeManager.ts')).toBe(true)
  expect(sessionPage.hunks.map(hunk => hunk.text).join('')).not.toContain('createVolume')
  expect(volumePage.hunks.map(hunk => hunk.text).join('')).not.toContain('MilvusClientSession')
})

it('records T0 as semantic:<key> @ file:line for the hunk that carried it', async () => {
  const fixture = await tempFixture(FILES)
  const diff = await extract(V2_CONFIG, fixture)
  const page = diff.watchers.find(watcher => watcher.name === 'client-session')?.attributions[0]
  if (!page) throw new Error('expected an attribution')
  expect(page.empty).toBe(false)
  expect(page.matched_by).toEqual(expect.arrayContaining([
    expect.stringMatching(/^semantic:session @ milvus\/MilvusClient\.ts:\d+$/),
    expect.stringMatching(/^semantic:cluster @ milvus\/MilvusClient\.ts:\d+$/),
  ]))
  const tiers = page.hunks.flatMap(hunk => hunk.matched_by.map(match => match.tier))
  expect(new Set(tiers)).toEqual(new Set(['semantic']))
})

it('records T1 discoveries for an unknown cloud-looking identifier and still writes nothing', async () => {
  const fixture = await tempFixture({
    ...FILES,
    'milvus/bulkwriter/Types.ts': {
      before: '/** Region and zone bindings for a volume. */\nexport interface VolumeTargets {}\n',
      after: [
        '/** Region and zone bindings for a volume. */',
        'export interface VolumeTargets {',
        '  regionId?: string;',
        '  storageAlias?: string;',
        '}',
        '',
      ].join('\n'),
    },
  })
  const config = `schema_version: 1
sources:
  - id: sdk
    repository: milvus-io/milvus-sdk-node
    track: master
    paths:
      - milvus/**
watchers:
  - name: volume-targets
    source: sdk
    symbols:
      - semantic:session
    discovery: true
    cloud_pages:
      - Volume/VolumeTargets.md
`
  const configPath = join(fixture.root, 'cloud-source.yaml')
  await writeFile(configPath, config)
  const before = await readFile(configPath, 'utf8')
  const diff = await extract(config, fixture)
  const page = diff.watchers[0].attributions[0]
  // `storageAlias` has no class in the lexicon; it scores as cloud-tending because it sits in
  // `milvus/bulkwriter/**` next to a known `region` anchor, so T1 reports it as a discovery.
  expect(page.discovered.some(evidence => /^discovered: storageAlias @ milvus\/bulkwriter\/Types\.ts:\d+$/.test(evidence)))
    .toBe(true)
  // The session hunk is attributed by T0; the region file is not, so that hunk's only route
  // is T1's discovery.
  expect(page.matched_by.every(evidence => !evidence.includes('Types.ts'))).toBe(true)
  expect(page.discovered.every(evidence => evidence.includes('Types.ts'))).toBe(true)
  // T1 proposes, it never edits: the configuration the run read is byte-identical afterwards.
  expect(await readFile(configPath, 'utf8')).toBe(before)
})

it('records T2 as path-only when only the page paths match', async () => {
  const fixture = await tempFixture({
    ...FILES,
    'milvus/bulkwriter/Types.ts': { before: '', after: 'export interface Plain { value?: string }\n' },
  })
  const config = `schema_version: 1
sources:
  - id: sdk
    repository: milvus-io/milvus-sdk-node
    track: master
    paths:
      - milvus/**
watchers:
  - name: plain-types
    source: sdk
    paths:
      - milvus/bulkwriter/Types.ts
    cloud_pages:
      - Volume/Plain.md
`
  const diff = await extract(config, fixture)
  const page = diff.watchers[0].attributions[0]
  expect(page.paths).toEqual(['milvus/bulkwriter/Types.ts'])
  expect(page.path_only).toEqual(['milvus/bulkwriter/Types.ts'])
  expect(page.hunks[0].matched_by).toEqual([{ tier: 'path-only', value: 'milvus/bulkwriter/Types.ts', at: expect.stringContaining('milvus/bulkwriter/Types.ts:') }])
})

it('leaves a page empty when no hunk hits it, so it is not a candidate', async () => {
  const fixture = await tempFixture(FILES)
  const config = `schema_version: 1
sources:
  - id: sdk
    repository: milvus-io/milvus-sdk-node
    track: master
    paths:
      - milvus/**
watchers:
  - name: unrelated
    source: sdk
    symbols:
      - semantic:session
    discovery: false
    cloud_pages:
      - Client/session.md
`
  // The page declares a session anchor but no paths, so T2 cannot apply; the changed files
  // carry no session hunk in the plain fixture, so the page is honestly empty.
  // The session anchor lives at the pin but its file does not change, so the only diff is a
  // plain interface edit no tier can attribute to this page.
  const plain = await tempFixture({
    'milvus/bulkwriter/Plain.ts': {
      before: 'export interface Plain { value?: string }\n',
      after: 'export interface Plain { value?: string; other?: number }\n',
    },
    'milvus/MilvusClient.ts': { before: FILES['milvus/MilvusClient.ts'].before, after: FILES['milvus/MilvusClient.ts'].before },
  })
  const diff = await extract(config, plain)
  const page = diff.watchers[0].attributions[0]
  expect(page.empty).toBe(true)
  expect(page.hunks).toEqual([])
  expect(diff.upToDate).toBe(false)
})

it('keeps the whole watcher diff for a v1 page that declared nothing to attribute by', async () => {
  const fixture = await tempFixture(FILES)
  const config = `schema_version: 1
watchers:
  - name: node
    repository: milvus-io/milvus-sdk-node
    track: master
    source_globs:
      - milvus/**
    cloud_pages:
      - Volume/All.md
      - Volume/Other.md
`
  const diff = await extract(config, fixture)
  for (const attribution of diff.watchers[0].attributions) {
    expect(attribution.paths).toEqual(['milvus/MilvusClient.ts', 'milvus/bulkwriter/VolumeManager.ts', 'milvus/http/Import.ts'])
    expect(attribution.path_only.length).toBe(3)
  }
})

// ---------------------------------------------------------------------------
// Pure attribution unit
// ---------------------------------------------------------------------------

it('attributes by tier without running Git', () => {
  const hunk = (path: string, text: string) => ({
    path,
    preamble: `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n`,
    header: '@@ -1,2 +1,3 @@',
    line: 1,
    text,
  })
  const analyzed = [{
    hunk: hunk('src/a.ts', '@@ -1,2 +1,3 @@\n export class Client {\n+  session(clusterId: string) {}\n }\n'),
    identifiers: [{ identifier: 'clusterId', line: 2, text: '  session(clusterId: string) {}' }],
    cloudKeys: ['cluster', 'session'],
    classEvidence: new Map([['cluster', { identifier: 'clusterId', line: 2, text: '' }]]),
    discovered: [{ identifier: 'regionAlias', line: 2, score: 4 }],
  }]
  const attributions = attributeCloudSourceHunks({
    pages: ['A.md', 'B.md', 'C.md'],
    bindings: [
      { page: 'A.md', semanticKeys: new Set(['cluster']), paths: [], discovery: false, legacyWholeDiff: false },
      { page: 'B.md', semanticKeys: new Set(), paths: ['src/a.ts'], discovery: true, legacyWholeDiff: false },
      { page: 'C.md', semanticKeys: new Set(['telemetry']), paths: [], discovery: false, legacyWholeDiff: false },
    ],
    hunks: analyzed,
    maxPageDiffBytes: 64 * 1024,
  })
  const [a, b, c] = attributions
  expect(a.matched_by).toEqual(['semantic:cluster @ src/a.ts:2'])
  expect(a.discovered).toEqual([])
  expect(b.discovered).toEqual(['discovered: regionAlias @ src/a.ts:2'])
  expect(b.path_only).toEqual([])
  expect(c.empty).toBe(true)
})

it('drops whole hunks rather than slicing one when the page budget is tight', () => {
  const hunkText = `@@ -1,2 +1,3 @@\n export class Client {\n+  session(clusterId: string) {}\n }\n`
  const first = { path: 'src/a.ts', preamble: 'diff --git a/src/a.ts b/src/a.ts\n', header: '@@ -1,2 +1,3 @@', line: 1, text: hunkText }
  const second = { ...first, header: '@@ -10,2 +11,3 @@', line: 11 }
  const entries = [first, second].map(item => ({
    hunk: item,
    identifiers: [{ identifier: 'clusterId', line: 2, text: 'session(clusterId)' }],
    cloudKeys: ['cluster'],
    classEvidence: new Map([['cluster', { identifier: 'clusterId', line: 2, text: '' }]]),
    discovered: [],
  }))
  const [attribution] = attributeCloudSourceHunks({
    pages: ['A.md'],
    bindings: [{ page: 'A.md', semanticKeys: new Set(['cluster']), paths: [], discovery: false, legacyWholeDiff: false }],
    hunks: entries,
    maxPageDiffBytes: Buffer.byteLength(first.preamble) + Buffer.byteLength(hunkText),
  })
  expect(attribution.hunks).toHaveLength(1)
  expect(attribution.truncated).toBe(true)
  expect(attribution.dropped_hunks).toBe(1)
  // The surviving hunk is whole: its header and every line are present.
  expect(attribution.hunks[0].text).toBe(hunkText)
})