'use strict'

// Contract tests for the deterministic cloud-patch staging gate: the CA-WP3 step that turns
// advisory `update_transform_fragment` proposals into verified candidate-PR edits. Covers
// the dry run (nothing written), the selection reasons (kind, confidence, validation,
// undeclared and unsafe targets), injected build failures with rollback and diagnostics,
// exact-path staging, idempotency, and one integration case that drives the real
// `pnpm docs-tooling shared-docs build` CLI over a tiny fixture group. No network and no
// model calls: the build is the only subprocess, and every case raises its own timeout.

const test = require('node:test')
const assert = require('node:assert')
const { execFileSync, spawnSync } = require('node:child_process')
const { mkdtemp, mkdir, readFile, realpath, rm, writeFile } = require('node:fs/promises')
const { existsSync, readFileSync } = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const { stageCloudPatches, resolveContentTarget, buildDiagnostic, loadGroupTruth } = require('./shared-docs-manual-stage-cloud-patches')

const SOURCE_DIR = 'API_Reference/milvus-sdk-node/v3.0.x'
const PAGE = 'Collections/createCollection.md'
const OTHER_PAGE = 'Client/Client.md'
const BLOCK_A = 'demo-anchor'
const BLOCK_B = 'demo-anchor-two'
const FRAGMENT_A = 'create-collection-schemes.md'
const FRAGMENT_B = 'create-collection-limits.md'
// Generous enough for one real build (several seconds each on a cold TS loader).
const REAL_BUILD_TIMEOUT_MS = 180_000

const GIT_ENV = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.test',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.test',
}
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { env: GIT_ENV }).toString('utf8').trim()

const block = id => [
    `    <!-- doc:block:start id="${id}" -->`,
    `    The ${id} paragraph.`,
    `    <!-- doc:block:end id="${id}" -->`,
].join('\n')

const PAGE_MARKDOWN = `# createCollection()

Creates a collection.

- **external_source** (*string*) -

${block(BLOCK_A)}

- **limit** (*number*) -

${block(BLOCK_B)}
`

const manualFor = ({ transforms = true } = {}) => `schema_version: 1
source:
  dir: ${SOURCE_DIR}
publish:
  manual: node
${transforms ? `transforms:
  ${PAGE}:
    - operation: add
      position: after
      target:
        block: ${BLOCK_A}
      content:
        file: ${FRAGMENT_A}
    - operation: add
      position: after
      target:
        block: ${BLOCK_B}
      content:
        file: ${FRAGMENT_B}
` : ''}`

const GOOD_A = 'On Zilliz Cloud, `external_source` accepts two schemes.\n'
const GOOD_B = 'On Zilliz Cloud, the result limit is enforced per instance.\n'
const UPDATED_A = 'On Zilliz Cloud, `external_source` accepts the `volume://` and `milvus://` schemes.\n'

async function temp(prefix) {
    // The build refuses an output path with a symlink component, so the fixture root is
    // realpath'd before anything is written under it.
    const root = await realpath(await mkdtemp(path.join(os.tmpdir(), prefix)))
    return { root, cleanup: () => rm(root, { recursive: true, force: true }) }
}

/**
 * A manual-layout group with one upstream page carrying two transform anchors, a pinned
 * upstream clone, and the fragment files the manual declares.
 */
async function writeFixture(root, {
    manual = manualFor(),
    fragments = { [FRAGMENT_A]: GOOD_A, [FRAGMENT_B]: GOOD_B },
    productNames = 'check:\n  - root:Milvus\nallow: []\n',
} = {}) {
    const group = path.join(root, 'shared-docs', 'node')
    await mkdir(path.join(group, 'content'), { recursive: true })
    await writeFile(path.join(group, 'source.yaml'), `schema_version: 1\nrepository: https://github.com/milvus-io/web-content\ntrack: master\n`)
    await writeFile(path.join(group, 'manual.yaml'), manual)
    await writeFile(path.join(group, 'Variables.json'), JSON.stringify({ example_endpoint: 'YOUR_CLUSTER_ENDPOINT' }))
    await writeFile(path.join(group, 'product-names.yaml'), productNames)
    for (const [file, text] of Object.entries(fragments)) await writeFile(path.join(group, 'content', file), text)

    const repo = path.join(root, 'web-content')
    const writeUpstream = async (page, text) => {
        await mkdir(path.dirname(path.join(repo, SOURCE_DIR, page)), { recursive: true })
        await writeFile(path.join(repo, SOURCE_DIR, page), text)
    }
    await writeUpstream(PAGE, PAGE_MARKDOWN)
    await writeUpstream(OTHER_PAGE, '# Client()\n\nCreates a client.\n')
    git(repo, ['init', '--quiet', '--initial-branch=master', '--object-format=sha1', '--template='])
    git(repo, ['add', '.'])
    git(repo, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'pinned tree'])
    const pin = git(repo, ['rev-parse', 'HEAD'])
    await writeFile(path.join(group, 'lock.yaml'), `schema_version: 1\ncurrent: ${pin}\nnext: ${pin}\n`)
    const dev = path.join(root, 'dev')
    await mkdir(dev, { recursive: true })
    // The fixture root is the checkout `--stage` stages against; the upstream clone, the dev
    // snapshot, and the report output stay out of its status so assertions stay exact.
    await writeFile(path.join(root, '.gitignore'), '/out/\n/cloud-proposals.json\n/web-content/\n/dev/\n')
    git(root, ['init', '--quiet', '--initial-branch=master', '--object-format=sha1', '--template='])
    git(root, ['add', '--', '.gitignore', 'shared-docs'])
    git(root, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'fixture group'])
    return { root, group, repo, dev, pin, outDir: path.join(root, 'out'), proposalsPath: path.join(root, 'cloud-proposals.json') }
}

const proposal = (overrides = {}) => ({
    id: 'cp-001',
    kind: 'update_transform_fragment',
    page: PAGE,
    target_file: FRAGMENT_A,
    confidence: 'high',
    evidence: [{ source: 'upstream-diff', ref: PAGE }],
    summary: 'Refresh the external-source schemes paragraph.',
    proposed_content: UPDATED_A,
    validation: { passed: true, errors: [] },
    ...overrides,
})

