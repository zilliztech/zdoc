'use strict'

// Contract tests for the read-only cloud-parameter audit (design 12 / CA-WP9, step 9a).
//
// The audit exists to make a structural blind spot visible: a published page can describe a
// cloud-only parameter and still not be a `cloud_pages` entry, which is how
// `Client/session.md` stayed invisible to the layer-2 lane. These tests build a small group
// whose registered pages do *not* include the session page, and assert four things:
//
//   1. the session page appears under 云页候选 and in the proposals artifact;
//   2. the four tables exist and each is populated from its own rule;
//   3. `--source-repo` is required and has no fallback;
//   4. the run is read-only: the lexicon, the configuration and `manual.yaml` are
//      byte-identical afterwards, so T1 can never "fix" the lexicon behind a reviewer's back.

const test = require('node:test')
const assert = require('node:assert')
const crypto = require('node:crypto')
const { execFileSync, spawnSync } = require('node:child_process')
const { mkdtemp, mkdir, readFile, rm, writeFile } = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')

const { runAudit, parseArguments, renderReport } = require('./shared-docs-cloud-param-audit')
const path_ = require('node:path')
const { loadTypeScript } = require(path_.join(__dirname, '..', '..', 'scripts', 'lib', 'load-typescript'))
const { codeOnlyLines, isCodeShapedIdentifier } =
    loadTypeScript(path_.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'code-tokens.ts'))

const SCRIPT = path.join(__dirname, 'shared-docs-cloud-param-audit.js')
const LEXICON = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'cloud-param-lexicon.yaml')
const GIT_ENV = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Audit Fixture', GIT_AUTHOR_EMAIL: 'audit@example.test',
    GIT_COMMITTER_NAME: 'Audit Fixture', GIT_COMMITTER_EMAIL: 'audit@example.test',
}

const git = (repository, args) => execFileSync('git', ['-C', repository, ...args], { env: GIT_ENV, timeout: 60_000 }).toString('utf8').trim()

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex')

async function temp(prefix) {
    const root = await mkdtemp(path.join(path.resolve(os.tmpdir()), prefix))
    return { root, cleanup: () => rm(root, { recursive: true, force: true }) }
}

async function write(directory, relative, text) {
    await mkdir(path.dirname(path.join(directory, relative)), { recursive: true })
    await writeFile(path.join(directory, relative), text)
}

const SOURCE_FILES = {
    'milvus/bulkwriter/VolumeManager.ts': [
        'export class VolumeManager {',
        '  createVolume(projectId: string, regionId: string) { return projectId + regionId }',
        '  create(volumeName: string) { return volumeName }',
        '}',
        '',
    ].join('\n'),
    'milvus/MilvusClient.ts': [
        'export class MilvusClient {',
        '  /** Creates a session pinned to a target cluster and injects cluster_id. */',
        '  session(clusterId: string): MilvusClientSession { return new MilvusClientSession(this, clusterId) }',
        '}',
        'export class MilvusClientSession {}',
        '',
    ].join('\n'),
    'milvus/telemetry/ClientTelemetry.ts': 'export interface TelemetryConfig { enabled?: boolean }\n',
    'milvus/types/Plain.ts': 'export interface Plain { value?: string; timeout?: number }\n',
}

/**
 * One group with a registered volume page and an *unregistered* session page. The session
 * description is the real shape: it names the cloud-only class and the concatenated
 * `clusterid` spelling the manual uses.
 */
