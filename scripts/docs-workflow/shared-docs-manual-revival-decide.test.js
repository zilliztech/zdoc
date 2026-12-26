'use strict'

// Contract tests for the deferred-addition revival advisory stage. It derives the
// revival pending set from the group's ledger + decision state (the exact set the
// snapshot-only staging gate will re-propose), runs the real advisory decide stage
// against the upstream pin, and stages a candidate ledger for the deterministic
// proposal merge. Only the HTTP boundary is stubbed.

const test = require('node:test')
const assert = require('node:assert')
const { execFileSync } = require('node:child_process')
const { mkdtemp, mkdir, readFile, rm, writeFile } = require('node:fs/promises')
const { existsSync } = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const { planRevivalAdvisory } = require('./shared-docs-manual-revival-decide')
const { mergeProposals } = require('./shared-docs-manual-merge-proposals')

const MANUAL = `schema_version: 1
source:
  dir: API_Reference/node
publish:
  manual: node
metadata:
  Client/createCollection.md:
    description: Creates a collection.
    keywords:
      - Vector retrieval
milvus_values:
  example_endpoint: localhost:19530
exclude:
  - Client/registerLink.md
  - Management/batchUpdateManifest.md
  - Client/suppressed.md
  - Client/existingProposal.md
`

const VARIABLES = JSON.stringify({ example_endpoint: 'YOUR_CLUSTER_ENDPOINT' })

const LEDGER = {
    schema_version: 1,
    entries: ['Client/registerLink.md', 'Management/batchUpdateManifest.md', 'Client/suppressed.md', 'Client/existingProposal.md'].map(file => ({
        file,
        first_seen_pin: 'a'.repeat(40),
        first_seen_at: '2026-11-24',
        classification: 'deferred',
        reason: 'Upstream addition staged behind an exclude entry.',
        owner: 'shared-docs-manual-lane',
        decided_at: '2026-11-24',
        ...(file === 'Client/existingProposal.md' ? {
            proposal: {
                action: 'adopt',
                reason: 'Public reference page.',
                metadata_draft: { description: 'Already drafted.', keywords: ['existingProposal'] },
            },
        } : {}),
    })),
}

const DEFERRED_DECISIONS = [
    {
        schemaVersion: '1.0',
        id: 'dec-suppressed',
        lane: 'shared-docs/node',
        scope: 'node',
        stage: 'adjudicate',
        proposalId: 'shared-ledger:Client/suppressed.md',
        candidateId: 'Client/suppressed.md',
        inputHash: 'b'.repeat(64),
        actor: { type: 'human', id: 'docs-team' },
        outcome: 'rejected',
        reason: 'Internal API.',
        decidedAt: '2026-12-01T00:00:00.000Z',
        evidence: [],
        details: { action: 'reject', page: 'Client/suppressed.md', kind: 'adopt_new_page' },
    },
]

async function temp(prefix) {
    const root = await mkdtemp(path.join(os.tmpdir(), prefix))
    return { root, cleanup: () => rm(root, { recursive: true, force: true }) }
}

async function writeFixture(root, { ledger = LEDGER, decisions = DEFERRED_DECISIONS } = {}) {
    const sharedDocs = path.join(root, 'shared-docs', 'node')
    await mkdir(sharedDocs, { recursive: true })
    await writeFile(path.join(sharedDocs, 'manual.yaml'), MANUAL)
    await writeFile(path.join(sharedDocs, 'Variables.json'), VARIABLES)
    await writeFile(path.join(sharedDocs, 'ledger.json'), `${JSON.stringify(ledger, null, 2)}\n`)
    await writeFile(path.join(sharedDocs, 'decisions.jsonl'), `${decisions.map(item => JSON.stringify(item)).join('\n')}\n`)

    const repo = path.join(root, 'upstream')
    for (const file of ['Client/registerLink.md', 'Management/batchUpdateManifest.md', 'Client/suppressed.md', 'Client/existingProposal.md']) {
        const fullPath = path.join(repo, 'API_Reference/node', file)
        await mkdir(path.dirname(fullPath), { recursive: true })
        await writeFile(fullPath, `# ${path.basename(file, '.md')}()\n\nThis operation documents ${file}.\n`)
    }
    const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1',
        GIT_AUTHOR_NAME: 'Fixture', GIT_AUTHOR_EMAIL: 'fixture@example.test',
        GIT_COMMITTER_NAME: 'Fixture', GIT_COMMITTER_EMAIL: 'fixture@example.test' }
    execFileSync('git', ['-C', repo, 'init', '--quiet', '--initial-branch=master', '--object-format=sha1', '--template='])
    execFileSync('git', ['-C', repo, 'add', '.'])
    execFileSync('git', ['-c', 'commit.gpgsign=false', '-C', repo, 'commit', '--quiet', '-m', 'Fixture upstream'], { env: gitEnv })
    const head = execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD']).toString().trim()
    const laneReport = {
        schema_version: 1, kind: 'shared-manual-update', group: 'node', manual: 'node', tracking: 'master',
        from: 'a'.repeat(40), to: head,
        added: [], addedPending: [], removed: [], removedPublished: [], removedExcluded: [], changed: [],
        blocked: false, upToDate: true,
        counts: { added: 0, removed: 0, changed: 0, addedPending: 0, removedPublished: 0 },
    }
    const laneReportPath = path.join(root, 'report.json')
    await writeFile(laneReportPath, JSON.stringify(laneReport, null, 2))
    return { sharedDocs, repo, laneReportPath }
}

