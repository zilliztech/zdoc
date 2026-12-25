'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  assertCloudOnlyLane,
  assertTranslationGateReady,
  batchTranslationRequests,
  buildTranslationPendingArtifact,
  createTranslationCache,
  defineTranslationStage,
  evaluateTranslationGate,
  planPendingTranslations,
  readTranslationCacheFile,
  runTranslationStage,
  serializeTranslationCache,
  sha256Hex,
  updateTranslationCache,
  validateTranslationDefault,
} = require('./translation-stage')
const {validateTranslationPendingArtifact} = require('./production-schemas')

function makeClient({translations, usage = null, calls = [], fail = false} = {}) {
  return {
    model: 'translate-model',
    calls,
    async decide({user}) {
      const payload = JSON.parse(user)
      const items = payload.items
      calls.push(items.map(item => item.id))
      if (fail) throw new Error('gateway down')
      const resolved = typeof translations === 'function'
        ? translations(items)
        : translations ?? Object.fromEntries(items.map(item => [item.id, `中文:${item.text}`]))
      const body = {
        translations: items.map(item => ({
          id: item.id,
          translation: typeof resolved[item.id] === 'string' ? resolved[item.id] : `中文:${item.text}`,
        })),
      }
      const content = JSON.stringify(body)
      return usage ? {content, usage} : content
    },
  }
}

const SOURCE = [
  {key: 'summary:/a', text: 'Alpha page summary.'},
  {key: 'summary:/b', text: 'Beta page summary.'},
]

test('URL tokens terminate at full-width sentence punctuation so CJK translations keep their links', () => {
  const source = 'Existing Azure AES Key Vault key URL without a version, for example https://customer-kms.vault.azure.net/keys/cmek-key. Requires encrypt, decrypt and get permissions; RSA and Managed HSM are not supported.'
  // The natural Japanese rendering attaches 。 directly to the URL with no
  // intervening space; the URL token must end there, not swallow the rest of
  // the sentence.
  const translation = 'バージョン指定なしの既存 Azure AES Key Vault キー URL。たとえば https://customer-kms.vault.azure.net/keys/cmek-key。encrypt、decrypt、get の権限が必要です。RSA および Managed HSM はサポートされていません。'
  assert.deepEqual(validateTranslationDefault({sourceText: source, translation}), {ok: true})
  // ASCII URLs followed by a period and prose keep their behavior.
  assert.deepEqual(
    validateTranslationDefault({sourceText: 'see https://example.com/docs. Then go', translation: '参考 https://example.com/docs。その後進む'}),
    {ok: true},
  )
  // A genuinely altered URL is still rejected.
  assert.deepEqual(
    validateTranslationDefault({sourceText: 'see https://example.com/docs. Then go', translation: '参考 https://example.com/other。その後進む'}),
    {ok: false, reason: 'reference-token-mismatch'},
  )
})

test('shared translation stage is explicitly scoped to the four cloud-only lanes', () => {
  for (const lane of ['rest', 'cli', 'terraform', 'cloud-sdk']) {
    assert.equal(assertCloudOnlyLane(lane), lane)
  }
  for (const lane of ['shared-docs', 'python', 'node', 'guides']) {
    assert.throws(() => assertCloudOnlyLane(lane), /TRANSLATION_STAGE_LANE_UNSUPPORTED/)
    assert.throws(() => defineTranslationStage({lane, scope: 'full'}), /TRANSLATION_STAGE_LANE_UNSUPPORTED/)
  }
  assert.equal(defineTranslationStage({lane: 'rest', scope: 'x-i18n', locale: 'ja-JP'}).locale, 'ja-JP')
  assert.throws(
    () => defineTranslationStage({lane: 'rest', scope: 'x-i18n', locale: 'fr-FR'}),
    /TRANSLATION_STAGE_LOCALE_UNSUPPORTED/,
  )
  assert.throws(
    () => planPendingTranslations({sourceEntries: [{key: 'a', text: 'A'}], acceptedProvenance: ['seed']}),
    /TRANSLATION_STAGE_PROVENANCE_INVALID/,
  )
})

