// @vitest-environment node
import { expect, it } from 'vitest'
import { alpha, pending, repository, samplePage, samplePath } from '../../features/testing/release-fixture.ts'
import { guideRisk } from '../guide-risk.ts'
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
const bind = (segment?: string, id = 'search') => JSON.stringify({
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

it('checks a whole operation against a switch introduced on the other branch in either direction', () => {
  const { root, commit, git } = repository()
  const base = commit({ ...guide, [file]: spec({ ...op, ...inc }) })
  const whole = commit({ [group]: bind() })
  const operation = commit({ [group]: bind('$operation') })
  git(['switch', '-qc', 'parameter', base])
  const parameter = commit({ [file]: spec({ ...op, ...inc, parameters: [{ ...inc, ...param('limit') }] }),
    'config/promotion/groups/limit.yaml': bind('parameters/query/limit', 'limit') })
  for (const [head, target] of [[whole, parameter], [parameter, whole]]) {
    const scope = writingScope(root, base, head, target, open)
    expect(scope.issues.join()).toMatch(/目标分支.*认领/)
    expect(scope.catalog.map(row => row.state)).toEqual(['review', 'review'])
  }
  expect(writingScope(root, base, parameter, operation, open).issues).toEqual([])
  expect(writingScope(root, base, operation, parameter, open).issues).toEqual([])
}, 15_000)

it('notices widening an operation-only claim even if the branch still has just one switch', () => {
  const { root, commit, git } = repository()
  const base = commit({ ...guide, [file]: spec({ ...op, ...inc }), [group]: bind('$operation') })
  const whole = commit({ [group]: bind() })
  git(['switch', '-qc', 'parameter', base])
  const parameter = commit({ [file]: spec({ ...op, ...inc, parameters: [{ ...inc, ...param('limit') }] }),
    'config/promotion/groups/limit.yaml': bind('parameters/query/limit', 'limit') })
  expect(writingScope(root, base, whole, parameter, open).issues.join()).toMatch(/目标分支.*认领/)
  expect(writingScope(root, base, parameter, whole, open).issues.join()).toMatch(/目标分支.*认领/)
})

const auth = (key: string) => ({
  ...inc, in: 'header', name: 'Authorization', 'x-base-url-target': [key], schema: { type: 'string' },
})
const headers = (...parameters: object[]) => spec({ ...op, parameters,
  'x-base-urls': [{ key: 'cluster' }, { key: 'on-demand-compute' }] })
const cluster = auth('cluster')
const compute = auth('on-demand-compute')

it('distinguishes same-name preview headers by base URL without losing unrelated guide changes', () => {
  const { root, commit } = repository()
  const base = commit({ ...guide, ...samplePage, [alpha]: pending, [file]: headers(cluster, compute), [group]: bind() })
  function review(head: string) {
    return writingScope(root, base, head, base, open, guideRisk(root, base, head).items, restRisk(root, base, head).items)
  }
  const edit = { [samplePath + 'source.md']: samplePage[samplePath + 'source.md'].replace('Preview', 'Updated') }
  const head = commit({ ...edit, [file]: headers(compute, { ...cluster, description: 'PRIVATE' }) })
  const scope = review(head)
  expect(scope.units).toMatchObject([{ feature: 'alpha' }, { feature: 'search',
    switches: ['rest/' + file + '#/paths/~1demo/post/parameters/1'] }])
  expect(scope.units[1].items[0].labels[0]).toContain('cluster')
  expect(scope).toMatchObject({ issues: [], pending: [], removed: [] })
  expect(JSON.stringify(scope)).not.toContain('PRIVATE')
  const guideOnly = commit({ [file]: headers(cluster, compute) })
  expect(review(guideOnly)).toMatchObject({ issues: [], units: [{ feature: 'alpha' }], pending: [], removed: [] })
}, 15_000)

it('preserves the two assigned header identities across reordering and removal', () => {
  const { root, commit } = repository()
  const base = commit({ ...guide, [file]: headers(cluster, compute), [group]: bind() })
  const reorder = commit({ [file]: headers(compute, cluster) })
  const result = writingScope(root, base, reorder, base, open, [], restRisk(root, base, reorder).items)
  expect(result).toMatchObject({ issues: [], units: [], pending: [], removed: [] })
  const fewer = writingScope(root, base, commit({ [file]: headers(compute) }), base, open)
  expect(fewer).toMatchObject({ issues: [], units: [], pending: [],
    removed: [{ switches: ['rest/' + file + '#/paths/~1demo/post/parameters/0'] }] })
})

it('keeps independent plan changes when two REST switches really do share a comparison identity', () => {
  const { root, commit } = repository()
  const other = folder + 'other.json'
  const base = commit({ ...guide, ...samplePage, [alpha]: pending, [file]: headers(cluster, cluster), [group]: bind(),
    [other]: spec({ ...op, ...inc }).replace('/demo', '/other') })
  const head = commit({ [alpha]: pending.replace('Sample', 'Updated'),
    'config/promotion/groups/other.yaml': bind('$operation', 'other').replace('/demo', '/other') })
  const scope = writingScope(root, base, head, base, open)
  expect(scope.issues.length).toBeGreaterThan(0)
  expect(scope.units.map(unit => unit.feature)).toEqual(['alpha', 'other'])
  expect(scope.removed).toEqual([])
  expect(scope.pending).toEqual([])
})

it('tracks scoped headers before assignment, including the transition from one header to two', () => {
  const { root, commit } = repository()
  const base = commit({ ...guide, [file]: headers(cluster) })
  const head = commit({ [file]: headers(compute, cluster) })
  const result = writingScope(root, base, head, base, open)
  expect(result.issues).toEqual([])
  expect(result.pending).toMatchObject([{ id: 'rest/' + file + '#/paths/~1demo/post/parameters/0' }])
  expect(result.pending[0].labels[0]).toContain('on-demand-compute')
  const reordered = commit({ [file]: headers(cluster, compute) })
  expect(writingScope(root, head, reordered, head, open)).toMatchObject({ issues: [], pending: [], units: [], removed: [] })
})

it('does not move a duplicate warning onto an unrelated parameter that takes its old array slot', () => {
  const { root, commit } = repository()
  const limit = { ...param('limit'), ...inc }
  const base = commit({ ...guide, [file]: headers(cluster, cluster, limit) })
  const head = commit({ [file]: headers(limit, cluster, cluster), [group]: bind('parameters/query/limit') })
  const scope = writingScope(root, base, head, base, open)
  expect(scope.issues.length).toBeGreaterThan(0)
  expect(scope.units).toMatchObject([{ feature: 'search', items: [{ labels: ['POST /demo parameters/query/limit'] }] }])
  const released = writingScope(root, head, base, head, open)
  expect(released.removed).toHaveLength(1)
  expect(released.pending).toMatchObject([{ labels: ['POST /demo parameters/query/limit'] }])
})

it('retains independent guide claims when malformed parameter data prevents resolving base URLs', () => {
  const { root, commit } = repository()
  const invalid = spec({}, { paths: { '/demo': {
    parameters: [param('shared')], post: { ...op, parameters: [null, cluster] },
  } } })
  const base = commit({ ...guide, ...samplePage, [alpha]: pending, [file]: invalid, [group]: bind() })
  const head = commit({ [alpha]: pending.replace('Sample', 'Revised') })
  const result = writingScope(root, base, head, base, open)
  expect(result.issues.length).toBeGreaterThan(0)
  expect(result.units.map(unit => unit.feature)).toEqual(['alpha'])
})

it('uses the declared segment to detect parallel claims when a base URL changes', () => {
  const { root, commit, git } = repository()
  const segment = 'parameters/header/Authorization'
  const base = commit({ ...guide, [file]: headers(cluster) })
  const first = commit({ [group]: bind(segment) })
  git(['switch', '-qc', 'moved', base])
  const second = commit({ [file]: headers(compute), 'config/promotion/groups/access.yaml': bind(segment, 'access') })
  for (const [head, target] of [[first, second], [second, first]]) {
    expect(writingScope(root, base, head, target, open).issues.join()).toMatch(/目标分支.*认领/)
  }
})

it('detects a new consumer of an already owned parameter on the other branch', () => {
  const { root, commit, git } = repository()
  const ref = { $ref: '#/components/parameters/Limit' }
  const body = (included: boolean) => spec(op, {
    components: { parameters: { Limit: { ...inc, ...param('limit') } } },
    paths: {
      '/demo': { post: { ...op, ...inc, parameters: included ? [ref] : [] } },
      '/two': { get: { ...op, parameters: [ref] } },
    },
  })
  const base = commit({ ...guide, [file]: body(false),
    'config/promotion/groups/limit.yaml': bind('parameters/query/limit', 'limit').replace('post /demo', 'get /two') })
  const first = commit({ [group]: bind() })
  const specific = commit({ [group]: bind('$operation') })
  git(['switch', '-qc', 'new-consumer', base])
  const second = commit({ [file]: body(true) })
  for (const [head, target] of [[first, second], [second, first]]) {
    expect(writingScope(root, base, head, target, open).issues.join()).toMatch(/目标分支.*认领/)
  }
  for (const [head, target] of [[specific, second], [second, specific]]) {
    expect(writingScope(root, base, head, target, open).issues).toEqual([])
  }
}, 15_000)
