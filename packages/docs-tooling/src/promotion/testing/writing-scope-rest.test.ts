// @vitest-environment node
import { expect, it } from 'vitest'
import { repository, samplePage } from '../../features/testing/release-fixture.ts'
import { folder } from '../rest-provenance.ts'
import { restRisk } from '../rest-risk.ts'
import { writingScope } from '../writing-scope.ts'

const open = { complete: true, candidates: [] }
const guide = {
  ...samplePage, 'cloud-docs/guides/pages/sample/source.md': '# Sample\n',
  'toc/en/guides/index.yaml': 'sections: [{group: Examples, file: examples.yaml}]',
  'toc/en/guides/examples.yaml': 'pages: [sample]',
}
const file = folder + 'demo.json'
const group = 'config/promotion/groups/search.yaml'
const cloud = { 'x-include-target': ['zilliz'] }
const inc = { ...cloud, 'x-next-channel': 'include' }
const op = { ...cloud, tags: ['Demo (V2)'], summary: 'PRIVATE', responses: {} }
const param = (name: string) => ({ in: 'query', name, schema: { type: 'integer' } })
const spec = (post: object, extra = {}) => JSON.stringify({
  openapi: '3.0.1', tags: [{ name: 'Demo (V2)' }], paths: { '/demo': { post } }, ...extra,
})
const bind = (segment: string, id = 'search') => JSON.stringify({
  schema_version: 1, mode: 'standalone', id, summary: 'PRIVATE',
  bindings: [{ kind: 'reference', manual: 'rest', page: 'post /demo', segment }],
})

it('maps a new unmarked parameter to its existing operation, whether assigned or pending', () => {
  const { root, commit } = repository()
  for (const assigned of [true, false]) {
    const base = commit({ ...guide, [file]: spec({ ...op, ...inc }), [group]: assigned ? bind('$operation') : null })
    const head = commit({ [file]: spec({ ...op, ...inc, parameters: [param('q')] }) })
    const { items } = restRisk(root, base, head)
    expect(items).toMatchObject([{ kind: 'parameter', uses: [{ inherited: true }] }])
    const result = writingScope(root, base, head, base, open, [], items)
    expect(result.issues).toEqual([])
    expect(result.units.map(unit => unit.feature)).toEqual(assigned ? ['search'] : [])
    expect(result.pending.map(row => row.labels)).toEqual(assigned ? [] : [['POST /demo $operation']])
  }
})

it('resolves the nearest gated parent of a referenced field without including its siblings or other operations', () => {
  const { root, commit } = repository()
  const prefix = 'requestBody/content/application~1json/schema/properties/'
  const ref = { $ref: '#/components/schemas/Shared' }
  const post = { ...op, ...inc, requestBody: { content: { 'application/json': { schema: ref } } } }
  const body = (add: boolean) => spec(post, {
    components: { schemas: { Shared: { type: 'object', properties: {
      data: { ...inc, type: 'object', properties: add ? { q: { type: 'string' } } : {} },
      database: { ...inc, type: 'string' },
    } } } },
    paths: { '/demo': { post }, '/other': { get: { ...op, requestBody: post.requestBody } } },
  })
  const base = commit({ ...guide, [file]: body(false), [group]: bind(prefix + 'data'),
    'config/promotion/groups/root.yaml': bind('$operation', 'root') })
  const head = commit({ [file]: body(true) })
  const { items } = restRisk(root, base, head)
  expect(items[0].uses).toHaveLength(2)
  const scope = writingScope(root, base, head, base, open, [], items)
  expect(scope.issues).toEqual([])
  expect(scope.units.map(unit => unit.feature)).toEqual(['search'])
  expect(scope.units[0].items[0].labels).toHaveLength(2)
  expect(scope.pending).toEqual([])
})

it('ignores array order for claimed and unclaimed parameters but detects insertions and concurrent claims', () => {
  const { root, commit } = repository()
  const api = (...names: string[]) => spec({ ...op, parameters: names.map(name => ({ ...param(name), ...inc })) })
  const base = commit({ ...guide, [file]: api('a', 'b'), [group]: bind('parameters/query/b') })
  const head = commit({ [file]: api('b', 'a') })
  const reordered = writingScope(root, base, head, base, open, [], restRisk(root, base, head).items)
  expect(reordered).toMatchObject({ issues: [], units: [], pending: [], removed: [] })
  const extra = commit({ [file]: api('new', 'a', 'b') })
  const inserted = writingScope(root, base, extra, base, open, [], restRisk(root, base, extra).items)
  expect(inserted).toMatchObject({ issues: [], units: [], removed: [] })
  expect(inserted.pending.map(row => row.labels)).toEqual([['POST /demo parameters/query/new']])
  const branch = commit({ 'config/promotion/groups/one.yaml': bind('parameters/query/a', 'one') })
  const target = commit({ [file]: api('a', 'b'), 'config/promotion/groups/one.yaml': null,
    'config/promotion/groups/two.yaml': bind('parameters/query/a', 'two') })
  expect(writingScope(root, base, branch, target, open).issues.join()).toMatch(/目标分支.*认领/)
})

it('retains verified REST ownership when an unrelated guide cannot be projected', () => {
  const { root, commit } = repository()
  const base = commit({ ...guide, [file]: spec({ ...op, ...inc }) })
  const head = commit({ [group]: bind('$operation'), 'cloud-docs/guides/pages/sample/source.md': '<Feature id="missing">PRIVATE' })
  const scope = writingScope(root, base, head, base, open)
  expect(scope.issues.length).toBeGreaterThan(0)
  expect(scope.units.map(unit => unit.feature)).toEqual(['search'])
  expect(JSON.stringify(scope)).not.toContain('PRIVATE')
})