test('pending planning detects missing, changed, seed and pending keys with provenance counts', () => {
  const sourceEntries = [
    {key: 'a', text: 'Alpha'},
    {key: 'b', text: 'Beta changed'},
    {key: 'c', text: 'Gamma'},
    {key: 'd', text: 'Delta'},
  ]
  const plan = planPendingTranslations({
    sourceEntries,
    existingTranslations: {
      a: '阿尔法',
      b: '贝塔',
      c: '伽马',
      d: '德尔塔',
    },
    provenanceByKey: {c: 'seed', d: 'pending'},
    changedKeys: ['b'],
    scope: 'summaries',
  })
  assert.equal(plan.complete, false)
  assert.deepEqual(plan.counts, {total: 4, pending: 3, missing: 0, changed: 1, seed: 1, complete: 1})
  assert.deepEqual(plan.pending.map(entry => [entry.key, entry.reason, entry.previousProvenance]), [
    ['b', 'changed', 'reviewed'],
    ['c', 'seed-unreviewed', 'seed'],
    ['d', 'pending-unreviewed', 'pending'],
  ])
  assert.deepEqual(plan.completeKeys, ['a'])
  assert.deepEqual(plan.provenance, {
    accepted: ['reviewed', 'translated'],
    existing: {reviewed: 2, translated: 0, seed: 1, pending: 1},
  })

  const missing = planPendingTranslations({sourceEntries: [{key: 'a', text: 'Alpha'}, {key: 'b', text: 'Beta'}], existingTranslations: {}})
  assert.deepEqual(missing.counts, {total: 2, pending: 2, missing: 2, changed: 0, seed: 0, complete: 0})
  assert.deepEqual(missing.pending.map(entry => entry.reason), ['missing', 'missing'])

  const hashChanged = planPendingTranslations({
    sourceEntries: [{key: 'a', text: 'New source'}],
    existingTranslations: {a: {text: '旧译文', provenance: 'translated', sourceHash: sha256Hex('Old source')}},
  })
  assert.deepEqual(hashChanged.pending.map(entry => [entry.key, entry.reason, entry.previousProvenance]), [['a', 'changed', 'translated']])
  assert.equal(hashChanged.provenance.existing.translated, 1)

  const seedOnly = planPendingTranslations({
    sourceEntries: [{key: 'a', text: 'Alpha'}],
    existingTranslations: {a: '阿尔法'},
    provenanceByKey: {a: 'seed'},
    acceptedProvenance: ['reviewed'],
  })
  assert.equal(seedOnly.pending[0].reason, 'seed-unreviewed')

  const translatedNotAccepted = planPendingTranslations({
    sourceEntries: [{key: 'a', text: 'Alpha'}],
    existingTranslations: {a: {text: '阿尔法', provenance: 'translated', sourceHash: sha256Hex('Alpha')}},
    acceptedProvenance: ['reviewed'],
  })
  assert.equal(translatedNotAccepted.pending[0].reason, 'pending-unreviewed')
})

test('default validator checks structure, placeholders, code tokens and references', () => {
  assert.equal(validateTranslationDefault({sourceText: 'Use `client` with {name} at https://example.com/a.', translation: '使用 `client` 和 {name} 访问 https://example.com/a。'}).ok, true)
  assert.equal(validateTranslationDefault({sourceText: 'Hello {name}', translation: '你好'}).reason, 'placeholder-mismatch')
  assert.equal(validateTranslationDefault({sourceText: 'Run `npm test` now', translation: '现在运行 `npm run`'}).reason, 'code-token-mismatch')
  assert.equal(validateTranslationDefault({sourceText: 'See [docs](https://x.test/a)', translation: '见 [文档](https://x.test/b)'}).reason, 'reference-token-mismatch')
  assert.equal(validateTranslationDefault({sourceText: 'One line', translation: '两行\n文本'}).reason, 'structure-mismatch')
  assert.equal(validateTranslationDefault({sourceText: 'One line', translation: '   '}).reason, 'empty-translation')
  assert.equal(validateTranslationDefault({sourceText: 'Fenced\n```js\nconst x = 1\n```', translation: '代码\n```js\nconst x = 2\n```'}).reason, 'code-token-mismatch')
})

