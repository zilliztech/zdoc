'use strict'

const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  DECISION_STORE_FILENAME,
  appendDecisionRecord,
  createDecisionRecord,
  createSharedDocsDecisionRecord,
  decisionInputHash,
  migrateDecisionStore,
  normalizeCliLedger,
  normalizeLegacyText,
  normalizeRestAdjudications,
  normalizeRestLedger,
  normalizeSharedDocsAdjudication,
  normalizeSharedDocsLedger,
  parseDecisionStoreText,
  planDecisionMigration,
  queryDecisions,
  readDecisions,
  readDecisionStoreFile,
  serializeDecisionStoreRecords,
} = require('./decision-store')
const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..')
const { readSharedDocsDecisions, recordSharedDocsDecision, mergeCanonicalIntoAdjudicationState } =
  require(path.join(ROOT, 'scripts', 'lib', 'shared-docs-decisions'))

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

function legacyLedgerFixture() {
  return {
    schema_version: 1,
    entries: [
      {
        file: 'Client/newMethod.md',
        first_seen_pin: 'a'.repeat(40),
        first_seen_at: '2026-12-01',
        classification: 'deferred',
        reason: 'New public method; pending human adjudication.',
        owner: 'shared-docs-manual-lane',
        decided_at: '2026-12-01',
        proposal: {
          action: 'adopt',
          reason: 'Useful standalone reference page.',
          metadata_draft: {
            description: 'A new public method.',
            keywords: ['newMethod', 'SDK'],
            sidebar_position: 7,
          },
        },
      },
      {
        file: 'Client/oldMethod.md',
        first_seen_pin: 'a'.repeat(40),
        first_seen_at: '2026-12-01',
        classification: 'adopted',
        reason: 'Adopted into manual metadata.',
        owner: 'docs-reviewer',
        decided_at: '2026-12-02',
      },
    ],
  }
}

function legacyAdjudicationFixture() {
  return {
    schema_version: 1,
    kind: 'shared-docs-cloud-proposals-snapshot',
    group: 'node',
    mode: 'cloud-pages',
    staged: true,
    pr_head: 'b'.repeat(40),
    base_pin: 'c'.repeat(40),
    head_pin: 'd'.repeat(40),
    proposals_sha256: 'e'.repeat(64),
    decisions: [
      {
        comment_id: '9001',
        decided_at: '2026-12-03T10:00:00.000Z',
        proposals_sha256: 'e'.repeat(64),
        pr_head: 'b'.repeat(40),
        id: 'cp-new-page',
        page: 'DataImport/NewPage.md',
        kind: 'update_cloud_page',
        action: 'accept',
        reason: 'Approved by docs reviewer',
        target_file: 'NewPage.md',
        content_file: 'NewPage.md',
        channel: 'next',
      },
      {
        comment_id: '9002',
        decided_at: '2026-12-03T10:05:00.000Z',
        proposals_sha256: 'e'.repeat(64),
        pr_head: 'b'.repeat(40),
        id: 'cp-update',
        page: 'DataImport/Existing.md',
        kind: 'update_cloud_page',
        action: 'defer',
        reason: 'Wait for next refresh',
        target_file: 'Existing.md',
      },
    ],
    items: [
      {
        id: 'cp-new-page',
        page: 'DataImport/NewPage.md',
        kind: 'update_cloud_page',
        target_file: 'NewPage.md',
        channel: 'next',
        new_page: true,
        content_sha256: 'f'.repeat(64),
        summary: 'New page',
        evidence: [],
      },
      {
        id: 'cp-update',
        page: 'DataImport/Existing.md',
        kind: 'update_cloud_page',
        target_file: 'Existing.md',
        channel: 'both',
        new_page: false,
        content_sha256: '1'.repeat(64),
        summary: 'Update existing page',
        evidence: [],
      },
    ],
    advisory: [],
    not_proposed: [],
  }
}