async function writeProposals(fixture, items) {
    await writeFile(fixture.proposalsPath, `${JSON.stringify({
        schema_version: 1, group: 'node', mode: 'shared-page', base_pin: fixture.pin, head_pin: fixture.pin,
        model: 'fixture-model', degraded: false, items,
    }, null, 2)}\n`)
}

const run = (fixture, overrides = {}) => stageCloudPatches({
    proposalsPath: fixture.proposalsPath,
    sharedDocsPath: fixture.group,
    repoPath: fixture.repo,
    devPath: fixture.dev,
    outDir: fixture.outDir,
    ...overrides,
})

const acceptingBuild = calls => ({ sandboxGroup, outDir }) => {
    calls.push({ sandboxGroup, outDir })
    return { ok: true, status: 0, diagnostic: '' }
}
const failingBuild = message => ({ sandboxGroup }) => ({ ok: false, status: 1, diagnostic: `${message} (${path.basename(sandboxGroup)})` })

const readStagingReport = async fixture => JSON.parse(await readFile(path.join(fixture.outDir, 'cloud-patch-staging.json'), 'utf8'))

test('a dry run validates the fragment and stages nothing', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-dry-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [proposal()])
        const calls = []
        const result = await run(fixture, { buildRunner: acceptingBuild(calls) })
        assert.equal(result.report.stage, false)
        assert.equal(result.report.counts.accepted, 1)
        assert.equal(result.report.counts.staged, 0)
        assert.deepEqual(result.report.staged_paths, [])
        assert.equal(calls.length, 1)
        // The sandbox is a copy; the real fragment is untouched and nothing is staged.
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_A), 'utf8'), GOOD_A)
        assert.equal(git(root, ['status', '--porcelain']), '')
        assert.equal(existsSync(path.join(fixture.outDir, 'cloud-patch-staging.md')), true)
        assert.match(await readFile(path.join(fixture.outDir, 'cloud-patch-staging.md'), 'utf8'), /^## Cloud patch staging \(node\)$/m)
    } finally { await cleanup() }
})

test('non-primary kinds, non-high confidence, and failed validation are skipped with reasons', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-select-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [
            proposal({ id: 'cp-metadata', kind: 'update_metadata', target_file: undefined, proposed_content: undefined }),
            proposal({ id: 'cp-medium', confidence: 'medium' }),
            proposal({ id: 'cp-failed', validation: { passed: false, errors: ['product-connection value'] } }),
        ])
        const calls = []
        const result = await run(fixture, { buildRunner: acceptingBuild(calls) })
        assert.equal(result.report.counts.accepted, 0)
        assert.equal(result.report.counts.candidates, 0)
        assert.equal(result.report.builds, 0, 'no candidate means no build')
        assert.equal(calls.length, 0)
        const byId = new Map(result.report.skipped.map(entry => [entry.id, entry]))
        assert.equal(byId.get('cp-metadata').category, 'not-selected')
        assert.match(byId.get('cp-metadata').reason, /kind update_metadata is not stageable/)
        assert.equal(byId.get('cp-medium').category, 'not-selected')
        assert.match(byId.get('cp-medium').reason, /confidence medium is not high/)
        assert.equal(byId.get('cp-failed').category, 'not-selected')
        assert.match(byId.get('cp-failed').reason, /validation\.passed is not true/)
        assert.equal(git(root, ['status', '--porcelain']), '')
    } finally { await cleanup() }
})

test('an unsafe or undeclared target_file is rejected before any build', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-target-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [
            proposal({ id: 'cp-traversal', target_file: `../${FRAGMENT_A}` }),
            proposal({ id: 'cp-absolute', target_file: `/tmp/${FRAGMENT_A}` }),
            proposal({ id: 'cp-nested', target_file: `content/nested/${FRAGMENT_A}` }),
            proposal({ id: 'cp-undeclared', target_file: 'not-declared.md' }),
            proposal({ id: 'cp-other-page', page: OTHER_PAGE, target_file: FRAGMENT_A }),
        ])
        const calls = []
        const result = await run(fixture, { buildRunner: acceptingBuild(calls) })
        assert.equal(result.report.counts.accepted, 0)
        assert.equal(result.report.builds, 0)
        assert.equal(calls.length, 0)
        const byId = new Map(result.report.skipped.map(entry => [entry.id, entry]))
        assert.equal(byId.get('cp-traversal').category, 'unsafe-target')
        assert.match(byId.get('cp-traversal').reason, /bare filename under content/)
        assert.equal(byId.get('cp-absolute').category, 'unsafe-target')
        assert.match(byId.get('cp-absolute').reason, /not absolute/)
        assert.equal(byId.get('cp-nested').category, 'unsafe-target')
        assert.equal(byId.get('cp-undeclared').category, 'undeclared-target')
        assert.match(byId.get('cp-undeclared').reason, /not declared in manual\.yaml transforms/)
        assert.equal(byId.get('cp-other-page').category, 'undeclared-target')
        assert.match(byId.get('cp-other-page').reason, new RegExp(OTHER_PAGE.replace(/[.]/g, '\\.')))
        assert.equal(git(root, ['status', '--porcelain']), '')
    } finally { await cleanup() }
})

test('a product-name regression is rolled back before the build', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-product-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [proposal({ proposed_content: 'Connect to root:Milvus directly.\n' })])
        const calls = []
        const result = await run(fixture, { buildRunner: acceptingBuild(calls) })
        assert.equal(result.report.counts.accepted, 0)
        assert.equal(result.report.counts.rolledBack, 1)
        assert.equal(calls.length, 0, 'the preflight failure never reaches a build')
        assert.match(result.report.rolledBack[0].reason, /product-name check failed/)
        assert.match(result.report.rolledBack[0].reason, /root:Milvus/)
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_A), 'utf8'), GOOD_A)
    } finally { await cleanup() }
})

