#!/usr/bin/env node
'use strict'

const crypto = require('node:crypto')
const {execFileSync, spawnSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const {readPublicationDocument} = require('./publication-contracts')
const {validatePublicationHandoffMetadata} = require('./monitor-translation-progress')
const {validateTranslationRecoveryHandoff} = require('./translation-handoff')
const {resolveAuthorityCheckpoint} = require('./translation-batch-set')
const {ownedSourcePaths, preservedSourcePaths} = require('../translation/reconciliation-discovery')
const {loadTypeScript} = require('../lib/load-typescript')
const {resolveTranslationTarget} = loadTypeScript('../../packages/docs-tooling/src/translation/targets.ts')

const SHA = /^[0-9a-f]{40}$/u
const CHECKSUM = /^[0-9a-f]{64}$/u
const POSITIVE_INTEGER = /^[1-9][0-9]*$/u
const ALLOWED_WORKFLOWS = new Set([
  '.github/workflows/translate-codex.yml',
  '.github/workflows/recover-translation.yml',
])
const SUCCESSFUL_UNIT_STATUSES = new Set(['published', 'no_changes'])
// Retained selections may predate the removal of the REST units from the
// canonical Translation order (the REST reference is spec-generated). The
// historical document is authenticated in its exact original form, then both
// retired REST units are excluded from every recovery scope.
const RETIRED_TRANSLATION_REST_UNITS = new Set(['ja-JP/rest', 'zh-CN-reference/rest'])
// A recovery must never roll a unit back to an older source generation. A
// retained file is regressive when the target branch already publishes a
// translation for its target path from a DIFFERENT source basis AND the source
// content has changed since the recovered run — publishing the retained file
// would then overwrite newer (or intermediate) published translations. When the
// source content is unchanged, a differing published basis is older than the
// recovered run, which is exactly the normal recovery case and stays in scope.
function regressiveRetainedFile({file, publishedSourceHash, currentSourceHash}) {
  if (publishedSourceHash === null || publishedSourceHash === undefined) return false
  if (publishedSourceHash === file.sourceHash) return false
  return currentSourceHash !== file.sourceHash
}

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function positiveInteger(value, label) {
  if (!POSITIVE_INTEGER.test(String(value || '')) || !Number.isSafeInteger(Number(value))) throw new Error(`${label} must be a positive integer`)
  return Number(value)
}

function safeRelativePath(value, label) {
  if (typeof value !== 'string' || !value || path.isAbsolute(value) || /[\\\0\r\n]/u.test(value)) throw new Error(`${label} is unsafe`)
  const normalized = path.posix.normalize(value)
  if (normalized !== value || normalized === '.' || normalized.startsWith('../') || value.split('/').includes('..')) throw new Error(`${label} is unsafe`)
  return value
}

function validateRegularTree(root) {
  const absolute = path.resolve(root)
  if (!fs.statSync(absolute).isDirectory()) throw new Error('Downloaded artifact root must be a directory')
  const seen = new Set()
  function visit(directory) {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const target = path.join(directory, entry.name)
      const relative = path.relative(absolute, target).split(path.sep).join('/')
      safeRelativePath(relative, 'Downloaded artifact path')
      if (seen.has(relative)) throw new Error(`Downloaded artifact contains a duplicate path: ${relative}`)
      seen.add(relative)
      const stat = fs.lstatSync(target)
      if (stat.isSymbolicLink()) throw new Error(`Downloaded artifact contains a symlink: ${relative}`)
      if (stat.isDirectory()) visit(target)
      else if (!stat.isFile()) throw new Error(`Downloaded artifact contains an unsupported entry: ${relative}`)
    }
  }
  visit(absolute)
  return absolute
}

function readJsonFile(file, label) {
  const stat = fs.lstatSync(file)
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`${label} must be a regular non-symlink file`)
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) }
  catch { throw new Error(`${label} JSON is invalid`) }
}

function validateDownloadedArtifactTree(root) {
  const absolute = validateRegularTree(root)
  const metadata = readJsonFile(path.join(absolute, 'metadata.json'), 'Recovery metadata')
  const manifest = readJsonFile(path.join(absolute, 'manifest.json'), 'Recovery manifest')
  if (![1, 2].includes(metadata.schemaVersion) || ![1, 2].includes(manifest.schemaVersion) || !Array.isArray(manifest.files)) {
    throw new Error('Recovery artifact schema is invalid')
  }
  const identities = new Set()
  for (const record of manifest.files) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Recovery file record is invalid')
    const sourcePath = safeRelativePath(record.sourcePath, 'Recovery source path')
    const targetPath = safeRelativePath(record.targetPath, 'Recovery target path')
    const identity = `${sourcePath}\0${targetPath}`
    if (identities.has(identity)) throw new Error(`Duplicate recovery file identity: ${sourcePath}`)
    identities.add(identity)
    if (!CHECKSUM.test(record.sourceHash || '') || !CHECKSUM.test(record.targetHash || '') ||
        !Number.isSafeInteger(record.targetSize) || record.targetSize < 0 || record.status !== 'translated') {
      throw new Error(`Recovery file identity is invalid: ${sourcePath}`)
    }
    const translated = path.join(absolute, 'translated-files', ...targetPath.split('/'))
    const translatedStat = fs.lstatSync(translated)
    if (!translatedStat.isFile() || translatedStat.isSymbolicLink() || translatedStat.size !== record.targetSize || sha256(fs.readFileSync(translated)) !== record.targetHash) {
      throw new Error(`Recovery translated file identity mismatch: ${targetPath}`)
    }
  }
  if (metadata.translated !== manifest.files.length) throw new Error('Recovery translated count mismatch')
  return Object.freeze({root: absolute, metadata, files: manifest.files, failures: Array.isArray(manifest.failures) ? manifest.failures : []})
}

function workflowPath(run) {
  return String(run?.path || '').split('@')[0]
}

function assertRunIdentity(run, repository, runId) {
  if (!run || Number(run.id) !== runId) throw new Error('Previous Translation workflow run was not found')
  if (run.repository?.full_name !== repository) throw new Error('Previous Translation run belongs to a different repository')
  if (!ALLOWED_WORKFLOWS.has(workflowPath(run))) throw new Error('Previous run is not an allowlisted Translation workflow')
  if (run.status !== 'completed') throw new Error('Previous Translation workflow run must be terminal before recovery')
  if (!Number.isSafeInteger(Number(run.repository?.id)) || Number(run.repository.id) < 1) throw new Error('Previous Translation repository identity is invalid')
}

function artifactsForAttempt(artifacts, attempt, nextAttempt) {
  const start = Date.parse(attempt.run_started_at)
  const end = nextAttempt ? Date.parse(nextAttempt.run_started_at) : Number.POSITIVE_INFINITY
  if (!Number.isFinite(start) || !(end > start)) throw new Error('Previous Translation run-attempt identity is ambiguous')
  return artifacts.filter(artifact => {
    const created = Date.parse(artifact.created_at)
    return Number.isFinite(created) && created >= start && created < end
  })
}

function exactArtifact(artifacts, name, {required = true, label = name} = {}) {
  const matches = artifacts.filter(artifact => artifact.name === name)
  if (!matches.length && !required) return null
  if (matches.length !== 1) throw new Error(`${label} must exist exactly once; artifact identity is ambiguous`)
  const artifact = matches[0]
  if (artifact.expired === true) throw new Error(`${label} is expired`)
  if (!Number.isSafeInteger(Number(artifact.id)) || Number(artifact.id) < 1 || !/^sha256:[0-9a-f]{64}$/u.test(artifact.digest || '')) {
    throw new Error(`${label} artifact identity is invalid`)
  }
  return artifact
}

