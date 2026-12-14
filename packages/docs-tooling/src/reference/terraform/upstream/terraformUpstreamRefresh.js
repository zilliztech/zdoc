'use strict'

// Terraform provider upstream refresh lane (design/13 §6 P2, design/14 §3.4).
//
// Turns a newer stable release on `zilliztech/terraform-provider-zillizcloud`
// into a reviewed pin bump:
//
//   stable release tag -> download SHA256SUMS + platform zip -> verify digest
//     -> offline `terraform providers schema -json` (dev_overrides)
//     -> project skeleton & diff against committed baseline
//     -> (with --apply) atomically rewrite lock + skeleton together
//
// Read-only by default. Nothing here commits, pushes, or opens a PR — the
// refresh workflow owns git delivery, and the lock never moves without the
// skeleton it was extracted from moving in the same change.

const fs = require('node:fs')
const path = require('node:path')
const {isDeepStrictEqual} = require('node:util')

const {compareVersions, parseVersion} = require('../../common/upstream/semver')
const {
    latestStableRelease,
    loadTerraformUpstreamLock,
    parseProviderTag,
    scanProviderTags,
} = require('./terraformUpstreamRelease')
const {defaultPlatform, extractReleaseSkeleton} = require('./verifyTerraformSkeleton')

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function writeJsonAtomic(filePath, value) {
    const directory = path.dirname(filePath)
    const temp = path.join(directory, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
    try {
        fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`)
        fs.renameSync(temp, filePath)
    } catch (error) {
        try {
            fs.rmSync(temp, {force: true})
        } catch {
            // Best effort; staging file lives next to the target.
        }
        throw error
    }
}

function diffSection(previousMap = {}, nextMap = {}) {
    const prevKeys = new Set(Object.keys(previousMap))
    const nextKeys = new Set(Object.keys(nextMap))
    const added = [...nextKeys].filter(key => !prevKeys.has(key)).sort()
    const removed = [...prevKeys].filter(key => !nextKeys.has(key)).sort()
    const changed = [...nextKeys]
        .filter(key => prevKeys.has(key) && !isDeepStrictEqual(previousMap[key], nextMap[key]))
        .sort()
    return {added, removed, changed}
}

function diffSkeletons(previous, next) {
    const resources = diffSection(previous?.resources, next?.resources)
    const dataSources = diffSection(previous?.dataSources, next?.dataSources)
    const providerChanged = !isDeepStrictEqual(previous?.provider, next?.provider)
    return {
        providerChanged,
        resources,
        dataSources,
    }
}

function refreshedLock(lock, {version, tag, commit, sumsName, sumsSha256, now}) {
    const {source} = lock
    return {
        ...lock,
        source: {
            ...source,
            release: {
                version,
                tag,
                asset: {
                    name: sumsName,
                    sha256: sumsSha256,
                },
            },
            pin: {commit},
            trackedRef: tag,
            lastVerifiedAt: now,
            provenance: {
                kind: 'release-tag',
                ref: `${source.repository}/releases/tag/${tag}`,
            },
        },
    }
}

function renderRefreshReportMarkdown(report) {
    const lines = [`## Terraform provider upstream refresh — ${report.generatedAt}`, '']
    lines.push(`- status: **${report.status}**`)
    lines.push(`- repository: \`${report.source.repository}\``)
    lines.push(`- from: \`${report.from.tag}\` (\`${report.from.commit.slice(0, 7)}\`)`)
    if (report.to) {
        lines.push(`- to: \`${report.to.tag}\` (\`${report.to.commit.slice(0, 7)}\`)`)
        if (report.to.asset) {
            lines.push(`- checksum anchor: \`${report.to.asset.name}\` (\`${report.to.asset.sha256.slice(0, 12)}…\`)`)
        }
    }
    if (report.diff) {
        const {providerChanged, resources, dataSources} = report.diff
        lines.push('')
        lines.push('### Schema skeleton diff')
        lines.push('')
        lines.push(`- provider schema changed: ${providerChanged ? 'yes' : 'no'}`)
        lines.push(`- resources: +${resources.added.length} / ~${resources.changed.length} / -${resources.removed.length}`)
        lines.push(`- data sources: +${dataSources.added.length} / ~${dataSources.changed.length} / -${dataSources.removed.length}`)
        const list = (label, items) => {
            if (items.length > 0) lines.push(`  - ${label}: ${items.map(name => `\`${name}\``).join(', ')}`)
        }
        list('added resources', resources.added)
        list('changed resources', resources.changed)
        list('removed resources', resources.removed)
        list('added data sources', dataSources.added)
        list('changed data sources', dataSources.changed)
        list('removed data sources', dataSources.removed)
        // design/13 §4.4: L1/L2 probes belong on the refresh PR review
        // checklist, not in Fetch runtime. They render only when resources are
        // added or changed — data-source-only and provider-only diffs need no
        // cluster lifecycle validation.
        if (resources.added.length + resources.changed.length > 0) {
            lines.push('')
            lines.push('### UAT3 validation checklist (new or changed resources)')
            lines.push('')
            lines.push('Behavior-level probes to run before merging (ladder: design/13 §4.4; the 2026-12-14 L0-L2 run is the working recipe):')
            lines.push('')
            lines.push('- [ ] L1: `terraform plan` with a missing required attribute — the rejection names exactly the documented required set')
            lines.push('- [ ] L1: `terraform plan` with an out-of-enum value — the rejection lists the accepted set; a mismatch with the schema descriptions is an upstream issue (see zilliztech/terraform-provider-zillizcloud#250)')
            lines.push('- [ ] L2: minimal apply + destroy in a UAT3 window — teardown is verified by `describe` reaching its terminal state, not by the destroy command returning')
            lines.push('- BYOC-class resources stay not verifiable in UAT3 (schema comparison and upstream examples only)')
        }
    }
    if (report.status === 'applied') {
        lines.push('')
        // Two sequential atomic renames, not one transaction: a crash between
        // them leaves lock != skeleton. The backstop is the watchdog's
        // reproducibility gate — that intermediate state is exactly what it
        // flags as TERRAFORM_SKELETON_STALE, and the refresh workflow commits
        // both files only when `git diff --quiet` covers both paths, so a
        // partial move never becomes a PR.
        lines.push('Lock and skeleton baseline updated together. Review schema diff and update any affected fragments before merging.')
    }
    if (report.tagsTruncated) {
        lines.push('')
        lines.push('- warning: tag listing reached its page limit and may be truncated; verify the target release exists before relying on this report')
    }
    return `${lines.join('\n')}\n`
}

function writeRefreshReport(report, outDir, schema) {
    if (!outDir) return report
    fs.mkdirSync(outDir, {recursive: true})
    fs.writeFileSync(path.join(outDir, 'refresh-plan.json'), `${JSON.stringify(report, null, 2)}\n`)
    fs.writeFileSync(path.join(outDir, 'refresh-plan.md'), renderRefreshReportMarkdown(report))
    if (schema) {
        fs.writeFileSync(path.join(outDir, 'provider-schema.json'), JSON.stringify(schema))
    }
    return report
}

function resolveTargetTag(tags, targetVersion) {
    if (!targetVersion) {
        const latest = latestStableRelease(tags)
        if (!latest) fail('TERRAFORM_UPSTREAM_RELEASE_NOT_FOUND', 'no stable provider release tags found')
        return latest
    }
    const normalized = targetVersion.startsWith('v') ? targetVersion : `v${targetVersion}`
    const parsed = parseProviderTag(normalized)
    if (!parsed || parsed.preRelease !== null) {
        fail('TERRAFORM_UPSTREAM_RELEASE_INVALID', `${targetVersion} is not a stable x.y.z release (D10)`)
    }
    const match = tags.find(entry => entry.preRelease === null && entry.version === parsed.version)
    if (!match) {
        fail('TERRAFORM_UPSTREAM_RELEASE_NOT_FOUND', `stable release ${parsed.tag} was not found in provider tags`)
    }
    return match
}

async function runRefresh({
    lockPath,
    skeletonPath,
    targetVersion = null,
    apply = false,
    outDir = null,
    platform = defaultPlatform(),
    terraformBin = 'terraform',
    fetchImpl = globalThis.fetch,
    exec,
    token = null,
    now = new Date(),
} = {}) {
    if (!lockPath) fail('TERRAFORM_UPSTREAM_LOCK_PATH_REQUIRED', 'pass lockPath')
    if (!skeletonPath) fail('TERRAFORM_UPSTREAM_SKELETON_PATH_REQUIRED', 'pass skeletonPath')

    const {lock, source} = loadTerraformUpstreamLock(lockPath)
    const pinnedTriple = parseVersion(source.release.version, {errorPrefix: 'TERRAFORM_UPSTREAM_LOCK_INVALID'})
    const generatedAt = now.toISOString()

    const {tags, truncated: tagsTruncated} = await scanProviderTags(fetchImpl, {repository: source.repository, token})
    const target = resolveTargetTag(tags, targetVersion)
    if (!target.commit) {
        fail('TERRAFORM_UPSTREAM_RELEASE_COMMIT_MISSING', `tag ${target.tag} carries no commit sha`)
    }

    const comparison = compareVersions(target.triple, pinnedTriple)
    if (comparison < 0) {
        fail('TERRAFORM_UPSTREAM_RELEASE_OLDER', `target release ${target.version} is older than pinned ${source.release.version}`)
    }
    if (comparison === 0) {
        const report = {
            schemaVersion: '1.0',
            generatedAt,
            status: 'current',
            source: {id: source.id, repository: source.repository},
            from: {version: source.release.version, tag: source.release.tag, commit: source.pin.commit},
            to: null,
            ...(tagsTruncated ? {tagsTruncated: true} : {}),
        }
        return writeRefreshReport(report, outDir)
    }

    const extracted = await extractReleaseSkeleton({
        repository: source.repository,
        tag: target.tag,
        version: target.version,
        platform,
        terraformBin,
        fetchImpl,
        ...(exec ? {exec} : {}),
        token,
    })

    const committedSkeleton = JSON.parse(fs.readFileSync(skeletonPath, 'utf8'))
    const diff = diffSkeletons(committedSkeleton, extracted.skeleton)

    if (apply) {
        const nextLock = refreshedLock(lock, {
            version: target.version,
            tag: target.tag,
            commit: target.commit,
            sumsName: extracted.sumsName,
            sumsSha256: extracted.sumsSha256,
            now: generatedAt,
        })
        writeJsonAtomic(lockPath, nextLock)
        writeJsonAtomic(skeletonPath, extracted.skeleton)
    }

    const report = {
        schemaVersion: '1.0',
        generatedAt,
        status: apply ? 'applied' : 'refresh-available',
        source: {id: source.id, repository: source.repository},
        from: {version: source.release.version, tag: source.release.tag, commit: source.pin.commit},
        to: {
            version: target.version,
            tag: target.tag,
            commit: target.commit,
            asset: {name: extracted.sumsName, sha256: extracted.sumsSha256},
        },
        diff,
        ...(tagsTruncated ? {tagsTruncated: true} : {}),
    }
    return writeRefreshReport(report, outDir, extracted.schema)
}

module.exports = {
    diffSkeletons,
    refreshedLock,
    renderRefreshReportMarkdown,
    resolveTargetTag,
    runRefresh,
    writeJsonAtomic,
}
