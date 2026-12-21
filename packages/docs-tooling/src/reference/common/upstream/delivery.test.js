'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {
  DEFAULT_REARM_MODE,
  REARM_MODE_DELETE_STALE_WHEN_NO_OPEN_PR,
  decideRearm,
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
} = require('./delivery')

function fakeSpawn(responses) {
  const calls = []
  const spawn = (command, argv, options) => {
    calls.push({command, argv, options})
    const key = `${command} ${argv.slice(0, 2).join(' ')}`
    const response = responses[key] ?? responses[`${command} ${argv[0]}`] ?? responses[command]
    if (typeof response === 'function') return response(command, argv)
    if (response !== undefined) return {status: 0, stdout: '', stderr: '', ...response}
    throw new Error(`unexpected spawn: ${key}`)
  }
  return {spawn, calls}
}

test('decideRearm deletes a stale remote branch only when no open PR exists', () => {
  assert.deepEqual(
    decideRearm({branch: 'lane/source-abcdef1', openPrCount: 0, remoteBranchExists: true}),
    {branch: 'lane/source-abcdef1', mode: DEFAULT_REARM_MODE, deleteRemoteBranch: true, reason: 'stale-without-open-pr'},
  )
  assert.equal(DEFAULT_REARM_MODE, REARM_MODE_DELETE_STALE_WHEN_NO_OPEN_PR)
  assert.deepEqual(
    decideRearm({branch: 'lane/source-abcdef1', openPrCount: 1, remoteBranchExists: true}),
    {branch: 'lane/source-abcdef1', mode: DEFAULT_REARM_MODE, deleteRemoteBranch: false, reason: 'open-pull-request'},
  )
  // The open-PR refusal wins even if a caller claimed the remote is absent.
  assert.equal(decideRearm({branch: 'lane/source-abcdef1', openPrCount: 2, remoteBranchExists: false}).deleteRemoteBranch, false)
  assert.deepEqual(
    decideRearm({branch: 'lane/source-abcdef1', openPrCount: 0, remoteBranchExists: false}),
    {branch: 'lane/source-abcdef1', mode: DEFAULT_REARM_MODE, deleteRemoteBranch: false, reason: 'no-remote-branch'},
  )
})

test('decideRearm and the validators fail closed on invalid inputs', () => {
  assert.throws(() => validateBranch('--force'), /UPSTREAM_DELIVERY_BRANCH_INVALID/)
  assert.throws(() => validateBranch('lane/../branch'), /UPSTREAM_DELIVERY_BRANCH_INVALID/)
  assert.throws(() => validateMode('force-push'), /UPSTREAM_DELIVERY_REARM_MODE_UNKNOWN/)
  assert.throws(() => decideRearm({branch: 'lane/source-abcdef1', openPrCount: -1, remoteBranchExists: true}), /OPEN_PR_COUNT_INVALID/)
  assert.throws(() => decideRearm({branch: 'lane/source-abcdef1', openPrCount: 0, remoteBranchExists: 'yes'}), /REMOTE_EXISTS_INVALID/)
  assert.throws(() => pushUrlFor({repository: 'owner/repo', token: ''}), /TOKEN_MISSING/)
})

test('rearmBranch deletes the deterministic branch when the remote has a stale copy and no open PR', () => {
  const {spawn, calls} = fakeSpawn({
    'gh pr': {stdout: '0\n'},
    'git ls-remote': {status: 0},
    'git push': {status: 0},
  })
  const notices = []
  const outcome = rearmBranch({
    repository: 'owner/repo',
    branch: 'lane/source-abcdef1',
    token: 'token-value',
    spawn,
    log: line => notices.push(line),
  })
  assert.equal(outcome.deleted, true)
  assert.equal(outcome.reason, 'stale-without-open-pr')
  assert.deepEqual(calls.map(call => [call.command, ...call.argv.slice(0, 2)]), [
    ['gh', 'pr', 'list'],
    ['git', 'ls-remote', '--exit-code'],
    ['git', 'push', '--delete'],
  ])
  assert.deepEqual(calls[0].argv, [
    'pr', 'list', '--repo', 'owner/repo', '--head', 'lane/source-abcdef1',
    '--state', 'open', '--json', 'number', '--jq', 'length',
  ])
  assert.equal(calls[1].argv[3], 'https://x-access-token:token-value@github.com/owner/repo.git')
  assert.deepEqual(calls[2].argv.slice(0, 4), ['push', '--delete', 'https://x-access-token:token-value@github.com/owner/repo.git', 'lane/source-abcdef1'])
  assert.ok(calls.every(call => !call.argv.includes('--force') && !call.argv.includes('-f')))
  assert.equal(notices.length, 1)
  assert.match(notices[0], /Deleting the stale branch lane\/source-abcdef1/)
})

test('rearmBranch never deletes a branch with an open pull request', () => {
  const {spawn, calls} = fakeSpawn({'gh pr': {stdout: '1\n'}})
  const notices = []
  const outcome = rearmBranch({
    repository: 'owner/repo',
    branch: 'lane/source-abcdef1',
    token: 'token-value',
    spawn,
    log: line => notices.push(line),
  })
  assert.equal(outcome.deleted, false)
  assert.equal(outcome.deleteRemoteBranch, false)
  assert.equal(outcome.reason, 'open-pull-request')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].command, 'gh')
  assert.match(notices[0], /An open pull request exists for lane\/source-abcdef1; leaving the remote branch untouched\./)
})

