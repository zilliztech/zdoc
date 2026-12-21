'use strict'

// Contract tests for the deterministic cloud-pages staging step (CA-WP6). The drafting agent is
// never run here: every case hands the step a proposals document plus a propose report and
// checks what it does to the group. The rules under test are the ones that let a model draft
// ride a reviewed PR:
//   - the staged bytes are the proposed bytes, exactly;
//   - an update is written only to the registered page's own content file;
//   - `confidence: high` and `validation.passed: true` are required; an update also needs a
//     matching `target_file`, and a new page needs a filename no other declaration owns — each
//     rejection has its own test;
//   - `manual.yaml` is never written; a build-validated new page does get its content file, and
//     a later run revises that file instead of refusing the derived name as a collision;
//   - the lock advances only with `--stage` and only alongside a written page (an update or a new
//     page), using the canonical serializer output;
//   - a plan error and malformed inputs fail the run (non-zero), while staging nothing is a
//     clean, explicit zero.

const test = require('node:test')
const assert = require('node:assert')
const { spawnSync } = require('node:child_process')
const { mkdtemp, mkdir, readFile, readdir, rm, writeFile } = require('node:fs/promises')
const { existsSync } = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const {
    stageCloudPages,
    selectItems,
    resolveContentTarget,
} = require('./shared-docs-cloud-pages-stage')

const SCRIPT = path.join(__dirname, 'shared-docs-cloud-pages-stage.js')
const HEAD = 'a'.repeat(40)
const VOLUME_PIN = 'b'.repeat(40)
const IMPORT_PIN = 'c'.repeat(40)

async function temp(prefix) {
    const root = await mkdtemp(path.join(path.resolve(os.tmpdir()), prefix))
    return { root, cleanup: () => rm(root, { recursive: true, force: true }) }
}

const baseItem = overrides => ({
    id: 'cp-001',
    kind: 'update_cloud_page',
    page: 'Volume/VolumeManager.md',
    target_file: 'VolumeManager.md',
    confidence: 'high',
    evidence: [{ source: 'sdk-source', ref: 'milvus/bulkwriter/VolumeManager.ts:VolumeManager:1-4' }],
    summary: 'The config gained a field the page does not document.',
    proposed_content: '# VolumeManager\n\nA **VolumeManager** manages volumes.\n',
    channel: 'both',
    validation: { passed: true, errors: [] },
    ...overrides,
})

/**
 * One manual-layout group with two watchers. The content files are optional so a test can
 * assert that a declared-but-absent page is created only by a real staging run.
 */
async function writeFixture(root, {
    cloudPages = [
        { logical: 'Volume/VolumeManager.md', file: 'VolumeManager.md', body: '# VolumeManager\n\nOld body.\n' },
        { logical: 'DataImport/BulkWriterOptions.md', file: 'DataImport-BulkWriterOptions.md', body: '# BulkWriterOptions\n\nOld body.\n' },
    ],
    contentBodies = true,
    items = [baseItem()],
    heads = [
        { name: 'bulkwriter-volume', head: HEAD, from: VOLUME_PIN },
        { name: 'data-import', head: HEAD, from: IMPORT_PIN },
    ],
    lockEntries = { 'bulkwriter-volume': VOLUME_PIN, 'data-import': IMPORT_PIN },
    lockText = undefined,
    report = undefined,
    watchers = undefined,
} = {}) {
    const groupDir = path.join(root, 'shared-docs', 'node')
    await mkdir(path.join(groupDir, 'content'), { recursive: true })
    await writeFile(path.join(groupDir, 'manual.yaml'), [
        'schema_version: 1',
        'source:',
        '  dir: API_Reference/milvus-sdk-node/v3.0.x',
        'publish:',
        '  manual: node',
        'cloud_pages:',
        ...cloudPages.flatMap(page => [`  ${page.logical}:`, `    file: ${page.file}`]),
        '',
    ].join('\n'))
    await writeFile(path.join(groupDir, 'Variables.json'), '{}\n')
    if (contentBodies) for (const page of cloudPages) {
        if (page.body === undefined) continue
        await writeFile(path.join(groupDir, 'content', page.file), page.body)
    }
    const declaredWatchers = watchers ?? [
        { name: 'bulkwriter-volume', globs: ['milvus/bulkwriter/VolumeManager.ts'], pages: ['Volume/VolumeManager.md'] },
        { name: 'data-import', globs: ['milvus/bulkwriter/BulkWriter.ts'], pages: ['DataImport/BulkWriterOptions.md'] },
    ]
    await writeFile(path.join(groupDir, 'cloud-source.yaml'), [
        'schema_version: 1',
        'watchers:',
        ...declaredWatchers.flatMap(watcher => [
            `  - name: ${watcher.name}`,
            '    repository: milvus-io/milvus-sdk-node',
            '    track: main',
            '    source_globs:',
            ...watcher.globs.map(glob => `      - '${glob}'`),
            '    cloud_pages:',
            ...watcher.pages.map(page => `      - ${page}`),
        ]),
        '',
    ].join('\n'))
    await writeFile(path.join(groupDir, 'cloud-source.lock.yaml'), lockText ?? [
        'schema_version: 1',
        'watchers:',
        ...Object.entries(lockEntries).map(([name, commit]) => `  ${name}:\n    commit: ${commit}`),
        '',
    ].join('\n'))
    const proposalsPath = path.join(root, 'out', 'cloud-pages-proposals.json')
    await mkdir(path.dirname(proposalsPath), { recursive: true })
    await writeFile(proposalsPath, `${JSON.stringify({
        schema_version: 1,
        group: 'node',
        mode: 'cloud-pages',
        base_pin: VOLUME_PIN,
        head_pin: HEAD,
        model: 'test-model',
        degraded: false,
        items,
    }, null, 2)}\n`)
    const reportPath = path.join(root, 'out', 'cloud-pages-propose-report.json')
    await writeFile(reportPath, `${JSON.stringify({
        schema_version: 1,
        kind: 'shared-docs-cloud-pages-propose',
        group: 'node',
        base_pin: VOLUME_PIN,
        head_pin: HEAD,
        heads: report?.heads ?? heads,
        ...report,
    }, null, 2)}\n`)
    return { root, groupDir, proposalsPath, reportPath, outDir: path.join(root, 'staging-out') }
}

