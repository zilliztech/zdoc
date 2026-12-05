#!/usr/bin/env node
'use strict'

// PR-comment adjudication executor for cloud-content proposals (design 12 / CA-WP7).
//
// The two cloud lanes (shared-page and cloud-pages) draft advisory proposals and commit the ones
// that pass a full `shared-docs build` into a candidate PR. This script is the interactive layer
// that turns a human's decision, posted as a structured block in a PR **comment**, into a
// deterministic commit on that PR's branch. It is deliberately narrow:
//
//   - only comments are read. The PR body carries the same block as inert template text; editing
//     the body does nothing, and a comment posted by a bot identity is refused.
//   - the command binds to one revision. `proposals_sha256` (computed over the item identity
//     tuples, never the envelope) must match the snapshot committed at the PR head, and
//     `snapshot.pr_head` must be the head's parent — the snapshot ships in the candidate tip
//     commit, so any later push changes the tip's parent and every older reply is refused
//     wholesale. Nothing is ever reapplied to different bytes.
//   - the two modes have inverted defaults. With `staged: true` the proposed bytes are already
//     in the PR; `accept` writes nothing and `reject`/`defer` *remove* those bytes. With
//     `staged: false` nothing has been written yet; `accept` lands the body and silence
//     publishes nothing. The template is rendered with the matching default.
//   - a removal is a write and must still build. `reject`/`defer` restore the target file from
//     the PR's merge base, then run the same sandboxed `shared-docs build` proof the staging
//     gates use; a failing proof restores the item's pre-command bytes and reports it, leaving
//     every other decision applied.
//   - new pages are registered surgically. `manual.yaml` is never parsed and reserialized (it is
//     3 500+ lines and a round trip would rewrite the review diff); the registration lines are
//     inserted/removed as exact text inside the existing `cloud_pages:` section, and the tests
//     assert every unrelated byte stays identical.
//   - the decision ledger is append-only and mode-namespaced (`cloud-proposals-adjudication.json`
//     vs `cloud-pages-adjudication.json`), shipped in the same file as the snapshot. A duplicate
//     delivery of the same comment is a no-op.
//
// Usage:
//   node scripts/docs-workflow/shared-docs-adjudicate-proposals.js gate \
//     --branch <head-ref> --comment-author <login> --comment-type <type> \
//     --head-repository <owner/repo> --repository <owner/repo> [--allowlist <list>]
//   node scripts/docs-workflow/shared-docs-adjudicate-proposals.js apply \
//     --group <g> --mode shared-page|cloud-pages --branch <head-ref> \
//     --head-sha <commit> --base-sha <commit> --comment-id <id> --comment-file <path> \
//     --workdir <pr-checkout> --upstream <clone> --dev <repo-root> --out <dir> \
//     [--sandbox <dir>] [--commit] [--push] [--remote <url>] [--decided-at <iso>]
//
// The `gate` subcommand is pure and prints `{proceed, mode, group, concurrency_group, reason}`.
// It is what the workflow calls so the identity and branch rules live in one tested place.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync, spawnSync } = require('node:child_process')
const { parseArgs } = require('../rest-upstream/decide-batches')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { loadTypeScript } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'load-typescript'))
const {
    CloudAdjudicationError,
    adjudication,
    readAdjudication,
    resolvePrHead,
} = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'cloud-adjudication-state'))

const GROUP_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const COMMIT_HEX = /^[a-f0-9]{40}$/
const SAFE_CONTENT_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/
const GATE_BUILD_TIMEOUT_MS = 10 * 60 * 1000
const MAX_DIAGNOSTIC_CHARS = 2000

const EXECUTOR_PREFIXES = [
    'Proposal adjudication applied',
    'The proposal reply could not be applied',
]

function usage() {
    return 'Usage: node scripts/docs-workflow/shared-docs-adjudicate-proposals.js gate --branch <ref> --comment-author <login> --comment-type <type> --head-repository <owner/repo> --repository <owner/repo> [--allowlist <list>]\n' +
        '       node scripts/docs-workflow/shared-docs-adjudicate-proposals.js apply --group <g> --mode shared-page|cloud-pages --branch <ref> --head-sha <commit> --base-sha <commit> --comment-id <id> --comment-file <path> --workdir <pr-checkout> --upstream <clone> --dev <repo-root> --out <dir> [--sandbox <dir>] [--commit] [--push] [--remote <url>] [--decided-at <iso>]'
}

function fail(message) {
    throw new Error(message)
}

// ---------------------------------------------------------------------------------------
// Pure identity and branch predicates (tested without GitHub)
// ---------------------------------------------------------------------------------------

/** Split the repository variable into lowercased logins. Commas and whitespace both separate. */
function parseAllowlist(value) {
    if (typeof value !== 'string') return []
    return [...new Set(value.split(/[\s,]+/).map(entry => entry.trim().toLowerCase()).filter(Boolean))]
}

/** A GitHub App / bot identity. `type` is authoritative when present; the `[bot]` login suffix
 * is the fallback the REST payload also carries. */
function isBotIdentity({ login, type } = {}) {
    if (typeof type === 'string' && type.toLowerCase() === 'bot') return true
    return typeof login === 'string' && login.toLowerCase().endsWith('[bot]')
}

/**
 * Map a candidate branch to its lane and group.
 *
 * Manual lane: `shared-docs-update/<group>-<hex>` or `shared-docs-promote/<group>-<hex>`.
 * Cloud-pages lane: `shared-docs-cloud-pages/<group>-<hex>` or `.../<group>-multi-<hex>`.
 * The hex suffix is the deterministic candidate identity the lane writes; a branch without it
 * is not a lane branch and is refused.
 */
