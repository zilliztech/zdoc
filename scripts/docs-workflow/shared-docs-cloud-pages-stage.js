#!/usr/bin/env node
'use strict'

// Deterministic landing step of the cloud-pages lane (design 12 / CA-WP6). The drafting agent
// (`shared-docs-cloud-pages-propose.js`) is advisory: it produces `cloud-pages-proposals.json`
// plus a report, and never writes the group. This step is the only thing that turns a draft
// into a real byte change, and it re-derives every fact from the group's own configuration
// instead of trusting the document:
//
//   - `manual.yaml`'s `cloud_pages` map decides which content file backs a logical page. An
//     item whose `target_file` is not exactly that filename is rejected, never written.
//   - only `update_cloud_page` drafts are stageable. A cloud page's content file *is* the page,
//     so `target_file` + `proposed_content` are the body-carrying fields; every other kind is
//     the shared-page lane's shape and is reported untouched.
//   - a draft is written only when it is `confidence: high` and `validation.passed: true`, i.e.
//     a passing whole-group `shared-docs build` in the drafting stage actually included it. The
//     workflow runs the integrated build again after staging, so a staged byte change has two
//     independent green builds behind it.
//   - a new page (`new_page: true`) is written but never registered. Its content filename is
//     host-derived and its draft must clear the same confidence/validation bar as an update;
//     the bytes land in `content/` so the PR carries a reviewable page, while decision D4 keeps
//     the `cloud_pages` registration (the published slug) a human decision. A `manual.yaml`
//     edit here, or an accept reply to the adjudication executor, is what registers it.
//
// The lock is the pin each watcher was last reviewed at, so it may only advance together with a
// round of proposed-and-staged content for that watcher. Only watchers whose pages actually
// staged+installed in this run advance their `commit`; every other changed watcher keeps its
// reviewed pin and records the unattempted `{from,to,proposal_id,reason}` range under an inline
// `pending` block (D5), which the next propose run retries from `pending.from`. A watcher clears
// `pending` on success. `--stage` (or `--mode stage|apply`) plus at least one written page (an
// update or a new page) writes `cloud-source.lock.yaml` last; without `--stage` / in `report`
// mode, or with nothing written, the lock stays untouched. The plan is
// `planCloudSourceLockAfterStage({lock, heads, outcomes})` with no `verifiedAt`: a mechanical
// bump must not record a human review that did not happen.
//
// `--mode report|stage|apply` is the dispatch vocabulary: `report` stages nothing and writes no
// files (the per-item classification is still reported); `stage` writes content and the lock
// into the workspace without delivering; `apply` matches the historical `--stage` run used by
// the refresh workflow before it opens a PR. Omitting both keeps the legacy `--stage` switch.
//
// Wiring errors exit non-zero: a missing or unparseable proposals document / report / manual /
// cloud-source pair / lock, an unsafe `target_file`, a lock plan the core refuses, or a planned
// lock whose watcher set no longer matches the configuration. A run that stages nothing is a
// clean outcome (`staged: 0`, exit 0): the reports still land so the reviewer can see why.

const fs = require('node:fs')
const path = require('node:path')
const { parseArgs } = require('../rest-upstream/decide-batches')
const { parseGroupManual } = require('./shared-docs-manual-decide')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { loadTypeScript } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'load-typescript'))
const {
    CloudAdjudicationError,
    adjudication,
    resolvePrHead,
    writeAdjudicationSnapshot,
} = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'cloud-adjudication-state'))
const {
    effectiveCloudSourcePin,
    parseCloudSourceConfig,
    parseCloudSourceLock,
    planCloudSourceLockAfterStage,
    serializeCloudSourceLock,
    validateCloudSourceLockShape,
} = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'cloud-source.ts'))

const REPORT_JSON = 'cloud-pages-staging.json'
const REPORT_MARKDOWN = 'cloud-pages-staging.md'
const STAGE_MODES = ['report', 'stage', 'apply']
// The only kind whose body replaces a cloud page. `update_transform_fragment` belongs to the
// shared-page lane; a cloud page has no transform fragment to inject into.
const STAGEABLE_KIND = 'update_cloud_page'
// A content filename is a bare name under the group's `content/` directory. It becomes the
// published slug, so anything with a path separator or a leading dot is refused outright.
const SAFE_CONTENT_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/

function usage() {
    return 'Usage: node scripts/docs-workflow/shared-docs-cloud-pages-stage.js --proposals <cloud-pages-proposals.json> --report <cloud-pages-propose-report.json> --shared-docs <groupDir> --out <dir> [--pr-head <commit>] [--stage] [--mode report|stage|apply]'
}

function fail(message) {
    throw new Error(message)
}

/**
 * Resolve the write mode from `--mode` and the legacy `--stage` switch. `report` is the
 * read-only classification, `stage` and `apply` write content+lock (this deterministic script
 * has no delivery step; the workflow owns delivery in `apply`). Omitting both preserves the
 * historical default of not writing unless `--stage` was passed.
 */
function resolveStageMode(mode, stage) {
    if (mode === undefined || mode === null) return stage === true
    if (typeof mode !== 'string' || !STAGE_MODES.includes(mode)) {
        fail(`--mode must be one of ${STAGE_MODES.join(', ')}; got ${JSON.stringify(mode)}`)
    }
    const requestsStage = mode !== 'report'
    if (stage !== undefined && Boolean(stage) !== requestsStage) {
        fail(`--mode ${mode} conflicts with --stage ${stage}; pass only one of them`)
    }
    return requestsStage
}

const isPlainObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

