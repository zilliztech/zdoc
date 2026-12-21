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

// ---------------------------------------------------------------------------
// PR-7 P3b translation contract: all narrative fields except examples, both
// locales, reviewed-English-only source (H.11), grouped pending artifact and
// section-keyed provenance.

const {
    evaluateCloudSdkP3bCompleteness,
    validateSectionTranslation,
} = require('../cloudSdkTranslationContract')
const {
    englishOverlayPath,
    englishProvenancePath,
    loadEnglishOverlay,
    loadTranslationProvenance,
    loadTranslations,
    overlayDocstringSourceHash,
    sha256Text,
} = require('../cloudSdkFragments')
const {
    promoteEnglishProposals,
    writeEnglishProposalDocument,
} = require('./cloudSdkEnglishProposals')
const {
    buildFullTranslations,
    buildReviewedEnglishOverlay,
    writeEnglishProvenance,
    writeFullTranslations,
    writeJson,
    writeReviewedEnglishOverlay,
} = require('./fixtures/minimalSdkP3bFixture')
const {
    assertCloudSdkTranslationComplete: assertGate,
    planCloudSdkP3bTranslation,
    readTranslationProvenance: readP3bProvenance,
    runCloudSdkTranslation,
} = require('./cloudSdkTranslation')

const P3B_LIMITS = {maxItems: 1000}

function p3bFakeClient({calls = [], fail = false, translationFor = null, model = 'fake-p3b-model'} = {}) {
    return {
        model,
        async decide({user}) {
            const payload = JSON.parse(user)
            calls.push(payload.items.map(item => item.id))
            if (fail) throw new Error('gateway down')
            const translations = payload.items.map(item => ({
                id: item.id,
                translation: typeof translationFor === 'function'
                    ? translationFor(item)
                    : `译文：${item.text}`,
            }))
            return JSON.stringify({translations})
        },
    }
}

function prepareP3bReviewedEnglish(root, options = {}) {
    const pages = loadPages(root).pages
    const overlay = buildReviewedEnglishOverlay(pages, options)
    writeReviewedEnglishOverlay(root, overlay)
    return {pages, overlay}
}

