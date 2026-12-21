#!/usr/bin/env node
'use strict'

// Retained-artifact replay harness for the shared-docs layer-2 cloud-pages lane (US-05).
//
// A refresh workflow run uploads `cloud-pages-out/` (the advisory proposals document, the
// propose report, the staging report and the coverage audit). This harness replays the
// deterministic staging/lock step from that retained artifact against an isolated copy of the
// group, with no model call and no network access, so a partial install (one watcher staged,
// another quarantined/un-staged) can be reproduced and inspected without touching the real
// checkout. The retained artifact format is the one the workflow already uploads:
//
//   <artifact-root>/cloud-pages-proposals.json
//   <artifact-root>/cloud-pages-propose-report.json
//
// or the same two files under `<artifact-root>/cloud-pages-out/`. The replay never mutates the
// source group directory; it copies it under `<work-root>/shared-docs/<group>` and runs the same
// `stageCloudPages` writer the lane uses, then reports lock before/after, staged counts and
// pending ranges. With `--evidence-root`, a deterministic JSON evidence report is written there.

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const { parseArgs } = require('../rest-upstream/decide-batches')
const { stageCloudPages, STAGE_MODES } = require('./shared-docs-cloud-pages-stage')

const REPORT_FILE = 'shared-docs-cloud-pages-replay-report.json'
const PROPOSALS_FILE = 'cloud-pages-proposals.json'
const PROPOSE_REPORT_FILE = 'cloud-pages-propose-report.json'

function fail(message) {
    throw new Error(message)
}

function sha256File(file) {
    return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}

function artifactFile(artifactRoot, name) {
    const root = path.resolve(artifactRoot)
    for (const candidate of [path.join(root, name), path.join(root, 'cloud-pages-out', name)]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate
    }
    fail(`retained artifact is missing ${name} under ${root} (or ${path.join(root, 'cloud-pages-out')})`)
}

function resolveArtifactFiles(artifactRoot) {
    const proposalsPath = artifactFile(artifactRoot, PROPOSALS_FILE)
    const reportPath = artifactFile(artifactRoot, PROPOSE_REPORT_FILE)
    return { proposalsPath, reportPath }
}

/**
 * Replay one retained artifact against an isolated copy of `groupDir`. Returns the staging
 * report plus the lock before/after bytes and input hashes; `mode` defaults to `apply`, which
 * writes the staged tree+lock into the isolated copy exactly as delivery would commit them.
 */