const run = (fixture, overrides = {}) => stageCloudPages({
    proposalsPath: fixture.proposalsPath,
    reportPath: fixture.reportPath,
    sharedDocsPath: fixture.groupDir,
    outDir: fixture.outDir,
    stage: true,
    // The adjudication snapshot records the commit it is written on top of; the fixture group
    // is not a Git checkout, so the caller supplies it (the lane passes `git rev-parse HEAD`).
    prHead: HEAD,
    ...overrides,
})

const contentPath = (fixture, file) => path.join(fixture.groupDir, 'content', file)
const manualPath = fixture => path.join(fixture.groupDir, 'manual.yaml')
const lockPath = fixture => path.join(fixture.groupDir, 'cloud-source.lock.yaml')

test('stages the proposed bytes exactly', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-bytes-')
    try {
        // No trailing newline, a CRLF line, and non-ASCII text: normalization anywhere in the
        // write path would change the bytes the sandbox build proved.
        const proposed = '# VolumeManager\r\n\r\nÜnïcode — “quoted” body without trailing newline'
        const fixture = await writeFixture(root, { items: [baseItem({ proposed_content: proposed })] })
        const { report, jsonPath, markdownPath } = await run(fixture)
        assert.equal(report.stage, true)
        assert.equal(report.counts.staged, 1)
        assert.equal(report.counts.not_staged, 0)
        const bytes = await readFile(contentPath(fixture, 'VolumeManager.md'))
        assert.ok(bytes.equals(Buffer.from(proposed, 'utf8')), 'staged bytes must equal proposed_content')
        assert.equal(bytes.toString('utf8'), proposed)
        assert.deepEqual(report.staged.map(entry => entry.file), ['VolumeManager.md'])
        assert.ok(existsSync(jsonPath) && existsSync(markdownPath))
        const markdown = await readFile(markdownPath, 'utf8')
        assert.match(markdown, /^## Cloud page staging \(node\)$/m)
        assert.match(markdown, /- Mode: staged/)
    } finally {
        await cleanup()
    }
})

test('report-only mode writes no content and no lock', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-report-')
    try {
        const fixture = await writeFixture(root, {
            cloudPages: [{ logical: 'Volume/VolumeManager.md', file: 'VolumeManager.md', body: undefined }],
            items: [baseItem({ proposed_content: '# VolumeManager\n\nNew body.\n' })],
        })
        const lockBefore = await readFile(lockPath(fixture), 'utf8')
        const manualBefore = await readFile(manualPath(fixture), 'utf8')
        const { report } = await run(fixture, { stage: false })
        assert.equal(report.stage, false)
        assert.equal(report.counts.staged, 1)
        assert.equal(existsSync(contentPath(fixture, 'VolumeManager.md')), false, 'report-only mode must not create the content file')
        assert.equal(await readFile(lockPath(fixture), 'utf8'), lockBefore, 'report-only mode must not advance the lock')
        assert.equal(await readFile(manualPath(fixture), 'utf8'), manualBefore)
        assert.equal(report.lock.advanced, false)
        assert.equal(report.lock.would_advance, true)
        const markdown = await readFile(path.join(fixture.outDir, 'cloud-pages-staging.md'), 'utf8')
        assert.match(markdown, /Report only|report only/i)
    } finally {
        await cleanup()
    }
})

