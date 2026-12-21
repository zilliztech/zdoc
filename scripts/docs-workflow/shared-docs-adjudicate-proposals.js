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
//     gates use. Every mutation in one command is applied first and proven once; a failing proof
//     or applier rejection rolls the whole command back byte-for-byte with no canonical write,
//     snapshot advance, commit or push.
//   - every mutation goes through the shared deterministic appliers
//     (`common/upstream/decision-appliers.js`): surgical `manual.yaml` edits, new-page
//     registration, metadata updates and cloud content writes/reverts share one implementation
//     with every other shared-docs lane. `manual.yaml` is never parsed and reserialized.
//   - successful human decisions are written immediately to the canonical
//     `shared-docs/<group>/decisions.jsonl` store. Legacy files are compatibility inputs only:
//     the snapshot's `decisions[]` array and `ledger.json` are never appended or reclassified by
//     the executor. The snapshot file still binds the proposal revision: only its `pr_head` moves
//     forward to the parent of the commit this command creates, so the next reply binds to the
//     new head. A duplicate delivery of the same comment is a no-op.
//   - target revision and same-group lease preconditions run before any byte is written: the
//     snapshot's `proposals_sha256`/`pr_head`, target content hashes, `manual.yaml` revision,
//     base-branch drift of every file this command would touch, and conflicting target
//     operations inside one command all fail closed with the current template.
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
const {
    applyDecisions,
} = require(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'decision-appliers.js'))
const {
    createSharedDocsDecisionRecord,
} = require(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'decision-store.js'))
const {
    mergeCanonicalIntoAdjudicationState,
    recordSharedDocsDecision,
} = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'shared-docs-decisions'))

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
        '       node scripts/docs-workflow/shared-docs-adjudicate-proposals.js apply --group <g> --mode shared-page|cloud-pages --branch <ref> --head-sha <commit> --base-sha <commit> --comment-id <id> --comment-file <path> --workdir <pr-checkout> --upstream <clone> --dev <repo-root> --out <dir> [--sandbox <dir>] [--commit] [--push] [--remote <url>] [--decided-at <iso>] [--actor <login>]'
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

/** Join the unified per-group lock every writer of shared-docs/<group>/ files uses (H.6):
 * manual, cloud-pages, discovery, registration and adjudication for the same group serialize,
 * while distinct groups stay parallel. */
