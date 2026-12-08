'use strict'

// Contract tests for the post-merge registration reconciliation (decision D4's safety net).
// The script is deterministic and model-free: it reads the snapshot the merged cloud-pages PR
// committed and registers the `new_page` items whose content file exists but whose logical page
// is still absent from `manual.yaml`, using the same byte-exact insertion the adjudication
// executor uses. The cases pin the whole contract:
//   - a plan run never writes; `--stage` writes only when a registration was planned;
//   - an already-registered page, a conflicting registration, a missing content file and an
//     absent snapshot are all no-ops that say why;
//   - a group with no `cloud_pages:` block gets the section appended (rust's first page);
//   - a malformed snapshot is a wiring error, not a silent no-op.

const test = require('node:test')
const assert = require('node:assert')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const { adjudication } = require('../../scripts/lib/cloud-adjudication-state')
const { registerCloudPages } = require('./shared-docs-cloud-pages-register')

const sha256 = text => crypto.createHash('sha256').update(text).digest('hex')
const HEAD = 'a'.repeat(40)

async function temp(prefix) {
    const root = fs.mkdtempSync(path.join(path.resolve(os.tmpdir()), prefix))
    return { root, cleanup: () => fs.rmSync(root, { recursive: true, force: true }) }
}

const NEW_BODY = '# VolumeSnapshot\n\nSnapshot API.\n'
const OLD_BODY = '# VolumeManager\n\nOld body.\n'

const newPageItem = (overrides = {}) => ({
    id: 'cp-new',
    page: 'Volume/VolumeSnapshot.md',
    kind: 'update_cloud_page',
    target_file: 'volume-snapshot.md',
    channel: 'next',
    new_page: true,
    content_sha256: sha256(NEW_BODY),
    matched_by: 'path-only',
    summary: 'New Cloud-only page.',
    evidence: [{ source: 'sdk-source', ref: 'src/Volume.ts:VolumeManager:1-4' }],
    gate: 'build-proven (1 build)',
    ...overrides,
})

function writeGroup(root, {
    manual = [
        'schema_version: 1',
        'source:',
        '  dir: API_Reference/milvus-sdk-node/v3.0.x',
        'publish:',
        '  manual: node',
        'cloud_pages:',
        '  Volume/VolumeManager.md:',
        '    file: VolumeManager.md',
        '',
    ].join('\n'),
    content = { 'VolumeManager.md': OLD_BODY, 'volume-snapshot.md': NEW_BODY },
    items = [newPageItem()],
    bodies = { 'cp-new': NEW_BODY },
    snapshot = true,
} = {}) {
    const groupDir = path.join(root, 'shared-docs', 'node')
    fs.mkdirSync(path.join(groupDir, 'content'), { recursive: true })
    fs.writeFileSync(path.join(groupDir, 'manual.yaml'), manual)
    for (const [name, text] of Object.entries(content)) fs.writeFileSync(path.join(groupDir, 'content', name), text)
    if (snapshot) {
        const built = adjudication.buildAdjudicationSnapshot({
            group: 'node', mode: 'cloud-pages', staged: true, prHead: HEAD,
            items, advisory: [], bodies, decisions: [], notProposed: [],
        })
        if (!('snapshot' in built)) throw new Error(`fixture snapshot failed: ${built.errors.join('; ')}`)
        fs.writeFileSync(path.join(groupDir, adjudication.adjudicationFileName('cloud-pages')),
            adjudication.serializeAdjudicationSnapshot(built.snapshot))
    }
    return { groupDir, outDir: path.join(root, 'out'), manualPath: path.join(groupDir, 'manual.yaml') }
}

test('plans the missing registration without writing the manual', async () => {
    const { root, cleanup } = await temp('cloud-register-plan-')
    try {
        const fixture = writeGroup(root)
        const before = fs.readFileSync(fixture.manualPath, 'utf8')
        const { report } = registerCloudPages({ groupDir: fixture.groupDir, outDir: fixture.outDir })
        assert.equal(report.counts.planned, 1)
        assert.equal(report.counts.registered, 0)
        assert.equal(report.manual.changed, true)
        assert.equal(report.manual.written, false)
        assert.equal(fs.readFileSync(fixture.manualPath, 'utf8'), before)
        assert.equal(fs.readFileSync(path.join(fixture.outDir, 'cloud-pages-registration.json'), 'utf8').includes('"planned"'), true)
    } finally { cleanup() }
})

