const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const {translateChangeSet, translationPrompt, missingLanguage} = require('./translate-additions')
const {proseNodes} = require('../../packages/docs-tooling/src/reference/rest/upstreamDiff/mirror')

const CHANGE_SET = {
    schemaVersion: '1.0',
    source: 'zilliz-cloud-control-plane',
    diffDigest: 'sha256:' + 'a'.repeat(64),
    entries: [
        // carries upstream zh already: zh must be preserved; ja is filled in
        // the same shared-stage batch.
        {diffEntryId: 'upstream-modified|post /v2/x|01-a.json|requestBody|||data|schema|mirror', kind: 'mirror',
            targetFragment: '01-a.json', opPath: '/paths/~1v2~1x/post/requestBody/content/application~1json/schema/properties/data',
            value: {type: 'object', properties: {jobId: {type: 'string', description: 'ID of the job.',
                'x-i18n': {'zh-CN': {description: '任务 ID'}}}}}, requiredMembership: null, evidence: 'e', override: false},
        // carries nothing: zh and ja both go through the shared translation
        // stage in the same refresh/PR.
        {diffEntryId: 'upstream-added-field|post /v2/x|01-a.json|response||200|result|field-uncovered|', kind: 'addition',
            targetFragment: '01-a.json', opPath: '/paths/~1v2~1x/post/responses/200/content/application~1json/schema/properties',
            value: {result: {type: 'string', description: 'The result.'}}},
        {diffEntryId: 'upstream-modified|post /v2/x|01-a.json|operation||||deprecated|', kind: 'constraint',
            targetFragment: '01-a.json', opPath: '/paths/~1v2~1x/post/deprecated', value: true, evidence: 'e', override: false},
    ],
}

function fakeTranslateClient({calls = [], translations = text => `译文:${text}`, fail = false, failJapanese = false} = {}) {
    return {
        model: 'test-model',
        async decide({system, user}) {
            const parsed = JSON.parse(user)
            const items = parsed.items || []
            calls.push({system, items})
            if (fail || (failJapanese && system.includes('Japanese'))) throw new Error('gateway down')
            return JSON.stringify({
                translations: items.map(item => ({
                    id: item.id,
                    translation: typeof translations === 'function' ? translations(item.text, item, system) : (translations[item.id] ?? `译文:${item.text}`),
                })),
            })
        },
    }
}

const localeOf = system => (system.includes('Japanese') ? 'ja-JP' : 'zh-CN')

test('control-plane apply completes zh-CN and ja-JP in the same shared-stage batch and preserves reviewed zh values', async () => {
    const calls = []
    const client = fakeTranslateClient({
        calls,
        translations: (text, item, system) => `${localeOf(system) === 'ja-JP' ? '日本語:' : '中文:'}${text}`,
    })
    const {changeSet, report, complete} = await translateChangeSet({
        changeSet: structuredClone(CHANGE_SET),
        mode: 'apply',
        client,
    })
    assert.equal(complete, true)
    assert.equal(report.complete, true)
    assert.equal(report.completeJa, true)
    assert.equal(report.pending.complete, true)
    const mirror = changeSet.entries[0]
    assert.equal(mirror.value.properties.jobId['x-i18n']['zh-CN'].description, '任务 ID')
    assert.equal(mirror.value.properties.jobId['x-i18n']['ja-JP'].description, '日本語:ID of the job.')
    const addition = changeSet.entries[1]
    assert.equal(addition.value.result['x-i18n']['zh-CN'].description, '中文:The result.')
    assert.equal(addition.value.result['x-i18n']['ja-JP'].description, '日本語:The result.')
    assert.equal(changeSet.entries.length, 3)
    const zhCalls = calls.filter(call => localeOf(call.system) === 'zh-CN')
    const jaCalls = calls.filter(call => localeOf(call.system) === 'ja-JP')
    assert.equal(zhCalls.length, 1, 'only the missing zh-CN key is sent to the shared zh stage')
    assert.equal(zhCalls[0].items.length, 1)
    assert.equal(zhCalls[0].items[0].text, 'The result.')
    assert.equal(jaCalls.length, 1, 'ja is translated on the shared stage in the same batch')
    assert.equal(jaCalls[0].items.length, 2, 'both ja-pending keys (mirror ja + addition) ride one batch')
    assert.deepEqual(jaCalls[0].items.map(item => item.text), ['ID of the job.', 'The result.'])
})

