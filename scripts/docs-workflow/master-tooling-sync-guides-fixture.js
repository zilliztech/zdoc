'use strict'

const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const yaml = require('js-yaml')

const workflow = '.github/workflows/sync-master-tooling-to-dev.yml'
const configuration = yaml.load(fs.readFileSync(path.resolve(__dirname, '../..', workflow), 'utf8'))
const {steps} = configuration.jobs.sync
const watermark = 'generated/guides-publish-state.json'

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

module.exports = {workflow, configuration, steps, watermark, fixture}
