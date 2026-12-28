'use strict'

const { createHash } = require('node:crypto')

const TITLE = '[channel-promotion] 待提升特性清单'
const MARKER = '<!-- channel-promotion-overview'
const HEADER = /^<!-- channel-promotion-overview:v1 run=(\d+) attempt=(\d+) master=([a-f0-9]{40}) dev=([a-f0-9]{40}) sha256=[a-f0-9]{64} -->\n\n/
const MAX_PAGES = 100
const MAX_LENGTH = 65_536
const positive = value => Number.isSafeInteger(value) && value > 0
const commit = value => typeof value === 'string' && /^(?!0{40}$)[a-f0-9]{40}$/.test(value)

// The bot owns the whole body. Bind the visible text and both pins to the run
// so even an edit inside the report stops replacement. The author is checked separately.
function render({ master, dev, runId, attempt, body }) {
  if (!commit(master) || !commit(dev) || !positive(runId) || !positive(attempt)) {
    throw new Error('Invalid overview pins or run identity')
  }
  if (typeof body !== 'string' || body.length > MAX_LENGTH || !body.trim() || !body.isWellFormed() ||
      body.includes(MARKER) || /[@\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(body)) {
    throw new Error('Invalid overview body')
  }
  const prefix = MARKER + ':v1 run=' + runId + ' attempt=' + attempt + ' master=' + master + ' dev=' + dev
  const digest = createHash('sha256').update(prefix + '\n\n' + body).digest('hex')
  const content = prefix + ' sha256=' + digest + ' -->\n\n' + body
  if (content.length > MAX_LENGTH) throw new Error('Overview exceeds issue size limit')
  return content
}

function inspect(issue) {
  if (!positive(issue?.number) || issue.title !== TITLE || issue.state !== 'open' || Object.hasOwn(issue, 'pull_request') ||
      issue.user?.id !== 41898282 || issue.user.login !== 'github-actions[bot]' || issue.user.type !== 'Bot' ||
      typeof issue.body !== 'string' || issue.body.length > MAX_LENGTH) {
    throw new Error('Expected a dedicated open GitHub Actions overview issue')
  }
  const match = HEADER.exec(issue.body)
  if (!match) throw new Error('Invalid overview issue marker')
  const [header, run, retry, master, dev] = match
  const previous = { runId: Number(run), attempt: Number(retry) }
  if (issue.body !== render({ ...previous, master, dev, body: issue.body.slice(header.length) })) {
    throw new Error('Overview issue has been edited')
  }
  return previous
}

async function discover(get) {
  const seen = new Set()
  let overview
  for (let page = 1; page <= MAX_PAGES; page++) {
    const rows = await get('/issues?state=all&per_page=100&page=' + page)
    if (!Array.isArray(rows) || rows.length > 100) throw new Error('Invalid issue page')
    for (const row of rows) {
      if (!positive(row?.number) || seen.has(row.number) || typeof row.title !== 'string' || !row.title.trim() ||
          !['open', 'closed'].includes(row.state) || (row.body !== null && typeof row.body !== 'string')) {
        throw new Error('Invalid or overlapping issue entries')
      }
      seen.add(row.number)
      // A renamed overview or a title collision must block creation too.
      if (row.title.trim() !== TITLE && !row.body?.includes(MARKER)) continue
      if (overview) throw new Error('Multiple overview issues')
      inspect(row)
      overview = { number: row.number, body: row.body }
    }
    if (rows.length < 100) return { overview, seen }
  }
  throw new Error('Overview issue discovery reached the page limit')
}

async function readHead(get, branch) {
  const ref = await get('/git/ref/heads/' + branch)
  if (ref?.ref !== 'refs/heads/' + branch || ref.object?.type !== 'commit' || !commit(ref.object.sha)) {
    throw new Error('Invalid overview branch reference')
  }
  return ref.object.sha
}

// The workflow serializes writers. Never retry a write here, even if the
// response was lost. A subsequent delivery must rediscover the issue first.
async function refreshOverviewIssue({ request, master, dev, runId, attempt, body, complete }) {
  if (complete === false) return { status: 'incomplete' }
  if (complete !== true || typeof request !== 'function') throw new Error('Invalid overview request')
  const content = render({ master, dev, runId, attempt, body })
  const get = async path => {
    try {
      return await request('GET', path)
    } catch {
      throw new Error('Overview issue read failed')
    }
  }
  const { overview, seen } = await discover(get)
  if (overview) {
    const { number } = overview
    const current = await get('/issues/' + number)
    const previous = inspect(current)
    if (current.number !== number || current.body !== overview.body) {
      throw new Error('Overview issue changed during discovery')
    }
    if (runId < previous.runId || (runId === previous.runId && attempt < previous.attempt)) {
      return { status: 'stale', number }
    }
    if (current.body === content) return { status: 'unchanged', number }
    if (runId === previous.runId && attempt === previous.attempt) {
      throw new Error('Conflicting overview for the same run attempt')
    }
  }

  const [masterHead, devHead] = await Promise.all([readHead(get, 'master'), readHead(get, 'dev')])
  if (masterHead !== master || devHead !== dev) {
    return overview ? { status: 'stale', number: overview.number } : { status: 'stale' }
  }
  // Discovery and both pin reads may take time. Check the bot-owned body
  // again at the write boundary. Issue PATCH cannot lock out a human edit.
  if (overview) {
    const latest = await get('/issues/' + overview.number)
    inspect(latest)
    if (latest.number !== overview.number || latest.body !== overview.body) {
      throw new Error('Overview issue changed during pin checks')
    }
  }
  try {
    const result = overview
      ? await request('PATCH', '/issues/' + overview.number, { body: content })
      : await request('POST', '/issues', { title: TITLE, body: content })
    inspect(result)
    if (result.body !== content || (overview ? result.number !== overview.number : seen.has(result.number))) {
      throw new Error('Unexpected issue response')
    }
    return { status: overview ? 'updated' : 'created', number: result.number }
  } catch {
    // A transport error may contain a raw response or the submitted body.
    throw new Error('Overview issue write could not be verified')
  }
}

module.exports = { refreshOverviewIssue }
