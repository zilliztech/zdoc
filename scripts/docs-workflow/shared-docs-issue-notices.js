#!/usr/bin/env node
'use strict'

// Read-only issue surfaces for shared-docs lanes (plan C8 / §E decision table, H.1).
//
// Issues exist only for the situations a candidate PR cannot carry: a blocked removal (no
// candidate was staged), an upstream marker request without a candidate PR, and cross-group
// placement suggestions that no current PR may execute. Three rules bind every renderer here:
//
//   1. Titles are stable and machine-deduplicable: the workflows find an existing open issue by
//      exact title and append a comment with the new run link instead of opening duplicates.
//   2. The bodies are notifications, never command surfaces. The executor reads PR comments
//      only; an issue body/comment is not wired to any write path, and every body says so.
//   3. Output is deterministic: stable item order, no timestamps, no randomness — the same
//      inputs render byte-identical bodies so a redelivery is reviewable as a no-op diff.
//
// Usage:
//   node scripts/docs-workflow/shared-docs-issue-notices.js blocked-removal \
//     --group <g> --report <lane-report.json> --run-url <url> --out <file.json>
//   node scripts/docs-workflow/shared-docs-issue-notices.js marker-request \
//     --group <g> --items <items.json> [--run-url <url>] --out <file.json>
//   node scripts/docs-workflow/shared-docs-issue-notices.js cross-group \
//     --items <items.json> [--run-url <url>] --out <file.json>
//
// Each `--out` file receives `{ "title": ..., "body": ... }`.

const fs = require('node:fs')
const { parseArgs } = require('../rest-upstream/decide-batches')

const LANE_LABEL = 'shared-docs-lane'
const AWAITING_ADJUDICATION_LABEL = 'awaiting-adjudication'
const NOT_EXECUTABLE_NOTE = 'This issue is a notification only. The adjudication executor reads pull-request comments only — nothing posted on this issue triggers a write, and issue activity never approves, merges, or publishes anything.'

const USAGE = 'Usage: shared-docs-issue-notices.js <blocked-removal|marker-request|cross-group> --out <file.json> [--group <g>] [--report <file>] [--items <file>] [--run-url <url>]'

function fail(message) {
    throw new Error(message)
}

const compareStrings = (left, right) => (left < right ? -1 : left > right ? 1 : 0)

function sanitizeInline(value) {
    return String(value).replace(/(?:\r\n|\r|\n)+/g, ' ').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').trim()
}

/** One bullet per path, backticked, in stable byte order. */
function renderPathList(paths, prefix = '') {
    return [...paths].sort(compareStrings).map(path => `${prefix}- \`${sanitizeInline(path)}\``)
}

/** The run link line, present only when a run identity was supplied. */
function renderRunLink(runUrl) {
    return typeof runUrl === 'string' && runUrl.trim() !== '' ? [`Run: ${sanitizeInline(runUrl)}`, ''] : []
}

/**
 * Tier-one blocking: the tracking head removed page(s) that are still published at the current
 * pin. Retiring a live route needs a human redirect decision, so the lane staged nothing. The
 * body carries the adjudication recipe (retire / keep / rename) and pins the exact commits.
 */
function blockedRemovalNotice({ group, runUrl, fromPin, toPin, removedPublished, addedPending = [] } = {}) {
    if (typeof group !== 'string' || group === '') fail('blocked-removal requires --group')
    const removed = Array.isArray(removedPublished) ? removedPublished.filter(entry => typeof entry === 'string' && entry !== '') : []
    if (removed.length === 0) fail('blocked-removal requires at least one removed-but-published page')
    const pending = Array.isArray(addedPending) ? addedPending.filter(entry => typeof entry === 'string' && entry !== '') : []
    const title = `[${LANE_LABEL}] ${group} blocked: removed page(s) still published at the pin`
    const lines = [
        `The \`${group}\` manual update lane could not stage a candidate: the upstream tracking head removed page(s) that are still published at the current pin. Retiring a live route needs a human redirect decision, so nothing was staged or delivered.`,
        '',
        ...renderRunLink(runUrl),
        `Tracking pin: \`${sanitizeInline(fromPin)}\` → \`${sanitizeInline(toPin)}\``,
        '',
        '### Removed but still published',
        '',
        ...renderPathList(removed),
        '',
    ]
    if (pending.length > 0) {
        lines.push('### Unadjudicated additions (likely rename targets)', '', ...renderPathList(pending), '')
    }
    lines.push(
        '### Adjudication recipe',
        '',
        '- **retire** — add the file to the exclude list, drop its metadata key, and file the redirect.',
        '- **keep** — leave the lock as is.',
        '- **rename** — exclude the old path, adopt the new path, and move the metadata key.',
        '',
        `Commit the adjudication on master, then re-run the lane (\`workflow_dispatch\` → \`update\`, group \`${group}\`). The lane opens the candidate PR once the block clears. This issue stays open until then; later blocked runs append a comment with the new run link instead of opening a duplicate.`,
        '',
        NOT_EXECUTABLE_NOTE,
        '',
    )
    return {
        title,
        body: `${lines.join('\n')}\n`,
        labels: [LANE_LABEL],
    }
}

/**
 * An upstream marker request (`propose_upstream_marker`) that no candidate PR carries. Approval
 * happens only after a human records the decision; a controlled marker-delivery workflow (never
 * this issue) turns an approved decision into a marker-only upstream Draft PR.
 */
