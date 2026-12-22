'use strict'

const assert = require('node:assert/strict')
const {execFileSync, spawnSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')
const {identity, main, prepareMilvusRepo, receipt} = require('./master-tooling-sync-guides')

const workflow = '.github/workflows/sync-master-tooling-to-dev.yml'
const configuration = yaml.load(fs.readFileSync(path.resolve(__dirname, '../..', workflow), 'utf8'))
const {steps} = configuration.jobs.sync
const refs = steps.find(step => step.id === 'refs').run
const en = 'e'.repeat(40)
const zh = 'a'.repeat(40)

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'master-guides-'))
  t.after(() => fs.rmSync(root, {recursive: true, force: true}))
  const cwd = path.join(root, 'repo')
  const bare = path.join(root, 'origin.git')
  fs.mkdirSync(cwd)
  const env = {
    PATH: process.env.PATH, HOME: root, GIT_ALLOW_PROTOCOL: 'file', GIT_CONFIG_NOSYSTEM: '1',
    RUNNER_TEMP: root, GITHUB_OUTPUT: path.join(root, 'output'), GITHUB_STEP_SUMMARY: path.join(root, 'summary'),
    GITHUB_RUN_ID: '12', GITHUB_RUN_ATTEMPT: '1', GITHUB_REPOSITORY: 'zilliztech/zdoc',
    GITHUB_REF: 'refs/heads/master', GITHUB_REF_PROTECTED: 'true', GITHUB_EVENT_NAME: 'push',
    GITHUB_WORKFLOW_REF: `zilliztech/zdoc/${workflow}@refs/heads/master`,
    GUIDES_TOC_SOURCE: 'git', GUIDES_PUBLISH_MODE: 'git',
    IMAGE_BED_URL: 'https://images.example.com', ZH_CN_IMAGE_BED_URL: 'https://cn.example.com',
  }
  const git = (...args) => execFileSync('git', args, {cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim()
  git('init', '--bare', bare)
  git('init', '-b', 'master')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'fixture@example.com')
  git('remote', 'add', 'origin', bare)
  git('commit', '--allow-empty', '-m', 'event')
  env.GITHUB_SHA = git('rev-parse', 'HEAD')
  git('branch', 'dev')
  git('commit', '--allow-empty', '-m', 'queued change')
  env.TOOLING_SHA = git('rev-parse', 'HEAD')
  git('push', 'origin', 'master', 'dev')
  env.DEV_SHA = env.GITHUB_SHA
  return {git, cwd, env}
}

test('only the existing serialized sync job can invoke the opt-in post-merge publisher', () => {
  assert.deepEqual(configuration.concurrency, {group: 'docs-production-dev', queue: 'max'})
  assert.equal(configuration.jobs.sync.env.GUIDES_PUBLISH_MODE, "${{ vars.GUIDES_PUBLISH_MODE || 'fetch' }}")
  for (const name of ['Install candidate tooling', 'Set up Node.js']) {
    assert.match(steps.find(step => step.name === name).if, /needs_sync == 'true' \|\| .*refs.outputs.guides == 'true'/)
  }
  const index = steps.findIndex(step => step.id === 'guides')
  assert.ok(index > steps.findIndex(step => step.name === 'Recheck dev identity and merge the validated PR'))
  assert.match(steps[index].if, /refs.outputs.guides == 'true' && steps.bootstrap.outputs.bootstrapped == 'true'/)
  assert.doesNotMatch(steps[index].if, /needs_sync/)
  assert.match(steps[index - 1].run, /git fetch --no-tags origin dev[\s\S]*git switch --detach "\$TOOLING_SHA"[\s\S]*pnpm install --frozen-lockfile/)
  assert.match(steps[index].run, /node scripts\/docs-workflow\/master-tooling-sync-guides\.js/)
  assert.doesNotMatch(JSON.stringify(steps[index]), /FEISHU|APP_SECRET|APP_ID|SPACE_ID/)
  for (const key of ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY']) {
    assert.match(steps[index].env[key], /env.GUIDES_PUBLISH_MODE == 'git' && secrets\./)
  }
  assert.equal(steps[index + 1].if, "steps.guides.outputs.published == 'true'")
  assert.equal(steps[index + 1].with.name, 'guides-git-publication-${{ github.run_id }}-${{ github.run_attempt }}')
  assert.equal(steps[index + 1].with.path, '${{ runner.temp }}/publication.json')
})

