'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const yaml = require('js-yaml')

const watchdogSource = fs.readFileSync('.github/workflows/rest-upstream-drift-watchdog.yml', 'utf8')
const refreshSource = fs.readFileSync('.github/workflows/rest-upstream-refresh.yml', 'utf8')
const watchdog = yaml.load(watchdogSource)
const refresh = yaml.load(refreshSource)

function stepNamed(job, name) {
  return job.steps.find(step => step.name === name)
}

function indexOfStep(steps, name) {
  return steps.findIndex(step => step.name === name)
}

test('the watchdog computes the dispatch plan between the scan and the artifact upload', () => {
  const steps = watchdog.jobs.watchdog.steps
  const scan = indexOfStep(steps, 'Scan REST upstream drift')
  const dispatch = indexOfStep(steps, 'Dispatch refresh for drifting sources')
  const upload = indexOfStep(steps, 'Upload drift report')
  const summary = indexOfStep(steps, 'Append report to step summary')
  assert.ok(scan < dispatch && dispatch < upload, 'dispatch-plan.json must ride the drift artifact (upload follows dispatch)')
  assert.ok(upload < summary)

  const dispatchStep = steps[dispatch]
  assert.equal(dispatchStep.if, "${{ steps.scan.conclusion == 'success' }}")
  assert.match(dispatchStep.run, /--report tmp\/rest-upstream-watchdog\/watchdog-report\.json/)
  assert.match(dispatchStep.run, /--lock packages\/docs-tooling\/src\/reference\/rest\/meta\/upstream\/rest-upstream-lock\.json/)
  assert.match(dispatchStep.run, /--out tmp\/rest-upstream-watchdog\/dispatch-plan\.json/)
  assert.match(dispatchStep.run, /--token-env GH_TOKEN/)
  // Kill switch: the var suppresses --execute, the plan is still computed.
  assert.equal(dispatchStep.env.REST_UPSTREAM_AUTO_REFRESH_DISABLED, "${{ vars.REST_UPSTREAM_AUTO_REFRESH_DISABLED || '' }}")
  assert.match(dispatchStep.run, /REST_UPSTREAM_AUTO_REFRESH_DISABLED is set; the dispatch plan is computed but nothing is dispatched/)
  assert.match(dispatchStep.run, /REST_UPSTREAM_REFRESH_PAT is not configured/)
  assert.match(dispatchStep.run, /args\+=\(--execute\)/)
  // The PAT carries the dispatch capability and the runs API reads; the
  // workflow token stays out of this step entirely.
  assert.equal(dispatchStep.env.GH_TOKEN, '${{ secrets.REST_UPSTREAM_REFRESH_PAT }}')

  // A failed dispatch must not lose the evidence; a failed scan must not
  // add a misleading upload failure on top of the real one.
  const uploadStep = steps[upload]
  assert.equal(uploadStep['if'], "${{ always() && hashFiles('tmp/rest-upstream-watchdog/watchdog-report.json') != '' }}")
  assert.equal(steps[summary]['if'], '${{ always() }}')
  assert.match(steps[summary].run, /No watchdog report was produced/)
  assert.match(steps[summary].run, /dispatch-plan\.md/)
})

test('the watchdog workflow stays read-only at the top level and pushes nothing', () => {
  // The PAT provides every write capability; the workflow token never gains
  // one. The git-push scanner in validate-workflow-policy.js stringifies each
  // job — the dispatch step must keep relying on `gh workflow run`.
  assert.deepEqual(watchdog.permissions, {contents: 'read'})
  assert.doesNotMatch(watchdogSource, /git push/)
  assert.match(watchdogSource, /gh workflow run|dispatch-refresh\.js/)
  assert.equal(watchdog.jobs.watchdog['timeout-minutes'], 35)
  assert.equal(watchdogSource.match(/cron: '17 4 \* \* \*'/g).length, 1, 'the daily schedule is unchanged')
})

