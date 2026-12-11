'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')

const {DEFAULT_LOCK, lane, renderWatchdogMarkdown, runWatchdog} = require('./drift-watchdog')
const {reportStatus, validateReport} = require('../../packages/docs-tooling/src/reference/common/upstream/report')
const {loadTerraformUpstreamLock} = require('../../packages/docs-tooling/src/reference/terraform/upstream/terraformUpstreamRelease')

const commit = hex => hex.padEnd(40, '0')

// A tag page for the public repository. `versions` maps tag -> commit hex.
function tagsFetch(versions) {
    const tags = Object.entries(versions).map(([name, sha]) => ({name, commit: {sha: commit(sha)}}))
    return async url => {
        assert.match(String(url), /\/repos\/zilliztech\/terraform-provider-zillizcloud\/tags/)
        return {
            ok: true,
            status: 200,
            headers: new Map(),
            json: async () => tags,
        }
    }
}

test('the committed lock is the default scan target', () => {
    assert.equal(fs.existsSync(DEFAULT_LOCK), true)
    assert.equal(lane.id, 'terraform')
})

test('a newer stable release is drift data with a new-release record', async () => {
    const report = await runWatchdog({fetchImpl: tagsFetch({'v0.6.47': '9', 'v0.6.48': '8', 'v0.6.49-rc1': '7'})})
    validateReport(report, {lane})
    const source = report.sources[0]
    assert.equal(source.status, 'drift')
    assert.deepEqual(source.drift, {kind: 'new-release', from: '0.6.47', to: '0.6.48'})
    assert.equal(source.head, commit('8'))
    assert.equal(source.details.latestStableRelease.tag, 'v0.6.48')
    assert.equal(source.details.latestPreRelease.tag, 'v0.6.49-rc1')
    assert.equal(reportStatus(report), 'fail')
})

test('the current pin is no-drift even with a newer release candidate', async () => {
    const report = await runWatchdog({fetchImpl: tagsFetch({'v0.6.47': '9', 'v0.6.48-rc1': '7', 'v0.6.46': '6'})})
    validateReport(report, {lane})
    const source = report.sources[0]
    assert.equal(source.status, 'no-drift')
    assert.equal(source.drift, undefined)
    assert.equal(source.details.latestPreRelease.tag, 'v0.6.48-rc1')
    assert.equal(reportStatus(report), 'success')
    assert.doesNotMatch(renderWatchdogMarkdown(report), /action:/)
    assert.match(renderWatchdogMarkdown(report), /release candidate 0\.6\.48-rc1/)
})

test('drift markdown names the refresh action', async () => {
    const report = await runWatchdog({fetchImpl: tagsFetch({'v0.6.47': '9', 'v0.6.48': '8'})})
    const markdown = renderWatchdogMarkdown(report)
    assert.match(markdown, /status: \*\*fail\*\*/)
    assert.match(markdown, /pin: 0\.6\.47/)
    assert.match(markdown, /stable release 0\.6\.48 is newer than the pin/)
})

test('a real scan failure is an error, not drift data', async () => {
    const fetchImpl = async () => ({ok: false, status: 502, headers: new Map()})
    await assert.rejects(() => runWatchdog({fetchImpl}), /TERRAFORM_UPSTREAM_GITHUB_API_FAILED/)
})

test('the report carries the lane id, the pinned commit and the release head', async () => {
    const report = await runWatchdog({fetchImpl: tagsFetch({'v0.6.47': 'abcdef'})})
    assert.equal(report.lane, 'terraform')
    assert.equal(report.schemaVersion, '2.0')
    // `pin` is the committed lock's tag commit; `head` is the newest stable
    // tag's commit from the public repository listing.
    assert.equal(report.sources[0].pin, loadTerraformUpstreamLock(DEFAULT_LOCK).source.pin.commit)
    assert.equal(report.sources[0].head, commit('abcdef'))
    assert.equal(report.sources[0].repository, 'zilliztech/terraform-provider-zillizcloud')
    assert.equal(report.sources[0].trackedRef, 'v0.6.47')
})