test('--mode report|stage|apply maps to the dispatch vocabulary, stays backward compatible, and rejects conflicts', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-mode-')
    try {
        const reportFixture = await writeFixture(path.join(root, 'report'))
        const lockBefore = await readFile(lockPath(reportFixture), 'utf8')
        const contentBefore = await readFile(contentPath(reportFixture, 'VolumeManager.md'), 'utf8')
        const reported = await run(reportFixture, { stage: undefined, mode: 'report' })
        assert.equal(reported.report.stage, false)
        assert.equal(reported.report.mode, 'report')
        assert.equal(reported.report.counts.staged, 1)
        assert.equal(await readFile(lockPath(reportFixture), 'utf8'), lockBefore)
        assert.equal(await readFile(contentPath(reportFixture, 'VolumeManager.md'), 'utf8'), contentBefore)

        for (const mode of ['stage', 'apply']) {
            const staged = await writeFixture(path.join(root, `mode-${mode}`), {
                items: [baseItem({ proposed_content: `# VolumeManager\n\nMode ${mode}.\n` })],
            })
            const result = await run(staged, { stage: undefined, mode })
            assert.equal(result.report.stage, true, `${mode} writes content`)
            assert.equal(result.report.mode, mode)
            assert.equal(result.report.lock.advanced, true, `${mode} writes the lock`)
            assert.equal(await readFile(contentPath(staged, 'VolumeManager.md'), 'utf8'), `# VolumeManager\n\nMode ${mode}.\n`)
        }

        const conflict = spawnSync(process.execPath, [SCRIPT,
            '--proposals', reportFixture.proposalsPath, '--report', reportFixture.reportPath,
            '--shared-docs', reportFixture.groupDir, '--out', reportFixture.outDir,
            '--mode', 'report', '--stage'], { encoding: 'utf8' })
        assert.notEqual(conflict.status, 0)
        assert.match(conflict.stderr, /conflicts with --stage/)

        const invalid = spawnSync(process.execPath, [SCRIPT,
            '--proposals', reportFixture.proposalsPath, '--report', reportFixture.reportPath,
            '--shared-docs', reportFixture.groupDir, '--out', reportFixture.outDir,
            '--mode', 'bogus'], { encoding: 'utf8' })
        assert.notEqual(invalid.status, 0)
        assert.match(invalid.stderr, /--mode must be one of report, stage, apply/)
    } finally {
        await cleanup()
    }
})

test('rejects low confidence, failed validation, a target mismatch, and a non-cloud-page kind', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-reject-')
    try {
        // Each violating item targets its own registered page, so a rejection is attributed to
        // the rule under test rather than appearing as a duplicate of the stageable item.
        const rejectedPages = [
            { logical: 'Volume/VolumeLow.md', file: 'VolumeLow.md', body: '# VolumeLow\n\nOld body.\n' },
            { logical: 'Volume/VolumeFailed.md', file: 'VolumeFailed.md', body: '# VolumeFailed\n\nOld body.\n' },
            { logical: 'Volume/VolumeTarget.md', file: 'VolumeTarget.md', body: '# VolumeTarget\n\nOld body.\n' },
            { logical: 'Volume/VolumeFlag.md', file: 'VolumeFlag.md', body: '# VolumeFlag\n\nOld body.\n' },
        ]
        const fixture = await writeFixture(root, {
            cloudPages: [
                { logical: 'Volume/VolumeManager.md', file: 'VolumeManager.md', body: '# VolumeManager\n\nOld body.\n' },
                ...rejectedPages,
            ],
            items: [
                baseItem({}),
                baseItem({ id: 'cp-low', page: 'Volume/VolumeLow.md', target_file: 'VolumeLow.md', confidence: 'medium' }),
                baseItem({ id: 'cp-failed', page: 'Volume/VolumeFailed.md', target_file: 'VolumeFailed.md', validation: { passed: false, errors: ['build failed'] } }),
                baseItem({ id: 'cp-target', page: 'Volume/VolumeTarget.md', target_file: 'Other.md' }),
                baseItem({ id: 'cp-kind', kind: 'flag_cloud_incompatibility', page: 'Volume/VolumeFlag.md', target_file: 'VolumeFlag.md' }),
            ],
        })
        const manualBefore = await readFile(manualPath(fixture), 'utf8')
        const before = new Map()
        for (const page of rejectedPages) before.set(page.file, await readFile(contentPath(fixture, page.file), 'utf8'))
        const { report } = await run(fixture)
        assert.equal(report.counts.items, 5)
        assert.equal(report.counts.staged, 1)
        assert.deepEqual(report.staged.map(entry => entry.id), ['cp-001'])
        const byId = new Map(report.not_staged.map(entry => [entry.id, entry]))
        assert.equal(byId.get('cp-low').category, 'low-confidence')
        assert.equal(byId.get('cp-failed').category, 'validation-failed')
        assert.equal(byId.get('cp-target').category, 'target-mismatch')
        assert.equal(byId.get('cp-kind').category, 'kind')
        assert.equal(await readFile(manualPath(fixture), 'utf8'), manualBefore)
        assert.equal(await readFile(contentPath(fixture, 'VolumeManager.md'), 'utf8'), '# VolumeManager\n\nA **VolumeManager** manages volumes.\n')
        // A rejected item never writes its own page and a mismatched target never creates a file.
        for (const page of rejectedPages) {
            assert.equal(await readFile(contentPath(fixture, page.file), 'utf8'), before.get(page.file), `${page.file} must stay untouched`)
        }
        assert.equal(existsSync(contentPath(fixture, 'Other.md')), false, 'a mismatched target file is never created')
    } finally {
        await cleanup()
    }
})

