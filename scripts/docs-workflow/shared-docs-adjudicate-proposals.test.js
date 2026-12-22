'use strict'

// Contract tests for CA-WP7, the PR-comment adjudication executor.
//
// The executor is the only path that turns a human's comment into a byte change on a candidate
// branch, so every rule that makes that safe is pinned here:
//   - the identity/branch predicates (allowlist fail-closed, bot refusal, fork refusal);
//   - revision binding (`proposals_sha256`, `pr_head` = the tip's parent);
//   - file-level revert with the `content_sha256` precondition and a build proof;
//   - new-page accept/reject, including byte-exact `manual.yaml` surgery;
//   - advisory semantics (no bytes), canonical decisions with frozen legacy files, and idempotency;
//   - the confirmation comment and the commit message.
// The build proof is injected (a real `shared-docs build` is exercised by the staging suites);
// everything else is a real Git repository, so the revert/push paths are the production ones.

const test = require('node:test')
const assert = require('node:assert')
const { execFileSync } = require('node:child_process')
const { mkdtemp, mkdir, readFile, rm, writeFile } = require('node:fs/promises')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const {
    adjudicateProposals,
    gateComment,
    describeBranch,
    concurrencyGroupFor,
    parseAllowlist,
    isBotIdentity,
    isExecutorOutput,
} = require('./shared-docs-adjudicate-proposals')
const { adjudication, readAdjudication } = require('../../scripts/lib/cloud-adjudication-state')
const { mergeCanonicalIntoAdjudicationState, readSharedDocsDecisions, recordSharedDocsDecision } = require('../../scripts/lib/shared-docs-decisions')
const { stageCloudPatches } = require('./shared-docs-manual-stage-cloud-patches')
const { buildManualSnapshotItems } = require('../../scripts/lib/shared-docs-manual-adjudication')

const SHA = character => character.repeat(40)
const DECIDED_AT = '2026-12-05T00:00:00.000Z'
const BRANCH = `shared-docs-cloud-pages/node-${'a'.repeat(12)}`
const MANUAL_BRANCH = `shared-docs-update/node-${'b'.repeat(12)}`

const GIT_ENV = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.test',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.test',
}
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { env: GIT_ENV, encoding: 'utf8' }).trim()

// Deliberately not in the shape a YAML serializer emits: a comment, a quoted scalar, and a
// blank line. A parse-and-reserialize registration would lose all three, which is exactly why
// the executor edits the section as text (design rev 7) and why this fixture pins it.
const BASE_MANUAL = [
    '# Hand-maintained: the comments and blank lines in this file are load-bearing for review.',
    'schema_version: 1',
    'source:',
    '  dir: "API_Reference/milvus-sdk-node/v3.0.x"',
    '',
    'publish:',
    '  manual: node',
    '',
    'cloud_pages:',
    '  Client/getTelemetry.md:',
    '    file: getTelemetry.md',
    '  Volume/VolumeManager.md:',
    '    file: VolumeManager.md',
    '',
    'transforms:',
    '  Client/MilvusClient.md:',
    '    - operation: add',
    '      target:',
    '        block: node-milvus-client-ssl',
    '      content:',
    '        file: milvus-client-ssl.md',
    '',
].join('\n')

const OLD_BODY = '# VolumeManager\n\nOld body.\n'
const NEW_BODY = '# VolumeManager\n\nNew body with a field.\n'

async function temp(prefix) {
    const root = await mkdtemp(path.join(path.resolve(os.tmpdir()), prefix))
    return { root, cleanup: () => rm(root, { recursive: true, force: true }) }
}

const item = overrides => ({
    id: 'cp-001',
    page: 'Volume/VolumeManager.md',
    kind: 'update_cloud_page',
    target_file: 'VolumeManager.md',
    channel: 'both',
    new_page: false,
    matched_by: 'semantic:volume @ src/Volume.ts:12',
    summary: 'The config gained a field the page does not document.',
    evidence: [{ source: 'sdk-source', ref: 'src/Volume.ts:VolumeManagerConfig:1-4' }],
    gate: 'build-proven (1 build)',
    base_pin: SHA('c'),
    head_pin: SHA('d'),
    ...overrides,
})

const advisory = overrides => ({
    id: 'cf-001',
    page: 'Volume/VolumeManager.md',
    kind: 'flag_cloud_incompatibility',
    summary: 'VolumeManager is deprecated on Cloud.',
    matched_by: 'path-only',
    ...overrides,
})

/**
 * Build one candidate branch: `base` is the commit the PR compares against and, in staging
 * mode, the bytes a revert restores. The tip commit carries the snapshot, so its parent is the
 * snapshot's `pr_head` — exactly the shape the executor requires.
 */
async function makeFixture(root, {
    mode = 'cloud-pages',
    staged = true,
    items = [item()],
    advisoryEntries = [],
    bodies = { 'cp-001': NEW_BODY },
    baseFiles = { 'VolumeManager.md': OLD_BODY, 'getTelemetry.md': '# getTelemetry\n' },
    tipFiles = staged ? { 'VolumeManager.md': NEW_BODY } : {},
    baseManual = BASE_MANUAL,
    tipManual = undefined,
    decisions = [],
    extraProjects = {},
    notProposed = [],
    manualItems = [],
    snapshotTransform = undefined,
} = {}) {
    const repo = path.join(root, 'repo')
    const group = path.join(repo, 'shared-docs', 'node')
    await mkdir(path.join(group, 'content'), { recursive: true })
    // `extraProjects` lets a test add an unrelated file whose bytes must stay untouched.
    for (const [relative, text] of Object.entries(extraProjects)) {
        await mkdir(path.dirname(path.join(repo, relative)), { recursive: true })
        await writeFile(path.join(repo, relative), text)
    }
    await writeFile(path.join(group, 'manual.yaml'), baseManual)
    for (const [file, text] of Object.entries(baseFiles)) await writeFile(path.join(group, 'content', file), text)
    git(repo, ['init', '--quiet', '--initial-branch=master'])
    git(repo, ['add', '.'])
    git(repo, ['commit', '--quiet', '-m', 'base'])
    const base = git(repo, ['rev-parse', 'HEAD'])
    for (const [file, text] of Object.entries(tipFiles)) await writeFile(path.join(group, 'content', file), text)
    if (tipManual !== undefined) await writeFile(path.join(group, 'manual.yaml'), tipManual)
    const built = adjudication.buildAdjudicationSnapshot({
        group: 'node',
        mode,
        staged,
        prHead: base,
        items,
        advisory: advisoryEntries,
        ...(manualItems.length > 0 ? { manualItems } : {}),
        bodies,
        decisions,
        notProposed,
    })
    if (!('snapshot' in built)) throw new Error(`fixture snapshot failed: ${built.errors.join('; ')}`)
    const snapshot = snapshotTransform === undefined ? built.snapshot : snapshotTransform(built.snapshot)
    const snapshotPath = path.join(group, adjudication.adjudicationFileName(mode))
    await writeFile(snapshotPath, adjudication.serializeAdjudicationSnapshot(snapshot))
    git(repo, ['add', '.'])
    git(repo, ['commit', '--quiet', '-m', 'proposals'])
    const head = git(repo, ['rev-parse', 'HEAD'])
    return {
        repo, group, base, head, snapshotPath,
        snapshot,
        branch: mode === 'cloud-pages' ? BRANCH : MANUAL_BRANCH,
    }
}

const reply = (fixture, decisions, overrides = {}) => {
    const payload = {
        schema_version: fixture.snapshot.schema_version ?? adjudication.ADJUDICATION_SCHEMA_VERSION,
        group: 'node',
        proposals_sha256: fixture.snapshot.proposals_sha256,
        decisions,
        ...overrides,
    }
    return `${adjudication.REPLY_BLOCK_BEGIN}\n${JSON.stringify(payload, null, 2)}\n${adjudication.REPLY_BLOCK_END}\n`
}

const okBuild = () => ({ ok: true, status: 0, diagnostic: '' })
const failBuild = () => ({ ok: false, status: 1, diagnostic: 'CONFIG_CHANNEL_UNSUPPORTED: fixture failure' })

const run = (fixture, commentBody, overrides = {}) => adjudicateProposals({
    workdir: fixture.repo,
    group: 'node',
    mode: overrides.mode ?? 'cloud-pages',
    branch: fixture.branch,
    headSha: fixture.head,
    baseSha: fixture.base,
    commentId: overrides.commentId ?? '101',
    commentBody,
    upstreamRepo: '.',
    devPath: '.',
    outDir: overrides.outDir ?? path.join(path.dirname(fixture.repo), 'out'),
    commit: true,
    decidedAt: DECIDED_AT,
    buildProver: overrides.buildProver ?? okBuild,
    ...overrides,
})

const resultReport = result => result.report
const canonicalRecordsOf = fixture => {
    const file = path.join(fixture.group, 'decisions.jsonl')
    if (!fs.existsSync(file)) return []
    return fs.readFileSync(file, 'utf8').split('\n').filter(line => line.trim()).map(line => JSON.parse(line))
}
const mergedDecisionsOf = (fixture, mode = 'cloud-pages') => {
    const snapshot = JSON.parse(fs.readFileSync(fixture.snapshotPath, 'utf8'))
    return mergeCanonicalIntoAdjudicationState({
        groupDir: fixture.group,
        group: 'node',
        mode,
        snapshot,
    }).decisions
}

