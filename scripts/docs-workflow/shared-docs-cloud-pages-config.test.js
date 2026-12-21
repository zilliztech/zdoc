'use strict'

// Contract test for the `Read the layer-2 configuration` step of
// `.github/workflows/shared-docs-cloud-pages-refresh.yml`.
//
// The step is inline `node <<'NODE'` JavaScript, so it has no module a unit test can import.
// It is executed here exactly as the workflow executes it — same heredoc, same cwd, same
// `GROUP` environment, same `GITHUB_OUTPUT` sink — against the real `shared-docs/node`
// configuration and against a synthetic v1 group. That is deliberate: the bug this guards
// against was invisible to every other test because it read `watcher.repository` directly,
// which is `undefined` under the v2 `sources[]` shape CA-WP9 migrated node to. The workflow
// died before cloning, and no unit suite looked at the workflow.
//
// The important assertion is not the exact strings; it is that the *resolved* repository and
// track sets are non-empty, singular and correct for both configuration generations.

const test = require('node:test')
const assert = require('node:assert')
const { spawnSync } = require('node:child_process')
const { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const WORKFLOW = path.join(REPOSITORY_ROOT, '.github', 'workflows', 'shared-docs-cloud-pages-refresh.yml')
const { loadTypeScript } = require('../lib/load-typescript')

/** The exact script the workflow runs: the body of its `node <<'NODE'` heredoc. */
function configStepScript() {
    const workflow = readFileSync(WORKFLOW, 'utf8')
    const match = /node <<'NODE'\n([\s\S]*?)\n\s*NODE\n/.exec(workflow)
    assert.ok(match, 'the refresh workflow must still run its configuration step as a node heredoc')
    return match[1]
}

/** Run the step the way the runner does and return the `GITHUB_OUTPUT` key/value pairs. */
function runConfigStep({ group, root = REPOSITORY_ROOT }) {
    const directory = mkdtempSync(path.join(os.tmpdir(), 'cloud-pages-config-'))
    try {
        const outputFile = path.join(directory, 'github-output')
        writeFileSync(outputFile, '')
        // Feed the heredoc on stdin, exactly like the workflow's `node <<'NODE'`: a script file
        // would resolve its `require('./scripts/...')` against the temp directory instead of the
        // checkout, which is not the context the workflow runs in.
        const result = spawnSync(process.execPath, [], {
            cwd: root,
            encoding: 'utf8',
            timeout: 120_000,
            input: configStepScript(),
            env: { ...process.env, GROUP: group, GITHUB_OUTPUT: outputFile },
        })
        const outputs = Object.fromEntries(readFileSync(outputFile, 'utf8').split('\n').filter(Boolean)
            .map(line => {
                const index = line.indexOf('=')
                return [line.slice(0, index), line.slice(index + 1)]
            }))
        return { status: result.status, stdout: result.stdout, stderr: result.stderr, outputs }
    } finally {
        rmSync(directory, { recursive: true, force: true })
    }
}

test('derives the SDK repository and tracks from the real v2 node configuration', () => {
    const { status, stderr, outputs } = runConfigStep({ group: 'node' })
    assert.equal(status, 0, stderr)
    // The migration put repository/track on `sources[]`; a direct `watcher.repository` read
    // would produce `undefined` here and fail the slug check in the workflow.
    assert.equal(outputs.sdk_repository, 'milvus-io/milvus-sdk-node')
    assert.deepEqual(JSON.parse(outputs.sdk_tracks), ['main'])
    assert.equal(outputs.repository, 'https://github.com/milvus-io/web-content')
    assert.equal(outputs.track, 'master')
    // The clone step consumes `sdk_repository` verbatim and appends `.git`.
    assert.equal(`${outputs.sdk_repository}.git`, 'milvus-io/milvus-sdk-node.git')
})

/**
 * A fixture root that the step's relative `require('./scripts/...')` can resolve: the two
 * trees it loads from are symlinked in, so the group lives in a temp `shared-docs/` while the
 * code is the real checkout.
 */
function fixtureRoot(prefix) {
    const root = mkdtempSync(path.join(os.tmpdir(), prefix))
    for (const directory of ['scripts', 'packages']) {
        symlinkSync(path.join(REPOSITORY_ROOT, directory), path.join(root, directory), 'dir')
    }
    return root
}

test('still derives the same values for a v1 watcher that carries them itself', () => {
    const root = fixtureRoot('cloud-pages-v1-')
    try {
        const groupDir = path.join(root, 'shared-docs', 'legacy')
        mkdirSync(path.join(groupDir, 'content'), { recursive: true })
        writeFileSync(path.join(groupDir, 'source.yaml'),
            'schema_version: 1\nrepository: https://github.com/milvus-io/web-content\ntrack: master\n')
        writeFileSync(path.join(groupDir, 'cloud-source.yaml'), [
            'schema_version: 1',
            'watchers:',
            '  - name: legacy-watcher',
            '    repository: milvus-io/milvus-sdk-node',
            '    track: v3.0.x',
            '    source_globs:',
            '      - milvus/**',
            '    cloud_pages:',
            '      - Volume/VolumeManager.md',
            '',
        ].join('\n'))
        writeFileSync(path.join(groupDir, 'cloud-source.lock.yaml'),
            `schema_version: 1\nwatchers:\n  legacy-watcher:\n    commit: ${'a'.repeat(40)}\n`)
        const { status, stderr, outputs } = runConfigStep({ group: 'legacy', root })
        assert.equal(status, 0, stderr)
        assert.equal(outputs.sdk_repository, 'milvus-io/milvus-sdk-node')
        assert.deepEqual(JSON.parse(outputs.sdk_tracks), ['v3.0.x'])
    } finally {
        rmSync(root, { recursive: true, force: true })
    }
})

test('fails closed when a group resolves to more than one SDK repository', () => {
    const root = fixtureRoot('cloud-pages-multi-')
    try {
        const groupDir = path.join(root, 'shared-docs', 'multi')
        mkdirSync(path.join(groupDir, 'content'), { recursive: true })
        writeFileSync(path.join(groupDir, 'source.yaml'),
            'schema_version: 1\nrepository: https://github.com/milvus-io/web-content\ntrack: master\n')
        writeFileSync(path.join(groupDir, 'cloud-source.yaml'), [
            'schema_version: 1',
            'sources:',
            '  - id: node',
            '    repository: milvus-io/milvus-sdk-node',
            '    track: main',
            '    paths:',
            '      - milvus/**',
            '  - id: other',
            '    repository: milvus-io/other-sdk',
            '    track: main',
            '    paths:',
            '      - src/**',
            'watchers:',
            '  - name: a',
            '    source: node',
            '    cloud_pages:',
            '      - A.md',
            '  - name: b',
            '    source: other',
            '    cloud_pages:',
            '      - B.md',
            '',
        ].join('\n'))
        writeFileSync(path.join(groupDir, 'cloud-source.lock.yaml'),
            `schema_version: 1\nwatchers:\n  a:\n    commit: ${'a'.repeat(40)}\n  b:\n    commit: ${'a'.repeat(40)}\n`)
        const { status, stderr } = runConfigStep({ group: 'multi', root })
        assert.equal(status, 1)
        // The message names the watcher and what it resolved to, not `undefined`.
        assert.match(stderr, /resolves 2 SDK repositories \(a->milvus-io\/milvus-sdk-node, b->milvus-io\/other-sdk\)/)
    } finally {
        rmSync(root, { recursive: true, force: true })
    }
})
/** Real groups must keep their authored cloud-source config, lock and manual bindings in sync.
 * The checker is intentionally D4-safe: a watcher may declare a novel unregistered page, but
 * an identity collision with a registered cloud page is un-buildable and fails here; any
 * intentional unregistered binding must be listed explicitly in KNOWN_UNREGISTERED. */
const KNOWN_UNREGISTERED = {}

/** Registered `manual.yaml` cloud pages intentionally left without an L2 watcher. Every entry
 * must name an owner and a reason; an unbound registered page that is not listed here fails
 * the configuration contract closed (the D7 cpp session pages were bound instead of skipped). */
const UNBOUND_CLOUD_PAGE_ALLOWLIST = {}

test('real shared-docs groups parse cleanly and have canonical, collision-free cloud bindings', () => {
    const root = REPOSITORY_ROOT
    const { parseSourceConfig } = loadTypeScript(path.join(root, 'packages/docs-tooling/src/shared-docs/core/config.ts'))
    const { parseManualConfig } = loadTypeScript(path.join(root, 'packages/docs-tooling/src/shared-docs/core/manual-config.ts'))
    const { parseVariables } = loadTypeScript(path.join(root, 'packages/docs-tooling/src/shared-docs/core/variables.ts'))
    const {
        parseCloudSourceConfig,
        parseCloudSourceLock,
        resolveCloudSourceWatches,
        serializeCloudSourceLock,
        validateCloudSourceBindings,
        validateCloudSourceLockShape,
    } = loadTypeScript(path.join(root, 'packages/docs-tooling/src/shared-docs/core/cloud-source.ts'))

    const manuals = ['cli', 'cloud-sdk', 'cpp', 'go', 'guides', 'guides-byoc', 'java', 'node', 'onpremise', 'python', 'rest', 'rust', 'terraform']
    const betaValues = ['PUBLIC', 'PRIVATE', 'CONTACT SALES', 'ON REQUEST', 'NEAR DEPRECATE', 'DEPRECATED']
    const groups = readdirSync(path.join(root, 'shared-docs'), { withFileTypes: true })
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name)
        .filter(group => existsSync(path.join(root, 'shared-docs', group, 'manual.yaml'))
            && existsSync(path.join(root, 'shared-docs', group, 'cloud-source.yaml')))
        .sort()

    assert.ok(groups.includes('node'), `expected the real node group in ${JSON.stringify(groups)}`)
    for (const group of groups) {
        const directory = path.join(root, 'shared-docs', group)
        const read = name => readFileSync(path.join(directory, name), 'utf8')
        const file = name => `shared-docs/${group}/${name}`

        const source = parseSourceConfig(read('source.yaml'), { file: file('source.yaml') })
        assert.ok(!('errors' in source), `${group}/source.yaml: ${JSON.stringify(source.errors ?? [])}`)

        const variables = parseVariables(read('Variables.json'), { file: file('Variables.json') })
        assert.ok(!('errors' in variables), `${group}/Variables.json: ${JSON.stringify(variables.errors ?? [])}`)
        const manual = parseManualConfig(read('manual.yaml'), {
            file: file('manual.yaml'), manuals, betaValues, variables: variables.variables,
        })
        assert.ok(!('errors' in manual), `${group}/manual.yaml: ${JSON.stringify(manual.errors ?? [])}`)

        const config = parseCloudSourceConfig(read('cloud-source.yaml'), { file: file('cloud-source.yaml') })
        assert.ok(!('errors' in config), `${group}/cloud-source.yaml: ${JSON.stringify(config.errors ?? [])}`)
        const lockText = read('cloud-source.lock.yaml')
        const lock = parseCloudSourceLock(lockText, { file: file('cloud-source.lock.yaml') })
        assert.ok(!('errors' in lock), `${group}/cloud-source.lock.yaml: ${JSON.stringify(lock.errors ?? [])}`)
        assert.deepEqual(validateCloudSourceLockShape(config.config, lock.lock, { file: file('cloud-source.lock.yaml') }), [],
            `${group}: lock must pin exactly the declared watchers`)
        assert.equal(serializeCloudSourceLock(lock.lock), lockText,
            `${group}: cloud-source.lock.yaml must be in canonical watcher order`)
        assert.ok(resolveCloudSourceWatches(config.config).length > 0, `${group}: config resolves no watches`)

        const collisions = validateCloudSourceBindings({ manual: manual.config, config: config.config }, { file: file('cloud-source.yaml') })
        assert.deepEqual(collisions, [], `${group}: watcher pages collide with registered cloud pages: ${JSON.stringify(collisions)}`)

        const unregistered = [...new Set(config.config.watchers.flatMap(watcher => watcher.cloud_pages))]
            .filter(page => manual.config.cloud_pages?.[page] === undefined)
            .sort()
        const allowed = [...(KNOWN_UNREGISTERED[group] ?? [])].sort()
        assert.deepEqual(unregistered, allowed,
            `${group}: unregistered watcher pages changed; register them in manual.yaml or add an explicit KNOWN_UNREGISTERED exception`)

        // Every registered cloud page must be covered by at least one watcher unless an
        // explicit owner/reason allowlist entry says it is manually maintained. A missing
        // binding fails closed: a registered page with no watcher would never refresh.
        const boundPages = new Set(config.config.watchers.flatMap(watcher => watcher.cloud_pages))
        const unbound = Object.keys(manual.config.cloud_pages ?? {}).sort().filter(page => !boundPages.has(page))
        const allowlist = UNBOUND_CLOUD_PAGE_ALLOWLIST[group] ?? {}
        for (const page of unbound) {
            const exception = allowlist[page]
            assert.ok(exception && typeof exception.owner === 'string' && exception.owner.trim() !== ''
                && typeof exception.reason === 'string' && exception.reason.trim() !== '',
            `${group}: registered cloud page ${page} has no watcher binding; bind it in cloud-source.yaml or add an explicit {owner, reason} allowlist entry`)
        }
        const stale = Object.keys(allowlist).filter(page => !unbound.includes(page)).sort()
        assert.deepEqual(stale, [],
            `${group}: allowlisted unbound cloud pages are stale (now bound or not registered): ${stale.join(', ')}`)
    }
    assert.deepEqual(Object.keys(UNBOUND_CLOUD_PAGE_ALLOWLIST).filter(group => !groups.includes(group)), [],
        'UNBOUND_CLOUD_PAGE_ALLOWLIST must only name real manual cloud-source groups')
})

