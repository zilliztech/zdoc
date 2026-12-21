'use strict'

// Terraform zh-CN translation adapter on top of the shared translation stage
// (US-08C / PR-8b, D1).
//
// The Terraform overlay (`meta/i18n/zh-CN.json`) keeps its existing full
// `{locale, summaries, descriptions}` format. Missing or changed zh-CN keys
// (page summaries keyed by slug, attribute descriptions keyed by the English
// source string) are completed by the shared translation stage in the same
// refresh/PR: `report` lists the exact pending keys, `stage`/`apply`/`publish`
// fail closed while any key is pending. Existing reviewed translations are
// preserved; keys no longer referenced by any staged page are removed from the
// staged overlay. ja-JP is not part of this lane and is untouched.

const path = require('node:path')

const {walkAttributes} = require('../terraformFragments')
const {runLaneTranslation} = require('../../common/upstream/lane-translation')
const {sha256Hex} = require('../../common/upstream/translation-stage')

const TERRAFORM_TRANSLATION_LANE = 'terraform'
const TERRAFORM_TRANSLATION_SCOPE = 'full'
const TERRAFORM_TRANSLATION_LOCALE = 'zh-CN'
const PROVENANCE_FILE = 'zh-CN.provenance.json'

function fail(code, message) {
    const error = new Error(`${code}: ${message}`)
    error.code = code
    return error
}

function nonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function readProvenanceFile(filePath, {required = false} = {}) {
    const fs = require('node:fs')
    if (!fs.existsSync(filePath)) {
        if (required) fail('TERRAFORM_TRANSLATION_PROVENANCE_MISSING', filePath)
        return null
    }
    let parsed
    try {
        parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
    } catch (error) {
        fail('TERRAFORM_TRANSLATION_PROVENANCE_INVALID', `${filePath}: ${error.message}`)
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        fail('TERRAFORM_TRANSLATION_PROVENANCE_INVALID', `${filePath}: expected an object`)
    }
    if (parsed.locale !== undefined && parsed.locale !== TERRAFORM_TRANSLATION_LOCALE) {
        fail('TERRAFORM_TRANSLATION_PROVENANCE_INVALID', `${filePath}: locale ${parsed.locale}`)
    }
    return parsed
}

function provenanceRecord(provenanceState, type, target) {
    const group = type === 'summary' ? provenanceState?.summaries : provenanceState?.descriptions
    const entry = group && typeof group === 'object' ? group[target] : null
    if (typeof entry === 'string') return {sourceHash: null, provenance: entry}
    if (entry && typeof entry === 'object') {
        return {
            sourceHash: typeof entry.sourceHash === 'string' ? entry.sourceHash : null,
            provenance: ['reviewed', 'translated', 'seed', 'pending'].includes(entry.provenance) ? entry.provenance : 'reviewed',
        }
    }
    return {sourceHash: null, provenance: 'reviewed'}
}

function pageDescriptions(pages) {
    const descriptions = []
    const seen = new Set()
    for (const page of pages) {
        walkAttributes([...(page.attributes ?? []), ...(page.blocks ?? [])], attribute => {
            if (typeof attribute.description === 'string' && attribute.description.trim() !== '' && !seen.has(attribute.description)) {
                seen.add(attribute.description)
                descriptions.push(attribute.description)
            }
        })
    }
    return descriptions
}

/** Collect zh-CN source entries, existing translations, cleaned overlay and
 * provenance from the staged Terraform pages and overlay. */
function collectTerraformTranslationState({pages, translations = null, provenanceState = null, changedKeys = []} = {}) {
    if (!Array.isArray(pages)) fail('TERRAFORM_TRANSLATION_PAGES_REQUIRED', 'pages must be an array')
    const summaries = translations?.summaries && typeof translations.summaries === 'object' ? translations.summaries : {}
    const descriptions = translations?.descriptions && typeof translations.descriptions === 'object' ? translations.descriptions : {}
    const slugs = new Set(pages.map(page => page.slug))
    const referencedDescriptions = pageDescriptions(pages)
    const referencedSet = new Set(referencedDescriptions)

    const cleanedSummaries = {}
    const removedSummaries = []
    for (const [slug, value] of Object.entries(summaries)) {
        if (!slugs.has(slug)) {
            removedSummaries.push(slug)
            continue
        }
        if (typeof value === 'string' && value.trim() !== '') cleanedSummaries[slug] = value
    }
    const cleanedDescriptions = {}
    const removedDescriptions = []
    for (const [source, value] of Object.entries(descriptions)) {
        if (!referencedSet.has(source)) {
            removedDescriptions.push(source)
            continue
        }
        if (typeof value === 'string' && value.trim() !== '') cleanedDescriptions[source] = value
    }

    const descriptors = []
    const keyMap = new Map()
    const usedKeys = new Set()
    const makeKey = (base, type, target) => {
        let key = base
        let suffix = 2
        while (usedKeys.has(key)) {
            key = `${base} [${type === 'summary' ? 'summary' : 'description'}${suffix > 2 ? ` ${suffix}` : ''}]`
            suffix += 1
        }
        usedKeys.add(key)
        keyMap.set(key, {type, target, label: base})
        return key
    }
    for (const page of pages) {
        const key = makeKey(`${page.slug} summary`, 'summary', page.slug)
        descriptors.push({key, type: 'summary', target: page.slug, label: `${page.slug} summary`, sourceText: page.summary})
    }
    for (const source of referencedDescriptions) {
        // Translation stage keys are trimmed by the shared stage; prefix and
        // trim the source label so a description with trailing whitespace
        // still matches its existing translation while the legacy pending
        // label keeps the raw source text.
        const key = makeKey(`description:${source.trim()}`, 'description', source)
        descriptors.push({key, type: 'description', target: source, label: source, sourceText: source})
    }

    const sourceEntries = []
    const existingTranslations = {}
    const provenanceByKey = {}
    const normalizedChanged = new Set(changedKeys ?? [])
    for (const descriptor of descriptors) {
        const {key, type, target, sourceText} = descriptor
        sourceEntries.push({key, text: sourceText, sourceHash: sha256Hex(sourceText)})
        const existingValue = type === 'summary' ? cleanedSummaries[target] : cleanedDescriptions[target]
        if (typeof existingValue === 'string' && existingValue.trim() !== '') {
            existingTranslations[key] = existingValue
            const record = provenanceRecord(provenanceState, type, target)
            const hashMatches = record.sourceHash === null
                || (type === 'description' ? record.sourceHash === sha256Hex(target) : record.sourceHash === sha256Hex(sourceText))
            if (!hashMatches) normalizedChanged.add(key)
            provenanceByKey[key] = record.provenance
        }
    }

    const provenanceByTarget = {
        summaries: Object.fromEntries(pages.map(page => [page.slug, provenanceRecord(provenanceState, 'summary', page.slug).provenance])),
        descriptions: Object.fromEntries(referencedDescriptions.map(source => [source, provenanceRecord(provenanceState, 'description', source).provenance])),
    }

    return {
        descriptors,
        keyMap,
        sourceEntries,
        existingTranslations,
        provenanceByKey,
        changedKeys: [...normalizedChanged].sort(),
        workingOverlay: {
            locale: TERRAFORM_TRANSLATION_LOCALE,
            summaries: cleanedSummaries,
            descriptions: cleanedDescriptions,
        },
        removedKeys: {
            summaries: removedSummaries.sort(),
            descriptions: removedDescriptions.sort(),
        },
        provenanceByTarget,
        pages,
    }
}