test('an injected failing build rolls the fragment back with its diagnostic', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-rollback-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [proposal()])
        const result = await run(fixture, { buildRunner: failingBuild('LINK_UNRESOLVED: injected') })
        assert.equal(result.report.counts.accepted, 0)
        assert.equal(result.report.counts.rolledBack, 1)
        // combined build + one solo attribution build
        assert.equal(result.report.builds, 2)
        assert.equal(result.report.rolledBack[0].file, FRAGMENT_A)
        assert.match(result.report.rolledBack[0].reason, /shared-docs build failed/)
        assert.match(result.report.rolledBack[0].diagnostic, /LINK_UNRESOLVED: injected/)
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_A), 'utf8'), GOOD_A)
        assert.equal(git(root, ['status', '--porcelain']), '')
        assert.match(await readFile(path.join(fixture.outDir, 'cloud-patch-staging.md'), 'utf8'), /### Rolled back/)
    } finally { await cleanup() }
})

test('a combined failure that every candidate survives alone rolls back the whole set', { timeout: 60_000 }, async () => {
    // The dangerous asymmetric case: each fragment builds green on its own, but the union
    // does not. No subset is then proven, so accepting either one would ship a fragment no
    // green build ever covered. The gate must accept nothing.
    const { root, cleanup } = await temp('stage-cloud-union-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [
            proposal(),
            proposal({ id: 'cp-002', target_file: FRAGMENT_B, proposed_content: 'On Zilliz Cloud, the limit is 1000 per request.\n' }),
        ])
        const unionOnlyFailure = ({ sandboxGroup }) => {
            const touched = [
                readFileSync(path.join(sandboxGroup, 'content', FRAGMENT_A), 'utf8') !== GOOD_A,
                readFileSync(path.join(sandboxGroup, 'content', FRAGMENT_B), 'utf8') !== GOOD_B,
            ].filter(Boolean).length
            return touched > 1
                ? { ok: false, status: 1, diagnostic: 'COMBINED_ONLY: the two fragments interact' }
                : { ok: true, status: 0, diagnostic: '' }
        }
        const result = await run(fixture, { buildRunner: unionOnlyFailure })
        assert.equal(result.report.counts.candidates, 2)
        assert.equal(result.report.counts.accepted, 0)
        assert.equal(result.report.counts.rolledBack, 2)
        // combined build + one solo attribution build per candidate
        assert.equal(result.report.builds, 3)
        for (const entry of result.report.rolledBack) {
            assert.match(entry.reason, /no validated subset includes this fragment/)
            assert.match(entry.diagnostic, /COMBINED_ONLY/)
        }
        assert.deepEqual(result.report.accepted, [])
        assert.deepEqual(result.report.staged_paths, [])
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_A), 'utf8'), GOOD_A)
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_B), 'utf8'), GOOD_B)
        assert.equal(git(root, ['status', '--porcelain']), '')
    } finally { await cleanup() }
})

test('a spent gate budget rolls the candidate back without starting a build', { timeout: 60_000 }, async () => {
    // The lane job is capped at 30 minutes while the attempt cap alone allows 100 minutes of
    // builds, so the gate must stop on its own clock instead of being killed mid-job.
    const { root, cleanup } = await temp('stage-cloud-budget-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [proposal()])
        const calls = []
        const result = await run(fixture, { buildRunner: acceptingBuild(calls), deadlineMs: Date.now() - 1 })
        assert.deepEqual(calls, [], 'no build may start once the budget is spent')
        assert.equal(result.report.builds, 0)
        assert.equal(result.report.counts.accepted, 0)
        assert.equal(result.report.counts.rolledBack, 1)
        assert.match(result.report.rolledBack[0].reason, /wall-clock budget was exhausted/)
        assert.equal(git(root, ['status', '--porcelain']), '')
    } finally { await cleanup() }
})

test('a document head_pin the group lock does not name cannot widen the page set', { timeout: 60_000 }, async () => {
    // The proposal document is untrusted input. Only a pin the group's own lock.yaml already
    // names may add upstream pages to the set the contract validates against. The forged pin
    // has to name a commit that really exists, otherwise no expansion is possible anyway and
    // the cross-check would be untested.
    const { root, cleanup } = await temp('stage-cloud-pin-')
    try {
        const fixture = await writeFixture(root)
        await mkdir(path.join(fixture.repo, SOURCE_DIR, 'Extra'), { recursive: true })
        await writeFile(path.join(fixture.repo, SOURCE_DIR, 'Extra/Extra.md'), '# Extra\n\nNot in the manual.\n')
        git(fixture.repo, ['add', '.'])
        git(fixture.repo, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'unlocked page'])
        const unlockedPin = git(fixture.repo, ['rev-parse', 'HEAD'])
        assert.notEqual(unlockedPin, fixture.pin)

        const trusted = loadGroupTruth({ groupDir: fixture.group, groupName: 'node', repoPath: fixture.repo, headPin: fixture.pin })
        assert.equal(trusted.pages.has(OTHER_PAGE), true, 'the lock pin exposes the pinned upstream pages')
        const forged = loadGroupTruth({ groupDir: fixture.group, groupName: 'node', repoPath: fixture.repo, headPin: unlockedPin })
        assert.equal(forged.pages.has('Extra/Extra.md'), false, 'a reachable but unlocked head_pin must not add pages')
        assert.equal(forged.pages.has(OTHER_PAGE), false, 'and it must not fall back to the unlocked tree')
    } finally { await cleanup() }
})

