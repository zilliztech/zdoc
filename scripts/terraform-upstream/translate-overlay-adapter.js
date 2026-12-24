'use strict'

// Terraform adapter for the standalone overlay translation runner (design:
// .claude/specs/2026-12-23-reference-translate-overlay-design.md). It drives
// the lane's existing translation module directly against the committed meta
// tree — no upstream extraction, no lock/skeleton writes, no bump coupling —
// and mirrors the reconcile call site's per-locale flow: load the committed
// pages plus the locale's overlay and provenance sidecar, run the shared
// translation stage, and write `i18n/<locale>.json` +
// `i18n/<locale>.provenance.json` only when an apply run is complete.
//
// An incomplete apply is fail-closed: nothing is written into the lane meta
// tree, other locales' artifacts are never touched, and the pending keys are
// returned to the runner for evidence retention in its own out-dir.

const fs = require('node:fs')
const path = require('node:path')

const TERRAFORM_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'terraform')
const DEFAULT_META_ROOT = path.join(TERRAFORM_ROOT, 'meta')

const {
    collectTerraformTranslationState,
    pendingLabelsFromArtifact,
    provenancePathFor,
    readProvenanceFile,
    runTerraformTranslation,
    TERRAFORM_TRANSLATION_LOCALES,
} = require(path.join(TERRAFORM_ROOT, 'upstream', 'terraformTranslation'))
const {loadPages} = require(path.join(TERRAFORM_ROOT, 'terraformFragments'))

const ADAPTER_MODES = Object.freeze(['report', 'apply'])

function fail(code, message) {
    const error = new Error(`${code}: ${message}`)
    error.code = code
    throw error
}

function readJsonIfExists(filePath) {
    try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'))
    } catch (error) {
        if (error.code === 'ENOENT') return null
        throw error
    }
}

function writeJsonAtomic(filePath, value) {
    const temporary = `${filePath}.tmp-${process.pid}`
    fs.mkdirSync(path.dirname(filePath), {recursive: true})
    fs.writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`)
    fs.renameSync(temporary, filePath)
}

function writtenPath(filePath, metaRoot) {
    const repoRoot = path.join(__dirname, '..', '..')
    const repoPrefix = `${repoRoot}${path.sep}`
    if (filePath.startsWith(repoPrefix)) return path.relative(repoRoot, filePath)
    return path.relative(metaRoot, filePath)
}

/**
 * Run one locale of the Terraform overlay translation on committed state.
 *
 * Returns `{lane, locale, mode, status, pendingCount, pending, writtenPaths,
 * overlay?, provenance?}` per the runner's adapter contract. `status` is
 * `reported` (report mode, zero model calls), `complete` (apply wrote the
 * overlay + provenance) or `incomplete` (apply failed closed, nothing
 * written). `writtenPaths` are repo-relative when the meta tree lives inside
 * the repository, meta-root-relative otherwise.
 */
async function runLaneOverlay({locale, mode, metaRoot = null, translation = {}} = {}) {
    if (!TERRAFORM_TRANSLATION_LOCALES.includes(locale)) {
        fail('TERRAFORM_TRANSLATION_LOCALE_UNSUPPORTED', `${JSON.stringify(locale)} is not one of ${TERRAFORM_TRANSLATION_LOCALES.join(', ')}`)
    }
    if (!ADAPTER_MODES.includes(mode)) {
        fail('TERRAFORM_TRANSLATION_MODE_UNSUPPORTED', `the overlay adapter supports ${ADAPTER_MODES.join(' and ')}, got ${JSON.stringify(mode)}`)
    }
    const root = metaRoot ?? DEFAULT_META_ROOT
    const {pages} = loadPages(root)
    const translations = readJsonIfExists(path.join(root, 'i18n', `${locale}.json`))
    const provenanceState = readProvenanceFile(provenancePathFor(root, locale), {locale})
    try {
        const run = await runTerraformTranslation({
            pages,
            translations,
            provenanceState,
            mode,
            changedKeys: [],
            locale,
            ...translation,
        })
        if (mode === 'apply') {
            const overlayPath = path.join(root, 'i18n', `${locale}.json`)
            const provenancePath = provenancePathFor(root, locale)
            writeJsonAtomic(overlayPath, run.overlay)
            writeJsonAtomic(provenancePath, run.provenance)
            return {
                lane: 'terraform',
                locale,
                mode,
                status: 'complete',
                pendingCount: 0,
                pending: [],
                writtenPaths: [writtenPath(overlayPath, root), writtenPath(provenancePath, root)],
                overlay: run.overlay,
                provenance: run.provenance,
                cache: run.result?.stage?.cache ?? null,
            }
        }
        return {
            lane: 'terraform',
            locale,
            mode,
            status: 'reported',
            pendingCount: run.result?.gate?.pendingCount ?? run.pendingTranslations.length,
            pending: run.pendingTranslations,
            writtenPaths: [],
        }
    } catch (error) {
        if (error.code === 'TRANSLATION_INCOMPLETE') {
            const state = collectTerraformTranslationState({pages, translations, provenanceState, changedKeys: [], locale})
            // The stage's recomputed pending artifact carries plan-era reasons
            // ('missing'); the runtime's unresolved entries carry the
            // execution reasons ('omitted-by-model', 'validation-failed' with
            // the validator detail). Prefer the runtime reason per key so the
            // run evidence is self-explaining.
            const unresolvedByKey = new Map((error.stage?.unresolved ?? []).map(entry => [entry.id ?? entry.key, entry]))
            const pendingEntries = []
            const seenRows = new Set()
            for (const entry of error.pending?.pending ?? []) {
                const descriptor = state.keyMap.get(entry.key)
                const runtime = unresolvedByKey.get(entry.key)
                const detail = runtime?.detail ?? entry.detail ?? null
                const row = {
                    label: descriptor?.label ?? entry.key,
                    reason: runtime?.reason ?? entry.reason ?? 'pending',
                    ...(detail ? {detail} : {}),
                }
                // Per-key rows can share a label (label-deduped identity keys
                // like `description:Resource ID` and `description:Resource ID
                // [description]`); the evidence dedupes identical rows.
                const rowKey = `${row.label}\u0000${row.reason}\u0000${row.detail ?? ''}`
                if (seenRows.has(rowKey)) continue
                seenRows.add(rowKey)
                pendingEntries.push(row)
            }
            return {
                lane: 'terraform',
                locale,
                mode,
                status: 'incomplete',
                pendingCount: error.gate?.pendingCount ?? 0,
                pending: pendingLabelsFromArtifact(state, error.pending),
                pendingEntries,
                writtenPaths: [],
                cache: error.stage?.cache ?? null,
            }
        }
        throw error
    }
}

module.exports = {
    runLaneOverlay,
}
