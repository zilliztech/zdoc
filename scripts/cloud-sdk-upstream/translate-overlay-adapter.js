'use strict'

// Cloud-sdk adapter for the standalone overlay translation runner (design:
// .claude/specs/2026-12-23-reference-translate-overlay-design.md). It drives
// the lane's existing P3b translation module (`runCloudSdkTranslation` with
// full scope) directly against the committed meta tree — no upstream
// extraction, no skeleton writes, no release-tag coupling — and maps the
// module's report onto the runner's adapter contract.
//
// The P3b module writes the overlay + provenance sidecar itself in apply
// mode; the adapter snapshots both files before the run and restores them
// when the run is incomplete, so the committed tree stays byte-identical on
// failure (the same fail-closed contract the terraform adapter enforces).
// Pending entries keep their stage reasons (`pending-english-review` keys
// name the curation work that must land before translation can proceed).

const fs = require('node:fs')
const path = require('node:path')

const CLOUD_SDK_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk')
const DEFAULT_META_DIR = path.join(CLOUD_SDK_ROOT, 'meta')

const {
  FULL_SCOPE,
  TRANSLATION_LOCALES,
  overlayPath,
  provenancePath,
  runCloudSdkTranslation,
} = require(path.join(CLOUD_SDK_ROOT, 'upstream', 'cloudSdkTranslation'))

const {loadLaneConfig, laneConfigPath} = require(path.join(CLOUD_SDK_ROOT, '..', 'common', 'upstream', 'lane-config'))

const ADAPTER_MODES = Object.freeze(['report', 'apply'])

function fail(code, message) {
    const error = new Error(`${code}: ${message}`)
    error.code = code
    throw error
}

function readIfExists(filePath) {
    try {
        return fs.readFileSync(filePath, 'utf8')
    } catch (error) {
        if (error.code === 'ENOENT') return null
        throw error
    }
}

function restoreAtomic(filePath, content) {
    const temporary = `${filePath}.tmp-${process.pid}`
    fs.mkdirSync(path.dirname(filePath), {recursive: true})
    fs.writeFileSync(temporary, content)
    fs.renameSync(temporary, filePath)
}

function writtenPath(filePath, metaDir) {
    const repoRoot = path.join(__dirname, '..', '..')
    const repoPrefix = `${repoRoot}${path.sep}`
    if (filePath.startsWith(repoPrefix)) return path.relative(repoRoot, filePath)
    return path.relative(metaDir, filePath)
}

/**
 * Run one locale of the cloud-sdk P3b translation on committed state.
 *
 * Returns `{lane, locale, mode, status, pendingCount, pending, pendingEntries,
 * writtenPaths, cache}` per the runner's adapter contract. `status` is
 * `reported` (report mode, zero model calls), `complete` (apply wrote the
 * overlay + provenance) or `incomplete` (apply failed closed, the pre-run
 * bytes restored). `writtenPaths` are repo-relative when the meta tree lives
 * inside the repository, meta-root-relative otherwise.
 */
async function runLaneOverlay({locale, mode, metaRoot = null, translation = {}} = {}) {
    if (!TRANSLATION_LOCALES.includes(locale)) {
        fail('CLOUD_SDK_TRANSLATION_LOCALE_UNSUPPORTED', `${JSON.stringify(locale)} is not one of ${TRANSLATION_LOCALES.join(', ')}`)
    }
    if (!ADAPTER_MODES.includes(mode)) {
        fail('CLOUD_SDK_TRANSLATION_MODE_UNSUPPORTED', `the overlay adapter supports ${ADAPTER_MODES.join(' and ')}, got ${JSON.stringify(mode)}`)
    }
    const metaDir = metaRoot ?? DEFAULT_META_DIR
    const overlayFile = overlayPath(metaDir, locale)
    const provenanceFile = provenancePath(metaDir, locale)
    const snapshot = {overlay: readIfExists(overlayFile), provenance: readIfExists(provenanceFile)}
    const lane = loadLaneConfig(laneConfigPath('cloud-sdk'), {expectedId: 'cloud-sdk'})
    const run = await runCloudSdkTranslation({
        metaDir, locale, translationScope: FULL_SCOPE, mode, ...translation,
        limits: {deadlineMs: lane.translation.p3b.deadline_ms, ...translation.limits},
    })
    const pending = run.pending
    // The final inventory describes missing content. Prefer the execution reason for retries.
    const unresolved = new Map((run.result.unresolved ?? []).map(item => [item.key, item.reason]))
    const pendingEntries = (pending.pending ?? []).map(entry => ({
        label: entry.key,
        reason: unresolved.get(entry.key) ?? entry.reason ?? 'pending',
        ...(entry.detail ? {detail: entry.detail} : {}),
    }))
    const pendingEnglishReview = pendingEntries.filter(entry => entry.reason === 'pending-english-review').length
    if (mode === 'apply' && pending.complete !== true) {
        // Fail closed: restore the pre-run bytes so the committed tree stays
        // byte-identical (the module already wrote a partial overlay).
        if (snapshot.overlay === null) fs.rmSync(overlayFile, {force: true})
        else restoreAtomic(overlayFile, snapshot.overlay)
        if (snapshot.provenance === null) fs.rmSync(provenanceFile, {force: true})
        else restoreAtomic(provenanceFile, snapshot.provenance)
        return {
            lane: 'cloud-sdk',
            locale,
            mode,
            status: 'incomplete',
            pendingEnglishReview,
            pendingCount: pending.pending.length,
            pending: [...new Set(pendingEntries.map(entry => entry.label))].sort(),
            pendingEntries,
            deadline: run.result.runtime?.deadline,
            writtenPaths: [],
            cache: run.cache ?? null,
        }
    }
    if (mode === 'apply') {
        return {
            lane: 'cloud-sdk',
            locale,
            mode,
            status: 'complete',
            pendingCount: 0,
            pending: [],
            writtenPaths: [writtenPath(overlayFile, metaDir), writtenPath(provenanceFile, metaDir)],
            cache: run.cache ?? null,
        }
    }
    return {
        lane: 'cloud-sdk',
        locale,
        mode,
        status: 'reported',
        pendingEnglishReview,
        pendingCount: pending.pending.length,
        pending: [...new Set(pendingEntries.map(entry => entry.label))].sort(),
        pendingEntries,
        writtenPaths: [],
    }
}

module.exports = {
    runLaneOverlay,
}
