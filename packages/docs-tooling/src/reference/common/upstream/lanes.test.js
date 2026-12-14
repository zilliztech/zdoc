'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const {LANES, LANE_IDS, laneById} = require('./lanes')

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..')

test('every registered lane has unique ids, on-disk contracts and a real test command', () => {
  const scripts = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts
  assert.deepEqual(LANE_IDS, Object.keys(LANES))
  for (const [id, lane] of Object.entries(LANES)) {
    assert.equal(lane.id, id)
    for (const key of ['displayName', 'watchdogWorkflow', 'refreshWorkflow', 'lockPath', 'lockApiPath', 'branchPrefix', 'prLabel', 'killSwitchVar', 'patSecret', 'refreshDeliveryToken', 'driftDir', 'refreshDir', 'driftArtifact', 'refreshArtifact', 'testCommand']) {
      assert.equal(typeof lane[key] === 'string' && lane[key].length > 0, true, `${id}: ${key}`)
    }
    assert.equal(['pat', 'github-token'].includes(lane.refreshDeliveryToken), true, `${id}: refreshDeliveryToken`)
    for (const key of ['publicTokenEnvs']) {
      assert.equal(Array.isArray(lane[key]) && lane[key].length > 0 && lane[key].every(value => typeof value === 'string' && value.length > 0), true, `${id}: ${key}`)
    }
    // privateTokenEnvs is a fallback chain for private-repo probes; a fully
    // public lane (Terraform) legitimately carries none.
    assert.equal(Array.isArray(lane.privateTokenEnvs) && lane.privateTokenEnvs.every(value => typeof value === 'string' && value.length > 0), true, `${id}: privateTokenEnvs`)
    for (const file of [lane.lockPath, `.github/workflows/${lane.watchdogWorkflow}`, `.github/workflows/${lane.refreshWorkflow}`]) {
      assert.equal(fs.existsSync(path.join(ROOT, file)), true, `${id}: ${file}`)
    }
    const scriptName = lane.testCommand.replace(/^pnpm (?:run )?/, '')
    assert.equal(typeof scripts[scriptName], 'string', `${id}: ${lane.testCommand}`)
  }
  assert.throws(() => laneById('unknown-lane'), /UPSTREAM_LANE_UNKNOWN/)
  assert.equal(laneById('rest').id, 'rest')
})