test('the gate is fail-closed, case-insensitive, bot-refusing and same-repository only', () => {
    const base = {
        branch: BRANCH, commentAuthor: 'Alice', commentType: 'User',
        headRepository: 'zilliztech/zdoc', repository: 'zilliztech/zdoc',
        allowlist: 'bob, alice carol',
    }
    assert.equal(parseAllowlist(' Bob , ALICE  carol ').join(','), 'bob,alice,carol')
    assert.equal(parseAllowlist(undefined).length, 0)
    assert.equal(isBotIdentity({ login: 'github-actions[bot]' }), true)
    assert.equal(isBotIdentity({ login: 'renovate', type: 'Bot' }), true)
    assert.equal(isBotIdentity({ login: 'alice', type: 'User' }), false)

    const allowed = gateComment(base)
    assert.equal(allowed.proceed, true)
    assert.equal(allowed.mode, 'cloud-pages')
    assert.equal(allowed.group, 'node')
    assert.equal(allowed.concurrency_group, 'shared-docs-group-node')

    assert.match(gateComment({ ...base, allowlist: '' }).reason, /ALLOWLIST is not configured/)
    assert.match(gateComment({ ...base, allowlist: undefined }).reason, /ALLOWLIST is not configured/)
    assert.match(gateComment({ ...base, commentAuthor: 'github-actions[bot]', commentType: 'Bot' }).reason, /bot identity/)
    assert.match(gateComment({ ...base, commentAuthor: 'mallory' }).reason, /not on the adjudication allowlist/)
    assert.match(gateComment({ ...base, headRepository: 'attacker/zdoc' }).reason, /only same-repository candidates/)
    assert.match(gateComment({ ...base, branch: 'feature/whatever' }).reason, /not a shared-docs candidate branch/)
    assert.equal(gateComment({ ...base, branch: MANUAL_BRANCH }).mode, 'shared-page')
    assert.equal(gateComment({ ...base, branch: MANUAL_BRANCH }).concurrency_group, 'shared-docs-group-node')
    assert.equal(gateComment({ ...base, branch: `shared-docs-promote/node-${'c'.repeat(12)}` }).mode, 'shared-page')

    const multi = describeBranch(`shared-docs-cloud-pages/node-multi-${'d'.repeat(12)}`)
    assert.deepEqual(multi, { mode: 'cloud-pages', group: 'node', lane: 'cloud-pages' })
    assert.equal(concurrencyGroupFor({ mode: 'shared-page', group: 'node' }), 'shared-docs-group-node')
    assert.equal(concurrencyGroupFor({ mode: 'cloud-pages', group: 'rust' }), 'shared-docs-group-rust')
    assert.equal(describeBranch('shared-docs-cloud-pages/node').error !== undefined, true)
    assert.equal(describeBranch('shared-docs-cloud-pages/node-nothex!').error !== undefined, true)
    assert.equal(isExecutorOutput('Proposal adjudication applied (comment 1).'), true)
    assert.equal(isExecutorOutput('The proposal reply could not be applied. Nothing was changed.'), true)
    assert.equal(isExecutorOutput('Looks good, accept cp-001'), false)

    const block = `${adjudication.REPLY_BLOCK_BEGIN}\n{}\n${adjudication.REPLY_BLOCK_END}`
    assert.match(gateComment({ ...base, commentBody: 'please accept' }).reason, /no adjudication block or \/adjudicate command/)
    assert.match(gateComment({ ...base, commentBody: 'Proposal adjudication applied (comment 1).' }).reason, /executor output/)
    assert.equal(gateComment({ ...base, commentBody: block }).proceed, true)
    assert.equal(gateComment({ ...base, commentBody: '/adjudicate accept all' }).proceed, true)
    assert.equal(gateComment({ ...base, commentBody: 'LGTM\n/adjudicate defer cp-001' }).proceed, true)
    assert.equal(gateComment({ ...base, commentBody: `${block}\n/adjudicate accept all` }).proceed, true, 'ambiguity is decided by the executor, which posts a deterministic refusal')
    assert.equal(gateComment({ ...base, commentBody: undefined }).proceed, true)
})

// ---------------------------------------------------------------------------------------
// Short-command surface (PR-5 / §E.2): one engine, same decisions, same gates.
// ---------------------------------------------------------------------------------------

test('the short command accept all mirrors the JSON accept-all end to end', async () => {
    const { root, cleanup } = await temp('adjudicate-command-accept-all-')
    const { root: jsonRoot, cleanup: jsonCleanup } = await temp('adjudicate-json-accept-all-')
    try {
        const fixture = await makeFixture(root, { advisoryEntries: [advisory()] })
        const result = await run(fixture, 'Looks good.\n/adjudicate accept all\n')
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        const report = resultReport(result)
        assert.equal(report.counts.reviewed, 2)
        assert.equal(report.counts.unchanged, 2) // staged accepts are no-ops byte-wise
        assert.equal(report.committed, true)
        // Body untouched; the decisions are recorded canonically under the human actor.
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), NEW_BODY)
        assert.deepEqual(canonicalRecordsOf(fixture).map(entry => `${entry.proposalId}:${entry.details.action}`).sort(),
            ['cf-001:accept', 'cp-001:accept'])
        assert.equal(canonicalRecordsOf(fixture)[0].details.legacy.comment_id, '101')

        // The same decisions via the JSON block must produce the identical canonical outcome set.
        const jsonFixture = await makeFixture(jsonRoot, { advisoryEntries: [advisory()] })
        const jsonResult = await run(jsonFixture, reply(jsonFixture, [
            { id: 'cp-001', action: 'accept' },
            { id: 'cf-001', action: 'accept' },
        ]), { outDir: path.join(path.dirname(jsonFixture.repo), 'out-json') })
        assert.equal(jsonResult.status, 'applied')
        assert.deepEqual(resultReport(jsonResult).counts, report.counts)
        assert.deepEqual(canonicalRecordsOf(jsonFixture).map(entry => `${entry.proposalId}:${entry.details.action}`).sort(),
            canonicalRecordsOf(fixture).map(entry => `${entry.proposalId}:${entry.details.action}`).sort())
    } finally { await cleanup(); await jsonCleanup() }
})

test('short-command mistakes fail closed before anything is applied', async () => {
    const { root, cleanup } = await temp('adjudicate-command-fail-')
    try {
        const fixture = await makeFixture(root)
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const cases = [
            ['/adjudicate accept cp-unknown', /not an id in this pull request's proposals/],
            ['/adjudicate accept cp-001\n/adjudicate defer cp-001', /decided more than once/],
            ['/adjudicate reject cp-001', /reason is required/],
            ['/adjudicate defer cp-001 reason="x"', /option "reason" is not allowed on defer/],
            ['/adjudicate accept cp-001 nope=1', /option "nope" is not allowed on accept/],
            [`adjudication ${adjudication.REPLY_BLOCK_BEGIN}{}${adjudication.REPLY_BLOCK_END}\n/adjudicate accept all`, /post exactly one form/],
        ]
        for (const [index, [comment, pattern]] of cases.entries()) {
            const result = await run(fixture, comment, { commentId: String(200 + index), outDir: path.join(path.dirname(fixture.repo), `out-${index}`) })
            assert.equal(result.status, 'rejected', comment)
            assert.match(result.report.problems.join(' '), pattern, comment)
            assert.equal(result.report.committed, false, comment)
            assert.match(result.confirmation, /Copy the current block from the pull request body/)
        }
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), fixture.head)
        assert.deepEqual(canonicalRecordsOf(fixture), [])
    } finally { await cleanup() }
})

test('a stale head refuses a short command exactly like a JSON reply', async () => {
    const { root, cleanup } = await temp('adjudicate-command-stale-')
    try {
        const fixture = await makeFixture(root)
        // A push after the snapshot: the new tip's parent is no longer the snapshot's pr_head.
        await writeFile(path.join(fixture.group, 'content', 'unrelated.md'), 'An unrelated push.\n')
        git(fixture.repo, ['add', '.'])
        git(fixture.repo, ['commit', '--quiet', '-m', 'unrelated push'])
        const newHead = git(fixture.repo, ['rev-parse', 'HEAD'])
        const result = await run(fixture, '/adjudicate accept all', { headSha: newHead })
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /someone pushed to this branch after the proposals were generated/)
        assert.equal(result.report.committed, false)
        assert.deepEqual(canonicalRecordsOf(fixture), [])
        // The refusal embeds the current template so the reviewer can copy fresh commands.
        assert.match(result.confirmation, /\/adjudicate accept all/)
    } finally { await cleanup() }
})

test('a duplicate short-command delivery is a no-op', async () => {
    const { root, cleanup } = await temp('adjudicate-command-idempotent-')
    try {
        const fixture = await makeFixture(root, { advisoryEntries: [advisory()] })
        const first = await run(fixture, '/adjudicate defer all')
        assert.equal(first.status, 'applied')
        const headAfterFirst = git(fixture.repo, ['rev-parse', 'HEAD'])
        const second = await run(fixture, '/adjudicate defer all', {
            commentId: '101', outDir: path.join(path.dirname(fixture.repo), 'out-2'), headSha: headAfterFirst,
        })
        assert.equal(second.status, 'duplicate')
        assert.match(second.confirmation, /already applied; nothing changed/)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), headAfterFirst)
        // One canonical record (the body item's defer); advisory deferrals record no decision.
        assert.equal(canonicalRecordsOf(fixture).length, 1)
    } finally { await cleanup() }
})

test('a short-command metadata override merges over the metadata draft', async () => {
    const { root, cleanup } = await temp('adjudicate-command-metadata-')
    try {
        const item = manualItemL1()
        const fixture = await makeL1Fixture(root, { manualItems: [item] })
        const result = await run(fixture, `/adjudicate accept ${item.id} description="Human override." sidebar_position=9`, { mode: 'shared-page', actor: 'alice' })
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        const manualAfter = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        assert.doesNotMatch(manualAfter, new RegExp(`- ${L1_PAGE.replace(/[.]/g, '\\.')}`))
        assert.match(manualAfter, /description: "Human override\."/)
        assert.match(manualAfter, /sidebar_position: 9/)
        // The non-overridden draft keys survive the merge.
        assert.match(manualAfter, /- "newPage"/)
        const canonical = canonicalRecordsOf(fixture)[0]
        assert.equal(canonical.details.metadata.description, 'Human override.')
        assert.equal(canonical.details.metadata.sidebar_position, 9)
        assert.deepEqual(canonical.details.metadata.keywords, ['newPage', 'sdk'])

        // Without any draft or override the accept stays pending, exactly like the JSON path.
        const pending = manualItemL1({ id: adjudication.manualItemId({ kind: 'adopt_new_page', page: 'Client/NoMeta.md' }), page: 'Client/NoMeta.md', metadata_draft: undefined })
        const { root: pendingRoot, cleanup: pendingCleanup } = await temp('adjudicate-command-pending-')
        const pendingFixture = await makeL1Fixture(pendingRoot, { manualItems: [pending] })
        try {
            const pendingResult = await run(pendingFixture, `/adjudicate accept ${pending.id}`, { mode: 'shared-page', commentId: '102' })
            assert.equal(pendingResult.status, 'applied')
            assert.equal(resultReport(pendingResult).counts.pending, 1)
            assert.equal(resultReport(pendingResult).outcomes[0].pending_reason, 'metadata_required')
            assert.equal(resultReport(pendingResult).committed, false)
        } finally { await pendingCleanup() }
    } finally { await cleanup() }
})

test('a staging-mode reject restores the merge-base bytes and records the decision', async () => {
    const { root, cleanup } = await temp('adjudicate-reject-')
    try {
        const fixture = await makeFixture(root)
        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'reject', reason: 'internal utility class' }]))
        assert.equal(result.status, 'applied')
        assert.equal(resultReport(result).counts.reviewed, 1)
        assert.equal(resultReport(result).counts.removed, 1)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), OLD_BODY)
        assert.equal(resultReport(result).committed, true)
        assert.equal(resultReport(result).head, git(fixture.repo, ['rev-parse', 'HEAD']))
        // Decisions are canonical now; legacy snapshot decisions[] stays frozen.
        const legacy = readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' })
        assert.equal(legacy.state.decisions.length, 0)
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 1)
        assert.equal(canonical[0].lane, 'shared-docs/node')
        assert.equal(canonical[0].scope, 'node')
        assert.equal(canonical[0].stage, 'update_cloud_page')
        assert.equal(canonical[0].proposalId, 'cp-001')
        assert.equal(canonical[0].candidateId, 'VolumeManager.md')
        assert.equal(canonical[0].outcome, 'rejected')
        assert.match(canonical[0].inputHash, /^[a-f0-9]{64}$/)
        assert.deepEqual(canonical[0].actor, { type: 'human', id: 'adjudication:101' })
        assert.equal(canonical[0].reason, 'internal utility class')
        assert.equal(canonical[0].decidedAt, DECIDED_AT)
        assert.equal(canonical[0].details.action, 'reject')
        assert.equal(canonical[0].details.target_file, 'VolumeManager.md')
        assert.equal(canonical[0].details.legacy.comment_id, '101')
        assert.equal(canonical[0].details.legacy.proposals_sha256, fixture.snapshot.proposals_sha256)
        assert.equal(canonical[0].details.legacy.pr_head, fixture.head)
        assert.equal(canonical[0].details.legacy.base_pin, SHA('c'))
        assert.equal(canonical[0].details.legacy.head_pin, SHA('d'))
        assert.deepEqual(mergedDecisionsOf(fixture).map(entry => entry.id), ['cp-001'])
        // The new tip's parent is the head we adjudicated, so the next reply binds correctly.
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD^']), fixture.head)
        const snapshot = JSON.parse(await readFile(fixture.snapshotPath, 'utf8'))
        assert.equal(snapshot.pr_head, fixture.head)
        assert.equal(snapshot.decisions.length, 0)
        const message = git(fixture.repo, ['log', '-1', '--format=%B'])
        assert.match(message, /comment_id 101/)
        assert.match(message, new RegExp(`proposals_sha256 ${fixture.snapshot.proposals_sha256}`))
        assert.match(message, new RegExp(`pr_head ${fixture.head}`))
        assert.match(message, /reviewed 1 \/ removed 1 \/ deferred 0 \/ unchanged 0/)
        assert.match(result.confirmation, /bytes removed/)
        assert.match(result.confirmation, /semantic:volume/)
    } finally { await cleanup() }
})

