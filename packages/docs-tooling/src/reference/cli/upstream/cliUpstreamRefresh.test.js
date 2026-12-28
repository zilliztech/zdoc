'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {loadCliUpstreamLock, readSkeletonFile} = require('./cliUpstream')
const {
    cliVersionOf,
    provenanceForCommit,
    renderRefreshReportMarkdown,
    resolveVersionBumpCommit,
    runRefresh,
} = require('./cliUpstreamRefresh')
const {fetchStub, jsonResponse, recordingFetch} = require('../../common/upstream/testing')

const PIN = '47bf1fe181930de0a160636dc1c98c63e31e5216'
const BUMP = 'aaaa1111bbbb2222cccc3333dddd4444eeee5555'
const LATER = 'ffff6666aaaa7777bbbb8888cccc9999dddd0000'
const PREVIOUS = '1111222233334444555566667777888899990000'

const pathOf = url => new URL(url).pathname

function file(text) {
    return jsonResponse({encoding: 'base64', content: Buffer.from(text, 'utf8').toString('base64')})
}

function pyproject(version) {
    return `[project]\nname = "zilliz-cli"\nversion = "${version}"\n`
}

const BASE_SOURCE = {
    id: 'zilliz-cli',
    repository: 'zilliztech/zilliz-cloud',
    artifact: {kind: 'source-tree', paths: ['vdc/zilliz-cli']},
    release: {version: '2.0.5', tag: 'zilliz-v2.0.5', tagRepository: 'zilliztech/zilliz-cli'},
    pin: {commit: PIN},
    trackedRef: 'vdc/zilliz-cli',
    lastVerifiedAt: '2026-12-04T10:15:06Z',
    provenance: {kind: 'version-bump-commit', ref: 'zilliztech/zilliz-cloud#11550'},
}

const TAGS = [
    {name: 'zilliz-v2.0.6', commit: {sha: 'b'.repeat(40)}},
    {name: 'zilliz-v2.0.5', commit: {sha: 'a'.repeat(40)}},
]

const COMMITS = [
    {sha: LATER, commit: {message: 'chore(zilliz-cli): sdist allowlist (#12001)'}},
    {sha: BUMP, commit: {message: 'fix(zilliz-cli): release 2.0.6 (#12000)'}},
    {sha: PREVIOUS, commit: {message: 'chore(zilliz-cli): docs touch (#11999)'}},
    {sha: PIN, commit: {message: 'fix(zilliz-cli): release 2.0.5 (#11550)'}},
]

// Every commit that touches pyproject.toml after the pin; PREVIOUS keeps the
// old version (a touch that is not a bump), LATER carries the new version but
// is newer than the bump. Only BUMP is the version-bump commit.
function fakeFetch({tags = TAGS, commits = COMMITS, versions = {}, pulls = {}} = {}) {
    return fetchStub([
        [url => pathOf(url).includes('/tags'), () => jsonResponse(tags)],
        // The pulls of one commit; a commit without a fixture answer gets the
        // 403 GitHub answers for a commit that has none on a private fork.
        [url => pathOf(url).includes('/commits') && pathOf(url).endsWith('/pulls'), url => {
            const value = pulls[pathOf(url).split('/').at(-2)]
            return Array.isArray(value) ? jsonResponse(value) : jsonResponse({message: 'Resource not accessible'}, {status: 403})
        }],
        // A single commit, as against the history listing, answers with its own sha.
        [url => pathOf(url).includes('/commits') && !pathOf(url).endsWith('/commits'), url => jsonResponse({sha: pathOf(url).split('/').at(-1)})],
        [url => pathOf(url).includes('/commits'), () => jsonResponse(commits)],
        [url => pathOf(url).includes('/contents/'), url => {
            const version = versions[new URL(url).searchParams.get('ref')]
            return version ? file(pyproject(version)) : jsonResponse({message: 'Not Found'}, {status: 404})
        }],
    ])
}

function versionsFixture(overrides = {}) {
    return {[PREVIOUS]: '2.0.5', [BUMP]: '2.0.6', [LATER]: '2.0.6', [PIN]: '2.0.5', ...overrides}
}

function makeLockDir(source = BASE_SOURCE) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-refresh-'))
    const lockPath = path.join(root, 'cli-upstream-lock.json')
    fs.writeFileSync(lockPath, `${JSON.stringify({schemaVersion: '1.0', sources: [source]}, null, 2)}\n`)
    return {root, lockPath, skeletonPath: path.join(root, 'cli-upstream-skeleton.json'), outDir: path.join(root, 'out')}
}

