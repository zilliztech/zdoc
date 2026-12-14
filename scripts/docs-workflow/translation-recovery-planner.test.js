'use strict'

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {finalizePublicationSelection, validatePublicationProgress, validatePublicationResults} = require('./publication-contracts')
const {
  buildRecoveryHandoff,
  extractArtifactZip,
  planTranslationRecovery: planTranslationRecoveryWithRequiredAudit,
  resolveReferenceManifestCheckpoint,
  validateDownloadedArtifactTree,
} = require('./translation-recovery-planner')

// The planner requires an explicit source generation audit; the shared
// permissive stub reports nothing published, so every legacy fixture replays
// with the pre-audit scoping. Generation exclusion tests inject strict audits.
const permissiveSourceGenerationAudit = Object.freeze({
  readPublishedRecords: async () => new Map(),
  readSourceHash: async () => null,
})
function planTranslationRecovery(options) {
  return planTranslationRecoveryWithRequiredAudit({sourceGenerationAudit: permissiveSourceGenerationAudit, ...options})
}
const {buildTranslationPublicationSelection} = require('./translation-publication-selection')
const {buildSummary} = require('../translation/reportSummary')

const SHA = character => character.repeat(40)
const HASH = value => crypto.createHash('sha256').update(value).digest('hex')
const RUN_ID = 42001
const RETAINED_TOOLING_SHA = 'b05b782e903716222b3fa08ca939f19737f2ecbd'
const RETAINED_WORKFLOW_SHA = '3d80c942f12e5e6bdf429240621af1fc723432e5'
const EXECUTION_TOOLING_SHA = '9'.repeat(40)
const SUCCESSFUL_STATUSES = new Set(['published', 'no_changes'])

function selectedUnit(target, group, order) {
  return {
    unitKey: `translation/${target}/${group}`,
    producerJob: group === 'guides' ? 'prepare_guides_publication_ready' : `translate:${target}/${group}`,
    strategy: group === 'guides' ? 'ja-guides' : 'checkpoint',
    target,
    group,
    sourceGroup: group,
    toolingSha: SHA('a'),
    sourceBaselineSha: SHA('b'),
    sourceCheckpointSha: SHA('c'),
    targetBranch: 'dev',
    artifacts: {
      checkpoint: `translation-checkpoint-${target}-${group}-${RUN_ID}`,
      baseline: `translation-baseline-${target}-${group}-${RUN_ID}`,
    },
    commitMessage: `publish ${target} ${group}`,
    validationCommands: [`validate ${target} ${group}`],
    environment: {},
    publicationOrder: order,
  }
}

function selection(runAttempt = 2, toolingSha = RETAINED_TOOLING_SHA, recoveryProvenance = null) {
  const identities = [
    ['ja-JP', 'guides'],
    ['ja-JP', 'python'], ['zh-CN-reference', 'python'],
    ['ja-JP', 'java'], ['zh-CN-reference', 'java'],
    ['ja-JP', 'node'], ['zh-CN-reference', 'node'],
    ['ja-JP', 'go'], ['zh-CN-reference', 'go'],
    ['ja-JP', 'cpp'], ['zh-CN-reference', 'cpp'],
    ['ja-JP', 'rust'], ['zh-CN-reference', 'rust'],
  ]
  const units = identities.map(([target, group], order) => ({...selectedUnit(target, group, order), toolingSha}))
    .map(({publicationOrder: _ignored, ...unit}) => unit)
  return finalizePublicationSelection({
    schemaVersion: 1,
    document: 'publication-selection',
    workflow: 'translation',
    repository: 'zilliztech/zdoc',
    runId: RUN_ID,
    runAttempt,
    toolingSha,
    targetBranch: 'dev',
    initialTargetSha: SHA('d'),
    sourceBaselineSha: SHA('d'),
    inputs: {selectedGroup: 'all', publish: true, runTranslations: true, ...(recoveryProvenance ? {recoveryProvenance} : {})},
    units,
  })
}

function sourceRecoveryProvenance(units = ['ja-JP/guides']) {
  return {
    schemaVersion: 2,
    kind: 'operator-recovery',
    sourceRepository: 'zilliztech/zdoc',
    sourceWorkflow: '.github/workflows/translate-codex.yml',
    sourceRunId: RUN_ID - 1,
    sourceRunAttempt: 1,
    sourceWorkflowSha: RETAINED_WORKFLOW_SHA,
    sourceToolingSha: RETAINED_TOOLING_SHA,
    executionToolingSha: RETAINED_TOOLING_SHA,
    sourceSelectionSha256: 'e'.repeat(64),
    publicationEvidence: {publisherJob: null, progress: [], results: null, resultsAbsenceReason: 'publish_ready-absent'},
    artifacts: units.map((unit, index) => ({
      unit,
      artifactId: 900 + index,
      artifactName: `translation-recovery-${unit.replace('/', '-')}-${RUN_ID - 1}-${index + 1}`,
      artifactDigest: `sha256:${'f'.repeat(64)}`,
      batchNumber: index + 1,
      retainedFileCount: 1,
      sourceCandidateCount: 1,
    })),
  }
}

function successfulPublicationResults(selected) {
  return validatePublicationResults({
    schemaVersion: 1,
    document: 'publication-results',
    workflow: 'translation',
    repository: selected.repository,
    runId: selected.runId,
    runAttempt: selected.runAttempt,
    selectionSha256: selected.selectionSha256,
    mode: 'publish',
    targetBranch: selected.targetBranch,
    initialTargetSha: selected.initialTargetSha,
    finalTargetSha: selected.initialTargetSha,
    startedAt: '2026-08-08T02:34:02.000Z',
    completedAt: '2026-08-08T02:35:19.000Z',
    overallStatus: 'success',
    units: selected.units.map((unit, index) => ({
      unitKey: unit.unitKey,
      producerJobId: index + 1000,
      producerCompletedAt: '2026-08-08T02:34:02.000Z',
      readyAt: '2026-08-08T02:34:02.000Z',
      sequence: index + 1,
      publishStartedAt: '2026-08-08T02:34:02.000Z',
      publishCompletedAt: '2026-08-08T02:35:19.000Z',
      baseSha: selected.initialTargetSha,
      resultSha: selected.initialTargetSha,
      commitShas: [],
      attempts: 1,
      status: 'no_changes',
      failure: null,
      reconciled: null,
    })),
    orchestratorFailure: null,
  }, {selection: selected, allowLegacyChineseRest: true})
}

function publicationResultsWithStatuses(selected, statusByUnitKey, overallStatus = 'failure', reconciledByUnitKey = {}) {
  return validatePublicationResults({
    schemaVersion: 1,
    document: 'publication-results',
    workflow: 'translation',
    repository: selected.repository,
    runId: selected.runId,
    runAttempt: selected.runAttempt,
    selectionSha256: selected.selectionSha256,
    mode: 'publish',
    targetBranch: selected.targetBranch,
    initialTargetSha: selected.initialTargetSha,
    finalTargetSha: selected.initialTargetSha,
    startedAt: '2026-08-08T02:34:02.000Z',
    completedAt: '2026-08-08T02:35:19.000Z',
    overallStatus,
    units: selected.units.map((unit, index) => {
      const status = statusByUnitKey[unit.unitKey] || 'publish_failed'
      const failure = SUCCESSFUL_STATUSES.has(status) ? null : {code: 'PUBLISH_FAILED', phase: 'publish', message: 'failed', retryable: false}
      return {
        unitKey: unit.unitKey,
        producerJobId: index + 1000,
        producerCompletedAt: '2026-08-08T02:34:02.000Z',
        readyAt: '2026-08-08T02:34:02.000Z',
        sequence: index + 1,
        publishStartedAt: '2026-08-08T02:34:02.000Z',
        publishCompletedAt: '2026-08-08T02:35:19.000Z',
        baseSha: selected.initialTargetSha,
        resultSha: selected.initialTargetSha,
        commitShas: [],
        attempts: 1,
        status,
        failure,
        reconciled: reconciledByUnitKey[unit.unitKey] ?? null,
      }
    }),
    orchestratorFailure: null,
  }, {selection: selected, allowLegacyChineseRest: true})
}

function writeJson(root, relative, value) {
  const target = path.join(root, relative)
  fs.mkdirSync(path.dirname(target), {recursive: true})
  fs.writeFileSync(target, `${JSON.stringify(value)}\n`)
}

function reportArtifact(root, candidateCount, target = 'ja-JP', group = 'guides', translated = candidateCount) {
  const locale = target === 'ja-JP' ? 'ja-JP' : 'zh-CN'
  const results = candidateCount === 0 ? [] : [{
    sourcePath: `content/en/${group}/source.md`,
    targetPath: target === 'ja-JP' ? `i18n/ja-JP/docusaurus-plugin-content-docs/current/${group}/source.md` : `content/zh-CN/reference/api/${group}/source.md`,
    sourceHash: 'f'.repeat(64), locale, target, status: translated ? 'translated' : 'failed',
    ...(translated ? {review: {pass: true, reviewerPass: true}, validationErrors: []} : {error: 'failed'}),
  }]
  writeJson(root, 'translation-report.json', {
    target, locale, results,
    checkpoint: {target, processed: candidateCount, remaining: 0, translated, failed: candidateCount - translated, generatedAt: '2026-08-08T01:59:00.000Z'},
  })
  fs.writeFileSync(path.join(root, 'translation-report.md'), `### Translation report\n\n- Pending: ${candidateCount}\n- Translated: ${translated}\n- Failed: ${candidateCount - translated}\n- Remaining: 0\n`)
}

function zeroWorkReportMarkdown(locale = 'ja-JP') {
  return buildSummary({manifest: {locale, items: []}})
}

function makeMarkdownOnlyZeroWork(value) {
  const report = value.artifacts.find(item => item.name === `translation-report-ja-JP-python-${RUN_ID}`)
  const reportRoot = value.payloads.get(report.id)
  fs.rmSync(path.join(reportRoot, 'translation-report.json'))
  fs.writeFileSync(path.join(reportRoot, 'translation-report.md'), zeroWorkReportMarkdown('ja-JP'))
  const recovery = value.artifacts.find(item => item.name === `translation-recovery-ja-JP-python-${RUN_ID}-0`)
  return {report, artifacts: value.artifacts.filter(artifact => artifact.id !== recovery.id)}
}