function describeBranch(branch) {
    if (typeof branch !== 'string' || branch === '') return { error: 'the pull request has no head branch' }
    const manual = /^shared-docs-(update|promote)\/(.+)$/.exec(branch)
    if (manual) {
        const rest = manual[2]
        const cut = rest.lastIndexOf('-')
        if (cut <= 0 || !/^[0-9a-f]{7,40}$/.test(rest.slice(cut + 1))) {
            return { error: `branch ${branch} does not end in a candidate hash` }
        }
        const group = rest.slice(0, cut)
        if (!GROUP_PATTERN.test(group)) return { error: `branch ${branch} names an invalid group ${JSON.stringify(group)}` }
        return { mode: 'shared-page', group, lane: 'manual' }
    }
    const cloudPages = /^shared-docs-cloud-pages\/(.+)$/.exec(branch)
    if (cloudPages) {
        let rest = cloudPages[1]
        let suffix = ''
        if (/-multi-[0-9a-f]{7,40}$/.test(rest)) {
            const cut = rest.lastIndexOf('-multi-')
            suffix = rest.slice(cut + '-multi-'.length)
            rest = rest.slice(0, cut)
        } else {
            const cut = rest.lastIndexOf('-')
            if (cut > 0 && /^[0-9a-f]{7,40}$/.test(rest.slice(cut + 1))) {
                suffix = rest.slice(cut + 1)
                rest = rest.slice(0, cut)
            }
        }
        if (suffix === '') return { error: `branch ${branch} does not end in a candidate hash` }
        if (!GROUP_PATTERN.test(rest)) return { error: `branch ${branch} names an invalid group ${JSON.stringify(rest)}` }
        return { mode: 'cloud-pages', group: rest, lane: 'cloud-pages' }
    }
    return { error: `branch ${branch} is not a shared-docs candidate branch` }
}

/** Join the same per-group lane lock the scheduled lane uses (design rev 6): an adjudication
 * must never race a staging run against the group's files. */
function concurrencyGroupFor({ mode, group }) {
    return mode === 'cloud-pages' ? `shared-docs-cloud-pages-lane-${group}` : `shared-docs-manual-lane-${group}`
}

/** True when a comment was authored by this executor. The prefix gate is the loop breaker:
 * executor comments go out under the PAT identity, which is necessarily on the allowlist. */
function isExecutorOutput(body) {
    if (typeof body !== 'string') return false
    const first = body.trimStart()
    return EXECUTOR_PREFIXES.some(prefix => first.startsWith(prefix))
}

/**
 * The full comment gate. Fail-closed: an unset or empty allowlist disables the executor, a bot
 * identity is refused (so the advisory proposer can never approve its own work), a fork PR is
 * refused (its head repo is not this repository, so its snapshot is untrusted), and the branch
 * must be a lane branch.
 */
function gateComment({ branch, commentAuthor, commentType, headRepository, repository, allowlist, commentBody } = {}) {
    const allowed = parseAllowlist(allowlist)
    if (allowed.length === 0) {
        return { proceed: false, reason: 'the repository variable SHARED_DOCS_ADJUDICATION_ALLOWLIST is not configured, so the executor is disabled' }
    }
    if (typeof repository !== 'string' || repository === '') return { proceed: false, reason: 'the repository identity is unavailable' }
    if (typeof headRepository !== 'string' || headRepository === '') {
        return { proceed: false, reason: 'the pull request head repository is unavailable; a fork cannot be adjudicated' }
    }
    if (headRepository.toLowerCase() !== repository.toLowerCase()) {
        return { proceed: false, reason: `the pull request comes from ${headRepository}, not ${repository}; only same-repository candidates can be adjudicated` }
    }
    if (isBotIdentity({ login: commentAuthor, type: commentType })) {
        return { proceed: false, reason: `bot identity ${JSON.stringify(commentAuthor)} cannot adjudicate proposals` }
    }
    const login = typeof commentAuthor === 'string' ? commentAuthor.toLowerCase() : ''
    if (login === '' || !allowed.includes(login)) {
        return { proceed: false, reason: `${JSON.stringify(commentAuthor)} is not on the adjudication allowlist` }
    }
    if (typeof commentBody === 'string') {
        // The executor's own confirmation starts with a prefix; interpreting it would be a loop.
        if (isExecutorOutput(commentBody)) {
            return { proceed: false, reason: 'the comment is executor output and is not interpreted again' }
        }
        if (!commentBody.includes('cloud-proposals-adjudication begin')) {
            return { proceed: false, reason: 'the comment carries no adjudication block' }
        }
    }
    const described = describeBranch(branch)
    if ('error' in described) return { proceed: false, reason: described.error }
    return {
        proceed: true,
        mode: described.mode,
        group: described.group,
        lane: described.lane,
        concurrency_group: concurrencyGroupFor(described),
        reason: 'allowed',
    }
}

// ---------------------------------------------------------------------------------------
// Git helpers
// ---------------------------------------------------------------------------------------

function createGit(workdir, env = process.env) {
    const git = (args, options = {}) => execFileSync('git', ['-C', workdir, ...args], {
        encoding: 'utf8',
        env,
        timeout: 60_000,
        maxBuffer: 32 * 1024 * 1024,
        ...options,
    })
    const tryGit = (args, options = {}) => {
        try {
            return git(args, options)
        } catch {
            return undefined
        }
    }
    return { git, tryGit }
}

