'use strict'

const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
const {createHash} = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const {observe, plan, verifyPublication, rehearse, readReceipt} = require('./release-sync')

const repo = 'zilliztech/zdoc'
const workflow = '.github/workflows/sync-master-tooling-to-dev.yml'

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'release-history-'))
  t.after(() => fs.rmSync(cwd, {recursive: true, force: true}))
  const git = (...args) => execFileSync('git', args, {cwd, encoding: 'utf8'}).trim()
  git('init', '-q')
  git('config', 'user.name', 'Replay')
  git('config', 'user.email', 'replay@example.invalid')
  const tree = git('write-tree')
  const commit = (subject, ...parents) => git('commit-tree', tree, '-m', subject, ...parents.flatMap(p => ['-p', p]))
  const base = commit('before')
  const master = commit('master', base)
  function round(id, start, tooling, twoSites) {
    const branch = `automation/master-tooling-sync/${tooling.slice(0, 12)}-${id}-1`
    const candidate = commit('candidate', start, tooling)
    const merge = commit('Merge pull request #' + id + ' from zilliztech/' + branch, start, candidate)
    const en = twoSites ? commit('English', merge) : null
    const end = commit('Chinese', en || merge)
    const run = {id, run_attempt: 1, workflow_id: 325883305, path: workflow, head_branch: 'master', head_sha: master,
      event: 'push', status: 'completed', conclusion: 'success',
      repository: {full_name: repo}, head_repository: {full_name: repo}}
    const validation = {...run, workflow_id: 322625928, id: id + 100, head_sha: candidate, head_branch: branch,
      path: '.github/workflows/site-validation.yml', event: 'workflow_dispatch'}
    const receipt = {schema_version: 1, repository: repo, workflow_path: workflow,
      run_id: String(id), run_attempt: '1', event: 'push', mode: 'git', toc_source: 'git',
      head_sha: master, master_sha: tooling, dev_baseline_sha: merge, status: 'published',
      en_commit_sha: en, zh_commit_sha: end, result_sha: end}
    return {run, validation, receipt}
  }
  const first = round(11, base, master, true)
  const second = round(12, first.receipt.result_sha, commit('new master', master), false)
  const dev = second.receipt.result_sha
  git('update-ref', 'refs/remotes/origin/dev', dev)
  git('update-ref', 'refs/remotes/origin/master', second.receipt.master_sha)
  const check = evidence => verifyPublication(cwd, evidence)
  return {cwd, git, commit, base, first, second, dev, check}
}

test('two real Git merges: order by parent chain, advance to the final Guides commit and never touch the source', t => {
  const {cwd, git, base, first, second, dev, check} = fixture(t)
  const before = git('show-ref')
  const a = check(first)
  const b = check(second)
  const result = plan(cwd, base, [b, a, a])
  assert.equal(result.target, dev)
  assert.deepEqual(result.steps.map(s => s.runId), [11, 12])
  assert.equal(rehearse(cwd, result), dev)
  assert.equal(git('show-ref'), before)
  assert.equal(plan(cwd, base, [a]).target, first.receipt.result_sha)
  const repeated = plan(cwd, dev, [a, b])
  assert.equal(repeated.action, 'already-covered')
  assert.equal(rehearse(cwd, repeated), dev)
})

test('a later run alone cannot bridge a missing run or a baseline inside a publication', t => {
  const {cwd, base, first, second, check} = fixture(t)
  assert.throws(() => plan(cwd, base, [check(second)]), /gap/)
  assert.throws(() => plan(cwd, first.receipt.dev_baseline_sha, [check(first)]), /gap/)
  assert.throws(() => plan(cwd, first.validation.head_sha, [check(first)]), /first.parent/)
  assert.throws(() => plan(cwd, 'HEAD', [check(first)]), /SHA/)
})

test('bind the receipt to the exact original successful run and validation', t => {
  const {first, second, check} = fixture(t)
  for (const [section, invalid] of [
    ['run', {conclusion: 'failure'}], ['run', {run_attempt: 2}], ['run', {head_branch: 'dev'}],
    ['run', {head_repository: {full_name: 'another/zdoc'}}], ['run', {event: 'pull_request'}],
    ['receipt', {run_id: '12'}], ['receipt', {mode: 'shadow'}], ['receipt', {status: 'failed'}],
    ['receipt', {workflow_path: 'other'}], ['receipt', {head_sha: second.receipt.master_sha}],
    ['validation', {conclusion: 'failure'}], ['validation', {head_sha: second.validation.head_sha}],
    ['validation', {head_branch: second.validation.head_branch}], ['validation', {event: 'push'}],
  ]) {
    assert.throws(() => check({...first, [section]: {...first[section], ...invalid}}), JSON.stringify(invalid))
  }
})

test('refuse untrusted tooling, unexplained intermediate commits and a final SHA outside dev', t => {
  const {first, commit, check, git} = fixture(t)
  const r = first.receipt
  const foreign = commit('foreign')
  const changed = fields => check({...first, receipt: {...r, ...fields}})
  assert.throws(() => changed({master_sha: foreign}))
  assert.throws(() => changed({en_commit_sha: null}))
  assert.throws(() => changed({result_sha: r.en_commit_sha}))
  const side = commit('side', r.en_commit_sha)
  assert.throws(() => changed({zh_commit_sha: side, result_sha: side}))
  git('update-ref', 'refs/remotes/origin/master', foreign)
  assert.throws(() => check(first))
})