test('a revert refuses to overwrite a file edited after the proposal', async () => {
    const { root, cleanup } = await temp('adjudicate-sha-')
    try {
        const fixture = await makeFixture(root)
        const contentPath = path.join(fixture.group, 'content', 'VolumeManager.md')
        await writeFile(contentPath, '# VolumeManager\n\nA human edit happened after the proposal.\n')
        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'reject', reason: 'no' }]))
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /sha256 mismatch/)
        assert.equal(await readFile(contentPath, 'utf8'), '# VolumeManager\n\nA human edit happened after the proposal.\n')
        assert.equal(result.report.committed, false)
        assert.equal(fs.existsSync(fixture.snapshotPath), true)
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' }).state.decisions.length, 0)
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), fixture.head)
    } finally { await cleanup() }
})

test('a failing build proof rolls back the whole command and leaves every decision unapplied', async () => {
    const { root, cleanup } = await temp('adjudicate-proof-')
    try {
        const fixture = await makeFixture(root, {
            items: [item(), item({ id: 'cp-002', page: 'Client/getTelemetry.md', target_file: 'getTelemetry.md', channel: 'current' })],
            bodies: { 'cp-001': NEW_BODY, 'cp-002': '# getTelemetry\n\nNew telemetry body.\n' },
            tipFiles: { 'VolumeManager.md': NEW_BODY, 'getTelemetry.md': '# getTelemetry\n\nNew telemetry body.\n' },
        })
        let calls = 0
        const result = await run(fixture, reply(fixture, [
            { id: 'cp-001', action: 'reject', reason: 'no' },
            { id: 'cp-002', action: 'reject', reason: 'no' },
        ]), {
            buildProver: () => {
                calls += 1
                return failBuild()
            },
        })
        assert.equal(calls, 1, 'the whole batch is proven once')
        assert.equal(resultReport(result).counts.removed, 0)
        assert.equal(resultReport(result).counts.failed, 2)
        // Both reverts are rolled back byte-for-byte: one failed build never commits a partial batch.
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), NEW_BODY)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'getTelemetry.md'), 'utf8'), '# getTelemetry\n\nNew telemetry body.\n')
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' }).state.decisions.length, 0)
        assert.equal(resultReport(result).committed, false)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), fixture.head)
        assert.equal(await readFile(fixture.snapshotPath, 'utf8'), adjudication.serializeAdjudicationSnapshot(fixture.snapshot))
    } finally { await cleanup() }
})

test('a staging-mode accept writes no bytes but records the review', async () => {
    const { root, cleanup } = await temp('adjudicate-accept-')
    try {
        const fixture = await makeFixture(root)
        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'accept' }]))
        assert.equal(resultReport(result).counts.unchanged, 1)
        assert.equal(resultReport(result).counts.removed, 0)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), NEW_BODY)
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 1)
        assert.equal(canonical[0].outcome, 'accepted')
        assert.equal(canonical[0].details.action, 'accept')
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' }).state.decisions.length, 0)
        assert.match(result.confirmation, /already in this pull request/)
        assert.equal(resultReport(result).committed, true)
    } finally { await cleanup() }
})

/**
 * A report-mode candidate produced by the real manual staging step: the fragment is build-proven
 * but never written, and the snapshot is the only carrier of the proposed body. The executor is
 * then run against that snapshot, so the two halves are proven to agree rather than each being
 * tested against a hand-built fixture.
 */
async function makeReportCandidate(root) {
    const repo = path.join(root, 'repo')
    const group = path.join(repo, 'shared-docs', 'node')
    const sourceDir = 'API_Reference/sdk/v3'
    const page = 'Collections/createCollection.md'
    const fragment = 'fragment.md'
    const oldBody = '# Fragment\n\nOld body.\n'
    const newBody = '# Fragment\n\nLanded by the report-mode accept.\n'
    const pin = SHA('a')
    await mkdir(path.join(group, 'content'), { recursive: true })
    await writeFile(path.join(group, 'manual.yaml'), [
        'schema_version: 1',
        'source:',
        `  dir: ${sourceDir}`,
        'publish:',
        '  manual: node',
        'transforms:',
        `  ${page}:`,
        '    - operation: add',
        '      position: after',
        '      target:',
        '        block: demo-anchor',
        '      content:',
        `        file: ${fragment}`,
        '',
    ].join('\n'))
    await writeFile(path.join(group, 'content', fragment), oldBody)
    await writeFile(path.join(group, 'Variables.json'), '{}\n')
    await writeFile(path.join(group, 'product-names.yaml'), 'check:\n  - localhost\nallow: []\n')
    await writeFile(path.join(group, 'lock.yaml'), `schema_version: 1\ncurrent: ${pin}\nnext: ${pin}\n`)
    const upstream = path.join(root, 'upstream')
    await mkdir(path.join(upstream, sourceDir, 'Collections'), { recursive: true })
    await writeFile(path.join(upstream, sourceDir, page), '# createCollection\n')
    git(repo, ['init', '--quiet', '--initial-branch=master'])
    await writeFile(path.join(repo, '.gitignore'), '/out/\n')
    git(repo, ['add', '.'])
    git(repo, ['commit', '--quiet', '-m', 'base'])
    const base = git(repo, ['rev-parse', 'HEAD'])
    const proposalsPath = path.join(root, 'cloud-proposals.json')
    await writeFile(proposalsPath, `${JSON.stringify({
        schema_version: 1, group: 'node', mode: 'shared-page', base_pin: pin, head_pin: pin,
        model: 'fixture-model', degraded: false,
        items: [{
            id: 'cp-001', kind: 'update_transform_fragment', page, target_file: fragment,
            confidence: 'high', evidence: [{ source: 'upstream-diff', ref: page }],
            summary: 'Refresh the fragment.', proposed_content: newBody,
            validation: { passed: true, errors: [] },
        }],
    }, null, 2)}\n`)
    const staged = await stageCloudPatches({
        proposalsPath, sharedDocsPath: group, repoPath: upstream, devPath: root,
        outDir: path.join(root, 'stage-out'), stage: false, candidate: true,
        buildRunner: () => ({ ok: true, status: 0, diagnostic: '' }),
    })
    assert.equal(staged.report.stage, false)
    assert.equal(staged.report.adjudication.items, 1)
    // The staging step git-added the snapshot; committing it makes it the candidate tip whose
    // parent is the base the snapshot was written against.
    git(repo, ['add', '.'])
    git(repo, ['commit', '--quiet', '-m', 'proposals'])
    const tip = git(repo, ['rev-parse', 'HEAD'])
    const snapshotPath = path.join(group, 'cloud-proposals-adjudication.json')
    const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'))
    assert.equal(snapshot.staged, false)
    assert.equal(snapshot.proposed_content['cp-001'], newBody)
    assert.equal(snapshot.items[0].content_sha256, adjudication.sha256Hex(newBody))
    return { repo, group, base, tip, snapshotPath, snapshot, oldBody, newBody, fragment }
}