function concurrencyGroupFor({ group }) {
    return `shared-docs-group-${group}`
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
        // Two accepted surfaces, one engine: the canonical JSON block or the short
        // `/adjudicate` commands (PR-5). A comment with neither is ignored; a comment with both
        // proceeds to the executor so it can post the deterministic ambiguity refusal.
        const hasBlock = commentBody.includes('cloud-proposals-adjudication begin')
        const hasCommand = commentBody.includes('/adjudicate')
        if (!hasBlock && !hasCommand) {
            return { proceed: false, reason: 'the comment carries no adjudication block or /adjudicate command' }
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
    actor = undefined,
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
    const mergeBase = base === undefined ? undefined : (git.tryGit(['merge-base', head, base]) ?? base).trim()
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
    const headProblems = []
    if (parent === undefined || parent.trim() !== snapshot.pr_head) {
        headProblems.push(`the proposals were written for head ${snapshot.pr_head}, but the current head ${head} is not that commit's child; someone pushed to this branch after the proposals were generated`)
    }
    if (headProblems.length > 0) {
        return reject(headProblems, snapshot)
    }

    // One entry point for both reply surfaces (PR-5): the canonical JSON block or the
    // short-command surface. A comment carrying both is refused here, before any plan is built.
    const parsedReply = adjudication.parseAdjudicationCommentReply(commentBody, { snapshot })
    if ('errors' in parsedReply) return reject(parsedReply.errors, snapshot)

    // Decisions live in the canonical store; legacy snapshot/ledger files are read-only
    // compatibility inputs. Dual-reading them gives duplicate detection and prior-accept
    // tracking across the migration window without writing either legacy file again.
    let mergedDecisions
    try {
        mergedDecisions = mergeCanonicalIntoAdjudicationState({
            groupDir,
            group,
            mode,
            snapshot,
        }).decisions
    } catch (error) {
        return reject([`the decision state could not be read: ${error.message}`], snapshot)
    }

    // Idempotency: the same comment delivered twice is a no-op; the same comment applied against
    // a different proposal revision is refused rather than reinterpreted.
    const previous = mergedDecisions.filter(entry => entry.comment_id === String(commentId))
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
    const initialManualSha256 = adjudication.sha256Hex(manualText)
    const initialManualBytes = Buffer.from(manualText, 'utf8')
    const manualRelative = path.relative(resolvedWorkdir, manualPath).split(path.sep).join('/')
    const canonicalPath = path.join(groupDir, 'decisions.jsonl')
    const canonicalRelative = path.relative(resolvedWorkdir, canonicalPath).split(path.sep).join('/')
    const contentDir = path.join(groupDir, 'content')
    const headManualBytes = readFileAtCommit(git.tryGit, head, manualRelative)
    const touched = new Set()
    const outcomes = []
    const decisionEntries = []
    const canonicalRequests = []
    const createdNewPages = new Set()
    const actorId = typeof actor === 'string' && actor.trim() ? actor.trim() : `adjudication:${commentId}`
    const humanActor = { type: 'human', id: actorId }
    const contentPath = file => path.join(contentDir, file)
    const contentRepositoryPath = file => repositoryPathFor(group, `content/${file}`)
    const addTouchedGroupFile = relative => {
        touched.add(path.relative(resolvedWorkdir, path.join(groupDir, relative)).split(path.sep).join('/'))
    }
    const readOptional = file => (fs.existsSync(file) ? fs.readFileSync(file) : undefined)
    const buffersEqual = (left, right) => {
        if (left === undefined && right === undefined) return true
        if (left === undefined || right === undefined) return false
        return left.equals(right)
    }
    const captureFiles = files => {
        const captures = new Map()
        for (const file of files) {
            if (!captures.has(file)) captures.set(file, readOptional(file))
        }
        return captures
    }
    const restoreFiles = captures => {
        for (const [file, original] of captures) {
            if (original === undefined) fs.rmSync(file, { force: true })
            else {
                fs.mkdirSync(path.dirname(file), { recursive: true })
                fs.writeFileSync(file, original)
            }
        }
    }
    const restoreAndRefresh = captures => {
        restoreFiles(captures)
        manualText = fs.readFileSync(manualPath, 'utf8')
    }

    const snapshotDecisionExtra = decision => ({
        ...(decision.target.base_pin !== undefined ? { base_pin: decision.target.base_pin } : {}),
        ...(decision.target.head_pin !== undefined ? { head_pin: decision.target.head_pin } : {}),
    })
    const crossGroupPlacement = item => item.placement !== undefined && item.placement.group !== snapshot.group

    // Effective metadata for one decision (PR-5): the item's `metadata_draft` merged with a
    // short-command `key=value` override. Both halves are whitelist-validated at parse time and
    // the override wins per key. `undefined` keeps an accept pending (H.4).
    const effectiveMetadataDraft = (decision, item) => {
        if (decision.metadata === undefined) return item.metadata_draft
        const merged = { ...(item.metadata_draft ?? {}), ...decision.metadata }
        return Object.keys(merged).length > 0 ? merged : undefined
    }

    const pendingOutcome = (decision, pendingReason, detail) => {
        outcomes.push({
            id: decision.target.id,
            page: decision.target.page,
            kind: decision.target.kind,
            action: decision.action,
            outcome: 'pending',
            pending_reason: pendingReason,
            ...(pendingReason === 'metadata_required' ? { needs_metadata: true } : {}),
            detail,
            ...(decision.target.matched_by ? { matched_by: decision.target.matched_by } : {}),
        })
    }

    let canonicalHashCounter = 0
    const canonicalInputHash = (decision, entry, metadata) => adjudication.sha256Hex(JSON.stringify({
        format: 'shared-docs-adjudication',
        group,
        mode: snapshot.mode,
        comment_id: String(commentId),
        proposals_sha256: snapshot.proposals_sha256,
        pr_head: head,
        id: entry.id,
        action: entry.action,
        page: entry.page,
        kind: entry.kind,
        target_file: entry.target_file ?? null,
        content_file: entry.content_file ?? null,
        channel: entry.channel ?? null,
        base_pin: entry.base_pin ?? null,
        head_pin: entry.head_pin ?? null,
        metadata: metadata ?? null,
        ordinal: canonicalHashCounter++,
    }))

    const queueCanonicalDecision = (decision, entry, metadata = undefined, extraDetails = undefined) => {
        canonicalRequests.push({
            entry,
            decisionKind: entry.kind,
            metadata,
            ...(extraDetails !== undefined ? { extraDetails } : {}),
            inputHash: canonicalInputHash(decision, entry, metadata),
        })
    }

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
        ...snapshot.items.map(item => ({ target: item, body: true, manual: false })),
        ...(snapshot.manual_items ?? []).map(item => ({ target: item, body: false, manual: true })),
        ...snapshot.advisory.map(entry => ({ target: entry, body: false, manual: false })),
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

    const acceptedContentFileFor = item => [...mergedDecisions]
        .reverse()
        .find(entry => entry.id === item.id && entry.action === 'accept' && typeof entry.content_file === 'string')
        ?.content_file
    const previouslyAccepted = item => mergedDecisions.some(entry => entry.id === item.id && entry.action === 'accept')

    // -----------------------------------------------------------------------------------
    // Preflight: target revision, same-group base lease and conflicting-target checks.
    // Everything here is pure over the snapshot, the repository state and git; no byte is
    // written and no canonical record is queued until the whole command passes.
    // -----------------------------------------------------------------------------------
    const problemSet = new Set()
    const addProblem = message => problemSet.add(message)
    const contentMutations = new Map()
    const manualMutations = new Map()
    const plans = []
    let needsProof = false

    const compareBaseAndMergeBase = (repositoryPath, label) => {
        if (base === undefined || mergeBase === undefined || base === mergeBase) return
        const baseBytes = readFileAtCommit(git.tryGit, base, repositoryPath)
        const mergeBytes = readFileAtCommit(git.tryGit, mergeBase, repositoryPath)
        if (!buffersEqual(baseBytes, mergeBytes)) {
            addProblem(`${label} changed on the pull request base (${base.slice(0, 12)}) since this branch diverged; another same-group change landed — refusing to overwrite it`)
        }
    }

    const checkManualLease = plan => {
        const item = plan.target
        if (headManualBytes !== undefined && !initialManualBytes.equals(headManualBytes)) {
            addProblem('manual.yaml has changes relative to the pull request head; refusing to apply decisions against modified bytes')
        }
        compareBaseAndMergeBase(manualRelative, 'manual.yaml')
        if (manualMutations.has(item.page)) {
            addProblem(`conflicting decisions in this command target the same manual.yaml page: ${item.page}`)
        } else {
            manualMutations.set(item.page, item.id)
        }
        plan.contentPaths.push(manualPath)
    }

    const recordContentTarget = (plan, file) => {
        const repositoryPath = contentRepositoryPath(file)
        if (contentMutations.has(repositoryPath)) {
            addProblem(`conflicting decisions in this command target content/${file}`)
        } else {
            contentMutations.set(repositoryPath, plan.target.id)
        }
        plan.contentPaths.push(contentPath(file))
    }

    for (const entry of decided) {
        // Preserve deterministic application order while planning in the same order.
        const target = entry.target
        const decision = decisionsById.get(target.id)
        const body = entry.body
        const manual = entry.manual
        const plan = {
            decision,
            target,
            body,
            manual,
            kind: manual ? 'manual' : body ? 'body' : 'advisory',
            pendingReason: undefined,
            contentPaths: [],
        }
        plans.push(plan)
        if (plan.kind === 'advisory') continue
        const item = target
        if (decision.action === 'accept') {
            if (crossGroupPlacement(item)) {
                plan.pendingReason = 'cross_group_placement'
                continue
            }
            if (plan.kind === 'manual' && effectiveMetadataDraft(decision, item) === undefined) {
                plan.pendingReason = 'metadata_required'
                continue
            }
        }
        if (plan.kind === 'manual') {
            if (decision.action === 'accept' || decision.action === 'reject') {
                if (item.manual_sha256 !== undefined && item.manual_sha256 !== initialManualSha256) {
                    addProblem(`manual.yaml changed after the proposal for ${item.page} was generated (sha256 mismatch); refusing to apply stale decisions`)
                }
                checkManualLease(plan)
            }
            continue
        }

        // Body item.
        const newPage = item.new_page === true
        if (decision.action === 'accept') {
            if (snapshot.staged === true && !newPage) {
                plan.mode = 'staged-noop-accept'
                const file = item.target_file
                const current = readOptional(contentPath(file))
                recordContentTarget(plan, file)
                if (current === undefined || adjudication.sha256Hex(current.toString('utf8')) !== item.content_sha256) {
                    addProblem(`content/${file} changed after the proposal was generated (sha256 mismatch); refusing to overwrite it`)
                }
                compareBaseAndMergeBase(contentRepositoryPath(file), `content/${file}`)
                if (item.metadata_draft !== undefined) checkManualLease(plan)
            } else if (newPage) {
                plan.mode = 'accept-new-page'
                const contentFile = decision.content_file ?? item.target_file
                if (!assertSafeContentFile(contentFile)) {
                    addProblem(`content_file ${JSON.stringify(contentFile)} is not a bare safe .md filename`)
                } else {
                    const current = readOptional(contentPath(contentFile))
                    recordContentTarget(plan, contentFile)
                    if (current !== undefined && adjudication.sha256Hex(current.toString('utf8')) !== item.content_sha256) {
                        addProblem(`content/${contentFile} changed after the proposal was generated (sha256 mismatch); refusing to overwrite it`)
                    }
                    compareBaseAndMergeBase(contentRepositoryPath(contentFile), `content/${contentFile}`)
                    checkManualLease(plan)
                    plan.contentFile = contentFile
                }
            } else {
                plan.mode = 'accept-report-body'
                const file = item.target_file
                recordContentTarget(plan, file)
                const current = readOptional(contentPath(file))
                const baseBytes = mergeBase === undefined
                    ? readFileAtCommit(git.tryGit, head, contentRepositoryPath(file))
                    : readFileAtCommit(git.tryGit, mergeBase, contentRepositoryPath(file))
                const currentMatchesSnapshot = current !== undefined && adjudication.sha256Hex(current.toString('utf8')) === item.content_sha256
                const currentMatchesBase = current !== undefined && baseBytes !== undefined && current.equals(baseBytes)
                if (current === undefined || (!currentMatchesSnapshot && !currentMatchesBase)) {
                    addProblem(`content/${file} changed after the proposal was generated (sha256 mismatch); refusing to overwrite it`)
                }
                compareBaseAndMergeBase(contentRepositoryPath(file), `content/${file}`)
                if (item.metadata_draft !== undefined) checkManualLease(plan)
            }
            continue
        }

        // reject / defer
        const wasAccepted = previouslyAccepted(item)
        if (!snapshot.staged && !wasAccepted) {
            plan.mode = 'report-noop'
            // Report mode never wrote this body; a changed target still makes the recorded
            // decision stale, so verify the reviewed bytes before recording a suppression.
            const file = item.target_file
            const current = readOptional(contentPath(file))
            if (current !== undefined) {
                const currentHash = adjudication.sha256Hex(current.toString('utf8'))
                const baseBytes = mergeBase === undefined
                    ? readFileAtCommit(git.tryGit, head, contentRepositoryPath(file))
                    : readFileAtCommit(git.tryGit, mergeBase, contentRepositoryPath(file))
                const matchesBase = !newPage && baseBytes !== undefined && current.equals(baseBytes)
                if (currentHash !== item.content_sha256 && !matchesBase) {
                    addProblem(`content/${file} changed after the proposal was generated (sha256 mismatch); refusing to apply stale decisions`)
                }
            } else if (!newPage) {
                const baseBytes = mergeBase === undefined
                    ? readFileAtCommit(git.tryGit, head, contentRepositoryPath(file))
                    : readFileAtCommit(git.tryGit, mergeBase, contentRepositoryPath(file))
                if (baseBytes !== undefined) {
                    addProblem(`content/${file} changed after the proposal was generated (sha256 mismatch); refusing to apply stale decisions`)
                }
            }
            continue
        }
        plan.mode = 'revert'
        const revertFile = newPage ? (acceptedContentFileFor(item) ?? item.target_file) : item.target_file
        recordContentTarget(plan, revertFile)
        const current = readOptional(contentPath(revertFile))
        if (current !== undefined && adjudication.sha256Hex(current.toString('utf8')) !== item.content_sha256) {
            addProblem(`content/${revertFile} changed after the proposal was generated (sha256 mismatch); refusing to overwrite it`)
        }
        if (snapshot.staged === true && current === undefined && !newPage) {
            addProblem(`content/${revertFile} is missing from the pull request head; refusing to apply against changed bytes`)
        }
        const baseBytes = mergeBase === undefined ? undefined : readFileAtCommit(git.tryGit, mergeBase, contentRepositoryPath(revertFile))
        const createdByLane = newPage
            || createdNewPages.has(revertFile)
            || mergedDecisions.some(entry => entry.action === 'accept' && entry.content_file === revertFile)
        if (current !== undefined && baseBytes === undefined && !createdByLane) {
            addProblem(`content/${revertFile} does not exist at the merge base, so it cannot be restored; refusing to delete a file this lane did not create`)
        }
        compareBaseAndMergeBase(contentRepositoryPath(revertFile), `content/${revertFile}`)
        plan.revertFile = revertFile
        plan.baseBytes = baseBytes
        plan.createdByLane = createdByLane
        plan.deleteContent = baseBytes === undefined && createdByLane
        if (newPage) checkManualLease(plan)
    }

    if (problemSet.size > 0) return reject([...problemSet], snapshot)

    const transactionPaths = [...new Set([manualPath, canonicalPath, snapshotPath, ...plans.flatMap(plan => plan.contentPaths)])]
    const transactionCaptures = captureFiles(transactionPaths)

    const applySharedDecisions = (records, validation = { buildPassed: true }) =>
        applyDecisions({ decisions: records, groupDir, staged: true, validation })

    const sharedApplierRecord = ({ kind, item, decision, outcome = 'accepted', reason = undefined, details = {} }) => createSharedDocsDecisionRecord({
        group,
        kind,
        page: item.page,
        outcome,
        actor: humanActor,
        reason: reason ?? decision.reason ?? `${decision.action} via PR adjudication`,
        proposalId: item.id,
        candidateId: item.page,
        ...(item.input_sha256 !== undefined ? { inputHash: item.input_sha256 } : {}),
        decidedAt: timestamp,
        details: {
            source: 'pr-adjudication',
            comment_id: String(commentId),
            ...details,
        },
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
            return true
        }
        // D2/H.9: an accepted `propose_upstream_marker` advisory must persist its validated
        // marker request in the canonical decision, so the controlled marker-delivery workflow
        // can plan a marker-only upstream Draft PR from the store alone. The request travels
        // through the snapshot parser, never raw comment text.
        const markerRequest = decision.target.kind === 'propose_upstream_marker'
            && decision.action === 'accept'
            && decision.target.upstream_marker_request !== undefined
            ? decision.target.upstream_marker_request
            : undefined
        const entry = entryFor(decision)
        decisionEntries.push(entry)
        queueCanonicalDecision(decision, entry, undefined, markerRequest !== undefined
            ? { upstream_marker_request: markerRequest }
            : undefined)
        outcomes.push({
            id: decision.target.id, page: decision.target.page, kind: decision.target.kind,
            action: decision.action,
            outcome: decision.action === 'reject' ? 'suppressed' : 'reviewed',
            ...(decision.target.matched_by ? { matched_by: decision.target.matched_by } : {}),
        })
        return true
    }

    const pushFailedOutcome = (decision, detail, extras = {}) => {
        outcomes.push({
            id: decision.target.id,
            page: decision.target.page,
            kind: decision.target.kind,
            action: decision.action,
            ...(decision.target.target_file !== undefined ? { target_file: decision.target.target_file } : {}),
            outcome: 'failed',
            detail,
            ...extras,
            ...(decision.target.matched_by ? { matched_by: decision.target.matched_by } : {}),
        })
    }

    const applyManualItem = plan => {
        const decision = plan.decision
        const item = plan.target
        if (decision.action === 'accept') {
            const captures = captureFiles([manualPath])
            let applier
            try {
                const record = sharedApplierRecord({
                    kind: 'adopt_new_page',
                    item,
                    decision,
                    details: {
                        metadata: effectiveMetadataDraft(decision, item),
                        ...(item.base_pin !== undefined ? { base_pin: item.base_pin } : {}),
                        ...(item.head_pin !== undefined ? { head_pin: item.head_pin } : {}),
                    },
                })
                applier = applySharedDecisions([record]).results[0]
            } catch (error) {
                restoreAndRefresh(captures)
                pushFailedOutcome(decision, `the shared applier refused the change: ${error.message}`)
                return false
            }
            if (applier.status === 'advisory' || applier.status === 'skipped' || applier.status === 'failed') {
                restoreAndRefresh(captures)
                pushFailedOutcome(decision, `the shared applier did not apply the change: ${applier.reason ?? applier.status}`)
                return false
            }
            const manualNow = fs.readFileSync(manualPath)
            const manualChanged = !manualNow.equals(Buffer.from(manualText, 'utf8'))
            manualText = manualNow.toString('utf8')
            const changedFiles = applier.changedFiles ?? []
            if (changedFiles.length > 0) needsProof = true
            for (const changedFile of changedFiles) addTouchedGroupFile(changedFile)
            const entry = entryFor(decision, snapshotDecisionExtra(decision))
            decisionEntries.push(entry)
            queueCanonicalDecision(decision, entry, effectiveMetadataDraft(decision, item))
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: 'accept', outcome: manualChanged ? 'accepted' : 'unchanged',
                detail: manualChanged
                    ? 'metadata_draft was written and the exclusion removed by the shared applier; build-proved'
                    : 'the page was already adopted with this metadata; recorded the decision',
            })
            return true
        }

        if (decision.action === 'reject') {
            const captures = captureFiles([manualPath])
            let applier
            try {
                const record = sharedApplierRecord({
                    kind: 'exclude_page',
                    item,
                    decision,
                    details: snapshotDecisionExtra(decision),
                })
                applier = applySharedDecisions([record]).results[0]
            } catch (error) {
                restoreAndRefresh(captures)
                pushFailedOutcome(decision, `the shared applier refused the exclusion: ${error.message}`)
                return false
            }
            if (applier.status === 'advisory' || applier.status === 'skipped' || applier.status === 'failed') {
                restoreAndRefresh(captures)
                pushFailedOutcome(decision, `the shared applier did not keep the exclusion: ${applier.reason ?? applier.status}`)
                return false
            }
            const manualNow = fs.readFileSync(manualPath)
            const manualChanged = !manualNow.equals(Buffer.from(manualText, 'utf8'))
            manualText = manualNow.toString('utf8')
            const changedFiles = applier.changedFiles ?? []
            if (changedFiles.length > 0) needsProof = true
            for (const changedFile of changedFiles) addTouchedGroupFile(changedFile)
            const entry = entryFor(decision, snapshotDecisionExtra(decision))
            decisionEntries.push(entry)
            queueCanonicalDecision(decision, entry)
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: 'reject', outcome: 'suppressed',
                detail: 'kept excluded in manual.yaml and recorded a suppression so later runs stop proposing it',
            })
            return true
        }

        // defer: keep the exclusion and record the source range for the next scheduled run.
        try {
            const record = sharedApplierRecord({ kind: 'defer_page', item, decision, details: snapshotDecisionExtra(decision) })
            applySharedDecisions([record])
        } catch (error) {
            pushFailedOutcome(decision, `the shared applier refused the deferral: ${error.message}`)
            return false
        }
        const entry = entryFor(decision, snapshotDecisionExtra(decision))
        decisionEntries.push(entry)
        queueCanonicalDecision(decision, entry)
        const range = item.base_pin !== undefined || item.head_pin !== undefined
            ? `${String(item.base_pin ?? '?').slice(0, 12)}..${String(item.head_pin ?? '?').slice(0, 12)}`
            : 'the recorded source range'
        outcomes.push({
            id: item.id, page: item.page, kind: item.kind, action: 'defer', outcome: 'deferred',
            detail: `kept excluded; source range ${range} preserved so the next scheduled lane run re-proposes it`,
        })
        return true
    }

    const applyBodyItem = plan => {
        const decision = plan.decision
        const item = plan.target
        const newPage = item.new_page === true
        const proposedBody = adjudication.proposedBodyOf(snapshot, item.id)

        if (plan.mode === 'staged-noop-accept') {
            const captures = captureFiles(plan.contentPaths)
            let metadataChanged = false
            const stagedMetadata = effectiveMetadataDraft(decision, item)
            if (stagedMetadata !== undefined) {
                let applier
                try {
                    const record = sharedApplierRecord({
                        kind: 'update_metadata',
                        item,
                        decision,
                        details: { metadata: stagedMetadata },
                    })
                    applier = applySharedDecisions([record]).results[0]
                } catch (error) {
                    restoreAndRefresh(captures)
                    pushFailedOutcome(decision, `metadata_draft was rejected: ${error.message}`)
                    return false
                }
                if (applier.status === 'advisory' || applier.status === 'skipped' || applier.status === 'failed') {
                    restoreAndRefresh(captures)
                    pushFailedOutcome(decision, `metadata_draft could not be applied: ${applier.reason ?? applier.status}`)
                    return false
                }
                const manualNow = fs.readFileSync(manualPath)
                metadataChanged = !manualNow.equals(Buffer.from(manualText, 'utf8'))
                manualText = manualNow.toString('utf8')
                const changedFiles = applier.changedFiles ?? []
                if (changedFiles.length > 0) needsProof = true
                for (const changedFile of changedFiles) addTouchedGroupFile(changedFile)
            }
            const entry = entryFor(decision)
            decisionEntries.push(entry)
            queueCanonicalDecision(decision, entry, stagedMetadata)
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: 'accept',
                target_file: item.target_file, outcome: metadataChanged ? 'accepted' : 'unchanged',
                detail: metadataChanged
                    ? 'metadata_draft was written and proved by a full build; the proposed bytes are already in this pull request'
                    : 'the proposed bytes are already in this pull request',
                ...(item.matched_by ? { matched_by: item.matched_by } : {}),
                ...(item.preservation ? { preservation: item.preservation } : {}),
            })
            return true
        }

        if (plan.mode === 'accept-new-page') {
            const captures = captureFiles(plan.contentPaths)
            if (typeof proposedBody !== 'string' || proposedBody.trim() === '') {
                pushFailedOutcome(decision, 'the snapshot carries no proposed body for this item')
                return false
            }
            const channel = decision.channel ?? 'next'
            const newPageMetadata = crossGroupPlacement(item) ? undefined : effectiveMetadataDraft(decision, item)
            let applier
            try {
                const record = sharedApplierRecord({
                    kind: 'adopt_new_page',
                    item,
                    decision,
                    details: {
                        page: item.page,
                        file: plan.contentFile,
                        channel,
                        content: proposedBody,
                        ...(newPageMetadata !== undefined ? { metadata: newPageMetadata } : {}),
                    },
                })
                applier = applySharedDecisions([record]).results[0]
            } catch (error) {
                restoreAndRefresh(captures)
                pushFailedOutcome(decision, `the shared applier refused the change: ${error.message}`)
                return false
            }
            if (applier.status === 'advisory' || applier.status === 'skipped' || applier.status === 'failed') {
                restoreAndRefresh(captures)
                pushFailedOutcome(decision, `the shared applier did not apply the change: ${applier.reason ?? applier.status}`)
                return false
            }
            const changedFiles = applier.changedFiles ?? []
            if (changedFiles.length > 0) needsProof = true
            manualText = fs.readFileSync(manualPath, 'utf8')
            for (const changedFile of changedFiles) addTouchedGroupFile(changedFile)
            createdNewPages.add(plan.contentFile)
            const entry = entryFor(decision, { content_file: plan.contentFile, channel })
            decisionEntries.push(entry)
            queueCanonicalDecision(decision, entry, effectiveMetadataDraft(decision, item))
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: 'accept',
                target_file: item.target_file, content_file: plan.contentFile, channel,
                outcome: 'accepted',
                detail: 'the proposed body was written and proved by a full build',
                ...(item.matched_by ? { matched_by: item.matched_by } : {}),
                ...(item.preservation ? { preservation: item.preservation } : {}),
            })
            return true
        }

        if (plan.mode === 'accept-report-body') {
            const captures = captureFiles(plan.contentPaths)
            if (typeof proposedBody !== 'string' || proposedBody.trim() === '') {
                pushFailedOutcome(decision, 'the snapshot carries no proposed body for this item')
                return false
            }
            let applied
            try {
                const records = []
                const reportMetadata = effectiveMetadataDraft(decision, item)
                if (reportMetadata !== undefined) {
                    records.push(sharedApplierRecord({
                        kind: 'update_metadata',
                        item,
                        decision,
                        details: { metadata: reportMetadata },
                    }))
                }
                records.push(sharedApplierRecord({
                    kind: item.kind,
                    item,
                    decision,
                    details: {
                        page: item.page,
                        target_file: item.target_file,
                        proposed_content: proposedBody,
                    },
                }))
                applied = applySharedDecisions(records).results
            } catch (error) {
                restoreAndRefresh(captures)
                pushFailedOutcome(decision, `the shared applier refused the change: ${error.message}`)
                return false
            }
            const blocked = applied.find(result => result.status === 'advisory' || result.status === 'skipped' || result.status === 'failed')
            if (blocked !== undefined) {
                restoreAndRefresh(captures)
                pushFailedOutcome(decision, `the shared applier did not apply the change: ${blocked.reason ?? blocked.status}`)
                return false
            }
            const changedFiles = [...new Set(applied.flatMap(result => result.changedFiles ?? []))]
            if (changedFiles.length > 0) needsProof = true
            manualText = fs.readFileSync(manualPath, 'utf8')
            for (const changedFile of changedFiles) addTouchedGroupFile(changedFile)
            const entry = entryFor(decision)
            decisionEntries.push(entry)
            queueCanonicalDecision(decision, entry, effectiveMetadataDraft(decision, item))
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: 'accept',
                target_file: item.target_file, outcome: 'accepted',
                detail: 'the proposed body was written and proved by a full build',
                ...(item.matched_by ? { matched_by: item.matched_by } : {}),
                ...(item.preservation ? { preservation: item.preservation } : {}),
            })
            return true
        }

        if (plan.mode === 'report-noop') {
            const entry = entryFor(decision, {
                ...(item.base_pin !== undefined ? { base_pin: item.base_pin } : {}),
                ...(item.head_pin !== undefined ? { head_pin: item.head_pin } : {}),
            })
            decisionEntries.push(entry)
            queueCanonicalDecision(decision, entry)
            outcomes.push({
                id: item.id, page: item.page, kind: item.kind, action: decision.action,
                target_file: item.target_file, outcome: decision.action === 'defer' ? 'deferred' : 'unchanged',
                detail: 'report mode had not landed this body, so there are no bytes to remove',
                ...(item.matched_by ? { matched_by: item.matched_by } : {}),
            })
            return true
        }

        // revert: reject/defer removes staged/report-landed bytes through the shared applier.
        const captures = captureFiles(plan.contentPaths)
        let applier
        try {
            const record = sharedApplierRecord({
                kind: item.kind,
                item,
                decision,
                details: {
                    page: item.page,
                    target_file: plan.revertFile,
                    revert: true,
                    ...(plan.baseBytes === undefined || plan.deleteContent ? { delete: true } : { proposed_content: plan.baseBytes.toString('utf8') }),
                    ...(item.new_page === true ? { unregister: true } : {}),
                },
            })
            applier = applySharedDecisions([record]).results[0]
        } catch (error) {
            restoreAndRefresh(captures)
            pushFailedOutcome(decision, `the shared applier refused the change: ${error.message}`)
            return false
        }
        if (applier.status === 'advisory' || applier.status === 'skipped' || applier.status === 'failed') {
            restoreAndRefresh(captures)
            pushFailedOutcome(decision, `the shared applier did not apply the change: ${applier.reason ?? applier.status}`)
            return false
        }
        const changedFiles = applier.changedFiles ?? []
        const changed = changedFiles.length > 0
        if (changed) needsProof = true
        manualText = fs.readFileSync(manualPath, 'utf8')
        for (const changedFile of changedFiles) addTouchedGroupFile(changedFile)
        const entry = entryFor(decision, {
            ...(item.base_pin !== undefined ? { base_pin: item.base_pin } : {}),
            ...(item.head_pin !== undefined ? { head_pin: item.head_pin } : {}),
        })
        decisionEntries.push(entry)
        queueCanonicalDecision(decision, entry)
        const targetExists = fs.existsSync(contentPath(plan.revertFile))
        const detail = changed
            ? plan.deleteContent
                ? 'the file was created by this lane and is deleted'
                : 'restored from the pull request merge base'
            : targetExists
                ? 'the target file already matches the merge base'
                : 'the target file is already absent'
        outcomes.push({
            id: item.id, page: item.page, kind: item.kind, action: decision.action,
            target_file: item.target_file,
            outcome: decision.action === 'defer' ? 'deferred' : changed ? 'removed' : 'unchanged',
            detail,
            ...(item.matched_by ? { matched_by: item.matched_by } : {}),
            ...(item.preservation ? { preservation: item.preservation } : {}),
        })
        return true
    }

    let executionFailure = false
    let failureDetail = ''
    const rollbackCommand = () => {
        restoreFiles(transactionCaptures)
        manualText = fs.readFileSync(manualPath, 'utf8')
        decisionEntries.length = 0
        canonicalRequests.length = 0
        touched.clear()
        createdNewPages.clear()
    }

    for (const plan of plans) {
        const decision = plan.decision
        if (plan.pendingReason !== undefined) {
            const item = plan.target
            if (plan.pendingReason === 'metadata_required') {
                pendingOutcome(decision, 'metadata_required', 'accept requires metadata (a metadata draft or inline key=value overrides); the page stays excluded and pending for a later adjudication')
            } else {
                pendingOutcome(decision, 'cross_group_placement', `placement suggestion targets ${item.placement.group}, not this pull request's group ${snapshot.group}; cross-group placement is advisory only and nothing was written`)
            }
            continue
        }
        let applied
        if (plan.kind === 'advisory') applied = applyAdvisory(decision)
        else if (plan.kind === 'manual') applied = applyManualItem(plan)
        else applied = applyBodyItem(plan)
        if (applied === false) {
            executionFailure = true
            failureDetail = outcomes[outcomes.length - 1]?.detail ?? 'a decision could not be applied'
            break
        }
    }

    // One build proof covers the whole command: every mutation is applied through the shared
    // appliers first and the resulting tree is proven once, so a failed build rolls back the
    // entire batch (no partial push, no canonical record, no snapshot head advance).
    if (!executionFailure && needsProof) {
        let proof
        try {
            proof = prove()
        } catch (error) {
            rollbackCommand()
            throw error
        }
        if (!proof.ok) {
            executionFailure = true
            failureDetail = `the build failed after this change: ${proof.diagnostic || `exit ${proof.status}`}`
        }
    }
    if (executionFailure) {
        rollbackCommand()
        for (const outcome of outcomes) {
            if (outcome.outcome === 'pending' || outcome.outcome === 'failed') continue
            outcome.outcome = 'failed'
            outcome.detail = `every change in this command was rolled back because ${failureDetail}`
        }
    }

    // Canonical long-term decisions (H.7): every recorded human adjudication lands in
    // shared-docs/<group>/decisions.jsonl. Legacy files stay frozen; a canonical conflict fails
    // closed and rolls back every file this command touched before anything is committed.
    if (canonicalRequests.length > 0) {
        try {
            for (const request of canonicalRequests) {
                const entry = request.entry
                const outcome = entry.action === 'accept' ? 'accepted' : entry.action === 'reject' ? 'rejected' : 'deferred'
                const result = recordSharedDocsDecision({
                    groupDir,
                    group,
                    kind: entry.kind,
                    page: entry.page,
                    ...(entry.target_file !== undefined ? { targetFile: entry.target_file } : {}),
                    ...(entry.content_file !== undefined ? { file: entry.content_file } : {}),
                    ...(entry.channel !== undefined ? { channel: entry.channel } : {}),
                    ...(request.metadata !== undefined ? { metadata: request.metadata } : {}),
                    outcome,
                    actor: humanActor,
                    reason: entry.reason ?? entry.action,
                    proposalId: entry.id,
                    candidateId: entry.content_file ?? entry.target_file ?? entry.page,
                    inputHash: request.inputHash,
                    decidedAt: timestamp,
                    evidence: [{ source: 'adjudication-comment', ref: `comment:${commentId}` }],
                    details: {
                        action: entry.action,
                        ...(request.decisionKind !== entry.kind ? { proposal_kind: request.decisionKind } : {}),
                        // D2/H.9: an approved `propose_upstream_marker` decision must carry the
                        // validated marker request so the controlled delivery workflow can open
                        // the marker-only upstream Draft PR without re-trusting any other text.
                        ...(request.extraDetails ?? {}),
                        ...(entry.base_pin !== undefined ? { base_pin: entry.base_pin } : {}),
                        ...(entry.head_pin !== undefined ? { head_pin: entry.head_pin } : {}),
                        legacy: {
                            format: 'shared-docs-adjudication',
                            mode: snapshot.mode,
                            comment_id: String(commentId),
                            proposals_sha256: snapshot.proposals_sha256,
                            pr_head: head,
                            ...(entry.base_pin !== undefined ? { base_pin: entry.base_pin } : {}),
                            ...(entry.head_pin !== undefined ? { head_pin: entry.head_pin } : {}),
                        },
                    },
                })
                if (result.appended || result.written) touched.add(canonicalRelative)
            }
        } catch (error) {
            restoreFiles(transactionCaptures)
            manualText = fs.readFileSync(manualPath, 'utf8')
            return reject([`the canonical decision record could not be written: ${error.message}`], snapshot)
        }
    }

    // Advance only the snapshot head binding: the new tip's parent is the head we checked out.
    // `decisions[]` is legacy compatibility data and stays untouched. A command that decided
    // nothing it can record (a failed build, pending metadata) writes nothing, so an all-failed
    // command leaves the branch untouched.
    const shouldRecord = decisionEntries.length > 0 || touched.size > 0
    const written = shouldRecord
        ? (() => {
            try {
                return writeSnapshot({
                    groupDir, group, mode, snapshot, prHead: head, workdir: resolvedWorkdir,
                })
            } catch (error) {
                restoreFiles(transactionCaptures)
                manualText = fs.readFileSync(manualPath, 'utf8')
                if (error instanceof CloudAdjudicationError) fail(error.message)
                throw error
            }
        })()
        : { path: snapshotRelative, written: false, snapshot }

    // Commit and push exactly the files this command touched. A command that decided only
    // no-op accepts still writes canonical decisions and advances the snapshot head binding.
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
            : executionFailure
                ? [`Nothing was committed: every change in this command was rolled back after a failed build proof or shared applier rejection.`]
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
        ledger_entries: decisionEntries.length,
        committed,
        pushed,
        snapshot: snapshotRelative,
    }
    fs.writeFileSync(resultPath, `${JSON.stringify(report, null, 2)}\n`)
    fs.writeFileSync(confirmationPath, confirmation)
    return { status: 'applied', report, confirmation, confirmationPath, resultPath, snapshot, outcomes }
}

/** Advance the snapshot's head binding for the commit this command is about to create.
 * Legacy `decisions[]` entries are compatibility data and stay byte-for-byte untouched; new
 * decisions live only in canonical decisions.jsonl. */
function writeSnapshot({ groupDir, group, mode, snapshot, prHead, workdir }) {
    const file = adjudicationPathFor(groupDir, mode)
    const next = {
        ...snapshot,
        pr_head: prHead,
        decisions: snapshot.decisions,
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
        actor: args.get('actor') ?? undefined,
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
        'upstream', 'dev', 'sandbox', 'out', 'commit', 'push', 'remote', 'decided-at', 'actor',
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