function skeletonFor(source, subcommands = []) {
    return {
        schemaVersion: '1.0',
        source: {
            repository: source.repository,
            commit: source.pin.commit,
            paths: source.artifact.paths,
            release: source.release.version,
        },
        cli: {
            name: 'zilliz',
            entrypoint: 'zilliz_cli.cli:main',
            commands: [{name: 'zilliz', path: ['zilliz'], hidden: false, help: null, params: [], subcommands}],
        },
    }
}

function commandNode(name, parentPath) {
    return {name, path: [...parentPath, name], hidden: false, help: null, params: [], subcommands: []}
}

test('version parsing reads the pyproject declaration and fails closed without one', () => {
    assert.equal(cliVersionOf(pyproject('2.0.6'), 'x'), '2.0.6')
    assert.throws(() => cliVersionOf('[project]\nname = "x"\n', 'x'), /CLI_UPSTREAM_VERSION_MISSING/)
})

test('the bump commit is the oldest post-pin commit that declares the target version', async () => {
    const bump = await resolveVersionBumpCommit(fakeFetch({versions: versionsFixture()}), {
        source: BASE_SOURCE,
        version: '2.0.6',
        token: 't',
    })
    assert.equal(bump.commit, BUMP)
})

test('a pin that is not in the scanned history fails closed instead of guessing', async () => {
    await assert.rejects(
        resolveVersionBumpCommit(fakeFetch({commits: COMMITS.slice(0, 2), versions: versionsFixture()}), {
            source: BASE_SOURCE,
            version: '2.0.6',
            token: 't',
        }),
        /CLI_UPSTREAM_PIN_NOT_IN_HISTORY/,
    )
})

test('a target the history already passed is rejected, not silently mapped', async () => {
    await assert.rejects(
        resolveVersionBumpCommit(fakeFetch({versions: versionsFixture({[PREVIOUS]: '2.0.7'})}), {
            source: BASE_SOURCE,
            version: '2.0.6',
            token: 't',
        }),
        /CLI_UPSTREAM_RELEASE_NOT_REACHED/,
    )
})

test('a target with no version-bump commit fails closed', async () => {
    await assert.rejects(
        resolveVersionBumpCommit(fakeFetch({versions: versionsFixture({[BUMP]: '2.0.5', [LATER]: '2.0.5'})}), {
            source: BASE_SOURCE,
            version: '2.0.6',
            token: 't',
        }),
        /CLI_UPSTREAM_RELEASE_COMMIT_NOT_FOUND/,
    )
})

test('provenance prefers the associated PR and falls back to the squash subject', async () => {
    const withPulls = await provenanceForCommit(fakeFetch({pulls: {[BUMP]: [{number: 12000}]}}), {
        repository: BASE_SOURCE.repository,
        commit: BUMP,
        message: 'fix(cli): release 2.0.6 (#99999)',
        token: 't',
    })
    assert.deepEqual(withPulls, {kind: 'version-bump-commit', ref: 'zilliztech/zilliz-cloud#12000'})

    const fromSubject = await provenanceForCommit(fakeFetch({}), {
        repository: BASE_SOURCE.repository,
        commit: BUMP,
        message: 'fix(cli): release 2.0.6 (#12000)',
        token: 't',
    })
    assert.deepEqual(fromSubject, {kind: 'version-bump-commit', ref: 'zilliztech/zilliz-cloud#12000'})

    const missing = await provenanceForCommit(fakeFetch({}), {repository: BASE_SOURCE.repository, commit: BUMP, message: 'no key', token: 't'})
    assert.deepEqual(missing, {kind: 'version-bump-commit'})
})

test('a current pin is a no-op that needs no private token and no extraction', async () => {
    const {lockPath, skeletonPath, outDir} = makeLockDir()
    let extracted = 0
    const report = await runRefresh({
        lockPath,
        skeletonPath,
        fragments: [],
        fetchImpl: fakeFetch({tags: [{name: 'zilliz-v2.0.5', commit: {sha: 'a'.repeat(40)}}]}),
        tokens: {},
        extract: () => {
            extracted += 1
        },
        outDir,
    })
    assert.equal(report.status, 'current')
    assert.equal(extracted, 0)
    assert.equal(report.gap, null)
    assert.match(fs.readFileSync(path.join(outDir, 'refresh-plan.md'), 'utf8'), /Nothing to refresh/)
})