function recoveryArtifact(root, {target, group, translated = 1, toolingSha = RETAINED_TOOLING_SHA}) {
  const locale = target === 'ja-JP' ? 'ja-JP' : 'zh-CN'
  const sourcePath = `content/en/${group}/source.md`
  const targetPath = target === 'ja-JP' ? `i18n/ja-JP/docusaurus-plugin-content-docs/current/${group}/source.md` : `content/zh-CN/reference/api/${group}/source.md`
  const targetBytes = Buffer.from(`# ${target} ${group}\n`)
  writeJson(root, 'metadata.json', {
    schemaVersion: 1,
    locale,
    group,
    promptContractSha256: 'e'.repeat(64),
    model: 'translation-model',
    sourceSha: SHA('c'),
    toolingSha,
    translated,
    failed: 0,
    resumableFiles: 0,
    checkpointedChunks: 0,
  })
  const files = translated ? [{
    sourcePath,
    targetPath,
    sourceHash: 'f'.repeat(64),
    targetHash: HASH(targetBytes),
    targetSize: targetBytes.length,
    locale,
    group,
    promptContractSha256: 'e'.repeat(64),
    model: 'translation-model',
    status: 'translated',
  }] : []
  writeJson(root, 'manifest.json', {schemaVersion: 1, files})
  if (translated) {
    const translatedFile = path.join(root, 'translated-files', targetPath)
    fs.mkdirSync(path.dirname(translatedFile), {recursive: true})
    fs.writeFileSync(translatedFile, targetBytes)
  }
}

function fixture(t, overrides = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'translation-recovery-plan-'))
  t.after(() => fs.rmSync(root, {recursive: true, force: true}))
  const selected = selection(2, overrides.retainedToolingSha || RETAINED_TOOLING_SHA, overrides.recoveryProvenance || null)
  const payloads = new Map()
  const artifacts = []
  let nextId = 1
  function artifact(name, populate, extra = {}) {
    const directory = path.join(root, 'payloads', String(nextId))
    fs.mkdirSync(directory, {recursive: true})
    populate(directory)
    const record = {
      id: nextId++, name, expired: false, digest: `sha256:${'1'.repeat(64)}`,
      created_at: '2026-08-08T01:10:00.000Z', workflow_run: {id: RUN_ID, repository_id: 7, head_repository_id: 7},
      ...extra,
    }
    artifacts.push(record)
    payloads.set(record.id, directory)
    return record
  }
  artifact(`publication-selection-translation-${RUN_ID}-2`, directory => writeJson(directory, 'publication-selection.json', selected))
  for (const unit of selected.units.filter(unit => unit.strategy !== 'ja-guides')) {
    artifact(`translation-report-${unit.target}-${unit.group}-${RUN_ID}`, directory => reportArtifact(directory, 1, unit.target, unit.group))
    artifact(`translation-recovery-${unit.target}-${unit.group}-${RUN_ID}-0`, directory => recoveryArtifact(directory, {target: unit.target, group: unit.group, toolingSha: selected.toolingSha}))
  }
  for (const batch of [1, 2]) {
    artifact(`translation-report-ja-JP-guides-${RUN_ID}-batch-${batch}`, directory => reportArtifact(directory, 1, 'ja-JP', 'guides'))
    artifact(`translation-recovery-ja-JP-guides-${RUN_ID}-${batch}`, directory => recoveryArtifact(directory, {target: 'ja-JP', group: 'guides', toolingSha: selected.toolingSha}))
  }
  const run = {
    id: RUN_ID, status: 'completed', conclusion: 'failure', run_attempt: 2,
    path: '.github/workflows/translate-codex.yml', repository: {id: 7, full_name: 'zilliztech/zdoc'}, head_sha: RETAINED_WORKFLOW_SHA,
  }
  const attempts = new Map([
    [1, {...run, run_attempt: 1, status: 'completed', run_started_at: '2026-08-08T00:00:00.000Z', updated_at: '2026-08-08T00:59:00.000Z'}],
    [2, {...run, run_attempt: 2, status: 'completed', run_started_at: '2026-08-08T01:00:00.000Z', updated_at: '2026-08-08T02:00:00.000Z'}],
  ])
  const jobs = [{
    id: 100, name: 'prepare', run_attempt: 2, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T01:00:00.000Z', completed_at: '2026-08-08T01:05:00.000Z',
  }]
  let nextJobId = 101
  for (const unit of selected.units) {
    if (unit.strategy === 'ja-guides') {
      for (const batchNumber of [1, 2]) jobs.push({
        id: nextJobId++, name: `translate_guides_batches (${batchNumber - 1}, ${batchNumber}) / translate`,
        run_attempt: 2, status: 'completed', conclusion: 'failure',
        started_at: '2026-08-08T01:05:00.000Z', completed_at: '2026-08-08T02:00:00.000Z',
      })
    } else jobs.push({
      id: nextJobId++, name: `${unit.producerJob} / translate`, run_attempt: 2, status: 'completed', conclusion: 'failure',
      started_at: '2026-08-08T01:05:00.000Z', completed_at: '2026-08-08T02:00:00.000Z',
    })
  }
  const client = {
    async getRun() { return overrides.run || run },
    async getJob() { return overrides.job || null },
    async getAttempt(_runId, attempt) { return attempts.get(attempt) },
    async listArtifacts() { return overrides.artifacts || artifacts },
    async listJobs() { return overrides.jobs || jobs },
    async downloadArtifact(record, destination) {
      fs.cpSync(payloads.get(record.id), destination, {recursive: true})
    },
  }
  return {root, artifacts, payloads, client, selected, jobs, addArtifact: artifact}
}

test('rejects job IDs, wrong workflows, nonterminal attempts, expired selections, and ambiguous attempts before recovery planning', async t => {
  const base = fixture(t)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, publish: 'true', outputRoot: path.join(base.root, 'publish-string'), targetBaselineSha: SHA('9'), client: base.client}), /publish must be a boolean/i)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: 99, outputRoot: path.join(base.root, 'job'), targetBaselineSha: SHA('9'), client: {...base.client, getRun: async () => null, getJob: async () => ({id: 99})}}), /job ID/i)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(base.root, 'wrong'), targetBaselineSha: SHA('9'), client: {...base.client, getRun: async () => ({...(await base.client.getRun()), path: '.github/workflows/fetch-docs.yml'})}}), /allowlisted Translation workflow/i)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, previousRunAttempt: 2, outputRoot: path.join(base.root, 'active'), targetBaselineSha: SHA('9'), client: {...base.client, getAttempt: async (_id, attempt) => ({...(await base.client.getAttempt(_id, attempt)), status: 'in_progress'})}}), /terminal/i)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, previousRunAttempt: 1, outputRoot: path.join(base.root, 'rerunning'), targetBaselineSha: SHA('9'), client: {...base.client, getRun: async () => ({...(await base.client.getRun()), status: 'in_progress'})}}), /terminal/i)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, previousRunAttempt: 2, outputRoot: path.join(base.root, 'expired'), targetBaselineSha: SHA('9'), client: {...base.client, listArtifacts: async () => base.artifacts.map((artifact, index) => index === 0 ? {...artifact, expired: true} : artifact)}}), /expired/i)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, previousRunAttempt: 2, outputRoot: path.join(base.root, 'ambiguous'), targetBaselineSha: SHA('9'), client: {...base.client, listArtifacts: async () => [...base.artifacts, {...base.artifacts[0], id: 999}]}}), /ambiguous|exactly once/i)
})

test('authenticates the selection and exact artifact identities, generates the recovery map, and discovers every Guides batch', async t => {
  const value = fixture(t)
  const downloaded = []
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'output'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, publish: true,
    client: {...value.client, downloadArtifact: async (artifact, destination) => {
      downloaded.push(artifact.name)
      fs.cpSync(value.payloads.get(artifact.id), destination, {recursive: true})
    }},
  })
  assert.equal(planned.plan.previousRunId, RUN_ID)
  assert.equal(planned.plan.previousRunAttempt, 2)
  assert.equal(planned.plan.selectionSha256, value.selected.selectionSha256)
  assert.deepEqual(planned.plan.handoff, planned.handoff)
  assert.deepEqual(Object.keys(planned.plan.recoveryMap), value.selected.units.map(unit => `${unit.target}/${unit.group}`))
  assert.deepEqual(planned.plan.recoveryMap['ja-JP/guides'].artifacts.map(item => item.batchNumber), [1, 2])
  assert.equal(planned.plan.retainedFileCount, 14)
  assert.equal(planned.plan.sourceCandidateCount, 14)
  assert.deepEqual(planned.plan.rejected, [])
  assert.equal(planned.plan.compatibilityStatus, 'pending-current-contract-preflight')
  assert.equal('paidModelCalls' in planned.plan, false)
  assert.equal('recoveredFileCount' in planned.plan, false)
  assert.equal(planned.plan.publish, true)
  assert.equal(planned.handoff.toolingSha, EXECUTION_TOOLING_SHA)
  assert.equal(planned.handoff.targetBaselineSha, SHA('8'))
  assert.ok(planned.handoff.units.every(unit => unit.sourceCheckpointSha === SHA('c') && unit.targetBaselineSha === SHA('8')))
  assert.deepEqual({
    sourceWorkflowSha: planned.plan.provenance.sourceWorkflowSha,
    sourceToolingSha: planned.plan.provenance.sourceToolingSha,
    executionToolingSha: planned.plan.provenance.executionToolingSha,
  }, {
    sourceWorkflowSha: RETAINED_WORKFLOW_SHA,
    sourceToolingSha: RETAINED_TOOLING_SHA,
    executionToolingSha: EXECUTION_TOOLING_SHA,
  })
})

test('uses current reviewed execution tooling while preserving exact b05 retained source provenance', async t => {
  const value = fixture(t)
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'retained-boundary'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  })
  assert.equal(value.selected.toolingSha, RETAINED_TOOLING_SHA)
  assert.equal(planned.handoff.toolingSha, EXECUTION_TOOLING_SHA)
  assert.equal(planned.plan.provenance.sourceToolingSha, RETAINED_TOOLING_SHA)
  assert.equal(planned.plan.provenance.sourceWorkflowSha, RETAINED_WORKFLOW_SHA)
  assert.ok(planned.handoff.units.every((unit, index) => unit.sourceCheckpointSha === value.selected.units[index].sourceCheckpointSha))
})