test('cpp binds both registered client session pages to their SDK headers', () => {
    const config = require('js-yaml').load(readFileSync(path.join(REPOSITORY_ROOT, 'shared-docs/cpp/cloud-source.yaml'), 'utf8'))
    const lock = require('js-yaml').load(readFileSync(path.join(REPOSITORY_ROOT, 'shared-docs/cpp/cloud-source.lock.yaml'), 'utf8'))
    const expected = {
        'Client/Session.md': { watcher: 'client-session', path: 'src/include/milvus/MilvusClientV2.h' },
        'Client/MilvusClientV2Session.md': { watcher: 'milvus-client-v2-session', path: 'src/include/milvus/MilvusClientV2Session.h' },
    }
    const source = config.sources.find(entry => entry.id === 'sdk')
    assert.ok(source, 'cpp cloud-source.yaml must declare the sdk source')
    assert.equal(source.repository, 'milvus-io/milvus-sdk-cpp')
    assert.equal(source.track, 'master')
    for (const [page, binding] of Object.entries(expected)) {
        const watcher = config.watchers.find(entry => entry.name === binding.watcher)
        assert.ok(watcher, `${binding.watcher} must exist in cpp cloud-source.yaml`)
        assert.equal(watcher.source, 'sdk')
        assert.deepEqual(watcher.paths, [binding.path])
        assert.deepEqual(watcher.cloud_pages, [page])
        assert.ok(source.paths.includes(binding.path), `${binding.path} must stay inside the sdk source scope`)
        assert.match(lock.watchers[binding.watcher]?.commit ?? '', /^[a-f0-9]{40}$/)
    }
})

