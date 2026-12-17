'use strict'

// cloud-sdk watchdog entry-point tests: the scan derives the report from a
// stubbed tag listing, drift never fails (design/14 §3.3), and a scan error
// does.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {lane, renderWatchdogMarkdown, runWatchdog} = require('../../../../../../scripts/cloud-sdk-upstream/drift-watchdog')

const LOCK = path.join(__dirname, '..', 'meta', 'upstream', 'cloud-sdk-upstream-lock.json')

// `commits` maps a tag name to the commit it peels to; the pinned tag defaults
// to the lock's pin so a case only states what it varies.
function tagFetch(names, commits = {}) {
    const {source} = require('./cloudSdkUpstreamRelease').loadCloudSdkUpstreamLock(LOCK)
    const fetchImpl = async () => ({
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => names.map(name => ({
            name,
            commit: {sha: commits[name] ?? (name === source.release.tag ? source.pin.commit : 'a'.repeat(40))},
        })),
    })
    return fetchImpl
}

test('the P1 descriptor is a local lane shape (not the shared registry)', () => {
    assert.equal(lane.id, 'cloud-sdk')
    // P1 deliberately avoids lanes.js: registration would oblige a refresh
    // workflow by lane-contract, and that lands at P2.
    const {laneById} = require('../../common/upstream/lanes')
    assert.throws(() => laneById('cloud-sdk'), /UPSTREAM_LANE_UNKNOWN: cloud-sdk/)
})

test('a pin equal to the newest stable release reports no-drift', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-watchdog-'))
    const {source} = require('./cloudSdkUpstreamRelease').loadCloudSdkUpstreamLock(LOCK)
    const report = await runWatchdog({
        lockPath: LOCK,
        outDir,
        fetchImpl: tagFetch([source.release.tag]),
        now: new Date('2026-12-17T00:00:00.000Z'),
    })
    assert.equal(report.lane, 'cloud-sdk')
    assert.equal(report.sources[0].status, 'no-drift')
    assert.equal(report.sources[0].details.latestStableRelease.version, source.release.version)
    const written = JSON.parse(fs.readFileSync(path.join(outDir, 'watchdog-report.json'), 'utf8'))
    assert.equal(written.sources[0].status, 'no-drift')
    // The shared status rule renders a clean scan as `success`; the no-drift
    // fact itself lives in the source entry.
    assert.match(fs.readFileSync(path.join(outDir, 'watchdog-report.md'), 'utf8'), /success/i)
})

test('a newer stable release reports drift with a from/to pair and still exits clean', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-watchdog-'))
    const {source} = require('./cloudSdkUpstreamRelease').loadCloudSdkUpstreamLock(LOCK)
    const newer = `zilliz-sdk-v${source.release.version.split('.')[0]}.${Number(source.release.version.split('.')[1]) + 1}.0`
    const report = await runWatchdog({
        lockPath: LOCK,
        outDir,
        fetchImpl: tagFetch([source.release.tag, newer]),
        now: new Date('2026-12-17T00:00:00.000Z'),
    })
    assert.equal(report.sources[0].status, 'drift')
    assert.deepEqual(report.sources[0].drift, {kind: 'new-release', from: source.release.version, to: newer.replace('zilliz-sdk-v', '')})
    const markdown = renderWatchdogMarkdown(report)
    // The shared status vocabulary is success/fail (reportStatus); a drifting
    // source makes the report status fail and carries the action line.
    assert.match(markdown, /status: \*\*fail\*\*/)
    assert.match(markdown, /dispatch the cloud-sdk refresh workflow \(P2\)/)
})

test('a pre-release is report info only and never drift', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-watchdog-'))
    const {source} = require('./cloudSdkUpstreamRelease').loadCloudSdkUpstreamLock(LOCK)
    const pre = `zilliz-sdk-v${source.release.version.split('.')[0]}.${Number(source.release.version.split('.')[1]) + 1}.0-rc1`
    const report = await runWatchdog({
        lockPath: LOCK,
        outDir,
        fetchImpl: tagFetch([source.release.tag, pre]),
        now: new Date('2026-12-17T00:00:00.000Z'),
    })
    assert.equal(report.sources[0].status, 'no-drift')
    assert.equal(report.sources[0].details.latestPreRelease.version, pre.replace('zilliz-sdk-v', ''))
    assert.match(renderWatchdogMarkdown(report), /never a drift signal/)
})

test('a scan error propagates (the entry point exits non-zero)', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-watchdog-'))
    const fetchImpl = async () => ({ok: false, status: 401, headers: new Headers(), json: async () => ({message: 'Bad credentials'})})
    await assert.rejects(() => runWatchdog({lockPath: LOCK, outDir, fetchImpl}), /CLOUD_SDK_UPSTREAM_GITHUB_API_FAILED/)
})

test('the pinned tag peeling to the pinned commit is recorded as verified', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-watchdog-'))
    const {source} = require('./cloudSdkUpstreamRelease').loadCloudSdkUpstreamLock(LOCK)
    const report = await runWatchdog({lockPath: LOCK, outDir, fetchImpl: tagFetch([source.release.tag])})
    assert.deepEqual(report.sources[0].details.pinTag, {state: 'verified'})
})

test('a re-pointed pin tag fails the scan (the CD1 failure mode)', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-watchdog-'))
    const {source} = require('./cloudSdkUpstreamRelease').loadCloudSdkUpstreamLock(LOCK)
    await assert.rejects(
        () => runWatchdog({lockPath: LOCK, outDir, fetchImpl: tagFetch([source.release.tag], {[source.release.tag]: 'b'.repeat(40)})}),
        /CLOUD_SDK_UPSTREAM_PIN_TAG_MOVED/,
    )
})

test('a deleted pin tag fails the scan instead of reporting no-drift', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-watchdog-'))
    await assert.rejects(
        () => runWatchdog({lockPath: LOCK, outDir, fetchImpl: tagFetch(['zilliz-sdk-v9.9.9', 'unrelated-tag'])}),
        /CLOUD_SDK_UPSTREAM_PIN_TAG_MISSING/,
    )
})

test('a truncated listing that lacks the pin tag is unverified, not a failure', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-watchdog-'))
    // Ten full pages of unrelated tags, each with a next link: the page limit
    // is reached before the pin tag could appear.
    const page = Array.from({length: 100}, (_, index) => ({name: `other-${index}`, commit: {sha: 'c'.repeat(40)}}))
    const fetchImpl = async () => ({
        ok: true,
        status: 200,
        headers: new Headers({link: '<https://api.github.com/next>; rel="next"'}),
        json: async () => page,
    })
    const report = await runWatchdog({lockPath: LOCK, outDir, fetchImpl})
    assert.equal(report.sources[0].details.pinTag.state, 'unverified')
    assert.equal(report.sources[0].details.tagsTruncated, true)
    assert.match(renderWatchdogMarkdown(report), /could not be confirmed/)
})