function resolveCommit(git, ref, label) {
    const value = git.tryGit(['rev-parse', '--verify', `${ref}^{commit}`])
    if (value === undefined || !COMMIT_HEX.test(value.trim())) fail(`cannot resolve ${label} (${ref}) in the pull request checkout`)
    return value.trim()
}

/** Read one repository-relative file at a commit; `undefined` when the file does not exist there. */
function readFileAtCommit(tryGit, commit, repositoryPath) {
    try {
        const output = tryGit(['show', `${commit}:${repositoryPath}`], { maxBuffer: 64 * 1024 * 1024 })
        return output === undefined ? undefined : Buffer.from(output, 'utf8')
    } catch {
        return undefined
    }
}

function repositoryPathFor(groupName, relative) {
    return `shared-docs/${groupName}/${relative}`
}

// ---------------------------------------------------------------------------------------
// The build proof
// ---------------------------------------------------------------------------------------

function buildDiagnostic(stdout, stderr) {
    const lines = `${stdout ?? ''}\n${stderr ?? ''}`.split('\n').map(line => line.replace(/\s+$/u, '')).filter(Boolean)
    const diagnosticLines = lines.filter(line => /\[(?:both|current|next)[^\]]*\]\s+[A-Z][A-Z0-9_]+:/u.test(line) || /^(?:Build failed|CONFIG_|TRANSFORM_|LINK_|PRODUCT_)/u.test(line))
    const chosen = [...new Set([...diagnosticLines, ...lines.slice(-8)])].slice(0, 16)
    const text = chosen.join('\n')
    return text.length > MAX_DIAGNOSTIC_CHARS ? `${text.slice(0, MAX_DIAGNOSTIC_CHARS)}\n…[truncated]` : text
}

/**
 * The same whole-group build the staging gates use, over a throwaway copy of the group. The
 * group's directory basename must stay `<group>` because `groupContext()` validates it, so the
 * sandbox is `<sandboxRoot>/<group>`.
 */
function runSandboxBuild({ groupDir, groupName, sandboxRoot, upstreamRepo, devPath, outDir, env = process.env }) {
    fs.mkdirSync(sandboxRoot, { recursive: true })
    const sandboxGroup = path.join(sandboxRoot, groupName)
    fs.rmSync(sandboxGroup, { recursive: true, force: true })
    fs.cpSync(groupDir, sandboxGroup, { recursive: true })
    fs.rmSync(outDir, { recursive: true, force: true })
    const result = spawnSync('pnpm', ['docs-tooling', 'shared-docs', 'build',
        '--shared-docs', sandboxGroup, '--repo', upstreamRepo, '--dev', devPath, '--out', outDir], {
        cwd: REPOSITORY_ROOT, encoding: 'utf8', timeout: GATE_BUILD_TIMEOUT_MS, maxBuffer: 64 * 1024 * 1024, env,
    })
    if (result.error) {
        if (result.error.code === 'ENOENT') fail('cannot run the shared-docs build: pnpm is not on PATH')
        fail(`cannot run the shared-docs build: ${result.error.message}`)
    }
    const status = result.status ?? 1
    return { ok: status === 0, status, diagnostic: buildDiagnostic(result.stdout, result.stderr) }
}

// ---------------------------------------------------------------------------------------
// Application
// ---------------------------------------------------------------------------------------

const isPlainObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

function assertSafeContentFile(file) {
    return typeof file === 'string' && !file.includes('/') && SAFE_CONTENT_FILENAME.test(file)
}

/**
 * Apply one command. Returns a report and never throws for a human mistake: a rejected command
 * is a `status: 'rejected'` result with a confirmation comment, so the workflow can post it.
 * Infrastructure failures (missing checkout, unusable build tooling) still throw.
 */
