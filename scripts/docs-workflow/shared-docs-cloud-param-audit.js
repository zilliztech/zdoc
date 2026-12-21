#!/usr/bin/env node
'use strict'

// Read-only coverage audit for the cloud-parameter lexicon (design 12 / CA-WP9, step 9a).
//
// The layer-2 lane only knows a page is cloud-only when `manual.yaml` lists it in
// `cloud_pages`, and it only knows which source a page describes when `cloud-source.yaml`
// binds it. Both are human decisions (D4), so the lane can be structurally blind without
// anyone noticing: `Client/session.md` is published, describes the cloud-only
// `MilvusClient.session(clusterId)` method, and is not a cloud page at all.
//
// This script is the inventory that makes that visible, and nothing more. It runs the shared
// lexicon over every manual page's local prose (including pages that are not cloud pages),
// checks every declared semantic anchor against the pinned SDK tree, and prints four tables:
//
//   - 该绑未绑 (should-bind-not-bound): a registered cloud page no watcher binds, or a page
//     whose prose uses a semantic class its binding does not declare;
//   - 死锚点 (dead anchors): a declared anchor that is not in the pinned tree, or that appears
//     in no page of its own binding group;
//   - 无锚页 (anchorless pages): a registered cloud page whose binding declares no `symbols`;
//   - 云页候选 (cloud-page candidates): a manual page that is *not* a cloud page but whose
//     prose uses cloud semantics.
//
// The candidate table is split by what a human can actually do (D4 review, CA-WP10):
//
//   - upstream_page: the page exists in a pinned upstream tree, so registering it in
//     `manual.yaml`'s `cloud_pages` is refused by the build (`CONFIG_SLUG_DUPLICATE`: upstream
//     pages claim the page ID, publish path and basename first, excluded pages included). The
//     actionable paths are a `manual.yaml` transform or an upstream edit;
//   - cloud_only_page: the page is absent from *both* pinned upstream trees, so a `cloud_pages`
//     registration with a content file is the correct next step;
//   - unknown: `--upstream-repo` was not given (or a pin is unreadable), so the audit refuses to
//     recommend either path. Absence is only reported when it is proven at both pins.
//
// It also writes `cloud-param-lexicon-proposals.json`: identifiers found in the pinned source
// that the lexicon does not classify but that score as cloud-tending. That file is a proposal
// queue for a human; nothing here writes YAML, `manual.yaml`, or content (the run re-hashes
// what it read and fails if anything changed under it).
//
// Usage:
//   node scripts/docs-workflow/shared-docs-cloud-param-audit.js \
//     --group node --source-repo <sdk-checkout> [--upstream-repo <docs-checkout>] \
//     [--shared-docs shared-docs] [--out <dir>] [--json]
//
//   Prose-only emancipation (`--prose-only`): a manual-layout group without cloud-source.yaml
//   is still audited for the 云页候选 table, over manual metadata, cloud content files and the
//   upstream page bodies at `lock.yaml`'s pins. Everything that needs a declared surface
//   (bindings, the anchor tables, the pinned-source T1 scan) degrades to absent with a stated
//   reason in `report.degraded`, so an emancipated "no findings" is never an all-clear.
//
// `--source-repo` is required and has no fallback. The whole point is a pinned SDK tree: with
// no checkout there is no anchor evidence, and a "no findings" report from a missing checkout
// would be a false all-clear. `--upstream-repo` is optional: it is the docs checkout that holds
// `manual.yaml`'s `source.dir` tree at the `lock.yaml` pins, and it is what turns the candidate
// table from "possible registration" into a proven upstream/cloud-only split.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const crypto = require('node:crypto')
const { execFileSync } = require('node:child_process')
const { parseGroupManual } = require('./shared-docs-manual-decide')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { loadTypeScript } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'load-typescript'))
const {
    parseCloudSourceConfig,
    parseCloudSourceLock,
    planCloudSourceAnchorProbes,
    resolveCloudSourceWatches,
    validateCloudSourceAnchorKeys,
    validateCloudSourceLockShape,
} = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'cloud-source.ts'))
const {
    loadCloudParamLexicon, scanCloudParamText, classifyIdentifier, normalizeIdentifier, scoreCloudTendency, semanticAnchorKey,
} = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'cloud-param-lexicon.ts'))
const { probeCloudSourceAnchor, summarizeCloudSourceOpenApi } =
    loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'adapters', 'cloud-source-diff.ts'))
const { globMatches } = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'path-glob.ts'))
const { codeOnlyLines, isCodeShapedIdentifier } =
    loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'code-tokens.ts'))
const { parseLock } =
    loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'lock.ts'))
const {
    classifyCloudSourcePath,
    normalizeCloudCapabilities,
    sourceScanContent,
} = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'shared-docs', 'core', 'cloud-capabilities.ts'))
const { parseLaneConfig } = require(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'lane-config.js'))

const LEXICON_FILE = 'packages/docs-tooling/src/shared-docs/core/cloud-param-lexicon.yaml'
// A whole-tree T1 scan is bounded: the audit must finish on a laptop, and a truncated scan is
// reported (`scan.truncated`) rather than silently narrowing what "no proposals" means.
const MAX_SCAN_FILES = 400
const MAX_SCAN_FILE_BYTES = 512 * 1024
const MAX_SCAN_TOTAL_BYTES = 8 * 1024 * 1024
const MAX_LOCATIONS_PER_IDENTIFIER = 3
/** Lines either side that count as "same hunk" for T1 co-occurrence. */
const COOCCURRENCE_WINDOW = 3
const MAX_PROPOSALS = 200

const CLI_FLAGS = new Set(['group', 'source-repo', 'upstream-repo', 'shared-docs', 'out', 'json', 'help', 'prose-only'])

