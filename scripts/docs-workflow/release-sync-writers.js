'use strict'

const {requireSuccessfulFetchPublication} = require('./fetch-publication-results')
const {requireSuccessfulTranslationPublication} = require('./translation-publication-results')
const {createPublicationScheduler} = require('./publication-scheduler')
const {validatePublicationHandoffMetadata} = require('./monitor-translation-progress')
const {translationUnitsForFetch, sourceCheckpointsFromFetchResults, planArtifactName, reviewArtifactName} =
  require('./fetch-reconciliation-plans')
const {validateReconciliationPlan} = require('../translation/reconciliation-plan')

const {firstParentDistance, git, listRunItems, readArchive, repository, requireThat, sha, validateRun} = require('./release-sync-evidence')

const fetchPath = '.github/workflows/fetch-docs.yml'
const publisherPath = '.github/workflows/publish-translation.yml'
const producerPath = '.github/workflows/translate-codex.yml'

function successfulJobs(run, get, required) {
  const jobs = listRunItems(get, run.id, 'jobs')
  requireThat(jobs.every(job => job.run_id === run.id &&
    job.run_attempt === 1 && job.head_sha === run.head_sha), 'Incomplete or mismatched jobs')
  for (const name of required) {
    const matches = jobs.filter(job => job.name === name)
    requireThat(matches.length === 1 && matches[0].status === 'completed' && matches[0].conclusion === 'success',
      'Missing or unsuccessful job: ' + name)
  }
  return jobs
}

// Reconstruct the production scheduler's order from producer jobs, independently
// of the sequence and timestamps reported in the publisher's results.
function verifyUnits(cwd, {selection, results}, jobs) {
  const scheduler = createPublicationScheduler({selection})
  scheduler.observeJobs(jobs)
  for (const unit of results.units) scheduler.observeCandidate(unit.unitKey, {status: 'ready', readyAt: unit.readyAt})
  const {queue, units} = scheduler.snapshot()
  const ordered = [...results.units].sort((a, b) => a.sequence - b.sequence)
  const base = sha(ordered[0]?.baseSha)
  if (selection.workflow === 'fetch') requireThat(base === selection.initialTargetSha, 'Unexpected Fetch base')
  else {
    firstParentDistance(cwd, selection.initialTargetSha, base)
    for (const unit of selection.units) {
      git(cwd, 'merge-base', '--is-ancestor', sha(unit.sourceBaselineSha), sha(unit.sourceCheckpointSha))
      git(cwd, 'merge-base', '--is-ancestor', unit.sourceCheckpointSha, base)
    }
  }
  git(cwd, 'merge-base', '--is-ancestor', sha(selection.sourceBaselineSha), base)
  let current = base
  for (const [index, unit] of ordered.entries()) {
    const observed = units.find(u => u.unitKey === unit.unitKey)
    requireThat(queue[index] === unit.unitKey && unit.sequence === index + 1 &&
      observed.producerJobId === unit.producerJobId && observed.producerCompletedAt === unit.producerCompletedAt,
      'Producer identity or FIFO mismatch: ' + unit.unitKey)
    const needsReconciliation = unit.unitKey.startsWith('translation/zh-CN-reference/')
    requireThat(unit.reconciled === (needsReconciliation ? true : null), 'Unexpected reconciliation state')
    requireThat(unit.baseSha === current && (unit.status === 'published' ? unit.commitShas.length > 0 :
      unit.status === 'no_changes' && !unit.commitShas.length), 'Unexpected publication boundary: ' + unit.unitKey)
    for (const commit of unit.commitShas) {
      requireThat(git(cwd, 'show', '-s', '--format=%P', sha(commit)) === current, 'Unexplained publication commit')
      current = commit
    }
    requireThat(unit.resultSha === current, 'Unexpected result SHA')
  }
  return {base, current, order: queue}
}

// Fetch results precede reference reconciliation. Its immutable plans must
// agree on the SHA subsequently passed to the verify job.
async function fetchTarget(documents, read) {
  const {selection} = documents
  const units = translationUnitsForFetch(selection)
  const checkpoints = sourceCheckpointsFromFetchResults(documents)
  const plans = await read(selection.runId, 'fetch-pending-reconciliation-' + selection.runId + '-1', {
    required: units.map(u => planArtifactName(u.target, u.group)),
    optional: units.map(u => reviewArtifactName(u.target, u.group)),
  })
  const targets = new Set()
  for (const {target, group, sourceGroup} of units) {
    const plan = validateReconciliationPlan(plans.get(planArtifactName(target, group)))
    const checkpoint = checkpoints[sourceGroup]
    requireThat(plan.target === target && plan.group === group && plan.toolingSha === selection.toolingSha &&
      plan.sourceBaselineSha === checkpoint.sourceBaselineSha && plan.sourceCheckpointSha === checkpoint.sourceCheckpointSha,
      'Fetch reconciliation plan does not match publication results')
    targets.add(plan.targetBaselineSha)
  }
  requireThat(targets.size === 1, 'Inconsistent Fetch reconciliation targets')
  return [...targets][0]
}

