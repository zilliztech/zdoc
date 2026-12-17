'use strict'

// Lane registry for the shared upstream loop (design/14 §2.3).
//
// Pure data: the shared modules read it and no lane directory is required from
// here. A lane joins the loop by adding an entry, its two workflows and its
// adapter; lane-contract.test.js then asserts those workflows against the
// uniform shape in design/14 §3.4.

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
    // Refresh PR delivery: the repo-scoped GITHUB_TOKEN makes the author
    // github-actions[bot]; the PAT above stays watchdog-dispatch only.
    refreshDeliveryToken: 'github-token',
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
  cli: Object.freeze({
    id: 'cli',
    displayName: 'CLI',
    watchdogWorkflow: 'cli-upstream-drift-watchdog.yml',
    refreshWorkflow: 'cli-upstream-refresh.yml',
    lockPath: 'packages/docs-tooling/src/reference/cli/meta/upstream/cli-upstream-lock.json',
    lockApiPath: 'packages/docs-tooling/src/reference/cli/meta/upstream/cli-upstream-lock.json',
    branchPrefix: 'cli-upstream-refresh',
    prLabel: 'cli-upstream-refresh',
    killSwitchVar: 'CLI_UPSTREAM_AUTO_REFRESH_DISABLED',
    // The CLI lane reuses the REST PAT (design/14 §2.3): the capability is
    // production-proven, so no new secret is needed. The notice text names
    // this secret, not an alias.
    patSecret: 'REST_UPSTREAM_REFRESH_PAT',
    // Delivered with the repo-scoped GITHUB_TOKEN (2026-12-14 ruling, matching
    // the REST and Terraform lanes) so the PR author is github-actions[bot];
    // the PAT above stays watchdog-dispatch only. The refresh workflow
    // dispatches the validation workflows explicitly because a bot PR never
    // triggers pull_request runs.
    refreshDeliveryToken: 'github-token',
    privateTokenEnvs: ['CLI_UPSTREAM_GITHUB_TOKEN', 'REST_UPSTREAM_GITHUB_TOKEN', 'PRODUCT_DOC_LINKS_GITHUB_TOKEN'],
    publicTokenEnvs: ['GITHUB_TOKEN'],
    driftDir: 'tmp/cli-upstream-watchdog',
    refreshDir: 'tmp/cli-upstream-refresh',
    driftArtifact: 'cli-upstream-drift',
    refreshArtifact: 'cli-upstream-refresh',
    testCommand: 'pnpm test:cli-upstream',
  }),
  terraform: Object.freeze({
    id: 'terraform',
    displayName: 'Terraform',
    watchdogWorkflow: 'terraform-upstream-drift-watchdog.yml',
    refreshWorkflow: 'terraform-upstream-refresh.yml',
    lockPath: 'packages/docs-tooling/src/reference/terraform/meta/upstream/terraform-upstream-lock.json',
    lockApiPath: 'packages/docs-tooling/src/reference/terraform/meta/upstream/terraform-upstream-lock.json',
    branchPrefix: 'terraform-upstream-refresh',
    prLabel: 'terraform-upstream-refresh',
    killSwitchVar: 'TERRAFORM_UPSTREAM_AUTO_REFRESH_DISABLED',
    // The Terraform refresh lane reuses the REST PAT (design/14 §2.3) for the
    // watchdog dispatch step only (the watchdog job holds contents: read, so
    // dispatching needs the PAT's actions:write). The refresh PR itself is
    // delivered with the repo-scoped GITHUB_TOKEN so the PR author is
    // github-actions[bot], and the refresh workflow dispatches the validation
    // workflows explicitly (a bot PR never triggers pull_request runs).
    patSecret: 'REST_UPSTREAM_REFRESH_PAT',
    refreshDeliveryToken: 'github-token',
    // The provider repository is public, so the scan needs no private-repo
    // probe; a token only lifts rate limits and GITHUB_TOKEN suffices.
    privateTokenEnvs: [],
    publicTokenEnvs: ['TERRAFORM_UPSTREAM_GITHUB_TOKEN', 'GITHUB_TOKEN'],
    driftDir: 'tmp/terraform-upstream-watchdog',
    refreshDir: 'tmp/terraform-upstream-refresh',
    driftArtifact: 'terraform-upstream-drift',
    refreshArtifact: 'terraform-upstream-refresh',
    testCommand: 'pnpm test:terraform-upstream',
  }),
  'cloud-sdk': Object.freeze({
    id: 'cloud-sdk',
    displayName: 'Cloud SDK',
    watchdogWorkflow: 'cloud-sdk-upstream-drift-watchdog.yml',
    refreshWorkflow: 'cloud-sdk-upstream-refresh.yml',
    lockPath: 'packages/docs-tooling/src/reference/cloud-sdk/meta/upstream/cloud-sdk-upstream-lock.json',
    lockApiPath: 'packages/docs-tooling/src/reference/cloud-sdk/meta/upstream/cloud-sdk-upstream-lock.json',
    branchPrefix: 'cloud-sdk-upstream-refresh',
    prLabel: 'cloud-sdk-upstream-refresh',
    killSwitchVar: 'CLOUD_SDK_UPSTREAM_AUTO_REFRESH_DISABLED',
    // The cloud-sdk lane reuses the REST PAT (design/15 §5.1, the CLI/Terraform
    // ruling) for the watchdog dispatch step only: the watchdog job holds
    // contents: read, so dispatching needs the PAT's actions:write. The refresh
    // PR is delivered with the repo-scoped GITHUB_TOKEN so the PR author is
    // github-actions[bot], and the refresh workflow dispatches the validation
    // workflows explicitly (a bot PR never triggers pull_request runs).
    patSecret: 'REST_UPSTREAM_REFRESH_PAT',
    refreshDeliveryToken: 'github-token',
    // The SDK source and its release tags live in the private monorepo
    // (CD1), so this is the CLI lane's class: the same contents:read fallback
    // chain, with a dedicated token winning when provisioned.
    privateTokenEnvs: ['CLOUD_SDK_UPSTREAM_GITHUB_TOKEN', 'REST_UPSTREAM_GITHUB_TOKEN', 'PRODUCT_DOC_LINKS_GITHUB_TOKEN'],
    publicTokenEnvs: ['GITHUB_TOKEN'],
    driftDir: 'tmp/cloud-sdk-upstream-watchdog',
    refreshDir: 'tmp/cloud-sdk-upstream-refresh',
    driftArtifact: 'cloud-sdk-upstream-drift',
    refreshArtifact: 'cloud-sdk-upstream-refresh',
    testCommand: 'pnpm test:cloud-sdk-upstream',
  }),
})

const LANE_IDS = Object.freeze(Object.keys(LANES))

function laneById(id) {
  const lane = LANES[id]
  if (!lane) throw new Error(`UPSTREAM_LANE_UNKNOWN: ${id}`)
  return lane
}

module.exports = {LANES, LANE_IDS, laneById}