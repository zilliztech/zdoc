// @vitest-environment node
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { assign } from '../assignment.ts'
import { parseOwnership } from '../ownership.ts'
import { scanRest } from '../rest.ts'

const file = 'packages/docs-tooling/src/reference/rest/meta/openapi/01-demo.json'
const path = '/v2/demo'
const tags = ['Demo (V2)']
const demo = { summary: 'Demo', tags, responses: {}, 'x-next-channel': 'include' }
const spec = (op: object) => JSON.stringify({
  openapi: '3.0.1', tags: [{ name: tags[0] }], info: { title: 'Demo', version: 'v2' }, paths: { [path]: { post: op } },
})

function claim(candidates: ReturnType<typeof scanRest>['candidates'], page: string, segment?: string) {
  const group = {
    schema_version: 1, mode: 'standalone', id: 'demo', summary: 'Demo',
    bindings: [{ kind: 'reference', manual: 'rest', page, segment }],
  }
  const groups = parseOwnership(new Map([['config/promotion/groups/demo.yaml', JSON.stringify(group)]]), new Map())
  return assign([], candidates, groups)
}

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
  const report = scanRest(root, noGates, noGates)
  expect(report).toMatchObject({ candidates: [], scanned: 1 })
  expect(report.issues).toContainEqual(expect.objectContaining({ reason: '缺少可核对的 REST 生成页面' }))
})

it('retains a removed REST marker while its dev sources still carry it', () => {
  const { root, commit } = repository()
  const dev = commit({ [file]: spec(demo) })
  const master = commit({ [file]: spec({ summary: 'Demo', tags, responses: {} }) })
  const report = scanRest(root, master, dev)
  expect(report.candidates).toMatchObject([{ revision: dev, rest: { kind: 'operation', uses: [{ revision: dev }] } }])
  expect(() => claim(report.candidates, 'post /v2/demo')).toThrow(/demo.yaml.*bindings/)
  expect(report.candidates[0].views.every(v => v.status === 'waiting-sync')).toBe(true)
  expect(scanRest(root, master, master).candidates).toEqual([])
})

it('keeps a removed consumer without duplicating a shared parameter gate', () => {
  const { root, commit } = repository()
  const contents = (names: string[]) => JSON.stringify({
    tags: [{ name: tags[0] }], components: { parameters: { Q: {
      name: 'q', in: 'query', schema: { type: 'string' }, 'x-next-channel': 'include',
    } } },
    paths: Object.fromEntries(names.map(name => [name, { get: { tags, summary: 'Find', responses: {},
      parameters: [{ $ref: '#/components/parameters/Q' }] } }])),
  })
  const dev = commit({ [file]: contents(['/x', '/y']) })
  const master = commit({ [file]: contents(['/x']) })
  const { candidates } = scanRest(root, master, dev)
  expect(candidates).toHaveLength(1)
  expect(candidates[0].rest?.uses.map(u => u.path)).toEqual(['/x', '/y'])
  expect(candidates[0].rest?.uses.map(u => u.revision)).toEqual([undefined, dev])
  expect(() => claim(candidates, 'get /y')).toThrow(/demo.yaml.*bindings/)
  expect(claim(candidates, 'get /x').releaseUnits).toHaveLength(1)
  expect(candidates[0].views.filter(v => v.operation === 'GET /y').map(v => v.status))
    .toEqual(['waiting-sync', 'waiting-sync', 'waiting-sync'])
})

it('keeps evidence for a renamed parameter at the same pointer without allowing a claim by its old name', () => {
  const { root, commit } = repository()
  const contents = (name: string) => spec({ tags, summary: 'Find', responses: {}, parameters: [
    { name, in: 'query', schema: { type: 'string' }, 'x-next-channel': 'include' },
  ] })
  const dev = commit({ [file]: contents('before') })
  const master = commit({ [file]: contents('after') })
  const { candidates } = scanRest(root, master, dev)
  expect(candidates).toHaveLength(1)
  expect(candidates[0].rest?.uses.map(u => [u.parameter?.name, u.revision])).toEqual([['after', undefined], ['before', dev]])
  expect(() => claim(candidates, 'post /v2/demo', 'parameters/query/before')).toThrow(/demo.yaml.*bindings/)
  expect(claim(candidates, 'post /v2/demo', 'parameters/query/after').releaseUnits).toHaveLength(1)
})

it('reports an old generated marker after it disappears from both sets of fragments', () => {
  const { root, commit } = repository()
  const page = 'content/en/reference/api/restful/restful/v2/demo/demo-v2.mdx'
  const text = [
    '---', 'slug: /restful/demo-v2', 'title: "Demo (V2) | RESTful"', 'sidebar_label: "Demo (V2)"',
    'channel: next', 'sidebar_custom_props:', '  badges: ["post"]', '  channel: next', '---', '# Demo (V2)',
    "import RestSpecs from '@site/src/components/RestSpecs';",
    '<RestSpecs specs={specs} endpoint={endpoint} method={method} target="zilliz" lang="en-US" />',
    'export const specs = ' + JSON.stringify(demo), 'export const endpoint = "/v2/demo"', 'export const method = "post"',
  ].join('\n')
  const master = commit({ [file]: spec({ summary: 'Demo', tags, responses: {} }) })
  const dev = commit({ [page]: text })
  const report = scanRest(root, master, dev)
  expect(report.candidates).toMatchObject([{ file: page, revision: dev, views: [{ language: 'en-US', status: 'waiting-sync' }] }])
  expect(report.candidates[0].rest?.uses[0].revision).toBe(dev)
  expect(() => claim(report.candidates, 'post /v2/demo', '$operation')).toThrow(/demo.yaml.*bindings/)
  const invalid = commit({ [page]: text.replace('channel: next', 'channel: current') })
  expect(scanRest(root, master, invalid).issues).toContainEqual(expect.objectContaining({ file: page }))
  const translated = commit({
    [page]: text,
    [page.replace('content/en/', 'content/zh-CN/')]: text.replace('lang="en-US"', 'lang="zh-CN"'),
    [page.replace('content/en/reference/', 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/')]:
      text.replace('lang="en-US"', 'lang="ja-JP"'),
  })
  const grouped = scanRest(root, master, translated)
  expect(grouped.candidates).toHaveLength(1)
  expect(grouped.candidates[0].views.map(v => v.language).sort()).toEqual(['en-US', 'ja-JP', 'zh-CN'])
  expect(grouped.candidates[0].views.every(v => v.status === 'waiting-sync')).toBe(true)
  // The generator removes language-specific parameters before indexing a page.
  const example = (lang: string, name: string, channel: string) => text
    .replace('channel: next\n', '').replace('  channel: next\n', '').replace('lang="en-US"', 'lang="' + lang + '"')
    .replace(JSON.stringify(demo), JSON.stringify({ summary: 'Demo', tags, responses: {}, parameters: [
      { name, in: 'query', schema: { type: 'string' }, 'x-next-channel': channel },
    ] }))
  const different = commit({
    [page]: example('en-US', 'future', 'include'),
    [page.replace('content/en/', 'content/zh-CN/')]: example('zh-CN', 'legacy', 'exclude'),
    [page.replace('content/en/reference/', 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/')]:
      example('ja-JP', 'future', 'include'),
  })
  const separate = scanRest(root, master, different).candidates
  expect(separate.map(c => [c.rest?.uses[0].parameter?.name, c.rest?.channel, c.views.length]))
    .toEqual([['future', 'include', 2], ['legacy', 'exclude', 1]])
  const missing = commit({ [file]: null })
  expect(scanRest(root, master, missing).issues.length).toBeGreaterThan(0)
})
