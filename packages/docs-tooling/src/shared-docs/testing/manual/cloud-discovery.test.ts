// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  commonScope,
  discoverCloudSurfaces,
  planCloudSourceProposal,
  proposeLogicalPage,
  renderCloudDiscoveryMarkdown,
  serializeCloudSourceConfig,
  type CloudDiscoveryInput,
} from '../../core/cloud-discovery'
import { loadCloudParamLexicon } from '../../core/cloud-param-lexicon'
import { parseCloudStateConfig, CLOUD_STATE_SCHEMA_VERSION } from '../../core/cloud-state'
import { parseCloudSourceConfig, planCloudSourceAnchorProbes } from '../../core/cloud-source'
import { sdkRepositoryFor, sdkSourceSubpathFor } from '../../core/groups'
import type { ManualConfig, PageLock } from '../../core/types'

const LEXICON_TEXT = readFileSync(new URL('../../core/cloud-param-lexicon.yaml', import.meta.url), 'utf8')
const lexiconResult = loadCloudParamLexicon(LEXICON_TEXT)
if ('errors' in lexiconResult) throw new Error(JSON.stringify(lexiconResult.errors))
const lexicon = lexiconResult.lexicon

const LOCK: PageLock = {
  schema_version: 1,
  current: 'a'.repeat(40),
  next: 'b'.repeat(40),
}

const MANUAL: ManualConfig = {
  schema_version: 1,
  source: { dir: 'docs' },
  publish: { manual: 'fixture' },
  metadata: {
    'Vector/search.md': { description: 'Search with projectId routing.' },
    'Client/Cloud.md': { description: 'A registered cloud page.' },
  },
  exclude: ['Management/'],
  cloud_pages: { 'Client/Cloud.md': { file: 'Cloud.md' } },
  transforms: { 'Client/Transformed.md': [{ operation: 'add', target: { block: 'cloud-note' }, content: { file: 'note.md' } }] },
}

const PAGES = [
  'Client/ConnectConfig.md',
  'Client/Transformed.md',
  'Client/MilvusClientV2.md',
  'DataImport/BulkImport.md',
  'Management/RunningRequestInfo.md',
  'Vector/search.md',
]

const PAGE_BODIES: Record<string, string> = {
  'Client/ConnectConfig.md': 'Configure the client.\n',
  'Client/Transformed.md': 'Transformed page.\n',
  'Client/MilvusClientV2.md': 'A MilvusClientV2Session routes DQL requests.\n',
  'DataImport/BulkImport.md': 'BulkImport targets Zilliz Cloud object storage.\n',
  'Management/RunningRequestInfo.md': 'projectId appears but the page is excluded.\n',
  'Vector/search.md': 'Search prose mentions projectId.\n',
}

const SOURCE_FILES: Record<string, string> = {
  'src/v2/bulk_import.rs': [
    '// Zilliz Cloud only. Returns the cloud deployment target.',
    'pub struct BulkImportError;',
  ].join('\n'),
  'src/v2/client/session.rs': [
    '//! Zilliz Cloud only. Cluster-scoped DQL session views.',
    'pub struct MilvusClientV2Session;',
  ].join('\n'),
  'src/v2/client/global_cluster.rs': [
    '//! **Zilliz Cloud only.** Global-cluster topology discovery and primary failover.',
    'pub struct FixedServerNameVerifier;',
    'pub const REQUEST_TIMEOUT: u64 = 10;',
  ].join('\n'),
  'src/v2/types/global_cluster.rs': [
    '//! **Zilliz Cloud only.** Global-cluster topology types.',
    'pub struct ClusterCapability;',
  ].join('\n'),
  'src/v2/client/telemetry.rs': 'pub struct ClientTelemetry;\n',
}

function input(overrides: Partial<CloudDiscoveryInput> = {}): CloudDiscoveryInput {
  return {
    group: 'fixture',
    manual: MANUAL,
    lexicon,
    source: {
      repository: 'milvus-io/milvus-sdk-fixture',
      track: 'main',
      ref: 'HEAD',
      sha: 'c'.repeat(40),
      pinned: false,
    },
    configPresent: false,
    pages: PAGES,
    pageBody: page => PAGE_BODIES[page],
    pagePresence: page => (page === 'Client/GlobalCluster.md' ? 'absent' : 'present'),
    sourceFiles: Object.keys(SOURCE_FILES),
    sourceText: file => SOURCE_FILES[file],
    ...overrides,
  }
}

