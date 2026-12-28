'use strict'

const { createHash } = require('node:crypto')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const { refreshOverviewIssue } = require('./channel-promotion-issue.js')
const { publishOverviewReports } = require('./channel-promotion-reports.js')

const root = path.resolve(__dirname, '../..')
const oid = value => typeof value === 'string' && /^(?!0{40}$)[a-f0-9]{40}$/.test(value)
const positive = n => Number.isSafeInteger(n) && n > 0
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const reports = 'channel-promotion-reports'

function context(env) {
  const repository = env.GITHUB_REPOSITORY
  const runId = Number(env.GITHUB_RUN_ID)
  const attempt = Number(env.GITHUB_RUN_ATTEMPT)
  const master = env.GITHUB_SHA
  if (env.GITHUB_REF !== 'refs/heads/master' || !['schedule', 'workflow_dispatch'].includes(env.GITHUB_EVENT_NAME) ||
      !/^[\w-]+\/[\w-][\w.-]*$/.test(repository) || !oid(master) || !positive(runId) || !positive(attempt)) {
    throw new Error('Unexpected overview execution context')
  }
  return { repository, runId, attempt, master }
}

// Only the read-only job loads application code or inspects publication data.
function scan(options) {
  const { loadTypeScript } = require('../lib/load-typescript.js')
  const load = file => loadTypeScript(path.join(root, 'packages/docs-tooling/src/promotion', file))
  const dev = execFileSync('git', ['rev-parse', '--verify', 'refs/remotes/origin/dev^{commit}'],
    { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  const raw = load('inventory.ts').inventoryCommand(root, ['inventory', '--master', options.master, '--dev', dev])
  return { dev, ...load('overview.ts').overview(JSON.parse(raw), options) }
}

function transport(job, env) {
  const { repository } = context(env)
  if (!env.GH_TOKEN) throw new Error('Missing workflow token')
  return async (method, route, payload) => {
    const issueWrite = job === 'issue' && ((method === 'POST' && route === '/issues') ||
      (method === 'PATCH' && /^\/issues\/[1-9]\d*$/.test(route)))
    const reportWrite = job === 'reports' && (
      (method === 'POST' && ['/git/blobs', '/git/trees', '/git/commits'].includes(route)) ||
      (method === 'POST' && route === '/git/refs' && payload?.ref === 'refs/heads/' + reports) ||
      (method === 'PATCH' && route === '/git/refs/heads/' + reports && payload?.force === false))
    const read = method === 'GET' && /^\/(issues|git)\b/.test(route) && !/[.%\\#]/.test(route)
    if (!(read || issueWrite || reportWrite)) throw new Error('Unexpected overview API operation')
    const response = await fetch('https://api.github.com/repos/' + repository + route, {
      method, redirect: 'error', signal: AbortSignal.timeout(30_000),
      headers: {
        authorization: 'Bearer ' + env.GH_TOKEN, accept: 'application/vnd.github+json',
        'content-type': 'application/json',
      },
      body: payload ? JSON.stringify(payload) : undefined,
    })
    if (!response.ok) throw Object.assign(new Error('Overview API request failed'), { status: response.status })
    return response.json()
  }
}

function readPayload(file, env, options) {
  if (!/^[0-9a-f]{64}$/.test(env.DIGEST) || fs.statSync(file).size > 80 * 1024 * 1024) throw new Error('Invalid scan transfer')
  const bytes = fs.readFileSync(file)
  if (hash(bytes) !== env.DIGEST) throw new Error('Unexpected scan digest')
  const data = JSON.parse(bytes)
  if (!data || Object.entries(options).some(([key, value]) => data[key] !== value) || !oid(data.dev) ||
      data.complete !== true || typeof data.body !== 'string' || !data.body.trim() || data.body.includes('@') ||
      !Array.isArray(data.parts) || !Array.isArray(data.pages) || data.parts.length + data.pages.length > 64 ||
      [...data.parts, ...data.pages].some(p => typeof p !== 'string' || p.includes('@') || Buffer.byteLength(p) >= 1024 * 1024)) {
    throw new Error('Unexpected overview payload')
  }
  return data
}

async function run(job, env, { inspect = scan, request } = {}) {
  const options = context(env)
  const file = path.join(env.RUNNER_TEMP, 'overview.json')
  const summary = text => fs.appendFileSync(env.GITHUB_STEP_SUMMARY, text + '\n')
  const output = (key, value) => fs.appendFileSync(env.GITHUB_OUTPUT, key + '=' + value + '\n')
  if (job === 'scan') {
    const { dev, complete, body, parts: long, pages: short = [], summary: text } = inspect(options)
    summary(text)
    if (complete !== true || !oid(dev)) throw new Error('Incomplete scan')
    const publish = env.PUBLISH === 'true'
    const parts = publish ? long : []
    const pages = publish ? short : [...short, ...long]
    if (!publish && !pages.length) return
    const json = JSON.stringify({ ...options, dev, complete, body, parts, pages, publish })
    fs.writeFileSync(file, json, { mode: 0o600, flag: 'wx' })
    output('digest', hash(json))
    output('long', parts.length > 0)
    if (pages.length) output('pages', JSON.stringify(pages.map((_, index) => index + 1)))
    return
  }
  const { dev, complete, body, parts, pages, publish } = readPayload(file, env, options)
  if (job === 'summary') {
    const index = Number(env.PAGE)
    if (!positive(index) || index > pages.length) throw new Error('Invalid summary index')
    summary(pages[index - 1])
    return
  }
  if (publish !== true) throw new Error('Preview cannot be published')
  const input = { ...options, dev, request: request ?? transport(job, env) }
  if (job === 'reports') {
    const { sha } = await publishOverviewReports({ ...input, parts })
    output('sha', sha)
    return
  }
  if (job !== 'issue' || (parts.length ? !oid(env.REPORT_SHA) : !!env.REPORT_SHA)) {
    throw new Error('Missing or unexpected report revision')
  }
  const directory = 'overview/' + options.runId + '-' + options.attempt
  const links = parts.map((_, i) => '[分片 ' + (i + 1) + '](https://github.com/' + options.repository +
    '/blob/' + env.REPORT_SHA + '/' + directory + '/part-' + (i + 1) + '.md)')
  const result = await refreshOverviewIssue({ ...input, complete, body: links.length
    ? '完整清单 · ' + links.join(' · ') + '\n\n' + body : body })
  summary('总览更新结果 · ' + result.status + (result.number ? ' #' + result.number : ''))
}

module.exports = { run, transport }

if (require.main === module) {
  run(process.argv[2], process.env).catch(() => {
    // Never serialize exceptions or HTTP payloads into a public Actions log.
    console.error('Cloud promotion overview did not complete. Check the run summary and pinned inputs before retrying.')
    process.exitCode = 1
  })
}