const gateway = content => async () => ({
    ok: true, status: 200, text: async () => '',
    json: async () => ({ choices: [{ message: { content } }] }),
})

test('revival advisory drafts metadata only for surviving deferred pages and stages a candidate ledger', async() => {
    const { root, cleanup } = await temp('revival-decide-')
    try {
        const fixture = await writeFixture(root)
        const outDir = path.join(root, 'candidate')
        await mkdir(outDir, { recursive: true })
        process.env.REVIVAL_TEST_KEY = 'test-gateway-key'
        const proposals = {
            proposals: [
                {
                    file: 'Client/registerLink.md', action: 'adopt',
                    reason: 'Public SDK method.',
                    metadata_draft: { description: 'Calls the legacy proxy link registration RPC.', keywords: ['registerLink'] },
                },
                {
                    file: 'Management/batchUpdateManifest.md', action: 'adopt',
                    reason: 'Public SDK method.',
                    metadata_draft: { description: 'Publishes manifest versions for Storage V3 segments.', keywords: ['batchUpdateManifest'] },
                },
            ],
        }
        let calls = 0
        const result = await planRevivalAdvisory({
            sharedDocsPath: fixture.sharedDocs,
            laneReportPath: fixture.laneReportPath,
            repoPath: fixture.repo,
            outDir,
            baseUrl: 'https://gateway.example/v1',
            apiKeyEnv: 'REVIVAL_TEST_KEY',
            model: 'deepseek-v4.1-flash',
            fetchImpl: async() => {
                calls += 1
                return gateway(JSON.stringify(proposals))()
            },
        })
        assert.equal(calls, 1)
        assert.equal(result.summary.pending, 2)
        assert.equal(result.summary.proposed, 2)
        assert.equal(result.summary.degraded, false)

        const revivalReport = JSON.parse(await readFile(path.join(outDir, 'revival-report.json'), 'utf8'))
        assert.equal(revivalReport.kind, 'shared-manual-update')
        assert.equal(revivalReport.upToDate, false)
        assert.equal(revivalReport.blocked, false)
        assert.deepEqual(revivalReport.addedPending, ['Client/registerLink.md', 'Management/batchUpdateManifest.md'])

        const stagedLedgerPath = path.join(outDir, 'revival-ledger.json')
        assert.equal(existsSync(stagedLedgerPath), true)
        const merged = await mergeProposals({
            ledgerPath: stagedLedgerPath,
            proposalsPath: path.join(outDir, 'revival-proposals.jsonl'),
            sharedDocsPath: fixture.sharedDocs,
            outPath: stagedLedgerPath,
        })
        assert.equal(merged.merged, 2)
        const ledger = JSON.parse(await readFile(stagedLedgerPath, 'utf8'))
        const byFile = new Map(ledger.entries.map(entry => [entry.file, entry]))
        assert.deepEqual(byFile.get('Client/registerLink.md').proposal.metadata_draft,
            { description: 'Calls the legacy proxy link registration RPC.', keywords: ['registerLink'] })
        assert.deepEqual(byFile.get('Management/batchUpdateManifest.md').proposal.metadata_draft,
            { description: 'Publishes manifest versions for Storage V3 segments.', keywords: ['batchUpdateManifest'] })
        assert.equal(byFile.get('Client/existingProposal.md').proposal.metadata_draft.description, 'Already drafted.')
        assert.equal(byFile.get('Client/suppressed.md').proposal, undefined)
    } finally {
        delete process.env.REVIVAL_TEST_KEY
        await cleanup()
    }
})

test('revival advisory skips the model call when no deferred addition survives', async() => {
    const { root, cleanup } = await temp('revival-decide-skip-')
    try {
        const ledger = { schema_version: 1, entries: LEDGER.entries.filter(entry => entry.file === 'Client/existingProposal.md') }
        const fixture = await writeFixture(root, { ledger, decisions: [] })
        const outDir = path.join(root, 'candidate')
        await mkdir(outDir, { recursive: true })
        process.env.REVIVAL_TEST_KEY = 'test-gateway-key'
        const result = await planRevivalAdvisory({
            sharedDocsPath: fixture.sharedDocs,
            laneReportPath: fixture.laneReportPath,
            repoPath: fixture.repo,
            outDir,
            baseUrl: 'https://gateway.example/v1',
            apiKeyEnv: 'REVIVAL_TEST_KEY',
            model: 'deepseek-v4.1-flash',
            fetchImpl: async() => { throw new Error('the model must not be called when no page needs metadata') },
        })
        assert.equal(result.summary.pending, 0)
        assert.equal(result.summary.proposed, 0)
        assert.equal(result.summary.degraded, false)
        const revivalReport = JSON.parse(await readFile(path.join(outDir, 'revival-report.json'), 'utf8'))
        assert.deepEqual(revivalReport.addedPending, [])
        assert.equal(existsSync(path.join(outDir, 'revival-proposals.jsonl')), false)
    } finally {
        delete process.env.REVIVAL_TEST_KEY
        await cleanup()
    }
})
