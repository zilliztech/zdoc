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
    const merge = commit('merge', start, candidate)
    const en = twoSites ? commit('English', merge) : null
    const end = commit('Chinese', en || merge)
    const run = {id, run_attempt: 1, path: workflow, head_branch: 'master', head_sha: master,
      event: 'push', status: 'completed', conclusion: 'success',
      repository: {full_name: repo}, head_repository: {full_name: repo}}
    const validation = {...run, id: id + 100, head_sha: candidate, head_branch: branch,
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
