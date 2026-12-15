'use strict'

const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {publishCheckpointTransaction} = require('./checkpoint-publication')

function git(cwd, ...args) {
  return execFileSync('git', args, {cwd, encoding: 'utf8'}).trim()
}

function put(root, relative, value) {
  const file = path.join(root, relative)
  fs.mkdirSync(path.dirname(file), {recursive: true})
  fs.writeFileSync(file, value)
}

function copy(from, to) {
  fs.cpSync(from, to, {recursive: true})
}

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'checkpoint-publication-'))
  const remote = path.join(root, 'remote.git')
  const repository = path.join(root, 'repository')
  const runnerTemp = path.join(root, 'runner')
  fs.mkdirSync(runnerTemp)
  git(root, 'init', '--bare', remote)
  git(root, 'init', repository)
  git(repository, 'config', 'user.name', 'Test')
  git(repository, 'config', 'user.email', 'test@example.com')
  put(repository, 'content/en/guides/tutorials/home.md', '# Guides home\n')
  put(repository, 'content/en/guides/tutorials/a.md', 'old\n')
  put(repository, 'content/zh-CN/guides/tutorials/home.md', '# Chinese Guides home\n')
  put(repository, 'content/zh-CN/guides/tutorials/a.md', 'old\n')
  put(repository, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/a.md', 'old\n')
  put(repository, '.translation-cache/ja-JP.json', '{"files":{}}\n')
  git(repository, 'add', '.')
  git(repository, 'commit', '-m', 'seed')
  git(repository, 'branch', '-M', 'dev')
  git(repository, 'remote', 'add', 'origin', remote)
  git(repository, 'push', '-u', 'origin', 'dev')
  return {root, remote, repository, runnerTemp}
}

function checkpoint(fixture, mutate = () => {}, options = {}) {
  const baseline = path.join(fixture.root, `baseline-${Math.random()}`)
  const workspace = path.join(fixture.root, `workspace-${Math.random()}`)
  const artifactDir = path.join(fixture.root, `artifact-${Math.random()}`)
  copy(fixture.repository, baseline)
  copy(fixture.repository, workspace)
  mutate(workspace)
  const baselineSha = git(baseline, 'rev-parse', 'HEAD')
  execFileSync(process.execPath, [
    path.join(__dirname, 'create-checkpoint-artifact.js'),
    '--group', 'guides',
    '--master-sha', baselineSha,
    '--dev-baseline-sha', baselineSha,
    '--baseline-dir', baseline,
    '--workspace', workspace,
    '--output', artifactDir,
  ], {env: {...process.env, ...(options.environment || {})}})
  return {artifactDir, baselineDir: baseline, baselineSha}
}