async function writeFixture(root, {
    sessionRegistered = false,
    volumeSymbols = ['semantic:volume'],
    boundPages = ['Volume/VolumeManager.md'],
    extraCloudPages = [],
    plainSources = {},
    cloudOnlyPages = [],
    watcherPaths = ['milvus/bulkwriter/VolumeManager.ts'],
    layer2 = true,
} = {}) {
    const sourceRepo = path.join(root, 'sdk')
    await mkdir(sourceRepo, { recursive: true })
    git(sourceRepo, ['init', '--quiet', '--initial-branch=main', '--object-format=sha1', '--template='])
    for (const [file, text] of Object.entries({ ...SOURCE_FILES, ...plainSources })) await write(sourceRepo, file, text)
    // The upstream docs tree the manual's `source.dir` points at. The session and close pages
    // really are upstream pages (that is the structural fact the D4 split reports); an entry in
    // `cloudOnlyPages` is deliberately absent here so the cloud-only branch is provable too.
    await write(sourceRepo, 'API_Reference/sdk/v3/Client/session.md', '# session()\n')
    await write(sourceRepo, 'API_Reference/sdk/v3/Client/close.md', '# close()\n')
    git(sourceRepo, ['add', '.'])
    git(sourceRepo, ['commit', '--quiet', '--allow-empty', '-m', 'pin'])
    const pin = git(sourceRepo, ['rev-parse', 'HEAD'])

    const sharedDocs = path.join(root, 'shared-docs')
    const groupDir = path.join(sharedDocs, 'node')
    await write(groupDir, 'Variables.json', '{}\n')
    await write(groupDir, 'source.yaml', 'schema_version: 1\nrepository: https://github.com/milvus-io/web-content\ntrack: master\n')
    await write(groupDir, 'lock.yaml', `schema_version: 1\ncurrent: ${pin}\nnext: ${pin}\n`)
    const cloudPages = ['  Volume/VolumeManager.md:', '    file: VolumeManager.md']
    for (const page of extraCloudPages) cloudPages.push(`  ${page}:`, `    file: ${path.basename(page, '.md')}.md`)
    if (sessionRegistered) cloudPages.push('  Client/session.md:', '    file: session.md')
    await write(groupDir, 'manual.yaml', [
        'schema_version: 1',
        'source:',
        '  dir: API_Reference/sdk/v3',
        'publish:',
        '  manual: node',
        'metadata:',
        '  Client/session.md:',
        '    description: This operation creates a lightweight DQL session bound to a target cluster ID. The session injects `clusterid` into search/query/get requests.',
        '  Client/close.md:',
        '    description: This operation closes a `MilvusClientSession` instance and prevents further session requests.',
        ...cloudOnlyPages.flatMap(page => [
            `  ${page}:`,
            '    description: This operation reads a `clusterId` from the control plane and streams `importJobId` progress.',
        ]),
        '  Volume/VolumeManager.md:',
        '    description: A VolumeManager manages the volumes of a Zilliz Cloud project over the control plane.',
        '  Volumes/Plain.md:',
        '    description: This interface carries a value and a timeout.',
        'cloud_pages:',
        ...cloudPages,
        '',
    ].join('\n'))
    await write(groupDir, 'content/VolumeManager.md',
        '# VolumeManager\n\nA **VolumeManager** manages volumes of a Zilliz Cloud project.\n\nUse `volume://` sources and `projectId` / `regionId` when you create a volume.\n')
    for (const page of extraCloudPages) {
        await write(groupDir, `content/${path.basename(page, '.md')}.md`, `# ${path.basename(page, '.md')}\n\nA plain page.\n`)
    }
    if (sessionRegistered) {
        await write(groupDir, 'content/session.md', '# session()\n\nCreates a session pinned to a target cluster;\nit injects `cluster_id` into requests.\n')
    }
    const watchers = ['  - name: volume-manager', '    source: sdk', '    paths:', ...watcherPaths.map(pagePath => `      - ${pagePath}`)]
    // An empty `symbols:` list is invalid on purpose: "no anchor" is the absence of the field.
    if (volumeSymbols.length > 0) watchers.push('    symbols:', ...volumeSymbols.map(symbol => `      - ${symbol}`))
    watchers.push('    discovery: true', '    cloud_pages:', ...boundPages.map(page => `      - ${page}`))
    if (layer2) {
        await write(groupDir, 'cloud-source.yaml', [
            'schema_version: 1',
            'sources:',
            '  - id: sdk',
            '    repository: milvus-io/milvus-sdk-node',
            '    track: main',
            '    paths:',
            '      - milvus/**',
            'watchers:',
            ...watchers,
            '',
        ].join('\n'))
        const lockNames = ['volume-manager']
        await write(groupDir, 'cloud-source.lock.yaml',
            `schema_version: 1\nwatchers:\n${lockNames.map(name => `  ${name}:\n    commit: ${pin}\n`).join('')}`)
    }
    return { root, sharedDocs, groupDir, sourceRepo, pin }
}

const audit = (fixture, overrides = {}) => runAudit({
    group: 'node',
    'shared-docs': fixture.sharedDocs,
    'source-repo': fixture.sourceRepo,
    // The split needs the docs tree at the lock.yaml pins; the fixture keeps both trees in one
    // Git repository, so the SDK checkout is also the upstream checkout.
    'upstream-repo': fixture.sourceRepo,
    ...overrides,
})

