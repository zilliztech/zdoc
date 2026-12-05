#!/usr/bin/env node
'use strict'

// CLI upstream read-only release watchdog (design/13 §6 P1).
//
// The pin is a released version, never a branch (D2), so the drift signal is a
// new published release on the public mirror `zilliztech/zilliz-cli`. The
// private monorepo only supplies two facts: whether the pinned commit still
// exists, and whether the CLI path has moved past the pin (unreleased work,
// informational only — it must not page anyone, it is not a docs drift).
//
// Nothing here writes the lock: pins move only through reviewed refresh PRs
// (P3), so this watchdog is read-only by construction.

const fs = require('node:fs')
const path = require('node:path')

const DEFAULT_ROOT = path.join(__dirname, '..', '..')
const {loadCliUpstreamLock} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'cli', 'upstream', 'cliUpstream'))

const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'cli', 'meta', 'upstream', 'cli-upstream-lock.json')
const GITHUB_API = 'https://api.github.com'
const RELEASE_TAG = /^zilliz-v(\d+)\.(\d+)\.(\d+)$/

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

async function githubJson(fetchImpl, url, token) {
    const headers = {Accept: 'application/vnd.github+json'}
    if (token) headers.Authorization = `Bearer ${token}`
    const response = await fetchImpl(url, {headers})
    if (!response.ok) fail('CLI_UPSTREAM_GITHUB_API_FAILED', `${url} -> ${response.status}`)
    return response.json()
}

function nextLinkOf(response) {
    const header = typeof response.headers?.get === 'function' ? response.headers.get('link') : ''
    if (!header) return null
    for (const part of header.split(',')) {
        if (!/rel="next"/.test(part)) continue
        const match = /<([^>]+)>/.exec(part.trim())
        if (match) return match[1]
    }
    return null
}

// Paginated list read. Tag order is not a documented semver order, so the
// watchdog must not assume the newest release is on page 1; it follows the
// Link header for a bounded number of pages instead.
async function githubList(fetchImpl, url, token, {maxPages = 5} = {}) {
    const items = []
    let next = url
    for (let page = 0; next && page < maxPages; page += 1) {
        const headers = {Accept: 'application/vnd.github+json'}
        if (token) headers.Authorization = `Bearer ${token}`
        const response = await fetchImpl(next, {headers})
        if (!response.ok) fail('CLI_UPSTREAM_GITHUB_API_FAILED', `${next} -> ${response.status}`)
        const body = await response.json()
        if (!Array.isArray(body)) fail('CLI_UPSTREAM_GITHUB_API_FAILED', `${next} is not a list`)
        items.push(...body)
        next = nextLinkOf(response)
    }
    return items
}

function compareVersions(left, right) {
    for (let index = 0; index < 3; index += 1) {
        if (left[index] !== right[index]) return left[index] - right[index]
    }
    return 0
}

function parseVersion(version) {
    const parts = String(version).split('.').map(Number)
    if (parts.length !== 3 || parts.some(part => !Number.isInteger(part) || part < 0)) {
        fail('CLI_UPSTREAM_VERSION_INVALID', `not a semantic version: ${version}`)
    }
    return parts
}

// Newest published release on the public mirror. Tags are ordered newest-first
// by creation time, but the semantic maximum is what the pin compares against,
// so parse instead of trusting order.
function latestPublishedRelease(tags) {
    let best = null
    for (const tag of tags) {
        const match = RELEASE_TAG.exec(tag.name)
        if (!match) continue
        const version = [Number(match[1]), Number(match[2]), Number(match[3])]
        if (!best || compareVersions(version, best.version) > 0) {
            best = {version, versionText: `${match[1]}.${match[2]}.${match[3]}`, tag: tag.name, commit: tag.commit?.sha || null}
        }
    }
    if (!best) fail('CLI_UPSTREAM_NO_RELEASES', 'the mirror has no zilliz-v<semver> tags')
    return best
}

async function listReleaseTags(fetchImpl, {repository, token}) {
    return githubList(fetchImpl, `${GITHUB_API}/repos/${repository}/tags?per_page=100`, token)
}

async function pinExists(fetchImpl, {repository, commit, token}) {
    const headers = {Accept: 'application/vnd.github+json'}
    if (token) headers.Authorization = `Bearer ${token}`
    const response = await fetchImpl(`${GITHUB_API}/repos/${repository}/commits/${commit}`, {headers})
    if (response.status === 404) return false
    if (!response.ok) fail('CLI_UPSTREAM_GITHUB_API_FAILED', `commit ${commit} -> ${response.status}`)
    return true
}

async function latestPathCommit(fetchImpl, {repository, path: trackedPath, token}) {
    const commits = await githubJson(
        fetchImpl,
        `${GITHUB_API}/repos/${repository}/commits?path=${encodeURIComponent(trackedPath)}&per_page=1`,
        token,
    )
    if (!Array.isArray(commits)) fail('CLI_UPSTREAM_GITHUB_API_FAILED', `commit listing for ${trackedPath} is not a list`)
    return commits[0]?.sha || null
}

