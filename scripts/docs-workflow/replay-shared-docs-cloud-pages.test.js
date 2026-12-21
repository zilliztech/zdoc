'use strict'

// Focused replay test for the shared-docs L2 cloud-pages retained-artifact harness. It replays
// a retained proposals/report bundle (the same shape the refresh workflow uploads) through the
// deterministic staging step against an isolated copy of a synthetic group: one watcher's page
// is staged while the sibling watcher stays un-staged/quarantined. The replay must advance only
// the installed watcher, keep a pending range for the failed watcher, leave the source group
// untouched, and clear the pending range when a later retained artifact installs that page.

const test = require('node:test')
const assert = require('node:assert')
const { spawnSync } = require('node:child_process')
const { mkdtemp, mkdir, readFile, rm, writeFile } = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')

const { replaySharedDocsCloudPages, REPORT_FILE } = require('./replay-shared-docs-cloud-pages')

const SCRIPT = path.join(__dirname, 'replay-shared-docs-cloud-pages.js')
const HEAD = 'a'.repeat(40)
const NEXT_HEAD = 'e'.repeat(40)
const VOLUME_PIN = 'b'.repeat(40)
const IMPORT_PIN = 'c'.repeat(40)

async function temp(prefix) {
    const root = await mkdtemp(path.join(path.resolve(os.tmpdir()), prefix))
    return { root, cleanup: () => rm(root, { recursive: true, force: true }) }
}

const volumeItem = overrides => ({
    id: 'cp-volume',
    kind: 'update_cloud_page',
    page: 'Volume/VolumeManager.md',
    target_file: 'VolumeManager.md',
    confidence: 'high',
    evidence: [{ source: 'sdk-source', ref: 'milvus/bulkwriter/VolumeManager.ts:VolumeManager:1-4' }],
    summary: 'VolumeManager gained a field.',
    proposed_content: '# VolumeManager\n\nRefreshed body.\n',
    channel: 'both',
    validation: { passed: true, errors: [] },
    ...overrides,
})

const importItem = overrides => ({
    id: 'cp-import',
    kind: 'update_cloud_page',
    page: 'DataImport/BulkWriterOptions.md',
    target_file: 'DataImport-BulkWriterOptions.md',
    confidence: 'high',
    evidence: [{ source: 'sdk-source', ref: 'milvus/bulkwriter/BulkWriter.ts:BulkWriter:1-4' }],
    summary: 'BulkWriterOptions gained a field.',
    proposed_content: '# BulkWriterOptions\n\nRefreshed body.\n',
    channel: 'both',
    validation: { passed: true, errors: [] },
    ...overrides,
})

async function writeGroup(prefix) {
    const { root, cleanup } = await temp(prefix)
    const groupDir = path.join(root, 'group', 'node')
    await mkdir(path.join(groupDir, 'content'), { recursive: true })
    await writeFile(path.join(groupDir, 'Variables.json'), '{}\n')
    await writeFile(path.join(groupDir, 'manual.yaml'), [
        'schema_version: 1',
        'source:',
        '  dir: API_Reference/milvus-sdk-node/v3.0.x',
        'publish:',
        '  manual: node',
        'cloud_pages:',
        '  Volume/VolumeManager.md:',
        '    file: VolumeManager.md',
        '  DataImport/BulkWriterOptions.md:',
        '    file: DataImport-BulkWriterOptions.md',
        '',
    ].join('\n'))
    await writeFile(path.join(groupDir, 'content', 'VolumeManager.md'), '# VolumeManager\n\nOld body.\n')
    await writeFile(path.join(groupDir, 'content', 'DataImport-BulkWriterOptions.md'), '# BulkWriterOptions\n\nOld body.\n')
    await writeFile(path.join(groupDir, 'cloud-source.yaml'), [
        'schema_version: 1',
        'watchers:',
        '  - name: bulkwriter-volume',
        '    repository: milvus-io/milvus-sdk-node',
        '    track: main',
        '    source_globs:',
        "      - 'milvus/bulkwriter/VolumeManager.ts'",
        '    cloud_pages:',
        '      - Volume/VolumeManager.md',
        '  - name: data-import',
        '    repository: milvus-io/milvus-sdk-node',
        '    track: main',
        '    source_globs:',
        "      - 'milvus/bulkwriter/BulkWriter.ts'",
        '    cloud_pages:',
        '      - DataImport/BulkWriterOptions.md',
        '',
    ].join('\n'))
    await writeFile(path.join(groupDir, 'cloud-source.lock.yaml'), [
        'schema_version: 1',
        'watchers:',
        '  bulkwriter-volume:',
        `    commit: ${VOLUME_PIN}`,
        '  data-import:',
        `    commit: ${IMPORT_PIN}`,
        '',
    ].join('\n'))
    return { root, groupDir, cleanup }
}

