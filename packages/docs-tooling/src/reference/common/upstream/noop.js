'use strict'

const fs = require('node:fs')
const {execFileSync} = require('node:child_process')
const {createHash} = require('node:crypto')
const {isDeepStrictEqual} = require('node:util')
const {githubJson} = require('./github')

const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim()
const reference = 'packages/docs-tooling/src/reference'

// The refresh has already made its local candidate commit. Fingerprint its
// parent so a watchdog on the unchanged reviewed inputs can reuse the result.
function receiptKey(lane, source, head, version, ref) {
  if (typeof head !== 'string' || !/^[a-f0-9]{40}$/.test(head)) return null
  const inputs = git('ls-tree', ref, '--', reference + '/' + lane, reference + '/common',
    'scripts/' + lane + '-upstream', '.github/workflows/' + lane + '-upstream-refresh.yml',
    'pnpm-lock.yaml', 'package.json', 'packages/docs-tooling/package.json')
  const digest = createHash('sha256').update(JSON.stringify([lane, source, head, version, inputs])).digest('hex')
  return 'verified-noop-' + digest
}

// Artifact names alone are untrusted. Require the expected successful
// master workflow and its exact attempt. Expiry/API failure costs a recheck.
async function findReceipt(fetchImpl, {apiBase, repository, token, workflow, key}) {
  if (!key) return null
  const base = apiBase + '/repos/' + repository + '/actions'
  const {artifacts} = await githubJson(fetchImpl, base + '/artifacts?name=' + key, token)
  for (const artifact of artifacts) {
    if (artifact.name !== key || artifact.expired !== false || !Number.isSafeInteger(artifact.workflow_run?.id)) continue
    const run = await githubJson(fetchImpl, base + '/runs/' + artifact.workflow_run.id, token)
    if (run.path === '.github/workflows/' + workflow && run.head_branch === 'master' &&
        run.head_repository?.full_name === repository && run.event === 'workflow_dispatch' &&
        run.conclusion === 'success' && run.run_attempt === 1) return run.id
  }
  return null
}

function restQuiet({diffDocument, applied, report, describeReport, translateReport, retireReport}, summary, previousPin, source, head, identicalSpec = false) {
  const delta = diffDocument?.delta
  const settled = summary.openCategoryCount === 0 ||
    (identicalSpec && summary.openCategoryCount === 1 && summary.standingDescriptionsOnly)
  return Boolean(summary.isLockOnly && settled && !retireReport &&
    report?.source === source && report.upstreamPin === head && report.summary?.rejectedLines === 0 &&
    diffDocument?.source === source && diffDocument.upstreamPin === head &&
    [describeReport?.degraded, translateReport?.degraded, applied.changedFiles, applied.appliedLog,
      applied.titleLog, applied.ledgerDrafts].every(list => Array.isArray(list) && list.length === 0) &&
    delta?.previousPin === previousPin && delta.new === 0 && Array.isArray(diffDocument.entries) &&
    delta.standing === diffDocument.entries.length && diffDocument.entries.every(entry => entry.freshness === 'standing'))
}

function releaseQuiet(lane, before, after, plan) {
  if (plan.status !== 'applied' || plan.tagsTruncated) return false
  if (lane === 'terraform') return isDeepStrictEqual(before, after)
  const counts = plan.gap?.summary
  if (!counts || !['newVisibleCommands', 'removedCommands', 'shapeChanges', 'driftedCommands'].every(k => counts[k] === 0)) return false
  const surface = ({source: {commit, release, ...source}, ...rest}) => ({...rest, source})
  return isDeepStrictEqual(surface(before), surface(after))
}

// Release provenance moves with the verified release. Repository, source
// paths, tag repository and every other policy field must remain unchanged.
function releaseMetadataOnly(lane, source, old, candidate, plan) {
  const row = lane === 'cli' ? old.sources[0] : old.source
  const next = lane === 'cli' ? candidate.sources[0] : candidate.source
  if (row.id !== source || row.pin.commit !== plan.from.commit || row.release.version !== plan.from.version ||
      next.pin.commit !== plan.to.commit || next.release.version !== plan.to.version || next.release.tag !== plan.to.tag) return false
  row.pin.commit = plan.to.commit
  row.lastVerifiedAt = next.lastVerifiedAt
  row.provenance = next.provenance
  row.release.version = plan.to.version
  row.release.tag = plan.to.tag
  if (lane === 'terraform') {
    row.trackedRef = plan.to.tag
    row.release.asset = plan.to.asset
  }
  return isDeepStrictEqual(old, candidate)
}

function classify(lane) {
  const dir = reference + '/' + lane + '/meta/upstream/' + lane + '-upstream'
  const lock = dir + '-lock.json'
  const skeleton = dir + '-skeleton.json'
  const previous = file => JSON.parse(git('show', 'HEAD^:' + file))
  const current = file => JSON.parse(git('show', 'HEAD:' + file))
  const files = git('diff', '--name-only', 'HEAD^', 'HEAD').split('\n')
  const source = process.env.SOURCE
  if (lane === 'rest') {
    if (!isDeepStrictEqual(files, [lock])) return null
    const old = previous(lock)
    const row = old.sources.find(item => item.id === source)
    const previousPin = row.pin.commit
    const head = process.env.UPSTREAM_COMMIT
    const next = current(lock).sources.find(item => item.id === source)
    row.pin = {...row.pin, commit: head}
    const identicalSpec = row.artifact.kind === 'spec-file' && /^[a-f0-9]{64}$/.test(row.pin.contentSha256) &&
      row.pin.contentSha256 === next.pin.contentSha256
    if (row.artifact.kind === 'spec-file') row.pin.contentSha256 = next.pin.contentSha256
    row.lastVerifiedAt = next.lastVerifiedAt
    if (!isDeepStrictEqual(old, current(lock))) return null
    const {loadRefreshBodyInputs, buildRefreshPrBody} = require('../../../../../../scripts/rest-upstream/build-refresh-pr-body')
    const {RUNNER_TEMP: root, STAGING: stagingDir, APPLIED: appliedDir} = process.env
    if (!fs.existsSync(root + '/' + stagingDir + '/assemble-reports.json')) return null
    const inputs = loadRefreshBodyInputs({root, stagingDir, appliedDir})
    const summary = {}
    buildRefreshPrBody({...inputs, source, upstreamCommit: head, summary})
    if (restQuiet(inputs, summary, previousPin, source, head, identicalSpec)) return receiptKey(lane, source, head, null, 'HEAD^')
  } else if (files.includes(lock) && files.every(file => file === lock || file === skeleton)) {
    // A fragment-moving refresh commits more than lock+skeleton, so it cannot
    // be classified as a verified no-op. Source-only bumps that leave the
    // command/page tree byte-identical still reach this branch.
    const plan = JSON.parse(fs.readFileSync('tmp/' + lane + '-upstream-refresh/refresh-plan.json', 'utf8'))
    if (releaseMetadataOnly(lane, source, previous(lock), current(lock), plan) &&
        releaseQuiet(lane, previous(skeleton), current(skeleton), plan)) {
      return receiptKey(lane, source, lane === 'cli' ? plan.to.tagCommit : plan.to.commit, plan.to.version, 'HEAD^')
    }
  }
  return null
}

if (require.main === module) {
  const key = classify(process.argv[2])
  if (key) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, 'receipt=' + key + '\n')
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, 'Verified no-op for ' + process.env.SOURCE + '. Reviewed pin retained. No PR opened.\n')
  }
}

module.exports = {receiptKey, findReceipt, restQuiet, releaseQuiet, releaseMetadataOnly, classify}