test('reject missing, ambiguous, expired or substituted publication archives before parsing', async () => {
  const data = Buffer.from('not a receipt')
  const artifact = {id: 98, name: 'guides-git-publication-11-1', expired: false,
    workflow_run: {id: 11}, size_in_bytes: data.length, digest: 'sha256:' + createHash('sha256').update(data).digest('hex')}
  for (const entries of [[], [artifact, artifact], [{...artifact, expired: true}],
    [{...artifact, workflow_run: {id: 12}}], [{...artifact, digest: 'sha256:' + 'a'.repeat(64)}]]) {
    await assert.rejects(readReceipt(11, entries, () => data), /artifact|digest/)
  }
})

test('read a real ZIP through the observer and refuse extra entries or ambiguous site validation', async t => {
  const {cwd, first} = fixture(t)
  fs.writeFileSync(path.join(cwd, 'publication.json'), JSON.stringify(first.receipt))
  const archive = (...files) => execFileSync('zip', ['-q', '-', ...files], {cwd})
  let data = archive('publication.json')
  const checks = [first.validation]
  const get = endpoint => {
    switch (endpoint) {
      case 'runs/11': return first.run
      case 'runs/11/attempts/1/jobs?per_page=100': return syncJob(first.run)
      case 'runs/11/artifacts?per_page=100':
        return {total_count: 1, artifacts: [{id: 98, name: 'guides-git-publication-11-1', expired: false,
          workflow_run: {id: 11}, size_in_bytes: data.length,
          digest: 'sha256:' + createHash('sha256').update(data).digest('hex')}]}
      case 'artifacts/98/zip': return data
      case 'workflows/site-validation.yml/runs?event=workflow_dispatch&branch=' + encodeURIComponent(first.validation.head_branch):
        return {total_count: checks.length, workflow_runs: checks}
      default: assert.fail('Unexpected API read: ' + endpoint)
    }
  }
  const verified = await observe(cwd, 11, get)
  assert.equal(verified.final, first.receipt.result_sha)
  assert.equal(verified.artifactId, 98)
  checks.push(first.validation)
  await assert.rejects(observe(cwd, 11, get), /one exact site validation/)
  fs.writeFileSync(path.join(cwd, 'extra'), 'not part of the contract')
  data = archive('publication.json', 'extra')
  await assert.rejects(observe(cwd, 11, get), /unexpected or missing files/)
})