function readJson(file, label) {
    let text
    try {
        text = fs.readFileSync(file, 'utf8')
    } catch (error) {
        fail(`cannot read ${label}: ${error.message}`)
    }
    try {
        return JSON.parse(text)
    } catch (error) {
        fail(`${label} is not valid JSON: ${error.message}`)
    }
}

/**
 * Resolve a content filename to a real file under `<groupDir>/content/`. Absolute paths,
 * traversal, nested paths, and symlinks are rejected: `manual.yaml` already validated the
 * declared name, but the document's value is only trusted after this check.
 */
function resolveContentTarget(groupDir, file) {
    if (typeof file !== 'string' || file.trim() === '') return { error: 'content file is absent' }
    if (file !== file.trim()) return { error: 'content file has leading or trailing whitespace' }
    if (path.isAbsolute(file)) return { error: `content file must be group-relative, not absolute: ${file}` }
    if (file.includes('\\') || file.includes('\0')) return { error: `content file must use forward slashes and no NUL byte: ${file}` }
    if (file.includes('/')) return { error: `content file must be a bare filename under content/: ${file}` }
    if (!SAFE_CONTENT_FILENAME.test(file)) return { error: `content file must be a safe .md filename: ${file}` }
    const contentRoot = path.resolve(groupDir, 'content')
    const resolved = path.resolve(contentRoot, file)
    if (path.dirname(resolved) !== contentRoot) return { error: `content file escapes content/: ${file}` }
    try {
        if (fs.lstatSync(resolved).isSymbolicLink()) return { error: `content file is a symbolic link: ${file}` }
    } catch (error) {
        if (error.code !== 'ENOENT') throw error
        // A declared-but-absent content file is legitimate: manual.yaml declares it, and the
        // staged draft is the content that first creates it.
    }
    return { file, path: resolved }
}

/** Repository-relative when the output can name one, absolute otherwise (a test fixture). */
function displayPath(target) {
    const relative = path.relative(process.cwd(), target)
    return relative === '' || relative.startsWith('..') ? target : relative.split(path.sep).join('/')
}

/**
 * Classify every proposal item exactly once. Nothing is dropped silently: a staged item lands
 * in `staged`, a build-validated new page lands in `new_pages` (its content file is written,
 * its `manual.yaml` registration is not), and every refused item lands in `not_staged` with the
 * rule that refused it. Document order is kept so the report is deterministic.
 */
function selectItems({ document, manual, groupDir }) {
    const staged = []
    const newPages = []
    const notStaged = []
    const seenPages = new Set()
    const seenFiles = new Set()
    const cloudPages = manual.cloud_pages ?? {}
    // Content files another declaration already owns. A new page may write the file it derives
    // for itself, but never a registered page's file or a transform fragment.
    const declaredContentFiles = new Set(Object.values(cloudPages).map(entry => entry.file))
    for (const rules of Object.values(manual.transforms ?? {})) {
        for (const rule of rules ?? []) {
            const file = rule?.content?.file
            if (typeof file === 'string' && file.trim() !== '') declaredContentFiles.add(file)
        }
    }
    const reject = (item, category, reason) => notStaged.push({
        id: typeof item?.id === 'string' ? item.id : undefined,
        page: typeof item?.page === 'string' ? item.page : undefined,
        kind: typeof item?.kind === 'string' ? item.kind : undefined,
        target_file: typeof item?.target_file === 'string' ? item.target_file : undefined,
        category,
        reason,
    })
    // A new page clears the same bar as an update: only a high-confidence, build-validated
    // draft may write its bytes. Registration stays a human decision (D4), so `manual.yaml`
    // is never touched; the PR carries the bytes and the registration note.
    const stageNewPage = (item) => {
        if (typeof item.page !== 'string' || item.page.trim() === '') { reject(item, 'new-page', 'a new page needs a logical page path'); return }
        if (typeof item.target_file !== 'string' || item.target_file.trim() === '') { reject(item, 'new-page', 'a new page needs a content filename'); return }
        if (item.confidence !== 'high') { reject(item, 'new-page', `confidence ${String(item.confidence)} is not high`); return }
        if (item.validation?.passed !== true) { reject(item, 'new-page', 'validation.passed is not true'); return }
        if (typeof item.id !== 'string' || item.id.trim() === '') { reject(item, 'new-page', 'a new page needs a proposal id'); return }
        if (typeof item.proposed_content !== 'string' || item.proposed_content.trim() === '') { reject(item, 'new-page', 'proposed_content is absent or empty'); return }
        const target = resolveContentTarget(groupDir, item.target_file)
        if (target.error) { reject(item, 'new-page', target.error); return }
        if (seenPages.has(item.page)) { reject(item, 'duplicate', `duplicate staged page ${item.page}`); return }
        if (seenFiles.has(target.file) || declaredContentFiles.has(target.file)) {
            reject(item, 'new-page', `content/${target.file} is already owned by another page or transform`)
            return
        }
        seenPages.add(item.page)
        seenFiles.add(target.file)
        newPages.push({
            id: item.id,
            page: item.page,
            file: target.file,
            path: displayPath(target.path),
            absolute_path: target.path,
            channel: typeof item.channel === 'string' ? item.channel : 'next',
            confidence: item.confidence,
            validation_passed: item.validation.passed,
            content: item.proposed_content,
        })
    }
    for (const item of document.items) {
        if (!isPlainObject(item)) { reject(item, 'invalid', 'item is not a JSON object'); continue }
        if (item.new_page === true) { stageNewPage(item); continue }
        if (item.kind !== STAGEABLE_KIND) {
            reject(item, 'kind', `kind ${String(item.kind)} is not stageable; only ${STAGEABLE_KIND} drafts replace a cloud page`)
            continue
        }
        const declared = typeof item.page === 'string' ? cloudPages[item.page] : undefined
        if (!declared) {
            // The propose stage derives `new_page` locally, so this only happens for a document
            // from a different run or a hand-edited one. Never invent a registration here.
            reject(item, 'unregistered-page', `page ${JSON.stringify(item.page)} is not registered in manual.yaml cloud_pages; a human must register it first`)
            continue
        }
        const expected = declared.file
        if (item.target_file !== expected) {
            reject(item, 'target-mismatch', `target_file ${JSON.stringify(item.target_file)} is not the content file manual.yaml declares for ${item.page} (${JSON.stringify(expected)})`)
            continue
        }
        if (item.confidence !== 'high') { reject(item, 'low-confidence', `confidence ${String(item.confidence)} is not high`); continue }
        if (item.validation?.passed !== true) { reject(item, 'validation-failed', 'validation.passed is not true'); continue }
        if (typeof item.proposed_content !== 'string' || item.proposed_content.trim() === '') {
            reject(item, 'empty-content', 'proposed_content is absent or empty')
            continue
        }
        const target = resolveContentTarget(groupDir, expected)
        if (target.error) { reject(item, 'unsafe-target', target.error); continue }
        if (seenPages.has(item.page)) { reject(item, 'duplicate', `duplicate staged page ${item.page}`); continue }
        if (seenFiles.has(target.file)) { reject(item, 'duplicate', `duplicate staged content file ${target.file}`); continue }
        seenPages.add(item.page)
        seenFiles.add(target.file)
        staged.push({
            id: item.id,
            page: item.page,
            file: target.file,
            path: displayPath(target.path),
            absolute_path: target.path,
            summary: typeof item.summary === 'string' ? item.summary : undefined,
            content: item.proposed_content,
        })
    }
    return { staged, newPages, notStaged }
}