test('control-plane report lists exact per-locale pending keys without calling a model or writing', async () => {
    const before = structuredClone(CHANGE_SET)
    let called = 0
    const {changeSet, report, pending} = await translateChangeSet({
        changeSet: structuredClone(CHANGE_SET),
        mode: 'report',
        client: {model: 'x', async decide() { called += 1; throw new Error('must not call report mode') }},
    })
    assert.equal(called, 0)
    assert.deepEqual(changeSet, before)
    assert.equal(report.complete, false)
    assert.equal(pending.lane, 'rest')
    assert.equal(pending.locale, 'zh-CN')
    assert.deepEqual(pending.pending.map(entry => entry.key), ['upstream-added-field|post /v2/x|01-a.json|response||200|result|field-uncovered|#0'])
    assert.equal(report.pendingJaArtifact.lane, 'rest')
    assert.equal(report.pendingJaArtifact.locale, 'ja-JP')
    assert.deepEqual(report.pendingJa, [
        'upstream-added-field|post /v2/x|01-a.json|response||200|result|field-uncovered|#0',
        'upstream-modified|post /v2/x|01-a.json|requestBody|||data|schema|mirror#0',
    ])
})

test('control-plane publish verifies zh and ja completeness fail-closed without model calls', async () => {
    let called = 0
    const client = {model: 'x', async decide() { called += 1; throw new Error('must not call publish mode') }}
    await assert.rejects(
        () => translateChangeSet({changeSet: structuredClone(CHANGE_SET), mode: 'publish', client}),
        error => {
            assert.match(error.message, /TRANSLATION_INCOMPLETE/)
            assert.equal(error.pending.lane, 'rest')
            assert.equal(error.pending.locale, 'zh-CN')
            return true
        },
    )
    assert.equal(called, 0)
    // zh complete but ja pending: the per-locale ja gate fails closed too.
    const zhOnly = structuredClone(CHANGE_SET)
    zhOnly.entries[1].value.result['x-i18n'] = {'zh-CN': {description: '结果。'}}
    await assert.rejects(
        () => translateChangeSet({changeSet: zhOnly, mode: 'publish', client}),
        error => {
            assert.match(error.message, /TRANSLATION_INCOMPLETE/)
            assert.equal(error.pending.locale, 'ja-JP')
            return true
        },
    )
    // Both locales complete: publish passes with zero model calls.
    const completeSet = structuredClone(CHANGE_SET)
    completeSet.entries[0].value.properties.jobId['x-i18n']['ja-JP'] = {description: 'ジョブ ID'}
    completeSet.entries[1].value.result['x-i18n'] = {'zh-CN': {description: '结果。'}, 'ja-JP': {description: '結果。'}}
    const {report, complete} = await translateChangeSet({changeSet: completeSet, mode: 'publish', client})
    assert.equal(complete, true)
    assert.equal(report.mode, 'publish')
    assert.equal(report.translatedEntries, 0)
    assert.equal(called, 0)
})

test('control-plane apply fails closed when the zh stage leaves zh pending', async () => {
    await assert.rejects(
        () => translateChangeSet({
            changeSet: structuredClone(CHANGE_SET),
            mode: 'apply',
            client: fakeTranslateClient({fail: true}),
        }),
        /TRANSLATION_INCOMPLETE/,
    )
    await assert.rejects(
        () => translateChangeSet({
            changeSet: structuredClone(CHANGE_SET),
            mode: 'apply',
            baseUrl: 'https://gateway.invalid',
            apiKeyEnv: 'TRANSLATE_TEST_KEY_ABSENT',
            model: 'm',
            fetchImpl: async () => { throw new Error('must not call') },
        }),
        /REST_UPSTREAM_TRANSLATE_API_KEY_MISSING/,
    )
})

test('a ja-JP degrade never blocks the zh landing: entries land and the ja pending is reported per locale', async () => {
    const calls = []
    const {changeSet, report, complete} = await translateChangeSet({
        changeSet: structuredClone(CHANGE_SET),
        mode: 'apply',
        client: fakeTranslateClient({calls, failJapanese: true}),
    })
    assert.equal(complete, true, 'the zh gate passes')
    assert.equal(report.complete, true)
    assert.equal(report.completeJa, false)
    assert.equal(report.pendingJaArtifact.locale, 'ja-JP')
    assert.equal(report.pendingJa.length, 2)
    // zh landed for both entries; ja stays missing on the addition.
    assert.equal(changeSet.entries.length, 3)
    assert.equal(changeSet.entries[1].value.result['x-i18n']['zh-CN'].description, '译文:The result.')
    assert.equal(changeSet.entries[1].value.result['x-i18n']['ja-JP'], undefined)
})

test('control-plane changed zh keys are re-translated through the shared stage', async () => {
    const calls = []
    const changeSet = structuredClone(CHANGE_SET)
    const {changeSet: translated} = await translateChangeSet({
        changeSet,
        mode: 'apply',
        changedKeys: ['upstream-modified|post /v2/x|01-a.json|requestBody|||data|schema|mirror#0'],
        client: fakeTranslateClient({calls, translations: text => `新译:${text}`}),
    })
    assert.equal(translated.entries[0].value.properties.jobId['x-i18n']['zh-CN'].description, '新译:ID of the job.')
    assert.equal(calls[0].items.some(item => item.text === 'ID of the job.'), true)
})

