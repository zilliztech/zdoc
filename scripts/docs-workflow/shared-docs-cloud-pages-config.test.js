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
const { execFileSync, spawnSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const {
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    symlinkSync,
    writeFileSync,
} = require('node:fs')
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

/** Pure D7 binding checker: every registered `manual.yaml` cloud page needs a watcher unless
 * an explicit allowlist entry carries an owner and reason; stale allowlist entries fail too. */
function cloudPageBindingErrors({ group, registeredPages, watchers, allowlist = {} }) {
    const errors = []
    const boundPages = new Set((watchers ?? []).flatMap(watcher => watcher.cloud_pages ?? []))
    const unbound = [...registeredPages].sort().filter(page => !boundPages.has(page))
    for (const page of unbound) {
        const exception = allowlist[page]
        if (!exception || typeof exception.owner !== 'string' || exception.owner.trim() === ''
            || typeof exception.reason !== 'string' || exception.reason.trim() === '') {
            errors.push(`${group}: registered cloud page ${page} has no watcher binding; bind it in cloud-source.yaml or add an explicit {owner, reason} allowlist entry`)
        }
    }
    const stale = Object.keys(allowlist).filter(page => !unbound.includes(page)).sort()
    if (stale.length > 0) {
        errors.push(`${group}: allowlisted unbound cloud pages are stale (now bound or not registered): ${stale.join(', ')}`)
    }
    return errors
}

test('D7 cloud-page allowlist accepts explicit owner/reason exceptions and rejects missing or stale entries', () => {
    const registeredPages = ['Client/a.md', 'Client/b.md']
    const watchers = [{ name: 'w', cloud_pages: ['Client/a.md'] }]
    const missing = cloudPageBindingErrors({ group: 'demo', registeredPages, watchers })
    assert.deepEqual(missing.length, 1)
    assert.match(missing[0], /Client\/b\.md has no watcher binding/)
    const malformed = cloudPageBindingErrors({
        group: 'demo', registeredPages, watchers, allowlist: {'Client/b.md': {owner: 'docs-team', reason: '   '}},
    })
    assert.deepEqual(malformed.length, 1)
    const allowed = cloudPageBindingErrors({
        group: 'demo', registeredPages, watchers,
        allowlist: {'Client/b.md': {owner: 'docs-team', reason: 'manually maintained reference page'}},
    })
    assert.deepEqual(allowed, [])
    const stale = cloudPageBindingErrors({
        group: 'demo', registeredPages, watchers,
        allowlist: {
            'Client/b.md': {owner: 'docs-team', reason: 'manually maintained reference page'},
            'Client/a.md': {owner: 'docs-team', reason: 'now bound'},
        },
    })
    assert.deepEqual(stale.length, 1)
    assert.match(stale[0], /stale.*Client\/a\.md/)
})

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

    assert.deepEqual(groups, ['cpp', 'go', 'java', 'node', 'python', 'rust'],
        `expected the six real manual cloud-source groups in ${JSON.stringify(groups)}`)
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
        assert.deepEqual(cloudPageBindingErrors({
            group,
            registeredPages: Object.keys(manual.config.cloud_pages ?? {}),
            watchers: config.config.watchers,
            allowlist: UNBOUND_CLOUD_PAGE_ALLOWLIST[group] ?? {},
        }), [], `${group}: D7 cloud page binding contract`)

        // Lane capabilities and decision-store configuration must point at the real files.
        const { loadAllLaneConfigs } = require(path.join(root, 'packages/docs-tooling/src/reference/common/upstream/lane-config'))
        const lane = loadAllLaneConfigs()[group]
        assert.equal(lane.id, group, `${group}: lane id`)
        assert.equal(lane.kind, 'shared-docs-manual', `${group}: lane kind`)
        assert.equal(lane.translation.pipeline, 'fetch-manual', `${group}: shared-docs keeps the Fetch translation chain`)
        assert.equal(lane.decisions.store, `shared-docs/${group}/decisions.jsonl`, `${group}: canonical decision store`)
        const legacyFiles = ['ledger.json', 'cloud-proposals-adjudication.json', 'cloud-pages-adjudication.json']
            .filter(name => existsSync(path.join(directory, name)))
            .map(name => `shared-docs/${group}/${name}`)
            .sort()
        assert.deepEqual([...lane.decisions.legacy_readers].sort(), legacyFiles,
            `${group}: legacy decision readers must match the legacy files actually present`)
        assert.equal(lane.capabilities.upstream_contribution.content, 'disabled', `${group}: D2 content disabled`)
        assert.equal(lane.capabilities.upstream_contribution.markers.mode, 'propose-pr', `${group}: D2 marker mode`)
        assert.equal(lane.capabilities.upstream_contribution.markers.marker_only, true, `${group}: D2 marker-only`)
        assert.equal(lane.capabilities.upstream_contribution.markers.approval, 'required', `${group}: D2 approval required`)
        assert.equal(lane.capabilities.upstream_contribution.markers.draft_pr, true, `${group}: D2 draft PR`)
        if (existsSync(path.join(directory, 'cloud-state.yaml'))) {
            const { parseCloudStateConfig } = loadTypeScript(path.join(root, 'packages/docs-tooling/src/shared-docs/core/cloud-state.ts'))
            const state = parseCloudStateConfig(read('cloud-state.yaml'), {file: file('cloud-state.yaml')})
            assert.ok(!('errors' in state), `${group}: cloud-state.yaml must parse: ${JSON.stringify(state.errors ?? [])}`)
        }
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

const REAL_GROUPS = ['node', 'cpp', 'python', 'java', 'go', 'rust']

const GIT_ENV = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.test',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.test',
}

