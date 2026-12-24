'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {createTranslationCache} = require('../../packages/docs-tooling/src/reference/common/upstream/translation-stage')
const {main, parseOverlayArgs, runOverlayTranslation} = require('./translate-overlay')

function tempDir() {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'translate-overlay-test-'))
}

function throwingClient(label) {
    return () => {
        throw new Error(label || 'the client must never be constructed by the runner itself')
    }
}

test('rejects a non-cloud-only lane before any adapter lookup or client construction', async () => {
    const outDir = tempDir()
    await assert.rejects(
        runOverlayTranslation({
            lane: 'guides',
            locale: 'ja-JP',
            mode: 'report',
            outDir,
            createClient: throwingClient(),
        }),
        error => error.code === 'TRANSLATION_STAGE_LANE_UNSUPPORTED',
    )
})

test('rejects a locale outside the shared stage supported locales', async () => {
    const outDir = tempDir()
    await assert.rejects(
        runOverlayTranslation({
            lane: 'terraform',
            locale: 'fr-FR',
            mode: 'report',
            outDir,
            createClient: throwingClient(),
        }),
        error => error.code === 'OVERLAY_LOCALE_UNSUPPORTED',
    )
})

test('rejects modes the standalone runner does not expose', async () => {
    const outDir = tempDir()
    for (const mode of ['publish', 'stage', 'off']) {
        await assert.rejects(
            runOverlayTranslation({
                lane: 'terraform',
                locale: 'ja-JP',
                mode,
                outDir,
                createClient: throwingClient(),
            }),
            error => error.code === 'OVERLAY_MODE_UNSUPPORTED',
        )
    }
})

test('rejects a lane with no registered adapter', async () => {
    const outDir = tempDir()
    await assert.rejects(
        runOverlayTranslation({
            lane: 'rest',
            locale: 'ja-JP',
            mode: 'report',
            outDir,
            createClient: throwingClient(),
        }),
        error => error.code === 'OVERLAY_ADAPTER_UNREGISTERED',
    )
})

test('passes the budget/item caps and client wiring through to the adapter verbatim', async () => {
    const outDir = tempDir()
    const calls = []
    const stub = {
        async runLaneOverlay({locale, mode, metaRoot, translation}) {
            calls.push({locale, mode, metaRoot, translation})
            return {lane: 'terraform', locale, mode, status: 'complete', pendingCount: 0, pending: [], writtenPaths: ['p']}
        },
    }
    const result = await runOverlayTranslation({
        lane: 'terraform',
        locale: 'ja-JP',
        mode: 'apply',
        budgetUsd: 3,
        maxItems: 120,
        metaRoot: '/fixture-meta',
        outDir,
        env: {AGENTIC_PROVIDER_API_KEY: 'test-key'},
        createClient: throwingClient('the core must not build a client itself'),
        adapters: {terraform: stub},
    })
    assert.equal(result.status, 'complete')
    assert.equal(result.report.status, 'complete')
    assert.deepEqual(result.report.writtenPaths, ['p'])
    assert.equal(calls.length, 1)
    assert.equal(calls[0].locale, 'ja-JP')
    assert.equal(calls[0].mode, 'apply')
    assert.equal(calls[0].metaRoot, '/fixture-meta')
    assert.equal(calls[0].translation.totalBudgetUsd, 3)
    assert.equal(calls[0].translation.limits.maxItems, 120)
    assert.deepEqual(calls[0].translation.env, {AGENTIC_PROVIDER_API_KEY: 'test-key'})
    assert.equal(typeof calls[0].translation.createClient, 'function')
})

test('applies the conservative default budget and item caps', async () => {
    const outDir = tempDir()
    const calls = []
    const stub = {
        async runLaneOverlay({translation}) {
            calls.push({translation})
            return {lane: 'terraform', locale: 'ja-JP', mode: 'report', status: 'reported', pendingCount: 0, pending: [], writtenPaths: []}
        },
    }
    await runOverlayTranslation({
        lane: 'terraform',
        locale: 'ja-JP',
        mode: 'report',
        outDir,
        createClient: throwingClient(),
        adapters: {terraform: stub},
    })
    assert.equal(calls[0].translation.totalBudgetUsd, 5)
    assert.equal(calls[0].translation.limits.maxItems, 600)
})

