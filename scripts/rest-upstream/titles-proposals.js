#!/usr/bin/env node
'use strict'

// REST zh-CN title proposals (PR-9 / H13).
//
// The zh-CN REST generator resolves every operation page slug through
// `meta/titles.json` (`<zh summary> -> <stable slug>`; refGen `get_slug`
// throws "Missing Chinese title mapping" deep inside `build:zh-CN` when an
// adopted or renamed operation has no mapping). This module moves that late
// failure into the refresh itself: it walks the landed OpenAPI fragments with
// the same filters the generator applies, reports every operation whose zh
// title has no `titles.json` mapping as locale-scoped translation pending,
// and — in stage/apply mode — lands the mapping proposals in the same
// refresh/PR for human review (merging the PR approves them):
//
//   - operations that already carry an upstream/curated `x-i18n.zh-CN.summary`
//     get a deterministic proposal (`zh summary -> English-derived slug`), no
//     model call;
//   - operations without a zh summary get one proposed by the shared
//     translation stage from the English summary (fail-closed on degrade),
//     and the proposal writes `x-i18n.zh-CN.summary` into the fragment next to
//     the titles.json mapping so the zh page title resolves;
//   - conflicts (one zh title claimed by two different slugs, or a slug
//     already claimed by another title) are never auto-resolved — they are
//     reported and fail closed in write modes.

const fs = require('node:fs')
const path = require('node:path')

const TOOLING_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'rest')
const COMMON_ROOT = path.join(TOOLING_ROOT, '..', 'common', 'upstream')
const {serializeDocument} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'formatter'))
const {loadSpecifications} = require(path.join(TOOLING_ROOT, 'specLoader'))
const {parseArgs} = require('./decide-batches')
const {runTranslationStage, buildTranslationPendingArtifact, planPendingTranslations} = require(path.join(COMMON_ROOT, 'translation-stage'))
const {createGatewayClient} = require(path.join(COMMON_ROOT, 'gateway-client'))
const {createProviderAccount, resolveProviderConfig} = require(path.join(COMMON_ROOT, 'agent-provider'))
const {
    assertLegacyKeyPresentForWriteMode,
    buildProviderOptions,
    resolveRestLimits,
    resolveTranslationMode,
    restStageConfig,
} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'restAgentRuntime'))
const {translationPrompt} = require('./translate-additions')

const REST_TRANSLATION_LANE = 'rest'
const TITLES_SCOPE = 'titles'
const REST_METHODS = Object.freeze(['get', 'post', 'put', 'delete', 'patch', 'head', 'options'])
const GENERATION_TARGET = 'zilliz'

function usage() {
    return 'Usage: node scripts/rest-upstream/titles-proposals.js --openapi-dir <dir> --titles <path> [--mode report|stage|apply] [--report <path>] [--pending <path>] [--proposals <path>] [--titles-out <path>] [--base-url <url>] [--api-key-env <NAME>] [--model <id>] [--source <id>] [--limit flags]'
}

function fail(message) {
    throw new Error(message)
}

function titlesFail(code, message) {
    const error = new Error(`${code}: ${message}`)
    error.code = code
    throw error
}

const includesLang = (entity, lang) => {
    const includeLangs = entity?.['x-include-langs']
    if (!includeLangs) return true
    const langs = Array.isArray(includeLangs) ? includeLangs : [includeLangs]
    return langs.includes(lang)
}

// Mirrors refGen's non-zh slug derivation (the stable slug the generator
// stores/derives before appending the -v2 version suffix).
function englishSlugOf(summary) {
    return String(summary).replace('&', 'and').split(' ').join('-').replace(/\(|\)/g, '').toLowerCase()
}

// Mirrors refGen.toSlug for the tag-derived page parent (the version marker).
function tagSlugOf(tag) {
    return String(tag).replace('&', 'and').split(' ').join('-').replace(/\(|\)|,/g, '').toLowerCase()
}

