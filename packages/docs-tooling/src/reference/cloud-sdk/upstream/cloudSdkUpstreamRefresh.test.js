'use strict'

// cloud-sdk refresh lane tests. git, python and the network are injected the
// same way as the reproducibility-gate suite: nothing here runs the real
// toolchain. The fixture is the frozen minimal synthetic SDK metadata tree
// under `fixtures/minimal-sdk/` (US-11), so the regeneration under test runs
// the real bootstrap + narrative mirror + agent + translation + parity +
// generator stack without depending on the current 495-page committed
// skeleton's mounts.

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const {pathToFileURL} = require('node:url')

const {
    diffAnchors,
    diffSkeletons,
    installMetaTree,
    mirrorNarrativeLayer,
    refreshedLock,
    renderRefreshReportMarkdown,
    resolveTargetTag,
    runRefresh,
    setPageGate,
} = require('./cloudSdkUpstreamRefresh')
const {parseSdkTag} = require('./cloudSdkUpstreamRelease')
const {restUniverse} = require('../cloudSdkParity')
const {assertInventoryMatches, loadPages} = require('../cloudSdkFragments')

const LANE_ROOT = path.join(__dirname, '..')
const {META_DIR: COMMITTED_META, REST_META_DIR: REST_META} = require('./fixtures/minimalSdkFixture')
const REPO_ROOT = path.resolve(LANE_ROOT, '..', '..', '..', '..', '..')