test('double-backtick code spans protect code but leave intervening prose translatable', () => {
  const sourceText = 'Use ``token`` with ``ClientInterceptor`` and `client`.'
  for (const translation of ['使用 ``token`` 和 ``ClientInterceptor`` 以及 `client`。', '`client` で ``token`` と ``ClientInterceptor`` を使う。']) {
    assert.equal(validateTranslationDefault({sourceText, translation}).ok, true)
    for (const changed of ['``tokens``', '`token`', '', '``token`` ``token``']) {
      assert.equal(validateTranslationDefault({sourceText, translation: translation.replace('``token``', changed)}).reason, 'code-token-mismatch')
    }
  }
  assert.equal(validateTranslationDefault({sourceText: 'Use ``a`b``', translation: '使用 ``a`c``'}).reason, 'code-token-mismatch')
})

test('batching and cache helpers are deterministic and canonical', () => {
  const items = [{id: 'a', text: 'A'}, {id: 'b', text: 'B'}, {id: 'c', text: 'C'}]
  const batches = batchTranslationRequests(items, {maxItems: 2, batchBytes: 1024})
  assert.deepEqual(batches.map(batch => batch.keys), [['a', 'b'], ['c']])
  assert.throws(() => batchTranslationRequests([{id: 'a', text: 'x'.repeat(100)}], {batchBytes: 20}), /TRANSLATION_BATCH_ITEM_TOO_LARGE/)

  const cache = createTranslationCache()
  const updated = updateTranslationCache(cache, {
    locale: 'zh-CN',
    translations: [{key: 'b', sourceHash: sha256Hex('B'), text: '乙', provenance: 'translated'}, {key: 'a', sourceHash: sha256Hex('A'), text: '甲'}],
  })
  assert.deepEqual(Object.keys(updated.entries['zh-CN']), ['a', 'b'])
  assert.equal(updated.entries['zh-CN'].a.provenance, 'translated')
  assert.equal(cache.entries['zh-CN'], undefined)
  assert.throws(() => updateTranslationCache(cache, {locale: 'zh-CN', translations: [{key: 'c', sourceHash: sha256Hex('C'), text: '丙', provenance: 'seed'}]}), /TRANSLATION_CACHE_INVALID/)

  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'zdoc-translation-cache-'))
  try {
    const file = path.join(directory, 'cache.json')
    fs.writeFileSync(file, serializeTranslationCache(updated))
    assert.deepEqual(readTranslationCacheFile(file), updated)
  } finally {
    fs.rmSync(directory, {recursive: true, force: true})
  }
})

