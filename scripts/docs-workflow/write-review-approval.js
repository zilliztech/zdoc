#!/usr/bin/env node
'use strict'

// Exact-head write-reviewer approval gate (H.3, PR-5).
//
// Shared-docs candidate pull requests (`shared-docs-update|promote/<group>-<hash>`,
// `shared-docs-cloud-pages/<group>[-multi]-<hash>`, the `shared-docs-lane` label) and cloud-sdk
// English curation pull requests (the `cloud-sdk-english-curation` label) carry generated
// content that only a human verdict may publish. Plan decision H.3 adds a second, native signal
// on top of the existing gates: the current head commit must carry at least one APPROVED review
// from a reviewer who is a real user, is not the pull request author, and holds write
// (admin/write/maintain) permission. A new push moves the head, so every older approval stops
// counting; a CHANGES_REQUESTED review at the current head from such a reviewer fails the check
// until it is re-reviewed. Comment commands, the existing validation checks and the manual merge
// are unchanged: this check is an additional gate, never a substitute.
//
// Fail-closed: an API failure, a PR whose head moved under the run, or a missing verdict is a
// failing check with a reason — never a pass. Unrelated pull requests are `not-required` and
// pass, so the check can be enabled as a required status check without breaking any other PR.
//
// Usage:
//   node scripts/docs-workflow/write-review-approval.js check --pr <number> \
//     [--repo owner/name] [--api-base url] [--token-env GH_TOKEN] [--head-sha <sha>]
//   node scripts/docs-workflow/write-review-approval.js classify \
//     --pull <pull.json> --reviews <reviews.json> [--permissions <map.json>]
//
// The `classify` subcommand is pure over fixture files; the `check` subcommand fetches the same
// shapes from the GitHub REST API through an injectable transport.

const fs = require('node:fs')

const DEFAULT_API_BASE = 'https://api.github.com'
const SHA_PATTERN = /^[0-9a-f]{40}$/
const WRITER_PERMISSIONS = new Set(['admin', 'write', 'maintain'])

// Gated pull request shapes. The branch patterns mirror `describeBranch` in the adjudication
// executor, so a lane candidate is gated in both engines; the labels cover PRs whose branch was
// renamed or stacked while keeping the lane delivery label.
const GATED_BRANCH_PATTERNS = [
    /^shared-docs-(?:update|promote)\/[a-z0-9]+(?:-[a-z0-9]+)*-[0-9a-f]{7,40}$/,
    /^shared-docs-cloud-pages\/[a-z0-9]+(?:-[a-z0-9]+)*(?:-multi)?-[0-9a-f]{7,40}$/,
]
const GATED_LABELS = new Set(['shared-docs-lane', 'cloud-sdk-english-curation'])

const USAGE = 'Usage: node scripts/docs-workflow/write-review-approval.js check --pr <number> [--repo owner/name] [--api-base url] [--token-env GH_TOKEN] [--head-sha <sha>]\n' +
    '       node scripts/docs-workflow/write-review-approval.js classify --pull <pull.json> --reviews <reviews.json> [--permissions <map.json>]'

function fail(message) {
    throw new Error(message)
}

// Dependency-free parser so this required gate can run from a bare checkout
// without installing the REST/ajv dependency graph.
function parseArgs(argv) {
    const args = new Map()
    let index = 0
    while (index < argv.length) {
        const key = argv[index]
        const next = argv[index + 1]
        if (!key.startsWith('--')) fail(`${USAGE}\nunexpected positional argument: ${key}`)
        if (next === undefined || next.startsWith('--')) {
            args.set(key.slice(2), 'true')
            index += 1
        } else {
            args.set(key.slice(2), next)
            index += 2
        }
    }
    return args
}

function readJsonFile(file, label) {
    if (!file || !fs.existsSync(file)) fail(`${USAGE}\n--${label} must name an existing JSON file`)
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch (error) {
        fail(`--${label} is not valid JSON: ${error.message}`)
    }
}

/**
 * True when the pull request is one of the gated candidate surfaces. An unknown or unrelated PR
 * is never gated: the check passes as `not-required` so it can stay required on the base branch
 * without blocking unrelated work.
 */
function isGatedCandidate({ headRefName, labels } = {}) {
    if (typeof headRefName !== 'string') return false
    if (GATED_BRANCH_PATTERNS.some(pattern => pattern.test(headRefName))) return true
    if (!Array.isArray(labels)) return false
    return labels.some(label => {
        const name = typeof label === 'string' ? label : label?.name
        return typeof name === 'string' && GATED_LABELS.has(name)
    })
}