test('--stage writes only the accepted fragment and stages exactly that path', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-apply-')
    try {
        const fixture = await writeFixture(root)
        await writeFile(path.join(fixture.group, 'content', 'unrelated.md'), 'Untouched fragment.\n')
        git(root, ['add', '.'])
        git(root, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'fixture'])
        await writeProposals(fixture, [proposal()])
        const result = await run(fixture, { stage: true, buildRunner: acceptingBuild([]) })
        assert.equal(result.report.stage, true)
        assert.equal(result.report.counts.accepted, 1)
        assert.deepEqual(result.report.staged_paths, [`shared-docs/node/content/${FRAGMENT_A}`])
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_A), 'utf8'), UPDATED_A)
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_B), 'utf8'), GOOD_B)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'unrelated.md'), 'utf8'), 'Untouched fragment.\n')
        // The staged commit set is the fragment plus its adjudication snapshot (CA-WP7).
        assert.deepEqual(git(root, ['status', '--porcelain']).split('\n').sort(), [
            'A  shared-docs/node/cloud-proposals-adjudication.json',
            `M  shared-docs/node/content/${FRAGMENT_A}`,
        ])
        assert.equal(result.report.accepted[0].already_matching, false)
        const snapshot = JSON.parse(await readFile(path.join(fixture.group, 'cloud-proposals-adjudication.json'), 'utf8'))
        assert.equal(snapshot.schema_version, 2)
        assert.equal(snapshot.mode, 'shared-page')
        assert.equal(snapshot.staged, true)
        assert.equal(snapshot.pr_head, git(root, ['rev-parse', 'HEAD']))
        assert.deepEqual(snapshot.items.map(item => item.id), ['cp-001'])
        assert.equal(snapshot.items[0].content_sha256.length, 64)
        assert.equal(snapshot.decisions.length, 0)
        assert.equal(result.report.adjudication.items, 1)
        assert.match(await readFile(path.join(fixture.outDir, 'adjudication-template.md'), 'utf8'), /cloud-proposals-adjudication begin/)
    } finally { await cleanup() }
})

test('--stage is idempotent on an already-matching fragment', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-idem-')
    try {
        const fixture = await writeFixture(root)
        // The first run adopts the proposal; the second run sees the same bytes on disk.
        await writeProposals(fixture, [proposal()])
        const first = await run(fixture, { stage: true, buildRunner: acceptingBuild([]) })
        assert.equal(first.report.accepted[0].already_matching, false)
        const diffAfterFirst = git(root, ['diff', '--cached', '--', `shared-docs/node/content/${FRAGMENT_A}`])
        const second = await run(fixture, { stage: true, buildRunner: acceptingBuild([]) })
        assert.equal(second.report.counts.accepted, 1)
        assert.equal(second.report.accepted[0].already_matching, true)
        assert.deepEqual(git(root, ['status', '--porcelain']).split('\n').sort(), [
            'A  shared-docs/node/cloud-proposals-adjudication.json',
            `M  shared-docs/node/content/${FRAGMENT_A}`,
        ])
        assert.equal(git(root, ['diff', '--cached', '--', `shared-docs/node/content/${FRAGMENT_A}`]), diffAfterFirst)
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_A), 'utf8'), UPDATED_A)
    } finally { await cleanup() }
})

test('a proposal document that cannot be read is a wiring error', { timeout: 30_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-wiring-')
    try {
        const fixture = await writeFixture(root)
        await writeFile(fixture.proposalsPath, '{not json')
        await assert.rejects(run(fixture, { buildRunner: acceptingBuild([]) }), /cannot read --proposals/)
        await writeFile(fixture.proposalsPath, JSON.stringify({ schema_version: 1 }))
        await assert.rejects(run(fixture, { buildRunner: acceptingBuild([]) }), /items array/)
    } finally { await cleanup() }
})

test('the real shared-docs build accepts the sound fragment and rolls back the broken one', { timeout: REAL_BUILD_TIMEOUT_MS }, async () => {
    const { root, cleanup } = await temp('stage-cloud-real-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [
            proposal({ id: 'cp-good', target_file: FRAGMENT_A, proposed_content: UPDATED_A }),
            // A relative link to a page that does not exist fails the whole manual build with
            // LINK_UNRESOLVED; the gate must attribute that to this fragment only.
            proposal({ id: 'cp-bad', target_file: FRAGMENT_B, proposed_content: 'See [the missing page](../../Nope/missing.md).\n' }),
        ])
        const result = await run(fixture, { stage: true })
        assert.equal(result.report.counts.accepted, 1, JSON.stringify(result.report.rolledBack))
        assert.equal(result.report.counts.rolledBack, 1)
        // combined (fails) + solo per candidate + confirmation build of the survivors.
        assert.equal(result.report.builds, 4)
        assert.equal(result.report.accepted[0].id, 'cp-good')
        assert.equal(result.report.accepted[0].file, FRAGMENT_A)
        assert.equal(result.report.accepted[0].build, 'passed')
        assert.equal(result.report.accepted[0].attribution, 'combined-after-attribution')
        assert.equal(result.report.rolledBack[0].id, 'cp-bad')
        assert.equal(result.report.rolledBack[0].file, FRAGMENT_B)
        assert.match(result.report.rolledBack[0].diagnostic, /LINK_UNRESOLVED/)
        // Only the accepted fragment reached the group; the broken one stays at its pin.
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_A), 'utf8'), UPDATED_A)
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_B), 'utf8'), GOOD_B)
        assert.deepEqual(git(root, ['status', '--porcelain']).trim().split('\n').sort(), [
            'A  shared-docs/node/cloud-proposals-adjudication.json',
            `M  shared-docs/node/content/${FRAGMENT_A}`,
        ])
        const markdown = await readFile(path.join(fixture.outDir, 'cloud-patch-staging.md'), 'utf8')
        assert.match(markdown, /### Staged fragments/)
        assert.match(markdown, /### Rolled back/)
        assert.match(markdown, /LINK_UNRESOLVED/)
        const report = await readStagingReport(fixture)
        assert.equal(report.kind, 'shared-docs-cloud-patch-staging')
        assert.equal(report.counts.staged, 1)
    } finally { await cleanup() }
})