test('authenticates exact producer identities through the operator recovery caller prefix', async t => {
  const authorizedUnits = selection().units.map(unit => `${unit.target}/${unit.group}`)
  const value = fixture(t, {recoveryProvenance: sourceRecoveryProvenance(authorizedUnits)})
  const run = {...(await value.client.getRun()), path: '.github/workflows/recover-translation.yml'}
  const jobs = value.jobs.map(job => ({...job, name: `run_translation / ${job.name}`}))
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'nested-recovery'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, getRun: async () => run, listJobs: async () => jobs},
  })
  assert.equal(planned.plan.provenance.sourceWorkflow, '.github/workflows/recover-translation.yml')
})

test('rejects chained operator recovery when the immutable selection has no authenticated original recovery scope', async t => {
  const value = fixture(t)
  const run = {...(await value.client.getRun()), path: '.github/workflows/recover-translation.yml'}
  const jobs = value.jobs.map(job => ({...job, name: `run_translation / ${job.name}`}))
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'missing-chained-scope'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, getRun: async () => run, listJobs: async () => jobs},
  }), /operator recovery.*provenance|authenticated.*recovery scope/i)
})

test('keeps chained operator recovery inside the authenticated original recovery scope', async t => {
  const value = fixture(t, {recoveryProvenance: sourceRecoveryProvenance()})
  const run = {...(await value.client.getRun()), path: '.github/workflows/recover-translation.yml'}
  const jobs = value.jobs.map(job => ({...job, name: `run_translation / ${job.name}`}))
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'chained-recovery-scope'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, getRun: async () => run, listJobs: async () => jobs},
  })

  assert.deepEqual(planned.handoff.units.map(unit => `${unit.target}/${unit.group}`), ['ja-JP/guides'])
  assert.deepEqual(Object.keys(planned.plan.recoveryMap), ['ja-JP/guides'])
  assert.equal(planned.plan.sourceCandidateCount, 2)
  assert.equal(planned.plan.retainedFileCount, 2)
})

test('rejects selection checksum or recovery identity mismatches and missing paid-work recovery artifacts', async t => {
  const checksum = fixture(t)
  const selectionPayload = checksum.payloads.get(checksum.artifacts[0].id)
  const tampered = JSON.parse(fs.readFileSync(path.join(selectionPayload, 'publication-selection.json'), 'utf8'))
  tampered.inputs.publish = false
  writeJson(selectionPayload, 'publication-selection.json', tampered)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(checksum.root, 'checksum'), targetBaselineSha: SHA('9'), client: checksum.client}), /selection checksum mismatch/i)

  const identity = fixture(t)
  const recovery = identity.artifacts.find(item => item.name.includes('recovery-ja-JP-python'))
  const metadataFile = path.join(identity.payloads.get(recovery.id), 'metadata.json')
  const metadata = JSON.parse(fs.readFileSync(metadataFile, 'utf8'))
  metadata.sourceSha = SHA('8')
  writeJson(identity.payloads.get(recovery.id), 'metadata.json', metadata)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(identity.root, 'identity'), targetBaselineSha: SHA('9'), client: identity.client}), /recovery artifact identity mismatch/i)

  const missing = fixture(t)
  await assert.rejects(() => planTranslationRecovery({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(missing.root, 'missing'), targetBaselineSha: SHA('9'), client: {...missing.client, listArtifacts: async () => missing.artifacts.filter(item => !item.name.includes('recovery-ja-JP-python'))}}), /missing recovery artifact.*before model/i)
})

test('keeps a genuinely selected positive-candidate unit even when its authenticated recovery artifact retains zero files', async t => {
  const value = fixture(t)
  const recovery = value.artifacts.find(item => item.name === `translation-recovery-ja-JP-python-${RUN_ID}-0`)
  const recoveryRoot = value.payloads.get(recovery.id)
  fs.rmSync(recoveryRoot, {recursive: true, force: true})
  fs.mkdirSync(recoveryRoot, {recursive: true})
  recoveryArtifact(recoveryRoot, {target: 'ja-JP', group: 'python', translated: 0})

  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'zero-retained-selected'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  })

  assert.equal(planned.plan.recoveryMap['ja-JP/python'].artifacts.length, 1)
  assert.equal(planned.plan.recoveryMap['ja-JP/python'].artifacts[0].retainedFileCount, 0)
  assert.equal(planned.plan.recoveryMap['ja-JP/python'].artifacts[0].sourceCandidateCount, 1)
  assert.equal(planned.handoff.units.some(unit => unit.target === 'ja-JP' && unit.group === 'python'), true)
})

test('accepts an authenticated fully-unprocessed batch from a failed producer and plans its candidates as pending', async t => {
  const value = fixture(t)
  addBatch3Evidence(value)

  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'unprocessed-batch-3'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  })

  const artifacts = planned.plan.recoveryMap['ja-JP/guides'].artifacts
  assert.equal(artifacts.length, 3)
  const batch3 = artifacts.find(artifact => artifact.batchNumber === 3)
  assert.equal(batch3.retainedFileCount, 0)
  assert.equal(batch3.sourceCandidateCount, 15)
  assert.equal(Object.hasOwn(batch3, 'evidenceKind'), false)

  const recoveryPlanBytes = Buffer.from(`${JSON.stringify(planned.plan)}\n`)
  const selection = buildTranslationPublicationSelection({
    handoff: planned.handoff,
    repository: 'zilliztech/zdoc',
    runId: RUN_ID + 1,
    runAttempt: 1,
    publish: false,
    runTranslations: true,
    recoveryProvenance: planned.plan.provenance,
    recoveryPlanBytes,
    recoveryPlanSha256: HASH(recoveryPlanBytes),
  })
  assert.deepEqual(selection.inputs.recoveryProvenance, planned.plan.provenance)
})

test('rejects an unprocessed markdown-only batch whose recovery artifact is missing', async t => {
  const value = fixture(t)
  addBatch3Evidence(value, {recovery: false})

  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'missing-empty-recovery'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  }), /Missing recovery artifact for ja-JP\/guides/)
})

test('rejects an unprocessed markdown-only batch when the authenticated recovery artifact retained work', async t => {
  const value = fixture(t)
  addBatch3Evidence(value)
  // The producer failed and the report claims zero work, but the retained
  // artifact for the same job window kept one translated file: contradiction.
  const recovery = value.artifacts.find(item => item.name === `translation-recovery-ja-JP-guides-${RUN_ID}-3`)
  recoveryArtifact(value.payloads.get(recovery.id), {target: 'ja-JP', group: 'guides', translated: 1, toolingSha: RETAINED_TOOLING_SHA})

  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'nonempty-recovery'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  }), /contradicts the fully-unprocessed batch report/)
})

test('rejects an unprocessed markdown-only batch whose counters are inconsistent', async t => {
  const value = fixture(t)
  addBatch3Evidence(value, {markdownTranslated: 1})

  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'inconsistent-counters'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  }), /unambiguous zero work or an authenticated fully-unprocessed batch/)
})

test('rejects a markdown-only unprocessed batch with duplicate or extra report fields', async t => {
  for (const [label, mutate] of [
    ['duplicate', markdown => markdown.replace('- Translated: 0\n', '- Translated: 0\n- Translated: 0\n')],
    ['extra', markdown => markdown.replace('- Remaining: 15\n', '- Remaining: 15\n- Paid model calls: false\n')],
  ]) {
    const value = fixture(t)
    addBatch3Evidence(value, {markdownMutate: mutate})
    await assert.rejects(() => planTranslationRecovery({
      repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, `noncanonical-${label}`),
      targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
    }), /unambiguous zero work or an authenticated fully-unprocessed batch/)
  }
})

test('rejects a markdown-only batch when its producer job succeeded', async t => {
  const value = fixture(t)
  addBatch3Evidence(value, {producerFailed: false})

  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'successful-producer'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  }), /unambiguous zero work or an authenticated fully-unprocessed batch/)
})

test('rejects an unprocessed batch recovery artifact outside its producer job window', async t => {
  const value = fixture(t)
  addBatch3Evidence(value, {recoveryInsideWindow: false})

  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'outside-window'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  }), /outside its producer job time window/)
})

test('rejects an unprocessed batch recovery artifact with mismatched retained tooling identity', async t => {
  const value = fixture(t)
  addBatch3Evidence(value)
  const recovery = value.artifacts.find(item => item.name === `translation-recovery-ja-JP-guides-${RUN_ID}-3`)
  recoveryArtifact(value.payloads.get(recovery.id), {target: 'ja-JP', group: 'guides', translated: 0, toolingSha: 'a'.repeat(40)})

  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'tooling-mismatch'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  }), /identity mismatch/)
})

function unprocessedMarkdownOnly(root, candidateCount, target = 'ja-JP', markdownTranslated = 0) {
  const locale = target === 'ja-JP' ? 'ja-JP' : 'zh-CN'
  fs.rmSync(path.join(root, 'translation-report.json'), {force: true})
  fs.writeFileSync(path.join(root, 'translation-report.md'), [
    '### Translation report',
    '',
    `- Locale: \`${locale}\``,
    `- Pending: ${candidateCount}`,
    '- Current English changes: 0',
    '- Missing Japanese targets: 0',
    `- Stale translations: ${candidateCount}`,
    `- Translated: ${markdownTranslated}`,
    '- Seeded files: 0',
    '- Seeded units: 0',
    '- Failed: 0',
    '- Resumable files: 0',
    '- Checkpointed chunks: 0',
    `- Remaining: ${candidateCount}`,
    '',
    `${candidateCount} file(s) were deferred to the next incremental run after checkpointing completed work.`,
    '',
  ].join('\n'))
}