function bootstrapInput(overrides: Partial<CloudDiscoveryInput> = {}): CloudDiscoveryInput {
  return input({
    source: { ...input().source!, pin: 'd'.repeat(40) },
    ...overrides,
  })
}

describe('parseCloudStateConfig', () => {
  it('parses the shipped rust state file shape and rejects a malformed one', () => {
    const good = parseCloudStateConfig(`schema_version: ${CLOUD_STATE_SCHEMA_VERSION}\nstatus: exited\ndecided_at: '2026-12-08'\nreason: >-\n  left the lane in #1945\n`)
    expect('state' in good && good.state).toEqual({
      status: 'exited',
      reason: 'left the lane in #1945',
      decided_at: '2026-12-08',
    })
    // A missing file is the default "not exited": delivery stays on.
    expect(parseCloudStateConfig(undefined)).toEqual({ state: null })
    // Fail closed on the shapes that would silently flip delivery.
    const unknownField = parseCloudStateConfig(`schema_version: ${CLOUD_STATE_SCHEMA_VERSION}\nstatus: exited\nreason: x\nmagic: 1\n`)
    expect('errors' in unknownField && unknownField.errors.map(error => error.code)).toContain('CLOUD_STATE_FIELD_UNKNOWN')
    const badStatus = parseCloudStateConfig(`schema_version: ${CLOUD_STATE_SCHEMA_VERSION}\nstatus: paused\n`)
    expect('errors' in badStatus && badStatus.errors.map(error => error.code)).toContain('CLOUD_STATE_STATUS_INVALID')
    const noReason = parseCloudStateConfig(`schema_version: ${CLOUD_STATE_SCHEMA_VERSION}\nstatus: exited\n`)
    expect('errors' in noReason && noReason.errors.map(error => error.code)).toContain('CLOUD_STATE_REASON_MISSING')
  })
})

describe('sdkRepositoryFor', () => {
  it('derives the SDK repository by convention and keeps explicit overrides', () => {
    expect(sdkRepositoryFor('node')).toBe('milvus-io/milvus-sdk-node')
    expect(sdkRepositoryFor('rust')).toBe('milvus-io/milvus-sdk-rust')
    expect(sdkRepositoryFor('python')).toBe('milvus-io/pymilvus')
    expect(sdkRepositoryFor('guides')).toBeUndefined()
    expect(sdkRepositoryFor('unknown')).toBeUndefined()
  })

  it('maps go to the monorepo client subtree, not the deprecated standalone SDK', () => {
    expect(sdkRepositoryFor('go')).toBe('milvus-io/milvus')
    expect(sdkSourceSubpathFor('go')).toBe('client')
    // Standalone SDK checkouts scan whole.
    expect(sdkSourceSubpathFor('node')).toBeUndefined()
    expect(sdkSourceSubpathFor('cpp')).toBeUndefined()
    expect(sdkSourceSubpathFor('guides')).toBeUndefined()
    expect(sdkSourceSubpathFor('nope')).toBeUndefined()
  })
})