function usage() {
    return 'Usage: node scripts/docs-workflow/shared-docs-cloud-param-audit.js --group <name> --source-repo <sdk-checkout> [--upstream-repo <docs-checkout>] [--shared-docs <dir>] [--out <dir>] [--json]\n' +
        '  --group          shared-docs group to audit (shared-docs/<group>/manual.yaml).\n' +
        '  --source-repo    the SDK checkout that contains the commits cloud-source.lock.yaml pins.\n' +
        '                   Required: without a pinned tree the anchor evidence is unknowable.\n' +
        '  --upstream-repo  the docs checkout that holds manual.yaml\'s source.dir at the lock.yaml\n' +
        '                   pins. Required to classify a cloud-page candidate as an upstream page\n' +
        '                   (transform/upstream edit) or a cloud-only page (registration).\n' +        '  --prose-only     audit a manual-layout group that has no cloud-source.yaml: candidate\n' +
        '                   enumeration over metadata + cloud content + upstream page bodies; anchor\n' +
        '                   tables and the pinned-source scan degrade to absent (report.degraded).\n' +
        '  --shared-docs    shared-docs root; defaults to <repository>/shared-docs.\n' +
        '  --out            artifact directory; defaults to a fresh directory under the OS temp root.\n' +
        '  --json           print the machine-readable report on stdout instead of the tables.\n' +
        '\n' +
        'The audit is read-only: it writes only into --out and never edits cloud-source.yaml,\n' +
        'cloud-source.lock.yaml, manual.yaml, content/ or the lexicon.\n'
}

function fail(message) {
    const error = new Error(message)
    error.userFacing = true
    throw error
}

/** A minimal `--flag value` / `--flag` parser: the lane scripts share this shape. */
function parseArguments(argv) {
    const options = {}
    for (let index = 0; index < argv.length; index++) {
        const argument = argv[index]
        if (!argument.startsWith('--')) fail(`${usage()}\nUnexpected argument: ${argument}`)
        const name = argument.slice(2)
        if (!CLI_FLAGS.has(name)) fail(`${usage()}\nUnknown option: --${name}`)
        if (name === 'json' || name === 'help' || name === 'prose-only') {
            options[name] = true
            continue
        }
        const value = argv[index + 1]
        if (value === undefined || value.startsWith('--')) fail(`${usage()}\n--${name} needs a value`)
        options[name] = value
        index++
    }
    return options
}

const readText = (file, { optional = false } = {}) => {
    try {
        return fs.readFileSync(file, 'utf8')
    } catch (error) {
        if (optional && error.code === 'ENOENT') return undefined
        throw error
    }
}

/** Read and validate the group's lane.yaml capabilities when present. Absent keeps the
 * historical defaults so synthetic fixtures and not-yet-onboarded groups keep working. */
function loadGroupLaneConfig(sharedDocs, group) {
    const file = path.join(sharedDocs, group, 'lane.yaml')
    let text
    try {
        text = fs.readFileSync(file, 'utf8')
    } catch (error) {
        if (error.code === 'ENOENT') return null
        throw error
    }
    const relative = `shared-docs/${group}/lane.yaml`
    const config = parseLaneConfig(text, { file: relative })
    if (config.id !== group) fail(`LANE_CONFIG_SEMANTIC_INVALID: ${relative}: id ${config.id} does not match group ${group}`)
    return { config, file: relative }
}

const errorsToMessage = errors => errors.map(error => `${error.code}: ${error.message}`).join('\n')

const sha256 = text => crypto.createHash('sha256').update(text).digest('hex')

function git(repository, args) {
    return execFileSync('git', ['-C', repository, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 120_000 })
}

/** The files a scope selects at the pin, as repository-relative paths. */
function filesAtPin(repository, pin, scopes) {
    const listing = git(repository, ['ls-tree', '-r', '--name-only', '-z', pin, '--'])
    return listing.split('\0').filter(Boolean).filter(file => scopes.some(scope => globMatches(scope, file)))
}