test('lists the unregistered session page as a cloud-page candidate and writes the proposals artifact', async () => {
    const { root, cleanup } = await temp('cloud-audit-')
    try {
        const fixture = await writeFixture(root)
        const { report, proposals } = await audit(fixture)
        const candidate = report.tables.cloud_page_candidates.find(entry => entry.page === 'Client/session.md')
        assert.ok(candidate, 'Client/session.md must be a cloud-page candidate')
        assert.deepEqual([...candidate.classes].sort(), ['cluster', 'session'])
        // The evidence is the manual description, which is where `clusterid` is written.
        assert.ok(candidate.evidence.some(evidence => evidence.includes('clusterid')), candidate.evidence.join('; '))
        // D4 split: an upstream page cannot be registered as a cloud page, so the audit says so
        // instead of recommending a change the build rejects with CONFIG_SLUG_DUPLICATE.
        assert.equal(candidate.kind, 'upstream_page')
        assert.equal(candidate.action, 'transform-or-upstream-edit')
        assert.equal(candidate.upstream.present, true)
        assert.match(candidate.suggestion, /CONFIG_SLUG_DUPLICATE/)
        // `Client/close.md` names the session class too, so it is a second upstream candidate.
        assert.ok(report.counts.cloud_page_candidates_upstream >= 1)
        assert.equal(report.counts.cloud_page_candidates_cloud_only, 0)
        assert.equal(report.tables.cloud_page_candidates.every(entry => entry.kind === 'upstream_page'), true)
        assert.equal(report.upstream.probed, true)

        // A registered page is not a candidate, and an unrelated page is not either.
        assert.equal(report.tables.cloud_page_candidates.some(entry => entry.page === 'Volume/VolumeManager.md'), false)
        assert.equal(report.tables.cloud_page_candidates.some(entry => entry.page === 'Volumes/Plain.md'), false)

        // T1 proposals exist for the group's scope, and the report names the artifact.
        assert.equal(report.proposals_file, 'cloud-param-lexicon-proposals.json')
        assert.equal(proposals.kind, 'shared-docs-cloud-param-lexicon-proposals')
        assert.ok(proposals.scan.scanned_files > 0)
        assert.ok(Array.isArray(proposals.proposals))
        assert.equal(proposals.note.includes('Advisory only'), true)
    } finally { await cleanup() }
})

test('splits a page absent from both pins into the cloud-only registration path (D4)', async () => {
    const { root, cleanup } = await temp('cloud-audit-cloud-only-')
    try {
        // A metadata key that exists at neither pin is the one case registration is legal for.
        // (A well-formed manual cannot be built this way; the audit still has to classify what
        // it reads instead of assuming every candidate is upstream.)
        const fixture = await writeFixture(root, { cloudOnlyPages: ['Client/CloudOnly.md'] })
        const { report } = await audit(fixture)
        const candidate = report.tables.cloud_page_candidates.find(entry => entry.page === 'Client/CloudOnly.md')
        assert.ok(candidate, 'the absent page must be a candidate')
        assert.equal(candidate.kind, 'cloud_only_page')
        assert.equal(candidate.action, 'register-in-cloud-pages')
        assert.equal(candidate.upstream.status, 'absent')
        assert.match(candidate.suggestion, /register it in manual.yaml/)
        assert.equal(report.counts.cloud_page_candidates_cloud_only, 1)
        // The upstream session page in the same run keeps the other action: the split is per page.
        const session = report.tables.cloud_page_candidates.find(entry => entry.page === 'Client/session.md')
        assert.equal(session.kind, 'upstream_page')
    } finally { await cleanup() }
})

test('refuses to recommend registration when --upstream-repo is absent', async () => {
    const { root, cleanup } = await temp('cloud-audit-unclassified-')
    try {
        const fixture = await writeFixture(root)
        const { report } = await audit(fixture, { 'upstream-repo': undefined })
        const candidate = report.tables.cloud_page_candidates.find(entry => entry.page === 'Client/session.md')
        assert.ok(candidate)
        assert.equal(candidate.kind, 'unknown')
        assert.equal(candidate.action, 'classify-first')
        assert.equal(candidate.upstream.status, 'unknown')
        // The audit must not tell a reviewer to register a page it could not classify.
        assert.doesNotMatch(candidate.suggestion, /register it in manual\.yaml/)
        assert.match(candidate.suggestion, /--upstream-repo/)
        assert.equal(report.upstream.probed, false)
        assert.equal(report.counts.cloud_page_candidates_unknown, report.tables.cloud_page_candidates.length)
    } finally { await cleanup() }
})

