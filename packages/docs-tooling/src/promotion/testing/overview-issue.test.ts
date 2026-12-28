// @vitest-environment node
import { createRequire } from 'node:module'
import { expect, it, vi } from 'vitest'

const { refreshOverviewIssue } = createRequire(import.meta.url)('../../../../../scripts/docs-workflow/channel-promotion-issue.js')
const title = '[channel-promotion] 待提升特性清单'
const bot = { id: 41898282, login: 'github-actions[bot]', type: 'Bot' }
const master = 'a'.repeat(40)
const dev = 'b'.repeat(40)
const summary = (run: number) => '[运行摘要](https://github.com/zilliztech/zdoc/actions/runs/' + run + ')\n\n未归组 2 项'
const list = '/issues?state=all&per_page=100&page='
const refs = [['GET', '/git/ref/heads/master'], ['GET', '/git/ref/heads/dev']]

type Issue = { number: number, title: string, body: string | null, state: string, user: typeof bot, pull_request?: unknown }
type Payload = { title?: string, body: string }
function unrelated(count: number): Issue[] {
  return Array.from({ length: count }, (_, i) => ({
    number: i + 1, title: 'Other', body: null, state: 'closed', user: bot, pull_request: {},
  }))
}

function github(issues: Issue[] = []) {
  const heads = { master, dev }
  const request = vi.fn(async (method: string, path: string, payload?: Payload): Promise<unknown> => {
    if (method === 'GET' && path.startsWith(list)) {
      const start = (Number(path.slice(list.length)) - 1) * 100
      return structuredClone(issues.slice(start, start + 100))
    }
    if (method === 'GET' && path.startsWith('/git/ref/heads/')) {
      const name = path.slice('/git/ref/heads/'.length) as keyof typeof heads
      return { ref: 'refs/heads/' + name, object: { type: 'commit', sha: heads[name] } }
    }
    if (method === 'POST' && path === '/issues' && payload?.title) {
      const issue = { number: issues.length + 1, title: payload.title, body: payload.body, state: 'open', user: bot }
      issues.push(issue)
      return structuredClone(issue)
    }
    const issue = issues.find(row => path === '/issues/' + row.number)
    if (issue && method === 'GET') return structuredClone(issue)
    if (issue && method === 'PATCH' && payload) {
      issue.body = payload.body
      return structuredClone(issue)
    }
    throw new Error('Unexpected GitHub request')
  })
  const refresh = (options: Record<string, unknown> = {}) => refreshOverviewIssue({
    request, master, dev, runId: 9, attempt: 1, body: summary(9), complete: true, ...options,
  })
  const writes = () => request.mock.calls.filter(([method]) => method !== 'GET')
  return { refresh, issues, request, heads, writes }
}

async function existing() {
  const fake = github()
  await fake.refresh()
  fake.request.mockClear()
  return fake
}

it('scans through the terminal page and checks both pins immediately before creating or patching only the body', async () => {
  const { refresh, issues, request, heads } = github(unrelated(100))
  expect(await refresh()).toEqual({ status: 'created', number: 101 })
  const issue = issues[100]
  expect(issue.body).toContain('<!-- channel-promotion-overview:v1 ')
  expect(issue.body).toContain(master)
  expect(issue.body).toContain(dev)
  expect(issue.body).toContain(summary(9))
  expect(issue.body).not.toContain('@')
  expect(request.mock.calls).toEqual([
    ['GET', list + '1'], ['GET', list + '2'], ...refs, ['POST', '/issues', { title, body: issue.body }],
  ])
  request.mockClear()
  heads.dev = 'c'.repeat(40)
  expect(await refresh({ runId: 10, body: summary(10), dev: heads.dev })).toEqual({ status: 'updated', number: 101 })
  expect(issue.body).toContain(summary(10))
  expect(issue.body).toContain(heads.dev)
  expect(request.mock.calls).toEqual([
    ['GET', list + '1'], ['GET', list + '2'], ['GET', '/issues/101'], ...refs, ['GET', '/issues/101'], ['PATCH', '/issues/101', { body: issue.body }],
  ])
})

it('orders run IDs and rerun attempts numerically and only acknowledges identical redeliveries', async () => {
  const { refresh, writes } = await existing()
  expect(await refresh()).toEqual({ status: 'unchanged', number: 1 })
  await expect(refresh({ body: summary(9) + ' changed' })).rejects.toThrow(/conflict/i)
  expect(await refresh({ attempt: 10 })).toEqual({ status: 'updated', number: 1 })
  expect(await refresh({ attempt: 9 })).toEqual({ status: 'stale', number: 1 })
  expect(await refresh({ runId: 10, body: summary(10) })).toEqual({ status: 'updated', number: 1 })
  expect(await refresh({ attempt: 11 })).toEqual({ status: 'stale', number: 1 })
  expect(writes()).toHaveLength(2)
})

it('preserves a previous valid overview without any I/O when the scan is partial', async () => {
  const { refresh, issues, request } = await existing()
  const previous = structuredClone(issues)
  expect(await refresh({ complete: false, body: '' })).toEqual({ status: 'incomplete' })
  expect(request).not.toHaveBeenCalled()
  expect(issues).toEqual(previous)
})