function addBatch3Evidence(value, {recovery = true, reportInsideWindow = true, recoveryInsideWindow = true, producerFailed = true, markdownTranslated = 0, markdownMutate = value => value} = {}) {
  const job = {
    id: 900, name: 'translate_guides_batches (2, 3) / translate',
    run_attempt: 2, status: 'completed', conclusion: producerFailed ? 'failure' : 'success',
    started_at: '2026-08-08T02:00:00.000Z', completed_at: '2026-08-08T03:00:00.000Z',
  }
  value.jobs.push(job)
  value.addArtifact(`translation-report-ja-JP-guides-${RUN_ID}-batch-3`, directory => {
    unprocessedMarkdownOnly(directory, 15, 'ja-JP', markdownTranslated)
    const report = path.join(directory, 'translation-report.md')
    fs.writeFileSync(report, markdownMutate(fs.readFileSync(report, 'utf8')))
  },
    {created_at: reportInsideWindow ? '2026-08-08T02:30:00.000Z' : '2026-08-08T00:30:00.000Z'})
  if (recovery) {
    value.addArtifact(`translation-recovery-ja-JP-guides-${RUN_ID}-3`, directory => recoveryArtifact(directory, {target: 'ja-JP', group: 'guides', translated: 0, toolingSha: RETAINED_TOOLING_SHA}),
      {created_at: recoveryInsideWindow ? '2026-08-08T02:30:00.000Z' : '2026-08-08T01:30:00.000Z'})
  }
  return job
}

test('binds strict report JSON and exact producer job identity before accepting retained recovery', async t => {
  const missingJson = fixture(t)
  const report = missingJson.artifacts.find(item => item.name === `translation-report-ja-JP-python-${RUN_ID}`)
  fs.rmSync(path.join(missingJson.payloads.get(report.id), 'translation-report.json'))
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(missingJson.root, 'missing-report-json'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: missingJson.client,
  }), /translation report.*json|strict report|markdown-only.*zero work/i)

  const ambiguous = fixture(t)
  const duplicated = ambiguous.artifacts.find(item => item.name === `translation-report-ja-JP-python-${RUN_ID}`)
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(ambiguous.root, 'ambiguous-report'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...ambiguous.client, listArtifacts: async () => [...ambiguous.artifacts, {...duplicated, id: 9999}]},
  }), /translation report.*exactly once|ambiguous/i)

  const wrongJob = fixture(t)
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(wrongJob.root, 'wrong-job'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...wrongJob.client, listJobs: async () => wrongJob.jobs.filter(job => job.name !== 'translate:ja-JP/python / translate')},
  }), /producer job.*ja-JP\/python|job identity/i)

  const outsideWindow = fixture(t)
  const outsideReport = outsideWindow.artifacts.find(item => item.name === `translation-report-ja-JP-python-${RUN_ID}`)
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(outsideWindow.root, 'outside-job-window'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...outsideWindow.client, listArtifacts: async () => outsideWindow.artifacts.map(artifact => artifact.id === outsideReport.id ? {...artifact, created_at: '2026-08-08T02:30:00.000Z'} : artifact)},
  }), /producer job time window/i)
})

test('accepts the exact retained zero-work Markdown-only report without requiring a recovery artifact', async t => {
  const value = fixture(t)
  const zeroWork = makeMarkdownOnlyZeroWork(value)
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'zero-work'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, listArtifacts: async () => zeroWork.artifacts},
  })
  assert.equal(planned.plan.sourceCandidateCount, 13)
  assert.equal(planned.plan.retainedFileCount, 13)
  assert.equal(planned.plan.recoveryMap['ja-JP/python'], undefined)
  assert.equal(planned.handoff.units.some(unit => unit.target === 'ja-JP' && unit.group === 'python'), false)
  assert.equal(planned.plan.rejectedRecoveryCount, 0)
})

test('scopes the recovery handoff to authenticated recoverable units and omits proven zero-work units', async t => {
  const value = fixture(t)
  const retainedArtifacts = [...value.artifacts]
  for (const unit of value.selected.units.filter(unit => unit.strategy !== 'ja-guides')) {
    const reportName = `translation-report-${unit.target}-${unit.group}-${RUN_ID}`
    const report = retainedArtifacts.find(artifact => artifact.name === reportName)
    const reportRoot = value.payloads.get(report.id)
    fs.rmSync(path.join(reportRoot, 'translation-report.json'))
    fs.writeFileSync(path.join(reportRoot, 'translation-report.md'), zeroWorkReportMarkdown(unit.target === 'ja-JP' ? 'ja-JP' : 'zh-CN'))
    const recoveryName = `translation-recovery-${unit.target}-${unit.group}-${RUN_ID}-0`
    const recoveryIndex = retainedArtifacts.findIndex(artifact => artifact.name === recoveryName)
    retainedArtifacts.splice(recoveryIndex, 1)
  }

  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'scoped-zero-work'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, listArtifacts: async () => retainedArtifacts},
  })

  assert.deepEqual(planned.handoff.units.map(unit => `${unit.target}/${unit.group}`), ['ja-JP/guides'])
  assert.deepEqual(Object.keys(planned.plan.recoveryMap), ['ja-JP/guides'])
  assert.equal(planned.handoff.units[0].sourceBaselineSha, value.selected.units[0].sourceBaselineSha)
  assert.equal(planned.handoff.units[0].sourceCheckpointSha, value.selected.units[0].sourceCheckpointSha)
  assert.equal(planned.handoff.units[0].publicationOrder, 0)
  assert.equal(planned.plan.sourceCandidateCount, 2)
  assert.equal(planned.plan.retainedFileCount, 2)
})

test('skips failed units whose placeholder report proves zero work without a recovery artifact', async t => {
  const value = fixture(t)
  const retainedArtifacts = [...value.artifacts]
  for (const unit of value.selected.units.filter(unit => unit.strategy !== 'ja-guides' && unit.target === 'zh-CN-reference')) {
    const reportName = `translation-report-${unit.target}-${unit.group}-${RUN_ID}`
    const report = retainedArtifacts.find(artifact => artifact.name === reportName)
    const reportRoot = value.payloads.get(report.id)
    fs.rmSync(path.join(reportRoot, 'translation-report.json'))
    fs.writeFileSync(path.join(reportRoot, 'translation-report.md'), zeroWorkReportMarkdown('unknown'))
    const recoveryName = `translation-recovery-${unit.target}-${unit.group}-${RUN_ID}-0`
    const recoveryIndex = retainedArtifacts.findIndex(artifact => artifact.name === recoveryName)
    retainedArtifacts.splice(recoveryIndex, 1)
  }

  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'unknown-locale-zero-work'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, listArtifacts: async () => retainedArtifacts},
  })

  assert.deepEqual(planned.plan.recoveryMap['zh-CN-reference/python'], undefined)
  assert.equal(planned.handoff.units.some(unit => unit.target === 'zh-CN-reference'), false)
  assert.equal(planned.plan.rejectedRecoveryCount, 0)
})

test('keeps artifact digest, envelope, producer, and time-window authentication mandatory for Markdown-only zero work', async t => {
  const mutations = [
    {
      label: 'digest',
      artifacts: (zeroWork) => zeroWork.artifacts.map(artifact => artifact.id === zeroWork.report.id ? {...artifact, digest: 'sha256:invalid'} : artifact),
      jobs: value => value.jobs,
      error: /translation report artifact identity is invalid/i,
    },
    {
      label: 'envelope',
      artifacts: (zeroWork) => zeroWork.artifacts.map(artifact => artifact.id === zeroWork.report.id ? {...artifact, workflow_run: {...artifact.workflow_run, id: RUN_ID + 1}} : artifact),
      jobs: value => value.jobs,
      error: /recovery artifact identity mismatch/i,
    },
    {
      label: 'producer',
      artifacts: zeroWork => zeroWork.artifacts,
      jobs: value => value.jobs.filter(job => job.name !== 'translate:ja-JP/python / translate'),
      error: /producer job.*ja-JP\/python|job identity/i,
    },
    {
      label: 'time-window',
      artifacts: (zeroWork) => zeroWork.artifacts.map(artifact => artifact.id === zeroWork.report.id ? {...artifact, created_at: '2026-08-08T02:30:00.000Z'} : artifact),
      jobs: value => value.jobs,
      error: /producer job time window/i,
    },
  ]
  for (const mutation of mutations) {
    const value = fixture(t)
    const zeroWork = makeMarkdownOnlyZeroWork(value)
    await assert.rejects(() => planTranslationRecovery({
      repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, `zero-work-${mutation.label}`),
      targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
      client: {...value.client, listArtifacts: async () => mutation.artifacts(zeroWork), listJobs: async () => mutation.jobs(value)},
    }), mutation.error)
  }
})

test('rejects downloaded artifact bytes that do not match the authenticated digest', t => {
  const destination = fs.mkdtempSync(path.join(os.tmpdir(), 'translation-recovery-digest-'))
  t.after(() => fs.rmSync(destination, {recursive: true, force: true}))
  assert.throws(() => extractArtifactZip(Buffer.from('not-the-authenticated-archive'), destination, `sha256:${'0'.repeat(64)}`), /downloaded artifact digest mismatch/i)
})

test('keeps strict JSON mandatory for nonzero Markdown-only reports', async t => {
  const value = fixture(t)
  const report = value.artifacts.find(item => item.name === `translation-report-ja-JP-python-${RUN_ID}`)
  fs.rmSync(path.join(value.payloads.get(report.id), 'translation-report.json'))
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'nonzero-markdown-only'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
  }), /strict translation report json|markdown-only.*zero work/i)
})

test('rejects malformed or ambiguous zero-work Markdown-only reports', async t => {
  const mutations = [
    markdown => markdown.replace('- Pending: 0\n', '- Pending: 0\n- Pending: 0\n'),
    markdown => markdown.replace('- Translated: 0', '- Translated: 1'),
    markdown => markdown.replace('- Remaining: 0\n', ''),
    markdown => markdown.replace('\nNo documents require', '\n- Paid model calls: false\n\nNo documents require'),
  ]
  for (const [index, mutate] of mutations.entries()) {
    const value = fixture(t)
    const report = value.artifacts.find(item => item.name === `translation-report-ja-JP-python-${RUN_ID}`)
    const reportRoot = value.payloads.get(report.id)
    fs.rmSync(path.join(reportRoot, 'translation-report.json'))
    fs.writeFileSync(path.join(reportRoot, 'translation-report.md'), mutate(zeroWorkReportMarkdown('ja-JP')))
    await assert.rejects(() => planTranslationRecovery({
      repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, `malformed-zero-${index}`),
      targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
    }), /markdown-only.*zero work|translation report.*ambiguous/i)
  }
})

