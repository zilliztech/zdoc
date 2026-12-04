'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {DEFAULT_MAX_CHARS, DEFAULT_TARGET_CHARS, planBatches, serializedChars} = require('./batch')

test('defaults match the translation pipeline budget', () => {
  assert.equal(DEFAULT_TARGET_CHARS, 16000)
  assert.equal(DEFAULT_MAX_CHARS, 20000)
})

test('planBatches packs greedily up to the hard ceiling and preserves order', () => {
  const units = [
    {id: 'a', chars: 6000},
    {id: 'b', chars: 6000},
    {id: 'c', chars: 6000},
    {id: 'd', chars: 1000},
  ]
  const batches = planBatches(units, {targetChars: 10000, maxChars: 12000})
  assert.deepEqual(batches, [
    {index: 0, unitIds: ['a', 'b'], chars: 12000},
    {index: 1, unitIds: ['c', 'd'], chars: 7000},
  ])
})

test('planBatches splits before exceeding maxChars even under target', () => {
  const batches = planBatches([
    {id: 'a', chars: 3000},
    {id: 'b', chars: 3000},
  ], {targetChars: 4000, maxChars: 5000})
  assert.deepEqual(batches, [
    {index: 0, unitIds: ['a'], chars: 3000},
    {index: 1, unitIds: ['b'], chars: 3000},
  ])
})

test('planBatches fails closed on an oversized unit instead of truncating', () => {
  assert.throws(
    () => planBatches([{id: 'huge', chars: 20001}], {targetChars: 16000, maxChars: 20000}),
    /AGENT_BATCH_UNIT_TOO_LARGE/,
  )
})

test('planBatches rejects empty input, duplicate ids, and bad sizes', () => {
  assert.throws(() => planBatches([]), /AGENT_BATCH_UNITS_EMPTY/)
  assert.throws(() => planBatches([{id: 'a', chars: 1}, {id: 'a', chars: 1}]), /AGENT_BATCH_UNIT_DUPLICATE/)
  assert.throws(() => planBatches([{id: 'a', chars: 0}]), /AGENT_BATCH_UNIT_SIZE/)
  assert.throws(() => planBatches([{id: 'a', chars: 1}], {targetChars: 20000, maxChars: 16000}), /AGENT_BATCH_LIMITS/)
})

test('serializedChars counts the exact JSON payload', () => {
  assert.equal(serializedChars({a: 1}), JSON.stringify({a: 1}).length)
})