describe('page identity helpers', () => {
  it('groups the client and type files of one module under a single logical page', () => {
    expect(proposeLogicalPage(['src/v2/client/global_cluster.rs', 'src/v2/types/global_cluster.rs'])).toBe('Client/GlobalCluster.md')
    expect(proposeLogicalPage(['src/v2/types/cluster_capability.rs'])).toBe('Types/ClusterCapability.md')
    expect(commonScope(['src/v2/client/global_cluster.rs', 'src/v2/types/global_cluster.rs'])).toBe('src/v2/**')
  })

  it('serializes a config the real parser accepts', () => {
    const text = serializeCloudSourceConfig({
      schema_version: 1,
      sources: [{ id: 'sdk', repository: 'milvus-io/milvus-sdk-fixture', track: 'main', paths: ['src/v2/**'] }],
      watchers: [{ name: 'global-cluster', source: 'sdk', paths: ['src/v2/client/global_cluster.rs'], symbols: ['semantic:cluster'], discovery: true, cloud_pages: ['Client/GlobalCluster.md'] }],
    })
    const parsed = parseCloudSourceConfig(text, { file: 'cloud-source.yaml' })
    expect('errors' in parsed).toBe(false)
    if ('config' in parsed) expect(parsed.config.watchers[0].cloud_pages).toEqual(['Client/GlobalCluster.md'])
  })

  it('quotes path scalars so a round-trip cannot truncate at a YAML comment marker', () => {
    const text = serializeCloudSourceConfig({
      schema_version: 1,
      sources: [{ id: 'sdk', repository: 'milvus-io/milvus-sdk-fixture', track: 'main', paths: ['src/a #b/**'] }],
      watchers: [{ name: 'page', source: 'sdk', paths: ['src/a #b/page.rs'], discovery: true, cloud_pages: ['Client/Page.md'] }],
    })
    const parsed = parseCloudSourceConfig(text, { file: 'cloud-source.yaml' })
    expect('errors' in parsed).toBe(false)
    if ('config' in parsed) {
      expect(parsed.config.sources?.[0].paths).toEqual(['src/a #b/**'])
      expect(parsed.config.watchers[0].paths).toEqual(['src/a #b/page.rs'])
    }
  })
  it('matches lane-configured marker patterns including Java @zillizCloudOnly and Zilliz Cloud-only', () => {
    const capabilities = {
      markers: [{ id: 'zilliz-cloud-only', pattern: 'Zilliz Cloud only|Zilliz Cloud-only|@zillizCloudOnly', scope: 'sdk-source' as const }],
      lexicon: { test_file_globs: ['**/src/test/**', '**/*Test.java'] },
    }
    const report = discoverCloudSurfaces(input({
      capabilities,
      source: { ...input().source!, repository: 'milvus-io/milvus-sdk-java' },
      sourceFiles: [
        'sdk-core/src/main/java/io/milvus/v2/client/MilvusClientV2Session.java',
        'sdk-core/src/main/java/io/milvus/v2/client/CloudSurface.java',
        'sdk-core/src/test/java/io/milvus/v2/client/FooTest.java',
        'sdk-core/src/main/java/io/milvus/v2/client/MilvusClientV2Test.java',
      ],
      sourceText: file => {
        if (file.endsWith('MilvusClientV2Session.java')) return '@zillizCloudOnly\npublic class MilvusClientV2Session {}\n'
        if (file.endsWith('CloudSurface.java')) return '// Zilliz Cloud-only surface\npublic class CloudSurface {}\n'
        return '// Zilliz Cloud only test\npublic class FooTest {}\n'
      },
    }))
    const files = report.surfaces.candidates.map(surface => surface.file)
    expect(files).toContain('sdk-core/src/main/java/io/milvus/v2/client/MilvusClientV2Session.java')
    expect(files).toContain('sdk-core/src/main/java/io/milvus/v2/client/CloudSurface.java')
    expect(files).not.toContain('sdk-core/src/test/java/io/milvus/v2/client/FooTest.java')
    expect(files).not.toContain('sdk-core/src/main/java/io/milvus/v2/client/MilvusClientV2Test.java')
    expect(report.surfaces.filtered_files.test).toBe(2)
  })

  it('excludes Go _test.go, Python tests and Rust inline #[cfg(test)] blocks from surfaces and lexicon gaps', () => {
    const go = discoverCloudSurfaces(input({
      capabilities: {
        markers: [{ id: 'zilliz-cloud-only', pattern: 'Zilliz Cloud only|Zilliz Cloud-only|@zillizCloudOnly', scope: 'sdk-source' as const }],
        lexicon: { excludes: ['**/*.test.*'], test_file_globs: ['**/*_test.go'] },
      },
      sourceFiles: ['client/milvusclient/session.go', 'client/milvusclient/session_test.go'],
      sourceText: file => file.endsWith('_test.go')
        ? '// Zilliz Cloud only\npackage milvusclient\ntype TestCloudOnlyThing struct{}\n'
        : '// Zilliz Cloud only\npackage milvusclient\ntype ClientSession struct{}\n',
    }))
    expect(go.surfaces.candidates.map(surface => surface.file)).toEqual(['client/milvusclient/session.go'])
    expect(go.surfaces.filtered_files.test).toBe(1)

    const python = discoverCloudSurfaces(input({
      capabilities: {
        markers: [{ id: 'zilliz-cloud-only', pattern: 'Zilliz Cloud only|Zilliz Cloud-only|@zillizCloudOnly', scope: 'sdk-source' as const }],
        lexicon: { excludes: ['**/*.test.*'], test_file_globs: ['**/tests/**', '**/test_*.py'] },
      },
      sourceFiles: ['pymilvus/volume.py', 'pymilvus/tests/test_volume.py', 'pymilvus/test_volume.py'],
      sourceText: file => file.endsWith('volume.py') && !file.includes('/tests/') && !file.endsWith('test_volume.py')
        ? '# Zilliz Cloud only\nclass VolumeManager: pass\n'
        : '# Zilliz Cloud only\nclass CloudOnlyTest: pass\n',
    }))
    expect(python.surfaces.candidates.map(surface => surface.file)).toEqual(['pymilvus/volume.py'])
    expect(python.surfaces.filtered_files.test).toBe(2)

    const rust = discoverCloudSurfaces(input({
      capabilities: {
        markers: [{ id: 'zilliz-cloud-only', pattern: 'Zilliz Cloud only|Zilliz Cloud-only|@zillizCloudOnly', scope: 'sdk-source' as const }],
        lexicon: { excludes: ['**/*.test.*'], test_file_globs: ['**/tests/**'], test_block_adapter: 'rust-cfg-test' },
      },
      sourceFiles: ['src/v2/client/session.rs'],
      sourceText: () => [
        'pub struct Session;',
        '#[cfg(test)]',
        'mod tests {',
        '  // Zilliz Cloud only',
        '  fn fixture() { let mysteryWidget = "cloud project"; }',
        '}',
      ].join('\n'),
    }))
    expect(rust.surfaces.candidates).toEqual([])
    expect(rust.lexicon_gaps.some(gap => gap.identifier === 'mysteryWidget')).toBe(false)
  })

  it('reports truncation and omitted counts in the JSON report and markdown', () => {
    const report = discoverCloudSurfaces(input({
      limits: { maxPageCandidates: 1, maxSurfaceCandidates: 1, maxLexiconGaps: 1 },
      pages: ['Vector/search.md', 'Client/Extra.md'],
      pageBody: page => (page === 'Client/Extra.md' ? 'ClusterId routes cluster traffic.\n' : PAGE_BODIES[page]),
      sourceFiles: [...Object.keys(SOURCE_FILES), 'src/v2/client/mystery.rs'],
      sourceText: file => (file === 'src/v2/client/mystery.rs'
        ? 'export const mysteryWidget = 1\nexport const anotherWidget = 2\nexport const thirdWidget = 3\n// cloud project\n'
        : SOURCE_FILES[file]),
    }))
    expect(report.pages.total_candidates).toBeGreaterThan(1)
    expect(report.pages.omitted_candidates).toBeGreaterThan(0)
    expect(report.pages.truncated).toBe(true)
    expect(report.surfaces.total_candidates).toBeGreaterThan(1)
    expect(report.surfaces.omitted_candidates).toBeGreaterThan(0)
    expect(report.surfaces.truncated).toBe(true)
    expect(report.lexicon_gaps_omitted).toBeGreaterThan(0)
    expect(report.notes.some(note => note.includes('omitted'))).toBe(true)
    const markdown = renderCloudDiscoveryMarkdown(report)
    expect(markdown).toContain('Truncated')
    expect(markdown).toContain('omitted')
    expect(markdown).toContain('truncated=true')
  })

})

