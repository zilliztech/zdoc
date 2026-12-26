'use strict'

// CLI upstream refresh lane (design/13 §6 P3). A published `zilliz-v<semver>`
// release is the action signal; this module turns it into a reviewed pin bump:
//
//   release tag (public mirror) -> version-bump commit (private monorepo)
//     -> re-extract the Click skeleton at that commit
//     -> diff against the committed fragments
//     -> (with --apply) stage the meta tree, reconcile fragments, mirror
//          reviewed narrative onto surviving commands, run an English
//          generation smoke gate, then install fragments + inventory +
//          skeleton and write the lock last
//
// Read-only by default. `apply` is what a refresh PR runs; nothing here opens
// the PR or pushes a branch, and the lock never moves without the skeleton and
// fragments it was verified against moving in the same change. When the
// caller has no real meta tree (unit tests that only pin lock/skeleton), apply
// still writes the lock and skeleton together.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const {loadFragmentGroups} = require('../cliFragments')
const {extractUpstreamSkeleton, loadCliUpstreamLock, readSkeletonFile, validateSkeleton} = require('./cliUpstream')
const {buildUpstreamGapReport, renderGapReportMarkdown} = require('./cliUpstreamDiff')
const {installCliMetaTree, reconcileCliFragments} = require('./cliFragmentReconcile')
const {normalizeLaneTranslationMode, pickTranslationOptions} = require('../../common/upstream/lane-translation')
const {renderProsePatchAgentMarkdown} = require('../../common/upstream/prose-patch-agent')
const {makeItem, renderItemsFromReport} = require('../../common/upstream/cloud-only-adjudication')
const {
    GITHUB_API,
    compareVersions,
    findReleaseTag,
    githubJson,
    githubList,
    latestPublishedRelease,
    listReleaseTags,
    parseVersion,
} = require('./cliUpstreamRelease')

// The release version is declared in the CLI package's pyproject.toml, and the
// version-bump commit is the commit that changes it. Commits are listed for
// this exact path: a commit that touches the package for another reason (sdist
// allowlists, licence headers) shares the version but is not the bump, which
// is why the resolver walks oldest-first after the pin.
const VERSION_FILE = 'pyproject.toml'
const VERSION_LINE = /^version\s*=\s*"([0-9]+\.[0-9]+\.[0-9]+)"/m

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function versionFilePath(source) {
    return `${source.artifact.paths[0].replace(/\/+$/, '')}/${VERSION_FILE}`
}

async function readFileAtRef(fetchImpl, {repository, filePath, ref, token}) {
    const body = await githubJson(fetchImpl, `${GITHUB_API}/repos/${repository}/contents/${filePath}?ref=${encodeURIComponent(ref)}`, token)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        fail('CLI_UPSTREAM_VERSION_READ_FAILED', `${filePath}@${ref} is not a file`)
    }
    if (body.encoding !== 'base64' || typeof body.content !== 'string') {
        fail('CLI_UPSTREAM_VERSION_READ_FAILED', `${filePath}@${ref} has no base64 content`)
    }
    return Buffer.from(body.content, 'base64').toString('utf8')
}

function cliVersionOf(text, label) {
    const match = VERSION_LINE.exec(text)
    if (!match) fail('CLI_UPSTREAM_VERSION_MISSING', `${label} has no version = "x.y.z" line`)
    return match[1]
}