test('a new page is written for review but never registered', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-new-')
    try {
        const item = baseItem({ id: 'cp-new', page: 'Volume/VolumeSnapshot.md', target_file: 'volume-snapshot.md', new_page: true, channel: 'next' })
        const fixture = await writeFixture(root, { items: [item] })
        const manualBefore = await readFile(manualPath(fixture), 'utf8')
        const contentBefore = await readFile(contentPath(fixture, item.target_file), 'utf8').catch(() => undefined)
        assert.equal(contentBefore, undefined)
        const { report } = await run(fixture)
        assert.equal(report.counts.staged, 0)
        assert.equal(report.counts.new_pages, 1)
        assert.equal(report.counts.written, 1)
        assert.deepEqual(report.new_pages, [{
            id: 'cp-new', page: 'Volume/VolumeSnapshot.md', content_file: 'volume-snapshot.md',
            path: contentPath(fixture, 'volume-snapshot.md'),
            channel: 'next', confidence: 'high', validation_passed: true, already_matching: false,
        }])
        // The bytes are the reviewed draft; the registration is still the human's decision.
        assert.equal(await readFile(contentPath(fixture, 'volume-snapshot.md'), 'utf8'), item.proposed_content)
        assert.equal(await readFile(manualPath(fixture), 'utf8'), manualBefore)
        assert.deepEqual(report.not_staged, [])
        // The PR carries a reviewable page, so the pin moves with it instead of re-proposing.
        assert.equal(report.lock.advanced, true)
        assert.equal(report.adjudication.items, 1)
        const markdown = await readFile(path.join(fixture.outDir, 'cloud-pages-staging.md'), 'utf8')
        assert.match(markdown, /### New pages needing manual registration/)
        assert.match(markdown, /content\/volume-snapshot\.md/)
        assert.match(markdown, /channel: next/)
        assert.match(markdown, /content files are in this branch/)
    } finally {
        await cleanup()
    }
})

test('a new page may not write a content file a registered page already owns', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-new-collision-')
    try {
        const fixture = await writeFixture(root, {
            items: [baseItem({ id: 'cp-new', page: 'Volume/VolumeSnapshot.md', target_file: 'VolumeManager.md', new_page: true, channel: 'next' })],
        })
        const before = await readFile(contentPath(fixture, 'VolumeManager.md'), 'utf8')
        const { report } = await run(fixture)
        assert.equal(report.counts.new_pages, 0)
        assert.equal(report.not_staged[0].category, 'new-page')
        assert.match(report.not_staged[0].reason, /already owned by another page or transform/)
        assert.equal(await readFile(contentPath(fixture, 'VolumeManager.md'), 'utf8'), before)
    } finally {
        await cleanup()
    }
})

test('a new page below the high-confidence bar is refused before it is written', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-new-lowconf-')
    try {
        const fixture = await writeFixture(root, {
            items: [baseItem({ id: 'cp-new', page: 'Volume/VolumeSnapshot.md', target_file: 'volume-snapshot.md', new_page: true, channel: 'next', confidence: 'medium' })],
        })
        const { report } = await run(fixture)
        assert.equal(report.counts.new_pages, 0)
        assert.equal(report.not_staged[0].category, 'new-page')
        assert.equal(existsSync(contentPath(fixture, 'volume-snapshot.md')), false)
    } finally {
        await cleanup()
    }
})

