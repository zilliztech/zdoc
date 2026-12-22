'use strict'

// An opt-in, local-only experiment. Import trees as parentless roots so that
// shallow Actions checkouts and local clones produce identical replay history.
const assert = require('node:assert/strict')
const { execFileSync, spawnSync } = require('node:child_process')
const { generateKeyPairSync, sign } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { linkWorkspaceDependencies } = require('./link-workspace-dependencies')
const { retainArtifact } = require('./replay-pure-git-publish-artifact')
const { compareReports, pilot, steps } = require('./replay-feature-guides-compare')

const root = path.resolve(__dirname, '../..')
const declaration = 'releases/features/' + pilot + '.yaml'
const git = (cwd, ...args) => execFileSync('git', ['--no-replace-objects', ...args], {
  cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0' },
}).trim()
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))

// The replay roots are parentless, but the site validators still read historical
// objects. Check the data repository itself before either expensive generation.
function verifyReferenceHistory(data, dev, runGit = git) {
  assert.equal(runGit(data, 'rev-parse', '--is-shallow-repository'), 'false',
    'Feature replay needs full dev history for reference validation')
  const manifest = file => JSON.parse(runGit(data, 'cat-file', 'blob', dev + ':' + file))
  const en = manifest('generated/en/manifests/reference.json')
  const zh = manifest('generated/zh-CN/manifests/reference-translations.json')
  const commits = new Set([en.sourceCommit])
  for (const row of [...zh.records, ...(zh.pendingRecords ?? []), ...(zh.languageExcludedRecords ?? [])]) {
    commits.add(row.sourceCommit)
  }
  for (const sha of commits) {
    assert.match(sha, /^[0-9a-f]{40}$/)
    assert.equal(runGit(data, 'cat-file', '-t', sha), 'commit')
    assert.equal(runGit(data, 'cat-file', '-t', sha + ':content/en/reference'), 'tree')
  }
  return commits.size
}

function prepareSandbox(parent, data, dev) {
  assert.match(dev, /^[0-9a-f]{40}$/)
  console.info('Checked reference source revisions', verifyReferenceHistory(data, dev))
  const workspace = path.join(parent, 'master')
  const bare = path.join(parent, 'replay.git')
  const tree = git(data, 'rev-parse', '--verify', dev + '^{tree}')
  const source = git(root, 'rev-parse', 'HEAD^{tree}')
  git(parent, 'init', '-q', workspace)
  git(parent, 'init', '--bare', '-q', bare)
  const objects = dir => git(dir, 'rev-parse', '--path-format=absolute', '--git-path', 'objects')
  // Objects flow from the two read-only inputs to the private checkout to the
  // bare baseline. No replay repository has a network remote.
  fs.writeFileSync(path.join(objects(workspace), 'info/alternates'), [objects(root), objects(data), ''].join('\n'))
  fs.writeFileSync(path.join(objects(bare), 'info/alternates'), objects(workspace) + '\n')
  git(workspace, 'remote', 'add', 'replay', bare)
  const commit = (tree, label) => git(workspace, 'commit-tree', tree, '-m', label)
  const baseline = commit(tree, 'Replay dev inputs')
  git(bare, 'update-ref', 'refs/heads/dev', baseline)
  git(workspace, 'switch', '--quiet', '--detach', commit(source, 'Replay source'))
  linkWorkspaceDependencies(root, workspace)
  assert.ok(fs.existsSync(path.join(workspace, 'apps/docs/node_modules/jiti')))
  assert.equal(git(workspace, 'remote'), 'replay')
  return { workspace, bare, tree, source, baseline }
}

function changeStage(workspace, from, to) {
  const file = path.join(workspace, declaration)
  const original = fs.readFileSync(file, 'utf8')
  assert.deepEqual(original.match(/^stage: .+$/gm), ['stage: ' + from])
  fs.writeFileSync(file, original.replace(/^stage: .+$/m, 'stage: ' + to))
  git(workspace, 'commit', '--quiet', '-m', 'Replay ' + to, '--', declaration)
  assert.equal(git(workspace, 'diff', '--name-only', 'HEAD^', 'HEAD'), declaration)
}