// Walk the commits that touched the CLI's pyproject.toml after the current pin,
// oldest first, and return the first one that declares the target version.
// Walking from the pin is what makes this a bump and not just a later commit
// that happens to carry the same version.
async function resolveVersionBumpCommit(fetchImpl, {source, version, token, maxPages = 10}) {
    parseVersion(version)
    const filePath = versionFilePath(source)
    const commits = await githubList(
        fetchImpl,
        `${GITHUB_API}/repos/${source.repository}/commits?path=${encodeURIComponent(filePath)}&per_page=100`,
        token,
        {maxPages},
    )
    const pinIndex = commits.findIndex(commit => commit.sha === source.pin.commit)
    if (pinIndex < 0) {
        fail('CLI_UPSTREAM_PIN_NOT_IN_HISTORY', `${source.pin.commit} is not in the first ${maxPages} page(s) of ${filePath} history`)
    }
    const afterPin = commits.slice(0, pinIndex).reverse()
    if (afterPin.length === 0) {
        fail('CLI_UPSTREAM_RELEASE_COMMIT_NOT_FOUND', `no commit after the pin touches ${filePath}`)
    }
    for (const commit of afterPin) {
        const text = await readFileAtRef(fetchImpl, {repository: source.repository, filePath, ref: commit.sha, token})
        const found = cliVersionOf(text, `${filePath}@${commit.sha}`)
        const comparison = compareVersions(parseVersion(found), parseVersion(version))
        if (comparison === 0) return {commit: commit.sha, message: commit.commit?.message || '', version: found}
        if (comparison > 0) {
            // The first version bump after the pin already overshoots the target:
            // the requested release either does not exist in this branch or the
            // pin would move backwards in history.
            fail('CLI_UPSTREAM_RELEASE_NOT_REACHED', `${commit.sha} already declares ${found}, past ${version}`)
        }
    }
    fail('CLI_UPSTREAM_RELEASE_COMMIT_NOT_FOUND', `no commit after ${source.pin.commit} declares ${version} in ${filePath}`)
}

// Provenance is evidence, not truth: the associated-PR endpoint can be
// unavailable to a contents:read token, so a squash subject's "(#12345)" is an
// accepted fallback. A missing pointer is allowed by the lock schema.
async function provenanceForCommit(fetchImpl, {repository, commit, message, token}) {
    try {
        const pulls = await githubJson(fetchImpl, `${GITHUB_API}/repos/${repository}/commits/${commit}/pulls`, token)
        if (Array.isArray(pulls) && Number.isInteger(pulls[0]?.number)) {
            return {kind: 'version-bump-commit', ref: `${repository}#${pulls[0].number}`}
        }
    } catch {
        // Fall through to the commit subject.
    }
    const match = /\(#(\d+)\)\s*$/.exec(message || '')
    if (match) return {kind: 'version-bump-commit', ref: `${repository}#${match[1]}`}
    return {kind: 'version-bump-commit'}
}

function refreshedSource(source, {version, tag, commit, provenance, now}) {
    return {
        ...source,
        release: {...source.release, version, tag},
        pin: {commit},
        lastVerifiedAt: now,
        provenance,
    }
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
            // Best effort; the staging file is in the same directory.
        }
        throw error
    }
}

function writeRefreshReport(report, outDir) {
    if (!outDir) return report
    fs.mkdirSync(outDir, {recursive: true})
    fs.writeFileSync(path.join(outDir, 'refresh-plan.json'), `${JSON.stringify(report, null, 2)}\n`)
    fs.writeFileSync(path.join(outDir, 'refresh-plan.md'), `${renderRefreshReportMarkdown(report)}\n`)
    if (report.gap) {
        fs.writeFileSync(path.join(outDir, 'gap-report.json'), `${JSON.stringify(report.gap, null, 2)}\n`)
        fs.writeFileSync(path.join(outDir, 'gap-report.md'), `${renderGapReportMarkdown(report.gap)}\n`)
    }
    if (report.narrative?.translationPending) {
        fs.writeFileSync(path.join(outDir, 'translation-pending.json'), `${JSON.stringify(report.narrative.translationPending, null, 2)}\n`)
    }
    // PR-9 (H14): locale-scoped pending artifacts — the ja-JP gate is
    // independent, so its exact pending list rides the run evidence too.
    for (const [locale, entry] of Object.entries(report.narrative?.translations ?? {})) {
        if (locale === 'zh-CN' || !entry.pending) continue
        fs.writeFileSync(path.join(outDir, `translation-pending.${locale}.json`), `${JSON.stringify(entry.pending, null, 2)}\n`)
    }
    return report
}

function releaseLine(release) {
    return `${release.version} (\`${release.tag}\`, \`${(release.commit || '').slice(0, 7)}\`)`
}