describe('discoverCloudSurfaces', () => {
  it('separates owned pages, documented surfaces and one new cloud page', () => {
    const report = discoverCloudSurfaces(input())
    expect(report.read_only).toBe(true)
    expect(report.source?.sha).toBe('c'.repeat(40))

    const pages = report.pages.candidates.map(candidate => candidate.page)
    expect(pages).toContain('Vector/search.md')
    expect(pages).not.toContain('Management/RunningRequestInfo.md')
    expect(pages).not.toContain('Client/Transformed.md')
    expect(pages).not.toContain('Client/Cloud.md')

    const byFile = new Map(report.surfaces.candidates.map(surface => [surface.file, surface]))
    expect(byFile.get('src/v2/bulk_import.rs')?.action).toBe('already-documented')
    expect(byFile.get('src/v2/client/session.rs')?.action).toBe('already-documented')
    expect(byFile.get('src/v2/client/global_cluster.rs')?.action).toBe('new-cloud-page')
    expect(byFile.get('src/v2/types/global_cluster.rs')?.action).toBe('new-cloud-page')
    expect(byFile.get('src/v2/client/telemetry.rs')).toBeUndefined()

    expect(report.proposal?.watchers).toHaveLength(1)
    const watcher = report.proposal!.watchers[0]
    expect(watcher.name).toBe('global-cluster')
    expect(watcher.page).toBe('Client/GlobalCluster.md')
    expect(watcher.files).toEqual(['src/v2/client/global_cluster.rs', 'src/v2/types/global_cluster.rs'])
    expect(watcher.symbols).toEqual(['cluster'])
    expect(report.proposal?.lock.watchers['global-cluster']).toEqual({ commit: 'c'.repeat(40) })
    expect(report.proposal?.watchers[0].pin).toBe('c'.repeat(40))
    expect(report.proposal?.watchers[0].symbols).toEqual(['cluster'])
    expect(report.proposal?.watchers[0].path_only).toBe(false)
    expect(report.proposal_skipped).toBeNull()
  })

  it('never rewrites a group that already declares cloud-source.yaml', () => {
    const report = discoverCloudSurfaces(input({ configPresent: true }))
    expect(report.proposal).toBeNull()
    expect(report.proposal_skipped).toContain('already declares cloud-source.yaml')
  })

  it('suppresses the config proposal for an exited group but keeps the scan and the reason', () => {
    const report = discoverCloudSurfaces(input({
      cloudState: { status: 'exited', reason: 'left the layer-2 lane in #1945', decided_at: '2026-12-08' },
    }))
    expect(report.proposal).toBeNull()
    expect(report.proposal_skipped).toContain('cloud-state.yaml')
    expect(report.proposal_skipped).toContain('#1945')
    // The scan itself still ran: the fixture's planted surface stays in the report, so a
    // re-entry decision can be made from evidence instead of silence.
    expect(report.surfaces.candidates.map(surface => surface.file)).toContain('src/v2/client/global_cluster.rs')
    expect(renderCloudDiscoveryMarkdown(report)).toContain('cloud-state.yaml')
  })

  it('keeps the proposal for a group whose state file is not exited', () => {
    const report = discoverCloudSurfaces(input({ cloudState: { status: 'adopted', reason: 'active again' } }))
    expect(report.proposal?.watchers).toHaveLength(1)
    expect(report.proposal_skipped).toBeNull()
    expect(renderCloudDiscoveryMarkdown(report)).not.toContain('cloud-state.yaml')
  })

  it('refuses a proposed page whose basename already exists in the manual or upstream', () => {
    const report = discoverCloudSurfaces(input({
      pages: [...PAGES, 'Other/GlobalCluster.md'],
      pagePresence: page => (page === 'Client/GlobalCluster.md' ? 'absent' : 'present'),
    }))
    expect(report.proposal).toBeNull()
    expect(report.proposal_skipped).toContain('basename already exists')
  })

  it('drops symbols for a bootstrap pin so the layer-2 anchor gate cannot fail on the first refresh', () => {
    const report = discoverCloudSurfaces(bootstrapInput())
    expect(report.proposal?.watchers[0].pin).toBe('d'.repeat(40))
    expect(report.proposal?.watchers[0].symbols).toEqual([])
    expect(report.proposal?.watchers[0].path_only).toBe(true)
    expect(report.proposal?.configText).not.toContain('symbols:')
    expect(report.proposal?.lock.watchers['global-cluster']).toEqual({ commit: 'd'.repeat(40) })
    // The layer-2 gate plans probes from the parsed config; an empty plan is the proof that
    // the first refresh cannot fail CLOUD_SOURCE_SYMBOL_NOT_FOUND at the bootstrap pin.
    const parsed = parseCloudSourceConfig(report.proposal!.configText, { file: 'cloud-source.yaml' })
    expect('config' in parsed).toBe(true)
    if ('config' in parsed) expect(planCloudSourceAnchorProbes(parsed.config)).toEqual([])
    expect(renderCloudDiscoveryMarkdown(report)).toContain('These watchers omit `symbols`')
  })

  it('keeps only the class the module itself classifies', () => {
    const report = discoverCloudSurfaces(input({
      sourceFiles: ['src/v2/client/global_cluster.rs'],
      sourceText: () => '//! Zilliz Cloud only.\npub struct FixedServerNameVerifier;\n',
    }))
    expect(report.proposal?.watchers[0].symbols).toEqual(['cluster'])
  })

  it('maps a surface against manual metadata, not only upstream bodies', () => {
    const report = discoverCloudSurfaces(input({
      manual: {
        ...MANUAL,
        metadata: {
          ...MANUAL.metadata,
          'Client/Metadata.md': { description: 'FixedServerNameVerifier configures the global endpoint.' },
        },
      },
      // The page is registered in the manual but has no upstream body; its metadata names the
      // marker's declaration, so the source surface is already documented.
      pages: [...PAGES, 'Client/Metadata.md'],
      pageBody: page => (page === 'Client/Metadata.md' ? undefined : PAGE_BODIES[page]),
      pagePresence: page => (page === 'Client/GlobalCluster.md' ? 'absent' : 'present'),
    }))
    const surfaces = report.surfaces.candidates.filter(surface => surface.file === 'src/v2/client/global_cluster.rs')
    expect(surfaces[0].mapped_pages).toContain('Client/Metadata.md')
    expect(surfaces[0].action).toBe('already-documented')
  })

  it('renders a review surface with the proposal and its anchor evidence', () => {
    const markdown = renderCloudDiscoveryMarkdown(discoverCloudSurfaces(input()))
    expect(markdown).toContain('# Cloud discovery: fixture')
    expect(markdown).toContain('GlobalCluster.md')
    expect(markdown).toContain('semantic:cluster')
    expect(markdown).toContain('(unpinned)')
  })

  it('plans nothing without a source checkout', () => {
    const planned = planCloudSourceProposal(input({ source: null }), [])
    expect(planned.proposal).toBeNull()
    expect(planned.skipped).toContain('no source checkout')
  })

  it('falls back to the scanned head when no bootstrap pin is available', () => {
    const report = discoverCloudSurfaces(input({ source: { ...input().source!, pin: undefined } }))
    expect(report.proposal?.lock.watchers['global-cluster'].commit).toBe('c'.repeat(40))
  })

  it('honors a per-watcher bootstrap pin callback over the source default', () => {
    const report = discoverCloudSurfaces(input({ sourcePin: () => 'e'.repeat(40) }))
    expect(report.proposal?.watchers[0].pin).toBe('e'.repeat(40))
    expect(report.proposal?.watchers[0].path_only).toBe(true)
    expect(report.proposal?.lock.watchers['global-cluster'].commit).toBe('e'.repeat(40))
  })

  it('keeps the lock shape stable when the bootstrap pin is the only input that changed', () => {
    const first = discoverCloudSurfaces(input())
    const second = discoverCloudSurfaces(input({ source: { ...input().source!, pin: 'e'.repeat(40) } }))
    expect(first.proposal?.lockText).not.toBe(second.proposal?.lockText)
    expect(second.proposal?.lock.watchers['global-cluster'].commit).toBe('e'.repeat(40))
  })
})