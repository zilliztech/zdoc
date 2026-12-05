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
const { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const WORKFLOW = path.join(REPOSITORY_ROOT, '.github', 'workflows', 'shared-docs-cloud-pages-refresh.yml')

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