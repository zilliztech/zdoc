// @vitest-environment node
import { createRequire } from 'node:module'
import { expect, it, vi } from 'vitest'

const { publishOverviewReports } = createRequire(import.meta.url)('../../../../../scripts/docs-workflow/channel-promotion-reports.js')
const master = 'a'.repeat(40)
const dev = 'b'.repeat(40)
const branch = 'channel-promotion-reports'
const head = 'c'.repeat(40)
const base = 'd'.repeat(40)
const tree = 'e'.repeat(40)
const sha = 'f'.repeat(40)
const blob = '1'.repeat(40)
const directory = 'overview/42-1'
const inputs = { master, dev, runId: 42, attempt: 2, parts: ['# 清单\n', '## More'] }
const ref = (name: string, sha: string) => ({ ref: 'refs/heads/' + name, object: { type: 'commit', sha } })
const failure = (status: number) => Object.assign(new Error('Git error'), { status })
const reports = 'GET /git/ref/heads/' + branch
const create = 'POST /git/refs'
const update = 'PATCH /git/refs/heads/' + branch
const readTree = 'GET /git/trees/' + base + '?recursive=1'
const readTip = 'GET /git/commits/' + head
const oldRun = (path: string) => [
  { path, type: 'tree', mode: '040000', sha: '2'.repeat(40) },
  { path: path + '/part-1.md', type: 'blob', mode: '100644', sha: blob, size: 10 },
]
const history = (sha: string, path: string, parents: string[]) => ({
  sha, message: 'channel-promotion-reports ' + path + '\n\nmaster ' + master + '\ndev ' + dev,
  tree: { sha: base }, parents: parents.map(sha => ({ sha })),
})

function github(existing = false) {
  const entries = [{ path: 'overview', type: 'tree', mode: '040000', sha: '3'.repeat(40) }, ...oldRun(directory)]
  const routes: Record<string, unknown> = {
    'GET /git/ref/heads/master': ref('master', master),
    'GET /git/ref/heads/dev': ref('dev', dev),
    [reports]: existing ? ref(branch, head) : failure(404),
    [readTip]: history(head, directory, []),
    [readTree]: { sha: base, truncated: false, tree: entries },
    'POST /git/blobs': { sha: blob },
    'POST /git/trees': { sha: tree },
    'POST /git/commits': { ...history(sha, 'overview/42-2', existing ? [head] : []), tree: { sha: tree } },
    [existing ? update : create]: ref(branch, sha),
  }
  const request = vi.fn(async (method: string, path: string, _payload?: unknown) => {
    const key = method + ' ' + path
    if (!Object.hasOwn(routes, key)) throw new Error('Unexpected request ' + key)
    const route = routes[key]
    const response = typeof route === 'function' ? route() : route
    if (response instanceof Error) throw response
    return response
  })
  const publish = () => publishOverviewReports({ ...inputs, request })
  const writes = () => request.mock.calls.filter(([method]) => method !== 'GET')
  return { request, publish, routes, entries, writes }
}

it('creates an orphan, returns commit-pinned paths in part order and never writes any other ref', async () => {
  const { request, routes, publish, writes } = github()
  const second = '4'.repeat(40)
  routes['POST /git/blobs'] = vi.fn().mockReturnValueOnce({ sha: blob }).mockReturnValueOnce({ sha: second })
  const paths = ['overview/42-2/part-1.md', 'overview/42-2/part-2.md']
  await expect(publish()).resolves.toEqual({ sha, paths })
  expect(writes()).toEqual([
    ['POST', '/git/blobs', { content: inputs.parts[0], encoding: 'utf-8' }],
    ['POST', '/git/blobs', { content: inputs.parts[1], encoding: 'utf-8' }],
    ['POST', '/git/trees', { tree: [
      { path: paths[0], type: 'blob', mode: '100644', sha: blob },
      { path: paths[1], type: 'blob', mode: '100644', sha: second },
    ] }],
    ['POST', '/git/commits', { tree, parents: [], message: history(sha, 'overview/42-2', []).message }],
    ['POST', '/git/refs', { ref: 'refs/heads/' + branch, sha }],
  ])
  expect(request.mock.calls.slice(-4, -1)).toEqual([
    ['GET', '/git/ref/heads/' + branch], ['GET', '/git/ref/heads/master'], ['GET', '/git/ref/heads/dev'],
  ])
})