// Real Git chains and ZIPs, with a local substitute for the Actions GET endpoints.
function writers(t) {
  const {buildFetchPublicationSelection} = require('./fetch-publication-selection')
  const {finalizePublicationSelection} = require('./publication-contracts')
  const {translationUnitsForFetch, planArtifactName} = require('./fetch-reconciliation-plans')
  const {createReconciliationPlan} = require('../translation/reconciliation-plan')
  const history = fixture(t)
  const {first, cwd, git, dev, commit} = history
  const toolingSha = first.run.head_sha
  const runs = {}
  const jobs = {}
  const archives = []
  function run(id, file, workflowId, names) {
    runs[id] = {...first.run, id, workflow_id: workflowId, path: '.github/workflows/' + file + '.yml',
      event: 'workflow_dispatch'}
    jobs[id] = names.map((name, i) => ({name, id: id * 100 + i, run_id: id, run_attempt: 1, head_sha: toolingSha,
      status: 'completed', conclusion: 'success', completed_at: '2026-12-01T00:00:0' + i + '.000Z'}))
  }
  function archive(id, name, files) {
    archives.push({id: archives.length + 1, name, expired: false, workflow_run: {id}, files})
  }
  function get(endpoint) {
    const [, id, rest] = /^runs\/(\d+)(.*)$/.exec(endpoint) || []
    if (rest === '') return runs[id]
    if (rest === '/attempts/1/jobs?per_page=100') return {total_count: jobs[id].length, jobs: jobs[id]}
    if (rest === '/artifacts?per_page=100') {
      const artifacts = archives.filter(a => a.workflow_run.id === Number(id))
      for (const a of artifacts) {
        for (const [file, content] of Object.entries(a.files)) fs.writeFileSync(path.join(cwd, file), JSON.stringify(content))
        a.data = execFileSync('zip', ['-q', '-', ...Object.keys(a.files)], {cwd})
        a.size_in_bytes = a.data.length
        a.digest = 'sha256:' + createHash('sha256').update(a.data).digest('hex')
      }
      return {total_count: artifacts.length, artifacts}
    }
    if (/^artifacts\/\d+\/zip$/.test(endpoint)) return archives[Number(endpoint.split('/')[1]) - 1].data
    assert.fail('Unexpected request: ' + endpoint)
  }
  function publish(selection, writer, start) {
    const {workflow, runId, initialTargetSha, selectionSha256} = selection
    const suffix = workflow + '-' + runId + '-1'
    archive(runId, 'publication-selection-' + suffix, {'publication-selection.json': selection})
    let current = start
    const units = selection.units.map(({unitKey}, i) => {
      const job = jobs[runId][i]
      const baseSha = current
      current = commit(unitKey, baseSha)
      return {unitKey, producerJobId: job.id, producerCompletedAt: job.completed_at, readyAt: job.completed_at,
        sequence: i + 1, publishStartedAt: job.completed_at, publishCompletedAt: job.completed_at, baseSha,
        resultSha: current, commitShas: [current], attempts: 1, failure: null, status: 'published', reconciled: null}
    })
    const results = {schemaVersion: 1, document: 'publication-results', workflow, repository: repo, runId,
      runAttempt: 1, selectionSha256, mode: 'publish', targetBranch: 'dev', initialTargetSha, finalTargetSha: current,
      startedAt: '2026-12-01T00:00:00.000Z', completedAt: '2026-12-01T00:01:00.000Z', overallStatus: 'success',
      units, orchestratorFailure: null, ...(writer === runId ? {} : {publisherRunId: writer, publisherRunAttempt: 1})}
    archive(writer, 'publication-results-' + suffix, {'publication-results.json': results})
    return results
  }
  const identity = {repository: repo, runAttempt: 1, toolingSha, targetBranch: 'dev', initialTargetSha: dev, sourceBaselineSha: dev}
  const selection = buildFetchPublicationSelection({...identity, runId: 20, selectedGroup: 'python,java',
    publish: true, runTranslations: false})
  run(20, 'fetch-docs', 83360731, [...selection.units.map(u => u.producerJob + ' / produce'), 'prepare', 'publish_ready',
    'reconcile_reference_state', 'record_pending_reconciliation', 'verify / verify', 'aggregate'])
  const fetch = publish(selection, 20, dev)
  const reconciled = commit('chore(i18n): reconcile Fetch Reference state\n\nfetchTargetSha: ' + fetch.finalTargetSha,
    fetch.finalTargetSha)
  const plans = {}
  for (const {target, group, sourceGroup} of translationUnitsForFetch(selection)) {
    const source = fetch.units.find(u => u.unitKey === 'source/' + sourceGroup)
    plans[planArtifactName(target, group)] = createReconciliationPlan({schemaVersion: 1,
      document: 'translation-reconciliation-plan', target, group, toolingSha, sourceBaselineSha: dev,
      sourceCheckpointSha: source.resultSha, targetBaselineSha: reconciled, policyId: 'test', operations: []})
  }
  archive(20, 'fetch-pending-reconciliation-20-1', plans)
  run(21, 'translate-codex', 308369483, ['prepare_guides_publication_ready', 'prepare',
    'authenticate_publication_ready', 'dispatch_publication'])
  run(22, 'publish-translation', 355360337, ['publish_ready', 'aggregate'])
  const handoff = {schemaVersion: 1, producerRunId: 21, producerRunAttempt: 1, publisherRunId: 22,
    publisherRunAttempt: 1, publisherRunUrl: 'https://github.com/' + repo + '/actions/runs/22'}
  archive(21, 'docs-translation-publication-handoff-21', {'publication-handoff.json': handoff})
  // The producer selected dev before Fetch completed. Only the publisher knows its actual starting point.
  const translation = publish(finalizePublicationSelection({...identity, schemaVersion: 1, document: 'publication-selection',
    workflow: 'translation', runId: 21, inputs: {selectedGroup: 'guides', publish: true, runTranslations: true},
    units: [{unitKey: 'translation/ja-JP/guides', producerJob: jobs[21][0].name, strategy: 'ja-guides', target: 'ja-JP',
      group: 'guides', sourceGroup: 'guides', toolingSha, sourceBaselineSha: history.base, sourceCheckpointSha: dev,
      targetBranch: 'dev', artifacts: {checkpoint: 'checkpoint-guides', baseline: 'baseline-guides'},
      commitMessage: 'publish guides', validationCommands: ['validate guides'], environment: {}}]}), 22, reconciled)
  git('update-ref', 'refs/remotes/origin/dev', translation.finalTargetSha)
  return {...history, fetch, translation, plans, reconciled, jobs, runs, handoff, read: id => observe(cwd, id, get)}
}

test('stitch tooling, Fetch reconciliation and the actual Translation publisher base in Git order', async t => {
  const {cwd, base, first, second, check, read, reconciled, translation, git} = writers(t)
  const before = git('show-ref')
  const publisher = await read(22)
  const fetch = await read(20)
  assert.equal(fetch.final, reconciled)
  assert.equal(publisher.base, reconciled)
  assert.equal(publisher.producerId, 21)
  const result = plan(cwd, base, [publisher, check(second), fetch, check(first)])
  assert.deepEqual(result.steps.map(step => step.runId), [11, 12, 20, 22])
  assert.equal(rehearse(cwd, result), translation.finalTargetSha)
  assert.equal(git('show-ref'), before)
  assert.throws(() => plan(cwd, fetch.base, [publisher]), /gap/)
})

test('reject skipped verification, wrong FIFO, absent plans and unaccounted Fetch commits', async t => {
  const {jobs, fetch, plans, read, commit} = writers(t)
  const verify = jobs[20].find(j => j.name === 'verify / verify')
  verify.conclusion = 'skipped'
  await assert.rejects(read(20), /unsuccessful job/)
  verify.conclusion = 'success'
  jobs[20][0].completed_at = fetch.units[0].producerCompletedAt = '2026-12-01T00:00:02.000Z'
  await assert.rejects(read(20), /FIFO/)
  jobs[20][0].completed_at = fetch.units[0].producerCompletedAt = '2026-12-01T00:00:00.000Z'
  const unit = fetch.units[0]
  unit.commitShas[0] = commit('unrelated')
  await assert.rejects(read(20), /Unexplained publication commit|commitShas/)
  unit.commitShas[0] = unit.resultSha
  delete plans[Object.keys(plans)[0]]
  await assert.rejects(read(20), /missing files/)
})

