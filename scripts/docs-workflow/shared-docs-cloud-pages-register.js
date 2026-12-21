#!/usr/bin/env node
'use strict'

// Post-merge registration reconciliation for Cloud pages (decision D4 safety net).
//
// The cloud-pages refresh lane stages a build-validated new page's content file but never
// registers it: the published slug is a human decision, so the PR lists the page under
// "New pages needing manual registration" and offers an `accept` reply that inserts the entry.
// If a reviewer merges such a PR without either, the content file is an orphan — the build
// ignores it, the page never publishes, and because the merge advanced the source pin the lane
// will not re-propose it.
//
// This script is the deterministic repair. It reads the snapshot the merge committed
// (`cloud-pages-adjudication.json`), and for every `new_page` item whose content file exists but
// whose page is not registered, it inserts the registration with the same byte-exact surgery the
// adjudication executor uses. It never touches `content/`, never renames a page, and never
// invents a slug: the file the merged PR carried is the file it registers.
//
// Modes:
//   - default (`--stage` absent): plan only; `manual.yaml` is untouched.
//   - `--stage`: write `manual.yaml` (temp + rename) when at least one registration was planned.
//
// Wiring errors (a missing group/manual, an unreadable snapshot, a malformed snapshot) exit
// non-zero. A page that cannot be registered (missing content, a conflicting existing entry)
// is reported and skipped; it never aborts the other pages.

const fs = require('node:fs')
const path = require('node:path')

const { parseArgs } = require('../rest-upstream/decide-batches')
const { parseGroupManual } = require('./shared-docs-manual-decide')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { loadTypeScript } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'load-typescript'))
const { readAdjudication } =
    require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'cloud-adjudication-state'))
const { insertCloudPageRegistration } =
    require(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'decision-appliers.js'))

const SAFE_CONTENT_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/
const MODE = 'cloud-pages'

function usage() {
    return 'Usage: node scripts/docs-workflow/shared-docs-cloud-pages-register.js --shared-docs <groupDir> --out <dir> [--stage]\n'
}

function fail(message) {
    throw new Error(message)
}

/** Where the file lives, relative to the checkout when it is inside it. */
function displayPath(target) {
    const relative = path.relative(process.cwd(), target)
    return relative === '' || relative.startsWith('..') ? target : relative.split(path.sep).join('/')
}

/** One `new_page` snapshot item, classified against the manual and the content directory. */
function classifyItem({ item, manual, groupDir, manualText }) {
    const page = typeof item.page === 'string' ? item.page : undefined
    const file = typeof item.target_file === 'string' ? item.target_file : undefined
    if (page === undefined || file === undefined) {
        return { id: item.id, action: 'skipped', reason: 'the snapshot item names no page or content file', manualText }
    }
    const base = { id: typeof item.id === 'string' ? item.id : undefined, page, content_file: file, channel: item.channel ?? 'next' }
    if (!SAFE_CONTENT_FILENAME.test(file)) {
        return { ...base, action: 'skipped', reason: `content file is not a bare safe .md filename: ${JSON.stringify(file)}`, manualText }
    }
    let stat
    try { stat = fs.lstatSync(path.join(groupDir, 'content', file)) }
    catch (error) {
        if (error.code !== 'ENOENT') throw error
        stat = undefined
    }
    if (stat === undefined || !stat.isFile() || stat.isSymbolicLink()) {
        return { ...base, action: 'skipped', reason: `content/${file} does not exist as a regular file, so there is nothing to register`, manualText }
    }
    const registered = manual.cloud_pages?.[page]
    if (registered !== undefined) {
        return registered.file === file
            ? { ...base, action: 'registered', reason: 'manual.yaml already registers this page and file' }
            : { ...base, action: 'skipped', reason: `manual.yaml already registers the page as ${JSON.stringify(registered.file)}` }
    }
    try {
        const inserted = insertCloudPageRegistration(manualText, { logical: page, file, channel: base.channel })
        return { ...base, action: 'planned', manualText: inserted.text }
    } catch (error) {
        return { ...base, action: 'failed', reason: error instanceof Error ? error.message : String(error) }
    }
}

/**
 * Plan (and, with `stage`, apply) the registrations the merged snapshot still needs.
 *
 * `groupDir` must be the group directory itself (`shared-docs/<group>`); the snapshot, the
 * manual and `content/` are all resolved under it. The manual is parsed once, then re-parsed
 * only for classification: the insertion is text surgery over the original bytes, exactly like
 * the adjudication executor, so an unrelated line never moves.
 */