test('report mode accept lands the body the stage step proposed', async () => {
    const { root, cleanup } = await temp('adjudicate-report-')
    try {
        const candidate = await makeReportCandidate(root)
        // The template the reviewer copies defaults to `defer`: silence must publish nothing.
        const template = adjudication.renderAdjudicationTemplate(candidate.snapshot)
        assert.match(template, /report only/)
        assert.match(template, /"action": "defer"/)
        assert.doesNotMatch(template, /"action": "accept"/)
        const result = await adjudicateProposals({
            workdir: candidate.repo, group: 'node', mode: 'shared-page',
            branch: MANUAL_BRANCH, headSha: candidate.tip, baseSha: candidate.base, commentId: '301',
            commentBody: reply({ snapshot: candidate.snapshot }, [{ id: 'cp-001', action: 'accept' }]),
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'adj-out'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(result.status, 'applied')
        assert.equal(result.report.counts.accepted, 1)
        assert.equal(await readFile(path.join(candidate.group, 'content', candidate.fragment), 'utf8'), candidate.newBody)
        assert.equal(result.report.committed, true)
        assert.deepEqual(canonicalRecordsOf(candidate).map(entry => entry.details.action), ['accept'])
        assert.equal(readAdjudication({ groupDir: candidate.group, group: 'node', mode: 'shared-page' }).state.decisions.length, 0)

        // A later reject restores the pre-proposal body the accept had replaced.
        const head = git(candidate.repo, ['rev-parse', 'HEAD'])
        const current = JSON.parse(await readFile(candidate.snapshotPath, 'utf8'))
        const reverted = await adjudicateProposals({
            workdir: candidate.repo, group: 'node', mode: 'shared-page',
            branch: MANUAL_BRANCH, headSha: head, baseSha: candidate.base, commentId: '302',
            commentBody: reply({ snapshot: current }, [{ id: 'cp-001', action: 'reject', reason: 'not this release' }]),
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'adj-out-2'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(reverted.report.counts.removed, 1)
        assert.equal(await readFile(path.join(candidate.group, 'content', candidate.fragment), 'utf8'), candidate.oldBody)
        assert.deepEqual(canonicalRecordsOf(candidate).map(entry => entry.details.action), ['accept', 'reject'])
    } finally { await cleanup() }
})

test('a report-mode reject with no landed body records only the canonical decision', async () => {
    const { root, cleanup } = await temp('adjudicate-report-reject-')
    try {
        const candidate = await makeReportCandidate(root)
        const result = await adjudicateProposals({
            workdir: candidate.repo, group: 'node', mode: 'shared-page',
            branch: MANUAL_BRANCH, headSha: candidate.tip, baseSha: candidate.base, commentId: '303',
            commentBody: reply({ snapshot: candidate.snapshot }, [{ id: 'cp-001', action: 'reject', reason: 'no' }]),
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'adj-out'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(result.report.counts.removed, 0)
        assert.equal(result.report.counts.unchanged, 1)
        assert.match(result.report.outcomes[0].detail, /report mode had not landed/)
        assert.equal(await readFile(path.join(candidate.group, 'content', candidate.fragment), 'utf8'), candidate.oldBody)
        assert.equal(readAdjudication({ groupDir: candidate.group, group: 'node', mode: 'shared-page' }).state.decisions.length, 0)
        assert.deepEqual(canonicalRecordsOf(candidate).map(entry => entry.details.action), ['reject'])
    } finally { await cleanup() }
})

test('a new page accept creates the file and inserts exactly the registration lines', async () => {
    const { root, cleanup } = await temp('adjudicate-newpage-')
    try {
        const newPage = item({
            id: 'cp-new', page: 'Volume/VolumeSnapshot.md', new_page: true,
            target_file: 'VolumeSnapshot.md', channel: 'next', matched_by: 'discovered: VolumeSnapshotManager @ src/Volume.ts:30',
        })
        const fixture = await makeFixture(root, {
            items: [item(), newPage],
            bodies: { 'cp-001': NEW_BODY, 'cp-new': '# VolumeSnapshot\n\nSnapshot API.\n' },
            tipFiles: { 'VolumeManager.md': NEW_BODY },
            extraProjects: { 'shared-docs/node/ledger.json': '{"entries":[]}\n' },
        })
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const result = await run(fixture, reply(fixture, [
            { id: 'cp-001', action: 'accept' },
            { id: 'cp-new', action: 'accept', content_file: 'volume-snapshot.md', channel: 'current' },
        ]))
        assert.equal(resultReport(result).counts.accepted, 1)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'volume-snapshot.md'), 'utf8'), '# VolumeSnapshot\n\nSnapshot API.\n')
        const manualAfter = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        assert.equal(manualAfter, manualBefore.replace(
            '  Volume/VolumeManager.md:\n    file: VolumeManager.md\n\ntransforms:',
            '  Volume/VolumeManager.md:\n    file: VolumeManager.md\n  Volume/VolumeSnapshot.md:\n    file: volume-snapshot.md\n    channel: current\n\ntransforms:',
        ))
        assert.equal(await readFile(path.join(fixture.repo, 'shared-docs', 'node', 'ledger.json'), 'utf8'), '{"entries":[]}\n')
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' }).state.decisions.length, 0)
        const canonical = canonicalRecordsOf(fixture)
        const accepted = canonical.find(entry => entry.proposalId === 'cp-new')
        assert.equal(accepted.details.file, 'volume-snapshot.md')
        assert.equal(accepted.details.channel, 'current')
        assert.equal(accepted.candidateId, 'volume-snapshot.md')
        assert.match(result.confirmation, /Effective channel: `current`/)
    } finally { await cleanup() }
})

test('a later reject removes a new page registered by an earlier accept', async () => {
    const { root, cleanup } = await temp('adjudicate-newpage-revert-')
    try {
        const newPage = item({ id: 'cp-new', page: 'Volume/VolumeSnapshot.md', new_page: true, target_file: 'VolumeSnapshot.md', channel: 'next' })
        const fixture = await makeFixture(root, {
            items: [newPage],
            bodies: { 'cp-new': '# VolumeSnapshot\n\nSnapshot API.\n' },
            tipFiles: {},
        })
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const accepted = await run(fixture, reply(fixture, [{ id: 'cp-new', action: 'accept', content_file: 'volume-snapshot.md' }]))
        assert.equal(accepted.report.counts.accepted, 1)
        assert.ok(fs.existsSync(path.join(fixture.group, 'content', 'volume-snapshot.md')))
        // The PR head moved to the executor's commit; the snapshot's pr_head is its parent.
        const head = git(fixture.repo, ['rev-parse', 'HEAD'])
        const second = await adjudicateProposals({
            workdir: fixture.repo, group: 'node', mode: 'cloud-pages', branch: fixture.branch,
            headSha: head, baseSha: fixture.base, commentId: '102',
            commentBody: reply({ ...fixture }, [{ id: 'cp-new', action: 'reject', reason: 'not a public API' }]),
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'out2'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(second.report.counts.removed, 1)
        assert.equal(fs.existsSync(path.join(fixture.group, 'content', 'volume-snapshot.md')), false)
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        assert.deepEqual(canonicalRecordsOf(fixture).map(entry => entry.details.action), ['accept', 'reject'])
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' }).state.decisions.length, 0)
    } finally { await cleanup() }
})

test('advisory decisions never touch bytes and record only what the design says', async () => {
    const { root, cleanup } = await temp('adjudicate-advisory-')
    try {
        const fixture = await makeFixture(root, { advisoryEntries: [advisory(), advisory({ id: 'cf-002', kind: 'update_metadata' })] })
        const result = await run(fixture, reply(fixture, [
            { id: 'cf-001', action: 'reject', reason: 'not an incompatibility' },
            { id: 'cf-002', action: 'defer' },
        ]))
        assert.equal(resultReport(result).counts.reviewed, 2)
        assert.equal(resultReport(result).counts.deferred, 1)
        assert.equal(resultReport(result).counts.removed, 0)
        assert.equal(result.status, 'applied')
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 1)
        assert.equal(canonical[0].proposalId, 'cf-001')
        assert.equal(canonical[0].details.action, 'reject')
        const decisions = mergedDecisionsOf(fixture)
        assert.deepEqual(decisions.map(entry => entry.id), ['cf-001'])
        assert.equal(decisions[0].action, 'reject')
        // The advisory reject is a suppression key for the lane, not a file revert.
        assert.equal(adjudication.isSuppressed({ group: 'node', mode: 'cloud-pages', decisions }, {
            page: 'Volume/VolumeManager.md', kind: 'flag_cloud_incompatibility',
        }), true)
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' }).state.decisions.length, 0)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), NEW_BODY)
        assert.match(result.confirmation, /suppressed/)
    } finally { await cleanup() }
})

test('an approved upstream marker advisory persists its validated request in the canonical decision (H.9)', async () => {
    const { root, cleanup } = await temp('adjudicate-marker-')
    try {
        const markerRequest = {
            repository: 'milvus-io/web-content',
            file: 'API_Reference/milvus-sdk-node/v3.0.x/Collections/createCollection.md',
            anchor_heading: 'createCollection()',
            proposed_block_id: 'cloud-create-collection',
            transform_draft: { operation: 'add', position: 'after' },
        }
        const fixture = await makeFixture(root, {
            advisoryEntries: [
                advisory({
                    id: 'cf-marker',
                    kind: 'propose_upstream_marker',
                    summary: 'Cloud-only note needs a stable upstream injection point.',
                    upstream_marker_request: markerRequest,
                }),
                advisory({ id: 'cf-plain' }),
            ],
        })
        const result = await run(fixture, reply(fixture, [
            { id: 'cf-marker', action: 'accept' },
            { id: 'cf-plain', action: 'accept' },
        ]))
        assert.equal(result.status, 'applied')
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 2)
        const marker = canonical.find(record => record.proposalId === 'cf-marker')
        assert.equal(marker.stage, 'propose_upstream_marker')
        assert.equal(marker.outcome, 'accepted')
        assert.equal(marker.actor.type, 'human')
        assert.deepEqual(marker.details.upstream_marker_request, markerRequest)
        const plain = canonical.find(record => record.proposalId === 'cf-plain')
        assert.equal(plain.details.upstream_marker_request, undefined)
        // The recorded decision is directly plannable by the delivery helper, end to end.
        const { planMarkerDelivery } = require('../../packages/docs-tooling/src/reference/common/upstream/marker-delivery')
        const plan = planMarkerDelivery({
            decision: marker,
            sourceRepository: 'milvus-io/web-content',
            group: 'node',
            upstreamFileText: '# createCollection()\n\nBody.\n',
        })
        assert.equal(plan.status, 'approved')
        assert.equal(plan.request.proposed_block_id, 'cloud-create-collection')
    } finally { await cleanup() }
})

test('a marker advisory without a request still records, but cannot be planned for delivery', async () => {
    const { root, cleanup } = await temp('adjudicate-marker-norequest-')
    try {
        const fixture = await makeFixture(root, {
            advisoryEntries: [advisory({ id: 'cf-marker', kind: 'propose_upstream_marker' })],
        })
        const result = await run(fixture, reply(fixture, [{ id: 'cf-marker', action: 'accept' }]))
        assert.equal(result.status, 'applied')
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 1)
        const { extractMarkerRequestFromDecision, planMarkerDelivery } = require('../../packages/docs-tooling/src/reference/common/upstream/marker-delivery')
        assert.throws(() => extractMarkerRequestFromDecision(canonical[0]), /repository must be an owner\/repo slug/)
        const record = canonical[0]
        // Fail-closed: an approved decision without a deliverable request can never plan an
        // upstream PR (the batch planner converts the same error into a blocked entry).
        assert.throws(() => planMarkerDelivery({
            decision: record,
            group: 'node',
            upstreamFileText: '# x\n',
        }), /MARKER_REQUEST_INVALID/)
    } finally { await cleanup() }
})

test('a duplicate delivery of the same comment is a no-op', async () => {
    const { root, cleanup } = await temp('adjudicate-idem-')
    try {
        const fixture = await makeFixture(root)
        const body = reply(fixture, [{ id: 'cp-001', action: 'reject', reason: 'no' }])
        const first = await run(fixture, body)
        assert.equal(first.status, 'applied')
        const head = git(fixture.repo, ['rev-parse', 'HEAD'])
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), OLD_BODY)
        const second = await adjudicateProposals({
            workdir: fixture.repo, group: 'node', mode: 'cloud-pages', branch: fixture.branch,
            headSha: head, baseSha: fixture.base, commentId: '101', commentBody: body,
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'out2'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(second.status, 'duplicate')
        assert.equal(second.report.committed, false)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), head)
        assert.match(second.confirmation, /already applied/)
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' }).state.decisions.length, 0)
        assert.equal(canonicalRecordsOf(fixture).length, 1)
    } finally { await cleanup() }
})

