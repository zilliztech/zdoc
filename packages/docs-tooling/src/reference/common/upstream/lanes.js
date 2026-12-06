'use strict'

// Lane registry for the shared upstream loop (design/14 §2.3).
//
// Pure data: the shared modules read it and no lane directory is required from
// here. A lane joins the loop by adding an entry, its two workflows and its
// adapter; lane-contract.test.js then asserts those workflows against the
// uniform shape in design/14 §3.4. Terraform and zilliz-sdk register when they
// land; zilliz-cli registers with its dispatch integration.

const LANES = Object.freeze({
  rest: Object.freeze({
    id: 'rest',
    displayName: 'REST',
    watchdogWorkflow: 'rest-upstream-drift-watchdog.yml',
    refreshWorkflow: 'rest-upstream-refresh.yml',
    lockPath: 'packages/docs-tooling/src/reference/rest/meta/upstream/rest-upstream-lock.json',
    lockApiPath: 'packages/docs-tooling/src/reference/rest/meta/upstream/rest-upstream-lock.json',
    branchPrefix: 'rest-upstream-refresh',
    prLabel: 'rest-upstream-refresh',
    killSwitchVar: 'REST_UPSTREAM_AUTO_REFRESH_DISABLED',
    patSecret: 'REST_UPSTREAM_REFRESH_PAT',
    // The authoritative fallback chains (design/14 §3.5): the entry point
    // resolves these in order, so a lane registry never hides a narrower set.
    privateTokenEnvs: ['REST_UPSTREAM_GITHUB_TOKEN', 'PRODUCT_DOC_LINKS_GITHUB_TOKEN'],
    publicTokenEnvs: ['REST_UPSTREAM_PUBLIC_GITHUB_TOKEN', 'GITHUB_TOKEN'],
    driftDir: 'tmp/rest-upstream-watchdog',
    refreshDir: 'tmp/rest-upstream-refresh',
    driftArtifact: 'rest-upstream-drift',
    refreshArtifact: 'rest-upstream-refresh',
    testCommand: 'pnpm test:rest-upstream',
  }),
})

const LANE_IDS = Object.freeze(Object.keys(LANES))

function laneById(id) {
  const lane = LANES[id]
  if (!lane) throw new Error(`UPSTREAM_LANE_UNKNOWN: ${id}`)
  return lane
}

module.exports = {LANES, LANE_IDS, laneById}