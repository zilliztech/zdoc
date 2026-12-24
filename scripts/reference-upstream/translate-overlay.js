#!/usr/bin/env node
'use strict'

// Standalone overlay translation runner for the cloud-only generated-reference
// lanes (design: .claude/specs/2026-12-23-reference-translate-overlay-design.md).
//
// Lane translation normally runs inside a lane refresh's apply phase, which is
// coupled to an upstream release bump: when the pin is already current, the
// refresh returns `status: current` before any translation runs, so
// translation work that became ready after the last bump stays stranded until
// the next release. This runner bypasses the bump coupling and translates the
// current committed lane state on demand under the same fail-closed gates. The
// shared translation stage keeps model execution, batching, validation, cache,
// provenance, budget accounting and pending artifacts; each lane adapter in
// the registry below only collects keys and writes its lane artifacts.
//
//   # free dry run: list the exact pending keys; no model calls, no repo writes
//   node scripts/reference-upstream/translate-overlay.js --lane terraform --locale ja-JP --out-dir tmp/terraform-translate-overlay
//
//   # paid apply run: translate and write the lane overlay; fails closed while
//   # any key is pending (nothing is written into the lane meta tree)
//   node scripts/reference-upstream/translate-overlay.js --lane terraform --locale ja-JP --mode apply --budget-usd 5 --max-items 600 --out-dir tmp/terraform-translate-overlay
//
// Exit codes: 0 reported or complete; 1 incomplete (evidence retained in
// --out-dir); 2 usage, guard or adapter failure.

const fs = require('node:fs')
const path = require('node:path')

const {
    SUPPORTED_LOCALES,
    assertCloudOnlyLane,
    readTranslationCacheFile,
    serializeTranslationCache,
} = require(path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'translation-stage'))

const RUNNER_MODES = Object.freeze(['report', 'apply'])
const DEFAULT_BUDGET_USD = 5
const DEFAULT_MAX_ITEMS = 600
// The shared gateway client returns bare content (no usage metrics), so the
// stage's cost accounting records $0 per call and a `totalBudgetUsd` cap
// would never bind on its own. The runner therefore ships a conservative
// per-item planning estimate (rate × batch size) so the budget cap trips on
// the estimate — sized so the default 5 USD cap covers the full ~600-item
// ja run with headroom while a smaller explicit cap still binds meaningfully.
const DEFAULT_ESTIMATE_USD_PER_ITEM = 0.005

// Static adapter registry: lane id -> adapter module path. Adding a lane means
// an adapter module exporting `runLaneOverlay({locale, mode, metaRoot,
// translation})` plus one entry here — no dynamic discovery. The require is
// lazy so the runner stays loadable before a registered adapter's file lands.
const ADAPTER_MODULE_PATHS = Object.freeze({
    terraform: path.join(__dirname, '..', 'terraform-upstream', 'translate-overlay-adapter.js'),
    'cloud-sdk': path.join(__dirname, '..', 'cloud-sdk-upstream', 'translate-overlay-adapter.js'),
})

function fail(code, message) {
    const error = new Error(`${code}: ${message}`)
    error.code = code
    return error
}

function parsePositiveIntegerArg(value, flag) {
    const raw = String(value ?? '').trim()
    if (!/^[0-9]+$/.test(raw) || Number(raw) <= 0) {
        throw fail('OVERLAY_ARGS_INVALID', `${flag} must be a positive integer; got ${JSON.stringify(value)}`)
    }
    return Number(raw)
}

function parseOverlayArgs(argv) {
    const args = {
        lane: null,
        locale: null,
        mode: 'report',
        budgetUsd: DEFAULT_BUDGET_USD,
        maxItems: DEFAULT_MAX_ITEMS,
        metaRoot: null,
        outDir: null,
        cacheFile: null,
        help: false,
    }
    for (let index = 0; index < argv.length; index += 1) {
        const flag = argv[index]
        switch (flag) {
            case '--help':
                args.help = true
                break
            case '--lane':
                args.lane = argv[++index] ?? null
                break
            case '--locale':
                args.locale = argv[++index] ?? null
                break
            case '--mode':
                args.mode = argv[++index] ?? null
                break
            case '--budget-usd':
                args.budgetUsd = parsePositiveIntegerArg(argv[++index], flag)
                break
            case '--max-items':
                args.maxItems = parsePositiveIntegerArg(argv[++index], flag)
                break
            case '--meta-root':
                args.metaRoot = argv[++index] ?? null
                break
            case '--cache-file':
                args.cacheFile = argv[++index] ?? null
                break
            case '--out-dir':
                args.outDir = argv[++index] ?? null
                break
            default:
                throw fail('OVERLAY_ARGS_INVALID', `unknown flag ${JSON.stringify(flag)}`)
        }
    }
    if (!args.help && (args.lane === null || args.locale === null)) {
        throw fail('OVERLAY_ARGS_INVALID', '--lane and --locale are required')
    }
    return args
}