function registerCloudPages({ groupDir, stage = false, outDir } = {}) {
    if (!groupDir || !outDir) fail(usage())
    const resolvedGroup = path.resolve(process.cwd(), groupDir)
    const groupName = path.basename(resolvedGroup)
    const manualPath = path.join(resolvedGroup, 'manual.yaml')
    if (!fs.existsSync(manualPath)) fail(`${displayPath(resolvedGroup)} is not a manual-layout group: manual.yaml is missing`)
    const manualText = fs.readFileSync(manualPath, 'utf8')
    let manual
    try {
        manual = parseGroupManual(manualText, resolvedGroup, [groupName])
    } catch (error) {
        fail(`manual.yaml does not parse: ${error.message}`)
    }
    const snapshot = readAdjudication({ groupDir: resolvedGroup, group: groupName, mode: MODE })
    const items = []
    let nextManualText = manualText
    if (snapshot.exists && Array.isArray(snapshot.snapshot?.items)) {
        for (const item of snapshot.snapshot.items) {
            if (!item || typeof item !== 'object' || item.new_page !== true) continue
            const classified = classifyItem({ item, manual, groupDir: resolvedGroup, manualText: nextManualText })
            nextManualText = classified.manualText ?? nextManualText
            const { manualText: _discard, ...entry } = classified
            items.push(entry)
        }
    }
    const counts = {
        items: items.length,
        planned: items.filter(entry => entry.action === 'planned').length,
        registered: items.filter(entry => entry.action === 'registered').length,
        skipped: items.filter(entry => entry.action === 'skipped').length,
        failed: items.filter(entry => entry.action === 'failed').length,
    }
    const changed = nextManualText !== manualText
    if (stage && changed) {
        const temp = `${manualPath}.register-${process.pid}`
        try {
            fs.writeFileSync(temp, nextManualText)
            fs.renameSync(temp, manualPath)
        } catch (error) {
            fs.rmSync(temp, { force: true })
            fail(`the manual could not be written: ${error.message}`)
        }
    }
    const report = {
        schema_version: 1,
        kind: 'shared-docs-cloud-pages-registration',
        group: groupName,
        stage,
        snapshot: {
            path: displayPath(snapshot.path),
            exists: snapshot.exists,
            items: snapshot.exists ? (snapshot.snapshot?.items?.length ?? 0) : 0,
        },
        manual: {
            path: displayPath(manualPath),
            changed,
            written: stage && changed,
        },
        counts,
        items,
    }
    const resolvedOut = path.resolve(outDir)
    fs.mkdirSync(resolvedOut, { recursive: true })
    const jsonPath = path.join(resolvedOut, 'cloud-pages-registration.json')
    fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`)
    const markdownPath = path.join(resolvedOut, 'cloud-pages-registration.md')
    fs.writeFileSync(markdownPath, `${renderRegistrationMarkdown(report)}\n`)
    console.log(`cloud page registration (${stage ? 'staged' : 'report only'}): ${counts.planned} planned / ${counts.registered} already registered / ${counts.skipped} skipped / ${counts.failed} failed; manual ${report.manual.changed ? (stage ? 'written' : 'would change') : 'unchanged'} -> ${displayPath(jsonPath)}`)
    return { report, jsonPath, markdownPath }
}

/** Deterministic, PR-body-ready rendering: no timestamps, document order. */
function renderRegistrationMarkdown(report) {
    const lines = [
        `## Cloud page registration reconciliation (${report.group})`,
        '',
        `- Mode: ${report.stage ? 'staged' : 'report only (manual.yaml untouched)'}`,
        `- Snapshot: \`${report.snapshot.path}\` (${report.snapshot.exists ? `${report.snapshot.items} item(s)` : 'absent'})`,
        `- Planned: ${report.counts.planned}; already registered: ${report.counts.registered}; skipped: ${report.counts.skipped}; failed: ${report.counts.failed}`,
        `- Manual: ${report.manual.changed ? (report.manual.written ? 'written' : 'would change') : 'unchanged'}`,
        '',
    ]
    if (report.items.length > 0) {
        lines.push('### Pages', '')
        for (const entry of report.items) {
            const identity = entry.page === undefined ? (entry.id ?? '(unknown item)') : `\`${entry.page}\` → \`content/${entry.content_file}\``
            lines.push(`- ${identity}: ${entry.action}${entry.reason ? ` (${entry.reason})` : ''}`)
        }
        lines.push('')
    }
    return lines.join('\n')
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    if (args.has('help')) {
        process.stdout.write(usage())
        return
    }
    const known = new Set(['shared-docs', 'out', 'stage'])
    for (const key of args.keys()) if (!known.has(key)) fail(`Unknown option: --${key}\n${usage()}`)
    registerCloudPages({
        groupDir: args.get('shared-docs'),
        outDir: args.get('out'),
        stage: args.has('stage'),
    })
}

if (require.main === module) {
    try {
        main()
    } catch (error) {
        console.error(error instanceof Error ? error.message : String(error))
        process.exitCode = 1
    }
}

module.exports = { registerCloudPages, renderRegistrationMarkdown }