/**
 * Write the staged bytes, byte-exact: `proposed_content` is written as UTF-8 with no appended
 * newline and no normalization, because the drafting gate proved exactly those bytes. A file
 * whose bytes already match is left untouched (a second run is a no-op). Any failure restores
 * every original before the run exits, so a page is never partially applied.
 */
function applyStaged({ staged }) {
    const originals = new Map()
    const written = new Set()
    const restore = () => {
        for (const [target, original] of originals) {
            try {
                if (original === null) fs.rmSync(target, { force: true })
                else fs.writeFileSync(target, original)
            } catch { /* best effort: the original error is the reported one */ }
        }
    }
    try {
        for (const entry of staged) {
            const target = entry.absolute_path
            const original = fs.existsSync(target) ? fs.readFileSync(target) : null
            originals.set(target, original)
            const next = Buffer.from(entry.content, 'utf8')
            if (original !== null && original.equals(next)) continue
            fs.mkdirSync(path.dirname(target), { recursive: true })
            const temp = `${target}.staging-${process.pid}`
            fs.writeFileSync(temp, next)
            fs.renameSync(temp, target)
            written.add(target)
        }
    } catch (error) {
        // A temp file survives when `renameSync` throws after `writeFileSync`, and the restore
        // loop below only rewrites the recorded originals, so remove the staging temps too.
        for (const target of originals.keys()) fs.rmSync(`${target}.staging-${process.pid}`, { force: true })
        restore()
        fail(`staging aborted and the written content files were restored: ${error.message}`)
    }
    return { written, restore }
}

function validateHeads(heads, label) {
    if (!Array.isArray(heads)) fail(`${label} has no heads[] array; it is not a cloud-pages propose report`)
    return heads.map((head, index) => {
        if (!isPlainObject(head)) fail(`${label} heads[${index}] is not an object`)
        if (typeof head.name !== 'string' || head.name === '') fail(`${label} heads[${index}].name is absent`)
        if (typeof head.head !== 'string' || head.head === '') fail(`${label} heads[${index}].head is absent`)
        return { name: head.name, head: head.head, from: typeof head.from === 'string' ? head.from : undefined }
    })
}

/** A page's owning watcher: the propose report's first declaration wins, then config order. */
function pageWatcherResolver({ config, proposeReport }) {
    const reported = new Map()
    for (const entry of Array.isArray(proposeReport?.pages) ? proposeReport.pages : []) {
        if (entry && typeof entry.page === 'string' && typeof entry.watcher === 'string') {
            reported.set(entry.page, entry.watcher)
        }
    }
    const configured = new Map()
    for (const watcher of config.watchers) {
        for (const page of watcher.cloud_pages) {
            if (!configured.has(page)) configured.set(page, watcher.name)
        }
    }
    return page => reported.get(page) ?? configured.get(page)
}

const safeProposalId = value => (typeof value === 'string'
    && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value) && value.length <= 160 ? value : undefined)

const boundedReason = value => {
    const text = String(value ?? '').replace(/[\r\n]+/g, ' ').trim()
    return (text || 'not staged').slice(0, 500)
}

/**
 * Per-watcher install outcomes for lock planning (D5). A watcher is installed only when at
 * least one of its pages is in this run's staged/new-page selection; every other watcher keeps
 * its pin and gets a deterministic pending reason and proposal id drawn from the not-staged
 * list, the propose report's page outcomes, or the proposals document.
 */
