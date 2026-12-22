'use strict'

// Terraform zh-CN translation adapter on top of the shared translation stage
// (US-08C / PR-8b; PR-9 / H13 identity keys).
//
// The Terraform overlay (`meta/i18n/<locale>.json`) keeps `{locale, summaries,
// descriptions}` and gains `identityDescriptions: true`: page summaries stay
// keyed by slug, and attribute descriptions switch from the English source
// string to the stable resource/attribute identity `<page-slug>#<attribute
// path>` (H13). The English source string could not express two contexts that
// share a description but need different translations, and any edit of the
// English string silently orphaned the translation; the identity key fixes
// both, and the English source is bound per key through the provenance
// sidecar's `sourceHash`.
//
// Legacy compatibility (PR-9): an overlay without `identityDescriptions` is
// read in the old string-key mode — `collectTerraformTranslationState` matches
// legacy entries by source text, so the first stage/apply run migrates every
// still-referenced translation into the identity format and drops stale keys.
// Provenance files are read in both key styles the same way.
//
// Missing or changed zh-CN keys are completed by the shared translation stage
// in the same refresh/PR: `report` lists the exact pending keys,
// `stage`/`apply`/`publish` fail closed while any key is pending. Existing
// reviewed translations are preserved; keys no longer referenced by any
// staged page are removed from the staged overlay. Examples/import code
// blocks and the generator's static section labels are locale-invariant
// (H13/H16) and are never collected. The translation module is
// locale-parameterized so a follow-up slice can enable ja-JP together with
// the ja publication surfaces; the lane config keeps zh-CN only until then.

const path = require('node:path')

const {walkAttributes} = require('../terraformFragments')
const {runLaneTranslation} = require('../../common/upstream/lane-translation')
const {sha256Hex} = require('../../common/upstream/translation-stage')

const TERRAFORM_TRANSLATION_LANE = 'terraform'
const TERRAFORM_TRANSLATION_SCOPE = 'full'
const TERRAFORM_TRANSLATION_LOCALE = 'zh-CN'
const TERRAFORM_TRANSLATION_LOCALES = Object.freeze(['zh-CN', 'ja-JP'])
const PROVENANCE_FILE = 'zh-CN.provenance.json'
const DESCRIPTION_IDENTITY_SEPARATOR = '#'

function fail(code, message) {
    // Throws (the terraformFragments/shared-stage precedent): the locale and
    // provenance guards below are fail-closed gates, not error factories.
    const error = new Error(`${code}: ${message}`)
    error.code = code
    throw error
}

function nonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function descriptionIdentityKey(pageSlug, attributePath) {
    return `${pageSlug}${DESCRIPTION_IDENTITY_SEPARATOR}${attributePath}`
}

