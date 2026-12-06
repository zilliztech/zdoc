'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {compareVersions, exitCodeFor, latestPublishedRelease, parseVersion, renderWatchdogMarkdown, runWatchdog} = require('./drift-watchdog')

const LOCK = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cli', 'meta', 'upstream', 'cli-upstream-lock.json')

function json(body, status = 200, headers = {}) {
    return {ok: status >= 200 && status < 300, status, headers: new Map(Object.entries(headers)), json: async () => body}
}

function jsonWithNext(body, next) {
    return json(body, 200, {link: `<${next}>; rel="next"`})
}

// Minimal GitHub API double: the watchdog only reads tags, one commit and one
// path-scoped commit listing.
function fakeFetch({tags, tagPages = null, pinExists = true, headCommit}) {
    return async url => {
        if (url.includes('/tags?')) {
            if (!tagPages) return json(tags)
            const page = Number(new URL(url).searchParams.get('page') || '1')
            const body = tagPages[page - 1] || []
            return page < tagPages.length ? jsonWithNext(body, `${new URL(url).origin}${new URL(url).pathname}?per_page=100&page=${page + 1}`) : json(body)
        }
        if (url.includes('/commits?')) return json([{sha: headCommit}])
        if (/\/commits\/[a-f0-9]{40}$/.test(new URL(url).pathname)) return pinExists ? json({sha: 'x'}) : json({message: 'Not Found'}, 404)
        throw new Error(`unexpected fetch: ${url}`)
    }
}

const PIN = '47bf1fe181930de0a160636dc1c98c63e31e5216'
const TAGS_CURRENT = [
    {name: 'zilliz-v2.0.5', commit: {sha: '8302174b181a291d45518ede6774ec1d158a1508'}},
    {name: 'zilliz-v2.0.4', commit: {sha: 'b'.repeat(40)}},
]
const TAGS_NEWER = [{name: 'zilliz-v2.0.10', commit: {sha: 'c'.repeat(40)}}, ...TAGS_CURRENT]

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

test('a pin that matches the newest published release is no-drift', async () => {
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_CURRENT, headCommit: PIN}), tokens: {private: 't'}})
    assert.equal(report.status, 'no-drift')
    assert.equal(report.drift, null)
    assert.equal(report.info.unreleasedChanges, false)
    assert.equal(report.source.pinCommit, PIN)
    assert.equal(report.latestRelease.version, '2.0.5')
})

test('a newer published release is drift with an action pointer', async () => {
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_NEWER, headCommit: PIN}), tokens: {private: 't'}})
    assert.equal(report.status, 'drift')
    assert.deepEqual(report.drift, {kind: 'new-release', from: '2.0.5', to: '2.0.10'})
    assert.match(renderWatchdogMarkdown(report), /a newer release is published/)
})

test('unreleased master work is informational, never drift', async () => {
    const ahead = '9'.repeat(40)
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_CURRENT, headCommit: ahead}), tokens: {private: 't'}})
    assert.equal(report.status, 'no-drift')
    assert.equal(report.info.unreleasedChanges, true)
    assert.equal(report.info.latestTrackedRefCommit, ahead)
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
    const fetchImpl = async url => (url.includes('/tags?') ? json({message: 'rate limited'}, 403) : json({}))
    await assert.rejects(() => runWatchdog({lockPath: LOCK, fetchImpl, tokens: {private: 't'}}), /CLI_UPSTREAM_GITHUB_API_FAILED/)
})

test('the watchdog writes a JSON and a Markdown report', async () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-watchdog-'))
    await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_NEWER, headCommit: PIN}), tokens: {private: 't'}, outDir})
    const report = JSON.parse(fs.readFileSync(path.join(outDir, 'watchdog-report.json'), 'utf8'))
    assert.equal(report.status, 'drift')
    assert.match(fs.readFileSync(path.join(outDir, 'watchdog-report.md'), 'utf8'), /status: \*\*drift\*\*/)
})
test('the tag listing follows pagination instead of trusting page one', async () => {
    const pages = [[{name: 'zilliz-v2.0.4', commit: {sha: 'b'.repeat(40)}}, {name: 'zilliz-v2.0.3', commit: {sha: 'c'.repeat(40)}}], TAGS_NEWER]
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tagPages: pages, headCommit: PIN}), tokens: {private: 't'}})
    assert.equal(report.status, 'drift')
    assert.equal(report.latestRelease.version, '2.0.10')
})

test('a published release makes the watchdog exit nonzero; info never does', async () => {
    const drift = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_NEWER, headCommit: PIN}), tokens: {private: 't'}})
    const calm = await runWatchdog({lockPath: LOCK, fetchImpl: fakeFetch({tags: TAGS_CURRENT, headCommit: '9'.repeat(40)}), tokens: {private: 't'}})
    assert.equal(exitCodeFor(drift), 1)
    assert.equal(exitCodeFor(calm), 0)
})

// Characterisation of the GitHub access itself (2026-12-06), ahead of sharing
// the plumbing with the REST lanes: the CLI lane sends Accept and the bearer
// token only (no X-GitHub-Api-Version), reads anonymously where no token is
// given, and fails under its own error code naming the URL or commit.
test('the watchdog sends Accept and bearer only, and reads the public tags anonymously without a public token', async () => {
    const requests = []
    const inner = fakeFetch({tags: TAGS_CURRENT, headCommit: PIN})
    const fetchImpl = async (url, init) => {
        requests.push({url, headers: init.headers})
        return inner(url)
    }
    await runWatchdog({lockPath: LOCK, fetchImpl, tokens: {private: 'private-token'}})
    const accept = {Accept: 'application/vnd.github+json'}
    const asPrivate = {...accept, Authorization: 'Bearer private-token'}
    assert.deepEqual(requests, [
        {url: 'https://api.github.com/repos/zilliztech/zilliz-cli/tags?per_page=100', headers: accept},
        {url: `https://api.github.com/repos/zilliztech/zilliz-cloud/commits/${PIN}`, headers: asPrivate},
        {url: 'https://api.github.com/repos/zilliztech/zilliz-cloud/commits?path=vdc%2Fzilliz-cli&per_page=1', headers: asPrivate},
    ])
})

test('the tag listing follows the Link header for at most five pages', async () => {
    const requested = []
    const inner = fakeFetch({tagPages: [TAGS_CURRENT, [], [], [], [], [{name: 'zilliz-v9.9.9'}], []], headCommit: PIN})
    const report = await runWatchdog({lockPath: LOCK, fetchImpl: async url => (requested.push(url), inner(url)), tokens: {private: 't'}})
    assert.deepEqual(requested.filter(url => url.includes('/tags')), [1, 2, 3, 4, 5].map(page => (
        page === 1 ? 'https://api.github.com/repos/zilliztech/zilliz-cli/tags?per_page=100' : `https://api.github.com/repos/zilliztech/zilliz-cli/tags?per_page=100&page=${page}`
    )))
    // Page six carries a newer release; the bounded walk never reads it.
    assert.equal(report.latestRelease.version, '2.0.5')
})

test('a pin probe that fails for another reason than 404 is an API error naming the commit', async () => {
    const fetchImpl = async url => (url.includes('/tags?') ? json(TAGS_CURRENT) : json({message: 'boom'}, 500))
    await assert.rejects(() => runWatchdog({lockPath: LOCK, fetchImpl, tokens: {private: 't'}}), {message: `CLI_UPSTREAM_GITHUB_API_FAILED: commit ${PIN} -> 500`})
})