test('P3b report lists pending-english-review sections with zero calls and writes; no ja file yet reports pending and gates fail closed', async () => {
    const root = copyMeta()
    try {
        // No en.json / no reviewed English curation at all: every covered
        // field is pending-english-review for both locales, and the missing
        // ja-JP overlay file is reported as pending rather than crashing.
        for (const locale of ['zh-CN', 'ja-JP']) {
            const beforeOverlay = fs.existsSync(overlayPath(root, locale)) ? fs.readFileSync(overlayPath(root, locale), 'utf8') : null
            const calls = []
            const stage = await runCloudSdkTranslation({
                metaDir: root,
                locale,
                translationScope: 'full',
                mode: 'report',
                client: p3bFakeClient({calls}),
            })
            assert.equal(calls.length, 0, `${locale}: report mode never calls a model`)
            assert.equal(stage.pending.locale, locale)
            assert.equal(stage.pending.scope, 'full')
            assert.equal(stage.pending.complete, false)
            assert.equal(stage.pending.counts.pendingEnglishReview, stage.pending.pending.length - 1)
            assert.ok(stage.pending.pending.filter(entry => entry.key !== 'transportParameters').every(entry => entry.reason === 'pending-english-review'))
            assert.equal(stage.pending.pending.find(entry => entry.key === 'transportParameters').reason, 'missing')
            const keys = stage.pending.pending.map(entry => entry.key)
            assert.ok(keys.includes('summary:/cloud-sdk'))
            assert.ok(keys.includes('docstring:notebooks#clone'))
            assert.ok(keys.includes('param:clusters#list_clusters#page_size'))
            assert.ok(keys.includes('transportParameters'))
            assert.ok(stage.pending.sections.summaries.pendingEnglishReview > 0)
            assert.equal(stage.pending.sections.paramDescriptions.pendingEnglishReview > 0, true)
            assert.deepEqual(
                {total: stage.pending.sections.transportParameters.total, pending: stage.pending.sections.transportParameters.pending, complete: stage.pending.sections.transportParameters.complete},
                {total: 1, pending: 1, complete: 0},
            )
            for (const mode of ['stage', 'apply', 'publish']) {
                assert.throws(
                    () => assertGate({pending: stage.pending, mode}),
                    /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/,
                )
            }
            if (locale === 'zh-CN') {
                assert.equal(fs.readFileSync(overlayPath(root, locale), 'utf8'), beforeOverlay, 'report writes nothing')
            } else {
                assert.equal(fs.existsSync(overlayPath(root, locale)), false, 'no ja overlay file is created by report')
            }
        }
        // apply/proposals with pending English review make zero model calls and
        // write no overlay/provenance.
        const beforeZh = fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8')
        const calls = []
        const blocked = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            client: p3bFakeClient({calls}),
        })
        assert.equal(calls.length, 0, 'blocked English review never calls a model')
        assert.equal(blocked.result.status, 'blocked-english-review')
        assert.equal(blocked.result.counts.calls, 0)
        assert.equal(blocked.pending.complete, false)
        assert.equal(fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8'), beforeZh)
        assert.equal(fs.existsSync(provenancePath(root, 'zh-CN')), false)
        assert.throws(
            () => assertGate({pending: blocked.pending, mode: 'apply'}),
            /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/,
        )
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b reviewed English + complete overlays: report is complete, apply writes both locales and provenance, second apply makes zero calls', async () => {
    const root = copyMeta()
    try {
        const pages = loadPages(root).pages
        const englishOverlay = buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true})
        writeReviewedEnglishOverlay(root, englishOverlay)

        // reviewed English complete => pending is only missing translations.
        const report = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'ja-JP',
            translationScope: 'full',
            mode: 'report',
            client: p3bFakeClient({calls: []}),
        })
        assert.equal(report.pending.complete, false)
        assert.equal(report.pending.counts.pendingEnglishReview, 0)
        assert.ok(report.pending.pending.every(entry => entry.reason === 'missing'))
        assert.equal(fs.existsSync(overlayPath(root, 'ja-JP')), false)

        for (const locale of ['zh-CN', 'ja-JP']) {
            const calls = []
            const applied = await runCloudSdkTranslation({
                metaDir: root,
                locale,
                translationScope: 'full',
                mode: 'apply',
                limits: P3B_LIMITS,
                client: p3bFakeClient({calls}),
            })
            assert.ok(calls.length >= 1, `${locale}: model called for missing translations`)
            assert.equal(applied.pending.complete, true)
            assert.equal(applied.pending.pending.length, 0)
            assert.equal(applied.pending.locale, locale)
            assert.deepEqual(applied.pending.sections.summaries.pending, 0)
            assert.equal(applied.pending.sections.transportParameters.complete, 1)
            const overlay = loadTranslations(root, locale)
            assert.equal(overlay.locale, locale)
            assert.ok(overlay.summaries['/cloud-sdk'].startsWith(`[${locale}]`) || overlay.summaries['/cloud-sdk'].startsWith('译文：'))
            assert.ok(typeof overlay.docstrings['notebooks#clone'] === 'string')
            assert.ok(typeof overlay.paramDescriptions['clusters#list_clusters'].page_size === 'string')
            assert.ok(typeof overlay.transportParameters === 'string')
            assert.equal(Object.hasOwn(overlay, 'methodSummaries'), false)
            const provenance = loadTranslationProvenance(root, locale)
            assert.equal(provenance.exists, true)
            assert.ok(provenance.entries['summary:/cloud-sdk'])
            assert.equal(provenance.entries['summary:/cloud-sdk'].sourceKind, 'reviewed_english')
            assert.equal(provenance.entries['summary:/cloud-sdk'].provenance, 'translated')
            assert.equal(provenance.entries['summary:/cloud-sdk'].sourceHash, sha256Text(englishOverlay.summaries['/cloud-sdk'].text))
            assert.ok(provenance.entries['docstring:notebooks#clone'])
            assert.ok(provenance.entries['param:clusters#list_clusters#page_size'])
            assert.ok(provenance.entries.transportParameters)
            // Complete second apply needs no model call and rewrites nothing invalid.
            const secondCalls = []
            const second = await runCloudSdkTranslation({
                metaDir: root,
                locale,
                translationScope: 'full',
                mode: 'apply',
                limits: P3B_LIMITS,
                client: p3bFakeClient({calls: secondCalls, fail: true}),
            })
            assert.equal(secondCalls.length, 0, `${locale}: complete overlay avoids model calls`)
            assert.equal(second.pending.complete, true)
            assert.equal(second.result.counts.calls, 0)
        }
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b English provenance sidecar marks seed/agent-proposed entries pending-english-review and blocks apply', async () => {
    const root = copyMeta()
    try {
        prepareP3bReviewedEnglish(root)
        writeFullTranslations(root, {locale: 'zh-CN'})
        assert.equal(
            (await runCloudSdkTranslation({metaDir: root, locale: 'zh-CN', translationScope: 'full', mode: 'report'})).pending.complete,
            true,
        )
        const summarySlug = '/cloud-sdk/services/clusters'
        writeEnglishProvenance(root, {
            [`summary:${summarySlug}`]: {provenance: 'agent_proposed', origin: 'english-polish-agent'},
            'param:clusters#list_clusters#page_size': {provenance: 'seed'},
        })
        const report = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'report',
            client: p3bFakeClient({calls: []}),
        })
        assert.equal(report.pending.complete, false)
        assert.deepEqual(
            report.pending.pending.map(entry => [entry.key, entry.reason]).sort(),
            [
                ['param:clusters#list_clusters#page_size', 'pending-english-review'],
                [`summary:${summarySlug}`, 'pending-english-review'],
            ].sort(),
        )
        const agentEntry = report.pending.pending.find(entry => entry.key === `summary:${summarySlug}`)
        assert.equal(agentEntry.sourceKind, 'agent_proposed')
        assert.equal(agentEntry.detail, 'english-source-agent-proposed')
        const seedEntry = report.pending.pending.find(entry => entry.key === 'param:clusters#list_clusters#page_size')
        assert.equal(seedEntry.sourceKind, 'seed_english')
        assert.equal(seedEntry.detail, 'english-source-seed')
        const before = fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8')
        const calls = []
        const blocked = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            client: p3bFakeClient({calls}),
        })
        assert.equal(calls.length, 0)
        assert.equal(blocked.result.status, 'blocked-english-review')
        assert.equal(fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8'), before)
        assert.throws(() => assertGate({pending: blocked.pending, mode: 'publish'}), /CLOUD_SDK_TRANSLATION_PENDING/)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b missing reviewed English curation (seed fallback) reports pending-english-review for the exact missing fields', async () => {
    const root = copyMeta()
    try {
        const pages = loadPages(root).pages
        const omitted = [
            'summary:/cloud-sdk',
            'docstring:notebooks#clone',
            'param:clusters#list_clusters#page_size',
        ]
        writeReviewedEnglishOverlay(root, buildReviewedEnglishOverlay(pages, {omitKeys: omitted, includeSingleLineDocstrings: true}))
        const partial = buildFullTranslations(root, {locale: 'zh-CN'})
        writeJson(overlayPath(root, 'zh-CN'), partial.overlay)
        writeJson(provenancePath(root, 'zh-CN'), partial.provenance)
        const report = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'report',
            client: p3bFakeClient({calls: []}),
        })
        assert.deepEqual(new Set(report.pending.pending.map(entry => entry.key)), new Set(omitted))
        assert.ok(report.pending.pending.every(entry => entry.reason === 'pending-english-review'))
        assert.equal(report.pending.counts.pendingEnglishReview, omitted.length)
        const applyCalls = []
        const blocked = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            client: p3bFakeClient({calls: applyCalls}),
        })
        assert.equal(applyCalls.length, 0)
        assert.equal(blocked.pending.complete, false)
        assert.throws(() => assertGate({pending: blocked.pending, mode: 'stage'}), /CLOUD_SDK_TRANSLATION_PENDING/)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b stale reviewed English source hash triggers changed pending and only that key retranslates', async () => {
    const root = copyMeta()
    try {
        const {overlay: englishOverlay} = prepareP3bReviewedEnglish(root, {includeSingleLineDocstrings: true})
        writeFullTranslations(root, {locale: 'zh-CN'})
        const hubSlug = '/cloud-sdk/services/clusters'
        englishOverlay.summaries[hubSlug].text = 'Reviewed English clusters summary, revised for P3b.'
        writeReviewedEnglishOverlay(root, englishOverlay)
        const report = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'report',
            client: p3bFakeClient({calls: []}),
        })
        assert.equal(report.pending.complete, false)
        assert.deepEqual(report.pending.pending.map(entry => [entry.key, entry.reason]), [[`summary:${hubSlug}`, 'changed']])
        const calls = []
        const applied = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            client: p3bFakeClient({
                calls,
                translationFor: item => (item.id === `summary:${hubSlug}` ? `已更新：${item.text}` : `译文：${item.text}`),
            }),
        })
        assert.ok(calls.length >= 1)
        assert.ok(calls.flat().includes(`summary:${hubSlug}`))
        assert.ok(!calls.flat().includes('summary:/cloud-sdk'), 'unchanged keys are not retranslated')
        assert.equal(applied.pending.complete, true)
        const provenance = loadTranslationProvenance(root, 'zh-CN')
        assert.equal(provenance.entries[`summary:${hubSlug}`].sourceHash, sha256Text(englishOverlay.summaries[hubSlug].text))
        assert.equal(loadTranslations(root, 'zh-CN').summaries[hubSlug], `已更新：${englishOverlay.summaries[hubSlug].text}`)

        // Transport markdown drift is also a source-hash change.
        const transportPath = path.join(root, 'fragments', 'transport-parameters.md')
        fs.writeFileSync(transportPath, `${fs.readFileSync(transportPath, 'utf8')}\nRevised transport note.\n`)
        const transportReport = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'report',
            client: p3bFakeClient({calls: []}),
        })
        assert.deepEqual(transportReport.pending.pending.map(entry => [entry.key, entry.reason]), [['transportParameters', 'changed']])
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b seed provenance and missing provenance never count as complete translations', async () => {
    const root = copyMeta()
    try {
        prepareP3bReviewedEnglish(root)
        writeFullTranslations(root, {locale: 'zh-CN'})
        const provFile = provenancePath(root, 'zh-CN')
        const doc = readJson(provFile)
        doc.entries['summary:/cloud-sdk'].provenance = 'seed'
        delete doc.entries['param:clusters#list_clusters#page_size']
        fs.writeFileSync(provFile, `${JSON.stringify(doc, null, 2)}\n`)
        const report = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'report',
            client: p3bFakeClient({calls: []}),
        })
        assert.equal(report.pending.complete, false)
        assert.deepEqual(
            report.pending.pending.map(entry => [entry.key, entry.reason]).sort(),
            [
                ['param:clusters#list_clusters#page_size', 'pending-unreviewed'],
                ['summary:/cloud-sdk', 'seed-unreviewed'],
            ].sort(),
        )
        assert.throws(() => assertGate({pending: report.pending, mode: 'apply'}), /CLOUD_SDK_TRANSLATION_PENDING/)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('PR-2 English proposal channel is never a P3b translation source until explicit human promotion', async () => {
    const root = copyMeta()
    try {
        const {pages} = loadPages(root)
        const summaries = {}
        const docstrings = {}
        const paramDescriptions = {}
        for (const page of pages) {
            summaries[page.slug] = {
                text: `Curated summary: ${page.summary}`,
                sourceHash: sha256Text(page.summary),
                provenance: 'agent_proposed',
            }
            if (page.kind === 'service' || (page.kind === 'method' && typeof page.docstring === 'string' && page.docstring.length > 0)) {
                const identity = page.kind === 'method' ? `${page.mount}#${page.name}` : page.mount
                docstrings[identity] = {
                    text: `Curated docstring: ${page.kind === 'method' ? page.docstring : page.summary}`,
                    sourceDocstringSha256: overlayDocstringSourceHash(page),
                    provenance: 'agent_proposed',
                }
            }
            if (page.kind === 'method') {
                const identity = `${page.mount}#${page.name}`
                for (const param of page.params.filter(candidate => !candidate.plumbing)) {
                    if (!paramDescriptions[identity]) paramDescriptions[identity] = {}
                    paramDescriptions[identity][param.name] = {
                        text: `Curated paramDescription: ${param.description ?? param.name}`,
                        sourceHash: sha256Text(param.description ?? ''),
                        provenance: 'agent_proposed',
                    }
                }
            }
        }
        writeEnglishProposalDocument(root, {summaries, docstrings, paramDescriptions}, {pages})
        assert.equal(fs.existsSync(englishOverlayPath(root)), false, 'proposal channel is not reviewed en.json')

        const beforePromotion = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'report',
            client: p3bFakeClient({calls: []}),
        })
        assert.equal(beforePromotion.pending.complete, false)
        assert.ok(beforePromotion.pending.pending
            .filter(entry => entry.key !== 'transportParameters')
            .every(entry => entry.reason === 'pending-english-review'), 'agent proposals never count as reviewed English')

        const promoted = promoteEnglishProposals({metaDir: root})
        assert.ok(promoted.promoted.length > 0)
        assert.equal(fs.existsSync(englishOverlayPath(root)), true, 'explicit promotion writes reviewed en.json')
        const afterPromotion = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'report',
            client: p3bFakeClient({calls: []}),
        })
        assert.equal(afterPromotion.pending.counts.pendingEnglishReview, 0, 'promoted reviewed English becomes a P3b source')
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b provenance sidecar requires sourceKind on section keys while legacy summary entries stay readable', () => {
    const root = copyMeta()
    try {
        prepareP3bReviewedEnglish(root)
        writeFullTranslations(root, {locale: 'zh-CN'})
        const provFile = provenancePath(root, 'zh-CN')
        const doc = readJson(provFile)
        delete doc.entries['summary:/cloud-sdk'].sourceKind
        fs.writeFileSync(provFile, `${JSON.stringify(doc, null, 2)}\n`)
        const {pages} = loadPages(root)
        assert.throws(
            () => loadTranslationProvenance(root, 'zh-CN', {pages}),
            /CLOUD_SDK_TRANSLATION_PROVENANCE_INVALID/,
        )
        // Legacy summary-only sidecars (bare page slug keys) stay readable.
        fs.writeFileSync(provFile, `${JSON.stringify({
            schemaVersion: '1.0',
            locale: 'zh-CN',
            entries: {'/cloud-sdk': {sourceHash: 'a'.repeat(64), provenance: 'translated'}},
        }, null, 2)}\n`)
        assert.equal(loadTranslationProvenance(root, 'zh-CN', {pages}).entries['/cloud-sdk'].provenance, 'translated')
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b apply with missing translated overlay and degraded model writes neither overlay nor provenance', async () => {
    const root = copyMeta()
    try {
        prepareP3bReviewedEnglish(root)
        const calls = []
        const stage = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'ja-JP',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            client: p3bFakeClient({calls, fail: true}),
        })
        assert.ok(calls.length >= 1, 'reviewed English with missing translations attempts the model')
        assert.equal(stage.pending.complete, false)
        assert.equal(fs.existsSync(overlayPath(root, 'ja-JP')), false)
        assert.equal(fs.existsSync(provenancePath(root, 'ja-JP')), false)
        assert.throws(() => assertGate({pending: stage.pending, mode: 'apply'}), /CLOUD_SDK_TRANSLATION_PENDING/)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b validator rejects placeholder/code-token/MDX hazards and never writes invalid prose', async () => {
    const root = copyMeta()
    try {
        const pages = loadPages(root).pages
        const overlay = buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: false})
        const hubSlug = '/cloud-sdk/services/clusters'
        overlay.summaries[hubSlug].text = 'Use `client` with {name} for clusters.'
        writeReviewedEnglishOverlay(root, overlay)
        const calls = []
        const stage = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            client: p3bFakeClient({
                calls,
                translationFor: item => item.id === `summary:${hubSlug}`
                    ? '使用 client 和 name 完成操作。'
                    : `译文：${item.text}`,
            }),
        })
        assert.ok(calls.length >= 1)
        assert.equal(stage.pending.complete, false)
        assert.ok(stage.pending.pending.some(entry => entry.key === `summary:${hubSlug}`))
        assert.ok(stage.result.unresolved.some(entry => entry.key === `summary:${hubSlug}` && entry.detail === 'code-token-mismatch'))
        const written = loadTranslations(root, 'zh-CN')
        assert.equal(written.summaries[hubSlug], undefined, 'invalid translation is never written back')

        // MDX raw JSX hazard is rejected by the section validator.
        assert.deepEqual(validateSectionTranslation({
            section: 'docstrings',
            sourceText: 'Plain source.',
            translation: 'Raw <Tabs>JSX</Tabs> is not prose.',
        }), {ok: false, reason: 'raw-jsx-html'})
        assert.equal(validateSectionTranslation({
            section: 'transportParameters',
            sourceText: 'Use `x` at https://example.com/a for {name}.',
            translation: '使用 `x` 访问 https://example.com/a 和 {name}。',
        }).ok, true)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b deterministic completeness evaluator fails closed on missing/changed/stale source bindings', () => {
    const root = copyMeta()
    try {
        prepareP3bReviewedEnglish(root)
        const {overlay, provenance} = buildFullTranslations(root, {locale: 'zh-CN'})
        const pages = loadPages(root).pages
        const englishOverlay = loadEnglishOverlay(root, {pages})
        const complete = evaluateCloudSdkP3bCompleteness({
            fragmentRoot: root,
            locale: 'zh-CN',
            translations: overlay,
            provenance,
            pages,
            englishOverlay,
        })
        assert.equal(complete.complete, true)
        assert.equal(complete.counts.pending, 0)
        assert.equal(complete.sections.summaries.total > 0, true)
        const missing = evaluateCloudSdkP3bCompleteness({
            fragmentRoot: root,
            locale: 'zh-CN',
            translations: overlay,
            provenance: {exists: true, entries: {}},
            pages,
            englishOverlay,
        })
        assert.equal(missing.complete, false)
        assert.ok(missing.pending.every(entry => entry.reason === 'pending-unreviewed' && entry.detail === 'missing-provenance'))
        const staleProvenance = structuredClone(provenance)
        staleProvenance.entries['summary:/cloud-sdk'].sourceHash = '0'.repeat(64)
        const stale = evaluateCloudSdkP3bCompleteness({
            fragmentRoot: root,
            locale: 'zh-CN',
            translations: overlay,
            provenance: staleProvenance,
            pages,
            englishOverlay,
        })
        assert.equal(stale.complete, false)
        assert.deepEqual(stale.pending.map(entry => [entry.key, entry.reason, entry.detail]), [
            ['summary:/cloud-sdk', 'changed', 'source-hash-mismatch'],
        ])
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('legacy summary-only mode stays byte-identical and does not require reviewed English or ja-JP files', async () => {
    const root = copyMeta()
    try {
        const before = fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8')
        const stage = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'summaries',
            mode: 'report',
            client: p3bFakeClient({calls: []}),
        })
        assert.equal(stage.pending.complete, true)
        assert.equal(stage.pending.scope, 'summaries')
        assert.equal(stage.pending.locale, 'zh-CN')
        assert.equal(stage.pending.sections, undefined)
        assert.equal(fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8'), before)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

// ---------------------------------------------------------------------------
// PR-8 production enablement: the P3b run controls (pilot scope, budget and
// deadline caps, replay artifact, preservation guarantees). Every test uses
// injected fake clients; zero network and zero real model calls.

test('P3b pilot page subset consumes a deterministic subset, gates only its universe and preserves out-of-scope bytes', async () => {
    const root = copyMeta()
    try {
        prepareP3bReviewedEnglish(root, {includeSingleLineDocstrings: true})
        const beforeZh = fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8')
        const pilot = {pageSlugs: ['/cloud-sdk/services/alerts']}
        const calls = []
        // Report: only the alerts-page fields are pending; every other field
        // (including transportParameters) stays out of the declared universe.
        const report = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'report',
            pilot,
            client: p3bFakeClient({calls}),
        })
        assert.equal(calls.length, 0)
        assert.equal(report.pending.complete, false)
        assert.ok(report.pending.pending.length > 0)
        const alertKeys = report.pending.pending.filter(entry => entry.key.includes('alerts'))
        assert.equal(alertKeys.length + 1, report.pending.pending.length, 'the pilot universe is exactly the alerts-page subset plus the shared transport prose')
        assert.equal(report.pending.sections.transportParameters.total, 1, 'transport stays in every pilot universe (the sections allowlist governs it)')
        assert.equal(report.pending.sections.paramDescriptions.pending, report.pending.pending.filter(entry => entry.section === 'paramDescriptions').length)
        assert.deepEqual(report.pilot, {pageSlugs: ['/cloud-sdk/services/alerts'], sections: []})
        // Stage gate passes when only the pilot universe is complete? No:
        // the pilot universe still needs translating first, so apply runs.
        const applied = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            pilot,
            limits: P3B_LIMITS,
            client: p3bFakeClient({calls}),
        })
        const requested = calls.flat()
        assert.ok(requested.length > 0)
        assert.ok(requested.every(key => key.includes('alerts') || key === 'transportParameters'), `the pilot consumes only alerts keys plus transport: ${requested.join(', ')}`)
        assert.equal(applied.pending.complete, true, 'the pilot universe completes in one run')
        assert.throws(() => assertGate({pending: report.pending, mode: 'apply'}), /TRANSLATION_INCOMPLETE/, 'the pre-apply report gate still fails closed')
        assert.doesNotThrow(() => assertGate({pending: applied.pending, mode: 'apply'}), 'the post-apply pilot universe gates clean')
        const overlay = readJson(overlayPath(root, 'zh-CN'))
        const before = JSON.parse(beforeZh)
        assert.equal(overlay.summaries['/cloud-sdk/services/alerts'], `译文：Reviewed English summary for /cloud-sdk/services/alerts.`)
        assert.equal(overlay.summaries['/cloud-sdk/services/clusters'], before.summaries['/cloud-sdk/services/clusters'], 'out-of-pilot summaries keep their committed bytes')
        assert.ok(typeof overlay.transportParameters === 'string', 'the shared transport prose is translated with every pilot')
        assert.ok(overlay.paramDescriptions['alerts#create_alert_rule'], 'in-pilot params are written')
        assert.equal(overlay.paramDescriptions['clusters#list_clusters'], undefined, 'out-of-pilot params are not written')
        assert.equal(fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8') === beforeZh, false, 'the pilot apply wrote the alerts subset')
        const provenance = readP3bProvenance(root, 'zh-CN')
        assert.ok(provenance.entries.transportParameters)
        assert.ok(provenance.entries['param:alerts#create_alert_rule#rule_name'])
        assert.equal(provenance.entries['param:clusters#list_clusters#page_size'], undefined, 'out-of-pilot provenance is not invented')
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b pilot sections restriction retranslates only that section and preserves every other overlay byte and provenance binding', async () => {
    const root = copyMeta()
    try {
        prepareP3bReviewedEnglish(root, {includeSingleLineDocstrings: true})
        // Phase 1: complete full-scope zh overlay + provenance.
        const first = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            client: p3bFakeClient({calls: []}),
        })
        assert.equal(first.pending.complete, true)
        const overlayAfterFull = fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8')
        const provenanceAfterFull = fs.readFileSync(provenancePath(root, 'zh-CN'), 'utf8')
        // Phase 2: retranslate one docstring under a docstrings-only pilot.
        const changedKey = 'docstring:alerts#create_alert_rule'
        const calls = []
        const second = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            pilot: {sections: ['docstrings']},
            changedKeys: [changedKey],
            limits: P3B_LIMITS,
            client: p3bFakeClient({calls, translationFor: item => `改译：${item.text}`}),
        })
        assert.deepEqual(calls.flat(), [changedKey], 'only the pilot section key is consumed')
        assert.equal(second.pending.complete, true)
        const overlayAfter = readJson(overlayPath(root, 'zh-CN'))
        const overlayBefore = JSON.parse(overlayAfterFull)
        assert.notEqual(overlayAfter.docstrings['alerts#create_alert_rule'], overlayBefore.docstrings['alerts#create_alert_rule'], 'the changed docstring retranslated')
        for (const section of ['summaries', 'paramDescriptions', 'transportParameters']) {
            assert.deepEqual(overlayAfter[section], overlayBefore[section], `the ${section} bytes are preserved verbatim by the pilot rewrite`)
        }
        const provenanceAfter = readP3bProvenance(root, 'zh-CN')
        const provenanceBefore = JSON.parse(provenanceAfterFull)
        assert.equal(provenanceAfter.entries[changedKey].sourceHash, provenanceBefore.entries[changedKey].sourceHash, 'the changed key rebinds to the same reviewed English source hash')
        for (const key of Object.keys(provenanceBefore.entries)) {
            if (key === changedKey) continue
            assert.deepEqual(provenanceAfter.entries[key], provenanceBefore.entries[key], `provenance binding ${key} is preserved by the pilot apply`)
        }
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b budget cap degrades to budget-exhausted pending with zero model calls and no writes', async () => {
    const root = copyMeta()
    try {
        prepareP3bReviewedEnglish(root, {includeSingleLineDocstrings: true})
        const beforeZh = fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8')
        const calls = []
        const stage = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: {maxCostUsd: 0},
            client: p3bFakeClient({calls}),
        })
        assert.equal(calls.length, 0, 'an exhausted budget makes zero model calls')
        assert.equal(stage.result.status, 'degraded')
        assert.ok(stage.result.counts.calls === 0)
        assert.equal(stage.pending.complete, false)
        assert.ok(stage.pending.pending.length > 0)
        assert.equal(fs.readFileSync(overlayPath(root, 'zh-CN'), 'utf8'), beforeZh, 'a degraded apply writes no overlay')
        // The staged overlay already exists, so its existing entries are
        // provenance-tracked exactly like a healthy apply — but no reviewed or
        // translated binding may be invented for translations that never ran.
        const provenance = readP3bProvenance(root, 'zh-CN')
        assert.equal(provenance.exists, true)
        for (const entry of Object.values(provenance.entries)) {
            assert.ok(!['reviewed', 'translated'].includes(entry.provenance), 'a degraded apply invents no reviewed/translated binding')
        }
        for (const mode of ['stage', 'apply', 'publish']) {
            assert.throws(() => assertGate({pending: stage.pending, mode}), /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/)
        }
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b deadline cap degrades to deadline pending with zero model calls', async () => {
    const root = copyMeta()
    try {
        prepareP3bReviewedEnglish(root, {includeSingleLineDocstrings: true})
        const calls = []
        const stage = await runCloudSdkTranslation({
            metaDir: root,
            locale: 'ja-JP',
            translationScope: 'full',
            mode: 'apply',
            limits: {deadlineMs: 0},
            client: p3bFakeClient({calls}),
        })
        assert.equal(calls.length, 0, 'an exhausted deadline makes zero model calls')
        assert.equal(stage.result.status, 'degraded')
        assert.equal(stage.result.reason, 'deadline')
        assert.equal(stage.pending.complete, false)
        assert.throws(() => assertGate({pending: stage.pending, mode: 'apply'}), /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('P3b replay from a recorded decisions artifact re-validates offline with zero model calls', async () => {
    const first = copyMeta()
    const second = copyMeta()
    try {
        prepareP3bReviewedEnglish(first, {includeSingleLineDocstrings: true})
        prepareP3bReviewedEnglish(second, {includeSingleLineDocstrings: true})
        // Record a run's accepted decisions into the replay artifact shape
        // (one JSONL line per accepted key: {id, translation}).
        const calls = []
        const recorded = await runCloudSdkTranslation({
            metaDir: first,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            client: p3bFakeClient({calls}),
        })
        assert.equal(recorded.pending.complete, true)
        const accepted = recorded.result.applied
        const artifact = path.join(first, 'translation-decisions.jsonl')
        writeJson(artifact, null)
        fs.writeFileSync(artifact, `${accepted.map(entry => JSON.stringify({id: entry.key, translation: entry.translation})).join('\n')}\n`)
        // Replay on an identical staged tree at zero cost reproduces the same
        // overlay bytes.
        const replayCalls = []
        const replayed = await runCloudSdkTranslation({
            metaDir: second,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            replayDecisionsPath: artifact,
            client: p3bFakeClient({calls: replayCalls, fail: true}),
        })
        assert.equal(replayCalls.length, 0, 'replay never calls a model')
        assert.equal(replayed.result.mode, 'apply')
        assert.equal(replayed.result.runtime.replay.used, true)
        assert.equal(replayed.pending.complete, true)
        assert.equal(
            fs.readFileSync(overlayPath(second, 'zh-CN'), 'utf8'),
            fs.readFileSync(overlayPath(first, 'zh-CN'), 'utf8'),
            'replay reproduces the recorded overlay bytes',
        )
        // An invalid recorded translation (here: an empty text) is rejected
        // and its key stays pending.
        const invalidArtifact = path.join(first, 'invalid-decisions.jsonl')
        fs.writeFileSync(invalidArtifact, `${JSON.stringify({id: 'transportParameters', translation: ''})}\n`)
        const invalid = await runCloudSdkTranslation({
            metaDir: second,
            locale: 'zh-CN',
            translationScope: 'full',
            mode: 'apply',
            limits: P3B_LIMITS,
            changedKeys: ['transportParameters'],
            replayDecisionsPath: invalidArtifact,
            client: p3bFakeClient({calls: replayCalls, fail: true}),
        })
        assert.equal(invalid.pending.complete, false, 'an invalid replay decision is rejected and stays pending')
        assert.equal(invalid.pending.pending.find(entry => entry.key === 'transportParameters').reason, 'changed', 'the explicitly changed transport key reports pending after the rejected replay')
    } finally {
        fs.rmSync(first, {recursive: true, force: true})
        fs.rmSync(second, {recursive: true, force: true})
    }
})