function listFragmentFiles(openapiDir) {
    if (!fs.existsSync(openapiDir) || !fs.statSync(openapiDir).isDirectory()) {
        titlesFail('REST_TITLES_OPENAPI_DIR_INVALID', openapiDir)
    }
    return fs.readdirSync(openapiDir).filter(name => name.endsWith('.json')).sort()
}

/**
 * Walk the fragment OpenAPI files with the same operation filters refGen
 * applies for the zh-CN zilliz-target pages and classify every operation's
 * zh title mapping. Returns descriptors plus the missing/conflict lists.
 */
function collectRestTitlesState({openapiDir, titles, target = GENERATION_TARGET}) {
    const files = listFragmentFiles(openapiDir)
    const documents = new Map()
    const tags = []
    for (const fileName of files) {
        const filePath = path.join(openapiDir, fileName)
        const document = JSON.parse(fs.readFileSync(filePath, 'utf8'))
        documents.set(fileName, document)
        for (const tag of document.tags ?? []) tags.push(tag)
    }
    const titlesMap = titles && typeof titles === 'object' ? {...titles} : {}
    const slugOwners = new Map()
    for (const [zhTitle, slug] of Object.entries(titlesMap)) {
        if (typeof slug !== 'string' || !slug) continue
        slugOwners.set(slug, zhTitle)
    }
    const descriptors = []
    const missing = []
    const conflicts = []
    for (const [fileName, document] of documents) {
        for (const [url, pathItem] of Object.entries(document.paths ?? {})) {
            if (!pathItem || typeof pathItem !== 'object') continue
            for (const method of REST_METHODS) {
                const specification = pathItem[method]
                if (!specification || typeof specification !== 'object') continue
                if (specification['x-include-target'] && !specification['x-include-target'].includes(target)) continue
                if (!includesLang(specification, 'zh-CN')) continue
                const tagObj = tags.find(t => t.name === specification.tags?.[0])
                if (!tagObj) continue
                if (tagObj['x-include-target'] && !tagObj['x-include-target'].includes(target)) continue
                if (!includesLang(tagObj, 'zh-CN')) continue
                const englishSummary = specification.summary
                if (typeof englishSummary !== 'string' || !englishSummary.trim()) {
                    titlesFail('REST_TITLES_SUMMARY_MISSING', `${fileName} ${method.toUpperCase()} ${url}: operation has no English summary`)
                }
                const zhSummary = specification['x-i18n']?.['zh-CN']?.summary ?? null
                const zhTitle = zhSummary ?? englishSummary
                const slugBase = englishSlugOf(englishSummary)
                const mappedSlug = typeof titlesMap[zhTitle] === 'string' && titlesMap[zhTitle] ? titlesMap[zhTitle] : null
                const descriptor = {
                    file: fileName,
                    document,
                    method,
                    url,
                    tag: tagObj.name,
                    englishSummary,
                    zhSummary,
                    zhTitle,
                    slugBase,
                    mappedSlug,
                    key: `titles|${method} ${url}`,
                }
                descriptors.push(descriptor)
                if (mappedSlug) continue
                const sameTitle = missing.find(entry => entry.zhTitle === zhTitle)
                if (sameTitle && sameTitle.slugBase !== slugBase) {
                    conflicts.push({
                        zhTitle,
                        detail: `"${zhTitle}" would map to both "${sameTitle.slugBase}" (${sameTitle.method} ${sameTitle.url}) and "${slugBase}" (${method} ${url}); decide the mapping by hand`,
                    })
                    continue
                }
                const slugOwner = slugOwners.get(slugBase)
                if (slugOwner && slugOwner !== zhTitle) {
                    conflicts.push({
                        zhTitle,
                        detail: `slug "${slugBase}" is already mapped by "${slugOwner}"; ${method} ${url} needs a distinct slug decided by hand`,
                    })
                    continue
                }
                missing.push(descriptor)
            }
        }
    }
    return {files, documents, tags, titlesMap, descriptors, missing, conflicts, slugOwners}
}