test('staging advances only the watcher whose page was staged and records pending for the rest', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-lock-')
    try {
        const fixture = await writeFixture(root, {
            lockText: [
                'schema_version: 1',
                'watchers:',
                '  bulkwriter-volume:',
                `    commit: ${VOLUME_PIN}`,
                '    verified_at: 2026-11-01',
                '  data-import:',
                `    commit: ${IMPORT_PIN}`,
                '',
            ].join('\n'),
        })
        const { report } = await run(fixture)
        assert.equal(report.lock.advanced, true)
        const text = await readFile(lockPath(fixture), 'utf8')
        assert.equal(text, [
            'schema_version: 1',
            'watchers:',
            '  bulkwriter-volume:',
            `    commit: ${HEAD}`,
            '  data-import:',
            `    commit: ${IMPORT_PIN}`,
            '    pending:',
            `      from: ${IMPORT_PIN}`,
            `      to: ${HEAD}`,
            '      reason: "no cloud page staged for watcher"',
            '',
        ].join('\n'))
        // A mechanical bump must not claim a human review; the un-staged watcher keeps its pin.
        assert.doesNotMatch(text, /verified_at/)
        assert.deepEqual(report.lock.watchers.map(entry => entry.pin), [HEAD, IMPORT_PIN])
        const byName = new Map(report.lock.watchers.map(entry => [entry.name, entry]))
        assert.equal(byName.get('bulkwriter-volume').installed, true)
        assert.equal(byName.get('bulkwriter-volume').pending, undefined)
        assert.equal(byName.get('data-import').installed, false)
        assert.deepEqual(byName.get('data-import').pending, {
            from: IMPORT_PIN, to: HEAD, reason: 'no cloud page staged for watcher',
        })
        assert.equal(report.lock.pending.length, 1)
        assert.equal(report.lock.pending[0].name, 'data-import')
        const markdown = await readFile(path.join(fixture.outDir, 'cloud-pages-staging.md'), 'utf8')
        assert.match(markdown, /### Pending pin ranges/)
        assert.match(markdown, /data-import/)
    } finally {
        await cleanup()
    }
})

test('a quarantined watcher keeps its pin with pending; the next run retries from pending.from and clears it', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-pending-retry-')
    try {
        const failed = baseItem({
            id: 'cp-import', page: 'DataImport/BulkWriterOptions.md', target_file: 'DataImport-BulkWriterOptions.md',
            confidence: 'medium',
        })
        const fixture = await writeFixture(root, { items: [baseItem(), failed] })
        const { report } = await run(fixture)
        assert.equal(report.lock.advanced, true)
        assert.equal(report.counts.staged, 1)
        assert.equal(report.counts.not_staged, 1)
        // The failed page's bytes were never replaced (isolated draft retention); its watcher
        // keeps the old pin and records the attempted range with traceability.
        assert.equal(await readFile(contentPath(fixture, 'DataImport-BulkWriterOptions.md'), 'utf8'), '# BulkWriterOptions\n\nOld body.\n')
        const lockAfterFirst = await readFile(lockPath(fixture), 'utf8')
        assert.match(lockAfterFirst, new RegExp(`bulkwriter-volume:\\n    commit: ${HEAD}`))
        assert.match(lockAfterFirst, new RegExp(`data-import:\\n    commit: ${IMPORT_PIN}\\n    pending:\\n      from: ${IMPORT_PIN}\\n      to: ${HEAD}\\n      proposal_id: cp-import\\n      reason: "not staged \\(low-confidence\\): DataImport/BulkWriterOptions.md"`))

        const nextHead = 'e'.repeat(40)
        const retry = await writeFixture(path.join(root, 'retry'), {
            lockText: lockAfterFirst,
            items: [baseItem({
                id: 'cp-import', page: 'DataImport/BulkWriterOptions.md', target_file: 'DataImport-BulkWriterOptions.md',
                proposed_content: '# BulkWriterOptions\n\nRetried body.\n',
            })],
            heads: [
                { name: 'bulkwriter-volume', head: HEAD, from: HEAD },
                { name: 'data-import', head: nextHead, from: IMPORT_PIN },
            ],
        })
        const second = await run(retry)
        // The previously successful watcher is unchanged; the retried watcher advances from
        // pending.from to the new head and its pending block is cleared.
        const lockAfterSecond = await readFile(lockPath(retry), 'utf8')
        assert.equal(lockAfterSecond, [
            'schema_version: 1',
            'watchers:',
            '  bulkwriter-volume:',
            `    commit: ${HEAD}`,
            '  data-import:',
            `    commit: ${nextHead}`,
            '',
        ].join('\n'))
        assert.equal(second.report.lock.pending.length, 0)
        assert.equal(await readFile(contentPath(retry, 'DataImport-BulkWriterOptions.md'), 'utf8'), '# BulkWriterOptions\n\nRetried body.\n')
    } finally {
        await cleanup()
    }
})

test('the lock stays behind when nothing is staged', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-nopin-')
    try {
        const fixture = await writeFixture(root, { items: [baseItem({ confidence: 'low' })] })
        const lockBefore = await readFile(lockPath(fixture), 'utf8')
        const { report } = await run(fixture)
        assert.equal(report.counts.staged, 0)
        assert.equal(report.lock.advanced, false)
        assert.equal(report.lock.would_advance, true)
        assert.match(report.lock.reason, /pin stays behind/)
        assert.equal(await readFile(lockPath(fixture), 'utf8'), lockBefore)
    } finally {
        await cleanup()
    }
})

