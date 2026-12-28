'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { publicationTiming } = require('./guides-publication-timing')

const identity = { masterSha: 'a'.repeat(40), runId: '987' }
const at = seconds => new Date(seconds * 1000).toISOString()
const merges = [{ pr: 1, mergedMs: 0 }, { pr: 2, mergedMs: 30000 }]
const lines = [
  [20, "Current runner version: '2'"],
  [25, '  TOOLING_SHA: ' + identity.masterSha],
  [40, '  VALIDATION_WORKFLOW: site-validation.yml'],
  [55, '[guides-prebuild] completed'],
  [100, '  VALIDATION_RUN_ID: 123'],
  ...[[105, 'fetch_baseline'], [110, 'validation.preflight'], [160, 'composition'],
    [605, 'validation.en.build'], [610, 'validation.en.links'], [615, 'verify_baseline'], [620, 'push']]
    .map(([time, stage]) => [time, '[guides-timing] ' + JSON.stringify({ attempt: 1, stage, outcome: 'completed', elapsedMs: 500 })]),
  [622, 'Artifact guides-git-publication-987-1.zip successfully finalized. Artifact ID 1234'],
]
const log = '\ufeff' + lines.map(([time, text]) => at(time) + ' ' + text).join('\r\n')

test('one push measures queue and setup separately for each merge, including a late arrival', () => {
  const { rows, pushMs, validationRunId } = publicationTiming(log, identity, merges)
  assert.equal(validationRunId, '123')
  assert.equal(pushMs, 500)
  assert.deepEqual(rows[0].durationsMs, {
    queue: 20000, syncSetup: 20000, syncValidation: 60000, syncMergeAndPlan: 10000,
    generation: 50000, finalValidation: 450000, delivery: 10000,
  })
  assert.equal(rows[1].durationsMs.queue, 0)
  assert.equal(rows[1].durationsMs.syncSetup, 10000)
  assert.deepEqual(rows.map(row => row.withinTenMinutes), [false, true])
  for (const row of rows) assert.equal(Object.values(row.durationsMs).reduce((a, b) => a + b), row.totalMs)
})

test('do not score incomplete, mismatched, failed or ambiguous logs', () => {
  for (const invalid of [
    log.replace('987-1.zip', '999-1.zip'), log.replace(identity.masterSha, 'b'.repeat(40)),
    log.replace('validation.preflight', 'other'), log.replace('validation.en.links', 'other'),
    log.replace('composition', 'push'), log.replace(at(160), at(630)),
    log.replace('"completed"', '"failed"'), log.replace('"attempt":1', '"attempt":2'),
    log.replace('[guides-timing]', '[guides-prebuild]'), log + '\n' + log,
  ]) assert.throws(() => publicationTiming(invalid, identity, merges))
  assert.throws(() => publicationTiming(log, identity, [{ mergedMs: 200000 }]))
})

test('report selects the published tip or explicit first-parent PRs since the previous watermark', t => {
  const fs = require('node:fs')
  const path = require('node:path')
  const { execFileSync } = require('node:child_process')
  const { report } = require('./guides-publication-timing')
  const { PUBLISH_STATE_PATH } = require('./master-tooling-sync-guides-state')
  const cwd = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'guides-timing-'))
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const git = (...args) => execFileSync('git', args, {
    cwd, encoding: 'utf8', env: { ...process.env, GIT_COMMITTER_DATE: at(10), GIT_AUTHOR_DATE: at(10) },
  }).trim()
  git('init', '-q')
  function commit(subject, state) {
    if (state) {
      fs.mkdirSync(path.join(cwd, 'generated'), { recursive: true })
      fs.writeFileSync(path.join(cwd, PUBLISH_STATE_PATH), JSON.stringify(state))
      git('add', PUBLISH_STATE_PATH)
    }
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgSign=false',
      'commit', '-q', '--allow-empty', '-m', subject)
    return git('rev-parse', 'HEAD')
  }
  const previous = commit('Merge pull request #10 from test/previous')
  const first = commit('Merge pull request #11 from test/first')
  const master = commit('Second change (#12)')
  const base = commit('sync', { last_published_master_sha: previous })
  const result = commit('publish\n\nmasterSha: ' + master + '\ndevBaselineSha: ' + base + '\nGITHUB_RUN_ID: 987',
    { last_published_master_sha: master, dev_baseline_sha: base })
  const input = log.replace(identity.masterSha, master)
  assert.deepEqual(report(input, result, [], cwd).rows.map(row => row.pr), [12])
  assert.deepEqual(report(input, result, [first.slice(0, 9), master], cwd).rows.map(row => row.pr), [11, 12])
  assert.throws(() => report(input, result, [previous], cwd), /outside the published master range/)
  assert.throws(() => report(input, result, ['--all'], cwd), /Expected a Git commit SHA/)
})