test('a producer, stale handoff, failed publisher or substituted result cannot advance release', async t => {
  const {read, handoff, runs, translation} = writers(t)
  await assert.rejects(read(21), /Untrusted/)
  runs[22].conclusion = 'failure'
  await assert.rejects(read(22), /unsuccessful/)
  runs[22].conclusion = 'success'
  handoff.publisherRunId = 23
  await assert.rejects(read(22), /handoff mismatch/)
  handoff.publisherRunId = 22
  translation.publisherRunId = 23
  await assert.rejects(read(22), /identity mismatch/)
  translation.publisherRunId = 22
  translation.selectionSha256 = 'f'.repeat(64)
  await assert.rejects(read(22), /selection/i)
})

test('a no-change publisher neither creates a step nor covers an earlier unknown write', async t => {
  const {cwd, dev, translation, read, reconciled} = writers(t)
  Object.assign(translation.units[0], {status: 'no_changes', resultSha: reconciled, commitShas: []})
  translation.finalTargetSha = reconciled
  const noChange = await read(22)
  assert.equal(plan(cwd, reconciled, [noChange]).action, 'already-covered')
  assert.throws(() => plan(cwd, dev, [noChange]), /gap/)
  assert.deepEqual(plan(cwd, dev, [noChange, await read(20)]).steps.map(s => s.runId), [20])
})

test('reject inconsistent checksummed plan targets and an unverified reconciliation tail', async t => {
  const {createReconciliationPlan} = require('../translation/reconciliation-plan')
  const {plans, read, fetch, translation} = writers(t)
  const first = Object.keys(plans)[0]
  plans[first] = createReconciliationPlan({...plans[first], targetBaselineSha: fetch.finalTargetSha})
  await assert.rejects(read(20), /Inconsistent Fetch reconciliation targets/)
  for (const name of Object.keys(plans)) {
    plans[name] = createReconciliationPlan({...plans[name], targetBaselineSha: translation.finalTargetSha})
  }
  await assert.rejects(read(20), /Unexplained reconciliation commit/)
})

test('read past the first Actions page and fail closed on duplicate or changing listings', () => {
  const {listRunItems} = require('./release-sync-evidence')
  const first = Array.from({length: 100}, (_, index) => ({id: index + 1}))
  let last = {total_count: 101, artifacts: [{id: 101}]}
  const get = endpoint => endpoint === 'runs/20/artifacts?per_page=100&page=2'
    ? last : {total_count: 101, artifacts: first}
  assert.equal(listRunItems(get, 20, 'artifacts')[100].id, 101)
  last = {total_count: 101, artifacts: [{id: 100}]}
  assert.throws(() => listRunItems(get, 20, 'artifacts'), /duplicate/)
  last = {total_count: 100, artifacts: []}
  assert.throws(() => listRunItems(get, 20, 'artifacts'), /Changed/)
})

function syncJob(run, {merged = true, uploaded = true, guides = 'success'} = {}) {
  const steps = [
    ['Dispatch exact-candidate site validation', merged ? 'success' : 'skipped'],
    ['Recheck dev identity and merge the validated PR', merged ? 'success' : 'skipped'],
    ['Report already synchronized tooling', merged ? 'skipped' : 'success'],
    ['Validate and publish Git Guides', guides],
    ['Retain Git Guides publication evidence', uploaded ? 'success' : 'skipped'],
  ].map(([name, conclusion]) => ({name, conclusion, status: 'completed'}))
  return {total_count: 1, jobs: [{name: 'Merge exact master tooling into dev through a validated PR',
    run_id: run.id, run_attempt: 1, id: 101, head_sha: run.head_sha, status: 'completed', conclusion: 'success', steps}]}
}

function mergeOnlyReader({cwd, first: {run, validation, receipt}}) {
  const merge = receipt.dev_baseline_sha
  const pr = {number: 11, merged: true, merge_commit_sha: merge, base: {ref: 'dev', repo: run.repository},
    head: {sha: validation.head_sha, ref: validation.head_branch, repo: run.repository}}
  const read = (jobs = syncJob(run, {uploaded: false})) => observe(cwd, 11, endpoint => {
    if (endpoint === 'runs/11') return run
    if (endpoint === 'runs/11/attempts/1/jobs?per_page=100') return jobs
    if (endpoint === 'runs/11/artifacts?per_page=100') return {total_count: 0, artifacts: []}
    if (endpoint.endsWith(encodeURIComponent(validation.head_branch))) return {total_count: 1, workflow_runs: [validation]}
    assert.fail('Unexpected endpoint ' + endpoint)
  }, number => { assert.equal(number, '11'); return pr })
  return {read, pr, merge}
}

test('merge-only sync requires both skipped upload evidence and the exact merged and validated PR', async t => {
  const history = fixture(t)
  const {cwd, base, first: {run}} = history
  const {read, pr, merge} = mergeOnlyReader(history)
  assert.equal(plan(cwd, base, [await read()]).target, merge)
  pr.merged = false
  await assert.rejects(read(), /PR identity/)
  pr.merged = true
  await assert.rejects(read(syncJob(run)), /Missing required Guides/)
  await assert.rejects(read(syncJob(run, {uploaded: false, guides: 'failure'})), /failed sync step/)
  const skipped = syncJob(run, {uploaded: false, merged: false, guides: 'skipped'})
  // A claimed no-op must not make an unexplained commit eligible for release.
  assert.equal(plan(cwd, base, [await read(skipped)]).target, base)
  skipped.jobs[0].steps.pop()
  await assert.rejects(read(skipped), /Missing or failed/)
})

