'use strict'

// Shared delivery/rearm wiring for the shared-docs git-writing workflows
// (US-01 / unified self-production plan PR-1). The deterministic refresh and
// discovery branches are reused across runs; the shared helper deletes a
// stale branch only when it has no open PR and is invoked before the fresh
// push so every lane has one rearm contract.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const ROOT = path.resolve(__dirname, '../..')

const DELIVERY_STEPS = Object.freeze([
  {file: 'shared-docs-cloud-discovery.yml', job: 'discover', step: 'Deliver the config proposal as a draft PR'},
  {file: 'shared-docs-cloud-pages-refresh.yml', job: 'lane', step: 'Deliver the refresh as a PR'},
  {file: 'shared-docs-cloud-pages-register.yml', job: 'register', step: 'Register the staged pages that are still missing from manual.yaml'},
  {file: 'shared-docs-manual-update.yml', job: 'lane', step: 'Deliver the candidate as a PR'},
  {file: 'shared-docs-manual-update.yml', job: 'lane', step: 'Deliver the deferred-addition revival as a PR'},
])

function loadWorkflow(file) {
  return yaml.load(fs.readFileSync(path.join(ROOT, '.github/workflows', file), 'utf8'))
}

function stepNamed(workflow, job, name) {
  return workflow.jobs[job].steps.find(step => step.name === name)
}

for (const {file, job, step} of DELIVERY_STEPS) {
  test(`${file}: delivery routes deterministic stale-branch rearm through the shared helper before pushing`, () => {
    const workflow = loadWorkflow(file)
    const delivery = stepNamed(workflow, job, step)
    assert.ok(delivery, `${file}: delivery step must exist`)
    const run = String(delivery.run || '')
    const rearmIndex = run.indexOf('packages/docs-tooling/src/reference/common/upstream/delivery.js rearm')
    assert.ok(rearmIndex >= 0, `${file}: delivery must call the shared delivery rearm helper`)
    assert.match(run, /--repository "\$GITHUB_REPOSITORY"/)
    assert.match(run, /--branch "\$branch"/)
    assert.match(run, /--mode delete-stale-when-no-open-pr/)
    assert.match(run, /--token-env GITHUB_TOKEN/)
    const push = /git push\s+"[^"]*"\s+"HEAD:refs\/heads\/\$branch"/.exec(run)
    assert.ok(push, `${file}: delivery must keep its non-forceful branch push`)
    assert.ok(push.index > rearmIndex, `${file}: the shared rearm helper must run before the branch push`)
    assert.doesNotMatch(run, /git push --delete/, `${file}: stale-branch deletion must not be duplicated inline`)
    assert.doesNotMatch(run, /open_for_branch=/, `${file}: delivery must not duplicate the open-PR branch query inline`)
    assert.equal(delivery.env.GITHUB_TOKEN, '${{ github.token }}')
    assert.equal(delivery.env.GH_TOKEN, '${{ github.token }}')
  })
}

test('register workflow delivers a Draft PR with the shared cloud-pages label through the shared rearm helper', () => {
  const workflow = loadWorkflow('shared-docs-cloud-pages-register.yml')
  const register = stepNamed(workflow, 'register', 'Register the staged pages that are still missing from manual.yaml')
  const run = String(register.run || '')
  assert.match(run, /gh label create shared-docs-cloud-pages/)
  const create = /gh pr create[\s\S]*?--body-file "\$RUNNER_TEMP\/registration-pr-body-\$group\.md"[\s\S]*?--label 'shared-docs-cloud-pages'/.exec(run)
  assert.ok(create, 'registration PR must be created with the shared label')
  assert.match(run, /gh pr create[^\n]*--draft|--draft[\s\S]*?gh pr create/, 'registration PR must be a Draft PR')
  const rearm = run.indexOf('packages/docs-tooling/src/reference/common/upstream/delivery.js rearm')
  const push = run.indexOf('git push "$push_url" "HEAD:refs/heads/$branch"')
  assert.ok(rearm >= 0 && push > rearm, 'shared rearm must run before the registration branch push')
  assert.doesNotMatch(run, /gh pr merge|--auto\b/, 'registration delivery must never auto-merge')
})

test('every workflow job that writes shared-docs/<group>/ files joins the unified group lock and groups stay parallel', () => {
  const groupLocked = [
    {file: 'shared-docs-cloud-discovery.yml', job: 'discover'},
    {file: 'shared-docs-cloud-pages-refresh.yml', job: 'lane'},
    {file: 'shared-docs-cloud-pages-register.yml', job: 'register'},
    {file: 'shared-docs-manual-update.yml', job: 'lane'},
  ]
  for (const {file, job} of groupLocked) {
    const workflow = loadWorkflow(file)
    const concurrency = workflow.jobs[job].concurrency
    assert.equal(concurrency?.group, 'shared-docs-group-${{ matrix.group }}', `${file}: ${job} must join the unified group lock`)
    assert.equal(concurrency?.['cancel-in-progress'], false, `${file}: ${job} must queue overlapping group runs`)
    const matrix = workflow.jobs[job].strategy?.matrix
    const matrixSource = JSON.stringify(matrix ?? '')
    assert.ok(matrixSource.includes('fromJSON') || matrix?.group !== undefined, `${file}: ${job} matrix must fan out per group so distinct groups stay parallel`)
    // Workflow-level serialization stays on a distinct prefix to avoid self-deadlock.
    assert.ok(!String(workflow.concurrency?.group ?? '').includes('shared-docs-group-'), `${file}: workflow concurrency must not reuse the per-group lock`)
  }

  const promote = loadWorkflow('shared-docs-promote-guides.yml')
  assert.deepEqual(promote.concurrency, {group: 'shared-docs-group-guides', 'cancel-in-progress': false})

  const adjudicate = loadWorkflow('shared-docs-proposals-adjudicate.yml')
  assert.equal(adjudicate.concurrency, undefined, 'the adjudicate gate must not serialize distinct groups behind a fixed lock')
  assert.equal(/shared-docs-(?:manual|cloud-pages)-lane/.test(JSON.stringify(adjudicate)), false)
  const apply = loadWorkflow('_shared-docs-adjudicate-apply.yml')
  assert.deepEqual(apply.concurrency, {group: '${{ inputs.concurrency_group }}', 'cancel-in-progress': false})
  assert.equal(/shared-docs-(?:manual|cloud-pages)-lane/.test(JSON.stringify(apply)), false)
})

test('shared-docs writers never push or open pull requests against dev', () => {
  const writerFiles = [
    'shared-docs-cloud-discovery.yml',
    'shared-docs-cloud-pages-refresh.yml',
    'shared-docs-cloud-pages-register.yml',
    'shared-docs-manual-update.yml',
    'shared-docs-promote-guides.yml',
    '_shared-docs-adjudicate-apply.yml',
  ]
  for (const file of writerFiles) {
    const source = fs.readFileSync(path.join(ROOT, '.github/workflows', file), 'utf8')
    assert.doesNotMatch(source, /git push[^\n]*(?:refs\/heads\/)?dev\b/, `${file}: must not push dev`)
    assert.doesNotMatch(source, /--base\s+["']?dev\b/, `${file}: must not target dev in a PR`)
    assert.doesNotMatch(source, /refs\/heads\/dev["']?\s*:\s*refs\/heads\//, `${file}: must not push to dev refs`)
  }
})