test('a head that names one watcher leaves the others pinned', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-partial-')
    try {
        // A partial heads list is what a per-repository run produces; the staging step
        // synthesizes the unnamed watcher's current pin so the strict planner sees a complete
        // set, and the unnamed watcher must keep the pin it already had.
        const fixture = await writeFixture(root, {
            heads: [{ name: 'bulkwriter-volume', head: HEAD, from: VOLUME_PIN }],
        })
        const { report } = await run(fixture)
        assert.equal(report.lock.advanced, true)
        const text = await readFile(lockPath(fixture), 'utf8')
        assert.match(text, new RegExp(`bulkwriter-volume:\\n    commit: ${HEAD}`))
        assert.match(text, new RegExp(`data-import:\\n    commit: ${IMPORT_PIN}`))
        const changed = new Map(report.lock.watchers.map(entry => [entry.name, entry.changed]))
        assert.equal(changed.get('bulkwriter-volume'), true)
        assert.equal(changed.get('data-import'), false)
    } finally {
        await cleanup()
    }
})

test('keeps verified_at on watchers whose pin did not move', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-verified-')
    try {
        // Both watchers carry a human review timestamp. Planning every locked watcher on every
        // run must not strip a timestamp from one whose pin did not move; only a real advance
        // replaces the whole entry (and therefore drops the timestamp).
        const lockText = [
            'schema_version: 1',
            'watchers:',
            '  bulkwriter-volume:',
            `    commit: ${VOLUME_PIN}`,
            '    verified_at: 2026-11-01',
            '  data-import:',
            `    commit: ${IMPORT_PIN}`,
            '    verified_at: 2026-11-02',
            '',
        ].join('\n')

        // Advance only data-import (its page is the staged item).
        const otherAdvanced = await writeFixture(path.join(root, 'other'), {
            lockText,
            heads: [{ name: 'data-import', head: HEAD, from: IMPORT_PIN }],
            items: [baseItem({ id: 'cp-import', page: 'DataImport/BulkWriterOptions.md', target_file: 'DataImport-BulkWriterOptions.md' })],
        })
        const first = await run(otherAdvanced)
        assert.equal(first.report.lock.advanced, true)
        const afterOther = await readFile(lockPath(otherAdvanced), 'utf8')
        assert.match(afterOther, new RegExp(`bulkwriter-volume:\\n    commit: ${VOLUME_PIN}\\n    verified_at: 2026-11-01`),
            'an unchanged pin must keep its verified_at byte-for-byte')
        assert.match(afterOther, new RegExp(`data-import:\\n    commit: ${HEAD}(?!\\n    verified_at)`),
            'an advanced pin is a mechanical bump and carries no verified_at')

        // Advance only bulkwriter-volume: the same rule in the other direction.
        const firstAdvanced = await writeFixture(path.join(root, 'first'), {
            lockText,
            heads: [{ name: 'bulkwriter-volume', head: HEAD, from: VOLUME_PIN }],
        })
        await run(firstAdvanced)
        const afterFirst = await readFile(lockPath(firstAdvanced), 'utf8')
        assert.match(afterFirst, new RegExp(`bulkwriter-volume:\\n    commit: ${HEAD}(?!\\n    verified_at)`),
            'an advanced pin is a mechanical bump and carries no verified_at')
        assert.match(afterFirst, new RegExp(`data-import:\\n    commit: ${IMPORT_PIN}\\n    verified_at: 2026-11-02`),
            'an unchanged pin must keep its verified_at byte-for-byte')
    } finally {
        await cleanup()
    }
})

test('a lock plan that names an undeclared watcher fails the run', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-plan-')
    try {
        const fixture = await writeFixture(root, {
            heads: [
                { name: 'bulkwriter-volume', head: HEAD, from: VOLUME_PIN },
                { name: 'data-import', head: HEAD, from: IMPORT_PIN },
                { name: 'ghost', head: HEAD, from: 'd'.repeat(40) },
            ],
        })
        await assert.rejects(run(fixture), /CLOUD_SOURCE_LOCK_UNKNOWN/)
    } finally {
        await cleanup()
    }
})

