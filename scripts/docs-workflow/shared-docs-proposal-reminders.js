#!/usr/bin/env node
'use strict'

// Which proposal pull requests is nobody adjudicating? (CA-WP10)
//
// Both proposal lanes write a draft PR that carries a snapshot of the proposals; the PR also
// carries an adjudication ledger once a human accepts something (CA-WP7), so a PR opened before
// the first verdict has no ledger file at all. A daily lane can therefore open a correct PR every
// day and, if nobody reads it, accumulate work that quietly goes stale — and because merging
// advances the source pin, a stale PR also blocks the next refresh.
//
// This script turns the open-PR list into an age-and-decisions table. It is read-only: the
// caller (`shared-docs-pin-drift-watchdog.yml`) hands it `gh pr list --json ...` output, and
// the script reads each proposal PR's ledger at its head with `gh api`. It never comments,
// labels, closes, or edits anything — the reminder is the run summary and the report card.
//
// Usage:
//   gh pr list --repo <owner/name> --state open --limit 200 \
//     --json number,title,url,headRefName,createdAt,updatedAt \
//     > open-prs.json
//   node scripts/docs-workflow/shared-docs-proposal-reminders.js \
//     --repo <owner/name> --prs open-prs.json [--threshold-days 3] [--now <iso>] [--out <file>]

const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const DEFAULT_THRESHOLD_DAYS = 3
const MANUAL_LEDGER = 'cloud-proposals-adjudication.json'
const CLOUD_PAGES_LEDGER = 'cloud-pages-adjudication.json'
const GROUP = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function usage() {
    return 'Usage: node scripts/docs-workflow/shared-docs-proposal-reminders.js --repo <owner/name> --prs <gh-pr-list.json>'
        + ' [--threshold-days 3] [--now <iso>] [--out <file>]\n'
        + '  --prs            JSON from `gh pr list --json number,title,url,headRefName,createdAt,updatedAt`.\n'
        + '  --repo           owner/name used for the ledger read; required unless every branch is unreadable.\n'
        + '  --threshold-days PRs with no decision older than this are reported as awaiting a human.\n'
        + '  --now            ISO timestamp for the age calculation; defaults to the current clock.\n'
        + '  --out            also write the Markdown summary here.\n'
}

function fail(message) {
    throw new Error(message)
}

function parseArguments(argv) {
    const options = {}
    for (let index = 0; index < argv.length; index++) {
        const argument = argv[index]
        if (!argument.startsWith('--')) fail(`${usage()}\nUnexpected argument: ${argument}`)
        const name = argument.slice(2)
        if (!['repo', 'prs', 'threshold-days', 'now', 'out', 'help'].includes(name)) fail(`${usage()}\nUnknown option: --${name}`)
        if (name === 'help') {
            options.help = true
            continue
        }
        const value = argv[index + 1]
        if (value === undefined || value.startsWith('--')) fail(`${usage()}\n--${name} needs a value`)
        options[name] = value
        index++
    }
    return options
}

/**
 * A proposal branch names the lane, the group and the candidate suffix; anything else in the
 * open-PR list is not this script's business. The suffix is a commit prefix or a `multi-` hash,
 * so the group is everything between the lane prefix and that suffix.
 */
function classifyBranch(headRefName) {
    if (typeof headRefName !== 'string') return null
    const cloudPages = /^shared-docs-cloud-pages\/(.+?)(?:-multi)?-[0-9a-f]{7,40}$/.exec(headRefName)
    if (cloudPages && GROUP.test(cloudPages[1])) {
        return {
            lane: 'cloud-pages',
            group: cloudPages[1],
            ledger: `shared-docs/${cloudPages[1]}/${CLOUD_PAGES_LEDGER}`,
        }
    }
    const manual = /^shared-docs-(?:update|promote)\/(.+?)-[0-9a-f]{7,40}$/.exec(headRefName)
    if (manual && GROUP.test(manual[1])) {
        return { lane: 'manual', group: manual[1], ledger: `shared-docs/${manual[1]}/${MANUAL_LEDGER}` }
    }
    return null
}