function reconciledFixture(t, {file = 'generated/en/manifests/reference.json', executable, extra, wrongBase, wrongTree} = {}) {
  const history = fixture(t)
  const {cwd, git, commit, base, first: {validation, receipt}} = history
  const parent = validation.head_sha
  const message = ['chore(dev): reconcile sync candidate derived state', 'Tooling-SHA: ' + receipt.master_sha,
    'Dev-Baseline-SHA: ' + (wrongBase ? parent : base), 'REST-Candidate-SHA: ' + parent].join('\n\n')
  if (file) {
    fs.mkdirSync(path.dirname(path.join(cwd, file)), {recursive: true})
    fs.writeFileSync(path.join(cwd, file), '{}\n')
    git('add', '-f', '--', file)
    if (executable) git('update-index', '--chmod=+x', '--', file)
  }
  const tree = git('write-tree')
  const candidate = git('commit-tree', tree, '-m', message, '-p', parent)
  validation.head_sha = extra ? git('commit-tree', tree, '-m', 'another commit', '-p', candidate) : candidate
  const subject = 'Merge pull request #11 from zilliztech/' + validation.head_branch
  receipt.dev_baseline_sha = wrongTree ? commit(subject, base, candidate) :
    git('commit-tree', tree, '-m', subject, '-p', base, '-p', validation.head_sha)
  receipt.en_commit_sha = null
  receipt.result_sha = receipt.zh_commit_sha = git('commit-tree', tree, '-m', 'Chinese', '-p', receipt.dev_baseline_sha)
  git('update-ref', 'refs/remotes/origin/dev', receipt.result_sha)
  return {...history, parent}
}

test('a reconciled tooling PR uses the final validated tree with or without a Guides publication', async t => {
  const history = reconciledFixture(t)
  const {cwd, base, first, check, parent} = history
  const {read, merge} = mergeOnlyReader(history)
  const step = await read()
  assert.equal(step.candidate, first.validation.head_sha)
  assert.equal(step.tooling, first.receipt.master_sha)
  assert.equal(plan(cwd, base, [step]).target, merge)
  assert.equal(plan(cwd, base, [check(first)]).target, first.receipt.result_sha)
  assert.throws(() => check({...first, receipt: {...first.receipt, master_sha: base}}), /Receipt tooling SHA/)
  first.validation.head_sha = parent
  await assert.rejects(read(), /not validated/)
  assert.throws(() => check(first), /exact validated tooling merge/)
})

test('reconciliation cannot hide unrelated edits, stale metadata, extra commits or a changed PR tree', async t => {
  for (const [options, reason] of [
    [{file: 'content/en/guide.md'}, /reconciliation paths/],
    [{executable: true}, /file modes/],
    [{file: null}, /reconciliation paths/],
    [{wrongBase: true}, /reconciliation identity/],
    [{extra: true}, /tooling merge/],
    [{wrongTree: true}, /Merge tree differs/],
  ]) {
    const history = reconciledFixture(t, options)
    await assert.rejects(mergeOnlyReader(history).read(), reason)
    assert.throws(() => history.check(history.first), reason)
  }
})

test('standalone Guides require tooling already reachable from the authenticated baseline', t => {
  const {cwd, first, commit, git} = fixture(t)
  const baseline = first.receipt.result_sha
  const final = commit('guides only', baseline)
  git('update-ref', 'refs/remotes/origin/dev', final)
  const entry = {run: first.run, stages: {merged: false}, receipt: {...first.receipt, dev_baseline_sha: baseline,
    en_commit_sha: final, zh_commit_sha: null, result_sha: final}}
  const observed = verifyPublication(cwd, entry)
  assert.equal(observed.base, baseline)
  assert.equal(observed.final, final)
  assert.throws(() => verifyPublication(cwd, {...entry, receipt: {...entry.receipt, master_sha: commit('other')}}))
})

test('Actions accepts only trusted upstream completions and bounded manual source IDs', t => {
  const {request} = require('./release-sync-actions')
  const {first: {run}} = fixture(t)
  const env = {GITHUB_REPOSITORY: repo, GITHUB_REF: 'refs/heads/master', GITHUB_REF_PROTECTED: 'true',
    GITHUB_WORKFLOW_REF: repo + '/.github/workflows/sync-dev-to-release.yml@refs/heads/master',
    GITHUB_EVENT_NAME: 'workflow_run'}
  const event = {action: 'completed', workflow_run: run}
  assert.deepEqual(request(env, event), [run.id])
  const webhook = {...event, workflow: {id: run.workflow_id, path: run.path}, workflow_run: {...run, path: undefined}}
  assert.deepEqual(request(env, webhook), [run.id])
  assert.throws(() => request(env, {...webhook, workflow: {...webhook.workflow, id: 1}}))
  assert.throws(() => request(env, {...event, workflow: {...webhook.workflow, path: 'other'}}))
  for (const override of [{head_repository: {full_name: 'fork/zdoc'}}, {run_attempt: 2}, {workflow_id: 1},
    {head_branch: 'dev'}, {path: 'other'}, {conclusion: 'failure'}]) {
    assert.throws(() => request(env, {...event, workflow_run: {...run, ...override}}))
  }
  for (const override of [{GITHUB_REF_PROTECTED: 'false'}, {GITHUB_REF: 'refs/heads/dev'}, {RELEASE_SYNC_MODE: 'write'}]) {
    assert.throws(() => request({...env, ...override}, event))
  }
  const manual = run_ids => request({...env, GITHUB_EVENT_NAME: 'workflow_dispatch'}, {inputs: {run_ids}})
  assert.deepEqual(manual('42,20,42'), [42, 20])
  for (const value of [run.head_sha, '0', '1,', '42;echo', '1,'.repeat(10) + '2', '9999999999999999']) {
    assert.throws(() => manual(value))
  }
})