test('a reply rendered for an older head is refused after the branch moved', async () => {
    const { root, cleanup } = await temp('adjudicate-stale-head-')
    try {
        const fixture = await makeFixture(root)
        const body = reply(fixture, [{ id: 'cp-001', action: 'reject', reason: 'no' }])
        // A human pushes a commit after the proposal: the snapshot is no longer in the tip.
        await writeFile(path.join(fixture.repo, 'README.md'), 'a human commit\n')
        git(fixture.repo, ['add', '.'])
        git(fixture.repo, ['commit', '--quiet', '-m', 'human'])
        const head = git(fixture.repo, ['rev-parse', 'HEAD'])
        const result = await adjudicateProposals({
            workdir: fixture.repo, group: 'node', mode: 'cloud-pages', branch: fixture.branch,
            headSha: head, baseSha: fixture.base, commentId: '101', commentBody: body,
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'out2'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /is not that commit's child/)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), NEW_BODY)
        assert.equal(result.report.committed, false)
        // The rejection carries the current template so the reviewer can repost it in one step.
        assert.match(result.confirmation, /cloud-proposals-adjudication begin/)
        assert.match(result.confirmation, /^The proposal reply could not be applied/)
    } finally { await cleanup() }
})

test('a stale proposals hash, an unknown id and a bad channel reject the whole command', async () => {
    const { root, cleanup } = await temp('adjudicate-invalid-')
    try {
        const fixture = await makeFixture(root)
        const stale = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'accept' }], { proposals_sha256: 'f'.repeat(64) }))
        assert.equal(stale.status, 'rejected')
        assert.match(stale.report.problems.join(' '), /does not match this pull request's proposals/)

        const unknown = await run(fixture, reply(fixture, [
            { id: 'cp-001', action: 'accept' },
            { id: 'cp-999', action: 'accept' },
        ]))
        assert.equal(unknown.status, 'rejected')
        assert.match(unknown.report.problems.join(' '), /cp-999/)

        const noReason = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'reject' }]))
        assert.equal(noReason.status, 'rejected')
        assert.match(noReason.report.problems.join(' '), /reason is required/)

        const status = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'approve' }]))
        assert.equal(status.status, 'rejected')
        assert.match(status.report.problems.join(' '), /action must be one of/)

        const newPage = await makeFixture(path.join(root, 'new'), {
            items: [item({ id: 'cp-new', page: 'A/New.md', new_page: true, target_file: 'New.md', channel: 'next' })],
            bodies: { 'cp-new': '# New\n' },
            tipFiles: {},
        })
        const missingFile = await adjudicateProposals({
            workdir: newPage.repo, group: 'node', mode: 'cloud-pages', branch: newPage.branch,
            headSha: newPage.head, baseSha: newPage.base, commentId: '201',
            commentBody: reply(newPage, [{ id: 'cp-new', action: 'accept' }]),
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'out3'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(missingFile.status, 'rejected')
        assert.match(missingFile.report.problems.join(' '), /content_file is required/)

        const both = await adjudicateProposals({
            workdir: newPage.repo, group: 'node', mode: 'cloud-pages', branch: newPage.branch,
            headSha: newPage.head, baseSha: newPage.base, commentId: '202',
            commentBody: reply(newPage, [{ id: 'cp-new', action: 'accept', content_file: 'new.md', channel: 'both' }]),
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'out4'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(both.status, 'rejected')
        assert.match(both.report.problems.join(' '), /both.*absent declaration/)
        assert.equal(git(newPage.repo, ['rev-parse', 'HEAD']), newPage.head)
    } finally { await cleanup() }
})

test('a command with no snapshot, and a comment by the executor itself, are refused', async () => {
    const { root, cleanup } = await temp('adjudicate-nosnapshot-')
    try {
        const repo = path.join(root, 'repo')
        await mkdir(path.join(repo, 'shared-docs', 'node', 'content'), { recursive: true })
        await writeFile(path.join(repo, 'shared-docs', 'node', 'manual.yaml'), BASE_MANUAL)
        git(repo, ['init', '--quiet', '--initial-branch=master'])
        git(repo, ['add', '.'])
        git(repo, ['commit', '--quiet', '-m', 'base'])
        const head = git(repo, ['rev-parse', 'HEAD'])
        const result = await adjudicateProposals({
            workdir: repo, group: 'node', mode: 'cloud-pages', branch: BRANCH,
            headSha: head, baseSha: head, commentId: '1',
            commentBody: `${adjudication.REPLY_BLOCK_BEGIN}\n{}\n${adjudication.REPLY_BLOCK_END}\n`,
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'out'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /no adjudication snapshot/)
    } finally { await cleanup() }
})

test('the gate CLI prints a machine-readable verdict', async () => {
    const { root, cleanup } = await temp('adjudicate-cli-')
    try {
        const script = path.join(__dirname, 'shared-docs-adjudicate-proposals.js')
        const invoke = extra => execFileSync(process.execPath, [script, 'gate',
            '--branch', BRANCH, '--comment-author', 'alice', '--comment-type', 'User',
            '--head-repository', 'zilliztech/zdoc', '--repository', 'zilliztech/zdoc',
            ...extra], { encoding: 'utf8', env: { ...process.env, SHARED_DOCS_ADJUDICATION_ALLOWLIST: '' } })
        const disabled = JSON.parse(invoke([]))
        assert.equal(disabled.proceed, false)
        assert.match(disabled.reason, /not configured/)
        const allowed = JSON.parse(invoke(['--allowlist', 'alice']))
        assert.equal(allowed.mode, 'cloud-pages')
        assert.equal(allowed.group, 'node')
        assert.equal(allowed.concurrency_group, 'shared-docs-group-node')
    } finally { await cleanup() }
})
test('staging-mode reject of a new page whose bytes are in the branch removes the file', async () => {
    const { root, cleanup } = await temp('adjudicate-newpage-staged-reject-')
    try {
        const body = '# VolumeSnapshot\n\nSnapshot API.\n'
        const newPage = item({ id: 'cp-new', page: 'Volume/VolumeSnapshot.md', new_page: true, target_file: 'VolumeSnapshot.md', channel: 'next' })
        const fixture = await makeFixture(root, {
            items: [newPage],
            bodies: { 'cp-new': body },
            // The lane writes a new page's bytes into the candidate branch; only the
            // registration is missing. A reject must take those bytes back out.
            tipFiles: { 'VolumeSnapshot.md': body },
        })
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const target = path.join(fixture.group, 'content', 'VolumeSnapshot.md')
        assert.equal(fs.existsSync(target), true)
        const result = await run(fixture, reply(fixture, [{ id: 'cp-new', action: 'reject', reason: 'not needed' }]))
        assert.equal(resultReport(result).counts.removed, 1, JSON.stringify(resultReport(result).outcomes))
        assert.equal(fs.existsSync(target), false)
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
    } finally { await cleanup() }
})

test('staging-mode defer of a new page records only the canonical decision', async () => {
    const { root, cleanup } = await temp('adjudicate-newpage-defer-')
    try {
        const newPage = item({ id: 'cp-new', page: 'Volume/VolumeSnapshot.md', new_page: true, target_file: 'VolumeSnapshot.md', channel: 'next' })
        const fixture = await makeFixture(root, {
            items: [newPage],
            bodies: { 'cp-new': '# VolumeSnapshot\n\nSnapshot API.\n' },
            tipFiles: {},
        })
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const result = await run(fixture, reply(fixture, [{ id: 'cp-new', action: 'defer' }]))
        assert.equal(resultReport(result).counts.deferred, 1)
        assert.equal(resultReport(result).counts.removed, 0)
        assert.equal(fs.existsSync(path.join(fixture.group, 'content', 'volume-snapshot.md')), false)
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 1)
        assert.equal(canonical[0].outcome, 'deferred')
        assert.equal(canonical[0].details.legacy.base_pin, SHA('c'))
        assert.equal(canonical[0].details.legacy.head_pin, SHA('d'))
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' }).state.decisions.length, 0)
        const deferred = adjudication.deferredEntries({ group: 'node', mode: 'cloud-pages', decisions: mergedDecisionsOf(fixture) })
        assert.equal(deferred.length, 1)
        assert.equal(deferred[0].page, 'Volume/VolumeSnapshot.md')
        assert.equal(deferred[0].base_pin, SHA('c'))
    } finally { await cleanup() }
})

test('the committed command is pushed to the candidate branch non-forcefully', async () => {
    const { root, cleanup } = await temp('adjudicate-push-')
    try {
        const fixture = await makeFixture(root)
        const remote = path.join(root, 'remote.git')
        git(root, ['init', '--quiet', '--bare', remote])
        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'reject', reason: 'no' }]), { push: true, remote })
        assert.equal(resultReport(result).pushed, true)
        assert.equal(resultReport(result).committed, true)
        const head = git(fixture.repo, ['rev-parse', 'HEAD'])
        assert.equal(git(remote, ['rev-parse', `refs/heads/${fixture.branch}`]), head)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), OLD_BODY)
    } finally { await cleanup() }
})

// ---------------------------------------------------------------------------------------
// Schema v2: L1 pending upstream additions / manual_items
// ---------------------------------------------------------------------------------------

const L1_PAGE = 'Client/NewPage.md'
const L1_META = { description: 'Adds a new page.', keywords: ['newPage', 'sdk'], sidebar_position: 3 }
const MANUAL_WITH_PENDING = [
    '# Hand-maintained manual.',
    'schema_version: 1',
    'source:',
    '  dir: "API_Reference/node"',
    '',
    'publish:',
    '  manual: node',
    '',
    'exclude:',
    `  - ${L1_PAGE}`,
    '  - Client/Other.md',
    '',
].join('\n')
const L1_LEDGER = `${JSON.stringify({
    schema_version: 1,
    entries: [{
        file: L1_PAGE,
        first_seen_pin: SHA('c'),
        first_seen_at: '2026-12-20',
        classification: 'deferred',
        reason: 'Upstream addition staged behind an exclude entry.',
        owner: 'shared-docs-manual-lane',
        decided_at: '2026-12-20',
        proposal: { action: 'adopt', reason: 'Public reference page.', metadata_draft: L1_META },
    }],
}, null, 2)}\n`

const manualItemL1 = overrides => ({
    id: adjudication.manualItemId({ kind: 'adopt_new_page', page: L1_PAGE }),
    page: L1_PAGE,
    kind: 'adopt_new_page',
    summary: 'Public reference page.',
    recommended_action: 'accept',
    action_options: ['accept', 'reject', 'defer'],
    metadata_draft: L1_META,
    evidence: [{ source: 'ledger.json', ref: `${L1_PAGE} (deferred)` }],
    base_pin: SHA('c'),
    head_pin: SHA('d'),
    manual_sha256: adjudication.sha256Hex(MANUAL_WITH_PENDING),
    ...overrides,
})

async function makeL1Fixture(root, { manualItems = [manualItemL1()], ledger = L1_LEDGER, extra = {} } = {}) {
    return makeFixture(root, {
        mode: 'shared-page',
        staged: true,
        items: [],
        advisoryEntries: [],
        bodies: {},
        baseManual: MANUAL_WITH_PENDING,
        extraProjects: { 'shared-docs/node/ledger.json': ledger },
        manualItems,
        ...extra,
    })
}

const ledgerEntryOf = (fixture, page = L1_PAGE) => JSON.parse(fs.readFileSync(path.join(fixture.group, 'ledger.json'), 'utf8')).entries.find(entry => entry.file === page)

test('L1 accept with metadata_draft removes exclude, writes metadata via the shared applier, proves the build and records canonical', async () => {
    const { root, cleanup } = await temp('adjudicate-l1-accept-')
    try {
        const item = manualItemL1({ placement: { group: 'node', page: L1_PAGE, mode: 'cloud_page', reasons: ['fits this group'] } })
        const fixture = await makeL1Fixture(root, { manualItems: [item] })
        const template = adjudication.renderAdjudicationTemplate(fixture.snapshot)
        assert.match(template, /## Pending upstream additions — manual.yaml/)
        assert.match(template, /Placement suggestion: node\/Client\/NewPage\.md \(cloud_page\)/)
        let proves = 0
        const result = await run(fixture, reply(fixture, [{ id: item.id, action: 'accept' }]), {
            mode: 'shared-page',
            actor: 'alice',
            buildProver: () => { proves += 1; return okBuild() },
        })
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        assert.equal(resultReport(result).counts.accepted, 1)
        assert.equal(resultReport(result).committed, true)
        assert.equal(proves, 1)
        const manualAfter = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        assert.doesNotMatch(manualAfter, new RegExp(`- ${L1_PAGE.replace(/[.]/g, '\\.')}`))
        assert.match(manualAfter, /  - Client\/Other\.md/)
        assert.match(manualAfter, /metadata:\n  Client\/NewPage\.md:\n    description: "Adds a new page\."\n    keywords:\n      - "newPage"\n      - "sdk"\n    sidebar_position: 3/)
        // Legacy ledger.json is frozen: the accepted page's entry stays deferred; canonical is truth.
        assert.equal(ledgerEntryOf(fixture).classification, 'deferred')
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'shared-page' }).state.decisions.length, 0)
        const decisions = mergedDecisionsOf(fixture, 'shared-page')
        assert.equal(decisions.length, 1)
        assert.equal(decisions[0].action, 'accept')
        assert.equal(decisions[0].kind, 'adopt_new_page')
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 1)
        assert.equal(canonical[0].outcome, 'accepted')
        assert.equal(canonical[0].stage, 'adopt_new_page')
        assert.equal(canonical[0].scope, 'node')
        assert.equal(canonical[0].proposalId, item.id)
        assert.equal(canonical[0].candidateId, L1_PAGE)
        assert.match(canonical[0].inputHash, /^[a-f0-9]{64}$/)
        assert.equal(canonical[0].details.metadata.description, 'Adds a new page.')
        assert.equal(canonical[0].details.legacy.comment_id, '101')
        assert.equal(canonical[0].actor.id, 'alice')
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD^']), fixture.head)
        assert.match(result.confirmation, /written and the exclusion removed/)

        // Re-delivering the same comment is a no-op and does not duplicate the canonical record.
        const head = git(fixture.repo, ['rev-parse', 'HEAD'])
        const duplicate = await adjudicateProposals({
            workdir: fixture.repo, group: 'node', mode: 'shared-page', branch: fixture.branch,
            headSha: head, baseSha: fixture.base, commentId: '101',
            commentBody: reply(fixture, [{ id: item.id, action: 'accept' }]),
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'out-dup'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(duplicate.status, 'duplicate')
        assert.equal(duplicate.report.committed, false)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), head)
        assert.equal(canonicalRecordsOf(fixture).length, 1)
    } finally { await cleanup() }
})

