'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')

const {compareVersions, parseVersion} = require('./semver')

const options = {errorPrefix: 'LANE_VERSION_INVALID'}

test('parseVersion reads a strict numeric triple and compareVersions orders by it', () => {
  assert.deepEqual(parseVersion('2.0.5', options), [2, 0, 5])
  assert.deepEqual(parseVersion('0.0.0', options), [0, 0, 0])
  assert.ok(compareVersions([2, 0, 10], [2, 0, 9]) > 0)
  assert.ok(compareVersions([1, 9, 9], [2, 0, 0]) < 0)
  assert.equal(compareVersions([2, 0, 5], [2, 0, 5]), 0)
})

test('anything that is not a strict triple is rejected under the lane\'s error code, pre-releases included', () => {
  for (const value of ['2.0', '2.0.5.1', '2.0.5-rc1', 'v2.0.5', '2.x.5', '-1.0.0', '', undefined]) {
    assert.throws(() => parseVersion(value, options), {message: `LANE_VERSION_INVALID: not a semantic version: ${value}`}, String(value))
  }
})

test('parseVersion refuses to run without the calling lane\'s error code', () => {
  assert.throws(() => parseVersion('2.0.5'), TypeError)
  assert.throws(() => parseVersion('2.0.5', {errorPrefix: ''}), TypeError)
})