test('ships a conservative per-item cost estimate so the budget cap binds without gateway usage metering', async () => {
    const outDir = tempDir()
    const calls = []
    const stub = {
        async runLaneOverlay({translation}) {
            calls.push({translation})
            return {lane: 'terraform', locale: 'ja-JP', mode: 'apply', status: 'complete', pendingCount: 0, pending: [], writtenPaths: ['p']}
        },
    }
    const first = await runOverlayTranslation({
        lane: 'terraform',
        locale: 'ja-JP',
        mode: 'apply',
        outDir,
        createClient: throwingClient(),
        adapters: {terraform: stub},
    })
    assert.equal(typeof calls[0].translation.estimateCostUsd, 'function')
    assert.equal(calls[0].translation.estimateCostUsd({batch: new Array(10)}).toFixed(6), '0.050000')
    assert.equal(first.report.estimateUsdPerItem.toFixed(6), '0.005000')
    await runOverlayTranslation({
        lane: 'terraform',
        locale: 'ja-JP',
        mode: 'apply',
        estimateUsdPerItem: 0.01,
        outDir,
        createClient: throwingClient(),
        adapters: {terraform: stub},
    })
    assert.equal(calls[1].translation.estimateCostUsd({batch: new Array(4)}).toFixed(6), '0.040000')
    const json = JSON.parse(fs.readFileSync(path.join(outDir, 'run-report.json'), 'utf8'))
    assert.equal(json.estimateUsdPerItem.toFixed(6), '0.010000')
})

test('always retains json and markdown evidence, including for an incomplete run', async () => {
    const outDir = tempDir()
    const stub = {
        async runLaneOverlay({locale, mode}) {
            return {
                lane: 'terraform', locale, mode, status: 'incomplete', pendingCount: 7,
                pending: ['k1', 'k2'],
                pendingEntries: [
                    {label: 'k1', reason: 'validation-failed', detail: 'code-token-mismatch'},
                    {label: 'k2', reason: 'omitted-by-model'},
                ],
                writtenPaths: [],
            }
        },
    }
    const result = await runOverlayTranslation({
        lane: 'terraform',
        locale: 'ja-JP',
        mode: 'apply',
        outDir,
        createClient: throwingClient(),
        adapters: {terraform: stub},
    })
    assert.equal(result.status, 'incomplete')
    assert.equal(result.pendingCount, 7)
    assert.deepEqual(result.pendingEntries, [
        {label: 'k1', reason: 'validation-failed', detail: 'code-token-mismatch'},
        {label: 'k2', reason: 'omitted-by-model'},
    ])
    const json = JSON.parse(fs.readFileSync(path.join(outDir, 'run-report.json'), 'utf8'))
    assert.equal(json.schemaVersion, '1.0')
    assert.equal(json.lane, 'terraform')
    assert.equal(json.locale, 'ja-JP')
    assert.equal(json.mode, 'apply')
    assert.equal(json.status, 'incomplete')
    assert.equal(json.pendingCount, 7)
    assert.equal(json.budgetUsd, 5)
    assert.equal(json.maxItems, 600)
    assert.deepEqual(json.writtenPaths, [])
    assert.deepEqual(json.pendingEntries, [
        {label: 'k1', reason: 'validation-failed', detail: 'code-token-mismatch'},
        {label: 'k2', reason: 'omitted-by-model'},
    ])
    assert.ok(json.generatedAt)
    const markdown = fs.readFileSync(path.join(outDir, 'run-report.md'), 'utf8')
    assert.match(markdown, /incomplete/)
    assert.match(markdown, /pending: 7/)
    assert.match(markdown, /k1 — validation-failed: code-token-mismatch/)
    assert.match(markdown, /k2 — omitted-by-model/)
})