test('the refresh workflow gates on one open refresh PR per source before any paid stage', () => {
  const jobs = refresh.jobs
  assert.deepEqual(Object.keys(jobs), ['gate', 'refresh'])
  const gate = jobs.gate
  assert.equal(gate['timeout-minutes'], 5)
  assert.equal(gate.outputs.proceed, '${{ steps.single_flight.outputs.proceed }}')
  assert.equal(gate.env.GH_TOKEN, '${{ github.token }}')
  const gateStep = stepNamed(gate, 'Gate the single-flight refresh per source')
  // --limit lifts gh's default 30 so a long-reviewed refresh PR can never
  // fall off the listing (asymmetric-pagination regression pin).
  assert.match(gateStep.run, /gh pr list --repo "\$GITHUB_REPOSITORY" --state open --limit 500 --json headRefName/)
  // Branch shape, not the /pulls label parameter (the REST endpoint ignores it).
  assert.match(gateStep.run, /grep -E "\^rest-upstream-refresh\/\$\{slug\}-\[0-9a-f\]\{7,40\}\$"/)
  assert.match(gateStep.run, /An open rest-upstream-refresh PR already exists for \$\{SOURCE\}/)
  assert.match(gateStep.run, /echo "proceed=false" >> "\$GITHUB_OUTPUT"/)
  assert.match(gateStep.run, /echo "proceed=true" >> "\$GITHUB_OUTPUT"/)

  assert.equal(jobs.refresh.needs, 'gate')
  assert.equal(jobs.refresh.if, "${{ needs.gate.outputs.proceed == 'true' }}")
  // The paid stages sit strictly behind the gate and keep their own shape.
  assert.equal(jobs.refresh['timeout-minutes'], 180)
  assert.doesNotMatch(refreshSource, /git push\s+-f|--force/)
  // PR delivery rides the built-in token so the author is github-actions[bot];
  // the refresh PAT is no longer part of this workflow.
  assert.match(refreshSource, /git push "https:\/\/x-access-token:\$\{GITHUB_TOKEN\}@github\.com/)
  assert.match(refreshSource, /gh pr create/)
  assert.doesNotMatch(refreshSource, /REST_UPSTREAM_REFRESH_PAT/)
})

test('the refresh workflow dispatches the checks a bot PR never triggers', () => {
  const deliver = stepNamed(refresh.jobs.refresh, 'Open the refresh pull request')
  assert.ok(deliver, 'the delivery step must exist')
  const run = deliver.run
  // site-validation + shared-docs-validate ride the tested dispatcher; pin
  // its full argument contract so a rename cannot pass here and fail only at
  // production dispatch time.
  assert.match(run, /scripts\/docs-workflow\/dispatch-pr-validation\.js/)
  assert.match(run, /--pr "\$pr_number"/)
  assert.match(run, /--repo "\$GITHUB_REPOSITORY"/)
  assert.match(run, /--out tmp\/rest-upstream-dispatch\.json/)
  assert.match(run, /--execute/)
  // localized-docs-validate is a required master check and is not covered by
  // the dispatcher; it gets its own exact-identity dispatch.
  assert.match(run, /gh workflow run localized-docs-validate\.yml/)
  assert.match(run, /-f pr_number=/)
  assert.match(run, /-f source_sha="\$head_sha"/)
  assert.match(run, /-f base_sha="\$base_sha"/)
  // The PR identity comes back from the API, never from the local branch.
  assert.match(run, /\.\[0\]\.number \/\/ empty/)
  assert.match(run, /gh pr list --repo "\$GITHUB_REPOSITORY" --head "\$branch" --state open/)
  assert.match(run, /gh pr view "\$pr_number" --repo "\$GITHUB_REPOSITORY" --json headRefOid,baseRefOid/)
  assert.equal(deliver.env.GITHUB_TOKEN, '${{ github.token }}')
  assert.equal(deliver.env.GH_TOKEN, '${{ github.token }}')
})

test('the refresh land step writes fragments, inventories, and ledger drafts before the lock', () => {
  const land = stepNamed(refresh.jobs.refresh, 'Land applied fragments, titles, inventories, and the lock pin bump on the refresh branch')
  assert.ok(land, 'the land step must exist')
  const run = land.run
  const fragments = run.indexOf('fs.copyFileSync(path.join(process.env.RUNNER_TEMP, process.env.APPLIED, file)')
  const titles = run.indexOf("applied.titleLog.length > 0")
  const titlesProposals = run.indexOf('titles-proposals.js')
  const inventory = run.indexOf('generate-inventory.mjs')
  const lifecycle = run.indexOf('refreshLifecycleEvidenceInventory')
  const ledger = run.indexOf('applied.ledgerDrafts.length > 0')
  const lock = run.indexOf('fs.writeFileSync(lockPath')
  assert.ok(fragments >= 0, 'fragments land first')
  assert.ok(titles > fragments, 'applied titles land after the fragments')
  // PR-9 (H13): titles proposals can update fragments too (model-proposed
  // x-i18n.zh-CN summaries), so they must run before both inventory
  // regenerations, which have to see every landed fragment byte.
  assert.ok(titlesProposals > titles, 'titles proposals run after applied titles land')
  assert.ok(inventory > titlesProposals, 'schema inventory regenerates after the titles proposals')
  assert.ok(lifecycle > inventory, 'lifecycle evidence refreshes after the fragment inventory')
  assert.ok(ledger > lifecycle, 'ledger drafts land after lifecycle evidence')
  assert.ok(lock > ledger, 'the lock pin is the last file written')
})

test('the refresh workflow grants exactly the delivery permissions it uses', () => {
  assert.deepEqual(refresh.permissions, {
    contents: 'write',
    'pull-requests': 'write',
    issues: 'write',
    actions: 'write',
  })
})

// Dispatch inputs are untrusted strings. A run block that substitutes them
// with ${{ inputs.* }} lets a quote break out of the generated shell and run
// before the commit/delivery steps, so every input must arrive through env.
test('the refresh workflow passes dispatch inputs to the shell through env only', () => {
  const refreshJob = refresh.jobs.refresh
  const validate = stepNamed(refreshJob, 'Validate dispatch inputs')
  assert.equal(validate.env.BASE_REF, '${{ inputs.base_ref }}')
  assert.doesNotMatch(validate.run, /\$\{\{ inputs\./)
  assert.match(validate.run, /test "\$BASE_REF" = 'master'/)

  const staging = stepNamed(refreshJob, 'Prepare agent staging')
  assert.equal(staging.env.SOURCE, '${{ inputs.source }}')
  assert.doesNotMatch(staging.run, /\$\{\{ inputs\./)
  assert.match(staging.run, /--source "\$SOURCE"/)

  const delivery = stepNamed(refreshJob, 'Open the refresh pull request')
  assert.equal(delivery.env.BASE_REF, '${{ inputs.base_ref }}')
  assert.doesNotMatch(delivery.run, /\$\{\{ inputs\./)
  assert.match(delivery.run, /--base "\$BASE_REF"/)
})

// The shared single status rule (design/14 §3.3): the scan step delegates the
// card status to reportStatus, so an unmanaged release track also fails it.
test('the scan step delegates the card status to the shared reportStatus rule', () => {
  const scan = stepNamed(watchdog.jobs.watchdog, 'Scan REST upstream drift')
  assert.match(scan.run, /reportStatus\(report\)/)
  assert.doesNotMatch(scan.run, /drifting\.length === 0/)
})

test('the refresh workflow wires mode, kill-switch delivery blocking, and source-aware paid stages', () => {
  const inputs = refresh.on.workflow_dispatch.inputs
  assert.equal(inputs.mode.default, 'apply')
  assert.equal(inputs.mode.type, 'string')
  const refreshJob = refresh.jobs.refresh
  assert.equal(refreshJob.env.REST_UPSTREAM_AUTO_REFRESH_DISABLED, "${{ vars.REST_UPSTREAM_AUTO_REFRESH_DISABLED || '' }}")
  assert.equal(refreshJob.env.REST_UPSTREAM_AGENT_MAX_ITEMS, "${{ vars.REST_UPSTREAM_AGENT_MAX_ITEMS || '' }}")
  const validate = stepNamed(refreshJob, 'Validate dispatch inputs')
  assert.equal(validate.env.MODE, '${{ inputs.mode }}')
  assert.match(validate.run, /case "\$MODE" in/)
  assert.match(validate.run, /report\|stage\|apply/)
  const policy = stepNamed(refreshJob, 'Resolve refresh policy')
  assert.ok(policy)
  assert.equal(policy.id, 'policy')
  assert.equal(policy.env.MODE, '${{ inputs.mode }}')
  assert.equal(policy.env.SOURCE, '${{ inputs.source }}')
  assert.match(policy.run, /scripts\/rest-upstream\/refresh-policy\.js/)
  assert.match(policy.run, /--github-output "\$GITHUB_OUTPUT"/)

  const decide = stepNamed(refreshJob, 'Decide the refresh stances')
  assert.equal(decide.if, "${{ steps.policy.outputs.decide_batches == 'true' }}")
  assert.equal(decide.env.MODE, '${{ inputs.mode }}')
  assert.match(decide.run, /--mode "\$MODE"/)
  assert.match(decide.run, /--agent-artifacts-dir/)
  assert.match(decide.run, /--rest-decisions-out/)
  const branch = stepNamed(refreshJob, 'Plan the branch placements')
  assert.equal(branch.if, "${{ steps.policy.outputs.branch_plan == 'true' }}")
  assert.match(branch.run, /--mode "\$MODE"/)
  const describe = stepNamed(refreshJob, 'Describe the added and mirrored fields')
  assert.equal(describe.if, "${{ steps.policy.outputs.mode != 'report' && steps.policy.outputs.describe_additions == 'true' }}")
  assert.match(describe.run, /--mode "\$MODE"/)
  const assemble = stepNamed(refreshJob, 'Assemble the change set deterministically')
  assert.equal(assemble.env.DECIDE_BATCHES, '${{ steps.policy.outputs.decide_batches }}')
  assert.equal(assemble.env.BRANCH_PLAN, '${{ steps.policy.outputs.branch_plan }}')
  assert.match(assemble.run, /if test "\$DECIDE_BATCHES" = 'true'/)
  assert.match(assemble.run, /args\+=\(--decisions "\$RUNNER_TEMP\/\$STAGING\/decisions.jsonl"\)/)
  assert.match(assemble.run, /if test "\$BRANCH_PLAN" = 'true'/)
  assert.match(assemble.run, /args\+=\(--branch-plan "\$RUNNER_TEMP\/\$STAGING\/branch-plan.json"\)/)
  assert.match(assemble.run, /"\$\{args\[@\]\}"/)
  assert.doesNotMatch(assemble.run, /--diff "\$RUNNER_TEMP\/\$STAGING\/diff\/diff.json" \\\n\s+--decisions/)
  const translate = stepNamed(refreshJob, 'Translate the added and mirrored prose')
  assert.equal(translate.if, "${{ steps.policy.outputs.mode != 'report' }}")
  assert.equal(translate.env.DESCRIBE_ADDITIONS, '${{ steps.policy.outputs.describe_additions }}')
  assert.match(translate.run, /change_set="\$RUNNER_TEMP\/\$STAGING\/change-set.json"/)
  assert.match(translate.run, /if test "\$DESCRIBE_ADDITIONS" = 'true'/)
  assert.match(translate.run, /change_set="\$RUNNER_TEMP\/\$STAGING\/change-set-described.json"/)
  assert.match(translate.run, /--change-set "\$change_set"/)
  assert.match(translate.run, /--mode "\$MODE"/)
  assert.doesNotMatch(translate.run, /--mode apply/)

  // Report mode never assembles/applies; stage mode and the kill switch never land or deliver.
  for (const name of ['Assemble the change set deterministically', 'Apply the change set deterministically']) {
    assert.equal(stepNamed(refreshJob, name).if, "${{ steps.policy.outputs.mode != 'report' }}", name)
  }
  for (const name of [
    'Land applied fragments, titles, inventories, and the lock pin bump on the refresh branch',
    'Gate the ledger accounting for the refreshed surface',
    'Verify canonical fragment bytes',
    'Assert release-track projections (drift gate)',
    'Run the change-scoped test union',
    'Check whitespace',
    'Check for a verified no-op',
  ]) {
    assert.equal(stepNamed(refreshJob, name).if, "${{ steps.policy.outputs.deliver == 'true' }}", name)
  }
  const openPull = stepNamed(refreshJob, 'Open the refresh pull request')
  assert.equal(openPull.if, "${{ steps.noop.outputs.receipt == '' && steps.policy.outputs.deliver == 'true' }}")
  const land = stepNamed(refreshJob, 'Land applied fragments, titles, inventories, and the lock pin bump on the refresh branch')
  assert.match(land.run, /rest-decisions\.jsonl/)
  assert.match(land.run, /recordRestDecisions/)
  assert.match(land.run, /require\('\.\/packages\/docs-tooling\/src\/reference\/common\/upstream\/decision-store'\)/)
  assert.match(land.run, /parseDecisionStoreText/)
  assert.doesNotMatch(land.run, /parseDecisionStoreText, recordRestDecisions.*restDecisions/)
})
