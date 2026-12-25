'use strict'

const assert = require('node:assert/strict')
const {execFileSync, spawnSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')
const {identity, main, prepareMilvusRepo, receipt, validation} = require('./master-tooling-sync-guides')

const workflow = '.github/workflows/sync-master-tooling-to-dev.yml'
const configuration = yaml.load(fs.readFileSync(path.resolve(__dirname, '../..', workflow), 'utf8'))
const {steps} = configuration.jobs.sync
const refs = steps.find(step => step.id === 'refs').run
const checkStep = steps.find(step => step.id === 'guides_current')
const controller = 'scripts/docs-workflow/master-tooling-sync-guides.js'
const contract = 'deploy/contracts/master-tooling-sync.json'
const watermark = 'generated/guides-publish-state.json'
const en = 'e'.repeat(40)
const zh = 'a'.repeat(40)

function fixture(t, sources = []) {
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
  for (const source of sources) {
    const file = path.resolve(__dirname, '../..', source)
    fs.mkdirSync(path.dirname(path.join(cwd, source)), {recursive: true})
    fs.copyFileSync(file, path.join(cwd, source))
  }
  git('add', '.')
  git('commit', '--allow-empty', '-m', 'event')
  env.GITHUB_SHA = git('rev-parse', 'HEAD')
  git('branch', 'dev')
  git('commit', '--allow-empty', '-m', 'queued change')
  env.TOOLING_SHA = git('rev-parse', 'HEAD')
  git('push', 'origin', 'master', 'dev')
  env.DEV_SHA = env.GITHUB_SHA
  return {git, cwd, env, bare}
}

// Copy only the checked-in pre-install tooling into an isolated, dependency-free checkout.
function currentFixture(t, {omitContract = false} = {}) {
  const {git, cwd, env, bare} = fixture(t, [
    workflow, controller, 'scripts/docs-workflow/master-tooling-sync.js',
    'scripts/docs-workflow/sync-derived-paths.js',
    'scripts/docs-workflow/master-tooling-sync-guides-state.js',
    'packages/docs-tooling/src/lark/sharedImageUploader.js',
    ...(omitContract ? [] : [contract]),
  ])
  env.NODE_OPTIONS = '--no-global-search-paths'
  const state = {
    schema_version: 1, last_published_master_sha: env.TOOLING_SHA, dev_baseline_sha: env.TOOLING_SHA,
    route: 'mixed', updated_at: '2026-12-21T00:00:00Z',
    sites: {en: {affected: true, published: true, toc_tree_sha256: 'b'.repeat(64)},
      'zh-CN': {affected: false, published: false}},
  }
  function sync(payload, mode = '100644') {
    git('switch', 'dev')
    git('merge', '--ff-only', env.TOOLING_SHA)
    if (payload !== undefined) {
      const file = path.join(cwd, watermark)
      const bytes = typeof payload === 'string' ? payload : JSON.stringify(payload)
      fs.mkdirSync(path.dirname(file), {recursive: true})
      fs.rmSync(file, {force: true})
      if (mode === '120000') fs.symlinkSync('../unexpected', file)
      else fs.writeFileSync(file, bytes, {mode: mode === '100755' ? 0o755 : 0o644})
      git('add', watermark)
      git('commit', '-m', 'publication state')
    }
    git('push', 'origin', 'dev')
    env.DEV_SHA = git('rev-parse', 'HEAD')
    git('switch', '--detach', env.TOOLING_SHA)
  }
  function check(expected, overrides = {}, command = 'node ' + controller + ' --check-current') {
    const remoteRefs = () => git('--git-dir', bare, 'show-ref')
    const before = remoteRefs()
    fs.writeFileSync(env.GITHUB_OUTPUT, '')
    fs.writeFileSync(env.GITHUB_STEP_SUMMARY, '')
    const result = spawnSync('bash', ['-c', command], {cwd, env: {...env, ...overrides}, encoding: 'utf8'})
    assert.equal(remoteRefs(), before)
    for (const pathName of ['publication.json', 'guides-checks', 'guides-upstream']) {
      assert.equal(fs.existsSync(path.join(env.RUNNER_TEMP, pathName)), false)
    }
    const output = fs.readFileSync(env.GITHUB_OUTPUT, 'utf8')
    const summary = fs.readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8')
    if (expected instanceof RegExp) {
      assert.notEqual(result.status, 0)
      assert.match(result.stderr, expected)
      assert.equal(output, '')
    } else {
      assert.equal(result.status, 0, result.stderr)
      assert.equal(output, 'current=' + expected + '\n')
    }
    if (expected === true) {
      assert.match(summary, /already published/i)
      assert.ok(summary.includes(env.TOOLING_SHA) && summary.includes(env.DEV_SHA))
    } else assert.equal(summary, '')
  }
  return {git, cwd, env, state, sync, check}
}

test('only the existing serialized sync job can invoke the opt-in post-merge publisher', () => {
  assert.deepEqual(Object.keys(configuration.jobs), ['sync'])
  assert.deepEqual(configuration.concurrency, {group: 'docs-production-dev', queue: 'max'})
  assert.equal(configuration.jobs.sync.env.GUIDES_PUBLISH_MODE, "${{ vars.GUIDES_PUBLISH_MODE || 'fetch' }}")
  const automatic = "steps.refs.outputs.guides == 'true' && steps.bootstrap.outputs.bootstrapped == 'true'"
  const pending = "steps.guides_current.outputs.current != 'true'"
  assert.ok(steps.indexOf(checkStep) > steps.findIndex(step => step.id === 'inspect'))
  assert.equal(checkStep.if, automatic + " && env.GUIDES_PUBLISH_MODE == 'git' && steps.inspect.outputs.needs_sync == 'false'")
  assert.deepEqual(checkStep.env, {
    GH_TOKEN: '', TOOLING_SHA: '${{ steps.refs.outputs.tooling_sha }}', DEV_SHA: '${{ steps.refs.outputs.dev_sha }}',
    IMAGE_BED_URL: '${{ vars.IMAGE_BED_URL }}', ZH_CN_IMAGE_BED_URL: '${{ vars.ZH_CN_IMAGE_BED_URL }}',
  })
  assert.equal(checkStep.run, 'node ' + controller + ' --check-current')
  for (const name of ['Install candidate tooling', 'Set up Node.js']) {
    const setup = steps.find(step => step.name === name)
    assert.ok(steps.indexOf(checkStep) < steps.indexOf(setup))
    assert.equal(setup.if, "(steps.inspect.outputs.needs_sync == 'true' || (" + automatic + ')) && ' + pending)
  }
  const index = steps.findIndex(step => step.id === 'guides')
  assert.ok(index > steps.findIndex(step => step.name === 'Recheck dev identity and merge the validated PR'))
  // A missing output (fresh merge or skipped check) must still install and publish.
  for (const step of [steps[index - 1], steps[index]]) assert.equal(step.if, automatic + ' && ' + pending)
  assert.match(steps[index - 1].run, /git fetch --no-tags origin dev[\s\S]*git switch --detach "\$TOOLING_SHA"[\s\S]*pnpm install --frozen-lockfile/)
  assert.equal(steps[index].run, 'node ' + controller)
  assert.doesNotMatch(JSON.stringify(steps[index]), /FEISHU|APP_SECRET|APP_ID|SPACE_ID/)
  for (const key of ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY']) {
    assert.match(steps[index].env[key], /env.GUIDES_PUBLISH_MODE == 'git' && secrets\./)
  }
  assert.equal(steps[index + 1].if, "steps.guides.outputs.published == 'true'")
  assert.equal(steps[index + 1].with.name, 'guides-git-publication-${{ github.run_id }}-${{ github.run_attempt }}')
  assert.equal(steps[index + 1].with.path, '${{ runner.temp }}/publication.json')
  assert.equal(steps[index + 2].if, "always() && steps.guides.outcome != 'skipped' && steps.refs.outputs.guides == 'true'")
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

test('push and schedule prove a later published master before install and qualify as no-write', async t => {
  const {syncDisposition, syncId} = (await import('../../packages/docs-tooling/src/shared-docs/adapters/updates/git-publisher.js')).default
  const {git, cwd, env, sync, state, check} = currentFixture(t)
  sync(state)
  for (const event of ['push', 'schedule']) {
    env.GITHUB_EVENT_NAME = event
    git('switch', '--detach', env.GITHUB_SHA)
    for (const [id, expected] of [['refs', 'guides=true'], ['bootstrap', 'bootstrapped=true'], ['inspect', 'needs_sync=false']]) {
      fs.writeFileSync(env.GITHUB_OUTPUT, '')
      execFileSync('bash', ['-c', steps.find(step => step.id === id).run], {cwd, env, stdio: 'pipe'})
      const output = fs.readFileSync(env.GITHUB_OUTPUT, 'utf8').trim().split('\n')
      assert.ok(output.includes(expected))
      if (id === 'refs') assert.deepEqual(output, [expected, 'tooling_sha=' + env.TOOLING_SHA, 'dev_sha=' + env.DEV_SHA])
    }
    assert.notEqual(env.TOOLING_SHA, env.GITHUB_SHA)
    assert.equal(git('rev-parse', 'HEAD'), env.TOOLING_SHA)
    check(true, {}, checkStep.run)
    const repository = {id: 660446555}, actor = {id: 123}
    const run = {id: Number(env.GITHUB_RUN_ID), workflow_id: syncId, path: workflow, head_sha: env.GITHUB_SHA,
      repository, head_repository: repository, head_branch: 'master', run_attempt: 1, actor, triggering_actor: actor,
      event, status: 'completed', conclusion: 'success'}
    const job = {name: configuration.jobs.sync.name, head_sha: run.head_sha, run_id: run.id, run_attempt: 1,
      status: 'completed', conclusion: 'success', steps: steps.map(({id, name}) => ({
        name, conclusion: ['refs', 'bootstrap', 'inspect', 'guides_current'].includes(id) ? 'success' : 'skipped',
      }))}
    assert.equal(syncDisposition(run, [job]), 'no-write')
  }
})

test('an initial or lagging dev watermark still requires publication even after tooling sync', t => {
  const {cwd, env, sync, state, check} = currentFixture(t)
  sync()
  fs.mkdirSync(path.dirname(path.join(cwd, watermark)), {recursive: true})
  fs.writeFileSync(path.join(cwd, watermark), JSON.stringify(state))
  check(false)
  fs.unlinkSync(path.join(cwd, watermark))
  sync({...state, last_published_master_sha: env.GITHUB_SHA, dev_baseline_sha: env.GITHUB_SHA})
  check(false)
})

test('a current watermark must authenticate as a regular file with both site declarations and valid history', t => {
  const {env, git, sync, state, check} = currentFixture(t)
  const otherDev = git('commit-tree', 'HEAD^{tree}', '-p', env.TOOLING_SHA, '-m', 'other dev history')
  git('tag', '-a', 'baseline', '-m', 'not a commit', env.TOOLING_SHA)
  const badState = /Guides publish state/
  for (const [payload, error, mode] of [
    [state, /state file type/, '100755'], [state, /state file type/, '120000'],
    ['{', badState], [{...state, schema_version: 2}, badState],
    [{...state, last_published_master_sha: 'HEAD'}, /last_published_master_sha/],
    [{...state, dev_baseline_sha: 'abc'}, /dev_baseline_sha/],
    [{...state, dev_baseline_sha: env.GITHUB_SHA}, badState],
    [{...state, dev_baseline_sha: otherDev}, badState],
    [{...state, dev_baseline_sha: git('rev-parse', 'baseline')}, badState],
    [{...state, last_published_master_sha: otherDev}, badState],
    [{...state, last_published_master_sha: en}, badState],
    [{...state, route: 'tooling-only'}, badState], [{...state, updated_at: 'invalid'}, badState],
    [{...state, sites: {en: state.sites.en}}, badState],
    [{...state, sites: {...state.sites, en: {...state.sites.en, toc_tree_sha256: 'abc'}}}, badState],
    [{...state, sites: {...state.sites, 'zh-CN': {affected: false, published: true}}}, badState],
  ]) {
    sync(payload, mode)
    check(error)
  }
})

for (const field of ['updated_at', 'toc_tree_sha256']) {
  test('a matching watermark rejects array coercion of ' + field, t => {
    const {sync, state, check} = currentFixture(t)
    const target = field === 'updated_at' ? state : state.sites.en
    target[field] = [target[field]]
    sync(state)
    check(/Invalid Guides publish state metadata/)
  })
}

for (const [list, entry] of [['devOwnedPaths', null], ['masterAuthoritativePaths', 'content/unsafe\nname']]) {
  test('a matching watermark cannot hide an invalid entry in ' + list, t => {
    const {cwd, env, git, sync, state, check} = currentFixture(t)
    const file = path.join(cwd, contract)
    const ownership = JSON.parse(fs.readFileSync(file, 'utf8'))
    ownership[list].push(entry)
    fs.writeFileSync(file, JSON.stringify(ownership))
    git('commit', '-m', 'malformed ownership', '--', contract)
    env.TOOLING_SHA = git('rev-parse', 'HEAD')
    git('push', 'origin', 'master')
    sync({...state, last_published_master_sha: env.TOOLING_SHA, dev_baseline_sha: env.TOOLING_SHA})
    check(/selected master ownership contract/)
  })
}

test('both production path lists reject malformed entries while the offline reader preserves fallback', () => {
  const {createGuidesStateReader} = require('./master-tooling-sync-guides-state')
  const valid = {devOwnedPaths: ['content'], masterAuthoritativePaths: ['content/home.md']}
  let ownership = valid
  const reader = createGuidesStateReader(() => ({status: 0, stdout: JSON.stringify(ownership)}))
  assert.deepEqual(reader.requireProductionOwnership('.', en), valid)
  for (const list of Object.keys(valid)) {
    for (const entry of [null, 1, ['content'], '', '  ', '.', './', '/absolute', 'a/../b', 'a\\..\\b',
      'a\0b', 'a\tb', 'a\x7fb', './' + valid[list][0] + '/']) {
      ownership = {...valid, [list]: [...valid[list], entry]}
      assert.throws(() => reader.requireProductionOwnership('.', en), /selected master ownership contract/, JSON.stringify(ownership))
    }
  }
  ownership = {}
  assert.throws(() => reader.requireProductionOwnership('.', en), /selected master ownership contract/)
  assert.deepEqual(reader.loadOwnershipContractFromCommit('.', en), {devOwnedPaths: undefined, masterAuthoritativePaths: undefined})
})

test('a matching state cannot bypass run identity, checkout, input validation or an unexpected candidate', t => {
  const {env, git, sync, state, check} = currentFixture(t)
  check(/merge-base/)
  sync(state)
  for (const override of [{GITHUB_EVENT_NAME: 'workflow_dispatch'}, {GITHUB_RUN_ATTEMPT: '2'},
    {GITHUB_REF: 'refs/heads/dev'}, {GITHUB_REF_PROTECTED: 'false'}, {GITHUB_WORKFLOW_REF: 'other'},
    {GUIDES_TOC_SOURCE: 'feishu'}, {GUIDES_PUBLISH_MODE: 'fetch'}, {GUIDES_PUBLISH_MODE: 'shadow'}]) {
    check(/Automatic Guides|Git mode/, override)
  }
  check(/candidate/, {CANDIDATE_SHA: env.TOOLING_SHA})
  check(/explicit HTTPS/, {IMAGE_BED_URL: ''})
  check(/explicit HTTPS/, {ZH_CN_IMAGE_BED_URL: 'http://images.invalid'})
  check(/merge-base/, {GITHUB_SHA: env.DEV_SHA})
  check(/Wrong Guides tooling checkout/, {TOOLING_SHA: env.GITHUB_SHA})
  for (const args of ['--unknown', '--check-current --other']) check(/Usage/, {}, 'node ' + controller + ' ' + args)
  git('remote', 'set-url', 'origin', path.join(env.RUNNER_TEMP, 'missing.git'))
  check(/fetch|remote repository/)
})

test('the precheck refreshes dev and stops on drift even with a matching local tracking ref', t => {
  const {env, git, sync, state, check} = currentFixture(t)
  sync(state)
  check(true)
  const original = env.DEV_SHA
  git('switch', 'dev')
  git('commit', '--allow-empty', '-m', 'later dev')
  git('push', 'origin', 'dev')
  git('switch', '--detach', env.TOOLING_SHA)
  git('update-ref', 'refs/remotes/origin/dev', original)
  check(/dev changed/)
})

test('a Git read error on the dev watermark cannot bootstrap or claim success', t => {
  const {cwd, env, git, sync, state, check} = currentFixture(t)
  sync(state)
  const blob = git('rev-parse', env.DEV_SHA + ':' + watermark)
  fs.renameSync(path.join(cwd, '.git/objects', blob.slice(0, 2), blob.slice(2)), path.join(env.RUNNER_TEMP, 'unreadable'))
  check(/fatal|bad object|unable to read/i)
})

test('selected master must carry the production ownership contract', async t => {
  const {cwd, env, sync, state, check} = currentFixture(t, {omitContract: true})
  sync(state)
  fs.mkdirSync(path.dirname(path.join(cwd, contract)), {recursive: true})
  fs.copyFileSync(path.resolve(__dirname, '../..', contract), path.join(cwd, contract))
  check(/selected master ownership contract/)

  // The full publisher reports the authenticated diff base even when ownership stops planning.
  const {publishPureGitGuides} = require('./pure-git-guides-publish')
  const result = await publishPureGitGuides({
    production: true, dryRun: true, repositoryRoot: cwd, runnerTemp: env.RUNNER_TEMP,
    masterSha: env.TOOLING_SHA, expectedDevSha: env.DEV_SHA,
  })
  assert.equal(result.failure.code, 'GUIDES_PLAN_FAILED')
  assert.match(result.failure.message, /selected master ownership contract/)
  assert.equal(result.diffBaseSource, 'publish_state')
  assert.equal(result.baseMasterSha, env.TOOLING_SHA)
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

test('only the temporary English build opts out of persistent cache writes by default', () => {
  const key = 'DOCUSAURUS_NO_PERSISTENT_CACHE'
  const overrides = (site, env) => validation(site, env).filter(command => command.includes(key))
  for (const env of [{}, {GIT_CONFIG_COUNT: '0'}]) {
    const commands = overrides('en', env)
    assert.equal(commands.length, 1)
    assert.match(commands[0], /DOCUSAURUS_NO_PERSISTENT_CACHE=1 pnpm build:en /)
    assert.deepEqual(overrides('zh-CN', env), [])
  }
  assert.deepEqual(overrides('en', {[key]: ''}), [])
})

test('Feature replay can request site validation with the ambient environment', () => {
  for (const site of ['en', 'zh-CN']) {
    assert.deepEqual(validation(site), validation(site, process.env))
  }
})

test('only the site build reads path history without rename detection and preserves caller Git settings', async t => {
  const {cwd, git, env} = fixture(t)
  git('push', 'origin', 'master:dev')
  env.DEV_SHA = env.TOOLING_SHA
  env.GUIDES_PUBLISH_MODE = 'shadow'
  git('config', 'diff.renames', 'true')
  const bin = path.join(env.RUNNER_TEMP, 'bin')
  fs.mkdirSync(bin)
  fs.writeFileSync(path.join(bin, 'pnpm'), '#!/bin/sh\necho "$1 $(git config --get diff.renames)"\n', {mode: 0o755})
  env.PATH = bin + path.delimiter + env.PATH
  const temp = env.RUNNER_TEMP
  for (const configured of [false, true]) {
    env.RUNNER_TEMP = fs.mkdtempSync(path.join(temp, 'validation-'))
    if (configured) Object.assign(env, {GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'diff.renames', GIT_CONFIG_VALUE_0: 'copies'})
    await main(env, cwd, {publish: async options => {
      for (const site of ['en', 'zh-CN']) {
        const commands = options.siteValidationCommands[site]
        const builds = commands.filter(command => command.includes(`pnpm build:${site} `))
        assert.equal(builds.length, 1)
        const output = execFileSync('bash', ['-eo', 'pipefail', '-c', builds[0]], {cwd, env: options.environment, encoding: 'utf8'})
        assert.equal(output.trim().split('\n').at(-1), `build:${site} ${configured ? 'copies' : 'false'}`)
        assert.ok(commands.every(command => command === builds[0] || !command.includes('GIT_CONFIG_')))
      }
      assert.equal(git('config', '--get', 'diff.renames'), configured ? 'copies' : 'true')
      return {status: 'dry_run', remoteState: 'known', resultSha: env.GITHUB_SHA, masterSha: env.TOOLING_SHA, baseSha: env.DEV_SHA}
    }})
  }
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

// Use separate merge parents, as GitHub does even when both trees are equal.
function renderFixture(t) {
  const {hashSnapshot} = require('../../packages/docs-tooling/src/lark/sourceCompleteness')
  const {git, cwd, env} = fixture(t)
  const files = {
    state: watermark,
    snapshot: 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json',
    publication: 'generated/zh-CN/manifests/localized-pages/guides/_publication.json',
    receipt: 'generated/zh-CN/manifests/localized-pages/guides/demo.json',
    body: 'content/zh-CN/guides/tutorials/demo.md',
  }
  const commit = (tree, ...parents) => git('commit-tree', tree, ...parents.flatMap(p => ['-p', p]), '-m', 'test')
  const tree = git('rev-parse', 'HEAD^{tree}')
  const master = env.TOOLING_SHA
  const original = env.DEV_SHA
  const candidate = commit(tree, original, master)
  const merged = commit(tree, original, candidate)
  function tip(base, change = () => {}) {
    const date = new Date(base === candidate ? 10 : 20).toISOString()
    const snapshot = {schema_version: 3, generated_at: date, records: [{text: 'demo'}]}
    const data = {
      state: {
        schema_version: 1, last_published_master_sha: master, dev_baseline_sha: base, updated_at: date,
        sites: {en: {affected: false}, 'zh-CN': {
          affected: true, published: true, rebuild_all: false, toc_changed: false, localized_pages: ['demo'],
        }},
      },
      snapshot,
      publication: {schema_version: 1, effective_sha256: hashSnapshot(snapshot)},
      receipt: {schema_version: 1, page: 'demo', inputs: {master_commit: master, dev_commit: base}, outputs: ['demo']},
      body: 'same',
    }
    change(data)
    for (const [name, file] of Object.entries(files)) {
      const target = path.join(cwd, file)
      fs.mkdirSync(path.dirname(target), {recursive: true})
      fs.writeFileSync(target, JSON.stringify(data[name]))
    }
    git('add', '.')
    return commit(git('write-tree'), base)
  }
  const early = tip(candidate)
  return {cwd, git, env, master, original, candidate, merged, early, tip, files}
}

test('early rendering requires the original parents, merge tree, and exact publication except for verified bindings', t => {
  const {assertEquivalent} = require('./master-tooling-sync-guides-prebuild')
  const {cwd, git, master, original, candidate, merged, early, tip, files} = renderFixture(t)
  const final = tip(merged)
  const proof = {master, original, candidate, merged, early, final}
  assert.doesNotThrow(() => assertEquivalent(cwd, proof))
  for (const change of [
    d => { d.body = 'drift' },
    d => { d.state.updated_at = 'invalid' },
    d => { d.state.last_published_master_sha = original },
    d => { d.state.dev_baseline_sha = candidate },
    d => { d.state.sites['zh-CN'].localized_pages = ['other'] },
    d => { d.receipt.inputs.dev_commit = candidate },
    d => { d.receipt.outputs = ['changed'] },
    d => { d.publication.effective_sha256 = 'a'.repeat(64) },
    d => { d.snapshot.records = [] },
  ]) assert.throws(() => assertEquivalent(cwd, {...proof, final: tip(merged, change)}), String(change))
  assert.throws(() => assertEquivalent(cwd, {...proof, original: master}))
  assert.throws(() => assertEquivalent(cwd, {...proof, early: final}))
  const other = git('commit-tree', git('rev-parse', final + '^{tree}'), '-p', original, '-p', candidate, '-m', 'other')
  assert.throws(() => assertEquivalent(cwd, {...proof, merged: other, final: tip(other)}))
  tip(merged)
  git('update-index', '--chmod=+x', files.receipt)
  const mode = git('commit-tree', git('write-tree'), '-p', merged, '-m', 'changed mode')
  assert.throws(() => assertEquivalent(cwd, {...proof, final: mode}))
})

test('early rendering uses local Git, is bound to this run and is consumed once by a clean final commit', async t => {
  const {makeSandbox, seal, restore} = require('./master-tooling-sync-guides-prebuild')
  const {cwd, git, env, candidate, merged, early, tip, files} = renderFixture(t)
  const final = tip(merged)
  git('switch', '--detach', final)
  git('update-ref', 'refs/remotes/origin/dev', merged)
  Object.assign(env, {CANDIDATE_SHA: candidate, VALIDATION_RUN_ID: '12345'})
  env.RUNNER_TEMP = fs.realpathSync(env.RUNNER_TEMP)
  const cache = path.join(env.RUNNER_TEMP, 'guides-prebuild')
  fs.mkdirSync(cache)
  const repo = makeSandbox(cwd, cache, candidate)
  const local = (...args) => execFileSync('git', args, {cwd: repo, encoding: 'utf8', env}).trim()
  assert.equal(local('remote'), 'offline')
  assert.equal(local('remote', 'get-url', '--push', 'offline'), 'disabled://prebuild')
  assert.equal(local('ls-remote', 'offline', 'refs/heads/dev'), candidate + '\trefs/heads/dev')
  assert.equal(git('rev-parse', 'origin/dev'), merged)
  const render = path.join(cache, 'render')
  fs.mkdirSync(render)
  fs.writeFileSync(path.join(render, 'index.html'), 'demo')
  fs.writeFileSync(path.join(render, 'build-provenance.json'), JSON.stringify({site: 'zh-CN', workingTree: 'clean', commit: early}))
  fs.writeFileSync(path.join(cache, 'render.log'), 'original link report\n')
  const digest = seal(cache, env, early)
  const output = path.join(cwd, 'build', 'zh-CN')
  let log = ''
  const reuse = (changes = {}) => restore({root: fs.realpathSync(cwd), cache, env: {...env, GUIDES_RENDER_DIGEST: digest, ...changes}, log: text => {log += text}})
  for (const change of [
    {GUIDES_RENDER_DIGEST: ''}, {GUIDES_RENDER_DIGEST: 'f'.repeat(64)}, {GITHUB_RUN_ID: '34'},
    {GUIDES_PUBLISH_MODE: 'shadow'}, {GITHUB_EVENT_NAME: 'workflow_dispatch'}, {GITHUB_RUN_ATTEMPT: '2'},
    {GITHUB_REF_PROTECTED: 'false'}, {VALIDATION_RUN_ID: '54321'}, {TOOLING_SHA: merged}, {DEV_SHA: merged},
    {CANDIDATE_SHA: merged}, {ZH_CN_IMAGE_BED_URL: 'https://changed.example.org'}, {INKEEP_API_KEY: 'different'},
  ]) assert.equal(reuse(change), false, JSON.stringify(change))
  git('update-ref', 'refs/remotes/origin/dev', candidate)
  assert.equal(reuse(), false)
  git('update-ref', 'refs/remotes/origin/dev', merged)
  fs.appendFileSync(path.join(cwd, files.body), 'dirty')
  assert.equal(reuse(), false)
  fs.writeFileSync(path.join(cwd, files.body), JSON.stringify('same'))
  for (const name of ['.env', 'untracked.md']) {
    const localInput = path.join(cwd, name)
    fs.writeFileSync(localInput, 'untracked')
    assert.equal(reuse(), false)
    fs.unlinkSync(localInput)
  }
  for (const file of ['render.log', 'render/index.html', 'proof.json']) {
    const target = path.join(cache, file)
    const original = fs.readFileSync(target)
    fs.appendFileSync(target, 'drift')
    assert.equal(reuse(), false, file)
    fs.writeFileSync(target, original)
  }
  const extra = path.join(render, 'extra')
  fs.symlinkSync(path.join(render, 'index.html'), extra)
  assert.equal(reuse(), false)
  fs.unlinkSync(extra)
  assert.equal(fs.existsSync(output), false)
  assert.equal(log, '')
  const {runBuildWithPublicationReadFence} = await import('../build/run-with-publication-read-fence.mjs')
  const build = {
    root: fs.realpathSync(cwd), cwd: path.join(fs.realpathSync(cwd), 'apps/docs'), site: 'zh-CN',
    command: 'docusaurus', args: ['build', '--out-dir', '../../build/zh-CN'],
    env: {...env, GUIDES_RENDER_DIGEST: digest},
    spawnProcess() { throw new Error('normal build started') },
  }
  await assert.rejects(runBuildWithPublicationReadFence({...build, site: 'en'}), /normal build started/)
  await assert.rejects(runBuildWithPublicationReadFence({...build, args: ['start']}), /normal build started/)
  await assert.rejects(runBuildWithPublicationReadFence({...build, env}), /normal build started/)
  await runBuildWithPublicationReadFence(build)
  assert.match(fs.readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8'), /Chinese Guides.*reused.*same run/)
  assert.equal(fs.readFileSync(path.join(output, 'index.html'), 'utf8'), 'demo')
  assert.equal(fs.existsSync(path.join(output, 'build-provenance.json')), false)
  assert.equal(reuse(), false)
  assert.equal(git('rev-parse', 'HEAD'), final)
})

test('early rendering is confined to Git mode during the dispatched validation, without writer credentials', () => {
  const dispatch = steps.find(step => step.id === 'validation')
  const post = steps.find(step => step.id === 'guides')
  const body = dispatch.run
  assert.match(body, /gh workflow run[\s\S]*-f publish=false[\s\S]*run_id=%s[\s\S]*env -i[\s\S]*master-tooling-sync-guides-prebuild\.js &[\s\S]*gh run view/)
  assert.match(body, /"\$AUTO_GUIDES" == true && "\$GUIDES_PUBLISH_MODE" == git/)
  assert.match(body, /trap stop_prebuild EXIT/)
  assert.match(body, /success \]\]; then break; fi[\s\S]*wait "\$prebuild_pid"[\s\S]*render_digest=/)
  const isolated = body.slice(body.indexOf('env -i'), body.indexOf('master-tooling-sync-guides-prebuild.js &'))
  assert.doesNotMatch(isolated, /GH_TOKEN|GITHUB_TOKEN|GITHUB_ENV|GITHUB_OUTPUT|AWS_|secrets\.|APP_SECRET/)
  assert.match(isolated, /GIT_ALLOW_PROTOCOL=file/)
  assert.equal(dispatch.env.AUTO_GUIDES, '$' + '{{ steps.refs.outputs.guides }}')
  assert.equal(post.env.GUIDES_RENDER_DIGEST, '$' + '{{ steps.validation.outputs.render_digest }}')
  assert.equal(post.env.VALIDATION_RUN_ID, '$' + '{{ steps.validation.outputs.run_id }}')
  assert.equal(spawnSync('bash', ['-n'], {input: body}).status, 0)
})

test('early rendering never requests an English, manual, shadow or unpinned publication', async t => {
  const {prebuild} = require('./master-tooling-sync-guides-prebuild')
  const {git, cwd, env} = fixture(t)
  const run = async (overrides = {}, publish = () => assert.fail('unexpected dry run')) =>
    prebuild({...env, ...overrides}, cwd, publish)
  env.VALIDATION_RUN_ID = '98'
  const commit = name => {
    git('add', '.')
    git('commit', '-m', name)
    return git('rev-parse', 'HEAD')
  }
  fs.mkdirSync(path.join(cwd, 'generated'))
  fs.writeFileSync(path.join(cwd, watermark), JSON.stringify({last_published_master_sha: env.GITHUB_SHA}))
  env.CANDIDATE_SHA = commit('candidate')
  git('switch', '--detach', env.CANDIDATE_SHA)
  for (const overrides of [{GUIDES_PUBLISH_MODE: 'shadow'}, {GITHUB_EVENT_NAME: 'workflow_dispatch'},
    {CANDIDATE_SHA: env.TOOLING_SHA}, {DEV_SHA: '0'.repeat(40)}, {VALIDATION_RUN_ID: ''}]) {
    await assert.rejects(run(overrides))
  }
  assert.equal(await run(), false)
  const page = path.join(cwd, 'localized-docs/zh-CN/guides/pages/demo')
  fs.mkdirSync(page, {recursive: true})
  fs.writeFileSync(path.join(page, 'source.md'), 'demo')
  env.TOOLING_SHA = commit('localized source')
  git('commit', '--allow-empty', '-m', 'exact candidate')
  env.CANDIDATE_SHA = git('rev-parse', 'HEAD')
  let invoked = false
  assert.equal(await run({}, options => {
    invoked = true
    assert.equal(options.dryRun, true)
    assert.equal(options.production, true)
    assert.equal(options.expectedDevSha, env.CANDIDATE_SHA)
    assert.equal(options.remote, 'offline')
    assert.notEqual(options.runnerTemp, env.RUNNER_TEMP)
    assert.equal(options.environment.RUNNER_TEMP, options.runnerTemp)
    assert.equal(options.environment.GITHUB_OUTPUT, undefined)
    assert.equal(options.environment.DOCUSAURUS_NO_PERSISTENT_CACHE, '1')
    assert.equal(options.imageUploadEnvironment, undefined)
    assert.deepEqual(Object.keys(options.siteValidationCommands), ['zh-CN'])
    assert.match(options.siteValidationCommands['zh-CN'].join(' '), /build:zh-CN.*check-broken-links.*render/)
    return {status: 'publish_failed', failure: {code: 'VALIDATION_FAILED'}}
  }), false)
  assert.ok(invoked)
  assert.equal(fs.existsSync(path.join(env.RUNNER_TEMP, 'guides-prebuild/proof.json')), false)
  assert.equal(fs.existsSync(path.join(env.RUNNER_TEMP, 'publication.json')), false)
})

test('validation failure blocks a ready render and prebuild failure leaves the site gate usable', t => {
  const {env, cwd} = fixture(t)
  const step = steps.find(step => step.id === 'validation')
  const bin = path.join(cwd, 'bin')
  fs.mkdirSync(bin)
  function shim(name, body) {
    fs.writeFileSync(path.join(bin, name), '#!/bin/bash\nset -eu\n' + body, {mode: 0o755})
  }
  shim('gh', `case "$1 $2" in
    "workflow run") exit 0 ;;
    "run list") echo 1234 ;;
    "run view")
      if [[ -n "$WAIT_FOR" ]]; then
        for _ in $(seq 1 100); do
          [[ -f "$RUNNER_TEMP/$WAIT_FOR" ]] && break
          /bin/sleep 0.05
        done
        [[ -f "$RUNNER_TEMP/$WAIT_FOR" ]] || { echo 'completed timed_out'; exit 0; }
      fi
      echo "completed $CONCLUSION" ;;
    *) exit 1 ;;
  esac`)
  shim('timeout', 'shift 2; exec "$@"')
  shim('sleep', '/bin/sleep 0.05')
  shim('sha256sum', 'shasum -a 256 "$1"')
  const script = path.join(cwd, 'scripts/docs-workflow/master-tooling-sync-guides-prebuild.js')
  fs.mkdirSync(path.dirname(script), {recursive: true})
  const run = (conclusion, success, enabled = 'true', slow = false) => {
    const temp = fs.mkdtempSync(path.join(env.RUNNER_TEMP, 'dispatch-'))
    const output = path.join(temp, 'output')
    fs.writeFileSync(script, `
      const fs = require('node:fs')
      if (process.env.GH_TOKEN || process.env.AWS_SECRET_ACCESS_KEY || process.env.GITHUB_OUTPUT) process.exit(2)
      if (!${success}) process.exit(1)
      const cache = process.env.RUNNER_TEMP + '/guides-prebuild'
      fs.mkdirSync(cache)
      if (${slow}) {
        process.on('SIGTERM', () => {
          fs.writeFileSync(cache + '/stopped', '')
          process.exit(1)
        })
        fs.writeFileSync(cache + '/started', '')
        setInterval(() => {}, 1000)
      } else {
        fs.writeFileSync(cache + '/proof.json', 'proof')
      }
    `)
    const result = spawnSync('bash', ['-c', step.run], {cwd, encoding: 'utf8', timeout: 12000, env: {
      ...env, TMPDIR: temp, RUNNER_TEMP: temp, GITHUB_OUTPUT: output, PATH: bin + ':' + env.PATH,
      GH_TOKEN: 'test', AWS_SECRET_ACCESS_KEY: 'test', CONCLUSION: conclusion, AUTO_GUIDES: enabled,
      WAIT_FOR: slow ? 'guides-prebuild/started' : conclusion === 'failure' ? 'guides-prebuild/proof.json' : '',
      CANDIDATE_SHA: zh, VALIDATION_WORKFLOW: 'site.yml', SYNC_BRANCH: 'test',
    }})
    assert.equal(result.status, conclusion === 'success' ? 0 : 1, result.stderr)
    if (conclusion === 'failure') assert.ok(fs.existsSync(path.join(temp, 'guides-prebuild/proof.json')))
    if (slow) assert.ok(fs.existsSync(path.join(temp, 'guides-prebuild/stopped')))
    return fs.readFileSync(output, 'utf8')
  }
  assert.match(run('success', true), /^run_id=1234\nrender_digest=[a-f0-9]{64}\n$/)
  assert.equal(run('success', false), 'run_id=1234\n')
  assert.equal(run('success', true, 'false'), 'run_id=1234\n')
  assert.equal(run('failure', true), 'run_id=1234\n')
  assert.equal(run('success', true, 'true', true), 'run_id=1234\n')
})
