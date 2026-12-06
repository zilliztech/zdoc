'use strict'

const assert = require('node:assert/strict')
const {spawnSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {compareVersions, latestPublishedRelease, parseVersion, renderWatchdogMarkdown, runWatchdog} = require('./drift-watchdog')
const {reportStatus} = require(path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'report'))

const LOCK = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cli', 'meta', 'upstream', 'cli-upstream-lock.json')
const {fetchStub, jsonWithNext, jsonResponse, recordingFetch} = require(path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'testing'))

// Minimal GitHub API double: the watchdog only reads tags, one commit and one
// path-scoped commit listing.
function fakeFetch({tags, tagPages = null, pinExists = true, headCommit}) {
    const tagPage = url => {
        const page = Number(new URL(url).searchParams.get('page') || '1')
        const body = tagPages[page - 1] || []
        return page < tagPages.length
            ? jsonWithNext(body, `${new URL(url).origin}${new URL(url).pathname}?per_page=100&page=${page + 1}`)
            : jsonResponse(body)
    }
    return fetchStub([
        ['/tags?', tagPages ? tagPage : () => jsonResponse(tags)],
        ['/commits?', () => jsonResponse([{sha: headCommit}])],
        [url => /\/commits\/[a-f0-9]{40}$/.test(new URL(url).pathname), () => (pinExists ? jsonResponse({sha: 'x'}) : jsonResponse({message: 'Not Found'}, {status: 404}))],
    ])
}

const PIN = '47bf1fe181930de0a160636dc1c98c63e31e5216'
const TAGS_CURRENT = [
    {name: 'zilliz-v2.0.5', commit: {sha: '8302174b181a291d45518ede6774ec1d158a1508'}},
    {name: 'zilliz-v2.0.4', commit: {sha: 'b'.repeat(40)}},
]
const TAGS_NEWER = [{name: 'zilliz-v2.0.10', commit: {sha: 'c'.repeat(40)}}, ...TAGS_CURRENT]
const NOW = new Date('2026-12-06T04:43:00.000Z')

test('version comparison and release parsing follow semantic versions, not tag order', () => {
    assert.equal(compareVersions([2, 0, 5], [2, 0, 5]), 0)
    assert.ok(compareVersions([2, 0, 10], [2, 0, 9]) > 0)
    assert.deepEqual(parseVersion('2.0.5'), [2, 0, 5])
    assert.throws(() => parseVersion('2.0'), /CLI_UPSTREAM_VERSION_INVALID/)
    // A pre-release is not a version to this parser; a lane that tracks stable releases only will need its own recognition.
    assert.throws(() => parseVersion('2.0.5-rc1'), {message: 'CLI_UPSTREAM_VERSION_INVALID: not a semantic version: 2.0.5-rc1'})

    const latest = latestPublishedRelease([
        {name: 'zilliz-v2.0.9', commit: {sha: 'd'.repeat(40)}},
        {name: 'zilliz-v2.0.10', commit: {sha: 'e'.repeat(40)}},
        {name: 'v1.9.9', commit: {sha: 'f'.repeat(40)}},
        {name: 'nightly', commit: {sha: 'a'.repeat(40)}},
    ])
    assert.equal(latest.versionText, '2.0.10')
    assert.equal(latest.tag, 'zilliz-v2.0.10')
    assert.throws(() => latestPublishedRelease([{name: 'nightly'}]), /CLI_UPSTREAM_NO_RELEASES/)
})