test('L1 accept without metadata_draft stays pending with no partial write', async () => {
    const { root, cleanup } = await temp('adjudicate-l1-nometa-')
    try {
        const item = manualItemL1({ metadata_draft: undefined })
        const fixture = await makeL1Fixture(root, { manualItems: [item] })
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const ledgerBefore = await readFile(path.join(fixture.group, 'ledger.json'), 'utf8')
        const headBefore = git(fixture.repo, ['rev-parse', 'HEAD'])
        const result = await run(fixture, reply(fixture, [{ id: item.id, action: 'accept' }]), { mode: 'shared-page' })
        assert.equal(result.status, 'applied')
        assert.equal(resultReport(result).counts.pending, 1)
        assert.equal(resultReport(result).counts.accepted, 0)
        assert.equal(resultReport(result).committed, false)
        assert.equal(resultReport(result).outcomes[0].outcome, 'pending')
        assert.equal(resultReport(result).outcomes[0].pending_reason, 'metadata_required')
        assert.equal(resultReport(result).outcomes[0].needs_metadata, true)
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        assert.equal(await readFile(path.join(fixture.group, 'ledger.json'), 'utf8'), ledgerBefore)
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'shared-page' }).state.decisions.length, 0)
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), headBefore)
        assert.match(result.confirmation, /pending 1/)
        assert.match(result.confirmation, /metadata_required/)
    } finally { await cleanup() }
})

test('L1 reject keeps the page excluded, records suppression in canonical and leaves legacy files frozen', async () => {
    const { root, cleanup } = await temp('adjudicate-l1-reject-')
    try {
        const item = manualItemL1()
        const fixture = await makeL1Fixture(root, { manualItems: [item] })
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const ledgerBefore = await readFile(path.join(fixture.group, 'ledger.json'), 'utf8')
        const result = await run(fixture, reply(fixture, [{ id: item.id, action: 'reject', reason: 'internal utility page' }]), { mode: 'shared-page' })
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        assert.equal(resultReport(result).counts.reviewed, 1)
        assert.equal(resultReport(result).outcomes[0].outcome, 'suppressed')
        assert.equal(resultReport(result).committed, true)
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        assert.equal(await readFile(path.join(fixture.group, 'ledger.json'), 'utf8'), ledgerBefore)
        const ledger = ledgerEntryOf(fixture)
        assert.equal(ledger.classification, 'deferred')
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'shared-page' }).state.decisions.length, 0)
        const state = { group: 'node', mode: 'shared-page', decisions: mergedDecisionsOf(fixture, 'shared-page') }
        assert.equal(state.decisions[0].action, 'reject')
        assert.equal(adjudication.isSuppressed(state, { page: L1_PAGE, kind: 'adopt_new_page' }), true)
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 1)
        assert.equal(canonical[0].outcome, 'rejected')
        assert.equal(canonical[0].stage, 'adopt_new_page')
        assert.equal(canonical[0].reason, 'internal utility page')
        // A re-run of the snapshot builder drops the rejected page via canonical suppression.
        const reproposed = buildManualSnapshotItems({
            groupDir: fixture.group, group: 'node', manualText: manualBefore,
            ledgerText: fs.readFileSync(path.join(fixture.group, 'ledger.json'), 'utf8'),
            laneReport: { addedPending: [L1_PAGE], from: SHA('c'), to: SHA('d') },
            state,
        })
        assert.deepEqual(reproposed, [])
    } finally { await cleanup() }
})

test('the L1 accept transition clears the pending set: a later revival run proposes nothing', async () => {
    const { root, cleanup } = await temp('adjudicate-l1-accept-revival-')
    try {
        const item = manualItemL1()
        const fixture = await makeL1Fixture(root, { manualItems: [item] })
        const result = await run(fixture, reply(fixture, [{ id: item.id, action: 'accept' }]), {
            mode: 'shared-page', buildProver: okBuild,
        })
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        const manualAfter = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        assert.doesNotMatch(manualAfter, new RegExp(`- ${L1_PAGE.replace(/[.]/g, '\\.')}`))
        // PR-12: the revival pass on the next up-to-date scheduled run reads the merged
        // canonical state and the adopted manual. The accepted page is neither suppressed nor
        // excluded any more, so the pending set is empty and no revival candidate is written —
        // without editing the frozen legacy ledger.
        const state = { group: 'node', mode: 'shared-page', decisions: mergedDecisionsOf(fixture, 'shared-page') }
        assert.equal(state.decisions[0].action, 'accept')
        const revived = buildManualSnapshotItems({
            groupDir: fixture.group, group: 'node', manualText: manualAfter,
            ledgerText: fs.readFileSync(path.join(fixture.group, 'ledger.json'), 'utf8'),
            laneReport: { addedPending: [], from: SHA('d'), to: SHA('d') },
            state,
        })
        assert.deepEqual(revived, [])
    } finally { await cleanup() }
})

test('L1 defer keeps the page excluded, preserves the source range and re-proposes next round', async () => {
    const { root, cleanup } = await temp('adjudicate-l1-defer-')
    try {
        const item = manualItemL1()
        const fixture = await makeL1Fixture(root, { manualItems: [item] })
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const result = await run(fixture, reply(fixture, [{ id: item.id, action: 'defer' }]), { mode: 'shared-page' })
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        assert.equal(resultReport(result).counts.deferred, 1)
        assert.equal(resultReport(result).outcomes[0].outcome, 'deferred')
        assert.equal(resultReport(result).committed, true)
        assert.match(resultReport(result).outcomes[0].detail, /source range/)
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        assert.equal(ledgerEntryOf(fixture).classification, 'deferred')
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'shared-page' }).state.decisions.length, 0)
        const state = { group: 'node', mode: 'shared-page', decisions: mergedDecisionsOf(fixture, 'shared-page') }
        assert.equal(state.decisions[0].base_pin, SHA('c'))
        assert.equal(state.decisions[0].head_pin, SHA('d'))
        const deferred = adjudication.deferredEntries(state)
        assert.equal(deferred.length, 1)
        assert.equal(deferred[0].page, L1_PAGE)
        assert.equal(deferred[0].base_pin, SHA('c'))
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical[0].outcome, 'deferred')
        assert.equal(canonical[0].details.legacy.base_pin, SHA('c'))
        // Even when the lane report carries a later range, the deferred range is preserved and
        // the item is re-proposed with its metadata draft intact.
        const reproposed = buildManualSnapshotItems({
            groupDir: fixture.group, group: 'node', manualText: manualBefore,
            ledgerText: fs.readFileSync(path.join(fixture.group, 'ledger.json'), 'utf8'),
            laneReport: { addedPending: [L1_PAGE], from: SHA('e'), to: SHA('f') },
            state,
        })
        assert.equal(reproposed.length, 1)
        assert.equal(reproposed[0].base_pin, SHA('c'))
        assert.equal(reproposed[0].head_pin, SHA('d'))
        assert.equal(reproposed[0].metadata_draft.description, 'Adds a new page.')
    } finally { await cleanup() }
})

test('cross-group placement is advisory only: template defers it and accept stays pending without writes', async () => {
    const { root, cleanup } = await temp('adjudicate-l1-placement-')
    try {
        const item = manualItemL1({ placement: { group: 'rust', mode: 'exclude', reasons: ['belongs to another group'] } })
        const fixture = await makeL1Fixture(root, { manualItems: [item] })
        const template = adjudication.renderAdjudicationTemplate(fixture.snapshot)
        assert.match(template, /cross-group — advisory only, not executed/)
        assert.match(template, new RegExp(`"id": "${item.id}",\\n\\s+"action": "defer"`))
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const headBefore = git(fixture.repo, ['rev-parse', 'HEAD'])
        const result = await run(fixture, reply(fixture, [{ id: item.id, action: 'accept' }]), { mode: 'shared-page' })
        assert.equal(result.status, 'applied')
        assert.equal(resultReport(result).counts.pending, 1)
        assert.equal(resultReport(result).outcomes[0].pending_reason, 'cross_group_placement')
        assert.equal(resultReport(result).committed, false)
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), headBefore)
    } finally { await cleanup() }
})

test('L1 accept build failure rolls every byte back and records nothing', async () => {
    const { root, cleanup } = await temp('adjudicate-l1-rollback-')
    try {
        const item = manualItemL1()
        const fixture = await makeL1Fixture(root, { manualItems: [item] })
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const ledgerBefore = await readFile(path.join(fixture.group, 'ledger.json'), 'utf8')
        const snapshotBefore = await readFile(fixture.snapshotPath, 'utf8')
        const headBefore = git(fixture.repo, ['rev-parse', 'HEAD'])
        const result = await run(fixture, reply(fixture, [{ id: item.id, action: 'accept' }]), {
            mode: 'shared-page', buildProver: failBuild,
        })
        assert.equal(result.status, 'applied')
        assert.equal(resultReport(result).counts.failed, 1)
        assert.match(resultReport(result).outcomes[0].detail, /build failed/)
        assert.equal(resultReport(result).committed, false)
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        assert.equal(await readFile(path.join(fixture.group, 'ledger.json'), 'utf8'), ledgerBefore)
        assert.equal(await readFile(fixture.snapshotPath, 'utf8'), snapshotBefore)
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'shared-page' }).state.decisions.length, 0)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), headBefore)
    } finally { await cleanup() }
})

