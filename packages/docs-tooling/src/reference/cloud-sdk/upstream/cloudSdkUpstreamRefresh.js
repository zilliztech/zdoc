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
// Unlike the Terraform refresh (lock + skeleton only), this lane regenerates
// the fragments too: the page set is derived from the pinned skeleton
// (design/15 §11.5), so a pin bump that left the fragments behind would fail
// parity on the very commit it produced.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {isDeepStrictEqual} = require('node:util')
const {pathToFileURL} = require('node:url')

const {compareVersions, parseVersion} = require('../../common/upstream/semver')
const {assertInventoryMatches, loadPages, readCloudSdkLandingGate} = require('../cloudSdkFragments')
const {generateReference} = require('../cloudSdkGen')
const {restUniverse, verify: verifyParity} = require('../cloudSdkParity')
const {findSdkReleaseTag, latestStableRelease, loadCloudSdkUpstreamLock, scanSdkTags} = require('./cloudSdkUpstreamRelease')
const {extractSourceSkeleton} = require('./cloudSdkSkeleton')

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
    // Pages follow the `root` flag, not the service list: a sub-client
    // promoted to a root client gains a page without being a new service.
    return {
        clientChanged: !isDeepStrictEqual(previous?.client, next?.client),
        services,
        pages: {
            added: [...after].filter(([mount, service]) => service.root && !before.get(mount)?.root).map(([mount]) => mount).sort(),
            removed: [...before].filter(([mount, service]) => service.root && !after.get(mount)?.root).map(([mount]) => mount).sort(),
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
    const pages = new Map()
    const methods = new Map()
    const servicesRoot = path.join(metaDir, 'services')
    for (const name of fs.readdirSync(servicesRoot).sort()) {
        if (!name.endsWith('.json')) continue
        const page = JSON.parse(fs.readFileSync(path.join(servicesRoot, name), 'utf8'))
        pages.set(page.mount, {title: page.title, order: page.order, summary: page.summary, nextChannel: page.nextChannel})
        for (const section of page.sections) {
            for (const method of section.methods) methods.set(methodKey(section.mount, method.name), method.summary)
        }
    }
    return {
        landing: {title: landing.title, order: landing.order, summary: landing.summary, nextChannel: landing.nextChannel},
        pages,
        methods,
    }
}

// The bootstrap writes `nextChannel` between `summary` and `sections`; an
// inserted gate keeps that position so a regenerated fragment stays
// byte-stable against the bootstrap.
function setPageGate(page, nextChannel) {
    if (nextChannel === undefined) {
        const {nextChannel: omitted, ...rest} = page
        return rest
    }
    if (Object.hasOwn(page, 'nextChannel')) return {...page, nextChannel}
    const entries = Object.entries(page)
    entries.splice(entries.findIndex(([key]) => key === 'sections'), 0, ['nextChannel', nextChannel])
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

    const servicesRoot = path.join(to, 'services')
    const fragments = fs.readdirSync(servicesRoot)
        .filter(name => name.endsWith('.json'))
        .sort()
        .map(name => ({filePath: path.join(servicesRoot, name), page: JSON.parse(fs.readFileSync(path.join(servicesRoot, name), 'utf8'))}))
    // Sidebar order: every surviving page keeps its committed position and a
    // new page takes the next free one after the last surviving page, in the
    // order the bootstrap gave the new pages.
    let nextOrder = fragments.reduce((last, {page}) => Math.max(last, previous.pages.get(page.mount)?.order ?? -1), previous.landing.order ?? -1) + 1
    for (const {filePath, page: staged} of fragments.sort((left, right) => left.page.order - right.page.order)) {
        let page = staged
        const before = previous.pages.get(page.mount)
        if (before) {
            // The schema requires both, so a committed fragment without one
            // is a broken baseline; guarding only keeps a bad value from
            // replacing the staged one with an undefined key.
            if (typeof before.title === 'string') page.title = before.title
            if (typeof before.order === 'number') page.order = before.order
            if (typeof before.summary === 'string') {
                page.summary = before.summary
                if (rewordedPages.has(page.mount)) narrative.preservedDocstringChanged.pages.push(page.mount)
            }
            page = setPageGate(page, before.nextChannel)
            narrative.preservedPages += 1
        } else {
            page.order = nextOrder
            nextOrder += 1
            narrative.seededPages.push(page.mount)
        }
        mirroredOrders.set(page.mount, page.order)
        narrative.gate[page.nextChannel === undefined ? 'none' : 'include'] += 1
        for (const section of page.sections) {
            for (const method of section.methods) {
                const key = methodKey(section.mount, method.name)
                const summary = previous.methods.get(key)
                if (typeof summary === 'string') {
                    method.summary = summary
                    narrative.preservedMethods += 1
                    if (rewordedMethods.has(key)) narrative.preservedDocstringChanged.methods.push(key)
                } else {
                    narrative.seededMethods.push(key)
                }
            }
        }
        writeJsonAtomic(filePath, page)
    }
    const inventoryPath = path.join(to, 'fragment-inventory.json')
    const inventory = JSON.parse(fs.readFileSync(inventoryPath, 'utf8'))
    for (const entry of inventory.pages) entry.order = mirroredOrders.get(entry.mount)
    writeJsonAtomic(inventoryPath, inventory)
    narrative.seededPages.sort()
    narrative.seededMethods.sort()
    for (const list of Object.values(narrative.preservedDocstringChanged)) list.sort()
    return narrative
}

// ---------------------------------------------------------------------------
// Installation

/** Install a staged meta tree over the committed one. Each file lands by
 * rename; fragments and inventory go first, the skeleton next and the lock
 * last, so an interrupted install never leaves a lock pinning a release whose
 * skeleton is not there. A partial install is caught before it can become a
 * PR: the workflow runs the parity and upstream suites on the result. */
function installMetaTree({from, to, skeletonPath, lockPath, lock}) {
    const stagedServices = fs.readdirSync(path.join(from, 'services')).filter(name => name.endsWith('.json')).sort()
    const targetServices = path.join(to, 'services')
    for (const name of stagedServices) {
        writeJsonAtomic(path.join(targetServices, name), fs.readFileSync(path.join(from, 'services', name)))
    }
    for (const name of fs.readdirSync(targetServices)) {
        if (name.endsWith('.json') && !stagedServices.includes(name)) fs.rmSync(path.join(targetServices, name))
    }
    for (const relative of META_FILES) {
        writeJsonAtomic(path.join(to, relative), fs.readFileSync(path.join(from, relative)))
    }
    writeJsonAtomic(skeletonPath, fs.readFileSync(path.join(from, 'upstream', SKELETON_NAME)))
    writeJsonAtomic(lockPath, lock)
}

// ---------------------------------------------------------------------------

function renderRefreshReportMarkdown(report) {
    const lines = [`## cloud-sdk (zilliz-sdk) upstream refresh — ${report.generatedAt}`, '']
    lines.push(`- status: **${report.status}**`)
    lines.push(`- repository: \`${report.source.repository}\``)
    lines.push(`- from: \`${report.from.tag}\` (\`${report.from.commit.slice(0, 7)}\`)`)
    if (report.to) lines.push(`- to: \`${report.to.tag}\` (\`${report.to.commit.slice(0, 7)}\`)`)
    if (report.diff) {
        const {clientChanged, services, pages, methods, methodCount, anchors} = report.diff
        lines.push('')
        lines.push('### Skeleton diff')
        lines.push('')
        lines.push(`- client entry changed: ${clientChanged ? 'yes' : 'no'}`)
        lines.push(`- services: +${services.added.length} / ~${services.changed.length} / -${services.removed.length} (pages +${pages.added.length} / -${pages.removed.length})`)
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
        const {preservedPages, preservedMethods, seededPages, seededMethods, gate, preservedDocstringChanged} = report.narrative
        lines.push('')
        lines.push('### Narrative layer')
        lines.push('')
        lines.push(`- reviewed titles, sidebar order and summaries mirrored onto surviving pages: ${preservedPages} page(s), ${preservedMethods} method summaries`)
        lines.push(`- per-page release-channel gate preserved: ${gate.include} staged on NEXT, ${gate.none} without a gate (a pin bump never flips a channel)`)
        lines.push(`- needs summary curation (seeded from the upstream docstring): ${seededPages.length} page(s), ${seededMethods.length} method(s)`)
        const list = (label, items) => {
            if (items.length > 0) lines.push(`  - ${label}: ${items.map(item => `\`${item}\``).join(', ')}`)
        }
        list('new pages', seededPages)
        list('new methods', seededMethods)
        if (seededPages.length > 0) {
            lines.push(`- new pages are numbered after the last surviving page (the sidebar groups pages by plane and sorts within each group, so a new page lands last in its plane's category); move one with \`order\` and the matching \`fragment-inventory.json\` entry in this PR if it belongs elsewhere`)
        }
        lines.push(`- preserved summaries whose upstream docstring changed (decide whether the reviewed wording still fits): ${preservedDocstringChanged.pages.length} page(s), ${preservedDocstringChanged.methods.length} method(s)`)
        list('pages', preservedDocstringChanged.pages)
        list('methods', preservedDocstringChanged.methods)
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
        lines.push('- [ ] Preserved summaries over a changed upstream docstring: re-read the pages and methods listed above; the reviewed wording was kept, not re-seeded.')
        lines.push('- [ ] Removed services / methods: confirm the retired pages and anchors are intended upstream removals.')
        lines.push('- [ ] Changed methods: read the params / http / pagination rows of the affected pages.')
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
} = {}) {
    if (!lockPath) fail('CLOUD_SDK_UPSTREAM_LOCK_PATH_REQUIRED', 'pass lockPath')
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
        return writeRefreshReport({...base, status: 'current', to: null}, outDir)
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
        let parity = null
        let generation = null
        if (apply) {
            // Stage, mirror, verify, and only then install: nothing under the
            // committed meta tree changes until the regenerated tree has
            // passed parity and generated a full page set.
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
            // The mirrored fragments and the mirrored inventory must agree
            // here, on the staged tree, so an inconsistency fails the refresh
            // itself instead of the workflow's publication-contract step.
            assertInventoryMatches(
                JSON.parse(fs.readFileSync(path.join(stagedMeta, 'fragment-inventory.json'), 'utf8')),
                loadPages(stagedMeta).pages,
            )
            parity = verifyParity({metaDir: stagedMeta, skeletonPath: path.join(stagedMeta, 'upstream', SKELETON_NAME), restMetaDir})
            const generated = generateReference({
                outputRoot: path.join(stage, 'generated'),
                fragmentRoot: stagedMeta,
                categoriesPath: path.join(stagedMeta, 'categories.json'),
                toolingSha: '0'.repeat(40),
                generatedAt,
            })
            generation = {pages: generated.pages.length, manifests: Object.keys(generated.manifests).sort()}

            installMetaTree({
                from: stagedMeta,
                to: committedMeta,
                skeletonPath: committedSkeleton,
                lockPath,
                lock: refreshedLock(lock, {version: target.version, tag: target.tag, commit: target.commit, now: generatedAt}),
            })
        }

        return writeRefreshReport({
            ...base,
            status: apply ? 'applied' : 'refresh-available',
            to: {version: target.version, tag: target.tag, commit: target.commit},
            diff,
            ...(narrative ? {narrative} : {}),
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
