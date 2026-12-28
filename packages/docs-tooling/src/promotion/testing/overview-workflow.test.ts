// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { afterEach, expect, it, vi } from 'vitest'

const require = createRequire(import.meta.url)
const { run, transport } = require('../../../../../scripts/docs-workflow/channel-promotion-watchdog.js')
const workflow = require('js-yaml').load(readFileSync(
  new URL('../../../../../.github/workflows/channel-promotion-watchdog.yml', import.meta.url), 'utf8'))
const master = 'a'.repeat(40)
const dev = 'b'.repeat(40)
const report = 'd'.repeat(40)
const folders: string[] = []

afterEach(() => {
  vi.unstubAllGlobals()
  for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function fixture(parts: string[] = []) {
  const dir = mkdtempSync(join(tmpdir(), 'overview-'))
  folders.push(dir)
  const env = {
    GITHUB_REPOSITORY: 'fixture/docs', GITHUB_SHA: master, GITHUB_REF: 'refs/heads/master',
    GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_RUN_ATTEMPT: '2', GITHUB_RUN_ID: '19',
    RUNNER_TEMP: dir, GITHUB_STEP_SUMMARY: join(dir, 'summary'), GITHUB_OUTPUT: join(dir, 'output'), PUBLISH: 'true',
  }
  const inspect = () => ({ dev, summary: 'summary', complete: true, body: 'approved only', parts, extra: 'RESTRICTED' })
  const file = join(dir, 'overview.json')
  const digest = () => readFileSync(env.GITHUB_OUTPUT, 'utf8').match(/^digest=([a-f0-9]{64})$/m)![1]
  return { env, inspect, file, digest }
}

it('limits triggers, writes, credentials, and artifact transfers to the same enabled master attempt', () => {
  expect(workflow.on).toEqual({ schedule: [{ cron: '30 1 * * 1-5' }],
    workflow_dispatch: { inputs: { publish: { description: expect.any(String), type: 'boolean', default: false } } } })
  expect(workflow.permissions).toEqual({ contents: 'read' })
  expect(workflow.concurrency).toEqual({ group: 'channel-promotion-overview', 'cancel-in-progress': false })
  const { scan, reports, issue } = workflow.jobs
  expect(Object.keys(workflow.jobs)).toEqual(['scan', 'summary', 'reports', 'issue'])
  expect(scan.permissions).toEqual({ contents: 'read' })
  expect(reports.permissions).toEqual({ actions: 'read', contents: 'write' })
  expect(issue.permissions).toEqual({ contents: 'read', actions: 'read', issues: 'write' })
  expect(issue.needs).toEqual(['scan', 'reports', 'summary'])
  expect(workflow.jobs.summary.permissions).toEqual({ contents: 'read', actions: 'read' })
  expect(JSON.stringify(workflow.jobs.summary)).not.toContain('github.token')
  expect(issue.if).toContain("needs.summary.result == 'success'")
  expect(issue.if).toContain("needs.reports.result == 'success'")
  expect(issue.if).toContain("needs.scan.outputs.long == 'false' && needs.reports.result == 'skipped'")
  expect(reports.if).toContain("needs.scan.outputs.long == 'true'")
  for (const job of [scan, reports, issue]) {
    expect(job.if).toContain("github.ref == 'refs/heads/master'")
    expect(job.if).toContain("vars.CHANNEL_PROMOTION_OVERVIEW_ENABLED == 'true'")
    expect(job.steps[0].with).toMatchObject({ ref: '$' + '{{ github.sha }}', 'persist-credentials': false })
    expect(job.steps.find((s: { uses?: string }) => s.uses?.includes('artifact@')).with.name)
      .toBe('overview-$' + '{{ github.run_id }}-$' + '{{ github.run_attempt }}')
    if (job === scan) {
      expect(job.steps[0].with['fetch-depth']).toBe(0)
      expect(JSON.stringify(job)).not.toContain('github.token')
    } else {
      expect(job.if).toContain('inputs.publish == true')
      expect(job.if).toContain("needs.scan.outputs.digest != ''")
      expect(job.steps.at(-1).env).toMatchObject({
        DIGEST: '$' + '{{ needs.scan.outputs.digest }}', GH_TOKEN: '$' + '{{ github.token }}',
      })
      expect(JSON.stringify(job)).not.toContain('pnpm install')
    }
  }
})

it('never transfers the scan in preview mode or when an input was incomplete', async () => {
  const { env, inspect, file } = fixture()
  const request = vi.fn()
  await run('scan', { ...env, PUBLISH: 'false' }, { inspect, request })
  expect(readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8')).toBe('summary\n')
  await expect(run('scan', env, { inspect: () => ({ ...inspect(), complete: false }), request })).rejects.toThrow()
  expect(request).not.toHaveBeenCalled()
  expect(existsSync(file)).toBe(false)
  expect(existsSync(env.GITHUB_OUTPUT)).toBe(false)
})

it('rejects a changed artifact, stale attempt, wrong ref and incomplete report before calling GitHub', async () => {
  const { env, inspect, file, digest } = fixture(['page'])
  await run('scan', env, { inspect })
  const request = vi.fn()
  const input = { ...env, DIGEST: digest() }
  expect(readFileSync(file, 'utf8')).not.toMatch(/RESTRICTED|summary/)
  await expect(run('issue', input, { request })).rejects.toThrow()
  for (const change of [{ GITHUB_RUN_ATTEMPT: '3' }, { GITHUB_SHA: dev }, { GITHUB_REF: 'refs/heads/dev' },
    { GITHUB_REPOSITORY: 'other/docs' }, { GITHUB_EVENT_NAME: 'pull_request' }]) {
    await expect(run('reports', { ...input, ...change }, { request })).rejects.toThrow()
  }
  writeFileSync(file, '{}')
  await expect(run('reports', input, { request })).rejects.toThrow()
  expect(request).not.toHaveBeenCalled()
})

it.each([[], ['one', 'two']].map(parts => ({ parts })))('routes approved summaries and links ($parts)', async ({ parts }) => {
  const { env, inspect, digest } = fixture(parts)
  await run('scan', env, { inspect })
  const ref = (branch: string, sha: string) => ({ ref: 'refs/heads/' + branch, object: { type: 'commit', sha } })
  const branch = 'channel-promotion-reports'
  const request = vi.fn(async (method: string, route: string, data?: Record<string, unknown>) => {
    if (route === '/git/ref/heads/master') return ref('master', master)
    if (route === '/git/ref/heads/dev') return ref('dev', dev)
    if (route === '/git/ref/heads/' + branch) throw Object.assign(new Error('missing'), { status: 404 })
    if (route === '/git/blobs') return { sha: 'e'.repeat(40) }
    if (route === '/git/trees') return { sha: 'f'.repeat(40) }
    if (route === '/git/commits') return { sha: report, tree: { sha: data?.tree }, message: data?.message, parents: [] }
    if (route === '/git/refs') return ref(branch, report)
    if (route.startsWith('/issues?')) return []
    if (method === 'POST' && route === '/issues') return {
      ...data, number: 12, state: 'open', user: { id: 41898282, type: 'Bot', login: 'github-actions[bot]' },
    }
    throw new Error('Unexpected route')
  })
  const input = { ...env, DIGEST: digest() }
  if (parts.length) await run('reports', input, { request })
  const outputs = readFileSync(env.GITHUB_OUTPUT, 'utf8')
  expect(outputs).toContain('long=' + !!parts.length)
  await run('issue', { ...input, REPORT_SHA: outputs.match(/^sha=(.*)$/m)?.[1] }, { request })
  const body = request.mock.calls.at(-1)![2]!.body
  expect(body).toContain('approved only')
  if (parts.length) expect(body).toContain('/blob/' + report + '/overview/19-2/part-2.md')
  else expect(body).not.toContain('/blob/')
})

it('blocks writes between roles, production refs, redirects and requests outside the repository', async () => {
  const { env } = fixture()
  const fake = vi.fn(async () => new Response('{}'))
  vi.stubGlobal('fetch', fake)
  const issue = transport('issue', { ...env, GH_TOKEN: 'test' })
  const reports = transport('reports', { ...env, GH_TOKEN: 'test' })
  await expect(issue('POST', '/git/refs', {})).rejects.toThrow()
  await expect(reports('PATCH', '/issues/1', {})).rejects.toThrow()
  await expect(reports('POST', '/git/refs', { ref: 'refs/heads/dev' })).rejects.toThrow()
  await expect(reports('PATCH', '/git/refs/heads/master', { force: false })).rejects.toThrow()
  await expect(issue('GET', '/issues/../../../private')).rejects.toThrow()
  expect(fake).not.toHaveBeenCalled()
  await issue('GET', '/issues/1')
  expect(fake).toHaveBeenCalledWith('https://api.github.com/repos/fixture/docs/issues/1', expect.objectContaining({ redirect: 'error' }))
})

it('exposes long previews in separate read-only summaries and never authorizes their publication', async () => {
  const { env, inspect, digest } = fixture(['section one', 'section two'])
  const request = vi.fn()
  await run('scan', { ...env, PUBLISH: 'false' }, { inspect, request })
  expect(readFileSync(env.GITHUB_OUTPUT, 'utf8')).toContain('pages=[1,2]')
  const input = { ...env, DIGEST: digest() }
  for (const PAGE of ['1', '2']) await run('summary', { ...input, PAGE }, { request })
  expect(readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8')).toContain('section one\nsection two')
  await expect(run('issue', input, { request })).rejects.toThrow(/Preview/)
  await expect(run('reports', input, { request })).rejects.toThrow(/Preview/)
  expect(request).not.toHaveBeenCalled()
})