const COMMITTED_LOCK = JSON.parse(fs.readFileSync(path.join(COMMITTED_META, 'upstream', 'cloud-sdk-upstream-lock.json'), 'utf8'))
const COMMITTED_SKELETON = JSON.parse(fs.readFileSync(path.join(COMMITTED_META, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'))
// The pin moves through reviewed refresh PRs, so the "next" release is derived
// from whatever is pinned instead of freezing one version.
const PIN = COMMITTED_SKELETON.source.commit
const [MAJOR, MINOR, PATCH] = COMMITTED_SKELETON.source.version.split('.').map(Number)
const NEXT_VERSION = `${MAJOR}.${MINOR}.${PATCH + 1}`
const NEXT_TAG = `zilliz-sdk-v${NEXT_VERSION}`
const NEXT_COMMIT = 'b'.repeat(40)
const NOW = new Date('2026-12-17T00:00:00.000Z')
const PINNED_METHODS = COMMITTED_SKELETON.services.reduce((sum, service) => sum + service.methods.length, 0)
// Every client — root or nested — owns a hub page, and every method its own
// page, so the pinned page count is landing + clients + methods.
const PINNED_HUBS = COMMITTED_SKELETON.services.length
const PINNED_PAGES = 1 + PINNED_HUBS + PINNED_METHODS
// The frozen minimal synthetic SDK fixture (US-11) guarantees these mounts;
// the scenario no longer depends on whatever the committed 495-page skeleton
// carries at the current pin.
const ALERTS_SERVICE = COMMITTED_SKELETON.services.find(service => service.mount === 'alerts')
const CREDENTIALS_SERVICE = COMMITTED_SKELETON.services.find(service => service.mount === 'models.credentials')
if (!ALERTS_SERVICE || !CREDENTIALS_SERVICE) {
    throw new Error('the frozen minimal SDK fixture under upstream/fixtures/minimal-sdk must carry `alerts` and `models.credentials`')
}
const ALERTS_METHODS = ALERTS_SERVICE.methods.length
const CREDENTIALS_METHODS = CREDENTIALS_SERVICE.methods.length
// The next release swaps `models.credentials` for `widgets` (the alerts
// clone, so ALERTS_METHODS new method pages) and adds one acl method.
const NEXT_HUBS = PINNED_HUBS
const NEXT_METHODS = PINNED_METHODS - CREDENTIALS_METHODS + ALERTS_METHODS + 1
const NEXT_PAGES = 1 + NEXT_HUBS + NEXT_METHODS

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'))
// The fixture scenario assumes specific mounts of the committed skeleton
// (a root client to curate and clone from, a nested sub-client to remove)
// and one named method of the curated client. They are scenario inputs, not
// claims about the world: when upstream removes one, this must say so
// instead of crashing deep inside `structuredClone`.
const requireService = (skeleton, mount) => {
    const service = serviceOf(skeleton, mount)
    if (!service) throw new Error(`the frozen minimal SDK fixture must carry \`${mount}\``)
    return service
}
const requireMethod = (service, name) => {
    const method = service.methods.find(candidate => candidate.name === name)
    if (!method) throw new Error(`the frozen minimal SDK fixture must have \`${service.mount}\` method \`${name}\``)
    return method
}
const alertsOf = metaDir => readJson(path.join(metaDir, 'services', 'alerts.json'))
const serviceOf = (skeleton, mount) => skeleton.services.find(service => service.mount === mount)
const methodCount = skeleton => skeleton.services.reduce((sum, service) => sum + service.methods.length, 0)

// The REST universe, computed independently of the module under test: which
// `<mount>#<method>` keys of a skeleton have an http triple the REST
// fragments carry (the anchor rule of design/15 §4).
const UNIVERSE = restUniverse(REST_META)
const anchoredKeys = skeleton => new Set(
    skeleton.services.flatMap(service => service.methods
        .filter(method => method.http && UNIVERSE.has(`${method.http.method} ${method.http.path}`))
        .map(method => `${service.mount}#${method.name}`)),
)
const gainedAndLost = (before, after) => ({
    before: before.size,
    after: after.size,
    gained: [...after].filter(key => !before.has(key)).sort(),
    lost: [...before].filter(key => !after.has(key)).sort(),
})

function treeDigest(root) {
    const entries = {}
    const walk = (directory, relative = '') => {
        for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
            const childRelative = relative ? `${relative}/${entry.name}` : entry.name
            if (entry.isDirectory()) walk(path.join(directory, entry.name), childRelative)
            else entries[childRelative] = crypto.createHash('sha256').update(fs.readFileSync(path.join(directory, entry.name))).digest('hex')
        }
    }
    walk(root)
    return entries
}

// A fake git that records argv and simulates the parts of a sparse checkout
// the adapter inspects: `rev-parse HEAD` echoes `head`, the checkout creates
// the layout directory.
function fakeGit(root, {head = NEXT_COMMIT} = {}) {
    const log = path.join(root, 'git-argv.log')
    const script = path.join(root, 'fake-git.sh')
    fs.writeFileSync(script, [
        '#!/bin/sh',
        `printf '%s\\n' "$*" >> ${JSON.stringify(log)}`,
        'if [ "$1" = "rev-parse" ]; then',
        `  printf '%s\\n' ${JSON.stringify(head)}`,
        '  exit 0',
        'fi',
        `if [ "$1" = "checkout" ]; then mkdir -p ${JSON.stringify(path.join(root, 'checkout', COMMITTED_SKELETON.source.path))}; fi`,
        'exit 0',
        '',
    ].join('\n'))
    fs.chmodSync(script, 0o755)
    return script
}

// A fake python standing in for the vendored extractor: it copies a prepared
// skeleton to `--out`.
function fakePython(root, skeletonFile) {
    const pythonBin = path.join(root, 'fake-python.sh')
    fs.writeFileSync(pythonBin, [
        '#!/bin/sh',
        'out=""',
        'while [ $# -gt 0 ]; do case "$1" in --out) shift; out="$1";; esac; shift; done',
        `cp ${JSON.stringify(skeletonFile)} "$out"`,
        '',
    ].join('\n'))
    fs.chmodSync(pythonBin, 0o755)
    return pythonBin
}

// The next release: one added client (hub + method pages), one added method
// (a new page), one mechanically changed method, one docstring-only change
// and one removed sub-client (its hub and method pages go away).
function nextSkeleton() {
    const next = structuredClone(COMMITTED_SKELETON)
    next.source = {...next.source, version: NEXT_VERSION, tag: NEXT_TAG, commit: NEXT_COMMIT}
    const acl = requireService(next, 'acl')
    const groups = requireMethod(acl, 'list_acl_groups')
    acl.methods.unshift({...structuredClone(groups), name: 'list_widget_links', docstring: 'List widget links.', http: {...groups.http, path: '/v2/widget-links'}})
    // The last acl method gains a user-facing parameter (a mechanical
    // change); `list_acl_groups` only has its docstring reworded.
    acl.methods[acl.methods.length - 1].params.push({
        name: 'extra_filter',
        variadic: false,
        annotation: 'str | None',
        default: {literal: null},
        required: false,
        plumbing: false,
    })
    const groupsMethod = requireMethod(acl, 'list_acl_groups')
    groupsMethod.docstring = 'List SCIM groups (reworded upstream).'
    // The scenario also drops one curated parameter, so the refresh's
    // orphaned-description ledger has a real case.
    groupsMethod.params = groupsMethod.params.filter(param => param.name !== 'group_name')
    const models = requireService(next, 'models')
    next.services.splice(next.services.findIndex(service => service.mount === 'models.credentials'), 1)
    models.nested = models.nested.filter(mount => mount !== 'models.credentials')
    // The surviving models page changes both mechanically (its nested list)
    // and in its upstream docstring.
    models.docstring = 'Models client (reworded upstream).'
    const widgets = structuredClone(requireService(next, 'alerts'))
    widgets.key = 'widgets'
    widgets.mount = 'widgets'
    widgets.client_class = 'WidgetsClient'
    widgets.module = 'zilliz_sdk.control.widgets'
    widgets.docstring = 'Widgets client.'
    next.services.push(widgets)
    return next
}

function tagsFetch(tags) {
    return async url => {
        assert.match(String(url), /\/repos\/zilliztech\/zilliz-cloud\/tags/)
        return {ok: true, status: 200, headers: new Headers(), json: async () => tags.map(tag => ({name: tag.name, commit: {sha: tag.commit ?? null}}))}
    }
}

const pinnedTag = () => ({name: COMMITTED_SKELETON.source.tag, commit: PIN})
const nextTag = () => ({name: NEXT_TAG, commit: NEXT_COMMIT})

function setupFixture() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-refresh-test-'))
    const metaDir = path.join(root, 'meta')
    fs.cpSync(COMMITTED_META, metaDir, {recursive: true})
    const next = nextSkeleton()
    const nextFile = path.join(root, 'next-skeleton.json')
    fs.writeFileSync(nextFile, `${JSON.stringify(next, null, 2)}\n`)

    // Reviewed narrative on the committed side: a curated hub title and
    // summary, and a curated summary on the method page whose upstream
    // docstring moves.
    const aclPath = path.join(metaDir, 'services', 'acl.json')
    const acl = readJson(aclPath)
    acl.title = 'CURATED acl title.'
    acl.summary = 'CURATED acl page summary.'
    fs.writeFileSync(aclPath, `${JSON.stringify(acl, null, 2)}\n`)
    const groupsPath = path.join(metaDir, 'services', 'acl', 'list_acl_groups.json')
    const groups = readJson(groupsPath)
    groups.summary = 'CURATED list_acl_groups summary.'
    // Curated per-parameter descriptions: one on a parameter that survives
    // the next release, one on a parameter the scenario removes (the orphan
    // ledger case).
    groups.params.find(param => param.name === 'page_size').description = 'CURATED page_size description.'
    groups.params.find(param => param.name === 'group_name').description = 'CURATED group_name description.'
    groups.example = 'from zilliz_sdk import ZillizCloudClient\n\nwith ZillizCloudClient() as client:\n    print("CURATED example")'
    fs.writeFileSync(groupsPath, `${JSON.stringify(groups, null, 2)}\n`)

    const checkoutRoots = []
    // Shared translation stage fake: zero network, deterministic Chinese that
    // preserves every placeholder/code token/reference so the stage validator
    // accepts it. Tests that need degrade/failure inject their own client.
    const translationClient = {
        model: 'fake-translate-model',
        async decide({user}) {
            const payload = JSON.parse(user)
            return JSON.stringify({
                translations: payload.items.map(item => ({id: item.id, translation: `中文摘要：${item.text}`})),
            })
        },
    }
    return {
        root,
        metaDir,
        next,
        translationClient,
        lockPath: path.join(metaDir, 'upstream', 'cloud-sdk-upstream-lock.json'),
        outDir: path.join(root, 'out'),
        fetchImpl: tagsFetch([pinnedTag(), nextTag()]),
        pythonBin: fakePython(root, nextFile),
        gitBin: fakeGit(root),
        checkoutRootFactory: () => {
            const checkoutRoot = path.join(root, 'checkout')
            checkoutRoots.push(checkoutRoot)
            return checkoutRoot
        },
        checkoutRoots,
    }
}

function runOptions(fixture, overrides = {}) {
    return {
        lockPath: fixture.lockPath,
        metaDir: fixture.metaDir,
        restMetaDir: REST_META,
        outDir: fixture.outDir,
        fetchImpl: fixture.fetchImpl,
        pythonBin: fixture.pythonBin,
        gitBin: fixture.gitBin,
        checkoutRootFactory: fixture.checkoutRootFactory,
        translationClient: fixture.translationClient,
        now: NOW,
        ...overrides,
    }
}

test('runRefresh: a pin equal to the newest stable release is current and extracts nothing', async () => {
    const fixture = setupFixture()
    try {
        const before = treeDigest(fixture.metaDir)
        const report = await runRefresh(runOptions(fixture, {
            fetchImpl: tagsFetch([pinnedTag()]),
            pythonBin: path.join(fixture.root, 'must-not-run'),
        }))
        assert.equal(report.status, 'current')
        assert.equal(report.to, null)
        assert.equal(report.diff, undefined)
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'a current pin writes nothing')
        assert.deepEqual(fixture.checkoutRoots, [], 'a current pin checks nothing out')
        assert.ok(fs.existsSync(path.join(fixture.outDir, 'refresh-plan.json')))
        assert.ok(fs.existsSync(path.join(fixture.outDir, 'refresh-plan.md')))
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: --apply without metaDir derives the meta tree from the lock (the workflow and runbook invocation shape)', async () => {
    // Neither the refresh workflow nor the runbook's --apply passes --meta:
    // the default must resolve to the meta tree the lock lives in, not two
    // levels above it. The dry run never reads the tree, so only an apply
    // run can catch a wrong default.
    const fixture = setupFixture()
    try {
        const {metaDir: _omitted, ...withoutMeta} = runOptions(fixture, {apply: true})
        const report = await runRefresh(withoutMeta)
        assert.equal(report.status, 'applied')
        // The install must land in the tree the lock names, not anywhere else
        // (a wrong-but-plausible default would still write the lock, which is
        // the only thing the lock assertion alone can see).
        assert.ok(fs.existsSync(path.join(fixture.metaDir, 'services', 'widgets.json')), 'the mirrored pages landed in the meta tree the lock lives in')
        assert.equal(readJson(path.join(fixture.metaDir, 'upstream', 'cloud-sdk-upstream-lock.json')).source.release.version, NEXT_VERSION, 'the install landed in the tree the lock names')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: dry run reports refresh-available with the semantic diff and touches nothing', async () => {
    const fixture = setupFixture()
    try {
        const before = treeDigest(fixture.metaDir)
        const report = await runRefresh(runOptions(fixture))
        assert.equal(report.status, 'refresh-available')
        assert.deepEqual(report.to, {version: NEXT_VERSION, tag: NEXT_TAG, commit: NEXT_COMMIT})
        assert.deepEqual(report.from, {version: COMMITTED_SKELETON.source.version, tag: COMMITTED_SKELETON.source.tag, commit: PIN})
        assert.equal(report.diff.clientChanged, false)
        assert.deepEqual(report.diff.services, {added: ['widgets'], removed: ['models.credentials'], changed: ['models'], docstringOnly: [], docstringChanged: ['models']})
        // Pages follow the client set: widgets is a new client, the removed
        // models.credentials client takes its hub and method pages away.
        assert.deepEqual(report.diff.pages, {added: ['widgets'], removed: ['models.credentials']})
        assert.deepEqual(
            report.diff.methods,
            {
                added: ['acl#list_widget_links', ...serviceOf(fixture.next, 'widgets').methods.map(method => `widgets#${method.name}`)].sort(),
                removed: serviceOf(COMMITTED_SKELETON, 'models.credentials').methods.map(method => `models.credentials#${method.name}`).sort(),
                // list_acl_groups moved mechanically too (the scenario drops
                // one of its parameters), so it is `changed`, not docstring-only.
                changed: [`acl#${serviceOf(fixture.next, 'acl').methods.at(-1).name}`, 'acl#list_acl_groups'],
                docstringOnly: [],
                docstringChanged: ['acl#list_acl_groups'],
            },
        )
        assert.deepEqual(report.diff.methodCount, {before: PINNED_METHODS, after: methodCount(fixture.next)})
        assert.deepEqual(report.diff.anchors, gainedAndLost(anchoredKeys(COMMITTED_SKELETON), anchoredKeys(fixture.next)))
        assert.equal(report.narrative, undefined, 'nothing is regenerated without --apply')
        assert.equal(report.parity, undefined)
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'a dry run writes nothing under meta/')
        // The checkout is a temp directory by contract; the extracted
        // skeleton rides the evidence directory instead.
        assert.equal(fs.existsSync(fixture.checkoutRoots[0]), false)
        assert.equal(
            readJson(path.join(fixture.outDir, 'extracted-skeleton.json')).source.commit,
            NEXT_COMMIT,
        )
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /status: \*\*refresh-available\*\*/)
        assert.match(markdown, /### Skeleton diff/)
        assert.match(markdown, /added services: `widgets`/)
        assert.match(markdown, /removed services: `models\.credentials`/)
        assert.match(markdown, /Re-run with `--apply`/)
        assert.doesNotMatch(markdown, /### Review checklist/, 'the checklist belongs to an applied plan')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: --apply moves lock, skeleton, fragments and inventory together and mirrors the narrative layer', async () => {
    const fixture = setupFixture()
    try {
        const committedDigest = treeDigest(COMMITTED_META)
        const report = await runRefresh(runOptions(fixture, {apply: true}))
        assert.equal(report.status, 'applied')

        // Lock: release, pin and provenance moved; identity untouched.
        assert.deepEqual(
            readJson(fixture.lockPath),
            refreshedLock(COMMITTED_LOCK, {version: NEXT_VERSION, tag: NEXT_TAG, commit: NEXT_COMMIT, now: NOW.toISOString()}),
        )

        // Skeleton: the extracted bytes, verbatim.
        assert.equal(
            fs.readFileSync(path.join(fixture.metaDir, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'),
            fs.readFileSync(path.join(fixture.root, 'next-skeleton.json'), 'utf8'),
        )

        // Fragments: the new client's hub page exists, staged like the
        // manual's landing gate, with its summary seeded, and its method
        // pages came with it.
        const widgets = readJson(path.join(fixture.metaDir, 'services', 'widgets.json'))
        assert.equal(widgets.nextChannel, 'include')
        assert.equal(widgets.summary, 'Widgets client.')
        assert.ok(fs.existsSync(path.join(fixture.metaDir, 'services', 'widgets', 'list_alert_rules.json')), 'the widgets method pages came with the hub')
        // A new client lands after the last surviving page instead of taking
        // its skeleton position, so no neighbour file changes.
        assert.equal(widgets.order, PINNED_PAGES + 1)

        // Curated prose survives: the hub summary and the summary of the
        // method page whose upstream docstring was reworded. The added method
        // page carries its docstring seed.
        const acl = readJson(path.join(fixture.metaDir, 'services', 'acl.json'))
        assert.equal(acl.summary, 'CURATED acl page summary.')
        // The page heading is narrative too: the bootstrap re-seeds it from
        // the mount, the mirror gives the committed title back.
        assert.equal(acl.title, 'CURATED acl title.')
        assert.equal(widgets.title, 'widgets', 'a new hub keeps the mount leaf as its title seed')
        assert.equal(alertsOf(fixture.metaDir).title, alertsOf(COMMITTED_META).title)
        const aclGroups = readJson(path.join(fixture.metaDir, 'services', 'acl', 'list_acl_groups.json'))
        assert.equal(aclGroups.summary, 'CURATED list_acl_groups summary.')
        assert.equal(aclGroups.example, 'from zilliz_sdk import ZillizCloudClient\n\nwith ZillizCloudClient() as client:\n    print("CURATED example")', 'the curated example survives')
        assert.equal(aclGroups.params.find(param => param.name === 'page_size').description, 'CURATED page_size description.', 'the curated per-parameter description survives')
        assert.equal(aclGroups.params.some(param => param.name === 'group_name'), false, 'the removed parameter is gone')
        const added = readJson(path.join(fixture.metaDir, 'services', 'acl', 'list_widget_links.json'))
        assert.equal(added.summary, 'List widget links.')
        assert.equal(added.http.path, '/v2/widget-links')
        assert.ok(typeof added.example === 'string' && added.example.includes('client.acl.list_widget_links'), 'a new method page is seeded with a mechanical example')
        for (const param of added.params.filter(candidate => !candidate.plumbing)) {
            assert.equal(typeof param.description, 'string', `new method ${param.name} is seeded with a description`)
            assert.ok(param.description.trim().length > 0, `new method ${param.name} description is not empty`)
        }
        const lastAclMethod = requireService(COMMITTED_SKELETON, 'acl').methods.at(-1).name
        const changed = readJson(path.join(fixture.metaDir, 'services', 'acl', `${lastAclMethod}.json`))
        const extraFilter = changed.params.find(param => param.name === 'extra_filter')
        assert.equal(typeof extraFilter.description, 'string', 'a newly added parameter is seeded with a description')
        assert.ok(extraFilter.description.trim().length > 0)
        assert.equal(
            fs.readFileSync(path.join(fixture.metaDir, 'fragments', 'transport-parameters.md'), 'utf8'),
            fs.readFileSync(path.join(COMMITTED_META, 'fragments', 'transport-parameters.md'), 'utf8'),
            'shared markdown fragments survive the refresh install',
        )
        // The gate keeps its committed value and the bootstrap's key position
        // (between the curated layer and the mechanical layer): a pin bump
        // never flips a channel, and a regenerated fragment stays byte-stable.
        assert.deepEqual(Object.keys(acl), Object.keys(readJson(path.join(COMMITTED_META, 'services', 'acl.json'))))
        assert.deepEqual(Object.keys(added), Object.keys(readJson(path.join(COMMITTED_META, 'services', 'acl', 'list_acl_groups.json'))))
        assert.equal(acl.nextChannel, 'include')
        assert.equal(alertsOf(fixture.metaDir).nextChannel, 'include')
        assert.deepEqual(Object.keys(alertsOf(fixture.metaDir)), Object.keys(alertsOf(COMMITTED_META)))

        // The removed sub-client takes its hub page and its method pages away.
        const models = readJson(path.join(fixture.metaDir, 'services', 'models.json'))
        assert.equal(models.mount, 'models')
        assert.equal(fs.existsSync(path.join(fixture.metaDir, 'services', 'models', 'credentials.json')), false, 'the removed sub-client hub page is gone')
        assert.equal(fs.existsSync(path.join(fixture.metaDir, 'services', 'models', 'credentials')), false, 'its method pages are gone')

        // Inventory tracks the page set — and every entry must equal its
        // fragment, orders included: the mirror renumbers the fragments (new
        // pages are appended), so a bootstrap inventory left untouched would
        // fail the publication contract with CLOUD_SDK_INVENTORY_MISMATCH.
        const inventory = readJson(path.join(fixture.metaDir, 'fragment-inventory.json'))
        assert.equal(inventory.pageCount, NEXT_PAGES)
        assert.ok(inventory.pages.some(page => page.mount === 'widgets' && page.kind === 'service'))
        const committedInventory = readJson(path.join(COMMITTED_META, 'fragment-inventory.json'))
        for (const entry of inventory.pages) {
            const fragment = readJson(path.join(fixture.metaDir, entry.fragment))
            assert.equal(entry.order, fragment.order, `${entry.slug}: inventory order matches the mirrored fragment`)
            const committed = committedInventory.pages.find(candidate => candidate.slug === entry.slug)
            if (committed) assert.equal(entry.order, committed.order, `${entry.slug}: surviving pages keep their committed order in the inventory too`)
        }
        assert.equal(inventory.pages.find(page => page.slug === '/cloud-sdk/services/widgets').order, PINNED_PAGES + 1, 'the appended client is inventoried at its appended order')
        // And the real publication-contract check over the installed tree.
        assertInventoryMatches(inventory, loadPages(fixture.metaDir).pages)

        // The staged overlay carries the new pages/method translations and
        // keeps every surviving reviewed summary untouched (D8 single source,
        // no methodSummaries).
        const originalZh = readJson(path.join(COMMITTED_META, 'i18n', 'zh-CN.json'))
        const installedZh = readJson(path.join(fixture.metaDir, 'i18n', 'zh-CN.json'))
        assert.deepEqual(Object.keys(installedZh), ['locale', 'summaries'])
        assert.equal(Object.hasOwn(installedZh, 'methodSummaries'), false)
        for (const [slug, value] of Object.entries(originalZh.summaries)) {
            assert.equal(installedZh.summaries[slug], value, `${slug}: reviewed zh summary preserved`)
        }
        const widgetsZh = readJson(path.join(fixture.metaDir, 'services', 'widgets.json')).summary
        assert.equal(installedZh.summaries['/cloud-sdk/services/widgets'], `中文摘要：${widgetsZh}`)
        const addedZh = readJson(path.join(fixture.metaDir, 'services', 'acl', 'list_widget_links.json')).summary
        assert.equal(installedZh.summaries['/cloud-sdk/services/acl/list_widget_links'], `中文摘要：${addedZh}`)
        const zhProvenance = readJson(path.join(fixture.metaDir, 'i18n', 'zh-CN.provenance.json'))
        assert.equal(zhProvenance.locale, 'zh-CN')
        assert.equal(zhProvenance.entries['/cloud-sdk/services/widgets'].provenance, 'translated')
        assert.equal(zhProvenance.entries['/cloud-sdk'].provenance, 'reviewed')

        // Pages the release did not touch are byte-identical to the committed
        // bootstrap output: the mirror rewrites nothing it did not have to.
        // Every name must be a real fragment, or the comparison is vacuous.
        const after = treeDigest(fixture.metaDir)
        const untouched = ['landing.json', 'categories.json', 'services/alerts.json', 'services/alerts/list_alert_rules.json', 'services/alerts/create_alert_rule.json', 'services/clusters.json', 'services/notebooks/clone.json']
        for (const file of untouched) {
            assert.ok(Object.hasOwn(committedDigest, file), `${file} exists in the committed meta tree`)
            assert.equal(after[file], committedDigest[file], `${file} is untouched`)
        }

        assert.deepEqual(report.narrative, {
            preservedPages: PINNED_HUBS - 1,
            preservedMethods: PINNED_METHODS - CREDENTIALS_METHODS,
            seededPages: ['widgets'],
            seededMethods: ['acl#list_widget_links', ...serviceOf(fixture.next, 'widgets').methods.map(method => `widgets#${method.name}`)].sort(),
            // The gate count covers the staged fragments (hubs and method
            // pages); the landing is mirrored but not part of the count.
            orphanedParamDescriptions: ['acl#list_acl_groups.group_name'],
            gate: {include: NEXT_PAGES - 1, none: 0},
            // The reviewed summaries stay over the reworded docstrings — the
            // models hub kept its committed summary, the reworded
            // list_acl_groups method page its committed one — and the plan
            // names them so the reviewer re-reads exactly those.
            preservedDocstringChanged: {pages: ['models'], methods: ['acl#list_acl_groups']},
        })
        assert.equal(readJson(path.join(fixture.metaDir, 'services', 'models.json')).summary, readJson(path.join(COMMITTED_META, 'services', 'models.json')).summary)
        assert.deepEqual(report.parity, {
            pages: NEXT_PAGES,
            services: fixture.next.services.length,
            methods: methodCount(fixture.next),
            anchored: anchoredKeys(fixture.next).size,
            restOps: UNIVERSE.size,
        })
        assert.deepEqual(report.generation, {pages: NEXT_PAGES, manifests: ['en', 'zh-CN']})
        // The generation smoke gate wrote into the scratch root, never into
        // the committed tree (pages, sidebar and manifest are dev-owned
        // publication state).
        assert.ok(fs.existsSync(path.join(fixture.outDir, 'stage', 'generated', 'generated', 'en', 'manifests', 'cloud-sdk-derivation.json')))
        assert.equal(Object.keys(after).some(file => file.startsWith('content/') || file.startsWith('generated/')), false)

        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /status: \*\*applied\*\*/)
        assert.match(markdown, /### Narrative layer/)
        assert.match(markdown, new RegExp(`reviewed titles, sidebar order and summaries mirrored onto surviving pages: ${PINNED_HUBS - 1} client page\\(s\\), ${PINNED_METHODS - CREDENTIALS_METHODS} method page\\(s\\)`))
        assert.match(markdown, /new clients \(hub plus their method pages\): `widgets`/)
        assert.match(markdown, /new methods \(each a new page\): `acl#list_widget_links`, /)
        assert.match(markdown, /new pages are numbered after the last surviving page .*(sidebar groups pages by plane and client).*`order` and the matching `fragment-inventory\.json` entry/)
        assert.match(markdown, /- preserved summaries whose upstream docstring changed .*: 1 page\(s\), 1 method\(s\)/)
        assert.match(markdown, /  - pages: `models`/)
        assert.match(markdown, /  - methods: `acl#list_acl_groups`/)
        assert.match(markdown, /curated parameter descriptions whose parameter the release removed.*: 1/)
        assert.match(markdown, /  - descriptions: `acl#list_acl_groups\.group_name`/)
        assert.match(markdown, /### Review checklist/)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: --apply prunes overlay and provenance keys for pages the release removed', async () => {
    const fixture = setupFixture()
    try {
        const landing = readJson(path.join(fixture.metaDir, 'landing.json'))
        const landingHash = crypto.createHash('sha256').update(landing.summary, 'utf8').digest('hex')
        const removedSlug = '/cloud-sdk/services/models/credentials/create_credential'
        const removedIdentity = 'models.credentials#create_credential'
        const i18nDir = path.join(fixture.metaDir, 'i18n')
        fs.writeFileSync(path.join(i18nDir, 'en.json'), `${JSON.stringify({
            schemaVersion: '1.0',
            locale: 'en',
            summaries: {
                '/cloud-sdk': {provenance: 'reviewed', sourceHash: landingHash, text: landing.summary},
                [removedSlug]: {provenance: 'reviewed', sourceHash: 'a'.repeat(64), text: 'Removed credential method.'},
            },
            docstrings: {
                [removedIdentity]: {
                    provenance: 'reviewed',
                    sourceDocstringSha256: 'b'.repeat(64),
                    text: 'Removed credential docstring.',
                },
            },
        }, null, 2)}\n`)
        fs.writeFileSync(path.join(i18nDir, 'en.provenance.json'), `${JSON.stringify({
            schemaVersion: '1.0',
            locale: 'en',
            entries: {
                'summary:/cloud-sdk': {provenance: 'reviewed', sourceHash: landingHash},
                [`summary:${removedSlug}`]: {provenance: 'reviewed', sourceHash: 'a'.repeat(64)},
                [`docstring:${removedIdentity}`]: {provenance: 'reviewed', sourceHash: 'b'.repeat(64)},
            },
        }, null, 2)}\n`)
        const zh = readJson(path.join(i18nDir, 'zh-CN.json'))
        zh.docstrings = {
            'acl#list_acl_groups': '列出 ACL 组。',
            [removedIdentity]: '创建凭证。',
        }
        fs.writeFileSync(path.join(i18nDir, 'zh-CN.json'), `${JSON.stringify(zh, null, 2)}\n`)
        fs.writeFileSync(path.join(i18nDir, 'zh-CN.provenance.json'), `${JSON.stringify({
            schemaVersion: '1.0',
            locale: 'zh-CN',
            entries: {
                'summary:/cloud-sdk': {provenance: 'translated', sourceHash: landingHash, sourceKind: 'reviewed_english', section: 'summaries', key: '/cloud-sdk'},
                [`summary:${removedSlug}`]: {provenance: 'translated', sourceHash: 'a'.repeat(64), sourceKind: 'reviewed_english', section: 'summaries', key: removedSlug},
                [`docstring:${removedIdentity}`]: {provenance: 'translated', sourceHash: 'b'.repeat(64), sourceKind: 'reviewed_english', section: 'docstrings', key: removedIdentity},
            },
        }, null, 2)}\n`)

        const report = await runRefresh(runOptions(fixture, {apply: true}))
        assert.equal(report.status, 'applied')

        const english = readJson(path.join(fixture.metaDir, 'i18n', 'en.json'))
        assert.equal(Object.hasOwn(english.summaries, '/cloud-sdk'), true)
        assert.equal(Object.hasOwn(english.summaries, removedSlug), false)
        assert.equal(Object.hasOwn(english.docstrings, removedIdentity), false)

        const englishProvenance = readJson(path.join(fixture.metaDir, 'i18n', 'en.provenance.json'))
        assert.equal(Object.hasOwn(englishProvenance.entries, 'summary:/cloud-sdk'), true)
        assert.equal(Object.hasOwn(englishProvenance.entries, `summary:${removedSlug}`), false)
        assert.equal(Object.hasOwn(englishProvenance.entries, `docstring:${removedIdentity}`), false)

        const translated = readJson(path.join(fixture.metaDir, 'i18n', 'zh-CN.json'))
        // Stale translated summaries stay tolerated on read and are left in
        // place; P3b identities for a removed method are not.
        assert.equal(Object.hasOwn(translated.summaries, removedSlug), true)
        assert.equal(Object.hasOwn(translated.docstrings ?? {}, removedIdentity), false)

        const translatedProvenance = readJson(path.join(fixture.metaDir, 'i18n', 'zh-CN.provenance.json'))
        assert.equal(Object.hasOwn(translatedProvenance.entries, `summary:${removedSlug}`), false)
        assert.equal(Object.hasOwn(translatedProvenance.entries, `docstring:${removedIdentity}`), false)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('the bootstrap seeds RST inline literals as MDX single-backtick code spans and leaves fences untouched', async () => {
    const fixture = setupFixture()
    try {
        const next = readJson(path.join(fixture.root, 'next-skeleton.json'))
        const acl = requireService(next, 'acl')
        const method = requireMethod(acl, 'list_widget_links')
        method.docstring = [
            'List ``widget_links`` entries for the caller.',
            '',
            'Pass ``client.acl`` credentials when available:',
            '',
            '```',
            'keep `` fenced',
            '```',
        ].join('\n')
        fs.writeFileSync(path.join(fixture.root, 'next-skeleton.json'), `${JSON.stringify(next, null, 2)}\n`)
        const staged = path.join(fixture.root, 'staged-meta-rst')
        const {bootstrapFromSkeleton} = await import(pathToFileURL(path.join(LANE_ROOT, 'scripts', 'bootstrap-from-skeleton.mjs')).href)
        bootstrapFromSkeleton({skeleton: path.join(fixture.root, 'next-skeleton.json'), restMeta: REST_META, verifiedAt: NOW.toISOString(), out: staged, nextChannel: 'include'})
        const seeded = readJson(path.join(staged, 'services', 'acl', 'list_widget_links.json'))
        assert.equal(seeded.summary, 'List `widget_links` entries for the caller.')
        assert.equal(
            seeded.docstring,
            [
                'Pass `client.acl` credentials when available:',
                '',
                '```',
                'keep `` fenced',
                '```',
            ].join('\n'),
        )
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('installMetaTree installs fragments, then the shared files, then the skeleton, and the lock last', async () => {
    const fixture = setupFixture()
    try {
        const {bootstrapFromSkeleton} = await import(pathToFileURL(path.join(LANE_ROOT, 'scripts', 'bootstrap-from-skeleton.mjs')).href)
        const staged = path.join(fixture.root, 'staged-meta')
        bootstrapFromSkeleton({skeleton: path.join(fixture.root, 'next-skeleton.json'), restMeta: REST_META, verifiedAt: NOW.toISOString(), out: staged, nextChannel: 'include'})
        fs.cpSync(path.join(fixture.metaDir, 'fragments'), path.join(staged, 'fragments'), {recursive: true})
        fs.writeFileSync(path.join(staged, 'fragments', 'transport-parameters.md'), 'STAGED TRANSPORT FRAGMENT.\n')
        fs.mkdirSync(path.join(staged, 'i18n'), {recursive: true})
        fs.writeFileSync(path.join(staged, 'i18n', 'zh-CN.json'), '{"locale":"zh-CN","summaries":{"staged":"已暂存"}}\n')
        const lock = refreshedLock(COMMITTED_LOCK, {version: NEXT_VERSION, tag: NEXT_TAG, commit: NEXT_COMMIT, now: NOW.toISOString()})
        const SKELETON = 'cloud-sdk-upstream-skeleton.json'
        const LOCK = 'cloud-sdk-upstream-lock.json'
        const committedLock = fs.readFileSync(path.join(fixture.metaDir, 'upstream', LOCK), 'utf8')

        // A target replaced by a directory makes the rename onto it fail,
        // which stops the install exactly at that file.
        const installStoppedAt = blockedName => {
            const metaDir = path.join(fixture.root, `stopped-at-${blockedName}`)
            fs.cpSync(fixture.metaDir, metaDir, {recursive: true})
            const blocked = path.join(metaDir, 'upstream', blockedName)
            fs.rmSync(blocked)
            fs.mkdirSync(blocked)
            assert.throws(
                () => installMetaTree({
                    from: staged,
                    to: metaDir,
                    skeletonPath: path.join(metaDir, 'upstream', SKELETON),
                    lockPath: path.join(metaDir, 'upstream', LOCK),
                    lock,
                }),
                /EISDIR|ENOTDIR|EEXIST|ENOTEMPTY/,
            )
            return metaDir
        }

        const atSkeleton = installStoppedAt(SKELETON)
        assert.ok(fs.existsSync(path.join(atSkeleton, 'services', 'widgets.json')), 'fragments are installed before the skeleton')
        assert.ok(fs.existsSync(path.join(atSkeleton, 'services', 'widgets', 'list_alert_rules.json')), 'nested method pages install too')
        assert.equal(
            fs.readFileSync(path.join(atSkeleton, 'fragment-inventory.json'), 'utf8'),
            fs.readFileSync(path.join(staged, 'fragment-inventory.json'), 'utf8'),
            'the shared files are installed before the skeleton',
        )
        assert.equal(
            fs.readFileSync(path.join(atSkeleton, 'fragments', 'transport-parameters.md'), 'utf8'),
            'STAGED TRANSPORT FRAGMENT.\n',
            'shared markdown fragments are installed before the skeleton',
        )
        assert.equal(
            fs.readFileSync(path.join(atSkeleton, 'i18n', 'zh-CN.json'), 'utf8'),
            '{"locale":"zh-CN","summaries":{"staged":"已暂存"}}\n',
            'the zh-CN overlay installs before the skeleton and the lock',
        )
        assert.equal(fs.readFileSync(path.join(atSkeleton, 'upstream', LOCK), 'utf8'), committedLock, 'the lock is never written before the skeleton')

        const atLock = installStoppedAt(LOCK)
        assert.equal(
            fs.readFileSync(path.join(atLock, 'upstream', SKELETON), 'utf8'),
            fs.readFileSync(path.join(staged, 'upstream', SKELETON), 'utf8'),
            'the skeleton is installed before the lock',
        )
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('mirrorNarrativeLayer gives every surviving node back its committed summary and gate, whatever the committed gate state', async () => {
    const fixture = setupFixture()
    try {
        const {bootstrapFromSkeleton} = await import(pathToFileURL(path.join(LANE_ROOT, 'scripts', 'bootstrap-from-skeleton.mjs')).href)
        const nextFile = path.join(fixture.root, 'next-skeleton.json')

        // A page promoted off NEXT keeps no gate even though the bootstrap
        // stamped one (the Terraform promotion precedent: delete the field),
        // and a new page follows the gate the bootstrap was told to stamp. The
        // landing's own gate is mirrored the same way, not inferred from the
        // bootstrap argument.
        const alertsPath = path.join(fixture.metaDir, 'services', 'alerts.json')
        const {nextChannel: omitted, ...promoted} = readJson(alertsPath)
        fs.writeFileSync(alertsPath, JSON.stringify(promoted))
        const landingPath = path.join(fixture.metaDir, 'landing.json')
        const {nextChannel: landingGate, ...promotedLanding} = readJson(landingPath)
        fs.writeFileSync(landingPath, JSON.stringify(promotedLanding))
        const staged = path.join(fixture.root, 'staged')
        bootstrapFromSkeleton({skeleton: nextFile, restMeta: REST_META, verifiedAt: NOW.toISOString(), out: staged, nextChannel: 'include'})
        const narrative = mirrorNarrativeLayer({from: fixture.metaDir, to: staged})
        assert.equal(
            fs.readFileSync(path.join(staged, 'fragments', 'transport-parameters.md'), 'utf8'),
            fs.readFileSync(path.join(fixture.metaDir, 'fragments', 'transport-parameters.md'), 'utf8'),
            'the mirror carries shared markdown fragments into the staged tree',
        )
        assert.equal(readJson(path.join(staged, 'services', 'acl', 'list_acl_groups.json')).example, 'from zilliz_sdk import ZillizCloudClient\n\nwith ZillizCloudClient() as client:\n    print("CURATED example")')
        assert.equal(Object.hasOwn(alertsOf(staged), 'nextChannel'), false)
        assert.deepEqual(Object.keys(alertsOf(staged)), Object.keys(promoted))
        assert.equal(readJson(path.join(staged, 'services', 'widgets.json')).nextChannel, 'include')
        assert.equal(readJson(path.join(staged, 'services', 'acl.json')).summary, 'CURATED acl page summary.')
        // Gate counts cover every staged hub and method page; the promoted
        // alerts hub and the promoted landing are the two without a gate
        // (the landing is not part of the per-page count).
        assert.deepEqual(narrative.gate, {include: NEXT_PAGES - 2, none: 1})
        assert.deepEqual(Object.keys(readJson(path.join(staged, 'landing.json'))), Object.keys(promotedLanding))

        // The reverse: a page still gated while the bootstrap stamped nothing
        // gets its gate back in the bootstrap's key position.
        const stagedNone = path.join(fixture.root, 'staged-none')
        bootstrapFromSkeleton({skeleton: nextFile, restMeta: REST_META, verifiedAt: NOW.toISOString(), out: stagedNone, nextChannel: 'none'})
        // The ledger names only nodes that were really mirrored: `ghost` and
        // `widgets#nope` never had a committed summary, so they stay out.
        const ledger = mirrorNarrativeLayer({
            from: COMMITTED_META,
            to: stagedNone,
            docstringChanged: {
                pages: new Set(['acl', 'ghost']),
                methods: new Set(['acl#list_acl_groups', 'widgets#nope']),
            },
        }).preservedDocstringChanged
        assert.deepEqual(ledger, {pages: ['acl'], methods: ['acl#list_acl_groups']})
        const stagedAcl = readJson(path.join(stagedNone, 'services', 'acl.json'))
        assert.equal(stagedAcl.nextChannel, 'include')
        assert.deepEqual(Object.keys(stagedAcl), Object.keys(readJson(path.join(COMMITTED_META, 'services', 'acl.json'))))
        assert.equal(Object.hasOwn(readJson(path.join(stagedNone, 'services', 'widgets.json')), 'nextChannel'), false)
        const stagedLanding = readJson(path.join(stagedNone, 'landing.json'))
        assert.equal(stagedLanding.nextChannel, 'include')
        // Sidebar order is mirrored with the rest of the narrative: the new
        // client's hub lands after the last surviving page of any kind.
        const {pages: committedPages} = loadPages(COMMITTED_META)
        const maxCommittedOrder = Math.max(...committedPages.map(page => page.order))
        assert.equal(stagedAcl.order, readJson(path.join(COMMITTED_META, 'services', 'acl.json')).order)
        // Every new page (the widgets client's hub and method pages, and the
        // added acl method page) lands after the last surviving page with a
        // distinct order, each hub ahead of its own method pages; which new
        // page takes which number follows the deterministic walk order.
        const widgetsHub = readJson(path.join(stagedNone, 'services', 'widgets.json'))
        const widgetMethodPages = fs.readdirSync(path.join(stagedNone, 'services', 'widgets'))
            .filter(name => name.endsWith('.json'))
            .map(name => readJson(path.join(stagedNone, 'services', 'widgets', name)))
        const addedAclMethod = readJson(path.join(stagedNone, 'services', 'acl', 'list_widget_links.json'))
        const newOrders = [widgetsHub, ...widgetMethodPages, addedAclMethod].map(page => page.order)
        assert.equal(new Set(newOrders).size, newOrders.length, 'new pages get distinct orders')
        for (const order of newOrders) {
            assert.ok(order > maxCommittedOrder, `new page order ${order} lands after the last surviving page ${maxCommittedOrder}`)
        }
        for (const method of widgetMethodPages) {
            assert.ok(method.order > widgetsHub.order, 'a client hub stays ahead of its own method pages')
        }
        assert.equal(alertsOf(staged).order, alertsOf(fixture.metaDir).order)
        assert.deepEqual(Object.keys(stagedLanding), Object.keys(readJson(path.join(COMMITTED_META, 'landing.json'))))
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: a regeneration that cannot pass the staged gates installs nothing', async () => {
    const fixture = setupFixture()
    try {
        // An orphaned sub-client: the bootstrap refuses a nested mount whose
        // parent fragment does not exist.
        const broken = structuredClone(fixture.next)
        const invoices = serviceOf(broken, 'billing.invoices')
        broken.services.push({...structuredClone(invoices), key: 'kids', mount: 'ghost.kids', root: false})
        const brokenFile = path.join(fixture.root, 'broken-skeleton.json')
        fs.writeFileSync(brokenFile, `${JSON.stringify(broken, null, 2)}\n`)
        const before = treeDigest(fixture.metaDir)
        await assert.rejects(
            () => runRefresh(runOptions(fixture, {apply: true, pythonBin: fakePython(fixture.root, brokenFile)})),
            /CLOUD_SDK_BOOTSTRAP: nested mount ghost\.kids has no parent fragment ghost/,
        )
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'a failed regeneration leaves the committed tree untouched')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: refuses a committed skeleton that is not the lock pin before any checkout', async () => {
    const fixture = setupFixture()
    try {
        // A stale baseline: the skeleton names another commit than the lock
        // pins, so a diff against it would describe the wrong "from".
        const stale = structuredClone(COMMITTED_SKELETON)
        stale.source.commit = 'e'.repeat(40)
        fs.writeFileSync(path.join(fixture.metaDir, 'upstream', 'cloud-sdk-upstream-skeleton.json'), JSON.stringify(stale))
        const before = treeDigest(fixture.metaDir)
        await assert.rejects(
            () => runRefresh(runOptions(fixture, {apply: true})),
            /CLOUD_SDK_UPSTREAM_BASELINE_INCONSISTENT: the committed skeleton names .* @ e{40} but the lock pins/,
        )
        assert.deepEqual(fixture.checkoutRoots, [], 'an inconsistent baseline never reaches the checkout')
        assert.deepEqual(treeDigest(fixture.metaDir), before)
        assert.equal(fs.existsSync(fixture.outDir), false, 'no plan is written for a baseline that never held')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: the extracted skeleton must name the target release and commit', async () => {
    const fixture = setupFixture()
    try {
        const drifted = structuredClone(fixture.next)
        drifted.source.commit = 'c'.repeat(40)
        const driftedFile = path.join(fixture.root, 'drifted-skeleton.json')
        fs.writeFileSync(driftedFile, JSON.stringify(drifted))
        const before = treeDigest(fixture.metaDir)
        await assert.rejects(
            () => runRefresh(runOptions(fixture, {apply: true, pythonBin: fakePython(fixture.root, driftedFile)})),
            /CLOUD_SDK_UPSTREAM_EXTRACT_SOURCE_MISMATCH/,
        )
        assert.deepEqual(treeDigest(fixture.metaDir), before)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('resolveTargetTag: newest stable by default, exact stable on request, fail-closed otherwise', () => {
    const entry = (name, commit) => ({...parseSdkTag(name), commit})
    const tags = [
        entry(COMMITTED_SKELETON.source.tag, PIN),
        entry(`${NEXT_TAG}-rc1`, 'd'.repeat(40)),
        entry(NEXT_TAG, NEXT_COMMIT),
    ]
    assert.equal(resolveTargetTag(tags, null).tag, NEXT_TAG, 'the pre-release is never the default target')
    assert.equal(resolveTargetTag(tags, NEXT_VERSION).tag, NEXT_TAG)
    assert.throws(() => resolveTargetTag(tags, `${NEXT_VERSION}-rc1`), /CLOUD_SDK_UPSTREAM_VERSION_INVALID/)
    assert.throws(() => resolveTargetTag(tags, '9.9.9'), /CLOUD_SDK_UPSTREAM_RELEASE_TAG_NOT_FOUND/)
    assert.throws(() => resolveTargetTag([], null), /CLOUD_SDK_UPSTREAM_RELEASE_NOT_FOUND/)
})

test('runRefresh: refuses a target older than the pin and a tag without a commit', async () => {
    const fixture = setupFixture()
    try {
        const older = PATCH > 0 ? `${MAJOR}.${MINOR}.${PATCH - 1}` : `${MAJOR}.${MINOR - 1}.0`
        await assert.rejects(
            () => runRefresh(runOptions(fixture, {
                targetVersion: older,
                fetchImpl: tagsFetch([pinnedTag(), {name: `zilliz-sdk-v${older}`, commit: 'f'.repeat(40)}]),
            })),
            /CLOUD_SDK_UPSTREAM_RELEASE_OLDER/,
        )
        await assert.rejects(
            () => runRefresh(runOptions(fixture, {
                fetchImpl: tagsFetch([pinnedTag(), {name: NEXT_TAG}]),
            })),
            /CLOUD_SDK_UPSTREAM_RELEASE_COMMIT_MISSING/,
        )
        assert.deepEqual(fixture.checkoutRoots, [], 'neither case reaches the checkout')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('diffSkeletons aligns services by mount and methods by name, reporting mechanical and docstring changes apart', () => {
    const method = (name, docstring, params = []) => ({name, docstring, params, http: {method: 'GET', path: `/v2/${name}`}, returns: 'Any'})
    const service = (mount, methods, extra = {}) => ({mount, root: true, plane: 'global', client_class: mount, nested: [], docstring: `${mount} doc`, methods, ...extra})
    const before = {
        client: {class: 'ZillizCloudClient'},
        services: [service('acl', [method('list', 'old'), method('get', 'same')]), service('gone', [method('drop', 'x')])],
    }
    const after = {
        client: {class: 'ZillizCloudClient'},
        services: [
            service('acl', [method('list', 'new'), method('get', 'same', [{name: 'q'}]), method('create', 'fresh')], {nested: ['acl.kids']}),
            service('new', [method('only', 'y')]),
        ],
    }
    const diff = diffSkeletons(before, after)
    assert.equal(diff.clientChanged, false)
    assert.deepEqual(diff.services, {added: ['new'], removed: ['gone'], changed: ['acl'], docstringOnly: [], docstringChanged: []})
    assert.deepEqual(diff.pages, {added: ['new'], removed: ['gone']})
    assert.deepEqual(diff.methods, {added: ['acl#create', 'new#only'], removed: ['gone#drop'], changed: ['acl#get'], docstringOnly: ['acl#list'], docstringChanged: ['acl#list']})
    assert.deepEqual(diff.methodCount, {before: 3, after: 4})
    assert.equal(diffSkeletons(before, {...before, client: {class: 'Other'}}).clientChanged, true)
    assert.equal(diffSkeletons(before, structuredClone(before)).clientChanged, false)
    assert.deepEqual(diffSkeletons(before, structuredClone(before)).methods, {added: [], removed: [], changed: [], docstringOnly: [], docstringChanged: []})

    // A node that moved both mechanically and in its docstring lands in
    // `changed` and in `docstringChanged`, never in `docstringOnly`.
    const reworded = structuredClone(after)
    serviceOf(reworded, 'acl').docstring = 'acl doc (reworded)'
    reworded.services[0].methods[1].docstring = 'same (reworded)'
    assert.deepEqual(diffSkeletons(before, reworded).services, {added: ['new'], removed: ['gone'], changed: ['acl'], docstringOnly: [], docstringChanged: ['acl']})
    assert.deepEqual(diffSkeletons(before, reworded).methods, {added: ['acl#create', 'new#only'], removed: ['gone#drop'], changed: ['acl#get'], docstringOnly: ['acl#list'], docstringChanged: ['acl#get', 'acl#list']})
    const rewordedOnly = structuredClone(before)
    serviceOf(rewordedOnly, 'acl').docstring = 'acl doc (reworded)'
    assert.deepEqual(diffSkeletons(before, rewordedOnly).services, {added: [], removed: [], changed: [], docstringOnly: ['acl'], docstringChanged: ['acl']})

    // Pages follow the client set now: every client owns a hub and its method
    // pages whatever its root flag, so a promotion or demotion moves no page
    // — only a client added or removed wholesale changes the page set.
    const withKids = structuredClone(after)
    withKids.services.push(service('acl.kids', [method('kid', 'k')], {root: false}))
    const promoted = structuredClone(withKids)
    serviceOf(promoted, 'acl.kids').root = true
    serviceOf(promoted, 'new').root = false
    assert.deepEqual(diffSkeletons(withKids, promoted).services, {added: [], removed: [], changed: ['acl.kids', 'new'], docstringOnly: [], docstringChanged: []})
    assert.deepEqual(diffSkeletons(withKids, promoted).pages, {added: [], removed: []})
    const withoutNew = structuredClone(promoted)
    withoutNew.services.splice(withoutNew.services.findIndex(service => service.mount === 'new'), 1)
    assert.deepEqual(diffSkeletons(promoted, withoutNew).pages, {added: [], removed: ['new']})
})

test('diffAnchors previews the computed REST anchors gained and lost', () => {
    const universe = new Map([['GET /v2/kept', 'kept.json'], ['POST /v2/added', 'added.json']])
    const method = (name, verb, requestPath) => ({name, http: {method: verb, path: requestPath}})
    const before = {services: [{mount: 'acl', methods: [method('kept', 'GET', '/v2/kept'), method('gone', 'GET', '/v2/kept')]}]}
    const after = {services: [{mount: 'acl', methods: [method('kept', 'GET', '/v2/kept'), method('fresh', 'POST', '/v2/added'), method('region', 'GET', '/v2/region-only')]}]}
    assert.deepEqual(diffAnchors(before, after, universe), {before: 2, after: 2, gained: ['acl#fresh'], lost: ['acl#gone']})
})

test('refreshedLock moves release, pin and provenance and nothing else', () => {
    const next = refreshedLock(COMMITTED_LOCK, {version: NEXT_VERSION, tag: NEXT_TAG, commit: NEXT_COMMIT, now: NOW.toISOString()})
    assert.deepEqual(next.source, {
        ...COMMITTED_LOCK.source,
        release: {version: NEXT_VERSION, tag: NEXT_TAG},
        pin: {commit: NEXT_COMMIT},
        trackedRef: NEXT_TAG,
        lastVerifiedAt: NOW.toISOString(),
        provenance: {kind: 'release-tag', ref: `zilliztech/zilliz-cloud/releases/tag/${NEXT_TAG}`},
    })
    assert.deepEqual(Object.keys(next.source), Object.keys(COMMITTED_LOCK.source), 'key order is preserved')
    assert.equal(COMMITTED_LOCK.source.release.version, COMMITTED_SKELETON.source.version, 'the input lock is not mutated')
})

test('setPageGate keeps the bootstrap key position when a gate is inserted', () => {
    // Hub pages: after `summary`; method pages: after `docstring`.
    const gatedHub = {schemaVersion: '1.0', summary: 's', nextChannel: 'include', clientClass: 'A'}
    const plainHub = {schemaVersion: '1.0', summary: 's', clientClass: 'A'}
    const gatedMethod = {schemaVersion: '1.0', kind: 'method', summary: 's', docstring: null, nextChannel: 'include', params: []}
    const plainMethod = {schemaVersion: '1.0', kind: 'method', summary: 's', docstring: null, params: []}
    assert.deepEqual(setPageGate(gatedHub, 'include'), gatedHub)
    assert.deepEqual(setPageGate(gatedHub, undefined), plainHub)
    assert.deepEqual(setPageGate(plainHub, 'include'), gatedHub)
    assert.deepEqual(Object.keys(setPageGate(plainHub, 'include')), ['schemaVersion', 'summary', 'nextChannel', 'clientClass'])
    assert.deepEqual(Object.keys(setPageGate(plainMethod, 'include')), ['schemaVersion', 'kind', 'summary', 'docstring', 'nextChannel', 'params'])
})

// ---------------------------------------------------------------------------
// Agent describe + triage stage (plan 2026-12-19, PR 1): default off is
// byte-identical to a run without the stage; a scripted client adopts prose
// onto new nodes only; a failing gateway degrades to the seeder bytes.

// Build decisions for every candidate record of the user payload, the same
// shape the gateway will emit: document prose for hubs / methods / params,
// a report-only proposal for reworded-summary ids.
function scriptedAgentDecisions(user) {
    const lines = []
    for (const raw of user.split('\n')) {
        if (!raw.startsWith('{')) continue
        const record = JSON.parse(raw)
        if (record.kind === 'hub') {
            lines.push({
                id: record.id, verdict: 'document', reason: 'grounded on the class docstring', confidence: 0.9,
                summary: `Curated hub summary for ${record.mount}.`,
                evidence: [{source: 'docstring', ref: 'docstring'}],
            })
        } else if (record.kind === 'method') {
            const invocation = record.required.length > 0
                ? `client.${record.mount}.${record.name}(\n${record.required.map(name => `        ${name}="sample",`).join('\n')}\n    )`
                : `client.${record.mount}.${record.name}()`
            const body = record.iteration ? `for item in ${invocation}:\n    print(item)` : `result = ${invocation}`
            const indented = body.split('\n').map(line => `    ${line}`).join('\n')
            lines.push({
                id: record.id, verdict: 'document', reason: 'grounded on the anchor', confidence: 0.85,
                summary: `Curated summary for ${record.name}.`,
                example: `from zilliz_sdk import ZillizCloudClient\n\nwith ZillizCloudClient() as client:\n${indented}`,
                params: Object.fromEntries(record.params.map(param => [param.name, `Curated description for ${param.name}.`])),
                evidence: [{source: 'docstring', ref: 'docstring'}],
            })
        } else if (record.kind === 'param') {
            lines.push({
                id: record.id, verdict: 'document', reason: 'grounded on the operation', confidence: 0.8,
                description: `Curated description for ${record.name}.`,
                evidence: [{source: 'docstring', ref: 'docstring'}],
            })
        } else {
            lines.push({
                id: record.id, verdict: 'document', reason: 'the rewording adds reader facts', confidence: 0.7,
                proposal: `Curated proposal for ${record.mount}.`,
                evidence: [{source: 'docstring', ref: 'docstring'}],
            })
        }
    }
    return lines.map(line => JSON.stringify(line)).join('\n')
}

test('runRefresh: the agent stage off keeps every byte identical to a run without the stage', async () => {
    const baseline = setupFixture()
    const explicit = setupFixture()
    try {
        const withoutAgent = await runRefresh(runOptions(baseline, {apply: true}))
        const withOff = await runRefresh(runOptions(explicit, {apply: true, agentMode: 'off'}))
        assert.deepEqual(treeDigest(explicit.metaDir), treeDigest(baseline.metaDir), 'agent off installs the same bytes')
        assert.equal(
            fs.readFileSync(path.join(explicit.outDir, 'refresh-plan.md'), 'utf8'),
            fs.readFileSync(path.join(baseline.outDir, 'refresh-plan.md'), 'utf8'),
            'agent off renders the same plan',
        )
        assert.equal(withoutAgent.agent, undefined)
        assert.equal(withOff.agent, undefined)
        // A dry run with the stage requested must not even build candidates.
        const dry = setupFixture()
        try {
            const before = treeDigest(dry.metaDir)
            const report = await runRefresh(runOptions(dry, {agentMode: 'apply', agentClient: {model: 'fake', decide: async () => ''}}))
            assert.equal(report.status, 'refresh-available')
            assert.equal(report.agent, undefined, 'the stage runs only with --apply')
            assert.deepEqual(treeDigest(dry.metaDir), before)
        } finally {
            fs.rmSync(dry.root, {recursive: true, force: true})
        }
    } finally {
        fs.rmSync(baseline.root, {recursive: true, force: true})
        fs.rmSync(explicit.root, {recursive: true, force: true})
    }
})

test('runRefresh: a scripted gateway adopts prose onto new nodes only and reports the rest', async () => {
    const fixture = setupFixture()
    try {
        const report = await runRefresh(runOptions(fixture, {
            apply: true,
            agentMode: 'apply',
            agentClient: {model: 'fake-model', decide: ({user}) => scriptedAgentDecisions(user)},
            exampleValidator: () => ({status: 0, stdout: ''}),
        }))
        assert.equal(report.status, 'applied')
        // The narrative ledger is untouched by the agent stage.
        assert.deepEqual(report.narrative, {
            preservedPages: PINNED_HUBS - 1,
            preservedMethods: PINNED_METHODS - CREDENTIALS_METHODS,
            seededPages: ['widgets'],
            seededMethods: ['acl#list_widget_links', ...serviceOf(fixture.next, 'widgets').methods.map(method => `widgets#${method.name}`)].sort(),
            orphanedParamDescriptions: ['acl#list_acl_groups.group_name'],
            gate: {include: NEXT_PAGES - 1, none: 0},
            preservedDocstringChanged: {pages: ['models'], methods: ['acl#list_acl_groups']},
        })
        // New nodes carry the agent prose; audited narrative and shared
        // fragments do not move.
        assert.equal(readJson(path.join(fixture.metaDir, 'services', 'widgets.json')).summary, 'Curated hub summary for widgets.')
        const added = readJson(path.join(fixture.metaDir, 'services', 'acl', 'list_widget_links.json'))
        assert.equal(added.summary, 'Curated summary for list_widget_links.')
        assert.ok(added.example.includes('client.acl.list_widget_links'), 'the agent example landed on the new page')
        for (const param of added.params.filter(candidate => !candidate.plumbing)) {
            assert.equal(param.description, `Curated description for ${param.name}.`)
        }
        const lastAclMethod = requireService(COMMITTED_SKELETON, 'acl').methods.at(-1).name
        const changed = readJson(path.join(fixture.metaDir, 'services', 'acl', `${lastAclMethod}.json`))
        assert.equal(changed.params.find(param => param.name === 'extra_filter').description, 'Curated description for extra_filter.')
        assert.equal(readJson(path.join(fixture.metaDir, 'services', 'acl.json')).summary, 'CURATED acl page summary.', 'surviving pages keep their reviewed summary')
        assert.equal(readJson(path.join(fixture.metaDir, 'services', 'acl', 'list_acl_groups.json')).summary, 'CURATED list_acl_groups summary.', 'proposals never apply')
        assert.equal(
            fs.readFileSync(path.join(fixture.metaDir, 'fragments', 'transport-parameters.md'), 'utf8'),
            fs.readFileSync(path.join(COMMITTED_META, 'fragments', 'transport-parameters.md'), 'utf8'),
        )
        // Report: adopted / proposals / no degrades, artifacts written.
        assert.equal(report.agent.status, 'apply')
        assert.equal(report.agent.model, 'fake-model')
        assert.ok(report.agent.adopted.length >= 3, `hub, the new method and the new param were adopted: ${JSON.stringify(report.agent.adopted)}`)
        assert.deepEqual(report.agent.proposals.map(entry => entry.id).sort(), ['summary-proposal:hub:models', 'summary-proposal:method:acl#list_acl_groups'])
        assert.equal(report.agent.degraded.length, 0)
        assert.ok(fs.existsSync(path.join(fixture.outDir, 'agent-candidates.json')))
        assert.ok(fs.existsSync(path.join(fixture.outDir, 'agent-report.json')))
        // The plan renders the agent section and the extra checklist line.
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /### Agent stage \(describe \+ triage\)/)
        assert.match(markdown, /status: \*\*apply\*\* · model `fake-model`/)
        assert.match(markdown, /#### Proposals — NOT applied/)
        assert.match(markdown, /Re-read the Adopted list in the agent stage/)
        assert.match(markdown, /### Verification in this run/, 'the agent section sits between narrative and verification')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: a failing gateway degrades the stage and installs the seeder bytes', async () => {
    const baseline = setupFixture()
    const fixture = setupFixture()
    try {
        const withoutAgent = await runRefresh(runOptions(baseline, {apply: true}))
        const report = await runRefresh(runOptions(fixture, {
            apply: true,
            agentMode: 'apply',
            agentClient: {model: 'fake-model', decide: async () => { throw new Error('gateway down') }},
            exampleValidator: () => ({status: 0, stdout: ''}),
        }))
        assert.equal(report.status, 'applied', 'the refresh still lands the pin bump')
        assert.equal(report.agent.status, 'degraded')
        assert.ok(report.agent.degraded.length > 0)
        assert.equal(report.agent.adopted.length, 0)
        const withoutDecisions = digest => {
            const {['upstream/decisions.jsonl']: _decisions, ...rest} = digest
            return rest
        }
        assert.deepEqual(
            withoutDecisions(treeDigest(fixture.metaDir)),
            withoutDecisions(treeDigest(baseline.metaDir)),
            'a fully degraded stage installs the seeder bytes of a run without the stage',
        )
        const {parseDecisionStoreJsonl} = require('../../common/upstream/production-schemas')
        const degradedStore = parseDecisionStoreJsonl(fs.readFileSync(path.join(fixture.metaDir, 'upstream', 'decisions.jsonl'), 'utf8'))
        assert.equal(degradedStore.length, report.agent.counts.candidates, 'the degraded outcomes are explicit deferred decision results')
        assert.ok(degradedStore.every(record => record.outcome === 'deferred' && /^degraded: /.test(record.reason)))
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /status: \*\*degraded\*\*/)
        assert.doesNotMatch(markdown, /Re-read the Adopted list/, 'no adopted checklist line when nothing was adopted')
    } finally {
        fs.rmSync(baseline.root, {recursive: true, force: true})
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('renderRefreshReportMarkdown collapses the agent section under the PR-body budget', () => {
    const empty = {added: [], removed: [], changed: [], docstringOnly: []}
    const agent = {
        status: 'apply', mode: 'apply', model: 'm', calls: 9,
        counts: {candidates: 2000, hubs: 40, methods: 1900, params: 50, summaryProposals: 10},
        adopted: Array.from({length: 1900}, (_, index) => ({id: `method:m#method_${index}`, confidence: 0.9, evidence: ['docstring']})),
        needsHuman: [],
        proposals: [],
        degraded: [],
        skipped: [],
        parseErrors: [],
    }
    const markdown = renderRefreshReportMarkdown({
        schemaVersion: '1.0',
        generatedAt: NOW.toISOString(),
        status: 'applied',
        source: {id: 'zilliz-sdk', repository: 'zilliztech/zilliz-cloud'},
        from: {version: COMMITTED_SKELETON.source.version, tag: COMMITTED_SKELETON.source.tag, commit: PIN},
        to: {version: NEXT_VERSION, tag: NEXT_TAG, commit: NEXT_COMMIT},
        diff: {clientChanged: false, services: empty, pages: {added: [], removed: []}, methods: empty, methodCount: {before: 451, after: 451}, anchors: {before: 144, after: 144, gained: [], lost: []}},
        agent,
    })
    assert.ok(markdown.length <= 65000, `the collapsed plan fits GitHub's body window: ${markdown.length}`)
    assert.match(markdown, /collapsed: the plan hit the PR-body budget/)
    assert.match(markdown, /agent-report\.json/)
    assert.doesNotMatch(markdown, /method_15[^0-9]/, 'per-item adopted entries are collapsed to counts')
})

test('renderRefreshReportMarkdown carries the diff, the narrative ledger and the review checklist', () => {
    const empty = {added: [], removed: [], changed: [], docstringOnly: []}
    const applied = renderRefreshReportMarkdown({
        schemaVersion: '1.0',
        generatedAt: NOW.toISOString(),
        status: 'applied',
        source: {id: 'zilliz-sdk', repository: 'zilliztech/zilliz-cloud'},
        from: {version: COMMITTED_SKELETON.source.version, tag: COMMITTED_SKELETON.source.tag, commit: PIN},
        to: {version: NEXT_VERSION, tag: NEXT_TAG, commit: NEXT_COMMIT},
        diff: {
            clientChanged: false,
            services: {...empty, added: ['widgets']},
            pages: {added: ['widgets'], removed: []},
            methods: {...empty, added: ['acl#list_widget_links'], changed: ['acl#get_acl_group'], docstringOnly: ['models#list']},
            methodCount: {before: 451, after: 452},
            anchors: {before: 144, after: 144, gained: [], lost: []},
        },
        narrative: {
            preservedPages: 25,
            preservedMethods: 451,
            seededPages: ['widgets'],
            seededMethods: ['acl#list_widget_links'],
            gate: {include: 477, none: 0},
            preservedDocstringChanged: {pages: ['environments'], methods: ['models#chat', 'models#embed']},
        },
        parity: {pages: 478, services: 43, methods: 452, anchored: 144, restOps: 280},
        generation: {pages: 478, manifests: ['en', 'zh-CN']},
    })
    assert.match(applied, /status: \*\*applied\*\*/)
    assert.ok(applied.includes(`- to: \`${NEXT_TAG}\` (\`bbbbbbb\`)`))
    assert.match(applied, /methods: \+1 \/ ~1 \/ -0 \(451 -> 452\)/)
    assert.match(applied, /needs summary curation .*: 1 new client page\(s\), 1 new method page\(s\)/)
    assert.match(applied, /a pin bump never flips a channel/)
    assert.match(applied, /- preserved summaries whose upstream docstring changed .*: 1 page\(s\), 2 method\(s\)/)
    assert.match(applied, /new pages are numbered after the last surviving page .*`order` and the matching `fragment-inventory\.json` entry/)
    assert.match(applied, /  - pages: `environments`/)
    assert.match(applied, /  - methods: `models#chat`, `models#embed`/)
    assert.match(applied, /### Review checklist/)
    assert.match(applied, /- \[ \] Preserved summaries over a changed upstream docstring/)
    assert.match(applied, /docstring-only methods: `models#list`/)
    assert.match(applied, /pnpm test:cloud-sdk-publication-contract/)
    assert.match(applied, /## How to adjudicate/)
    assert.match(applied, /\/adjudicate accept all/)
    assert.match(applied, /Editing this pull request body does nothing/)
    assert.match(applied, /`widgets`/)
    assert.match(applied, /`acl#list_widget_links`/)
})

// ---------------------------------------------------------------------------
// Long-term decision store + short-term artifacts + replay (US-11 / PR-11, D3 + D4).

function priorDecisionRecord() {
    return {
        schemaVersion: '1.0',
        id: 'describe-triage:prior:accepted:0123456789abcdef',
        lane: 'cloud-sdk',
        scope: 'zilliz-sdk',
        stage: 'describe-triage',
        proposalId: 'prior',
        candidateId: 'prior',
        inputHash: 'c'.repeat(64),
        actor: {type: 'human', id: 'docs-reviewer'},
        outcome: 'accepted',
        reason: 'prior reviewed decision',
        decidedAt: '2026-12-20T00:00:00.000Z',
    }
}

test('runRefresh: agent outcomes persist to the canonical repo decisions store while artifacts stay in the run dir', async () => {
    const fixture = setupFixture()
    try {
        const {serializeDecisionStoreJsonl, parseDecisionStoreJsonl, validateDecisionStoreRecord} = require('../../common/upstream/production-schemas')
        const prior = priorDecisionRecord()
        validateDecisionStoreRecord(prior)
        const storeFile = path.join(fixture.metaDir, 'upstream', 'decisions.jsonl')
        fs.writeFileSync(storeFile, serializeDecisionStoreJsonl([prior]))
        const report = await runRefresh(runOptions(fixture, {
            apply: true,
            agentMode: 'apply',
            agentClient: {model: 'fake-model', decide: ({user}) => scriptedAgentDecisions(user)},
            exampleValidator: () => ({status: 0, stdout: ''}),
        }))
        assert.equal(report.status, 'applied')
        const records = parseDecisionStoreJsonl(fs.readFileSync(storeFile, 'utf8'))
        assert.deepEqual(records[0], prior, 'existing long-term decision result preserved')
        const appended = records.slice(1)
        assert.equal(appended.length, report.agent.counts.candidates)
        assert.equal(report.decisionStore.appended, appended.length)
        assert.equal(report.decisionStore.total, records.length)
        for (const record of appended) {
            validateDecisionStoreRecord(record)
            assert.equal(record.lane, 'cloud-sdk')
            assert.equal(record.scope, 'zilliz-sdk')
            assert.equal(record.stage, 'describe-triage')
            assert.equal(record.actor.type, 'agent')
            assert.equal(record.actor.id, 'fake-model')
            assert.match(record.inputHash, /^[0-9a-f]{64}$/u)
            assert.ok(record.reason.length > 0)
            assert.ok(record.evidence.length > 0)
            assert.equal(Object.hasOwn(record, 'transcript'), false)
            assert.equal(Object.hasOwn(record, 'callEvents'), false)
        }
        assert.ok(appended.some(record => record.outcome === 'applied'))
        assert.ok(appended.some(record => record.outcome === 'deferred' && /^proposal-only:/u.test(record.reason)))
        // Short-term artifacts stay in the run directory (never in meta/).
        for (const artifact of ['agent-candidates.json', 'agent-report.json', 'agent-decisions.jsonl', 'describe-triage.proposals.json']) {
            assert.equal(fs.existsSync(path.join(fixture.outDir, artifact)), true, `${artifact} is a run artifact`)
            assert.equal(fs.existsSync(path.join(fixture.metaDir, artifact)), false, `${artifact} is not committed into meta/`)
        }
        const {validateAgentProposalsArtifact} = require('../../common/upstream/production-schemas')
        validateAgentProposalsArtifact(readJson(path.join(fixture.outDir, 'describe-triage.proposals.json')))
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /### Decision store \(long-term results\)/)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: replay from the artifact path makes zero gateway calls and never overwrites the recording', async () => {
    const first = setupFixture()
    const second = setupFixture()
    try {
        await runRefresh(runOptions(first, {
            apply: true,
            agentMode: 'apply',
            agentClient: {decide: ({user}) => scriptedAgentDecisions(user)},
            exampleValidator: () => ({status: 0, stdout: ''}),
        }))
        const recording = fs.readFileSync(path.join(first.outDir, 'agent-decisions.jsonl'), 'utf8')
        assert.ok(recording.trim().length > 0)
        fs.mkdirSync(second.outDir, {recursive: true})
        const replayPath = path.join(second.outDir, 'agent-decisions.jsonl')
        fs.writeFileSync(replayPath, recording)
        const report = await runRefresh(runOptions(second, {
            apply: true,
            agentMode: 'apply',
            agentClient: null,
            agentReplayContent: recording,
            agentReplayPath: replayPath,
            exampleValidator: () => ({status: 0, stdout: ''}),
        }))
        assert.equal(report.agent.calls, 0, 'replay makes zero gateway calls and needs no client')
        assert.equal(report.agent.status, 'apply')
        assert.equal(fs.readFileSync(replayPath, 'utf8'), recording, 'the replay input artifact is never overwritten')
        assert.deepEqual(treeDigest(second.metaDir), treeDigest(first.metaDir), 'a replay reproduces the same applied tree and decision results')
        assert.equal(fs.existsSync(path.join(second.outDir, 'agent-report.json')), true)
        assert.equal(fs.existsSync(path.join(second.outDir, 'describe-triage.proposals.json')), true)
    } finally {
        fs.rmSync(first.root, {recursive: true, force: true})
        fs.rmSync(second.root, {recursive: true, force: true})
    }
})

test('runRefresh: agent mode with no client records deferred decisions without calling a gateway', async () => {
    const fixture = setupFixture()
    try {
        const report = await runRefresh(runOptions(fixture, {apply: true, agentMode: 'proposals', agentClient: null}))
        assert.equal(report.status, 'applied')
        assert.equal(report.agent.status, 'degraded')
        assert.equal(report.agent.reason, 'gateway-not-configured')
        assert.equal(report.agent.calls, 0)
        assert.deepEqual(report.agent.pending, [])
        const {parseDecisionStoreJsonl} = require('../../common/upstream/production-schemas')
        const records = parseDecisionStoreJsonl(fs.readFileSync(path.join(fixture.metaDir, 'upstream', 'decisions.jsonl'), 'utf8'))
        assert.equal(records.length, report.agent.counts.candidates)
        assert.ok(records.every(record => record.outcome === 'deferred' && record.reason === 'degraded: gateway-not-configured'))
        // Proposals mode wrote no page prose (seeder bytes only).
        assert.equal(readJson(path.join(fixture.metaDir, 'services', 'widgets.json')).summary, 'Widgets client.')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: over the item cap processes a deterministic prefix and lists remaining candidates as pending', async () => {
    const fixture = setupFixture()
    try {
        let calls = 0
        const report = await runRefresh(runOptions(fixture, {
            apply: true,
            agentMode: 'apply',
            agentLimits: {maxItems: 2},
            agentClient: {
                model: 'fake-model',
                decide({user}) {
                    calls += 1
                    return scriptedAgentDecisions(user)
                },
            },
            exampleValidator: () => ({status: 0, stdout: ''}),
        }))
        assert.equal(report.status, 'applied')
        assert.ok(calls >= 1, 'the capped prefix is processed, never a zero-call whole-stage skip')
        assert.equal(report.agent.status, 'apply')
        assert.equal(report.agent.counts.candidates > 2, true)
        assert.equal(report.agent.pending.length, report.agent.counts.candidates - 2)
        assert.ok(report.agent.pending.every(entry => entry.reason === 'pending-over-cap'))
        const {parseDecisionStoreJsonl} = require('../../common/upstream/production-schemas')
        const records = parseDecisionStoreJsonl(fs.readFileSync(path.join(fixture.metaDir, 'upstream', 'decisions.jsonl'), 'utf8'))
        assert.equal(records.length, report.agent.counts.candidates)
        assert.equal(records.filter(record => record.reason === 'pending-over-cap').length, report.agent.pending.length)
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /#### Pending \(over item cap; deterministic prefix processed\)/)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

// ---------------------------------------------------------------------------
// Shared zh-CN summary translation stage (US-08B / PR-8a, D1 + D8).

function missingZhKeys(fixture) {
    const widgets = serviceOf(fixture.next, 'widgets')
    return [
        '/cloud-sdk/services/acl/list_widget_links',
        '/cloud-sdk/services/widgets',
        ...widgets.methods.map(method => `/cloud-sdk/services/widgets/${method.name}`),
    ].sort()
}

test('runRefresh report mode lists exact pending zh keys, makes zero calls and writes nothing', async () => {
    const fixture = setupFixture()
    try {
        const before = treeDigest(fixture.metaDir)
        let calls = 0
        const report = await runRefresh(runOptions(fixture, {
            translationClient: {
                model: 'fake-report-client',
                async decide() {
                    calls += 1
                    throw new Error('report mode must never call a model')
                },
            },
        }))
        assert.equal(calls, 0)
        assert.equal(report.status, 'refresh-available')
        assert.equal(report.translation.complete, false)
        assert.equal(report.translation.code, 'CLOUD_SDK_TRANSLATION_PENDING')
        assert.deepEqual(report.translation.pending.map(entry => entry.key).sort(), missingZhKeys(fixture))
        assert.ok(report.translation.pending.every(entry => entry.reason === 'missing'))
        assert.equal(report.translation.gate.decision, 'report-pending-list')
        assert.deepEqual(report.translation.pending.map(entry => entry.key).sort(), missingZhKeys(fixture))
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'report mode never writes the committed meta tree')
        assert.equal(fs.existsSync(path.join(fixture.metaDir, 'i18n', 'zh-CN.provenance.json')), false)
        const artifact = readJson(path.join(fixture.outDir, 'translation-pending.json'))
        assert.equal(artifact.complete, false)
        assert.deepEqual(artifact.pending.map(entry => entry.key).sort(), missingZhKeys(fixture))
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /### Translation \(zh-CN summaries\)/)
        assert.match(markdown, /CLOUD_SDK_TRANSLATION_PENDING/)
        assert.match(markdown, /`\/cloud-sdk\/services\/widgets`/)
        assert.match(markdown, /`\/cloud-sdk\/services\/acl\/list_widget_links`/)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh stage fails closed when zh summaries stay missing, and apply still installs a Draft PR tree', async () => {
    const fixture = setupFixture()
    try {
        const before = treeDigest(fixture.metaDir)
        await assert.rejects(
            () => runRefresh(runOptions(fixture, {
                mode: 'stage',
                translationClient: null,
                translationEnv: {},
            })),
            /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/,
        )
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'a pending stage gate installs nothing')
        const pending = readJson(path.join(fixture.outDir, 'translation-pending.json'))
        assert.equal(pending.complete, false)
        assert.deepEqual(pending.pending.map(entry => entry.key).sort(), missingZhKeys(fixture))

        const applied = await runRefresh(runOptions(fixture, {
            apply: true,
            translationClient: null,
            translationEnv: {},
        }))
        assert.equal(applied.status, 'applied')
        assert.equal(applied.translation.complete, false)
        assert.deepEqual(applied.generation, {pages: NEXT_PAGES, manifests: ['en']})
        assert.notDeepEqual(treeDigest(fixture.metaDir), before, 'apply installs the mechanical pin bump for Draft PR review')
        assert.equal(readJson(path.join(fixture.lockPath)).source.release.version, NEXT_VERSION)

        // A failing gateway still opens the Draft PR path: the pending list is
        // exact and the mechanical tree is installed for review.
        const failing = setupFixture()
        try {
            const failingBefore = treeDigest(failing.metaDir)
            const degraded = await runRefresh(runOptions(failing, {
                apply: true,
                translationClient: {
                    model: 'fake-failing',
                    async decide() {
                        throw new Error('gateway down')
                    },
                },
            }))
            assert.equal(degraded.status, 'applied')
            assert.equal(degraded.translation.complete, false)
            assert.notDeepEqual(treeDigest(failing.metaDir), failingBefore)
            assert.equal(readJson(path.join(failing.outDir, 'translation-pending.json')).complete, false)
        } finally {
            fs.rmSync(failing.root, {recursive: true, force: true})
        }
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh stage mode translates into the isolated staging tree without installing', async () => {
    const fixture = setupFixture()
    try {
        const before = treeDigest(fixture.metaDir)
        const report = await runRefresh(runOptions(fixture, {mode: 'stage'}))
        assert.equal(report.status, 'staged')
        assert.equal(report.translation.complete, true)
        assert.equal(report.translation.code, null)
        assert.deepEqual(report.generation, {pages: NEXT_PAGES, manifests: ['en', 'zh-CN']})
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'stage mode never installs into the committed tree')
        const stagedOverlay = readJson(path.join(fixture.outDir, 'stage', 'meta', 'i18n', 'zh-CN.json'))
        assert.ok(typeof stagedOverlay.summaries['/cloud-sdk/services/widgets'] === 'string')
        assert.equal(Object.hasOwn(stagedOverlay, 'methodSummaries'), false)
        const pending = readJson(path.join(fixture.outDir, 'translation-pending.json'))
        assert.equal(pending.complete, true)
        assert.deepEqual(pending.pending, [])
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh fails closed when the committed zh-CN overlay file is missing', async () => {
    const fixture = setupFixture()
    try {
        fs.rmSync(path.join(fixture.metaDir, 'i18n', 'zh-CN.json'))
        await assert.rejects(
            () => runRefresh(runOptions(fixture)),
            /CLOUD_SDK_TRANSLATION_MISSING: zh-CN/,
        )
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh validation failure writes no invalid prose and still installs a Draft PR tree', async () => {
    const fixture = setupFixture()
    try {
        const before = treeDigest(fixture.metaDir)
        const applied = await runRefresh(runOptions(fixture, {
            apply: true,
            translationClient: {
                model: 'fake-invalid',
                async decide({user}) {
                    const payload = JSON.parse(user)
                    return JSON.stringify({
                        translations: payload.items.map(item => ({id: item.id, translation: ''})),
                    })
                },
            },
        }))
        assert.equal(applied.status, 'applied')
        assert.equal(applied.translation.complete, false)
        assert.notDeepEqual(treeDigest(fixture.metaDir), before)
        const pending = readJson(path.join(fixture.outDir, 'translation-pending.json'))
        assert.equal(pending.complete, false)
        assert.ok(pending.pending.some(entry => entry.key === '/cloud-sdk/services/widgets'))
        const installed = readJson(path.join(fixture.metaDir, 'i18n', 'zh-CN.json'))
        assert.equal(installed.summaries['/cloud-sdk/services/widgets'], undefined, 'invalid prose is not written')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

// ---------------------------------------------------------------------------
// English prose polish stage (plan PR-2, H.10-H.12/H.16).

function scriptedPolishDecisions(user) {
    const payload = JSON.parse(user)
    return JSON.stringify({
        decisions: payload.items.map(item => ({
            id: item.id,
            kind: item.kind,
            sourceHash: item.sourceHash,
            text: `Curated ${item.kind}: ${item.seedText}`,
            evidence: [{source: 'identity'}],
            confidence: 0.88,
            reason: 'grounded rewrite from staged facts',
        })),
    })
}

test('runRefresh: English polish off keeps every byte and plan identical and makes no calls', async () => {
    const baseline = setupFixture()
    const explicit = setupFixture()
    try {
        const withoutPolish = await runRefresh(runOptions(baseline, {apply: true}))
        const withOff = await runRefresh(runOptions(explicit, {
            apply: true,
            englishPolishMode: 'off',
            englishPolishClient: {model: 'must-not-call', decide() { throw new Error('off must not call') }},
        }))
        assert.deepEqual(treeDigest(explicit.metaDir), treeDigest(baseline.metaDir))
        assert.equal(
            fs.readFileSync(path.join(explicit.outDir, 'refresh-plan.md'), 'utf8'),
            fs.readFileSync(path.join(baseline.outDir, 'refresh-plan.md'), 'utf8'),
        )
        assert.equal(withoutPolish.englishPolish, undefined)
        assert.equal(withOff.englishPolish, undefined)
        assert.equal(fs.existsSync(path.join(explicit.outDir, 'english-polish')), false)
        assert.equal(fs.existsSync(path.join(explicit.metaDir, 'i18n', 'en.proposals.json')), false)
    } finally {
        fs.rmSync(baseline.root, {recursive: true, force: true})
        fs.rmSync(explicit.root, {recursive: true, force: true})
    }
})

test('runRefresh: English polish proposals mode reports proposals/pending in the plan and writes no tree state', async () => {
    const fixture = setupFixture()
    try {
        const calls = []
        const report = await runRefresh(runOptions(fixture, {
            apply: true,
            englishPolishMode: 'proposals',
            englishPolishPaths: ['notebooks#clone'],
            englishPolishClient: {
                model: 'fake-polish-model',
                decide({user}) {
                    calls.push(user)
                    return scriptedPolishDecisions(user)
                },
            },
        }))
        assert.equal(report.status, 'applied')
        assert.equal(report.englishPolish.report.status, 'proposals')
        assert.equal(report.englishPolish.report.counts.applied, 0)
        assert.ok(report.englishPolish.report.counts.accepted > 0)
        assert.equal(calls.length, 1)
        assert.equal(fs.existsSync(path.join(fixture.metaDir, 'i18n', 'en.proposals.json')), false)
        assert.equal(fs.existsSync(path.join(fixture.metaDir, 'i18n', 'en.json')), false)
        for (const artifact of ['agent-candidates.json', 'agent-report.json', 'agent-decisions.jsonl', 'english-polish.proposals.json']) {
            assert.equal(fs.existsSync(path.join(fixture.outDir, 'english-polish', artifact)), true, artifact)
        }
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /### English curation proposals \(agent_proposed — NOT reviewed\)/)
        assert.match(markdown, /#### Proposed \(proposal channel only/)
        assert.match(markdown, /Review the English curation proposals in `meta\/i18n\/en\.proposals\.json`/)
        assert.doesNotMatch(markdown, /### Decision store \(long-term results\)/, 'proposals mode does not write the canonical store')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: English polish apply installs only the staged proposal channel + canonical decisions, never reviewed en.json or fragments', async () => {
    const fixture = setupFixture()
    try {
        const calls = []
        const report = await runRefresh(runOptions(fixture, {
            apply: true,
            englishPolishMode: 'apply',
            englishPolishPaths: ['notebooks#clone'],
            englishPolishClient: {
                model: 'fake-polish-model',
                decide({user}) {
                    calls.push(user)
                    return scriptedPolishDecisions(user)
                },
            },
        }))
        assert.equal(report.status, 'applied')
        assert.equal(report.englishPolish.report.status, 'apply')
        assert.equal(report.englishPolish.proposalOverlayPath, 'i18n/en.proposals.json')
        assert.equal(calls.length, 1)
        assert.equal(report.englishPolish.decisionStore.appended, report.englishPolish.report.counts.items)
        const proposalPath = path.join(fixture.metaDir, 'i18n', 'en.proposals.json')
        assert.equal(fs.existsSync(proposalPath), true)
        const proposalText = fs.readFileSync(proposalPath, 'utf8')
        assert.equal(proposalText.includes('"provenance": "agent_proposed"'), true)
        assert.equal(proposalText.includes('"reviewed"'), false)
        assert.equal(fs.existsSync(path.join(fixture.metaDir, 'i18n', 'en.json')), false, 'apply never authors reviewed en.json')
        const clone = readJson(path.join(fixture.metaDir, 'services', 'notebooks', 'clone.json'))
        const committedClone = readJson(path.join(COMMITTED_META, 'services', 'notebooks', 'clone.json'))
        assert.equal(clone.docstring, committedClone.docstring, 'mechanical docstring fragment field is unchanged')
        assert.equal(clone.example, committedClone.example, 'examples are never rewritten')
        assert.equal(clone.title, committedClone.title, 'titles are never rewritten')
        assert.equal(
            fs.readFileSync(path.join(fixture.metaDir, 'fragments', 'transport-parameters.md'), 'utf8'),
            fs.readFileSync(path.join(COMMITTED_META, 'fragments', 'transport-parameters.md'), 'utf8'),
            'shared transport prose is never rewritten',
        )
        const {parseDecisionStoreJsonl} = require('../../common/upstream/production-schemas')
        const records = parseDecisionStoreJsonl(fs.readFileSync(path.join(fixture.metaDir, 'upstream', 'decisions.jsonl'), 'utf8'))
        const polish = records.filter(record => record.stage === 'english-polish')
        assert.equal(polish.length, report.englishPolish.report.counts.items)
        assert.ok(polish.every(record => record.outcome === 'applied' && record.details.provenance === 'agent_proposed'))
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /### English curation proposals \(agent_proposed — NOT reviewed\)/)
        assert.match(markdown, /decision store: `meta\/upstream\/decisions\.jsonl`/)
        assert.match(markdown, /Review the English curation proposals in `meta\/i18n\/en\.proposals\.json`/)
        assert.match(markdown, /pnpm test:cloud-sdk-publication-contract/)
        assert.equal(report.translation?.complete, true, 'the polish proposal overlay never becomes a zh-CN translation source')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh: English polish missing key degrades to pending without failing the pin bump', async () => {
    const fixture = setupFixture()
    try {
        const report = await runRefresh(runOptions(fixture, {
            apply: true,
            englishPolishMode: 'proposals',
            englishPolishPaths: ['notebooks#clone'],
            englishPolishEnv: {},
        }))
        assert.equal(report.status, 'applied')
        assert.equal(report.englishPolish.report.status, 'degraded')
        assert.equal(report.englishPolish.report.counts.calls, 0)
        assert.ok(report.englishPolish.report.results.pending.every(entry => entry.reason === 'missing-provider-key'))
        assert.equal(fs.existsSync(path.join(fixture.metaDir, 'i18n', 'en.proposals.json')), false)
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /status: \*\*degraded\*\* \(missing-provider-key\)/)
        assert.match(markdown, /#### Pending/)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

// ---------------------------------------------------------------------------
// PR-7 P3b refresh integration: grouped pending report, reviewed-English-only
// fail-closed gates, both locales in staging smoke, zero model calls in report.

const p3bHelpers = require('./fixtures/minimalSdkP3bFixture')
const {englishOverlayPath, translationsPath, translationProvenancePath} = require('../cloudSdkFragments')

function setupP3bFixture() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-p3b-refresh-test-'))
    const metaDir = path.join(root, 'meta')
    fs.cpSync(COMMITTED_META, metaDir, {recursive: true})
    const next = structuredClone(COMMITTED_SKELETON)
    next.source = {...next.source, version: NEXT_VERSION, tag: NEXT_TAG, commit: NEXT_COMMIT}
    const nextFile = path.join(root, 'next-skeleton.json')
    fs.writeFileSync(nextFile, `${JSON.stringify(next, null, 2)}\n`)
    return {
        root,
        metaDir,
        next,
        lockPath: path.join(metaDir, 'upstream', 'cloud-sdk-upstream-lock.json'),
        outDir: path.join(root, 'out'),
        fetchImpl: tagsFetch([pinnedTag(), nextTag()]),
        pythonBin: fakePython(root, nextFile),
        gitBin: fakeGit(root),
        checkoutRootFactory: () => path.join(root, 'checkout'),
    }
}

function p3bRunOptions(fixture, overrides = {}) {
    return {
        lockPath: fixture.lockPath,
        metaDir: fixture.metaDir,
        restMetaDir: REST_META,
        outDir: fixture.outDir,
        fetchImpl: fixture.fetchImpl,
        pythonBin: fixture.pythonBin,
        gitBin: fixture.gitBin,
        checkoutRootFactory: fixture.checkoutRootFactory,
        translationScope: 'full',
        now: NOW,
        ...overrides,
    }
}

test('runRefresh P3b full report lists grouped pending-english-review keys for zh-CN and ja-JP with zero calls and no writes', async () => {
    const fixture = setupP3bFixture()
    try {
        const before = treeDigest(fixture.metaDir)
        let calls = 0
        const report = await runRefresh(p3bRunOptions(fixture, {
            translationClient: {
                model: 'fake-report-client',
                async decide() {
                    calls += 1
                    throw new Error('report mode must never call a model')
                },
            },
        }))
        assert.equal(calls, 0)
        assert.equal(report.status, 'refresh-available')
        assert.equal(report.translation.complete, false)
        assert.equal(report.translation.code, 'CLOUD_SDK_TRANSLATION_PENDING')
        assert.deepEqual(Object.keys(report.translation.locales).sort(), ['ja-JP', 'zh-CN'])
        for (const locale of ['zh-CN', 'ja-JP']) {
            const localeReport = report.translation.locales[locale]
            assert.equal(localeReport.complete, false)
            assert.equal(localeReport.locale, locale)
            assert.equal(localeReport.scope, 'full')
            assert.ok(localeReport.counts.pendingEnglishReview > 0)
            assert.ok(localeReport.pending.every(entry => entry.reason === 'pending-english-review' || entry.reason === 'missing'))
            assert.ok(localeReport.sections.summaries.pendingEnglishReview > 0)
        }
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'report mode never writes the committed meta tree')
        assert.equal(fs.existsSync(path.join(fixture.metaDir, 'i18n', 'ja-JP.json')), false)
        const zhPending = readJson(path.join(fixture.outDir, 'translation-pending.json'))
        const jaPending = readJson(path.join(fixture.outDir, 'translation-pending.ja-JP.json'))
        assert.equal(zhPending.locale, 'zh-CN')
        assert.equal(jaPending.locale, 'ja-JP')
        assert.ok(zhPending.sections.summaries)
        assert.ok(jaPending.pending.some(entry => entry.reason === 'pending-english-review'))
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /### Translation \(P3b full: zh-CN, ja-JP\)/)
        assert.match(markdown, /pending-english-review/)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh P3b stage fails closed with zero model calls while reviewed English is missing, and apply still installs a Draft PR tree', async () => {
    const fixture = setupP3bFixture()
    try {
        const before = treeDigest(fixture.metaDir)
        let calls = 0
        const client = {
            model: 'fake-blocked-client',
            async decide() {
                calls += 1
                throw new Error('blocked English review must never call a model')
            },
        }
        await assert.rejects(
            () => runRefresh(p3bRunOptions(fixture, {mode: 'stage', translationClient: client})),
            /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/,
        )
        assert.equal(calls, 0)
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'a pending P3b stage gate installs nothing')
        assert.equal(readJson(path.join(fixture.outDir, 'translation-pending.json')).complete, false)
        assert.equal(readJson(path.join(fixture.outDir, 'translation-pending.ja-JP.json')).complete, false)

        const applied = await runRefresh(p3bRunOptions(fixture, {apply: true, translationClient: client}))
        assert.equal(calls, 0)
        assert.equal(applied.status, 'applied')
        assert.equal(applied.translation.complete, false)
        assert.deepEqual(applied.generation, {pages: PINNED_PAGES, manifests: ['en']})
        assert.notDeepEqual(treeDigest(fixture.metaDir), before, 'apply installs the mechanical pin bump for Draft PR review')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh P3b full stage succeeds with reviewed English + complete zh/ja translations, generates en+zh+ja smoke and detects stale English source', async () => {
    const fixture = setupP3bFixture()
    try {
        const {pages} = loadPages(fixture.metaDir)
        p3bHelpers.writeReviewedEnglishOverlay(fixture.metaDir, p3bHelpers.buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: false}))
        p3bHelpers.writeFullTranslations(fixture.metaDir, {locale: 'zh-CN', translate: text => `【中文】${text}`})
        p3bHelpers.writeFullTranslations(fixture.metaDir, {locale: 'ja-JP', translate: text => `【日本語】${text}`})
        const before = treeDigest(fixture.metaDir)
        let calls = 0
        const report = await runRefresh(p3bRunOptions(fixture, {
            mode: 'stage',
            translationClient: {
                model: 'fake-complete-client',
                async decide() {
                    calls += 1
                    throw new Error('complete translations should not call a model')
                },
            },
        }))
        assert.equal(calls, 0)
        assert.equal(report.status, 'staged')
        assert.equal(report.translation.complete, true)
        assert.equal(report.translation.code, null)
        assert.deepEqual(Object.keys(report.translation.locales).sort(), ['ja-JP', 'zh-CN'])
        assert.equal(report.translation.locales['zh-CN'].complete, true)
        assert.equal(report.translation.locales['ja-JP'].complete, true)
        assert.deepEqual(report.generation, {pages: PINNED_PAGES, manifests: ['en', 'ja-JP', 'zh-CN']})
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'stage mode never installs into the committed tree')
        const stagedZh = readJson(path.join(fixture.outDir, 'stage', 'meta', 'i18n', 'zh-CN.json'))
        const stagedJa = readJson(path.join(fixture.outDir, 'stage', 'meta', 'i18n', 'ja-JP.json'))
        assert.ok(stagedZh.paramDescriptions['clusters#list_clusters'].page_size.startsWith('【中文】'))
        assert.ok(stagedJa.paramDescriptions['clusters#list_clusters'].page_size.startsWith('【日本語】'))
        assert.ok(stagedZh.transportParameters.startsWith('【中文】'))
        assert.ok(stagedJa.transportParameters.startsWith('【日本語】'))
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /### Translation \(P3b full: zh-CN, ja-JP\)/)

        // A reviewed English change makes only that key stale across both
        // locales; report lists it, stage fails closed before install.
        const enPath = englishOverlayPath(fixture.metaDir)
        const en = readJson(enPath)
        en.summaries['/cloud-sdk/services/clusters'].text = 'Revised reviewed English clusters summary.'
        fs.writeFileSync(enPath, `${JSON.stringify(en, null, 2)}\n`)
        const staleReport = await runRefresh(p3bRunOptions(fixture, {translationLocales: ['zh-CN']}))
        assert.equal(staleReport.translation.complete, false)
        assert.deepEqual(
            staleReport.translation.locales['zh-CN'].pending.map(entry => [entry.key, entry.reason]),
            [['summary:/cloud-sdk/services/clusters', 'changed']],
        )
        await assert.rejects(
            () => runRefresh(p3bRunOptions(fixture, {mode: 'stage', translationLocales: ['zh-CN']})),
            /CLOUD_SDK_TRANSLATION_PENDING: TRANSLATION_INCOMPLETE/,
        )
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh P3b full apply installs zh/ja overlays and provenance, and still opens a Draft PR tree when translations stay missing', async () => {
    const fixture = setupP3bFixture()
    try {
        const {pages} = loadPages(fixture.metaDir)
        p3bHelpers.writeReviewedEnglishOverlay(fixture.metaDir, p3bHelpers.buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: false}))
        p3bHelpers.writeFullTranslations(fixture.metaDir, {locale: 'zh-CN', translate: text => `【中文】${text}`})
        p3bHelpers.writeFullTranslations(fixture.metaDir, {locale: 'ja-JP', translate: text => `【日本語】${text}`})
        const applied = await runRefresh(p3bRunOptions(fixture, {apply: true}))
        assert.equal(applied.status, 'applied')
        assert.equal(applied.translation.complete, true)
        assert.equal(applied.translation.locales['zh-CN'].complete, true)
        assert.equal(applied.translation.locales['ja-JP'].complete, true)
        const installedJa = readJson(path.join(fixture.metaDir, 'i18n', 'ja-JP.json'))
        assert.ok(installedJa.paramDescriptions['clusters#list_clusters'].page_size.startsWith('【日本語】'))
        const installedZhProv = readJson(path.join(fixture.metaDir, 'i18n', 'zh-CN.provenance.json'))
        const installedJaProv = readJson(path.join(fixture.metaDir, 'i18n', 'ja-JP.provenance.json'))
        assert.equal(installedZhProv.entries['summary:/cloud-sdk'].sourceKind, 'reviewed_english')
        assert.equal(installedJaProv.entries['summary:/cloud-sdk'].sourceKind, 'reviewed_english')
        assert.equal(installedZhProv.entries['summary:/cloud-sdk'].provenance, 'translated')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }

    const failing = setupP3bFixture()
    try {
        const {pages} = loadPages(failing.metaDir)
        p3bHelpers.writeReviewedEnglishOverlay(failing.metaDir, p3bHelpers.buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: false}))
        const before = treeDigest(failing.metaDir)
        let calls = 0
        const degraded = await runRefresh(p3bRunOptions(failing, {
            apply: true,
            translationClient: {
                model: 'fake-missing-translations',
                async decide() {
                    calls += 1
                    throw new Error('gateway down')
                },
            },
        }))
        assert.ok(calls >= 1, 'reviewed English without translations attempts the model before leaving keys pending')
        assert.equal(degraded.status, 'applied')
        assert.equal(degraded.translation.complete, false)
        assert.notDeepEqual(treeDigest(failing.metaDir), before, 'apply installs the mechanical pin bump for Draft PR review')
        assert.equal(readJson(path.join(failing.outDir, 'translation-pending.json')).complete, false)
    } finally {
        fs.rmSync(failing.root, {recursive: true, force: true})
    }
})

test('runRefresh P3b pilot consumes a deterministic subset, stages clean and echoes the pilot scope and limits in the PR body', async () => {
    const fixture = setupP3bFixture()
    try {
        const {pages} = loadPages(fixture.metaDir)
        p3bHelpers.writeReviewedEnglishOverlay(fixture.metaDir, p3bHelpers.buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
        const before = treeDigest(fixture.metaDir)
        let requested = []
        const report = await runRefresh(p3bRunOptions(fixture, {
            mode: 'stage',
            translationPilot: {pageSlugs: ['/cloud-sdk/services/alerts']},
            translationLimitsMeta: {max_items: 40, budget_usd: 0.5},
            translationClient: {
                model: 'fake-pilot-client',
                async decide({user}) {
                    const payload = JSON.parse(user)
                    requested.push(...payload.items.map(item => item.id))
                    return JSON.stringify({translations: payload.items.map(item => ({id: item.id, translation: `译文：${item.text}`}))})
                },
            },
        }))
        assert.equal(report.status, 'staged')
        assert.deepEqual(report.translation.pilot, {pageSlugs: ['/cloud-sdk/services/alerts'], sections: []}, 'the aggregate echoes the normalized pilot scope')
        assert.ok(report.translation.locales['zh-CN'].pilot, 'the zh locale report carries the pilot scope')
        assert.deepEqual(report.translation.locales['zh-CN'].pilot.pageSlugs, ['/cloud-sdk/services/alerts'])
        assert.equal(report.translation.complete, true, 'the pilot universe completes and stages clean')
        assert.ok(requested.every(key => key.includes('alerts') || key === 'transportParameters'), 'the refresh pilot consumes only the alerts subset plus transport')
        assert.deepEqual(report.generation, {pages: PINNED_PAGES, manifests: ['en', 'ja-JP', 'zh-CN']}, 'the staging smoke generates every locale under the pilot scope')
        const markdown = fs.readFileSync(path.join(fixture.outDir, 'refresh-plan.md'), 'utf8')
        assert.match(markdown, /pilot scope \(authorized backfill subset/)
        assert.match(markdown, /`\/cloud-sdk\/services\/alerts`/)
        assert.match(markdown, /limits: max_items=40 · budget_usd=0\.5/)
        assert.deepEqual(treeDigest(fixture.metaDir), before, 'stage never installs')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh P3b pilot apply installs only the pilot subset and preserves out-of-scope overlay bytes', async () => {
    const fixture = setupP3bFixture()
    try {
        const {pages} = loadPages(fixture.metaDir)
        p3bHelpers.writeReviewedEnglishOverlay(fixture.metaDir, p3bHelpers.buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
        const before = treeDigest(fixture.metaDir)
        const applied = await runRefresh(p3bRunOptions(fixture, {
            apply: true,
            translationPilot: {sections: ['docstrings']},
            translationClient: {
                model: 'fake-pilot-apply',
                async decide({user}) {
                    const payload = JSON.parse(user)
                    return JSON.stringify({translations: payload.items.map(item => ({id: item.id, translation: `【中文】${item.text}`}))})
                },
            },
        }))
        assert.equal(applied.status, 'applied')
        assert.notEqual(treeDigest(fixture.metaDir), before, 'the pilot apply installs the pilot subset')
        const installed = readJson(path.join(fixture.metaDir, 'i18n', 'zh-CN.json'))
        assert.ok(installed.docstrings, 'in-pilot docstrings are installed')
        assert.equal(installed.transportParameters, undefined, 'out-of-pilot transport is not installed')
        assert.equal(installed.paramDescriptions, undefined, 'out-of-pilot params are not installed')
        // The committed summaries stay byte-identical (nothing re-wrote them).
        assert.deepEqual(installed.summaries, readJson(path.join(COMMITTED_META, 'i18n', 'zh-CN.json')).summaries)
        const provenance = readJson(path.join(fixture.metaDir, 'i18n', 'zh-CN.provenance.json'))
        assert.ok(Object.keys(provenance.entries).every(key => key.startsWith('docstring:') || key.startsWith('summary:') || /^[^:]+$/.test(key)), 'provenance covers only preserved and in-scope keys')
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh P3b budget cap degrades with zero calls and still installs a Draft PR tree', async () => {
    const fixture = setupP3bFixture()
    try {
        const {pages} = loadPages(fixture.metaDir)
        p3bHelpers.writeReviewedEnglishOverlay(fixture.metaDir, p3bHelpers.buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
        const before = treeDigest(fixture.metaDir)
        let calls = 0
        const degraded = await runRefresh(p3bRunOptions(fixture, {
            apply: true,
            translationLimits: {maxCostUsd: 0},
            translationClient: {
                model: 'fake-budget-client',
                async decide() {
                    calls += 1
                    return JSON.stringify({translations: []})
                },
            },
        }))
        assert.equal(calls, 0, 'an exhausted budget blocks every model call')
        assert.equal(degraded.status, 'applied')
        assert.equal(degraded.translation.complete, false)
        assert.notDeepEqual(treeDigest(fixture.metaDir), before, 'apply installs the mechanical pin bump for Draft PR review')
        const pending = readJson(path.join(fixture.outDir, 'translation-pending.json'))
        assert.equal(pending.complete, false)
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true})
    }
})

test('runRefresh P3b replay re-validates a recorded decisions artifact with zero model calls and identical staged bytes', async () => {
    const first = setupP3bFixture()
    const second = setupP3bFixture()
    try {
        for (const fixture of [first, second]) {
            const {pages} = loadPages(fixture.metaDir)
            p3bHelpers.writeReviewedEnglishOverlay(fixture.metaDir, p3bHelpers.buildReviewedEnglishOverlay(pages, {includeSingleLineDocstrings: true}))
        }
        const recorded = await runRefresh(p3bRunOptions(first, {
            apply: true,
            translationLocales: ['zh-CN'],
            translationLimits: {maxItems: 1000},
            translationClient: {
                model: 'fake-record',
                async decide({user}) {
                    const payload = JSON.parse(user)
                    return JSON.stringify({translations: payload.items.map(item => ({id: item.id, translation: `【中文】${item.text}`}))})
                },
            },
        }))
        assert.equal(recorded.status, 'applied')
        const decisions = recorded.translation.locales['zh-CN'].runtime.decisions
        assert.ok(decisions.length > 0)
        const artifact = path.join(first.root, 'translation-decisions.jsonl')
        fs.writeFileSync(artifact, `${decisions.map(decision => JSON.stringify(decision)).join('\n')}\n`)
        let calls = 0
        const replayed = await runRefresh(p3bRunOptions(second, {
            apply: true,
            translationLocales: ['zh-CN'],
            translationLimits: {maxItems: 1000},
            translationReplayPath: artifact,
            translationClient: {
                model: 'fake-replay-must-not-call',
                async decide() {
                    calls += 1
                    throw new Error('replay must not call a model')
                },
            },
        }))
        assert.equal(calls, 0)
        assert.equal(replayed.status, 'applied')
        assert.equal(replayed.translation.locales['zh-CN'].runtime.replay.used, true)
        assert.equal(
            readJson(path.join(second.metaDir, 'i18n', 'zh-CN.json')).transportParameters,
            readJson(path.join(first.metaDir, 'i18n', 'zh-CN.json')).transportParameters,
            'replay reproduces the recorded translation',
        )
    } finally {
        fs.rmSync(first.root, {recursive: true, force: true})
        fs.rmSync(second.root, {recursive: true, force: true})
    }
})