test('produces all four tables, each from its own rule', async () => {
    const { root, cleanup } = await temp('cloud-audit-tables-')
    try {
        // A registered page bound without anchors: 无锚页.
        const fixture = await writeFixture(root, { volumeSymbols: [] })
        const { report } = await audit(fixture)
        assert.deepEqual(Object.keys(report.tables).sort(), [
            'anchorless_pages', 'cloud_page_candidates', 'dead_anchors', 'should_bind_not_bound',
        ])
        assert.deepEqual(report.tables.anchorless_pages.map(entry => entry.page), ['Volume/VolumeManager.md'])
        // With no anchors, the page's own prose classes are unbound: 该绑未绑.
        const unbound = report.tables.should_bind_not_bound.find(entry => entry.page === 'Volume/VolumeManager.md')
        assert.ok(unbound)
        assert.ok(unbound.missing.includes('volume'))
        // Nothing is dead: no anchor was declared.
        assert.deepEqual(report.tables.dead_anchors, [])
    } finally { await cleanup() }
})

test('reports a registered page no watcher binds as should-bind-not-bound', async () => {
    const { root, cleanup } = await temp('cloud-audit-unbound-')
    try {
        const fixture = await writeFixture(root, {
            boundPages: ['Volumes/Other.md'], extraCloudPages: ['Volumes/Other.md'],
        })
        const { report } = await audit(fixture)
        const unbound = report.tables.should_bind_not_bound.find(entry => entry.page === 'Volume/VolumeManager.md')
        assert.ok(unbound)
        assert.equal(unbound.reason, 'registered in cloud_pages but no watcher binds it')
        assert.deepEqual(report.tables.anchorless_pages, [])
    } finally { await cleanup() }
})

test('reports an anchor that does not exist at the pin as a dead anchor', async () => {
    const { root, cleanup } = await temp('cloud-audit-dead-')
    try {
        // `telemetry` exists under milvus/telemetry/**, so it is alive; `cu` occurs nowhere in
        // this fixture. The audit reports the dead one without failing the run: reporting is
        // its contract, while the drafting lane fails closed on the same fact.
        const fixture = await writeFixture(root, { volumeSymbols: ['semantic:telemetry', 'semantic:cu'] })
        const { report } = await audit(fixture)
        assert.deepEqual(report.tables.dead_anchors.map(entry => entry.anchor), ['semantic:cu'])
        assert.equal(report.tables.dead_anchors[0].reason, 'not found at the pin')
        const alive = report.anchors.find(entry => entry.anchor === 'semantic:telemetry')
        // `TelemetryConfig` is one identifier, so the key is proven by normalization rather
        // than a word-exact hit; both are legitimate, only `missing` is not.
        assert.notEqual(alive.via, 'missing')
    } finally { await cleanup() }
})

test('T1 scans code, not comment prose, and requires an identifier shape', async () => {
    const { root, cleanup } = await temp('cloud-audit-t1-')
    try {
        // `milvus/types/Http.ts` carries the real shape of the bug: a trailing comment that
        // reads like English next to a field, and object-literal keys like `Accept`.
        const fixture = await writeFixture(root, {
            plainSources: {
                'milvus/types/Http.ts': [
                    'export interface ImportParams {',
                    '  nlist?: number; // The number of cluster units. This applies to IVF-related index types.',
                    '  headers: { Accept: string; Authorization: string };',
                    '  regionId?: string;',
                    '  storageAlias?: string;',
                    '}',
                    '',
                ].join('\n'),
            },
        })
        const { proposals } = await audit(fixture)
        const identifiers = proposals.proposals.map(proposal => proposal.identifier)
        for (const prose of ['The', 'This', 'applies', 'IVF', 'Accept', 'Authorization', 'number']) {
            assert.equal(identifiers.includes(prose), false, `${prose} must not be proposed`)
        }
        // The real field on a comment-free line still qualifies.
        assert.ok(identifiers.includes('storageAlias'), identifiers.join(', '))
    } finally { await cleanup() }
})