function assertArtifactEnvelope(artifact, run, runId) {
  if (Number(artifact.workflow_run?.id) !== runId ||
      Number(artifact.workflow_run?.repository_id) !== Number(run.repository.id) ||
      Number(artifact.workflow_run?.head_repository_id) !== Number(run.repository.id)) {
    throw new Error(`Recovery artifact identity mismatch: ${artifact.name}`)
  }
}

async function downloadArtifact(client, artifact, destination, run, runId) {
  assertArtifactEnvelope(artifact, run, runId)
  fs.mkdirSync(destination, {recursive: true})
  await client.downloadArtifact(artifact, destination)
  return validateRegularTree(destination)
}

async function selectAttempt({client, run, runId, explicitAttempt, artifacts}) {
  const latest = positiveInteger(run.run_attempt, 'Previous Translation run attempt')
  const attempts = []
  for (let number = 1; number <= latest; number += 1) {
    const attempt = await client.getAttempt(runId, number)
    if (!attempt || Number(attempt.run_attempt) !== number || Number(attempt.id) !== runId) throw new Error(`Previous Translation attempt ${number} identity is ambiguous`)
    attempts.push(attempt)
  }
  const requested = explicitAttempt === undefined || explicitAttempt === '' ? null : positiveInteger(explicitAttempt, 'previous_run_attempt')
  if (requested !== null && requested > latest) throw new Error('previous_run_attempt does not exist for the selected run')
  const candidates = requested === null ? [...attempts].reverse() : [attempts[requested - 1]]
  for (const attempt of candidates) {
    if (attempt.status !== 'completed') {
      if (requested !== null || Number(attempt.run_attempt) === latest) throw new Error('Previous Translation run attempt must be terminal before recovery')
      continue
    }
    const scoped = artifactsForAttempt(artifacts, attempt, attempts[Number(attempt.run_attempt)] || null)
    const selectionName = `publication-selection-translation-${runId}-${attempt.run_attempt}`
    const matches = scoped.filter(artifact => artifact.name === selectionName)
    if (!matches.length && requested === null) continue
    const selectionArtifact = exactArtifact(scoped, selectionName, {label: 'Previous Translation publication selection'})
    return Object.freeze({attempt, artifacts: scoped, selectionArtifact})
  }
  throw new Error('No valid terminal Translation run attempt has an unexpired publication selection')
}

function buildRecoveryHandoff(selection, targetBaselineSha, executionToolingSha = selection.toolingSha, scopedUnits = selection.units, sourceCheckpointShaOverrides = {}) {
  if (!SHA.test(targetBaselineSha || '')) throw new Error('Queue-owned target baseline must be an exact commit SHA')
  if (!SHA.test(executionToolingSha || '')) throw new Error('Recovery execution tooling must be an exact commit SHA')
  if (!Array.isArray(scopedUnits)) throw new Error('Authenticated recovery scope has no recoverable Translation units')
  scopedUnits = scopedUnits.filter(unit => !RETIRED_TRANSLATION_REST_UNITS.has(`${unit.target}/${unit.group}`))
  if (scopedUnits.length === 0) throw new Error('Authenticated recovery scope has no recoverable Translation units')
  const selectedByIdentity = new Map(selection.units.map(unit => [`${unit.target}/${unit.group}`, unit]))
  const authenticatedUnits = scopedUnits.map(unit => {
    const selected = selectedByIdentity.get(`${unit.target}/${unit.group}`)
    if (!selected) throw new Error('Authenticated recovery scope contains an unselected Translation unit')
    return selected
  })
  const groups = [...new Set(authenticatedUnits.map(unit => unit.group))]
  const handoff = {
    schemaVersion: 2,
    locale: authenticatedUnits.every(unit => unit.target === 'ja-JP') ? 'ja-JP' : authenticatedUnits.every(unit => unit.target === 'zh-CN-reference') ? 'zh-CN' : 'all',
    group: groups.length === 1 ? groups[0] : selection.inputs.selectedGroup,
    toolingSha: executionToolingSha,
    targetBranch: selection.targetBranch,
    targetBaselineSha,
    units: authenticatedUnits.map((unit, publicationOrder) => ({
      target: unit.target,
      group: unit.group,
      sourceGroup: unit.sourceGroup,
      sourceBaselineSha: unit.sourceBaselineSha,
      sourceCheckpointSha: sourceCheckpointShaOverrides[unit.target + '/' + unit.group] || unit.sourceCheckpointSha,
      targetBaselineSha,
      publicationOrder,
    })),
  }
  return validateTranslationRecoveryHandoff(handoff)
}

function exactObjectKeys(value, keys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label} must be an object`)
  if (JSON.stringify(Object.keys(value).sort()) !== JSON.stringify([...keys].sort())) throw new Error(`${label} keys are invalid`)
}

function zeroWorkReportMarkdown(locale) {
  return `### Translation report\n\n- Locale: \`${locale}\`\n- Pending: 0\n- Current English changes: 0\n- Missing Japanese targets: 0\n- Stale translations: 0\n- Translated: 0\n- Seeded files: 0\n- Seeded units: 0\n- Failed: 0\n- Resumable files: 0\n- Checkpointed chunks: 0\n- Remaining: 0\n\nNo documents require translation or translation-state reconciliation.\n`
}

function unprocessedMarkdownCandidateCount(markdown, expectedTarget) {
  // Accepts a pre-agent tooling crash's Markdown-only report: reportSummary
  // wrote the canonical field set from the manifest before the provider ran,
  // so every candidate is provably pending (Translated 0, Failed 0, Remaining
  // = Pending) and nothing was paid. The counters alone are not enough — the
  // caller must also authenticate an empty per-batch recovery artifact from
  // the same failed producer job window (see unprocessedEvidence below).
  const match = /^### Translation report\n\n- Locale: `([^`\n]+)`\n- Pending: ([0-9]+)\n- Current English changes: ([0-9]+)\n- Missing Japanese targets: ([0-9]+)\n- Stale translations: ([0-9]+)\n- Translated: ([0-9]+)\n- Seeded files: ([0-9]+)\n- Seeded units: ([0-9]+)\n- Failed: ([0-9]+)\n- Resumable files: ([0-9]+)\n- Checkpointed chunks: ([0-9]+)\n- Remaining: ([0-9]+)\n\n([0-9]+) file\(s\) were deferred to the next incremental run after checkpointing completed work\.\n$/u.exec(markdown)
  if (!match) return null
  const [locale, ...rawCounters] = match.slice(1)
  const counters = rawCounters.map(Number)
  const [pending, currentDelta, missingTarget, staleSource, translated, seededFiles, seededUnits, failed, resumableFiles, checkpointedChunks, remaining, deferred] = counters
  const expectedLocale = expectedTarget === 'ja-JP' ? 'ja-JP' : 'zh-CN'
  if (locale !== expectedLocale || !counters.every(Number.isSafeInteger)) return null
  if (pending < 1 || currentDelta + missingTarget + staleSource !== pending) return null
  if ([translated, seededFiles, seededUnits, failed, resumableFiles, checkpointedChunks].some(value => value !== 0)) return null
  if (remaining !== pending || deferred !== pending) return null
  return pending
}

