'use strict'

// cloud-sdk dispatch adapter tests (P1 shadow shape). The shared engine owns
// single-flight/backoff/TOCTOU; these tests pin the lane predicates and the
// shadow contract (no dispatch path exists at P1).

const assert = require('node:assert/strict')
const path = require('node:path')
const test = require('node:test')

const {
    adapter,
    lane,
    refreshBranchRegex,
    validatePlan,
} = require('../../../../../../scripts/cloud-sdk-upstream/dispatch-refresh')

test('the shadow lane descriptor names the P2 workflow and kill switch', () => {
    assert.equal(lane.id, 'cloud-sdk')
    assert.equal(lane.refreshWorkflow, 'cloud-sdk-upstream-refresh.yml')
    assert.equal(lane.branchPrefix, 'cloud-sdk-upstream-refresh')
    assert.equal(lane.killSwitchVar, 'CLOUD_SDK_UPSTREAM_AUTO_REFRESH_DISABLED')
})

test('the branch shape matches the lane prefix and a 7-40 hex commit suffix', () => {
    // branchShapeRegex builds `<prefix>/<slug>-<7..40 hex>`; the caller passes
    // the slug *without* the commit (dispatch appends it).
    assert.match('cloud-sdk-upstream-refresh/zilliz-sdk-ec51f7a', refreshBranchRegex('zilliz-sdk'))
    assert.doesNotMatch('cloud-sdk-upstream-refresh/zilliz-sdk', refreshBranchRegex('zilliz-sdk'))
    assert.doesNotMatch('terraform-upstream-refresh/zilliz-sdk-ec51f7a', refreshBranchRegex('zilliz-sdk'))
})

test('validateReport rejects a source absent from the lock or a drifting pair without from/to', () => {
    const lockSourceIds = new Set(['zilliz-sdk'])
    assert.throws(
        () => adapter.validateReport({sources: [{id: 'ghost', pin: 'a'.repeat(40), status: 'no-drift'}]}, {lockSourceIds}),
        /absent from the lock/,
    )
    assert.throws(
        () => adapter.validateReport({sources: [{id: 'zilliz-sdk', pin: 'a'.repeat(40), status: 'drift', drift: {from: '0.1.2'}}]}, {lockSourceIds}),
        /no from\/to release pair/,
    )
    assert.doesNotThrow(() => adapter.validateReport({
        sources: [{id: 'zilliz-sdk', pin: 'a'.repeat(40), status: 'drift', drift: {from: '0.1.2', to: '0.2.0'}}],
    }, {lockSourceIds}))
})

test('alreadyAtTarget compares the master lock release version', () => {
    const source = {id: 'zilliz-sdk', drift: {to: '0.2.0'}}
    assert.equal(adapter.alreadyAtTarget({source: {id: 'zilliz-sdk', release: {version: '0.2.0'}}}, source), true)
    assert.equal(adapter.alreadyAtTarget({source: {id: 'zilliz-sdk', release: {version: '0.1.2'}}}, source), false)
    assert.throws(() => adapter.alreadyAtTarget({source: {id: 'other', release: {version: '0.2.0'}}}, source), /has no source/)
})

test('dispatchInputs carry the P2 refresh contract inputs', () => {
    const inputs = adapter.dispatchInputs({id: 'zilliz-sdk', drift: {to: '0.2.0'}})
    assert.deepEqual(inputs, [
        ['source', 'zilliz-sdk'],
        ['release', '0.2.0'],
        ['base_ref', 'master'],
        ['draft_pr', 'true'],
    ])
})

test('a plan entry without a target release is rejected as dispatchable', () => {
    assert.throws(
        () => validatePlan({
            schemaVersion: 2,
            lane: 'cloud-sdk',
            verification: 'full',
            sources: [{id: 'zilliz-sdk', dispatchable: true, reason: 'drift-with-no-open-refresh-pr'}],
        }),
        /without a target release/,
    )
    // A well-formed shadow skip plan validates.
    assert.doesNotThrow(() => validatePlan({
        schemaVersion: 2,
        lane: 'cloud-sdk',
        sources: [{id: 'zilliz-sdk', dispatchable: false, reason: 'no-drift'}],
    }))
})