function buildTitlesPendingArtifact(state) {
    const sourceEntries = state.descriptors.map(descriptor => ({key: descriptor.key, text: descriptor.englishSummary}))
    const existingTranslations = {}
    for (const descriptor of state.descriptors) {
        if (descriptor.mappedSlug) existingTranslations[descriptor.key] = descriptor.zhTitle
    }
    const plan = planPendingTranslations({
        sourceEntries,
        existingTranslations,
        provenanceByKey: {},
        changedKeys: [],
        locale: 'zh-CN',
        scope: TITLES_SCOPE,
    })
    return buildTranslationPendingArtifact({lane: REST_TRANSLATION_LANE, scope: TITLES_SCOPE, plan})
}

/** Deterministic proposals: operations that already carry a zh summary only
 * need the titles.json mapping. */
function deterministicTitleProposals(state) {
    return state.missing
        .filter(descriptor => descriptor.zhSummary)
        .map(descriptor => ({
            key: descriptor.key,
            file: descriptor.file,
            method: descriptor.method,
            url: descriptor.url,
            zhTitle: descriptor.zhSummary,
            slug: descriptor.slugBase,
            source: 'deterministic',
        }))
}

async function proposeRestTitles({
    openapiDir,
    titles,
    mode = 'report',
    titlesOut = null,
    client = null,
    baseUrl = null,
    apiKeyEnv = null,
    model = null,
    sourceId = null,
    limitArgs = null,
    env = process.env,
    fetchImpl = globalThis.fetch,
    createClient = null,
    now,
    sleep,
} = {}) {
    const effectiveMode = resolveTranslationMode(mode, {fallback: 'report'})
    if (!titles || typeof titles !== 'object') titlesFail('REST_TITLES_FILE_REQUIRED', 'titles must be an object map')
    const state = collectRestTitlesState({openapiDir, titles})
    const pendingArtifact = buildTitlesPendingArtifact(state)
    const report = {
        mode: effectiveMode,
        scope: TITLES_SCOPE,
        pages: state.descriptors.length,
        missing: state.missing.length,
        conflicts: state.conflicts,
        deterministicProposals: deterministicTitleProposals(state),
        modelProposals: [],
        writtenTitles: [],
        writtenFragments: [],
        complete: pendingArtifact.complete,
        pending: pendingArtifact,
    }

    if (effectiveMode === 'report') {
        return {state, report, pendingArtifact, titlesAfter: state.titlesMap, documentsWritten: []}
    }

    // Write modes fail closed on conflicts: a conflicting title can never be
    // auto-resolved, and landing one would break the zh build anyway.
    if (state.conflicts.length > 0) {
        titlesFail(
            'REST_TITLES_CONFLICT',
            `${state.conflicts.length} zh title conflict(s) cannot be auto-proposed: ${state.conflicts.map(entry => entry.detail).join('; ')}`,
        )
    }
    if (state.missing.length === 0) {
        return {state, report, pendingArtifact, titlesAfter: state.titlesMap, documentsWritten: []}
    }

    const titlesAfter = {...state.titlesMap}
    const slugOwners = new Map(state.slugOwners)
    const proposals = []
    const writeMapping = (descriptor, zhTitle) => {
        const existing = titlesAfter[zhTitle]
        if (typeof existing === 'string' && existing && existing !== descriptor.slugBase) {
            titlesFail(
                'REST_TITLES_CONFLICT',
                `"${zhTitle}" is already mapped to "${existing}"; ${descriptor.method} ${descriptor.url} would map to "${descriptor.slugBase}" — decide the mapping by hand`,
            )
        }
        titlesAfter[zhTitle] = descriptor.slugBase
        slugOwners.set(descriptor.slugBase, zhTitle)
        proposals.push({
            key: descriptor.key,
            file: descriptor.file,
            method: descriptor.method,
            url: descriptor.url,
            zhTitle,
            slug: descriptor.slugBase,
            source: descriptor.zhSummary === zhTitle ? 'deterministic' : 'model',
        })
    }
    const needsTranslation = state.missing.filter(descriptor => !descriptor.zhSummary)
    const translatedByKey = new Map()
    if (needsTranslation.length > 0) {
        let activeClient = client
        if (!activeClient) {
            assertLegacyKeyPresentForWriteMode({
                mode: effectiveMode,
                apiKeyEnv,
                env,
                client: null,
                legacyCode: 'REST_TITLES_API_KEY_MISSING',
            })
            const stageConfig = restStageConfig('translate-additions')
            const wiring = resolveProviderConfig({
                env,
                scopeConfig: stageConfig,
                ...buildProviderOptions({model, baseUrl, apiKeyEnv}),
            })
            if (!wiring.configured) {
                const code = wiring.missing === 'key' ? 'AGENT_PROVIDER_KEY_MISSING' : 'AGENT_PROVIDER_UNCONFIGURED'
                titlesFail(code, wiring.reason)
            }
            activeClient = typeof createClient === 'function'
                ? await createClient({model: wiring.model, baseUrl: wiring.baseUrl, apiKey: wiring.apiKey})
                : createGatewayClient({model: wiring.model, baseUrl: wiring.baseUrl, apiKey: wiring.apiKey, fetchImpl})
        }
        const account = createProviderAccount({
            accountId: accountIdFor(sourceId),
            scope: 'rest',
            env,
            ...(now ? {now} : {}),
        })
        const stageResult = await runTranslationStage({
            lane: REST_TRANSLATION_LANE,
            scope: TITLES_SCOPE,
            locale: 'zh-CN',
            stageId: 'titles-proposals',
            mode: 'apply',
            missingKey: 'fail',
            model: model ?? activeClient?.model ?? null,
            limits: resolveRestLimits({stageId: 'translate-additions', args: limitArgs, env}),
            account,
            ...(activeClient ? {client: activeClient} : {}),
            ...(now ? {now} : {}),
            ...(sleep ? {sleep} : {}),
            sourceEntries: needsTranslation.map(descriptor => ({key: descriptor.key, text: descriptor.englishSummary})),
            existingTranslations: {},
            provenanceByKey: {},
            changedKeys: [],
            buildPrompt: ({batch}) => ({
                system: translationPrompt(),
                user: `\n\n${JSON.stringify({items: batch.map((item, index) => ({i: index, id: item.id, text: item.text}))})}`,
            }),
            writeBack: ({accepted, translations}) => {
                for (const entry of accepted) {
                    const translation = translations?.[entry.key] ?? entry.translation
                    if (typeof translation !== 'string' || !translation.trim()) continue
                    translatedByKey.set(entry.key, translation.trim())
                }
                return {appliedKeys: accepted.map(entry => entry.key)}
            },
        })
        if (stageResult.pending?.complete === false) {
            const remaining = (stageResult.pending.pending ?? []).map(entry => entry.key)
            titlesFail('REST_TITLES_TRANSLATION_INCOMPLETE', `the shared stage left ${remaining.length} zh title proposal(s) pending: ${remaining.slice(0, 3).join(', ')}`)
        }
        report.stage = {
            status: stageResult.status,
            counts: stageResult.counts ?? null,
        }
    }
    for (const descriptor of state.missing) {
        const zhTitle = descriptor.zhSummary ?? translatedByKey.get(descriptor.key) ?? null
        if (!zhTitle || typeof zhTitle !== 'string' || !zhTitle.trim()) {
            titlesFail('REST_TITLES_TRANSLATION_INCOMPLETE', `${descriptor.method} ${descriptor.url}: no zh title proposal was produced`)
        }
        writeMapping(descriptor, zhTitle.trim())
    }
    // Fragment write-back: operations whose zh title came from the model need
    // `x-i18n.zh-CN.summary` so the zh page title resolves to the mapping.
    const documentsWritten = []
    for (const [fileName, document] of state.documents) {
        let changed = false
        for (const descriptor of state.missing) {
            if (descriptor.file !== fileName || descriptor.zhSummary) continue
            const proposal = proposals.find(entry => entry.key === descriptor.key)
            if (!proposal) continue
            const pathItem = document.paths?.[descriptor.url]
            const specification = pathItem?.[descriptor.method]
            if (!specification) continue
            specification['x-i18n'] = specification['x-i18n'] && typeof specification['x-i18n'] === 'object'
                ? specification['x-i18n'] : {}
            specification['x-i18n']['zh-CN'] = {
                ...(specification['x-i18n']['zh-CN'] && typeof specification['x-i18n']['zh-CN'] === 'object'
                    ? specification['x-i18n']['zh-CN'] : {}),
                summary: proposal.zhTitle,
            }
            changed = true
            report.writtenFragments.push(`${fileName} ${descriptor.method.toUpperCase()} ${descriptor.url}`)
        }
        if (changed) {
            fs.writeFileSync(path.join(openapiDir, fileName), serializeDocument(document))
            documentsWritten.push(fileName)
        }
    }
    report.modelProposals = proposals.filter(entry => entry.source === 'model')
    report.proposals = proposals
    report.writtenTitles = proposals.map(entry => ({zhTitle: entry.zhTitle, slug: entry.slug}))
    // Every missing mapping is written and conflicts fail closed above, so a
    // completed write mode is complete by construction.
    report.complete = true
    return {state, report, pendingArtifact, titlesAfter, documentsWritten, proposals}
}

