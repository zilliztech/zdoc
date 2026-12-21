'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {
  normalizeLaneTranslationMode,
  runLaneTranslation,
} = require('./lane-translation')

const SOURCE = [
  {key: 'a', text: 'Alpha'},
  {key: 'b', text: 'Beta'},
]

function fakeClient({calls = [], fail = false} = {}) {
  return {
    model: 'translate-test',
    async decide({user}) {
      const items = JSON.parse(user).items || []
      calls.push(items.map(item => item.id))
      if (fail) throw new Error('gateway down')
      return JSON.stringify({translations: items.map(item => ({id: item.id, translation: `中文:${item.text}`}))})
    },
  }
}

test('normalizeLaneTranslationMode accepts report/stage/apply/publish and aliases', () => {
  assert.equal(normalizeLaneTranslationMode('report'), 'report')
  assert.equal(normalizeLaneTranslationMode('proposals'), 'stage')
  assert.equal(normalizeLaneTranslationMode('apply'), 'apply')
  assert.equal(normalizeLaneTranslationMode('publish'), 'publish')
  assert.throws(() => normalizeLaneTranslationMode('wat'), /TRANSLATION_LANE_MODE_INVALID/)
})

test('report lists pending without calling a model or writeBack', async () => {
  let called = 0
  let wrote = 0
  const result = await runLaneTranslation({
    lane: 'cli',
    scope: 'x-i18n',
    mode: 'report',
    sourceEntries: SOURCE,
    client: {model: 'x', async decide() { called += 1 }},
    writeBack: () => { wrote += 1 },
  })
  assert.equal(called, 0)
  assert.equal(wrote, 0)
  assert.equal(result.complete, false)
  assert.equal(result.gate.ok, true)
  assert.deepEqual(result.pending.pending.map(entry => entry.key), ['a', 'b'])
})

test('stage/apply write accepted translations back and fail closed while any key is pending', async () => {
  const calls = []
  const applied = []
  const result = await runLaneTranslation({
    lane: 'terraform',
    scope: 'full',
    mode: 'apply',
    sourceEntries: SOURCE,
    client: fakeClient({calls}),
    writeBack: ({accepted}) => {
      for (const entry of accepted) applied.push([entry.key, entry.translation, entry.provenance])
    },
  })
  assert.equal(result.complete, true)
  assert.equal(calls.length, 1)
  assert.deepEqual(applied.map(entry => entry[0]), ['a', 'b'])
  assert.equal(result.pending.complete, true)

  await assert.rejects(
    () => runLaneTranslation({
      lane: 'rest',
      scope: 'x-i18n',
      mode: 'stage',
      sourceEntries: SOURCE,
      client: fakeClient({fail: true}),
      writeBack: () => { throw new Error('must not write failed validation') },
    }),
    error => {
      assert.match(error.message, /TRANSLATION_INCOMPLETE/)
      assert.equal(error.pending.lane, 'rest')
      assert.equal(error.mode, 'stage')
      return true
    },
  )
})

test('publish verifies completeness only and fails closed while pending', async () => {
  let called = 0
  const client = {model: 'x', async decide() { called += 1; throw new Error('must not call publish') }}
  await assert.rejects(
    () => runLaneTranslation({lane: 'cli', scope: 'x-i18n', mode: 'publish', sourceEntries: SOURCE, client}),
    /TRANSLATION_INCOMPLETE/,
  )
  const passes = await runLaneTranslation({
    lane: 'cli',
    scope: 'x-i18n',
    mode: 'publish',
    sourceEntries: SOURCE,
    existingTranslations: {a: '阿尔法', b: '贝塔'},
    client,
  })
  assert.equal(passes.complete, true)
  assert.equal(passes.gate.decision, 'pass')
  assert.equal(called, 0)
})