test('a second identical run is a byte-level no-op', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-idempotent-')
    try {
        const fixture = await writeFixture(root)
        const first = await run(fixture)
        assert.equal(first.report.lock.advanced, true)
        const contentAfterFirst = await readFile(contentPath(fixture, 'VolumeManager.md'))
        const lockAfterFirst = await readFile(lockPath(fixture), 'utf8')
        const second = await run(fixture)
        assert.equal(second.report.counts.staged, 1)
        assert.equal(second.report.staged[0].already_matching, true)
        assert.equal(second.report.lock.advanced, false)
        assert.deepEqual(await readFile(contentPath(fixture, 'VolumeManager.md')), contentAfterFirst)
        assert.equal(await readFile(lockPath(fixture), 'utf8'), lockAfterFirst)
    } finally {
        await cleanup()
    }
})

test('a non-bare declared content filename is refused, not written', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-unsafe-')
    try {
        const fixture = await writeFixture(root, {
            cloudPages: [{ logical: 'Volume/VolumeManager.md', file: 'content/nested.md', body: undefined }],
            items: [baseItem({ target_file: 'content/nested.md' })],
        })
        const manualBefore = await readFile(manualPath(fixture), 'utf8')
        const { report } = await run(fixture)
        assert.equal(report.counts.staged, 0)
        assert.equal(report.not_staged[0].category, 'unsafe-target')
        assert.match(report.not_staged[0].reason, /bare filename under content\//)
        assert.equal(await readFile(manualPath(fixture), 'utf8'), manualBefore)
        assert.deepEqual(await readdir(path.join(fixture.groupDir, 'content')), [])
    } finally {
        await cleanup()
    }
})

test('CLI exits non-zero on wiring errors and zero when nothing is staged', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-cli-')
    try {
        const clean = await writeFixture(root, { items: [baseItem({ confidence: 'low' })] })
        const ok = spawnSync(process.execPath, [SCRIPT,
            '--proposals', clean.proposalsPath, '--report', clean.reportPath,
            '--shared-docs', clean.groupDir, '--out', clean.outDir, '--stage'], { encoding: 'utf8' })
        assert.equal(ok.status, 0, ok.stderr)
        assert.match(ok.stdout, /0 staged/)

        const broken = await writeFixture(path.join(root, 'broken'), { report: { heads: undefined } })
        const missingHeads = spawnSync(process.execPath, [SCRIPT,
            '--proposals', broken.proposalsPath, '--report', broken.reportPath,
            '--shared-docs', broken.groupDir, '--out', broken.outDir, '--stage'], { encoding: 'utf8' })
        assert.notEqual(missingHeads.status, 0)
        assert.match(missingHeads.stderr, /heads\[\]/)

        const absent = spawnSync(process.execPath, [SCRIPT,
            '--proposals', path.join(root, 'nope.json'), '--report', broken.reportPath,
            '--shared-docs', broken.groupDir, '--out', broken.outDir], { encoding: 'utf8' })
        assert.notEqual(absent.status, 0)
        assert.match(absent.stderr, /cannot read --proposals/)
    } finally {
        await cleanup()
    }
})

test('content-file resolution stays inside content/ and keeps the declared name', async() => {
    const { root, cleanup } = await temp('cloud-pages-stage-resolve-')
    try {
        await mkdir(path.join(root, 'content'), { recursive: true })
        assert.deepEqual(resolveContentTarget(root, 'Page.md').file, 'Page.md')
        for (const unsafe of ['../Page.md', '/tmp/Page.md', 'a/Page.md', '.hidden.md', 'Page.md ', '']) {
            assert.ok(resolveContentTarget(root, unsafe).error, `expected ${JSON.stringify(unsafe)} to be refused`)
        }
        const selected = selectItems({
            document: { items: [baseItem({ id: 'cp-a' }), baseItem({ id: 'cp-b' })] },
            manual: { cloud_pages: { 'Volume/VolumeManager.md': { file: 'VolumeManager.md' } } },
            groupDir: root,
        })
        assert.equal(selected.staged.length, 1)
        assert.equal(selected.notStaged[0].category, 'duplicate')
    } finally {
        await cleanup()
    }
})
// ---------------------------------------------------------------------------------------
// CA-WP7: the snapshot the reviewer replies against
// ---------------------------------------------------------------------------------------

