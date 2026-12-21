'use strict'

// cloud-sdk zh-CN `summaries` translation stage wiring tests (US-08B).
// Injected fake clients only: zero network, zero real model calls.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
    PROVENANCE_FILE,
    assertCloudSdkTranslationComplete,
    buildTranslationReport,
    overlayPath,
    planCloudSdkSummaryTranslation,
    provenancePath,
    readTranslationOverlay,
    readTranslationProvenance,
    runCloudSdkSummaryTranslation,
    summarySourceEntries,
    writeTranslationPendingArtifact,
} = require('./cloudSdkTranslation')
const {loadPages} = require('../cloudSdkFragments')
const {generateReference} = require('../cloudSdkGen')
const {createTranslationCache, sha256Hex, updateTranslationCache} = require('../../common/upstream/translation-stage')

const {META_DIR} = require('./fixtures/minimalSdkFixture')
const TOOLING_SHA = '0'.repeat(40)
const GENERATED_AT = '2026-12-21T00:00:00.000Z'

function copyMeta() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-translation-'))
    fs.cpSync(META_DIR, root, {recursive: true})
    return root
}

function readJson(file) {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function writeOverlay(root, value) {
    fs.writeFileSync(overlayPath(root), `${JSON.stringify(value, null, 2)}\n`)
}

function readSummaries(root) {
    return readOverlay(root).summaries
}

function readOverlay(root) {
    return readJson(overlayPath(root))
}

function makeClient({calls = [], failFirst = 0, failAlways = false, translationFor = null} = {}) {
    let attempts = 0
    const client = {
        model: 'fake-translate-model',
        calls,
        async decide({user}) {
            const payload = JSON.parse(user)
            attempts += 1
            calls.push(payload.items.map(item => item.id))
            if (failAlways || attempts <= failFirst) throw new Error('gateway down')
            const translations = payload.items.map(item => ({
                id: item.id,
                translation: typeof translationFor === 'function'
                    ? translationFor(item)
                    : `中文：${item.text}`,
            }))
            return JSON.stringify({translations})
        },
    }
    return client
}

function pickSlugs(root) {
    const {pages} = loadPages(root)
    const hub = pages.find(page => page.kind === 'service')
    const method = pages.find(page => page.kind === 'method')
    return {hub: hub.slug, method: method.slug, hubPage: hub, methodPage: method, pages}
}

function removeSummaryKeys(root, keys) {
    const overlay = readOverlay(root)
    for (const key of keys) delete overlay.summaries[key]
    writeOverlay(root, overlay)
    return overlay
}

test('report mode lists exact missing page/method summary keys with zero calls and no writes', async () => {
    const root = copyMeta()
    try {
        const {hub, method, pages} = pickSlugs(root)
        const overlay = removeSummaryKeys(root, [hub, method])
        const beforeOverlay = fs.readFileSync(overlayPath(root), 'utf8')
        const beforeProvenance = fs.existsSync(provenancePath(root))
        const calls = []
        const stage = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'report',
            client: makeClient({calls}),
        })
        assert.equal(calls.length, 0, 'report mode never calls a model')
        assert.equal(stage.result.status, 'report')
        assert.equal(stage.pending.complete, false)
        assert.deepEqual(stage.pending.counts, {
            total: pages.length,
            pending: 2,
            missing: 2,
            changed: 0,
            seed: 0,
            complete: pages.length - 2,
        })
        const expectedOrder = pages.filter(page => page.slug === hub || page.slug === method).map(page => page.slug)
        assert.deepEqual(stage.pending.pending.map(entry => entry.key), expectedOrder)
        assert.deepEqual(stage.pending.pending.map(entry => entry.reason), ['missing', 'missing'])
        assert.equal(fs.readFileSync(overlayPath(root), 'utf8'), beforeOverlay, 'report mode writes no overlay')
        assert.equal(fs.existsSync(provenancePath(root)), beforeProvenance, 'report mode writes no provenance')

        const reportGate = assertCloudSdkTranslationComplete({pending: stage.pending, mode: 'report'})
        assert.equal(reportGate.ok, true)
        assert.equal(reportGate.decision, 'report-pending-list')
        for (const mode of ['stage', 'apply', 'publish']) {
            assert.throws(
                () => assertCloudSdkTranslationComplete({pending: stage.pending, mode}),
                /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/,
            )
        }
        const outDir = path.join(root, 'out')
        const artifactPath = writeTranslationPendingArtifact(stage.pending, outDir)
        assert.equal(artifactPath, path.join(outDir, 'translation-pending.json'))
        const artifact = readJson(artifactPath)
        assert.equal(artifact.lane, 'cloud-sdk')
        assert.deepEqual(artifact.pending.map(entry => entry.key), expectedOrder)
        const report = buildTranslationReport({
            result: stage.result,
            pending: stage.pending,
            artifactPath,
            gateMode: 'report',
        })
        assert.equal(report.code, 'CLOUD_SDK_TRANSLATION_PENDING')
        assert.deepEqual(report.pending.map(entry => entry.key), expectedOrder)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('a missing zh-CN overlay file fails closed with CLOUD_SDK_TRANSLATION_MISSING', async () => {
    const root = copyMeta()
    try {
        fs.rmSync(overlayPath(root))
        await assert.rejects(
            () => runCloudSdkSummaryTranslation({metaDir: root, mode: 'report', client: makeClient()}),
            /CLOUD_SDK_TRANSLATION_MISSING: zh-CN/,
        )
        assert.throws(
            () => planCloudSdkSummaryTranslation({metaDir: root}),
            /CLOUD_SDK_TRANSLATION_MISSING/,
        )
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('off mode still computes pending keys and fails closed on stage/apply/publish', async () => {
    const root = copyMeta()
    try {
        const {hub} = pickSlugs(root)
        removeSummaryKeys(root, [hub])
        const before = fs.readFileSync(overlayPath(root), 'utf8')
        const stage = await runCloudSdkSummaryTranslation({metaDir: root, mode: 'off'})
        assert.equal(stage.result.mode, 'off')
        assert.equal(stage.pending.complete, false)
        assert.deepEqual(stage.pending.pending.map(entry => entry.key), [hub])
        assert.equal(fs.readFileSync(overlayPath(root), 'utf8'), before)
        for (const mode of ['stage', 'apply', 'publish']) {
            assert.throws(
                () => assertCloudSdkTranslationComplete({pending: stage.pending, mode}),
                /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/,
            )
        }
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('apply fills missing page/method summaries, preserves reviewed entries and never writes methodSummaries', async () => {
    const root = copyMeta()
    try {
        const {hub, method} = pickSlugs(root)
        const original = readOverlay(root)
        original.methodSummaries = {'clusters#legacy_only': '旧方法摘要'}
        writeOverlay(root, original)
        const {summaries: beforeSummaries, ..._rest} = original
        const overlayWithLegacy = readOverlay(root)
        delete overlayWithLegacy.summaries[hub]
        delete overlayWithLegacy.summaries[method]
        writeOverlay(root, overlayWithLegacy)
        const existingReviewed = {...overlayWithLegacy.summaries}

        const calls = []
        const stage = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'apply',
            client: makeClient({calls}),
        })
        assert.equal(calls.length, 1)
        assert.equal(stage.result.status, 'apply')
        assert.equal(stage.pending.complete, true)
        assert.deepEqual(stage.pending.pending, [])
        const afterOverlay = readOverlay(root)
        assert.deepEqual(Object.keys(afterOverlay), ['locale', 'summaries'], 'canonical overlay shape: no methodSummaries is re-introduced')
        assert.equal(afterOverlay.locale, 'zh-CN')
        assert.equal(Object.hasOwn(afterOverlay, 'methodSummaries'), false)
        // Unchanged reviewed entries stay byte-for-value identical; new keys land.
        for (const [key, value] of Object.entries(existingReviewed)) {
            assert.equal(afterOverlay.summaries[key], value, `${key} preserved`)
        }
        const {pages} = loadPages(root)
        for (const slug of [hub, method]) {
            const page = pages.find(candidate => candidate.slug === slug)
            assert.equal(afterOverlay.summaries[slug], `中文：${page.summary}`)
        }
        assert.equal(fs.existsSync(provenancePath(root)), true)
        const provenance = readTranslationProvenance(root)
        const {pages: allPages} = loadPages(root)
        for (const page of allPages) {
            const entry = provenance.entries[page.slug]
            assert.ok(entry, `${page.slug} provenance entry`)
            assert.equal(entry.sourceHash, sha256Hex(page.summary))
            assert.equal(entry.provenance, page.slug === hub || page.slug === method ? 'translated' : 'reviewed')
        }
        // The staged tree now generates complete zh-CN pages.
        const out = path.join(root, 'out-gen')
        const generated = generateReference({
            outputRoot: out,
            fragmentRoot: root,
            locales: ['zh-CN'],
            localeRoots: {'zh-CN': 'content/zh-CN/reference/cloud-sdk'},
            sidebarLocales: ['zh-CN'],
            toolingSha: TOOLING_SHA,
            generatedAt: GENERATED_AT,
        })
        assert.equal(generated.pages.length, allPages.length)
        const methodContent = fs.readFileSync(path.join(out, 'content/zh-CN/reference/cloud-sdk', method.replace(/^\/cloud-sdk\//u, '') + '.md'), 'utf8')
        assert.ok(methodContent.includes(`中文：${pages.find(page => page.slug === method).summary.slice(0, 12)}`))
        // A complete overlay needs no model call on the next apply.
        const secondCalls = []
        const second = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'apply',
            client: makeClient({calls: secondCalls, failAlways: true}),
        })
        assert.equal(secondCalls.length, 0)
        assert.equal(second.result.counts.calls, 0)
        assert.equal(second.pending.complete, true)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('changed summary keys are detected from the provenance sidecar and only those keys retranslate', async () => {
    const root = copyMeta()
    try {
        // Seed the sidecar from the complete committed overlay with zero calls.
        const seed = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'apply',
            client: makeClient({failAlways: true}),
        })
        assert.equal(seed.result.counts.calls, 0)
        assert.equal(seed.pending.complete, true)
        const {hubPage} = pickSlugs(root)
        const hubFile = path.join(root, 'services', `${hubPage.mount.replace(/\./gu, '/')}.json`)
        const fragment = readJson(hubFile)
        fragment.summary = `${fragment.summary} Updated upstream wording.`
        fs.writeFileSync(hubFile, `${JSON.stringify(fragment, null, 2)}\n`)
        const existingOverlay = readOverlay(root)

        const report = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'report',
            client: makeClient({calls: []}),
        })
        assert.equal(report.pending.complete, false)
        assert.deepEqual(report.pending.pending.map(entry => [entry.key, entry.reason]), [[hubPage.slug, 'changed']])
        assert.deepEqual(readOverlay(root), existingOverlay, 'report writes nothing')

        const calls = []
        const applied = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'apply',
            client: makeClient({calls}),
        })
        assert.equal(calls.length, 1)
        assert.deepEqual(calls[0], [hubPage.slug], 'only the changed summary key is sent to the model')
        assert.equal(applied.pending.complete, true)
        const after = readOverlay(root).summaries
        assert.equal(after[hubPage.slug], `中文：${fragment.summary}`)
        for (const [key, value] of Object.entries(existingOverlay.summaries)) {
            if (key === hubPage.slug) continue
            assert.equal(after[key], value, `${key} preserved`)
        }
        assert.equal(readTranslationProvenance(root).entries[hubPage.slug].sourceHash, sha256Hex(fragment.summary))
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('legacy seed provenance never counts as reviewed', async () => {
    const root = copyMeta()
    try {
        const {hubPage} = pickSlugs(root)
        const sourceEntries = summarySourceEntries(root)
        const page = sourceEntries.find(entry => entry.key === hubPage.slug)
        const entries = Object.fromEntries(sourceEntries.map(entry => [entry.key, {
            sourceHash: sha256Hex(entry.text),
            provenance: entry.key === hubPage.slug ? 'seed' : 'reviewed',
        }]))
        fs.writeFileSync(provenancePath(root), `${JSON.stringify({schemaVersion: '1.0', locale: 'zh-CN', entries}, null, 2)}\n`)
        const report = await runCloudSdkSummaryTranslation({metaDir: root, mode: 'report', client: makeClient()})
        assert.equal(report.pending.complete, false)
        assert.deepEqual(report.pending.pending.map(entry => [entry.key, entry.reason, entry.previousProvenance]), [
            [page.key, 'seed-unreviewed', 'seed'],
        ])
        const calls = []
        const applied = await runCloudSdkSummaryTranslation({metaDir: root, mode: 'apply', client: makeClient({calls})})
        assert.equal(calls.length, 1)
        assert.equal(readTranslationProvenance(root).entries[hubPage.slug].provenance, 'translated')
        assert.equal(applied.pending.complete, true)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('cache reuse avoids model calls when the overlay is restored; invalid cached values are retranslated', async () => {
    const root = copyMeta()
    try {
        const {hub, method} = pickSlugs(root)
        const original = readOverlay(root)
        removeSummaryKeys(root, [hub, method])
        const first = await runCloudSdkSummaryTranslation({metaDir: root, mode: 'apply', client: makeClient()})
        assert.equal(first.pending.complete, true)
        // Restore the pre-apply overlay (missing keys) and reuse the cache.
        writeOverlay(root, original)
        removeSummaryKeys(root, [hub, method])
        const calls = []
        const second = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'apply',
            cache: first.cache,
            client: makeClient({calls, failAlways: true}),
        })
        assert.equal(calls.length, 0, 'accepted cache entries satisfy the keys without a model')
        assert.equal(second.result.counts.cached, 2)
        assert.equal(second.pending.complete, true)
        assert.equal(readOverlay(root).summaries[hub], `中文：${loadPages(root).pages.find(page => page.slug === hub).summary}`)

        // A cache entry that fails validation is ignored and retranslated.
        const invalidRoot = copyMeta()
        try {
            const pick = pickSlugs(invalidRoot)
            removeSummaryKeys(invalidRoot, [pick.method])
            const source = loadPages(invalidRoot).pages.find(page => page.slug === pick.method)
            const invalidCache = updateTranslationCache(createTranslationCache(), {
                locale: 'zh-CN',
                translations: [{
                    key: pick.method,
                    sourceHash: sha256Hex(source.summary),
                    text: '`bad_token`',
                    provenance: 'translated',
                }],
            })
            const retryCalls = []
            const result = await runCloudSdkSummaryTranslation({
                metaDir: invalidRoot,
                mode: 'apply',
                cache: invalidCache,
                client: makeClient({calls: retryCalls}),
            })
            assert.equal(retryCalls.length, 1)
            assert.equal(result.pending.complete, true)
            assert.equal(readOverlay(invalidRoot).summaries[pick.method], `中文：${source.summary}`)
        } finally {
            fs.rmSync(invalidRoot, {recursive: true, force: true})
        }
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('retry succeeds on the second attempt and degrade fails closed without writing invalid prose', async () => {
    const root = copyMeta()
    try {
        const {hub} = pickSlugs(root)
        removeSummaryKeys(root, [hub])
        const calls = []
        const retried = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'apply',
            client: makeClient({calls, failFirst: 1}),
        })
        assert.equal(calls.length, 2, 'the shared runtime retries a transport failure once')
        assert.equal(retried.pending.complete, true)
        assert.equal(readOverlay(root).summaries[hub], `中文：${loadPages(root).pages.find(page => page.slug === hub).summary}`)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }

    const degradedRoot = copyMeta()
    try {
        const {hub, method} = pickSlugs(degradedRoot)
        removeSummaryKeys(degradedRoot, [hub, method])
        const before = fs.readFileSync(overlayPath(degradedRoot), 'utf8')
        const degraded = await runCloudSdkSummaryTranslation({
            metaDir: degradedRoot,
            mode: 'apply',
            client: makeClient({failAlways: true}),
        })
        assert.equal(degraded.result.status, 'degraded')
        assert.equal(degraded.pending.complete, false)
        assert.deepEqual(new Set(degraded.pending.pending.map(entry => entry.key)), new Set([hub, method]))
        assert.equal(fs.readFileSync(overlayPath(degradedRoot), 'utf8'), before, 'a failed apply never writes invalid/missing prose')
        assert.throws(
            () => assertCloudSdkTranslationComplete({pending: degraded.pending, mode: 'apply'}),
            /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/,
        )

        // Missing provider key degrades with zero calls (D6 chain absent).
        const noKey = await runCloudSdkSummaryTranslation({
            metaDir: degradedRoot,
            mode: 'apply',
            env: {},
        })
        assert.equal(noKey.result.status, 'degraded')
        assert.equal(noKey.result.reason, 'missing-provider-key')
        assert.equal(noKey.result.counts.calls, 0)
        assert.deepEqual(new Set(noKey.pending.pending.map(entry => entry.key)), new Set([hub, method]))
    } finally {
        fs.rmSync(degradedRoot, {recursive: true, force: true})
    }
})

test('validation rejects translations that break placeholders/code tokens and never writes them', async () => {
    const root = copyMeta()
    try {
        const {hubPage} = pickSlugs(root)
        const hubFile = path.join(root, 'services', `${hubPage.mount.replace(/\./gu, '/')}.json`)
        const fragment = readJson(hubFile)
        fragment.summary = 'Use `client` with {name} for this operation.'
        fs.writeFileSync(hubFile, `${JSON.stringify(fragment, null, 2)}\n`)
        removeSummaryKeys(root, [hubPage.slug])
        const before = readOverlay(root).summaries[hubPage.slug]
        const calls = []
        const stage = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'apply',
            client: makeClient({
                calls,
                translationFor: () => '使用 client 和 name 完成此操作。',
            }),
        })
        assert.equal(calls.length, 1)
        assert.equal(stage.pending.complete, false)
        assert.ok(stage.pending.pending.some(entry => entry.key === hubPage.slug))
        assert.ok(stage.result.unresolved.some(entry => entry.key === hubPage.slug && entry.reason === 'validation-failed' && entry.detail === 'code-token-mismatch'))
        assert.equal(stage.result.applied.length, 0)
        assert.equal(readOverlay(root).summaries[hubPage.slug], before, 'invalid translation is not written back')
        assert.throws(
            () => assertCloudSdkTranslationComplete({pending: stage.pending, mode: 'publish'}),
            /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/,
        )
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('D6 provider fallback resolves DEEPSEEK_API_KEY/model/base URL through the shared runtime', async () => {
    const root = copyMeta()
    try {
        const {hub} = pickSlugs(root)
        removeSummaryKeys(root, [hub])
        const calls = []
        const seen = []
        const client = await runCloudSdkSummaryTranslation({
            metaDir: root,
            mode: 'apply',
            env: {
                DEEPSEEK_API_KEY: 'test-key',
                DEEPSEEK_BASE_URL: 'https://gateway.invalid/v1',
                REST_UPSTREAM_AGENT_MODEL: 'deepseek-model',
            },
            createClient({model, baseUrl, apiKey}) {
                seen.push({model, baseUrl, apiKey})
                return makeClient({calls})
            },
        })
        assert.deepEqual(seen, [{model: 'deepseek-model', baseUrl: 'https://gateway.invalid/v1', apiKey: 'test-key'}])
        assert.equal(calls.length, 1)
        assert.equal(client.pending.complete, true)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('translation report exposes pending keys and the fail-closed code', async () => {
    const root = copyMeta()
    try {
        const {hub} = pickSlugs(root)
        removeSummaryKeys(root, [hub])
        const plan = planCloudSdkSummaryTranslation({metaDir: root})
        const stage = await runCloudSdkSummaryTranslation({metaDir: root, mode: 'report'})
        const report = buildTranslationReport({result: stage.result, pending: stage.pending, gateMode: 'report'})
        assert.equal(report.complete, false)
        assert.equal(report.code, 'CLOUD_SDK_TRANSLATION_PENDING')
        assert.deepEqual(report.pending.map(entry => entry.key), plan.sourceEntries.filter(entry => entry.key === hub).map(entry => entry.key))
        assert.equal(readTranslationOverlay(root).summaries[hub], undefined)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})