test('Actions plans only the supplied range before bootstrap and enforces the release baseline afterwards', async t => {
  const {report} = require('./release-sync-actions')
  const {cwd, git, base, first, second, check, dev} = fixture(t)
  const inspect = async (root, id) => check(id === 11 ? first : second)
  const before = git('show-ref')
  const provisional = await report(cwd, [12, 11], inspect)
  assert.equal(provisional.scope, 'supplied-runs-only')
  assert.equal(provisional.baseline, base)
  assert.equal(provisional.target, dev)
  assert.equal((await report(cwd, [11], async () => ({noWrite: true}))).target, null)
  assert.equal(git('show-ref'), before)
  git('update-ref', 'refs/remotes/origin/release', base)
  await assert.rejects(report(cwd, [12], inspect), /gap/)
  const verify = target => {
    assert.equal(target, base)
    return 19
  }
  const blocked = () => { throw new Error('Missing release proof') }
  const result = await report(cwd, [11], inspect, verify)
  assert.equal(result.target, first.receipt.result_sha)
  assert.equal(result.previousRun, 19)
  await assert.rejects(report(cwd, [11], inspect, blocked), /Missing release proof/)
  const noWrite = async () => ({noWrite: true})
  assert.equal((await report(cwd, [11], noWrite, verify)).action, 'already-covered')
  await assert.rejects(report(cwd, [11], noWrite, blocked), /Missing release proof/)
  assert.equal(git('rev-parse', 'refs/remotes/origin/release'), base)
  await assert.rejects(report(cwd, [11], async () => {
    git('update-ref', 'refs/remotes/origin/release', dev)
    return check(first)
  }), /refs moved/)
})

const {intent, proposal, advance, auditRules, transport, verifyRelease} = require('./release-sync-push')
const rules = ['required_status_checks', 'deletion', 'non_fast_forward'].map((type, index) => ({
  type, ruleset_source_type: 'Repository', ruleset_source: repo, ruleset_id: index === 0 ? 71 : 72,
}))
const statusFields = {context: 'zdoc/release-ready', state: 'success'}
const bot = {login: 'github-actions[bot]'}
const runUrl = 'https://github.com/' + repo + '/actions/runs/'
const syncFile = '.github/workflows/sync-dev-to-release.yml'
const live = {id: 474605024, path: syncFile, state: 'active'}

function releaseRule(id) {
  return {id, target: 'branch', enforcement: 'active', updated_at: '2026-01-01T00:00:00Z',
    rules: id === 71 ? [{type: 'required_status_checks', parameters: {
      required_status_checks: [{context: statusFields.context, integration_id: 15368}],
      do_not_enforce_on_create: false,
    }}] : [{type: 'deletion'}, {type: 'non_fast_forward'}],
    conditions: {ref_name: {include: ['refs/heads/release'], exclude: []}}}
}

function previousWrite(target, head) {
  return {
    'git/ref/heads/release': {object: {sha: target}},
    ['commits/' + target + '/statuses?per_page=100']: [{...statusFields, creator: bot, target_url: runUrl + '19'}],
    ['compare/' + head + '...master?per_page=1']: {merge_base_commit: {sha: head}},
    'actions/runs/19/attempts/1': {id: 19, workflow_id: live.id, path: syncFile, run_attempt: 1, head_branch: 'master',
      repository: {full_name: repo}, head_repository: {full_name: repo}, head_sha: head,
      event: 'workflow_dispatch', status: 'completed', conclusion: 'success'},
    'actions/runs/19/attempts/1/jobs?per_page=100': {total_count: 1, jobs: [
      {id: 20, run_id: 19, head_sha: head, name: 'advance ' + target, conclusion: 'success',
        steps: [{name: 'Verify live controls and advance release once', conclusion: 'success'}]},
    ]},
  }
}

