#!/usr/bin/env node
'use strict'

// cloud-sdk read-only release watchdog (design/13 §5.4, design/15 §6 P1).
//
// The pin is a released zilliz-sdk version whose annotated tag lives in the
// private monorepo, so the scan needs a private-repo token (the CLI lane's
// class, not Terraform's public one). Drift is a newer *stable* release; a
// pre-release is report info only.
//
// Nothing here writes the lock: pins move only through reviewed refresh work
// (P2 brings the refresh lane and this watchdog's dispatch step). The lane is
// deliberately NOT registered in common/upstream/lanes.js at P1 — registration
// obliges a refresh workflow by contract (design/14 §5), and the refresh lane
// is P2. A local descriptor consumes the shared runner/report instead, and the
// lane's own shape test pins the workflow until lane-contract takes over.

const path = require('node:path')

const DEFAULT_ROOT = path.join(__dirname, '..', '..')
const {
    checkPinnedTag,
    latestPreRelease,
    latestStableRelease,
    loadCloudSdkUpstreamLock,
    releaseState,
    scanSdkTags,
} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk', 'upstream', 'cloudSdkUpstreamRelease'))
const {parseVersion} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'semver'))
const {reportStatus} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'report'))
const {runWatchdogLoop} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'watchdog'))

const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk', 'meta', 'upstream', 'cloud-sdk-upstream-lock.json')

// Local lane descriptor (P1 only): laneById('cloud-sdk') throws until P2
// registers the lane with its refresh workflow. The fields the runner and the
// report validator read are identical to a registry entry, so P2 is a
// deletion of this object plus the lanes.js entry.
const lane = Object.freeze({id: 'cloud-sdk', displayName: 'cloud-sdk'})

async function runWatchdog({lockPath = DEFAULT_LOCK, fetchImpl = globalThis.fetch, token = null, outDir, now = new Date()} = {}) {
    const {source} = loadCloudSdkUpstreamLock(lockPath)
    const pinned = {version: source.release.version, triple: parseVersion(source.release.version, {errorPrefix: 'CLOUD_SDK_UPSTREAM_LOCK_INVALID'})}

    return runWatchdogLoop({
        lane,
        now,
        outDir,
        markdown: renderWatchdogMarkdown,
        scan: async () => {
            const {tags, truncated: tagsTruncated} = await scanSdkTags(fetchImpl, {repository: source.repository, token})
            // Integrity before drift: the pin is only meaningful while its tag
            // still peels to the pinned commit. A moved or deleted tag is a
            // failed scan, not report data (the CD1 failure mode).
            const pinTag = checkPinnedTag(tags, source, {truncated: tagsTruncated})
            if (pinTag.state === 'moved') {
                throw new Error(`CLOUD_SDK_UPSTREAM_PIN_TAG_MOVED: ${pinTag.tag} now peels to ${pinTag.actual} but the lock pins ${pinTag.expected}`)
            }
            if (pinTag.state === 'missing') {
                throw new Error(`CLOUD_SDK_UPSTREAM_PIN_TAG_MISSING: ${pinTag.tag} is not on ${source.repository} (the lock pins ${pinTag.expected})`)
            }
            const latestStable = latestStableRelease(tags)
            const latestPre = latestPreRelease(tags)
            const state = releaseState({pinned, latestStable})
            const drifting = state === 'ahead'

            return {
                sources: [{
                    id: source.id,
                    repository: source.repository,
                    trackedRef: source.trackedRef,
                    pin: source.pin.commit,
                    head: latestStable?.commit ?? null,
                    status: drifting ? 'drift' : 'no-drift',
                    ...(drifting ? {drift: {kind: 'new-release', from: source.release.version, to: latestStable.version}} : {}),
                    details: {
                        package: source.package,
                        monorepoPath: source.path,
                        pinRelease: {version: source.release.version, tag: source.release.tag},
                        pinTag: {state: pinTag.state},
                        latestStableRelease: latestStable ? {version: latestStable.version, tag: latestStable.tag} : null,
                        latestPreRelease: latestPre ? {version: latestPre.version, tag: latestPre.tag, note: 'pre-releases are informational only'} : null,
                        ...(tagsTruncated ? {tagsTruncated: true} : {}),
                    },
                }],
            }
        },
    })
}

function renderWatchdogMarkdown(report) {
    const source = report.sources[0]
    const details = source.details ?? {}
    const lines = [`## cloud-sdk (zilliz-sdk) drift watchdog — ${report.generatedOn}`, '', `- status: **${reportStatus(report)}**`]
    lines.push(`- pin: ${details.pinRelease?.version} (\`${source.pin.slice(0, 7)}\` @ \`${source.repository}\`)`)
    if (details.latestStableRelease) {
        lines.push(`- latest stable release: ${details.latestStableRelease.version} (\`${details.latestStableRelease.tag}\`)`)
    }
    if (details.latestPreRelease) {
        lines.push(`- info: pre-release ${details.latestPreRelease.version} (\`${details.latestPreRelease.tag}\`) exists; pre-releases are never a drift signal`)
    }
    if (details.pinTag?.state === 'unverified') {
        lines.push('- warning: the pinned tag could not be confirmed against the pinned commit (tag listing truncated)')
    }
    if (details.tagsTruncated) {
        lines.push('- warning: tag listing reached its page limit and may be truncated')
    }
    if (source.status === 'drift') {
        lines.push(`- action: stable release ${source.drift.to} is newer than the pin — dispatch the cloud-sdk refresh workflow (P2) to open a reviewed draft PR`)
    }
    return `${lines.join('\n')}\n`
}

module.exports = {
    DEFAULT_LOCK,
    lane,
    latestPreRelease,
    latestStableRelease,
    renderWatchdogMarkdown,
    runWatchdog,
}

if (require.main === module) {
    const argv = process.argv.slice(2)
    const args = {lock: DEFAULT_LOCK, out: null, tokenEnv: 'CLOUD_SDK_UPSTREAM_GITHUB_TOKEN'}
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
    // The private-repo fallback chain (design/14 §3.5, CLI lane reuse): the
    // dedicated var wins, then the REST/PRODUCT_DOC_LINKS contents:read tokens.
    const token = process.env[args.tokenEnv]
        || process.env.CLOUD_SDK_UPSTREAM_GITHUB_TOKEN
        || process.env.REST_UPSTREAM_GITHUB_TOKEN
        || process.env.PRODUCT_DOC_LINKS_GITHUB_TOKEN
        || process.env.GITHUB_TOKEN
        || null
    runWatchdog({lockPath: args.lock, token, outDir: args.out})
        .then(report => {
            process.stdout.write(`${renderWatchdogMarkdown(report)}\n`)
            // Drift is data (design/14 §3.3); only a real scan error exits non-zero.
            process.exitCode = 0
        })
        .catch(error => {
            process.stderr.write(`${error.message}\n`)
            if (error?.stderr) process.stderr.write(`${String(error.stderr).trimEnd()}\n`)
            process.exitCode = 1
        })
}
