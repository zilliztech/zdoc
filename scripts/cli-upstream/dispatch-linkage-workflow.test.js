'use strict'

// The CLI lane's workflow shape (design/14 §3.4). lane-contract.test.js asserts
// the shared skeleton for every registered lane; this file pins the CLI
// specifics the generic contract cannot see: the skeleton verification step,
// the gap summary, and the release input the dispatch passes.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const yaml = require('js-yaml')

const watchdogSource = fs.readFileSync('.github/workflows/cli-upstream-drift-watchdog.yml', 'utf8')
const refreshSource = fs.readFileSync('.github/workflows/cli-upstream-refresh.yml', 'utf8')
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
  const scan = indexOfStep(steps, 'Scan release drift')
  const dispatch = indexOfStep(steps, 'Dispatch refresh for the drifting source')
  const verify = indexOfStep(steps, 'Verify skeleton and refresh the gap list')
  const upload = indexOfStep(steps, 'Upload drift report')
  const summary = indexOfStep(steps, 'Append report to step summary')
  assert.ok(scan >= 0 && scan < dispatch, 'dispatch-plan.json rides the same artifact as the report')
  assert.ok(dispatch < verify, 'the dispatch step sits before the lane-specific reproducibility gate')
  assert.ok(verify < upload && upload < summary)

  const dispatchStep = steps[dispatch]
  assert.equal(dispatchStep.if, "${{ steps.scan.conclusion == 'success' }}")
  assert.equal(dispatchStep.env.GH_TOKEN, '${{ secrets.REST_UPSTREAM_REFRESH_PAT }}')
  assert.equal(dispatchStep.env.CLI_UPSTREAM_AUTO_REFRESH_DISABLED, "${{ vars.CLI_UPSTREAM_AUTO_REFRESH_DISABLED || '' }}")
  const run = String(dispatchStep.run)
  assert.match(run, /--report tmp\/cli-upstream-watchdog\/watchdog-report\.json/)
  assert.match(run, /--lock packages\/docs-tooling\/src\/reference\/cli\/meta\/upstream\/cli-upstream-lock\.json/)
  assert.match(run, /--out tmp\/cli-upstream-watchdog\/dispatch-plan\.json/)
  assert.match(run, /--token-env GH_TOKEN/)
  assert.match(run, /CLI_UPSTREAM_AUTO_REFRESH_DISABLED is set; the dispatch plan is computed but nothing is dispatched/)
  // The PAT is shared with REST (design/14 §2.3); the notice names the secret
  // to provision, and the comment above the step carries the alias story.
  assert.match(run, /REST_UPSTREAM_REFRESH_PAT is not configured/)
  assert.match(run, /args\+=\(--execute\)/)

  const uploadStep = steps[upload]
  assert.equal(uploadStep.if, "${{ always() && hashFiles('tmp/cli-upstream-watchdog/watchdog-report.json') != '' }}")
  assert.equal(uploadStep.with.name, 'cli-upstream-drift-${{ github.run_id }}')
  assert.equal(steps[summary].if, '${{ always() }}')
  assert.match(steps[summary].run, /No watchdog report was produced/)
  assert.match(steps[summary].run, /dispatch-plan\.md/)
  assert.match(steps[summary].run, /gap-report\.md/)
})

test('the watchdog workflow stays read-only and keeps its lane-specific reproducibility gate', () => {
  assert.deepEqual(watchdog.permissions, {contents: 'read'})
  assert.doesNotMatch(watchdogSource, /git push/)
  assert.equal(watchdog.jobs.watchdog['timeout-minutes'], 45)
  assert.equal(watchdogSource.match(/cron: '43 4 \* \* \*'/g).length, 1, 'the daily schedule is unchanged')
  const verify = stepNamed(watchdog.jobs.watchdog, 'Verify skeleton and refresh the gap list')
  assert.equal(verify.if, '${{ always() }}')
  assert.match(verify.run, /--verify-skeleton/)
})

