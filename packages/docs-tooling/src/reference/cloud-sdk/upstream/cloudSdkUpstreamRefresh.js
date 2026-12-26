'use strict'

// cloud-sdk upstream refresh lane (design/15 §6 P2, design/14 §3.4).
//
// Turns a newer stable zilliz-sdk release into one reviewed pin bump that moves
// every derived layer together:
//
//   stable release tag -> sparse checkout of the tag commit (private monorepo)
//     -> vendored reflection+AST extractor -> skeleton
//     -> semantic diff against the committed skeleton (mount, method, http)
//     -> (with --apply) regenerate the meta tree in a staging directory:
//          bootstrap fragments + inventory, mirror the narrative layer
//          (titles, sidebar order, summaries, per-page release-channel gate)
//          onto surviving nodes, run parity and a page/derivation-manifest
//          generation smoke gate
//     -> install fragments + inventory + skeleton, then the lock
//
// Read-only by default. Nothing here commits, pushes, or opens a PR — the
// refresh workflow owns git delivery, and the lock is the last file installed,
// so it never moves without the skeleton and fragments it was derived from.
//
// Like the CLI and Terraform refresh lanes, this lane regenerates the
// fragments too: the page set is derived from the pinned skeleton
// (design/15 §11.5), so a pin bump that left the fragments behind would fail
// parity on the very commit it produced.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {isDeepStrictEqual} = require('node:util')
const {pathToFileURL} = require('node:url')

const {compareVersions, parseVersion} = require('../../common/upstream/semver')
const {assertInventoryMatches, collectServiceFragments, loadPages, mountPath, pageIdentity, readCloudSdkLandingGate} = require('../cloudSdkFragments')
const {generateReference} = require('../cloudSdkGen')
const {restUniverse, verify: verifyParity} = require('../cloudSdkParity')
const {findSdkReleaseTag, latestStableRelease, loadCloudSdkUpstreamLock, scanSdkTags} = require('./cloudSdkUpstreamRelease')
const {extractSourceSkeleton} = require('./cloudSdkSkeleton')
const {
  assertCloudSdkTranslationComplete,
  buildTranslationReport,
  evaluateTranslationGate,
  runCloudSdkTranslation,
  writeTranslationPendingArtifact,
} = require('./cloudSdkTranslation')
const {
    AGENT_BODY_BUDGET,
    AGENT_BODY_HARD_CAP,
    assertCandidateIsolation,
    buildAgentCandidates,
    renderAgentSection,
    runAgentStage,
} = require('./cloudSdkNarrativeAgent')
const {persistCloudSdkDecisionResults} = require('./cloudSdkDecisionStore')
const {renderEnglishPolishSection, runEnglishPolishStage} = require('./cloudSdkEnglishPolishAgent')
const {createAgentProposalsArtifact} = require('../../common/upstream/production-schemas')

const LANE_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(LANE_ROOT, '..', '..', '..', '..', '..')
const BOOTSTRAP = path.join(LANE_ROOT, 'scripts', 'bootstrap-from-skeleton.mjs')