test('splits proposals into page-binding and whole-scope findings', async () => {
    const { root, cleanup } = await temp('cloud-audit-binding-')
    try {
        const fixture = await writeFixture(root, {
            // The page binding covers the bulk-writer module family but not milvus/grpc/**.
            watcherPaths: ['milvus/bulkwriter/**'],
            plainSources: {
                'milvus/bulkwriter/Extra.ts': 'export interface Extra { volumeName?: string; storageAlias?: string }\n',
                // In the source scope only: no watcher path selects milvus/grpc/**.
                'milvus/grpc/Data.ts': 'export interface Routing { lastPKId?: string }\n',
            },
        })
        const { proposals } = await audit(fixture)
        const byName = new Map(proposals.proposals.map(proposal => [proposal.identifier, proposal]))
        assert.equal(byName.get('storageAlias')?.binding, 'in')
        assert.equal(byName.get('lastPKId')?.binding, 'out')
        assert.equal(proposals.scan.in_binding, proposals.proposals.filter(proposal => proposal.binding === 'in').length)
        assert.equal(proposals.scan.out_of_binding, proposals.proposals.filter(proposal => proposal.binding === 'out').length)
    } finally { await cleanup() }
})

test('classifies code shape and strips comments and strings', () => {
    for (const shaped of ['clientId', 'lastPKId', 'command_id', 'CLUSTER_ID', 's3Bucket', 'allowInsertAutoId']) {
        assert.equal(isCodeShapedIdentifier(shaped), true, shaped)
    }
    for (const prose of ['The', 'This', 'applies', 'number', 'IVF', 'Accept', 'Authorization', 'cluster']) {
        assert.equal(isCodeShapedIdentifier(prose), false, prose)
    }
    const lines = codeOnlyLines([
        'const a = 1; // The number of cluster units',
        'const b = "This applies to IVF";',
        '/* The maximum',
        '   number of cluster units */',
        'const storageAlias = 2;',
    ].join('\n'), 'x.ts')
    assert.equal(lines[0].code.trim(), 'const a = 1;')
    // The string contents are gone; the statement around them survives.
    assert.equal(lines[1].code, 'const b = ;')
    assert.equal(lines[2].code.trim(), '')
    assert.equal(lines[3].code.trim(), '')
    assert.equal(lines[4].code.trim(), 'const storageAlias = 2;')
    // `#` is code in TypeScript (a private field) and a comment in Python.
    assert.equal(codeOnlyLines('const x = this.#state;', 'x.ts')[0].code, 'const x = this.#state;')
    assert.equal(codeOnlyLines('x = 1  # cluster note', 'x.py')[0].code.trim(), 'x = 1')
})

test('audits a group that still uses the v1 watcher shape', async () => {
    const { root, cleanup } = await temp('cloud-audit-v1-')
    try {
        const fixture = await writeFixture(root)
        // The pre-CA-WP9 shape: repository/track/source_globs on the watcher, no anchors.
        await write(fixture.groupDir, 'cloud-source.yaml', [
            'schema_version: 1',
            'watchers:',
            '  - name: volume-manager',
            '    repository: milvus-io/milvus-sdk-node',
            '    track: main',
            '    source_globs:',
            '      - milvus/**',
            '    cloud_pages:',
            '      - Volume/VolumeManager.md',
            '',
        ].join('\n'))
        const { report } = await audit(fixture)
        // Still readable, and the two tables that describe an anchorless binding say so.
        assert.deepEqual(report.tables.anchorless_pages.map(entry => entry.page), ['Volume/VolumeManager.md'])
        assert.ok(report.tables.should_bind_not_bound.some(entry => entry.page === 'Volume/VolumeManager.md'))
        assert.deepEqual(report.tables.dead_anchors, [])
        // The unregistered session page is still a candidate: registration never depends on
        // the configuration generation.
        assert.ok(report.tables.cloud_page_candidates.some(entry => entry.page === 'Client/session.md'))
    } finally { await cleanup() }
})

test('requires --source-repo and fails closed without it', async () => {
    const { root, cleanup } = await temp('cloud-audit-nosource-')
    try {
        const fixture = await writeFixture(root)
        await assert.rejects(audit(fixture, { 'source-repo': undefined }), /--source-repo is required/)
        await assert.rejects(audit(fixture, { group: undefined }), /--group is required/)
        await assert.rejects(audit(fixture, { 'source-repo': path.join(root, 'missing') }), /CLOUD_SOURCE_CHECKOUT_MISSING/)

        // The CLI itself exits non-zero and prints the reason, so a wrapper cannot read it
        // as a clean audit.
        const cli = spawnSync(process.execPath, [SCRIPT, '--group', 'node', '--shared-docs', fixture.sharedDocs],
            { encoding: 'utf8', timeout: 60_000 })
        assert.equal(cli.status, 1)
        assert.match(cli.stderr, /--source-repo is required/)

        const badFlag = spawnSync(process.execPath, [SCRIPT, '--group', 'node', '--nope', 'x'],
            { encoding: 'utf8', timeout: 60_000 })
        assert.equal(badFlag.status, 1)
        assert.match(badFlag.stderr, /Unknown option/)
    } finally { await cleanup() }
})