test('the refresh workflow accepts the uniform dispatch inputs and validates them', () => {
  const jobs = refresh.jobs
  assert.deepEqual(Object.keys(jobs), ['gate', 'refresh'])
  const triggers = refresh.on ?? refresh[true]
  assert.deepEqual(Object.keys(triggers), ['workflow_dispatch'], 'refresh is dispatch-only')
  const inputs = triggers.workflow_dispatch.inputs
  assert.equal(inputs.source.required, true)
  assert.equal(inputs.source.default, 'zilliz-cli')
  assert.equal(inputs.base_ref.required, true)
  assert.equal(inputs.base_ref.default, 'master')
  assert.equal(inputs.release.required, false)
  assert.equal(inputs.draft_pr.default, true)

  const validate = stepNamed(jobs.refresh, 'Validate dispatch inputs')
  // Inputs reach the shell through env, never interpolated into the script: a
  // quote in the input must not be able to run code before the delivery steps.
  assert.equal(validate.env.BASE_REF, '${{ inputs.base_ref }}')
  assert.equal(validate.env.SOURCE, '${{ inputs.source }}')
  assert.doesNotMatch(validate.run, /\$\{\{ inputs\./)
  assert.match(validate.run, /test "\$BASE_REF" = 'master'/)
  assert.match(validate.run, /sources\[0\]\.id/)
  assert.match(validate.run, /test "\$SOURCE" = "\$expected"/)
})

test('the refresh gate keys on the source slug and the delivery names the same branch', () => {
  const gate = refresh.jobs.gate
  assert.equal(gate['timeout-minutes'], 5)
  assert.equal(gate.outputs.proceed, '${{ steps.single_flight.outputs.proceed }}')
  assert.equal(gate.env.GH_TOKEN, '${{ github.token }}')
  assert.equal(gate.env.SOURCE, '${{ inputs.source }}')
  const gateStep = stepNamed(gate, 'Gate the single-flight refresh')
  assert.match(gateStep.run, /gh pr list --repo "\$GITHUB_REPOSITORY" --state open --limit 500 --json headRefName/)
  assert.match(gateStep.run, /grep -E "\^cli-upstream-refresh\/\$\{slug\}-\[0-9a-f\]\{7,40\}\$"/)
  assert.match(gateStep.run, /An open cli-upstream-refresh PR already exists for \$\{SOURCE\}/)
  assert.equal(refresh.jobs.refresh.needs, 'gate')
  assert.equal(refresh.jobs.refresh.if, "${{ needs.gate.outputs.proceed == 'true' }}")

  const delivery = stepNamed(refresh.jobs.refresh, 'Open the refresh pull request')
  assert.equal(delivery.env.SOURCE, '${{ inputs.source }}')
  assert.equal(delivery.env.GITHUB_TOKEN, '${{ github.token }}', 'the refresh PR is delivered as github-actions[bot]')
  assert.match(delivery.run, /slug=\$\(echo "\$SOURCE" \| tr '\[:upper:\]' '\[:lower:\]'\)/)
  assert.match(delivery.run, /branch="cli-upstream-refresh\/\$\{slug\}-\$\{pin_short\}"/)
  assert.match(refreshSource, /--label 'cli-upstream-refresh'/)
  assert.match(refreshSource, /--draft/)
  assert.doesNotMatch(refreshSource, /git push\s+-f|--force/)
  // Bot delivery: the workflow never reads the refresh PAT (it stays
  // watchdog-dispatch only), and it dispatches the validation workflows
  // explicitly because a GITHUB_TOKEN-created PR never triggers
  // pull_request workflows.
  assert.doesNotMatch(refreshSource, /secrets\.REST_UPSTREAM_REFRESH_PAT/)
  assert.match(delivery.run, /dispatch-pr-validation\.js/)
  assert.match(delivery.run, /localized-docs-validate\.yml/)
})

test('the refresh workflow stages the whole CLI meta tree after the publication contract', () => {
  const refreshJob = refresh.jobs.refresh
  const apply = stepNamed(refreshJob, 'Resolve and apply the pin bump')
  const publication = stepNamed(refreshJob, 'Run the CLI publication contract')
  const stage = stepNamed(refreshJob, 'Stage the pin bump and check whitespace')
  assert.match(apply.run, /git status --porcelain -- "\$meta"/)
  assert.equal(publication.run.trim(), 'pnpm test:cli-publication-contract')
  assert.match(stage.run, /git add "\$META"/)
  assert.match(stage.run, /packages\/docs-tooling\/src\/reference\/cli\/meta/)
  assert.ok(indexOfStep(refreshJob.steps, 'Run the CLI publication contract') < indexOfStep(refreshJob.steps, 'Stage the pin bump and check whitespace'))
})

test('the CLI refresh script parses the agent mode, limits and replay artifact flags', () => {
  const {parseArgs} = require('./refresh')
  const parsed = parseArgs([
    '--agent-mode', 'proposals',
    '--agent-max-items', '7',
    '--agent-deadline-ms', '9000',
    '--agent-decisions', 'tmp/cli-upstream-refresh/agent-decisions.jsonl',
  ])
  assert.equal(parsed.agentMode, 'proposals')
  assert.equal(parsed.agentMaxItems, '7')
  assert.equal(parsed.agentDeadlineMs, '9000')
  assert.equal(parsed.agentDecisions, 'tmp/cli-upstream-refresh/agent-decisions.jsonl')
})

test('the refresh workflow exposes the prose agent mode/max-items inputs, vars and shared provider chain', () => {
  const refreshJob = refresh.jobs.refresh
  const inputs = refresh.on.workflow_dispatch.inputs
  assert.equal(inputs.agent_mode.type, 'choice')
  assert.equal(inputs.agent_mode.default, 'default')
  assert.deepEqual(inputs.agent_mode.options, ['default', 'off', 'proposals', 'apply'])
  assert.equal(inputs.agent_max_items.type, 'string')
  assert.equal(inputs.agent_max_items.default, '')

  const resolver = stepNamed(refreshJob, 'Resolve the agent stage mode')
  assert.equal(resolver.id, 'agent')
  assert.equal(resolver.env.AGENT_MODE_INPUT, "${{ inputs.agent_mode || 'default' }}")
  assert.equal(resolver.env.AGENT_MODE_VAR, "${{ vars.CLI_UPSTREAM_AGENT_MODE || '' }}")
  assert.equal(resolver.env.AGENT_MAX_ITEMS_INPUT, "${{ inputs.agent_max_items || '' }}")
  assert.equal(resolver.env.AGENT_MAX_ITEMS_VAR, "${{ vars.CLI_UPSTREAM_AGENT_MAX_ITEMS || '' }}")
  assert.match(resolver.run, /''\|default\) mode="\$\{AGENT_MODE_VAR:-off\}"/)
  assert.match(resolver.run, /off\|proposals\|apply\)/)
  assert.doesNotMatch(resolver.run, /\$\{\{/)
  assert.ok(indexOfStep(refreshJob.steps, 'Resolve the agent stage mode') < indexOfStep(refreshJob.steps, 'Resolve and apply the pin bump'))

  const apply = stepNamed(refreshJob, 'Resolve and apply the pin bump')
  assert.equal(apply.env.CLI_UPSTREAM_AGENT_MODE, '${{ steps.agent.outputs.mode }}')
  assert.equal(apply.env.CLI_UPSTREAM_AGENT_MAX_ITEMS, '${{ steps.agent.outputs.max_items }}')
  assert.equal(apply.env.AGENTIC_PROVIDER_API_KEY, '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}')
  assert.equal(apply.env.REST_UPSTREAM_AGENT_MODEL, '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}')
  assert.equal(apply.env.REST_UPSTREAM_AGENT_BASE_URL, '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}')
  assert.match(apply.run, /--agent-mode "\$\{CLI_UPSTREAM_AGENT_MODE:-off\}"/)
  assert.match(apply.run, /args\+=\(--agent-max-items "\$CLI_UPSTREAM_AGENT_MAX_ITEMS"\)/)
  assert.doesNotMatch(apply.run, /\$\{\{\s*inputs\./)
  // Agent artifacts stay in the existing 14-day refresh evidence artifact.
  const upload = stepNamed(refreshJob, 'Upload refresh evidence')
  assert.equal(upload.with.path, 'tmp/cli-upstream-refresh')
  assert.equal(upload.with['retention-days'], 14)
})