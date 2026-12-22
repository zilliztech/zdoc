#!/usr/bin/env node
'use strict'

// Deterministic staging gate for cloud-content fragment proposals (CA-WP3). The advisory
// cloud-content stage drafts `cloud-proposals.json`, but a model draft is never trusted on
// its own: this gate re-derives every fact from the group's `manual.yaml`, applies the
// proposed fragment in an isolated sandbox group, and runs the real `shared-docs build`
// over the whole manual. Only a fragment that survives that build (which includes the
// product-name check over the merged page) may ride the candidate PR.
//
// Staging is OFF by default (decision D1). Without `--stage` this is a pure dry run: it
// reports exactly what it would stage and never touches the group. With `--stage` the
// accepted fragments are written atomically into `<shared-docs>/content/` and staged with
// an exact-path `git add`; a page is never partially applied, and a failure after a write
// restores the original bytes before the run exits.
//
// `--candidate` marks a run whose output will actually be delivered as the candidate PR (the
// lane passes it in both modes). It makes the run write the CA-WP7 adjudication snapshot even in
// report mode (`stage_cloud_patches=false`): the report-mode executor has no other durable copy
// of the proposed bodies, so without it `accept` could only be exercised in tests. The snapshot
// records `staged: false` and carries every body, and the local dry-run contract is unchanged —
// a run with neither `--stage` nor `--candidate` still writes nothing.
//
// The sandbox keeps the group name as its directory basename: `groupContext()` validates
// `basename(root)` against the supported group list, so `<tmp>/stage/node` is a valid
// group while `<tmp>/stage-group` is not. `runBuild` resolves `dev` only for `pages`
// layouts, so a manual group (node, rust) never reads the `--dev` checkout; the value is
// still passed through to satisfy the CLI contract.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync, spawnSync } = require('node:child_process')
const { parseArgs } = require('../rest-upstream/decide-batches')
const { parseGroupManual } = require('./shared-docs-manual-decide')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { loadTypeScript } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'load-typescript'))
const { resolveGuidesSharedConfigSync } = require(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'adapters', 'guides-config-paths.cjs'))
const {
    CloudAdjudicationError,
    adjudication,
    readAdjudication,
    resolvePrHead,
    writeAdjudicationSnapshot,
} = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'cloud-adjudication-state'))
const { mergeCanonicalIntoAdjudicationState } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'shared-docs-decisions'))
const { buildManualSnapshotItems } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'shared-docs-manual-adjudication'))
const {
    collectTransformContentFiles,
    collectTransformContentFilesByPage,
    validateCloudProposalItem,
} = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'cloud-proposals.ts'))
const { parseProductNames, checkProductNames } = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'product-names', 'index.ts'))
const { parseLock } = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'lock.ts'))

// One candidate per declared fragment is expected in practice; the cap only bounds a
// pathological proposal document so a runaway draft cannot schedule unbounded builds.
const MAX_CANDIDATES = 8
// One combined build, one solo build per candidate for attribution, one confirmation
// build: 2 + MAX_CANDIDATES. The explicit cap makes an overrun a reported rollback
// instead of a stuck lane.
const MAX_BUILD_ATTEMPTS = 2 + MAX_CANDIDATES
const BUILD_TIMEOUT_MS = 10 * 60 * 1000
// Wall-clock ceiling for the whole gate, not per build. The lane job is capped at 30 minutes
// and the attempt cap alone permits 100 minutes of builds, so a hung or merely slow build
// would kill the job before `Deliver the candidate as a PR` and the lane would repeat the
// same timeout on the next tick. Twenty minutes leaves room for install, the upstream clone
// and the two model stages inside the job.
const GATE_BUDGET_MS = 20 * 60 * 1000
const MAX_DIAGNOSTIC_CHARS = 2000

function usage() {
    return 'Usage: node scripts/docs-workflow/shared-docs-manual-stage-cloud-patches.js [--proposals <cloud-proposals.json>] --shared-docs <groupDir> --repo <upstream-clone> --dev <repo-root> --out <dir> [--report <cloud-propose-report.json>] [--ledger <ledger.json>] [--lane-report <report.json>] [--pr-head <commit>] [--candidate] [--stage]\n' +
        '  --candidate  this run is the delivered candidate: write the adjudication snapshot even in\n' +
        '               report mode (staged: false, with every proposed body). The lane always passes it.\n' +
        '  --stage      additionally write the accepted fragments (decision D1; default off).\n' +
        '  --ledger / --lane-report add the L1 pending-addition manual_items to the schema-v2 snapshot.'
}

function fail(message) {
    throw new Error(message)
}

const normalizeContentFile = value => (value.startsWith('content/') ? value.slice('content/'.length) : value)

/** Flatten a build log into a bounded diagnostic: the diagnostic lines first, then the tail. */
function buildDiagnostic(stdout, stderr) {
    const lines = `${stdout ?? ''}\n${stderr ?? ''}`.split('\n').map(line => line.replace(/\s+$/u, '')).filter(Boolean)
    const diagnosticLines = lines.filter(line => /\[(?:both|current|next)[^\]]*\]\s+[A-Z][A-Z0-9_]+:/u.test(line) || /^(?:Build failed|CONFIG_|TRANSFORM_|PRODUCT_)/u.test(line))
    const chosen = [...new Set([...diagnosticLines, ...lines.slice(-8)])].slice(0, 16)
    const text = chosen.join('\n')
    return text.length > MAX_DIAGNOSTIC_CHARS ? `${text.slice(0, MAX_DIAGNOSTIC_CHARS)}\n…[truncated]` : text
}