test('never writes the lexicon, the configuration or manual.yaml', async () => {
    const { root, cleanup } = await temp('cloud-audit-readonly-')
    try {
        const fixture = await writeFixture(root)
        const inputs = [
            LEXICON,
            path.join(fixture.groupDir, 'cloud-source.yaml'),
            path.join(fixture.groupDir, 'cloud-source.lock.yaml'),
            path.join(fixture.groupDir, 'manual.yaml'),
            path.join(fixture.groupDir, 'content', 'VolumeManager.md'),
        ]
        const before = new Map()
        for (const file of inputs) before.set(file, sha(await readFile(file)))
        const outDir = path.join(root, 'out')
        const cli = spawnSync(process.execPath, [SCRIPT, '--group', 'node', '--shared-docs', fixture.sharedDocs,
            '--source-repo', fixture.sourceRepo, '--out', outDir], { encoding: 'utf8', timeout: 120_000 })
        assert.equal(cli.status, 0, cli.stderr)
        for (const file of inputs) assert.equal(sha(await readFile(file)), before.get(file), `${file} changed`)

        // The only writes are the artifacts, and T1's proposals point at the YAML instead of
        // editing it.
        const report = JSON.parse(await readFile(path.join(outDir, 'cloud-param-audit.json'), 'utf8'))
        assert.ok(report.read_only)
        const written = await readFile(path.join(outDir, 'cloud-param-lexicon-proposals.json'), 'utf8')
        assert.equal(JSON.parse(written).note.includes('Nothing edits the lexicon automatically'), true)
    } finally { await cleanup() }
})

test('writes the lexicon proposal artifact and all three files into --out', async () => {
    const { root, cleanup } = await temp('cloud-audit-cli-')
    try {
        const fixture = await writeFixture(root)
        const outDir = path.join(root, 'artifacts')
        const cli = spawnSync(process.execPath, [SCRIPT, '--group', 'node', '--shared-docs', fixture.sharedDocs,
            '--source-repo', fixture.sourceRepo, '--upstream-repo', fixture.sourceRepo, '--out', outDir],
        { encoding: 'utf8', timeout: 120_000 })
        assert.equal(cli.status, 0, cli.stderr)
        // The tables are printed with their Chinese headings, so the operator sees the same
        // names the design uses; the candidate table is split by the D4 action.
        for (const heading of ['该绑未绑', '死锚点', '无锚页', '云页候选', '上游已存在页', '云专页']) assert.match(cli.stdout, new RegExp(heading))
        assert.match(cli.stdout, /Client\/session\.md/)
        const proposals = JSON.parse(await readFile(path.join(outDir, 'cloud-param-lexicon-proposals.json'), 'utf8'))
        assert.equal(proposals.schema_version, 1)
        const auditJson = JSON.parse(await readFile(path.join(outDir, 'cloud-param-audit.json'), 'utf8'))
        assert.ok(auditJson.tables.cloud_page_candidates.some(entry => entry.page === 'Client/session.md'))

        // `--json` prints the machine-readable report instead of the tables.
        const asJson = spawnSync(process.execPath, [SCRIPT, '--group', 'node', '--shared-docs', fixture.sharedDocs,
            '--source-repo', fixture.sourceRepo, '--out', outDir, '--json'], { encoding: 'utf8', timeout: 120_000 })
        assert.equal(asJson.status, 0, asJson.stderr)
        assert.equal(JSON.parse(asJson.stdout).report.group, 'node')
    } finally { await cleanup() }
})

test('renders every table even when it is empty', () => {
    const rendered = renderReport({
        report: {
            group: 'node', source_repo: '/sdk', pins: { a: 'b'.repeat(40) },
            upstream: { repo: '/docs', source_dir: 'API_Reference/sdk/v3', probed: true,
                pins: { current: 'b'.repeat(40), next: 'b'.repeat(40) }, error: null },
            lexicon: { file: 'lex.yaml', classes: [], threshold: 3 },
            counts: { manual_pages: 0, registered_cloud_pages: 0, bound_pages: 0, prose_hits: 0, suppressed_hits: 0 },
            scan: { summary: { scanned_files: 0, skipped_files: 0, truncated: false } },
            tables: { should_bind_not_bound: [], dead_anchors: [], anchorless_pages: [], cloud_page_candidates: [] },
        },
        proposals: { proposals: [], proposals_file: 'cloud-param-lexicon-proposals.json' },
    }, '/out')
    for (const heading of ['该绑未绑', '死锚点', '无锚页', '云页候选', '上游已存在页', '云专页']) assert.match(rendered, new RegExp(heading))
    assert.equal((rendered.match(/\(none\)/g) ?? []).length >= 5, true)
})