test('authenticates optional progress/results and requires terminal results only after a successful publisher', async t => {
  const tamperedProgress = fixture(t)
  tamperedProgress.addArtifact(`publication-progress-translation-${RUN_ID}-2-1`, directory => writeJson(directory, 'publication-progress.json', {schemaVersion: 1, document: 'publication-progress'}))
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(tamperedProgress.root, 'tampered-progress'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: tamperedProgress.client,
  }), /publication-progress|progress.*identity/i)

  const ambiguousResults = fixture(t)
  const resultName = `publication-results-translation-${RUN_ID}-2`
  ambiguousResults.addArtifact(resultName, directory => writeJson(directory, 'publication-results.json', {bad: true}))
  ambiguousResults.addArtifact(resultName, directory => writeJson(directory, 'publication-results.json', {bad: true}))
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(ambiguousResults.root, 'ambiguous-results'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: ambiguousResults.client,
  }), /publication results.*exactly once|ambiguous/i)

  const missingRequired = fixture(t)
  const publishJob = {
    id: 999, name: 'publish_ready', run_attempt: 2, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T01:05:00.000Z', completed_at: '2026-08-08T02:00:00.000Z',
  }
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(missingRequired.root, 'missing-results'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...missingRequired.client, listJobs: async () => [...missingRequired.jobs, publishJob]},
  }), /terminal publication results.*required|missing.*publication results/i)
})

test('skips already-published units instead of requiring their recovery artifacts', async t => {
  const value = fixture(t)
  const publishedKey = 'translation/ja-JP/python'
  const results = publicationResultsWithStatuses(value.selected, {[publishedKey]: 'no_changes'}, 'failure')
  value.addArtifact(`publication-results-translation-${RUN_ID}-2`, directory => writeJson(directory, 'publication-results.json', results))
  const publishJob = {
    id: 999, name: 'publish_ready', run_attempt: 2, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T01:05:00.000Z', completed_at: '2026-08-08T02:00:00.000Z',
  }
  const recoveryName = `translation-recovery-ja-JP-python-${RUN_ID}-0`

  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'skip-published'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {
      ...value.client,
      listJobs: async () => [...value.jobs, publishJob],
      listArtifacts: async () => value.artifacts.filter(artifact => artifact.name !== recoveryName),
    },
  })

  assert.equal(planned.plan.recoveryMap['ja-JP/python'], undefined)
  assert.ok(Object.keys(planned.plan.recoveryMap).length > 0)
})

test('does not skip a published-but-unreconciled zh-CN-reference unit whose derived state still needs reconciliation', async t => {
  const value = fixture(t)
  const publishedKey = 'translation/zh-CN-reference/python'
  const results = publicationResultsWithStatuses(value.selected, {[publishedKey]: 'no_changes'}, 'failure', {[publishedKey]: false})
  value.addArtifact(`publication-results-translation-${RUN_ID}-2`, directory => writeJson(directory, 'publication-results.json', results))
  const publishJob = {
    id: 999, name: 'publish_ready', run_attempt: 2, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T01:05:00.000Z', completed_at: '2026-08-08T02:00:00.000Z',
  }
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'recover-unreconciled'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {
      ...value.client,
      listJobs: async () => [...value.jobs, publishJob],
    },
  })

  // Content published but derived state unreconciled: the unit must re-enter
  // recovery rather than being dropped by the skip predicate.
  assert.equal(planned.plan.recoveryMap['zh-CN-reference/python'].artifacts.length, 1)
})

test('legacy publication results without reconciled conservatively recover published Chinese Reference units', async t => {
  const value = fixture(t)
  const publishedKey = 'translation/zh-CN-reference/python'
  const results = JSON.parse(JSON.stringify(publicationResultsWithStatuses(
    value.selected,
    {[publishedKey]: 'no_changes'},
    'failure',
  )))
  for (const unit of results.units) delete unit.reconciled
  value.addArtifact(`publication-results-translation-${RUN_ID}-2`, directory => writeJson(directory, 'publication-results.json', results))
  const publishJob = {
    id: 999, name: 'publish_ready', run_attempt: 2, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T01:05:00.000Z', completed_at: '2026-08-08T02:00:00.000Z',
  }

  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'recover-legacy-unreconciled'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, listJobs: async () => [...value.jobs, publishJob]},
  })

  assert.equal(planned.plan.recoveryMap['zh-CN-reference/python'].artifacts.length, 1)
  assert.equal(planned.plan.provenance.publicationEvidence.results.unitStatuses
    .find(unit => unit.unitKey === publishedKey).reconciled, false)
})

test('skips a published-and-reconciled zh-CN-reference unit but recovers every other failed unit', async t => {
  const value = fixture(t)
  const reconciledKey = 'translation/zh-CN-reference/python'
  const results = publicationResultsWithStatuses(value.selected, {[reconciledKey]: 'no_changes'}, 'failure', {[reconciledKey]: true})
  value.addArtifact(`publication-results-translation-${RUN_ID}-2`, directory => writeJson(directory, 'publication-results.json', results))
  const publishJob = {
    id: 999, name: 'publish_ready', run_attempt: 2, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T01:05:00.000Z', completed_at: '2026-08-08T02:00:00.000Z',
  }
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'skip-reconciled'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, listJobs: async () => [...value.jobs, publishJob]},
  })

  assert.equal(planned.plan.recoveryMap['zh-CN-reference/python'], undefined)
  assert.ok(Object.keys(planned.plan.recoveryMap).length > 0)
})

test('halts recovery planning after an orchestrator failure with unknown remote state', async t => {
  const value = fixture(t)
  const results = validatePublicationResults({
    schemaVersion: 1,
    document: 'publication-results',
    workflow: 'translation',
    repository: value.selected.repository,
    runId: value.selected.runId,
    runAttempt: value.selected.runAttempt,
    selectionSha256: value.selected.selectionSha256,
    mode: 'publish',
    targetBranch: value.selected.targetBranch,
    initialTargetSha: value.selected.initialTargetSha,
    finalTargetSha: value.selected.initialTargetSha,
    startedAt: '2026-08-08T02:34:02.000Z',
    completedAt: '2026-08-08T02:35:19.000Z',
    overallStatus: 'orchestrator_failed',
    units: value.selected.units.map((unit, index) => ({
      unitKey: unit.unitKey,
      producerJobId: index + 1000,
      producerCompletedAt: '2026-08-08T02:34:02.000Z',
      readyAt: '2026-08-08T02:34:02.000Z',
      sequence: index + 1,
      publishStartedAt: '2026-08-08T02:34:02.000Z',
      publishCompletedAt: '2026-08-08T02:35:19.000Z',
      baseSha: value.selected.initialTargetSha,
      resultSha: value.selected.initialTargetSha,
      commitShas: [],
      attempts: 1,
      status: 'no_changes',
      failure: null,
      reconciled: null,
    })),
    orchestratorFailure: {code: 'REMOTE_STATE_UNKNOWN', phase: 'push_probe', message: 'remote state unknown', retryable: false},
  }, {selection: value.selected, allowLegacyChineseRest: true})
  value.addArtifact(`publication-results-translation-${RUN_ID}-2`, directory => writeJson(directory, 'publication-results.json', results))
  const publishJob = {
    id: 999, name: 'publish_ready', run_attempt: 2, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T01:05:00.000Z', completed_at: '2026-08-08T02:00:00.000Z',
  }
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'halt-orchestrator-failed'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, listJobs: async () => [...value.jobs, publishJob]},
  }), /orchestrator failure|unknown remote state/i)
})

test('treats a skipped publish_ready as an absent publisher for publish-enabled failed producers', async t => {
  const value = fixture(t)
  // Publish-enabled standalone runs route publication through
  // authenticate_publication_ready + dispatch_publication, so the inline
  // publish_ready row is ALWAYS skipped (whether the producer run ultimately
  // succeeds or fails) and carries no timestamps; it must authenticate as
  // "no publisher ran" instead of failing recovery planning (production run
  // 37898506986).
  const skippedPublisherJob = {
    id: 93046385599,
    name: 'publish_ready',
    run_attempt: 2,
    status: 'completed',
    conclusion: 'skipped',
    started_at: null,
    completed_at: null,
  }
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc',
    previousRunId: RUN_ID,
    outputRoot: path.join(value.root, 'skipped-publisher'),
    targetBaselineSha: SHA('8'),
    executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...value.client, listJobs: async () => [...value.jobs, skippedPublisherJob]},
  })
  assert.equal(planned.plan.provenance.publicationEvidence.publisherJob, null)
  assert.equal(planned.plan.provenance.publicationEvidence.resultsAbsenceReason, 'publish_ready-skipped')

  // Treating the skipped row as absent must not weaken tamper detection:
  // publication evidence attributed to a run whose only publisher row never
  // executed still fails closed, exactly like an absent publisher.
  const tampered = fixture(t)
  tampered.addArtifact(`publication-progress-translation-${RUN_ID}-2-1`, directory => writeJson(directory, 'publication-progress.json', {schemaVersion: 1, document: 'publication-progress'}))
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc',
    previousRunId: RUN_ID,
    outputRoot: path.join(tampered.root, 'skipped-publisher-tampered'),
    targetBaselineSha: SHA('8'),
    executionToolingSha: EXECUTION_TOOLING_SHA,
    client: {...tampered.client, listJobs: async () => [...tampered.jobs, skippedPublisherJob]},
  }), /publication progress or results identity has no publish_ready producer job/i)
})