test('parseOverlayArgs applies the documented defaults', () => {
    const args = parseOverlayArgs(['--lane', 'terraform', '--locale', 'ja-JP', '--out-dir', 'tmp/report'])
    assert.deepEqual(args, {
        lane: 'terraform',
        locale: 'ja-JP',
        mode: 'report',
        budgetUsd: 5,
        maxItems: 600,
        metaRoot: null,
        outDir: 'tmp/report',
        cacheFile: null,
        help: false,
    })
})

test('parseOverlayArgs rejects non-positive budgets and non-integer item caps', () => {
    for (const invalid of ['0', '-1', '1.5', 'abc', '']) {
        assert.throws(
            () => parseOverlayArgs(['--lane', 'terraform', '--locale', 'ja-JP', '--out-dir', 'x', '--budget-usd', invalid]),
            error => error.code === 'OVERLAY_ARGS_INVALID',
        )
        assert.throws(
            () => parseOverlayArgs(['--lane', 'terraform', '--locale', 'ja-JP', '--out-dir', 'x', '--max-items', invalid]),
            error => error.code === 'OVERLAY_ARGS_INVALID',
        )
    }
})

test('main exits 0 for a reported run, 1 for incomplete and 2 for usage errors', async () => {
    const outDir = tempDir()
    const stub = {
        async runLaneOverlay({mode}) {
            return {lane: 'terraform', locale: 'ja-JP', mode, status: mode === 'apply' ? 'incomplete' : 'reported', pendingCount: mode === 'apply' ? 4 : 9, pending: ['a'], writtenPaths: []}
        },
    }
    const deps = {adapters: {terraform: stub}, env: {}, createClient: throwingClient()}
    assert.equal(await main(['--lane', 'terraform', '--locale', 'ja-JP', '--mode', 'report', '--out-dir', outDir], deps), 0)
    const incompleteWithPaths = {
        async runLaneOverlay(opts) {
            const r = await stub.runLaneOverlay(opts)
            return {...r, writtenPaths: ['i18n/ja-JP.json'], report: {...r.report, writtenPaths: ['i18n/ja-JP.json']}}
        },
    }
    assert.equal(await main(['--lane', 'terraform', '--locale', 'ja-JP', '--mode', 'apply', '--out-dir', outDir], {...deps, adapters: {terraform: incompleteWithPaths}}), 1)
    assert.equal(await main(['--lane', 'terraform', '--locale', 'ja-JP', '--mode', 'apply', '--out-dir', outDir], deps), 1)
    assert.equal(await main(['--lane', 'terraform', '--locale', 'ja-JP', '--mode', 'report'], deps), 2)
    assert.equal(await main(['--help'], deps), 0)
})

test('loads a translation cache file, passes it through and persists the post-run cache', async () => {
    const outDir = tempDir()
    const cacheFile = path.join(outDir, 'translation-cache.json')
    const preRun = {entries: {'ja-JP': {k1: {text: '已译', sourceHash: 'a'.repeat(64), provenance: 'translated'}}}}
    fs.writeFileSync(cacheFile, JSON.stringify(preRun))
    const calls = []
    const postRun = {entries: {'ja-JP': {k1: {text: '已译', sourceHash: 'a'.repeat(64), provenance: 'translated'}, k2: {text: '新译', sourceHash: 'b'.repeat(64), provenance: 'translated'}}}}
    const stub = {
        async runLaneOverlay({translation}) {
            calls.push({translation})
            return {lane: 'terraform', locale: 'ja-JP', mode: 'apply', status: 'complete', pendingCount: 0, pending: [], writtenPaths: ['p'], cache: postRun}
        },
    }
    await runOverlayTranslation({
        lane: 'terraform',
        locale: 'ja-JP',
        mode: 'apply',
        outDir,
        createClient: throwingClient(),
        adapters: {terraform: stub},
    })
    assert.deepEqual(calls[0].translation.cache, createTranslationCache(preRun))
    assert.deepEqual(JSON.parse(fs.readFileSync(cacheFile, 'utf8')), JSON.parse(require('../../packages/docs-tooling/src/reference/common/upstream/translation-stage').serializeTranslationCache(postRun)))
})