test('parses only the declared flags', () => {
    assert.deepEqual(parseArguments(['--group', 'node', '--json']), { group: 'node', json: true })
    assert.throws(() => parseArguments(['--group']), /needs a value/)
    assert.throws(() => parseArguments(['positional']), /Unexpected argument/)
    assert.throws(() => parseArguments(['--unknown', 'x']), /Unknown option/)
})


test('prose-only audits a manual-layout group without any cloud-source files', async () => {
    const { root, cleanup } = await temp('cloud-audit-proseonly-')
    try {
        const fixture = await writeFixture(root, { layer2: false })
        const { report, proposals } = await runAudit({
            group: 'node',
            'shared-docs': fixture.sharedDocs,
            'prose-only': true,
            // No --source-repo at all: prose-only mode must not need the SDK checkout.
            'upstream-repo': fixture.sourceRepo,
        })
        assert.equal(report.mode, 'prose-only')
        assert.equal(report.source_repo, null)
        // Degraded surfaces are named, never silent.
        assert.ok(report.degraded.some(note => note.includes('anchor tables are absent')), report.degraded.join('; '))
        assert.ok(report.degraded.some(note => note.includes('pinned-source T1 scan is absent')), report.degraded.join('; '))
        assert.equal(report.degraded.some(note => note.includes('--upstream-repo')), false)
        // Candidates still come from real prose: the session description names `clusterid`.
        const candidate = report.tables.cloud_page_candidates.find(entry => entry.page === 'Client/session.md')
        assert.ok(candidate, 'Client/session.md must still be a candidate in prose-only mode')
        assert.equal(candidate.kind, 'upstream_page')
        assert.equal(candidate.action, 'transform-or-upstream-edit')
        // The upstream body joined the corpus: the page's prose_sources name the pin read.
        const page = report.pages.find(entry => entry.page === 'Client/session.md')
        assert.ok(page.prose_sources.includes('upstream-body@lock-next'), page.prose_sources.join(', '))
        // Binding-dependent tables degrade to absent even though the metadata declares cloud_pages.
        assert.equal(report.tables.should_bind_not_bound.length, 0)
        assert.equal(report.tables.dead_anchors.length, 0)
        assert.equal(report.tables.anchorless_pages.length, 0)
        // The T1 artifact says it was skipped instead of implying an all-clear.
        assert.equal(proposals.scan.scanned_files, 0)
        assert.match(proposals.scan_skipped, /prose-only mode/)
        const rendered = renderReport({ report, proposals }, '/tmp')
        assert.match(rendered, /prose-only/)
        assert.match(rendered, /degraded: anchor tables are absent/)
    } finally { await cleanup() }
})

test('prose-only without --upstream-repo classifies every candidate unknown and says why', async () => {
    const { root, cleanup } = await temp('cloud-audit-proseonly-noupstream-')
    try {
        const fixture = await writeFixture(root, { layer2: false })
        const { report } = await runAudit({
            group: 'node',
            'shared-docs': fixture.sharedDocs,
            'prose-only': true,
        })
        assert.ok(report.degraded.some(note => note.includes('--upstream-repo')), report.degraded.join('; '))
        assert.equal(report.tables.cloud_page_candidates.length, report.counts.cloud_page_candidates_unknown)
        assert.equal(report.tables.cloud_page_candidates.every(entry => entry.kind === 'unknown'), true)
    } finally { await cleanup() }
})

test('prose-only still fails closed without manual.yaml, and full mode keeps requiring --source-repo', async () => {
    const { root, cleanup } = await temp('cloud-audit-proseonly-failclosed-')
    try {
        const fixture = await writeFixture(root, { layer2: false })
        await assert.rejects(
            runAudit({ group: 'nope-group', 'shared-docs': fixture.sharedDocs, 'prose-only': true, 'upstream-repo': fixture.sourceRepo }),
            /is not a manual-layout group/,
        )
        // Full mode keeps the layer-2 group requirement: with the SDK checkout supplied, the
        // missing cloud-source files are what fails.
        await assert.rejects(
            runAudit({ group: 'node', 'shared-docs': fixture.sharedDocs, 'source-repo': fixture.sourceRepo }),
            /is not a layer-2 cloud-pages group/,
        )
    } finally { await cleanup() }
})