function translationCheckpoint(fixture, mutate = () => {}) {
  const baseline = path.join(fixture.root, `translation-baseline-workspace-${Math.random()}`)
  const workspace = path.join(fixture.root, `translation-checkpoint-workspace-${Math.random()}`)
  const baselineDir = path.join(fixture.root, `translation-baseline-${Math.random()}`)
  const artifactDir = path.join(fixture.root, `translation-checkpoint-${Math.random()}`)
  copy(fixture.repository, baseline)
  if (!fs.existsSync(path.join(baseline, '.translation-cache/ja-JP.json'))) put(baseline, '.translation-cache/ja-JP.json', '{"files":{}}\n')
  if (!fs.existsSync(path.join(baseline, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/a.md'))) {
    put(baseline, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/a.md', 'old\n')
  }
  copy(baseline, workspace)
  mutate(workspace)
  const baselineSha = git(baseline, 'rev-parse', 'HEAD')
  const common = [
    '--group', 'guides',
    '--master-sha', baselineSha,
    '--dev-baseline-sha', baselineSha,
    '--baseline-dir', baseline,
    '--include-translation-cache',
    '--translation-target', 'ja-JP',
    '--source-site', 'en',
    '--target-site', 'en',
    '--source-checkpoint-sha', baselineSha,
    '--tooling-sha', baselineSha,
  ]
  for (const [source, output] of [[baseline, baselineDir], [workspace, artifactDir]]) {
    execFileSync(process.execPath, [
      path.join(__dirname, 'create-checkpoint-artifact.js'),
      ...common,
      '--workspace', source,
      '--output', output,
    ])
  }
  return {artifactDir, baselineDir, baselineSha}
}

function unit(checkpointFacts, overrides = {}) {
  return {
    unitKey: 'source/guides-en',
    group: 'guides',
    toolingSha: checkpointFacts.baselineSha,
    sourceBaselineSha: checkpointFacts.baselineSha,
    targetBranch: 'dev',
    commitMessage: 'publish guides checkpoint',
    validationCommands: ['test -f content/en/guides/tutorials/a.md'],
    environment: {},
    ...overrides,
  }
}

async function publish(fixture, checkpointFacts, overrides = {}) {
  return publishCheckpointTransaction({
    repositoryRoot: fixture.repository,
    artifactDir: checkpointFacts.artifactDir,
    baselineDir: null,
    unit: unit(checkpointFacts),
    remote: 'origin',
    maxAttempts: 3,
    runnerTemp: fixture.runnerTemp,
    ...overrides,
  })
}

function push(worktree, remote, branch) {
  git(worktree, 'push', remote, `HEAD:refs/heads/${branch}`)
}

test('publishes against the latest target tip with scoped staging and structured facts', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture, workspace => put(workspace, 'content/en/guides/tutorials/a.md', 'new\n'))
  put(fixture.repository, 'remote.txt', 'keep\n')
  git(fixture.repository, 'add', 'remote.txt')
  git(fixture.repository, 'commit', '-m', 'remote move')
  git(fixture.repository, 'push', 'origin', 'dev')
  const prior = git(fixture.repository, 'rev-parse', 'HEAD')

  const result = await publish(fixture, facts)

  assert.equal(result.status, 'published')
  assert.equal(result.baseSha, prior)
  assert.match(result.resultSha, /^[0-9a-f]{40}$/)
  assert.deepEqual(result.commitShas, [result.resultSha])
  assert.equal(result.attempts, 1)
  assert.equal(result.failure, null)
  assert.equal(result.remoteState, 'known')
  assert.deepEqual(Object.keys(result).sort(), [
    'attempts', 'baseSha', 'commitShas', 'completedAt', 'failure', 'remoteState', 'resultSha', 'status',
  ].sort())
  assert.equal(git(fixture.remote, 'rev-parse', 'refs/heads/dev'), result.resultSha)
  assert.equal(git(fixture.remote, 'show', 'refs/heads/dev:remote.txt'), 'keep')
  assert.equal(git(fixture.remote, 'show', 'refs/heads/dev:content/en/guides/tutorials/a.md'), 'new')
  assert.deepEqual(fs.readdirSync(fixture.runnerTemp), [])
})

test('returns no_changes without creating or reporting a commit', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture)

  const result = await publish(fixture, facts)

  assert.deepEqual(result, {
    status: 'no_changes',
    baseSha: facts.baselineSha,
    resultSha: facts.baselineSha,
    commitShas: [],
    attempts: 1,
    failure: null,
    remoteState: 'known',
    completedAt: result.completedAt,
  })
  assert.match(result.completedAt, /^\d{4}-\d{2}-\d{2}T/)
})

test('an empty staged checkpoint short-circuits before validation', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture)
  const before = git(fixture.remote, 'rev-parse', 'refs/heads/dev')
  const lines = []

  // A failing validation command proves the command never ran: under the old
  // order this unit would fail VALIDATION_FAILED even though nothing would
  // have been committed.
  const result = await publish(fixture, facts, {
    unit: unit(facts, {validationCommands: ['exit 7']}),
    log: message => lines.push(message),
  })

  assert.equal(result.status, 'no_changes', JSON.stringify(result.failure))
  assert.equal(result.baseSha, before)
  assert.deepEqual(result.commitShas, [])
  assert.equal(result.failure, null)
  assert.equal(result.remoteState, 'known')
  assert.equal(git(fixture.remote, 'rev-parse', 'refs/heads/dev'), before)
  assert.ok(lines.some(line => line.includes('phase=noop_short_circuit')), `expected the short-circuit phase line, got:\n${lines.join('\n')}`)
  assert.ok(!lines.some(line => line.includes('phase=validation_command')), 'validation commands must not run for an empty staged checkpoint')
  assert.ok(!lines.some(line => line.includes('phase=restore_generated')), 'generated-state restore must be skipped for an empty staged checkpoint')
})

