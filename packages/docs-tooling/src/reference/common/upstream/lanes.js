'use strict'

// Lane registry for the shared upstream loop (design/14 §2.3).
//
// The registry is projected from each generated reference lane's `lane.yaml`; the config is the
// single source of truth and this module keeps the historical export shape (`LANES`, `LANE_IDS`,
// `laneById`) so the watchdog, dispatch engine and lane-contract tests keep reading unchanged
// fields. A lane joins the loop by adding its `lane.yaml`, its two workflows and its adapter;
// lane-contract.test.js then asserts those workflows against the uniform shape in design/14
// §3.4.

const {
  loadGeneratedLaneConfigs,
} = require('./lane-config')

function requireProjectedString(config, file, path, value) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`UPSTREAM_LANE_CONFIG_FIELD_MISSING: ${file}: ${path} must be a non-empty string`)
  }
  return value
}

function requireProjectedStringList(config, file, path, value) {
  if (!Array.isArray(value) || value.some(entry => typeof entry !== 'string' || entry.length === 0)) {
    throw new Error(`UPSTREAM_LANE_CONFIG_FIELD_MISSING: ${file}: ${path} must be a list of non-empty strings`)
  }
  return Object.freeze([...value])
}

function projectLaneRegistryEntry(config) {
  const file = `${config.id}/lane.yaml`
  const source = config.source
  const settlement = source.settlement
  const delivery = config.delivery

  if (!settlement) throw new Error(`UPSTREAM_LANE_CONFIG_FIELD_MISSING: ${file}: source.settlement is required`)
  if (config.kind !== 'generated-reference') {
    throw new Error(`UPSTREAM_LANE_CONFIG_KIND_INVALID: ${file}: expected generated-reference, got ${config.kind}`)
  }

  const pick = (target, path, value) => requireProjectedString(config, file, path, value)

  return Object.freeze({
    id: config.id,
    displayName: pick('displayName', 'display_name', config.display_name),
    watchdogWorkflow: pick('watchdogWorkflow', 'delivery.watchdog_workflow', delivery.watchdog_workflow),
    refreshWorkflow: pick('refreshWorkflow', 'delivery.refresh_workflow', delivery.refresh_workflow),
    lockPath: pick('lockPath', 'source.pin.file', source.pin.file),
    lockApiPath: pick('lockApiPath', 'source.pin.file', source.pin.file),
    branchPrefix: pick('branchPrefix', 'source.settlement.branch_prefix', settlement.branch_prefix),
    prLabel: pick('prLabel', 'source.settlement.pr_label', settlement.pr_label),
    killSwitchVar: pick('killSwitchVar', 'source.settlement.kill_switch_var', settlement.kill_switch_var),
    patSecret: pick('patSecret', 'source.settlement.pat_secret', settlement.pat_secret),
    refreshDeliveryToken: pick('refreshDeliveryToken', 'source.settlement.refresh_delivery_token', settlement.refresh_delivery_token),
    privateTokenEnvs: requireProjectedStringList(config, file, 'source.settlement.private_token_envs', settlement.private_token_envs),
    publicTokenEnvs: requireProjectedStringList(config, file, 'source.settlement.public_token_envs', settlement.public_token_envs),
    driftDir: pick('driftDir', 'source.settlement.drift_dir', settlement.drift_dir),
    refreshDir: pick('refreshDir', 'source.settlement.refresh_dir', settlement.refresh_dir),
    driftArtifact: pick('driftArtifact', 'source.settlement.drift_artifact', settlement.drift_artifact),
    refreshArtifact: pick('refreshArtifact', 'source.settlement.refresh_artifact', settlement.refresh_artifact),
    testCommand: pick('testCommand', 'source.settlement.test_command', settlement.test_command),
  })
}

const LANE_CONFIGS = loadGeneratedLaneConfigs()
const LANES = Object.freeze(Object.fromEntries(
  Object.entries(LANE_CONFIGS).map(([id, config]) => [id, projectLaneRegistryEntry(config)]),
))

const LANE_IDS = Object.freeze(Object.keys(LANES))

function laneById(id) {
  const lane = LANES[id]
  if (!lane) throw new Error(`UPSTREAM_LANE_UNKNOWN: ${id}`)
  return lane
}

module.exports = {LANES, LANE_IDS, LANE_CONFIGS, laneById, projectLaneRegistryEntry}