async function adjudicateProposals({
    workdir,
    group,
    mode,
    branch,
    headSha,
    baseSha,
    commentId,
    commentBody,
    upstreamRepo,
    devPath = REPOSITORY_ROOT,
    sandboxRoot = undefined,
    outDir,
    commit = false,
    push = false,
    remote = 'origin',
    decidedAt = undefined,
    buildProver = undefined,
    gitEnv = process.env,
    env = process.env,
} = {}) {
    if (!workdir || !group || !mode || !commentId || commentBody === undefined || !outDir) fail(usage())
    if (mode !== 'shared-page' && mode !== 'cloud-pages') fail(`${usage()}\n--mode must be shared-page or cloud-pages`)
    if (!GROUP_PATTERN.test(group)) fail(`${usage()}\n--group must be a lowercase slug`)
    const resolvedWorkdir = path.resolve(workdir)
    const groupDir = path.join(resolvedWorkdir, 'shared-docs', group)
    if (!fs.existsSync(path.join(groupDir, 'manual.yaml'))) fail(`${groupDir} is not a manual-layout group: manual.yaml is missing`)
    const git = createGit(resolvedWorkdir, gitEnv)
    const head = resolveCommit(git, headSha || 'HEAD', 'the pull request head')
    const parent = git.tryGit(['rev-parse', '--verify', `${head}^`])
    const base = baseSha === undefined ? undefined : resolveCommit(git, baseSha, 'the pull request base')
    const resolvedOut = path.resolve(outDir)
    fs.mkdirSync(resolvedOut, { recursive: true })
    const resultPath = path.join(resolvedOut, 'adjudication-result.json')
    const confirmationPath = path.join(resolvedOut, 'confirmation.md')
    const timestamp = decidedAt ?? new Date().toISOString()
    const snapshotPath = adjudicationPathFor(groupDir, mode)
    const snapshotRelative = path.relative(resolvedWorkdir, snapshotPath).split(path.sep).join('/')

    const reject = (problems, snapshot) => {
        const confirmation = adjudication.renderAdjudicationConfirmation({
            applied: false,
            commentId: String(commentId),
            snapshotPath: snapshotRelative,
            proposalsSha256: snapshot?.proposals_sha256 ?? '',
            prHead: head,
            problems,
        })
        const report = {
            schema_version: 1,
            kind: 'shared-docs-adjudication-result',
            status: 'rejected',
            group,
            mode,
            branch,
            comment_id: String(commentId),
            head,
            problems,
            snapshot: snapshotRelative,
            committed: false,
            pushed: false,
        }
        // "Reply with the current template" (design rev 9): a stale reply must be replaceable in
        // one step. The block is inert here — the gate refuses executor output by prefix, so a
        // copy of this comment can never be interpreted as a new command.
        const currentTemplate = snapshot === undefined ? '' : `\n\n${adjudication.renderAdjudicationTemplate(snapshot)}`
        fs.writeFileSync(resultPath, `${JSON.stringify(report, null, 2)}\n`)
        fs.writeFileSync(confirmationPath, `${confirmation}${currentTemplate}`)
        return { status: 'rejected', report, confirmation: `${confirmation}${currentTemplate}`, confirmationPath, resultPath }
    }

    let ledger
    try {
        ledger = readAdjudication({ groupDir, group, mode })
    } catch (error) {
        if (error instanceof CloudAdjudicationError) return reject([error.message], undefined)
        throw error
    }
    if (!ledger.exists) {
        return reject([`no adjudication snapshot is committed at ${snapshotRelative}; the candidate PR does not carry adjudicable proposals`], undefined)
    }
    const snapshot = ledger.snapshot

    // Revision and head binding. The snapshot ships in the tip commit, so the head it was
    // written on top of is exactly the tip's parent; any later push changes the parent and
    // every older reply is refused wholesale (design rev 9).
    const problems = []
    if (parent === undefined || parent.trim() !== snapshot.pr_head) {
        problems.push(`the proposals were written for head ${snapshot.pr_head}, but the current head ${head} is not that commit's child; someone pushed to this branch after the proposals were generated`)
    }
    if (problems.length > 0) {
        return reject(problems, snapshot)
    }

    const parsedReply = adjudication.parseAdjudicationReply(commentBody, { snapshot })
    if ('errors' in parsedReply) return reject(parsedReply.errors, snapshot)

    // Idempotency: the same comment delivered twice is a no-op; the same comment applied against
    // a different proposal revision is refused rather than reinterpreted.
    const previous = snapshot.decisions.filter(entry => entry.comment_id === String(commentId))
    if (previous.length > 0) {
        const mismatched = previous.find(entry => entry.proposals_sha256 !== snapshot.proposals_sha256)
        if (mismatched !== undefined) {
            return reject([`comment ${commentId} was already applied against proposals ${mismatched.proposals_sha256}, not ${snapshot.proposals_sha256}`], snapshot)
        }
        const confirmation = adjudication.renderAdjudicationConfirmation({
            applied: true,
            duplicate: true,
            commentId: String(commentId),
            snapshotPath: snapshotRelative,
            proposalsSha256: snapshot.proposals_sha256,
            prHead: head,
        })
        const report = {
            schema_version: 1,
            kind: 'shared-docs-adjudication-result',
            status: 'duplicate',
            group,
            mode,
            branch,
            comment_id: String(commentId),
            head,
            proposals_sha256: snapshot.proposals_sha256,
            committed: false,
            pushed: false,
        }
        fs.writeFileSync(resultPath, `${JSON.stringify(report, null, 2)}\n`)
        fs.writeFileSync(confirmationPath, confirmation)
        return { status: 'duplicate', report, confirmation, confirmationPath, resultPath, snapshot }
    }

    const manualPath = path.join(groupDir, 'manual.yaml')
    let manualText = fs.readFileSync(manualPath, 'utf8')
    const contentDir = path.join(groupDir, 'content')
    const touched = new Set()
    const outcomes = []
    const ledgerEntries = []
    const createdNewPages = new Set()

    const prove = () => {
        if (buildProver !== undefined) {
            return buildProver({ groupDir, groupName: group, upstreamRepo, devPath, outDir: path.join(resolvedOut, 'build') })
        }
        const sandbox = sandboxRoot === undefined
            ? fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'shared-docs-adjudicate-'))
            : path.resolve(sandboxRoot)
        const owned = sandboxRoot === undefined
        try {
            return runSandboxBuild({ groupDir, groupName: group, sandboxRoot: sandbox, upstreamRepo, devPath, outDir: path.join(resolvedOut, 'build'), env })
        } finally {
            if (owned) fs.rmSync(sandbox, { recursive: true, force: true })
        }
    }

    const decisionsById = new Map(parsedReply.decisions.map(decision => [decision.id, decision]))
    // Deterministic application order: snapshot items, then advisory entries, independent of the
    // order the reply lists them.
    const ordered = [
        ...snapshot.items.map(item => ({ target: item, body: true })),
        ...snapshot.advisory.map(entry => ({ target: entry, body: false })),
    ]
    const decided = ordered.filter(entry => decisionsById.has(entry.target.id))

    const entryFor = (decision, extras = {}) => ({
        comment_id: String(commentId),
        decided_at: timestamp,
        proposals_sha256: snapshot.proposals_sha256,
        pr_head: head,
        id: decision.target.id,
        page: decision.target.page,
        kind: decision.target.kind,
        action: decision.action,
        ...(decision.reason !== undefined ? { reason: decision.reason } : {}),
        ...(decision.target.target_file !== undefined ? { target_file: decision.target.target_file } : {}),
        ...extras,
    })

    const applyAdvisory = decision => {
        // Advisory findings carry no bytes. `accept` records the review, `reject` records a
        // suppression (the lane stops proposing that page/kind), `defer` records nothing and the
        // next run proposes it again (design rev 3).
        if (decision.action === 'defer') {
            outcomes.push({
                id: decision.target.id, page: decision.target.page, kind: decision.target.kind,
                action: 'defer', outcome: 'deferred',
                detail: 'advisory deferrals record nothing; the next run proposes it again',
                ...(decision.target.matched_by ? { matched_by: decision.target.matched_by } : {}),
            })
            return
        }
        ledgerEntries.push(entryFor(decision))
        outcomes.push({
            id: decision.target.id, page: decision.target.page, kind: decision.target.kind,
            action: decision.action,
            outcome: decision.action === 'reject' ? 'suppressed' : 'reviewed',
            ...(decision.target.matched_by ? { matched_by: decision.target.matched_by } : {}),
        })
    }

    const itemContentPath = item => path.join(contentDir, item.target_file)
    const itemRepositoryPath = item => repositoryPathFor(group, `content/${item.target_file}`)

    /**
     * Write one body item's bytes (report-mode accept, or a new page's registration in staging
     * mode), prove the build, and roll the files back when it fails.
     */
    const landBody = (decision, { newPage }) => {
        const item = decision.target
        const body = adjudication.proposedBodyOf(snapshot, item.id)
        if (typeof body !== 'string' || body.trim() === '') {
            return { outcome: 'failed', detail: 'the snapshot carries no proposed body for this item' }
        }
        const contentFile = newPage ? decision.content_file : item.target_file
        if (newPage && !assertSafeContentFile(contentFile)) {
            return { outcome: 'failed', detail: `content_file ${JSON.stringify(contentFile)} is not a bare safe .md filename` }
        }
        const target = path.join(contentDir, contentFile)
        const targetRelative = path.relative(resolvedWorkdir, target).split(path.sep).join('/')
        const manualRelative = path.relative(resolvedWorkdir, manualPath).split(path.sep).join('/')
        const originalBody = fs.existsSync(target) ? fs.readFileSync(target) : undefined
        let originalManual
        if (newPage) {
            const registered = adjudication.insertCloudPageRegistration(manualText, {
                logical: item.page,
                file: contentFile,
                channel: decision.channel ?? 'next',
            })
            if ('error' in registered) return { outcome: 'failed', detail: registered.error }
            originalManual = manualText
            manualText = registered.text
        }
        try {
            fs.mkdirSync(contentDir, { recursive: true })
            fs.writeFileSync(target, body)
            if (newPage) fs.writeFileSync(manualPath, manualText)
            const proof = prove()
            if (!proof.ok) {
                if (originalBody === undefined) fs.rmSync(target, { force: true })
                else fs.writeFileSync(target, originalBody)
                if (originalManual !== undefined) {
                    manualText = originalManual
                    fs.writeFileSync(manualPath, manualText)
                }
                return { outcome: 'failed', detail: `the build failed after this change: ${proof.diagnostic || `exit ${proof.status}`}` }
            }
        } catch (error) {
            if (originalBody === undefined) fs.rmSync(target, { force: true })
            else fs.writeFileSync(target, originalBody)
            if (originalManual !== undefined) {
                manualText = originalManual
                fs.writeFileSync(manualPath, manualText)
            }
            throw error
        }
        touched.add(targetRelative)
        if (newPage) {
            createdNewPages.add(contentFile)
            touched.add(manualRelative)
            return { outcome: 'accepted', content_file: contentFile, channel: decision.channel ?? 'next' }
        }
        return { outcome: 'accepted' }
    }

    /**
     * Revert one body item: restore the target from the PR's merge base (delete when the base
     * does not have it and WP7 itself created it), drop a WP7-created registration, prove the
     * build, and roll back when it fails.
     *
     * The pre-revert byte check is the guard that a reply can never overwrite a human edit made
     * after the proposal: the file must still hash to the snapshot's `content_sha256`.
     */
    const revertBody = (decision, { newPage }) => {
        const item = decision.target
        // A new page's content file may have been renamed by the reviewer in the accept reply;
        // the ledger's accepted `content_file` is the file this lane actually created.
        const acceptedContentFile = [...snapshot.decisions]
            .reverse()
            .find(entry => entry.id === item.id && entry.action === 'accept' && typeof entry.content_file === 'string')
            ?.content_file
        const revertFile = newPage && acceptedContentFile !== undefined ? acceptedContentFile : item.target_file
        const target = path.join(contentDir, revertFile)
        const current = fs.existsSync(target) ? fs.readFileSync(target) : undefined
        const baseCommit = base === undefined ? head : (git.tryGit(['merge-base', head, base]) ?? base).trim()
        const baseRepositoryPath = repositoryPathFor(group, `content/${revertFile}`)
        const baseBytes = base === undefined ? undefined : readFileAtCommit(git.tryGit, baseCommit, baseRepositoryPath)
        const manualBeforeRevert = manualText
        // A file the merge base does not have may only be deleted when this lane created it: a
        // new-page item, or a registration/body a previous WP7 accept created. Anything else is
        // a human file and is left untouched.
        const createdByLane = item.new_page === true
            || createdNewPages.has(revertFile)
            || snapshot.decisions.some(entry => entry.action === 'accept' && entry.content_file === revertFile)
        let registrationRemoved = false
        // A registration exists only for a new page (body items never touch `manual.yaml`),
        // including one this executor created earlier: the item stays `new_page` in the snapshot.
        if (newPage) {
            const removed = adjudication.removeCloudPageRegistration(manualText, item.page)
            if ('error' in removed) return { outcome: 'failed', detail: removed.error }
            if (removed.removed) {
                manualText = removed.text
                registrationRemoved = true
            }
        }
        if (current === undefined) {
            if (registrationRemoved) {
                fs.writeFileSync(manualPath, manualText)
                touched.add(path.relative(resolvedWorkdir, manualPath).split(path.sep).join('/'))
            }
            return { outcome: 'unchanged', detail: 'the target file is already absent' }
        }
        if (adjudication.sha256Hex(current.toString('utf8')) !== item.content_sha256) {
            manualText = manualBeforeRevert
            return { outcome: 'failed', detail: `content/${revertFile} changed after the proposal was generated (sha256 mismatch); refusing to overwrite it` }
        }
        if (baseBytes !== undefined && baseBytes.equals(current)) {
            if (registrationRemoved) {
                fs.writeFileSync(manualPath, manualText)
                touched.add(path.relative(resolvedWorkdir, manualPath).split(path.sep).join('/'))
            }
            return { outcome: 'unchanged', detail: 'the target file already matches the merge base' }
        }
        if (baseBytes === undefined && !createdByLane) {
            manualText = manualBeforeRevert
            return { outcome: 'failed', detail: `content/${revertFile} does not exist at the merge base, so it cannot be restored; refusing to delete a file this lane did not create` }
        }
        try {
            if (baseBytes === undefined) fs.rmSync(target, { force: true })
            else fs.writeFileSync(target, baseBytes)
            if (registrationRemoved) fs.writeFileSync(manualPath, manualText)
            const proof = prove()
            if (!proof.ok) {
                fs.writeFileSync(target, current)
                if (registrationRemoved) {
                    manualText = manualBeforeRevert
                    fs.writeFileSync(manualPath, manualText)
                }
                return { outcome: 'failed', detail: `the build failed after the revert: ${proof.diagnostic || `exit ${proof.status}`}` }
            }
        } catch (error) {
            fs.writeFileSync(target, current)
            if (registrationRemoved) {
                manualText = manualBeforeRevert
                fs.writeFileSync(manualPath, manualText)
            }
            throw error
        }
        touched.add(path.relative(resolvedWorkdir, target).split(path.sep).join('/'))
        if (registrationRemoved) touched.add(path.relative(resolvedWorkdir, manualPath).split(path.sep).join('/'))
        return { outcome: 'removed', detail: baseBytes === undefined ? 'the file was created by this lane and is deleted' : 'restored from the pull request merge base' }
    }

    for (const { target, body } of decided) {
        const decision = decisionsById.get(target.id)
        if (!body) {
            applyAdvisory(decision)
            continue
        }
        const item = target
        const newPage = item.new_page === true
        if (decision.action === 'accept') {
            if (snapshot.staged === true && !newPage) {
                // Staging mode: the bytes are already in the PR and already build-proven. Accept
                // is purely the record that a human looked at them.
                ledgerEntries.push(entryFor(decision))
                outcomes.push({
                    id: item.id, page: item.page, kind: item.kind, action: 'accept',
                    target_file: item.target_file, outcome: 'unchanged',
                    detail: 'the proposed bytes are already in this pull request',
                    ...(item.matched_by ? { matched_by: item.matched_by } : {}),
                    ...(item.preservation ? { preservation: item.preservation } : {}),
                })
                continue
            }
            const landed = landBody(decision, { newPage })
            if (landed.outcome === 'failed') {
                outcomes.push({
                    id: item.id, page: item.page, kind: item.kind, action: 'accept',
                    target_file: item.target_file, outcome: 'failed', detail: landed.detail,
                    ...(item.matched_by ? { matched_by: item.matched_by } : {}),
                })
                continue
            }
            ledgerEntries.push(entryFor(decision, {
                ...(landed.content_file ? { content_file: landed.content_file } : {}),
                ...(landed.channel ? { channel: landed.channel } : {}),
            }))
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: 'accept',
                target_file: item.target_file,
                ...(landed.content_file ? { content_file: landed.content_file } : {}),
                ...(landed.channel ? { channel: landed.channel } : {}),
                outcome: 'accepted',
                detail: 'the proposed body was written and proved by a full build',
                ...(item.matched_by ? { matched_by: item.matched_by } : {}),
                ...(item.preservation ? { preservation: item.preservation } : {}),
            })
            continue
        }

        // reject / defer
        const acceptedEntries = snapshot.decisions.filter(entry => entry.id === item.id && entry.action === 'accept')
        // A new page is registered only when an accept recorded a content_file; any accept of a
        // body item (report mode) means the body itself was landed.
        const previouslyRegistered = acceptedEntries.some(entry => typeof entry.content_file === 'string')
        const previouslyAccepted = acceptedEntries.length > 0
        if (newPage && snapshot.staged === true && !previouslyRegistered) {
            // Staging mode never wrote a new page's bytes (D4), so there is nothing to revert;
            // the decision is recorded so the page is not proposed again / is revisited.
            ledgerEntries.push(entryFor(decision, {
                ...(item.base_pin !== undefined ? { base_pin: item.base_pin } : {}),
                ...(item.head_pin !== undefined ? { head_pin: item.head_pin } : {}),
            }))
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: decision.action,
                target_file: item.target_file, outcome: decision.action === 'defer' ? 'deferred' : 'unchanged',
                detail: 'staging mode never writes a new page, so there are no bytes to remove',
                ...(item.matched_by ? { matched_by: item.matched_by } : {}),
            })
            continue
        }
        // Report mode never wrote the proposal, so there is nothing to remove unless an earlier
        // accept in this pull request landed this item's body. Restoring the old bytes would
        // otherwise fail the content-sha precondition for a file the proposal never touched.
        if (snapshot.staged === false && !previouslyAccepted) {
            ledgerEntries.push(entryFor(decision, {
                ...(item.base_pin !== undefined ? { base_pin: item.base_pin } : {}),
                ...(item.head_pin !== undefined ? { head_pin: item.head_pin } : {}),
            }))
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: decision.action,
                target_file: item.target_file, outcome: decision.action === 'defer' ? 'deferred' : 'unchanged',
                detail: 'report mode had not landed this body, so there are no bytes to remove',
                ...(item.matched_by ? { matched_by: item.matched_by } : {}),
            })
            continue
        }
        const reverted = revertBody(decision, { newPage })
        if (reverted.outcome === 'failed') {
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: decision.action,
                target_file: item.target_file, outcome: 'failed', detail: reverted.detail,
                ...(item.matched_by ? { matched_by: item.matched_by } : {}),
            })
            continue
        }
        ledgerEntries.push(entryFor(decision, {
            ...(item.base_pin !== undefined ? { base_pin: item.base_pin } : {}),
            ...(item.head_pin !== undefined ? { head_pin: item.head_pin } : {}),
        }))
        outcomes.push({
            id: item.id, page: item.page, kind: item.kind, action: decision.action,
            target_file: item.target_file,
            outcome: decision.action === 'defer' ? 'deferred' : reverted.outcome === 'removed' ? 'removed' : 'unchanged',
            detail: reverted.detail,
            ...(item.matched_by ? { matched_by: item.matched_by } : {}),
            ...(item.preservation ? { preservation: item.preservation } : {}),
        })
    }

    // Append the ledger and rewrite the snapshot's head binding for the commit this command is
    // about to create: the new tip's parent is the head we checked out. A command that decided
    // nothing it can record (a failed revert) writes nothing, so an all-failed command leaves the
    // branch untouched instead of producing a commit with no decision in it.
    const shouldRecord = ledgerEntries.length > 0 || touched.size > 0
    const written = shouldRecord
        ? (() => {
            try {
                return writeSnapshot({
                    groupDir, group, mode, snapshot, decisions: ledgerEntries, prHead: head, workdir: resolvedWorkdir,
                })
            } catch (error) {
                if (error instanceof CloudAdjudicationError) fail(error.message)
                throw error
            }
        })()
        : { path: snapshotRelative, written: false, snapshot }

    // Commit and push exactly the files this command touched. A command that decided only
    // no-op accepts has nothing to commit; the confirmation still reports the review.
    const counts = adjudication.countAdjudicationOutcomes(outcomes)
    const commitPaths = [...new Set([...touched, ...(shouldRecord ? [written.path] : [])])].sort()
    let committed = false
    let pushed = false
    let newHead = head
    if (commit && commitPaths.length > 0) {
        try {
            git.git(['add', '--', ...commitPaths])
        } catch (error) {
            fail(`the adjudication changes could not be staged: ${error.message}`)
        }
        // `git diff --cached --quiet` exits 1 when there is a diff (and tryGit maps both a
        // non-zero exit and an error to undefined), so ask for the staged paths instead.
        const hasChanges = git.tryGit(['diff', '--cached', '--name-only'])?.trim() !== ''
        if (hasChanges) {
            const channels = outcomes.filter(outcome => outcome.channel).map(outcome => `${outcome.id}=${outcome.channel}`)
            const message = [
                `chore(shared-docs): adjudicate cloud proposals for ${group} (comment ${commentId}, ${head.slice(0, 12)})`,
                '',
                `reviewed ${counts.reviewed} / removed ${counts.removed} / deferred ${counts.deferred} / unchanged ${counts.unchanged}${counts.accepted > 0 ? ` / landed ${counts.accepted}` : ''}${counts.failed > 0 ? ` / failed ${counts.failed}` : ''}`,
                `comment_id ${commentId}`,
                `proposals_sha256 ${snapshot.proposals_sha256}`,
                `pr_head ${head}`,
                ...outcomes.map(outcome => `- ${outcome.id} ${outcome.action} ${outcome.outcome}${outcome.content_file ? ` ${outcome.content_file}` : ''}`),
                ...(channels.length > 0 ? [`channels ${channels.join(', ')}`] : []),
            ].join('\n')
            try {
                git.git(['commit', '-m', message])
            } catch (error) {
                fail(`the adjudication could not be committed: ${error.message}`)
            }
            committed = true
            newHead = resolveCommit(git, 'HEAD', 'the new commit')
            if (push) {
                try {
                    git.git(['push', remote, `HEAD:refs/heads/${branch}`])
                } catch (error) {
                    fail(`the adjudication commit could not be pushed to ${branch}: ${error.message}`)
                }
                pushed = true
            }
        }
    }

    const confirmation = adjudication.renderAdjudicationConfirmation({
        applied: true,
        commentId: String(commentId),
        snapshotPath: snapshotRelative,
        proposalsSha256: snapshot.proposals_sha256,
        prHead: head,
        newHead: committed ? newHead : undefined,
        outcomes,
        counts,
        notes: committed
            ? []
            : ['Nothing was committed: in staging mode an accept changes no bytes, and every command that changed bytes would have committed them.'],
    })
    const report = {
        schema_version: 1,
        kind: 'shared-docs-adjudication-result',
        status: 'applied',
        group,
        mode,
        branch,
        comment_id: String(commentId),
        proposals_sha256: snapshot.proposals_sha256,
        pr_head: head,
        head: committed ? newHead : head,
        staged: snapshot.staged,
        outcomes,
        counts,
        ledger_entries: ledgerEntries.length,
        committed,
        pushed,
        snapshot: snapshotRelative,
    }
    fs.writeFileSync(resultPath, `${JSON.stringify(report, null, 2)}\n`)
    fs.writeFileSync(confirmationPath, confirmation)
    return { status: 'applied', report, confirmation, confirmationPath, resultPath, snapshot, outcomes }
}