test('runs every trusted validation command with the Chinese Guides environment', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(
    fixture,
    workspace => put(workspace, 'content/zh-CN/guides/tutorials/a.md', 'new\n'),
    {environment: {ZDOC_SITE: 'zh-CN'}},
  )
  const chinese = unit(facts, {
    unitKey: 'source/guides-zh-CN',
    environment: {ZDOC_SITE: 'zh-CN'},
    validationCommands: [
      'test "$ZDOC_SITE" = zh-CN',
      'test "$(cat content/zh-CN/guides/tutorials/a.md)" = new',
    ],
  })

  const result = await publish(fixture, facts, {unit: chinese})

  assert.equal(result.status, 'published')
})

test('uses the Chinese Guides site for every checkpoint operation', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(
    fixture,
    workspace => put(workspace, 'content/zh-CN/guides/tutorials/a.md', 'new\n'),
    {environment: {ZDOC_SITE: 'zh-CN'}},
  )
  const observed = []
  const chinese = unit(facts, {
    unitKey: 'source/guides-zh-CN',
    environment: {ZDOC_SITE: 'zh-CN'},
    validationCommands: ['test "$(cat content/zh-CN/guides/tutorials/a.md)" = new'],
  })

  const result = await publish(fixture, facts, {
    unit: chinese,
    dependencies: {
      validateCheckpointArtifact(artifactDir, expected) {
        observed.push(['validate', expected.site])
        return {group: 'guides', stage: 'source', masterSha: facts.baselineSha, devBaselineSha: facts.baselineSha}
      },
      // Real writes so the staged diff is non-empty and the validation-side
      // apply (after the noop short-circuit check) is still observed.
      applyCheckpointArtifact(options) {
        observed.push(['apply', options.site])
        put(options.targetDir, 'content/zh-CN/guides/tutorials/a.md', 'new\n')
      },
      writeStagePathFile(options) {
        observed.push(['stage', options.site])
        fs.writeFileSync(options.output, 'content/zh-CN/guides/tutorials/a.md\0')
      },
      verifyStagedCheckpointPaths(options) { observed.push(['verify', options.site]) },
    },
  })

  assert.equal(result.status, 'published', JSON.stringify(result.failure))
  assert.deepEqual(observed, [
    ['validate', 'zh-CN'],
    ['apply', 'zh-CN'],
    ['stage', 'zh-CN'],
    ['verify', 'zh-CN'],
    ['apply', 'zh-CN'],
  ])
})

test('links validation dependencies from an explicit installed dependency root', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture, workspace => put(workspace, 'content/en/guides/tutorials/a.md', 'new\n'))
  const dependencyRoot = path.join(fixture.root, 'installed-dependencies')
  const installed = path.join(fixture.root, 'installed-package')
  put(installed, 'index.js', 'module.exports = 42\n')
  fs.mkdirSync(path.join(dependencyRoot, 'node_modules'), {recursive: true})
  fs.symlinkSync(installed, path.join(dependencyRoot, 'node_modules/replay-only-package'))

  const result = await publish(fixture, facts, {
    dependencyRoot,
    unit: unit(facts, {validationCommands: [
      'node -e "if (require(\'replay-only-package\') !== 42) process.exit(1)"',
    ]}),
  })

  assert.equal(result.status, 'published', JSON.stringify(result.failure))
})

