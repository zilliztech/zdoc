'use strict'

// Shared upstream delivery helpers (US-01 / unified self-production plan PR-1).
//
// Deterministic refresh and discovery branches are reused across runs. When
// their PR was closed without merging, the remote branch is stale and the next
// push would fail as a non-fast-forward forever. The shared rearm semantics
// are: before pushing, if the deterministic remote branch has no open PR it is
// deleted and recreated fresh; if an open PR exists it is never deleted (the
// single-flight gate normally blocks that run first).
//
// The helper also carries the pure Draft-PR/label/validation-dispatch argument
// builders so the workflows share one definition instead of hand-spelling the
// gh flags. It has no third-party dependencies so every workflow can run it
// before or after dependency installation.

const {spawnSync} = require('node:child_process')

const REARM_MODE_DELETE_STALE_WHEN_NO_OPEN_PR = 'delete-stale-when-no-open-pr'
const REARM_MODES = Object.freeze([REARM_MODE_DELETE_STALE_WHEN_NO_OPEN_PR])
const DEFAULT_REARM_MODE = REARM_MODE_DELETE_STALE_WHEN_NO_OPEN_PR

const USAGE = [
  'Usage: delivery.js rearm --repository OWNER/NAME --branch BRANCH',
  '       [--mode delete-stale-when-no-open-pr] [--token-env GITHUB_TOKEN]',
].join('\n')

const FLAG_NAMES = ['--repository', '--branch', '--mode', '--token-env']

function fail(message) {
  throw new Error(message)
}

function parseArgs(argv) {
  if (argv[0] !== 'rearm') fail(USAGE)
  const values = {}
  for (let index = 1; index < argv.length;) {
    const flag = argv[index]
    if (!FLAG_NAMES.includes(flag) || argv[index + 1] === undefined) fail(USAGE)
    values[flag.slice(2)] = argv[index + 1]
    index += 2
  }
  if (!values.repository || !values.branch) fail(USAGE)
  return values
}

function validateRepository(repository) {
  if (typeof repository !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    fail(`UPSTREAM_DELIVERY_REPOSITORY_INVALID: ${repository}`)
  }
  return repository
}

function validateBranch(branch) {
  if (typeof branch !== 'string' || branch.length === 0 || branch.length > 255 ||
      !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(branch) || branch.includes('..') ||
      branch.includes('//') || branch.endsWith('/')) {
    fail(`UPSTREAM_DELIVERY_BRANCH_INVALID: ${branch}`)
  }
  return branch
}

function validateMode(mode) {
  if (!REARM_MODES.includes(mode)) fail(`UPSTREAM_DELIVERY_REARM_MODE_UNKNOWN: ${mode}`)
  return mode
}

function pushUrlFor({repository, token}) {
  validateRepository(repository)
  if (typeof token !== 'string' || token.length === 0) {
    fail('UPSTREAM_DELIVERY_TOKEN_MISSING: a delivery token is required to push with the built-in token')
  }
  return `https://x-access-token:${token}@github.com/${repository}.git`
}

// Pure rearm decision. An open PR always wins over the remote-branch check:
// the branch is never deleted while a PR points at it.
function decideRearm({branch, openPrCount, remoteBranchExists, mode = DEFAULT_REARM_MODE}) {
  validateBranch(branch)
  validateMode(mode)
  if (!Number.isInteger(openPrCount) || openPrCount < 0) {
    fail(`UPSTREAM_DELIVERY_OPEN_PR_COUNT_INVALID: ${openPrCount}`)
  }
  if (typeof remoteBranchExists !== 'boolean') {
    fail(`UPSTREAM_DELIVERY_REMOTE_EXISTS_INVALID: ${remoteBranchExists}`)
  }
  if (openPrCount > 0) return {branch, mode, deleteRemoteBranch: false, reason: 'open-pull-request'}
  if (!remoteBranchExists) return {branch, mode, deleteRemoteBranch: false, reason: 'no-remote-branch'}
  return {branch, mode, deleteRemoteBranch: true, reason: 'stale-without-open-pr'}
}

function commandFailure(label, result) {
  const detail = result?.error
    ? String(result.error.message || result.error)
    : String(result?.stderr || '').trim()
  const suffix = detail ? detail.slice(0, 500) : `exited ${result?.status ?? 'unknown'}`
  return new Error(`${label}: ${suffix}`)
}

function openPullCount({spawn = spawnSync, repository, branch}) {
  validateRepository(repository)
  validateBranch(branch)
  const result = spawn('gh', [
    'pr', 'list',
    '--repo', repository,
    '--head', branch,
    '--state', 'open',
    '--json', 'number',
    '--jq', 'length',
  ], {encoding: 'utf8'})
  if (result?.error || result?.status !== 0) {
    fail(`UPSTREAM_DELIVERY_PR_QUERY_FAILED: ${branch}: ${result?.error ? String(result.error.message || result.error) : String(result?.stderr || '').trim().slice(0, 500) || `exited ${result?.status}`}`)
  }
  const output = String(result.stdout || '').trim()
  if (!/^\d+$/.test(output)) fail(`UPSTREAM_DELIVERY_PR_QUERY_UNEXPECTED: ${branch} returned ${JSON.stringify(output)}`)
  return Number(output)
}

function remoteBranchExists({spawn = spawnSync, pushUrl, branch}) {
  validateBranch(branch)
  const result = spawn('git', ['ls-remote', '--exit-code', '--heads', pushUrl, branch], {encoding: 'utf8'})
  if (result?.status === 0) return true
  // `git ls-remote --exit-code` exits 2 when no matching ref exists.
  if (!result?.error && result?.status === 2) return false
  throw commandFailure(`UPSTREAM_DELIVERY_REMOTE_QUERY_FAILED: ${branch}`, result)
}