test('report mode lists exact pending keys, never calls a model or write-back, and gates fail closed', async () => {
  let called = false
  let wrote = false
  const result = await runTranslationStage({
    lane: 'cloud-sdk',
    scope: 'summaries',
    sourceEntries: SOURCE,
    mode: 'report',
    client: {model: 'x', decide() { called = true; throw new Error('must not call') }},
    writeBack: () => { wrote = true },
  })
  assert.equal(called, false)
  assert.equal(wrote, false)
  assert.equal(result.status, 'report')
  assert.equal(result.complete, false)
  assert.equal(result.runtime, null)
  assert.equal(result.counts.calls, 0)
  assert.equal(result.pending.lane, 'cloud-sdk')
  assert.equal(result.pending.locale, 'zh-CN')
  assert.equal(result.pending.complete, false)
  assert.deepEqual(result.pending.counts, {total: 2, pending: 2, missing: 2, changed: 0, seed: 0, complete: 0})
  assert.deepEqual(result.pending.pending.map(entry => entry.key), ['summary:/a', 'summary:/b'])
  assert.deepEqual(result.pending.provenance, {
    accepted: ['reviewed', 'translated'],
    existing: {reviewed: 0, translated: 0, seed: 0, pending: 0},
  })
  validateTranslationPendingArtifact(result.pending)

  assert.deepEqual(evaluateTranslationGate({mode: 'report', pending: result.pending}), {
    ok: true,
    mode: 'report',
    decision: 'report-pending-list',
    complete: false,
    pendingCount: 2,
  })
  assertTranslationGateReady({mode: 'report', pending: result.pending})
  for (const mode of ['stage', 'apply', 'publish']) {
    assert.throws(() => assertTranslationGateReady({mode, pending: result.pending}), /TRANSLATION_INCOMPLETE/)
  }
  assert.equal(evaluateTranslationGate({mode: 'apply', pending: result.pending}).decision, 'fail-closed')
  assert.equal(buildTranslationPendingArtifact({lane: 'cloud-sdk', plan: planPendingTranslations({sourceEntries: SOURCE, scope: 'summaries'})}).locale, 'zh-CN')
  assert.throws(() => buildTranslationPendingArtifact({lane: 'shared-docs', plan: planPendingTranslations({sourceEntries: SOURCE})}), /TRANSLATION_STAGE_LANE_UNSUPPORTED/)
})

test('proposals batch through the shared runtime, cache accepted translations and never write back', async () => {
  const calls = []
  let wrote = false
  const result = await runTranslationStage({
    lane: 'terraform',
    scope: 'full',
    sourceEntries: SOURCE,
    mode: 'proposals',
    limits: {batchSize: 1},
    client: makeClient({calls, usage: {input_tokens: 1000, output_tokens: 500}}),
    writeBack: () => { wrote = true },
  })
  assert.equal(wrote, false)
  assert.equal(calls.length, 2)
  assert.equal(result.status, 'proposals')
  assert.equal(result.runtime.mode, 'proposals')
  assert.equal(result.counts.calls, 2)
  assert.equal(result.counts.accepted, 2)
  assert.equal(result.counts.proposals, 2)
  assert.equal(result.complete, false)
  assert.equal(result.pending.pending.length, 2)
  assert.equal(result.cache.entries['zh-CN']['summary:/a'].provenance, 'translated')
  assert.equal(result.cache.entries['zh-CN']['summary:/a'].sourceHash, sha256Hex(SOURCE[0].text))
  assert.deepEqual(result.proposals.map(entry => [entry.key, entry.translation, entry.provenance]), [
    ['summary:/a', '中文:Alpha page summary.', 'translated'],
    ['summary:/b', '中文:Beta page summary.', 'translated'],
  ])
  validateTranslationPendingArtifact(result.pending)
})