/**
 * Resolve a proposal's `target_file` to a real fragment in `<groupDir>/content/`.
 * Rejects absolute paths, traversal, nested paths, and symlinks; the resolved file must sit
 * directly inside the content directory. Returns `{file}` or `{error}`.
 */
function resolveContentTarget(groupDir, targetFile) {
    if (typeof targetFile !== 'string' || targetFile.trim() === '') return { error: 'target_file is absent' }
    if (targetFile !== targetFile.trim()) return { error: 'target_file has leading or trailing whitespace' }
    if (path.isAbsolute(targetFile)) return { error: `target_file must be group-relative, not absolute: ${targetFile}` }
    if (targetFile.includes('\\') || targetFile.includes('\0')) return { error: `target_file must use forward slashes and no NUL byte: ${targetFile}` }
    const file = normalizeContentFile(targetFile)
    if (file === '' || file === '.' || file === '..' || file.includes('/')) {
        return { error: `target_file must be a bare filename under content/: ${targetFile}` }
    }
    const contentRoot = path.resolve(groupDir, 'content')
    const resolved = path.resolve(contentRoot, file)
    if (path.dirname(resolved) !== contentRoot) return { error: `target_file escapes content/: ${targetFile}` }
    try {
        if (fs.lstatSync(resolved).isSymbolicLink()) return { error: `target_file is a symbolic link: ${targetFile}` }
    } catch (error) {
        if (error.code !== 'ENOENT') throw error
        // A declared-but-absent fragment is legitimate: manual.yaml declares it, and the
        // proposal is the content that creates it. Only an unsafe path is rejected.
    }
    return { file }
}

/** List the logical pages of the upstream tree at one commit; undefined when unreadable. */
function listUpstreamPages(repoPath, sourceDir, commit) {
    try {
        const output = execFileSync('git', ['-C', repoPath, 'ls-tree', '-r', '--name-only', '-z', commit, '--', sourceDir], { maxBuffer: 32 * 1024 * 1024 })
        const prefix = `${sourceDir}/`
        const pages = output.toString('utf8').split('\0').filter(file => file.startsWith(prefix) && file.endsWith('.md')).map(file => file.slice(prefix.length))
        return pages.length > 0 ? new Set(pages) : undefined
    } catch {
        return undefined
    }
}

/**
 * Re-derive everything the gate needs from the group's own configuration. The proposal
 * document contributes only the drafts; pages, declared fragments, and the manual's
 * publish target all come from `manual.yaml` plus the pinned upstream tree. The document's
 * `head_pin` is only consulted after it matches one of the group's own `lock.yaml` pins, so
 * an untrusted document cannot widen the page set the contract validates against.
 */
function loadGroupTruth({ groupDir, groupName, repoPath, headPin }) {
    const manualText = fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8')
    const manual = parseGroupManual(manualText, groupDir, [groupName])
    const pages = new Set([
        ...Object.keys(manual.transforms ?? {}),
        ...Object.keys(manual.metadata ?? {}).filter(page => page.endsWith('.md')),
        ...Object.keys(manual.cloud_pages ?? {}),
    ])
    const trustedPin = trustedHeadPin(groupDir, headPin)
    if (repoPath && trustedPin) {
        const upstream = listUpstreamPages(repoPath, manual.source.dir, trustedPin)
        if (upstream) for (const page of upstream) pages.add(page)
    }
    return {
        manual,
        pages,
        transformContentFiles: collectTransformContentFiles(manual),
        transformContentFilesByPage: collectTransformContentFilesByPage(manual),
    }
}

/** The document's `head_pin`, but only when the group's own lock already names that commit. */
function trustedHeadPin(groupDir, headPin) {
    if (typeof headPin !== 'string' || !/^[0-9a-f]{40}$/u.test(headPin)) return undefined
    let text
    try {
        text = fs.readFileSync(path.join(groupDir, 'lock.yaml'), 'utf8')
    } catch (error) {
        if (error.code !== 'ENOENT') throw error
        return undefined
    }
    const parsed = parseLock(text, { file: `${path.basename(groupDir)}/lock.yaml` })
    if ('errors' in parsed) return undefined
    const pins = new Set([parsed.lock.current, parsed.lock.next].filter(pin => typeof pin === 'string'))
    return pins.has(headPin) ? headPin : undefined
}

/**
 * Select stageable candidates. Every rejection is reported with its reason; nothing is
 * dropped silently. Items keep their document order so the report is deterministic.
 */