test('--stage writes the adjudication snapshot with channels, bodies and preservation', async () => {
    const { root, cleanup } = await temp('cloud-pages-stage-snapshot-')
    try {
        const newPage = baseItem({
            id: 'cp-new',
            page: 'Volume/VolumeSnapshot.md',
            target_file: 'VolumeSnapshot.md',
            proposed_content: '# VolumeSnapshot\n\nSnapshot API.\n',
            new_page: true,
            channel: 'next',
        })
        const advisoryItem = {
            id: 'cf-001',
            kind: 'flag_cloud_incompatibility',
            page: 'Volume/VolumeManager.md',
            confidence: 'medium',
            evidence: [{ source: 'sdk-source', ref: 'milvus/bulkwriter/VolumeManager.ts:VolumeManager:1-4' }],
            summary: 'VolumeManager is deprecated on Cloud.',
            validation: { passed: true, errors: [] },
        }
        const fixture = await writeFixture(root, {
            items: [baseItem(), newPage, advisoryItem],
            report: {
                pages: [
                    {
                        page: 'Volume/VolumeManager.md', watcher: 'bulkwriter-volume', gate: { status: 'validated', diagnostics: [] },
                        attribution: { matched_by: ['semantic:volume @ milvus/bulkwriter/VolumeManager.ts:12'], discovered: [], path_only: [] },
                    },
                    {
                        page: 'Volume/VolumeSnapshot.md', watcher: 'bulkwriter-volume', gate: { status: 'validated', diagnostics: [] },
                        attribution: { matched_by: [], discovered: ['VolumeSnapshotManager'], path_only: [] },
                    },
                    {
                        page: 'DataImport/BulkWriterOptions.md', watcher: 'data-import', gate: { status: 'quarantined', diagnostics: ['no body'], reason: 'unit_too_large' },
                    },
                ],
                units: [{ page: 'DataImport/BulkWriterOptions.md', status: 'unit_too_large', reason: 'materials exceed --max-prompt-bytes' }],
            },
        })
        const { report } = await run(fixture)
        assert.equal(report.adjudication.items, 2)
        assert.equal(report.adjudication.advisory, 1)
        assert.equal(report.adjudication.not_proposed, 1)
        const snapshot = JSON.parse(await readFile(path.join(fixture.groupDir, 'cloud-pages-adjudication.json'), 'utf8'))
        assert.equal(snapshot.staged, true)
        assert.equal(snapshot.pr_head, HEAD)
        assert.equal(snapshot.base_pin, VOLUME_PIN)
        assert.equal(snapshot.head_pin, HEAD)
        const staged = snapshot.items.find(item => item.id === 'cp-001')
        assert.equal(staged.new_page, false)
        assert.equal(staged.channel, 'both')
        assert.equal(staged.matched_by, 'semantic:volume @ milvus/bulkwriter/VolumeManager.ts:12')
        assert.equal(staged.base_pin, VOLUME_PIN)
        assert.equal(staged.head_pin, HEAD)
        assert.equal(staged.content_sha256.length, 64)
        assert.equal(staged.preservation.bytes_delta > 0 || staged.preservation.bytes_delta < 0, true)
        // A new page carries its body in staging mode: the lane never writes those bytes, so the
        // snapshot is the only durable copy.
        const fresh = snapshot.items.find(item => item.id === 'cp-new')
        assert.equal(fresh.new_page, true)
        assert.equal(snapshot.proposed_content['cp-new'], '# VolumeSnapshot\n\nSnapshot API.\n')
        assert.equal(fresh.channel, 'next')
        assert.equal(fresh.matched_by, 'discovered: VolumeSnapshotManager')
        // A body already in the PR diff is not duplicated into the snapshot.
        assert.equal(snapshot.proposed_content['cp-001'], undefined)
        assert.deepEqual(snapshot.advisory.map(entry => entry.id), ['cf-001'])
        assert.equal(snapshot.not_proposed[0].page, 'DataImport/BulkWriterOptions.md')
        assert.equal(snapshot.not_proposed[0].status, 'unit_too_large')
        const template = await readFile(path.join(fixture.outDir, 'adjudication-template.md'), 'utf8')
        assert.match(template, /cloud-proposals-adjudication begin/)
        assert.match(template, /"action": "accept"/)
        assert.match(template, /## Advisory findings — no bytes to remove/)
        assert.match(template, /## Pages not proposed/)
    } finally {
        await cleanup()
    }
})

test('a re-run preserves the human decision ledger', async () => {
    const { root, cleanup } = await temp('cloud-pages-stage-ledger-')
    try {
        const fixture = await writeFixture(root)
        await run(fixture)
        const snapshotPath = path.join(fixture.groupDir, 'cloud-pages-adjudication.json')
        const first = JSON.parse(await readFile(snapshotPath, 'utf8'))
        const decision = {
            comment_id: '7', decided_at: '2026-12-05T00:00:00.000Z',
            proposals_sha256: first.proposals_sha256, pr_head: HEAD,
            id: 'cp-001', page: 'Volume/VolumeManager.md', kind: 'update_cloud_page',
            action: 'reject', reason: 'internal utility', target_file: 'VolumeManager.md',
        }
        await writeFile(snapshotPath, JSON.stringify({ ...first, decisions: [decision] }, null, 2))
        const { report } = await run(fixture)
        assert.equal(report.adjudication.written, true)
        const second = JSON.parse(await readFile(snapshotPath, 'utf8'))
        assert.deepEqual(second.decisions, [decision])
        assert.equal(second.proposals_sha256, first.proposals_sha256)
    } finally {
        await cleanup()
    }
})