function reportPending(directory, expectedTarget, {allowUnknownLocale = false, unprocessedProducerFailed = false} = {}) {
  validateRegularTree(directory)
  const markdownFile = path.join(directory, 'translation-report.md')
  if (!fs.existsSync(markdownFile)) throw new Error('Translation report Markdown is missing')
  const markdown = fs.readFileSync(markdownFile, 'utf8')
  const expectedLocale = expectedTarget === 'ja-JP' ? 'ja-JP' : 'zh-CN'
  const jsonFile = path.join(directory, 'translation-report.json')
  if (!fs.existsSync(jsonFile)) {
    if (markdown !== zeroWorkReportMarkdown(expectedLocale) && !(allowUnknownLocale && markdown === zeroWorkReportMarkdown('unknown'))) {
      const unprocessedCount = unprocessedProducerFailed === true
        ? unprocessedMarkdownCandidateCount(markdown, expectedTarget)
        : null
      if (unprocessedCount === null) {
        throw new Error('Markdown-only Translation report must exactly prove unambiguous zero work or an authenticated fully-unprocessed batch')
      }
      return Object.freeze({candidateCount: unprocessedCount, report: null, evidenceKind: 'strict-markdown-unprocessed'})
    }
    return Object.freeze({candidateCount: 0, report: null})
  }
  const match = markdown.match(/^- Pending: ([0-9]+)$/mu)
  if (!match || !Number.isSafeInteger(Number(match[1]))) throw new Error('Translation report pending count is invalid')
  const report = readJsonFile(jsonFile, 'Translation report')
  exactObjectKeys(report, ['checkpoint', 'locale', 'results', 'target'], 'Translation report')
  exactObjectKeys(report.checkpoint, ['failed', 'generatedAt', 'processed', 'remaining', 'target', 'translated'], 'Translation report checkpoint')
  if (report.target !== expectedTarget || report.locale !== expectedLocale || report.checkpoint.target !== expectedTarget || !Array.isArray(report.results)) {
    throw new Error('Translation report identity mismatch')
  }
  for (const key of ['processed', 'remaining', 'translated', 'failed']) {
    if (!Number.isSafeInteger(report.checkpoint[key]) || report.checkpoint[key] < 0) throw new Error(`Translation report checkpoint ${key} is invalid`)
  }
  if (!Number.isFinite(Date.parse(report.checkpoint.generatedAt))) throw new Error('Translation report checkpoint generatedAt is invalid')
  if (report.checkpoint.processed !== report.results.length || report.checkpoint.translated + report.checkpoint.failed !== report.checkpoint.processed) {
    throw new Error('Translation report checkpoint counts do not match results')
  }
  const resultIdentities = new Set()
  for (const result of report.results) {
    if (!result || typeof result !== 'object' || Array.isArray(result) || result.target !== expectedTarget || result.locale !== expectedLocale ||
        !CHECKSUM.test(result.sourceHash || '') || !['translated', 'failed'].includes(result.status)) {
      throw new Error('Translation report result identity is invalid')
    }
    const sourcePath = safeRelativePath(result.sourcePath, 'Translation report source path')
    const targetPath = safeRelativePath(result.targetPath, 'Translation report target path')
    const identity = `${sourcePath}\0${targetPath}`
    if (resultIdentities.has(identity)) throw new Error('Translation report result identity is duplicated')
    resultIdentities.add(identity)
  }
  if (report.results.filter(result => result.status === 'translated').length !== report.checkpoint.translated ||
      report.results.filter(result => result.status === 'failed').length !== report.checkpoint.failed) {
    throw new Error('Translation report result statuses do not match checkpoint counts')
  }
  const candidateCount = report.checkpoint.processed + report.checkpoint.remaining
  if (candidateCount !== Number(match[1])) throw new Error('Translation report candidate count does not match the strict JSON checkpoint')
  return Object.freeze({candidateCount, report})
}

function exactJob(jobs, name, attemptNumber, {required = true, label = name} = {}) {
  const matches = jobs.filter(job => job?.name === name && Number(job.run_attempt) === attemptNumber)
  if (!matches.length && !required) return null
  if (matches.length !== 1) throw new Error(`${label} job identity must exist exactly once`)
  const job = matches[0]
  if (!Number.isSafeInteger(Number(job.id)) || Number(job.id) < 1 || job.status !== 'completed') throw new Error(`${label} job identity is invalid`)
  return job
}

function canonicalJobTimestamps(job, label) {
  if (typeof job.started_at !== 'string' || typeof job.completed_at !== 'string') throw new Error(`${label} job timestamps are invalid`)
  const started = Date.parse(job.started_at)
  const completed = Date.parse(job.completed_at)
  if (!Number.isFinite(started) || !Number.isFinite(completed) || completed < started) throw new Error(`${label} job timestamps are invalid`)
  return Object.freeze({startedAt: new Date(started).toISOString(), completedAt: new Date(completed).toISOString()})
}

function assertArtifactInJobWindow(artifact, job, label) {
  const created = Date.parse(artifact.created_at)
  const started = Date.parse(job.started_at)
  const completed = Date.parse(job.completed_at)
  if (!Number.isFinite(created) || !Number.isFinite(started) || !Number.isFinite(completed) || completed < started || created < started || created > completed) {
    throw new Error(`${label} artifact is outside its producer job time window`)
  }
}

function jobNameForRun(run, name) {
  return workflowPath(run) === '.github/workflows/recover-translation.yml' ? `run_translation / ${name}` : name
}

async function resolvePublicationHandoff({client, selectedAttempt, selection, run, repository, runId, attemptNumber, root}) {
  const handoffName = `docs-translation-publication-handoff-${runId}`
  const artifact = exactArtifact(selectedAttempt.artifacts, handoffName, {required: false, label: 'Translation publication handoff metadata'})
  if (!artifact) return null
  const destination = path.join(root, 'downloads', 'publication-handoff')
  await downloadArtifact(client, artifact, destination, run, runId)
  const file = path.join(destination, 'publication-handoff.json')
  if (!fs.existsSync(file)) throw new Error('Translation publication handoff metadata payload identity is invalid')
  const handoff = validatePublicationHandoffMetadata(JSON.parse(fs.readFileSync(file, 'utf8')), {runId, runAttempt: attemptNumber})
  const publisherRun = await client.getRun(handoff.publisherRunId)
  if (!publisherRun) throw new Error('Split publication publisher run was not found')
  if (publisherRun.repository?.full_name !== repository) throw new Error('Split publication publisher run repository mismatch')
  const publisherJobs = await client.listJobs?.(handoff.publisherRunId, handoff.publisherRunAttempt)
  if (!Array.isArray(publisherJobs)) throw new Error('Split publication publisher job inventory is invalid')
  const publisherArtifacts = await client.listArtifacts(handoff.publisherRunId)
  if (!Array.isArray(publisherArtifacts)) throw new Error('Split publication publisher artifact inventory is invalid')
  return Object.freeze({handoff, run: publisherRun, jobs: publisherJobs, artifacts: publisherArtifacts})
}