test('canonicalizes seconds-precision publisher timestamps before binding post-cutover recovery provenance', async t => {
  const value = fixture(t)
  const publisherJob = {
    id: 93046385588,
    name: 'publish_ready',
    run_attempt: 2,
    status: 'completed',
    conclusion: 'success',
    started_at: '2026-08-08T02:34:02Z',
    completed_at: '2026-08-08T02:35:19Z',
  }
  value.addArtifact(
    `publication-results-translation-${RUN_ID}-2`,
    directory => writeJson(directory, 'publication-results.json', publicationResultsWithStatuses(value.selected, {})),
    {created_at: '2026-08-08T02:35:19.000Z'},
  )

  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc',
    previousRunId: RUN_ID,
    outputRoot: path.join(value.root, 'seconds-precision-publisher'),
    targetBaselineSha: SHA('8'),
    executionToolingSha: EXECUTION_TOOLING_SHA,
    publish: true,
    client: {...value.client, listJobs: async () => [...value.jobs, publisherJob]},
  })
  const recoveryPlanBytes = fs.readFileSync(path.join(planned.bundleRoot, 'recovery-plan.json'))
  const rebuilt = buildTranslationPublicationSelection({
    handoff: planned.handoff,
    repository: 'zilliztech/zdoc',
    runId: RUN_ID + 1,
    runAttempt: 1,
    publish: true,
    runTranslations: false,
    recoveryProvenance: planned.plan.provenance,
    recoveryPlanBytes,
    recoveryPlanSha256: planned.recoveryPlanSha256,
  })
  assert.deepEqual(planned.plan.provenance.publicationEvidence.publisherJob, {
    jobId: 93046385588,
    status: 'completed',
    conclusion: 'success',
    startedAt: '2026-08-08T02:34:02.000Z',
    completedAt: '2026-08-08T02:35:19.000Z',
  })
  assert.equal(rebuilt.inputs.recoveryProvenance.publicationEvidence.publisherJob.startedAt, '2026-08-08T02:34:02.000Z')
  assert.equal(rebuilt.inputs.recoveryProvenance.publicationEvidence.publisherJob.completedAt, '2026-08-08T02:35:19.000Z')
})

test('rejects missing, invalid, or reversed publisher timestamps at the Jobs API boundary', async t => {
  const cases = [
    {started_at: undefined, completed_at: '2026-08-08T02:35:19Z'},
    {started_at: 'not-a-timestamp', completed_at: '2026-08-08T02:35:19Z'},
    {started_at: '2026-08-08T02:35:20Z', completed_at: '2026-08-08T02:35:19Z'},
  ]
  for (const [index, timestamps] of cases.entries()) {
    const value = fixture(t)
    const publisherJob = {
      id: 93046385588 + index,
      name: 'publish_ready',
      run_attempt: 2,
      status: 'completed',
      conclusion: 'failure',
      ...timestamps,
    }
    await assert.rejects(() => planTranslationRecovery({
      repository: 'zilliztech/zdoc',
      previousRunId: RUN_ID,
      outputRoot: path.join(value.root, `invalid-publisher-time-${index}`),
      targetBaselineSha: SHA('8'),
      executionToolingSha: EXECUTION_TOOLING_SHA,
      client: {...value.client, listJobs: async () => [...value.jobs, publisherJob]},
    }), /publish_ready job timestamps are invalid/i)
  }
})

test('builds a new schema-v2 handoff from preserved source provenance and the queue-owned target baseline', () => {
  const selected = selection()
  const handoff = buildRecoveryHandoff(selected, SHA('9'), EXECUTION_TOOLING_SHA)
  assert.equal(handoff.schemaVersion, 2)
  assert.equal(handoff.toolingSha, EXECUTION_TOOLING_SHA)
  assert.equal(handoff.targetBaselineSha, SHA('9'))
  assert.ok(handoff.units.every(unit => unit.sourceBaselineSha === SHA('b')))
  assert.ok(handoff.units.every(unit => unit.sourceCheckpointSha === SHA('c')))
  assert.ok(handoff.units.every(unit => unit.targetBaselineSha === SHA('9')))

  const scoped = buildRecoveryHandoff(selected, SHA('9'), EXECUTION_TOOLING_SHA, [{
    ...selected.units[0],
    sourceBaselineSha: SHA('7'),
    sourceCheckpointSha: SHA('8'),
  }])
  assert.equal(scoped.units[0].sourceBaselineSha, selected.units[0].sourceBaselineSha)
  assert.equal(scoped.units[0].sourceCheckpointSha, selected.units[0].sourceCheckpointSha)
})

test('resolves the latest target baseline only after authenticating the previous selection', async t => {
  const value = fixture(t)
  const observed = []
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'resolved'),
    client: value.client,
    targetResolver: async targetBranch => { observed.push(targetBranch); return SHA('9') },
  })
  assert.deepEqual(observed, ['dev'])
  assert.equal(planned.handoff.targetBaselineSha, SHA('9'))
})

test('rejects symlinks and duplicate recovery file identities', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'translation-recovery-tree-'))
  t.after(() => fs.rmSync(root, {recursive: true, force: true}))
  recoveryArtifact(root, {target: 'ja-JP', group: 'python'})
  fs.symlinkSync('/private/tmp', path.join(root, 'translated-files', 'escape'))
  assert.throws(() => validateDownloadedArtifactTree(root), /symlink/i)
  fs.rmSync(path.join(root, 'translated-files', 'escape'))
  const manifestFile = path.join(root, 'manifest.json')
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'))
  manifest.files.push({...manifest.files[0]})
  writeJson(root, 'manifest.json', manifest)
  assert.throws(() => validateDownloadedArtifactTree(root), /duplicate/i)
})


test('applies source checkpoint overrides for guides in the recovery handoff', () => {
  const selected = selection()
  const scoped = selected.units.filter(unit => unit.target + '/' + unit.group !== 'zh-CN-reference/rest')
  const handoff = buildRecoveryHandoff(selected, SHA('9'), EXECUTION_TOOLING_SHA, scoped, { 'ja-JP/guides': SHA('e') })
  const guides = handoff.units.find(unit => unit.target === 'ja-JP' && unit.group === 'guides')
  assert.equal(guides.sourceCheckpointSha, SHA('e'))
  assert.equal(guides.sourceBaselineSha, SHA('b'))
  assert.equal(guides.targetBaselineSha, SHA('9'))
  for (const unit of handoff.units) {
    if (unit.group !== 'guides') assert.equal(unit.sourceCheckpointSha, SHA('c'))
  }
})

test('forwardSourceAuthorityCheckpoints forwards only the guides checkpoint', async t => {
  const value = fixture(t)
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'forwarded'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
    forwardSourceAuthorityCheckpoints: async (unit, targetBaselineSha) => {
      assert.equal(targetBaselineSha, SHA('8'))
      return unit.group === 'guides' ? SHA('e') : unit.sourceCheckpointSha
    },
  })
  const guides = planned.handoff.units.find(unit => unit.target === 'ja-JP' && unit.group === 'guides')
  assert.equal(guides.sourceCheckpointSha, SHA('e'))
  for (const unit of planned.handoff.units) {
    if (unit.group !== 'guides') assert.equal(unit.sourceCheckpointSha, SHA('c'))
  }
})

test('forwardSourceAuthorityCheckpoints rejects a non-SHA resolved checkpoint', async t => {
  const value = fixture(t)
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'bad-forward'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
    forwardSourceAuthorityCheckpoints: async () => 'not-a-sha',
  }), /must be an exact commit SHA/)
})

test('forwardReferenceManifestCheckpoints forwards the manifest-bound checkpoint for both tracks of a source group', async t => {
  const value = fixture(t)
  const resolvedGroups = []
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'reference-forwarded'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
    forwardReferenceManifestCheckpoints: async (unit, targetBaselineSha) => {
      assert.equal(targetBaselineSha, SHA('8'))
      resolvedGroups.push(unit.sourceGroup)
      return SHA('e')
    },
  })
  for (const unit of planned.handoff.units) {
    if (unit.group === 'guides') assert.equal(unit.sourceCheckpointSha, SHA('c'))
    else assert.equal(unit.sourceCheckpointSha, SHA('e'), `${unit.target}/${unit.group} must carry the group-forwarded checkpoint`)
  }
  assert.deepEqual([...new Set(resolvedGroups)].sort(), ['cpp', 'go', 'java', 'node', 'python', 'rust'])
})

test('forwardReferenceManifestCheckpoints rejects a non-SHA resolved checkpoint', async t => {
  const value = fixture(t)
  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(value.root, 'bad-reference-forward'),
    targetBaselineSha: SHA('8'), executionToolingSha: EXECUTION_TOOLING_SHA, client: value.client,
    forwardReferenceManifestCheckpoints: async () => 'not-a-sha',
  }), /Forwarded Reference manifest checkpoint .* must be an exact commit SHA/)
})

// Models the production shape that broke run 39892871378: the baseline's
// Reference source manifest binds a fetch commit newer than the immutable
// source checkpoint, with the recovered group's own sources unchanged.
// Java is the fixture's unchanged drift-checked group (python carries a
// MilvusClientV2 advance between the checkpoint and the manifest commit, so
// python is the fixture's drift group). Landing-page tests opt out of that
// advance: `skipPythonAdvance` moves the manifest commit's content outside
// every owned root, and `pythonLandingAtCheckpoint` puts the master-authored
// python landing page inside the checkpoint tree so its later removal is a
// preserved-path-only change.
function referenceForwardingRepository(t, {skipPythonAdvance = false, pythonLandingAtCheckpoint = false} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reference-forwarding-'))
  t.after(() => fs.rmSync(root, {recursive: true, force: true}))
  const {execFileSync} = require('node:child_process')
  const run = args => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8'}).trim()
  const commit = message => {
    run(['add', '.'])
    run(['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-m', message])
    return run(['rev-parse', 'HEAD'])
  }
  const write = (relative, content) => {
    const file = path.join(root, relative)
    fs.mkdirSync(path.dirname(file), {recursive: true})
    fs.writeFileSync(file, content)
  }
  const bindManifest = sourceCommit => write('generated/en/manifests/reference.json', `${JSON.stringify({schemaVersion: 1, sourceCommit})}\n`)
  run(['init', '-b', 'main'])
  if (pythonLandingAtCheckpoint) write('content/en/reference/api/python/python/python.md', 'landing page\n')
  write('content/en/reference/api/java/java/v2/Collections.md', 'collections\n')
  write('content/en/reference/api/python/python/MilvusClient.md', 'client\n')
  const sourceBaseline = commit('source baseline')
  bindManifest(sourceBaseline)
  const sourceCheckpoint = commit('source checkpoint')
  if (skipPythonAdvance) {
    write('content/en/reference/api/RELEASE-NOTES.md', 'side advance outside every owned root\n')
  } else {
    write('content/en/reference/api/python/python/MilvusClientV2.md', 'client v2\n')
  }
  const manifestCommit = commit('manifest commit advances, checkpoint manifest binding kept')
  bindManifest(manifestCommit)
  write('content/zh-CN/reference/api/python/python/MilvusClient.md', '客户端\n')
  const targetBaseline = commit('target baseline keeps the manifest binding')
  return {root, sourceBaseline, sourceCheckpoint, manifestCommit, targetBaseline, run, commit, write, bindManifest}
}