function buildWatcherOutcomes({ config, selection, document, proposeReport }) {
    const ownerOf = pageWatcherResolver({ config, proposeReport })
    const installed = new Set()
    for (const entry of [...selection.staged, ...selection.newPages]) {
        const watcher = ownerOf(entry.page)
        if (watcher !== undefined) installed.add(watcher)
    }
    const notStagedByWatcher = new Map()
    for (const entry of selection.notStaged) {
        const watcher = ownerOf(entry.page)
        if (watcher === undefined) continue
        const list = notStagedByWatcher.get(watcher) ?? []
        list.push(entry)
        notStagedByWatcher.set(watcher, list)
    }
    const reportPagesByWatcher = new Map()
    for (const entry of Array.isArray(proposeReport?.pages) ? proposeReport.pages : []) {
        if (!entry || typeof entry.page !== 'string') continue
        const watcher = entry.watcher ?? ownerOf(entry.page)
        if (typeof watcher !== 'string') continue
        const list = reportPagesByWatcher.get(watcher) ?? []
        list.push(entry)
        reportPagesByWatcher.set(watcher, list)
    }
    const proposalIdsByWatcher = new Map()
    for (const item of [...document.items].sort((left, right) => {
        const leftKey = `${typeof left?.page === 'string' ? left.page : ''}\u0000${typeof left?.id === 'string' ? left.id : ''}`
        const rightKey = `${typeof right?.page === 'string' ? right.page : ''}\u0000${typeof right?.id === 'string' ? right.id : ''}`
        return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0
    })) {
        const watcher = ownerOf(item?.page)
        if (watcher === undefined || proposalIdsByWatcher.has(watcher)) continue
        const id = safeProposalId(item?.id)
        if (id !== undefined) proposalIdsByWatcher.set(watcher, id)
    }
    const outcomes = new Map()
    for (const watcher of config.watchers) {
        if (installed.has(watcher.name)) {
            outcomes.set(watcher.name, { name: watcher.name, installed: true })
            continue
        }
        const outcome = { name: watcher.name, installed: false }
        const notStaged = [...(notStagedByWatcher.get(watcher.name) ?? [])].sort((left, right) => {
            const leftKey = `${left.page ?? ''}\u0000${left.id ?? ''}`
            const rightKey = `${right.page ?? ''}\u0000${right.id ?? ''}`
            return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0
        })
        if (notStaged.length > 0) {
            const first = notStaged[0]
            const target = first.page ?? first.id ?? 'unknown item'
            const more = notStaged.length > 1 ? ` (+${notStaged.length - 1} more)` : ''
            outcome.reason = boundedReason(`not staged (${first.category ?? 'rejected'}): ${target}${more}`)
            const proposalId = safeProposalId(first.id) ?? proposalIdsByWatcher.get(watcher.name)
            if (proposalId !== undefined) outcome.proposal_id = proposalId
        } else {
            const pages = [...(reportPagesByWatcher.get(watcher.name) ?? [])].sort((left, right) => {
                if (left.page !== right.page) return left.page < right.page ? -1 : 1
                return 0
            })
            const quarantined = pages.find(entry => entry.gate?.status === 'quarantined')
            const rejected = pages.find(entry => entry.rejected === true || entry.gate?.status === 'rejected')
            const degraded = pages.find(entry => entry.gate?.status === 'degraded')
            const pending = pages.find(entry => !['validated', 'advisory', 'up_to_date', 'not_applicable']
                .includes(entry.gate?.status))
            if (quarantined) outcome.reason = boundedReason(`quarantined: ${quarantined.page}`)
            else if (rejected) outcome.reason = boundedReason(`rejected: ${rejected.page}`)
            else if (degraded) outcome.reason = boundedReason(`degraded: ${degraded.page}`)
            else if (pending) outcome.reason = boundedReason(`not staged (${pending.gate?.status ?? 'not_proposed'}): ${pending.page}`)
            else outcome.reason = boundedReason('no cloud page staged for watcher')
            const proposalId = proposalIdsByWatcher.get(watcher.name)
            if (proposalId !== undefined) outcome.proposal_id = proposalId
        }
        outcomes.set(watcher.name, outcome)
    }
    return outcomes
}

/** The first CA-WP9 attribution string for a page, if the propose report carries one. */
function matchedByForPage(proposeReport, page) {
    const entry = Array.isArray(proposeReport?.pages)
        ? proposeReport.pages.find(candidate => candidate && candidate.page === page)
        : undefined
    const attribution = entry?.attribution
    if (!attribution) return undefined
    if (Array.isArray(attribution.matched_by) && attribution.matched_by.length > 0) return attribution.matched_by[0]
    if (Array.isArray(attribution.discovered) && attribution.discovered.length > 0) return `discovered: ${attribution.discovered[0]}`
    if (Array.isArray(attribution.path_only) && attribution.path_only.length > 0) return 'path-only'
    return undefined
}

/**
 * Candidates the lane could not propose at all (global review gap 7): `unit_too_large`,
 * `no_body`, `filename_unusable`, a failed check, and the like. The propose report's per-page
 * `gate.status` and per-unit `status` are the only record; without this section the page is
 * invisible in the PR body while its sibling pages advance the pin.
 */