// The shared report envelope (design/14 §3.1): one source, the lane id, an ISO
// timestamp, the release facts under `details`, and a drift record exactly when
// the status is drift.
test('the watchdog writes the shared report v2 envelope', async () => {
    const drift = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_NEWER, headCommit: PIN}), tokens: {private: 't'}, now: NOW})
    assert.equal(drift.schemaVersion, '2.0')
    assert.equal(drift.lane, 'cli')
    assert.equal(drift.generatedOn, NOW.toISOString())
    assert.equal(drift.sources.length, 1)
    const source = drift.sources[0]
    assert.equal(source.id, 'zilliz-cli')
    assert.equal(source.pin, PIN)
    // head is the public mirror's tag commit for the newest published release.
    assert.equal(source.head, 'c'.repeat(40))
    assert.deepEqual(source.drift, {kind: 'new-release', from: '2.0.5', to: '2.0.10'})
    assert.deepEqual(source.details.pinRelease, {version: '2.0.5', tag: 'zilliz-v2.0.5'})
    assert.deepEqual(source.details.latestRelease, {version: '2.0.10', tag: 'zilliz-v2.0.10', tagRepository: 'zilliztech/zilliz-cli'})
    assert.equal(reportStatus(drift), 'fail')

    const calm = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_CURRENT, headCommit: PIN}), tokens: {private: 't'}, now: NOW})
    assert.equal(calm.sources[0].status, 'no-drift')
    assert.equal(calm.sources[0].drift, undefined)
    assert.equal(calm.sources[0].head, '8302174b181a291d45518ede6774ec1d158a1508')
    assert.equal(reportStatus(calm), 'success')
})

test('a pin that matches the newest published release is no-drift', async () => {
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_CURRENT, headCommit: PIN}), tokens: {private: 't'}})
    const source = report.sources[0]
    assert.equal(source.status, 'no-drift')
    assert.equal(source.drift, undefined)
    assert.equal(source.details.unreleasedChanges, false)
    assert.equal(source.pin, PIN)
    assert.equal(source.details.latestRelease.version, '2.0.5')
})

test('a newer published release is drift with an action pointer', async () => {
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_NEWER, headCommit: PIN}), tokens: {private: 't'}})
    assert.equal(report.sources[0].status, 'drift')
    assert.deepEqual(report.sources[0].drift, {kind: 'new-release', from: '2.0.5', to: '2.0.10'})
    assert.match(renderWatchdogMarkdown(report), /a newer release is published/)
    // A newer release marks the card status, but never fails the run itself.
    assert.equal(reportStatus(report), 'fail')
})

test('unreleased master work is informational, never drift', async () => {
    const ahead = '9'.repeat(40)
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_CURRENT, headCommit: ahead}), tokens: {private: 't'}})
    const source = report.sources[0]
    assert.equal(source.status, 'no-drift')
    assert.equal(source.details.unreleasedChanges, true)
    assert.equal(source.details.latestTrackedRefCommit, ahead)
    assert.match(renderWatchdogMarkdown(report), /unreleased work is not documentation drift/)
})

test('a missing private token fails before any API call', async () => {
    let called = false
    const fetchImpl = async () => {
        called = true
        throw new Error('should not run')
    }
    await assert.rejects(() => runWatchdog({lockPath: LOCK, fetchImpl, tokens: {}}), /CLI_UPSTREAM_WATCHDOG_TOKEN_MISSING/)
    assert.equal(called, false)
})

test('a deleted pin commit fails closed', async () => {
    await assert.rejects(
        () => runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_CURRENT, pinExists: false, headCommit: PIN}), tokens: {private: 't'}}),
        /CLI_UPSTREAM_PIN_MISSING/,
    )
})

test('a failing GitHub response surfaces as an API error', async () => {
    const fetchImpl = async url => (url.includes('/tags?') ? jsonResponse({message: 'rate limited'}, {status: 403}) : jsonResponse({}))
    await assert.rejects(() => runWatchdog({lockPath: LOCK, fetchImpl, tokens: {private: 't'}}), /CLI_UPSTREAM_GITHUB_API_FAILED/)
})

test('the watchdog writes a JSON and a Markdown report', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-watchdog-'))
    try {
        await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_NEWER, headCommit: PIN}), tokens: {private: 't'}, outDir})
        const report = JSON.parse(fs.readFileSync(path.join(outDir, 'watchdog-report.json'), 'utf8'))
        assert.equal(report.schemaVersion, '2.0')
        assert.equal(report.sources[0].status, 'drift')
        assert.match(fs.readFileSync(path.join(outDir, 'watchdog-report.md'), 'utf8'), /status: \*\*fail\*\*/)
    } finally {
        fs.rmSync(outDir, {recursive: true, force: true})
    }
})
test('the tag listing follows pagination instead of trusting page one', async () => {
    const pages = [[{name: 'zilliz-v2.0.4', commit: {sha: 'b'.repeat(40)}}, {name: 'zilliz-v2.0.3', commit: {sha: 'c'.repeat(40)}}], TAGS_NEWER]
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tagPages: pages, headCommit: PIN}), tokens: {private: 't'}})
    assert.equal(report.sources[0].status, 'drift')
    assert.equal(report.sources[0].details.latestRelease.version, '2.0.10')
})