/**
 * Map a failed `gh api` read to the reminder's vocabulary. A 404 for the file itself means the
 * branch has no adjudication ledger yet — the lanes only commit one after the first accepted
 * proposal — so the PR has no recorded decision rather than an unreadable one. Every other
 * failure, including a ref that no longer resolves, leaves the ledger genuinely unreadable.
 */
function ledgerReadFailure(error) {
    const stderr = String(error?.stderr ?? '')
    const status = error?.status
    const detail = stderr.trim().split('\n').filter(Boolean).pop()
    // `gh api` prints `(HTTP 404)` for every API 404 and exits 1. A missing ledger file is exactly
    // that; a deleted head ref reports the same code with `No commit found for the ref`, which is
    // a read failure. Do not match the prose "not found": a 5xx body may contain it.
    if (status === 1 && /\(HTTP 404\)/.test(stderr) && !/No commit found for the ref/i.test(stderr)) {
        return { absent: true }
    }
    // A spawn failure (no gh on PATH, timeout) has `status: null`, not `undefined`.
    return {
        error: detail || (status == null ? String(error?.message ?? error) : `gh exited ${status}`),
    }
}

/** Read a file at a branch head: its text, `{absent: true}` when the branch has none, `{error}` otherwise. */
function defaultReadLedger({ repo, path: file, ref }) {
    if (!repo) fail('--repo is required to read the adjudication ledger')
    try {
        return execFileSync('gh', ['api', '-H', 'Accept: application/vnd.github.raw',
            `repos/${repo}/contents/${file}?ref=${encodeURIComponent(ref)}`],
        { encoding: 'utf8', timeout: 30_000, stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (error) {
        return ledgerReadFailure(error)
    }
}

const day = 24 * 60 * 60 * 1000

function decisionsIn(ledgerText) {
    if (typeof ledgerText !== 'string') return undefined
    try {
        const parsed = JSON.parse(ledgerText)
        return Array.isArray(parsed.decisions) ? parsed.decisions.length : undefined
    } catch {
        return undefined
    }
}

/**
 * Classify every open PR. `readLedger` is injectable so the test never touches the network.
 */
function summarizeProposalPrs({ prs, repo, thresholdDays = DEFAULT_THRESHOLD_DAYS, now = Date.now(), readLedger = defaultReadLedger }) {
    if (!Array.isArray(prs)) fail('--prs must contain a JSON array of pull requests')
    if (!Number.isFinite(thresholdDays) || thresholdDays < 0) fail('--threshold-days must be a non-negative number')
    const rows = []
    for (const pr of prs) {
        const branch = classifyBranch(pr?.headRefName)
        if (branch === null) continue
        const createdAt = Date.parse(pr.createdAt)
        const ageDays = Number.isFinite(createdAt) ? Math.max(0, Math.floor((now - createdAt) / day)) : null
        const ledger = readLedger({ repo, path: branch.ledger, ref: pr.headRefName })
        const absent = ledger !== null && typeof ledger === 'object' && ledger.absent === true
        const failed = ledger !== null && typeof ledger === 'object' && typeof ledger.error === 'string'
        // An absent ledger is a decision count of zero: the PR ages into `awaiting` like an empty
        // one. Only a read failure or a malformed body stays `unreadable`, and never escalates.
        const decisions = absent ? 0 : failed ? undefined : decisionsIn(ledger)
        const state = decisions === undefined
            ? 'unreadable'
            : decisions > 0 ? 'adjudicated' : ageDays !== null && ageDays >= thresholdDays ? 'awaiting' : 'waiting'
        rows.push({
            number: pr.number,
            title: pr.title ?? '',
            url: pr.url ?? '',
            lane: branch.lane,
            group: branch.group,
            ledger: branch.ledger,
            ledger_state: absent ? 'none' : failed ? 'error' : 'snapshot',
            age_days: ageDays,
            decisions: decisions ?? 0,
            state,
        })
    }
    rows.sort((left, right) => {
        const rank = { awaiting: 0, unreadable: 1, waiting: 2, adjudicated: 3 }
        return rank[left.state] - rank[right.state]
            || (right.age_days ?? 0) - (left.age_days ?? 0)
            || (left.number ?? 0) - (right.number ?? 0)
    })
    return {
        threshold_days: thresholdDays,
        checked: rows.length,
        awaiting: rows.filter(row => row.state === 'awaiting').length,
        waiting: rows.filter(row => row.state === 'waiting').length,
        adjudicated: rows.filter(row => row.state === 'adjudicated').length,
        unreadable: rows.filter(row => row.state === 'unreadable').length,
        no_snapshot: rows.filter(row => row.ledger_state === 'none').length,
        rows,
    }
}

const cell = value => String(value ?? '').replace(/\|/g, '\\|')

function renderReminders(summary) {
    const lines = ['## Proposal PRs awaiting adjudication', '']
    if (summary.checked === 0) {
        lines.push('No open proposal pull request was found.', '')
        return `${lines.join('\n')}\n`
    }
    lines.push(`Checked ${summary.checked} open proposal PR(s): ${summary.awaiting} awaiting a human reply`
        + ` (older than ${summary.threshold_days} day(s)), ${summary.waiting} too new,`
        + ` ${summary.adjudicated} carrying a decision, ${summary.unreadable} with an unreadable ledger.`, '')
    if (summary.no_snapshot > 0) {
        lines.push(`${summary.no_snapshot} of them carry no adjudication ledger snapshot yet (no accepted proposal);`
            + ' they count as zero decisions and age into `awaiting` like an empty ledger.', '')
    }
    if (summary.rows.length > 0) {
        lines.push('| PR | lane | group | open (days) | ledger | decisions | state |')
        lines.push('| --- | --- | --- | --- | --- | --- | --- |')
        for (const row of summary.rows) {
            lines.push(`| [#${cell(row.number)}](${row.url}) ${cell(row.title)} | ${row.lane} | ${row.group}`
                + ` | ${row.age_days ?? '?'} | ${row.ledger_state} | ${row.decisions} | ${row.state} |`)
        }
        lines.push('')
    }
    if (summary.awaiting > 0) {
        lines.push('A reply is the only way these move: `accept` stages the proposed bytes, `reject` records a'
            + ' suppression, `defer` revives the page on the next run. Merging advances the pin, so an open PR also'
            + ' holds the next refresh back. A PR with no proposal at all (for example a zero-diff pin bump) needs'
            + ' only a merge review.', '')
    }
    lines.push('Read-only reminder: nothing here comments, labels or closes a pull request.', '')
    return `${lines.join('\n')}\n`
}

function main(argv) {
    const options = parseArguments(argv)
    if (options.help) {
        process.stdout.write(usage())
        return 0
    }
    if (!options.prs) fail(`${usage()}\n--prs is required`)
    const prs = JSON.parse(fs.readFileSync(path.resolve(options.prs), 'utf8'))
    const now = options.now === undefined ? Date.now() : Date.parse(options.now)
    if (!Number.isFinite(now)) fail(`--now is not a valid timestamp: ${options.now}`)
    const thresholdDays = options['threshold-days'] === undefined ? DEFAULT_THRESHOLD_DAYS : Number(options['threshold-days'])
    const summary = summarizeProposalPrs({ prs, repo: options.repo, thresholdDays, now })
    const rendered = renderReminders(summary)
    if (options.out !== undefined) fs.writeFileSync(path.resolve(options.out), rendered)
    process.stdout.write(rendered)
    return 0
}

if (require.main === module) {
    try {
        process.exitCode = main(process.argv.slice(2))
    } catch (error) {
        process.stderr.write(`${error.message}\n`)
        process.exitCode = 1
    }
}

module.exports = {
    classifyBranch,
    decisionsIn,
    ledgerReadFailure,
    parseArguments,
    renderReminders,
    summarizeProposalPrs,
    usage,
}