function resolveAdapter(lane, adapters) {
    if (adapters && adapters[lane]) return adapters[lane]
    const modulePath = ADAPTER_MODULE_PATHS[lane]
    if (!modulePath) {
        throw fail('OVERLAY_ADAPTER_UNREGISTERED', `no overlay adapter is registered for lane ${JSON.stringify(lane)}`)
    }
    return require(modulePath)
}

function renderReportMarkdown(report, pending, pendingEntries = []) {
    const lines = [
        '# Overlay translation run report',
        '',
        `- lane: ${report.lane}`,
        `- locale: ${report.locale}`,
        `- mode: ${report.mode}`,
        `- status: ${report.status}`,
        `- pending: ${report.pendingCount}`,
        ...(report.pendingEnglishReview ? [
            `- blocked-english-review: ${report.pendingEnglishReview} fields require reviewed English before any translation can run. Resume English curation and promote reviewed proposals first.`,
        ] : []),
        `- budget_usd cap (per-item planning estimate): ${report.budgetUsd}`,
        `- max_items cap: ${report.maxItems}`,
        `- estimate_usd_per_item: ${report.estimateUsdPerItem}`,
        `- generated_at: ${report.generatedAt}`,
        `- written_paths: ${report.writtenPaths.length > 0 ? report.writtenPaths.join(', ') : '(none)'}`,
    ]
    if (pendingEntries.length > 0) {
        lines.push('', '## Pending keys', '')
        for (const entry of pendingEntries) {
            lines.push(`- ${entry.label} — ${entry.reason}${entry.detail ? `: ${entry.detail}` : ''}`)
        }
    } else if (pending.length > 0) {
        lines.push('', '## Pending keys', '')
        for (const key of pending) lines.push(`- ${key}`)
    }
    if (pending.length > 0 || pendingEntries.length > 0) {
        lines.push('', 'The run is fail-closed: no lane artifacts were written while keys are pending.')
    }
    return `${lines.join('\n')}\n`
}

function writeEvidence(outDir, report, pending, pendingEntries = []) {
    fs.mkdirSync(outDir, {recursive: true})
    fs.writeFileSync(path.join(outDir, 'run-report.json'), `${JSON.stringify(report, null, 2)}\n`)
    fs.writeFileSync(path.join(outDir, 'run-report.md'), renderReportMarkdown(report, pending, pendingEntries))
}

/**
 * Run one lane's overlay translation through its registered adapter.
 *
 * Returns `{lane, locale, mode, status, pendingCount, pending, writtenPaths,
 * report}`. `status: 'incomplete'` means the apply run left pending keys: the
 * adapter wrote nothing into the lane meta tree and the evidence files in
 * `outDir` are the retained record.
 */
