'use strict'

// Minimal shared staging/dispatch mode skeleton (US-01 / unified
// self-production plan PR-1). The lanes keep their existing default `apply`
// behavior until their `--mode` wiring lands; this module gives them one
// closed vocabulary (`report`, `stage`, `apply`) and a fail-closed parser to
// share instead of re-declaring the list per workflow.

const STAGING_MODES = Object.freeze(['report', 'stage', 'apply'])
const DEFAULT_STAGING_MODE = 'apply'

function isStagingMode(value) {
  return STAGING_MODES.includes(value)
}

function parseStagingMode(value, {fallback = DEFAULT_STAGING_MODE} = {}) {
  if (!isStagingMode(fallback)) throw new Error(`UPSTREAM_STAGING_MODE_UNKNOWN: ${fallback}`)
  if (value === undefined || value === null || value === '') return fallback
  if (!isStagingMode(value)) throw new Error(`UPSTREAM_STAGING_MODE_UNKNOWN: ${value}`)
  return value
}

// Mode capabilities stay explicit: report is read-only; stage and apply are
// the write-capable modes (apply installs into the tree, stage stops at the
// isolated staging tree).
function stagingModeCapabilities(value) {
  const mode = parseStagingMode(value)
  return Object.freeze({
    mode,
    writesStaging: mode !== 'report',
    writesProductionTree: mode === 'apply',
  })
}

module.exports = {
  DEFAULT_STAGING_MODE,
  STAGING_MODES,
  isStagingMode,
  parseStagingMode,
  stagingModeCapabilities,
}
