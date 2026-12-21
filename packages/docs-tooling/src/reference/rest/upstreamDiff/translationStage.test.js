'use strict'

// Integration of the REST control-plane translation gate with the shared
// zh-CN translation stage (US-08C / PR-8b). Hermetic: injected fake client,
// zero network and zero paid calls.

const assert = require('node:assert/strict')
const path = require('node:path')
const test = require('node:test')

const SCRIPT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', 'scripts', 'rest-upstream', 'translate-additions')
const {translateChangeSet, collectRestTranslationState} = require(SCRIPT)

function changeSet() {
  return {
    schemaVersion: '1.0',
    source: 'zilliz-cloud-control-plane',
    diffDigest: 'sha256:' + 'a'.repeat(64),
    entries: [{
      diffEntryId: 'upstream-added-field|post /v2/x|01-a.json|response||200|result|field-uncovered|',
      kind: 'addition',
      targetFragment: '01-a.json',
      opPath: '/paths/~1v2~1x/post/responses/200/content/application~1json/schema/properties',
      value: {result: {type: 'string', description: 'The result.'}},
    }],
  }
}

function fakeClient(calls = [], fail = false) {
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
          translation: system.includes('into Japanese') ? `日本語:${item.text}` : `中文:${item.text}`,
        })),
      })
    },
  }
}

test('control-plane report lists pending zh-CN keys without writing or model calls', async () => {
  const original = changeSet()
  const {changeSet: result, pending} = await translateChangeSet({
    changeSet: structuredClone(original),
    mode: 'report',
    client: {model: 'x', async decide() { throw new Error('must not call') }},
  })
  assert.deepEqual(result, original)
  assert.equal(pending.lane, 'rest')
  assert.equal(pending.complete, false)
  assert.equal(pending.pending.length, 1)
  assert.equal(pending.pending[0].reason, 'missing')
})

test('control-plane apply completes zh-CN in the same batch and fail-closes when pending remains', async () => {
  const calls = []
  const {changeSet: translated, report} = await translateChangeSet({
    changeSet: changeSet(),
    mode: 'apply',
    client: fakeClient(calls),
  })
  assert.equal(report.complete, true)
  assert.equal(translated.entries[0].value.result['x-i18n']['zh-CN'].description, '中文:The result.')
  assert.equal(translated.entries[0].value.result['x-i18n']['ja-JP'].description, '日本語:The result.')
  assert.equal(calls.filter(call => !call.system.includes('into Japanese')).length, 1)
  await assert.rejects(
    () => translateChangeSet({changeSet: changeSet(), mode: 'apply', client: fakeClient([], true)}),
    /TRANSLATION_INCOMPLETE/,
  )
})

test('collectRestTranslationState preserves upstream reviewed zh-CN and marks missing keys', () => {
  const document = changeSet()
  document.entries[0].value.result['x-i18n'] = {'zh-CN': {description: '结果。'}}
  const state = collectRestTranslationState(document)
  assert.equal(state.sourceEntries.length, 1)
  assert.equal(state.existingTranslations[state.sourceEntries[0].key], '结果。')
  assert.equal(state.provenanceByKey[state.sourceEntries[0].key], 'reviewed')
})