test('L2 new page accept applies a metadata_draft suggestion and rejects a cross-group placement without writes', async () => {
    const { root, cleanup } = await temp('adjudicate-l2-metadata-')
    try {
        const newPage = item({
            id: 'cp-new', page: 'Volume/VolumeSnapshot.md', new_page: true,
            target_file: 'VolumeSnapshot.md', channel: 'next',
            metadata_draft: { description: 'Snapshot API.', keywords: ['snapshot'], sidebar_position: 4 },
            placement: { group: 'node', mode: 'cloud_page', reasons: ['same group'] },
        })
        const fixture = await makeFixture(root, {
            items: [newPage],
            bodies: { 'cp-new': '# VolumeSnapshot\n\nSnapshot API.\n' },
            tipFiles: {},
        })
        let proves = 0
        const result = await run(fixture, reply(fixture, [{ id: 'cp-new', action: 'accept', content_file: 'volume-snapshot.md' }]), {
            mode: 'cloud-pages', buildProver: () => { proves += 1; return okBuild() },
        })
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        assert.equal(resultReport(result).counts.accepted, 1)
        assert.equal(proves, 1)
        const manualAfter = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        assert.match(manualAfter, /  Volume\/VolumeSnapshot\.md:\n    file: volume-snapshot\.md\n    channel: next/)
        assert.match(manualAfter, /metadata:\n  Volume\/VolumeSnapshot\.md:\n    description: "Snapshot API\."\n    keywords:\n      - "snapshot"\n    sidebar_position: 4/)
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 1)
        assert.equal(canonical[0].details.metadata.description, 'Snapshot API.')
        assert.equal(readAdjudication({ groupDir: fixture.group, group: 'node', mode: 'cloud-pages' }).state.decisions.length, 0)

        const crossRoot = path.join(root, 'cross')
        await mkdir(crossRoot, { recursive: true })
        const crossPage = item({
            id: 'cp-cross', page: 'Volume/VolumeCross.md', new_page: true,
            target_file: 'VolumeCross.md', channel: 'next',
            metadata_draft: { description: 'Cross group.' },
            placement: { group: 'rust', mode: 'cloud_page', reasons: ['other group'] },
        })
        const crossFixture = await makeFixture(crossRoot, {
            items: [crossPage],
            bodies: { 'cp-cross': '# VolumeCross\n\nCross.\n' },
            tipFiles: {},
        })
        const manualBefore = await readFile(path.join(crossFixture.group, 'manual.yaml'), 'utf8')
        const pending = await run(crossFixture, reply(crossFixture, [{ id: 'cp-cross', action: 'accept', content_file: 'volume-cross.md' }]), { mode: 'cloud-pages' })
        assert.equal(pending.report.counts.pending, 1)
        assert.equal(pending.report.outcomes[0].pending_reason, 'cross_group_placement')
        assert.equal(pending.report.committed, false)
        assert.equal(await readFile(path.join(crossFixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        assert.equal(fs.existsSync(path.join(crossFixture.group, 'content', 'volume-cross.md')), false)
        assert.equal(canonicalRecordsOf(crossFixture).length, 0)
    } finally { await cleanup() }
})

test('legacy v1 snapshots stay readable and keep their schema version while decisions land only in canonical', async () => {
    const { root, cleanup } = await temp('adjudicate-v1-compat-')
    try {
        const fixture = await makeFixture(root, {
            snapshotTransform: snapshot => ({
                ...snapshot,
                schema_version: 1,
                proposals_sha256: adjudication.computeProposalsSha256({ items: snapshot.items, advisory: snapshot.advisory }),
            }),
        })
        assert.equal(fixture.snapshot.schema_version, 1)
        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'reject', reason: 'no' }]))
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        assert.equal(resultReport(result).counts.removed, 1)
        const written = JSON.parse(await readFile(fixture.snapshotPath, 'utf8'))
        assert.equal(written.schema_version, 1)
        assert.equal(written.manual_items, undefined)
        assert.equal(written.pr_head, fixture.head)
        assert.equal(written.decisions.length, 0)
        assert.equal(canonicalRecordsOf(fixture).length, 1)
    } finally { await cleanup() }
})


// ---------------------------------------------------------------------------------------
// PR-4: canonical decisions, frozen legacy files, target leases and atomic rollback
// ---------------------------------------------------------------------------------------

test('canonical decisions append while legacy snapshot decisions[] and ledger.json stay byte-frozen', async () => {
    const { root, cleanup } = await temp('adjudicate-legacy-frozen-')
    try {
        const legacyDecision = {
            comment_id: '90', decided_at: '2026-12-01T00:00:00.000Z',
            proposals_sha256: 'f'.repeat(64), pr_head: SHA('a'), id: 'cp-old',
            page: 'Volume/Old.md', kind: 'update_cloud_page', action: 'reject', reason: 'superseded',
        }
        const fixture = await makeFixture(root, {
            decisions: [legacyDecision],
            extraProjects: { 'shared-docs/node/ledger.json': '{"schema_version":1,"entries":[]}\n' },
        })
        const snapshotBefore = JSON.parse(await readFile(fixture.snapshotPath, 'utf8'))
        const ledgerBefore = await readFile(path.join(fixture.group, 'ledger.json'), 'utf8')
        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'accept' }]))
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        const snapshotAfter = JSON.parse(await readFile(fixture.snapshotPath, 'utf8'))
        assert.equal(snapshotAfter.pr_head, fixture.head)
        assert.deepEqual(snapshotAfter.decisions, snapshotBefore.decisions)
        assert.equal(snapshotAfter.decisions.length, 1)
        assert.equal(await readFile(path.join(fixture.group, 'ledger.json'), 'utf8'), ledgerBefore)
        const canonical = canonicalRecordsOf(fixture)
        assert.equal(canonical.length, 1)
        assert.equal(canonical[0].proposalId, 'cp-001')
        assert.deepEqual(mergedDecisionsOf(fixture).map(entry => entry.id).sort(), ['cp-001', 'cp-old'])
    } finally { await cleanup() }
})

test('report-mode accept refuses a target edited after the proposal without overwriting it', async () => {
    const { root, cleanup } = await temp('adjudicate-report-target-drift-')
    try {
        const candidate = await makeReportCandidate(root)
        const target = path.join(candidate.group, 'content', candidate.fragment)
        const edited = '# Fragment\n\nA human edit after the proposal.\n'
        await writeFile(target, edited)
        const snapshotBefore = await readFile(candidate.snapshotPath, 'utf8')
        const headBefore = git(candidate.repo, ['rev-parse', 'HEAD'])
        const result = await adjudicateProposals({
            workdir: candidate.repo, group: 'node', mode: 'shared-page',
            branch: MANUAL_BRANCH, headSha: candidate.tip, baseSha: candidate.base, commentId: '304',
            commentBody: reply({ snapshot: candidate.snapshot }, [{ id: 'cp-001', action: 'accept' }]),
            upstreamRepo: '.', devPath: '.', outDir: path.join(root, 'adj-drift'),
            commit: true, decidedAt: DECIDED_AT, buildProver: okBuild,
        })
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /changed after the proposal.*sha256 mismatch/)
        assert.equal(await readFile(target, 'utf8'), edited)
        assert.equal(canonicalRecordsOf(candidate).length, 0)
        assert.equal(await readFile(candidate.snapshotPath, 'utf8'), snapshotBefore)
        assert.equal(git(candidate.repo, ['rev-parse', 'HEAD']), headBefore)
    } finally { await cleanup() }
})

test('new-page accept refuses an existing content file with different bytes', async () => {
    const { root, cleanup } = await temp('adjudicate-newpage-drift-')
    try {
        const newPage = item({ id: 'cp-new', page: 'Volume/VolumeSnapshot.md', new_page: true, target_file: 'VolumeSnapshot.md', channel: 'next' })
        const fixture = await makeFixture(root, {
            items: [newPage],
            bodies: { 'cp-new': '# VolumeSnapshot\n\nSnapshot API.\n' },
            baseFiles: { 'VolumeManager.md': OLD_BODY, 'volume-snapshot.md': '# VolumeSnapshot\n\nHuman file.\n' },
            tipFiles: {},
        })
        const headBefore = git(fixture.repo, ['rev-parse', 'HEAD'])
        const result = await run(fixture, reply(fixture, [{ id: 'cp-new', action: 'accept', content_file: 'volume-snapshot.md' }]))
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /sha256 mismatch|changed after the proposal/)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'volume-snapshot.md'), 'utf8'), '# VolumeSnapshot\n\nHuman file.\n')
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), headBefore)
    } finally { await cleanup() }
})

test('L1 accept with a stale manual.yaml hash is refused before any write', async () => {
    const { root, cleanup } = await temp('adjudicate-l1-stale-manual-')
    try {
        const item = manualItemL1()
        const fixture = await makeL1Fixture(root, { manualItems: [item] })
        const manualPath = path.join(fixture.group, 'manual.yaml')
        const edited = `${await readFile(manualPath, 'utf8')}# changed after proposal\n`
        await writeFile(manualPath, edited)
        const ledgerBefore = await readFile(path.join(fixture.group, 'ledger.json'), 'utf8')
        const headBefore = git(fixture.repo, ['rev-parse', 'HEAD'])
        const result = await run(fixture, reply(fixture, [{ id: item.id, action: 'accept' }]), { mode: 'shared-page' })
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /manual\.yaml.*sha256 mismatch|changed after the proposal/)
        assert.equal(await readFile(manualPath, 'utf8'), edited)
        assert.equal(await readFile(path.join(fixture.group, 'ledger.json'), 'utf8'), ledgerBefore)
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), headBefore)
    } finally { await cleanup() }
})

test('same-group base drift on a touched target is refused fail-closed', async () => {
    const { root, cleanup } = await temp('adjudicate-base-drift-')
    try {
        const fixture = await makeFixture(root)
        git(fixture.repo, ['checkout', '--quiet', '-b', 'base-advance', fixture.base])
        await writeFile(path.join(fixture.group, 'content', 'VolumeManager.md'), '# VolumeManager\n\nAnother PR landed.\n')
        git(fixture.repo, ['add', '.'])
        git(fixture.repo, ['commit', '--quiet', '-m', 'advance base'])
        const advancedBase = git(fixture.repo, ['rev-parse', 'HEAD'])
        git(fixture.repo, ['checkout', '--quiet', 'master'])
        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'reject', reason: 'no' }]), { baseSha: advancedBase })
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /changed on the pull request base/)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), NEW_BODY)
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), fixture.head)
    } finally { await cleanup() }
})

test('a canonical store conflict fails closed and rolls back every file before committing', async () => {
    const { root, cleanup } = await temp('adjudicate-canonical-conflict-')
    try {
        const fixture = await makeFixture(root)
        const inputHash = adjudication.sha256Hex(JSON.stringify({
            format: 'shared-docs-adjudication', group: 'node', mode: 'cloud-pages',
            comment_id: '101', proposals_sha256: fixture.snapshot.proposals_sha256, pr_head: fixture.head,
            id: 'cp-001', action: 'accept', page: 'Volume/VolumeManager.md', kind: 'update_cloud_page',
            target_file: 'VolumeManager.md', content_file: null, channel: null,
            base_pin: null, head_pin: null, metadata: null, ordinal: 0,
        }))
        recordSharedDocsDecision({
            groupDir: fixture.group, group: 'node', kind: 'update_cloud_page',
            page: 'Volume/VolumeManager.md', targetFile: 'VolumeManager.md',
            outcome: 'rejected', actor: { type: 'human', id: 'earlier-reviewer' },
            reason: 'conflicting prior record for the same revision', proposalId: 'cp-001',
            candidateId: 'VolumeManager.md', inputHash, decidedAt: DECIDED_AT,
            details: { action: 'reject' },
        })
        const canonicalBefore = await readFile(path.join(fixture.group, 'decisions.jsonl'), 'utf8')
        const snapshotBefore = await readFile(fixture.snapshotPath, 'utf8')
        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'accept' }]))
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /canonical decision record could not be written/)
        assert.match(result.report.problems.join(' '), /DECISION_STORE_CONFLICT/)
        assert.equal(await readFile(path.join(fixture.group, 'decisions.jsonl'), 'utf8'), canonicalBefore)
        assert.equal(await readFile(fixture.snapshotPath, 'utf8'), snapshotBefore)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), NEW_BODY)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), fixture.head)
    } finally { await cleanup() }
})