function selectCandidates(items, truth, { groupDir } = {}) {
    const candidates = []
    const skipped = []
    const seen = new Set()
    const seenIds = new Set()
    const skip = (item, reason, category) => skipped.push({
        id: typeof item?.id === 'string' ? item.id : undefined,
        page: typeof item?.page === 'string' ? item.page : undefined,
        kind: typeof item?.kind === 'string' ? item.kind : undefined,
        target_file: typeof item?.target_file === 'string' ? item.target_file : undefined,
        category,
        reason,
    })
    for (const item of items) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) { skip(item, 'item is not a JSON object', 'invalid'); continue }
        if (item.kind !== 'update_transform_fragment') {
            skip(item, `kind ${String(item.kind)} is not stageable; only update_transform_fragment fragments are staged`, 'not-selected')
            continue
        }
        if (item.confidence !== 'high') { skip(item, `confidence ${String(item.confidence)} is not high`, 'not-selected'); continue }
        if (item.validation?.passed !== true) { skip(item, 'validation.passed is not true', 'not-selected'); continue }
        const target = resolveContentTarget(groupDir, item.target_file)
        if (target.error) { skip(item, target.error, 'unsafe-target'); continue }
        const declaredForPage = truth.transformContentFilesByPage.get(String(item.page)) ?? new Set()
        if (!declaredForPage.has(target.file)) {
            skip(item, `target_file ${item.target_file} is not declared in manual.yaml transforms for page ${String(item.page)}`, 'undeclared-target')
            continue
        }
        if (typeof item.proposed_content !== 'string' || item.proposed_content.trim() === '') {
            skip(item, 'proposed_content is absent or empty', 'invalid')
            continue
        }
        // Re-run the real contract against the freshly derived page set and declarations;
        // the document's own `validation.passed` is never the last word.
        const contract = validateCloudProposalItem(item, {
            pages: truth.pages,
            transformContentFiles: truth.transformContentFiles,
            transformContentFilesByPage: truth.transformContentFilesByPage,
        })
        if (!contract.passed) { skip(item, `contract: ${contract.errors.join('; ')}`, 'invalid'); continue }
        const key = `${item.page}\0${target.file}`
        if (seenIds.has(item.id)) { skip(item, `duplicate proposal id ${item.id}`, 'duplicate'); continue }
        if (seen.has(key)) { skip(item, `duplicate proposal for ${item.page} ${target.file}`, 'duplicate'); continue }
        seenIds.add(item.id)
        seen.add(key)
        candidates.push({
            id: item.id,
            page: item.page,
            target_file: item.target_file,
            file: target.file,
            content: item.proposed_content,
            summary: item.summary,
        })
    }
    const overflow = candidates.slice(MAX_CANDIDATES)
    for (const candidate of overflow) skipped.push({ id: candidate.id, page: candidate.page, kind: 'update_transform_fragment', target_file: candidate.target_file, category: 'over-cap', reason: `more than ${MAX_CANDIDATES} stageable candidates in one run` })
    return { candidates: candidates.slice(0, MAX_CANDIDATES), skipped }
}

/** Product-name preflight for one fragment, independent of the build's merged-page check. */
function productNamePreflight({ groupDir, groupName, manual, candidate }) {
    const resolved = groupName === 'guides'
        ? resolveGuidesSharedConfigSync({ site: 'en', groupRoot: groupDir })
        : { configRoot: groupDir, configPath: `shared-docs/${groupName}` }
    const rulesFile = path.join(resolved.configRoot, 'product-names.yaml')
    const displayRulesFile = resolved.configPath ? `${resolved.configPath}/product-names.yaml` : `shared-docs/${groupName}/product-names.yaml`
    let text
    try {
        text = fs.readFileSync(rulesFile, 'utf8')
    } catch (error) {
        if (error.code !== 'ENOENT') throw error
        return { ok: false, reason: `${displayRulesFile} is absent, so product names cannot be verified` }
    }
    const parsed = parseProductNames(text, { file: displayRulesFile })
    if ('errors' in parsed) return { ok: false, reason: `product-names.yaml does not parse: ${parsed.errors.map(error => error.message).join('; ')}` }
    const file = `shared-docs/${groupName}/content/${candidate.file}`
    const checked = checkProductNames({
        mdx: candidate.content,
        rules: parsed.rules,
        manual: manual.publish?.manual ?? groupName,
        sources: [{ kind: 'content-file', file, text: candidate.content }],
        rulesFile: displayRulesFile,
        context: { file },
    })
    if (checked.errors.length > 0) {
        return { ok: false, reason: `product-name check failed: ${checked.errors.map(error => `${error.code}: ${error.message}`).join('; ')}` }
    }
    return { ok: true }
}

function createSandbox(sandboxRoot, groupDir, groupName, candidates) {
    const sandboxGroup = path.join(sandboxRoot, groupName)
    fs.rmSync(sandboxGroup, { recursive: true, force: true })
    fs.cpSync(groupDir, sandboxGroup, { recursive: true })
    for (const candidate of candidates) {
        const target = path.join(sandboxGroup, 'content', candidate.file)
        fs.mkdirSync(path.dirname(target), { recursive: true })
        fs.writeFileSync(target, candidate.content)
    }
    return sandboxGroup
}

/** The real CLI, exactly as `pnpm docs-tooling shared-docs build` runs it from the repo root. */
function runRealBuild({ sandboxGroup, repoPath, devPath, outDir, timeoutMs = BUILD_TIMEOUT_MS, env = process.env }) {
    const result = spawnSync('pnpm', ['docs-tooling', 'shared-docs', 'build',
        '--shared-docs', sandboxGroup, '--repo', repoPath, '--dev', devPath, '--out', outDir], {
        cwd: REPOSITORY_ROOT, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024, env,
    })
    if (result.error) {
        if (result.error.code === 'ENOENT') fail('cannot run the shared-docs build: pnpm is not on PATH')
        fail(`cannot run the shared-docs build: ${result.error.message}`)
    }
    const status = result.status ?? 1
    return { ok: status === 0, status, diagnostic: buildDiagnostic(result.stdout, result.stderr) }
}

/**
 * Build a candidate set. A page is accepted only when a real build that included it exited
 * 0. Manual groups reject `--page` (`--page is not supported for manual groups`), so there
 * is no per-page incremental build to lean on: the whole candidate set is built together,
 * and only when that fails is each candidate attributed with a solo build. The survivors
 * are then rebuilt together, so the accepted set is exactly what a green build covered. If
 * every candidate passes alone but the union still fails, no subset is proven, so the whole
 * set rolls back instead of shipping an unvalidated combination.
 */
