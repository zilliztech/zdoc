'use strict'

// Test helper for the cloud-sdk P3b translation contract (PR-7). It builds
// valid reviewed English overlays and complete localized overlays +
// section-keyed provenance sidecars from the frozen minimal SDK fixture. It
// never touches the network or the committed fixture: callers copy meta into a
// temporary directory first.

const fs = require('node:fs')
const path = require('node:path')

const {
  englishOverlayPath,
  englishProvenancePath,
  loadEnglishOverlay,
  loadEnglishProvenance,
  loadPages,
  overlayDocstringSourceHash,
  sha256Text,
  translationProvenancePath,
  translationsPath,
} = require('../../cloudSdkFragments')
const {
  collectCloudSdkP3bFields,
  docstringKey,
  paramKey,
  summaryKey,
} = require('../../cloudSdkTranslationContract')

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

function buildReviewedEnglishOverlay(pages, {
  omitKeys = [],
  includeHubDocstrings = true,
  includeSingleLineDocstrings = false,
  summaryText = page => `Reviewed English summary for ${page.slug}.`,
  docstringText = (page, identity) => `Reviewed English docstring for ${identity}.`,
  paramText = (identity, param) => `Reviewed English description for ${identity} ${param.name}.`,
} = {}) {
  const omitted = new Set(omitKeys)
  const summaries = {}
  const docstrings = {}
  const paramDescriptions = {}
  for (const page of pages) {
    const summaryKeyValue = summaryKey(page.slug)
    if (!omitted.has(summaryKeyValue)) {
      summaries[page.slug] = {
        text: summaryText(page),
        sourceHash: sha256Text(page.summary),
        provenance: 'reviewed',
      }
    }
    if (page.kind === 'method') {
      const identity = `${page.mount}#${page.name}`
      const hasMechanical = typeof page.docstring === 'string' && page.docstring.trim().length > 0
      if (hasMechanical || includeSingleLineDocstrings) {
        if (!omitted.has(docstringKey(identity))) {
          docstrings[identity] = {
            text: docstringText(page, identity),
            sourceDocstringSha256: overlayDocstringSourceHash(page),
            provenance: 'reviewed',
          }
        }
      }
      for (const param of page.params.filter(candidate => !candidate.plumbing)) {
        const key = paramKey(identity, param.name)
        if (omitted.has(key)) continue
        if (!paramDescriptions[identity]) paramDescriptions[identity] = {}
        paramDescriptions[identity][param.name] = {
          text: paramText(identity, param),
          sourceHash: sha256Text(param.description ?? ''),
          provenance: 'reviewed',
        }
      }
    } else if (page.kind === 'service' && includeHubDocstrings) {
      const identity = page.mount
      if (!omitted.has(docstringKey(identity))) {
        docstrings[identity] = {
          text: docstringText(page, identity),
          sourceDocstringSha256: overlayDocstringSourceHash(page),
          provenance: 'reviewed',
        }
      }
    }
  }
  return {schemaVersion: '1.0', locale: 'en', summaries, docstrings, paramDescriptions}
}

function writeReviewedEnglishOverlay(metaDir, overlay) {
  writeJson(englishOverlayPath(metaDir), overlay)
  return overlay
}

function writeEnglishProvenance(metaDir, entries) {
  const document = {schemaVersion: '1.0', locale: 'en', entries}
  writeJson(englishProvenancePath(metaDir), document)
  return document
}

function buildFullTranslations(metaDir, {
  locale,
  translate = (text, field) => `[${locale}] ${text}`,
  omitKeys = [],
} = {}) {
  const pages = loadPages(metaDir).pages
  const englishOverlay = loadEnglishOverlay(metaDir, {pages})
  const englishProvenance = loadEnglishProvenance(metaDir, {pages})
  const {fields} = collectCloudSdkP3bFields({
    fragmentRoot: metaDir,
    pages,
    englishOverlay,
    englishProvenance,
  })
  const omitted = new Set(omitKeys)
  const summaries = {}
  const docstrings = {}
  const paramDescriptions = {}
  let transportParameters
  const provenanceEntries = {}
  for (const field of fields) {
    if (field.sourceStatus !== 'reviewed') continue
    if (omitted.has(field.key)) continue
    const translation = translate(field.sourceText, field)
    if (field.section === 'summaries') {
      summaries[field.sectionKey] = translation
    } else if (field.section === 'docstrings') {
      docstrings[field.sectionKey] = translation
    } else if (field.section === 'paramDescriptions') {
      if (!paramDescriptions[field.identity]) paramDescriptions[field.identity] = {}
      paramDescriptions[field.identity][field.param] = translation
    } else if (field.section === 'transportParameters') {
      transportParameters = translation
    }
    provenanceEntries[field.key] = {
      sourceHash: field.sourceHash,
      provenance: 'translated',
      sourceKind: 'reviewed_english',
      section: field.section,
      key: field.sectionKey,
    }
  }
  const overlay = {locale, summaries}
  if (Object.keys(docstrings).length > 0) overlay.docstrings = docstrings
  if (Object.keys(paramDescriptions).length > 0) overlay.paramDescriptions = paramDescriptions
  if (transportParameters !== undefined) overlay.transportParameters = transportParameters
  const provenance = {
    schemaVersion: '1.0',
    locale,
    entries: provenanceEntries,
  }
  return {overlay, provenance}
}

function writeFullTranslations(metaDir, options) {
  const {overlay, provenance} = buildFullTranslations(metaDir, options)
  writeJson(translationsPath(metaDir, options.locale), overlay)
  writeJson(translationProvenancePath(metaDir, options.locale), provenance)
  return {overlay, provenance}
}

module.exports = {
  buildFullTranslations,
  buildReviewedEnglishOverlay,
  writeEnglishProvenance,
  writeFullTranslations,
  writeJson,
  writeReviewedEnglishOverlay,
}
