'use strict'

// Shape assertions for the P1 terraform watchdog workflow. The lane is
// deliberately not registered in common/upstream/lanes.js until both of its
// workflows exist (P2), so the shared lane contract does not cover this file
// yet — these assertions hold the P1 workflow to the same uniform shape until
// registration takes over, and the disjoint-cron rule is checked against the
// registered lanes so the schedule never collides with them.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const {LANES} = require('../../packages/docs-tooling/src/reference/common/upstream/lanes')

const ROOT = path.resolve(__dirname, '..', '..')
const WORKFLOW = path.join(ROOT, '.github', 'workflows', 'terraform-upstream-drift-watchdog.yml')
const WATCHDOG_DIR = 'tmp/terraform-upstream-watchdog'
const LOCK_PATH = 'packages/docs-tooling/src/reference/terraform/meta/upstream/terraform-upstream-lock.json'

function loadWorkflow() {
    return yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
}

test('the P1 watchdog keeps the shared lane shape (minus dispatch)', () => {
    const source = fs.readFileSync(WORKFLOW, 'utf8')
    const workflow = loadWorkflow()
    const job = workflow.jobs.watchdog
    assert.ok(job, 'the watchdog workflow keeps its single watchdog job')
    assert.deepEqual(workflow.permissions, {contents: 'read'})
    assert.doesNotMatch(source, /git push/)
    const triggers = workflow.on ?? workflow[true]
    assert.equal((triggers?.schedule ?? []).length, 1, 'one daily schedule')

    const steps = job.steps
    const scanIndex = steps.findIndex(step => step.id === 'scan')
    const verifyIndex = steps.findIndex(step => String(step.run || '').includes('verifyTerraformSkeleton.js'))
    const uploadIndex = steps.findIndex(step => String(step.uses || '').startsWith('actions/upload-artifact'))
    const summaryIndex = steps.findIndex(step => String(step.run || '').includes('GITHUB_STEP_SUMMARY'))
    assert.ok(scanIndex >= 0, 'a scan step exists')
    assert.ok(verifyIndex > scanIndex, 'the skeleton gate runs after the scan')
    assert.ok(uploadIndex > verifyIndex && summaryIndex > uploadIndex, 'evidence uploads before the summary')

    assert.equal(steps[scanIndex]['continue-on-error'], undefined, 'the scan step must fail the job on a real error')
    assert.match(String(steps[scanIndex].run), new RegExp(`drift-watchdog\\.js --out ${WATCHDOG_DIR.replace(/\//g, '\\/')}`))
    assert.equal(String(steps[verifyIndex].if), '${{ always() }}', 'the skeleton gate runs even after a scan failure')
    assert.match(String(steps[verifyIndex].run), new RegExp(`--lock ${LOCK_PATH.replace(/\//g, '\\/')}`))
    assert.match(String(steps[verifyIndex].run), /--platform linux_amd64/)

    const upload = steps[uploadIndex]
    assert.match(String(upload.if), /always\(\)/)
    assert.match(String(upload.if), /hashFiles\(/)
    assert.equal(upload.with.name, `terraform-upstream-drift-\${{ github.run_id }}`)
    assert.equal(upload.with['if-no-files-found'], 'error')
    assert.equal(steps[summaryIndex].if, '${{ always() }}')
    assert.match(String(steps[summaryIndex].run), /watchdog-report\.md/)
    assert.match(String(steps[summaryIndex].run), /skeleton-verify\.md/)
})

test('the workflow never interpolates dispatch inputs into the shell', () => {
    const workflow = loadWorkflow()
    for (const [jobName, job] of Object.entries(workflow.jobs ?? {})) {
        for (const step of job.steps ?? []) {
            if (typeof step.run !== 'string') continue
            assert.doesNotMatch(
                step.run,
                /\$\{\{\s*(github\.event\.)?inputs\./,
                `${jobName} / ${step.name ?? '(unnamed step)'} interpolates an input into the shell`,
            )
        }
    }
})

test('the daily schedule stays disjoint from the registered lanes', () => {
    const cron = (loadWorkflow().on ?? loadWorkflow()[true]).schedule[0].cron
    for (const laneEntry of Object.values(LANES)) {
        const other = yaml.load(fs.readFileSync(path.join(ROOT, '.github/workflows', laneEntry.watchdogWorkflow), 'utf8'))
        const otherCron = (other.on ?? other[true]).schedule[0].cron
        assert.notEqual(cron, otherCron, `collides with ${laneEntry.id} at ${otherCron}`)
    }
})
