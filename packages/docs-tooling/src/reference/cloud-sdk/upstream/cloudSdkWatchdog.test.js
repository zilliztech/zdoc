'use strict'

// cloud-sdk watchdog entry-point tests: the scan derives the report from a
// stubbed tag listing, drift never fails (design/14 §3.3), and a scan error
// does.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const {DEFAULT_LOCK, lane, renderWatchdogMarkdown, runWatchdog} = require('../../../../../../scripts/cloud-sdk-upstream/drift-watchdog')

const LOCK = path.join(__dirname, '..', 'meta', 'upstream', 'cloud-sdk-upstream-lock.json')
// upstream -> cloud-sdk -> reference -> src -> docs-tooling -> packages -> repo root.
const WORKFLOW = path.join(__dirname, '..', '..', '..', '..', '..', '..', '.github', 'workflows', 'cloud-sdk-upstream-drift-watchdog.yml')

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

test('the committed lock is the default scan target and the lane is the registry entry', () => {
    assert.equal(fs.existsSync(DEFAULT_LOCK), true)
    assert.equal(lane.id, 'cloud-sdk')
    // The shared lane contract asserts both workflows against the registry
    // entry; the watchdog and the dispatch adapter read the same object.
    const {laneById} = require('../../common/upstream/lanes')
    assert.equal(laneById('cloud-sdk'), lane)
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
    assert.match(markdown, /dispatch the cloud-sdk refresh workflow to open a reviewed draft PR/)
    assert.equal(report.sources[0].head, 'a'.repeat(40), 'the drift head is the new release commit the dispatch TOCTOU keys on')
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

// Lane-local workflow wiring beyond the shared lane contract (design/14 keeps
// lane-specific assertions lane-owned). The P1 shape test carried these; the
// shared contract asserts the dispatch shape, the cron disjointness, the
// permissions and the artifact naming, so they live here and the rest retired.
test('the watchdog workflow keeps the lane-specific reproducibility wiring', () => {
    const workflow = yaml.load(fs.readFileSync(WORKFLOW, 'utf8'))
    const steps = workflow.jobs.watchdog.steps

    const index = id => steps.findIndex(step => step.id === id)
    const python = steps.findIndex(step => step.uses === 'actions/setup-python@v5')
    const pip = steps.findIndex(step => String(step.run || '').startsWith('pip install -r '))
    const suite = steps.findIndex(step => step.run === 'pnpm test:cloud-sdk-upstream')
    const scan = index('scan')
    const dispatch = index('dispatch')
    const verify = index('verify')
    const upload = steps.findIndex(step => String(step.uses || '').startsWith('actions/upload-artifact'))
    const summary = steps.findIndex(step => String(step.run || '').includes('GITHUB_STEP_SUMMARY'))
    assert.ok(python >= 0 && pip > python, 'the extractor environment is installed before anything imports the SDK')
    assert.equal(steps[pip].run, 'pip install -r packages/docs-tooling/src/reference/cloud-sdk/python/requirements.txt', 'the one exact pin, never an extras install')
    assert.equal(steps[python].with['cache-dependency-path'], 'packages/docs-tooling/src/reference/cloud-sdk/python/requirements.txt')
    assert.ok(suite > pip && suite < scan, 'the offline suite gates the network scan')
    assert.ok(scan > 0 && dispatch > scan && verify > dispatch && upload > verify && summary > upload)

    // Every private-repo probe rides the same contents:read fallback chain
    // (design/14 §3.5, the CLI lane reuse); the dedicated token wins when
    // provisioned. The dispatch step is the one exception by contract: it
    // rides the REST PAT, and lane-contract asserts that.
    const chain = '${{ secrets.CLOUD_SDK_UPSTREAM_GITHUB_TOKEN || secrets.REST_UPSTREAM_GITHUB_TOKEN || secrets.PRODUCT_DOC_LINKS_GITHUB_TOKEN }}'
    for (const step of [steps[scan], steps[verify]]) {
        assert.equal(step.env.CLOUD_SDK_UPSTREAM_GITHUB_TOKEN, chain)
        assert.equal(step.env.GITHUB_TOKEN, '${{ github.token }}')
    }
    assert.match(String(steps[scan].run), /node scripts\/cloud-sdk-upstream\/drift-watchdog\.js --out tmp\/cloud-sdk-upstream-watchdog$/)

    const gate = steps[verify]
    assert.equal(gate.if, '${{ always() }}', 'the reproducibility gate runs even after a scan failure')
    assert.match(String(gate.run), /^node packages\/docs-tooling\/src\/reference\/cloud-sdk\/upstream\/cloudSdkSkeleton\.js --lock packages\/docs-tooling\/src\/reference\/cloud-sdk\/meta\/upstream\/cloud-sdk-upstream-lock\.json --out tmp\/cloud-sdk-upstream-watchdog$/)

    assert.equal(steps[upload].with['if-no-files-found'], 'error', 'the evidence upload fails closed on no files')

    // A scan failure leaves no watchdog report, but the reproducibility gate
    // still ran (always()) and its evidence must reach the summary exactly
    // then: no fragment may gate another.
    const summaryRun = String(steps[summary].run)
    for (const fragment of ['watchdog-report.md', 'dispatch-plan.md', 'skeleton-verify.md']) {
        assert.ok(summaryRun.includes(fragment), `${fragment} is appended when present`)
    }
    assert.match(summaryRun, /\[ -f "\$out\/\$fragment" \]/)
    assert.doesNotMatch(summaryRun, /exit 0/, 'a missing fragment is not an early exit')
})