test('a validation failure is a known publish_failed result and does not push', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture, workspace => put(workspace, 'content/en/guides/tutorials/a.md', 'new\n'))
  const before = git(fixture.remote, 'rev-parse', 'refs/heads/dev')

  const result = await publish(fixture, facts, {
    unit: unit(facts, {validationCommands: ['exit 7']}),
  })

  assert.equal(result.status, 'publish_failed')
  assert.equal(result.baseSha, before)
  assert.equal(result.resultSha, null)
  assert.deepEqual(result.commitShas, [])
  assert.equal(result.remoteState, 'known')
  assert.equal(result.failure.phase, 'validation')
  assert.equal(git(fixture.remote, 'rev-parse', 'refs/heads/dev'), before)
  const logFile = path.join(fixture.runnerTemp, 'docs-validation-failure-source-guides-en.log')
  assert.ok(fs.existsSync(logFile), 'validation failure log is preserved in runnerTemp')
  const log = fs.readFileSync(logFile, 'utf8')
  assert.match(log, /command: exit 7/)
  assert.match(log, /exitStatus: 7/)
  assert.match(log, /--- stdout ---/)
  assert.match(log, /--- stderr ---/)
  assert.deepEqual(fs.readdirSync(fixture.runnerTemp), [path.basename(logFile)])
})

test('a long validation failure keeps the output tail and the full log file', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture, workspace => put(workspace, 'content/en/guides/tutorials/a.md', 'new\n'))

  const result = await publish(fixture, facts, {
    unit: unit(facts, {validationCommands: [
      `node -e "process.stderr.write('a'.repeat(20000) + ' ROOT_CAUSE_MARKER_ZQX'); process.exit(9)"`,
    ]}),
  })

  assert.equal(result.status, 'publish_failed')
  assert.equal(result.failure.code, 'VALIDATION_FAILED')
  assert.ok(result.failure.message.length < 6000, 'message stays bounded')
  assert.match(result.failure.message, /truncated \d+ chars/)
  assert.match(result.failure.message, /ROOT_CAUSE_MARKER_ZQX/, 'root cause lives at the tail')
  assert.ok(!/[\r\n]/.test(result.failure.message), 'failure message stays single-line')
  const log = fs.readFileSync(path.join(fixture.runnerTemp, 'docs-validation-failure-source-guides-en.log'), 'utf8')
  assert.match(log, /command: node -e /)
  assert.match(log, /exitStatus: 9/)
  assert.ok(log.includes('a'.repeat(20000)), 'full output is preserved in the log file')
  assert.match(log, /ROOT_CAUSE_MARKER_ZQX/)
})

test('a push error after the remote reaches the exact candidate reports published', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture, workspace => put(workspace, 'content/en/guides/tutorials/a.md', 'new\n'))

  const result = await publish(fixture, facts, {
    dependencies: {
      pushCandidate({worktree, remote, branch}) {
        push(worktree, remote, branch)
        throw new Error('connection closed after update')
      },
    },
  })

  assert.equal(result.status, 'published')
  assert.equal(result.remoteState, 'known')
  assert.equal(git(fixture.remote, 'rev-parse', 'refs/heads/dev'), result.resultSha)
})

test('a push error after a descendant reaches the remote reports published', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture, workspace => put(workspace, 'content/en/guides/tutorials/a.md', 'new\n'))

  const result = await publish(fixture, facts, {
    dependencies: {
      pushCandidate({worktree, remote, branch}) {
        push(worktree, remote, branch)
        git(fixture.repository, 'fetch', 'origin', 'dev')
        git(fixture.repository, 'reset', '--hard', 'origin/dev')
        put(fixture.repository, 'after-candidate.txt', 'descendant\n')
        git(fixture.repository, 'add', 'after-candidate.txt')
        git(fixture.repository, 'commit', '-m', 'remote descendant')
        git(fixture.repository, 'push', 'origin', 'dev')
        throw new Error('connection closed after descendant update')
      },
    },
  })

  assert.equal(result.status, 'published')
  assert.notEqual(git(fixture.remote, 'rev-parse', 'refs/heads/dev'), result.resultSha)
  assert.equal(git(fixture.repository, 'merge-base', '--is-ancestor', result.resultSha, 'origin/dev'), '')
})