// The shared exit contract (design/14 §3.3): drift is reported, not thrown —
// the entry point exits 0 — and only a real error makes the run non-zero.
test('drift does not fail the run; a real error exits 1', async () => {
    const drift = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_NEWER, headCommit: PIN}), tokens: {private: 't'}})
    assert.equal(drift.sources[0].status, 'drift')

    const result = spawnSync(process.execPath, [path.join(__dirname, 'drift-watchdog.js')], {
        cwd: path.join(__dirname, '..', '..'),
        env: {...process.env, CLI_UPSTREAM_GITHUB_TOKEN: '', REST_UPSTREAM_GITHUB_TOKEN: '', PRODUCT_DOC_LINKS_GITHUB_TOKEN: '', GITHUB_TOKEN: ''},
        encoding: 'utf8',
    })
    assert.equal(result.status, 1, result.stderr)
    assert.match(result.stderr, /CLI_UPSTREAM_WATCHDOG_TOKEN_MISSING/)
})

// Characterisation of the GitHub access itself (2026-12-06), ahead of sharing
// the plumbing with the REST lanes: the CLI lane sends Accept and the bearer
// token only (no X-GitHub-Api-Version), reads anonymously where no token is
// given, and fails under its own error code naming the URL or commit.
test('the watchdog sends Accept and bearer only, and reads the public tags anonymously without a public token', async () => {
    const requests = []
    await runWatchdog({lockPath: LOCK, fetchImpl: recordingFetch(fakeFetch({tags: TAGS_CURRENT, headCommit: PIN}), requests), tokens: {private: 'private-token'}})
    const accept = {Accept: 'application/vnd.github+json'}
    const asPrivate = {...accept, Authorization: 'Bearer private-token'}
    assert.deepEqual(requests, [
        {url: 'https://api.github.com/repos/zilliztech/zilliz-cli/tags?per_page=100', headers: accept},
        {url: `https://api.github.com/repos/zilliztech/zilliz-cloud/commits/${PIN}`, headers: asPrivate},
        {url: 'https://api.github.com/repos/zilliztech/zilliz-cloud/commits?path=vdc%2Fzilliz-cli&per_page=1', headers: asPrivate},
    ])
})

test('the tag listing follows the Link header for at most five pages', async () => {
    const recorded = []
    const inner = fakeFetch({tagPages: [TAGS_CURRENT, [], [], [], [], [{name: 'zilliz-v9.9.9'}], []], headCommit: PIN})
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: recordingFetch(inner, recorded), tokens: {private: 't'}})
    const requested = recorded.map(request => request.url)
    assert.deepEqual(requested.filter(url => url.includes('/tags')), [1, 2, 3, 4, 5].map(page => (
        page === 1 ? 'https://api.github.com/repos/zilliztech/zilliz-cli/tags?per_page=100' : `https://api.github.com/repos/zilliztech/zilliz-cli/tags?per_page=100&page=${page}`
    )))
    // Page six carries a newer release; the bounded walk never reads it.
    assert.equal(report.sources[0].details.latestRelease.version, '2.0.5')
})

test('a pin probe that fails for another reason than 404 is an API error naming the commit', async () => {
    const fetchImpl = async url => (url.includes('/tags?') ? jsonResponse(TAGS_CURRENT) : jsonResponse({message: 'boom'}, {status: 500}))
    await assert.rejects(() => runWatchdog({lockPath: LOCK, fetchImpl, tokens: {private: 't'}}), {message: `CLI_UPSTREAM_GITHUB_API_FAILED: commit ${PIN} -> 500`})
})