function evaluateCandidates({ candidates, groupDir, groupName, workRoot, repoPath, devPath, buildRunner, attempts,
    deadlineMs = Date.now() + GATE_BUDGET_MS }) {
    const accepted = []
    const rolledBack = []
    const rollback = (candidate, reason, diagnostic) => rolledBack.push({
        id: candidate.id, page: candidate.page, target_file: candidate.target_file, file: candidate.file, reason,
        ...(diagnostic ? { diagnostic } : {}),
    })
    // The lane job is capped at 30 minutes, so the gate cannot be allowed to spend the
    // attempt cap's full 100 minutes on builds: a hung build would kill the job before the
    // candidate PR is delivered, and the lane would repeat the same timeout every run. Each
    // build is clamped to whatever is left of the budget, and running out is a reported
    // rollback rather than a killed job.
    const budgetLeft = () => deadlineMs - Date.now()
    const buildOnce = subset => {
        const attempt = attempts.length + 1
        const sandboxRoot = path.join(workRoot, `build-${attempt}`)
        fs.mkdirSync(sandboxRoot, { recursive: true })
        const sandboxGroup = createSandbox(sandboxRoot, groupDir, groupName, subset)
        const outDir = path.join(sandboxRoot, 'out')
        const result = buildRunner({ sandboxGroup, repoPath, devPath, outDir,
            timeoutMs: Math.max(1, Math.min(BUILD_TIMEOUT_MS, budgetLeft())) })
        attempts.push({ build: attempt, candidates: subset.map(candidate => candidate.id), ok: result.ok, status: result.status })
        return result
    }

    let active = candidates
    if (active.length === 0) return { accepted, rolledBack, attempts }
    if (attempts.length >= MAX_BUILD_ATTEMPTS) {
        for (const candidate of active) rollback(candidate, 'build attempt cap reached before this candidate was validated')
        return { accepted, rolledBack, attempts }
    }
    if (budgetLeft() <= 0) {
        for (const candidate of active) rollback(candidate, 'the gate wall-clock budget was exhausted before this candidate was validated')
        return { accepted, rolledBack, attempts }
    }
    const combined = buildOnce(active)
    if (combined.ok) {
        const acceptedWithoutAttribution = active.map(candidate => ({ ...candidate, build: 'passed', attribution: 'combined' }))
        return { accepted: acceptedWithoutAttribution, rolledBack, attempts }
    }
    const failing = new Set()
    for (const candidate of active) {
        if (attempts.length >= MAX_BUILD_ATTEMPTS) {
            rollback(candidate, 'build attempt cap reached before this candidate was validated')
            continue
        }
        if (budgetLeft() <= 0) {
            rollback(candidate, 'the gate wall-clock budget was exhausted before this candidate was validated')
            continue
        }
        const solo = buildOnce([candidate])
        if (!solo.ok) {
            failing.add(candidate.id)
            rollback(candidate, 'the shared-docs build failed for this fragment', solo.diagnostic)
        }
    }
    const survivors = active.filter(candidate => !failing.has(candidate.id) && !rolledBack.some(entry => entry.id === candidate.id))
    if (survivors.length === 0) return { accepted, rolledBack, attempts }
    if (survivors.length === active.length) {
        for (const candidate of survivors) {
            rollback(candidate, 'the combined build failed while every candidate passed a solo build, so no validated subset includes this fragment', combined.diagnostic)
        }
        return { accepted, rolledBack, attempts }
    }
    if (attempts.length >= MAX_BUILD_ATTEMPTS) {
        for (const candidate of survivors) rollback(candidate, 'build attempt cap reached before the remaining set was rebuilt')
        return { accepted, rolledBack, attempts }
    }
    if (budgetLeft() <= 0) {
        for (const candidate of survivors) rollback(candidate, 'the gate wall-clock budget was exhausted before the remaining set was rebuilt')
        return { accepted, rolledBack, attempts }
    }
    const confirmation = buildOnce(survivors)
    if (confirmation.ok) {
        for (const candidate of survivors) accepted.push({ ...candidate, build: 'passed', attribution: 'combined-after-attribution' })
    } else {
        for (const candidate of survivors) {
            rollback(candidate, 'the combined build failed after the failing candidates were removed', confirmation.diagnostic)
        }
    }
    return { accepted, rolledBack, attempts }
}