async function replaySharedDocsCloudPages({
    artifactRoot,
    groupDir,
    workRoot,
    mode = 'apply',
    prHead = '0'.repeat(40),
    evidenceRoot = undefined,
} = {}) {
    if (!artifactRoot || !groupDir || !workRoot) {
        fail('Usage: node scripts/docs-workflow/replay-shared-docs-cloud-pages.js --artifact-root <dir> --group-dir <groupDir> --work-root <dir> [--mode apply|stage|report] [--pr-head <sha>] [--evidence-root <dir>]')
    }
    if (!STAGE_MODES.includes(mode)) fail(`--mode must be one of ${STAGE_MODES.join(', ')}; got ${JSON.stringify(mode)}`)
    if (!/^[a-f0-9]{40}$/.test(prHead)) fail('--pr-head must be a complete lowercase 40-char commit SHA')
    const sourceGroup = path.resolve(groupDir)
    if (!fs.existsSync(path.join(sourceGroup, 'manual.yaml'))) fail(`${groupDir} is not a manual-layout group: manual.yaml is missing`)
    if (!fs.existsSync(path.join(sourceGroup, 'cloud-source.yaml'))) fail(`${groupDir} has no cloud-source.yaml; it is not a layer-2 cloud-pages group`)
    const resolvedWork = path.resolve(workRoot)
    if (resolvedWork === sourceGroup || resolvedWork.startsWith(`${sourceGroup}${path.sep}`)
        || sourceGroup.startsWith(`${resolvedWork}${path.sep}`)) {
        fail('--work-root must be a separate directory from --group-dir; the replay must not mutate the source group')
    }
    const groupName = path.basename(sourceGroup)
    const { proposalsPath, reportPath } = resolveArtifactFiles(artifactRoot)
    const lockFile = path.join(sourceGroup, 'cloud-source.lock.yaml')
    if (!fs.existsSync(lockFile)) fail(`${groupDir} has no cloud-source.lock.yaml`)
    const lockBefore = fs.readFileSync(lockFile, 'utf8')
    const inputs = {
        proposals: { path: proposalsPath, sha256: sha256File(proposalsPath) },
        report: { path: reportPath, sha256: sha256File(reportPath) },
        lock_before_sha256: sha256File(lockFile),
    }

    const replayGroup = path.join(resolvedWork, 'shared-docs', groupName)
    fs.rmSync(replayGroup, { recursive: true, force: true })
    fs.mkdirSync(path.dirname(replayGroup), { recursive: true })
    fs.cpSync(sourceGroup, replayGroup, { recursive: true, dereference: true })
    const outDir = path.join(resolvedWork, 'out')
    const staged = await stageCloudPages({
        proposalsPath,
        reportPath,
        sharedDocsPath: replayGroup,
        outDir,
        mode,
        prHead,
    })
    const replayLockFile = path.join(replayGroup, 'cloud-source.lock.yaml')
    const lockAfter = fs.readFileSync(replayLockFile, 'utf8')
    const report = {
        schema_version: 1,
        kind: 'shared-docs-cloud-pages-l2-replay',
        artifact_root: path.resolve(artifactRoot),
        group: groupName,
        mode,
        inputs,
        counts: staged.report.counts,
        stage: staged.report.stage,
        lock: {
            changed: lockBefore !== lockAfter,
            advanced: staged.report.lock.advanced,
            before: lockBefore,
            after: lockAfter,
            pending: staged.report.lock.pending,
            watchers: staged.report.lock.watchers,
        },
        staged: staged.report.staged,
        not_staged: staged.report.not_staged,
        new_pages: staged.report.new_pages,
        staging_report: staged.jsonPath,
        staging_markdown: staged.markdownPath,
    }
    if (evidenceRoot !== undefined) {
        const evidenceDir = path.resolve(evidenceRoot)
        fs.mkdirSync(evidenceDir, { recursive: true })
        const evidencePath = path.join(evidenceDir, REPORT_FILE)
        fs.writeFileSync(evidencePath, `${JSON.stringify(report, null, 2)}\n`)
        report.evidence_path = evidencePath
    }
    return report
}

function usage() {
    return 'Usage: node scripts/docs-workflow/replay-shared-docs-cloud-pages.js --artifact-root <dir> --group-dir <groupDir> --work-root <dir> [--mode apply|stage|report] [--pr-head <sha>] [--evidence-root <dir>]'
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    if (args.has('help')) {
        process.stdout.write(`${usage()}\n`)
        return
    }
    const known = new Set(['artifact-root', 'group-dir', 'work-root', 'mode', 'pr-head', 'evidence-root', 'help'])
    for (const key of args.keys()) if (!known.has(key)) fail(`${usage()}\nunknown option: --${key}`)
    const report = await replaySharedDocsCloudPages({
        artifactRoot: args.get('artifact-root'),
        groupDir: args.get('group-dir'),
        workRoot: args.get('work-root'),
        mode: args.get('mode') ?? 'apply',
        prHead: args.get('pr-head') ?? '0'.repeat(40),
        evidenceRoot: args.get('evidence-root'),
    })
    console.log(`cloud-pages L2 replay (${report.mode}): staged=${report.counts.staged} new_pages=${report.counts.new_pages} not_staged=${report.counts.not_staged} lock_changed=${report.lock.changed} pending=${report.lock.pending.length}`)
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {
    replaySharedDocsCloudPages,
    resolveArtifactFiles,
    REPORT_FILE,
}