function writeFixture(t, operation = 'write') {
  const {cwd, git, base, first, second, dev, check} = fixture(t)
  const head = second.receipt.master_sha
  git('update-ref', 'HEAD', head)
  const record = {...plan(cwd, base, [check(first)]), observer: '22', runIds: [11], head, scope: 'release'}
  if (operation === 'initialize') Object.assign(record, plan(cwd, base, [check(first), check(second)]),
    {runIds: [11, 12], scope: 'supplied-runs-only'})
  const event = operation === 'write' ? {workflow_run: {id: 11}} :
    {inputs: {operation, run_ids: '11,12'}}
  const env = {GITHUB_REPOSITORY: repo, GITHUB_REF: 'refs/heads/master', GITHUB_REF_PROTECTED: 'true',
    GITHUB_WORKFLOW_REF: repo + '/.github/workflows/sync-dev-to-release.yml@refs/heads/master',
    GITHUB_EVENT_NAME: operation === 'write' ? 'workflow_run' : 'workflow_dispatch',
    GITHUB_SHA: head, GITHUB_RUN_ATTEMPT: '1', GITHUB_RUN_ID: '22', RELEASE_SYNC_MODE: operation,
    RELEASE_SYNC_INITIAL_SHA: dev, RELEASE_CHECK_RULESET: '71@1767225600000', RELEASE_GUARD_RULESET: '72@1767225600000'}
  const input = proposal(record, intent(env, event))
  const destination = fs.mkdtempSync(path.join(os.tmpdir(), 'release-bare-'))
  t.after(() => fs.rmSync(destination, {recursive: true, force: true}))
  git('init', '--bare', '-q', destination)
  git('remote', 'add', 'origin', destination)
  git('-c', 'protocol.allow=never', '-c', 'protocol.file.allow=always', 'push', '-q', 'origin',
    head + ':refs/heads/master', dev + ':refs/heads/dev', ...(operation === 'write' ? [base + ':refs/heads/release'] : []))
  const pushes = []
  const marks = []
  const history = previousWrite(base, head)
  const remote = transport((...args) => {
    if (args.includes('push')) pushes.push(args)
    return git('-c', 'protocol.allow=never', '-c', 'protocol.file.allow=always', ...args)
  }, (endpoint, fields) => {
    if (fields) {
      assert.equal(endpoint, 'statuses/' + input.target)
      marks.push(fields)
      return {...fields, creator: bot, id: 23}
    }
    if (endpoint === 'rules/branches/release') return rules
    if (endpoint.startsWith('rulesets/')) return releaseRule(Number(endpoint.split('/')[1]))
    if (endpoint === 'actions/workflows/' + live.id) return live
    if (Object.hasOwn(history, endpoint)) return history[endpoint]
    throw new Error('unexpected endpoint: ' + endpoint)
  })
  const audit = {}
  const invoke = () => advance(cwd, env, event, input, remote, audit)
  const concurrentPush = target => git('-c', 'protocol.allow=never', '-c', 'protocol.file.allow=always',
    'push', '-q', 'origin', target + ':refs/heads/release')
  return {invoke, pushes, marks, history, env, event, input, record, remote, audit, dev, head, base, concurrentPush}
}

test('a protected writer advances only release to the verified endpoint, even when dev is ahead', t => {
  const {invoke, pushes, marks, input, remote, audit, dev, head} = writeFixture(t)
  assert.notEqual(input.target, dev)
  invoke()
  assert.equal(audit.state, 'advanced')
  assert.equal(audit.previousRun, 19)
  assert.deepEqual(marks, [{...statusFields, target_url: runUrl + '22', description: 'Verified dev publication interval'}])
  assert.deepEqual(remote.refs(), {release: input.target, dev, master: head})
  assert.throws(invoke, /Release moved/)
  assert.deepEqual(pushes, [['-c', 'core.abbrev=40', 'push', '--porcelain', 'origin', input.target + ':refs/heads/release']])
})

test('initialization requires an explicit dispatch, approved dev tip and absent release', t => {
  const {invoke, pushes, env, event, remote, audit, dev} = writeFixture(t, 'initialize')
  assert.equal(intent({...env, GITHUB_EVENT_NAME: 'workflow_run'}, {}), 'observe')
  assert.equal(intent(env, {inputs: {run_ids: '11'}}), 'observe')
  assert.throws(() => intent({...env, RELEASE_SYNC_MODE: 'write'}, event))
  env.RELEASE_SYNC_INITIAL_SHA = 'a'.repeat(40)
  assert.throws(invoke, /approval mismatch/)
  assert.equal(remote.refs().release, null)
  env.RELEASE_SYNC_INITIAL_SHA = dev
  invoke()
  assert.equal(audit.state, 'initialized')
  assert.equal(remote.refs().release, dev)
  assert.throws(invoke, /Release exists/)
  assert.equal(pushes.length, 1)
})

test('manual verification never writes by default and absent baselines never authorize a routine push', t => {
  const {env, record} = writeFixture(t)
  assert.equal(intent({...env, GITHUB_EVENT_NAME: 'workflow_dispatch'}, {inputs: {run_ids: '11'}}), 'observe')
  assert.equal(proposal(record, 'observe'), null)
  assert.equal(proposal({...record, action: 'already-covered'}, 'write'), null)
  assert.throws(() => proposal({...record, scope: 'supplied-runs-only'}, 'write'))
  assert.throws(() => proposal({...record, scope: 'supplied-runs-only'}, 'initialize'))
  assert.throws(() => proposal({...record, action: 'blocked'}, 'write'))
})

function rejectMutations(invoke, cases) {
  for (const [obj, key, value] of cases) {
    const previous = obj[key]
    obj[key] = value
    try {
      assert.throws(invoke, key)
    } finally {
      obj[key] = previous
    }
  }
}

test('reject altered evidence, disabled mode, unprotected branch and stale refs before push', t => {
  const {invoke, remote, input, env, pushes, head, base, dev} = writeFixture(t)
  rejectMutations(invoke, [
    [env, 'GITHUB_RUN_ATTEMPT', '2'], [env, 'GITHUB_REF_PROTECTED', 'false'], [env, 'GITHUB_RUN_ID', '23'],
    [env, 'GITHUB_SHA', dev], [env, 'RELEASE_GUARD_RULESET', '72@1767225600001'], [input, 'target', dev],
    [input, 'runIds', [12]], [input.steps[0], 'base', dev], [input.steps[0], 'final', base],
    [env, 'RELEASE_SYNC_MODE', 'off'], [remote, 'get', () => rules.slice(1)],
    [remote, 'refs', () => ({release: null, master: head, dev})],
    [remote, 'refs', () => ({release: base, master: head, dev: input.target})],
  ])
  assert.equal(pushes.length, 0)
})