async function authenticatePublicationEvidence({client, selectedAttempt, selection, jobs, run, runId, attemptNumber, root, publisherScope = null}) {
  const evidenceRun = publisherScope ? publisherScope.run : run
  const evidenceJobs = publisherScope ? publisherScope.jobs : jobs
  const evidenceAttempt = publisherScope ? publisherScope.handoff.publisherRunAttempt : attemptNumber
  const evidenceArtifacts = publisherScope ? publisherScope.artifacts : selectedAttempt.artifacts
  const publisherName = jobNameForRun(evidenceRun, 'publish_ready')
  const publisherMatches = evidenceJobs.filter(job => job?.name === publisherName && Number(job.run_attempt) === evidenceAttempt)
  if (publisherMatches.length > 1) throw new Error('publish_ready job identity must exist at most once')
  const publisherRow = publisherMatches[0] || null
  // A skipped publish_ready never ran and never produced publication
  // evidence: publish-enabled standalone runs ALWAYS skip the inline
  // publication lane (success or failure) and route publication through
  // authenticate_publication_ready + dispatch_publication instead, so the
  // skipped job row must be treated exactly like an absent producer rather
  // than failing timestamp validation (run 37898506986 recovery hit this).
  const publisher = publisherRow && publisherRow.conclusion !== 'skipped' ? publisherRow : null
  let publisherTimestamps = null
  if (publisher) {
    exactJob(evidenceJobs, publisherName, evidenceAttempt, {label: 'publish_ready'})
    publisherTimestamps = canonicalJobTimestamps(publisher, 'publish_ready')
  }
  const progressPattern = new RegExp(`^publication-progress-translation-${runId}-${attemptNumber}-([1-9][0-9]*)$`, 'u')
  const progressArtifacts = evidenceArtifacts
    .map(artifact => ({artifact, match: progressPattern.exec(artifact.name || '')}))
    .filter(value => value.match)
    .map(value => ({artifact: value.artifact, revision: Number(value.match[1])}))
    .sort((left, right) => left.revision - right.revision)
  if (new Set(progressArtifacts.map(value => value.revision)).size !== progressArtifacts.length) throw new Error('Publication progress artifact identity is ambiguous')
  const resultsName = `publication-results-translation-${runId}-${attemptNumber}`
  const resultsArtifact = exactArtifact(evidenceArtifacts, resultsName, {required: false, label: 'Publication results'})
  if ((progressArtifacts.length || resultsArtifact) && !publisher) throw new Error('Publication progress or results identity has no publish_ready producer job')
  const progress = []
  for (const value of progressArtifacts) {
    // Progress revisions are matched from the evidence inventory, so resolve
    // them there too. A producer run that failed before its dispatched
    // publisher finished never carries these artifact names, and the
    // envelope/job-window checks below already bind them to the publisher.
    const artifact = exactArtifact(evidenceArtifacts, value.artifact.name, {label: 'Publication progress'})
    assertArtifactInJobWindow(artifact, publisher, 'Publication progress')
    const destination = path.join(root, 'downloads', 'publication', `progress-${value.revision}`)
    await downloadArtifact(client, artifact, destination, evidenceRun, publisherScope ? publisherScope.handoff.publisherRunId : runId)
    const file = path.join(destination, `publication-progress-${value.revision}.json`)
    if (!fs.existsSync(file)) throw new Error('Publication progress artifact payload identity is invalid')
    const document = readPublicationDocument(file, 'publication-progress', {
      selection,
      artifactRevision: value.revision,
      allowRetiredTranslationRestUnits: true,
    })
    const expectedMode = selection.inputs.publish ? 'publish' : 'artifact_only'
    if (document.mode !== expectedMode) throw new Error('Publication progress mode identity mismatch')
    if (publisherScope && document.publisherRunId !== publisherScope.handoff.publisherRunId) throw new Error('Publication progress publisher run identity mismatch')
    progress.push({artifactId: Number(artifact.id), artifactName: artifact.name, artifactDigest: artifact.digest, revision: value.revision})
  }
  let results = null
  if (resultsArtifact) {
    assertArtifactInJobWindow(resultsArtifact, publisher, 'Publication results')
    const destination = path.join(root, 'downloads', 'publication', 'results')
    await downloadArtifact(client, resultsArtifact, destination, evidenceRun, publisherScope ? publisherScope.handoff.publisherRunId : runId)
    const file = path.join(destination, 'publication-results.json')
    if (!fs.existsSync(file)) throw new Error('Publication results artifact payload identity is invalid')
    const document = readPublicationDocument(file, 'publication-results', {
      selection,
      allowRetiredTranslationRestUnits: true,
    })
    const expectedMode = selection.inputs.publish ? 'publish' : 'artifact_only'
    if (document.mode !== expectedMode) throw new Error('Publication results mode identity mismatch')
    if (publisherScope && document.publisherRunId !== publisherScope.handoff.publisherRunId) throw new Error('Publication results publisher run identity mismatch')
    results = {
      artifactId: Number(resultsArtifact.id),
      artifactName: resultsArtifact.name,
      artifactDigest: resultsArtifact.digest,
      overallStatus: document.overallStatus,
      finalTargetSha: document.finalTargetSha,
      unitStatuses: Object.freeze(document.units.map(unit => Object.freeze({unitKey: unit.unitKey, status: unit.status, reconciled: unit.reconciled}))),
    }
  }
  if (publisher?.conclusion === 'success' && !results) throw new Error('Terminal publication results are required after successful publish_ready')
  const publisherJob = publisher ? {
    jobId: Number(publisher.id),
    status: publisher.status,
    conclusion: publisher.conclusion,
    startedAt: publisherTimestamps.startedAt,
    completedAt: publisherTimestamps.completedAt,
  } : null
  return Object.freeze({
    publisherJob,
    ...(publisherScope ? {
      publisherRunId: publisherScope.handoff.publisherRunId,
      publisherRunAttempt: publisherScope.handoff.publisherRunAttempt,
    } : {}),
    progress,
    results,
    resultsAbsenceReason: results ? null : publisher ? `publish_ready-${publisher.conclusion || 'unknown'}` : publisherRow ? 'publish_ready-skipped' : 'publish_ready-absent',
  })
}

function assertRecoveryIdentity(parsed, selected) {
  const expectedLocale = selected.target === 'ja-JP' ? 'ja-JP' : 'zh-CN'
  const metadata = parsed.metadata
  if (metadata.locale !== expectedLocale || metadata.group !== selected.group || metadata.sourceSha !== selected.sourceCheckpointSha ||
      metadata.toolingSha !== selected.toolingSha || !CHECKSUM.test(metadata.promptContractSha256 || '') || typeof metadata.model !== 'string' || !metadata.model) {
    throw new Error(`Recovery artifact identity mismatch for ${selected.unitKey}`)
  }
  for (const file of parsed.files) {
    if (file.locale !== expectedLocale || file.group !== selected.group || file.promptContractSha256 !== metadata.promptContractSha256 || file.model !== metadata.model) {
      throw new Error(`Recovery artifact identity mismatch for ${selected.unitKey}`)
    }
  }
  return parsed
}