function collectNotProposed(proposeReport, adjudicatedPages) {
    const entries = []
    const unitStatus = new Map()
    for (const unit of Array.isArray(proposeReport?.units) ? proposeReport.units : []) {
        if (unit && typeof unit.page === 'string' && typeof unit.status === 'string') unitStatus.set(unit.page, unit)
    }
    for (const page of Array.isArray(proposeReport?.pages) ? proposeReport.pages : []) {
        if (!page || typeof page.page !== 'string') continue
        if (adjudicatedPages.has(page.page)) continue
        const gate = page.gate ?? {}
        const unit = unitStatus.get(page.page)
        // `up_to_date` is not a page-level failure: the whole run had no diff.
        if (gate.status === 'validated' || gate.status === 'advisory' || gate.status === 'up_to_date' || gate.status === 'not_applicable') continue
        const status = unit?.status ?? gate.reason ?? gate.status ?? 'not_proposed'
        const reason = typeof unit?.reason === 'string'
            ? unit.reason
            : Array.isArray(gate.diagnostics) && gate.diagnostics.length > 0 ? gate.diagnostics[0] : undefined
        entries.push({
            page: page.page,
            ...(typeof page.content_file === 'string' ? { target_file: page.content_file } : {}),
            status: String(status),
            ...(reason ? { reason } : {}),
        })
    }
    return entries.sort((left, right) => (left.page < right.page ? -1 : left.page > right.page ? 1 : 0))
}

/**
 * The adjudication snapshot for this staging run (CA-WP7).
 *
 * Every staged page and every build-validated new page is an item; every advisory kind is an
 * advisory entry. A new page carries its body in both modes (the lane never writes it, so the
 * snapshot is the only durable copy — global review gap 2). The channel is the descriptive one
 * for a registered page and `next` for a new page (D6). Existing decisions are preserved by the
 * writer, so a rejection survives every later run.
 */
function writeAdjudication({ groupDir, gitRoot, groupName, document, selection, manual, proposeReport, originals, prHead, buildCount, staged }) {
    const cloudPages = manual?.cloud_pages ?? {}
    // Per-page source range: the owning watcher's pin and head. A deferral records these so the
    // next run can re-read exactly the range it deferred (global review gap 1). A watcher that
    // resolved several heads (`multiple`) has no single range to record and omits them.
    const pinsForPage = page => {
        const outcome = Array.isArray(proposeReport?.pages) ? proposeReport.pages.find(entry => entry?.page === page) : undefined
        const head = Array.isArray(proposeReport?.heads) && typeof outcome?.watcher === 'string'
            ? proposeReport.heads.find(entry => entry?.name === outcome.watcher)
            : undefined
        const pins = {}
        if (typeof head?.from === 'string' && /^[a-f0-9]{40}$/.test(head.from)) pins.base_pin = head.from
        if (typeof head?.head === 'string' && /^[a-f0-9]{40}$/.test(head.head)) pins.head_pin = head.head
        return pins
    }
    const items = []
    const bodies = new Map()
    for (const entry of selection.staged) {
        items.push({
            id: entry.id,
            page: entry.page,
            kind: 'update_cloud_page',
            target_file: entry.file,
            channel: cloudPages[entry.page]?.channel ?? 'both',
            new_page: false,
            matched_by: matchedByForPage(proposeReport, entry.page),
            summary: entry.summary ?? 'Refresh a Cloud-only page.',
            evidence: [],
            gate: `build-proven (${buildCount} build(s))`,
            preservation: adjudication.computePreservationDelta(originals.get(entry.file) ?? '', entry.content, {
                page: entry.page,
                file: entry.file,
            }),
            ...pinsForPage(entry.page),
        })
        bodies.set(entry.id, entry.content)
    }
    // Only a new page this run actually wrote may be adjudicated: a rejected new page would
    // otherwise appear as a proposal whose bytes are absent from the branch.
    const newPageItems = new Map(document.items
        .filter(item => isPlainObject(item) && item.new_page === true && typeof item.id === 'string')
        .map(item => [item.id, item]))
    for (const entry of selection.newPages) {
        const item = newPageItems.get(entry.id)
        if (item === undefined) continue
        items.push({
            id: item.id,
            page: item.page,
            kind: item.kind,
            target_file: item.target_file,
            channel: item.channel ?? 'next',
            new_page: true,
            matched_by: matchedByForPage(proposeReport, item.page),
            summary: item.summary ?? 'New Cloud-only page.',
            evidence: Array.isArray(item.evidence) ? item.evidence : [],
            gate: 'build-proven in the sandbox; content staged, manual.yaml registration pending',
            ...(isPlainObject(item.metadata_draft) ? { metadata_draft: item.metadata_draft } : {}),
            ...(isPlainObject(item.placement) ? { placement: item.placement } : {}),
            ...pinsForPage(item.page),
        })
        bodies.set(item.id, item.proposed_content)
    }
    const advisory = []
    for (const item of document.items) {
        if (!isPlainObject(item)) continue
        if (item.validation?.passed !== true) continue
        if (adjudication.isBodyItem({ kind: item.kind, target_file: item.target_file })) continue
        if (typeof item.id !== 'string' || typeof item.page !== 'string' || typeof item.kind !== 'string') continue
        advisory.push({
            id: item.id,
            page: item.page,
            kind: item.kind,
            summary: typeof item.summary === 'string' ? item.summary : item.kind,
            matched_by: matchedByForPage(proposeReport, item.page),
            // D2: carry the validated marker request of a `propose_upstream_marker` advisory into
            // the snapshot so a human-approved canonical decision is deliverable; the parser
            // re-validates the shape fail-closed.
            ...(item.kind === 'propose_upstream_marker' && item.upstream_marker_request !== undefined
                ? { upstream_marker_request: item.upstream_marker_request }
                : {}),
        })
    }
    const adjudicatedPages = new Set(items.map(item => item.page))
    const written = writeAdjudicationSnapshot({
        groupDir,
        group: groupName,
        mode: 'cloud-pages',
        build: decisions => adjudication.buildAdjudicationSnapshot({
            group: groupName,
            mode: 'cloud-pages',
            // Derived from the resolved stage flag at the single call site (which is itself
            // guarded by it so report mode never reaches this writer), never asserted: a
            // snapshot can only describe bytes that were actually written.
            staged,
            prHead,
            ...(typeof document.base_pin === 'string' ? { basePin: document.base_pin } : {}),
            ...(typeof document.head_pin === 'string' ? { headPin: document.head_pin } : {}),
            items,
            advisory,
            bodies,
            decisions,
            notProposed: collectNotProposed(proposeReport, adjudicatedPages),
        }),
    })
    const relative = path.relative(gitRoot, written.path).split(path.sep).join('/')
    return { ...written, path: relative }
}

