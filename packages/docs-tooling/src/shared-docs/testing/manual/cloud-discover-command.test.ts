// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'

/**
 * The CLI is the only caller that touches Git and the filesystem; core is already covered with
 * injected callbacks. This test keeps the boundary honest: a real repository, a real group
 * directory outside the checkout, and a hash check that the command never mutates its input.
 */

const REPO_ROOT = fileURLToPath(new URL('../../../../../../', import.meta.url))
const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_AUTHOR_NAME: 'discovery-test',
  GIT_AUTHOR_EMAIL: 'discovery@example.com',
  GIT_COMMITTER_NAME: 'discovery-test',
  GIT_COMMITTER_EMAIL: 'discovery@example.com',
}

function git(repo: string, args: readonly string[]): string {
  return execFileSync('git', ['-c', 'commit.gpgsign=false', '-C', repo, ...args], { env: GIT_ENV, encoding: 'utf8' })
}

function initRepo(root: string): void {
  git(root, ['init', '--quiet', '--initial-branch=main', '--object-format=sha1', '--template='])
}

function commit(repo: string, message: string): string {
  git(repo, ['add', '--all'])
  git(repo, ['commit', '--quiet', '-m', message])
  return git(repo, ['rev-parse', 'HEAD']).trim()
}

function write(root: string, file: string, text: string): void {
  mkdirSync(join(root, file, '..'), { recursive: true })
  writeFileSync(join(root, file), text)
}

const roots: string[] = []
function tempRoot(): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'zdoc-cloud-discover-')))
  roots.push(root)
  return root
}

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true })
})

function fixture(): { group: string; docs: string; sdk: string; out: string; sdkBase: string; sdkHead: string } {
  const root = tempRoot()
  const group = join(root, 'fixture')
  mkdirSync(group, { recursive: true })

  const docs = join(root, 'docs-repo')
  mkdirSync(docs, { recursive: true })
  initRepo(docs)
  write(docs, 'docs/Client/ConnectConfig.md', '# Connect\n\nConfigure the client.\n')
  write(docs, 'docs/Client/MilvusClientV2.md', '# MilvusClientV2\n\nA MilvusClientV2Session routes DQL requests.\n')
  write(docs, 'docs/DataImport/BulkImport.md', '# BulkImport\n\nBulkImport targets Zilliz Cloud object storage.\n')
  write(docs, 'docs/Vector/search.md', '# Search\n\nSearch prose mentions projectId.\n')
  const current = commit(docs, 'current')
  write(docs, 'docs/Vector/search.md', '# Search\n\nSearch prose mentions projectId and regionId.\n')
  const next = commit(docs, 'next')

  const sdk = join(root, 'sdk-repo')
  mkdirSync(sdk, { recursive: true })
  initRepo(sdk)
  // The surface arrives in a second commit, so the bootstrap pin can prove the commit before
  // its introduction instead of collapsing to the root.
  write(sdk, 'README.md', '# fixture sdk\n')
  const sdkBase = commit(sdk, 'sdk baseline')
  write(sdk, 'src/v2/bulk_import.rs', '// Zilliz Cloud only. Returns the cloud deployment target.\npub struct BulkImportError;\n')
  write(sdk, 'src/v2/client/session.rs', '//! Zilliz Cloud only. Cluster-scoped DQL session views.\npub struct MilvusClientV2Session;\n')
  write(sdk, 'src/v2/client/global_cluster.rs', '//! **Zilliz Cloud only.** Global-cluster topology discovery and primary failover.\npub struct FixedServerNameVerifier;\npub const REQUEST_TIMEOUT: u64 = 10;\n')
  write(sdk, 'src/v2/types/global_cluster.rs', '//! **Zilliz Cloud only.** Global-cluster topology types.\npub struct ClusterCapability;\n')
  const sdkHead = commit(sdk, 'sdk')

  write(group, 'manual.yaml', [
    'schema_version: 1',
    'source:',
    '  dir: docs',
    'publish:',
    '  manual: fixture',
    '',
  ].join('\n'))
  write(group, 'Variables.json', '{}\n')
  write(group, 'lock.yaml', `schema_version: 1\ncurrent: ${current}\nnext: ${next}\n`)

  return { group, docs, sdk, out: join(root, 'out'), sdkBase, sdkHead }
}