function selectedRecoveryUnits(selection, run) {
  const canonicalUnits = selection.units.filter(unit => !RETIRED_TRANSLATION_REST_UNITS.has(`${unit.target}/${unit.group}`))
  if (workflowPath(run) !== '.github/workflows/recover-translation.yml') return canonicalUnits
  const provenance = selection.inputs?.recoveryProvenance
  if (!provenance) throw new Error('Previous operator recovery selection has no authenticated recovery provenance')
  const authorized = new Set(provenance.artifacts.map(artifact => artifact.unit))
  if (authorized.size === 0) throw new Error('Previous operator recovery has no authenticated source recovery scope')
  const selected = new Set(canonicalUnits.map(unit => `${unit.target}/${unit.group}`))
  for (const unit of authorized) {
    if (!selected.has(unit) && !RETIRED_TRANSLATION_REST_UNITS.has(unit)) {
      throw new Error(`Previous operator recovery provenance contains an unselected unit: ${unit}`)
    }
  }
  return canonicalUnits.filter(unit => authorized.has(`${unit.target}/${unit.group}`))
}

function canonicalPlan(value) {
  return `${JSON.stringify(value)}\n`
}

async function planTranslationRecovery({repository, previousRunId, previousRunAttempt = '', outputRoot, targetBaselineSha, targetResolver, executionToolingSha = '', publish = false, client, forwardSourceAuthorityCheckpoints, forwardReferenceManifestCheckpoints, sourceGenerationAudit}) {
  if (typeof repository !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u.test(repository)) throw new Error('repository is invalid')
  if (typeof publish !== 'boolean') throw new Error('publish must be a boolean')
  const runId = positiveInteger(previousRunId, 'previous_translation_run_id')
  if (!client || typeof client !== 'object') throw new Error('GitHub client is required')
  if (!sourceGenerationAudit || typeof sourceGenerationAudit.readPublishedRecords !== 'function' || typeof sourceGenerationAudit.readSourceHash !== 'function') {
    throw new Error('source generation audit with readPublishedRecords and readSourceHash is required')
  }
  const run = await client.getRun(runId)
  if (!run) {
    const job = await client.getJob?.(runId)
    if (job) throw new Error('previous_translation_run_id is a job ID; enter a workflow run ID')
    throw new Error('Previous Translation workflow run was not found')
  }
  assertRunIdentity(run, repository, runId)
  const allArtifacts = await client.listArtifacts(runId)
  if (!Array.isArray(allArtifacts)) throw new Error('Previous Translation artifact inventory is invalid')
  const selectedAttempt = await selectAttempt({client, run, runId, explicitAttempt: previousRunAttempt, artifacts: allArtifacts})
  const attemptNumber = Number(selectedAttempt.attempt.run_attempt)
  const root = path.resolve(outputRoot)
  if (fs.existsSync(root) && fs.readdirSync(root).length) throw new Error('Recovery output root must be empty')
  fs.mkdirSync(root, {recursive: true})
  const selectionDirectory = path.join(root, 'downloads', 'selection')
  await downloadArtifact(client, selectedAttempt.selectionArtifact, selectionDirectory, run, runId)
  const selectionFile = path.join(selectionDirectory, 'publication-selection.json')
  // Old selections are authenticated in their original exact form, including
  // retired REST units; recovery then excludes both retired REST units before
  // any recovery artifact is read.
  const selection = readPublicationDocument(selectionFile, 'publication-selection', {allowRetiredTranslationRestUnits: true})
  if (selection.workflow !== 'translation' || selection.repository !== repository || selection.runId !== runId || selection.runAttempt !== attemptNumber) {
    throw new Error('Previous Translation publication selection artifact identity mismatch')
  }
  if (!SHA.test(run.head_sha || '')) throw new Error('Previous Translation workflow SHA is invalid')
  const currentExecutionToolingSha = executionToolingSha || selection.toolingSha
  if (!SHA.test(currentExecutionToolingSha || '')) throw new Error('Recovery execution tooling SHA is invalid')
  const jobs = await client.listJobs?.(runId, attemptNumber)
  if (!Array.isArray(jobs)) throw new Error('Previous Translation job inventory is invalid')
  const queueOwnedTargetBaselineSha = targetBaselineSha || await targetResolver?.(selection.targetBranch)
  const publishedRecordsByTarget = new Map()
  const currentSourceHashByPath = new Map()
  async function publishedRecordsFor(target) {
    if (!publishedRecordsByTarget.has(target)) {
      const records = await sourceGenerationAudit.readPublishedRecords(target, queueOwnedTargetBaselineSha)
      if (!records || typeof records.get !== 'function' || typeof records.has !== 'function') throw new Error('Source generation audit published records are invalid')
      publishedRecordsByTarget.set(target, records)
    }
    return publishedRecordsByTarget.get(target)
  }
  async function currentSourceHashFor(sourcePath) {
    if (!currentSourceHashByPath.has(sourcePath)) {
      const hash = await sourceGenerationAudit.readSourceHash(sourcePath, queueOwnedTargetBaselineSha)
      if (hash !== null && !CHECKSUM.test(hash)) throw new Error('Source generation audit source hash is invalid')
      currentSourceHashByPath.set(sourcePath, hash)
    }
    return currentSourceHashByPath.get(sourcePath)
  }
  const bundleRoot = path.join(root, 'recovery-bundle')
  const artifactRoot = path.join(bundleRoot, 'artifacts')
  fs.mkdirSync(artifactRoot, {recursive: true})
  const recoveryMap = {}
  const scopedUnits = []
  const provenanceArtifacts = []
  let retainedFileCount = 0
  let sourceCandidateCount = 0
  const rejected = []
  for (const unit of selection.units) {
    const unitIdentity = `${unit.target}/${unit.group}`
    if (RETIRED_TRANSLATION_REST_UNITS.has(unitIdentity)) {
      rejected.push({
        unit: unitIdentity,
        batchNumber: 0,
        reason: 'REST reference is generated from OpenAPI metadata and is incompatible with canonical Translation recovery',
      })
    }
  }

  const publisherScope = await resolvePublicationHandoff({client, selectedAttempt, selection, run, repository, runId, attemptNumber, root})
  const publicationEvidence = await authenticatePublicationEvidence({client, selectedAttempt, selection, jobs, run, runId, attemptNumber, root, publisherScope})
  if (publicationEvidence.results?.overallStatus === 'orchestrator_failed') {
    throw new Error('Translation recovery cannot run after an orchestrator failure or unknown remote state')
  }
  // A unit is safe to skip when its content published AND (its derived state was
  // reconciled OR reconciliation does not apply to it — `reconciled: null`). A
  // published-but-unreconciled unit (reconciled: false — refresh failed or never
  // ran) must re-enter derived-state reconciliation rather than being dropped.
  const publishedUnitKeys = new Set((publicationEvidence.results?.unitStatuses || [])
    .filter(unit => SUCCESSFUL_UNIT_STATUSES.has(unit.status) && unit.reconciled !== false)
    .map(unit => unit.unitKey))

  for (const selected of selectedRecoveryUnits(selection, run)) {
    const unitKey = `translation/${selected.target}/${selected.group}`
    if (publishedUnitKeys.has(unitKey)) continue
    const unitIdentity = `${selected.target}/${selected.group}`
    const unitToken = unitIdentity.replaceAll('/', '-')
    const batches = []
    if (selected.strategy === 'ja-guides') {
      const expression = new RegExp(`^translation-report-${selected.target}-${selected.group}-${runId}-batch-([1-9][0-9]*)$`, 'u')
      for (const artifact of selectedAttempt.artifacts) {
        const match = expression.exec(artifact.name || '')
        if (match) batches.push({batchNumber: Number(match[1]), reportArtifact: artifact})
      }
      batches.sort((left, right) => left.batchNumber - right.batchNumber)
      if (!batches.length || batches.some((batch, index) => batch.batchNumber !== index + 1)) throw new Error('Japanese Guides recovery report artifact identity is incomplete or ambiguous')
      if (new Set(batches.map(batch => batch.batchNumber)).size !== batches.length) throw new Error('Japanese Guides recovery report artifact identity is duplicated')
    } else {
      batches.push({batchNumber: 0, reportArtifact: exactArtifact(selectedAttempt.artifacts, `translation-report-${selected.target}-${selected.group}-${runId}`, {label: `${unitIdentity} Translation report`})})
    }
    const plannedArtifacts = []
    const unitProvenanceArtifacts = []
    const unitRetainedFiles = []
    let unitRetainedFileCount = 0
    for (const batch of batches) {
      const producerJobName = jobNameForRun(run, selected.strategy === 'ja-guides'
        ? `translate_guides_batches (${batch.batchNumber - 1}, ${batch.batchNumber}) / translate`
        : `${selected.producerJob} / translate`)
      const producerJob = exactJob(jobs, producerJobName, attemptNumber, {label: `Producer job for ${unitIdentity}`})
      assertArtifactInJobWindow(batch.reportArtifact, producerJob, `${unitIdentity} Translation report`)
      const reportDirectory = path.join(root, 'downloads', unitToken, `report-${batch.batchNumber}`)
      await downloadArtifact(client, batch.reportArtifact, reportDirectory, run, runId)
      const recoveryName = `translation-recovery-${selected.target}-${selected.group}-${runId}-${batch.batchNumber}`
      const recoveryArtifact = exactArtifact(selectedAttempt.artifacts, recoveryName, {required: false, label: `${unitIdentity} recovery artifact`})
      let recoveryParsed = null
      if (recoveryArtifact) {
        assertArtifactInJobWindow(recoveryArtifact, producerJob, `${unitIdentity} recovery artifact`)
        const downloadDirectory = path.join(root, 'downloads', unitToken, `recovery-${batch.batchNumber}`)
        await downloadArtifact(client, recoveryArtifact, downloadDirectory, run, runId)
        recoveryParsed = assertRecoveryIdentity(validateDownloadedArtifactTree(downloadDirectory), selected)
        const bundleDirectory = path.join(artifactRoot, unitToken, `batch-${batch.batchNumber}`)
        fs.mkdirSync(path.dirname(bundleDirectory), {recursive: true})
        fs.cpSync(downloadDirectory, bundleDirectory, {recursive: true})
      }
      const producerFailed = producerJob.conclusion === 'failure'
      const {candidateCount, evidenceKind} = reportPending(reportDirectory, selected.target, {allowUnknownLocale: !recoveryArtifact, unprocessedProducerFailed: producerFailed})
      sourceCandidateCount += candidateCount
      if (candidateCount > 0 && !recoveryArtifact) throw new Error(`Missing recovery artifact for ${unitIdentity}; stopping before model invocation`)
      if (!recoveryArtifact) {
        continue
      }
      if (evidenceKind === 'strict-markdown-unprocessed' &&
          (recoveryParsed.files.length > 0 || recoveryParsed.failures.length > 0 ||
           recoveryParsed.metadata.translated !== 0 || recoveryParsed.metadata.failed !== 0)) {
        throw new Error(`Authenticated recovery artifact contradicts the fully-unprocessed batch report for ${unitIdentity} batch ${batch.batchNumber}`)
      }
      const retained = recoveryParsed.files.length
      unitRetainedFileCount += retained
      unitRetainedFiles.push(...recoveryParsed.files)
      if (retained > candidateCount) rejected.push({unit: unitIdentity, batchNumber: batch.batchNumber, reason: 'recovery artifact translated count exceeds authenticated source candidate count'})
      const identity = {artifactId: Number(recoveryArtifact.id), artifactName: recoveryArtifact.name, artifactDigest: recoveryArtifact.digest, batchNumber: batch.batchNumber, retainedFileCount: retained, sourceCandidateCount: candidateCount}
      plannedArtifacts.push(identity)
      unitProvenanceArtifacts.push({unit: unitIdentity, ...identity})
      if (evidenceKind) {
        console.log(`[recovery-planner] batch ${batch.batchNumber} of ${unitIdentity}: authenticated fully-unprocessed (evidenceKind=${evidenceKind}, candidates=${candidateCount})`)
      }
    }
    if (plannedArtifacts.length > 0) {
      const publishedRecords = await publishedRecordsFor(selected.target)
      let supersededFile = null
      for (const file of unitRetainedFiles) {
        if (regressiveRetainedFile({
          file,
          publishedSourceHash: publishedRecords.get(file.targetPath) ?? null,
          currentSourceHash: await currentSourceHashFor(file.sourcePath),
        })) {
          supersededFile = file
          break
        }
      }
      if (supersededFile) {
        rejected.push({
          unit: unitIdentity,
          batchNumber: 0,
          reason: `superseded source generation: ${supersededFile.targetPath} is published from a different source basis and the source changed since the recovered run`,
        })
      } else {
        scopedUnits.push(selected)
        recoveryMap[unitIdentity] = {unitToken, artifacts: plannedArtifacts}
        retainedFileCount += unitRetainedFileCount
        provenanceArtifacts.push(...unitProvenanceArtifacts)
      }
    }
  }

  const sourceCheckpointShaOverrides = {}
  if (forwardSourceAuthorityCheckpoints) {
    for (const unit of scopedUnits) {
      if (unit.group !== 'guides') continue
      const resolved = await forwardSourceAuthorityCheckpoints(unit, queueOwnedTargetBaselineSha)
      if (!SHA.test(resolved || '')) throw new Error(`Forwarded source authority checkpoint for ${unit.target}/${unit.group} must be an exact commit SHA`)
      if (resolved !== unit.sourceCheckpointSha) sourceCheckpointShaOverrides[unit.target + '/' + unit.group] = resolved
    }
  }
  if (forwardReferenceManifestCheckpoints) {
    // Handoff units sharing a sourceGroup must carry one source publication
    // identity, so the manifest-bound checkpoint is resolved once per group
    // and applied to every scoped unit of that group, not just the zh track.
    const referenceScopedGroups = new Set(scopedUnits
      .filter(unit => unit.target === 'zh-CN-reference' && unit.group !== 'guides')
      .map(unit => unit.sourceGroup))
    const forwardedByGroup = new Map()
    for (const unit of scopedUnits) {
      if (!referenceScopedGroups.has(unit.sourceGroup)) continue
      if (!forwardedByGroup.has(unit.sourceGroup)) {
        const resolved = await forwardReferenceManifestCheckpoints(unit, queueOwnedTargetBaselineSha)
        if (!SHA.test(resolved || '')) throw new Error(`Forwarded Reference manifest checkpoint for ${unit.sourceGroup} must be an exact commit SHA`)
        forwardedByGroup.set(unit.sourceGroup, resolved)
      }
      const resolved = forwardedByGroup.get(unit.sourceGroup)
      if (resolved !== unit.sourceCheckpointSha) sourceCheckpointShaOverrides[unit.target + '/' + unit.group] = resolved
    }
  }
  const handoff = buildRecoveryHandoff(selection, queueOwnedTargetBaselineSha, currentExecutionToolingSha, scopedUnits, sourceCheckpointShaOverrides)

  const provenance = {
    schemaVersion: 2,
    kind: 'operator-recovery',
    sourceRepository: repository,
    sourceWorkflow: workflowPath(run),
    sourceRunId: runId,
    sourceRunAttempt: attemptNumber,
    sourceWorkflowSha: run.head_sha,
    sourceToolingSha: selection.toolingSha,
    executionToolingSha: currentExecutionToolingSha,
    sourceSelectionSha256: selection.selectionSha256,
    publicationEvidence,
    artifacts: provenanceArtifacts,
  }
  const plan = {
    schemaVersion: 2,
    repository,
    previousRunId: runId,
    previousRunAttempt: attemptNumber,
    selectionSha256: selection.selectionSha256,
    targetBranch: handoff.targetBranch,
    targetBaselineSha: handoff.targetBaselineSha,
    handoff,
    recoveryMap,
    retainedFileCount,
    sourceCandidateCount,
    compatibilityStatus: 'pending-current-contract-preflight',
    rejectedRecoveryCount: rejected.length,
    rejected,
    publish,
    provenance,
  }
  const planBytes = canonicalPlan(plan)
  fs.writeFileSync(path.join(bundleRoot, 'recovery-plan.json'), planBytes)
  fs.writeFileSync(path.join(root, 'translation-handoff.json'), `${JSON.stringify(handoff)}\n`)
  return Object.freeze({plan, handoff, recoveryPlanSha256: sha256(planBytes), bundleRoot})
}