test('an older explicit release is rejected as a downgrade', async () => {
    const {lockPath, skeletonPath} = makeLockDir()
    await assert.rejects(
        runRefresh({
            lockPath,
            skeletonPath,
            fragments: [],
            fetchImpl: fakeFetch({}),
            tokens: {},
            targetVersion: '2.0.4',
        }),
        /CLI_UPSTREAM_RELEASE_TAG_NOT_FOUND/,
    )
    await assert.rejects(
        runRefresh({
            lockPath,
            skeletonPath,
            fragments: [],
            fetchImpl: fakeFetch({tags: [...TAGS, {name: 'zilliz-v2.0.4', commit: {sha: 'c'.repeat(40)}}]}),
            tokens: {},
            targetVersion: '2.0.4',
        }),
        /CLI_UPSTREAM_RELEASE_DOWNGRADE/,
    )
})

test('a refresh without a private token fails closed before any extraction', async () => {
    const {lockPath, skeletonPath} = makeLockDir()
    await assert.rejects(
        runRefresh({lockPath, skeletonPath, fragments: [], fetchImpl: fakeFetch({}), tokens: {}}),
        /CLI_UPSTREAM_REFRESH_TOKEN_MISSING/,
    )
})

test('a dry run reports the available bump without writing the lock or skeleton', async () => {
    const {lockPath, skeletonPath, outDir} = makeLockDir()
    const before = fs.readFileSync(lockPath, 'utf8')
    const seen = []
    const report = await runRefresh({
        lockPath,
        skeletonPath,
        fragments: [],
        fetchImpl: fakeFetch({versions: versionsFixture(), pulls: {[BUMP]: [{number: 12000}]}}),
        tokens: {private: 't'},
        extract: ({source}) => {
            seen.push(source)
            return skeletonFor(source, [commandNode('demo', ['zilliz'])])
        },
        outDir,
    })
    assert.equal(report.status, 'refresh-available')
    assert.equal(seen.length, 1)
    assert.equal(seen[0].pin.commit, BUMP)
    assert.equal(seen[0].release.version, '2.0.6')
    assert.equal(report.to.provenance.ref, 'zilliztech/zilliz-cloud#12000')
    assert.equal(fs.readFileSync(lockPath, 'utf8'), before)
    assert.equal(fs.existsSync(skeletonPath), false)
    assert.equal(report.gap.summary.newVisibleCommands, 1)
})

test('apply writes the lock and skeleton together and the written pair re-validates', async () => {
    const {lockPath, skeletonPath, outDir} = makeLockDir()
    const report = await runRefresh({
        lockPath,
        skeletonPath,
        fragments: [],
        fetchImpl: fakeFetch({versions: versionsFixture(), pulls: {[BUMP]: [{number: 12000}]}}),
        tokens: {private: 't'},
        extract: ({source}) => skeletonFor(source, [commandNode('demo', ['zilliz'])]),
        apply: true,
        now: () => '2026-12-05T01:02:03Z',
        outDir,
    })
    assert.equal(report.status, 'applied')
    assert.equal(report.applied.commit, BUMP)

    const {source} = loadCliUpstreamLock(lockPath)
    assert.equal(source.release.version, '2.0.6')
    assert.equal(source.release.tag, 'zilliz-v2.0.6')
    assert.equal(source.pin.commit, BUMP)
    assert.equal(source.lastVerifiedAt, '2026-12-05T01:02:03Z')
    assert.deepEqual(source.provenance, {kind: 'version-bump-commit', ref: 'zilliztech/zilliz-cloud#12000'})

    const skeleton = readSkeletonFile(skeletonPath, {source})
    assert.equal(skeleton.source.commit, BUMP)
    assert.equal(skeleton.source.release, '2.0.6')
})