function git(repository, args) {
    return execFileSync('git', ['-C', repository, ...args], {env: GIT_ENV, encoding: 'utf8'}).trim()
}

function hashTree(root) {
    const files = []
    const walk = directory => {
        for (const entry of readdirSync(directory, {withFileTypes: true}).sort((left, right) => left.name.localeCompare(right.name))) {
            const current = path.join(directory, entry.name)
            if (entry.isDirectory()) walk(current)
            else if (entry.isFile()) files.push(current)
        }
    }
    walk(root)
    const digest = createHash('sha256')
    for (const file of files) {
        digest.update(path.relative(root, file))
        digest.update('\0')
        digest.update(readFileSync(file))
        digest.update('\0')
    }
    return digest.digest('hex')
}

test('the refresh configuration step derives the SDK checkout for every real group', () => {
    const expected = {
        node: {repository: 'milvus-io/milvus-sdk-node', tracks: ['main']},
        cpp: {repository: 'milvus-io/milvus-sdk-cpp', tracks: ['master']},
        python: {repository: 'milvus-io/pymilvus', tracks: ['master']},
        java: {repository: 'milvus-io/milvus-sdk-java', tracks: ['master']},
        go: {repository: 'milvus-io/milvus', tracks: ['master']},
        rust: {repository: 'milvus-io/milvus-sdk-rust', tracks: ['main']},
    }
    for (const [group, binding] of Object.entries(expected)) {
        const {status, stderr, outputs} = runConfigStep({group})
        assert.equal(status, 0, `${group}: ${stderr}`)
        assert.equal(outputs.sdk_repository, binding.repository, `${group}: sdk repository`)
        assert.deepEqual(JSON.parse(outputs.sdk_tracks), binding.tracks, `${group}: sdk tracks`)
        assert.equal(outputs.repository, 'https://github.com/milvus-io/web-content', `${group}: docs repository`)
        assert.equal(outputs.track, 'master', `${group}: docs track`)
    }
})