test('an incomplete run still persists the retained cache so accepted keys survive to the next run', async () => {
    const outDir = tempDir()
    const cacheFile = path.join(outDir, 'translation-cache.json')
    const retained = {entries: {'ja-JP': {k1: {text: '已译', sourceHash: 'a'.repeat(64), provenance: 'translated'}}}}
    const stub = {
        async runLaneOverlay({translation}) {
            assert.deepEqual(translation.cache, {schemaVersion: '1.0', entries: {}})
            return {lane: 'terraform', locale: 'ja-JP', mode: 'apply', status: 'incomplete', pendingCount: 6, pending: ['x'], writtenPaths: [], cache: retained}
        },
    }
    const result = await runOverlayTranslation({
        lane: 'terraform',
        locale: 'ja-JP',
        mode: 'apply',
        outDir,
        createClient: throwingClient(),
        adapters: {terraform: stub},
    })
    assert.equal(result.status, 'incomplete')
    assert.deepEqual(JSON.parse(fs.readFileSync(cacheFile, 'utf8')), JSON.parse(require('../../packages/docs-tooling/src/reference/common/upstream/translation-stage').serializeTranslationCache(retained)))
})

test('a missing cache file starts empty and is created by persistence; --cache-file overrides the default path', async () => {
    const outDir = tempDir()
    const customFile = path.join(tempDir(), 'custom-cache.json')
    const calls = []
    const stub = {
        async runLaneOverlay({translation}) {
            calls.push({translation})
            return {lane: 'terraform', locale: 'ja-JP', mode: 'report', status: 'reported', pendingCount: 0, pending: [], writtenPaths: [], cache: {schemaVersion: '1.0', entries: {}}}
        },
    }
    const args = ['--lane', 'terraform', '--locale', 'ja-JP', '--out-dir', outDir, '--cache-file', customFile]
    assert.equal(await main(args, {adapters: {terraform: stub}, env: {}, createClient: throwingClient()}), 0)
    assert.deepEqual(calls[0].translation.cache, {schemaVersion: '1.0', entries: {}})
    // the default path lives inside the evidence out-dir
    const defaultFile = path.join(tempDir(), 'default-out')
    assert.equal(await main(['--lane', 'terraform', '--locale', 'ja-JP', '--mode', 'report', '--out-dir', defaultFile], {adapters: {terraform: stub}, env: {}, createClient: throwingClient()}), 0)
    assert.deepEqual(calls[1].translation.cache, {schemaVersion: '1.0', entries: {}})
    assert.ok(fs.existsSync(path.join(defaultFile, 'translation-cache.json')))
    assert.equal(parseOverlayArgs(args).cacheFile, customFile)
    assert.equal(parseOverlayArgs(['--lane', 'terraform', '--locale', 'ja-JP', '--out-dir', outDir]).cacheFile, null)
})

test('report and apply explain the English gate before client construction', async () => {
    const {copyMeta} = require('../../packages/docs-tooling/src/reference/cloud-sdk/upstream/fixtures/minimalSdkFixture')
    const outDir = tempDir()
    const metaRoot = path.join(outDir, 'meta')
    copyMeta(metaRoot)
    for (const mode of ['report', 'apply']) {
        await runOverlayTranslation({lane: 'cloud-sdk', locale: 'zh-CN', mode, outDir, metaRoot, createClient: throwingClient()})
        const json = JSON.parse(fs.readFileSync(path.join(outDir, 'run-report.json'), 'utf8'))
        assert.ok(json.pendingEnglishReview > 0)
        assert.deepEqual(json.writtenPaths, [])
        assert.ok(fs.readFileSync(path.join(outDir, 'run-report.md'), 'utf8').includes(`blocked-english-review: ${json.pendingEnglishReview}`))
    }
})