test('apply with a real meta tree reconciles fragments and writes the lock last', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-refresh-meta-'))
    const metaRoot = path.join(root, 'meta')
    const lockPath = path.join(metaRoot, 'upstream', 'cli-upstream-lock.json')
    const skeletonPath = path.join(metaRoot, 'upstream', 'cli-upstream-skeleton.json')
    const fragmentsRoot = path.join(metaRoot, 'commands')
    fs.mkdirSync(path.join(metaRoot, 'upstream'), {recursive: true})
    fs.mkdirSync(fragmentsRoot, {recursive: true})
    fs.writeFileSync(lockPath, `${JSON.stringify({schemaVersion: '1.0', sources: [BASE_SOURCE]}, null, 2)}\n`)
    fs.writeFileSync(path.join(metaRoot, 'categories.json'), `${JSON.stringify({
        schemaVersion: '1.0',
        landing: {documentId: 'cli/cli/Overview', labels: {en: 'Overview', 'zh-CN': '概述'}},
        categories: [{label: 'Cloud Management', dir: 'CloudManagement', groups: [{label: 'Cluster', dir: 'CloudManagement-Cluster'}]}],
    }, null, 2)}\n`)
    fs.writeFileSync(path.join(fragmentsRoot, 'CloudManagement-Cluster.json'), `${JSON.stringify({
        schemaVersion: '1.0',
        category: 'CloudManagement',
        group: 'Cluster',
        commands: [{
            command: 'zilliz cluster list',
            h1: 'list',
            dir: 'CloudManagement/CloudManagement-Cluster',
            baseName: 'Cluster-list',
            slug: '/cli/cli/Cluster-list',
            sidebarLabel: 'list',
            title: 'list | Cloud',
            order: 1,
            lifecycle: {addedSince: 'v2.0.x', lastModified: false, deprecatedSince: false, beta: false},
            summary: 'Lists clusters.',
            synopsis: 'zilliz cluster list',
            examples: 'zilliz cluster list',
            'x-i18n': {
                'zh-CN': {summary: '列出集群。'},
                'ja-JP': {summary: 'クラスターを一覧します。'},
            },
        }],
    }, null, 2)}\n`)
    const report = await runRefresh({
        lockPath,
        skeletonPath,
        fragmentsRoot,
        fetchImpl: fakeFetch({versions: versionsFixture(), pulls: {[BUMP]: [{number: 12000}]}}),
        tokens: {private: 't'},
        extract: ({source}) => skeletonFor(source, [{
            name: 'cluster',
            path: ['zilliz', 'cluster'],
            hidden: false,
            help: null,
            params: [],
            subcommands: [commandNode('list', ['zilliz', 'cluster'])],
        }]),
        apply: true,
        now: () => '2026-12-05T01:02:03Z',
        outDir: path.join(root, 'out'),
    })
    assert.equal(report.status, 'applied')
    assert.equal(report.applied.fragments, true)
    assert.equal(report.narrative.preservedCommands, 1)
    const group = JSON.parse(fs.readFileSync(path.join(fragmentsRoot, 'CloudManagement-Cluster.json'), 'utf8'))
    assert.equal(group.commands[0].summary, 'Lists clusters.')
    const lockStat = fs.statSync(lockPath)
    const fragmentStat = fs.statSync(path.join(fragmentsRoot, 'CloudManagement-Cluster.json'))
    assert.ok(lockStat.mtimeMs >= fragmentStat.mtimeMs)
    fs.rmSync(root, {recursive: true, force: true})
})

test('the default timestamp is whole-second ISO so the lock contract accepts it', async () => {
    const {lockPath, skeletonPath} = makeLockDir()
    await runRefresh({
        lockPath,
        skeletonPath,
        fragments: [],
        fetchImpl: fakeFetch({versions: versionsFixture()}),
        tokens: {private: 't'},
        extract: ({source}) => skeletonFor(source),
        apply: true,
    })
    const {source} = loadCliUpstreamLock(lockPath)
    assert.match(source.lastVerifiedAt, /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$/)
})

test('a failed extraction leaves the committed lock untouched even with apply', async () => {
    const {lockPath, skeletonPath} = makeLockDir()
    const before = fs.readFileSync(lockPath, 'utf8')
    await assert.rejects(
        runRefresh({
            lockPath,
            skeletonPath,
            fragments: [],
            fetchImpl: fakeFetch({versions: versionsFixture()}),
            tokens: {private: 't'},
            extract: () => {
                throw new Error('CLI_UPSTREAM_EXTRACT_FAILED: click tree changed')
            },
            apply: true,
        }),
        /CLI_UPSTREAM_EXTRACT_FAILED/,
    )
    assert.equal(fs.readFileSync(lockPath, 'utf8'), before)
    assert.equal(fs.existsSync(skeletonPath), false)
})