function verifyTerminal(cwd, current, final, fetch) {
  if (current !== final) {
    const subjects = fetch
      ? ['chore(i18n): reconcile Fetch Reference state', 'chore(i18n): reconcile Fetch localization input inventory']
      : ['chore(i18n): reconcile derived translation state']
    const trailer = (fetch ? 'fetch' : 'translation') + 'TargetSha: ' + current
    const [parent, subject, ...body] = git(cwd, 'show', '-s', '--format=%P%n%s%n%b', sha(final)).split('\n')
    requireThat(parent === current && subjects.includes(subject) && body.includes(trailer),
      'Unexplained reconciliation commit')
  }
  firstParentDistance(cwd, final, git(cwd, 'rev-parse', 'refs/remotes/origin/dev'))
}

async function observeWriter(cwd, run, get) {
  const fetch = run.path === fetchPath
  const checkRun = (value, file, expectedId, events = ['workflow_dispatch']) => {
    validateRun(value, file, 'master', events)
    requireThat(value.workflow_id === expectedId, 'Unexpected workflow ID')
    git(cwd, 'merge-base', '--is-ancestor', value.head_sha, 'refs/remotes/origin/master')
  }
  if (fetch) checkRun(run, fetchPath, 83360731, ['schedule', 'workflow_dispatch'])
  else checkRun(run, publisherPath, 355360337)
  const writerJobs = successfulJobs(run, get, fetch
    ? ['prepare', 'publish_ready', 'reconcile_reference_state', 'record_pending_reconciliation', 'verify / verify', 'aggregate']
    : ['publish_ready', 'aggregate'])
  const artifacts = new Map()
  const evidence = []
  function list(id) {
    if (!artifacts.has(id)) artifacts.set(id, listRunItems(get, id, 'artifacts'))
    return artifacts.get(id)
  }
  async function read(id, name, files) {
    const {documents, artifact} = await readArchive(id, list(id), name, files,
      key => get('artifacts/' + key + '/zip', true))
    evidence.push({runId: id, name, id: artifact.id, digest: artifact.digest})
    return documents
  }
  async function single(id, name, file) {
    return (await read(id, name, {required: [file]})).get(file)
  }

  let producer = run
  let jobs = writerJobs
  if (!fetch) {
    // The publisher's display title is not an authenticated producer identity.
    const results = list(run.id).filter(a => a.name.startsWith('publication-results-translation-'))
    const id = Number(/^publication-results-translation-([1-9]\d*)-1$/.exec(results[0]?.name)?.[1])
    requireThat(results.length === 1 && Number.isSafeInteger(id), 'Expected one Translation producer')
    producer = get('runs/' + id)
    requireThat(producer.id === id, 'Producer run mismatch')
    checkRun(producer, producerPath, 308369483)
    jobs = successfulJobs(producer, get, ['prepare', 'authenticate_publication_ready', 'dispatch_publication'])
    const metadata = await single(id, 'docs-translation-publication-handoff-' + id, 'publication-handoff.json')
    const handoff = validatePublicationHandoffMetadata(metadata, {runId: id, runAttempt: 1})
    requireThat(handoff.publisherRunId === run.id && handoff.publisherRunAttempt === 1 &&
      handoff.publisherRunUrl === 'https://github.com/' + repository + '/actions/runs/' + run.id, 'Publisher handoff mismatch')
  }
  const suffix = (fetch ? 'fetch-' : 'translation-') + producer.id + '-1'
  const selection = await single(producer.id, 'publication-selection-' + suffix, 'publication-selection.json')
  const results = await single(run.id, 'publication-results-' + suffix, 'publication-results.json')
  const validate = fetch ? requireSuccessfulFetchPublication : requireSuccessfulTranslationPublication
  const documents = validate({selection, results})
  requireThat(selection.repository === repository && selection.runId === producer.id && selection.runAttempt === 1 &&
    selection.targetBranch === 'dev' && selection.inputs.publish && (fetch ? results.publisherRunId === undefined :
      results.publisherRunId === run.id && results.publisherRunAttempt === 1), 'Publication identity mismatch')
  git(cwd, 'merge-base', '--is-ancestor', sha(selection.toolingSha), 'refs/remotes/origin/master')
  const {base, current, order} = verifyUnits(cwd, documents, jobs)
  if (fetch) requireThat(current === results.finalTargetSha, 'Fetch result chain mismatch')
  const final = fetch ? await fetchTarget(documents, read) : results.finalTargetSha
  verifyTerminal(cwd, current, final, fetch)
  return {workflow: selection.workflow, runId: run.id, producerId: producer.id, head: run.head_sha,
    producerHead: producer.head_sha, tooling: selection.toolingSha, sourceBaseline: selection.sourceBaselineSha,
    base, order, beforeReconciliation: current, final, evidence}
}

module.exports = {observeWriter}