test('locked resolution batches reviewed commits, preserves exact dispatch and rejects unsafe activation', t => {
  const {cwd, git, env} = fixture(t)
  function resolve(overrides, ok = true) {
    fs.writeFileSync(env.GITHUB_OUTPUT, '')
    const result = spawnSync('bash', ['-c', refs], {cwd, env: {...env, ...overrides}, encoding: 'utf8'})
    if (!ok) return assert.notEqual(result.status, 0, JSON.stringify(overrides))
    assert.equal(result.status, 0, result.stderr)
    return Object.fromEntries(fs.readFileSync(env.GITHUB_OUTPUT, 'utf8').trim().split('\n').map(row => row.split('=')))
  }
  for (const [mode, event] of [['git', 'push'], ['shadow', 'schedule']]) {
    git('switch', '--detach', env.GITHUB_SHA)
    assert.deepEqual(resolve({GUIDES_PUBLISH_MODE: mode, GITHUB_EVENT_NAME: event}),
      {guides: 'true', tooling_sha: env.TOOLING_SHA, dev_sha: env.DEV_SHA})
    assert.equal(git('rev-parse', 'HEAD'), env.TOOLING_SHA)
  }
  for (const input of [{GUIDES_PUBLISH_MODE: 'fetch'}, {GITHUB_EVENT_NAME: 'workflow_dispatch', REQUESTED_TOOLING_SHA: env.GITHUB_SHA}]) {
    assert.deepEqual(resolve(input), {guides: 'false', tooling_sha: env.GITHUB_SHA, dev_sha: env.DEV_SHA})
  }
  for (const input of [{GUIDES_TOC_SOURCE: 'feishu'}, {GUIDES_PUBLISH_MODE: 'typo'}, {GITHUB_RUN_ATTEMPT: '2'},
    {GITHUB_REF_PROTECTED: 'false'}, {GITHUB_REF: 'refs/heads/dev'}]) resolve(input, false)
  fs.mkdirSync(path.dirname(path.join(cwd, workflow)), {recursive: true})
  fs.writeFileSync(path.join(cwd, workflow), 'new controller')
  git('add', workflow)
  git('commit', '-m', 'changed queued workflow')
  git('push', 'origin', 'HEAD:master')
  resolve({}, false)
})

test('exact merge produces the versioned receipt only for a confirmed publication', async t => {
  const {cwd, git, env} = fixture(t)
  git('switch', 'dev')
  git('merge', '--no-ff', '-m', 'validated merge', env.TOOLING_SHA)
  const merged = git('rev-parse', 'HEAD')
  git('push', 'origin', 'dev')
  git('switch', '--detach', env.TOOLING_SHA)
  await assert.rejects(main(env, cwd), /dev changed/)
  await assert.rejects(main({...env, CANDIDATE_SHA: en}, cwd), /exact validated sync merge/)
  Object.assign(env, {CANDIDATE_SHA: env.TOOLING_SHA, AWS_SECRET_ACCESS_KEY: 'isolated'})
  await main(env, cwd, {publish: async options => {
    assert.equal(options.production, true)
    assert.equal(options.dryRun, false)
    assert.equal(options.expectedDevSha, merged)
    assert.equal(typeof options.onTiming, 'function')
    assert.equal(options.maxAttempts, 1)
    assert.equal(options.environment.AWS_SECRET_ACCESS_KEY, undefined)
    assert.equal(options.imageUploadEnvironment.AWS_SECRET_ACCESS_KEY, 'isolated')
    assert.match(options.siteValidationCommands.en.join(' '), /check:localization-input-inventory.*validate-generated-sidebars.*validate-revision-inventory.*replay-cloud-pages.*build:en.*check-broken-links/)
    assert.match(options.siteValidationCommands['zh-CN'].join(' '), /check:localization-input-inventory.*validate-generated-sidebars.*build:zh-CN.*check-broken-links/)
    return {masterSha: env.TOOLING_SHA, baseSha: merged, status: 'published', remoteState: 'known',
      enCommitSha: en, zhCommitSha: zh, resultSha: zh, commitShas: [en, zh], route: 'mixed'}
  }})
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(env.RUNNER_TEMP, 'publication.json'))), {
    schema_version: 1, repository: 'zilliztech/zdoc', event: 'push', workflow_path: workflow,
    run_id: '12', run_attempt: '1', head_sha: env.GITHUB_SHA, master_sha: env.TOOLING_SHA,
    mode: 'git', toc_source: 'git', status: 'published', dev_baseline_sha: merged,
    en_commit_sha: en, zh_commit_sha: zh, result_sha: zh,
  })
  assert.equal(fs.readFileSync(env.GITHUB_OUTPUT, 'utf8'), 'published=true\n')
})