test('one target advance recomposes and succeeds without reporting the abandoned commit', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture, workspace => put(workspace, 'content/en/guides/tutorials/a.md', 'new\n'))
  let pushes = 0

  const result = await publish(fixture, facts, {
    dependencies: {
      pushCandidate({worktree, remote, branch}) {
        pushes += 1
        if (pushes === 1) {
          put(fixture.repository, 'remote-race.txt', 'keep\n')
          git(fixture.repository, 'add', 'remote-race.txt')
          git(fixture.repository, 'commit', '-m', 'remote race')
          git(fixture.repository, 'push', 'origin', 'dev')
          throw new Error('non-fast-forward')
        }
        push(worktree, remote, branch)
      },
    },
  })

  assert.equal(result.status, 'published')
  assert.equal(result.attempts, 2)
  assert.deepEqual(result.commitShas, [result.resultSha])
  assert.equal(git(fixture.remote, 'show', 'refs/heads/dev:remote-race.txt'), 'keep')
})

test('a known unchanged remote after push failure is terminal for the unit', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture, workspace => put(workspace, 'content/en/guides/tutorials/a.md', 'new\n'))

  const result = await publish(fixture, facts, {
    dependencies: {pushCandidate() { throw new Error('permission denied') }},
  })

  assert.equal(result.status, 'publish_failed')
  assert.equal(result.remoteState, 'known')
  assert.equal(result.resultSha, null)
  assert.deepEqual(result.commitShas, [])
  assert.equal(result.failure.phase, 'push')
})

test('bounded probe failure reports unknown remote state and stops retrying', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = checkpoint(fixture, workspace => put(workspace, 'content/en/guides/tutorials/a.md', 'new\n'))
  let probes = 0

  const result = await publish(fixture, facts, {
    maxProbeAttempts: 3,
    dependencies: {
      pushCandidate() { throw new Error('transport failed') },
      probeRemoteCandidate() {
        probes += 1
        throw new Error('probe unavailable')
      },
    },
  })

  assert.equal(probes, 3)
  assert.equal(result.status, 'publish_failed')
  assert.equal(result.remoteState, 'unknown')
  assert.equal(result.resultSha, null)
  assert.deepEqual(result.commitShas, [])
  assert.equal(result.failure.code, 'REMOTE_STATE_UNKNOWN')
  assert.equal(result.failure.phase, 'push_probe')
})

test('translation checkpoint publication authenticates the baseline and returns exact validation receipts', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = translationCheckpoint(fixture, workspace => {
    put(workspace, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/a.md', 'new\n')
  })
  const translationUnit = unit(facts, {
    unitKey: 'translation/ja-JP/guides',
    strategy: 'checkpoint',
    target: 'ja-JP',
    sourceCheckpointSha: facts.baselineSha,
    validationCommands: ['test "$(cat i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/a.md)" = new'],
  })

  const result = await publish(fixture, facts, {baselineDir: facts.baselineDir, unit: translationUnit})

  assert.equal(result.status, 'published', JSON.stringify(result.failure))
  assert.deepEqual(Object.keys(result).sort(), [
    'attempts', 'baseSha', 'cleanupDebt', 'commitShas', 'completedAt', 'failure',
    'remoteState', 'resultSha', 'status', 'validationReceipts',
  ].sort())
  assert.deepEqual(result.validationReceipts.map(receipt => ({...receipt, startedAt: '<time>', completedAt: '<time>'})), [{
    command: translationUnit.validationCommands[0],
    exitCode: 0,
    startedAt: '<time>',
    completedAt: '<time>',
    candidateSha: result.resultSha,
    target: 'ja-JP',
    group: 'guides',
    sourceCheckpointSha: facts.baselineSha,
    toolingSha: facts.baselineSha,
  }])
})