test('derives the Java SDK repository and track from the real v2 java configuration', () => {
    const { status, stderr, outputs } = runConfigStep({ group: 'java' })
    assert.equal(status, 0, stderr)
    assert.equal(outputs.sdk_repository, 'milvus-io/milvus-sdk-java')
    assert.deepEqual(JSON.parse(outputs.sdk_tracks), ['master'])
    assert.equal(outputs.repository, 'https://github.com/milvus-io/web-content')
    assert.equal(outputs.track, 'master')
})

test('derives the Go monorepo repository and track from the real v2 configuration', () => {
    const { status, stderr, outputs } = runConfigStep({ group: 'go' })
    assert.equal(status, 0, stderr)
    assert.equal(outputs.sdk_repository, 'milvus-io/milvus')
    assert.deepEqual(JSON.parse(outputs.sdk_tracks), ['master'])
    assert.equal(outputs.repository, 'https://github.com/milvus-io/web-content')
    assert.equal(outputs.track, 'master')
})

test('derives the Rust SDK repository and track from the real v2 configuration', () => {
    const { status, stderr, outputs } = runConfigStep({ group: 'rust' })
    assert.equal(status, 0, stderr)
    assert.equal(outputs.sdk_repository, 'milvus-io/milvus-sdk-rust')
    assert.deepEqual(JSON.parse(outputs.sdk_tracks), ['main'])
    assert.equal(outputs.repository, 'https://github.com/milvus-io/web-content')
    assert.equal(outputs.track, 'master')
})