function ghJson(args, {allowFailure = false} = {}) {
  const result = spawnSync('gh', args, {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024})
  if (result.status !== 0) {
    if (allowFailure) return null
    throw new Error(result.stderr.trim() || result.stdout.trim() || 'gh API request failed')
  }
  return JSON.parse(result.stdout)
}

function extractArtifactZip(bytes, destination, expectedDigest) {
  if (sha256(bytes) !== expectedDigest.replace(/^sha256:/u, '')) throw new Error('Downloaded artifact digest mismatch')
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'translation-recovery-zip-'))
  const archive = path.join(temp, 'artifact.zip')
  try {
    fs.writeFileSync(archive, bytes)
    const listing = execFileSync('unzip', ['-Z1', archive], {encoding: 'utf8'}).split('\n').filter(Boolean)
    const seen = new Set()
    for (const entry of listing) {
      const normalized = entry.endsWith('/') ? entry.slice(0, -1) : entry
      safeRelativePath(normalized, 'Downloaded zip entry')
      if (seen.has(normalized)) throw new Error(`Downloaded zip contains a duplicate entry: ${normalized}`)
      seen.add(normalized)
    }
    fs.mkdirSync(destination, {recursive: true})
    execFileSync('unzip', ['-qq', archive, '-d', destination])
    validateRegularTree(destination)
  } finally {
    fs.rmSync(temp, {recursive: true, force: true})
  }
}

