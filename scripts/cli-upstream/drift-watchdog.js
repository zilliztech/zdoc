#!/usr/bin/env node
'use strict'

// CLI upstream read-only release watchdog (design/13 §6 P1, design/14 §2.2).
//
// The pin is a released version, never a branch (D2), so the drift signal is a
// new published release on the public mirror `zilliztech/zilliz-cli`. The
// private monorepo only supplies two facts: whether the pinned commit still
// exists, and whether the CLI path has moved past the pin (unreleased work,
// informational only — it must not page anyone, it is not a docs drift).
//
// Nothing here writes the lock: pins move only through reviewed refresh PRs
// (P3). The scan produces report v2 through the shared runner; the same report
// feeds the dispatch step in the workflow, which opens a Draft refresh PR for
// a new release. Drift is data, not a job failure (design/14 §3.3): the entry
// point exits 0 on both statuses and non-zero only on a real error.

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
const {laneById} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'lanes'))
const {reportStatus} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'report'))
const {runWatchdogLoop} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'watchdog'))

const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'cli', 'meta', 'upstream', 'cli-upstream-lock.json')
// The probe reads a status as data (404 = the pin is gone), so it takes the
// shared reader's unchecked request; the lane's headers and error code stay.
const {githubFetch} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'github'))

const lane = laneById('cli')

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

async function runWatchdog({lockPath = DEFAULT_LOCK, fetchImpl = globalThis.fetch, tokens = {}, outDir, now = new Date()}) {
    const {lock, source} = loadCliUpstreamLock(lockPath)
    const privateToken = tokens.private || null
    if (!privateToken) {
        fail(
            'CLI_UPSTREAM_WATCHDOG_TOKEN_MISSING',
            'provision CLI_UPSTREAM_GITHUB_TOKEN (or REST_UPSTREAM_GITHUB_TOKEN / PRODUCT_DOC_LINKS_GITHUB_TOKEN) with contents:read on ' + source.repository,
        )
    }
    const publicToken = tokens.public || null

    return runWatchdogLoop({
        lane,
        now,
        outDir,
        markdown: renderWatchdogMarkdown,
        scan: async () => {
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
            const drifting = releaseState === 'ahead'

            // Report v2 (design/14 §3.1): the pin commit identifies the source
            // revision; `head` is the newest published tag's commit on the public
            // mirror (release-pin lanes do not TOCTOU on it), and the lane's
            // release facts live under `details`.
            return {
                sources: [{
                    id: source.id,
                    repository: source.repository,
                    trackedRef: source.trackedRef,
                    pin: source.pin.commit,
                    head: typeof latest.commit === 'string' && latest.commit.length > 0 ? latest.commit : null,
                    status: drifting ? 'drift' : 'no-drift',
                    ...(drifting ? {drift: {kind: 'new-release', from: source.release.version, to: latest.versionText}} : {}),
                    details: {
                        pinRelease: {version: source.release.version, tag: source.release.tag},
                        latestRelease: {version: latest.versionText, tag: latest.tag, tagRepository: source.release.tagRepository},
                        unreleasedChanges: Boolean(headCommit) && headCommit !== source.pin.commit,
                        latestTrackedRefCommit: headCommit,
                    },
                }],
            }
        },
    })
}

function renderWatchdogMarkdown(report) {
    const source = report.sources[0]
    const details = source.details ?? {}
    const lines = [`## CLI upstream drift watchdog — ${report.generatedOn}`, '', `- status: **${reportStatus(report)}**`]
    lines.push(`- pin: ${details.pinRelease?.version} (\`${source.pin.slice(0, 7)}\` @ \`${source.repository}\`)`)
    lines.push(`- latest published release: ${details.latestRelease?.version} (\`${details.latestRelease?.tag}\` @ \`${details.latestRelease?.tagRepository}\`)`)
    if (source.status === 'drift') lines.push(`- action: a newer release is published — the dispatch step opens a Draft refresh PR; merging it re-extracts the skeleton`)
    if (details.unreleasedChanges) {
        lines.push(`- info: \`${source.trackedRef}\` has commits past the pin (${details.latestTrackedRefCommit?.slice(0, 7)}); unreleased work is not documentation drift`)
    }
    return `${lines.join('\n')}\n`
}

module.exports = {
    DEFAULT_LOCK,
    GITHUB_API,
    compareVersions,
    latestPublishedRelease,
    lane,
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
            // Drift is carried by the report and the dispatch plan; a scheduled
            // run stays green unless the scan itself failed (design/14 §3.3).
            process.exitCode = 0
        })
        .catch(error => {
            process.stderr.write(`${error.message}\n`)
            process.exitCode = 1
        })
}