test('resolveContentTarget confines every fragment to the group content directory', () => {
    const group = path.join(os.tmpdir(), 'group', 'node')
    assert.deepEqual(resolveContentTarget(group, 'fragment.md'), { file: 'fragment.md' })
    assert.deepEqual(resolveContentTarget(group, 'content/fragment.md'), { file: 'fragment.md' })
    for (const bad of ['', '  ', './fragment.md', '../fragment.md', 'content/../fragment.md', 'a/b.md', '/etc/passwd', 'fragment.txt.md/../x']) {
        assert.ok(resolveContentTarget(group, bad).error, `expected ${JSON.stringify(bad)} to be rejected`)
    }
})

test('buildDiagnostic keeps the diagnostic lines and bounds the tail', () => {
    const stdout = [
        'noise line 1',
        'API_Reference/x.md:9 [Page/current] LINK_UNRESOLVED: Add a destination.',
        'noise line 2',
        'API_Reference/x.md:9 [Page/next] PRODUCT_NAME_FOUND: Generated page contains "root:Milvus"',
    ].join('\n')
    const diagnostic = buildDiagnostic(stdout, '')
    assert.match(diagnostic, /LINK_UNRESOLVED/)
    assert.match(diagnostic, /PRODUCT_NAME_FOUND/)
    assert.ok(buildDiagnostic('x'.repeat(5000), '').length <= 2000 + 32)
})
// ---------------------------------------------------------------------------------------
// CA-WP7: the snapshot the reviewer replies against
// ---------------------------------------------------------------------------------------

const { adjudication } = require('../../scripts/lib/cloud-adjudication-state')

test('--stage writes the adjudication snapshot and the reply template', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-snapshot-')
    try {
        const fixture = await writeFixture(root)
        // Under out/, which the fixture's .gitignore covers, so the status assertion stays exact.
        await mkdir(path.join(root, 'out'), { recursive: true })
        const reportPath = path.join(root, 'out', 'cloud-propose-report.json')
        await writeFile(reportPath, JSON.stringify({
            schema_version: 1, kind: 'shared-docs-cloud-propose', group: 'node',
            units: [
                { page: PAGE, file: FRAGMENT_A, content_file: FRAGMENT_A, status: 'passed' },
                { page: OTHER_PAGE, file: 'other.md', content_file: 'other.md', status: 'no_body', reason: 'the declared fragment is missing' },
            ],
        }, null, 2))
        await writeProposals(fixture, [proposal()])
        const result = await run(fixture, { stage: true, reportPath, buildRunner: acceptingBuild([]) })
        const snapshotPath = path.join(fixture.group, 'cloud-proposals-adjudication.json')
        assert.equal(existsSync(snapshotPath), true)
        const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'))
        assert.equal(snapshot.mode, 'shared-page')
        assert.equal(snapshot.staged, true)
        assert.equal(snapshot.pr_head, git(root, ['rev-parse', 'HEAD']))
        assert.deepEqual(snapshot.items.map(item => item.id), ['cp-001'])
        assert.equal(snapshot.items[0].target_file, FRAGMENT_A)
        assert.equal(snapshot.items[0].new_page, false)
        assert.equal(snapshot.items[0].content_sha256.length, 64)
        assert.equal(snapshot.items[0].preservation.headings_before >= 0, true)
        assert.equal(snapshot.not_proposed.length, 1)
        assert.equal(snapshot.not_proposed[0].status, 'no_body')
        assert.equal(snapshot.decisions.length, 0)
        assert.equal(result.report.adjudication.items, 1)
        assert.match(await readFile(path.join(fixture.outDir, 'adjudication-template.md'), 'utf8'), /"action": "accept"/)
    } finally { await cleanup() }
})

test('a re-run preserves the human decision ledger', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-ledger-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [proposal()])
        await run(fixture, { stage: true, buildRunner: acceptingBuild([]) })
        const snapshotPath = path.join(fixture.group, 'cloud-proposals-adjudication.json')
        const first = JSON.parse(await readFile(snapshotPath, 'utf8'))
        const decision = {
            comment_id: '7', decided_at: '2026-12-05T00:00:00.000Z',
            proposals_sha256: first.proposals_sha256, pr_head: first.pr_head,
            id: 'cp-001', page: PAGE, kind: 'update_transform_fragment',
            action: 'reject', reason: 'duplicates the page body', target_file: FRAGMENT_A,
        }
        await writeFile(snapshotPath, adjudication.serializeAdjudicationSnapshot({ ...first, decisions: [decision] }))
        git(root, ['add', '.'])
        git(root, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'decision'])
        await run(fixture, { stage: true, buildRunner: acceptingBuild([]) })
        const second = JSON.parse(await readFile(snapshotPath, 'utf8'))
        assert.deepEqual(second.decisions, [decision])
        assert.equal(second.proposals_sha256, first.proposals_sha256)
    } finally { await cleanup() }
})

test('report mode writes a snapshot with bodies and a defer default, without writing the fragment', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-report-')
    try {
        const fixture = await writeFixture(root)
        // Under out/, which the fixture's .gitignore covers, so the status assertion stays exact.
        await mkdir(path.join(root, 'out'), { recursive: true })
        const reportPath = path.join(root, 'out', 'cloud-propose-report.json')
        await writeFile(reportPath, JSON.stringify({
            schema_version: 1, kind: 'shared-docs-cloud-propose', group: 'node',
            units: [{ page: PAGE, file: FRAGMENT_A, content_file: FRAGMENT_A, status: 'passed' }],
        }, null, 2))
        await writeProposals(fixture, [proposal()])
        const head = git(root, ['rev-parse', 'HEAD'])
        const result = await run(fixture, { stage: false, candidate: true, reportPath, buildRunner: acceptingBuild([]) })
        assert.equal(result.report.stage, false)
        assert.equal(result.report.candidate, true)
        // Report mode never writes the fragment; the snapshot is the only carrier of the body.
        assert.equal(await readFile(path.join(fixture.group, 'content', FRAGMENT_A), 'utf8'), GOOD_A)
        const snapshotPath = path.join(fixture.group, 'cloud-proposals-adjudication.json')
        const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'))
        assert.equal(snapshot.staged, false)
        assert.equal(snapshot.pr_head, head)
        assert.equal(snapshot.proposed_content['cp-001'], UPDATED_A)
        assert.equal(snapshot.items[0].content_sha256, adjudication.sha256Hex(UPDATED_A))
        assert.equal(snapshot.items[0].target_file, FRAGMENT_A)
        assert.equal(snapshot.decisions.length, 0)
        assert.equal(result.report.adjudication.items, 1)
        // The template must default to `defer`: silence in report mode publishes nothing.
        const template = await readFile(path.join(fixture.outDir, 'adjudication-template.md'), 'utf8')
        assert.match(template, /report only/)
        assert.match(template, /"action": "defer"/)
        assert.doesNotMatch(template, /"action": "accept"/)
        // The snapshot is in the candidate commit set even though no content byte changed.
        assert.deepEqual(git(root, ['status', '--porcelain']).split('\n'), ['A  shared-docs/node/cloud-proposals-adjudication.json'])
    } finally { await cleanup() }
})