test('conflicting target operations inside one command are refused before any write', async () => {
    const { root, cleanup } = await temp('adjudicate-conflict-')
    try {
        const fixture = await makeFixture(root, {
            items: [
                item(),
                item({ id: 'cp-002', page: 'Volume/Other.md', target_file: 'VolumeManager.md', channel: 'current' }),
            ],
            bodies: { 'cp-001': NEW_BODY, 'cp-002': '# VolumeManager\n\nConflicting body.\n' },
            tipFiles: { 'VolumeManager.md': NEW_BODY },
        })
        const snapshotBefore = await readFile(fixture.snapshotPath, 'utf8')
        const result = await run(fixture, reply(fixture, [
            { id: 'cp-001', action: 'reject', reason: 'first' },
            { id: 'cp-002', action: 'reject', reason: 'second' },
        ]))
        assert.equal(result.status, 'rejected')
        assert.match(result.report.problems.join(' '), /conflicting decisions in this command target content\/VolumeManager\.md/)
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), NEW_BODY)
        assert.equal(await readFile(fixture.snapshotPath, 'utf8'), snapshotBefore)
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), fixture.head)
    } finally { await cleanup() }
})

test('legacy ledger files stay readable and byte-frozen while new decisions land only in canonical', async () => {
    const { root, cleanup } = await temp('adjudicate-legacy-readable-')
    try {
        const legacyLedger = `${JSON.stringify({
            schema_version: 1,
            entries: [{
                file: 'Client/Legacy.md',
                first_seen_pin: SHA('c'),
                first_seen_at: '2026-12-01',
                classification: 'deferred',
                reason: 'Legacy deferred page.',
                owner: 'shared-docs-manual-lane',
                decided_at: '2026-12-01',
            }],
        }, null, 2)}\n`
        const fixture = await makeFixture(root, {
            extraProjects: { 'shared-docs/node/ledger.json': legacyLedger },
        })
        const before = await readFile(path.join(fixture.group, 'ledger.json'), 'utf8')
        const viewBefore = readSharedDocsDecisions({ groupDir: fixture.group, group: 'node' })
        assert.ok(viewBefore.legacy.some(entry => entry.format === 'shared-docs-ledger'))
        assert.ok(viewBefore.records.some(record => record.proposalId === 'shared-ledger:Client/Legacy.md'))

        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'accept' }]))
        assert.equal(result.status, 'applied', JSON.stringify(result.report))
        assert.equal(await readFile(path.join(fixture.group, 'ledger.json'), 'utf8'), before)
        const viewAfter = readSharedDocsDecisions({ groupDir: fixture.group, group: 'node' })
        assert.ok(viewAfter.legacy.some(entry => entry.format === 'shared-docs-ledger'))
        assert.ok(viewAfter.records.some(record => record.proposalId === 'shared-ledger:Client/Legacy.md'))
        // Canonical receives only the new decision; the legacy ledger remains a read-only input.
        assert.equal(canonicalRecordsOf(fixture).length, 1)
        assert.equal(canonicalRecordsOf(fixture)[0].proposalId, 'cp-001')
    } finally { await cleanup() }
})

test('L2 new-page accept build failure removes the created file and rolls back manual.yaml', async () => {
    const { root, cleanup } = await temp('adjudicate-newpage-build-rollback-')
    try {
        const newPage = item({
            id: 'cp-new', page: 'Volume/VolumeSnapshot.md', new_page: true,
            target_file: 'VolumeSnapshot.md', channel: 'next',
            metadata_draft: { description: 'Snapshot API.', keywords: ['snapshot'], sidebar_position: 4 },
        })
        const fixture = await makeFixture(root, {
            items: [newPage],
            bodies: { 'cp-new': '# VolumeSnapshot\n\nSnapshot API.\n' },
            tipFiles: {},
        })
        const manualBefore = await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8')
        const snapshotBefore = await readFile(fixture.snapshotPath, 'utf8')
        const result = await run(fixture, reply(fixture, [{ id: 'cp-new', action: 'accept', content_file: 'volume-snapshot.md' }]), {
            buildProver: failBuild,
        })
        assert.equal(result.status, 'applied')
        assert.equal(resultReport(result).counts.failed, 1)
        assert.equal(fs.existsSync(path.join(fixture.group, 'content', 'volume-snapshot.md')), false)
        assert.equal(await readFile(path.join(fixture.group, 'manual.yaml'), 'utf8'), manualBefore)
        assert.equal(await readFile(fixture.snapshotPath, 'utf8'), snapshotBefore)
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(resultReport(result).committed, false)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), fixture.head)
    } finally { await cleanup() }
})

test('a build proof failure never commits or pushes partial bytes', async () => {
    const { root, cleanup } = await temp('adjudicate-no-partial-push-')
    try {
        const fixture = await makeFixture(root)
        const remote = path.join(root, 'remote.git')
        git(root, ['init', '--quiet', '--bare', remote])
        const result = await run(fixture, reply(fixture, [{ id: 'cp-001', action: 'reject', reason: 'no' }]), {
            buildProver: failBuild, push: true, remote,
        })
        assert.equal(result.status, 'applied')
        assert.equal(result.report.counts.failed, 1)
        assert.equal(result.report.committed, false)
        assert.equal(result.report.pushed, false)
        assert.equal(git(remote, ['branch', '--list']), '')
        assert.equal(await readFile(path.join(fixture.group, 'content', 'VolumeManager.md'), 'utf8'), NEW_BODY)
        assert.equal(canonicalRecordsOf(fixture).length, 0)
        assert.equal(git(fixture.repo, ['rev-parse', 'HEAD']), fixture.head)
    } finally { await cleanup() }
})

test('both lanes place the adjudication template before any truncatable appendix, in both modes', () => {
    // A truncated reply block would be a malformed command, so the structural contract is that
    // the template append precedes the budgeted `append_pr_section` helper, and that it is not
    // gated on staging: report mode must render it too.
    const yaml = require('js-yaml')
    for (const file of ['shared-docs-cloud-pages-refresh.yml', 'shared-docs-manual-update.yml']) {
        const source = fs.readFileSync(path.join(__dirname, '../../.github/workflows', file), 'utf8')
        const workflow = yaml.load(source)
        const deliver = workflow.jobs.lane.steps.find(step => /^Deliver the .* as a PR$/.test(String(step.name)))
        assert.ok(deliver, `${file}: delivery step`)
        const deliverRun = deliver.run
        const templateAt = Math.max(deliverRun.indexOf('cat "$template" >> "$body"'), deliverRun.indexOf('cat "$template" >> "$body"'))
        const appendAt = deliverRun.indexOf('append_pr_section() {')
        assert.ok(templateAt > 0, `${file}: template append`)
        assert.ok(appendAt > 0, `${file}: append_pr_section`)
        assert.ok(templateAt < appendAt, `${file}: the template must be written before the truncatable appendices`)
        assert.equal(/STAGE_CLOUD_PATCHES/.test(deliverRun), false, `${file}: the template must not be gated on staging`)
        assert.ok(deliverRun.includes('adjudication-template.md'), `${file}: template source`)
        assert.ok(deliverRun.includes('packages/docs-tooling/src/reference/common/upstream/delivery.js rearm'), `${file}: stale branch cleanup uses the shared delivery rearm helper`)
        assert.match(deliverRun, /--mode delete-stale-when-no-open-pr/, `${file}: stale branch cleanup uses delete-stale-when-no-open-pr`)
        assert.doesNotMatch(deliverRun, /git push --delete/, `${file}: no duplicated inline stale-branch deletion`)
    }
    const manual = fs.readFileSync(path.join(__dirname, '../../.github/workflows/shared-docs-manual-update.yml'), 'utf8')
    assert.ok(/-candidate|--candidate/.test(manual), 'the manual stage step must mark the delivered candidate')
    assert.ok(manual.includes('git add -- "shared-docs/$GROUP/cloud-proposals-adjudication.json"'), 'the snapshot must be added in both modes')
    assert.ok(manual.includes('if [ -f "$out/cloud-proposals.json" ] || [ -f "$out/ledger.json" ]'), 'manual-only pending additions must still build the snapshot')
    assert.ok(manual.includes('--ledger "$out/ledger.json"'), 'the ledger feeds L1 manual_items')
    assert.ok(manual.includes('--lane-report "$out/report.json"'), 'the lane report supplies the pending pages and source range')
    assert.ok(manual.includes('manual_items'), 'the candidate PR body explains the manual_items decision block')
    const cloud = fs.readFileSync(path.join(__dirname, '../../.github/workflows/shared-docs-cloud-pages-refresh.yml'), 'utf8')
    assert.ok(cloud.includes('--pr-head'), 'the cloud-pages snapshot must bind to the head it is written on top of')
    // The snapshot's `staged` flag is derived from the effective stage mode at the only call
    // site, and the cloud-pages lane writes new-page bytes too, so the call site covers both
    // counters.
    const cloudStage = fs.readFileSync(path.join(__dirname, 'shared-docs-cloud-pages-stage.js'), 'utf8')
    assert.ok(cloudStage.includes('if (effectiveStage && selection.staged.length + selection.newPages.length > 0)'))
    assert.ok(cloudStage.includes('staged: effectiveStage'))
    const manualStage = fs.readFileSync(path.join(__dirname, 'shared-docs-manual-stage-cloud-patches.js'), 'utf8')
    assert.ok(manualStage.includes('if ((stage || candidate) && (accepted.length > 0 || manualItems.length > 0))'))
    assert.ok(manualStage.includes('staged,'))
    const adjudicate = fs.readFileSync(path.join(__dirname, '../../.github/workflows/shared-docs-proposals-adjudicate.yml'), 'utf8')
    assert.ok(!/AGENTIC|DEEPSEEK|OPENAI/.test(adjudicate), 'the adjudicate workflow must carry no model credential')
    assert.match(adjudicate, /permissions:\n  contents: read\n/)
    assert.match(adjudicate, /issue_comment:\n    types: \[created\]/)
    assert.match(adjudicate, /--comment-file/)
    const apply = fs.readFileSync(path.join(__dirname, '../../.github/workflows/_shared-docs-adjudicate-apply.yml'), 'utf8')
    assert.match(apply, /concurrency:\n  group: \$\{\{ inputs\.concurrency_group \}\}/)
    assert.match(adjudicate, /actor: \$\{\{ steps\.gate\.outputs\.actor \}\}/)
    assert.match(adjudicate, /actor: \$\{\{ needs\.gate\.outputs\.actor \}\}/)
    assert.match(apply, /actor_args=\(--actor "\$ACTOR"\)/)
    assert.ok(!/AGENTIC|DEEPSEEK|OPENAI/.test(apply), 'the writer must carry no model credential')
})
