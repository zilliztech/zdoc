'use strict'

const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const workflow = '.github/workflows/sync-master-tooling-to-dev.yml'
const repository = 'zilliztech/zdoc'
const upstream = 'https://github.com/milvus-io/milvus-docs'
const uploadKeys = ['AWS_BUCKET', 'AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY']

function sha(value, label) {
  if (!/^[a-f0-9]{40}$/.test(value || '')) throw new Error(`Invalid ${label}`)
  return value
}

// Resolve this inside docs-production-dev. The event head identifies the
// workflow run, whereas masterSha may cover several subsequent reviewed PRs.
function identity(env) {
  if (env.GITHUB_REPOSITORY !== repository || env.GITHUB_REF !== 'refs/heads/master' ||
      env.GITHUB_REF_PROTECTED !== 'true' || !['push', 'schedule'].includes(env.GITHUB_EVENT_NAME) ||
      env.GITHUB_WORKFLOW_REF !== `${repository}/${workflow}@refs/heads/master` ||
      !/^[1-9]\d*$/.test(env.GITHUB_RUN_ID || '') || env.GITHUB_RUN_ATTEMPT !== '1') {
    throw new Error('Automatic Guides publication requires an original protected master run')
  }
  if (!['git', 'shadow'].includes(env.GUIDES_PUBLISH_MODE) || env.GUIDES_TOC_SOURCE !== 'git') {
    throw new Error('Automatic Guides publication requires Git TOC and an explicit publish mode')
  }
  return {
    schema_version: 1, repository, workflow_path: workflow, event: env.GITHUB_EVENT_NAME,
    run_id: env.GITHUB_RUN_ID, run_attempt: env.GITHUB_RUN_ATTEMPT,
    head_sha: sha(env.GITHUB_SHA, 'workflow head'), master_sha: sha(env.TOOLING_SHA, 'master'),
    mode: env.GUIDES_PUBLISH_MODE, toc_source: env.GUIDES_TOC_SOURCE,
  }
}

function syncedBaseline(env, run, git) {
  const original = sha(env.DEV_SHA, 'pre-sync dev')
  const current = sha(git('rev-parse', 'refs/remotes/origin/dev'), 'post-sync dev')
  if (git('rev-parse', 'HEAD') !== run.master_sha) throw new Error('Wrong Guides tooling checkout')
  git('merge-base', '--is-ancestor', run.head_sha, run.master_sha)
  git('merge-base', '--is-ancestor', run.master_sha, current)
  if (env.CANDIDATE_SHA) {
    const candidate = sha(env.CANDIDATE_SHA, 'reviewed sync candidate')
    if (git('show', '-s', '--format=%P', current) !== `${original} ${candidate}`) {
      throw new Error('Expected the exact validated sync merge on dev')
    }
  } else if (original !== current) {
    throw new Error('Already-synchronized dev changed while the queue was held')
  }
  return current
}

function validation(site) {
  const dir = 'tmp/guides-validation'
  const log = `${dir}/${site}.log`
  return [
    'pnpm check:localization-input-inventory',
    `node scripts/validate-generated-sidebars.js --site ${site}`,
    ...(site === 'en' ? [
      'pnpm docs-tooling validate-revision-inventory --site en',
      'node --test scripts/docs-workflow/replay-cloud-pages.test.js',
    ] : []),
    `mkdir -p ${dir} && pnpm build:${site} 2>&1 | tee ${log}`,
    `pnpm docs-tooling check-broken-links --site ${site} --log ${log} --output ${dir}/${site}.md`,
    `mkdir -p "$RUNNER_TEMP/guides-checks" && cp ${dir}/${site}.json "$RUNNER_TEMP/guides-checks/"`,
  ]
}

function prepareMilvusRepo(root, temp, prepare) {
  const yaml = require('js-yaml')
  const source = yaml.load(fs.readFileSync(path.join(root, 'shared-docs/guides/source.yaml'), 'utf8'))
  if (![upstream, upstream + '.git'].includes(source.repository) || !source.track) {
    throw new Error('Invalid shared Guides upstream')
  }
  const out = path.join(temp, 'guides-upstream')
  const status = prepare({
    repository: upstream + '.git', track: source.track, out,
    statusFile: path.join(temp, 'guides-upstream.json'),
  })
  if (status.status !== 'ready') throw new Error('Missing shared Guides upstream tracking branch')
  return out
}