/** Deterministic, PR-body-ready rendering: no timestamps, stable section and item order. */
function renderStagingMarkdown(report) {
    const lines = [
        `## Cloud page staging (${report.group})`,
        '',
        `- Mode: ${report.stage ? 'staged' : 'report only (no file written)'}`,
        `- Proposals: \`${path.basename(report.proposals)}\``,
        `- Items: ${report.counts.items}; staged: ${report.counts.staged}; not staged: ${report.counts.not_staged}; new pages: ${report.counts.new_pages}`,
        `- Source pin: ${report.lock.advanced ? `updated (${report.lock.watchers.filter(entry => entry.changed).map(entry => `${entry.name} ${String(entry.pin).slice(0, 12)}`).join(', ') || 'lock revised'})` : report.lock.reason}`,
        '',
    ]
    if ((report.lock.pending ?? []).length > 0) {
        lines.push('### Pending pin ranges', '')
        for (const entry of report.lock.pending) {
            lines.push(`- \`${entry.name}\`: pin stays at \`${String(entry.from).slice(0, 12)}\`; retries \`${String(entry.from).slice(0, 12)}..${String(entry.to).slice(0, 12)}\`${entry.proposal_id ? ` (proposal \`${entry.proposal_id}\`)` : ''}${entry.reason ? ` — ${entry.reason}` : ''}`)
        }
        lines.push('')
    }
    if (report.staged.length > 0) {
        lines.push(report.stage ? '### Staged pages' : '### Pages that would be staged', '')
        for (const entry of report.staged) {
            const already = entry.already_matching ? ' (already matches the staged content)' : ''
            lines.push(`- \`${entry.file}\` for page \`${entry.page}\` (proposal \`${entry.id}\`)${already}`)
        }
        lines.push('')
    }
    if (report.not_staged.length > 0) {
        lines.push('### Not staged', '')
        for (const entry of report.not_staged) {
            const identity = entry.id ?? entry.page ?? '(unknown item)'
            const target = entry.target_file ? ` → \`${entry.target_file}\`` : ''
            lines.push(`- \`${identity}\`${target}: ${entry.reason}`)
        }
        lines.push('')
    }
    if (report.new_pages.length > 0) {
        lines.push('### New pages needing manual registration', '')
        lines.push('These drafts were build-proven in the sandbox and their content files are in this branch. This lane never writes `manual.yaml`; a human registers each page (the filename decides its published URL) before the draft can publish.', '')
        for (const entry of report.new_pages) {
            const proof = entry.validation_passed ? 'build-validated' : 'not build-validated'
            lines.push(`- \`${entry.page}\` → \`content/${entry.content_file}\`, \`channel: ${entry.channel}\` (${proof}; proposal \`${entry.id}\`)`)
        }
        lines.push('')
    }
    if (!report.stage) {
        lines.push('No file was written. Re-run with `--stage` once the proposals have been reviewed.', '')
    } else if (report.counts.written === 0) {
        lines.push('Nothing was staged, so the source pin stays behind and the next run retries the same range.', '')
    } else if (!report.lock.advanced) {
        lines.push('The source pin was already at the reported head; no lock change was needed.', '')
    } else {
        lines.push('Only watchers whose pages were staged advance their pin; every failed or un-staged watcher keeps its pin and records a pending range for the next run.', '')
    }
    return lines.join('\n')
}