const SKELETON_NAME = 'cloud-sdk-upstream-skeleton.json'
const META_FILES = Object.freeze(['landing.json', 'categories.json', 'fragment-inventory.json'])
// Everything a page renders from a service except its docstring and methods.
const SERVICE_METADATA_FIELDS = Object.freeze(['key', 'root', 'plane', 'client_class', 'module', 'generated', 'nested'])
// Everything a page renders from a method except its docstring.
const MECHANICAL_METHOD_FIELDS = Object.freeze(['signature_class', 'generated', 'params', 'http', 'pagination', 'iter_variant', 'returns'])

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function writeJsonAtomic(filePath, value) {
    const directory = path.dirname(filePath)
    const temp = path.join(directory, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
    try {
        fs.mkdirSync(directory, {recursive: true})
        fs.writeFileSync(temp, typeof value === 'string' || Buffer.isBuffer(value) ? value : `${JSON.stringify(value, null, 2)}\n`)
        fs.renameSync(temp, filePath)
    } catch (error) {
        try {
            fs.rmSync(temp, {force: true})
        } catch {
            // Best effort; staging file lives next to the target.
        }
        throw error
    }
}

const methodKey = (mount, name) => `${mount}#${name}`

function diffMethods(previous = [], next = []) {
    const before = new Map(previous.map(method => [method.name, method]))
    const after = new Map(next.map(method => [method.name, method]))
    const added = []
    const removed = []
    const changed = []
    const docstringOnly = []
    const docstringChanged = []
    for (const name of before.keys()) if (!after.has(name)) removed.push(name)
    for (const [name, nextMethod] of after) {
        const previousMethod = before.get(name)
        if (!previousMethod) {
            added.push(name)
            continue
        }
        const reworded = previousMethod.docstring !== nextMethod.docstring
        if (reworded) docstringChanged.push(name)
        const mechanical = MECHANICAL_METHOD_FIELDS.some(field => !isDeepStrictEqual(previousMethod[field], nextMethod[field]))
        if (mechanical) changed.push(name)
        else if (reworded) docstringOnly.push(name)
    }
    return {added: added.sort(), removed: removed.sort(), changed: changed.sort(), docstringOnly: docstringOnly.sort(), docstringChanged: docstringChanged.sort()}
}

/** Semantic skeleton diff (design/15 §8): services align by mount and methods
 * by `<mount>#<name>`, never by line, because a `_generated` code churn
 * reorders everything. `changed` means a mechanical field moved (params, http
 * triple, pagination, iter pairing, returns, signature class); a docstring-only
 * change is reported apart so a reworded upstream docstring is not mistaken
 * for an API change. `docstringChanged` lists every surviving node whose
 * upstream docstring moved, with or without a mechanical change: the refresh
 * keeps the committed summary over it, so these are the summaries a reviewer
 * must re-read. A service removed wholesale contributes all its methods to
 * `methods.removed`; one added wholesale contributes all of them to
 * `methods.added`. */
function diffSkeletons(previous, next) {
    const before = new Map((previous?.services ?? []).map(service => [service.mount, service]))
    const after = new Map((next?.services ?? []).map(service => [service.mount, service]))
    const services = {added: [], removed: [], changed: [], docstringOnly: [], docstringChanged: []}
    const methods = {added: [], removed: [], changed: [], docstringOnly: [], docstringChanged: []}
    for (const [mount, previousService] of before) {
        if (!after.has(mount)) {
            services.removed.push(mount)
            methods.removed.push(...previousService.methods.map(method => methodKey(mount, method.name)))
        }
    }
    for (const [mount, nextService] of after) {
        const previousService = before.get(mount)
        const methodDiff = diffMethods(previousService?.methods, nextService.methods)
        for (const key of Object.keys(methods)) {
            methods[key].push(...methodDiff[key].map(name => methodKey(mount, name)))
        }
        if (!previousService) {
            services.added.push(mount)
            continue
        }
        const reworded = previousService.docstring !== nextService.docstring
        if (reworded) services.docstringChanged.push(mount)
        const metadata = SERVICE_METADATA_FIELDS.some(field => !isDeepStrictEqual(previousService[field], nextService[field]))
        if (metadata) services.changed.push(mount)
        else if (reworded) services.docstringOnly.push(mount)
    }
    for (const key of Object.keys(methods)) methods[key].sort()
    for (const key of Object.keys(services)) services[key].sort()
    // Every client — root or nested — owns a hub page and its method pages,
    // so the page set changes exactly when the client set changes: a
    // sub-client promoted to a root client keeps its pages (only the layout
    // flag moves), a client removed wholesale takes its hub and method pages
    // away.
    return {
        clientChanged: !isDeepStrictEqual(previous?.client, next?.client),
        services,
        pages: {
            added: services.added,
            removed: services.removed,
        },
        methods,
        methodCount: {before: countMethods(previous), after: countMethods(next)},
    }
}

function countMethods(skeleton) {
    return (skeleton?.services ?? []).reduce((sum, service) => sum + service.methods.length, 0)
}

/** Which SDK operations carry a REST counterpart before and after. Anchors
 * are computed from the http triple against the REST fragment universe, the
 * same rule the bootstrap applies, so `gained`/`lost` preview the anchor
 * changes the PR will carry. */
function diffAnchors(previous, next, universe) {
    const keys = skeleton => {
        const found = new Set()
        for (const service of skeleton.services) {
            for (const method of service.methods) {
                if (method.http && universe.has(`${method.http.method} ${method.http.path}`)) found.add(methodKey(service.mount, method.name))
            }
        }
        return found
    }
    const before = keys(previous)
    const after = keys(next)
    return {
        before: before.size,
        after: after.size,
        gained: [...after].filter(key => !before.has(key)).sort(),
        lost: [...before].filter(key => !after.has(key)).sort(),
    }
}

function resolveTargetTag(tags, targetVersion) {
    if (!targetVersion) {
        const latest = latestStableRelease(tags)
        if (!latest) fail('CLOUD_SDK_UPSTREAM_RELEASE_NOT_FOUND', 'no stable zilliz-sdk release tags found')
        return latest
    }
    // findSdkReleaseTag fails closed on anything but an exact stable x.y.z
    // (CLOUD_SDK_UPSTREAM_VERSION_INVALID): a pre-release suffix is not a
    // version to the strict parser, so it can never become a target.
    return findSdkReleaseTag(tags, targetVersion)
}

// The committed lock is the only source of identity: a refresh moves release,
// pin and provenance and touches nothing else, so a lock can never change
// shape under a pin bump.
function refreshedLock(lock, {version, tag, commit, now}) {
    const {source} = lock
    return {
        ...lock,
        source: {
            ...source,
            release: {version, tag},
            pin: {commit},
            trackedRef: tag,
            lastVerifiedAt: now,
            provenance: {kind: 'release-tag', ref: `${source.repository}/releases/tag/${tag}`},
        },
    }
}

// ---------------------------------------------------------------------------
// Narrative layer
//
// The reviewed part of a fragment is narrative: page titles, summaries and
// sidebar order, method summaries and the per-page release-channel gate. The
// bootstrap re-seeds a page title from the mount, summaries from docstrings,
// stamps one gate on every page and numbers pages by skeleton position, so a
// refresh mirrors the committed narrative back onto every surviving node
// (design/15 §8: align by semantic key). New nodes keep their seed and are
// listed in the plan for curation; a new page lands after the last surviving
// one, so an inserted page never shifts its neighbours' files or a curated
// sidebar order (the loader only requires the orders to be distinct). A
// surviving node whose upstream docstring was reworded keeps its committed
// summary too — that is the point of the mirror — and is listed as well,
// because the preserved wording may now lag upstream. A pin bump therefore
// never rewrites reviewed prose and never flips a release channel; promotion
// stays a reviewed PR of its own.

function readNarrativeLayer(metaDir) {
    const landing = JSON.parse(fs.readFileSync(path.join(metaDir, 'landing.json'), 'utf8'))
    const hubs = new Map()
    const methodPages = new Map()
    const servicesRoot = path.join(metaDir, 'services')
    for (const relative of collectServiceFragments(servicesRoot)) {
        const page = JSON.parse(fs.readFileSync(path.join(servicesRoot, relative), 'utf8'))
        const narrative = {title: page.title, order: page.order, summary: page.summary, nextChannel: page.nextChannel}
        if (page.kind === 'method') {
            // Curated per-parameter descriptions and the reviewed example are
            // part of the narrative layer: the bootstrap seeds defaults, so a
            // refresh must carry reviewed wording over or a pin bump would
            // reset it.
            narrative.paramDescriptions = Object.fromEntries(
                page.params.filter(param => typeof param.description === 'string').map(param => [param.name, param.description]),
            )
            if (typeof page.example === 'string') narrative.example = page.example
            methodPages.set(`${page.mount}#${page.name}`, narrative)
        } else hubs.set(page.mount, narrative)
    }
    return {
        landing: {title: landing.title, order: landing.order, summary: landing.summary, nextChannel: landing.nextChannel},
        hubs,
        methodPages,
    }
}

// The bootstrap writes `nextChannel` between the curated layer and the
// mechanical layer (after `summary` on a hub page, after `docstring` on a
// method page); an inserted gate keeps that position so a regenerated
// fragment stays byte-stable against the bootstrap.
function setPageGate(page, nextChannel) {
    if (nextChannel === undefined) {
        const {nextChannel: omitted, ...rest} = page
        return rest
    }
    if (Object.hasOwn(page, 'nextChannel')) return {...page, nextChannel}
    const anchor = page.kind === 'method' ? 'docstring' : 'summary'
    const entries = Object.entries(page)
    entries.splice(entries.findIndex(([key]) => key === anchor) + 1, 0, ['nextChannel', nextChannel])
    return Object.fromEntries(entries)
}

/** `docstringChanged` carries the semantic diff's `services.docstringChanged`
 * mounts and `methods.docstringChanged` keys: surviving nodes whose upstream
 * docstring moved. Only nodes that were actually mirrored land in the ledger. */
function mirrorNarrativeLayer({from, to, docstringChanged = {}}) {
    const rewordedPages = docstringChanged.pages ?? new Set()
    const rewordedMethods = docstringChanged.methods ?? new Set()
    const previous = readNarrativeLayer(from)
    const narrative = {
        preservedPages: 0,
        preservedMethods: 0,
        seededPages: [],
        seededMethods: [],
        orphanedParamDescriptions: [],
        gate: {include: 0, none: 0},
        preservedDocstringChanged: {pages: [], methods: []},
    }
    // The landing is mirrored like any page: its curated body and its own gate
    // come back, so the manual's channel never depends on what the bootstrap
    // was told to stamp.
    const landingPath = path.join(to, 'landing.json')
    let landing = JSON.parse(fs.readFileSync(landingPath, 'utf8'))
    if (typeof previous.landing.title === 'string') landing.title = previous.landing.title
    if (typeof previous.landing.summary === 'string') landing.summary = previous.landing.summary
    landing = setPageGate(landing, previous.landing.nextChannel)
    writeJsonAtomic(landingPath, landing)
    // The mirrored order of every page, landing first. The fragment
    // inventory's entries must equal their fragments, orders included, so the
    // inventory below is rewritten from this map instead of riding the
    // bootstrap's numbering.
    const mirroredOrders = new Map([[landing.mount, landing.order]])

    const stagedServicesRoot = path.join(to, 'services')
    const staged = collectServiceFragments(stagedServicesRoot)
        .map(relative => ({relative, page: JSON.parse(fs.readFileSync(path.join(stagedServicesRoot, relative), 'utf8'))}))
    const survivingOrder = page => (page.kind === 'method'
        ? previous.methodPages.get(`${page.mount}#${page.name}`)?.order
        : previous.hubs.get(page.mount)?.order)
    // Sidebar order: every surviving page keeps its committed position; a new
    // page (a new client's hub and method pages, or a new method page on a
    // surviving client) takes the next free one after the last surviving
    // page, assigned parent-client-first, hub-before-its-methods.
    let nextOrder = Math.max(landing.order ?? -1, ...staged.map(({page}) => survivingOrder(page) ?? -1)) + 1
    for (const {relative, page: stagedPage} of staged
        .filter(({page}) => survivingOrder(page) !== undefined)
        .sort((left, right) => left.page.order - right.page.order)) {
        const before = stagedPage.kind === 'method' ? previous.methodPages.get(`${stagedPage.mount}#${stagedPage.name}`) : previous.hubs.get(stagedPage.mount)
        let page = stagedPage
        // The schema requires these, so a committed fragment without one
        // is a broken baseline; guarding only keeps a bad value from
        // replacing the staged one with an undefined key.
        if (typeof before.title === 'string') page.title = before.title
        if (typeof before.order === 'number') page.order = before.order
        if (typeof before.summary === 'string') {
            page.summary = before.summary
            const reworded = page.kind === 'method' ? rewordedMethods.has(`${page.mount}#${page.name}`) : rewordedPages.has(page.mount)
            if (reworded) narrative.preservedDocstringChanged[page.kind === 'method' ? 'methods' : 'pages'].push(page.kind === 'method' ? `${page.mount}#${page.name}` : page.mount)
        }
        page = setPageGate(page, before.nextChannel)
        if (page.kind === 'method') {
            if (typeof before.example === 'string') page.example = before.example
            for (const [paramName, description] of Object.entries(before.paramDescriptions ?? {})) {
                const param = page.params.find(candidate => candidate.name === paramName)
                if (param) param.description = description
                else narrative.orphanedParamDescriptions.push(`${page.mount}#${page.name}.${paramName}`)
            }
            narrative.preservedMethods += 1
            mirroredOrders.set(`${page.mount}#${page.name}`, page.order)
        } else {
            narrative.preservedPages += 1
            mirroredOrders.set(page.mount, page.order)
        }
        narrative.gate[page.nextChannel === undefined ? 'none' : 'include'] += 1
        writeJsonAtomic(path.join(stagedServicesRoot, relative), page)
    }
    for (const {relative, page: stagedPage} of staged
        .filter(({page}) => survivingOrder(page) === undefined)
        .sort((left, right) => mountPath(left.page.mount).localeCompare(mountPath(right.page.mount), 'en')
            || (left.page.kind === 'service' ? 0 : 1) - (right.page.kind === 'service' ? 0 : 1)
            || (left.page.name ?? '').localeCompare(right.page.name ?? '', 'en'))) {
        let page = stagedPage
        page.order = nextOrder
        nextOrder += 1
        if (page.kind === 'method') {
            const key = `${page.mount}#${page.name}`
            narrative.seededMethods.push(key)
            mirroredOrders.set(key, page.order)
        } else {
            narrative.seededPages.push(page.mount)
            mirroredOrders.set(page.mount, page.order)
        }
        narrative.gate[page.nextChannel === undefined ? 'none' : 'include'] += 1
        writeJsonAtomic(path.join(stagedServicesRoot, relative), page)
    }
    const inventoryPath = path.join(to, 'fragment-inventory.json')
    const inventory = JSON.parse(fs.readFileSync(inventoryPath, 'utf8'))
    // Inventory entries carry no method name, so they are matched to their
    // page through the fragment path (inventory fragments are meta-relative;
    // the staged list is services-relative, and the landing is its own entry).
    const ordersByFragment = new Map([
        ['landing.json', landing.order],
        ...staged.map(({relative, page}) => [`services/${relative}`, mirroredOrders.get(pageIdentity(page))]),
    ])
    for (const entry of inventory.pages) {
        const order = ordersByFragment.get(entry.fragment)
        if (order === undefined) fail('CLOUD_SDK_INVENTORY_MISMATCH', `${entry.fragment}: no mirrored page for the inventory entry`)
        entry.order = order
    }
    writeJsonAtomic(inventoryPath, inventory)
    // Shared markdown fragments (for example the transport-parameters
    // section included on every method page) are curated meta inputs, not
    // per-page narrative: carry them into the staged tree so the generator
    // smoke gate and the installed tree see the reviewed prose.
    copyMetaFragments(from, to)
    copyMetaI18n(from, to)
    pruneStagedI18n(to)
    narrative.seededPages.sort()
    narrative.seededMethods.sort()
    narrative.orphanedParamDescriptions.sort()
    for (const list of Object.values(narrative.preservedDocstringChanged)) list.sort()
    return narrative
}

// Copies the curated meta/fragments/ directory from `from` to `to` when it
// exists. Used by the refresh mirror (committed -> staged) and by the
// install step (staged -> committed); a baseline predating the directory is
// left without one rather than failing a refresh.
function copyMetaDir(from, to, name) {
    const source = path.join(from, name)
    if (!fs.existsSync(source)) return false
    const target = path.join(to, name)
    fs.rmSync(target, {recursive: true, force: true})
    fs.cpSync(source, target, {recursive: true})
    return true
}

function copyMetaFragments(from, to) {
    return copyMetaDir(from, to, 'fragments')
}

function copyMetaI18n(from, to) {
    return copyMetaDir(from, to, 'i18n')
}

function visibleParamNames(page) {
    return new Set((page.params ?? []).filter(param => !param.plumbing).map(param => param.name))
}

// Overlay prune runs on the staged tree immediately after the narrative
// mirror. That tree can temporarily omit a page gate the bootstrap stamped,
// so index pages from fragment bytes instead of the schema-strict loader.
function stagedOverlayIndex(metaDir) {
    const pages = []
    const landing = JSON.parse(fs.readFileSync(path.join(metaDir, 'landing.json'), 'utf8'))
    pages.push(landing)
    const servicesRoot = path.join(metaDir, 'services')
    for (const relative of collectServiceFragments(servicesRoot)) {
        pages.push(JSON.parse(fs.readFileSync(path.join(servicesRoot, relative), 'utf8')))
    }
    return {
        bySlug: new Map(pages.filter(page => typeof page.slug === 'string').map(page => [page.slug, page])),
        byIdentity: new Map(pages.filter(page => typeof page.mount === 'string').map(page => [pageIdentity(page), page])),
    }
}

function pruneKeyedMap(map, keep) {
    if (!map || typeof map !== 'object') return map
    const next = {}
    for (const [key, value] of Object.entries(map)) {
        if (keep(key, value)) next[key] = value
    }
    return next
}

function pruneParamDescriptions(paramDescriptions, byIdentity) {
    if (!paramDescriptions || typeof paramDescriptions !== 'object') return paramDescriptions
    const next = {}
    for (const [identity, params] of Object.entries(paramDescriptions)) {
        const page = byIdentity.get(identity)
        if (!page || page.kind !== 'method' || !params || typeof params !== 'object') continue
        const visible = visibleParamNames(page)
        const kept = {}
        for (const [name, entry] of Object.entries(params)) {
            if (visible.has(name)) kept[name] = entry
        }
        if (Object.keys(kept).length > 0) next[identity] = kept
    }
    return next
}

function pruneProvenanceEntries(entries, {bySlug, byIdentity}) {
    if (!entries || typeof entries !== 'object') return entries
    const next = {}
    for (const [key, value] of Object.entries(entries)) {
        if (key === 'transportParameters' || bySlug.has(key)) {
            next[key] = value
            continue
        }
        if (key.startsWith('summary:')) {
            if (bySlug.has(key.slice('summary:'.length))) next[key] = value
            continue
        }
        if (key.startsWith('docstring:')) {
            const page = byIdentity.get(key.slice('docstring:'.length))
            if (page && (page.kind === 'method' || page.kind === 'service')) next[key] = value
            continue
        }
        if (key.startsWith('param:')) {
            const body = key.slice('param:'.length)
            const separator = body.lastIndexOf('#')
            const identity = separator === -1 ? body : body.slice(0, separator)
            const paramName = separator === -1 ? '' : body.slice(separator + 1)
            const page = byIdentity.get(identity)
            if (page?.kind === 'method' && visibleParamNames(page).has(paramName)) next[key] = value
        }
    }
    return next
}

// A pin bump can add or remove pages. English overlay loaders and P3b
// identity loaders fail closed on keys whose slug/method/parameter no longer
// exists, so the staged i18n tree must drop those keys before translation,
// parity or generation. Leftover translated summaries stay tolerated on read
// and are left in place; surviving reviewed entries stay untouched; new pages
// remain absent until curation/translation.
function pruneStagedI18n(metaDir) {
    const i18nDir = path.join(metaDir, 'i18n')
    if (!fs.existsSync(i18nDir)) return
    const {bySlug, byIdentity} = stagedOverlayIndex(metaDir)
    for (const name of fs.readdirSync(i18nDir)) {
        if (!name.endsWith('.json')) continue
        const file = path.join(i18nDir, name)
        const document = JSON.parse(fs.readFileSync(file, 'utf8'))
        const before = JSON.stringify(document)
        const pruneEnglishSummaries = name === 'en.json' || name === 'en.proposals.json' || document.locale === 'en'
        if (document.summaries && pruneEnglishSummaries) {
            document.summaries = pruneKeyedMap(document.summaries, slug => bySlug.has(slug))
        }
        if (document.docstrings) {
            document.docstrings = pruneKeyedMap(document.docstrings, identity => {
                const page = byIdentity.get(identity)
                return Boolean(page && (page.kind === 'method' || page.kind === 'service'))
            })
        }
        if (document.paramDescriptions) document.paramDescriptions = pruneParamDescriptions(document.paramDescriptions, byIdentity)
        if (document.entries) document.entries = pruneProvenanceEntries(document.entries, {bySlug, byIdentity})
        if (JSON.stringify(document) !== before) writeJsonAtomic(file, document)
    }
}

// ---------------------------------------------------------------------------
// Installation

/** Install a staged meta tree over the committed one. Each file lands by
 * rename; fragments and inventory go first, the skeleton next and the lock
 * last, so an interrupted install never leaves a lock pinning a release whose
 * skeleton is not there. A partial install is caught before it can become a
 * PR: the workflow runs the parity and upstream suites on the result. */
function installMetaTree({from, to, skeletonPath, lockPath, lock}) {
    const stagedServices = collectServiceFragments(path.join(from, 'services')).sort()
    const targetServices = path.join(to, 'services')
    for (const relative of stagedServices) {
        writeJsonAtomic(path.join(targetServices, relative), fs.readFileSync(path.join(from, 'services', relative)))
    }
    for (const relative of collectServiceFragments(targetServices).sort()) {
        if (!stagedServices.includes(relative)) fs.rmSync(path.join(targetServices, relative))
    }
    // A removed client leaves its method-page directories behind; prune them
    // so the installed tree carries no empty directories.
    const pruneEmpty = directory => {
        for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
            if (entry.isDirectory()) {
                pruneEmpty(path.join(directory, entry.name))
                if (fs.readdirSync(path.join(directory, entry.name)).length === 0) fs.rmdirSync(path.join(directory, entry.name))
            }
        }
    }
    pruneEmpty(targetServices)
    for (const relative of META_FILES) {
        writeJsonAtomic(path.join(to, relative), fs.readFileSync(path.join(from, relative)))
    }
    copyMetaFragments(from, to)
    copyMetaI18n(from, to)
    writeJsonAtomic(skeletonPath, fs.readFileSync(path.join(from, 'upstream', SKELETON_NAME)))
    // Long-term decision results (D3/D4) travel with the meta tree and land
    // before the lock; the committed store is only replaced when this refresh
    // staged a merged store (agent off keeps the existing store untouched).
    const stagedDecisions = path.join(from, 'upstream', 'decisions.jsonl')
    if (fs.existsSync(stagedDecisions)) {
        writeJsonAtomic(path.join(to, 'upstream', 'decisions.jsonl'), fs.readFileSync(stagedDecisions))
    }
    writeJsonAtomic(lockPath, lock)
}