/** Rewrite the snapshot file with the appended ledger and the new head binding. */
function writeSnapshot({ groupDir, group, mode, snapshot, decisions, prHead, workdir }) {
    const file = adjudicationPathFor(groupDir, mode)
    const next = {
        ...snapshot,
        pr_head: prHead,
        decisions: [...snapshot.decisions, ...decisions],
    }
    const text = adjudication.serializeAdjudicationSnapshot(next)
    const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined
    const relative = path.relative(workdir === undefined ? process.cwd() : workdir, file).split(path.sep).join('/')
    if (existing === text) return { path: relative, written: false, snapshot: next }
    const temp = `${file}.tmp-${process.pid}`
    fs.writeFileSync(temp, text)
    fs.renameSync(temp, file)
    return { path: relative, written: true, snapshot: next }
}

function adjudicationPathFor(groupDir, mode) {
    return path.join(groupDir, adjudication.adjudicationFileName(mode))
}

// ---------------------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------------------

function runGate(args) {
    const commentFile = args.get('comment-file')
    const commentBody = commentFile && fs.existsSync(commentFile) ? fs.readFileSync(commentFile, 'utf8') : undefined
    const result = gateComment({
        branch: args.get('branch'),
        commentAuthor: args.get('comment-author'),
        commentType: args.get('comment-type') ?? 'User',
        headRepository: args.get('head-repository'),
        repository: args.get('repository'),
        allowlist: args.get('allowlist') ?? process.env.SHARED_DOCS_ADJUDICATION_ALLOWLIST,
        ...(commentBody === undefined ? {} : { commentBody }),
    })
    process.stdout.write(`${JSON.stringify(result)}\n`)
    return result
}