test('apply mode validates, writes back provenance, recomputes pending and reuses cache with zero calls', async () => {
  const calls = []
  let applied = {}
  const writeCalls = []
  const first = await runTranslationStage({
    lane: 'rest',
    scope: 'x-i18n',
    sourceEntries: SOURCE,
    mode: 'apply',
    client: makeClient({calls}),
    writeBack: ({accepted}) => {
      writeCalls.push(accepted.map(entry => entry.key))
      for (const entry of accepted) {
        applied[entry.key] = {text: entry.translation, provenance: entry.provenance, sourceHash: entry.sourceHash}
      }
    },
  })
  assert.equal(calls.length, 1)
  assert.equal(writeCalls.length, 1)
  assert.equal(first.status, 'apply')
  assert.equal(first.complete, true)
  assert.equal(first.pending.complete, true)
  assert.equal(first.pending.counts.pending, 0)
  assert.equal(first.pending.counts.complete, 2)
  assert.deepEqual(first.pending.provenance.existing, {reviewed: 0, translated: 2, seed: 0, pending: 0})
  assert.deepEqual(first.applied.map(entry => [entry.key, entry.provenance, entry.source]), [
    ['summary:/a', 'translated', 'model'],
    ['summary:/b', 'translated', 'model'],
  ])
  assertTranslationGateReady({mode: 'publish', pending: first.pending})

  let secondWrite = {}
  let secondCalled = false
  const second = await runTranslationStage({
    lane: 'rest',
    scope: 'x-i18n',
    sourceEntries: SOURCE,
    mode: 'apply',
    cache: first.cache,
    client: {model: 'x', decide() { secondCalled = true; throw new Error('cache should satisfy') }},
    writeBack: ({accepted}) => {
      for (const entry of accepted) {
        secondWrite[entry.key] = {text: entry.translation, provenance: entry.provenance, sourceHash: entry.sourceHash}
      }
    },
  })
  assert.equal(secondCalled, false)
  assert.equal(second.runtime, null)
  assert.equal(second.counts.cached, 2)
  assert.equal(second.counts.calls, 0)
  assert.equal(second.complete, true)
  assert.deepEqual(second.applied.map(entry => [entry.key, entry.source, entry.provenance]), [
    ['summary:/a', 'cache', 'translated'],
    ['summary:/b', 'cache', 'translated'],
  ])
  assert.equal(secondWrite['summary:/a'].text, '中文:Alpha page summary.')
})

test('cache entries failing validation are ignored and retranslated', async () => {
  const cache = createTranslationCache()
  const staleInvalid = updateTranslationCache(cache, {
    locale: 'zh-CN',
    translations: [{key: 'summary:/a', sourceHash: sha256Hex('Hello {name}'), text: '你好', provenance: 'translated'}],
  })
  const calls = []
  const result = await runTranslationStage({
    lane: 'cli',
    scope: 'x-i18n',
    sourceEntries: [{key: 'summary:/a', text: 'Hello {name}'}],
    mode: 'apply',
    cache: staleInvalid,
    client: makeClient({
      calls,
      translations: { 'summary:/a': '你好 {name}' },
    }),
    writeBack: () => {},
  })
  assert.equal(calls.length, 1)
  assert.equal(result.counts.cached, 0)
  assert.equal(result.applied[0].translation, '你好 {name}')
  assert.equal(result.complete, true)
})

test('apply mode missing key degrades in report-safe way and validation failures never write back', async () => {
  let wrote = false
  const degraded = await runTranslationStage({
    lane: 'cloud-sdk',
    scope: 'summaries',
    sourceEntries: SOURCE,
    mode: 'apply',
    env: {},
    writeBack: () => { wrote = true },
  })
  assert.equal(wrote, false)
  assert.equal(degraded.status, 'degraded')
  assert.equal(degraded.reason, 'missing-provider-key')
  assert.equal(degraded.counts.calls, 0)
  assert.equal(degraded.complete, false)
  assert.deepEqual(degraded.unresolved.map(entry => [entry.key, entry.reason]), [
    ['summary:/a', 'missing-provider-key'],
    ['summary:/b', 'missing-provider-key'],
  ])
  assert.throws(() => assertTranslationGateReady({mode: 'apply', pending: degraded.pending}), /TRANSLATION_INCOMPLETE/)

  await assert.rejects(
    () => runTranslationStage({
      lane: 'cloud-sdk',
      scope: 'summaries',
      sourceEntries: SOURCE,
      mode: 'proposals',
      missingKey: 'fail',
      env: {},
    }),
    /AGENT_PROVIDER_KEY_MISSING/,
  )

  let invalidWrite = false
  const invalid = await runTranslationStage({
    lane: 'terraform',
    scope: 'full',
    sourceEntries: [{key: 'summary:/a', text: 'Hello {name}'}],
    mode: 'apply',
    client: makeClient({translations: {'summary:/a': '你好'}}),
    writeBack: () => { invalidWrite = true },
  })
  assert.equal(invalidWrite, false)
  assert.equal(invalid.accepted.length, 0)
  assert.equal(invalid.complete, false)
  assert.equal(invalid.status, 'degraded')
  assert.deepEqual(invalid.unresolved.map(entry => [entry.key, entry.reason]), [['summary:/a', 'validation-failed']])
})