const LANE_YAML = (group, extraCapabilities = '') => [
    'schema_version: 1',
    `id: ${group}`,
    'kind: shared-docs-manual',
    'display_name: Audit Fixture',
    'source:',
    '  adapter: shared-docs-git-docs',
    '  pin:',
    `    file: shared-docs/${group}/lock.yaml`,
    '    semantics: global',
    'pages:',
    '  model: manual-layout',
    `  manual_config: shared-docs/${group}/manual.yaml`,
    'translation:',
    '  pipeline: fetch-manual',
    '  locales: [zh-CN]',
    'capabilities:',
    extraCapabilities,
    '',
].join('\n')

test('reads lane capabilities: excludes Go/Python tests, generated paths and Rust inline test blocks', async () => {
    const { root, cleanup } = await temp('cloud-audit-lane-config-')
    try {
        const fixture = await writeFixture(root, {
            watcherPaths: ['milvus/**'],
            plainSources: {
                'milvus/bulkwriter/go_volume_test.go': 'package bulkwriter\nconst testOnlyQuasarId = 1\n',
                'milvus/bulkwriter/tests/test_volume.py': 'test_only_quasar_id = "cloud project"\n',
                'milvus/bulkwriter/Generated.pb.ts': 'export const generatedQuasarId = 1\n',
                'milvus/bulkwriter/inline.rs': [
                    'pub struct ProductionSurface;',
                    '#[cfg(test)]',
                    'mod tests {',
                    '  const inlineTestQuasarId: u64 = 1;',
                    '}',
                ].join('\n'),
                'milvus/bulkwriter/real.go': 'package bulkwriter\nconst quasarProductionId: string = "x"\n',
            },
        })
        await write(fixture.groupDir, 'lane.yaml', LANE_YAML('node', [
            '  markers:',
            '    - id: zilliz-cloud-only',
            "      pattern: 'Zilliz Cloud only|Zilliz Cloud-only|@zillizCloudOnly'",
            '      scope: sdk-source',
            '  lexicon:',
            "    excludes: ['**/*.test.*']",
            '    test_file_globs:',
            "      - '**/*_test.go'",
            "      - '**/tests/**'",
            "      - '**/test_*.py'",
            '    test_block_adapter: rust-cfg-test',
        ].join('\n')))
        const { report, proposals } = await audit(fixture)
        assert.equal(report.lane_config.present, true)
        assert.equal(report.lane_config.file, 'shared-docs/node/lane.yaml')
        assert.equal(report.capabilities.lexicon.test_block_adapter, 'rust-cfg-test')
        assert.equal(report.scan.summary.filtered_files.test, 2)
        assert.equal(report.scan.summary.filtered_files.generated, 1)
        const identifiers = proposals.proposals.map(proposal => proposal.identifier)
        for (const noise of ['testOnlyQuasarId', 'test_only_quasar_id', 'generatedQuasarId', 'inlineTestQuasarId']) {
            assert.equal(identifiers.includes(noise), false, noise)
        }
        assert.ok(identifiers.includes('quasarProductionId'), identifiers.join(', '))
    } finally { await cleanup() }
})

test('reports omitted proposal counts when the lexicon proposal cap is exceeded', async () => {
    const { root, cleanup } = await temp('cloud-audit-truncated-')
    try {
        const lines = ['export interface Many {']
        for (let index = 0; index < 205; index++) lines.push(`  quasarWidget${index}Id?: string;`)
        lines.push('}')
        const fixture = await writeFixture(root, {
            plainSources: { 'milvus/bulkwriter/Many.ts': `${lines.join('\n')}\n` },
        })
        const { report, proposals } = await audit(fixture)
        assert.equal(report.scan.summary.truncated, true)
        assert.ok(report.scan.summary.proposals_total > 200, String(report.scan.summary.proposals_total))
        assert.equal(report.scan.summary.omitted_proposals, report.scan.summary.proposals_total - proposals.proposals.length)
        assert.ok(report.scan.summary.omitted_proposals > 0)
        assert.equal(proposals.proposals.length, 200)
        assert.equal(proposals.scan.omitted_proposals, report.scan.summary.omitted_proposals)
        const rendered = renderReport({ report, proposals }, '/out')
        assert.match(rendered, /omitted proposals=/)
        assert.match(rendered, /proposal\(s\) were omitted beyond the 200-proposal cap/)
    } finally { await cleanup() }
})