async function writeArtifact(root, name, { items, heads, pages = [] }) {
    const artifactRoot = path.join(root, name)
    await mkdir(artifactRoot, { recursive: true })
    await writeFile(path.join(artifactRoot, 'cloud-pages-proposals.json'), `${JSON.stringify({
        schema_version: 1,
        group: 'node',
        mode: 'cloud-pages',
        base_pin: VOLUME_PIN,
        head_pin: HEAD,
        model: 'replay-fixture',
        degraded: false,
        items,
    }, null, 2)}\n`)
    await writeFile(path.join(artifactRoot, 'cloud-pages-propose-report.json'), `${JSON.stringify({
        schema_version: 1,
        kind: 'shared-docs-cloud-pages-propose',
        group: 'node',
        base_pin: VOLUME_PIN,
        head_pin: HEAD,
        heads,
        gate: { status: 'passed', builds: [{ attempt: 1, pages: ['Volume/VolumeManager.md'], ok: true, diagnostics: [] }] },
        pages,
        units: [],
    }, null, 2)}\n`)
    return artifactRoot
}

test('replays one staged + one quarantined watcher from retained artifacts without mutating the source group', async() => {
    const fixture = await writeGroup('cloud-pages-l2-replay-')
    try {
        const firstArtifact = await writeArtifact(fixture.root, 'artifact-first', {
            items: [volumeItem(), importItem({ confidence: 'medium' })],
            heads: [
                { name: 'bulkwriter-volume', head: HEAD, from: VOLUME_PIN },
                { name: 'data-import', head: HEAD, from: IMPORT_PIN },
            ],
            pages: [
                { page: 'Volume/VolumeManager.md', watcher: 'bulkwriter-volume', gate: { status: 'validated', diagnostics: [] } },
                { page: 'DataImport/BulkWriterOptions.md', watcher: 'data-import', gate: { status: 'quarantined', diagnostics: ['build refused'] } },
            ],
        })
        const sourceLockBefore = await readFile(path.join(fixture.groupDir, 'cloud-source.lock.yaml'), 'utf8')
        const sourceVolumeBefore = await readFile(path.join(fixture.groupDir, 'content', 'VolumeManager.md'), 'utf8')

        const evidenceRoot = path.join(fixture.root, 'evidence')
        const first = await replaySharedDocsCloudPages({
            artifactRoot: firstArtifact,
            groupDir: fixture.groupDir,
            workRoot: path.join(fixture.root, 'work-first'),
            mode: 'apply',
            evidenceRoot,
        })
        assert.equal(first.group, 'node')
        assert.equal(first.stage, true)
        assert.equal(first.counts.staged, 1)
        assert.equal(first.counts.not_staged, 1)
        assert.equal(first.lock.changed, true)
        assert.equal(first.lock.advanced, true)
        assert.equal(first.lock.pending.length, 1)
        assert.equal(first.lock.pending[0].name, 'data-import')
        assert.equal(first.lock.pending[0].from, IMPORT_PIN)
        assert.equal(first.lock.pending[0].to, HEAD)
        assert.equal(first.lock.pending[0].proposal_id, 'cp-import')
        // The source group was never touched; only the isolated replay copy changed.
        assert.equal(await readFile(path.join(fixture.groupDir, 'cloud-source.lock.yaml'), 'utf8'), sourceLockBefore)
        assert.equal(await readFile(path.join(fixture.groupDir, 'content', 'VolumeManager.md'), 'utf8'), sourceVolumeBefore)
        // The evidence report is deterministic and carries the lock before/after bytes.
        const evidence = JSON.parse(await readFile(path.join(evidenceRoot, REPORT_FILE), 'utf8'))
        assert.equal(evidence.kind, 'shared-docs-cloud-pages-l2-replay')
        assert.equal(evidence.lock.changed, true)
        assert.match(evidence.lock.after, new RegExp(`data-import:\\n    commit: ${IMPORT_PIN}\\n    pending:`))

        // Replay a second retained artifact produced after the first PR merged: the failed
        // watcher installs its page and the pending block clears; the untouched watcher stays.
        const replayGroupAfterFirst = path.join(fixture.root, 'work-first', 'shared-docs', 'node')
        const secondArtifact = await writeArtifact(fixture.root, 'artifact-second', {
            items: [importItem({ proposed_content: '# BulkWriterOptions\n\nRetried body.\n' })],
            heads: [
                { name: 'bulkwriter-volume', head: HEAD, from: HEAD },
                { name: 'data-import', head: NEXT_HEAD, from: IMPORT_PIN },
            ],
            pages: [
                { page: 'DataImport/BulkWriterOptions.md', watcher: 'data-import', gate: { status: 'validated', diagnostics: [] } },
            ],
        })
        const second = await replaySharedDocsCloudPages({
            artifactRoot: secondArtifact,
            groupDir: replayGroupAfterFirst,
            workRoot: path.join(fixture.root, 'work-second'),
            mode: 'apply',
        })
        assert.equal(second.lock.changed, true)
        assert.equal(second.lock.pending.length, 0)
        assert.equal(second.lock.after, [
            'schema_version: 1',
            'watchers:',
            '  bulkwriter-volume:',
            `    commit: ${HEAD}`,
            '  data-import:',
            `    commit: ${NEXT_HEAD}`,
            '',
        ].join('\n'))
        assert.equal(await readFile(path.join(fixture.root, 'work-second', 'shared-docs', 'node', 'content', 'DataImport-BulkWriterOptions.md'), 'utf8'), '# BulkWriterOptions\n\nRetried body.\n')
    } finally {
        await fixture.cleanup()
    }
})

