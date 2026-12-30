'use strict'

const {execFileSync} = require('node:child_process')
const {createHash} = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {inspectZipArchive, validateArchiveEntries} = require('./github-artifact-archive')

const repository = 'zilliztech/zdoc'
const maxBytes = 8 * 1024 * 1024

function requireThat(condition, message) {
  if (!condition) throw new Error(message)
}

function sha(value) {
  requireThat(typeof value === 'string' && /^[a-f0-9]{40}$/.test(value), 'Expected a full commit SHA')
  return value
}

function git(cwd, ...args) {
  return execFileSync('git', ['--no-replace-objects', ...args], {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

function firstParentDistance(cwd, older, tip) {
  const distance = git(cwd, 'rev-list', '--first-parent', '--count', sha(older) + '..' + sha(tip))
  requireThat(git(cwd, 'rev-parse', tip + '~' + distance) === older, 'Commit outside dev first-parent history: ' + older)
  return Number(distance)
}

function validateRun(run, file, branch, events) {
  requireThat(run?.repository?.full_name === repository && run.head_repository?.full_name === repository &&
    run.path === file && run.head_branch === branch && events.includes(run.event) &&
    Number.isSafeInteger(run.id) && run.id > 0 && run.run_attempt === 1 &&
    run.status === 'completed' && run.conclusion === 'success', 'Untrusted or unsuccessful run: ' + file)
  sha(run.head_sha)
}

// Large Fetch runs can exceed a single Actions API page. Never use a
// truncated listing to decide that an artifact or job is unique.
function listRunItems(get, id, kind) {
  const path = kind === 'jobs' ? 'attempts/1/jobs' : 'artifacts'
  const endpoint = 'runs/' + id + '/' + path + '?per_page=100'
  const first = get(endpoint)
  const count = first.total_count
  requireThat(Number.isSafeInteger(count) && count >= 0 && count <= 1000, 'Invalid ' + kind + ' count')
  const items = [...first[kind]]
  for (let page = 2; page <= Math.ceil(count / 100); page++) {
    const next = get(endpoint + '&page=' + page)
    requireThat(next.total_count === count, 'Changed ' + kind + ' listing')
    items.push(...next[kind])
  }
  requireThat(items.length === count && new Set(items.map(item => item.id)).size === count,
    'Incomplete or duplicate ' + kind + ' listing')
  return items
}

async function readArchive(id, artifacts, name, files, download, limit = maxBytes) {
  const matches = artifacts.filter(a => a.name === name)
  const [a] = matches
  requireThat(matches.length === 1 && a.expired === false && a.workflow_run?.id === id &&
    Number.isSafeInteger(a.id) && a.id > 0 && a.size_in_bytes > 0 && a.size_in_bytes <= limit,
    'Expected exactly one live, bounded publication artifact for run ' + id)
  const data = download(a.id)
  requireThat(data.length === a.size_in_bytes && a.digest === 'sha256:' + createHash('sha256').update(data).digest('hex'),
    'Publication artifact size or digest mismatch')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zdoc-receipt-'))
  try {
    const file = path.join(dir, 'receipt.zip')
    fs.writeFileSync(file, data)
    const entries = await inspectZipArchive(file)
    const {required, optional = []} = files
    const present = new Set(entries.map(entry => entry.path))
    const expected = [...required, ...optional.filter(file => present.has(file))]
    validateArchiveEntries(entries, expected)
    requireThat(entries.length === expected.length, 'Unexpected artifact entries')
    const documents = new Map()
    let remaining = limit
    for (const filename of required) {
      requireThat(/^[a-zA-Z0-9_-]+[.]json$/.test(filename) && remaining > 0, 'Invalid or oversized evidence')
      const json = execFileSync('unzip', ['-p', file, filename], {
        maxBuffer: remaining, timeout: 5000, stdio: ['ignore', 'pipe', 'pipe'],
      })
      remaining -= json.length
      documents.set(filename, JSON.parse(json.toString('utf8')))
    }
    return {documents, artifact: a}
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
}

module.exports = {firstParentDistance, git, listRunItems, maxBytes, readArchive, repository, requireThat, sha, validateRun}