function receipt(run, dev, result) {
  if (result.failure || result.remoteState !== 'known' ||
      result.masterSha !== run.master_sha || result.baseSha !== dev) {
    throw new Error(`Guides publication stopped: ${result.failure?.code || result.remoteState} ${result.failure?.message || ''}`)
  }
  if (['skipped', 'no_changes'].includes(result.status) ||
      (run.mode === 'shadow' && result.status === 'dry_run')) return null
  if (run.mode !== 'git' || result.status !== 'published' || result.resultSha !== result.commitShas.at(-1)) {
    throw new Error('Unexpected Guides publisher result')
  }
  return {
    ...run, status: result.status, dev_baseline_sha: dev, result_sha: sha(result.resultSha, 'result'),
    en_commit_sha: result.enCommitSha == null ? null : sha(result.enCommitSha, 'English commit'),
    zh_commit_sha: result.zhCommitSha == null ? null : sha(result.zhCommitSha, 'Chinese commit'),
  }
}

async function main(env = process.env, root = process.cwd(), deps = {}) {
  const run = identity(env)
  const dryRun = run.mode === 'shadow'
  // Keep storage credentials out of upstream clone, compiler and build subprocesses.
  const imageUploadEnvironment = {}
  for (const key of uploadKeys) {
    if (!dryRun && env[key]) imageUploadEnvironment[key] = env[key]
    delete env[key]
  }
  const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8', env}).trim()
  const dev = syncedBaseline(env, run, git)
  const {validateImageBaseUrl} = require('../../packages/docs-tooling/src/lark/sharedImageUploader')
  const enImageBaseUrl = validateImageBaseUrl(env.IMAGE_BED_URL)
  const zhImageBaseUrl = validateImageBaseUrl(env.ZH_CN_IMAGE_BED_URL)
  const publish = deps.publish || require('./pure-git-guides-publish').publishPureGitGuides
  const result = await publish({
    production: true, repositoryRoot: root, dependencyRoot: root, runnerTemp: env.RUNNER_TEMP,
    remote: 'origin', targetBranch: 'dev', expectedDevSha: dev, masterSha: run.master_sha,
    environment: env, runId: run.run_id, dryRun, maxAttempts: 1, imageUploadEnvironment,
    enImageBaseUrl, zhImageBaseUrl,
    prepareMilvusRepo: () => prepareMilvusRepo(root, env.RUNNER_TEMP, require('./guides-shared-sources').prepareUpstream),
    onTiming: event => console.info('[guides-timing]', JSON.stringify(event)),
    siteValidationCommands: {en: validation('en'), 'zh-CN': validation('zh-CN')},
  })
  fs.appendFileSync(env.GITHUB_STEP_SUMMARY, [
    `### Guides (${run.mode}) — ${result.status}`, '',
    `Route: ${result.route}, diff base: ${result.diffBaseSource} (${result.baseMasterSha || 'initialization'})`,
    'Remote state ' + result.remoteState + ', candidate commits ' + (result.commitShas?.join(', ') || 'none'),
    `Master: ${run.master_sha}, dev baseline: ${dev}, result: ${result.resultSha || 'none'}`, '',
  ].join('\n'))
  const evidence = receipt(run, dev, result)
  if (dryRun && result.status === 'dry_run') {
    // The unpublished candidate is local to this runner. Preserve object IDs
    // and paths for comparison, separately from authenticated write receipts.
    const checks = path.join(env.RUNNER_TEMP, 'guides-checks')
    fs.mkdirSync(checks, {recursive: true})
    const changes = git('diff', '--no-renames', '--raw', '--no-abbrev', dev, sha(result.resultSha, 'shadow candidate'), '--')
    fs.writeFileSync(path.join(checks, 'shadow-diff.txt'), changes + '\n', {flag: 'wx'})
  }
  if (evidence) {
    fs.writeFileSync(path.join(env.RUNNER_TEMP, 'publication.json'), JSON.stringify(evidence, null, 2) + '\n', {flag: 'wx'})
    fs.appendFileSync(env.GITHUB_OUTPUT, 'published=true\n')
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}

module.exports = {identity, syncedBaseline, validation, prepareMilvusRepo, receipt, main}
