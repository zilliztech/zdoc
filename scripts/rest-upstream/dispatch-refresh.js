#!/usr/bin/env node
'use strict'

// REST lane adapter on the shared upstream dispatch engine (design/14 §2.2).
// Every lane-neutral judgment — argument parsing, single-flight, 24h backoff,
// TOCTOU re-read, plan schema and the gh dispatch — lives in
// common/upstream/dispatch.js. This file supplies the REST predicates:
//
//   substantive       substantiveCount > 0 (prose-only drift never opens a PR)
//   single flight     rest-upstream-refresh/<source>-<7-40 hex>
//   TOCTOU            master lock's pin.commit === reported head
//   dispatch inputs   -f source=<id> -f base_ref=master -f draft_pr=true

const path = require('node:path')

const {
    FAILURE_BACKOFF_MS,
    branchShapeRegex,
    renderPlanMarkdown: renderSharedPlanMarkdown,
    runDispatch,
    validatePlan: validateSharedPlan,
} = require(path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'dispatch'))
const {laneById} = require(path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'lanes'))

const lane = laneById('rest')

function fail(message) {
    throw new Error(message)
}

const adapter = Object.freeze({
    apiVersionHeader: true,
    githubErrorPrefix: 'GITHUB_API_FAILED',
    // REST trigger contract: every reported id is a lock source, and a
    // drifting source carries the diff-derived substantiveCount.
    validateReport(report, {lockSourceIds}) {
        for (const source of report.sources) {
            if (!lockSourceIds.has(source.id)) fail(`watchdog report source ${source.id} is absent from the lock`)
            // The shared envelope allows head:null for release-pin lanes; the
            // REST lane is commit-pinned, so a missing head is fail-closed here
            // (a corrupted report must never reach the TOCTOU compare).
            if (typeof source.head !== 'string') fail(`watchdog report source ${source.id} carries no head sha`)
            if (source.status === 'drift' && (!Number.isSafeInteger(source.substantiveCount) || source.substantiveCount < 0)) {
                fail(`watchdog report source ${source.id} is drifting but carries no substantiveCount`)
            }
        }
    },
    isSubstantive: source => Number.isSafeInteger(source.substantiveCount) && source.substantiveCount > 0,
    slugOf: source => source.id.toLowerCase(),
    alreadyAtTarget(masterLock, source) {
        const entry = Array.isArray(masterLock?.sources) ? masterLock.sources.find(candidate => candidate?.id === source.id) : undefined
        if (!entry) fail(`GITHUB_API_UNEXPECTED: master lock has no source ${source.id}`)
        return entry?.pin?.commit === source.head
    },
    dispatchInputs: source => [['source', source.id], ['base_ref', 'master'], ['draft_pr', 'true']],
    planDetail: source => ({head: source.head, pin: source.pin, substantiveCount: source.substantiveCount ?? 0}),
    planDetailText: source => `head \`${source.head}\`, pin \`${source.pin}\`, substantive ${source.substantiveCount ?? 0}`,
    planTitle: 'REST upstream auto-refresh dispatch',
    assertDispatchable(source) {
        if (!(source.substantiveCount > 0)) fail(`dispatch plan source ${source.id} is dispatchable without substantive drift`)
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
        process.exitCode = 1
    })
}