test('translation validation failure preserves its nonzero receipt and never pushes', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = translationCheckpoint(fixture, workspace => {
    put(workspace, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/a.md', 'new\n')
  })
  const translationUnit = unit(facts, {
    unitKey: 'translation/ja-JP/guides',
    strategy: 'checkpoint',
    target: 'ja-JP',
    sourceCheckpointSha: facts.baselineSha,
    validationCommands: ['exit 7'],
  })
  const before = git(fixture.remote, 'rev-parse', 'refs/heads/dev')
  let pushes = 0

  const result = await publish(fixture, facts, {
    baselineDir: facts.baselineDir,
    unit: translationUnit,
    dependencies: {pushCandidate() { pushes += 1 }},
  })

  assert.equal(result.status, 'publish_failed')
  assert.equal(result.remoteState, 'known')
  assert.equal(result.failure.code, 'VALIDATION_FAILED')
  assert.equal(result.failure.phase, 'validate')
  assert.equal(result.validationReceipts.length, 1)
  const [receipt] = result.validationReceipts
  assert.deepEqual({...receipt, startedAt: '<time>', completedAt: '<time>', candidateSha: '<sha>'}, {
    command: 'exit 7',
    exitCode: 7,
    startedAt: '<time>',
    completedAt: '<time>',
    candidateSha: '<sha>',
    target: 'ja-JP',
    group: 'guides',
    sourceCheckpointSha: facts.baselineSha,
    toolingSha: facts.baselineSha,
  })
  assert.match(receipt.candidateSha, /^[0-9a-f]{40}$/)
  assert.equal(pushes, 0)
  assert.equal(git(fixture.remote, 'rev-parse', 'refs/heads/dev'), before)
})

test('translation checkpoint publication rejects missing or mismatched baselines before any push', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = translationCheckpoint(fixture, workspace => {
    put(workspace, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/a.md', 'new\n')
  })
  const translationUnit = unit(facts, {
    unitKey: 'translation/ja-JP/guides', strategy: 'checkpoint', target: 'ja-JP', sourceCheckpointSha: facts.baselineSha,
  })
  let pushes = 0
  const dependencies = {pushCandidate() { pushes += 1 }}

  const missing = await publish(fixture, facts, {baselineDir: null, unit: translationUnit, dependencies})
  assert.equal(missing.status, 'publish_failed')
  assert.match(missing.failure.message, /baseline/i)
  const baselineManifest = JSON.parse(fs.readFileSync(path.join(facts.baselineDir, 'manifest.json'), 'utf8'))
  baselineManifest.sourceCheckpointSha = 'a'.repeat(40)
  baselineManifest.devBaselineSha = 'a'.repeat(40)
  fs.writeFileSync(path.join(facts.baselineDir, 'manifest.json'), JSON.stringify(baselineManifest))
  const mismatch = await publish(fixture, facts, {baselineDir: facts.baselineDir, unit: translationUnit, dependencies})
  assert.equal(mismatch.status, 'publish_failed')
  assert.match(mismatch.failure.message, /source|baseline|mismatch/i)
  assert.equal(pushes, 0)
})