test('schema v2 snapshot includes L1 pending additions from ledger + lane report and the template prefills them', async () => {
    const { root, cleanup } = await temp('stage-cloud-manual-items-')
    try {
        const fixture = await writeFixture(root, {
            manual: `${manualFor({ transforms: false })}\nexclude:\n  - Client/NewPage.md\n  - Client/Other.md\n`,
        })
        const outDir = path.join(root, 'out')
        await mkdir(outDir, { recursive: true })
        const manualPath = path.join(fixture.group, 'manual.yaml')
        const ledgerPath = path.join(outDir, 'ledger.json')
        const laneReportPath = path.join(outDir, 'report.json')
        await writeFile(ledgerPath, `${JSON.stringify({
            schema_version: 1,
            entries: [{
                file: 'Client/NewPage.md',
                first_seen_pin: 'a'.repeat(40),
                first_seen_at: '2026-12-20',
                classification: 'deferred',
                reason: 'Upstream addition staged behind an exclude entry.',
                owner: 'shared-docs-manual-lane',
                decided_at: '2026-12-20',
                proposal: {
                    action: 'adopt',
                    reason: 'Public reference page.',
                    metadata_draft: { description: 'Adds a page.', keywords: ['newPage'], sidebar_position: 2 },
                },
            }],
        }, null, 2)}\n`)
        await writeFile(laneReportPath, JSON.stringify({
            schema_version: 1, kind: 'shared-manual-update', group: 'node', manual: 'node',
            tracking: 'master', from: 'b'.repeat(40), to: 'c'.repeat(40),
            added: ['Client/NewPage.md'], addedPending: ['Client/NewPage.md'],
            removed: [], removedPublished: [], removedExcluded: [], changed: [],
            counts: { added: 1, removed: 0, changed: 0, addedPending: 1, removedPublished: 0 },
        }, null, 2))
        const result = await stageCloudPatches({
            sharedDocsPath: fixture.group,
            repoPath: fixture.repo,
            devPath: fixture.dev,
            outDir,
            ledgerPath,
            laneReportPath,
            stage: true,
            candidate: true,
            prHead: git(root, ['rev-parse', 'HEAD']),
            buildRunner: acceptingBuild([]),
        })
        const snapshotPath = path.join(fixture.group, 'cloud-proposals-adjudication.json')
        assert.equal(existsSync(snapshotPath), true)
        const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'))
        assert.equal(snapshot.schema_version, 2)
        assert.equal(snapshot.base_pin, 'b'.repeat(40))
        assert.equal(snapshot.head_pin, 'c'.repeat(40))
        assert.equal(snapshot.items.length, 0)
        assert.equal(snapshot.manual_items.length, 1)
        const item = snapshot.manual_items[0]
        assert.equal(item.id, adjudication.manualItemId({ kind: 'adopt_new_page', page: 'Client/NewPage.md' }))
        assert.equal(item.page, 'Client/NewPage.md')
        assert.equal(item.kind, 'adopt_new_page')
        assert.equal(item.recommended_action, 'accept')
        assert.deepEqual(item.metadata_draft, { description: 'Adds a page.', keywords: ['newPage'], sidebar_position: 2 })
        assert.equal(item.base_pin, 'b'.repeat(40))
        assert.equal(item.head_pin, 'c'.repeat(40))
        assert.equal(item.manual_sha256, adjudication.sha256Hex(await readFile(manualPath, 'utf8')))
        assert.equal(result.report.adjudication.manual_items, 1)
        const template = await readFile(path.join(outDir, 'adjudication-template.md'), 'utf8')
        assert.match(template, /## Pending upstream additions — manual\.yaml/)
        assert.match(template, new RegExp(`"id": "${item.id}",\\n\\s+"action": "accept"`))
        // The builder never mutates manual.yaml: the exclusion still holds until adjudication.
        assert.match(await readFile(manualPath, 'utf8'), /  - Client\/NewPage\.md/)
        assert.deepEqual(git(root, ['status', '--porcelain']).split('\n').sort(), ['A  shared-docs/node/cloud-proposals-adjudication.json'])

        // An invalid metadata draft is not actionable and the template prefills defer.
        await writeFile(ledgerPath, `${JSON.stringify({
            schema_version: 1,
            entries: [{
                file: 'Client/NewPage.md',
                first_seen_pin: 'a'.repeat(40), first_seen_at: '2026-12-20',
                classification: 'deferred', reason: 'Pending.', owner: 'shared-docs-manual-lane', decided_at: '2026-12-20',
                proposal: { action: 'adopt', reason: 'Draft rejected.', metadata_draft: { beta: 'BYOC' } },
            }],
        }, null, 2)}\n`)
        await stageCloudPatches({
            sharedDocsPath: fixture.group, repoPath: fixture.repo, devPath: fixture.dev, outDir,
            ledgerPath, laneReportPath, stage: true, candidate: true,
            prHead: git(root, ['rev-parse', 'HEAD']), buildRunner: acceptingBuild([]),
        })
        const rejected = JSON.parse(await readFile(snapshotPath, 'utf8'))
        assert.equal(rejected.manual_items.length, 1)
        assert.equal(rejected.manual_items[0].metadata_draft, undefined)
        assert.match(rejected.manual_items[0].gate, /metadata_draft rejected/)
        const rejectedTemplate = await readFile(path.join(outDir, 'adjudication-template.md'), 'utf8')
        assert.match(rejectedTemplate, new RegExp(`"id": "${item.id}",\\n\\s+"action": "defer"`))
    } finally { await cleanup() }
})

// ---------------------------------------------------------------------------------------
// PR-12: L1 deferred revival on an otherwise up-to-date (or no-op) scheduled run
// ---------------------------------------------------------------------------------------

const sha = label => require('node:crypto').createHash('sha256').update(label).digest('hex').slice(0, 40)

const deferredLedger = () => `${JSON.stringify({
    schema_version: 1,
    entries: [{
        file: 'Client/NewPage.md',
        first_seen_pin: sha('first-seen'),
        first_seen_at: '2026-12-20',
        classification: 'deferred',
        reason: 'Upstream addition staged behind an exclude entry.',
        owner: 'shared-docs-manual-lane',
        decided_at: '2026-12-20',
        proposal: {
            action: 'adopt',
            reason: 'Public reference page.',
            metadata_draft: { description: 'Adds a page.', keywords: ['newPage'], sidebar_position: 2 },
        },
    }],
}, null, 2)}\n`

const upToDateReport = (fixture, { noop = false } = {}) => ({
    schema_version: 1, kind: 'shared-manual-update', group: 'node', manual: 'node',
    tracking: 'master',
    from: fixture.pin,
    to: noop ? sha('advanced-head') : fixture.pin,
    added: [], addedPending: [], removed: [], removedPublished: [], removedExcluded: [], changed: [],
    counts: { added: 0, removed: 0, changed: 0, addedPending: 0, removedPublished: 0 },
    blocked: false, upToDate: !noop, noop,
})

/** A group snapshot whose only decision is one deferral, with the recorded source range. */
async function writeDeferredState(fixture, decision) {
    const built = adjudication.buildAdjudicationSnapshot({
        group: 'node', mode: 'shared-page', staged: false, prHead: fixture.pin,
        items: [], advisory: [], bodies: new Map(), decisions: [decision],
    })
    if ('errors' in built) throw new Error(built.errors.join('; '))
    const file = path.join(fixture.group, 'cloud-proposals-adjudication.json')
    await writeFile(file, adjudication.serializeAdjudicationSnapshot(built.snapshot))
    // The snapshot ships with the group on master (carried by the last merged candidate PR), so
    // the fixture commits it: the tree starts clean, exactly like the lane checkout.
    git(fixture.root, ['add', '--', 'shared-docs/node/cloud-proposals-adjudication.json'])
    git(fixture.root, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'prior candidate snapshot'])
}