it('preserves previous attempts and their orphan history with a single fast-forward', async () => {
  const { routes, entries, publish, writes } = github(true)
  const root = '5'.repeat(40)
  routes[readTip] = history(head, directory, [root])
  routes['GET /git/commits/' + root] = { ...history(root, 'overview/41-1', []), tree: { sha: '6'.repeat(40) } }
  entries.push(...oldRun('overview/41-1'))
  await expect(publish()).resolves.toEqual({ sha, paths: ['overview/42-2/part-1.md', 'overview/42-2/part-2.md'] })
  expect(writes().slice(2)).toEqual([
    ['POST', '/git/trees', { base_tree: base, tree: inputs.parts.map((_, i) => ({
      path: 'overview/42-2/part-' + (i + 1) + '.md', type: 'blob', mode: '100644', sha: blob,
    })) }],
    ['POST', '/git/commits', { message: history(sha, 'overview/42-2', [head]).message, tree, parents: [head] }],
    ['PATCH', '/git/refs/heads/' + branch, { sha, force: false }],
  ])
})

it('rejects reuse of an attempt before any upload, even for a different number of parts', async () => {
  const { request, writes } = github(true)
  await expect(publishOverviewReports({ ...inputs, request, attempt: 1 })).rejects.toThrow(/already exists/)
  expect(writes()).toEqual([])
})

it('bounds UTF-8 bytes, accepts the inclusive limit and snapshots content before I/O', async () => {
  const { request, writes } = github()
  const content = '甲'.repeat(900 * 1024 / 3)
  const parts = [content]
  const pending = publishOverviewReports({ ...inputs, request, parts })
  parts[0] = 'replacement'
  await pending
  expect(writes()[0][2]).toEqual({ content, encoding: 'utf-8' })
})

it('rejects invalid pins, path inputs and untrusted or oversized parts before I/O', async () => {
  const request = vi.fn()
  for (const invalid of [
    { master: master.toUpperCase() }, { dev: 'abcdef' }, { master: [master] }, { dev: '0'.repeat(40) },
    { runId: '../master' }, { runId: 0 }, { attempt: -1 }, { attempt: 2.5 }, { runId: Number.MAX_SAFE_INTEGER + 1 },
    { parts: null }, { parts: 'text' }, { parts: [] }, { parts: Array(65).fill('a') }, { parts: Array(1) },
    { parts: ['ok', ''] }, { parts: [' \n'] }, { parts: [Buffer.from('bytes')] }, { parts: ['a\0b'] },
    { parts: ['\ud800'] }, { parts: ['a\x1bb'] }, { parts: ['ok', { path: '../master', content: 'unsafe' }] },
    { parts: ['ok', '甲'.repeat(900 * 1024 / 3) + 'a'] },
  ]) {
    await expect(publishOverviewReports({ ...inputs, ...invalid, request })).rejects.toThrow(/Invalid report/)
  }
  expect(request).not.toHaveBeenCalled()
})

it.each(['master', 'dev'])('rejects an initially stale %s before uploading content', async name => {
  const { routes, publish, writes } = github()
  routes['GET /git/ref/heads/' + name] = ref(name, sha)
  await expect(publish()).rejects.toThrow(/Stale/)
  expect(writes()).toEqual([])
})

it.each([
  ['master', 'GET /git/ref/heads/master', ref('master', head)],
  ['dev', 'GET /git/ref/heads/dev', ref('dev', head)],
  ['report branch creation', reports, ref(branch, sha)],
  ['report branch deletion', reports, failure(404)],
  ['report branch movement', reports, ref(branch, sha)],
] as const)('stops before writing a ref after concurrent %s changes', async (kind, key, changed) => {
  const { routes, publish, writes } = github(kind !== 'report branch creation')
  routes[key] = vi.fn().mockReturnValueOnce(routes[key]).mockReturnValueOnce(changed)
  await expect(publish()).rejects.toThrow(/Stale|moved/)
  expect(writes().map(([, path]) => path)).toEqual(['/git/blobs', '/git/blobs', '/git/trees', '/git/commits'])
})