function readProvenanceFile(filePath, {locale = TERRAFORM_TRANSLATION_LOCALE, required = false} = {}) {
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
    if (parsed.locale !== undefined && parsed.locale !== locale) {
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

function isIdentityOverlay(translations) {
    return translations?.identityDescriptions === true
}

/** Every attribute description of every page as a stable identity entry. */
function pageAttributeEntries(pages) {
    const entries = []
    for (const page of pages) {
        walkAttributes([...(page.attributes ?? []), ...(page.blocks ?? [])], (attribute, attributePath) => {
            if (typeof attribute.description === 'string' && attribute.description.trim() !== '') {
                entries.push({
                    pageSlug: page.slug,
                    attributePath,
                    identity: descriptionIdentityKey(page.slug, attributePath),
                    description: attribute.description,
                })
            }
        })
    }
    return entries
}

/** Collect per-locale source entries, existing translations, cleaned overlay
 * and provenance from the staged Terraform pages and overlay. Identity
 * overlays key descriptions by `<page-slug>#<attribute-path>`; legacy
 * string-key overlays are matched by English source text so the first apply
 * migrates them into the identity format. */
function collectTerraformTranslationState({pages, translations = null, provenanceState = null, changedKeys = [], locale = TERRAFORM_TRANSLATION_LOCALE} = {}) {
    if (!Array.isArray(pages)) fail('TERRAFORM_TRANSLATION_PAGES_REQUIRED', 'pages must be an array')
    if (!TERRAFORM_TRANSLATION_LOCALES.includes(locale)) {
        fail('TERRAFORM_TRANSLATION_LOCALE_UNSUPPORTED', `${locale} is not one of ${TERRAFORM_TRANSLATION_LOCALES.join(', ')}`)
    }
    const identity = isIdentityOverlay(translations)
    const summaries = translations?.summaries && typeof translations.summaries === 'object' ? translations.summaries : {}
    const descriptions = translations?.descriptions && typeof translations.descriptions === 'object' ? translations.descriptions : {}
    const slugs = new Set(pages.map(page => page.slug))
    const attributeEntries = pageAttributeEntries(pages)
    const referencedIdentities = new Set(attributeEntries.map(entry => entry.identity))
    const referencedSources = new Set(attributeEntries.map(entry => entry.description))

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
    const legacyBySource = new Map()
    if (identity) {
        for (const [key, value] of Object.entries(descriptions)) {
            if (!referencedIdentities.has(key)) {
                removedDescriptions.push(key)
                continue
            }
            if (typeof value === 'string' && value.trim() !== '') cleanedDescriptions[key] = value
        }
    } else {
        for (const [source, value] of Object.entries(descriptions)) {
            if (!referencedSources.has(source)) {
                removedDescriptions.push(source)
                continue
            }
            if (typeof value === 'string' && value.trim() !== '') {
                cleanedDescriptions[source] = value
                legacyBySource.set(source, value)
            }
        }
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
    for (const entry of attributeEntries) {
        // Translation stage keys are trimmed by the shared stage; prefix and
        // trim the source label so a description with trailing whitespace
        // still matches its existing translation while the legacy pending
        // label keeps the raw source text.
        const label = identity ? entry.identity : `description:${entry.description.trim()}`
        const key = makeKey(label, 'description', entry.identity)
        descriptors.push({key, type: 'description', target: entry.identity, label, sourceText: entry.description})
    }

    const sourceEntries = []
    const existingTranslations = {}
    const provenanceByKey = {}
    const normalizedChanged = new Set(changedKeys ?? [])
    for (const descriptor of descriptors) {
        const {key, type, target, sourceText} = descriptor
        sourceEntries.push({key, text: sourceText, sourceHash: sha256Hex(sourceText)})
        const existingValue = type === 'summary'
            ? cleanedSummaries[target]
            : (identity ? cleanedDescriptions[target] : legacyBySource.get(sourceText))
        if (typeof existingValue === 'string' && existingValue.trim() !== '') {
            const provenanceTarget = type === 'summary'
                ? target
                : (identity ? target : sourceText)
            const record = provenanceRecord(provenanceState, type, provenanceTarget)
            // Pass the per-key sourceHash through to the shared stage so an
            // English source change flips the key to `changed` even outside
            // explicit changedKeys (defense in depth with the explicit mark
            // below).
            existingTranslations[key] = record.sourceHash !== null
                ? {text: existingValue, provenance: record.provenance, sourceHash: record.sourceHash}
                : existingValue
            if (record.sourceHash !== null && record.sourceHash !== sha256Hex(sourceText)) normalizedChanged.add(key)
            provenanceByKey[key] = record.provenance
        }
    }

    const provenanceByTarget = {
        summaries: Object.fromEntries(pages.map(page => [page.slug, provenanceRecord(provenanceState, 'summary', page.slug).provenance])),
        descriptions: Object.fromEntries(attributeEntries.map(entry => {
            const provenanceTarget = identity ? entry.identity : entry.description
            return [entry.identity, provenanceRecord(provenanceState, 'description', provenanceTarget).provenance]
        })),
    }

    const workingDescriptions = identity
        ? {...cleanedDescriptions}
        // Legacy overlay: seed the identity-keyed working overlay with the
        // migrated translations so the first apply writes the new format.
        : Object.fromEntries(attributeEntries
            .filter(entry => typeof legacyBySource.get(entry.description) === 'string')
            .map(entry => [entry.identity, legacyBySource.get(entry.description)]))

    return {
        locale,
        identity,
        descriptors,
        keyMap,
        sourceEntries,
        existingTranslations,
        provenanceByKey,
        changedKeys: [...normalizedChanged].sort(),
        workingOverlay: {
            locale,
            identityDescriptions: true,
            summaries: cleanedSummaries,
            descriptions: workingDescriptions,
        },
        removedKeys: {
            summaries: removedSummaries.sort(),
            descriptions: removedDescriptions.sort(),
        },
        provenanceByTarget,
        attributeEntries,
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
    for (const entry of state.attributeEntries) {
        descriptions[entry.identity] = {
            sourceHash: sha256Hex(entry.description),
            provenance: state.provenanceByTarget.descriptions[entry.identity] ?? 'translated',
        }
    }
    return {
        schemaVersion: '1.0',
        locale: state.locale,
        descriptionsKey: 'identity',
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

/** Run the shared translation stage for one locale of the Terraform overlay. */
async function runTerraformTranslation({
    pages,
    translations = null,
    provenanceState = null,
    mode = 'report',
    changedKeys = [],
    locale = TERRAFORM_TRANSLATION_LOCALE,
    ...translationOptions
} = {}) {
    const state = collectTerraformTranslationState({pages, translations, provenanceState, changedKeys, locale})
    const result = await runLaneTranslation({
        lane: TERRAFORM_TRANSLATION_LANE,
        scope: TERRAFORM_TRANSLATION_SCOPE,
        locale,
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

function provenancePathFor(metaRoot, locale = TERRAFORM_TRANSLATION_LOCALE) {
    return path.join(metaRoot, 'i18n', `${locale}.provenance.json`)
}

module.exports = {
    DESCRIPTION_IDENTITY_SEPARATOR,
    PROVENANCE_FILE,
    TERRAFORM_TRANSLATION_LANE,
    TERRAFORM_TRANSLATION_LOCALES,
    TERRAFORM_TRANSLATION_LOCALE,
    TERRAFORM_TRANSLATION_SCOPE,
    applyTerraformTranslationAccepted,
    buildTerraformProvenance,
    collectTerraformTranslationState,
    descriptionIdentityKey,
    pageAttributeEntries,
    pendingLabelsFromArtifact,
    provenancePathFor,
    readProvenanceFile,
    runTerraformTranslation,
}