test('the report markdown carries the counts and the review checklist', async () => {
    const {lockPath, skeletonPath} = makeLockDir()
    const report = await runRefresh({
        lockPath,
        skeletonPath,
        fragments: [],
        fetchImpl: fakeFetch({versions: versionsFixture(), pulls: {[BUMP]: [{number: 12000}]}}),
        tokens: {private: 't'},
        extract: ({source}) => skeletonFor(source, [commandNode('demo', ['zilliz'])]),
        apply: true,
        now: () => '2026-12-05T01:02:03Z',
    })
    const markdown = renderRefreshReportMarkdown(report)
    assert.match(markdown, /status: \*\*applied\*\*/)
    assert.match(markdown, /2\.0\.5 .*->|pinned release: 2\.0\.5/)
    assert.match(markdown, /target release: 2\.0\.6/)
    assert.match(markdown, /zilliztech\/zilliz-cloud#12000/)
    assert.match(markdown, /new upstream commands: 1 visible/)
    assert.match(markdown, /Review checklist/)
    assert.match(markdown, /## How to adjudicate/)
    // The candidate seeds no commands here, so the how-to announces the empty
    // lane instead of teaching commands that would have no target.
    assert.match(markdown, /No adjudicable items in this candidate/)
    assert.doesNotMatch(markdown, /\/adjudicate accept all/)
})

// Characterisation of the GitHub access itself (2026-12-06), ahead of sharing
// the plumbing with the REST lanes: the CLI lane sends Accept and the bearer
// token only (no X-GitHub-Api-Version) and fails under its own error code.
const COMMITS_URL = 'https://api.github.com/repos/zilliztech/zilliz-cloud/commits?path=vdc%2Fzilliz-cli%2Fpyproject.toml&per_page=100'
const PYPROJECT_URL = sha => `https://api.github.com/repos/zilliztech/zilliz-cloud/contents/vdc/zilliz-cli/pyproject.toml?ref=${sha}`

test('the GitHub reads send Accept and bearer only, and a page that is not a list or not ok fails under the lane code', async () => {
    const requests = []
    await resolveVersionBumpCommit(
        recordingFetch(fakeFetch({versions: versionsFixture()}), requests),
        {source: BASE_SOURCE, version: '2.0.6', token: 'secret'},
    )
    // One page without a Link header ends the walk; the next reads are the pyproject at each post-pin commit, oldest first.
    assert.deepEqual(requests.map(request => request.url), [COMMITS_URL, PYPROJECT_URL(PREVIOUS), PYPROJECT_URL(BUMP)])
    for (const request of requests) {
        assert.deepEqual(request.headers, {Accept: 'application/vnd.github+json', Authorization: 'Bearer secret'})
    }

    const options = {source: BASE_SOURCE, version: '2.0.6', token: 'secret'}
    await assert.rejects(
        resolveVersionBumpCommit(fakeFetch({commits: {message: 'not a list'}}), options),
        {message: `CLI_UPSTREAM_GITHUB_API_FAILED: ${COMMITS_URL} is not a list`},
    )
    await assert.rejects(
        resolveVersionBumpCommit(async () => jsonResponse({message: 'rate limited'}, {status: 403}), options),
        {message: `CLI_UPSTREAM_GITHUB_API_FAILED: ${COMMITS_URL} -> 403`},
    )
})

test('refresh report lists pending zh-CN keys, apply translates them, and missing provider fails closed', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-refresh-translate-'))
    const metaRoot = path.join(root, 'meta')
    const lockPath = path.join(metaRoot, 'upstream', 'cli-upstream-lock.json')
    const skeletonPath = path.join(metaRoot, 'upstream', 'cli-upstream-skeleton.json')
    const fragmentsRoot = path.join(metaRoot, 'commands')
    fs.mkdirSync(path.join(metaRoot, 'upstream'), {recursive: true})
    fs.mkdirSync(fragmentsRoot, {recursive: true})
    fs.writeFileSync(lockPath, `${JSON.stringify({schemaVersion: '1.0', sources: [BASE_SOURCE]}, null, 2)}\n`)
    fs.writeFileSync(path.join(metaRoot, 'categories.json'), `${JSON.stringify({
        schemaVersion: '1.0',
        landing: {documentId: 'cli/cli/Overview', labels: {en: 'Overview', 'zh-CN': '概述'}},
        categories: [{label: 'Cloud Management', dir: 'CloudManagement', groups: [{label: 'Cluster', dir: 'CloudManagement-Cluster'}]}],
    }, null, 2)}\n`)
    const fragmentPath = path.join(fragmentsRoot, 'CloudManagement-Cluster.json')
    fs.writeFileSync(fragmentPath, `${JSON.stringify({
        schemaVersion: '1.0',
        category: 'CloudManagement',
        group: 'Cluster',
        commands: [{
            command: 'zilliz cluster list', h1: 'list', dir: 'CloudManagement/CloudManagement-Cluster',
            baseName: 'Cluster-list', slug: '/cli/cli/Cluster-list', sidebarLabel: 'list', title: 'list | Cloud',
            order: 1, lifecycle: {addedSince: 'v2.0.x', lastModified: false, deprecatedSince: false, beta: false},
            summary: 'Lists clusters.', synopsis: 'zilliz cluster list', examples: 'zilliz cluster list',
            'x-i18n': {'zh-CN': {summary: '列出集群。'}, 'ja-JP': {summary: 'クラスターを一覧します。'}},
        }],
    }, null, 2)}\n`)
    const skeletonWithNew = source => skeletonFor(source, [
        commandNode('list', ['zilliz', 'cluster']),
        commandNode('describe', ['zilliz', 'cluster']),
    ])
    const opts = {
        lockPath, skeletonPath, fragmentsRoot,
        fetchImpl: fakeFetch({versions: versionsFixture(), pulls: {[BUMP]: [{number: 12000}]}}),
        tokens: {private: 't'},
        extract: ({source}) => skeletonWithNew(source),
        now: () => '2026-12-05T01:02:03Z',
    }
    try {
        const reportOut = path.join(root, 'report-out')
        const report = await runRefresh({...opts, mode: 'report', outDir: reportOut})
        assert.equal(report.status, 'refresh-available')
        assert.equal(report.narrative.translationsComplete, false)
        assert.ok(report.narrative.pendingTranslations.includes('zilliz cluster describe zh-CN summary'))
        assert.equal(fs.existsSync(path.join(reportOut, 'translation-pending.json')), true)
        assert.equal(JSON.parse(fs.readFileSync(fragmentPath, 'utf8')).commands.length, 1, 'report mode does not install')

        await assert.rejects(() => runRefresh({...opts, apply: true, translation: {env: {}}}), /TRANSLATION_INCOMPLETE/)
        assert.equal(JSON.parse(fs.readFileSync(fragmentPath, 'utf8')).commands.length, 1, 'failed apply leaves the meta tree untouched')

        const client = {
            model: 'test-model',
            async decide({user}) {
                const items = JSON.parse(user).items || []
                return JSON.stringify({translations: items.map(item => ({id: item.id, translation: `译:${item.text}`}))})
            },
        }
        const applied = await runRefresh({...opts, apply: true, outDir: path.join(root, 'apply-out'), translation: {client}})
        assert.equal(applied.status, 'applied')
        assert.equal(applied.narrative.translationsComplete, true)
        const commands = JSON.parse(fs.readFileSync(fragmentPath, 'utf8')).commands
        const seeded = commands.find(item => item.command === 'zilliz cluster describe')
        assert.equal(seeded['x-i18n']['zh-CN'].summary, '译:zilliz cluster describe command.')
        // PR-9 (H14): ja-JP is translated by the shared stage in the same run
        // — the mechanical English seed never survives a completed refresh.
        assert.equal(seeded['x-i18n']['ja-JP'].summary, '译:zilliz cluster describe command.')
        assert.equal(seeded['x-i18n']['ja-JP'].provenance, 'translated')
        // The per-key provenance sidecar is installed with the meta tree.
        const sidecar = JSON.parse(fs.readFileSync(path.join(metaRoot, 'upstream', 'i18n-provenance.json'), 'utf8'))
        assert.equal(sidecar.schemaVersion, '1.0')
        assert.ok(sidecar.locales['zh-CN']['zilliz cluster describe zh-CN summary'])
        assert.equal(sidecar.locales['zh-CN']['zilliz cluster describe zh-CN summary'].provenance, 'translated')
        assert.ok(sidecar.locales['ja-JP']['zilliz cluster describe ja-JP summary'])
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

function writeCliRefreshMeta(root) {
    const metaRoot = path.join(root, 'meta')
    const lockPath = path.join(metaRoot, 'upstream', 'cli-upstream-lock.json')
    const skeletonPath = path.join(metaRoot, 'upstream', 'cli-upstream-skeleton.json')
    const fragmentsRoot = path.join(metaRoot, 'commands')
    fs.mkdirSync(path.join(metaRoot, 'upstream'), {recursive: true})
    fs.mkdirSync(fragmentsRoot, {recursive: true})
    fs.writeFileSync(lockPath, `${JSON.stringify({schemaVersion: '1.0', sources: [BASE_SOURCE]}, null, 2)}\n`)
    fs.writeFileSync(path.join(metaRoot, 'categories.json'), `${JSON.stringify({
        schemaVersion: '1.0',
        landing: {documentId: 'cli/cli/Overview', labels: {en: 'Overview', 'zh-CN': '概述'}},
        categories: [{label: 'Cloud Management', dir: 'CloudManagement', groups: [{label: 'Cluster', dir: 'CloudManagement-Cluster'}]}],
    }, null, 2)}\n`)
    fs.writeFileSync(path.join(fragmentsRoot, 'CloudManagement-Cluster.json'), `${JSON.stringify({
        schemaVersion: '1.0',
        category: 'CloudManagement',
        group: 'Cluster',
        commands: [{
            command: 'zilliz cluster list', h1: 'list', dir: 'CloudManagement/CloudManagement-Cluster',
            baseName: 'Cluster-list', slug: '/cli/cli/Cluster-list', sidebarLabel: 'list', title: 'list | Cloud',
            order: 1, lifecycle: {addedSince: 'v2.0.x', lastModified: false, deprecatedSince: false, beta: false},
            summary: 'Lists clusters.', synopsis: 'zilliz cluster list', examples: 'zilliz cluster list',
            'x-i18n': {'zh-CN': {summary: '列出集群。'}, 'ja-JP': {summary: 'クラスターを一覧します。'}},
        }],
    }, null, 2)}\n`)
    return {metaRoot, lockPath, skeletonPath, fragmentsRoot}
}

test('agent stage off keeps refresh outputs byte-identical to a run without the agent', async () => {
    const roots = [fs.mkdtempSync(path.join(os.tmpdir(), 'cli-refresh-agent-off-a-')), fs.mkdtempSync(path.join(os.tmpdir(), 'cli-refresh-agent-off-b-'))]
    try {
        const fixtures = roots.map(root => {
            const fixture = writeCliRefreshMeta(root)
            fixture.outDir = path.join(root, 'out')
            return fixture
        })
        const opts = fixture => ({
            lockPath: fixture.lockPath,
            skeletonPath: fixture.skeletonPath,
            fragmentsRoot: fixture.fragmentsRoot,
            fetchImpl: fakeFetch({versions: versionsFixture(), pulls: {[BUMP]: [{number: 12000}]}}),
            tokens: {private: 't'},
            extract: ({source}) => skeletonFor(source, [
                commandNode('list', ['zilliz', 'cluster']),
                commandNode('describe', ['zilliz', 'cluster']),
            ]),
            apply: true,
            outDir: fixture.outDir,
            now: () => '2026-12-05T01:02:03Z',
        })
        const translationClient = {
            model: 'test-translate-model',
            async decide({user}) {
                const parsed = JSON.parse(user)
                return JSON.stringify({translations: parsed.items.map(item => ({id: item.id, translation: `译:${item.text}`}))})
            },
        }
        const baseline = await runRefresh({...opts(fixtures[0]), translation: {client: translationClient}})
        const withOffAgent = await runRefresh({
            ...opts(fixtures[1]),
            translation: {client: translationClient},
            agent: {env: {}, artifactDir: path.join(roots[1], 'agent-out')},
        })
        assert.equal(withOffAgent.narrative.agent, undefined)
        assert.equal(withOffAgent.narrative.agentDecisionStore, undefined)
        const normalize = value => JSON.parse(JSON.stringify(value).split(roots[1]).join('<root>')).toString()
        assert.equal(normalize(withOffAgent), normalize(baseline).replaceAll(roots[0], '<root>'))
        for (const file of ['refresh-plan.json', 'refresh-plan.md', 'translation-pending.json']) {
            const actual = fs.readFileSync(path.join(fixtures[1].outDir, file), 'utf8').split(roots[1]).join('<root>')
            const expected = fs.readFileSync(path.join(fixtures[0].outDir, file), 'utf8').split(roots[0]).join('<root>')
            assert.equal(actual, expected, file)
        }
        assert.equal(fs.existsSync(path.join(fixtures[1].metaRoot, 'upstream', 'decisions.jsonl')), false)
        assert.equal(fs.existsSync(path.join(roots[1], 'agent-out')), false, 'off writes no agent artifacts')
    } finally {
        for (const root of roots) fs.rmSync(root, {recursive: true, force: true})
    }
})

test('enabled CLI prose-patch agent applies in the staged tree, renders the PR section and installs decisions store', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-refresh-agent-apply-'))
    try {
        const fixture = writeCliRefreshMeta(root)
        const outDir = path.join(root, 'out')
        const agentCalls = []
        const translationCalls = []
        const report = await runRefresh({
            lockPath: fixture.lockPath,
            skeletonPath: fixture.skeletonPath,
            fragmentsRoot: fixture.fragmentsRoot,
            fetchImpl: fakeFetch({versions: versionsFixture(), pulls: {[BUMP]: [{number: 12000}]}}),
            tokens: {private: 't'},
            extract: ({source}) => skeletonFor(source, [
                commandNode('list', ['zilliz', 'cluster']),
                commandNode('describe', ['zilliz', 'cluster']),
            ]),
            apply: true,
            outDir,
            now: () => '2026-12-05T01:02:03Z',
            translation: {
                client: {
                    model: 'test-translate-model',
                    async decide({user}) {
                        translationCalls.push(user)
                        const parsed = JSON.parse(user)
                        return JSON.stringify({translations: parsed.items.map(item => ({id: item.id, translation: `译:${item.text}`}))})
                    },
                },
            },
            agent: {
                mode: 'apply',
                client: {
                    model: 'test-agent-model',
                    async decide({user}) {
                        agentCalls.push(user)
                        const parsed = JSON.parse(user)
                        return JSON.stringify({
                            decisions: parsed.items.map(item => ({id: item.id, summary: `${item.summary} Reviewed by agent.`})),
                        })
                    },
                },
            },
        })
        assert.equal(report.status, 'applied')
        assert.equal(agentCalls.length, 1)
        assert.equal(report.narrative.agent.status, 'apply')
        assert.equal(report.narrative.agent.counts.applied, 1)
        assert.equal(report.narrative.agentDecisionStore.written, 1)
        assert.ok(translationCalls.some(call => call.includes('zilliz cluster describe zh-CN summary')))
        const commands = JSON.parse(fs.readFileSync(path.join(fixture.fragmentsRoot, 'CloudManagement-Cluster.json'), 'utf8')).commands
        assert.equal(commands.find(item => item.command === 'zilliz cluster describe').summary, 'zilliz cluster describe command. Reviewed by agent.')
        assert.equal(commands.find(item => item.command === 'zilliz cluster list').summary, 'Lists clusters.', 'off-candidate commands stay untouched')
        const decisionsPath = path.join(fixture.metaRoot, 'upstream', 'decisions.jsonl')
        const records = fs.readFileSync(decisionsPath, 'utf8').trim().split('\n').map(line => JSON.parse(line))
        assert.equal(records.length, 1)
        assert.equal(records[0].lane, 'cli')
        assert.equal(records[0].outcome, 'applied')
        for (const artifact of ['agent-report.json', 'agent-candidates.json', 'agent-decisions.jsonl', 'prose-patch.proposals.json']) {
            assert.equal(fs.existsSync(path.join(outDir, artifact)), true, artifact)
        }
        const markdown = renderRefreshReportMarkdown(report)
        assert.match(markdown, /### Agent \(prose-patch\)/)
        assert.match(markdown, /status: \*\*apply\*\*/)
        assert.match(markdown, /applied: `zilliz cluster describe`/)
        assert.match(markdown, /review the prose-patch agent|re-read the prose-patch agent applied entries/)
        assert.match(markdown, /prose-patch agent applied entries/)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('enabled CLI agent degrade keeps pending items visible in the PR report', async () => {
    const report = {
        status: 'applied',
        from: {version: '2.0.5', tag: 'zilliz-v2.0.5', commit: PIN},
        to: {version: '2.0.6', tag: 'zilliz-v2.0.6', commit: BUMP, provenance: {kind: 'version-bump-commit', ref: 'zilliztech/zilliz-cloud#12000'}},
        gap: null,
        narrative: {
            preservedCommands: 1,
            seededCommands: [],
            removedCommands: [],
            seededOptions: [],
            skippedHiddenCommands: [],
            pendingTranslations: [],
            translationsComplete: true,
            agent: {
                stage: 'prose-patch',
                mode: 'proposals',
                status: 'degraded',
                reason: 'missing-provider-key',
                model: null,
                replayed: false,
                counts: {items: 2, calls: 0, accepted: 0, applied: 0, proposals: 0, rejected: 0, pending: 2},
                usage: {totalTokens: 0, costUsd: 0},
                deadline: {deadlineMs: 1800000, exhausted: false},
                replay: {used: false, source: null, lineCount: 0},
                results: {accepted: [], applied: [], proposals: [], rejected: [], pending: [
                    {id: 'zilliz cluster describe', reason: 'missing-provider-key'},
                    {id: 'zilliz cluster delete', reason: 'pending-over-cap'},
                ]},
            },
        },
    }
    const markdown = renderRefreshReportMarkdown(report)
    assert.match(markdown, /### Agent \(prose-patch\)/)
    assert.match(markdown, /missing-provider-key/)
    assert.match(markdown, /pending items/)
    assert.match(markdown, /zilliz cluster describe \(missing-provider-key\)/)
    assert.match(markdown, /zilliz cluster delete \(pending-over-cap\)/)
    assert.match(markdown, /review the prose-patch agent proposals/)
})