test('replay CLI supports report mode without writes and rejects a missing retained artifact', async() => {
    const fixture = await writeGroup('cloud-pages-l2-replay-cli-')
    try {
        const artifact = await writeArtifact(fixture.root, 'artifact-report', {
            items: [volumeItem()],
            heads: [
                { name: 'bulkwriter-volume', head: HEAD, from: VOLUME_PIN },
                { name: 'data-import', head: HEAD, from: IMPORT_PIN },
            ],
        })
        const evidenceRoot = path.join(fixture.root, 'cli-evidence')
        const result = spawnSync(process.execPath, [SCRIPT,
            '--artifact-root', artifact,
            '--group-dir', fixture.groupDir,
            '--work-root', path.join(fixture.root, 'work-cli'),
            '--mode', 'report',
            '--evidence-root', evidenceRoot], { encoding: 'utf8' })
        assert.equal(result.status, 0, result.stderr)
        assert.match(result.stdout, /cloud-pages L2 replay \(report\): staged=1/)
        const evidence = JSON.parse(await readFile(path.join(evidenceRoot, REPORT_FILE), 'utf8'))
        assert.equal(evidence.stage, false)
        assert.equal(evidence.lock.changed, false)
        assert.equal(evidence.lock.advanced, false)
        // Report mode still isolates the copy and leaves the source group's lock unchanged.
        assert.equal(await readFile(path.join(fixture.groupDir, 'cloud-source.lock.yaml'), 'utf8'),
            `schema_version: 1\nwatchers:\n  bulkwriter-volume:\n    commit: ${VOLUME_PIN}\n  data-import:\n    commit: ${IMPORT_PIN}\n`)

        const missing = spawnSync(process.execPath, [SCRIPT,
            '--artifact-root', path.join(fixture.root, 'absent-artifact'),
            '--group-dir', fixture.groupDir,
            '--work-root', path.join(fixture.root, 'work-missing')], { encoding: 'utf8' })
        assert.notEqual(missing.status, 0)
        assert.match(missing.stderr, /retained artifact is missing cloud-pages-proposals\.json/)
    } finally {
        await fixture.cleanup()
    }
})