function markerRequestNotice({ group, runUrl, items = [] } = {}) {
    if (typeof group !== 'string' || group === '') fail('marker-request requires --group')
    const entries = Array.isArray(items) ? items.filter(item => item && typeof item.page === 'string') : []
    if (entries.length === 0) fail('marker-request requires at least one item with a page')
    const title = `[${LANE_LABEL}] ${group} marker request: upstream marker proposal(s) awaiting a decision`
    const lines = [
        `The \`${group}\` lane found upstream marker proposal(s) that are not attached to a candidate pull request. A marker proposes a small, mechanical upstream note (for example a Cloud-only caveat) on the original SDK source; the docs side cannot write it into the upstream repository by itself.`,
        '',
        ...renderRunLink(runUrl),
        '### Requests',
        '',
    ]
    for (const item of [...entries].sort((left, right) => compareStrings(String(left.page), String(right.page)))) {
        const id = typeof item.id === 'string' ? item.id : '(no id)'
        const summary = typeof item.summary === 'string' ? `: ${sanitizeInline(item.summary)}` : ''
        lines.push(`- \`${sanitizeInline(id)}\` · \`${sanitizeInline(item.page)}\`${summary}`)
    }
    lines.push(
        '',
        '### What happens next',
        '',
        '- Decide per request: keep it (a candidate PR will carry it as an adjudicable advisory item) or drop it (reject there, and the lane stops proposing it).',
        '- An approved marker decision is delivered by the controlled marker-delivery workflow as a marker-only upstream **Draft** PR, using a dedicated upstream credential. It is never auto-merged and never carries docs-side prose.',
        '',
        NOT_EXECUTABLE_NOTE,
        '',
    )
    return {
        title,
        body: `${lines.join('\n')}\n`,
        labels: [LANE_LABEL, AWAITING_ADJUDICATION_LABEL],
    }
}

/**
 * Placement suggestions whose target group is not the current candidate PR's group. The
 * executor never writes across groups, so these are aggregated here for a human to route.
 */
function crossGroupNotice({ runUrl, items = [] } = {}) {
    const entries = Array.isArray(items)
        ? items.filter(item => item && typeof item.page === 'string' && typeof item.placement_group === 'string')
        : []
    if (entries.length === 0) fail('cross-group requires at least one item with page and placement group')
    const title = `[${LANE_LABEL}] cross-group placement suggestions awaiting review`
    const lines = [
        'These placement suggestions target a group other than the candidate pull request that produced them. Cross-group placement is advisory only: nothing was written outside the candidate\'s own group.',
        '',
        ...renderRunLink(runUrl),
        '### Suggestions',
        '',
    ]
    const sorted = [...entries].sort((left, right) =>
        compareStrings(`${left.placement_group}\u0000${left.page}`, `${right.placement_group}\u0000${right.page}`))
    for (const item of sorted) {
        const id = typeof item.id === 'string' ? item.id : '(no id)'
        const source = typeof item.source_group === 'string' ? ` (from \`${sanitizeInline(item.source_group)}\`)` : ''
        const mode = typeof item.placement_mode === 'string' ? ` · ${sanitizeInline(item.placement_mode)}` : ''
        lines.push(`- \`${sanitizeInline(id)}\` · \`${sanitizeInline(item.page)}\` → \`${sanitizeInline(item.placement_group)}\`${mode}${source}`)
    }
    lines.push(
        '',
        '### What happens next',
        '',
        '- A maintainer decides whether the suggestion should become a real change in the target group; the target group\'s own lane is the only write path.',
        '- The source candidate PR is unaffected: adjudicating its in-group items works normally while this suggestion stays open.',
        '',
        NOT_EXECUTABLE_NOTE,
        '',
    )
    return {
        title,
        body: `${lines.join('\n')}\n`,
        labels: [LANE_LABEL],
    }
}

function readJsonFile(file, label) {
    if (!file || !fs.existsSync(file)) fail(`${USAGE}\n--${label} must name an existing file`)
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch (error) {
        fail(`--${label} is not valid JSON: ${error.message}`)
    }
}

function renderNotice(subcommand, args) {
    const out = args.get('out')
    if (!out || out.endsWith('.json') === false) fail(`${USAGE}\n--out must name a .json output file`)
    let notice
    if (subcommand === 'blocked-removal') {
        const report = readJsonFile(args.get('report'), 'report')
        notice = blockedRemovalNotice({
            group: args.get('group') || report.group,
            runUrl: args.get('run-url'),
            fromPin: report.from,
            toPin: report.to,
            removedPublished: report.removedPublished,
            addedPending: report.addedPending,
        })
    } else if (subcommand === 'marker-request') {
        notice = markerRequestNotice({
            group: args.get('group'),
            runUrl: args.get('run-url'),
            items: readJsonFile(args.get('items'), 'items'),
        })
    } else if (subcommand === 'cross-group') {
        notice = crossGroupNotice({
            runUrl: args.get('run-url'),
            items: readJsonFile(args.get('items'), 'items'),
        })
    } else {
        fail(`${USAGE}\nunknown notice: ${subcommand}`)
    }
    fs.mkdirSync(out.replace(/\/[^/]+$/, ''), { recursive: true })
    fs.writeFileSync(out, `${JSON.stringify(notice, null, 2)}\n`)
    process.stdout.write(`${notice.title}\n`)
}

async function main() {
    const argv = process.argv.slice(2)
    const subcommand = argv[0]
    if (subcommand === undefined || subcommand === '--help' || subcommand === 'help') {
        process.stdout.write(`${USAGE}\n`)
        return
    }
    renderNotice(subcommand, parseArgs(argv.slice(1)))
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {
    AWAITING_ADJUDICATION_LABEL,
    LANE_LABEL,
    NOT_EXECUTABLE_NOTE,
    blockedRemovalNotice,
    crossGroupNotice,
    markerRequestNotice,
}