function createGitHubClient(repository) {
  return {
    async getRun(runId) { return ghJson(['api', `repos/${repository}/actions/runs/${runId}`], {allowFailure: true}) },
    async getJob(jobId) { return ghJson(['api', `repos/${repository}/actions/jobs/${jobId}`], {allowFailure: true}) },
    async getAttempt(runId, attempt) { return ghJson(['api', `repos/${repository}/actions/runs/${runId}/attempts/${attempt}`], {allowFailure: true}) },
    async listArtifacts(runId) {
      const pages = ghJson(['api', '--paginate', '--slurp', `repos/${repository}/actions/runs/${runId}/artifacts?per_page=100`])
      return pages.flatMap(page => page.artifacts || [])
    },
    async listJobs(runId, attempt) {
      const pages = ghJson(['api', '--paginate', '--slurp', `repos/${repository}/actions/runs/${runId}/attempts/${attempt}/jobs?filter=all&per_page=100`])
      return pages.flatMap(page => page.jobs || [])
    },
    async downloadArtifact(artifact, destination) {
      const bytes = execFileSync('gh', ['api', `repos/${repository}/actions/artifacts/${artifact.id}/zip`], {maxBuffer: 256 * 1024 * 1024})
      extractArtifactZip(bytes, destination, artifact.digest)
    },
  }
}

function createGitSourceGenerationAudit(repositoryRoot) {
  const statePathByTarget = new Map()
  function statePathFor(target) {
    if (!statePathByTarget.has(target)) statePathByTarget.set(target, resolveTranslationTarget(target).state.path)
    return statePathByTarget.get(target)
  }
  function readBlobAt(sha, relativePath) {
    const result = spawnSync('git', ['show', `${sha}:${relativePath}`], {cwd: repositoryRoot, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024})
    if (result.status === 0) return result.stdout
    const stderr = String(result.stderr || result.stdout || '')
    if (/did not match any file|does not exist in/iu.test(stderr)) return null
    throw new Error(stderr.trim() || `Unable to read ${relativePath} at ${sha}`)
  }
  return {
    readPublishedRecords(target, targetBaselineSha) {
      const bytes = readBlobAt(targetBaselineSha, statePathFor(target))
      if (bytes === null) return new Map()
      let manifest
      try { manifest = JSON.parse(bytes.toString('utf8')) } catch { throw new Error(`Published translation manifest for ${target} at the target baseline is not valid JSON`) }
      if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest) || manifest.schemaVersion !== 1 || !Array.isArray(manifest.records)) {
        throw new Error(`Published translation manifest for ${target} at the target baseline is invalid`)
      }
      const records = new Map()
      for (const record of manifest.records) {
        if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error(`Published translation manifest record for ${target} is invalid`)
        if (typeof record.targetPath !== 'string' || typeof record.sourceHash !== 'string' || !CHECKSUM.test(record.sourceHash)) {
          throw new Error(`Published translation manifest record for ${target} is invalid`)
        }
        if (record.status === 'retired') continue
        if (records.has(record.targetPath) && records.get(record.targetPath) !== record.sourceHash) {
          throw new Error(`Published translation manifest for ${target} has ambiguous records for ${record.targetPath}`)
        }
        records.set(record.targetPath, record.sourceHash)
      }
      return records
    },
    readSourceHash(sourcePath, targetBaselineSha) {
      const bytes = readBlobAt(targetBaselineSha, sourcePath)
      return bytes === null ? null : sha256(bytes)
    },
  }
}

function resolveQueueOwnedTarget(repositoryRoot, targetBranch) {
  const check = spawnSync('git', ['check-ref-format', '--branch', targetBranch], {cwd: repositoryRoot, encoding: 'utf8'})
  if (check.status !== 0) throw new Error('Previous Translation target branch is invalid')
  const remoteRef = `+refs/heads/${targetBranch}:refs/remotes/origin/${targetBranch}`
  const fetched = spawnSync('git', ['fetch', '--no-tags', 'origin', remoteRef], {cwd: repositoryRoot, encoding: 'utf8'})
  if (fetched.status !== 0) throw new Error(fetched.stderr.trim() || 'Unable to observe the queue-owned target branch')
  const resolved = spawnSync('git', ['rev-parse', `refs/remotes/origin/${targetBranch}^{commit}`], {cwd: repositoryRoot, encoding: 'utf8'})
  const sha = resolved.stdout.trim()
  if (resolved.status !== 0 || !SHA.test(sha)) throw new Error('Queue-owned target branch did not resolve to an exact commit')
  return sha
}