// ---------------------------------------------------------------------------

function renderRefreshReportMarkdown(report) {
    // refresh-plan.md becomes the Draft PR body, so a large agent section is
    // collapsed before the plan can outgrow GitHub's body limit — a failed
    // `gh pr create` would trip the lane's backoff instead of opening the PR
    // (plan §5.4). Off keeps today's bytes exactly.
    const render = collapsed => {
        const lines = [`## cloud-sdk (zilliz-sdk) upstream refresh — ${report.generatedAt}`, '']
        lines.push(`- status: **${report.status}**`)
        lines.push(`- repository: \`${report.source.repository}\``)
        lines.push(`- from: \`${report.from.tag}\` (\`${report.from.commit.slice(0, 7)}\`)`)
        if (report.to) lines.push(`- to: \`${report.to.tag}\` (\`${report.to.commit.slice(0, 7)}\`)`)
        if (report.narrative) {
            const {makeItem, renderItemsFromReport} = require('../../common/upstream/cloud-only-adjudication')
            const pages = report.narrative.seededPages ?? []
            const methods = report.narrative.seededMethods ?? []
            lines.push('')
            lines.push(renderItemsFromReport({
                lane: 'cloud-sdk',
                source: 'zilliz-sdk',
                items: [
                    ...pages.map(page => makeItem({
                        lane: 'cloud-sdk',
                        kind: 'seeded-page',
                        naturalKey: page,
                        mode: 'staging',
                        summary: 'seeded client page',
                    })),
                    ...methods.map(method => makeItem({
                        lane: 'cloud-sdk',
                        kind: 'seeded-method',
                        naturalKey: method,
                        mode: 'staging',
                        summary: 'seeded method page',
                    })),
                ],
            }).trimEnd())
        }
        if (report.diff) {
            const {clientChanged, services, pages, methods, methodCount, anchors} = report.diff
            lines.push('')
            lines.push('### Skeleton diff')
            lines.push('')
            lines.push(`- client entry changed: ${clientChanged ? 'yes' : 'no'}`)
            lines.push(`- services: +${services.added.length} / ~${services.changed.length} / -${services.removed.length} (client pages +${pages.added.length} / -${pages.removed.length}; each new method below is also a new page)`)
            lines.push(`- methods: +${methods.added.length} / ~${methods.changed.length} / -${methods.removed.length} (${methodCount.before} -> ${methodCount.after}); docstring-only: ${methods.docstringOnly.length}`)
            lines.push(`- REST anchors: ${anchors.before} -> ${anchors.after} (+${anchors.gained.length} gained / -${anchors.lost.length} lost)`)
            const list = (label, items) => {
                if (items.length > 0) lines.push(`  - ${label}: ${items.map(item => `\`${item}\``).join(', ')}`)
            }
            list('added services', services.added)
            list('removed services', services.removed)
            list('changed services', services.changed)
            list('docstring-only services', services.docstringOnly)
            list('added methods', methods.added)
            list('removed methods', methods.removed)
            list('changed methods (params / http / pagination / returns)', methods.changed)
            list('docstring-only methods', methods.docstringOnly)
            list('anchors gained', anchors.gained)
            list('anchors lost', anchors.lost)
        }
        if (report.narrative) {
            const {preservedPages, preservedMethods, seededPages, seededMethods, orphanedParamDescriptions = [], gate, preservedDocstringChanged} = report.narrative
            lines.push('')
            lines.push('### Narrative layer')
            lines.push('')
            lines.push(`- reviewed titles, sidebar order and summaries mirrored onto surviving pages: ${preservedPages} client page(s), ${preservedMethods} method page(s)`)
            lines.push(`- per-page release-channel gate preserved: ${gate.include} staged on NEXT, ${gate.none} without a gate (a pin bump never flips a channel)`)
            lines.push(`- needs summary curation (seeded from the upstream docstring): ${seededPages.length} new client page(s), ${seededMethods.length} new method page(s)`)
            const list = (label, items) => {
                if (items.length > 0) lines.push(`  - ${label}: ${items.map(item => `\`${item}\``).join(', ')}`)
            }
            list('new clients (hub plus their method pages)', seededPages)
            list('new methods (each a new page)', seededMethods)
            if (seededPages.length > 0) {
                lines.push(`- new pages are numbered after the last surviving page (the sidebar groups pages by plane and client and sorts within each group, so a new client lands last in its plane's category and a new method page last in its client's); move one with \`order\` and the matching \`fragment-inventory.json\` entry in this PR if it belongs elsewhere`)
            }
            lines.push(`- preserved summaries whose upstream docstring changed (decide whether the reviewed wording still fits): ${preservedDocstringChanged.pages.length} page(s), ${preservedDocstringChanged.methods.length} method(s)`)
            list('pages', preservedDocstringChanged.pages)
            list('methods', preservedDocstringChanged.methods)
            if (orphanedParamDescriptions.length > 0) {
                lines.push(`- curated parameter descriptions whose parameter the release removed (re-home or drop them): ${orphanedParamDescriptions.length}`)
                list('descriptions', orphanedParamDescriptions)
            }
        }
        if (report.agent && report.agent.status !== 'off') {
            lines.push(...renderAgentSection(report.agent, {collapsed}))
        }
        if (report.englishPolish) {
            lines.push(...renderEnglishPolishSection(report.englishPolish, {collapsed}))
        }
        if (report.decisionStore) {
            lines.push('', '### Decision store (long-term results)', '')
            lines.push(`- appended ${report.decisionStore.appended} record(s) · ${report.decisionStore.total} total in \`meta/upstream/decisions.jsonl\` (candidate/proposal id, input hash, actor, outcome, reason/evidence); raw transcripts stay in the run artifact`)
        }
        if (report.translation) {
            const localeEntries = report.translation.locales && typeof report.translation.locales === 'object'
                ? Object.entries(report.translation.locales)
                : [[report.translation.locale ?? 'zh-CN', report.translation]]
            const translationScope = report.translation.scope ?? 'summaries'
            const legacySummary = localeEntries.length === 1 && translationScope === 'summaries'
            if (legacySummary) {
                const [, localeReport] = localeEntries[0]
                const {complete, counts, pending = [], mode, status, reason} = localeReport
                lines.push('')
                lines.push('### Translation (zh-CN summaries)')
                lines.push('')
                lines.push(`- stage: \`${mode ?? 'report'}\` · status: **${status ?? 'report'}**${reason ? ` (${reason})` : ''}`)
                if (complete) {
                    lines.push(`- all ${counts?.total ?? 0} page summary key(s) present under \`summaries\` (reviewed or translated; D8 single source, no \`methodSummaries\`)`)
                } else {
                    lines.push(`- status code: \`${localeReport.code ?? 'CLOUD_SDK_TRANSLATION_PENDING'}\` — ${counts?.pending ?? pending.length} of ${counts?.total ?? 0} summary key(s) pending (missing ${counts?.missing ?? 0}, changed ${counts?.changed ?? 0}); report mode lists them, stage/publish fail closed, apply opens a Draft PR`)
                    if (pending.length > 0) {
                        lines.push(`- pending keys: ${pending.slice(0, 20).map(entry => `\`${entry.key}\` (${entry.reason})`).join(', ')}${pending.length > 20 ? ` (+${pending.length - 20} more in \`translation-pending.json\`)` : ''}`)
                    }
                }
            } else {
                lines.push('')
                const headingScope = translationScope === 'full' ? 'P3b full' : translationScope
                lines.push(`### Translation (${headingScope}: ${localeEntries.map(([locale]) => locale).join(', ')})`)
                lines.push('')
                if (report.translation.pilot) {
                    const pilotParts = []
                    if (report.translation.pilot.sections?.length > 0) pilotParts.push(`sections: ${report.translation.pilot.sections.map(section => `\`${section}\``).join(', ')}`)
                    if (report.translation.pilot.pageSlugs?.length > 0) pilotParts.push(`page slugs: ${report.translation.pilot.pageSlugs.map(slug => `\`${slug}\``).join(', ')}`)
                    lines.push(`- pilot scope (authorized backfill subset; out-of-scope fields keep their English bytes): ${pilotParts.join(' · ')}`)
                }
                if (report.translation.limits && Object.keys(report.translation.limits).length > 0) {
                    const limitParts = Object.entries(report.translation.limits)
                        .filter(([, value]) => value !== null && value !== undefined)
                        .map(([key, value]) => `${key}=${value}`)
                    if (limitParts.length > 0) lines.push(`- limits: ${limitParts.join(' · ')}`)
                }
                for (const [locale, localeReport] of localeEntries) {
                    const {complete, counts, pending = [], mode, status, reason} = localeReport
                    lines.push(`- **${locale}**: stage \`${mode ?? 'report'}\` · status **${status ?? 'report'}**${reason ? ` (${reason})` : ''} · ${complete ? 'complete' : `\`${localeReport.code ?? 'CLOUD_SDK_TRANSLATION_PENDING'}\` ${counts?.pending ?? pending.length}/${counts?.total ?? 0} pending (missing ${counts?.missing ?? 0}, changed ${counts?.changed ?? 0}, pending English review ${counts?.pendingEnglishReview ?? 0})`}`)
                    if (!complete && pending.length > 0) {
                        lines.push(`  - pending keys: ${pending.slice(0, 20).map(entry => `\`${entry.key}\` (${entry.reason}${entry.detail ? `: ${entry.detail}` : ''})`).join(', ')}${pending.length > 20 ? ` (+${pending.length - 20} more in \`translation-pending.json\`)` : ''}`)
                    }
                }
                if (!report.translation.complete) {
                    lines.push('- report mode lists the exact pending keys per locale; stage/publish fail closed until every reviewed English source and translation is complete; apply still opens a Draft PR')
                }
            }
        }
        if (report.parity) {
            lines.push('')
            lines.push('### Verification in this run')
            lines.push('')
            lines.push(`- parity: ${report.parity.pages} pages, ${report.parity.methods} methods, ${report.parity.anchored} REST anchors against ${report.parity.restOps} REST operations`)
            lines.push(`- generation smoke gate: ${report.generation.pages} pages, sidebar and derivation manifest generated into a scratch root (the published pages, sidebar and manifest are dev-owned publication state regenerated by the master-to-dev sync, never committed here)`)
            lines.push('')
            lines.push('### Review checklist')
            lines.push('')
            lines.push('- [ ] Curate the seeded summaries listed above (the only prose a refresh writes is the docstring seed).')
            if (report.translation && report.translation.complete === false) {
                const scope = report.translation.scope ?? 'summaries'
                if (scope === 'summaries') {
                    lines.push('- [ ] Fill the pending zh-CN summary keys listed under Translation on this Draft PR; stage/publish fail closed until every page summary is present.')
                } else {
                    lines.push('- [ ] Resolve the pending keys listed under Translation (including `pending-english-review` keys that lack merged reviewed English curation) on this Draft PR; stage/publish fail closed until every reviewed English source and translation is complete.')
                }
            }
            lines.push('- [ ] Preserved summaries over a changed upstream docstring: re-read the client and method pages listed above; the reviewed wording was kept, not re-seeded.')
            lines.push('- [ ] Removed services / methods: confirm the retired pages and anchors are intended upstream removals.')
            lines.push('- [ ] Changed methods: read the params / http / pagination sections of the affected method pages.')
            if (report.agent?.status === 'apply') {
                lines.push('- [ ] Re-read the Adopted list in the agent stage; that prose is model-drafted and validated, not human-written.')
            }
            if (report.englishPolish) {
                lines.push('- [ ] Review the English curation proposals in `meta/i18n/en.proposals.json` (all `agent_proposed`, never rendered or reviewed; promote accepted entries into `meta/i18n/en.json` only after human review).')
            }
            lines.push('- [ ] `pnpm test:cloud-sdk-publication-contract` and `pnpm test:cloud-sdk-upstream` pass on this commit.')
        }
        if (report.status === 'refresh-available') {
            lines.push('')
            lines.push('A newer stable release is available. Re-run with `--apply` (or let the watchdog dispatch the refresh workflow) to move the pin.')
        }
        if (report.tagsTruncated) {
            lines.push('')
            lines.push('- warning: tag listing reached its page limit and may be truncated; verify the target release exists before relying on this report')
        }
        return `${lines.join('\n')}\n`
    }
    const full = render(false)
    const hasAgentSections = (report.agent && report.agent.status !== 'off')
        || (report.englishPolish && report.englishPolish.report?.status !== 'off')
    if (!hasAgentSections || full.length <= AGENT_BODY_BUDGET) return full
    const collapsed = render(true)
    if (collapsed.length <= AGENT_BODY_HARD_CAP) return collapsed
    const note = '\n- warning: the plan body exceeded the hard cap and was truncated; the full plan and agent-report.json are in the run artifact\n'
    return collapsed.slice(0, AGENT_BODY_HARD_CAP - note.length).replace(/\n[^\n]*\n$/u, '\n') + note
}

function writeRefreshReport(report, outDir) {
    if (!outDir) return report
    fs.mkdirSync(outDir, {recursive: true})
    writeJsonAtomic(path.join(outDir, 'refresh-plan.json'), report)
    fs.writeFileSync(path.join(outDir, 'refresh-plan.md'), renderRefreshReportMarkdown(report))
    return report
}

async function runRefresh({
    lockPath,
    metaDir,
    skeletonPath,
    restMetaDir = path.join(REPO_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'rest', 'meta', 'openapi'),
    targetVersion = null,
    apply = false,
    outDir = null,
    pythonBin = 'python3',
    gitBin = 'git',
    fetchImpl = globalThis.fetch,
    token = null,
    checkoutRootFactory = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-refresh-')),
    now = new Date(),
    // Agent describe + triage stage (plan 2026-12-19). Default `off` keeps
    // every byte of the refresh identical to a run without the stage; the
    // HTTP gateway client is injected by the refresh CLI (agent-gateway.js),
    // never built here — this module stays network-free.
    agentMode = 'off',
    agentClient = null,
    agentLimits = {},
    exampleValidator = null,
    // `--agent-decisions` replay: re-validate a recorded agent-decisions.jsonl
    // at zero cost instead of calling the gateway (plan §7.3).
    agentReplayContent = null,
    agentReplayPath = null,
    // Staging mode (US-01/03/08B): `report` is read-only, `stage` writes only
    // the isolated staging tree, `apply` installs after every gate. Omitted
    // keeps the legacy `--apply` behavior (apply=true -> apply, else report).
    mode = null,
    // Cloud-sdk zh-CN summaries translation stage (D1): shared stage mode
    // resolved on the staged tree. Stage/apply default `apply` (translate
    // missing/changed keys and fail closed if incomplete); report always runs
    // the zero-call report mode.
    translationMode = null,
    // P3b activation: `summaries` keeps the legacy zh-CN summary-only byte-
    // identical behavior; `full` enables the all-narrative-fields-except-
    // examples contract for both locales (H.11 reviewed-English-only source,
    // grouped pending artifact, fail-closed gates).
    translationScope = 'summaries',
    translationLocales = null,
    // P3b pilot scope (PR-8): deterministic in-scope field restriction shared
    // with the generator completeness gate; null/undefined is the full
    // universe.
    translationPilot = null,
    // P3b enablement observability: the resolved limits/budget echoed into
    // the run report so a pilot's caps are auditable in the PR body.
    translationLimitsMeta = null,
    translationClient = null,
    translationCreateClient = null,
    translationEnv = undefined,
    translationLimits = {},
    translationCache = undefined,
    translationChangedKeys = [],
    // P3b replay (PR-8): re-validate a recorded translation decisions JSONL at
    // zero cost instead of calling the gateway.
    translationReplayContent = null,
    translationReplayPath = null,
    translationProvider = undefined,
    translationNow = undefined,
    translationSleep = undefined,
    translationHooks = undefined,
    translationModel = undefined,
    translationMissingKey = 'degrade',
    // English prose polish stage (PR-2): default `off`; proposals/apply runs
    // only on the isolated staged tree and never writes reviewed `en.json`,
    // fragments or generated pages.
    englishPolishMode = 'off',
    englishPolishClient = null,
    englishPolishLimits = {},
    englishPolishSelection = null,
    englishPolishPaths = null,
    englishPolishEnv = undefined,
    englishPolishReplayContent = null,
    englishPolishReplayPath = null,
    englishPolishNow = undefined,
    englishPolishSleep = undefined,
    englishPolishHooks = undefined,
} = {}) {
    if (!lockPath) fail('CLOUD_SDK_UPSTREAM_LOCK_PATH_REQUIRED', 'pass lockPath')
    const effectiveMode = mode ?? (apply ? 'apply' : 'report')
    if (!['report', 'stage', 'apply'].includes(effectiveMode)) {
        fail('CLOUD_SDK_REFRESH_MODE_INVALID', `mode must be one of report, stage, apply; got ${JSON.stringify(effectiveMode).slice(0, 60)}`)
    }
    const stageEnabled = effectiveMode !== 'report'
    const installEnabled = effectiveMode === 'apply'
    const effectiveTranslationMode = effectiveMode === 'report' ? 'report' : (translationMode ?? 'apply')
    if (!['summaries', 'full'].includes(translationScope)) {
        fail('CLOUD_SDK_TRANSLATION_SCOPE_INVALID', `translationScope must be summaries or full; got ${JSON.stringify(translationScope).slice(0, 40)}`)
    }
    let effectiveTranslationLocales
    if (translationLocales === null || translationLocales === undefined) {
        effectiveTranslationLocales = translationScope === 'full' ? ['zh-CN', 'ja-JP'] : ['zh-CN']
    } else {
        if (!Array.isArray(translationLocales) || translationLocales.length === 0) {
            fail('CLOUD_SDK_TRANSLATION_LOCALE', 'translationLocales must be a non-empty array')
        }
        for (const locale of translationLocales) {
            if (!['zh-CN', 'ja-JP'].includes(locale)) {
                fail('CLOUD_SDK_TRANSLATION_LOCALE', `unsupported translation locale ${JSON.stringify(locale).slice(0, 40)}`)
            }
        }
        if (new Set(translationLocales).size !== translationLocales.length) {
            fail('CLOUD_SDK_TRANSLATION_LOCALE', 'translationLocales must be unique')
        }
        effectiveTranslationLocales = [...translationLocales]
    }
    const primaryTranslationLocale = effectiveTranslationLocales.includes('zh-CN') ? 'zh-CN' : effectiveTranslationLocales[0]
    const pendingArtifactFilename = locale => (
        effectiveTranslationLocales.length > 1 && locale !== primaryTranslationLocale
            ? `translation-pending.${locale}.json`
            : 'translation-pending.json'
    )

    async function translateMeta(targetMetaDir, runTranslationMode) {
        const localeRuns = []
        for (const locale of effectiveTranslationLocales) {
            const translation = await runCloudSdkTranslation({
                metaDir: targetMetaDir,
                locale,
                translationScope,
                mode: runTranslationMode,
                changedKeys: translationChangedKeys,
                ...(translationPilot ? {pilot: translationPilot} : {}),
                ...(translationClient ? {client: translationClient} : {}),
                ...(translationCreateClient ? {createClient: translationCreateClient} : {}),
                ...(translationEnv !== undefined ? {env: translationEnv} : {}),
                ...(translationLimits ? {limits: translationLimits} : {}),
                ...(translationCache !== undefined ? {cache: translationCache} : {}),
                ...(translationProvider !== undefined ? {provider: translationProvider} : {}),
                ...(translationNow !== undefined ? {now: translationNow} : {}),
                ...(translationSleep !== undefined ? {sleep: translationSleep} : {}),
                ...(translationHooks !== undefined ? {hooks: translationHooks} : {}),
                ...(translationModel !== undefined ? {model: translationModel} : {}),
                ...(translationReplayContent !== null && translationReplayContent !== undefined ? {replayContent: translationReplayContent} : {}),
                ...(translationReplayPath ? {replayDecisionsPath: translationReplayPath} : {}),
                missingKey: translationMissingKey,
            })
            const pendingArtifactPath = outDir
                ? writeTranslationPendingArtifact(translation.pending, outDir, {filename: pendingArtifactFilename(locale)})
                : null
            localeRuns.push({locale, translation, pendingArtifactPath})
        }
        return {localeRuns}
    }

    function localeTranslationReports(localeRuns, gateMode) {
        return localeRuns.map(({locale, translation, pendingArtifactPath}) => {
            // Apply installs a reviewable Draft PR even when English review or
            // translations are still pending. Stage and publish stay fail-closed.
            const gate = gateMode === 'apply'
                ? evaluateTranslationGate({mode: 'report', pending: translation.pending, lane: 'cloud-sdk'})
                : assertCloudSdkTranslationComplete({pending: translation.pending, mode: gateMode})
            return {
                locale,
                translation,
                artifactPath: pendingArtifactPath,
                report: buildTranslationReport({
                    result: translation.result,
                    pending: translation.pending,
                    gate,
                    gateMode,
                    artifactPath: pendingArtifactPath,
                }),
            }
        })
    }

    function aggregateTranslationReport(localeReports) {
        const byLocale = Object.fromEntries(localeReports.map(entry => [entry.locale, entry.report]))
        const primary = byLocale[primaryTranslationLocale] ?? localeReports[0].report
        if (localeReports.length === 1) {
            return {
                ...primary,
                locale: localeReports[0].locale,
                scope: primary.scope,
                locales: byLocale,
                ...(translationPilot ? {pilot: primary.pilot ?? translationPilot} : {}),
                ...(translationLimitsMeta ? {limits: translationLimitsMeta} : {}),
            }
        }
        const complete = localeReports.every(entry => entry.report.complete)
        const pending = localeReports.flatMap(entry => entry.report.pending.map(item => ({...item, locale: entry.locale})))
        const counts = {
            total: localeReports.reduce((sum, entry) => sum + (entry.report.counts?.total ?? 0), 0),
            pending: localeReports.reduce((sum, entry) => sum + (entry.report.counts?.pending ?? 0), 0),
            missing: localeReports.reduce((sum, entry) => sum + (entry.report.counts?.missing ?? 0), 0),
            changed: localeReports.reduce((sum, entry) => sum + (entry.report.counts?.changed ?? 0), 0),
            seed: localeReports.reduce((sum, entry) => sum + (entry.report.counts?.seed ?? 0), 0),
            pendingEnglishReview: localeReports.reduce((sum, entry) => sum + (entry.report.counts?.pendingEnglishReview ?? 0), 0),
            complete: localeReports.reduce((sum, entry) => sum + (entry.report.counts?.complete ?? 0), 0),
        }
        const sections = {}
        for (const section of ['summaries', 'docstrings', 'paramDescriptions', 'transportParameters']) {
            const entries = localeReports.map(entry => entry.report.sections?.[section]).filter(Boolean)
            if (entries.length === 0) continue
            sections[section] = {
                total: entries.reduce((sum, item) => sum + item.total, 0),
                pending: entries.reduce((sum, item) => sum + item.pending, 0),
                missing: entries.reduce((sum, item) => sum + (item.missing ?? 0), 0),
                changed: entries.reduce((sum, item) => sum + (item.changed ?? 0), 0),
                seed: entries.reduce((sum, item) => sum + (item.seed ?? 0), 0),
                pendingEnglishReview: entries.reduce((sum, item) => sum + (item.pendingEnglishReview ?? 0), 0),
                complete: entries.reduce((sum, item) => sum + item.complete, 0),
            }
        }
        return {
            ...primary,
            locale: primaryTranslationLocale,
            complete,
            code: complete ? null : 'CLOUD_SDK_TRANSLATION_PENDING',
            counts,
            sections: Object.keys(sections).length > 0 ? sections : null,
            pilot: primary.pilot ?? (translationPilot ?? null),
            ...(translationLimitsMeta ? {limits: translationLimitsMeta} : {}),
            pendingEnglishReview: counts.pendingEnglishReview,
            pending,
            locales: byLocale,
        }
    }
    // The lock lives one level below meta/ (`meta/upstream/`), so the default
    // meta tree — what the workflow and the runbook's --apply use, neither of
    // which passes --meta — is exactly one level up from the lock.
    const committedMeta = metaDir ?? path.resolve(path.dirname(lockPath), '..')
    const committedSkeleton = skeletonPath ?? path.join(path.dirname(lockPath), SKELETON_NAME)

    const {lock, source} = loadCloudSdkUpstreamLock(lockPath)
    const pinnedTriple = parseVersion(source.release.version, {errorPrefix: 'CLOUD_SDK_UPSTREAM_LOCK_INVALID'})
    const generatedAt = now.toISOString()

    const {tags, truncated: tagsTruncated} = await scanSdkTags(fetchImpl, {repository: source.repository, token})
    const target = resolveTargetTag(tags, targetVersion)
    if (!target.commit) {
        fail('CLOUD_SDK_UPSTREAM_RELEASE_COMMIT_MISSING', `tag ${target.tag} carries no commit sha`)
    }
    const base = {
        schemaVersion: '1.0',
        generatedAt,
        source: {id: source.id, repository: source.repository},
        from: {version: source.release.version, tag: source.release.tag, commit: source.pin.commit},
        ...(tagsTruncated ? {tagsTruncated: true} : {}),
    }

    const comparison = compareVersions(target.triple, pinnedTriple)
    if (comparison < 0) {
        fail('CLOUD_SDK_UPSTREAM_RELEASE_OLDER', `target release ${target.version} is older than pinned ${source.release.version}`)
    }
    if (comparison === 0) {
        let translation = null
        if (effectiveMode === 'report') {
            const {localeRuns} = await translateMeta(committedMeta, 'report')
            const localeReports = localeTranslationReports(localeRuns, 'report')
            translation = aggregateTranslationReport(localeReports)
        }
        return writeRefreshReport({
            ...base,
            status: 'current',
            to: null,
            ...(translation ? {translation} : {}),
        }, outDir)
    }

    // The diff — and the narrative mirror after it — start from the pinned
    // skeleton, so the identity of the baseline is checked first: a
    // committed skeleton naming another commit is a stale baseline whose
    // "from" would mislead the reviewer. This is an identity check only; a
    // content-stale skeleton at the same commit (a changed extractor, a hand
    // edit) is what the watchdog's reproducibility gate reports as
    // CLOUD_SDK_SKELETON_STALE, and the installed tree is self-consistent
    // either way.
    const committed = JSON.parse(fs.readFileSync(committedSkeleton, 'utf8'))
    if (committed?.source?.commit !== source.pin.commit) {
        fail(
            'CLOUD_SDK_UPSTREAM_BASELINE_INCONSISTENT',
            `the committed skeleton names ${committed?.source?.tag ?? 'no tag'} @ ${committed?.source?.commit ?? 'no commit'} but the lock pins ${source.release.tag} @ ${source.pin.commit}`,
        )
    }

    // One extraction path with the reproducibility gate: the checkout fetches
    // the target commit by SHA and fails closed if HEAD differs (a re-pointed
    // tag can never be absorbed silently, CD1). No --expect-mounts here: the
    // mount set is exactly what a release may change, and the diff below is
    // where that change is reported.
    const scratch = outDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-refresh-'))
    const extractedRoot = path.join(scratch, 'extracted-skeleton.json')
    try {
        const targetSource = {...source, release: {version: target.version, tag: target.tag}, pin: {commit: target.commit}}
        const {skeleton: extracted} = extractSourceSkeleton({
            source: targetSource,
            root: checkoutRootFactory(),
            outFile: extractedRoot,
            pythonBin,
            gitBin,
            token,
        })
        if (extracted.source?.commit !== target.commit || extracted.source?.tag !== target.tag || extracted.source?.version !== target.version) {
            fail(
                'CLOUD_SDK_UPSTREAM_EXTRACT_SOURCE_MISMATCH',
                `extracted skeleton names ${JSON.stringify(extracted.source)} but the target is ${target.tag} @ ${target.commit}`,
            )
        }
        if (!Array.isArray(extracted.services)) fail('CLOUD_SDK_UPSTREAM_EXTRACT_INVALID', 'extracted skeleton carries no services list')

        const universe = restUniverse(restMetaDir)
        const diff = {...diffSkeletons(committed, extracted), anchors: diffAnchors(committed, extracted, universe)}

        let narrative = null
        let agent = null
        let englishPolish = null
        let decisionStore = null
        let parity = null
        let generation = null
        let translation = null
        if (stageEnabled) {
            // Stage, mirror, verify, and only then install: nothing under the
            // committed meta tree changes until the regenerated tree has
            // passed translation completeness, parity and generated a full
            // en + zh-CN page set.
            const stage = path.join(scratch, 'stage')
            const stagedMeta = path.join(stage, 'meta')
            const {bootstrapFromSkeleton} = await import(pathToFileURL(BOOTSTRAP).href)
            // The manual's own gate decides what new pages get; surviving
            // pages get back exactly the gate they had (mirror below).
            bootstrapFromSkeleton({
                skeleton: extractedRoot,
                restMeta: restMetaDir,
                verifiedAt: generatedAt,
                out: stagedMeta,
                nextChannel: readCloudSdkLandingGate(committedMeta) ? 'include' : 'none',
            })
            narrative = mirrorNarrativeLayer({
                from: committedMeta,
                to: stagedMeta,
                docstringChanged: {pages: new Set(diff.services.docstringChanged), methods: new Set(diff.methods.docstringChanged)},
            })
            // Agent describe + triage (plan 2026-12-19 §0 step 7): runs on the
            // staged tree only, between the narrative mirror and every later
            // gate. Inventory, parity and the generation smoke gate below
            // still see the final bytes, and a gateway outage degrades to the
            // seeder defaults instead of failing the refresh. Only a
            // mechanical drift of the staged tree (CLOUD_SDK_AGENT_MECHANICAL_DRIFT,
            // thrown by the stage) or a wiring error fails the run.
            if (agentMode !== 'off') {
                const candidates = buildAgentCandidates({
                    previous: committed,
                    next: extracted,
                    narrative,
                    stagedMeta,
                    committedMeta,
                    restMetaDir,
                    repositoryRoot: REPO_ROOT,
                    limits: agentLimits,
                })
                assertCandidateIsolation(candidates.records, REPO_ROOT)
                agent = await runAgentStage({
                    candidates,
                    stagedMeta,
                    client: agentClient,
                    mode: agentMode,
                    limits: agentLimits,
                    ...(exampleValidator ? {exampleValidator} : {}),
                    ...(agentReplayContent ? {replayContent: agentReplayContent} : {}),
                })
                // D3/D4: final outcomes go into the canonical repository
                // decisions store (staged; installed before the lock on apply);
                // raw candidates/report/transcript/proposals stay short-term
                // run artifacts and are never committed.
                decisionStore = persistCloudSdkDecisionResults({
                    committedMeta,
                    stagedMeta,
                    report: agent,
                    candidates,
                    scope: source.id,
                    decidedAt: generatedAt,
                })
                if (outDir) {
                    const replayTarget = agentReplayPath ? path.resolve(agentReplayPath) : null
                    const artifactPath = name => path.join(scratch, name)
                    const writable = name => !replayTarget || replayTarget !== path.resolve(artifactPath(name))
                    // Never overwrite the operator's replay input artifact; the
                    // other short-term artifacts still capture this run.
                    if (writable('agent-candidates.json')) {
                        writeJsonAtomic(artifactPath('agent-candidates.json'), candidates.records)
                    }
                    if (writable('agent-report.json')) {
                        writeJsonAtomic(artifactPath('agent-report.json'), agent)
                    }
                    if (writable('describe-triage.proposals.json')) {
                        writeJsonAtomic(
                            artifactPath('describe-triage.proposals.json'),
                            createAgentProposalsArtifact({lane: 'cloud-sdk', stage: 'describe-triage', proposals: agent.proposals ?? []}),
                        )
                    }
                    const recorded = (agent.transcript ?? []).map(entry => entry.content).join('\n')
                    if (recorded && writable('agent-decisions.jsonl')) {
                        writeJsonAtomic(artifactPath('agent-decisions.jsonl'), recorded.endsWith('\n') ? recorded : `${recorded}\n`)
                    }
                }
            }
            // Optional English prose polish stage (PR-2, H.10-H.12): runs on
            // the staged tree after the narrative mirror/describe-triage stage
            // and before every gate. Apply writes only the non-reviewed
            // `i18n/en.proposals.json` channel plus staged canonical decision
            // results; reviewed `en.json`, fragments, examples, titles and
            // static labels stay untouched and translation/parity/generation
            // see the same bytes as a run with the stage off. The PR-7 P3b
            // translation stage below reads only reviewed `en.json`, so the
            // proposal channel can never become a translation source.
            if (englishPolishMode !== 'off') {
                const polishResult = await runEnglishPolishStage({
                    stagedMeta,
                    committedMeta,
                    mode: englishPolishMode,
                    ...(englishPolishClient !== null && englishPolishClient !== undefined ? {client: englishPolishClient} : {}),
                    ...(englishPolishLimits && Object.keys(englishPolishLimits).length > 0 ? {limits: englishPolishLimits} : {}),
                    ...(englishPolishSelection ? {candidateSet: englishPolishSelection} : {}),
                    ...(englishPolishPaths !== null && englishPolishPaths !== undefined ? {paths: englishPolishPaths} : {}),
                    ...(englishPolishEnv !== undefined ? {env: englishPolishEnv} : {}),
                    ...(englishPolishReplayContent !== null && englishPolishReplayContent !== undefined ? {replayContent: englishPolishReplayContent} : {}),
                    ...(englishPolishReplayPath ? {replayDecisionsPath: englishPolishReplayPath} : {}),
                    ...(englishPolishNow !== undefined ? {now: englishPolishNow} : {}),
                    ...(englishPolishSleep !== undefined ? {sleep: englishPolishSleep} : {}),
                    ...(englishPolishHooks !== undefined ? {hooks: englishPolishHooks} : {}),
                    artifactDir: outDir ? path.join(outDir, 'english-polish') : null,
                    generatedAt,
                })
                if (polishResult.report) {
                    englishPolish = {
                        report: polishResult.report,
                        decisionStore: polishResult.decisionStore,
                        proposalOverlayPath: polishResult.proposalOverlayPath,
                    }
                }
            }
            // Shared translation stage (US-08B legacy summary-only or PR-7
            // P3b full): runs on the final staged prose (after the agent
            // applier), writes accepted values into the staged overlays and
            // emits validated translation-pending.json artifacts. Stage fails
            // closed when any locale key is still missing/changed or a P3b
            // key still lacks reviewed English (pending-english-review).
            // Apply records the same pending list and still installs the
            // mechanical pin bump so the refresh workflow can open a Draft PR.
            // Publish stays fail-closed. Report never reaches this branch.
            const {localeRuns: stageLocaleRuns} = await translateMeta(stagedMeta, effectiveTranslationMode)
            const stageLocaleReports = localeTranslationReports(stageLocaleRuns, effectiveMode)
            translation = aggregateTranslationReport(stageLocaleReports)
            // The mirrored fragments and the mirrored inventory must agree
            // here, on the staged tree, so an inconsistency fails the refresh
            // itself instead of the workflow's publication-contract step.
            assertInventoryMatches(
                JSON.parse(fs.readFileSync(path.join(stagedMeta, 'fragment-inventory.json'), 'utf8')),
                loadPages(stagedMeta).pages,
            )
            parity = verifyParity({metaDir: stagedMeta, skeletonPath: path.join(stagedMeta, 'upstream', SKELETON_NAME), restMetaDir})
            const translationsComplete = translation?.complete === true
            const generated = generateReference({
                outputRoot: path.join(stage, 'generated'),
                fragmentRoot: stagedMeta,
                categoriesPath: path.join(stagedMeta, 'categories.json'),
                // Complete translations smoke every enabled locale. A pending
                // apply still proves English generation so the Draft PR can
                // carry the mechanical pin bump; publish remains fail-closed.
                locales: translationsComplete || effectiveMode !== 'apply'
                    ? ['en', ...effectiveTranslationLocales]
                    : ['en'],
                translationScope,
                // The pilot scope agrees with the translation stage above so
                // the smoke gate only requires the declared in-scope subset.
                ...(translationPilot ? {translationPilot} : {}),
                toolingSha: '0'.repeat(40),
                generatedAt,
            })
            generation = {pages: generated.pages.length, manifests: Object.keys(generated.manifests).sort()}

            if (installEnabled) {
                installMetaTree({
                    from: stagedMeta,
                    to: committedMeta,
                    skeletonPath: committedSkeleton,
                    lockPath,
                    lock: refreshedLock(lock, {version: target.version, tag: target.tag, commit: target.commit, now: generatedAt}),
                })
            }
        } else {
            // Report mode is read-only for the committed tree: bootstrap and
            // mirror into a throwaway preview so the pending list names the
            // exact new/changed page summaries the next stage/apply must fill.
            const previewRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-translation-report-'))
            try {
                const previewMeta = path.join(previewRoot, 'meta')
                const {bootstrapFromSkeleton} = await import(pathToFileURL(BOOTSTRAP).href)
                bootstrapFromSkeleton({
                    skeleton: extractedRoot,
                    restMeta: restMetaDir,
                    verifiedAt: generatedAt,
                    out: previewMeta,
                    nextChannel: readCloudSdkLandingGate(committedMeta) ? 'include' : 'none',
                })
                mirrorNarrativeLayer({
                    from: committedMeta,
                    to: previewMeta,
                    docstringChanged: {pages: new Set(diff.services.docstringChanged), methods: new Set(diff.methods.docstringChanged)},
                })
                const {localeRuns: reportLocaleRuns} = await translateMeta(previewMeta, 'report')
                const reportLocaleReports = localeTranslationReports(reportLocaleRuns, 'report')
                translation = aggregateTranslationReport(reportLocaleReports)
            } finally {
                fs.rmSync(previewRoot, {recursive: true, force: true})
            }
        }

        return writeRefreshReport({
            ...base,
            status: effectiveMode === 'apply' ? 'applied' : effectiveMode === 'stage' ? 'staged' : 'refresh-available',
            to: {version: target.version, tag: target.tag, commit: target.commit},
            diff,
            ...(narrative ? {narrative} : {}),
            ...(agent ? {agent} : {}),
            ...(englishPolish ? {englishPolish} : {}),
            ...(decisionStore ? {decisionStore: {relativePath: decisionStore.relativePath, appended: decisionStore.appended, total: decisionStore.total}} : {}),
            ...(translation ? {translation} : {}),
            ...(parity ? {parity, generation} : {}),
        }, outDir)
    } finally {
        if (!outDir) {
            try {
                fs.rmSync(scratch, {recursive: true, force: true})
            } catch {
                // Best-effort cleanup of the private scratch directory.
            }
        }
    }
}

module.exports = {
    diffAnchors,
    diffSkeletons,
    installMetaTree,
    mirrorNarrativeLayer,
    refreshedLock,
    renderRefreshReportMarkdown,
    resolveTargetTag,
    runRefresh,
    setPageGate,
    writeJsonAtomic,
}