test('translation checkpoint publication recomposes after CAS drift and stops on known rejection or unknown state', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  const facts = translationCheckpoint(fixture, workspace => {
    put(workspace, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/a.md', 'new\n')
  })
  const translationUnit = unit(facts, {
    unitKey: 'translation/ja-JP/guides', strategy: 'checkpoint', target: 'ja-JP', sourceCheckpointSha: facts.baselineSha,
  })
  let pushes = 0
  const drifted = await publish(fixture, facts, {
    baselineDir: facts.baselineDir,
    unit: translationUnit,
    dependencies: {pushCandidate({worktree, remote, branch}) {
      pushes += 1
      if (pushes === 1) {
        put(fixture.repository, 'remote-race.txt', 'keep\n')
        git(fixture.repository, 'add', 'remote-race.txt')
        git(fixture.repository, 'commit', '-m', 'remote race')
        git(fixture.repository, 'push', 'origin', 'dev')
        throw new Error('non-fast-forward')
      }
      push(worktree, remote, branch)
    }},
  })
  assert.equal(drifted.status, 'published', JSON.stringify(drifted.failure))
  assert.equal(drifted.attempts, 2)
  assert.equal(git(fixture.remote, 'show', 'refs/heads/dev:remote-race.txt'), 'keep')

  git(fixture.repository, 'fetch', 'origin', 'dev')
  git(fixture.repository, 'reset', '--hard', 'origin/dev')
  const rejectedFacts = translationCheckpoint(fixture, workspace => {
    put(workspace, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/a.md', 'again\n')
  })
  const rejectedUnit = {...translationUnit, toolingSha: rejectedFacts.baselineSha, sourceBaselineSha: rejectedFacts.baselineSha, sourceCheckpointSha: rejectedFacts.baselineSha}
  const rejected = await publish(fixture, rejectedFacts, {
    baselineDir: rejectedFacts.baselineDir, unit: rejectedUnit,
    dependencies: {pushCandidate() { throw new Error('permission denied') }},
  })
  assert.equal(rejected.status, 'publish_failed')
  assert.equal(rejected.remoteState, 'known')
  assert.equal(rejected.failure.code, 'PUSH_FAILED')

  let probes = 0
  const unknown = await publish(fixture, rejectedFacts, {
    baselineDir: rejectedFacts.baselineDir, unit: rejectedUnit, maxProbeAttempts: 2,
    dependencies: {
      pushCandidate() { throw new Error('transport failed') },
      probeRemoteCandidate() { probes += 1; throw new Error('probe unavailable') },
    },
  })
  assert.equal(unknown.status, 'publish_failed')
  assert.equal(unknown.remoteState, 'unknown')
  assert.equal(unknown.failure.code, 'REMOTE_STATE_UNKNOWN')
  assert.equal(probes, 2)
})

test('EN Guides checkpoint introducing releases.sidebar.js tracks it and refreshes inventory inside validationWorktree (P0-1)', async t => {
  const fixture = setup()
  t.after(() => fs.rmSync(fixture.root, {recursive: true, force: true}))
  put(
    fixture.repository,
    'scripts/build/write-localization-input-inventory.mjs',
    [
      "import fs from 'node:fs';",
      "import { execFileSync } from 'node:child_process';",
      "const tracked = execFileSync('git', ['ls-files', '--', 'generated/en/sidebars/releases.sidebar.js'], { encoding: 'utf8' }).trim();",
      "fs.mkdirSync('deploy/contracts', { recursive: true });",
      "fs.writeFileSync('deploy/contracts/localization-inputs.inventory.json', JSON.stringify({ schemaVersion: 1, paths: tracked ? [tracked] : [] }, null, 2) + '\\n');",
    ].join('\n') + '\n',
  )
  git(fixture.repository, 'add', 'scripts/build/write-localization-input-inventory.mjs')
  git(fixture.repository, 'commit', '-m', 'add synthetic inventory writer for P0-1 validation test')
  git(fixture.repository, 'push', 'origin', 'dev')

  const facts = checkpoint(fixture, workspace => {
    put(workspace, 'generated/en/sidebars/releases.sidebar.js', 'module.exports = []\n')
  }, {group: 'guides'})

  const guidesUnit = unit(facts, {
    unitKey: 'source/guides-en',
    site: 'en',
    group: 'guides',
    validationCommands: [
      'git ls-files --error-unmatch -- generated/en/sidebars/releases.sidebar.js',
      'node -e "const inv = JSON.parse(require(\'node:fs\').readFileSync(\'deploy/contracts/localization-inputs.inventory.json\', \'utf8\')); if (!inv.paths.includes(\'generated/en/sidebars/releases.sidebar.js\')) process.exit(1)"',
    ],
  })

  const result = await publish(fixture, facts, {unit: guidesUnit})
  assert.equal(result.status, 'published', JSON.stringify(result.failure))
  assert.equal(
    git(fixture.remote, 'show', 'refs/heads/dev:generated/en/sidebars/releases.sidebar.js'),
    'module.exports = []',
  )
})