async function runApply(args) {
    const commentFile = args.get('comment-file')
    if (!commentFile || !fs.existsSync(commentFile)) fail(`${usage()}\n--comment-file must name an existing file`)
    const commentBody = fs.readFileSync(commentFile, 'utf8')
    if (isExecutorOutput(commentBody)) {
        // The workflow gate refuses this too; refusing here keeps the executor safe when invoked
        // directly (a replay, a manual run).
        const outDir = args.get('out')
        if (outDir) {
            fs.mkdirSync(path.resolve(outDir), { recursive: true })
            fs.writeFileSync(path.join(path.resolve(outDir), 'confirmation.md'),
                `${adjudication.ADJUDICATION_REJECTION_PREFIX}. This comment is executor output; it was not interpreted.\n`)
        }
        process.stdout.write('{"status":"ignored"}\n')
        return { status: 'ignored' }
    }
    const result = await adjudicateProposals({
        workdir: args.get('workdir') ?? process.cwd(),
        group: args.get('group'),
        mode: args.get('mode'),
        branch: args.get('branch'),
        headSha: args.get('head-sha'),
        baseSha: args.get('base-sha'),
        commentId: args.get('comment-id'),
        commentBody,
        upstreamRepo: args.get('upstream'),
        devPath: args.get('dev') ?? REPOSITORY_ROOT,
        sandboxRoot: args.get('sandbox') ?? undefined,
        outDir: args.get('out'),
        commit: args.has('commit'),
        push: args.has('push'),
        remote: args.get('remote') ?? 'origin',
        decidedAt: args.get('decided-at') ?? undefined,
    })
    process.stdout.write(`${JSON.stringify({ status: result.status, report: result.report })}\n`)
    return result
}