async function runOverlayTranslation({
    lane,
    locale,
    mode = 'report',
    budgetUsd = DEFAULT_BUDGET_USD,
    maxItems = DEFAULT_MAX_ITEMS,
    estimateUsdPerItem = DEFAULT_ESTIMATE_USD_PER_ITEM,
    metaRoot = null,
    outDir,
    cacheFile = null,
    env = process.env,
    createClient = null,
    now = new Date(),
    adapters = null,
} = {}) {
    assertCloudOnlyLane(lane)
    if (!SUPPORTED_LOCALES.includes(locale)) {
        throw fail('OVERLAY_LOCALE_UNSUPPORTED', `locale must be one of ${SUPPORTED_LOCALES.join(', ')}`)
    }
    if (!RUNNER_MODES.includes(mode)) {
        throw fail('OVERLAY_MODE_UNSUPPORTED', `mode must be one of ${RUNNER_MODES.join(', ')}; the standalone runner does not expose staging modes`)
    }
    if (!outDir) {
        throw fail('OVERLAY_OUT_DIR_REQUIRED', 'pass an evidence --out-dir')
    }
    const adapter = resolveAdapter(lane, adapters)
    // Cross-run persistence: reload the retained translation cache (accepted
    // keys are reused without model calls) and persist the post-run cache —
    // including after an incomplete run, so convergence never loses work.
    const effectiveCacheFile = cacheFile ?? path.join(outDir, 'translation-cache.json')
    let cache = {schemaVersion: '1.0', entries: {}}
    try {
        cache = readTranslationCacheFile(effectiveCacheFile)
    } catch (error) {
        if (error.code !== 'ENOENT') throw error
    }
    const translation = {
        env,
        createClient,
        totalBudgetUsd: budgetUsd,
        limits: {maxItems},
        estimateCostUsd: ({batch}) => (Array.isArray(batch) ? batch.length : 0) * estimateUsdPerItem,
        cache,
    }
    const run = await adapter.runLaneOverlay({locale, mode, metaRoot, translation})
    if (run.cache) {
        fs.mkdirSync(path.dirname(path.resolve(effectiveCacheFile)), {recursive: true})
        fs.writeFileSync(effectiveCacheFile, serializeTranslationCache(run.cache))
    }
    const report = {
        schemaVersion: '1.0',
        lane,
        locale,
        mode,
        status: run.status,
        pendingCount: run.pendingCount,
        ...(run.pendingEnglishReview !== undefined ? {pendingEnglishReview: run.pendingEnglishReview} : {}),
        budgetUsd,
        maxItems,
        estimateUsdPerItem,
        generatedAt: now.toISOString(),
        writtenPaths: run.writtenPaths ?? [],
        ...(run.pendingEntries ? {pendingEntries: run.pendingEntries} : {}),
    }
    writeEvidence(outDir, report, run.pending ?? [], run.pendingEntries ?? [])
    return {
        lane,
        locale,
        mode,
        status: run.status,
        pendingCount: run.pendingCount,
        pending: run.pending ?? [],
        pendingEntries: run.pendingEntries ?? [],
        writtenPaths: report.writtenPaths,
        report,
    }
}

function usage() {
    return `Usage: translate-overlay.js --lane <rest|cli|terraform|cloud-sdk> --locale <zh-CN|ja-JP> [--mode report|apply] [--budget-usd N] [--max-items N] [--meta-root DIR] [--cache-file PATH] --out-dir DIR

Modes: report lists the exact pending keys without model calls or repo writes;
apply runs the paid translation and writes the lane overlay, failing closed
while any key is pending. The budget cap binds on a conservative per-item
planning estimate (the shared gateway returns no usage metrics; default rate
$0.005/item — the max-items cap is the hard item ceiling). Evidence
(run-report.json / run-report.md) is always written to --out-dir. Exit codes:
0 reported/complete, 1 incomplete, 2 usage or guard failure.
`
}

function defaultCreateClient(wiring) {
    const {createGatewayClient} = require(path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'gateway-client'))
    return createGatewayClient({...wiring, fetchImpl: globalThis.fetch})
}

async function main(argv, {adapters = null, env = process.env, createClient = defaultCreateClient} = {}) {
    let args
    try {
        args = parseOverlayArgs(argv)
    } catch (error) {
        process.stderr.write(`${error.message}\n`)
        return 2
    }
    if (args.help) {
        process.stdout.write(usage())
        return 0
    }
    try {
        const result = await runOverlayTranslation({...args, env, createClient, adapters})
        process.stdout.write(`${renderReportMarkdown(result.report, result.pending, result.pendingEntries)}\n`)
        return result.status === 'incomplete' ? 1 : 0
    } catch (error) {
        process.stderr.write(`${error.message}\n`)
        return 2
    }
}

module.exports = {
    DEFAULT_BUDGET_USD,
    DEFAULT_ESTIMATE_USD_PER_ITEM,
    DEFAULT_MAX_ITEMS,
    RUNNER_MODES,
    main,
    parseOverlayArgs,
    runOverlayTranslation,
}

if (require.main === module) {
    main(process.argv.slice(2)).then(code => {
        process.exitCode = code
    })
}