test('stages the registration byte-exactly and is a no-op on the next run', async () => {
    const { root, cleanup } = await temp('cloud-register-stage-')
    try {
        const fixture = writeGroup(root)
        const before = fs.readFileSync(fixture.manualPath, 'utf8')
        const first = registerCloudPages({ groupDir: fixture.groupDir, outDir: fixture.outDir, stage: true })
        assert.equal(first.report.counts.planned, 1)
        assert.equal(first.report.manual.written, true)
        const after = fs.readFileSync(fixture.manualPath, 'utf8')
        assert.equal(after, before.replace(
            '  Volume/VolumeManager.md:\n    file: VolumeManager.md\n',
            '  Volume/VolumeManager.md:\n    file: VolumeManager.md\n  Volume/VolumeSnapshot.md:\n    file: volume-snapshot.md\n    channel: next\n',
        ))
        // The content file is never rewritten by this lane.
        assert.equal(fs.readFileSync(path.join(fixture.groupDir, 'content', 'volume-snapshot.md'), 'utf8'), NEW_BODY)

        const second = registerCloudPages({ groupDir: fixture.groupDir, outDir: path.join(root, 'out-2'), stage: true })
        assert.equal(second.report.counts.planned, 0)
        assert.equal(second.report.counts.registered, 1)
        assert.equal(second.report.manual.changed, false)
        assert.equal(fs.readFileSync(fixture.manualPath, 'utf8'), after)
    } finally { cleanup() }
})

test('appends the cloud_pages section on a group that never had one', async () => {
    const { root, cleanup } = await temp('cloud-register-block-')
    try {
        const manual = [
            'schema_version: 1',
            'source:',
            '  dir: API_Reference/milvus-sdk-node/v3.0.x',
            'publish:',
            '  manual: node',
            '',
        ].join('\n')
        const fixture = writeGroup(root, { manual })
        const { report } = registerCloudPages({ groupDir: fixture.groupDir, outDir: fixture.outDir, stage: true })
        assert.equal(report.counts.planned, 1)
        assert.equal(fs.readFileSync(fixture.manualPath, 'utf8'),
            'schema_version: 1\nsource:\n  dir: API_Reference/milvus-sdk-node/v3.0.x\npublish:\n  manual: node\ncloud_pages:\n  Volume/VolumeSnapshot.md:\n    file: volume-snapshot.md\n    channel: next\n')
    } finally { cleanup() }
})

test('skips a conflicting registration, a missing content file and an absent snapshot', async () => {
    const { root, cleanup } = await temp('cloud-register-skips-')
    try {
        const conflicted = writeGroup(path.join(root, 'conflicted'), {
            manual: [
                'schema_version: 1', 'source:', '  dir: API_Reference/milvus-sdk-node/v3.0.x', 'publish:', '  manual: node',
                'cloud_pages:', '  Volume/VolumeSnapshot.md:', '    file: another.md', '',
            ].join('\n'),
        })
        const conflict = registerCloudPages({ groupDir: conflicted.groupDir, outDir: conflicted.outDir, stage: true }).report
        assert.equal(conflict.counts.planned, 0)
        assert.equal(conflict.counts.skipped, 1)
        assert.match(conflict.items[0].reason, /already registers the page as "another\.md"/)

        const missing = writeGroup(path.join(root, 'missing'), { content: { 'VolumeManager.md': OLD_BODY } })
        const absentContent = registerCloudPages({ groupDir: missing.groupDir, outDir: missing.outDir, stage: true }).report
        assert.equal(absentContent.counts.planned, 0)
        assert.equal(absentContent.counts.skipped, 1)
        assert.match(absentContent.items[0].reason, /does not exist as a regular file/)

        const noSnapshot = writeGroup(path.join(root, 'no-snapshot'), { snapshot: false })
        const absentSnapshot = registerCloudPages({ groupDir: noSnapshot.groupDir, outDir: noSnapshot.outDir, stage: true }).report
        assert.equal(absentSnapshot.snapshot.exists, false)
        assert.equal(absentSnapshot.counts.items, 0)
        assert.equal(absentSnapshot.manual.changed, false)
    } finally { cleanup() }
})

test('a malformed snapshot is a wiring error', async () => {
    const { root, cleanup } = await temp('cloud-register-invalid-')
    try {
        const fixture = writeGroup(root, { snapshot: false })
        fs.writeFileSync(path.join(fixture.groupDir, adjudication.adjudicationFileName('cloud-pages')), '{ not json')
        assert.throws(() => registerCloudPages({ groupDir: fixture.groupDir, outDir: fixture.outDir }),
            /ADJUDICATION_INVALID|not valid JSON/i)
    } finally { cleanup() }
})