test('already-synced catch-up validates in shadow without credentials or a publication claim', async t => {
  const {cwd, git, env} = fixture(t)
  git('push', 'origin', 'master:dev')
  env.DEV_SHA = env.TOOLING_SHA
  env.GUIDES_PUBLISH_MODE = 'shadow'
  await assert.rejects(main({...env, IMAGE_BED_URL: ''}, cwd), /explicit HTTPS/)
  await assert.rejects(main({...env, ZH_CN_IMAGE_BED_URL: 'http://example.com'}, cwd), /explicit HTTPS/)
  env.AWS_ACCESS_KEY_ID = 'ignored'
  await main(env, cwd, {publish: async options => {
    assert.equal(options.dryRun, true)
    assert.deepEqual(options.imageUploadEnvironment, {})
    assert.equal(options.environment.AWS_ACCESS_KEY_ID, undefined)
    return {status: 'dry_run', remoteState: 'known', resultSha: env.GITHUB_SHA, masterSha: env.TOOLING_SHA, baseSha: env.DEV_SHA}
  }})
  assert.equal(fs.existsSync(path.join(env.RUNNER_TEMP, 'publication.json')), false)
  assert.equal(fs.existsSync(env.GITHUB_OUTPUT), false)
  assert.ok(fs.existsSync(path.join(env.RUNNER_TEMP, 'guides-checks/shadow-diff.txt')))
  assert.match(fs.readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8'), /shadow.*dry_run/)
})

test('manual, foreign, stale or inconclusive results cannot create publication evidence', t => {
  const {env} = fixture(t)
  for (const override of [{GITHUB_RUN_ATTEMPT: '2'}, {GITHUB_EVENT_NAME: 'workflow_dispatch'},
    {GITHUB_WORKFLOW_REF: 'fake'}, {GITHUB_REF_PROTECTED: 'false'}, {GITHUB_REPOSITORY: 'a/fork'},
    {GUIDES_TOC_SOURCE: 'feishu'}, {GUIDES_PUBLISH_MODE: 'fetch'}]) {
    assert.throws(() => identity({...env, ...override}), /Automatic Guides/)
  }
  const run = identity(env)
  const input = {remoteState: 'known', masterSha: env.TOOLING_SHA, baseSha: env.DEV_SHA}
  for (const status of ['skipped', 'no_changes']) assert.equal(receipt(run, env.DEV_SHA, {...input, status}), null)
  for (const change of [{remoteState: 'unknown'}, {baseSha: en}, {masterSha: zh}, {failure: {code: 'REMOTE_STATE_UNKNOWN'}}]) {
    assert.throws(() => receipt(run, env.DEV_SHA, {...input, ...change, status: 'published'}), /stopped/)
  }
  const published = {...input, status: 'published', resultSha: zh, zhCommitSha: zh, commitShas: [zh]}
  assert.equal(receipt(run, env.DEV_SHA, published).en_commit_sha, null)
  assert.throws(() => receipt({...run, mode: 'shadow'}, env.DEV_SHA, published), /Unexpected/)
})

test('only the trusted upstream and reviewed tracking branch may prepare a shared build', t => {
  const {cwd} = fixture(t)
  const source = path.join(cwd, 'shared-docs/guides/source.yaml')
  fs.mkdirSync(path.dirname(source), {recursive: true})
  fs.writeFileSync(source, 'repository: https://github.com/milvus-io/milvus-docs\ntrack: v3.0.x\n')
  assert.equal(prepareMilvusRepo(cwd, cwd, options => {
    assert.equal(options.track, 'v3.0.x')
    assert.equal(options.repository, 'https://github.com/milvus-io/milvus-docs.git')
    return {status: 'ready'}
  }), path.join(cwd, 'guides-upstream'))
  assert.throws(() => prepareMilvusRepo(cwd, cwd, () => ({status: 'unavailable'})), /Missing shared/)
  fs.writeFileSync(source, 'repository: https://example.org/fake\ntrack: v3.0.x\n')
  assert.throws(() => prepareMilvusRepo(cwd, cwd, () => assert.fail()), /Invalid shared/)
})