const revivalFixture = async root => {
    const fixture = await writeFixture(root, {
        manual: `${manualFor({ transforms: false })}\nexclude:\n  - Client/NewPage.md\n  - Client/Other.md\n`,
    })
    const outDir = path.join(root, 'out')
    await mkdir(outDir, { recursive: true })
    const ledgerPath = path.join(outDir, 'ledger.json')
    await writeFile(ledgerPath, deferredLedger())
    const laneReportPath = path.join(outDir, 'report.json')
    await writeFile(laneReportPath, JSON.stringify(upToDateReport(fixture), null, 2))
    return { ...fixture, outDir, ledgerPath, laneReportPath }
}

const revivalRun = (fixture, overrides = {}) => stageCloudPatches({
    sharedDocsPath: fixture.group,
    repoPath: fixture.repo,
    devPath: fixture.dev,
    outDir: fixture.outDir,
    ledgerPath: fixture.ledgerPath,
    laneReportPath: fixture.laneReportPath,
    candidate: true,
    prHead: git(fixture.root, ['rev-parse', 'HEAD']),
    buildRunner: acceptingBuild([]),
    ...overrides,
})

test('an up-to-date run revives a deferred pending addition with its recorded source range', async () => {
    const { root, cleanup } = await temp('stage-cloud-revive-')
    try {
        const fixture = await revivalFixture(root)
        const deferDecision = {
            comment_id: '41', decided_at: '2026-12-21T00:00:00.000Z',
            proposals_sha256: adjudication.sha256Hex('prior-snapshot'), pr_head: fixture.pin,
            id: adjudication.manualItemId({ kind: 'adopt_new_page', page: 'Client/NewPage.md' }),
            page: 'Client/NewPage.md', kind: 'adopt_new_page', action: 'defer',
            base_pin: sha('defer-base'), head_pin: sha('defer-head'),
        }
        await writeDeferredState(fixture, deferDecision)
        const result = await revivalRun(fixture)
        const snapshotPath = path.join(fixture.group, 'cloud-proposals-adjudication.json')
        const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'))
        assert.equal(snapshot.schema_version, 2)
        assert.equal(snapshot.items.length, 0)
        assert.equal(snapshot.manual_items.length, 1)
        const item = snapshot.manual_items[0]
        assert.equal(item.id, deferDecision.id)
        assert.equal(item.page, 'Client/NewPage.md')
        // The revived source range is the recorded deferral range, not the up-to-date report's
        // collapsed from==to range: a re-run must re-read exactly what the human deferred.
        assert.equal(item.base_pin, sha('defer-base'))
        assert.equal(item.head_pin, sha('defer-head'))
        assert.deepEqual(item.metadata_draft, { description: 'Adds a page.', keywords: ['newPage'], sidebar_position: 2 })
        assert.equal(snapshot.decisions.length, 1)
        assert.equal(result.report.adjudication.manual_items, 1)
        // Only the snapshot changes on a revival run: no lock or manual byte is staged.
        assert.deepEqual(git(root, ['status', '--porcelain']).split('\n'), ['M  shared-docs/node/cloud-proposals-adjudication.json'])
        assert.match(await readFile(path.join(fixture.outDir, 'cloud-patch-staging.md'), 'utf8'), /deferred pending addition\(s\).*revived below for adjudication/s)

        // Report mode still prefills `defer` (silence publishes nothing), and the template lists
        // the pending addition.
        const template = await readFile(path.join(fixture.outDir, 'adjudication-template.md'), 'utf8')
        assert.match(template, /report only/)
        assert.match(template, new RegExp(`"id": "${item.id}",\\n\\s+"action": "defer"`))
        assert.match(template, /Pending upstream additions — manual\.yaml/)

        // Stable identity: a later run (different head) must not change proposals_sha256 for an
        // unchanged identity, so a pending reply stays valid across revival re-runs.
        const firstHash = snapshot.proposals_sha256
        await writeFile(path.join(root, 'shared-docs', 'node', 'content', FRAGMENT_A), `${GOOD_A}\n`)
        git(root, ['add', '--', `shared-docs/node/content/${FRAGMENT_A}`])
        git(root, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'unrelated commit'])
        const second = await revivalRun(fixture)
        assert.equal(second.adjudicationSnapshot.pr_head, git(root, ['rev-parse', 'HEAD']))
        assert.notEqual(second.adjudicationSnapshot.pr_head, snapshot.pr_head)
        assert.equal(second.adjudicationSnapshot.proposals_sha256, firstHash)
    } finally { await cleanup() }
})

