#!/usr/bin/env node
'use strict'

// Terraform provider read-only release watchdog (design/13 §4 P1, design/14 §2.3).
//
// The pin is a released provider version, never a branch (D10: stable only),
// so the drift signal is a newer *stable* release on the public repository
// `zilliztech/terraform-provider-zillizcloud`. A newer release candidate is
// informational only — it must not page anyone, it is not a docs drift.
//
// Nothing here writes the lock: pins move only through reviewed refresh work
// (P2 brings the refresh lane and this watchdog's dispatch step — the lane is
// deliberately not registered in common/upstream/lanes.js until both of its
// workflows exist). The scan produces report v2 through the shared runner;
// the same report feeds the workflow's skeleton reproducibility gate, which
// re-extracts the pinned schema in its own always() step. Drift is data, not
// a job failure (design/14 §3.3): the entry point exits 0 on both statuses
// and non-zero only on a real error.

const path = require('node:path')

const DEFAULT_ROOT = path.join(__dirname, '..', '..')
const {
    latestPreRelease,
    latestStableRelease,
    listProviderTags,
    loadTerraformUpstreamLock,
    releaseState,
    scanProviderTags,
} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'terraform', 'upstream', 'terraformUpstreamRelease'))
const {laneById} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'lanes'))
const {parseVersion} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'semver'))
const {reportStatus} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'report'))
const {runWatchdogLoop} = require(path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'watchdog'))

const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'terraform', 'meta', 'upstream', 'terraform-upstream-lock.json')
const lane = laneById('terraform')

async function runWatchdog({lockPath = DEFAULT_LOCK, fetchImpl = globalThis.fetch, token = null, outDir, now = new Date()} = {}) {
    const {source} = loadTerraformUpstreamLock(lockPath)
    const pinned = {version: source.release.version, triple: parseVersion(source.release.version, {errorPrefix: 'TERRAFORM_UPSTREAM_LOCK_INVALID'})}

    return runWatchdogLoop({
        lane,
        now,
        outDir,
        markdown: renderWatchdogMarkdown,
        scan: async () => {
            const {tags, truncated: tagsTruncated} = await scanProviderTags(fetchImpl, {repository: source.repository, token})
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
                        pinRelease: {version: source.release.version, tag: source.release.tag},
                        latestStableRelease: latestStable
                            ? {version: latestStable.version, tag: latestStable.tag}
                            : null,
                        latestPreRelease: latestPre
                            ? {version: latestPre.version, tag: latestPre.tag, note: 'release candidates are informational only (D10)'}
                            : null,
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
    const lines = [`## Terraform provider drift watchdog — ${report.generatedOn}`, '', `- status: **${reportStatus(report)}**`]
    lines.push(`- pin: ${details.pinRelease?.version} (\`${source.pin.slice(0, 7)}\` @ \`${source.repository}\`)`)
    if (details.latestStableRelease) {
        lines.push(`- latest stable release: ${details.latestStableRelease.version} (\`${details.latestStableRelease.tag}\`)`)
    }
    if (details.latestPreRelease) {
        lines.push(`- info: release candidate ${details.latestPreRelease.version} (\`${details.latestPreRelease.tag}\`) exists; pre-releases are never a drift signal (D10)`)
    }
    if (details.tagsTruncated) {
        lines.push('- warning: tag listing reached its page limit and may be truncated')
    }
    if (source.status === 'drift') {
        lines.push(`- action: stable release ${source.drift.to} is newer than the pin — dispatch the Terraform refresh workflow to open a reviewed draft PR`)
    }
    return `${lines.join('\n')}\n`
}

module.exports = {
    DEFAULT_LOCK,
    lane,
    latestPreRelease,
    latestStableRelease,
    listProviderTags,
    renderWatchdogMarkdown,
    runWatchdog,
}

if (require.main === module) {
    const argv = process.argv.slice(2)
    const args = {lock: DEFAULT_LOCK, out: null, tokenEnv: 'TERRAFORM_UPSTREAM_GITHUB_TOKEN'}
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
    const token = process.env[args.tokenEnv] || process.env.GITHUB_TOKEN || null
    runWatchdog({lockPath: args.lock, token, outDir: args.out})
        .then(report => {
            process.stdout.write(`${renderWatchdogMarkdown(report)}\n`)
            // Drift is carried by the report and the workflow summary; a
            // scheduled run stays green unless the scan itself failed
            // (design/14 §3.3).
            process.exitCode = 0
        })
        .catch(error => {
            process.stderr.write(`${error.message}\n`)
            if (error?.stderr) process.stderr.write(`${String(error.stderr).trimEnd()}\n`)
            process.exitCode = 1
        })
}