function fileAtPin(repository, pin, file) {
    return execFileSync('git', ['-C', repository, 'show', `${pin}:${file}`], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
}

const IDENTIFIER = /[A-Za-z_][A-Za-z0-9_]*/g
const COMMENT_LINE = /^\s*(?:\/\/|\*|\/\*|#|--)/

/**
 * One page's local prose. A cloud page has a content file; an upstream page's body lives in
 * another repository, so its `manual.yaml` description is the only local prose it has — and
 * for `Client/session.md` that description is exactly where `clusterid` is written. The
 * source of each corpus is reported so a finding is reproducible.
 */
function pageProse({ groupDir, logical, entry, cloudFile, upstreamBody }) {
    const parts = []
    const sources = []
    if (entry && typeof entry.description === 'string' && entry.description.trim()) {
        parts.push(entry.description)
        sources.push('manual-description')
    }
    if (entry && typeof entry.title === 'string' && entry.title.trim()) {
        parts.push(entry.title)
        sources.push('manual-title')
    }
    if (cloudFile) {
        const text = readText(path.join(groupDir, 'content', cloudFile), { optional: true })
        if (text !== undefined && text.trim()) {
            parts.push(text)
            sources.push('content')
        }
    }
    if (typeof upstreamBody === 'function') {
        const text = upstreamBody(logical)
        if (typeof text === 'string' && text.trim()) {
            parts.push(text)
            sources.push('upstream-body@lock-next')
        }
    }
    return { text: parts.join('\n'), sources, logical }
}

function renderTable(title, columns, rows) {
    const lines = [`## ${title}`, '']
    if (rows.length === 0) {
        lines.push('(none)', '')
        return lines
    }
    lines.push(`| ${columns.join(' | ')} |`, `| ${columns.map(() => '---').join(' | ')} |`)
    for (const row of rows) lines.push(`| ${row.map(cell => String(cell).replace(/\|/g, '\\|')).join(' | ')} |`)
    lines.push('')
    return lines
}

/**
 * Prove, per page, whether it exists in the upstream docs tree at both `lock.yaml` pins.
 *
 * The candidate table used to end every row with "register it in cloud_pages". That is a
 * claim the build refuses for any page the upstream tree already publishes: `expandManualPages`
 * claims upstream identities (page ID, publish path, basename) before cloud pages, and keeps
 * excluded pages' addresses reserved, so a registration of an upstream page fails
 * `CONFIG_SLUG_DUPLICATE`. Absence has to be proven, never inferred: an unreadable pin leaves
 * the page `unknown` instead of recommending a registration that will be rejected.
 */
function probeUpstreamPresence({ upstreamRepo, groupDir, manual, pages }) {
    const sourceDir = manual.source?.dir
    const result = { probed: false, repo: upstreamRepo ?? null, source_dir: sourceDir ?? null, pins: {}, status: {}, error: null }
    const markAll = status => {
        for (const page of pages) result.status[page] = status
        return result
    }
    if (upstreamRepo === undefined || upstreamRepo === null) return markAll('unknown')
    result.probed = true
    if (typeof sourceDir !== 'string' || !sourceDir) {
        result.error = 'manual.yaml declares no source.dir, so there is no upstream path to prove'
        return markAll('unknown')
    }
    const lockText = readText(path.join(groupDir, 'lock.yaml'), { optional: true })
    const parsed = parseLock(lockText, { file: `${path.basename(groupDir)}/lock.yaml` })
    if ('errors' in parsed) {
        result.error = errorsToMessage(parsed.errors)
        return markAll('unknown')
    }
    result.pins = { current: parsed.lock.current, next: parsed.lock.next }
    const present = new Set()
    const readable = { current: false, next: false }
    for (const channel of ['current', 'next']) {
        let listing
        try {
            listing = git(upstreamRepo, ['ls-tree', '-r', '--name-only', '-z', parsed.lock[channel], '--', sourceDir])
            readable[channel] = true
        } catch (error) {
            result.error = result.error ?? `PIN_UNREADABLE: ${channel} ${parsed.lock[channel]}: ${String(error.message).split('\n')[0]}`
            continue
        }
        const prefix = `${sourceDir}/`
        for (const file of listing.split('\0')) {
            if (file.startsWith(prefix) && file.endsWith('.md')) present.add(file.slice(prefix.length))
        }
    }
    for (const page of pages) {
        if (present.has(page)) result.status[page] = 'present'
        else if (readable.current && readable.next) result.status[page] = 'absent'
        else result.status[page] = 'unknown'
    }
    return result
}

/** `manual.exclude` entries are file paths or `directory/` prefixes of the source dir. */
function excludedLogicals(manual, pages) {
    const excluded = new Set()
    for (const entry of manual.exclude ?? []) {
        for (const page of pages) {
            if (entry.endsWith('/') ? page.startsWith(entry) : page === entry) excluded.add(page)
        }
    }
    return excluded
}

const CANDIDATE_ACTIONS = {
    upstream_page: 'transform-or-upstream-edit',
    cloud_only_page: 'register-in-cloud-pages',
    unknown: 'classify-first',
}

const CANDIDATE_SUGGESTIONS = {
    upstream_page: 'exists upstream at the lock pins; the build claims upstream identities first, so a cloud_pages'
        + ' registration fails CONFIG_SLUG_DUPLICATE — use a manual.yaml transform or change the upstream page',
    cloud_only_page: 'absent from both pinned upstream trees; under D4 a human can register it in manual.yaml'
        + ' cloud_pages with a content file and a channel',
    unknown: '--upstream-repo was not given (or a lock pin is unreadable), so the registration path is unproven;'
        + ' the audit does not recommend either action',
}

async function runAudit(options) {
    const sharedDocs = path.resolve(options['shared-docs'] ?? path.join(REPOSITORY_ROOT, 'shared-docs'))
    const group = options.group
    if (!group) fail(`${usage()}\n--group is required`)
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(group)) fail(`${usage()}\n--group must be a lowercase slug: ${group}`)
    // No fallback on purpose: `--repo`/cwd would silently audit the docs checkout, where the
    // SDK commits do not exist, and every anchor would read as dead. Prose-only mode is the
    // one sanctioned exception: with no cloud-source.yaml there are no pins to probe and no
    // anchors to check, so the SDK checkout is genuinely unused there.
    const proseOnly = options['prose-only'] === true
    let sourceRepo = null
    if (!proseOnly) {
        if (!options['source-repo']) fail(`${usage()}\n--source-repo is required; the audit needs the pinned SDK checkout`)
        sourceRepo = path.resolve(options['source-repo'])
    }
    const groupDir = path.join(sharedDocs, group)
    for (const required of proseOnly ? ['manual.yaml'] : ['manual.yaml', 'cloud-source.yaml', 'cloud-source.lock.yaml']) {
        if (!fs.existsSync(path.join(groupDir, required))) {
            fail(proseOnly
                ? `${path.join(sharedDocs, group, required)} does not exist; ${group} is not a manual-layout group`
                : `${path.join(sharedDocs, group, required)} does not exist; ${group} is not a layer-2 cloud-pages group`)
        }
    }
    if (!proseOnly) {
        try {
            git(sourceRepo, ['rev-parse', '--git-dir'])
        } catch {
            fail(`CLOUD_SOURCE_CHECKOUT_MISSING: --source-repo is not a Git checkout: ${sourceRepo}`)
        }
    }

    const groupName = path.basename(groupDir)
    const lane = loadGroupLaneConfig(sharedDocs, groupName)
    const capabilities = normalizeCloudCapabilities(lane?.config.capabilities)
    const lexiconFile = capabilities.lexicon.file || LEXICON_FILE
    const lexiconPath = path.isAbsolute(lexiconFile) ? lexiconFile : path.join(REPOSITORY_ROOT, lexiconFile)
    const configText = proseOnly ? undefined : readText(path.join(groupDir, 'cloud-source.yaml'))
    const lockText = proseOnly ? undefined : readText(path.join(groupDir, 'cloud-source.lock.yaml'))
    const manualText = readText(path.join(groupDir, 'manual.yaml'))
    const lexiconText = readText(lexiconPath)

    let config = null
    let lock = null
    if (!proseOnly) {
        const parsedConfig = parseCloudSourceConfig(configText, { file: `${groupName}/cloud-source.yaml` })
        if ('errors' in parsedConfig) fail(errorsToMessage(parsedConfig.errors))
        config = parsedConfig.config
        const parsedLock = parseCloudSourceLock(lockText, { file: `${groupName}/cloud-source.lock.yaml` })
        if ('errors' in parsedLock) fail(errorsToMessage(parsedLock.errors))
        lock = parsedLock.lock
        const shapeErrors = validateCloudSourceLockShape(config, lock, { file: `${groupName}/cloud-source.lock.yaml` })
        if (shapeErrors.length) fail(errorsToMessage(shapeErrors))
    }
    const parsedLexicon = loadCloudParamLexicon(lexiconText, { file: lexiconFile })
    if ('errors' in parsedLexicon) fail(errorsToMessage(parsedLexicon.errors))
    const lexicon = parsedLexicon.lexicon
    if (!proseOnly) {
        const anchorKeyErrors = validateCloudSourceAnchorKeys(config, new Set(lexicon.classByKey.keys()), { file: `${groupName}/cloud-source.yaml` })
        if (anchorKeyErrors.length) fail(errorsToMessage(anchorKeyErrors))
    }
    const manual = parseGroupManual(manualText, groupDir, [groupName])

    // The docs checkout is optional, but a given one must be a real Git checkout: silently
    // treating a bad path as "unknown" would hide a wiring mistake behind a consent-free table.
    const upstreamRepo = options['upstream-repo'] === undefined ? null : path.resolve(options['upstream-repo'])
    if (upstreamRepo !== null) {
        try {
            git(upstreamRepo, ['rev-parse', '--git-dir'])
        } catch {
            fail(`UPSTREAM_CHECKOUT_MISSING: --upstream-repo is not a Git checkout: ${upstreamRepo}`)
        }
    }

    const watches = proseOnly ? [] : resolveCloudSourceWatches(config)
    const cloudPages = manual.cloud_pages ?? {}
    const manualPages = [...new Set([
        ...Object.keys(manual.metadata ?? {}).filter(key => key.endsWith('.md')),
        ...Object.keys(cloudPages),
    ])].sort()

    // Which watchers bind which page, and with which anchors.
    const bindingsByPage = new Map()
    for (const watch of watches) {
        for (const page of watch.watcher.cloud_pages) {
            const entry = bindingsByPage.get(page) ?? { watcher: watch.watcher.name, symbols: new Set(), paths: [...watch.paths] }
            for (const anchor of watch.symbols) entry.symbols.add(anchor)
            bindingsByPage.set(page, entry)
        }
    }

    // -----------------------------------------------------------------------------------
    // Page inventory: run the lexicon over every manual page, cloud page or not.
    // -----------------------------------------------------------------------------------
    // Prose-only: upstream page bodies join the corpus so an unconfigured group's candidates
    // come from real page prose, not one-line metadata descriptions. Read at `lock.yaml`'s
    // next pin — the newest published shape of the page.
    let upstreamBody = null
    if (proseOnly && upstreamRepo !== null) {
        const manualLockText = readText(path.join(groupDir, 'lock.yaml'), { optional: true })
        const manualLock = parseLock(manualLockText, { file: `${groupName}/lock.yaml` })
        if (!('errors' in manualLock) && typeof manual.source?.dir === 'string' && manual.source.dir) {
            upstreamBody = page => {
                try {
                    return fileAtPin(upstreamRepo, manualLock.lock.next, `${manual.source.dir}/${page}`)
                } catch {
                    return undefined
                }
            }
        }
    }

    const pageFindings = []
    for (const logical of manualPages) {
        const entry = manual.metadata?.[logical]
        const cloudFile = cloudPages[logical]?.file === undefined ? undefined : cloudPages[logical].file
        const prose = pageProse({ groupDir, logical, entry, cloudFile, upstreamBody })
        const scan = scanCloudParamText(lexicon, prose.text)
        const classes = [...new Set(scan.hits.map(hit => hit.classKey))]
        pageFindings.push({
            page: logical,
            registered_cloud_page: cloudPages[logical] !== undefined,
            prose_sources: prose.sources,
            classes,
            hits: scan.hits.slice(0, 20).map(hit => ({ line: hit.line, class: hit.classKey, identifier: hit.identifier, context: hit.context })),
            suppressed: scan.suppressed.map(hit => ({ line: hit.line, class: hit.classKey, pattern: hit.pattern })),
            bound: bindingsByPage.get(logical) ?? null,
        })
    }

    // -----------------------------------------------------------------------------------
    // Anchor gate: every declared anchor must exist at the pin (the lane's own gate).
    // Prose-only mode has no declared surface, so the gate degrades to an empty list and the
    // report says so.
    // -----------------------------------------------------------------------------------
    const anchorPlans = proseOnly ? [] : planCloudSourceAnchorProbes(config)
    const anchors = []
    for (const plan of anchorPlans) {
        const key = semanticAnchorKey(plan.anchor)
        const declaring = [...new Set(plan.watchers.map(entry => entry.watcher))]
        for (const watcherName of declaring) {
            const watch = watches.find(candidate => candidate.watcher.name === watcherName)
            const pin = lock.watchers[watcherName].commit
            const probe = await probeCloudSourceAnchor({
                repository: sourceRepo, pin, scopes: watch.scopes, lexicon, anchor: plan.anchor,
            })
            anchors.push({
                anchor: plan.anchor,
                class: key,
                watcher: watcherName,
                pages: plan.watchers.filter(entry => entry.watcher === watcherName).map(entry => entry.page),
                via: probe.via,
                evidence: probe.evidence,
            })
        }
    }

    // -----------------------------------------------------------------------------------
    // T1 discovery over the pinned scope: proposals only, never a configuration edit.
    // -----------------------------------------------------------------------------------
    // The OpenAPI names are only a T1 bonus signal; a missing fragment must not abort an
    // audit whose real job is the coverage inventory.
    let openApiNames = []
    if (proseOnly) {
        openApiNames = []
    } else try {
        const summary = await summarizeCloudSourceOpenApi(path.resolve(REPOSITORY_ROOT), config.rest_openapi_refs ?? [])
        const names = new Set()
        for (const fragment of summary) {
            for (const schema of fragment.schemas) names.add(schema)
            for (const operation of fragment.operations) {
                if (operation.operationId) names.add(operation.operationId)
                for (const parameter of operation.parameters) names.add(parameter)
            }
        }
        openApiNames = [...names]
    } catch {
        openApiNames = []
    }
    const emptyScan = {
        proposals: [],
        summary: {
            scanned_files: 0,
            skipped_files: 0,
            scanned_bytes: 0,
            limits: { max_files: MAX_SCAN_FILES, max_file_bytes: MAX_SCAN_FILE_BYTES, max_total_bytes: MAX_SCAN_TOTAL_BYTES },
            truncated: false,
            skipped_breakdown: { cap: 0, too_large: 0, unreadable: 0 },
            filtered_files: { test: 0, generated: 0, excluded: 0 },
            proposals_total: 0,
            omitted_proposals: 0,
            in_binding: 0,
            out_of_binding: 0,
            scopes: [],
        },
    }
    const scan = proseOnly ? emptyScan : scanPinnedSources({ sourceRepo, lock, watches, lexicon, openApiNames, capabilities })

    // -----------------------------------------------------------------------------------
    // The four tables.
    // -----------------------------------------------------------------------------------
    // D4 review: which candidates can be registered at all. Proven per page at both pins.
    const upstream = probeUpstreamPresence({ upstreamRepo, groupDir, manual, pages: manualPages })
    const excludedPages = excludedLogicals(manual, manualPages)
    const shouldBindNotBound = []
    for (const finding of proseOnly ? [] : pageFindings) {
        if (!finding.registered_cloud_page) continue
        if (finding.bound === null) {
            shouldBindNotBound.push({
                page: finding.page,
                reason: 'registered in cloud_pages but no watcher binds it',
                missing: finding.classes,
                evidence: finding.hits.slice(0, 3).map(hit => `${hit.class}:${hit.identifier}`),
            })
            continue
        }
        const declaredClasses = new Set([...finding.bound.symbols].map(anchor => semanticAnchorKey(anchor)))
        const missing = finding.classes.filter(className => !declaredClasses.has(className))
        if (missing.length > 0) {
            shouldBindNotBound.push({
                page: finding.page,
                reason: `prose uses ${missing.map(className => `semantic:${className}`).join(', ')} but the binding does not declare it`,
                missing,
                evidence: finding.hits.filter(hit => missing.includes(hit.class)).slice(0, 3)
                    .map(hit => `${hit.class}:${hit.identifier}`),
            })
        }
    }

    // "Dead" is exactly what the lane's anchor gate rejects: no identifier of the class exists
    // at the pin, so T0 would silently never match again. Whether the page's own prose repeats
    // the class is a different question (a page can document a source concept without naming
    // the lexicon class), so it is reported per page instead of being called a dead anchor.
    const deadAnchors = anchors
        .filter(anchor => anchor.via === 'missing')
        .map(anchor => ({ anchor: anchor.anchor, watcher: anchor.watcher, pages: anchor.pages, reason: 'not found at the pin' }))

    const anchorlessPages = pageFindings
        .filter(finding => finding.registered_cloud_page && finding.bound !== null && finding.bound.symbols.size === 0)
        .map(finding => ({ page: finding.page, watcher: finding.bound.watcher, reason: 'binding declares no symbols' }))

    const candidates = pageFindings
        .filter(finding => !finding.registered_cloud_page && finding.classes.length > 0)
        .map(finding => {
            const upstreamStatus = upstream.status[finding.page] ?? 'unknown'
            const kind = upstreamStatus === 'present'
                ? 'upstream_page'
                : upstreamStatus === 'absent' ? 'cloud_only_page' : 'unknown'
            const excluded = excludedPages.has(finding.page)
            return {
                page: finding.page,
                kind,
                action: excluded ? 'unexclude-first' : CANDIDATE_ACTIONS[kind],
                upstream: {
                    status: upstreamStatus,
                    present: upstreamStatus === 'present',
                    pins: upstream.probed ? upstream.pins : null,
                },
                excluded,
                classes: finding.classes,
                evidence: finding.hits.slice(0, 5).map(hit => `${hit.class}:${hit.identifier} (line ${hit.line}) ${hit.context}`),
                suggestion: excluded
                    ? `${CANDIDATE_SUGGESTIONS[kind]}; it is also in manual.yaml's exclude list today, so it publishes`
                        + ' nothing until the exclude entry is removed'
                    : CANDIDATE_SUGGESTIONS[kind],
            }
        })
        .sort((left, right) => (left.page < right.page ? -1 : left.page > right.page ? 1 : 0))

    const degraded = []
    if (proseOnly) {
        degraded.push('anchor tables are absent: prose-only mode has no cloud-source.yaml to declare or probe anchors')
        degraded.push('the pinned-source T1 scan is absent: prose-only mode has no cloud-source.lock.yaml pins to scan')
        if (upstreamRepo === null) {
            degraded.push('upstream bodies and presence are unavailable without --upstream-repo; every candidate is classified unknown')
        } else if (upstreamBody === null) {
            degraded.push('upstream page bodies are unavailable: lock.yaml is unreadable or manual.yaml declares no source.dir')
        }
    }

    const report = {
        schema_version: 1,
        kind: 'shared-docs-cloud-param-audit',
        group: groupName,
        read_only: true,
        mode: proseOnly ? 'prose-only' : 'full',
        degraded,
        source_repo: sourceRepo,
        upstream: {
            repo: upstream.repo,
            source_dir: upstream.source_dir,
            probed: upstream.probed,
            pins: upstream.probed ? upstream.pins : null,
            error: upstream.error,
        },
        pins: Object.fromEntries([...new Set(watches.map(watch => watch.watcher.name))]
            .sort()
            .map(name => [name, lock.watchers[name].commit])),
        lexicon: {
            file: lexiconFile,
            schema_version: lexicon.schemaVersion,
            classes: lexicon.classes.map(cloudClass => cloudClass.key),
            threshold: lexicon.discovery.threshold,
        },
        lane_config: { file: lane?.file ?? null, present: lane !== null },
        capabilities: {
            markers: capabilities.markers,
            lexicon: {
                file: lexiconFile,
                excludes: capabilities.lexicon.excludes,
                test_file_globs: capabilities.lexicon.test_file_globs,
                test_block_adapter: capabilities.lexicon.test_block_adapter,
            },
            discovery: capabilities.discovery,
            upstream_contribution: capabilities.upstream_contribution,
        },
        counts: {
            manual_pages: manualPages.length,
            registered_cloud_pages: Object.keys(cloudPages).length,
            bound_pages: bindingsByPage.size,
            declared_anchors: anchors.length,
            prose_hits: pageFindings.reduce((total, finding) => total + finding.hits.length, 0),
            suppressed_hits: pageFindings.reduce((total, finding) => total + finding.suppressed.length, 0),
            cloud_page_candidates: candidates.length,
            cloud_page_candidates_upstream: candidates.filter(candidate => candidate.kind === 'upstream_page').length,
            cloud_page_candidates_cloud_only: candidates.filter(candidate => candidate.kind === 'cloud_only_page').length,
            cloud_page_candidates_unknown: candidates.filter(candidate => candidate.kind === 'unknown').length,
        },
        tables: {
            should_bind_not_bound: shouldBindNotBound,
            dead_anchors: deadAnchors,
            anchorless_pages: anchorlessPages,
            cloud_page_candidates: candidates,
        },
        anchors,
        scan,
        pages: pageFindings.map(finding => ({
            page: finding.page,
            registered_cloud_page: finding.registered_cloud_page,
            prose_sources: finding.prose_sources,
            classes: finding.classes,
            bound_symbols: finding.bound === null ? [] : [...finding.bound.symbols],
            suppressed: finding.suppressed,
        })),
        proposals_file: 'cloud-param-lexicon-proposals.json',
    }

    // The one artifact T1 writes. It is a proposal queue for a human: the audit never edits
    // the lexicon, the configuration or the manual.
    const proposals = {
        schema_version: 1,
        kind: 'shared-docs-cloud-param-lexicon-proposals',
        group: groupName,
        generated_by: 'scripts/docs-workflow/shared-docs-cloud-param-audit.js',
        lexicon_file: lexiconFile,
        note: 'Advisory only. Nothing edits the lexicon automatically: review an entry, add the class'
            + ' (or its negative context) to the YAML with its trigger sample, and land it in a reviewed PR.',
        threshold: lexicon.discovery.threshold,
        scan: scan.summary,
        ...(proseOnly ? { scan_skipped: 'prose-only mode: the pinned-source scan needs cloud-source.lock.yaml pins' } : {}),
        proposals: scan.proposals,
    }

    // Read-only proof: if any input changed while the audit ran, that is a bug worth failing.
    // Read-only proof: the audit may read content/ (it is a page body) but must never write
    // it, and T1 must never "fix" the lexicon. Anything that changed is a bug worth failing.
    const contentHash = () => {
        const directory = path.join(groupDir, 'content')
        let names = []
        try { names = fs.readdirSync(directory).filter(name => name.endsWith('.md')).sort() }
        catch (error) { if (error.code !== 'ENOENT') throw error }
        return sha256(names.map(name => `${name}\u0000${sha256(fs.readFileSync(path.join(directory, name)))}`).join('\n'))
    }
    const hashOrEmpty = text => sha256(text ?? '')
    const inputs = () => ({
        config: hashOrEmpty(readText(path.join(groupDir, 'cloud-source.yaml'), { optional: true })),
        lock: hashOrEmpty(readText(path.join(groupDir, 'cloud-source.lock.yaml'), { optional: true })),
        manual: hashOrEmpty(readText(path.join(groupDir, 'manual.yaml'))),
        lane: hashOrEmpty(readText(path.join(groupDir, 'lane.yaml'), { optional: true })),
        lexicon: hashOrEmpty(readText(lexiconPath)),
        content: contentHash(),
    })
    const before = {
        config: hashOrEmpty(configText), lock: hashOrEmpty(lockText), manual: hashOrEmpty(manualText),
        lane: hashOrEmpty(readText(path.join(groupDir, 'lane.yaml'), { optional: true })),
        lexicon: hashOrEmpty(lexiconText), content: contentHash(),
    }
    const after = inputs()
    for (const key of Object.keys(before)) {
        if (before[key] !== after[key]) fail(`the audit modified ${key} while running; it must be read-only`)
    }

    return { report, proposals }
}

/**
 * Scan the pinned source scope for identifiers the lexicon does not classify but that score
 * as cloud-tending.
 *
 * Bounded on purpose: `MAX_SCAN_FILES`, a per-file and a total byte cap. A bounded scan is
 * reported as such (`scan.truncated`), so "no proposals" is never mistaken for "nothing in
 * the tree".
 */
function scanPinnedSources({ sourceRepo, lock, watches, lexicon, openApiNames, capabilities = normalizeCloudCapabilities(undefined) }) {
    // Which files a page boundary actually covers. A v2 watcher narrows with `paths`; a v1
    // watcher declares no narrowing, so its whole scope is the page's scope (the legacy
    // whole-diff behaviour the extraction still honours).
    const watcherPaths = [...new Set(watches.flatMap(watch => (watch.paths.length > 0 ? watch.paths : watch.scopes)))]
    const byWatcher = []
    const seenFiles = new Set()
    let totalBytes = 0
    let scannedFiles = 0
    let skippedFiles = 0
    const skippedBreakdown = { cap: 0, too_large: 0, unreadable: 0 }
    const filteredFiles = { test: 0, generated: 0, excluded: 0 }
    const occurrences = new Map()   // identifier → { score, signals, locations[] }

    const uniqueWatches = []
    for (const watch of watches) {
        const pin = lock.watchers[watch.watcher.name].commit
        const key = `${pin}\u0000${watch.scopes.join('\n')}`
        if (uniqueWatches.some(candidate => candidate.key === key)) continue
        uniqueWatches.push({ key, watch, pin })
    }

    for (const { watch, pin } of uniqueWatches) {
        let files
        try {
            files = filesAtPin(sourceRepo, pin, watch.scopes)
        } catch (error) {
            byWatcher.push({ watcher: watch.watcher.name, pin, error: String(error.message).split('\n')[0] })
            continue
        }
        byWatcher.push({ watcher: watch.watcher.name, pin, files: files.length })
        for (const file of files) {
            if (seenFiles.has(`${pin}\u0000${file}`)) continue
            seenFiles.add(`${pin}\u0000${file}`)
            const classification = classifyCloudSourcePath(file, lexicon, capabilities)
            if (classification !== 'source') { filteredFiles[classification]++; continue }
            if (scannedFiles >= MAX_SCAN_FILES || totalBytes >= MAX_SCAN_TOTAL_BYTES) {
                skippedBreakdown.cap++
                skippedFiles++
                continue
            }
            let text
            try {
                text = fileAtPin(sourceRepo, pin, file)
            } catch {
                skippedBreakdown.unreadable++
                skippedFiles++
                continue
            }
            const bytes = Buffer.byteLength(text, 'utf8')
            if (bytes > MAX_SCAN_FILE_BYTES) { skippedBreakdown.too_large++; skippedFiles++; continue }
            if (totalBytes + bytes > MAX_SCAN_TOTAL_BYTES) { skippedBreakdown.too_large++; skippedFiles++; continue }
            totalBytes += bytes
            scannedFiles++
            // Lane-configured inline test blocks (Rust `#[cfg(test)]`) are masked before any
            // marker or identifier scan, preserving line numbers while removing test-only noise.
            const scanText = sourceScanContent(file, text, capabilities)
            // Code only: a comment or a string literal next to the code is prose, and its words
            // are not parameters (`The`, `This`, `applies`, `IVF` were the first review
            // complaint). The raw line stays available as scoring context, so a docstring that
            // names the concept still contributes the docstring signal.
            const lines = codeOnlyLines(scanText, file)
            const lineClasses = lines.map(() => [])
            const known = new Set()
            for (const [index, { code, raw }] of lines.entries()) {
                if (!code) continue
                for (const match of code.matchAll(IDENTIFIER)) {
                    const identifier = match[0]
                    if (identifier.length < 3) continue
                    if (known.has(identifier)) continue
                    known.add(identifier)
                    const classified = classifyIdentifier(lexicon, identifier, raw)
                    if (classified.suppressed) continue
                    if (classified.matched && !lineClasses[index].includes(classified.matched.classKey)) {
                        lineClasses[index].push(classified.matched.classKey)
                    }
                }
            }
            const windowClasses = index => [...new Set(lineClasses.slice(Math.max(0, index - COOCCURRENCE_WINDOW), index + COOCCURRENCE_WINDOW + 1).flat())]
            for (const [index, { code, raw }] of lines.entries()) {
                if (!code) continue
                for (const match of code.matchAll(IDENTIFIER)) {
                    const identifier = match[0]
                    if (identifier.length < 3) continue
                    // A code name, not an English word: snake/camel/SCREAMING_SNAKE shape is
                    // required before the score is even computed.
                    if (!isCodeShapedIdentifier(identifier)) continue
                    // A name whose every semantic token is already lexicon vocabulary adds no
                    // class (`jobId` next to `import_job`): the concept is covered.
                    const semanticTokens = normalizeIdentifier(lexicon, identifier).semanticTokens
                    if (semanticTokens.length === 0 || semanticTokens.every(token => lexicon.knownTokens.has(token))) continue
                    const classified = classifyIdentifier(lexicon, identifier, raw)
                    if (classified.matched || classified.suppressed) continue
                    const score = scoreCloudTendency(lexicon, {
                        identifier, context: raw, filePath: file, cooccurringCloudKeys: windowClasses(index), openApiNames,
                    })
                    if (!score.candidate) continue
                    const entry = occurrences.get(identifier) ?? {
                        identifier,
                        suggested_class: suggestClass(lexicon, identifier),
                        score: 0,
                        signals: [],
                        occurrences: 0,
                        locations: [],
                        in_binding: false,
                        out_of_binding: false,
                    }
                    entry.occurrences++
                    // T1 in the drafting lane is page-scoped; this whole-scope audit also scans
                    // files no binding lists. That is useful for lexicon review, but such a
                    // finding must not look like something a page would have received.
                    if (watcherPaths.some(glob => globMatches(glob, file))) entry.in_binding = true
                    else entry.out_of_binding = true
                    if (score.score > entry.score) {
                        entry.score = score.score
                        entry.signals = score.signals.map(signal => ({ signal: signal.signal, delta: signal.delta, detail: signal.detail }))
                    }
                    if (entry.locations.length < MAX_LOCATIONS_PER_IDENTIFIER
                        && !entry.locations.some(location => location.path === file && location.line === index + 1)) {
                        entry.locations.push({ path: file, line: index + 1, context: raw.trim().slice(0, 200) })
                    }
                    occurrences.set(identifier, entry)
                }
            }
        }
    }

    const sortedOccurrences = [...occurrences.values()]
        .sort((left, right) => Number(right.in_binding) - Number(left.in_binding)
            || right.score - left.score || right.occurrences - left.occurrences
            || (left.identifier < right.identifier ? -1 : 1))
    const proposalsTotal = sortedOccurrences.length
    const proposals = sortedOccurrences
        .slice(0, MAX_PROPOSALS)
        .map(entry => ({
            identifier: entry.identifier,
            suggested_class: entry.suggested_class,
            // `in_binding`: a page binding lists the file, so the drafting lane could have
            // attributed this hunk to a page. `out_of_binding`: only the source scope reached
            // it — still worth a lexicon decision, never presented as page evidence.
            binding: entry.in_binding ? 'in' : 'out',
            score: entry.score,
            signals: entry.signals,
            occurrences: entry.occurrences,
            locations: entry.locations,
        }))
    const omittedProposals = Math.max(0, proposalsTotal - proposals.length)
    return {
        proposals,
        summary: {
            scanned_files: scannedFiles,
            skipped_files: skippedFiles,
            scanned_bytes: totalBytes,
            limits: { max_files: MAX_SCAN_FILES, max_file_bytes: MAX_SCAN_FILE_BYTES, max_total_bytes: MAX_SCAN_TOTAL_BYTES },
            truncated: skippedFiles > 0 || omittedProposals > 0,
            skipped_breakdown: skippedBreakdown,
            filtered_files: filteredFiles,
            proposals_total: proposalsTotal,
            omitted_proposals: omittedProposals,
            in_binding: proposals.filter(proposal => proposal.binding === 'in').length,
            out_of_binding: proposals.filter(proposal => proposal.binding === 'out').length,
            scopes: byWatcher,
        },
    }
}

/**
 * What a reviewer should look at first for an unclassified identifier: the longest known
 * token it spells, or its own first token when it shares none. It is a reading aid, not a
 * decision — the proposal says "consider a class", never "this is class X".
 */
function suggestClass(lexicon, identifier) {
    const tokens = identifier
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .split(/[^A-Za-z0-9]+/)
        .filter(Boolean)
        .map(token => token.toLowerCase())
    const known = tokens.filter(token => lexicon.knownTokens.has(token) && !lexicon.modifiers.includes(token))
    if (known.length > 0) return known[0]
    const first = tokens.find(token => !lexicon.modifiers.includes(token))
    return first ?? null
}

function renderReport({ report, proposals }, outDir) {
    const lines = []
    lines.push(`# Cloud-parameter audit: ${report.group}`, '')
    if (report.mode === 'prose-only') {
        lines.push('- Mode: `prose-only` (no cloud-source.yaml: candidate enumeration only)')
        for (const note of report.degraded ?? []) lines.push(`  - degraded: ${note}`)
    } else {
        lines.push(`- Source checkout: \`${report.source_repo}\``)
    }
    for (const [watcher, pin] of Object.entries(report.pins)) lines.push(`- Pin \`${watcher}\`: \`${pin}\``)
    lines.push(`- Lexicon: \`${report.lexicon.file}\` (${report.lexicon.classes.length} classes, threshold ${report.lexicon.threshold})`)
    lines.push(`- Manual pages scanned: ${report.counts.manual_pages} (${report.counts.registered_cloud_pages} registered cloud pages, ${report.counts.bound_pages} bound)`)
    lines.push(`- Prose hits: ${report.counts.prose_hits} (${report.counts.suppressed_hits} suppressed by a negative context)`)
    const skippedBreakdown = report.scan.summary.skipped_breakdown ?? { cap: 0, too_large: 0, unreadable: 0 }
    const filteredFiles = report.scan.summary.filtered_files ?? { test: 0, generated: 0, excluded: 0 }
    lines.push(`- Source scan: ${report.scan.summary.scanned_files} file(s), ${report.scan.summary.skipped_files} skipped (cap ${skippedBreakdown.cap}, too large ${skippedBreakdown.too_large}, unreadable ${skippedBreakdown.unreadable}), filtered ${filteredFiles.test} test / ${filteredFiles.generated} generated / ${filteredFiles.excluded} excluded file(s), truncated=${report.scan.summary.truncated}, omitted proposals=${report.scan.summary.omitted_proposals ?? 0}`)
    if (report.upstream.probed) {
        lines.push(`- Upstream checkout: \`${report.upstream.repo}\` at \`${report.upstream.source_dir}\`; pins current=\`${report.upstream.pins.current}\`, next=\`${report.upstream.pins.next}\``)
    } else {
        lines.push('- Upstream checkout: not given (`--upstream-repo`); candidate actions are unclassified')
    }
    if (report.upstream.error) lines.push(`- Upstream probe error: ${report.upstream.error}`)
    lines.push('')
    lines.push(...renderTable('该绑未绑 (registered cloud page, insufficient binding)',
        ['page', 'reason', 'evidence'], report.tables.should_bind_not_bound.map(row =>
            [row.page, row.reason, row.evidence.join('; ')])))
    lines.push(...renderTable('死锚点 (declared anchor with no evidence)',
        ['anchor', 'watcher', 'pages', 'reason'], report.tables.dead_anchors.map(row =>
            [row.anchor, row.watcher, row.pages.join(', '), row.reason])))
    lines.push(...renderTable('无锚页 (registered cloud page, no semantic anchor)',
        ['page', 'watcher', 'reason'], report.tables.anchorless_pages.map(row => [row.page, row.watcher, row.reason])))
    // The candidate table is two tables on purpose: registration is only a legal action for a
    // page the upstream tree does not publish, and mixing the two in one list led a reviewer to
    // a change the build rejects (CA-WP10 / D4 review).
    const candidateRows = rows => rows.map(row => [
        row.page,
        row.classes.map(className => `semantic:${className}`).join(', '),
        row.upstream.status,
        row.excluded ? 'excluded' : '',
        row.evidence.slice(0, 2).join('; '),
    ])
    const byKind = kind => report.tables.cloud_page_candidates.filter(row => row.kind === kind)
    lines.push(...renderTable('云页候选 — 上游已存在页 (用 transform / 上游改，不能登记 cloud_pages)',
        ['page', 'classes', 'upstream (both pins)', 'excluded', 'evidence'], candidateRows(byKind('upstream_page'))))
    lines.push(...renderTable('云页候选 — 云专页 (可登记 cloud_pages)',
        ['page', 'classes', 'upstream (both pins)', 'excluded', 'evidence'], candidateRows(byKind('cloud_only_page'))))
    if (byKind('unknown').length > 0) {
        lines.push(...renderTable('云页候选 — 未判定 (缺 --upstream-repo 或 pin 不可读)',
            ['page', 'classes', 'upstream (both pins)', 'excluded', 'evidence'], candidateRows(byKind('unknown'))))
    }
    lines.push('## T1 词表提案 (cloud-param-lexicon-proposals.json)', '')
    if (proposals.proposals.length === 0) lines.push('(none)', '')
    else {
        lines.push(`| identifier | binding | suggested class | score | occurrences | first location |`,
            '| --- | --- | --- | --- | --- | --- |')
        for (const proposal of proposals.proposals.slice(0, 25)) {
            const first = proposal.locations[0]
            lines.push(`| \`${proposal.identifier}\` | ${proposal.binding} | ${proposal.suggested_class ?? '—'} | ${proposal.score} | ${proposal.occurrences} | ${first ? `${first.path}:${first.line}` : '—'} |`)
        }
        lines.push('')
        const outOfBinding = proposals.proposals.filter(proposal => proposal.binding === 'out').length
        if (outOfBinding > 0) {
            lines.push(`${outOfBinding} proposal(s) are marked \`out\`: their file is in the source scope but in no page's`,
                '`paths`, so the drafting lane would not have attributed them to a page. They are kept for lexicon',
                'review only.', '')
        }
        if (proposals.proposals.length > 25) lines.push(`(${proposals.proposals.length - 25} more in the JSON artifact)`, '')
        if ((proposals.scan?.omitted_proposals ?? 0) > 0) {
            lines.push(`(${proposals.scan.omitted_proposals} proposal(s) were omitted beyond the ${MAX_PROPOSALS}-proposal cap; the scan is truncated, not an all-clear)`, '')
        }
    }
    lines.push('These are proposals only: nothing edits the lexicon, `manual.yaml` or `content/`.', '')
    lines.push(`Artifacts: \`${path.join(outDir, 'cloud-param-audit.json')}\`, \`${path.join(outDir, proposals.proposals_file ?? 'cloud-param-lexicon-proposals.json')}\``)
    return `${lines.join('\n')}\n`
}

function defaultOutDir(group) {
    const root = path.join(path.resolve(os.tmpdir()), 'zdoc-cloud-param-audit')
    fs.mkdirSync(root, { recursive: true })
    return fs.mkdtempSync(path.join(root, `${group}-`))
}

async function main(argv) {
    const options = parseArguments(argv)
    if (options.help) {
        process.stdout.write(usage())
        return 0
    }
    const { report, proposals } = await runAudit(options)
    const outDir = path.resolve(options.out ?? defaultOutDir(report.group))
    fs.mkdirSync(outDir, { recursive: true })
    const auditFile = path.join(outDir, 'cloud-param-audit.json')
    const proposalsFile = path.join(outDir, 'cloud-param-lexicon-proposals.json')
    fs.writeFileSync(auditFile, `${JSON.stringify(report, null, 2)}\n`)
    fs.writeFileSync(proposalsFile, `${JSON.stringify(proposals, null, 2)}\n`)
    const rendered = renderReport({ report, proposals }, outDir)
    fs.writeFileSync(path.join(outDir, 'cloud-param-audit.md'), rendered)
    if (options.json) process.stdout.write(`${JSON.stringify({ report, proposals }, null, 2)}\n`)
    else process.stdout.write(rendered)
    return 0
}

if (require.main === module) {
    main(process.argv.slice(2)).then(code => {
        process.exitCode = code
    }, error => {
        // A wiring error is a message a person can act on; anything else keeps its stack.
        process.stderr.write(error.userFacing ? `${error.message}\n` : `${error.stack ?? error.message}\n`)
        process.exitCode = 1
    })
}

module.exports = {
    parseArguments,
    pageProse,
    renderReport,
    renderTable,
    runAudit,
    scanPinnedSources,
    suggestClass,
    usage,
}