function accountIdFor(sourceId) {
    return sourceId ? `rest-titles-${sourceId}` : 'rest-titles'
}

async function main() {
    const args = parseArgs(process.argv.slice(2))
    const openapiDir = args.get('openapi-dir')
    const titlesPath = args.get('titles')
    const mode = resolveTranslationMode(args.get('mode'), {fallback: 'report'})
    if (!openapiDir || !titlesPath) fail(usage())
    if (mode === 'report' && !args.has('report') && !args.has('pending')) fail(usage())
    const titles = JSON.parse(fs.readFileSync(titlesPath, 'utf8'))
    const titlesOut = args.get('titles-out')
    const {report, titlesAfter, documentsWritten} = await proposeRestTitles({
        openapiDir,
        titles,
        mode,
        titlesOut,
        baseUrl: args.get('base-url'),
        apiKeyEnv: args.get('api-key-env'),
        model: args.get('model'),
        sourceId: args.get('source') ?? null,
        limitArgs: args,
    })
    if (mode !== 'report') {
        const targetTitlesPath = titlesOut ?? titlesPath
        fs.mkdirSync(path.dirname(path.resolve(targetTitlesPath)), {recursive: true})
        fs.writeFileSync(targetTitlesPath, serializeDocument(titlesAfter))
    }
    if (args.get('report')) {
        fs.mkdirSync(path.dirname(path.resolve(args.get('report'))), {recursive: true})
        fs.writeFileSync(args.get('report'), `${JSON.stringify(report, null, 2)}\n`)
    }
    if (args.get('pending')) {
        fs.mkdirSync(path.dirname(path.resolve(args.get('pending'))), {recursive: true})
        fs.writeFileSync(args.get('pending'), `${JSON.stringify(report.pending, null, 2)}\n`)
    }
    console.log(`titles (${mode}): ${report.pages} zh page(s) checked; ${report.missing} missing mapping(s); ${report.conflicts.length} conflict(s); ${report.writtenTitles.length} proposal(s) landed; ${documentsWritten.length} fragment(s) updated`)
}

if (require.main === module) {
    main().catch(error => {
        console.error(error.message)
        process.exit(1)
    })
}

module.exports = {
    GENERATION_TARGET,
    REST_METHODS,
    TITLES_SCOPE,
    buildTitlesPendingArtifact,
    collectRestTitlesState,
    deterministicTitleProposals,
    englishSlugOf,
    proposeRestTitles,
}
