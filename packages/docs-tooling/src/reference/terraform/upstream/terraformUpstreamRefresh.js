'use strict'

// Terraform provider upstream refresh lane (design/13 §6 P2, design/14 §3.4).
//
// Turns a newer stable release on `zilliztech/terraform-provider-zillizcloud`
// into a reviewed pin bump:
//
//   stable release tag -> download SHA256SUMS + platform zip -> verify digest
//     -> offline `terraform providers schema -json` (dev_overrides)
//     -> project skeleton & diff against committed baseline
//     -> (with --apply) stage the meta tree, reconcile fragments, mirror
//          reviewed narrative onto surviving pages, run parity and an English
//          generation smoke gate, then install fragments + inventory +
//          skeleton and write the lock last
//
// Read-only by default. Nothing here commits, pushes, or opens a PR — the
// refresh workflow owns git delivery, and the lock never moves without the
// skeleton and fragments it was extracted from moving in the same change.
// When the caller has no real meta tree (unit tests that only pin
// lock/skeleton), apply still writes the skeleton and lock together.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {spawnSync} = require('node:child_process')
const {isDeepStrictEqual} = require('node:util')

const {compareVersions, parseVersion} = require('../../common/upstream/semver')
const {normalizeLaneTranslationMode, pickTranslationOptions} = require('../../common/upstream/lane-translation')
const {renderProsePatchAgentMarkdown} = require('../../common/upstream/prose-patch-agent')
const {makeItem, renderItemsFromReport} = require('../../common/upstream/cloud-only-adjudication')
const {
    latestStableRelease,
    loadTerraformUpstreamLock,
    parseProviderTag,
    scanProviderTags,
} = require('./terraformUpstreamRelease')
const {defaultPlatform, extractReleaseSkeleton} = require('./verifyTerraformSkeleton')
const {installTerraformMetaTree, reconcileTerraformFragments} = require('./terraformFragmentReconcile')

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
    const seeded = report.narrative?.seededPages ?? []
    lines.push('')
    lines.push(renderItemsFromReport({
        lane: 'terraform',
        source: 'zillizcloud-provider',
        items: seeded.map(page => makeItem({
            lane: 'terraform',
            kind: 'seeded-page',
            naturalKey: page,
            mode: 'staging',
            summary: 'seeded from the new schema',
        })),
    }).trimEnd())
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
        lines.push('Fragments, inventory, skeleton and lock were updated together. The lock is the last file installed.')
    }
    if (report.narrative) {
        const {preservedPages, seededPages, removedPages, pendingTranslations, translationsComplete, generation} = report.narrative
        lines.push('')
        lines.push('### Narrative layer')
        lines.push('')
        lines.push(`- reviewed titles, order, summaries, examples, import snippets and nextChannel mirrored onto surviving pages: ${preservedPages}`)
        lines.push(`- new pages seeded from the schema: ${seededPages.length}`)
        lines.push(`- pages removed upstream: ${removedPages.length}`)
        const list = (label, items) => {
            if (items.length > 0) lines.push(`  - ${label}: ${items.map(item => `\`${item}\``).join(', ')}`)
        }
        list('seeded pages', seededPages)
        list('removed pages', removedPages)
        // PR-11 (H14): one pending list per enabled locale. The zh-CN lines
        // keep their exact pre-PR-11 wording; the ja-JP lines appear only
        // while the lane config enables ja in the refresh.
        lines.push(`- pending zh-CN overlay keys (shared translation stage; report lists pending, stage/apply/publish fail closed): ${pendingTranslations.length}`)
        list('pending translations', pendingTranslations)
        lines.push(`- zh-CN translations complete: ${report.narrative.translation?.complete ? 'yes' : 'no'}`)
        if (report.narrative.translation) {
            lines.push(`- translation stage: mode ${report.narrative.translation.mode}${report.narrative.translation.complete ? ', complete' : ', pending'}`)
        }
        const jaRun = report.narrative.localeRuns?.['ja-JP'] ?? null
        if (jaRun) {
            lines.push(`- pending ja-JP overlay keys (same shared stage, same fail-closed gates): ${jaRun.pendingTranslations.length}`)
            list('pending ja translations', jaRun.pendingTranslations)
            lines.push(`- ja-JP translations complete: ${jaRun.complete ? 'yes' : 'no'}`)
        }
        if ((report.narrative.removedTranslations?.summaries?.length ?? 0) + (report.narrative.removedTranslations?.descriptions?.length ?? 0) > 0) {
            lines.push(`- stale overlay keys cleaned: ${report.narrative.removedTranslations.summaries.length} summary, ${report.narrative.removedTranslations.descriptions.length} description`)
        }
        if (report.parity) {
            lines.push(`- parity: ${report.parity.pages} pages against the new skeleton`)
        }
        if (generation) lines.push(`- generation smoke gate: ${generation.pages} English pages`)
        if (report.narrative.agent && report.narrative.agent.status !== 'off') {
            lines.push(...renderProsePatchAgentMarkdown(report.narrative.agent, {
                storeSummary: report.narrative.agentDecisionStore ?? null,
            }))
        }
        lines.push('')
        lines.push('### Review checklist')
        lines.push('')
        lines.push('- [ ] seeded pages above are curated; surviving examples and NEXT gates were preserved')
        lines.push('- [ ] pending zh-CN overlay keys listed above are completed by the shared translation stage before merge; stage/apply/publish fail closed on missing zh-CN')
        if (jaRun) {
            lines.push('- [ ] pending ja-JP overlay keys listed above are completed in the same refresh before merge; stage/apply/publish fail closed on missing or changed ja keys')
        }
        if (report.narrative.agent && report.narrative.agent.status !== 'off') {
            lines.push(report.narrative.agent.mode === 'apply'
                ? '- [ ] re-read the prose-patch agent applied entries above; model-drafted prose is validated, not human-written'
                : '- [ ] review the prose-patch agent proposals above before merging; proposals are never auto-applied')
        }
        lines.push('- [ ] `pnpm test:terraform-upstream`, `pnpm test:terraform-publication-contract` and the change-scoped union are green')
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
    if (report.narrative?.translationPending) {
        fs.writeFileSync(path.join(outDir, 'translation-pending.json'), `${JSON.stringify(report.narrative.translationPending, null, 2)}\n`)
    }
    // Secondary locales write their own artifact (cloud-sdk pending-artifact
    // naming); the canonical `translation-pending.json` stays zh-CN.
    for (const [locale, artifact] of Object.entries(report.narrative?.translationPendingByLocale ?? {})) {
        if (!artifact) continue
        fs.writeFileSync(path.join(outDir, `translation-pending.${locale}.json`), `${JSON.stringify(artifact, null, 2)}\n`)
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

async function materializeProviderSource({repository, tag, token, fetchImpl, dest}) {
    const headers = {
        Accept: 'application/vnd.github+json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
    }
    const response = await fetchImpl(`https://api.github.com/repos/${repository}/tarball/refs/tags/${encodeURIComponent(tag)}`, {headers})
    if (!response.ok) fail('TERRAFORM_UPSTREAM_PROVIDER_SOURCE_FETCH_FAILED', `${repository}@${tag} -> ${response.status}`)
    const archive = Buffer.from(await response.arrayBuffer())
    fs.mkdirSync(dest, {recursive: true})
    const tarPath = path.join(dest, 'provider.tar.gz')
    fs.writeFileSync(tarPath, archive)
    const extracted = spawnSync('tar', ['-xzf', tarPath, '-C', dest], {encoding: 'utf8'})
    if (extracted.status !== 0) {
        fail('TERRAFORM_UPSTREAM_PROVIDER_SOURCE_EXTRACT_FAILED', extracted.stderr || 'tar failed')
    }
    const roots = fs.readdirSync(dest).filter(name => name !== 'provider.tar.gz')
    if (roots.length !== 1) fail('TERRAFORM_UPSTREAM_PROVIDER_SOURCE_EXTRACT_FAILED', `expected one extracted root, found ${roots.join(', ') || 'none'}`)
    return path.join(dest, roots[0])
}

