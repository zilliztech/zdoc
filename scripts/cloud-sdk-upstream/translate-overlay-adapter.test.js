'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {loadPages} = require('../../packages/docs-tooling/src/reference/cloud-sdk/cloudSdkFragments')
const {
  buildReviewedEnglishOverlay,
  writeReviewedEnglishOverlay,
} = require('../../packages/docs-tooling/src/reference/cloud-sdk/upstream/fixtures/minimalSdkP3bFixture')
const {runLaneOverlay} = require('./translate-overlay-adapter')

const FIXTURE_META = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk', 'upstream', 'fixtures', 'minimal-sdk', 'meta')

function tempDir(prefix) {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function copyFixtureMeta() {
    const root = tempDir('cloudsdk-overlay-')
    const meta = path.join(root, 'meta')
    fs.cpSync(FIXTURE_META, meta, {recursive: true})
    return meta
}

function makeClient({translations = null} = {}) {
    return {
        model: 'translate-model',
        async decide({user}) {
            const payload = JSON.parse(user)
            const items = payload.items
            const resolved = typeof translations === 'function' ? translations(items) : null
            const body = {
                translations: items
                    // With a translations function, only the ids it resolves
                    // come back — omitted ids stay pending (incomplete run).
                    .filter(item => !resolved || typeof resolved[item.id] === 'string')
                    .map(item => ({
                        id: item.id,
                        translation: resolved ? resolved[item.id] : `日文:${item.text}`,
                    })),
            }
            return JSON.stringify(body)
        },
    }
}

function translationWiring(client) {
    return {
        ...(client ? {client} : {createClient: () => {
            throw new Error('the runner must never construct a client in report mode')
        }}),
        totalBudgetUsd: 5,
        limits: {maxItems: 600},
    }
}

test('report mode lists pending ja keys with reasons and zero model calls and zero repo writes', async () => {
    const metaDir = copyFixtureMeta()
    const before = fs.readdirSync(path.join(metaDir, 'i18n')).sort()
    const result = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'report',
        metaRoot: metaDir,
        translation: translationWiring(null),
    })
    assert.equal(result.status, 'reported')
    assert.equal(result.lane, 'cloud-sdk')
    assert.equal(result.locale, 'ja-JP')
    assert.ok(result.pendingCount > 0)
    assert.equal(result.pendingCount, result.pending.length)
    assert.ok(result.pendingEnglishReview > 0)
    const reasons = new Set(result.pendingEntries.map(entry => entry.reason))
    assert.ok(reasons.has('pending-english-review'), 'seeded English fields must be pending-english-review')
    assert.deepEqual(result.writtenPaths, [])
    assert.deepEqual(fs.readdirSync(path.join(metaDir, 'i18n')).sort(), before)
})

test('a complete apply writes the ja overlay and provenance and retains the stage cache', async () => {
    const metaDir = copyFixtureMeta()
    const {pages} = loadPages(metaDir)
    writeReviewedEnglishOverlay(metaDir, buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
    const result = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'apply',
        metaRoot: metaDir,
        translation: translationWiring(makeClient()),
    })
    assert.equal(result.status, 'complete')
    assert.deepEqual(result.writtenPaths, ['i18n/ja-JP.json', 'i18n/ja-JP.provenance.json'])
    const overlay = JSON.parse(fs.readFileSync(path.join(metaDir, 'i18n', 'ja-JP.json'), 'utf8'))
    assert.ok(Object.keys(overlay.summaries).length > 0)
    const cache = result.cache
    assert.ok(cache && cache.entries && cache.entries['ja-JP'], 'the stage cache must come back for cross-run persistence')
    for (const entry of Object.values(cache.entries['ja-JP'])) {
        assert.match(entry.sourceHash, /^[0-9a-f]{64}$/)
    }
})

test('an incomplete apply restores the pre-run bytes so the lane tree stays byte-identical', async () => {
    const metaDir = copyFixtureMeta()
    const {pages} = loadPages(metaDir)
    writeReviewedEnglishOverlay(metaDir, buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
    const i18nBefore = fs.readdirSync(path.join(metaDir, 'i18n')).sort()
    const result = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'apply',
        metaRoot: metaDir,
        translation: translationWiring(makeClient({
            // Every item translates except the first omitted id — the run
            // must fail closed and the adapter must restore the pre-run bytes.
            translations: items => Object.fromEntries(items.slice(1).map(item => [item.id, `日文:${item.text}`])),
        })),
    })
    assert.equal(result.status, 'incomplete')
    assert.deepEqual(result.deadline, {deadlineMs: 1800000, exhausted: false})
    assert.ok(result.pendingCount > 0)
    assert.ok(result.pendingEntries.some(entry => entry.reason === 'omitted-by-model'))
    for (const entry of result.pendingEntries) {
        assert.match(entry.reason, /^(omitted-by-model|missing|changed|pending-english-review)$/)
    }
    assert.deepEqual(result.writtenPaths, [])
    // The partial overlay the module wrote during apply must be gone.
    assert.equal(fs.existsSync(path.join(metaDir, 'i18n', 'ja-JP.json')), false)
    assert.equal(fs.existsSync(path.join(metaDir, 'i18n', 'ja-JP.provenance.json')), false)
    assert.deepEqual(fs.readdirSync(path.join(metaDir, 'i18n')).sort(), i18nBefore)
})

test('the adapter refuses locales outside the cloud-sdk translation set', async () => {
    await assert.rejects(
        () => runLaneOverlay({locale: 'fr-FR', mode: 'report'}),
        error => error.code === 'CLOUD_SDK_TRANSLATION_LOCALE_UNSUPPORTED',
    )
})

test('the adapter defaults its meta dir to the committed cloud-sdk meta tree', async () => {
    const result = await runLaneOverlay({
        locale: 'ja-JP',
        mode: 'report',
        translation: translationWiring(null),
    })
    assert.equal(result.status, 'reported')
    assert.ok(result.pendingCount > 0, 'the committed cloud-sdk tree has no ja overlay yet, so keys are pending')
})