async function main() {
    const argv = process.argv.slice(2)
    const subcommand = argv[0]
    if (subcommand === undefined || subcommand === '--help' || subcommand === 'help') {
        process.stdout.write(`${usage()}\n`)
        return
    }
    if (subcommand !== 'gate' && subcommand !== 'apply') fail(`${usage()}\nunknown subcommand: ${subcommand}`)
    const known = new Set([
        'branch', 'comment-author', 'comment-type', 'head-repository', 'repository', 'allowlist',
        'group', 'mode', 'head-sha', 'base-sha', 'comment-id', 'comment-file', 'workdir',
        'upstream', 'dev', 'sandbox', 'out', 'commit', 'push', 'remote', 'decided-at',
    ])
    const args = parseArgs(argv.slice(1))
    for (const key of args.keys()) if (!known.has(key)) fail(`${usage()}\nunknown option: --${key}`)
    if (subcommand === 'gate') {
        runGate(args)
        return
    }
    await runApply(args)
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {
    adjudicateProposals,
    gateComment,
    describeBranch,
    concurrencyGroupFor,
    parseAllowlist,
    isBotIdentity,
    isExecutorOutput,
    buildDiagnostic,
    runSandboxBuild,
    writeSnapshot,
    EXECUTOR_PREFIXES,
}