test('the milvus data plane runs the shared zh/ja stage (legacy path retired)', async () => {
    const calls = []
    const client = fakeTranslateClient({
        calls,
        translations: (text, item, system) => `${localeOf(system) === 'ja-JP' ? '結果:' : '结果:'}${text}`,
    })
    const changeSet = {...structuredClone(CHANGE_SET), source: 'milvus-data-plane'}
    const {changeSet: translated, report} = await translateChangeSet({
        changeSet,
        mode: 'apply',
        client,
    })
    assert.equal(report.mode, 'apply')
    assert.equal(report.skipped, undefined)
    assert.equal(report.complete, true)
    assert.equal(report.completeJa, true)
    // upstream-provided zh on the mirror is preserved verbatim.
    assert.equal(translated.entries[0].value.properties.jobId['x-i18n']['zh-CN'].description, '任务 ID')
    assert.equal(translated.entries[0].value.properties.jobId['x-i18n']['ja-JP'].description, '結果:ID of the job.')
    assert.deepEqual(translated.entries[1].value.result['x-i18n'], {
        'zh-CN': {description: '结果:The result.'},
        'ja-JP': {description: '結果:The result.'},
    })
    assert.equal(calls.length, 2, 'one zh batch and one ja batch on the shared stage')
})

test('the data plane fails closed while zh-CN is pending and no legacy fetch path remains', async () => {
    await assert.rejects(
        () => translateChangeSet({
            changeSet: {...structuredClone(CHANGE_SET), source: 'milvus-data-plane'},
            mode: 'apply',
            client: fakeTranslateClient({fail: true}),
        }),
        /TRANSLATION_INCOMPLETE/,
    )
    // No legacy direct-gateway path: without an injected client or replay the
    // write modes still go through the shared provider wiring.
    await assert.rejects(
        () => translateChangeSet({
            changeSet: {...structuredClone(CHANGE_SET), source: 'milvus-data-plane'},
            mode: 'apply',
            baseUrl: 'https://gateway.invalid',
            apiKeyEnv: 'TRANSLATE_TEST_KEY_ABSENT',
            model: 'm',
            fetchImpl: async () => { throw new Error('legacy fetch path must be retired') },
        }),
        /REST_UPSTREAM_TRANSLATE_API_KEY_MISSING/,
    )
})

test('data-plane report lists per-locale pending without model calls', async () => {
    let called = 0
    const {report, pending} = await translateChangeSet({
        changeSet: {...structuredClone(CHANGE_SET), source: 'milvus-data-plane'},
        mode: 'report',
        client: {model: 'x', async decide() { called += 1; throw new Error('must not call report mode') }},
    })
    assert.equal(called, 0)
    assert.equal(pending.locale, 'zh-CN')
    assert.equal(report.pendingJaArtifact.locale, 'ja-JP')
    assert.equal(report.complete, false)
})

test('missing api key fails closed before any model call on the control-plane apply path', async () => {
    let called = 0
    await assert.rejects(
        translateChangeSet({
            changeSet: structuredClone(CHANGE_SET), baseUrl: 'https://gateway.invalid',
            apiKeyEnv: 'TRANSLATE_TEST_KEY_ABSENT', model: 'm', fetchImpl: async () => { called += 1 },
        }),
        /REST_UPSTREAM_TRANSLATE_API_KEY_MISSING/,
    )
    assert.equal(called, 0)
})

test('the prompt pins the locale-specific output contract and keep-rules', () => {
    const prompt = translationPrompt()
    assert.match(prompt, /into Simplified Chinese \(zh\)/)
    assert.match(prompt, /"translations":\[\{"id":"<id copied verbatim>","translation":"<localized text>"\}\]/)
    assert.match(prompt, /Keep markdown links/)
    assert.match(prompt, /Never leave an empty string/)
})

test('missingLanguage and proseNodes agree on the ladder problem', () => {
    const node = {description: 'x', 'x-i18n': {'zh-CN': {description: '中'}, 'ja-JP': {description: '日'}}}
    assert.equal(missingLanguage(node, 'zh-CN'), false)
    assert.equal(missingLanguage(node, 'ja-JP'), false)
    assert.deepEqual(proseNodes(node), [node])
})

test('the CLI fails with usage, not a TypeError, when flags are missing', () => {
    const {spawnSync} = require('node:child_process')
    const repositoryRoot = path.resolve(__dirname, '../..')
    const run = spawnSync(process.execPath, [path.join(repositoryRoot, 'scripts/rest-upstream/translate-additions.js')], {encoding: 'utf8'})
    assert.equal(run.status, 1)
    assert.match(run.stderr, /Usage: node scripts\/rest-upstream\/translate-additions\.js/u)
    assert.doesNotMatch(run.stderr, /is not a function/u)
})