function run(args: readonly string[]): string {
  return execFileSync(process.execPath, ['scripts/docs-tooling.js', 'shared-docs', 'cloud-discover', ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' },
  })
}

describe('shared-docs cloud-discover', () => {
  it('narrows the source scan to --source-subpath before any cap applies', () => {
    const f = fixture()
    const reportOf = () => JSON.parse(readFileSync(join(f.out, 'cloud-discovery.json'), 'utf8')) as {
      surfaces: { scanned_files: number; candidates: { file: string }[] }
    }
    run([
      '--shared-docs', f.group, '--repo', f.docs, '--source-repo', f.sdk, '--source-ref', f.sdkHead,
      '--source-repository', 'milvus-io/milvus-fixture', '--out', f.out, '--json',
    ])
    const whole = reportOf()
    // The fixture SDK carries exactly four scannable surface files at the root scope.
    expect(whole.surfaces.scanned_files).toBe(4)

    // Narrowing to a subtree both scopes the attribution set and, for a monorepo-sized
    // checkout, is what keeps the file listing under the scan caps at all.
    run([
      '--shared-docs', f.group, '--repo', f.docs, '--source-repo', f.sdk, '--source-ref', f.sdkHead,
      '--source-repository', 'milvus-io/milvus-fixture', '--source-subpath', 'src/v2/types', '--out', f.out, '--json',
    ])
    const scoped = reportOf()
    expect(scoped.surfaces.scanned_files).toBe(1)
    expect(scoped.surfaces.candidates.every(surface => surface.file.startsWith('src/v2/types/'))).toBe(true)
  })

  it('reports a new cloud page and emits a validated config pair without touching the group', () => {
    const { group, docs, sdk, out, sdkBase, sdkHead } = fixture()
    const before = {
      manual: readFileSync(join(group, 'manual.yaml'), 'utf8'),
      lock: readFileSync(join(group, 'lock.yaml'), 'utf8'),
      variables: readFileSync(join(group, 'Variables.json'), 'utf8'),
    }
    const stdout = run([
      '--shared-docs', group,
      '--repo', docs,
      '--source-repo', sdk,
      '--source-track', 'main',
      '--source-repository', 'milvus-io/milvus-sdk-fixture',
      '--out', out,
      '--emit-config',
    ])
    expect(stdout).toContain('shared-docs-cloud-discovery: fixture')
    expect(stdout).toContain('config proposal: 1 watcher(s)')

    const report = JSON.parse(readFileSync(join(out, 'cloud-discovery.json'), 'utf8')) as {
      read_only: boolean
      source: { sha: string }
      proposal: { watchers: { name: string; page: string; files: string[]; symbols: string[]; path_only: boolean }[] }
    }
    expect(report.read_only).toBe(true)
    expect(report.source.sha).toBe(sdkHead)
    expect(report.proposal.watchers).toHaveLength(1)
    expect(report.proposal.watchers[0]).toMatchObject({
      name: 'global-cluster',
      page: 'Client/GlobalCluster.md',
      files: ['src/v2/client/global_cluster.rs', 'src/v2/types/global_cluster.rs'],
      // The bootstrap pin precedes the files, so the anchors are omitted and the first
      // refresh attributes by the watcher paths.
      symbols: [],
      path_only: true,
    })

    const proposed = readFileSync(join(out, 'proposed', 'cloud-source.yaml'), 'utf8')
    expect(proposed).toContain('repository: "milvus-io/milvus-sdk-fixture"')
    expect(proposed).not.toContain('symbols:')
    expect(readFileSync(join(out, 'proposed', 'cloud-source.lock.yaml'), 'utf8')).toContain(`commit: ${sdkBase}`)

    expect(readFileSync(join(group, 'manual.yaml'), 'utf8')).toBe(before.manual)
    expect(readFileSync(join(group, 'lock.yaml'), 'utf8')).toBe(before.lock)
    expect(readFileSync(join(group, 'Variables.json'), 'utf8')).toBe(before.variables)
  })

  it('reports only when the group already declares a cloud-source surface', () => {
    const { group, docs, sdk, out } = fixture()
    write(group, 'cloud-source.yaml', 'schema_version: 1\nwatchers:\n  - name: existing\n    repository: milvus-io/milvus-sdk-fixture\n    track: main\n    source_globs:\n      - src/v2/**\n    cloud_pages:\n      - Client/Existing.md\n')
    write(group, 'cloud-source.lock.yaml', `schema_version: 1\nwatchers:\n  existing:\n    commit: ${'a'.repeat(40)}\n`)
    run([
      '--shared-docs', group,
      '--repo', docs,
      '--source-repo', sdk,
      '--source-track', 'main',
      '--source-repository', 'milvus-io/milvus-sdk-fixture',
      '--out', out,
      '--emit-config',
    ])
    const report = JSON.parse(readFileSync(join(out, 'cloud-discovery.json'), 'utf8')) as { proposal: unknown; config_present: boolean }
    expect(report.config_present).toBe(true)
    expect(report.proposal).toBeNull()
  })

  it('reads marker patterns and test exclusions from the group lane.yaml', () => {
    const { group, docs, sdk, out } = fixture()
    write(sdk, 'src/v2/client/go_session_test.go', '// Zilliz Cloud only\npackage client\n')
    const sdkWithTest = commit(sdk, 'sdk with test file')
    write(group, 'lane.yaml', [
      'schema_version: 1',
      'id: fixture',
      'kind: shared-docs-manual',
      'display_name: Fixture',
      'source:',
      '  adapter: shared-docs-git-docs',
      '  pin:',
      '    file: shared-docs/fixture/lock.yaml',
      '    semantics: global',
      'pages:',
      '  model: manual-layout',
      '  manual_config: shared-docs/fixture/manual.yaml',
      'translation:',
      '  pipeline: fetch-manual',
      '  locales: [zh-CN]',
      'capabilities:',
      '  markers:',
      '    - id: zilliz-cloud-only',
      "      pattern: 'Zilliz Cloud only|Zilliz Cloud-only|@zillizCloudOnly'",
      '      scope: sdk-source',
      '  lexicon:',
      "    excludes: ['**/*.test.*']",
      "    test_file_globs: ['**/*_test.go']",
      '',
    ].join('\n'))
    run([
      '--shared-docs', group,
      '--repo', docs,
      '--source-repo', sdk,
      '--source-ref', sdkWithTest,
      '--source-track', 'main',
      '--source-repository', 'milvus-io/milvus-fixture',
      '--out', out,
      '--json',
    ])
    const report = JSON.parse(readFileSync(join(out, 'cloud-discovery.json'), 'utf8')) as {
      source: { sha: string }
      surfaces: {
        candidates: { file: string }[]
        total_candidates: number
        omitted_candidates: number
        truncated: boolean
        filtered_files: { test: number; generated: number; excluded: number; non_source: number }
      }
      pages: { total_candidates: number; omitted_candidates: number; truncated: boolean }
      lexicon_gaps_total: number
      lexicon_gaps_omitted: number
    }
    expect(report.source.sha).toBe(sdkWithTest)
    const files = report.surfaces.candidates.map(surface => surface.file)
    expect(files).not.toContain('src/v2/client/go_session_test.go')
    expect(files).toContain('src/v2/client/global_cluster.rs')
    expect(report.surfaces.filtered_files.test).toBe(1)
    expect(typeof report.surfaces.total_candidates).toBe('number')
    expect(typeof report.surfaces.omitted_candidates).toBe('number')
    expect(typeof report.pages.total_candidates).toBe('number')
    expect(typeof report.lexicon_gaps_total).toBe('number')
    expect(typeof report.lexicon_gaps_omitted).toBe('number')
  })

})