async function stageCloudPages({
    proposalsPath,
    reportPath,
    sharedDocsPath = 'shared-docs',
    outDir,
    stage = undefined,
    mode = undefined,
    prHead = undefined,
} = {}) {
    if (!proposalsPath || !reportPath || !sharedDocsPath || !outDir) fail(usage())
    const effectiveStage = resolveStageMode(mode, stage)
    const groupDir = path.resolve(process.cwd(), sharedDocsPath)
    if (!fs.existsSync(path.join(groupDir, 'manual.yaml'))) fail(`${sharedDocsPath} is not a manual-layout group: manual.yaml is missing`)
    if (!fs.existsSync(path.join(groupDir, 'cloud-source.yaml'))) fail(`${sharedDocsPath} has no cloud-source.yaml; it is not a layer-2 cloud-pages group`)
    const groupName = path.basename(groupDir)

    const document = readJson(proposalsPath, '--proposals')
    if (!isPlainObject(document) || !Array.isArray(document.items)) fail('--proposals must be a cloud-proposals document with an items array')
    if (document.group !== undefined && document.group !== groupName) {
        fail(`--proposals was produced for group ${JSON.stringify(document.group)}, not ${JSON.stringify(groupName)}`)
    }
    const proposeReport = readJson(reportPath, '--report')
    if (!isPlainObject(proposeReport)) fail('--report must be a cloud-pages propose report object')
    const heads = validateHeads(proposeReport.heads, '--report')

    let manual
    try {
        manual = parseGroupManual(fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8'), groupDir, [groupName])
    } catch (error) {
        fail(`manual.yaml does not parse: ${error.message}`)
    }

    let config
    try {
        const parsed = parseCloudSourceConfig(fs.readFileSync(path.join(groupDir, 'cloud-source.yaml'), 'utf8'), { file: `${groupName}/cloud-source.yaml` })
        if ('errors' in parsed) fail(parsed.errors.map(error => `${error.code}: ${error.message}`).join('; '))
        config = parsed.config
    } catch (error) {
        fail(`cloud-source.yaml does not parse: ${error.message}`)
    }

    const lockPath = path.join(groupDir, 'cloud-source.lock.yaml')
    let lockText
    try {
        lockText = fs.readFileSync(lockPath, 'utf8')
    } catch (error) {
        fail(`cloud-source.lock.yaml is missing: ${error.message}`)
    }
    const parsedLock = parseCloudSourceLock(lockText, { file: `${groupName}/cloud-source.lock.yaml` })
    if ('errors' in parsedLock) fail(parsedLock.errors.map(error => `${error.code}: ${error.message}`).join('; '))
    const shapeBefore = validateCloudSourceLockShape(config, parsedLock.lock, { file: `${groupName}/cloud-source.lock.yaml` })
    if (shapeBefore.length > 0) fail(shapeBefore.map(error => `${error.code}: ${error.message}`).join('; '))

    const selection = selectItems({ document, manual, groupDir })
    // Per-watcher install outcomes decide the lock plan: only watchers with a staged/new page
    // advance; the rest keep their pin and record a pending retry range (D5).
    const installOutcomes = buildWatcherOutcomes({ config, selection, document, proposeReport })

    // `planCloudSourceLockAfterStage` plans a complete lock: every pinned watcher needs a head
    // and an install outcome, and a partial list is refused as CLOUD_SOURCE_LOCK_INCOMPLETE
    // rather than silently keeping the rest. The report names only the watchers the adapter
    // diffed, so synthesize a head at the current effective pin (or the pending head) for each
    // watcher it does not name. That keeps an un-diffed watcher's existing pending block intact
    // and keeps a head naming an undeclared watcher visible to the planner and shape check.
    const headed = new Set(heads.map(head => head.name))
    const plannedHeads = [
        ...heads,
        ...Object.keys(parsedLock.lock.watchers).sort()
            .filter(name => !headed.has(name))
            .map(name => {
                const current = parsedLock.lock.watchers[name]
                const effectiveFrom = effectiveCloudSourcePin(current)
                return { name, head: current.pending?.to ?? effectiveFrom, from: effectiveFrom }
            }),
    ]
    const planned = planCloudSourceLockAfterStage({
        lock: parsedLock.lock,
        heads: plannedHeads,
        outcomes: [...installOutcomes.values()],
    })
    if ('errors' in planned) fail(planned.errors.map(error => `${error.code}: ${error.message}`).join('; '))
    const shapeAfter = validateCloudSourceLockShape(config, planned.lock, { file: `${groupName}/cloud-source.lock.yaml` })
    if (shapeAfter.length > 0) fail(shapeAfter.map(error => `${error.code}: ${error.message}`).join('; '))
    const nextLockText = serializeCloudSourceLock(planned.lock)
    const wouldAdvance = nextLockText !== lockText

    // The preservation signal needs the bytes each staged page had before this run; read them
    // before the write replaces them.
    const originals = new Map()
    for (const entry of selection.staged) {
        try {
            originals.set(entry.file, fs.readFileSync(entry.absolute_path, 'utf8'))
        } catch (error) {
            if (error.code !== 'ENOENT') throw error
            originals.set(entry.file, '')
        }
    }
    const applied = effectiveStage ? applyStaged({ staged: [...selection.staged, ...selection.newPages] }) : { written: new Set() }

    // The adjudication snapshot ships in the same commit set as the written files and the lock.
    // A report-only run, or a run that wrote nothing (no commit would carry it), writes nothing.
    // A new page counts as written: its content file is in the branch even though its
    // `manual.yaml` registration is not.
    let adjudicationResult
    if (effectiveStage && selection.staged.length + selection.newPages.length > 0) {
        try {
            adjudicationResult = writeAdjudication({
                groupDir,
                gitRoot: process.cwd(),
                groupName,
                document,
                selection,
                manual,
                proposeReport,
                originals,
                prHead: prHead ?? resolvePrHead(groupDir),
                buildCount: Array.isArray(proposeReport.gate?.builds) ? proposeReport.gate.builds.length : 0,
                staged: effectiveStage,
            })
        } catch (error) {
            applied.restore?.()
            if (error instanceof CloudAdjudicationError) fail(error.message)
            throw error
        }
    }

    // A lock may only change together with content a human will review in this PR (lock last,
    // after content install). A new page's content file counts as content (only its
    // registration is still missing). Only watchers whose pages were installed advance their
    // commit; the rest keep their pin with a pending range in the same atomic lock write.
    let lockAdvanced = false
    let lockReason
    const writtenPages = selection.staged.length + selection.newPages.length
    if (!effectiveStage) {
        lockReason = wouldAdvance ? 'report only; the pin stays behind' : 'already at the reported head'
    } else if (writtenPages === 0) {
        lockReason = 'no cloud page was staged, so the pin stays behind'
    } else if (!wouldAdvance) {
        lockReason = 'already at the reported head'
    } else {
        const temp = `${lockPath}.staging-${process.pid}`
        try {
            fs.writeFileSync(temp, nextLockText)
            fs.renameSync(temp, lockPath)
        } catch (error) {
            fs.rmSync(temp, { force: true })
            applied.restore()
            fail(`the lock could not be written and the staged content files were restored: ${error.message}`)
        }
        lockAdvanced = true
        lockReason = 'advanced'
    }
    const plannedPending = Object.keys(planned.lock.watchers).sort()
        .filter(name => planned.lock.watchers[name].pending !== undefined)
        .map(name => ({
            name,
            pin: planned.lock.watchers[name].commit,
            ...planned.lock.watchers[name].pending,
        }))

    // Report the planned heads (including the synthesized current-pin heads) so `changed` is a
    // statement about the plan the run actually made.
    const headsByName = new Map(plannedHeads.map(head => [head.name, head]))
    const report = {
        schema_version: 1,
        kind: 'shared-docs-cloud-pages-staging',
        stage: effectiveStage,
        mode,
        group: groupName,
        proposals: proposalsPath,
        report: reportPath,
        head_pin: typeof proposeReport.head_pin === 'string' ? proposeReport.head_pin : undefined,
        heads,
        counts: {
            items: document.items.length,
            staged: selection.staged.length,
            not_staged: selection.notStaged.length,
            new_pages: selection.newPages.length,
            written: writtenPages,
        },
        staged: selection.staged.map(entry => ({
            id: entry.id,
            page: entry.page,
            file: entry.file,
            path: entry.path,
            summary: entry.summary,
            already_matching: effectiveStage && !applied.written.has(entry.absolute_path),
        })),
        not_staged: selection.notStaged,
        new_pages: selection.newPages.map(entry => ({
            id: entry.id,
            page: entry.page,
            content_file: entry.file,
            path: entry.path,
            channel: entry.channel,
            confidence: entry.confidence,
            validation_passed: entry.validation_passed,
            already_matching: effectiveStage && !applied.written.has(entry.absolute_path),
        })),
        lock: {
            advanced: lockAdvanced,
            would_advance: wouldAdvance,
            reason: lockReason,
            path: displayPath(lockPath),
            pending: plannedPending,
            watchers: Object.keys(planned.lock.watchers).sort().map(name => ({
                name,
                pin: planned.lock.watchers[name].commit,
                previous_pin: parsedLock.lock.watchers[name].commit,
                installed: installOutcomes.get(name)?.installed === true,
                from: headsByName.get(name)?.from,
                head: headsByName.get(name)?.head,
                changed: parsedLock.lock.watchers[name].commit !== planned.lock.watchers[name].commit,
                pending: planned.lock.watchers[name].pending,
            })),
        },
        written: [...applied.written].map(displayPath).sort(),
        adjudication: adjudicationResult === undefined ? undefined : {
            path: adjudicationResult.path,
            written: adjudicationResult.written,
            proposals_sha256: adjudicationResult.snapshot.proposals_sha256,
            pr_head: adjudicationResult.snapshot.pr_head,
            items: adjudicationResult.snapshot.items.length,
            advisory: adjudicationResult.snapshot.advisory.length,
            not_proposed: adjudicationResult.snapshot.not_proposed.length,
        },
    }
    const resolvedOut = path.resolve(outDir)
    fs.mkdirSync(resolvedOut, { recursive: true })
    const jsonPath = path.join(resolvedOut, REPORT_JSON)
    const markdownPath = path.join(resolvedOut, REPORT_MARKDOWN)
    fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`)
    fs.writeFileSync(markdownPath, `${renderStagingMarkdown(report)}\n`)
    // Rendered from the snapshot itself; the workflow places it before any truncatable appendix.
    if (adjudicationResult !== undefined) {
        fs.writeFileSync(path.join(resolvedOut, 'adjudication-template.md'),
            adjudication.renderAdjudicationTemplate(adjudicationResult.snapshot))
    }
    console.log(`cloud page staging (${effectiveStage ? 'staged' : 'report only'}): ${report.counts.staged} staged / ${report.counts.not_staged} not staged / ${report.counts.new_pages} new page(s) from ${report.counts.items} item(s); lock ${lockAdvanced ? 'updated' : 'unchanged'}${plannedPending.length ? `, ${plannedPending.length} pending` : ''} -> ${jsonPath}`)
    return { report, jsonPath, markdownPath, adjudicationPath: adjudicationResult?.path, adjudicationSnapshot: adjudicationResult?.snapshot }
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    if (args.has('help')) {
        process.stdout.write(`${usage()}\n`)
        return
    }
    const known = new Set(['proposals', 'report', 'shared-docs', 'out', 'stage', 'mode', 'pr-head', 'help'])
    for (const key of args.keys()) if (!known.has(key)) fail(`${usage()}\nunknown option: --${key}`)
    const legacyStage = args.has('stage') ? args.get('stage') !== 'false' : undefined
    await stageCloudPages({
        proposalsPath: args.get('proposals'),
        reportPath: args.get('report'),
        sharedDocsPath: args.get('shared-docs') ?? 'shared-docs',
        outDir: args.get('out'),
        stage: legacyStage,
        mode: args.get('mode') ?? undefined,
        prHead: args.get('pr-head') ?? undefined,
    })
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {
    stageCloudPages,
    selectItems,
    resolveContentTarget,
    applyStaged,
    writeAdjudication,
    collectNotProposed,
    matchedByForPage,
    renderStagingMarkdown,
    validateHeads,
    buildWatcherOutcomes,
    resolveStageMode,
    STAGEABLE_KIND,
    STAGE_MODES,
}