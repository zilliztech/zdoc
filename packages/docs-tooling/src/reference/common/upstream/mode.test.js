'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {DEFAULT_STAGING_MODE, STAGING_MODES, isStagingMode, parseStagingMode, stagingModeCapabilities} = require('./mode')

test('staging modes cover report, stage, and apply with apply as the compatibility default', () => {
  assert.deepEqual(STAGING_MODES, ['report', 'stage', 'apply'])
  assert.equal(DEFAULT_STAGING_MODE, 'apply')
  for (const mode of STAGING_MODES) assert.equal(parseStagingMode(mode), mode)
  assert.equal(parseStagingMode(undefined), 'apply')
  assert.equal(parseStagingMode(''), 'apply')
  assert.equal(parseStagingMode(null), 'apply')
  assert.equal(isStagingMode('stage'), true)
  assert.equal(isStagingMode('propose'), false)
})

test('unknown staging modes and bad fallbacks fail closed', () => {
  assert.throws(() => parseStagingMode('publish'), /UPSTREAM_STAGING_MODE_UNKNOWN/)
  assert.throws(() => parseStagingMode('REPORT'), /UPSTREAM_STAGING_MODE_UNKNOWN/)
  assert.throws(() => parseStagingMode(undefined, {fallback: 'publish'}), /UPSTREAM_STAGING_MODE_UNKNOWN/)
})

test('mode capabilities keep report read-only and apply as the only tree writer', () => {
  assert.deepEqual(stagingModeCapabilities('report'), {mode: 'report', writesStaging: false, writesProductionTree: false})
  assert.deepEqual(stagingModeCapabilities('stage'), {mode: 'stage', writesStaging: true, writesProductionTree: false})
  assert.deepEqual(stagingModeCapabilities('apply'), {mode: 'apply', writesStaging: true, writesProductionTree: true})
  assert.deepEqual(stagingModeCapabilities(undefined), {mode: 'apply', writesStaging: true, writesProductionTree: true})
})
