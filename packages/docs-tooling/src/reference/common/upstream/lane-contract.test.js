'use strict'

// Uniform workflow shape for every registered lane (design/14 §3.4). The
// registry is the single list of lanes; a lane that registers is covered here
// automatically, which is what keeps four lanes from drifting apart.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const {LANES} = require('./lanes')

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..')

function load(file) {
  return yaml.load(fs.readFileSync(path.join(ROOT, file), 'utf8'))
}

function indexOfStep(steps, predicate) {
  return steps.findIndex(predicate)
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

for (const [laneId, lane] of Object.entries(LANES)) {
  test(`lane ${laneId}: the watchdog workflow follows the shared shape`, () => {
    const source = fs.readFileSync(path.join(ROOT, `.github/workflows/${lane.watchdogWorkflow}`), 'utf8')
    const workflow = load(`.github/workflows/${lane.watchdogWorkflow}`)
    const job = workflow.jobs.watchdog
    assert.ok(job, 'the watchdog workflow keeps its single watchdog job')
    assert.equal(typeof job['timeout-minutes'], 'number')
    assert.deepEqual(workflow.permissions, {contents: 'read'})
    assert.doesNotMatch(source, /git push/)
    const triggers = workflow.on ?? workflow[true]
    assert.equal((triggers?.schedule ?? []).length, 1, 'one daily schedule')

    const steps = job.steps
    const scanIndex = indexOfStep(steps, step => step.id === 'scan')
    const dispatchIndex = indexOfStep(steps, step => step.id === 'dispatch')
    const uploadIndex = indexOfStep(steps, step => String(step.uses || '').startsWith('actions/upload-artifact'))
    const summaryIndex = indexOfStep(steps, step => String(step.run || '').includes('GITHUB_STEP_SUMMARY'))
    assert.ok(scanIndex >= 0 && dispatchIndex > scanIndex, 'dispatch runs after the scan')
    assert.ok(uploadIndex > dispatchIndex && summaryIndex > uploadIndex, 'the plan rides the artifact upload before the summary')

    const dispatch = steps[dispatchIndex]
    assert.equal(dispatch.if, "${{ steps.scan.conclusion == 'success' }}")
    assert.equal(dispatch.env.GH_TOKEN, `\${{ secrets.${lane.patSecret} }}`)
    assert.equal(dispatch.env[lane.killSwitchVar], `\${{ vars.${lane.killSwitchVar} || '' }}`)
    const run = String(dispatch.run)
    assert.equal(steps[scanIndex]['continue-on-error'], undefined, 'the scan step must fail the job on a real error')
    assert.match(run, new RegExp(`--report ${escapeRegExp(lane.driftDir)}/watchdog-report\\.json`))
    assert.match(run, new RegExp(`--lock ${escapeRegExp(lane.lockPath)}`))
    assert.match(run, new RegExp(`--out ${escapeRegExp(lane.driftDir)}/dispatch-plan\\.json`))
    assert.match(run, /--token-env GH_TOKEN/)
    assert.match(run, /args\+=\(--execute\)/)
    assert.match(run, new RegExp(`${lane.killSwitchVar} is set; the dispatch plan is computed but nothing is dispatched`))
    assert.match(run, new RegExp(`${lane.patSecret} is not configured`))

    const upload = steps[uploadIndex]
    assert.match(String(upload.if), /always\(\)/)
    assert.match(String(upload.if), /hashFiles\(/)
    assert.equal(upload.with.name, `${lane.driftArtifact}-\${{ github.run_id }}`)
    assert.equal(steps[summaryIndex].if, '${{ always() }}')
    assert.match(String(steps[summaryIndex].run), /dispatch-plan\.md/)
  })

  test(`lane ${laneId}: the refresh workflow follows the shared shape`, () => {
    const source = fs.readFileSync(path.join(ROOT, `.github/workflows/${lane.refreshWorkflow}`), 'utf8')
    const workflow = load(`.github/workflows/${lane.refreshWorkflow}`)
    assert.deepEqual(Object.keys(workflow.jobs), ['gate', 'refresh'])
    const triggers = workflow.on ?? workflow[true]
    assert.deepEqual(Object.keys(triggers), ['workflow_dispatch'], 'refresh is dispatch-only')
    const inputs = triggers.workflow_dispatch.inputs
    assert.equal(inputs.source.required, true)
    assert.equal(inputs.base_ref.required, true)
    assert.equal(inputs.base_ref.default, 'master')
    assert.equal(inputs.draft_pr.required, true)
    assert.equal(inputs.draft_pr.default, true)

    const gate = workflow.jobs.gate
    assert.equal(typeof gate['timeout-minutes'], 'number')
    assert.match(String(gate.steps[0].run), /gh pr list --repo "\$GITHUB_REPOSITORY" --state open --limit 500 --json headRefName/)
    assert.match(String(gate.steps[0].run), new RegExp(lane.branchPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.equal(workflow.jobs.refresh.needs, 'gate')
    assert.equal(workflow.jobs.refresh.if, "${{ needs.gate.outputs.proceed == 'true' }}")

    assert.match(source, new RegExp(lane.branchPrefix), 'the branch prefix is the single naming source')
    assert.match(source, new RegExp(`--label '?${lane.prLabel}'?`))
    assert.doesNotMatch(source, /git push\s+-f|--force/)
    // The delivery credential is part of the lane contract: a PAT-delivered
    // lane names the secret exactly once, in its final delivery step; the
    // bot-delivered lane rides the repo-scoped GITHUB_TOKEN and never reads
    // the PAT (which stays watchdog-dispatch only).
    const deliverStep = workflow.jobs.refresh.steps.find(step => /gh pr create/.test(String(step.run || '')))
    assert.ok(deliverStep, 'the refresh workflow must open its PR in a dedicated step')
    const deliverRun = String(deliverStep.run || '')
    const rearmIndex = deliverRun.indexOf('packages/docs-tooling/src/reference/common/upstream/delivery.js rearm')
    const pushIndex = deliverRun.indexOf('git push ')
    assert.ok(rearmIndex >= 0, 'the refresh delivery step must use the shared delivery/rearm helper')
    assert.ok(pushIndex > rearmIndex, 'the shared rearm helper must run before the branch push')
    assert.match(deliverRun, /--repository "\$GITHUB_REPOSITORY"/)
    assert.match(deliverRun, /--branch "\$branch"/)
    assert.match(deliverRun, /--mode delete-stale-when-no-open-pr/)
    assert.match(deliverRun, /--token-env GITHUB_TOKEN/)
    if (lane.refreshDeliveryToken === 'github-token') {
      assert.equal(deliverStep.env.GITHUB_TOKEN, '${{ github.token }}')
      assert.doesNotMatch(source, new RegExp(`secrets\\.${lane.patSecret}`))
    } else {
      assert.equal((source.match(new RegExp(`secrets\\.${lane.patSecret}`, 'g')) || []).length, 1)
      assert.ok(Object.values(deliverStep.env || {}).includes(`\${{ secrets.${lane.patSecret} }}`))
    }
  })

  test(`lane ${laneId}: the refresh workflow stages the whole meta tree`, () => {
    const source = fs.readFileSync(path.join(ROOT, `.github/workflows/${lane.refreshWorkflow}`), 'utf8')
    const metaRoot = lane.lockPath.replace(/\/upstream\/[^/]+$/, '')
    if (laneId === 'rest') {
      assert.match(source, new RegExp(`git add ${escapeRegExp(metaRoot)}`))
      assert.match(source, new RegExp(`git status --porcelain -- ${escapeRegExp(metaRoot)}`))
      return
    }
    assert.match(source, /git status --porcelain -- "\$meta"/)
    assert.match(source, new RegExp(`meta=${escapeRegExp(metaRoot)}`))
    assert.match(source, /git add "\$META"/)
  })

  // Untrusted dispatch inputs must reach the shell through env. A run block
  // that substitutes ${{ inputs.* }} directly lets a quote break out and run
  // before the commit/delivery steps, which hold the PAT.
  test(`lane ${laneId}: workflow scripts never interpolate dispatch inputs`, () => {
    for (const file of [`.github/workflows/${lane.watchdogWorkflow}`, `.github/workflows/${lane.refreshWorkflow}`]) {
      const workflow = load(file)
      for (const [jobName, job] of Object.entries(workflow.jobs ?? {})) {
        for (const step of job.steps ?? []) {
          if (typeof step.run !== 'string') continue
          assert.doesNotMatch(
            step.run,
            /\$\{\{\s*(github\.event\.)?inputs\./,
            `${file}: ${jobName} / ${step.name ?? '(unnamed step)'} interpolates an input into the shell; pass it through env instead`,
          )
        }
      }
    }
  })
}

test('the registered lanes keep disjoint daily schedules', () => {
  const crons = Object.values(LANES).map(lane => {
    const workflow = load(`.github/workflows/${lane.watchdogWorkflow}`)
    const triggers = workflow.on ?? workflow[true]
    return triggers.schedule[0].cron
  })
  assert.equal(new Set(crons).size, crons.length)
})
