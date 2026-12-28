'use strict'

// Offline diagnostic for a completed automatic sync. Never used as publication evidence.
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const { PUBLISH_STATE_PATH, requireSha40 } = require('./master-tooling-sync-guides-state')

function publicationTiming(log, identity, merges) {
  const events = new Map()
  let start, dispatch, returned, validationRunId, selected, artifact
  for (const line of log.replace(/^\uFEFF/u, '').split(/\r?\n/u)) {
    const match = /^(\S+Z) (.*)$/u.exec(line)
    if (!match) continue
    const time = Date.parse(match[1])
    const message = match[2]
    if (message.startsWith('Current runner version:')) {
      if (start !== undefined) throw Error('Expected one sync job')
      start = time
    }
    const tooling = /^  TOOLING_SHA: ([a-f0-9]{40})$/u.exec(message)
    if (tooling) selected = tooling[1]
    if (message === '  VALIDATION_WORKFLOW: site-validation.yml') dispatch = time
    const run = /^  VALIDATION_RUN_ID: (\d+)$/u.exec(message)
    if (run) {
      if (validationRunId && validationRunId !== run[1]) throw Error('Ambiguous site validation')
      validationRunId = run[1]
      returned ??= time
    }
    if (message.startsWith('[guides-timing] ')) {
      const event = JSON.parse(message.slice('[guides-timing] '.length))
      if (event.attempt !== 1 || event.outcome !== 'completed' || events.has(event.stage) ||
          !Number.isSafeInteger(event.elapsedMs) || event.elapsedMs < 0) throw Error('Expected one completed publish attempt')
      events.set(event.stage, { time, elapsedMs: event.elapsedMs })
    }
    const receipt = /^Artifact guides-git-publication-(\d+)-\d+\.zip successfully finalized\./u.exec(message)
    if (receipt) {
      if (artifact || !events.has('push')) throw Error('Ambiguous publication artifact')
      artifact = receipt[1]
    }
  }
  if (selected !== identity.masterSha || artifact !== identity.runId) throw Error('Sync log does not match the publication')
  const end = stage => events.get(stage)?.time
  const checks = [...events.keys()].filter(stage => /^validation\.(en|zh-CN)\./u.test(stage))
  if (!checks.length) throw Error('Missing final site checks')
  for (const site of new Set(checks.map(stage => stage.split('.')[1]))) {
    if (!events.has('validation.' + site + '.build') || !events.has('validation.' + site + '.links')) {
      throw Error('Incomplete site checks for ' + site)
    }
  }
  const push = end('push')
  const times = [start, dispatch, returned, end('fetch_baseline'), end('validation.preflight'),
    end('composition'), end(checks.at(-1)), end('verify_baseline'), push]
  if (times.some((time, index) => !Number.isFinite(time) || (index > 0 && time < times[index - 1]))) {
    throw Error('Missing or out-of-order sync boundaries')
  }

  const rows = merges.map(({ mergedMs, ...merge }) => {
    if (!Number.isFinite(mergedMs) || mergedMs > dispatch) throw Error('Merge outside sync selection window')
    // A coalesced merge can land while this job is already running.
    const ready = Math.max(start, mergedMs)
    const totalMs = push - mergedMs
    return {
      ...merge, mergedAt: new Date(mergedMs).toISOString(), totalMs, withinTenMinutes: totalMs <= 600000,
      durationsMs: {
        queue: ready - mergedMs, syncSetup: dispatch - ready, syncValidation: returned - dispatch,
        syncMergeAndPlan: end('validation.preflight') - returned,
        generation: end('composition') - end('validation.preflight'),
        finalValidation: end(checks.at(-1)) - end('composition'), delivery: push - end(checks.at(-1)),
      },
    }
  })
  const stagesMs = Object.fromEntries([...events].map(([name, event]) => [name, event.elapsedMs]))
  return { ...identity, validationRunId, pushedAt: new Date(push).toISOString(), pushMs: stagesMs.push, stagesMs, rows }
}

function report(log, result, requested = [], cwd = process.cwd()) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  function resolve(sha) {
    if (!/^[a-f0-9]{7,40}$/u.test(sha)) throw Error('Expected a Git commit SHA')
    return git('rev-parse', '--verify', sha + '^{commit}')
  }
  const resultSha = resolve(result)
  const message = git('show', '-s', '--format=%B', resultSha)
  const runId = /^GITHUB_RUN_ID: (\d+)$/mu.exec(message)?.[1]
  const state = sha => JSON.parse(git('show', sha + ':' + PUBLISH_STATE_PATH))
  const publication = state(resultSha)
  const masterSha = requireSha40(publication.last_published_master_sha, 'masterSha')
  const baseline = requireSha40(publication.dev_baseline_sha, 'devBaselineSha')
  if (!runId || !message.split('\n').includes('masterSha: ' + masterSha) ||
      !message.split('\n').includes('devBaselineSha: ' + baseline)) throw Error('Expected a Guides publication commit')
  git('merge-base', '--is-ancestor', baseline, resultSha)
  const previous = requireSha40(state(baseline).last_published_master_sha, 'previousMasterSha')
  git('merge-base', '--is-ancestor', previous, masterSha)
  const batch = new Set(git('rev-list', '--first-parent', previous + '..' + masterSha).split('\n'))
  const merges = (requested.length ? requested : [masterSha]).map(resolve).map(mergeSha => {
    if (!batch.has(mergeSha)) throw Error('Merge outside the published master range')
    const [seconds, subject] = git('show', '-s', '--format=%ct%n%s', mergeSha).split('\n')
    const pr = /^Merge pull request #(\d+)\b/u.exec(subject)?.[1] || /\(#(\d+)\)$/u.exec(subject)?.[1]
    if (!pr) throw Error('No PR number on ' + mergeSha)
    return { pr: Number(pr), mergeSha, mergedMs: Number(seconds) * 1000 }
  })
  return publicationTiming(log, { resultSha, masterSha, runId }, merges)
}

if (require.main === module) {
  const [file, result, ...merges] = process.argv.slice(2)
  if (!result) throw Error('Usage: guides-publication-timing.js <sync-job.log> <dev-result-sha> [master-merge-sha ...]')
  console.log(JSON.stringify(report(fs.readFileSync(file, 'utf8'), result, merges), null, 2))
}

module.exports = { publicationTiming, report }