test('all six real groups run cloud discovery read-only against a fixture upstream', () => {
    const yaml = require('js-yaml')
    const root = mkdtempSync(path.join(os.tmpdir(), 'shared-docs-real-discover-'))
    try {
        for (const group of REAL_GROUPS) {
            const workspace = path.join(root, group)
            const groupDir = path.join(workspace, 'shared-docs', group)
            mkdirSync(path.dirname(groupDir), {recursive: true})
            cpSync(path.join(REPOSITORY_ROOT, 'shared-docs', group), groupDir, {recursive: true})
            const manual = yaml.load(readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8'))
            const upstream = path.join(workspace, 'upstream')
            mkdirSync(upstream, {recursive: true})
            git(upstream, ['init', '--quiet', '--initial-branch=master'])
            const page = path.join(upstream, manual.source.dir, 'Overview.md')
            mkdirSync(path.dirname(page), {recursive: true})
            writeFileSync(page, '# Overview\n\nThis SDK page documents a Zilliz Cloud only capability.\n')
            git(upstream, ['add', '.'])
            git(upstream, ['commit', '--quiet', '-m', 'fixture upstream'])
            const commit = git(upstream, ['rev-parse', 'HEAD'])
            writeFileSync(path.join(groupDir, 'lock.yaml'), `schema_version: 1\ncurrent: ${commit}\nnext: ${commit}\n`)
            const before = hashTree(groupDir)
            const out = path.join(workspace, 'discovery')
            // Run the real CLI in a child so its captured stderr does not pollute the test log
            // when the synthetic upstream omits metadata-named pages.
            const run = spawnSync(process.execPath, [
                path.join(REPOSITORY_ROOT, 'scripts', 'docs-tooling.js'),
                'shared-docs', 'cloud-discover',
                '--shared-docs', groupDir,
                '--repo', upstream,
                '--out', out,
                '--emit-config',
            ], {cwd: REPOSITORY_ROOT, encoding: 'utf8', timeout: 120_000})
            assert.equal(run.status, 0, `${group}: ${run.stderr}\n${run.stdout}`)
            assert.match(run.stdout, new RegExp(`shared-docs-cloud-discovery: ${group}`))
            const report = JSON.parse(readFileSync(path.join(out, 'cloud-discovery.json'), 'utf8'))
            assert.equal(report.group, group)
            assert.equal(report.read_only, true)
            assert.equal(report.config_present, true)
            assert.equal(report.source, null)
            assert.equal(report.proposal, null, `${group}: an already-configured group is never rewritten`)
            assert.equal(report.pages.truncated, false)
            assert.equal(report.surfaces.truncated, false)
            assert.equal(hashTree(groupDir), before, `${group}: discovery must not mutate the group`)
        }
    } finally {
        rmSync(root, {recursive: true, force: true})
    }
})

test('all six real groups load complete manual build inputs with registered content and lane gates', async() => {
    const {readManualSharedDocs} = loadTypeScript(path.join(REPOSITORY_ROOT, 'packages/docs-tooling/src/shared-docs/commands/build.ts'))
    const {loadAllLaneConfigs} = require(path.join(REPOSITORY_ROOT, 'packages/docs-tooling/src/reference/common/upstream/lane-config'))
    const configs = loadAllLaneConfigs()
    for (const group of REAL_GROUPS) {
        const groupDir = path.join(REPOSITORY_ROOT, 'shared-docs', group)
        const shared = await readManualSharedDocs(groupDir, REPOSITORY_ROOT, {requireRegisteredContent: true})
        assert.ok(!('errors' in shared), `${group}: build inputs: ${JSON.stringify(shared.errors ?? [])}`)
        assert.equal(shared.manualConfig.publish.manual, group)
        const cloudPages = shared.manualConfig.cloud_pages ?? {}
        assert.equal(shared.cloudFiles.size, Object.keys(cloudPages).length, `${group}: every cloud page reads its content file`)
        const transformFiles = new Set()
        for (const rules of Object.values(shared.manualConfig.transforms ?? {})) {
            for (const rule of rules ?? []) if (typeof rule?.content?.file === 'string') transformFiles.add(rule.content.file)
        }
        assert.equal(shared.transformContentFiles.size, transformFiles.size, `${group}: every transform fragment resolves`)
        const lane = configs[group]
        const buildGate = lane.staging.gates.find(gate => gate.id === 'build')
        assert.ok(buildGate && typeof buildGate.command === 'string', `${group}: build gate`)
        assert.match(buildGate.command, new RegExp(`--shared-docs shared-docs/${group}\\b`))
        assert.match(buildGate.command, /--repo "\$UPSTREAM" --dev \. --out "\$OUT"/)
        assert.ok(lane.staging.install_order.includes('content') && lane.staging.install_order.at(-1) === 'lock',
            `${group}: content before lock, lock last`)
    }
})

test('all six real groups run cloud-pages staging in report mode with zero writes', async() => {
    const yaml = require('js-yaml')
    const {stageCloudPages} = require('./shared-docs-cloud-pages-stage')
    const root = mkdtempSync(path.join(os.tmpdir(), 'shared-docs-real-report-'))
    try {
        for (const group of REAL_GROUPS) {
            const workspace = path.join(root, group)
            const groupDir = path.join(workspace, 'shared-docs', group)
            mkdirSync(path.dirname(groupDir), {recursive: true})
            cpSync(path.join(REPOSITORY_ROOT, 'shared-docs', group), groupDir, {recursive: true})
            const manual = yaml.load(readFileSync(path.join(groupDir, 'manual.yaml'), 'utf8'))
            const lock = yaml.load(readFileSync(path.join(groupDir, 'cloud-source.lock.yaml'), 'utf8'))
            const watcherNames = Object.keys(lock.watchers).sort()
            const page = Object.keys(manual.cloud_pages)[0]
            const contentFile = manual.cloud_pages[page].file
            const proposalsPath = path.join(workspace, 'cloud-pages-proposals.json')
            const reportPath = path.join(workspace, 'cloud-pages-propose-report.json')
            mkdirSync(workspace, {recursive: true})
            writeFileSync(proposalsPath, `${JSON.stringify({
                schema_version: 1,
                group,
                mode: 'cloud-pages',
                base_pin: lock.watchers[watcherNames[0]].commit,
                head_pin: lock.watchers[watcherNames[0]].commit,
                items: [{
                    id: `cp-contract-${group}`,
                    kind: 'update_cloud_page',
                    page,
                    target_file: contentFile,
                    confidence: 'high',
                    validation: {passed: true, errors: []},
                    proposed_content: '# Contract page\n\nReport-mode bytes never land.\n',
                    summary: 'Configuration contract report-mode fixture.',
                    channel: 'both',
                }],
            }, null, 2)}\n`)
            writeFileSync(reportPath, `${JSON.stringify({
                schema_version: 1,
                kind: 'shared-docs-cloud-pages-propose',
                group,
                heads: watcherNames.map(name => ({
                    name,
                    head: lock.watchers[name].commit,
                    from: lock.watchers[name].pending?.from ?? lock.watchers[name].commit,
                })),
                pages: [],
                units: [],
            }, null, 2)}\n`)
            const before = hashTree(groupDir)
            const staged = await stageCloudPages({
                proposalsPath,
                reportPath,
                sharedDocsPath: groupDir,
                outDir: path.join(workspace, 'staging'),
                mode: 'report',
            })
            assert.equal(staged.report.mode, 'report', `${group}: mode`)
            assert.equal(staged.report.stage, false, `${group}: report is not a stage`)
            assert.equal(staged.report.counts.items, 1, `${group}: item count`)
            assert.equal(staged.report.counts.staged, 1, `${group}: classified as stageable`)
            assert.deepEqual(staged.report.written, [], `${group}: report writes nothing`)
            assert.equal(staged.report.lock.advanced, false, `${group}: report leaves the lock`)
            assert.equal(hashTree(groupDir), before, `${group}: report mode must not mutate the group`)
            assert.equal(existsSync(staged.jsonPath), true)
            assert.equal(existsSync(staged.markdownPath), true)
            assert.equal(existsSync(path.join(workspace, 'staging', 'adjudication-template.md')), false)
        }
    } finally {
        rmSync(root, {recursive: true, force: true})
    }
})

// Migration records refer to an input file. New adjudications identify the
// GitHub comment that supplied the decision, including its original ID.
function assertDecisionEvidence(record, legacyFiles) {
    const meta = record.details?.legacy
    assert.strictEqual(record.evidence?.length, 1, 'a decision needs one source reference')
    const [evidence] = record.evidence
    if (evidence.source === 'adjudication-comment') {
        assert.strictEqual(meta?.format, 'shared-docs-adjudication')
        assert.strictEqual(meta.path, undefined)
        assert.match(meta.comment_id, /^[1-9][0-9]*$/, 'expected a positive GitHub comment ID')
        assert.strictEqual(evidence.ref, `comment:${meta.comment_id}`)
        return
    }
    assert.ok(legacyFiles.has(meta?.path), 'expected a registered legacy file for this group')
    const format = meta.path.endsWith('/ledger.json') ? 'shared-docs-ledger' : 'shared-docs-adjudication'
    assert.strictEqual(meta.format, format)
    assert.strictEqual(evidence.source, `legacy:${format}`)
    assert.strictEqual(evidence.ref, meta.path)
}

test('decision evidence binds adjudication comments to the recorded ID and legacy decisions to their own files', () => {
    const files = new Set(['shared-docs/node/ledger.json'])
    const comment = {source: 'adjudication-comment', ref: 'comment:42'}
    const details = {format: 'shared-docs-adjudication', comment_id: '42'}
    const ledger = {source: 'legacy:shared-docs-ledger', ref: 'shared-docs/node/ledger.json'}
    const legacy = {format: 'shared-docs-ledger', path: ledger.ref}
    const check = (meta, evidence) => assertDecisionEvidence({details: {legacy: meta}, evidence: [evidence]}, files)
    check(details, comment)
    check(legacy, ledger)
    for (const [meta, evidence] of [
        [details, {...comment, source: 'unknown'}],
        [details, {...comment, ref: 'comment:43'}],
        [{...details, comment_id: '0'}, {...comment, ref: 'comment:0'}],
        [{...details, comment_id: 'abc'}, {...comment, ref: 'comment:abc'}],
        [{...details, path: ledger.ref}, comment],
        [legacy, {...ledger, ref: 'shared-docs/python/ledger.json'}],
        [{...legacy, path: 'shared-docs/node/../ledger.json'}, {...ledger, ref: 'shared-docs/node/../ledger.json'}],
    ]) assert.throws(() => check(meta, evidence), {code: 'ERR_ASSERTION'})
})

test('real shared-docs groups have deterministic migrated decision stores that dual-read cleanly', () => {
    const {planDecisionMigration} = require(path.join(REPOSITORY_ROOT, 'packages/docs-tooling/src/reference/common/upstream/decision-store'))
    const {readSharedDocsDecisions} = require(path.join(REPOSITORY_ROOT, 'scripts/lib/shared-docs-decisions'))
    const legacyNames = ['ledger.json', 'cloud-proposals-adjudication.json', 'cloud-pages-adjudication.json']
    for (const group of REAL_GROUPS) {
        const groupDir = path.join(REPOSITORY_ROOT, 'shared-docs', group)
        const legacyFiles = legacyNames
            .map(name => path.join(groupDir, name))
            .filter(file => existsSync(file))
        const registered = new Set(legacyFiles.map(file => `shared-docs/${group}/${path.basename(file)}`))
        const storePath = path.join(groupDir, 'decisions.jsonl')
        const plan = planDecisionMigration({
            lane: `shared-docs/${group}`,
            scope: group,
            group,
            storePath,
            legacyFiles,
        })
        if (legacyFiles.length > 0) {
            assert.equal(existsSync(storePath), true, `${group}: migrated decisions.jsonl is committed`)
            assert.equal(readFileSync(storePath, 'utf8'), plan.text,
                `${group}: decisions.jsonl must equal the deterministic migration plan (rerun the migrate-decisions CLI to regenerate)`)
            assert.equal(plan.changed, false, `${group}: committed store needs no pending migration`)
        } else {
            assert.equal(existsSync(storePath), false, `${group}: groups without legacy decisions keep no empty store`)
        }
        const view = readSharedDocsDecisions({groupDir, group})
        assert.equal(view.records.length, plan.total, `${group}: dual-read sees every decision once`)
        const relativeGroupDir = path.relative(REPOSITORY_ROOT, groupDir)
        const relativeView = readSharedDocsDecisions({groupDir: relativeGroupDir, group})
        assert.deepEqual(relativeView.records, view.records, `${group}: absolute and relative group paths dual-read identically`)
        assert.equal(relativeView.records.some(record => record.lane !== `shared-docs/${group}`), false,
            `${group}: decisions stay scoped to the group lane`)
        for (const record of view.records) {
            assert.doesNotMatch(JSON.stringify(record), /\/Users\/|\\Users\\|\/private\/var\//,
                `${group}: migrated decision details must not embed an absolute checkout path`)
            assertDecisionEvidence(record, registered)
        }
    }
})