test('rearmBranch skips deletion when the remote branch does not exist', () => {
  const {spawn, calls} = fakeSpawn({
    'gh pr': {stdout: '0\n'},
    'git ls-remote': {status: 2, stderr: ''},
  })
  const outcome = rearmBranch({
    repository: 'owner/repo',
    branch: 'lane/source-abcdef1',
    pushUrl: 'https://example.invalid/owner/repo.git',
    spawn,
    log: () => {},
  })
  assert.equal(outcome.deleted, false)
  assert.equal(outcome.reason, 'no-remote-branch')
  assert.equal(calls.length, 2)
})

test('rearmBranch fails closed when queries or deletion fail', () => {
  const ghFailed = fakeSpawn({'gh pr': {status: 1, stderr: 'HTTP 403'}})
  assert.throws(() => rearmBranch({
    repository: 'owner/repo', branch: 'lane/source-abcdef1', token: 't', spawn: ghFailed.spawn, log: () => {},
  }), /UPSTREAM_DELIVERY_PR_QUERY_FAILED/)
  assert.equal(ghFailed.calls.length, 1)

  const unexpectedGh = fakeSpawn({'gh pr': {stdout: 'not-a-number\n'}})
  assert.throws(() => openPullCount({spawn: unexpectedGh.spawn, repository: 'owner/repo', branch: 'lane/source-abcdef1'}),
    /UPSTREAM_DELIVERY_PR_QUERY_UNEXPECTED/)

  const remoteFailed = fakeSpawn({'git ls-remote': {status: 128, stderr: 'fatal: could not read'}})
  assert.throws(() => remoteBranchExists({spawn: remoteFailed.spawn, pushUrl: 'https://example.invalid/repo.git', branch: 'lane/source-abcdef1'}),
    /UPSTREAM_DELIVERY_REMOTE_QUERY_FAILED/)

  const deleteFailed = fakeSpawn({
    'gh pr': {stdout: '0\n'},
    'git ls-remote': {status: 0},
    'git push': {status: 1, stderr: 'remote rejected'},
  })
  assert.throws(() => rearmBranch({
    repository: 'owner/repo', branch: 'lane/source-abcdef1', token: 't', spawn: deleteFailed.spawn, log: () => {},
  }), /UPSTREAM_DELIVERY_STALE_BRANCH_DELETE_FAILED/)
})

test('parseArgs accepts the workflow invocation and rejects incomplete calls', () => {
  const parsed = parseArgs(['rearm', '--repository', 'owner/repo', '--branch', 'lane/source-abcdef1', '--mode', 'delete-stale-when-no-open-pr', '--token-env', 'GITHUB_TOKEN'])
  assert.deepEqual(parsed, {
    repository: 'owner/repo',
    branch: 'lane/source-abcdef1',
    mode: 'delete-stale-when-no-open-pr',
    'token-env': 'GITHUB_TOKEN',
  })
  assert.throws(() => parseArgs(['rearm', '--repository', 'owner/repo']), /Usage/)
  assert.throws(() => parseArgs(['unknown']), /Usage/)
  assert.equal(typeof main, 'function')
})

test('Draft PR, label, and validation-dispatch argument builders keep one gh contract', () => {
  assert.equal(normalizeDraft(true), true)
  assert.equal(normalizeDraft('false'), false)
  assert.throws(() => normalizeDraft('yes'), /UPSTREAM_DELIVERY_DRAFT_INVALID/)

  assert.deepEqual(pullRequestCreateArgs({
    repository: 'owner/repo',
    base: 'master',
    head: 'lane/source-abcdef1',
    title: 'chore: refresh',
    bodyFile: 'tmp/body.md',
    labels: ['rest-upstream-refresh'],
    draft: 'true',
  }), [
    'pr', 'create', '--repo', 'owner/repo',
    '--base', 'master', '--head', 'lane/source-abcdef1', '--title', 'chore: refresh',
    '--body-file', 'tmp/body.md', '--label', 'rest-upstream-refresh', '--draft',
  ])
  assert.ok(!pullRequestCreateArgs({
    repository: 'owner/repo', base: 'master', head: 'lane/source-abcdef1', title: 't', draft: false,
  }).includes('--draft'))

  assert.deepEqual(labelCreateArgs({
    repository: 'owner/repo', label: 'rest-upstream-refresh', color: 'D4C5F9', description: 'Automated REST upstream refresh',
  }), ['label', 'create', 'rest-upstream-refresh', '--color', 'D4C5F9', '--description', 'Automated REST upstream refresh', '--repo', 'owner/repo'])

  const sha = 'a'.repeat(40)
  assert.deepEqual(localizedDocsValidateDispatchArgs({
    repository: 'owner/repo', branch: 'lane/source-abcdef1', prNumber: 42, headSha: sha, baseSha: sha,
  }), [
    'workflow', 'run', 'localized-docs-validate.yml',
    '--repo', 'owner/repo',
    '--ref', 'lane/source-abcdef1',
    '-f', 'pr_number=42', '-f', `source_sha=${sha}`, '-f', `base_sha=${sha}`,
  ])
})