// A zh-CN-reference recovery replays an immutable source checkpoint against a
// queue-owned target baseline that the planner may have rebase-forwarded past
// the original run. The baseline's Reference source manifest then binds a
// newer sourceCommit than the checkpoint's tree, and the reconciliation
// rebuild rejects that combination (the workspace source tree must match the
// manifest's declared commit). Forwarding the checkpoint to the manifest-bound
// commit restores the pairing, provided the recovered group's own source
// content did not change in between; otherwise the retained translations are
// no longer restorable and a fresh translation run is required.
//
// Preserved (master-authoritative) landing pages are not the group's own
// source content: Fetch never publishes them, so the group's publish
// checkpoint never advances for them, while master→dev sync and the derived
// state reconciliation legitimately re-bind the manifest to sync candidates
// at which those pages differ. Their Chinese translations belong to the
// reference-landings group anchored at the branch tip, and the reconciliation
// rebuild's bootstrap already accepts a translated record that lags an
// English landing change. The drift check therefore ignores preserved paths;
// any other difference is still fatal.
function resolveReferenceManifestCheckpoint({repository, sourceCheckpointSha, sourceBaselineSha, targetBaselineSha, group}) {
  const manifestResult = spawnSync('git', ['show', `${targetBaselineSha}:generated/en/manifests/reference.json`], {cwd: repository, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024})
  let manifestSourceCommit = null
  if (manifestResult.status === 0) {
    let manifest
    try { manifest = JSON.parse(manifestResult.stdout) } catch { throw new Error('Reference source manifest at the target baseline is not valid JSON') }
    manifestSourceCommit = manifest?.sourceCommit
    if (typeof manifestSourceCommit !== 'string' || !SHA.test(manifestSourceCommit)) throw new Error('Reference source manifest at the target baseline has an invalid sourceCommit')
  } else {
    const stderr = String(manifestResult.stderr || '')
    if (!/did not match any file|does not exist in|exists on disk, but not in/iu.test(stderr)) throw new Error(stderr.trim() || 'Unable to read the Reference source manifest at the target baseline')
  }
  if (manifestSourceCommit === null || manifestSourceCommit === sourceCheckpointSha) return sourceCheckpointSha
  for (const [label, ancestor] of [['source checkpoint', sourceCheckpointSha], ['source baseline', sourceBaselineSha]]) {
    const ancestry = spawnSync('git', ['merge-base', '--is-ancestor', ancestor, manifestSourceCommit], {cwd: repository, encoding: 'utf8'})
    if (ancestry.status !== 0) {
      throw new Error(`Reference source manifest commit is not a descendant of the ${label}; manual confirmation required`)
    }
  }
  const preserved = new Set(preservedSourcePaths(group, 'zh-CN-reference'))
  const isPreserved = filePath => [...preserved].some(preservedPath => (
    filePath === preservedPath || filePath.startsWith(`${preservedPath}/`)))
  for (const sourceRoot of ownedSourcePaths(group, 'zh-CN-reference')) {
    const trees = [sourceCheckpointSha, manifestSourceCommit].map(commit => {
      const resolved = spawnSync('git', ['ls-tree', '-r', commit, '--', sourceRoot], {cwd: repository, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024})
      if (resolved.status !== 0) throw new Error(String(resolved.stderr || '').trim() || `Unable to resolve ${sourceRoot} at ${commit}`)
      const files = new Map()
      for (const line of resolved.stdout.split('\n')) {
        if (!line) continue
        const separator = line.indexOf('\t')
        if (separator < 0) continue
        const filePath = line.slice(separator + 1)
        if (isPreserved(filePath)) continue
        files.set(filePath, line.slice(0, separator).split(/\s+/)[2])
      }
      return files
    })
    if (!sameFileTree(trees[0], trees[1])) {
      throw new Error(`Reference source for zh-CN-reference/${group} changed between the source checkpoint and the target baseline manifest commit; a fresh translation run is required`)
    }
  }
  return manifestSourceCommit
}

function sameFileTree(left, right) {
  if (left.size !== right.size) return false
  for (const [filePath, blob] of left) {
    if (right.get(filePath) !== blob) return false
  }
  return true
}

function parseArgs(argv) {
  const allowed = new Set(['--repository', '--previous-run-id', '--previous-run-attempt', '--target-baseline-sha', '--execution-tooling-sha', '--output-root', '--publish'])
  const values = {}
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index]
    const value = argv[index + 1]
    if (!allowed.has(flag) || value === undefined || Object.hasOwn(values, flag)) throw new Error('Translation recovery planner arguments are invalid or duplicated')
    values[flag] = value
  }
  for (const required of ['--repository', '--previous-run-id', '--execution-tooling-sha', '--output-root', '--publish']) if (!values[required]) throw new Error(`${required} is required`)
  if (!['true', 'false'].includes(values['--publish'])) throw new Error('--publish must be true or false')
  return values
}

async function main(argv = process.argv.slice(2), env = process.env) {
  const args = parseArgs(argv)
  const result = await planTranslationRecovery({
    repository: args['--repository'],
    previousRunId: args['--previous-run-id'],
    previousRunAttempt: args['--previous-run-attempt'] || '',
    targetBaselineSha: args['--target-baseline-sha'] || '',
    executionToolingSha: args['--execution-tooling-sha'],
    targetResolver: targetBranch => resolveQueueOwnedTarget(process.cwd(), targetBranch),
    outputRoot: args['--output-root'],
    publish: args['--publish'] === 'true',
    client: createGitHubClient(args['--repository']),
    sourceGenerationAudit: createGitSourceGenerationAudit(process.cwd()),
    forwardSourceAuthorityCheckpoints: (unit, targetBaselineSha) => resolveAuthorityCheckpoint({
      repository: process.cwd(),
      sourceCheckpointSha: unit.sourceCheckpointSha,
      targetBaselineSha,
    }),
    forwardReferenceManifestCheckpoints: (unit, targetBaselineSha) => resolveReferenceManifestCheckpoint({
      repository: process.cwd(),
      sourceCheckpointSha: unit.sourceCheckpointSha,
      sourceBaselineSha: unit.sourceBaselineSha,
      targetBaselineSha,
      group: unit.group,
    }),
  })
  const outputs = {
    handoff_json: JSON.stringify(result.handoff),
    recovery_map_json: JSON.stringify(result.plan.recoveryMap),
    recovery_provenance_json: JSON.stringify(result.plan.provenance),
    recovery_plan_sha256: result.recoveryPlanSha256,
    previous_run_attempt: String(result.plan.previousRunAttempt),
    retained_file_count: String(result.plan.retainedFileCount),
    source_candidate_count: String(result.plan.sourceCandidateCount),
    compatibility_status: result.plan.compatibilityStatus,
    rejected_recovery_count: String(result.plan.rejectedRecoveryCount),
  }
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, Object.entries(outputs).map(([key, value]) => `${key}=${value}\n`).join(''))
  process.stdout.write(`${JSON.stringify(outputs)}\n`)
  return result
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1 })

module.exports = {
  buildRecoveryHandoff,
  createGitSourceGenerationAudit,
  createGitHubClient,
  extractArtifactZip,
  planTranslationRecovery,
  regressiveRetainedFile,
  resolveQueueOwnedTarget,
  resolveReferenceManifestCheckpoint,
  validateDownloadedArtifactTree,
}
