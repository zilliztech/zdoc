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
        // carries upstream zh already: zh must be preserved; ja is still filled
        {diffEntryId: 'upstream-modified|post /v2/x|01-a.json|requestBody|||data|schema|mirror', kind: 'mirror',
            targetFragment: '01-a.json', opPath: '/paths/~1v2~1x/post/requestBody/content/application~1json/schema/properties/data',
            value: {type: 'object', properties: {jobId: {type: 'string', description: 'ID of the job.',
                'x-i18n': {'zh-CN': {description: '任务 ID'}}}}}, requiredMembership: null, evidence: 'e', override: false},
        // carries nothing: zh goes through the shared translation stage, ja through the independent fill
        {diffEntryId: 'upstream-added-field|post /v2/x|01-a.json|response||200|result|field-uncovered|', kind: 'addition',
            targetFragment: '01-a.json', opPath: '/paths/~1v2~1x/post/responses/200/content/application~1json/schema/properties',
            value: {result: {type: 'string', description: 'The result.'}}},
        {diffEntryId: 'upstream-modified|post /v2/x|01-a.json|operation||||deprecated|', kind: 'constraint',
            targetFragment: '01-a.json', opPath: '/paths/~1v2~1x/post/deprecated', value: true, evidence: 'e', override: false},
    ],
}

function fakeTranslateClient({calls = [], translations = text => `译文:${text}`, fail = false} = {}) {
    return {
        model: 'test-model',
        async decide({system, user}) {
            const parsed = JSON.parse(user)
            const items = parsed.items || []
            calls.push({system, items})
            if (fail) throw new Error('gateway down')
            return JSON.stringify({
                translations: items.map(item => ({
                    id: item.id,
                    translation: typeof translations === 'function' ? translations(item.text, item, system) : (translations[item.id] ?? `译文:${item.text}`),
                })),
            })
        },
    }
}

test('control-plane apply translates missing zh-CN via the shared stage and preserves reviewed zh values', async () => {
    const calls = []
    const client = fakeTranslateClient({
        calls,
        translations: (text, item, system) => `${system.includes('into Japanese') ? '日本語:' : '中文:'}${text}`,
    })
    const {changeSet, report, complete} = await translateChangeSet({
        changeSet: structuredClone(CHANGE_SET),
        mode: 'apply',
        client,
    })
    assert.equal(complete, true)
    assert.equal(report.complete, true)
    assert.equal(report.pending.complete, true)
    const mirror = changeSet.entries[0]
    assert.equal(mirror.value.properties.jobId['x-i18n']['zh-CN'].description, '任务 ID')
    assert.equal(mirror.value.properties.jobId['x-i18n']['ja-JP'].description, '日本語:ID of the job.')
    const addition = changeSet.entries[1]
    assert.equal(addition.value.result['x-i18n']['zh-CN'].description, '中文:The result.')
    assert.equal(addition.value.result['x-i18n']['ja-JP'].description, '日本語:The result.')
    assert.equal(changeSet.entries.length, 3)
    const zhCalls = calls.filter(call => !call.system.includes('into Japanese'))
    const jaCalls = calls.filter(call => call.system.includes('into Japanese'))
    assert.equal(zhCalls.length, 1, 'only the missing zh-CN key is sent to the shared zh stage')
    assert.equal(zhCalls[0].items.length, 1)
    assert.equal(zhCalls[0].items[0].text, 'The result.')
    assert.equal(jaCalls.length, 1, 'ja is translated independently')
})

test('control-plane report lists exact zh-CN pending keys without calling a model or writing', async () => {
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
    assert.equal(report.complete, false)
})

test('control-plane publish verifies zh completeness fail-closed without model calls', async () => {
    let called = 0
    const client = {model: 'x', async decide() { called += 1; throw new Error('must not call publish mode') }}
    await assert.rejects(
        () => translateChangeSet({changeSet: structuredClone(CHANGE_SET), mode: 'publish', client}),
        error => {
            assert.match(error.message, /TRANSLATION_INCOMPLETE/)
            assert.equal(error.pending.lane, 'rest')
            return true
        },
    )
    assert.equal(called, 0)
    const completeSet = structuredClone(CHANGE_SET)
    completeSet.entries[1].value.result['x-i18n'] = {'zh-CN': {description: '结果。'}}
    const {report, complete} = await translateChangeSet({changeSet: completeSet, mode: 'publish', client})
    assert.equal(complete, true)
    assert.equal(report.mode, 'publish')
    assert.equal(report.translatedEntries, 0)
    assert.equal(called, 0)
})

test('control-plane apply fails closed when model output leaves zh pending or the key is missing', async () => {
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

test('data-plane keeps the unchanged legacy translation path', async () => {
    process.env.TRANSLATE_TEST_KEY = 'key'
    const byCall = [
        {translations: [{i: 0, zh: '任务 ID（新）', ja: 'ジョブ ID'}]},
        {translations: [{i: 0, zh: '结果。', ja: '結果。'}]},
    ]
    let index = 0
    const bodies = []
    const fetchImpl = async (url, options) => {
        bodies.push({url, body: JSON.parse(options.body)})
        const payload = byCall[index]
        index += 1
        if (payload instanceof Error) return {ok: false, status: 500, text: async () => payload.message}
        return {ok: true, status: 200, text: async () => '', json: async () => ({choices: [{message: {content: JSON.stringify(payload)}}]})}
    }
    const changeSet = {...structuredClone(CHANGE_SET), source: 'milvus-data-plane'}
    const {changeSet: translated, report} = await translateChangeSet({
        changeSet,
        baseUrl: 'https://gateway.invalid',
        apiKeyEnv: 'TRANSLATE_TEST_KEY',
        model: 'm',
        fetchImpl,
    })
    assert.equal(report.mode, 'legacy')
    assert.equal(report.translatedEntries, 2)
    assert.equal(report.translatedNodes, 2)
    // legacy keeps upstream zh verbatim? It translates when missing; mirror has upstream zh so only ja filled; addition both.
    assert.equal(translated.entries[0].value.properties.jobId['x-i18n']['zh-CN'].description, '任务 ID')
    assert.equal(translated.entries[0].value.properties.jobId['x-i18n']['ja-JP'].description, 'ジョブ ID')
    assert.deepEqual(translated.entries[1].value.result['x-i18n'], {'zh-CN': {description: '结果。'}, 'ja-JP': {description: '結果。'}})
    assert.equal(bodies.length, 2)
    assert.ok(bodies.every(call => call.url === 'https://gateway.invalid/v1/chat/completions'))
})

test('data-plane legacy still drops an entry whose translation cannot be completed', async () => {
    process.env.TRANSLATE_TEST_KEY = 'key'
    let calls = 0
    const fetchImpl = async () => {
        calls += 1
        return {ok: false, status: 500, text: async () => 'gateway down'}
    }
    await assert.rejects(
        () => translateChangeSet({
            changeSet: {...structuredClone(CHANGE_SET), source: 'milvus-data-plane'},
            baseUrl: 'https://gateway.invalid', apiKeyEnv: 'TRANSLATE_TEST_KEY', model: 'm', retries: 4, fetchImpl,
        }),
        /REST_UPSTREAM_TRANSLATE_ALL_DEGRADED/,
    )
    assert.ok(calls > 0)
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

test('the prompt pins the output contract and keep-rules', () => {
    const prompt = translationPrompt()
    assert.match(prompt, /"translations":\[\{"i":<index>,"zh":"\.\.\.","ja":"\.\.\."\}\]/)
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