test('custom collect, prompt, parser and validator hooks are supported', async () => {
  const calls = []
  const stage = defineTranslationStage({
    lane: 'terraform',
    scope: 'full',
    collect: async () => ({
      sourceEntries: [{key: '/terraform', text: 'Provider overview.'}],
      existingTranslations: {},
    }),
    buildPrompt: ({batch}) => ({system: 'custom-system', user: JSON.stringify({custom: batch.map(item => item.id)})}),
    parseResponse: content => ({decisions: [{id: '/terraform', translation: JSON.parse(content).value}]}),
    validateTranslation: ({key, translation}) => key === '/terraform' && translation === '提供程序概览。' ? {ok: true} : {ok: false, reason: 'custom-rejected'},
  })
  const result = await runTranslationStage({
    stage,
    mode: 'apply',
    limits: {batchSize: 5},
    client: {
      model: 'custom-model',
      async decide({user}) {
        calls.push(user)
        return JSON.stringify({value: '提供程序概览。'})
      },
    },
    writeBack: () => {},
  })
  assert.equal(calls.length, 1)
  assert.equal(result.applied.length, 1)
  assert.equal(result.applied[0].key, '/terraform')
  assert.equal(result.complete, true)

  const rejected = await runTranslationStage({
    stage: defineTranslationStage({
      lane: 'terraform',
      scope: 'full',
      sourceEntries: [{key: '/terraform', text: 'Provider overview.'}],
      parseResponse: () => [{id: '/terraform', translation: 'wrong'}],
      validateTranslation: () => false,
    }),
    mode: 'proposals',
    client: {model: 'x', decide: async () => 'ignored'},
    writeBack: () => {},
  })
  assert.equal(rejected.accepted.length, 0)
  assert.equal(rejected.unresolved[0].reason, 'validation-failed')
})

test('shared translation stage accepts ja-JP as a second supported locale with the same fake-client contract', async () => {
  const sourceEntries = [{key: 'summary:/cloud-sdk', text: 'Alpha page summary.'}]
  const report = await runTranslationStage({
    lane: 'cloud-sdk',
    scope: 'full',
    locale: 'ja-JP',
    mode: 'report',
    sourceEntries,
    existingTranslations: {},
  })
  assert.equal(report.locale, 'ja-JP')
  assert.equal(report.pending.locale, 'ja-JP')
  assert.equal(report.pending.complete, false)
  validateTranslationPendingArtifact(report.pending)
  const calls = []
  let written = null
  const applied = await runTranslationStage({
    lane: 'cloud-sdk',
    scope: 'full',
    locale: 'ja-JP',
    mode: 'apply',
    sourceEntries,
    existingTranslations: {},
    client: makeClient({calls, translations: {['summary:/cloud-sdk']: '日本語の概要'}}),
    writeBack: ({accepted}) => {
      written = Object.fromEntries(accepted.map(entry => [entry.key, entry.translation]))
      return {appliedKeys: accepted.map(entry => entry.key)}
    },
  })
  assert.equal(calls.length, 1)
  assert.equal(applied.locale, 'ja-JP')
  assert.equal(applied.complete, true)
  assert.equal(applied.pending.complete, true)
  assert.equal(applied.pending.locale, 'ja-JP')
  validateTranslationPendingArtifact(applied.pending)
  assert.deepEqual(written, {['summary:/cloud-sdk']: '日本語の概要'})
})