function applyTerraformTranslationAccepted(state, accepted = []) {
    let applied = 0
    for (const entry of accepted) {
        const descriptor = state.keyMap.get(entry.key)
        if (!descriptor) continue
        const translation = typeof entry.translation === 'string' ? entry.translation : entry.text
        if (typeof translation !== 'string' || translation.length === 0) continue
        if (descriptor.type === 'summary') {
            state.workingOverlay.summaries[descriptor.target] = translation
            state.provenanceByTarget.summaries[descriptor.target] = entry.provenance === 'reviewed' ? 'reviewed' : 'translated'
        } else {
            state.workingOverlay.descriptions[descriptor.target] = translation
            state.provenanceByTarget.descriptions[descriptor.target] = entry.provenance === 'reviewed' ? 'reviewed' : 'translated'
        }
        applied += 1
    }
    return applied
}

function buildTerraformProvenance(state) {
    const summaries = {}
    const descriptions = {}
    for (const page of state.pages) {
        summaries[page.slug] = {
            sourceHash: sha256Hex(page.summary),
            provenance: state.provenanceByTarget.summaries[page.slug] ?? 'translated',
        }
    }
    for (const source of pageDescriptions(state.pages)) {
        descriptions[source] = {
            sourceHash: sha256Hex(source),
            provenance: state.provenanceByTarget.descriptions[source] ?? 'translated',
        }
    }
    return {
        schemaVersion: '1.0',
        locale: TERRAFORM_TRANSLATION_LOCALE,
        summaries,
        descriptions,
    }
}

function pendingLabelsFromArtifact(state, artifact) {
    const labels = []
    for (const entry of artifact?.pending ?? []) {
        const descriptor = state.keyMap.get(entry.key)
        labels.push(descriptor?.label ?? entry.key)
    }
    return [...new Set(labels)].sort()
}

async function runTerraformTranslation({
    pages,
    translations = null,
    provenanceState = null,
    mode = 'report',
    changedKeys = [],
    ...translationOptions
} = {}) {
    const state = collectTerraformTranslationState({pages, translations, provenanceState, changedKeys})
    const result = await runLaneTranslation({
        lane: TERRAFORM_TRANSLATION_LANE,
        scope: TERRAFORM_TRANSLATION_SCOPE,
        locale: TERRAFORM_TRANSLATION_LOCALE,
        mode,
        sourceEntries: state.sourceEntries,
        existingTranslations: state.existingTranslations,
        provenanceByKey: state.provenanceByKey,
        changedKeys: state.changedKeys,
        writeBack: ({accepted}) => {
            const applied = applyTerraformTranslationAccepted(state, accepted)
            return {appliedKeys: accepted.map(entry => entry.key), applied}
        },
        ...translationOptions,
    })
    return {
        state,
        result,
        pendingTranslations: pendingLabelsFromArtifact(state, result.pending),
        translationsComplete: result.complete === true,
        overlay: state.workingOverlay,
        provenance: buildTerraformProvenance(state),
        removedKeys: state.removedKeys,
    }
}

function provenancePathFor(metaRoot) {
    return path.join(metaRoot, 'i18n', PROVENANCE_FILE)
}

module.exports = {
    PROVENANCE_FILE,
    TERRAFORM_TRANSLATION_LANE,
    TERRAFORM_TRANSLATION_LOCALE,
    TERRAFORM_TRANSLATION_SCOPE,
    applyTerraformTranslationAccepted,
    buildTerraformProvenance,
    collectTerraformTranslationState,
    pendingLabelsFromArtifact,
    provenancePathFor,
    readProvenanceFile,
    runTerraformTranslation,
}