test('resolveReferenceManifestCheckpoint forwards to the manifest-bound commit when group sources are unchanged', async t => {
  const repository = referenceForwardingRepository(t)
  const resolved = resolveReferenceManifestCheckpoint({
    repository: repository.root,
    sourceCheckpointSha: repository.sourceCheckpoint,
    sourceBaselineSha: repository.sourceBaseline,
    targetBaselineSha: repository.targetBaseline,
    group: 'java',
  })
  assert.equal(resolved, repository.manifestCommit)
})

test('resolveReferenceManifestCheckpoint keeps the checkpoint when the baseline manifest already binds it', async t => {
  const repository = referenceForwardingRepository(t)
  repository.bindManifest(repository.sourceCheckpoint)
  const baseline = repository.commit('baseline binds the source checkpoint')
  const resolved = resolveReferenceManifestCheckpoint({
    repository: repository.root,
    sourceCheckpointSha: repository.sourceCheckpoint,
    sourceBaselineSha: repository.sourceBaseline,
    targetBaselineSha: baseline,
    group: 'java',
  })
  assert.equal(resolved, repository.sourceCheckpoint)
})

test('resolveReferenceManifestCheckpoint keeps the checkpoint when the baseline predates the Reference manifest', async t => {
  const repository = referenceForwardingRepository(t)
  const resolved = resolveReferenceManifestCheckpoint({
    repository: repository.root,
    sourceCheckpointSha: repository.sourceCheckpoint,
    sourceBaselineSha: repository.sourceBaseline,
    targetBaselineSha: repository.sourceBaseline,
    group: 'java',
  })
  assert.equal(resolved, repository.sourceCheckpoint)
})

test('resolveReferenceManifestCheckpoint rejects when the recovered group source changed', async t => {
  const repository = referenceForwardingRepository(t)
  repository.write('content/en/reference/api/java/java/v2/Collections.md', 'collections revised\n')
  const changedSourceCommit = repository.commit('java source moves')
  repository.bindManifest(changedSourceCommit)
  const targetBaseline = repository.commit('baseline binds the changed source commit')
  assert.throws(() => resolveReferenceManifestCheckpoint({
    repository: repository.root,
    sourceCheckpointSha: repository.sourceCheckpoint,
    sourceBaselineSha: repository.sourceBaseline,
    targetBaselineSha: targetBaseline,
    group: 'java',
  }), /changed between the source checkpoint and the target baseline manifest commit/)
})

test('resolveReferenceManifestCheckpoint forwards when only a preserved landing page changed', async t => {
  const repository = referenceForwardingRepository(t, {skipPythonAdvance: true})
  // The python landing page is master-authoritative: it reaches the content
  // branch through the master→dev sync (which re-binds the manifest to the
  // sync candidate) and never through a fetch publish, so the checkpoint
  // cannot advance for it. Python (like go) owns the parent root that
  // contains the landing page, so this exercises the preserved-path
  // exclusion; java's landing page sits outside its owned v1/v2 roots and
  // would make this test vacuous.
  repository.write('content/en/reference/api/python/python/python.md', 'landing page advanced\n')
  const landingCommit = repository.commit('python landing page moves outside a fetch publish')
  repository.bindManifest(landingCommit)
  const targetBaseline = repository.commit('baseline binds the landing commit')
  const resolved = resolveReferenceManifestCheckpoint({
    repository: repository.root,
    sourceCheckpointSha: repository.sourceCheckpoint,
    sourceBaselineSha: repository.sourceBaseline,
    targetBaselineSha: targetBaseline,
    group: 'python',
  })
  assert.equal(resolved, landingCommit)
})

test('resolveReferenceManifestCheckpoint forwards when a preserved landing page was deleted at the manifest commit', async t => {
  const repository = referenceForwardingRepository(t, {skipPythonAdvance: true, pythonLandingAtCheckpoint: true})
  repository.run(['rm', '-q', 'content/en/reference/api/python/python/python.md'])
  const deletionCommit = repository.commit('python landing page deleted outside a fetch publish')
  repository.bindManifest(deletionCommit)
  const targetBaseline = repository.commit('baseline binds the deletion commit')
  const resolved = resolveReferenceManifestCheckpoint({
    repository: repository.root,
    sourceCheckpointSha: repository.sourceCheckpoint,
    sourceBaselineSha: repository.sourceBaseline,
    targetBaselineSha: targetBaseline,
    group: 'python',
  })
  assert.equal(resolved, deletionCommit)
})

test('resolveReferenceManifestCheckpoint rejects a manifest commit outside the checkpoint lineage', async t => {
  const repository = referenceForwardingRepository(t)
  repository.run(['checkout', '-q', '-b', 'side', repository.sourceBaseline])
  repository.write('content/en/reference/api/python/python/MilvusClientV3.md', 'side\n')
  const sideCommit = repository.commit('side advance')
  repository.bindManifest(sideCommit)
  const sideBaseline = repository.commit('side baseline')
  assert.throws(() => resolveReferenceManifestCheckpoint({
    repository: repository.root,
    sourceCheckpointSha: repository.sourceCheckpoint,
    sourceBaselineSha: repository.sourceBaseline,
    targetBaselineSha: sideBaseline,
    group: 'java',
  }), /not a descendant of the source checkpoint/)
})

test('authenticates split-publication evidence from the dispatched publisher run', async t => {
  const PUBLISHER_RUN_ID = 555001
  const base = fixture(t)
  base.addArtifact(`docs-translation-publication-handoff-${RUN_ID}`, directory => writeJson(directory, 'publication-handoff.json', {
    schemaVersion: 1,
    producerRunId: RUN_ID,
    producerRunAttempt: 2,
    publisherRunId: PUBLISHER_RUN_ID,
    publisherRunAttempt: 1,
    publisherRunUrl: `https://github.com/zilliztech/zdoc/actions/runs/${PUBLISHER_RUN_ID}`,
  }))
  const statusByUnitKey = {}
  for (const unit of base.selected.units) statusByUnitKey[unit.unitKey] = unit.unitKey === 'translation/ja-JP/python' || unit.unitKey === 'translation/zh-CN-reference/python' ? 'no_changes' : 'publish_failed'
  const raw = JSON.parse(JSON.stringify(publicationResultsWithStatuses(base.selected, statusByUnitKey, 'failure')))
  const publisherBound = validatePublicationResults({...raw, publisherRunId: PUBLISHER_RUN_ID, publisherRunAttempt: 1}, {selection: base.selected, allowLegacyChineseRest: true})
  const publisherPayloadRoot = path.join(base.root, 'publisher-payloads')
  writeJson(publisherPayloadRoot, 'publication-results.json', publisherBound)
  const publisherArtifacts = [{
    id: 9001,
    name: `publication-results-translation-${RUN_ID}-2`,
    expired: false,
    digest: `sha256:${'2'.repeat(64)}`,
    created_at: '2026-08-08T02:30:00.000Z',
    workflow_run: {id: PUBLISHER_RUN_ID, repository_id: 7, head_repository_id: 7},
  }]
  const publisherRun = {
    id: PUBLISHER_RUN_ID, status: 'completed', conclusion: 'failure', run_attempt: 1,
    path: '.github/workflows/publish-translation.yml', repository: {id: 7, full_name: 'zilliztech/zdoc'}, head_sha: RETAINED_WORKFLOW_SHA,
  }
  const publisherJobs = [{
    id: 7001, name: 'publish_ready', run_attempt: 1, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T02:00:00.000Z', completed_at: '2026-08-08T02:40:00.000Z',
  }]
  const client = {
    ...base.client,
    async getRun(runId) { return Number(runId) === PUBLISHER_RUN_ID ? publisherRun : base.client.getRun(runId) },
    async listArtifacts(runId) { return Number(runId) === PUBLISHER_RUN_ID ? publisherArtifacts : base.client.listArtifacts(runId) },
    async listJobs(runId, attempt) { return Number(runId) === PUBLISHER_RUN_ID ? publisherJobs : base.client.listJobs(runId, attempt) },
    async downloadArtifact(record, destination) {
      if (record.id === 9001) {
        fs.cpSync(publisherPayloadRoot, destination, {recursive: true})
        return
      }
      return base.client.downloadArtifact(record, destination)
    },
  }

  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc',
    previousRunId: RUN_ID,
    outputRoot: path.join(base.root, 'split-plan'),
    targetBaselineSha: SHA('9'),
    client,
  })

  const provenance = planned.plan.provenance
  assert.ok(provenance)
  assert.equal(provenance.publicationEvidence.publisherRunId, PUBLISHER_RUN_ID)
  assert.equal(provenance.publicationEvidence.publisherRunAttempt, 1)
  assert.equal(provenance.publicationEvidence.results.overallStatus, 'failure')
  assert.ok(!('ja-JP/python' in planned.plan.recoveryMap))
  assert.ok(!('zh-CN-reference/python' in planned.plan.recoveryMap))
  assert.ok('ja-JP/java' in planned.plan.recoveryMap)
})