it.each([false, true])('never retries or forces a rejected ref mutation (existing %s)', async existing => {
  const { routes, publish, writes } = github(existing)
  const conflict = failure(existing ? 409 : 422)
  routes[existing ? update : create] = conflict
  await expect(publish()).rejects.toMatchObject({ status: conflict.status })
  expect(writes().filter(([, path]) => path.startsWith('/git/refs'))).toEqual(existing
    ? [['PATCH', '/git/refs/heads/' + branch, { sha, force: false }]]
    : [['POST', '/git/refs', { ref: 'refs/heads/' + branch, sha }]])
})

it.each([
  [reports, failure(403)], ['GET /git/ref/heads/master', failure(404)], [readTip, failure(404)],
  [reports, ref(branch, master)], [reports, ref('dev', head)],
  [reports, { ref: 'refs/heads/' + branch, object: { type: 'tag', sha: head } }],
  [readTip, { ...history(head, directory, []), message: 'unrelated' }],
  [readTip, history(head, directory, [master])], [readTip, history(head, directory, [master, dev])],
  [readTree, { sha: base, truncated: true, tree: [] }],
] as const)('fails closed on missing or untrusted history at %s', async (key, value) => {
  const { routes, publish, writes } = github(true)
  routes[key] = value
  await expect(publish()).rejects.toThrow()
  expect(writes()).toEqual([])
})

it('rejects an unrelated ancestor even when the tip and all visible directories look valid', async () => {
  const { routes, entries, publish, writes } = github(true)
  const root = '5'.repeat(40)
  routes[readTip] = history(head, directory, [root])
  entries.push(...oldRun('overview/41-1'))
  routes['GET /git/commits/' + root] = { ...history(root, 'overview/41-1', []), message: 'unrelated' }
  await expect(publish()).rejects.toThrow(/Unrelated report history/)
  expect(writes()).toEqual([])
})

it('rejects a gap in an existing report even if the tree response is marked complete', async () => {
  const { entries, publish, writes } = github(true)
  entries.push({ ...entries[2], path: directory + '/part-3.md' })
  await expect(publish()).rejects.toThrow(/Missing report part/)
  expect(writes()).toEqual([])
})

it.each([
  { path: 'README.md' }, { path: 'overview/42-1/../../dev' }, { type: 'commit', mode: '160000' },
  { mode: '120000' }, { mode: '100755' }, { size: 900 * 1024 + 1 },
])('refuses foreign paths, links or invalid modes and sizes %j', async change => {
  const { entries, publish, writes } = github(true)
  Object.assign(entries[2], change)
  await expect(publish()).rejects.toThrow(/Unsafe report file|Unexpected report directory/)
  expect(writes()).toEqual([])
})

it.each([
  ['POST /git/blobs', { sha: '../bad' }], ['POST /git/trees', { sha: 'short' }],
  ['POST /git/commits', { ...history(sha, 'overview/42-2', [dev]), tree: { sha: tree } }],
  ['POST /git/commits', { ...history(sha, 'overview/42-1', []), tree: { sha: tree } }],
  ['POST /git/commits', history(sha, 'overview/42-2', [])],
] as const)('never publishes an invalid object returned by %s', async (key, value) => {
  const { routes, publish, writes } = github()
  routes[key] = value
  await expect(publish()).rejects.toThrow(/Invalid/)
  expect(writes().some(([, path]) => path.startsWith('/git/refs'))).toBe(false)
})

it('does not return a fixed link when the acknowledged ref points elsewhere', async () => {
  const { routes, publish } = github()
  routes[create] = ref(branch, dev)
  await expect(publish()).rejects.toThrow(/Unexpected report ref/)
})

it('keeps transport error bodies out of logs and never retries a failed upload', async () => {
  const { routes, publish, writes } = github()
  routes['POST /git/blobs'] = new Error('request failed with confidential body: ' + inputs.parts[0])
  await expect(publish()).rejects.toThrow(/^Report Git request failed$/)
  expect(writes()).toHaveLength(1)
})