function renderRefreshReportMarkdown(report) {
    const lines = []
    lines.push(`## CLI upstream refresh — ${report.sourceId}`)
    lines.push('')
    lines.push(`- status: **${report.status}**`)
    lines.push(`- pinned release: ${report.from.version} (\`${report.from.tag}\`, \`${report.from.commit.slice(0, 7)}\`)`)
    if (report.to) {
        lines.push(`- target release: ${releaseLine(report.to)}`)
        if (report.to.tagCommit) lines.push(`- mirror tag commit: \`${report.to.tagCommit.slice(0, 7)}\``)
        if (report.to.provenance?.ref) lines.push(`- provenance: \`${report.to.provenance.ref}\` (${report.to.provenance.kind})`)
    }
    if (report.status === 'current') {
        lines.push('')
        lines.push('The pin already covers the newest published release. Nothing to refresh.')
        return lines.join('\n')
    }
    lines.push('')
    lines.push(
        report.status === 'applied'
            ? 'The fragments, inventory, skeleton baseline and lock pin were rewritten from the new commit. The lock is the last file installed.'
            : 'Dry run: the pin bump is available; re-run with `--apply` to stage fragments and write the lock last.',
    )
    const seeded = report.narrative?.seededCommands ?? []
    const hidden = report.narrative?.skippedHiddenCommands ?? []
    lines.push('')
    lines.push(renderItemsFromReport({
        lane: 'cli',
        source: report.sourceId ?? 'zilliz-cli',
        items: [
            ...seeded.map(command => makeItem({
                lane: 'cli',
                kind: 'seeded-command',
                naturalKey: command,
                mode: 'staging',
                summary: 'seeded from the new skeleton',
            })),
            ...hidden.map(command => makeItem({
                lane: 'cli',
                kind: 'hidden-command',
                naturalKey: command,
                mode: 'ledger',
                summary: 'hidden command left ledger-gated',
            })),
        ],
    }).trimEnd())
    if (report.gap) {
        lines.push('')
        lines.push('### Content impact at the new pin')
        lines.push('')
        const {summary} = report.gap
        lines.push(`- new upstream commands: ${summary.newVisibleCommands} visible, ${summary.newHiddenCommands} hidden`)
        lines.push(`- documented commands gone upstream: ${summary.removedCommands}`)
        lines.push(`- commands with parameter drift: ${summary.driftedCommands}`)
        lines.push(`- \`requiredUnless\` gaps: ${report.gap.drift.reduce((total, entry) => total + entry.requiredUnlessMismatches.length, 0)}`)
        lines.push('')
        lines.push(renderGapReportMarkdown(report.gap))
    }
    if (report.narrative) {
        const {preservedCommands, seededCommands, removedCommands, seededOptions, skippedHiddenCommands, pendingTranslations, translationsComplete, generation} = report.narrative
        lines.push('')
        lines.push('### Narrative layer')
        lines.push('')
        lines.push(`- reviewed titles, order, prose, examples and x-i18n mirrored onto surviving commands: ${preservedCommands}`)
        lines.push(`- new commands seeded from Click help: ${seededCommands.length}`)
        lines.push(`- documented commands removed upstream: ${removedCommands.length}`)
        lines.push(`- new option rows seeded: ${seededOptions.length}`)
        lines.push(`- hidden commands left ledger-gated: ${skippedHiddenCommands.length}`)
        const list = (label, items) => {
            if (items.length > 0) lines.push(`  - ${label}: ${items.map(item => `\`${item}\``).join(', ')}`)
        }
        list('seeded commands', seededCommands)
        list('removed commands', removedCommands)
        list('seeded options', seededOptions)
        list('skipped hidden commands', skippedHiddenCommands)
        const translation = report.narrative.translation
        lines.push(`- pending zh-CN x-i18n keys (shared translation stage; report lists pending per locale, stage/apply/publish fail closed): ${pendingTranslations.length}`)
        list('pending translations', pendingTranslations)
        lines.push(`- zh-CN translations complete: ${translationsComplete ? 'yes' : 'no'}`)
        for (const [locale, entry] of Object.entries(report.narrative.translations ?? {})) {
            if (locale === 'zh-CN') continue
            lines.push(`- ${locale} translations complete: ${entry.translationsComplete ? 'yes' : 'no'} (${entry.pendingTranslations.length} pending)`)
            list(`pending ${locale} translations`, entry.pendingTranslations)
        }
        if (translation) lines.push(`- translation stage: mode ${translation.mode}${translation.complete ? ', complete' : ', pending'}`)
        if (report.narrative.legacySeedTranslations?.length > 0) {
            lines.push(`- ja-JP seeds re-translated in the same run (seeds never count as reviewed): ${report.narrative.legacySeedTranslations.length}`)
        }
        if (generation) lines.push(`- generation smoke gate: ${generation.pages} English/zh pages`)
    }
    if (report.narrative?.agent && report.narrative.agent.status !== 'off') {
        lines.push(...renderProsePatchAgentMarkdown(report.narrative.agent, {
            storeSummary: report.narrative.agentDecisionStore ?? null,
        }))
    }
    lines.push('')
    lines.push('### Review checklist')
    lines.push('')
    lines.push('- [ ] the target tag is the intended release and the provenance PR is the version bump')
    lines.push('- [ ] `--verify-skeleton` reproduces the committed baseline at the new pin')
    lines.push('- [ ] seeded commands and options above are curated; hidden commands stay ledger-gated')
    lines.push('- [ ] pending per-locale x-i18n keys listed above are completed by the shared translation stage; seeds and pending entries in either locale never merge as reviewed')
    if (report.narrative?.agent && report.narrative.agent.status !== 'off') {
        lines.push(report.narrative.agent.mode === 'apply'
            ? '- [ ] re-read the prose-patch agent applied entries above; model-drafted prose is validated, not human-written'
            : '- [ ] review the prose-patch agent proposals above before merging; proposals are never auto-applied')
    }
    lines.push('- [ ] `pnpm test:cli-upstream`, `pnpm test:cli-publication-contract` and the change-scoped union are green')
    return lines.join('\n')
}

/**
 * Resolve the newest published release (or `targetVersion`) to its monorepo
 * version-bump commit, re-extract the skeleton at that commit, and — with
 * `apply` — reconcile fragments and write inventory, skeleton and lock together
 * (lock last). The extraction runs before anything is written, so a failed
 * checkout or reflection leaves the committed state untouched.
 */
async function runRefresh({
    lockPath,
    skeletonPath,
    fragmentsRoot = null,
    fragments = null,
    ledger = null,
    fetchImpl = globalThis.fetch,
    tokens = {},
    targetVersion = null,
    apply = false,
    extract = extractUpstreamSkeleton,
    // The lock's lastVerifiedAt is a whole-second ISO timestamp (the contract
    // test pins that shape); Date#toISOString carries milliseconds.
    now = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    outDir = null,
    mode: explicitMode = null,
    translation = {},
    agent = null,
    ...translationOptions
}) {
    const mode = explicitMode !== null && explicitMode !== undefined
        ? normalizeLaneTranslationMode(explicitMode)
        : (apply ? 'apply' : 'report')
    const writesProduction = mode === 'apply'
    const writesStaged = mode === 'stage'
    const reportStage = mode === 'report' && explicitMode !== null && explicitMode !== undefined
    const shouldStage = writesProduction || writesStaged || mode === 'publish' || reportStage
    const {lock, source} = loadCliUpstreamLock(lockPath)
    const tags = await listReleaseTags(fetchImpl, {repository: source.release.tagRepository, token: tokens.public || null})
    const target = targetVersion ? findReleaseTag(tags, targetVersion) : latestPublishedRelease(tags)
    const pinned = parseVersion(source.release.version)
    const comparison = compareVersions(parseVersion(target.versionText), pinned)
    const from = {version: source.release.version, tag: source.release.tag, commit: source.pin.commit}

    if (comparison < 0) {
        fail('CLI_UPSTREAM_RELEASE_DOWNGRADE', `target ${target.versionText} is older than the pinned ${source.release.version}`)
    }
    if (comparison === 0) {
        return writeRefreshReport({
            schemaVersion: '1.0',
            status: 'current',
            sourceId: source.id,
            from,
            to: {version: target.versionText, tag: target.tag, commit: source.pin.commit, tagCommit: target.commit, provenance: source.provenance || null},
            applied: null,
            gap: null,
        }, outDir)
    }

    if (!tokens.private) {
        fail(
            'CLI_UPSTREAM_REFRESH_TOKEN_MISSING',
            `provision CLI_UPSTREAM_GITHUB_TOKEN (or REST_UPSTREAM_GITHUB_TOKEN / PRODUCT_DOC_LINKS_GITHUB_TOKEN) with contents:read on ${source.repository}`,
        )
    }

    const bump = await resolveVersionBumpCommit(fetchImpl, {source, version: target.versionText, token: tokens.private})
    const provenance = await provenanceForCommit(fetchImpl, {
        repository: source.repository,
        commit: bump.commit,
        message: bump.message,
        token: tokens.private,
    })
    const nextSource = refreshedSource(source, {
        version: target.versionText,
        tag: target.tag,
        commit: bump.commit,
        provenance,
        now: now(),
    })

    const skeleton = await extract({source: nextSource})
    validateSkeleton(skeleton, {source: nextSource})

    const commandList = fragments !== null
        ? fragments
        : fragmentsRoot
            ? loadFragmentGroups(fragmentsRoot)
            : []
    const gap = buildUpstreamGapReport({skeleton, fragments: commandList, ledger})

    const report = {
        schemaVersion: '1.0',
        status: mode === 'apply' ? 'applied' : mode === 'stage' ? 'staged' : mode === 'publish' ? 'verified' : 'refresh-available',
        sourceId: source.id,
        from,
        to: {
            version: target.versionText,
            tag: target.tag,
            commit: bump.commit,
            tagCommit: target.commit,
            provenance,
        },
        applied: null,
        gap,
    }

    if (shouldStage) {
        const nextLock = {schemaVersion: lock.schemaVersion, sources: [nextSource]}
        const metaRoot = fragmentsRoot ? path.resolve(fragmentsRoot, '..') : path.resolve(path.dirname(lockPath), '..')
        const canReconcile = Boolean(
            fragmentsRoot
            && fs.existsSync(path.join(metaRoot, 'commands'))
            && fs.existsSync(path.join(metaRoot, 'categories.json')),
        )
        const effectiveTranslation = {
            ...translation,
            ...pickTranslationOptions({...translationOptions, translation}),
            ...(translationOptions.env ? {env: translationOptions.env} : {}),
        }
        const runTranslation = {
            mode,
            changedKeys: translationOptions.changedKeys ?? translation.changedKeys ?? [],
            translation: effectiveTranslation,
        }
        if (canReconcile) {
            const scratch = outDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'cli-refresh-'))
            const stage = path.join(scratch, 'stage')
            const stagedMeta = path.join(stage, 'meta')
            try {
                report.narrative = await reconcileCliFragments({
                    metaRoot,
                    skeleton,
                    ledger,
                    version: target.versionText,
                    generatedAt: now(),
                    stageRoot: stagedMeta,
                    translationMode: mode,
                    translation: effectiveTranslation,
                    changedKeys: runTranslation.changedKeys,
                    ...(agent ? {agent: {...agent, artifactDir: agent.artifactDir ?? outDir}} : {}),
                })
                if (writesProduction) {
                    installCliMetaTree({from: stagedMeta, to: metaRoot, lockPath, lock: nextLock})
                } else if (mode === 'stage') {
                    report.staged = {stageRoot: stagedMeta, commit: nextSource.pin.commit}
                }
            } finally {
                if (!outDir && (writesProduction || writesStaged || reportStage)) fs.rmSync(scratch, {recursive: true, force: true})
            }
        } else if (writesProduction) {
            // Skeleton first, lock second: if the second rename fails the tree has a
            // skeleton newer than the lock, which every verifier rejects loudly.
            writeJsonAtomic(skeletonPath, skeleton)
            writeJsonAtomic(lockPath, nextLock)
        } else if (mode === 'publish') {
            fail('CLI_UPSTREAM_META_TREE_REQUIRED', 'publish mode requires a real CLI meta tree to verify translation completeness')
        }
        if (writesProduction) {
            // Re-read through the same validators CI uses, so a write that the
            // schema or the lock/skeleton pairing rejects fails the refresh run
            // instead of the next build.
            const verified = loadCliUpstreamLock(lockPath)
            readSkeletonFile(skeletonPath, {source: verified.source})
            report.applied = {lockPath, skeletonPath, commit: nextSource.pin.commit, fragments: canReconcile}
        } else if (writesStaged && !canReconcile) {
            fail('CLI_UPSTREAM_META_TREE_REQUIRED', 'stage mode requires a real CLI meta tree')
        }
    }

    return writeRefreshReport(report, outDir)
}

module.exports = {
    VERSION_FILE,
    cliVersionOf,
    provenanceForCommit,
    refreshedSource,
    renderRefreshReportMarkdown,
    resolveVersionBumpCommit,
    runRefresh,
    versionFilePath,
    writeJsonAtomic,
}