test('authenticates split-publication progress uploaded only by the dispatched publisher run', async t => {
  const PUBLISHER_RUN_ID = 555004
  const base = fixture(t)
  base.addArtifact(`docs-translation-publication-handoff-${RUN_ID}`, directory => writeJson(directory, 'publication-handoff.json', {
    schemaVersion: 1,
    producerRunId: RUN_ID,
    producerRunAttempt: 2,
    publisherRunId: PUBLISHER_RUN_ID,
    publisherRunAttempt: 1,
    publisherRunUrl: `https://github.com/zilliztech/zdoc/actions/runs/${PUBLISHER_RUN_ID}`,
  }))
  // A producer run that failed mid-run (after dispatching its publisher) never
  // uploads progress shadow copies: run 39352608787 carried zero
  // publication-progress artifacts while its publisher published revisions
  // 1..6 under the producer's selection identity.
  const statusByUnitKey = {}
  for (const unit of base.selected.units) statusByUnitKey[unit.unitKey] = unit.unitKey === 'translation/zh-CN-reference/java' ? 'publish_failed' : 'no_changes'
  const raw = JSON.parse(JSON.stringify(publicationResultsWithStatuses(base.selected, statusByUnitKey, 'failure')))
  const publisherBound = validatePublicationResults({...raw, publisherRunId: PUBLISHER_RUN_ID, publisherRunAttempt: 1}, {selection: base.selected, allowLegacyChineseRest: true})
  const publisherPayloadRoot = path.join(base.root, 'publisher-payloads')
  for (const revision of [1, 2]) {
    const snapshot = validatePublicationProgress({
      schemaVersion: 1,
      document: 'publication-progress',
      workflow: 'translation',
      repository: base.selected.repository,
      runId: base.selected.runId,
      runAttempt: base.selected.runAttempt,
      selectionSha256: base.selected.selectionSha256,
      publisherRunId: PUBLISHER_RUN_ID,
      publisherRunAttempt: 1,
      mode: 'publish',
      revision,
      generatedAt: '2026-08-08T02:30:00.000Z',
      activeUnitKey: null,
      queue: [],
      units: base.selected.units.map(unit => ({
        unitKey: unit.unitKey,
        state: 'ready',
        producerJobId: null,
        producerCompletedAt: null,
        readyAt: null,
        sequence: null,
        publishStartedAt: null,
        publishCompletedAt: null,
        baseSha: null,
        resultSha: null,
        commitShas: [],
        attempts: 0,
        failure: null,
      })),
    }, {selection: base.selected})
    writeJson(publisherPayloadRoot, `progress-${revision}/publication-progress-${revision}.json`, snapshot)
  }
  writeJson(publisherPayloadRoot, 'publication-results.json', publisherBound)
  const publisherArtifacts = [1, 2].map(revision => ({
    id: 9100 + revision,
    name: `publication-progress-translation-${RUN_ID}-2-${revision}`,
    expired: false,
    digest: `sha256:${String(revision).repeat(64)}`,
    created_at: '2026-08-08T02:30:00.000Z',
    workflow_run: {id: PUBLISHER_RUN_ID, repository_id: 7, head_repository_id: 7},
  })).concat([{
    id: 9103,
    name: `publication-results-translation-${RUN_ID}-2`,
    expired: false,
    digest: `sha256:${'4'.repeat(64)}`,
    created_at: '2026-08-08T02:35:00.000Z',
    workflow_run: {id: PUBLISHER_RUN_ID, repository_id: 7, head_repository_id: 7},
  }])
  const publisherPayloadByArtifactId = new Map([
    [9101, path.join(publisherPayloadRoot, 'progress-1')],
    [9102, path.join(publisherPayloadRoot, 'progress-2')],
    [9103, publisherPayloadRoot],
  ])
  const publisherRun = {
    id: PUBLISHER_RUN_ID, status: 'completed', conclusion: 'failure', run_attempt: 1,
    path: '.github/workflows/publish-translation.yml', repository: {id: 7, full_name: 'zilliztech/zdoc'}, head_sha: RETAINED_WORKFLOW_SHA,
  }
  const publisherJobs = [{
    id: 7003, name: 'publish_ready', run_attempt: 1, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T02:00:00.000Z', completed_at: '2026-08-08T02:40:00.000Z',
  }]
  const client = {
    ...base.client,
    async getRun(runId) { return Number(runId) === PUBLISHER_RUN_ID ? publisherRun : base.client.getRun(runId) },
    async listArtifacts(runId) { return Number(runId) === PUBLISHER_RUN_ID ? publisherArtifacts : base.client.listArtifacts(runId) },
    async listJobs(runId, attempt) { return Number(runId) === PUBLISHER_RUN_ID ? publisherJobs : base.client.listJobs(runId, attempt) },
    async downloadArtifact(record, destination) {
      const source = publisherPayloadByArtifactId.get(record.id)
      if (source) {
        fs.cpSync(source, destination, {recursive: true})
        return
      }
      return base.client.downloadArtifact(record, destination)
    },
  }

  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc',
    previousRunId: RUN_ID,
    outputRoot: path.join(base.root, 'split-progress-plan'),
    targetBaselineSha: SHA('9'),
    client,
  })

  const provenance = planned.plan.provenance
  assert.ok(provenance)
  assert.equal(provenance.publicationEvidence.publisherRunId, PUBLISHER_RUN_ID)
  assert.deepEqual(provenance.publicationEvidence.progress.map(value => value.revision), [1, 2])
  assert.equal(provenance.publicationEvidence.results.overallStatus, 'failure')
  assert.ok('zh-CN-reference/java' in planned.plan.recoveryMap)
  assert.ok(!('ja-JP/java' in planned.plan.recoveryMap))
})

test('rejects split-publication evidence whose results are not bound to the discovered publisher run', async t => {
  const PUBLISHER_RUN_ID = 555002
  const INTRUDER_RUN_ID = 555999
  const base = fixture(t)
  base.addArtifact(`docs-translation-publication-handoff-${RUN_ID}`, directory => writeJson(directory, 'publication-handoff.json', {
    schemaVersion: 1,
    producerRunId: RUN_ID,
    producerRunAttempt: 2,
    publisherRunId: PUBLISHER_RUN_ID,
    publisherRunAttempt: 1,
    publisherRunUrl: `https://github.com/zilliztech/zdoc/actions/runs/${PUBLISHER_RUN_ID}`,
  }))
  const raw = JSON.parse(JSON.stringify(successfulPublicationResults(base.selected)))
  const intruderBound = validatePublicationResults({...raw, publisherRunId: INTRUDER_RUN_ID, publisherRunAttempt: 1}, {selection: base.selected, allowLegacyChineseRest: true})
  const publisherPayloadRoot = path.join(base.root, 'publisher-payloads')
  writeJson(publisherPayloadRoot, 'publication-results.json', intruderBound)
  const publisherArtifacts = [{
    id: 9002,
    name: `publication-results-translation-${RUN_ID}-2`,
    expired: false,
    digest: `sha256:${'3'.repeat(64)}`,
    created_at: '2026-08-08T02:30:00.000Z',
    workflow_run: {id: PUBLISHER_RUN_ID, repository_id: 7, head_repository_id: 7},
  }]
  const publisherRun = {
    id: PUBLISHER_RUN_ID, status: 'completed', conclusion: 'success', run_attempt: 1,
    path: '.github/workflows/publish-translation.yml', repository: {id: 7, full_name: 'zilliztech/zdoc'}, head_sha: RETAINED_WORKFLOW_SHA,
  }
  const publisherJobs = [{
    id: 7002, name: 'publish_ready', run_attempt: 1, status: 'completed', conclusion: 'success',
    started_at: '2026-08-08T02:00:00.000Z', completed_at: '2026-08-08T02:40:00.000Z',
  }]
  const client = {
    ...base.client,
    async getRun(runId) { return Number(runId) === PUBLISHER_RUN_ID ? publisherRun : base.client.getRun(runId) },
    async listArtifacts(runId) { return Number(runId) === PUBLISHER_RUN_ID ? publisherArtifacts : base.client.listArtifacts(runId) },
    async listJobs(runId, attempt) { return Number(runId) === PUBLISHER_RUN_ID ? publisherJobs : base.client.listJobs(runId, attempt) },
    async downloadArtifact(record, destination) {
      if (record.id === 9002) {
        fs.cpSync(publisherPayloadRoot, destination, {recursive: true})
        return
      }
      return base.client.downloadArtifact(record, destination)
    },
  }

  await assert.rejects(() => planTranslationRecovery({
    repository: 'zilliztech/zdoc',
    previousRunId: RUN_ID,
    outputRoot: path.join(base.root, 'split-reject'),
    targetBaselineSha: SHA('9'),
    client,
  }), /publisher run identity mismatch/i)
})

test('rejects planning without an explicit source generation audit', async () => {
  await assert.rejects(() => planTranslationRecoveryWithRequiredAudit({repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: '/tmp/unused', targetBaselineSha: SHA('9'), client: {}}), /source generation audit/i)
})

test('excludes a unit whose retained files are superseded by a newer published source generation', async t => {
  const base = fixture(t)
  const supersededTargetPath = 'i18n/ja-JP/docusaurus-plugin-content-docs/current/python/source.md'
  const retainedSourceHash = 'f'.repeat(64)
  const audit = {
    readPublishedRecords: async target => target === 'ja-JP' ? new Map([[supersededTargetPath, 'a'.repeat(64)]]) : new Map(),
    readSourceHash: async sourcePath => sourcePath === 'content/en/python/source.md' ? 'b'.repeat(64) : retainedSourceHash,
  }
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(base.root, 'superseded'),
    targetBaselineSha: SHA('9'), client: base.client, sourceGenerationAudit: audit,
  })
  assert.equal(Object.hasOwn(planned.plan.recoveryMap, 'ja-JP/python'), false)
  assert.equal(Object.hasOwn(planned.plan.recoveryMap, 'zh-CN-reference/python'), true)
  assert.equal(Object.hasOwn(planned.plan.recoveryMap, 'ja-JP/guides'), true)
  const rejection = planned.plan.rejected.find(item => item.unit === 'ja-JP/python')
  assert.ok(rejection)
  assert.equal(rejection.batchNumber, 0)
  assert.match(rejection.reason, /^superseded source generation: /u)
  assert.match(rejection.reason, new RegExp(supersededTargetPath.replaceAll('/', '\\/'), 'u'))
  assert.equal(planned.plan.retainedFileCount, 13)
  assert.equal(planned.plan.provenance.artifacts.filter(item => item.unit === 'ja-JP/python').length, 0)
  assert.ok(planned.handoff.units.every(unit => unit.target !== 'ja-JP' || unit.group !== 'python'))
})

test('keeps a unit when the differing published basis is older than the recovered run and the source is unchanged', async t => {
  const base = fixture(t)
  const retainedSourceHash = 'f'.repeat(64)
  const audit = {
    readPublishedRecords: async () => new Map([['i18n/ja-JP/docusaurus-plugin-content-docs/current/python/source.md', 'a'.repeat(64)]]),
    readSourceHash: async () => retainedSourceHash,
  }
  const planned = await planTranslationRecovery({
    repository: 'zilliztech/zdoc', previousRunId: RUN_ID, outputRoot: path.join(base.root, 'older-basis'),
    targetBaselineSha: SHA('9'), client: base.client, sourceGenerationAudit: audit,
  })
  assert.equal(Object.hasOwn(planned.plan.recoveryMap, 'ja-JP/python'), true)
  assert.deepEqual(planned.plan.rejected, [])
  assert.equal(planned.plan.retainedFileCount, 14)
})
