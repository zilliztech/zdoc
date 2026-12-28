// @vitest-environment node
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { scanRest } from '../rest.ts'

const file = 'packages/docs-tooling/src/reference/rest/meta/openapi/01-demo.json'
const path = '/v2/demo'
const tags = ['Demo (V2)']
const demo = { summary: 'Demo', tags, responses: {}, 'x-next-channel': 'include' }
const spec = (op: object) => JSON.stringify({
  openapi: '3.0.1', tags: [{ name: tags[0] }], info: { title: 'Demo', version: 'v2' }, paths: { [path]: { post: op } },
})

it('distinguishes reconstructed v2 downloads from missing language pages and changed dev source', () => {
  const { root, commit } = repository()
  const master = commit({ [file]: spec(demo) })
  const result = scanRest(root, master, master)
  expect(result.issues).toEqual([])
  expect(result.candidates).toHaveLength(1)
  const [candidate] = result.candidates
  expect(candidate.label).toContain('POST /v2/demo')
  expect(candidate.views.map(v => v.status)).toEqual(['unverified', 'unverified', 'unverified'])
  expect(candidate.downloads?.map(d => d.status)).toEqual(['absent', 'absent', 'absent', 'absent'])
  const stale = commit({ [file]: spec({ ...demo, summary: 'Earlier text' }) })
  expect(scanRest(root, master, stale).candidates[0].downloads?.every(row => row.status === 'waiting-sync')).toBe(true)
  const missing = commit({ [file]: null })
  expect(scanRest(root, master, missing).candidates[0].downloads?.every(row => row.status === 'unverified')).toBe(true)
})

it('locates parameters by name and location after the current download has filtered an earlier parameter', () => {
  const { root, commit } = repository()
  const param = (name: string, channel: string) =>
    ({ name, in: 'query', schema: { type: 'string' }, 'x-next-channel': channel })
  const revision = commit({ [file]: spec({
    summary: 'Demo', tags, responses: {}, parameters: [param('future', 'include'), param('legacy', 'exclude')],
  }) })
  const report = scanRest(root, revision, revision)
  expect(report.candidates).toHaveLength(2)
  expect(report.candidates.find(c => c.label.includes('future'))?.downloads?.[0].status).toBe('absent')
  expect(report.candidates.find(c => c.label.includes('legacy'))?.downloads?.[0].status).toBe('present')
})

it('reports unavailable input separately from a scanned source with zero gates', () => {
  const { root, commit } = repository()
  const empty = commit()
  const noGates = commit({ [file]: spec({ summary: 'Public', tags, responses: {} }) })
  expect(scanRest(root, empty, empty).issues.length).toBeGreaterThan(0)
  expect(scanRest(root, noGates, noGates)).toMatchObject({ candidates: [], issues: [], scanned: 1 })
})

it('retains a removed REST marker while its dev sources still carry it', () => {
  const { root, commit } = repository()
  const dev = commit({ [file]: spec(demo) })
  const master = commit({ [file]: spec({ summary: 'Demo', tags, responses: {} }) })
  const report = scanRest(root, master, dev)
  expect(report.candidates).toMatchObject([{ revision: dev, rest: { kind: 'operation' } }])
  expect(report.candidates[0].views.every(v => v.status === 'waiting-sync')).toBe(true)
  expect(scanRest(root, master, master).candidates).toEqual([])
})
