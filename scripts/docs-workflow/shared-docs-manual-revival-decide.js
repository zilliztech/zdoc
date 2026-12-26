#!/usr/bin/env node
'use strict'

// Advisory decide stage for L1 deferred-addition revival PRs. A revival run carries
// no fresh upstream diff, so the normal decide stage's `laneReport.addedPending` is
// empty. This stage derives the exact pending set the snapshot-only staging gate
// will re-propose (ledger + decision state + manual exclusions), feeds it to the
// real advisory decide stage against the reviewed upstream pin, and stages a copy
// of the ledger for the deterministic proposal merge. Nothing here writes the
// group's ledger, manual, snapshot or lock.

const fs = require('node:fs')
const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { loadTypeScript } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'load-typescript'))
const { buildManualSnapshotItems } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'shared-docs-manual-adjudication'))
const { readAdjudication } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'cloud-adjudication-state'))
const { mergeCanonicalIntoAdjudicationState } = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'shared-docs-decisions'))
const { decideManualAdditions } = require('./shared-docs-manual-decide')
const { parseArgs } = require('../rest-upstream/decide-batches')

function usage() {
    return 'Usage: node scripts/docs-workflow/shared-docs-manual-revival-decide.js --shared-docs <dir> --lane-report <report.json> --repo <upstream-clone> --out <dir> --base-url <url> --api-key-env <NAME> --model <id>'
}

function fail(message) {
    throw new Error(message)
}

function loadAdjudicationState({ groupDir, group }) {
    let state = readAdjudication({ groupDir, group, mode: 'shared-page' }).state
    try {
        const merged = mergeCanonicalIntoAdjudicationState({
            groupDir,
            group,
            mode: 'shared-page',
            snapshot: { decisions: state.decisions },
        })
        state = { ...state, decisions: merged.decisions }
    } catch {
        // Missing/unreadable canonical stores are handled by the adjudication reader;
        // the legacy snapshot state remains authoritative for this builder.
    }
    return state
}

async function planRevivalAdvisory({
    sharedDocsPath, laneReportPath, repoPath, outDir,
    baseUrl, apiKeyEnv, model, fetchImpl, missingKeyPolicy = null,
} = {}) {
    if (!sharedDocsPath || !laneReportPath || !repoPath || !outDir || !baseUrl || !apiKeyEnv || !model) fail(usage())
    const group = path.basename(path.resolve(sharedDocsPath))
    const groupDir = path.resolve(sharedDocsPath)
    const resolvedOutDir = path.resolve(outDir)
    fs.mkdirSync(resolvedOutDir, { recursive: true })

    const laneReport = JSON.parse(fs.readFileSync(laneReportPath, 'utf8'))
    const manualText = fs.readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8')
    const ledgerPath = path.join(groupDir, 'ledger.json')
    const ledgerText = fs.existsSync(ledgerPath) ? fs.readFileSync(ledgerPath, 'utf8') : undefined
    const state = loadAdjudicationState({ groupDir, group })
    // The deterministic proposal merge never overwrites an entry that already carries
    // a proposal, and the revival snapshot already has its metadata draft. Only ask
    // the advisory stage about surviving deferred pages with no proposal at all.
    const ledgerByFile = new Map(ledgerText ? JSON.parse(ledgerText).entries.map(entry => [entry.file, entry]) : [])
    const items = buildManualSnapshotItems({ groupDir, group, manualText, ledgerText, laneReport, state })
        .filter(item => ledgerByFile.get(item.page)?.proposal === undefined)

    // The lane report describes an up-to-date run with no fresh diff. Override its
    // pending set with the revived ledger items so the ordinary decide stage sees
    // exactly the pages that will appear in the revival snapshot.
    const revivalReport = {
        ...laneReport,
        blocked: false,
        upToDate: false,
        addedPending: items.map(item => item.page),
    }
    const revivalReportPath = path.join(resolvedOutDir, 'revival-report.json')
    fs.writeFileSync(revivalReportPath, `${JSON.stringify(revivalReport, null, 2)}\n`)
    const stagedLedgerPath = path.join(resolvedOutDir, 'revival-ledger.json')
    fs.writeFileSync(stagedLedgerPath, ledgerText ?? `${JSON.stringify({ schema_version: 1, entries: [] }, null, 2)}\n`)

    const result = await decideManualAdditions({
        laneReportPath: revivalReportPath,
        sharedDocsPath,
        repoPath,
        outPath: path.join(resolvedOutDir, 'revival-proposals.jsonl'),
        reportPath: path.join(resolvedOutDir, 'revival-decide-report.json'),
        baseUrl,
        apiKeyEnv,
        model,
        fetchImpl,
        missingKeyPolicy,
    })
    return { summary: result.summary, revivalReportPath, stagedLedgerPath }
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    await planRevivalAdvisory({
        sharedDocsPath: args.get('shared-docs'),
        laneReportPath: args.get('lane-report'),
        repoPath: args.get('repo'),
        outDir: args.get('out'),
        baseUrl: args.get('base-url'),
        apiKeyEnv: args.get('api-key-env'),
        model: args.get('model'),
    })
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = { planRevivalAdvisory }