async function runWatchdog({lockPath = DEFAULT_LOCK, fetchImpl = globalThis.fetch, tokens = {}, outDir}) {
    const {lock, source} = loadCliUpstreamLock(lockPath)
    const privateToken = tokens.private || null
    if (!privateToken) {
        fail(
            'CLI_UPSTREAM_WATCHDOG_TOKEN_MISSING',
            'provision CLI_UPSTREAM_GITHUB_TOKEN (or REST_UPSTREAM_GITHUB_TOKEN / PRODUCT_DOC_LINKS_GITHUB_TOKEN) with contents:read on ' + source.repository,
        )
    }
    const publicToken = tokens.public || null

    const tags = await listReleaseTags(fetchImpl, {repository: source.release.tagRepository, token: publicToken})
    const latest = latestPublishedRelease(tags)
    const pinned = parseVersion(source.release.version)
    const releaseState = compareVersions(latest.version, pinned) > 0 ? 'ahead' : 'current'

    if (!(await pinExists(fetchImpl, {repository: source.repository, commit: source.pin.commit, token: privateToken}))) {
        fail('CLI_UPSTREAM_PIN_MISSING', `the pinned commit ${source.pin.commit} no longer exists in ${source.repository}`)
    }
    // The commit listing is scoped to the pinned artifact path (the CLI
    // directory), not to `trackedRef`: the lock's trackedRef is a human label
    // for what is tracked, and using it as a path would silently query the
    // wrong tree if it is ever set to a real ref name like `master`.
    const headCommit = await latestPathCommit(fetchImpl, {repository: source.repository, path: source.artifact.paths[0], token: privateToken})

    const report = {
        schemaVersion: '1.0',
        source: {
            id: source.id,
            repository: source.repository,
            trackedRef: source.trackedRef,
            pinCommit: source.pin.commit,
            pinRelease: source.release.version,
            tagRepository: source.release.tagRepository,
        },
        latestRelease: {
            version: latest.versionText,
            tag: latest.tag,
            commit: latest.commit,
        },
        drift: releaseState === 'ahead' ? {kind: 'new-release', from: source.release.version, to: latest.versionText} : null,
        info: {
            unreleasedChanges: Boolean(headCommit) && headCommit !== source.pin.commit,
            latestTrackedRefCommit: headCommit,
        },
        status: releaseState === 'ahead' ? 'drift' : 'no-drift',
    }

    if (outDir) {
        fs.mkdirSync(outDir, {recursive: true})
        fs.writeFileSync(path.join(outDir, 'watchdog-report.json'), `${JSON.stringify(report, null, 2)}\n`)
        fs.writeFileSync(path.join(outDir, 'watchdog-report.md'), `${renderWatchdogMarkdown(report)}\n`)
    }
    return report
}

function renderWatchdogMarkdown(report) {
    const lines = []
    lines.push(`## CLI upstream watchdog — ${report.source.id}`)
    lines.push('')
    lines.push(`- status: **${report.status}**`)
    lines.push(`- pin: ${report.source.pinRelease} (\`${report.source.pinCommit.slice(0, 7)}\` @ \`${report.source.repository}\`)`)
    lines.push(`- latest published release: ${report.latestRelease.version} (\`${report.latestRelease.tag}\` @ \`${report.source.tagRepository}\`)`)
    if (report.drift) lines.push(`- action: a newer release is published — refresh the pin through a reviewed PR, then re-extract the skeleton`)
    if (report.info.unreleasedChanges) {
        lines.push(`- info: \`${report.source.trackedRef}\` has commits past the pin (${report.info.latestTrackedRefCommit?.slice(0, 7)}); unreleased work is not documentation drift`)
    }
    return lines.join('\n')
}

// A published release the pin does not cover is the action signal from
// design/13 §10; a green scheduled run would hide it. Unreleased master work
// stays informational and must never fail the job.
function exitCodeFor(report) {
    return report.status === 'drift' ? 1 : 0
}

module.exports = {
    DEFAULT_LOCK,
    GITHUB_API,
    compareVersions,
    exitCodeFor,
    latestPublishedRelease,
    parseVersion,
    renderWatchdogMarkdown,
    runWatchdog,
}

if (require.main === module) {
    const argv = process.argv.slice(2)
    const args = {lock: DEFAULT_LOCK, out: null, tokenEnv: 'CLI_UPSTREAM_GITHUB_TOKEN'}
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index]
        const next = () => {
            index += 1
            if (index >= argv.length) throw new Error(`missing value for ${arg}`)
            return argv[index]
        }
        if (arg === '--lock') args.lock = next()
        else if (arg === '--out') args.out = next()
        else if (arg === '--token-env') args.tokenEnv = next()
        else if (arg === '--help') {
            process.stdout.write('Usage: drift-watchdog.js [--lock PATH] [--out DIR] [--token-env NAME]\n')
            process.exit(0)
        } else {
            throw new Error(`unknown argument: ${arg}`)
        }
    }
    const tokens = {
        private: process.env[args.tokenEnv] || process.env.REST_UPSTREAM_GITHUB_TOKEN || process.env.PRODUCT_DOC_LINKS_GITHUB_TOKEN || null,
        public: process.env.GITHUB_TOKEN || null,
    }
    runWatchdog({lockPath: args.lock, tokens, outDir: args.out})
        .then(report => {
            process.stdout.write(`${renderWatchdogMarkdown(report)}\n`)
            process.exitCode = exitCodeFor(report)
        })
        .catch(error => {
            process.stderr.write(`${error.message}\n`)
            process.exitCode = 2
        })
}