async function runRefresh({
    lockPath,
    skeletonPath,
    metaDir = null,
    targetVersion = null,
    apply = false,
    outDir = null,
    platform = defaultPlatform(),
    terraformBin = 'terraform',
    fetchImpl = globalThis.fetch,
    exec,
    token = null,
    now = new Date(),
    providerRepo = null,
    fetchProviderSource = null,
    mode: explicitMode = null,
    translation = {},
    // PR-11 (H14): per-refresh translation locales (zh-CN always; ja-JP when
    // the lane enables it). Null keeps the committed zh-CN-only default.
    translationLocales = null,
    agent = null,
    ...translationOptions
} = {}) {
    if (!lockPath) fail('TERRAFORM_UPSTREAM_LOCK_PATH_REQUIRED', 'pass lockPath')
    if (!skeletonPath) fail('TERRAFORM_UPSTREAM_SKELETON_PATH_REQUIRED', 'pass skeletonPath')
    const mode = explicitMode !== null && explicitMode !== undefined
        ? normalizeLaneTranslationMode(explicitMode)
        : (apply ? 'apply' : 'report')
    const reportStage = mode === 'report' && explicitMode !== null && explicitMode !== undefined
    const shouldStage = mode === 'apply' || mode === 'stage' || mode === 'publish' || reportStage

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

    let narrative = null
    let parity = null
    let staged = null
    if (shouldStage) {
        const nextLock = refreshedLock(lock, {
            version: target.version,
            tag: target.tag,
            commit: target.commit,
            sumsName: extracted.sumsName,
            sumsSha256: extracted.sumsSha256,
            now: generatedAt,
        })
        const committedMeta = metaDir ?? path.resolve(path.dirname(lockPath), '..')
        const canReconcile = fs.existsSync(path.join(committedMeta, 'provider.json'))
        const effectiveTranslation = {
            ...translation,
            ...pickTranslationOptions({...translationOptions, translation}),
            ...(translationOptions.env ? {env: translationOptions.env} : {}),
        }
        if (canReconcile) {
            const scratch = outDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'terraform-refresh-'))
            const stage = path.join(scratch, 'stage')
            const stagedMeta = path.join(stage, 'meta')
            try {
                narrative = await reconcileTerraformFragments({
                    metaRoot: committedMeta,
                    schema: extracted.schema,
                    skeleton: extracted.skeleton,
                    generatedAt,
                    stageRoot: stagedMeta,
                    providerRepo,
                    fetchProviderSource: fetchProviderSource ?? (() => materializeProviderSource({
                        repository: source.repository,
                        tag: target.tag,
                        token,
                        fetchImpl,
                        dest: path.join(scratch, 'provider-source'),
                    })),
                    translationMode: mode,
                    translation: effectiveTranslation,
                    translationLocales,
                    changedKeys: translationOptions.changedKeys ?? translation.changedKeys ?? [],
                    ...(agent ? {agent: {...agent, artifactDir: agent.artifactDir ?? outDir}} : {}),
                })
                parity = narrative.parity
                if (mode === 'apply') {
                    installTerraformMetaTree({from: stagedMeta, to: committedMeta, lockPath, lock: nextLock})
                } else if (mode === 'stage') {
                    staged = {stageRoot: stagedMeta, commit: target.commit}
                }
            } finally {
                if (!outDir && (mode === 'apply' || mode === 'stage' || reportStage)) fs.rmSync(scratch, {recursive: true, force: true})
            }
        } else if (mode === 'apply') {
            writeJsonAtomic(skeletonPath, extracted.skeleton)
            writeJsonAtomic(lockPath, nextLock)
        } else {
            fail('TERRAFORM_UPSTREAM_META_TREE_REQUIRED', `${mode} mode requires a real Terraform meta tree`)
        }
    }

    const report = {
        schemaVersion: '1.0',
        generatedAt,
        status: mode === 'apply' ? 'applied' : mode === 'stage' ? 'staged' : mode === 'publish' ? 'verified' : 'refresh-available',
        source: {id: source.id, repository: source.repository},
        from: {version: source.release.version, tag: source.release.tag, commit: source.pin.commit},
        to: {
            version: target.version,
            tag: target.tag,
            commit: target.commit,
            asset: {name: extracted.sumsName, sha256: extracted.sumsSha256},
        },
        diff,
        ...(narrative ? {narrative, parity, generation: narrative.generation} : {}),
        ...(staged ? {staged} : {}),
        ...(tagsTruncated ? {tagsTruncated: true} : {}),
    }
    return writeRefreshReport(report, outDir, extracted.schema)
}

module.exports = {
    diffSkeletons,
    materializeProviderSource,
    refreshedLock,
    renderRefreshReportMarkdown,
    resolveTargetTag,
    runRefresh,
    writeJsonAtomic,
}