test('schema v2 adjudication snapshots normalize manual_items decisions and metadata drafts', () => {
  const id = 'manual-adopt-new-page-1234567890ab'
  const records = normalizeSharedDocsAdjudication({
    text: JSON.stringify({
      schema_version: 2,
      kind: 'shared-docs-cloud-proposals-snapshot',
      group: 'node',
      mode: 'shared-page',
      staged: true,
      pr_head: 'b'.repeat(40),
      proposals_sha256: 'e'.repeat(64),
      decisions: [{
        comment_id: '9100',
        decided_at: '2026-12-21T10:00:00.000Z',
        proposals_sha256: 'e'.repeat(64),
        pr_head: 'b'.repeat(40),
        id,
        page: 'Client/NewPage.md',
        kind: 'adopt_new_page',
        action: 'accept',
        base_pin: 'c'.repeat(40),
        head_pin: 'd'.repeat(40),
      }],
      items: [],
      advisory: [],
      manual_items: [{
        id,
        page: 'Client/NewPage.md',
        kind: 'adopt_new_page',
        summary: 'Pending upstream addition.',
        action_options: ['accept', 'reject', 'defer'],
        metadata_draft: {description: 'Adds a page.', keywords: ['newPage'], sidebar_position: 3},
      }],
      not_proposed: [],
    }),
    legacyPath: 'shared-docs/node/cloud-proposals-adjudication.json',
    group: 'node',
    mode: 'shared-page',
  })
  assert.equal(records.length, 1)
  assert.equal(records[0].stage, 'adopt_new_page')
  assert.equal(records[0].outcome, 'accepted')
  assert.equal(records[0].details.metadata.description, 'Adds a page.')
  assert.equal(records[0].details.legacy.mode, 'shared-page')
  assert.equal(records[0].details.legacy.base_pin, 'c'.repeat(40))
})