it('rejects invalid input, mentions, embedded control markers and oversized bodies before discovery', async () => {
  const { refresh, request } = github()
  for (const invalid of [
    { master: master.toUpperCase() }, { dev: dev.slice(1) }, { master: '0'.repeat(40) },
    { runId: 0 }, { runId: '9' }, { attempt: 1.5 }, { attempt: 2 ** 53 }, { complete: 'true' },
    { body: null }, { body: ' ' }, { body: '@team/docs' }, { body: '<!-- channel-promotion-overview:v1 -->' },
    { body: 'x'.repeat(65_536) }, { body: '\ud800' },
  ]) await expect(refresh(invalid)).rejects.toThrow()
  expect(request).not.toHaveBeenCalled()
})

it('refuses to adopt, replace or reopen a spoofed, edited, renamed, closed or PR entry', async () => {
  const { issues: [original] } = await existing()
  for (const patch of [
    { user: { ...bot, id: 2 } }, { user: { ...bot, login: 'another[bot]' } }, { user: { ...bot, type: 'User' } },
    { body: null }, { body: 'Human notes' }, { body: 'Notes\n' + original.body }, { body: original.body + '\nNotes' },
    { body: original.body!.replace('未归组', '已分组') }, { body: original.body!.replace(master, dev) },
    { title: 'Renamed' }, { title: title + ' ', body: null }, { state: 'closed' }, { pull_request: {} }, { pull_request: null },
  ]) {
    const { refresh, writes } = github([{ ...original, ...patch }])
    await expect(refresh({ attempt: 2 })).rejects.toThrow()
    expect(writes()).toEqual([])
  }
})

it('checks later pages for a second overview even after finding a valid issue', async () => {
  const { refresh, issues, writes } = await existing()
  issues.push(...unrelated(100).slice(1), { ...issues[0], number: 101 })
  await expect(refresh({ attempt: 2 })).rejects.toThrow(/multiple/i)
  expect(writes()).toEqual([])
})

it('fails closed on malformed, overlapping, unbounded and failed issue pages', async () => {
  for (const response of [null, {}, [null], [{ number: 1 }], unrelated(101), [...unrelated(1), ...unrelated(1)]]) {
    const { request, refresh, writes } = github()
    request.mockResolvedValueOnce(response)
    await expect(refresh()).rejects.toThrow()
    expect(writes()).toEqual([])
  }
  const { request, refresh, writes, issues } = await existing()
  const original = structuredClone(issues)
  request.mockResolvedValueOnce([...issues, ...unrelated(100).slice(1)]).mockRejectedValueOnce(new Error('private data'))
  await expect(refresh({ attempt: 2 })).rejects.toThrow(/^Overview issue read failed$/)
  expect(issues).toEqual(original)
  request.mockImplementation(async () => unrelated(100).map(row => ({ ...row, number: row.number + 100 * request.mock.calls.length })))
  await expect(refresh()).rejects.toThrow(/limit/i)
  expect(writes()).toEqual([])
})

it('rechecks the discovered issue for edits and identity changes before the final pin checks', async () => {
  const { refresh, issues, request, writes } = await existing()
  for (const patch of [{ number: 2 }, { state: 'closed' }, { body: issues[0].body + ' manual note' }]) {
    request.mockResolvedValueOnce(issues).mockResolvedValueOnce({ ...issues[0], ...patch })
    await expect(refresh({ attempt: 2 })).rejects.toThrow()
  }
  expect(writes()).toEqual([])
})

it('holds both creates and updates when either pin moves or a ref response is invalid', async () => {
  for (const fake of [github(), await existing()]) {
    const { refresh, heads, request, writes } = fake
    for (const name of ['master', 'dev'] as const) {
      const before = heads[name]
      heads[name] = 'd'.repeat(40)
      expect(await refresh({ attempt: 2 })).toMatchObject({ status: 'stale' })
      heads[name] = before
    }
    for (const ref of [null, {}, { ref: 'refs/heads/dev', object: { type: 'commit', sha: master } },
      { ref: 'refs/heads/master', object: { type: 'tag', sha: master } }]) {
      request.mockResolvedValueOnce(fake.issues)
      if (fake.issues.length) request.mockResolvedValueOnce(fake.issues[0])
      request.mockResolvedValueOnce(ref)
      await expect(refresh({ attempt: 2 })).rejects.toThrow()
    }
    expect(writes()).toEqual([])
  }
})

it('never retries a lost or invalid write response and rediscovers the result on redelivery', async () => {
  const previous = (await existing()).issues[0].body
  for (const create of [true, false]) {
    const number = create ? 2 : 1
    for (const reply of [
      null, { number: 0 }, { number: create ? 1 : 2 }, { body: previous }, { body: 'truncated' }, { user: null }, 'lost',
    ]) {
      const { request, refresh, writes } = create ? github(unrelated(1)) : await existing()
      const unreliable = async (method: string, path: string, payload?: Payload) => {
        const result = await request(method, path, payload)
        if (method === 'GET') return result
        if (typeof reply === 'string') throw new Error('private data')
        return reply && { ...(result as Issue), ...reply }
      }
      await expect(refresh({ request: unreliable, attempt: 2 })).rejects.toThrow(/^Overview issue write could not be verified$/)
      expect(await refresh({ attempt: 2 })).toEqual({ status: 'unchanged', number })
      expect(writes()).toHaveLength(1)
    }
  }
})

it('preserves edits made while the branch pins are being checked', async () => {
  const { refresh, issues, request, writes } = await existing()
  const send = request.getMockImplementation()!
  request.mockImplementation(async (method, path, payload) => {
    if (path.endsWith('/heads/dev')) issues[0].body += ' manual edit'
    return send(method, path, payload)
  })
  await expect(refresh({ attempt: 2 })).rejects.toThrow()
  expect(writes()).toEqual([])
  expect(issues[0].body).toContain('manual edit')
})
