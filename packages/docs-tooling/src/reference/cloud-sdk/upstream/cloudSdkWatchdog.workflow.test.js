'use strict'

// Workflow shape test for the cloud-sdk P1 watchdog.
//
// The lane is deliberately NOT registered in common/upstream/lanes.js at P1:
// registration obliges a refresh workflow by lane-contract (design/14 §5), and
// the refresh lane is P2. This test therefore pins the same invariants
// lane-contract would — and it retires when P2 registers the lane and the
// shared contract takes over (terraform P1 §4.3.2 precedent).

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

// packages/docs-tooling/src/reference/cloud-sdk/upstream -> repo root is six up
const ROOT = path.join(__dirname, '..', '..', '..', '..', '..', '..')
const WORKFLOW = path.join(ROOT, '.github', 'workflows', 'cloud-sdk-upstream-drift-watchdog.yml')
const source = fs.readFileSync(WORKFLOW, 'utf8')

// The lanes that already hold schedule slots (design/14 §3.4).
const EXISTING_CRONS = ['17 4 * * *', '43 4 * * *', '31 5 * * *']

test('the watchdog is scheduled on a disjoint daily slot', () => {
    const crons = [...source.matchAll(/^\s+- cron: '([^']+)'$/gm)].map(match => match[1])
    assert.deepEqual(crons, ['57 5 * * *'], 'exactly one schedule, the design/15 §11.3 slot')
    for (const existing of EXISTING_CRONS) {
        assert.notEqual(crons[0], existing, `slot collides with ${existing}`)
    }
    assert.match(source, /^  workflow_dispatch:$/m, 'manual dispatch stays available')
})

test('the watchdog job is read-only and cancellable-free', () => {
    assert.match(source, /^permissions:\n  contents: read$/m)
    assert.doesNotMatch(source, /contents: write/)
    assert.match(source, /^concurrency:\n  group: cloud-sdk-upstream-drift-watchdog\n  cancel-in-progress: false$/m)
    assert.doesNotMatch(source, /persist-credentials: true/)
})

test('the scan step rides the private-repo token fallback chain', () => {
    const scan = source.slice(source.indexOf('id: scan'), source.indexOf('id: dispatch'))
    assert.match(scan, /CLOUD_SDK_UPSTREAM_GITHUB_TOKEN: \$\{\{ secrets\.CLOUD_SDK_UPSTREAM_GITHUB_TOKEN \|\| secrets\.REST_UPSTREAM_GITHUB_TOKEN \|\| secrets\.PRODUCT_DOC_LINKS_GITHUB_TOKEN \}\}/)
    assert.match(scan, /node scripts\/cloud-sdk-upstream\/drift-watchdog\.js --out tmp\/cloud-sdk-upstream-watchdog/)
})

test('P1 dispatch is a pinned shadow: the plan is computed, nothing dispatches', () => {
    const dispatch = source.slice(source.indexOf('id: dispatch'), source.indexOf('id: verify'))
    // The kill switch is pinned in the workflow regardless of the repo variable.
    assert.match(dispatch, /CLOUD_SDK_UPSTREAM_AUTO_REFRESH_DISABLED: '1'/)
    assert.doesNotMatch(dispatch, /--execute/)
    assert.doesNotMatch(dispatch, /GH_TOKEN/)
    assert.match(dispatch, /dispatch-refresh\.js/)
    assert.match(dispatch, /--report tmp\/cloud-sdk-upstream-watchdog\/watchdog-report\.json/)
    assert.match(dispatch, /--out tmp\/cloud-sdk-upstream-watchdog\/dispatch-plan\.json/)
})

test('the reproducibility gate runs after a scan failure too', () => {
    const verify = source.slice(source.indexOf('id: verify'))
    assert.match(verify, /if: \$\{\{ always\(\) \}\}/)
    assert.match(verify, /node packages\/docs-tooling\/src\/reference\/cloud-sdk\/upstream\/cloudSdkSkeleton\.js/)
    assert.match(verify, /--lock packages\/docs-tooling\/src\/reference\/cloud-sdk\/meta\/upstream\/cloud-sdk-upstream-lock\.json/)
})

test('evidence uploads and the step summary are unconditional', () => {
    assert.match(source, /uses: actions\/upload-artifact@v6/)
    assert.match(source, /name: cloud-sdk-upstream-drift-\$\{\{ github\.run_id \}\}/)
    assert.match(source, /if: \$\{\{ always\(\) && hashFiles\('tmp\/cloud-sdk-upstream-watchdog\/\*\*'\) != '' \}\}/)
    assert.match(source, /cat "\$out\/\$fragment" >> "\$GITHUB_STEP_SUMMARY"/)
})

test('the lane suite runs before the network scan', () => {
    const suite = source.indexOf('pnpm test:cloud-sdk-upstream')
    const scan = source.indexOf('id: scan')
    assert.ok(suite > 0 && suite < scan, 'the offline suite gates the network step')
})

test('the step summary reports each evidence fragment independently', () => {
    const summary = source.slice(source.indexOf('name: Append report to step summary'))
    // A failed scan leaves no watchdog report; the gate's evidence must still
    // reach the summary, so no fragment may gate another.
    assert.doesNotMatch(summary, /exit 0/)
    for (const fragment of ['watchdog-report.md', 'dispatch-plan.md', 'skeleton-verify.md']) {
        assert.ok(summary.includes(fragment), `${fragment} is appended when present`)
    }
    assert.match(summary, /\[ -f "\$out\/\$fragment" \]/)
})
