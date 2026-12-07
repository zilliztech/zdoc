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
import { parseCloudSourceConfig } from '../../core/cloud-source'
import { sdkRepositoryFor } from '../../core/groups'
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
      pin: 'd'.repeat(40),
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

describe('sdkRepositoryFor', () => {
  it('derives the SDK repository by convention and keeps explicit overrides', () => {
    expect(sdkRepositoryFor('node')).toBe('milvus-io/milvus-sdk-node')
    expect(sdkRepositoryFor('rust')).toBe('milvus-io/milvus-sdk-rust')
    // The override table is reachable only once the group joins SHARED_DOC_GROUPS, which is
    // the same registry change that makes the manual publishable.
    expect(sdkRepositoryFor('python')).toBeUndefined()
    expect(sdkRepositoryFor('guides')).toBeUndefined()
    expect(sdkRepositoryFor('unknown')).toBeUndefined()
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
    expect(report.proposal?.lock.watchers['global-cluster']).toEqual({ commit: 'd'.repeat(40) })
    expect(report.proposal?.watchers[0].pin).toBe('d'.repeat(40))
    expect(report.proposal_skipped).toBeNull()
  })

  it('never rewrites a group that already declares cloud-source.yaml', () => {
    const report = discoverCloudSurfaces(input({ configPresent: true }))
    expect(report.proposal).toBeNull()
    expect(report.proposal_skipped).toContain('already declares cloud-source.yaml')
  })

  it('refuses a proposed page whose basename already exists upstream', () => {
    const report = discoverCloudSurfaces(input({ pages: [...PAGES, 'Something/GlobalCluster.md'], pagePresence: () => 'present' }))
    expect(report.proposal).toBeNull()
    expect(report.proposal_skipped).toContain('not proven absent')
  })

  it('keeps only the class the module itself classifies', () => {
    const report = discoverCloudSurfaces(input({
      sourceFiles: ['src/v2/client/global_cluster.rs'],
      sourceText: () => '//! Zilliz Cloud only.\npub struct FixedServerNameVerifier;\n',
    }))
    expect(report.proposal?.watchers[0].symbols).toEqual(['cluster'])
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
    expect(report.proposal?.lock.watchers['global-cluster'].commit).toBe('e'.repeat(40))
  })

  it('keeps the lock shape stable when the bootstrap pin is the only input that changed', () => {
    const first = discoverCloudSurfaces(input())
    const second = discoverCloudSurfaces(input({ source: { ...input().source!, pin: 'e'.repeat(40) } }))
    expect(first.proposal?.lockText).not.toBe(second.proposal?.lockText)
    expect(second.proposal?.lock.watchers['global-cluster'].commit).toBe('e'.repeat(40))
  })
})