function execute(lane, dev, data, milvusRepo, output) {
  assert.ok(['full', 'incremental'].includes(lane))
  const head = git(root, 'rev-parse', 'HEAD')
  const epoch = Number(git(root, 'show', '-s', '--format=%ct', head)) * 1000
  const run = process.env.GITHUB_RUN_ID || '1'
  const attempt = Number(process.env.GITHUB_RUN_ATTEMPT || 1)
  const scratch = path.join(root, '.claude/worktrees')
  fs.mkdirSync(scratch, { recursive: true })
  const parent = fs.mkdtempSync(path.join(scratch, 'feature-replay-'))
  console.info('Private feature replay directory', parent)
  // Keep local authentication and inherited Git configuration out of workers.
  for (const name of Object.keys(process.env)) {
    if (/^(GIT_|GH_|AWS_|LARK_|FEISHU_|GITHUB_TOKEN)/.test(name)) delete process.env[name]
  }
  Object.assign(process.env, {
    GIT_AUTHOR_NAME: 'Replay', GIT_COMMITTER_NAME: 'Replay',
    GIT_AUTHOR_EMAIL: 'replay@example.invalid', GIT_COMMITTER_EMAIL: 'replay@example.invalid',
    GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_NO_LAZY_FETCH: '1',
    GIT_TERMINAL_PROMPT: '0', TZ: 'UTC',
  })
  const clock = index => {
    const date = new Date(epoch + index * 1000).toISOString()
    process.env.GIT_AUTHOR_DATE = process.env.GIT_COMMITTER_DATE = date
    return date
  }
  clock(0)
  const { workspace, bare, tree, source, baseline } = prepareSandbox(parent, data, dev)
  const identity = { head, source, dev, tree, baseline, run, attempt, node: process.version }
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  let prior
  let base
  const results = []
  for (const [index, step] of steps.entries()) {
    const start = performance.now()
    const date = clock(index)
    const dir = path.join(parent, step)
    fs.mkdirSync(dir)
    if (index) changeStage(workspace, index === 1 ? 'next' : 'current', index === 1 ? 'current' : 'next')
    else assert.match(fs.readFileSync(path.join(workspace, declaration), 'utf8'), /^stage: next$/m)
    if (step === 'withdraw') assert.equal(git(workspace, 'rev-parse', 'HEAD^{tree}'), source)
    const master = git(workspace, 'rev-parse', 'HEAD')
    const before = git(bare, 'rev-parse', 'dev')
    const worker = 'scripts/docs-workflow/replay-feature-guides-worker.js'
    const child = spawnSync(process.execPath, [worker], {
      cwd: workspace, stdio: ['pipe', 'inherit', 'inherit'],
      env: { ...process.env, RUNNER_TEMP: dir },
      input: JSON.stringify({
        lane, step, dir, base, master, dev: before, date, run: run + index, prior, milvusRepo,
        dependencyRoot: root,
      }),
    })
    if (child.error) throw child.error
    assert.equal(child.status, 0, step + ' worker failed')
    const { summary, retained } = read(path.join(dir, 'result.json'))
    const published = summary.proof.final
    assert.equal(summary.proof.master, master)
    assert.equal(summary.proof.dev, before)
    assert.equal(git(bare, 'rev-parse', 'dev'), before)
    git(workspace, 'merge-base', '--is-ancestor', before, published)
    // This local ref is the sole state advanced between successful dry runs.
    git(bare, 'update-ref', 'refs/heads/dev', published, before)
    if (lane === 'incremental' && step !== 'withdraw') {
      const bytes = fs.readFileSync(path.join(dir, 'payload'))
      const storage = retainArtifact(dir, bytes, sign(null, bytes, privateKey))
      prior = { ...retained, published, storage, publicKey: publicKey.export({ format: 'pem', type: 'spki' }) }
    }
    summary.totalMs = Math.round(performance.now() - start)
    results.push(summary)
    console.info('[feature-guides]', JSON.stringify(summary))
    base = master
  }
  fs.writeFileSync(output, JSON.stringify({ lane, identity, results }, null, 2) + '\n', { flag: 'wx' })
}

if (require.main === module) {
  const [action, ...args] = process.argv.slice(2)
  if (action === 'compare') {
    const [folder, dev] = args
    const load = lane => read(path.join(folder, lane, lane + '.json'))
    const rows = compareReports(load('full'), load('incremental'), {
      head: git(root, 'rev-parse', 'HEAD'), dev, run: process.env.GITHUB_RUN_ID || '1',
      attempt: Number(process.env.GITHUB_RUN_ATTEMPT || 1),
    })
    console.table(rows)
    if (process.env.GITHUB_STEP_SUMMARY) {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
        '### Feature Guides comparison\n\nAll publication and validation trees match.\n\n~~~json\n' +
        JSON.stringify(rows, null, 2) + '\n~~~\n')
    }
  } else {
    const [dev, data, upstream, output] = args
    execute(action, dev, path.resolve(data), path.resolve(upstream), path.resolve(output))
  }
}

module.exports = { prepareSandbox, changeStage, verifyReferenceHistory }