test('canonical shared-docs decision records validate, append idempotently, and fail closed on conflict', () => {
  const dir = tempDir('decision-store-canonical-')
  try {
    const storePath = path.join(dir, DECISION_STORE_FILENAME)
    const record = createSharedDocsDecisionRecord({
      group: 'node',
      kind: 'update_metadata',
      page: 'Client/newMethod.md',
      targetFile: undefined,
      metadata: {description: 'A new public method.', keywords: ['newMethod'], sidebar_position: 7},
      outcome: 'accepted',
      actor: {type: 'human', id: 'docs-reviewer'},
      reason: 'metadata draft accepted',
      decidedAt: '2026-12-03',
      evidence: [{source: 'pr-comment', ref: '#123'}],
    })
    assert.equal(record.lane, 'shared-docs/node')
    assert.equal(record.scope, 'node')
    assert.equal(record.stage, 'update_metadata')
    assert.equal(record.details.kind, 'update_metadata')
    assert.equal(record.details.page, 'Client/newMethod.md')

    const first = appendDecisionRecord(storePath, record)
    assert.equal(first.appended, true)
    assert.equal(fs.existsSync(storePath), true)
    const duplicate = appendDecisionRecord(storePath, record)
    assert.equal(duplicate.appended, false)
    assert.equal(duplicate.duplicate, true)
    assert.equal(readDecisionStoreFile(storePath).records.length, 1)

    const conflict = {
      ...record,
      outcome: 'rejected',
      reason: 'conflicting decision at same input revision',
    }
    assert.throws(() => appendDecisionRecord(storePath, conflict), /DECISION_STORE_CONFLICT/)

    const raw = parseDecisionStoreText(fs.readFileSync(storePath, 'utf8'))
    assert.equal(raw.length, 1)
    assert.equal(raw[0].id, record.id)
    // The long-term store must reject raw transcript/proposal material at the record level.
    const {validateDecisionStoreRecord} = require('./production-schemas')
    assert.throws(() => validateDecisionStoreRecord({...record, transcript: [{content: 'raw'}]}), /PRODUCTION_SCHEMA_INVALID/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('legacy normalizers cover shared-docs ledger/adjudication and cloud-only lanes', () => {
  const ledger = legacyLedgerFixture()
  const ledgerRecords = normalizeSharedDocsLedger({
    text: JSON.stringify(ledger),
    legacyPath: 'shared-docs/node/ledger.json',
    group: 'node',
  })
  assert.equal(ledgerRecords.length, 2)
  const deferred = ledgerRecords.find(record => record.proposalId === 'shared-ledger:Client/newMethod.md')
  assert.equal(deferred.stage, 'defer_page')
  assert.equal(deferred.outcome, 'deferred')
  assert.equal(deferred.details.metadata.description, 'A new public method.')
  const adopted = ledgerRecords.find(record => record.proposalId === 'shared-ledger:Client/oldMethod.md')
  assert.equal(adopted.stage, 'adopt_new_page')
  assert.equal(adopted.outcome, 'accepted')
  assert.equal(adopted.actor.id, 'docs-reviewer')

  const adjudication = normalizeSharedDocsAdjudication({
    text: JSON.stringify(legacyAdjudicationFixture()),
    legacyPath: 'shared-docs/node/cloud-pages-adjudication.json',
    group: 'node',
    mode: 'cloud-pages',
  })
  assert.equal(adjudication.length, 2)
  const accepted = adjudication.find(record => record.proposalId === 'cp-new-page')
  assert.equal(accepted.stage, 'adopt_new_page')
  assert.equal(accepted.outcome, 'accepted')
  assert.equal(accepted.details.file, 'NewPage.md')
  assert.equal(accepted.details.new_page, true)
  const deferredAdjudication = adjudication.find(record => record.proposalId === 'cp-update')
  assert.equal(deferredAdjudication.stage, 'update_cloud_page')
  assert.equal(deferredAdjudication.outcome, 'deferred')

  const restLedger = normalizeRestLedger({
    text: JSON.stringify({
      schemaVersion: '1.0',
      entries: [{
        opKey: 'get /v1/vector/collections',
        source: 'milvus-data-plane',
        firstSeenPin: 'a'.repeat(40),
        firstSeenAt: '2026-10-28',
        classification: 'external',
        reason: 'confirm external surface',
        owner: 'rest-upstream-bootstrap',
        decidedAt: '2026-10-28',
        fragment: '02-collection-operations.json',
      }],
    }),
    legacyPath: 'packages/docs-tooling/src/reference/rest/meta/upstream/ledger.json',
  })
  assert.equal(restLedger.length, 1)
  assert.equal(restLedger[0].lane, 'rest')
  assert.equal(restLedger[0].outcome, 'needs_human')
  assert.equal(restLedger[0].details.fragment, '02-collection-operations.json')

  const restAdjudications = normalizeRestAdjudications({
    text: JSON.stringify({
      schemaVersion: 1,
      adjudications: [{
        source: 'milvus-data-plane',
        opKey: 'post /v2/vectordb/entities/upsert',
        scope: 'requestBody',
        fieldPath: 'writeCondition.op',
        decision: 'upstream-truth',
        facts: ['writeCondition.op accepts only {gt, gte}'],
        specLiterals: ['gt', 'gte'],
        evidence: {pr: 1414, goSymbols: ['WriteConditionReq.toProto']},
        decidedAt: '2026-11-23',
        decidedBy: 'human-review',
      }],
    }),
    legacyPath: 'packages/docs-tooling/src/reference/rest/meta/upstream/adjudications.json',
  })
  assert.equal(restAdjudications.length, 1)
  assert.equal(restAdjudications[0].stage, 'rest_adjudication')
  assert.equal(restAdjudications[0].outcome, 'accepted')
  assert.equal(restAdjudications[0].candidateId, 'writeCondition.op')
  assert.equal(restAdjudications[0].details.decision, 'upstream-truth')

  const cliLedger = normalizeCliLedger({
    text: JSON.stringify({
      schemaVersion: '1.0',
      entries: [{
        id: 'acl-group-grant-adopted',
        command: 'zilliz acl group grant',
        decision: 'adopted',
        reason: 'Adopted into Access Control',
        date: '2026-12-05',
        since: '2.0.5',
        evidence: 'skeleton',
      }],
    }),
    legacyPath: 'packages/docs-tooling/src/reference/cli/meta/upstream/ledger.json',
  })
  assert.equal(cliLedger.length, 1)
  assert.equal(cliLedger[0].lane, 'cli')
  assert.equal(cliLedger[0].outcome, 'accepted')
})

test('dual-read merges canonical and legacy records, keeps legacy read-only, and records only canonical writes', () => {
  const root = tempDir('decision-store-dual-')
  try {
    const groupDir = path.join(root, 'shared-docs', 'node')
    writeJson(path.join(groupDir, 'ledger.json'), legacyLedgerFixture())
    writeJson(path.join(groupDir, 'cloud-pages-adjudication.json'), legacyAdjudicationFixture())
    const ledgerBefore = fs.readFileSync(path.join(groupDir, 'ledger.json'), 'utf8')
    const adjudicationBefore = fs.readFileSync(path.join(groupDir, 'cloud-pages-adjudication.json'), 'utf8')

    const initial = readSharedDocsDecisions({groupDir, group: 'node'})
    assert.equal(initial.records.length, 4)
    assert.equal(initial.legacy.length, 2)
    assert.equal(fs.existsSync(path.join(groupDir, 'decisions.jsonl')), false)

    const recorded = recordSharedDocsDecision({
      groupDir,
      group: 'node',
      kind: 'flag_cloud_incompatibility',
      page: 'Client/newMethod.md',
      outcome: 'accepted',
      actor: {type: 'human', id: 'docs-reviewer'},
      reason: 'structured incompatibility recorded',
      inputHash: decisionInputHash({page: 'Client/newMethod.md', reason: 'structured incompatibility recorded'}),
      details: {category: 'cloud-incompatible', summary: 'Captured in structured state'},
    })
    assert.equal(recorded.appended, true)
    assert.equal(fs.existsSync(path.join(groupDir, 'decisions.jsonl')), true)
    assert.equal(fs.readFileSync(path.join(groupDir, 'ledger.json'), 'utf8'), ledgerBefore)
    assert.equal(fs.readFileSync(path.join(groupDir, 'cloud-pages-adjudication.json'), 'utf8'), adjudicationBefore)

    const merged = readSharedDocsDecisions({groupDir, group: 'node', latest: true})
    assert.equal(merged.records.length, 5)
    const pageDecisions = queryDecisions({
      storePath: path.join(groupDir, 'decisions.jsonl'),
      legacyFiles: [path.join(groupDir, 'ledger.json')],
      page: 'Client/newMethod.md',
    })
    assert.equal(pageDecisions.records.length, 2)

    const state = mergeCanonicalIntoAdjudicationState({
      groupDir,
      group: 'node',
      mode: 'cloud-pages',
      snapshot: legacyAdjudicationFixture(),
    })
    assert.ok(state.decisions.some(entry => entry.comment_id === '9001'))
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('one-time migration is dry-run by default, deterministic, idempotent, and refuses legacy targets', () => {
  const root = tempDir('decision-store-migrate-')
  try {
    const groupDir = path.join(root, 'shared-docs', 'node')
    const ledgerPath = path.join(groupDir, 'ledger.json')
    const adjudicationPath = path.join(groupDir, 'cloud-pages-adjudication.json')
    const storePath = path.join(groupDir, 'decisions.jsonl')
    writeJson(ledgerPath, legacyLedgerFixture())
    writeJson(adjudicationPath, legacyAdjudicationFixture())
    const ledgerBefore = fs.readFileSync(ledgerPath, 'utf8')
    const adjudicationBefore = fs.readFileSync(adjudicationPath, 'utf8')

    const planned = planDecisionMigration({
      lane: 'shared-docs/node',
      scope: 'node',
      group: 'node',
      storePath,
      legacyFiles: [ledgerPath, adjudicationPath],
    })
    assert.equal(planned.changed, true)
    assert.equal(planned.legacyRecords, 4)
    assert.equal(planned.total, 4)
    assert.equal(fs.existsSync(storePath), false, 'dry-run must not create the store')

    const written = migrateDecisionStore({
      lane: 'shared-docs/node',
      scope: 'node',
      group: 'node',
      storePath,
      legacyFiles: [ledgerPath, adjudicationPath],
      write: true,
    })
    assert.equal(written.written, true)
    assert.equal(fs.readFileSync(ledgerPath, 'utf8'), ledgerBefore)
    assert.equal(fs.readFileSync(adjudicationPath, 'utf8'), adjudicationBefore)
    const firstText = fs.readFileSync(storePath, 'utf8')
    assert.equal(firstText, written.text)

    const rerun = migrateDecisionStore({
      lane: 'shared-docs/node',
      scope: 'node',
      group: 'node',
      storePath,
      legacyFiles: [ledgerPath, adjudicationPath],
      write: true,
    })
    assert.equal(rerun.changed, false)
    assert.equal(rerun.written, false)
    assert.equal(rerun.deduped, 4)
    assert.equal(fs.readFileSync(storePath, 'utf8'), firstText)

    // Conflicting existing store record for the same proposal revision fails closed.
    const legacyRecord = normalizeSharedDocsLedger({
      text: ledgerBefore,
      legacyPath: ledgerPath,
      group: 'node',
    })[0]
    const conflict = createDecisionRecord({
      ...legacyRecord,
      outcome: legacyRecord.outcome === 'accepted' ? 'rejected' : 'accepted',
      reason: 'conflicting existing decision',
    })
    assert.throws(() => planDecisionMigration({
      lane: 'shared-docs/node',
      scope: 'node',
      group: 'node',
      storePath,
      legacyFiles: [ledgerPath],
      existingStoreText: serializeDecisionStoreRecords([conflict]),
    }), /DECISION_STORE_CONFLICT/)
    assert.throws(() => migrateDecisionStore({
      lane: 'shared-docs/node',
      scope: 'node',
      group: 'node',
      storePath: ledgerPath,
      legacyFiles: [ledgerPath],
      write: true,
    }), /DECISION_STORE_LEGACY_WRITE_FORBIDDEN/)

    // Duplicate identical legacy fragments collapse deterministically.
    const duplicatePlan = planDecisionMigration({
      lane: 'shared-docs/node',
      scope: 'node',
      group: 'node',
      storePath,
      legacyFiles: [ledgerPath, ledgerPath],
    })
    assert.equal(duplicatePlan.legacyRecords, 4)
    assert.equal(duplicatePlan.total, 4)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('migration covers REST/CLI legacy files and creates empty Terraform/cloud-sdk stores', () => {
  const root = tempDir('decision-store-lanes-')
  try {
    const restDir = path.join(root, 'rest')
    const restStore = path.join(restDir, 'decisions.jsonl')
    writeJson(path.join(restDir, 'ledger.json'), {
      schemaVersion: '1.0',
      entries: [{
        opKey: 'post /v1/vector/collections/create',
        source: 'milvus-data-plane',
        firstSeenPin: 'a'.repeat(40),
        firstSeenAt: '2026-10-28',
        classification: 'deferred',
        reason: 'pending lifecycle decision',
        owner: 'rest-upstream',
        decidedAt: '2026-10-28',
      }],
    })
    writeJson(path.join(restDir, 'adjudications.json'), {
      schemaVersion: 1,
      adjudications: [{
        source: 'milvus-data-plane',
        opKey: 'post /v2/vectordb/entities/upsert',
        scope: 'requestBody',
        fieldPath: 'writeCondition.op',
        decision: 'upstream-truth',
        facts: ['only gt/gte accepted'],
        evidence: {pr: 1414},
        decidedAt: '2026-11-23',
        decidedBy: 'human-review',
      }],
    })
    const restMigrated = migrateDecisionStore({
      lane: 'rest',
      scope: 'milvus-data-plane',
      storePath: restStore,
      legacyFiles: [path.join(restDir, 'ledger.json'), path.join(restDir, 'adjudications.json')],
      write: true,
    })
    assert.equal(restMigrated.written, true)
    assert.equal(restMigrated.total, 2)

    const cliFile = path.join(root, 'cli', 'ledger.json')
    const cliStore = path.join(root, 'cli', 'decisions.jsonl')
    writeJson(cliFile, {
      schemaVersion: '1.0',
      entries: [{
        id: 'acl-group-grant-adopted',
        command: 'zilliz acl group grant',
        decision: 'adopted',
        reason: 'Adopted into Access Control',
        date: '2026-12-05',
      }],
    })
    const cliMigrated = migrateDecisionStore({
      lane: 'cli',
      scope: 'cli',
      storePath: cliStore,
      legacyFiles: [cliFile],
      write: true,
    })
    assert.equal(cliMigrated.total, 1)

    for (const lane of ['terraform', 'cloud-sdk']) {
      const storePath = path.join(root, lane, 'decisions.jsonl')
      const created = migrateDecisionStore({
        lane,
        scope: lane,
        storePath,
        legacyFiles: [],
        createEmpty: true,
        write: true,
      })
      assert.equal(created.written, true)
      assert.equal(fs.existsSync(storePath), true)
      assert.equal(fs.readFileSync(storePath, 'utf8'), '')
      const rerun = migrateDecisionStore({
        lane,
        scope: lane,
        storePath,
        legacyFiles: [],
        createEmpty: true,
        write: true,
      })
      assert.equal(rerun.written, false)
    }
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('shared-docs six-group fixtures dual-read and migrate each legacy file format deterministically', () => {
  const root = tempDir('decision-store-six-groups-')
  try {
    const sharedPageAdjudication = {
      ...legacyAdjudicationFixture(),
      group: 'java',
      mode: 'shared-page',
      staged: false,
      decisions: [{
        comment_id: '9101',
        decided_at: '2026-12-04T09:00:00.000Z',
        proposals_sha256: 'e'.repeat(64),
        pr_head: 'b'.repeat(40),
        id: 'cf-update',
        page: 'DataImport/Existing.md',
        kind: 'update_metadata',
        action: 'accept',
        reason: 'metadata draft accepted',
        target_file: 'Existing.md',
      }],
      items: [{
        id: 'cf-update',
        page: 'DataImport/Existing.md',
        kind: 'update_metadata',
        target_file: 'Existing.md',
        channel: 'both',
        new_page: false,
      }],
      advisory: [],
      not_proposed: [],
    }
    const cloudPagesFor = group => ({
      ...legacyAdjudicationFixture(),
      group,
      mode: 'cloud-pages',
    })
    const fixtures = {
      node: {
        'ledger.json': legacyLedgerFixture(),
        'cloud-pages-adjudication.json': cloudPagesFor('node'),
      },
      cpp: {
        'cloud-pages-adjudication.json': cloudPagesFor('cpp'),
      },
      python: {},
      java: {
        'cloud-proposals-adjudication.json': sharedPageAdjudication,
      },
      go: {},
      rust: {
        'ledger.json': legacyLedgerFixture(),
      },
    }
    const expectedCounts = {node: 4, cpp: 2, python: 0, java: 1, go: 0, rust: 2}

    for (const group of ['node', 'cpp', 'python', 'java', 'go', 'rust']) {
      const groupDir = path.join(root, 'shared-docs', group)
      fs.mkdirSync(groupDir, {recursive: true})
      const legacyBefore = {}
      for (const [name, value] of Object.entries(fixtures[group])) {
        writeJson(path.join(groupDir, name), value)
        legacyBefore[name] = fs.readFileSync(path.join(groupDir, name), 'utf8')
      }
      const storePath = path.join(groupDir, 'decisions.jsonl')
      const files = fs.readdirSync(groupDir).filter(name => name.endsWith('.json')).sort()
      const options = {
        lane: `shared-docs/${group}`,
        scope: group,
        group,
        storePath,
        legacyFiles: files.map(name => path.join(groupDir, name)),
      }

      const planned = planDecisionMigration(options)
      assert.equal(planned.total, expectedCounts[group], `${group}: migration record count`)
      assert.equal(planned.legacyRecords, expectedCounts[group], `${group}: legacy records`)
      assert.equal(fs.existsSync(storePath), false, `${group}: dry-run must not write`)
      if (files.length === 0) {
        const noop = migrateDecisionStore({...options, write: true})
        assert.equal(noop.written, false, `${group}: no legacy data must not grow an empty store`)
        assert.equal(fs.existsSync(storePath), false, `${group}: empty store stays absent`)
      } else {
        const written = migrateDecisionStore({...options, write: true})
        assert.equal(written.written, true, `${group}: migration write`)
        assert.equal(fs.readFileSync(storePath, 'utf8'), written.text, `${group}: deterministic store bytes`)
        for (const [name, text] of Object.entries(legacyBefore)) {
          assert.equal(fs.readFileSync(path.join(groupDir, name), 'utf8'), text, `${group}: legacy ${name} stays read-only`)
        }
        const rerun = migrateDecisionStore({...options, write: true})
        assert.equal(rerun.changed, false, `${group}: rerun is stable`)
        assert.equal(rerun.written, false, `${group}: rerun writes nothing`)
        assert.equal(rerun.deduped, expectedCounts[group], `${group}: canonical/legacy duplicates collapse`)
        assert.equal(fs.readFileSync(storePath, 'utf8'), written.text, `${group}: rerun bytes identical`)
        const view = readSharedDocsDecisions({groupDir, group})
        assert.equal(view.records.length, expectedCounts[group], `${group}: dual-read sees each decision once`)
        assert.equal(view.store.exists, true, `${group}: canonical store exists`)
        assert.ok(view.legacy.every(entry => entry.records >= 0), `${group}: legacy summaries`)
      }
      assert.equal(readSharedDocsDecisions({groupDir, group}).records.length, expectedCounts[group],
        `${group}: dual-read without canonical store still sees legacy decisions`)
    }
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('migration CLI resolves a shared-docs group outside a shared-docs path and skips empty writes', () => {
  const root = tempDir('decision-store-cli-groups-')
  try {
    const script = path.join(ROOT, 'scripts', 'docs-workflow', 'migrate-decisions.js')
    const groupDir = path.join(root, 'custom', 'node')
    writeJson(path.join(groupDir, 'ledger.json'), legacyLedgerFixture())
    const dry = spawnSync(process.execPath, [script, '--shared-docs', groupDir], {encoding: 'utf8'})
    assert.equal(dry.status, 0, dry.stderr)
    assert.equal(JSON.parse(dry.stdout).legacyRecords, 2)
    const write = spawnSync(process.execPath, [script, '--shared-docs', groupDir, '--write'], {encoding: 'utf8'})
    assert.equal(write.status, 0, write.stderr)
    assert.equal(JSON.parse(write.stdout).written, true)

    const emptyDir = path.join(root, 'custom', 'python')
    fs.mkdirSync(emptyDir, {recursive: true})
    const emptyWrite = spawnSync(process.execPath, [script, '--shared-docs', emptyDir, '--write'], {encoding: 'utf8'})
    assert.equal(emptyWrite.status, 0, emptyWrite.stderr)
    assert.equal(JSON.parse(emptyWrite.stdout).written, false)
    assert.equal(fs.existsSync(path.join(emptyDir, 'decisions.jsonl')), false)
    const createEmpty = spawnSync(process.execPath, [script, '--shared-docs', emptyDir, '--write', '--create-empty'], {encoding: 'utf8'})
    assert.equal(createEmpty.status, 0, createEmpty.stderr)
    assert.equal(JSON.parse(createEmpty.stdout).written, true)
    assert.equal(fs.readFileSync(path.join(emptyDir, 'decisions.jsonl'), 'utf8'), '')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('migration CLI defaults to dry-run and writes only with --write', () => {
  const root = tempDir('decision-store-cli-')
  try {
    const groupDir = path.join(root, 'shared-docs', 'node')
    writeJson(path.join(groupDir, 'ledger.json'), legacyLedgerFixture())
    const script = path.join(ROOT, 'scripts', 'docs-workflow', 'migrate-decisions.js')
    const dry = spawnSync(process.execPath, [script, '--shared-docs', groupDir], {encoding: 'utf8'})
    assert.equal(dry.status, 0, dry.stderr)
    const drySummary = JSON.parse(dry.stdout)
    assert.equal(drySummary.dryRun, true)
    assert.equal(drySummary.written, false)
    assert.equal(fs.existsSync(path.join(groupDir, 'decisions.jsonl')), false)

    const write = spawnSync(process.execPath, [script, '--shared-docs', groupDir, '--write'], {encoding: 'utf8'})
    assert.equal(write.status, 0, write.stderr)
    const writeSummary = JSON.parse(write.stdout)
    assert.equal(writeSummary.written, true)
    assert.equal(fs.existsSync(path.join(groupDir, 'decisions.jsonl')), true)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('shared-docs decision query/record CLI reads dual sources and writes only the canonical store', () => {
  const root = tempDir('decision-store-query-cli-')
  try {
    const groupDir = path.join(root, 'shared-docs', 'node')
    writeJson(path.join(groupDir, 'ledger.json'), legacyLedgerFixture())
    const legacyBefore = fs.readFileSync(path.join(groupDir, 'ledger.json'), 'utf8')
    const script = path.join(ROOT, 'scripts', 'docs-workflow', 'shared-docs-decisions.js')
    const record = spawnSync(process.execPath, [script, 'record',
      '--shared-docs', groupDir, '--kind', 'update_metadata', '--page', 'Client/oldMethod.md',
      '--outcome', 'accepted', '--actor-id', 'docs-reviewer', '--reason', 'metadata confirmed',
      '--metadata-json', '{"description":"oldMethod"}'], {encoding: 'utf8'})
    assert.equal(record.status, 0, record.stderr)
    const recorded = JSON.parse(record.stdout)
    assert.equal(recorded.appended, true)
    assert.equal(fs.readFileSync(path.join(groupDir, 'ledger.json'), 'utf8'), legacyBefore)
    const query = spawnSync(process.execPath, [script, 'query', '--shared-docs', groupDir, '--page', 'Client/oldMethod.md', '--latest'], {encoding: 'utf8'})
    assert.equal(query.status, 0, query.stderr)
    const result = JSON.parse(query.stdout)
    assert.ok(result.records.length >= 1)
    assert.ok(result.records.some(entry => entry.stage === 'update_metadata'))
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})