/** Write accepted fragments into the real group, then stage exactly those paths. */
function applyToGroup({ groupDir, gitRoot, accepted }) {
    if (accepted.length === 0) return { staged: [], alreadyMatching: [] }
    const originals = new Map()
    const alreadyMatching = []
    try {
        for (const candidate of accepted) {
            const target = path.join(groupDir, 'content', candidate.file)
            const original = fs.existsSync(target) ? fs.readFileSync(target) : null
            originals.set(target, original)
            const next = Buffer.from(candidate.content)
            if (original !== null && original.equals(next)) { alreadyMatching.push(candidate.file); continue }
            fs.mkdirSync(path.dirname(target), { recursive: true })
            const temp = `${target}.staging-${process.pid}`
            fs.writeFileSync(temp, next)
            fs.renameSync(temp, target)
        }
    } catch (error) {
        // A temp file survives when `renameSync` throws after `writeFileSync`, and the restore
        // loop below only rewrites the recorded originals, so remove the staging temps too.
        for (const target of originals.keys()) fs.rmSync(`${target}.staging-${process.pid}`, { force: true })
        for (const [target, original] of originals) {
            try {
                if (original === null) fs.rmSync(target, { force: true })
                else fs.writeFileSync(target, original)
            } catch { /* best effort: the original error is the reported one */ }
        }
        fail(`staging aborted and the written fragments were restored: ${error.message}`)
    }
    const paths = accepted.map(candidate => path.relative(gitRoot, path.join(groupDir, 'content', candidate.file)).split(path.sep).join('/'))
    const staged = spawnSync('git', ['-C', gitRoot, 'add', '--', ...paths], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
    if (staged.error || staged.status !== 0) {
        for (const [target, original] of originals) {
            try {
                if (original === null) fs.rmSync(target, { force: true })
                else fs.writeFileSync(target, original)
            } catch { /* best effort */ }
        }
        fail(`staging aborted: git add failed: ${staged.error?.message ?? staged.stderr}`)
    }
    return { staged: paths, alreadyMatching }
}

function resolveGitRoot(groupDir) {
    const result = spawnSync('git', ['-C', groupDir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' })
    if (result.error || result.status !== 0) fail(`--stage requires the group directory to live in a Git worktree: ${result.error?.message ?? result.stderr.trim()}`)
    return result.stdout.trim()
}

/** Pages the propose report names as candidates but that produced no adjudicable item
 * (global review gap 7): `unit_too_large`, `no_body`, `filename_unusable`, a failed check, and
 * the like. They are listed for the reviewer and are never counted as unreviewed. */
function collectNotProposed(report) {
    if (!report || typeof report !== 'object') return []
    const entries = []
    const units = Array.isArray(report.units) ? report.units : []
    for (const unit of units) {
        if (!unit || typeof unit.page !== 'string') continue
        if (unit.status === 'passed' || unit.status === 'passed+flagged' || unit.status === 'flagged' || unit.status === 'drafting') continue
        entries.push({
            page: unit.page,
            ...(typeof unit.content_file === 'string' ? { target_file: unit.content_file } : {}),
            status: typeof unit.status === 'string' ? unit.status : 'not_proposed',
            ...(typeof unit.reason === 'string' ? { reason: unit.reason } : {}),
        })
    }
    if (entries.length === 0 && Array.isArray(report.pages)) {
        for (const page of report.pages) {
            if (!page || typeof page.page !== 'string') continue
            if (page.transformRules === 0 && page.diffAvailable === true) {
                // A changed page with no active transform rule is not a candidate at all; it is
                // not "not proposed", it was never in scope.
                continue
            }
            if (page.diffAvailable === false) {
                entries.push({ page: page.page, status: 'diff_unavailable', reason: 'the upstream diff could not be read' })
            }
        }
    }
    return entries.sort((left, right) => (left.page < right.page ? -1 : left.page > right.page ? 1 : 0))
}

/**
 * Write the adjudication snapshot the reviewer replies against (CA-WP7).
 *
 * Written only by a `--stage` run that actually staged bytes, into the same commit set as those
 * bytes: the snapshot names `pr_head` (the commit it is written on top of) and the content hash
 * of every staged fragment, and the executor refuses a reply whose proposals or head no longer
 * match. The existing decision ledger is preserved — a lane re-run replaces the proposal
 * snapshot, never the human decisions — and `git add`s exactly this one path.
 */
function writeAdjudication({ groupDir, gitRoot, groupName, document, accepted, originals, proposeReport, buildCount, prHead, staged, manualItems = [], fallbackPins = {} }) {
    const items = accepted.map(candidate => ({
        id: candidate.id,
        page: candidate.page,
        kind: 'update_transform_fragment',
        target_file: candidate.file,
        new_page: false,
        matched_by: undefined,
        summary: candidate.summary ?? 'Refresh a Cloud-only transform fragment.',
        evidence: [],
        gate: `build-proven (${buildCount} build(s))`,
        preservation: adjudication.computePreservationDelta(originals.get(candidate.file) ?? '', candidate.content, {
            page: candidate.page,
            file: candidate.file,
        }),
    }))
    const advisory = document.items
        .filter(item => item && typeof item === 'object' && item.validation?.passed === true
            && !adjudication.isBodyItem({ kind: item.kind, target_file: item.target_file }))
        .map(item => ({
            id: item.id,
            page: item.page,
            kind: item.kind,
            summary: item.summary,
            // D2: a `propose_upstream_marker` advisory carries its validated marker request into
            // the snapshot so the human-approved canonical decision can be delivered without
            // re-trusting any agent prose. The snapshot parser re-validates the shape.
            ...(item.kind === 'propose_upstream_marker' && item.upstream_marker_request !== undefined
                ? { upstream_marker_request: item.upstream_marker_request }
                : {}),
        }))
    const basePin = typeof document.base_pin === 'string' ? document.base_pin : fallbackPins.base_pin
    const headPin = typeof document.head_pin === 'string' ? document.head_pin : fallbackPins.head_pin
    const written = writeAdjudicationSnapshot({
        groupDir,
        group: groupName,
        mode: 'shared-page',
        build: decisions => adjudication.buildAdjudicationSnapshot({
            group: groupName,
            mode: 'shared-page',
            staged,
            prHead,
            ...(typeof basePin === 'string' ? { basePin } : {}),
            ...(typeof headPin === 'string' ? { headPin } : {}),
            items,
            advisory,
            ...(manualItems.length > 0 ? { manualItems } : {}),
            bodies: new Map(accepted.map(candidate => [candidate.id, candidate.content])),
            decisions,
            notProposed: collectNotProposed(proposeReport),
        }),
    })
    // Resolve both sides before taking the relative path: `git rev-parse --show-toplevel`
    // returns the canonical path, so a checkout reached through a symlink (macOS `/var`) would
    // otherwise produce a `../..` path outside the repository.
    const realRoot = fs.realpathSync(gitRoot)
    const relative = path.relative(realRoot, fs.realpathSync(written.path)).split(path.sep).join('/')
    const added = spawnSync('git', ['-C', realRoot, 'add', '--', relative], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
    if (added.error || added.status !== 0) {
        fail(`the adjudication snapshot could not be staged: ${added.error?.message ?? added.stderr}`)
    }
    return { ...written, path: relative }
}

/** Deterministic, PR-body-ready rendering: no timestamps, stable section and item order. */
function renderStagingMarkdown(report) {
    const mode = report.stage ? 'staged' : 'dry run (staging disabled)'
    const lines = [
        `## Cloud patch staging (${report.group})`,
        '',
        `- Mode: ${mode}`,
        `- Proposals: \`${report.proposals ? path.basename(report.proposals) : 'none'}\``,
        ...(report.adjudication?.manual_items ? [`- Pending manual additions: ${report.adjudication.manual_items}`] : []),
        `- Candidates: ${report.counts.candidates}; accepted: ${report.counts.accepted}; skipped: ${report.counts.skipped}; rolled back: ${report.counts.rolledBack}`,
        `- Builds run: ${report.builds}`,
        '',
    ]
    if (report.accepted.length === 0 && report.rolledBack.length === 0 && report.skipped.length === 0) {
        const revived = report.adjudication?.manual_items ?? 0
        if (revived === 0) {
            lines.push('No cloud-content fragment proposals were present; nothing to stage.', '')
            return lines.join('\n')
        }
        // Revival run (PR-12): an up-to-date lane with deferred pending additions. No fragment
        // byte was written; the snapshot is the only content, and the adjudication summary below
        // is what the reviewer reads.
        lines.push('No fresh upstream diff produced a fragment proposal. The deferred pending addition(s) carried by the group ledger are revived below for adjudication; nothing has been written to the branch.', '')
    }
    if (report.accepted.length > 0) {
        lines.push(report.stage ? '### Staged fragments' : '### Fragments that would be staged', '')
        for (const entry of report.accepted) {
            const already = entry.already_matching ? ' (already matches the group content)' : ''
            lines.push(`- \`${entry.file}\` for page \`${entry.page}\` (proposal \`${entry.id}\`)${already}`)
        }
        lines.push('')
    }
    if (report.rolledBack.length > 0) {
        lines.push('### Rolled back', '')
        for (const entry of report.rolledBack) {
            lines.push(`- \`${entry.file}\` for page \`${entry.page}\` (proposal \`${entry.id}\`): ${entry.reason}`)
            if (entry.diagnostic) {
                lines.push('', '  ```', ...entry.diagnostic.split('\n').map(line => `  ${line}`), '  ```', '')
            }
        }
        lines.push('')
    }
    if (report.skipped.length > 0) {
        lines.push('### Skipped proposals', '')
        for (const entry of report.skipped) {
            const identity = entry.id ?? entry.page ?? '(unknown item)'
            const target = entry.target_file ? ` → \`${entry.target_file}\`` : ''
            lines.push(`- \`${identity}\`${target}: ${entry.reason}`)
        }
        lines.push('')
    }
    if (report.stage) lines.push('The staged fragments are committed on this candidate branch.', '')
    else if (report.adjudication) {
        lines.push('No fragment byte was written. The build-proven proposals are in the adjudication snapshot; the pull request body lists them and an `accept` reply comment lands the chosen bodies (the reply block is pre-filled `defer`).', '')
    } else lines.push('No file was written. Re-run with `stage_cloud_patches=true` after the proposals have been reviewed.', '')
    if (report.adjudication) {
        const action = report.stage ? 'to drop an item' : 'to land, defer or reject an item'
        lines.push('', `Adjudication snapshot: \`${report.adjudication.path}\` (${report.adjudication.items} item(s), ${report.adjudication.manual_items ?? 0} pending manual addition(s), ${report.adjudication.advisory} advisory, ${report.adjudication.not_proposed} page(s) not proposed). Reply in a PR comment with the block in the "Cloud-content proposals" section ${action}.`, '')
    }
    return lines.join('\n')
}

async function stageCloudPatches({
    proposalsPath = undefined,
    reportPath = undefined,
    ledgerPath = undefined,
    laneReportPath = undefined,
    sharedDocsPath = 'shared-docs',
    repoPath,
    devPath,
    outDir,
    stage = false,
    candidate = false,
    prHead = undefined,
    workRoot = undefined,
    buildRunner = runRealBuild,
    deadlineMs = Date.now() + GATE_BUDGET_MS,
} = {}) {
    if ((!proposalsPath && !ledgerPath && !laneReportPath) || !sharedDocsPath || !repoPath || !devPath || !outDir) fail(usage())
    const resolvedGroupDir = path.resolve(process.cwd(), sharedDocsPath)
    if (!fs.existsSync(path.join(resolvedGroupDir, 'manual.yaml'))) fail(`${sharedDocsPath} is not a manual-layout group: manual.yaml is missing`)
    if (!fs.existsSync(repoPath)) fail(`--repo ${repoPath} does not exist`)
    const groupName = path.basename(resolvedGroupDir)

    let laneReport
    if (laneReportPath !== undefined) {
        try {
            laneReport = JSON.parse(fs.readFileSync(laneReportPath, 'utf8'))
        } catch (error) {
            fail(`cannot read --lane-report: ${error.message}`)
        }
        if (!laneReport || typeof laneReport !== 'object' || Array.isArray(laneReport)) fail('--lane-report must be a lane report object')
    }
    let ledgerText
    if (ledgerPath !== undefined) {
        try {
            ledgerText = fs.readFileSync(ledgerPath, 'utf8')
        } catch (error) {
            fail(`cannot read --ledger: ${error.message}`)
        }
    }
    let document
    if (proposalsPath !== undefined) {
        try {
            document = JSON.parse(fs.readFileSync(proposalsPath, 'utf8'))
        } catch (error) {
            fail(`cannot read --proposals: ${error.message}`)
        }
        if (!document || typeof document !== 'object' || Array.isArray(document) || !Array.isArray(document.items)) {
            fail('--proposals must be a cloud-proposals document with an items array')
        }
    } else {
        // L1 pending additions can produce the snapshot without any cloud-fragment proposal.
        document = {
            schema_version: 1,
            group: groupName,
            mode: 'shared-page',
            base_pin: typeof laneReport?.from === 'string' ? laneReport.from : undefined,
            head_pin: typeof laneReport?.to === 'string' ? laneReport.to : undefined,
            model: '',
            degraded: false,
            items: [],
        }
    }
    let proposeReport
    if (reportPath !== undefined) {
        try {
            proposeReport = JSON.parse(fs.readFileSync(reportPath, 'utf8'))
        } catch (error) {
            fail(`cannot read --report: ${error.message}`)
        }
        if (!proposeReport || typeof proposeReport !== 'object' || Array.isArray(proposeReport)) fail('--report must be a cloud-propose report object')
    }
    const truth = loadGroupTruth({ groupDir: resolvedGroupDir, groupName, repoPath: path.resolve(repoPath), headPin: document.head_pin })
    const selection = selectCandidates(document.items, truth, { groupDir: resolvedGroupDir })
    // A delivered candidate always needs the head binding; a pure dry run does not.
    const gitRoot = stage || candidate ? resolveGitRoot(resolvedGroupDir) : undefined

    // L1 pending additions: read the decision state (legacy snapshot + canonical store) so a
    // rejected page stays suppressed and a deferred page keeps its pinned source range.
    let manualItems = []
    if (laneReport !== undefined || ledgerText !== undefined) {
        let state = { group: groupName, mode: 'shared-page', decisions: [] }
        try {
            const existing = readAdjudication({ groupDir: resolvedGroupDir, group: groupName, mode: 'shared-page' })
            state = existing.state
        } catch (error) {
            if (!(error instanceof CloudAdjudicationError)) throw error
            fail(error.message)
        }
        try {
            const merged = mergeCanonicalIntoAdjudicationState({
                groupDir: resolvedGroupDir,
                group: groupName,
                mode: 'shared-page',
                snapshot: { decisions: state.decisions },
            })
            state = { ...state, decisions: merged.decisions }
        } catch {
            // Missing/unreadable canonical stores are handled by the adjudication reader itself;
            // the legacy snapshot state remains authoritative for this builder.
        }
        const manualText = fs.readFileSync(path.join(resolvedGroupDir, 'manual.yaml'), 'utf8')
        try {
            manualItems = buildManualSnapshotItems({
                groupDir: resolvedGroupDir,
                group: groupName,
                manualText,
                ledgerText,
                laneReport: laneReport ?? { addedPending: [], from: document.base_pin, to: document.head_pin },
                state,
            })
        } catch (error) {
            fail(`cannot derive manual adjudication items: ${error.message}`)
        }
    }

    const createdWorkRoot = workRoot === undefined
    // The build refuses an output path with a symlink component (`/tmp` is one on macOS),
    // so every sandbox path is derived from a fully resolved root.
    let sandboxRoot
    if (createdWorkRoot) {
        sandboxRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'shared-docs-stage-')))
    } else {
        fs.mkdirSync(path.resolve(workRoot), { recursive: true })
        sandboxRoot = fs.realpathSync(path.resolve(workRoot))
    }
    const attempts = []
    const accepted = []
    const rolledBack = []
    try {
        // The product-name preflight is cheap and diagnostic: a fragment that cannot pass
        // the group's own rules never reaches a build.
        const preflighted = []
        for (const candidate of selection.candidates) {
            const checked = productNamePreflight({ groupDir: resolvedGroupDir, groupName, manual: truth.manual, candidate })
            if (checked.ok) preflighted.push(candidate)
            else rolledBack.push({ id: candidate.id, page: candidate.page, target_file: candidate.target_file, file: candidate.file, reason: checked.reason })
        }
        const evaluated = evaluateCandidates({
            candidates: preflighted, groupDir: resolvedGroupDir, groupName, workRoot: sandboxRoot,
            repoPath: path.resolve(repoPath), devPath, buildRunner, attempts, deadlineMs,
        })
        accepted.push(...evaluated.accepted)
        rolledBack.push(...evaluated.rolledBack)
    } finally {
        if (createdWorkRoot) fs.rmSync(sandboxRoot, { recursive: true, force: true })
    }

    // The preservation signal needs the bytes each fragment had before this run; read them before
    // the staging write replaces them.
    const originals = new Map()
    for (const candidate of accepted) {
        try {
            originals.set(candidate.file, fs.readFileSync(path.join(resolvedGroupDir, 'content', candidate.file), 'utf8'))
        } catch (error) {
            if (error.code !== 'ENOENT') throw error
            originals.set(candidate.file, '')
        }
    }
    const applied = stage ? applyToGroup({ groupDir: resolvedGroupDir, gitRoot, accepted }) : { staged: [], alreadyMatching: [] }
    // The adjudication snapshot ships with the candidate: one commit set, so merging the PR
    // carries the proposals and their decision ledger together. It is written whenever this run
    // is the delivered candidate (`--candidate`) or is staging bytes, and there is at least one
    // build-proven proposal. Report mode carries every proposed body because nothing else in the
    // pipeline is a durable copy of them (global review gap 2); the local dry run still writes
    // nothing because it passes neither flag.
    let adjudicationResult
    if ((stage || candidate) && (accepted.length > 0 || manualItems.length > 0)) {
        try {
            adjudicationResult = writeAdjudication({
                groupDir: resolvedGroupDir,
                gitRoot,
                groupName,
                document,
                accepted,
                originals,
                proposeReport,
                buildCount: attempts.length,
                prHead: prHead ?? resolvePrHead(gitRoot),
                staged: stage,
                manualItems,
                fallbackPins: {
                    ...(typeof laneReport?.from === 'string' ? { base_pin: laneReport.from } : {}),
                    ...(typeof laneReport?.to === 'string' ? { head_pin: laneReport.to } : {}),
                },
            })
        } catch (error) {
            if (error instanceof CloudAdjudicationError) fail(error.message)
            throw error
        }
    }
    const report = {
        schema_version: 1,
        kind: 'shared-docs-cloud-patch-staging',
        stage,
        candidate,
        group: groupName,
        proposals: proposalsPath,
        ledger: ledgerPath,
        lane_report: laneReportPath,
        pins: {
            base_pin: document.base_pin ?? laneReport?.from,
            head_pin: document.head_pin ?? laneReport?.to,
        },
        builds: attempts.length,
        counts: {
            items: document.items.length,
            candidates: selection.candidates.length,
            accepted: accepted.length,
            skipped: selection.skipped.length,
            rolledBack: rolledBack.length,
            staged: applied.staged.length,
        },
        accepted: accepted.map(entry => ({
            id: entry.id,
            page: entry.page,
            target_file: entry.target_file,
            file: entry.file,
            build: entry.build,
            attribution: entry.attribution,
            product_names: 'passed',
            already_matching: applied.alreadyMatching.includes(entry.file),
        })),
        skipped: selection.skipped,
        rolledBack,
        staged_paths: applied.staged,
        adjudication: adjudicationResult === undefined ? undefined : {
            path: adjudicationResult.path,
            written: adjudicationResult.written,
            proposals_sha256: adjudicationResult.snapshot.proposals_sha256,
            pr_head: adjudicationResult.snapshot.pr_head,
            items: adjudicationResult.snapshot.items.length,
            advisory: adjudicationResult.snapshot.advisory.length,
            manual_items: adjudicationResult.snapshot.manual_items?.length ?? 0,
            not_proposed: adjudicationResult.snapshot.not_proposed.length,
        },
        attempts,
    }
    const resolvedOutDir = path.resolve(outDir)
    fs.mkdirSync(resolvedOutDir, { recursive: true })
    const jsonPath = path.join(resolvedOutDir, 'cloud-patch-staging.json')
    const markdownPath = path.join(resolvedOutDir, 'cloud-patch-staging.md')
    fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`)
    fs.writeFileSync(markdownPath, `${renderStagingMarkdown(report)}\n`)
    // The reviewer-facing template comes from the snapshot itself, and the workflow puts it into
    // the PR body before any truncatable appendix so the reply block can never be cut.
    if (adjudicationResult !== undefined) {
        fs.writeFileSync(path.join(resolvedOutDir, 'adjudication-template.md'),
            adjudication.renderAdjudicationTemplate(adjudicationResult.snapshot))
    }
    console.log(`cloud patch staging (${stage ? 'staged' : 'dry run'}): ${report.counts.accepted} accepted / ${report.counts.skipped} skipped / ${report.counts.rolledBack} rolled back from ${report.counts.items} item(s); ${report.builds} build(s) -> ${jsonPath}`)
    return { report, jsonPath, markdownPath, adjudicationPath: adjudicationResult?.path, adjudicationSnapshot: adjudicationResult?.snapshot }
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    if (args.has('help')) {
        process.stdout.write(`${usage()}\n`)
        return
    }
    const known = new Set(['proposals', 'report', 'ledger', 'lane-report', 'shared-docs', 'repo', 'dev', 'out', 'stage', 'candidate', 'group', 'pr-head', 'help'])
    for (const key of args.keys()) if (!known.has(key)) fail(`${usage()}\nunknown option: --${key}`)
    await stageCloudPatches({
        proposalsPath: args.get('proposals') ?? undefined,
        reportPath: args.get('report'),
        ledgerPath: args.get('ledger') ?? undefined,
        laneReportPath: args.get('lane-report') ?? undefined,
        sharedDocsPath: args.get('shared-docs') ?? 'shared-docs',
        repoPath: args.get('repo'),
        devPath: args.get('dev'),
        outDir: args.get('out'),
        stage: args.get('stage') === 'true',
        candidate: args.get('candidate') === 'true',
        prHead: args.get('pr-head') ?? undefined,
        group: args.get('group'),
    })
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {
    stageCloudPatches,
    selectCandidates,
    resolveContentTarget,
    loadGroupTruth,
    productNamePreflight,
    evaluateCandidates,
    applyToGroup,
    writeAdjudication,
    collectNotProposed,
    renderStagingMarkdown,
    runRealBuild,
    buildDiagnostic,
    listUpstreamPages,
    MAX_CANDIDATES,
    MAX_BUILD_ATTEMPTS,
}