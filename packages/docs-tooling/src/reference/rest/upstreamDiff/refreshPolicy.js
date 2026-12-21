'use strict'

// Pure dispatch/delivery policy for the REST refresh workflow (US-09 / PR-9).
//
// `mode` is the shared staging vocabulary (`report|stage|apply`, default
// `apply` for backward compatibility). Only `apply` may write/commit/deliver;
// `report` and `stage` keep evidence but never push a branch or open a PR.
// The shared kill switch (`REST_UPSTREAM_AUTO_REFRESH_DISABLED`, declared in
// `rest/lane.yaml` as `delivery.kill_switch_blocks_delivery`) blocks delivery
// in every mode while still letting the run produce its evidence artifact.

const {
  REST_PAID_STAGE_IDS,
  getRestSourceConfig,
  loadRestLaneConfig,
  resolveRestMode,
  restStageEnabledForSource,
} = require('./restAgentRuntime')

const REFRESH_MODES = Object.freeze(['report', 'stage', 'apply'])
const CONTROL_PLANE_AGENT_STAGES = Object.freeze([
  'decide-batches',
  'branch-plan',
  'describe-additions',
  'describe-backfill',
  'translate-additions',
])

function resolveRefreshPolicy({
  mode,
  killSwitch = '',
  source = null,
  config = loadRestLaneConfig(),
} = {}) {
  const effectiveMode = resolveRestMode(mode, {fallback: 'apply'})
  const killSwitchSet = typeof killSwitch === 'string' ? killSwitch.trim().length > 0 : Boolean(killSwitch)
  let deliver = effectiveMode === 'apply' && !killSwitchSet
  let reason = deliver ? 'apply' : effectiveMode === 'report'
    ? 'report-mode'
    : effectiveMode === 'stage'
      ? 'stage-mode'
      : killSwitchSet ? 'kill-switch' : 'delivery-disabled'
  if (effectiveMode === 'apply' && killSwitchSet) {
    reason = 'kill-switch'
    deliver = false
  }
  const sourceConfig = source ? getRestSourceConfig(source, {config}) : null
  const agents = sourceConfig && Array.isArray(sourceConfig.agents) ? [...sourceConfig.agents] : []
  const stages = {}
  for (const stageId of CONTROL_PLANE_AGENT_STAGES) {
    stages[stageId] = Boolean(sourceConfig) && restStageEnabledForSource(source, stageId, {config})
  }
  const output = {
    schemaVersion: '1.0',
    lane: 'rest',
    mode: effectiveMode,
    deliver,
    reason,
    killSwitchBlocked: killSwitchSet,
    writesStaging: effectiveMode !== 'report',
    writesProductionTree: deliver,
    source: sourceConfig
      ? {id: sourceConfig.id, apiSurface: sourceConfig.api_surface, agents}
      : {id: source ?? null, apiSurface: null, agents: []},
    controlPlane: sourceConfig?.api_surface === 'control-plane',
    dataPlane: sourceConfig?.api_surface === 'data-plane',
    stages,
    paidStageIds: [...REST_PAID_STAGE_IDS],
  }
  return output
}

module.exports = {
  CONTROL_PLANE_AGENT_STAGES,
  REFRESH_MODES,
  resolveRefreshPolicy,
}