test('a lost push response or wrong read-back stops with unknown state and no retries', t => {
  for (const uncertain of [true, false]) {
    const {invoke, remote, audit, pushes, input, base} = writeFixture(t)
    const push = remote.push
    const refs = remote.refs
    remote.push = spec => {
      const receipt = push(spec)
      if (uncertain) throw new Error('timeout after push')
      remote.refs = () => ({...refs(), release: base})
      return receipt
    }
    assert.throws(invoke, /REMOTE_STATE_UNKNOWN/)
    assert.equal(audit.state, 'REMOTE_STATE_UNKNOWN')
    assert.equal(refs().release, input.target)
    assert.equal(pushes.length, 1)
  }
})

test('a racing push cannot claim credit for a pre-existing ref or an unexpected old SHA', t => {
  for (const operation of ['initialize', 'write', 'partial']) {
    const {invoke, input, remote, audit, pushes, concurrentPush} = writeFixture(t,
      operation === 'initialize' ? 'initialize' : 'write')
    const push = remote.push
    remote.push = spec => {
      concurrentPush(operation === 'partial' ? input.target + '~1' : input.target)
      return push(spec)
    }
    assert.throws(invoke, /REMOTE_STATE_UNKNOWN/)
    assert.equal(audit.state, 'REMOTE_STATE_UNKNOWN')
    assert.equal(audit.after.release, input.target)
    assert.equal(pushes.length, 1)
  }
})

test('require an audited release check from GitHub Actions with no bypass, including creation', () => {
  const data = {'rules/branches/release': rules}
  for (const id of [71, 72]) data['rulesets/' + id] = {...releaseRule(id), bypass_actors: []}
  const get = key => data[key]
  assert.deepEqual(auditRules(get, true), {check: '71@1767225600000', guard: '72@1767225600000'})
  for (const id of [71, 72]) {
    const rule = data['rulesets/' + id]
    for (const actors of [[{actor_type: 'Integration'}], undefined]) {
      rule.bypass_actors = actors
      assert.throws(() => auditRules(get, true))
    }
    rule.bypass_actors = []
  }
  const params = data['rulesets/71'].rules[0].parameters
  const check = params.required_status_checks[0]
  rejectMutations(() => auditRules(get, true), [
    [params, 'do_not_enforce_on_create', true], [params, 'strict_required_status_checks_policy', true],
    [check, 'context', 'some-other-check'],
    [check, 'integration_id', null], [check, 'integration_id', 5],
    ...['creation', 'update', 'pull_request', 'required_linear_history'].map(type =>
      [data, 'rules/branches/release', [...rules, {type}]]),
  ])
})

test('a status alone never authenticates a manual release push or a failed writer', t => {
  const {invoke, pushes, marks, history, base, dev, remote} = writeFixture(t)
  const statuses = 'commits/' + base + '/statuses?per_page=100'
  const status = history[statuses][0]
  const run = history['actions/runs/19/attempts/1']
  const compare = history['compare/' + run.head_sha + '...master?per_page=1']
  const job = history['actions/runs/19/attempts/1/jobs?per_page=100'].jobs[0]
  assert.equal(verifyRelease(base, remote.get), 19)
  assert.throws(() => verifyRelease(dev, remote.get), /SHA changed/)
  rejectMutations(invoke, [
    [history, statuses, []], [history, statuses, [{...status, state: 'failure'}, status]],
    [status, 'creator', {login: 'another-user'}], [status, 'target_url', runUrl + '19?fake'],
    [run, 'head_branch', 'dev'], [run, 'workflow_id', 42], [run, 'conclusion', 'failure'],
    [compare, 'merge_base_commit', {sha: dev}], [job, 'head_sha', dev], [job.steps[0], 'conclusion', 'skipped'],
    [job, 'name', 'advance ' + dev], [job, 'conclusion', 'skipped'], [job, 'run_id', 22],
  ])
  assert.equal(marks.length, 0)
  assert.equal(pushes.length, 0)
})

test('a disabled workflow, status error or ref change stops the writer before push', t => {
  for (const failure of ['disabled', 'late disable', 'bad status', 'denied', 'moved']) {
    const {invoke, remote, pushes, marks, dev} = writeFixture(t)
    const {get, refs} = remote
    remote.get = endpoint => {
      if (endpoint === 'actions/workflows/' + live.id &&
        (failure === 'disabled' || (failure === 'late disable' && marks.length))) {
        return {...live, state: 'disabled_manually'}
      }
      return get(endpoint)
    }
    if (failure === 'bad status') remote.markReady = () => ({...statusFields, creator: bot, target_url: runUrl + '99'})
    if (failure === 'denied') remote.markReady = () => { throw new Error('403') }
    if (failure === 'moved') remote.refs = () => marks.length ? {...refs(), release: dev} : refs()
    assert.throws(invoke, failure)
    assert.equal(pushes.length, 0)
    assert.equal(marks.length, ['late disable', 'moved'].includes(failure) ? 1 : 0)
  }
})