/**
 * The reviews that could grant or deny approval at the exact current head: per reviewer, the
 * latest non-comment verdict, ignoring bots and the pull request author. `check` uses this to
 * know whose permission to fetch; `classifyApproval` applies the same filtering before grading.
 */
function candidateReviewsAtHead(pull, reviews) {
    if (typeof pull?.head?.sha !== 'string' || !Array.isArray(reviews)) return []
    const latest = new Map()
    for (const review of reviews) {
        const user = review?.user
        if (!user || typeof user.id !== 'number' || user.type === 'Bot' || user.id === pull.user?.id) continue
        if (!['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(review.state)) continue
        latest.set(user.id, review)
    }
    return [...latest.values()]
        .filter(review => review.state !== 'DISMISSED' && review.commit_id === pull.head.sha)
        .map(review => ({ login: review.user.login, state: review.state }))
}

/**
 * The pure classification. `pull` is the live REST pull record (head.sha, user.id), `reviews`
 * the chronological REST review list, and `permissionOf(login)` resolves a reviewer's
 * collaborator permission ('admin'|'write'|'maintain'|'read'|...).
 *
 * Reviews are evaluated per user, latest opinion wins; comments never replace a verdict and a
 * DISMISSED review removes the reviewer's earlier approval. Only reviews pinned to the exact
 * current head count, so any new commit re-runs this check and fails until re-approved.
 */
function classifyApproval({ pull, reviews, permissionOf }) {
    if (typeof pull?.head?.sha !== 'string' || !SHA_PATTERN.test(pull.head.sha)) {
        return { required: false, status: 'unverifiable', reason: 'the pull record carries no exact head sha' }
    }
    const required = isGatedCandidate({ headRefName: pull.head?.ref, labels: pull.labels })
    if (!required) return { required: false, status: 'not-required', reason: 'the pull request is not a shared-docs candidate or cloud-sdk English curation surface' }
    if (!Array.isArray(reviews)) return { required: true, status: 'unverifiable', reason: 'the review list could not be read' }
    if (!pull.user || typeof pull.user.id !== 'number') {
        return { required: true, status: 'unverifiable', reason: 'the pull record carries no author identity' }
    }

    // Latest verdict per reviewer, chronological order, ignoring bots and the author.
    const latest = new Map()
    for (const review of reviews) {
        const user = review?.user
        if (!user || typeof user.id !== 'number' || user.type === 'Bot' || user.id === pull.user.id) continue
        if (!['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(review.state)) continue
        latest.set(user.id, review)
    }

    let changesRequested = null
    for (const review of latest.values()) {
        if (review.state === 'DISMISSED') continue
        if (review.commit_id !== pull.head.sha) continue // stale: pinned to an older head
        const permission = typeof permissionOf === 'function' ? permissionOf(review.user.login) : undefined
        if (!WRITER_PERMISSIONS.has(permission)) continue
        if (review.state === 'CHANGES_REQUESTED' && changesRequested === null) {
            changesRequested = { login: review.user.login }
            continue
        }
        if (review.state === 'APPROVED') {
            return {
                required: true,
                status: 'approved',
                reason: `approved at the current head by ${review.user.login} (${permission})`,
                reviewer: review.user.login,
            }
        }
    }
    if (changesRequested !== null) {
        return {
            required: true,
            status: 'changes-requested',
            reason: `${changesRequested.login} requested changes at the current head; address the feedback and request a new review`,
            reviewer: changesRequested.login,
        }
    }
    return {
        required: true,
        status: 'pending',
        reason: 'no reviewer with write permission has approved the current head yet; use Files changed → Review changes → Approve on this exact commit',
    }
}

// ---------------------------------------------------------------------------------------
// GitHub REST transport for the `check` subcommand
// ---------------------------------------------------------------------------------------

async function fetchJson(fetchImpl, url, token, label) {
    let response
    try {
        response = await fetchImpl(url, {
            headers: {
                Accept: 'application/vnd.github+json',
                Authorization: `Bearer ${token}`,
                'X-GitHub-Api-Version': '2022-11-28',
                'User-Agent': 'zdoc-write-review-approval',
            },
        })
    } catch (error) {
        fail(`GITHUB_API_FAILED: ${label}: ${error.message}`)
    }
    if (!response.ok) fail(`GITHUB_API_FAILED: ${label}: HTTP ${response.status}`)
    try {
        return await response.json()
    } catch (error) {
        fail(`GITHUB_API_FAILED: ${label}: ${error.message}`)
    }
}

async function fetchAllReviews(fetchImpl, apiBase, repository, token, prNumber) {
    const reviews = []
    for (let page = 1; page <= 100; page += 1) {
        const batch = await fetchJson(fetchImpl, `${apiBase}/repos/${repository}/pulls/${prNumber}/reviews?per_page=100&page=${page}`, token, `reviews page ${page}`)
        if (!Array.isArray(batch)) fail(`GITHUB_API_UNEXPECTED: reviews page ${page} is not a list`)
        reviews.push(...batch)
        if (batch.length < 100) return reviews
    }
    return reviews
}

async function runCheck({ fetchImpl = globalThis.fetch, argv = process.argv.slice(3), env = process.env } = {}) {
    const args = parseArgs(argv)
    const prNumber = args.get('pr')
    if (!prNumber || !/^[1-9][0-9]*$/.test(prNumber)) fail(`${USAGE}\n--pr must be a positive integer`)
    const repository = args.get('repo') || env.GITHUB_REPOSITORY
    if (!repository || !repository.includes('/')) fail(`${USAGE}\na repository (OWNER/NAME) is required via --repo or GITHUB_REPOSITORY`)
    const tokenEnvName = args.get('token-env') || 'GH_TOKEN'
    const token = env[tokenEnvName]
    if (!token) fail(`${USAGE}\na token is required via --token-env ${tokenEnvName}`)
    const apiBase = (args.get('api-base') || DEFAULT_API_BASE).replace(/\/+$/, '')

    const pull = await fetchJson(fetchImpl, `${apiBase}/repos/${repository}/pulls/${prNumber}`, token, `pull ${prNumber}`)
    const headSha = args.get('head-sha')
    // Identity binding: when the caller pins a head (the dispatch input), the live PR must
    // still be on exactly that commit — an approval can never be graded against another head.
    if (typeof headSha === 'string' && headSha !== '') {
        if (!SHA_PATTERN.test(headSha)) fail(`--head-sha must be an exact 40-hex commit, got ${JSON.stringify(headSha)}`)
        if (pull?.head?.sha !== headSha) {
            const verdict = { required: true, status: 'unverifiable', reason: `the pull request head moved (${pull?.head?.sha}) since this run was dispatched for ${headSha}; re-run on the current head` }
            emit(verdict)
            return verdict
        }
    }
    const reviews = await fetchAllReviews(fetchImpl, apiBase, repository, token, prNumber)
    // Permissions are fetched for the candidate reviewers only, before classification: the
    // classification itself stays a pure function over fixture-shaped data.
    const permissions = {}
    for (const candidate of candidateReviewsAtHead(pull, reviews)) {
        const record = await fetchJson(fetchImpl, `${apiBase}/repos/${repository}/collaborators/${encodeURIComponent(candidate.login)}/permission`, token, `permission for ${candidate.login}`)
        if (typeof record?.permission !== 'string') fail(`GITHUB_API_UNEXPECTED: permission for ${candidate.login} carries no permission field`)
        permissions[candidate.login] = record.permission
    }
    const verdict = classifyApproval({
        pull,
        reviews,
        permissionOf: login => permissions[login],
    })
    emit(verdict)
    return verdict
}

function emit(verdict) {
    process.stdout.write(`${JSON.stringify(verdict)}\n`)
    if (verdict.status === 'approved' || verdict.status === 'not-required') {
        process.stderr.write(`write-review-approval: ${verdict.reason}\n`)
    } else {
        process.stderr.write(`::error::write review approval: ${verdict.reason}\n`)
    }
}

async function main() {
    const argv = process.argv.slice(2)
    const subcommand = argv[0]
    if (subcommand === undefined || subcommand === '--help' || subcommand === 'help') {
        process.stdout.write(`${USAGE}\n`)
        return
    }
    if (subcommand === 'check') {
        const verdict = await runCheck({ argv: argv.slice(1) })
        process.exitCode = verdict.status === 'approved' || verdict.status === 'not-required' ? 0 : 1
        return
    }
    if (subcommand === 'classify') {
        const args = parseArgs(argv.slice(1))
        const pull = readJsonFile(args.get('pull'), 'pull')
        const reviews = readJsonFile(args.get('reviews'), 'reviews')
        const permissions = args.has('permissions') ? readJsonFile(args.get('permissions'), 'permissions') : {}
        const verdict = classifyApproval({
            pull,
            reviews,
            permissionOf: login => permissions[login],
        })
        emit(verdict)
        process.exitCode = verdict.status === 'approved' || verdict.status === 'not-required' ? 0 : 1
        return
    }
    fail(`${USAGE}\nunknown subcommand: ${subcommand}`)
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {
    GATED_BRANCH_PATTERNS,
    GATED_LABELS,
    WRITER_PERMISSIONS,
    candidateReviewsAtHead,
    classifyApproval,
    isGatedCandidate,
    runCheck,
}
