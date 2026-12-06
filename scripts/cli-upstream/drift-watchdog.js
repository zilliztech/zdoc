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
const {
    GITHUB_API,
    compareVersions,
    githubJson,
    latestPublishedRelease,
    listReleaseTags,
    parseVersion,
} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'cli', 'upstream', 'cliUpstreamRelease'))

const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'cli', 'meta', 'upstream', 'cli-upstream-lock.json')
// The probe reads a status as data (404 = the pin is gone), so it takes the
// shared reader's unchecked request; the lane's headers and error code stay.
const {githubFetch} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'github'))

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

async function pinExists(fetchImpl, {repository, commit, token}) {
    const response = await githubFetch(fetchImpl, `${GITHUB_API}/repos/${repository}/commits/${commit}`, token)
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