function deleteRemoteBranch({spawn = spawnSync, pushUrl, branch}) {
  validateBranch(branch)
  const result = spawn('git', ['push', '--delete', pushUrl, branch], {encoding: 'utf8'})
  if (result?.error || result?.status !== 0) {
    throw commandFailure(`UPSTREAM_DELIVERY_STALE_BRANCH_DELETE_FAILED: ${branch}`, result)
  }
}

function rearmBranch({
  repository,
  branch,
  mode = DEFAULT_REARM_MODE,
  token,
  pushUrl,
  spawn = spawnSync,
  log = line => console.log(line),
}) {
  validateRepository(repository)
  validateBranch(branch)
  validateMode(mode)
  const url = pushUrl ?? pushUrlFor({repository, token})
  const openPrCount = openPullCount({spawn, repository, branch})
  const remoteExists = openPrCount === 0 ? remoteBranchExists({spawn, pushUrl: url, branch}) : false
  const decision = decideRearm({branch, openPrCount, remoteBranchExists: remoteExists, mode})
  if (decision.deleteRemoteBranch) {
    log(`::notice::Deleting the stale branch ${branch} (its pull request is closed) before pushing the new candidate.`)
    deleteRemoteBranch({spawn, pushUrl: url, branch})
    return {...decision, deleted: true}
  }
  if (decision.reason === 'open-pull-request') {
    log(`::notice::An open pull request exists for ${branch}; leaving the remote branch untouched.`)
  }
  return {...decision, deleted: false}
}

function normalizeDraft(value) {
  if (value === true || value === 'true') return true
  if (value === false || value === 'false') return false
  fail(`UPSTREAM_DELIVERY_DRAFT_INVALID: ${value}`)
}

function validateNonEmpty(value, label) {
  if (typeof value !== 'string' || value.length === 0) fail(`UPSTREAM_DELIVERY_${label}_INVALID`)
  return value
}

// Draft PR, label, and validation-dispatch argument builders. They are pure
// so workflows and tests can share the exact gh argv without a shell.
function pullRequestCreateArgs({repository, base, head, title, bodyFile, labels, draft = false}) {
  const argv = ['pr', 'create']
  if (repository !== undefined) argv.push('--repo', validateRepository(repository))
  argv.push('--base', validateNonEmpty(base, 'BASE'), '--head', validateNonEmpty(head, 'HEAD'), '--title', validateNonEmpty(title, 'TITLE'))
  if (bodyFile !== undefined) argv.push('--body-file', validateNonEmpty(bodyFile, 'BODY_FILE'))
  if (labels !== undefined) {
    const list = Array.isArray(labels) ? labels : [labels]
    for (const label of list) argv.push('--label', validateNonEmpty(label, 'LABEL'))
  }
  if (normalizeDraft(draft)) argv.push('--draft')
  return argv
}

function labelCreateArgs({repository, label, color, description}) {
  const argv = ['label', 'create', validateNonEmpty(label, 'LABEL')]
  if (color !== undefined) argv.push('--color', validateNonEmpty(color, 'COLOR'))
  if (description !== undefined) argv.push('--description', validateNonEmpty(description, 'DESCRIPTION'))
  if (repository !== undefined) argv.push('--repo', validateRepository(repository))
  return argv
}

function localizedDocsValidateDispatchArgs({repository, branch, prNumber, headSha, baseSha}) {
  validateBranch(branch)
  if (!Number.isInteger(Number(prNumber)) || Number(prNumber) <= 0) fail(`UPSTREAM_DELIVERY_PR_NUMBER_INVALID: ${prNumber}`)
  for (const [label, value] of [['HEAD_SHA', headSha], ['BASE_SHA', baseSha]]) {
    if (typeof value !== 'string' || !/^[0-9a-f]{40}$/.test(value)) fail(`UPSTREAM_DELIVERY_${label}_INVALID: ${value}`)
  }
  const argv = ['workflow', 'run', 'localized-docs-validate.yml']
  if (repository !== undefined) argv.push('--repo', validateRepository(repository))
  argv.push(
    '--ref', branch,
    '-f', `pr_number=${prNumber}`,
    '-f', `source_sha=${headSha}`,
    '-f', `base_sha=${baseSha}`,
  )
  return argv
}

function main(argv = process.argv.slice(2), env = process.env) {
  const args = parseArgs(argv)
  const repository = args.repository
  const tokenEnv = args['token-env'] || 'GITHUB_TOKEN'
  const outcome = rearmBranch({
    repository,
    branch: args.branch,
    mode: args.mode || DEFAULT_REARM_MODE,
    token: env[tokenEnv],
  })
  return outcome
}

if (require.main === module) {
  try {
    main()
  } catch (error) {
    console.error(String(error?.message || error))
    process.exitCode = 1
  }
}

module.exports = {
  DEFAULT_REARM_MODE,
  REARM_MODES,
  REARM_MODE_DELETE_STALE_WHEN_NO_OPEN_PR,
  USAGE,
  decideRearm,
  deleteRemoteBranch,
  labelCreateArgs,
  localizedDocsValidateDispatchArgs,
  main,
  normalizeDraft,
  openPullCount,
  parseArgs,
  pullRequestCreateArgs,
  pushUrlFor,
  rearmBranch,
  remoteBranchExists,
  validateBranch,
  validateMode,
  validateRepository,
}
