#!/usr/bin/env node
'use strict'

// cloud-sdk lane adapter on the shared upstream dispatch engine (design/13
// §5.4, design/14 §2.2), P1 shadow mode.
//
// Every lane-neutral judgment — argument parsing, single-flight, 24h backoff,
// TOCTOU re-read, plan schema and the gh dispatch — lives in
// common/upstream/dispatch.js. This file supplies the release-pin predicates:
//
//   substantive       always: a newer stable release is the action signal
//   single flight     cloud-sdk-upstream-refresh/zilliz-sdk-<7-40 hex>
//   TOCTOU            master lock's source.release.version === reported target
//   dispatch inputs   -f source=zilliz-sdk -f release=<to> -f base_ref=master -f draft_pr=true
//
// P1 runs it as a SHADOW: the refresh workflow does not exist yet, so the
// workflow always computes the plan (kill switch set) and never dispatches.
// P2 registers the lane and the refresh workflow, and the same adapter turns
// into the live dispatch path.

const path = require('node:path')

const {
    FAILURE_BACKOFF_MS,
    branchShapeRegex,
    renderPlanMarkdown: renderSharedPlanMarkdown,
    runDispatch,
    validatePlan: validateSharedPlan,
} = require(path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'dispatch'))

// Local lane descriptor (P1 shadow): the registry entry lands at P2 together
// with the refresh workflow the lane contract requires.
const lane = Object.freeze({
    id: 'cloud-sdk',
    displayName: 'cloud-sdk',
    branchPrefix: 'cloud-sdk-upstream-refresh',
    refreshWorkflow: 'cloud-sdk-upstream-refresh.yml',
    killSwitchVar: 'CLOUD_SDK_UPSTREAM_AUTO_REFRESH_DISABLED',
})

function fail(message) {
    throw new Error(message)
}

const adapter = Object.freeze({
    apiVersionHeader: true,
    githubErrorPrefix: 'CLOUD_SDK_UPSTREAM_GITHUB_API_FAILED',
    validateReport(report, {lockSourceIds}) {
        for (const source of report.sources) {
            if (!lockSourceIds.has(source.id)) fail(`watchdog report source ${source.id} is absent from the lock`)
            if (typeof source.pin !== 'string' || source.pin.length === 0) fail(`watchdog report source ${source.id} carries no pin commit`)
            if (source.status === 'drift') {
                const {from, to} = source.drift ?? {}
                if (typeof from !== 'string' || from.length === 0 || typeof to !== 'string' || to.length === 0) {
                    fail(`watchdog report source ${source.id} is drifting but carries no from/to release pair`)
                }
            }
        }
    },
    isSubstantive: () => true,
    slugOf: source => source.id.toLowerCase(),
    alreadyAtTarget(masterLock, source) {
        const entry = masterLock?.source
        if (!entry || entry.id !== source.id) {
            fail(`CLOUD_SDK_UPSTREAM_GITHUB_API_FAILED: master lock has no source ${source.id}`)
        }
        return entry?.release?.version === source.drift?.to
    },
    dispatchInputs: source => [['source', source.id], ['release', source.drift.to], ['base_ref', 'master'], ['draft_pr', 'true']],
    planDetail: source => (source.drift
        ? {from: source.drift.from, to: source.drift.to}
        : {pinRelease: source.details?.pinRelease?.version}),
    planDetailText: source => (typeof source.to === 'string'
        ? `release \`${source.from}\` -> \`${source.to}\``
        : `release \`${source.pinRelease}\` current`),
    planTitle: 'cloud-sdk upstream auto-refresh dispatch plan (P1 shadow)',
    assertDispatchable(source) {
        if (typeof source.to !== 'string' || source.to.length === 0) {
            fail(`dispatch plan source ${source.id} is dispatchable without a target release`)
        }
    },
})

function refreshBranchRegex(slug) {
    return branchShapeRegex(lane.branchPrefix, slug)
}

function validatePlan(plan) {
    return validateSharedPlan(plan, {assertDispatchable: adapter.assertDispatchable})
}

function renderPlanMarkdown(plan) {
    return renderSharedPlanMarkdown(plan, {title: adapter.planTitle, detailOf: adapter.planDetailText})
}

async function run(options = {}) {
    return runDispatch({lane, adapter, ...options})
}

module.exports = {
    FAILURE_BACKOFF_MS,
    adapter,
    lane,
    refreshBranchRegex,
    renderPlanMarkdown,
    run,
    validatePlan,
}

if (require.main === module) {
    run().then(result => {
        console.log(result.summary)
    }).catch(error => {
        console.error(String(error?.message || error))
        if (error?.stderr) console.error(String(error.stderr).trimEnd())
        process.exitCode = 1
    })
}