test('runbook shared-docs onboarding status table matches lane and cloud-source configuration', () => {
    const yaml = require('js-yaml')
    const runbook = readFileSync(path.join(REPOSITORY_ROOT, 'runbook/shared-docs-cloud-discovery.md'), 'utf8')
    const section = /## Group onboarding status\n([\s\S]*?)(?:\n## |$)/.exec(runbook)
    assert.ok(section, 'runbook must keep the group onboarding status section')
    const rows = new Map()
    for (const line of section[1].split('\n')) {
        const match = /^\| `([a-z]+)` \| (.*) \| (.*) \| (.*) \| (.*) \|$/.exec(line)
        if (match) rows.set(match[1], {layer0: match[2], layer1: match[3], layer2: match[4], notes: match[5]})
    }
    for (const group of ['node', 'cpp', 'python', 'java', 'go', 'rust', 'guides']) {
        assert.ok(rows.has(group), `runbook status table missing ${group}`)
    }

    for (const group of ['node', 'cpp', 'python', 'java', 'go', 'rust']) {
        const row = rows.get(group)
        const lane = yaml.load(readFileSync(path.join(REPOSITORY_ROOT, 'shared-docs', group, 'lane.yaml'), 'utf8'))
        const cloudSource = yaml.load(readFileSync(path.join(REPOSITORY_ROOT, 'shared-docs', group, 'cloud-source.yaml'), 'utf8'))
        const manual = yaml.load(readFileSync(path.join(REPOSITORY_ROOT, 'shared-docs', group, 'manual.yaml'), 'utf8'))
        const watchers = cloudSource.watchers ?? []
        const trueCount = watchers.filter(watcher => watcher.discovery === true).length
        const falseCount = watchers.filter(watcher => watcher.discovery === false).length
        const rowText = `${row.layer0} ${row.layer1} ${row.layer2} ${row.notes}`
        const watcherLabel = `${watchers.length} watcher${watchers.length === 1 ? '' : 's'}`
        assert.ok(rowText.includes(watcherLabel), `${group}: status table must state ${watcherLabel}`)
        if (trueCount > 0) assert.ok(rowText.includes('discovery: true'), `${group}: status table must mention discovery: true`)
        if (falseCount > 0) assert.ok(rowText.includes('discovery: false'), `${group}: status table must mention discovery: false`)
        assert.equal(row.layer1.startsWith(Object.keys(manual.transforms ?? {}).length > 0 ? 'yes' : 'none'), true,
            `${group}: layer-1 status does not match manual.yaml transforms`)
        assert.equal(row.layer2.startsWith('yes'), true, `${group}: layer-2 status must report cloud-source coverage`)
        for (const marker of lane.capabilities?.markers ?? []) {
            assert.equal(new RegExp(marker.pattern, 'i').test('@zillizCloudOnly'), true, `${group}: marker pattern must cover @zillizCloudOnly`)
            assert.equal(new RegExp(marker.pattern, 'i').test('Zilliz Cloud-only'), true, `${group}: marker pattern must cover Zilliz Cloud-only`)
        }
        const contribution = lane.capabilities?.upstream_contribution
        assert.equal(contribution?.content, 'disabled', `${group}: cloud-only content must stay disabled`)
        assert.equal(contribution?.markers?.mode, 'propose-pr', `${group}: marker mode`)
        assert.equal(contribution?.markers?.marker_only, true, `${group}: marker-only delivery`)
        assert.equal(contribution?.markers?.approval, 'required', `${group}: human approval required`)
        assert.equal(contribution?.markers?.draft_pr, true, `${group}: draft PR only`)
    }

    const java = rows.get('java')
    assert.ok(java.layer0.includes('@zillizCloudOnly'), 'java status must document @zillizCloudOnly source surfaces')
    const cpp = rows.get('cpp')
    const cppPages = new Set((yaml.load(readFileSync(path.join(REPOSITORY_ROOT, 'shared-docs/cpp/cloud-source.yaml'), 'utf8')).watchers ?? [])
        .flatMap(watcher => watcher.cloud_pages ?? []))
    for (const page of ['Client/Session.md', 'Client/MilvusClientV2Session.md']) {
        assert.ok(cppPages.has(page), `cpp must keep the D7 watcher page ${page}`)
        assert.ok(cpp.notes.includes(page), `cpp status notes must document the D7 watcher page ${page}`)
    }
})