test('a no-op run revives the deferral with the advanced range and repeat deferral keeps it', async () => {
    const { root, cleanup } = await temp('stage-cloud-revive-noop-')
    try {
        const fixture = await revivalFixture(root)
        await writeFile(fixture.laneReportPath, JSON.stringify(upToDateReport(fixture, { noop: true }), null, 2))
        const result = await revivalRun(fixture)
        assert.equal(result.adjudicationSnapshot.manual_items[0].base_pin, fixture.pin)
        assert.equal(result.adjudicationSnapshot.manual_items[0].head_pin, sha('advanced-head'))

        // A human defers again on the revival PR: the executor records a fresh defer decision
        // carrying the item's range. The next revival must keep that range, keep the item
        // non-suppressed, and refresh the decided_at through the newest decision.
        const item = result.adjudicationSnapshot.manual_items[0]
        await writeFile(path.join(fixture.group, 'cloud-proposals-adjudication.json'), adjudication.serializeAdjudicationSnapshot({
            ...result.adjudicationSnapshot,
            decisions: [{
                comment_id: '52', decided_at: '2026-12-22T00:00:00.000Z',
                proposals_sha256: result.adjudicationSnapshot.proposals_sha256, pr_head: result.adjudicationSnapshot.pr_head,
                id: item.id, page: item.page, kind: item.kind, action: 'defer',
                base_pin: item.base_pin, head_pin: item.head_pin,
            }],
        }))
        const state = JSON.parse(await readFile(path.join(fixture.group, 'cloud-proposals-adjudication.json'), 'utf8'))
        const again = await revivalRun(fixture)
        assert.equal(again.adjudicationSnapshot.manual_items.length, 1)
        assert.equal(again.adjudicationSnapshot.manual_items[0].base_pin, item.base_pin)
        assert.equal(again.adjudicationSnapshot.manual_items[0].head_pin, item.head_pin)
        assert.equal(again.adjudicationSnapshot.decisions.length, 1)
        assert.equal(again.adjudicationSnapshot.decisions[0].decided_at, state.decisions[0].decided_at)
    } finally { await cleanup() }
})

test('a rejected pending addition stays suppressed and a revival run stages nothing', async () => {
    const { root, cleanup } = await temp('stage-cloud-revive-reject-')
    try {
        const fixture = await revivalFixture(root)
        await writeDeferredState(fixture, {
            comment_id: '41', decided_at: '2026-12-21T00:00:00.000Z',
            proposals_sha256: adjudication.sha256Hex('prior-snapshot'), pr_head: fixture.pin,
            id: adjudication.manualItemId({ kind: 'adopt_new_page', page: 'Client/NewPage.md' }),
            page: 'Client/NewPage.md', kind: 'adopt_new_page', action: 'reject',
            reason: 'internal utility page',
        })
        const result = await revivalRun(fixture)
        assert.equal(result.adjudicationSnapshot, undefined)
        assert.equal(result.report.adjudication, undefined)
        assert.equal(existsSync(path.join(fixture.outDir, 'adjudication-template.md')), false)
        assert.equal(git(root, ['status', '--porcelain']), '')
    } finally { await cleanup() }
})

test('an adopted addition (the exclude line is gone) is not revived again', async () => {
    const { root, cleanup } = await temp('stage-cloud-revive-adopted-')
    try {
        const fixture = await revivalFixture(root)
        // The shared applier's accept already removed the exclusion on master (leaving the other
        // exclusion in place); the frozen legacy ledger still says deferred, and canonical is
        // the source of truth for the adoption.
        const manualPath = path.join(fixture.group, 'manual.yaml')
        await writeFile(manualPath, (await readFile(manualPath, 'utf8')).replace('  - Client/NewPage.md\n', ''))
        git(root, ['add', '--', 'shared-docs/node/manual.yaml'])
        git(root, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'adopt the page out of band'])
        const result = await revivalRun(fixture)
        assert.equal(result.adjudicationSnapshot, undefined)
        assert.equal(git(root, ['status', '--porcelain']), '')
    } finally { await cleanup() }
})

test('a dry run without --stage or --candidate still writes nothing', { timeout: 60_000 }, async () => {
    const { root, cleanup } = await temp('stage-cloud-pure-dry-')
    try {
        const fixture = await writeFixture(root)
        await writeProposals(fixture, [proposal()])
        const result = await run(fixture, { buildRunner: acceptingBuild([]) })
        assert.equal(result.report.stage, false)
        assert.equal(result.report.candidate, false)
        assert.equal(existsSync(path.join(fixture.group, 'cloud-proposals-adjudication.json')), false)
        assert.equal(existsSync(path.join(fixture.outDir, 'adjudication-template.md')), false)
        assert.equal(git(root, ['status', '--porcelain']), '')
    } finally { await cleanup() }
})
