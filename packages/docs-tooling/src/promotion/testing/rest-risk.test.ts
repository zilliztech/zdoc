// @vitest-environment node
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { buildPublicSpec } from '../../reference/rest/specBundle.js'
import { folder } from '../rest-provenance.ts'
import { restRisk } from '../rest-risk.ts'

const file = folder + 'api.json'
const shared = folder + 'shared.json'
const path = '/v2/demo'
const tag = 'Demo (V2)'
const include = { 'x-next-channel': 'include' }
const cloud = { 'x-include-target': ['zilliz'] }
const op = { ...cloud, summary: 'Demo', tags: [tag], responses: {} }
const spec = (post: object) => JSON.stringify({ openapi: '3.0.1', tags: [{ name: tag }], paths: { [path]: { post } } })
const param = (name: string, extra = {}) => ({ name, in: 'query', schema: { type: 'integer' }, ...extra })
const body = (schema: object, extra = {}) => ({ content: { 'application/json': { schema, ...extra } } })
const schema = (properties: object, required: string[] = []) => ({ type: 'object', properties, required })
const field = { type: 'string', ...include, ...cloud }
const locales = ['en-US', 'zh-CN', 'ja-JP']
const pages = [
  'content/en/reference', 'content/zh-CN/reference', 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current',
].map(root => root + '/api/restful/restful/v2/demo/demo-v2.mdx')
const downloads = [
  'build/en/openapi/zilliz-v2.json', 'build/zh-CN/openapi/zilliz-v2.json',
  'build/en/openapi/zilliz-v2-ja-JP.json', 'build/en/ja-JP/openapi/zilliz-v2-ja-JP.json',
]

function page(specs: object, lang: string) {
  return [
    '---', 'slug: /restful/demo-v2', 'title: "Demo (V2) | RESTful"', 'sidebar_label: "Demo (V2)"',
    'sidebar_custom_props:', '  badges: ["post"]', '---', '# Demo (V2)',
    "import RestSpecs from '@site/src/components/RestSpecs';",
    '<RestSpecs specs={specs} endpoint={endpoint} method={method} target="zilliz" lang="' + lang + '" />',
    'export const specs = ' + JSON.stringify(specs), 'export const endpoint = "/v2/demo"', 'export const method = "post"',
  ].join('\n')
}

it('starts with unmarked additions even when channels agree, and reads only pinned commits', () => {
  const { root, commit, git } = repository()
  const old = param('limit')
  const add = param('offset', { required: true })
  const base = commit({ [file]: spec({ ...op, parameters: [old] }) })
  const head = commit({ [file]: spec({ ...op, parameters: [add, old] }) })
  const later = commit({ [file]: spec({ ...op, parameters: [old, { ...add, description: 'author-private' }] }) })
  const unrelated = commit({ [file]: spec({ ...op, parameters: [{ ...old, description: 'typo' }, add] }) })
  writeFileSync(join(root, file), 'unfinished edit')
  const state = () => [git(['show-ref']), git(['status', '--porcelain']), git(['diff'])]
  const initial = state()
  const result = restRisk(root, base, head)
  expect(result.issues).toEqual([])
  expect(result.items).toMatchObject([{
    change: 'added', kind: 'parameter', current: true, next: true, status: 'review',
    pointer: '/paths/~1v2~1demo/post/parameters/0', label: expect.stringMatching(/POST .*query.*offset/),
    uses: [{ required: true, parameter: { name: 'offset', in: 'query' } }],
    fix: expect.stringMatching(/include.*逐项/),
  }])
  const [item] = result.items
  expect(item.views.map(view => view.local?.current.required)).toEqual([true, true, true])
  expect(item.downloads.map(row => row.asset)).toEqual(downloads)
  expect(item.downloads.every(row => row.local?.definition && row.status === 'unverified')).toBe(true)
  expect(restRisk(root, base, unrelated).items.find(row => row.id === item.id)?.fingerprint).toBe(item.fingerprint)
  const revised = restRisk(root, base, later)
  expect(revised.items[0].id).toBe(item.id)
  expect(revised.items[0].fingerprint).not.toBe(item.fingerprint)
  expect(JSON.stringify(revised)).not.toMatch(/author-private|unfinished edit|approved/)
  expect(restRisk(root, base, head)).toEqual(result)
  expect(restRisk(root, head, head)).toEqual({ items: [], issues: [] })
  expect(() => restRisk(root, 'HEAD', head)).toThrow(/exact local base/)
  expect(() => restRisk(root, base, 'master')).toThrow(/exact local head/)
  expect(state()).toEqual(initial)
})

it('keeps operation and child locations without asking for nested marks under an include', () => {
  const { root, commit } = repository()
  const base = commit({ [file]: spec(op) })
  const post = { ...op, ...include, parameters: [param('q')], requestBody: body(schema({ id: { type: 'string' } })) }
  const head = commit({ [file]: JSON.stringify({ tags: [{ name: tag }], paths: {
    [path]: { post: op }, '/new': { post }, '/public': { post: op },
  } }) })
  const { items } = restRisk(root, base, head)
  expect(items.find(row => row.label === 'POST /public')).toMatchObject({ status: 'review', current: true, next: true })
  const staged = items.filter(row => row.label.startsWith('POST /new'))
  expect(staged).toHaveLength(3)
  for (const item of staged) {
    expect(item).toMatchObject({ current: false, next: true, status: 'unverified' })
    expect(item.downloads.every(check => !check.local?.definition && check.status === 'unverified')).toBe(true)
    if (item.kind !== 'operation') expect(item.fix).toContain('无需重复标记')
  }
})

it('expands a shared component across requests and responses, keeping language, required and branch scope', () => {
  const { root, commit } = repository()
  const ref = { $ref: '#/components/schemas/Data' }
  const sample = { value: { nested: [{ secret: 'private-example' }], secret: 'other' } }
  const source = JSON.stringify({ tags: [{ name: tag }], paths: {
    [path]: { post: { ...op, requestBody: body(ref), responses: { 201: body(ref, { examples: { demo: sample } }) } } },
    '/other': { get: { ...op, ...include, 'x-include-langs': ['ja-JP'], responses: { 200: body(ref) } } },
  } })
  const definitions = (added: boolean) => JSON.stringify({ components: { schemas: { Data: schema({
    nested: { type: 'array', items: added ? schema({ secret: field }, ['secret']) : schema({}) },
  }) } } })
  const base = commit({ [file]: source, [shared]: definitions(false) })
  const head = commit({ [shared]: definitions(true) })
  const { items, issues } = restRisk(root, base, head)
  expect(issues).toEqual([])
  expect(items).toHaveLength(1)
  const [row] = items
  expect(row).toMatchObject({ file: shared, pointer: '/components/schemas/Data/properties/nested/items/properties/secret',
    current: false, next: true, status: 'review', reason: expect.stringContaining('示例') })
  expect(row.uses.map(use => [use.method, use.location.slice(0, 2), use.required, use.inherited])).toEqual([
    ['post', ['requestBody', 'content'], true, false], ['post', ['responses', '201'], true, false],
    ['get', ['responses', '200'], true, true],
  ])
  expect(row.views.map(view => view.language)).toEqual([...locales, ...locales, 'ja-JP'])
  expect(row.views.map(view => view.local?.current.example)).toEqual([false, false, false, true, true, true, false])
  expect(JSON.stringify(row)).not.toContain('private-example')
})

it('checks each committed JSON independently, including stale required, example-only and page-only leaks', () => {
  const { root, commit } = repository()
  const response = (data = {}) => ({ ...op, responses: { 200: body(schema({ future: field }, ['future']), data) } })
  const base = commit({ [file]: spec({ ...op, responses: { 200: body(schema({})) } }) })
  const source = spec(response())
  const toolingSha = commit({ [file]: source })
  const artifacts: Record<string, string> = {}
  for (const [i, lang] of locales.entries()) {
    const locale = lang === 'en-US' ? 'en' : lang
    artifacts[pages[i]] = page(response(), lang)
    artifacts['generated/' + locale + '/manifests/rest-derivation.json'] = JSON.stringify({
      schemaVersion: 1, generatedAt: '2026-12-28T03:04:05.000Z', locale, toolingSha,
      fragmentHashes: { 'api.json': createHash('sha256').update(source).digest('hex') },
    })
    artifacts[downloads[i]] = JSON.stringify(buildPublicSpec(JSON.parse(source), { target: 'zilliz', version: 'v2', lang }))
  }
  artifacts[downloads[3]] = artifacts[downloads[2]]
  const complete = commit(artifacts)
  const [ok] = restRisk(root, base, complete).items
  expect(ok.status).toBe('preview')
  expect(ok.views.every(row => row.status === 'matched' && row.actual?.next.required && !row.actual.current.required)).toBe(true)
  expect(ok.downloads.every(row => row.status === 'matched' && !row.actual?.definition && !row.actual?.required)).toBe(true)
  const sample = { examples: { other: { value: { future: 'author-private' } } } }
  const edit = (data: object) => {
    const parsed = JSON.parse(artifacts[downloads[3]])
    Object.assign(parsed.paths[path].post.responses['200'].content['application/json'], data)
    return JSON.stringify(parsed)
  }
  for (const [content, cause] of [[sample, '示例'], [{ schema: schema({}, ['future']) }, 'required'],
    [{ schema: schema({ future: { type: 'string' } }) }, '定义']] as const) {
    const head = commit({ [downloads[3]]: edit(content) })
    const [bad] = restRisk(root, base, head).items
    expect(bad.status).toBe('review')
    expect(bad.downloads.map(d => d.status)).toEqual(['matched', 'matched', 'matched', 'leak'])
    expect(bad.downloads[3].reason).toContain(cause)
  }
  const missing = commit({ [downloads[3]]: null })
  expect(restRisk(root, base, missing).items[0]).toMatchObject({ status: 'unverified' })
  const leaked = commit({ [downloads[3]]: artifacts[downloads[3]], [pages[1]]: page(response(sample), 'zh-CN') })
  const [row] = restRisk(root, base, leaked).items
  expect(row.views.map(v => v.status)).toEqual(['matched', 'leak', 'matched'])
  expect(row.views[1].path).toBe(pages[1])
  expect(JSON.stringify(row)).not.toContain('author-private')
})

it('preserves author edits as advisory updates, and reports unresolved references without exposing data', () => {
  const { root, commit, git } = repository()
  const content = (name: string, required: boolean) => spec({ ...op, parameters: [param('limit', { required })],
    requestBody: body(schema({ dictionaryId: field }), { example: { dictionaryId: name } }) })
  const base = commit({ [file]: content('upstream', false) })
  const head = commit({ [file]: content('author-private', true) })
  const report = restRisk(root, base, head)
  expect(report.items).toHaveLength(2)
  expect(report.items.every(row => row.change === 'updated' && row.status === 'review' && row.fix.includes('作者'))).toBe(true)
  expect(git(['show', head + ':' + file])).toBe(content('author-private', true))
  expect(JSON.stringify(report)).not.toContain('author-private')
  const broken = commit({ [file]: spec({ ...op, requestBody: body({ $ref: '#/components/schemas/private-token' }) }) })
  const result = restRisk(root, head, broken)
  expect(result.issues).toContainEqual(expect.objectContaining({ reason: expect.stringContaining('$ref') }))
  expect(JSON.stringify(result)).not.toContain('private-token')
})

it('distinguishes base URL scopes and parameter locations, ignores parameter reorder, and surfaces bad marks', () => {
  const { root, commit } = repository()
  const auth = (name: string) => param('Authorization', { in: 'header', 'x-base-url-target': [name] })
  const old = [auth('cluster'), auth('on-demand-compute')]
  const base = commit({ [file]: spec({ ...op, parameters: old }) })
  const reordered = commit({ [file]: spec({ ...op, parameters: [...old].reverse() }) })
  expect(restRisk(root, base, reordered)).toEqual({ items: [], issues: [] })
  const invalid = commit({ [file]: spec({ ...op, parameters: [...old, param('Authorization', { 'x-next-channel': 'typo' })] }) })
  const report = restRisk(root, base, invalid)
  expect(report.items).toMatchObject([{ kind: 'parameter', change: 'added', status: 'review' }])
  expect(report.issues.some(issue => issue.reason.includes('x-next-channel'))).toBe(true)
  const unscoped = commit({ [file]: spec({ tags: op.tags, summary: op.summary, parameters: [param('new', include)] }) })
  expect(restRisk(root, base, unscoped).items.find(item => item.kind === 'parameter')?.fix).toContain('Milvus')
})

it('does not treat a generated page without a matching origin record as proof, or confuse a query sample with its table', () => {
  const { root, commit } = repository()
  const old = param('present')
  const base = commit({ [file]: spec({ ...op, parameters: [old] }) })
  const post = { ...op, parameters: [old, param('future', include)] }
  const head = commit({ [file]: spec(post), [pages[0]]: page(post, 'en-US') })
  const [item] = restRisk(root, base, head).items
  expect(item.status).toBe('unverified')
  expect(item.views[0]).toMatchObject({
    status: 'unverified', reason: expect.stringContaining('生成记录'),
    actual: { current: { definition: false }, next: { definition: true } },
  })
  const updated = { ...post, 'x-request-examples': [{ query: 'present=1&future=2' }] }
  const sample = commit({ [file]: spec(updated), [pages[0]]: page(updated, 'en-US') })
  const row = restRisk(root, base, sample).items.find(entry => entry.kind === 'parameter')!
  expect(row.views[0]).toMatchObject({ status: 'leak', actual: { current: { definition: false, example: true } } })
})

it('surfaces standalone author sample revisions without echoing either value, and isolates invalid Git inputs', () => {
  const { root, commit } = repository()
  const sample = (name: string) => spec({ ...op, requestBody: body(schema({}), { example: { name } }) })
  const base = commit({ [file]: sample('upstream-private') })
  const head = commit({ [file]: sample('edited-private') })
  const result = restRisk(root, base, head)
  expect(result.items).toMatchObject([{ kind: 'operation', change: 'updated', status: 'review' }])
  expect(JSON.stringify(result)).not.toContain('private')
  const bad = commit({ [file]: '{invalid-private' })
  const failure = restRisk(root, bad, head)
  expect(failure.items).toEqual([])
  expect(failure.issues).toMatchObject([{ file, reason: expect.stringContaining('base') }])
  expect(JSON.stringify(failure)).not.toContain('private')
})

it('lists an added path-level parameter once across methods and respects operation overrides', () => {
  const { root, commit } = repository()
  const api = (parameters: object[]) => JSON.stringify({ tags: [{ name: tag }], paths: {
    [path]: { get: op, post: { ...op, parameters: [param('old')] }, put: { ...op, parameters: [param('future')] }, parameters },
  } })
  const base = commit({ [file]: api([]) })
  const head = commit({ [file]: api([param('future')]) })
  const { items } = restRisk(root, base, head)
  expect(items).toMatchObject([{
    pointer: '/paths/~1v2~1demo/parameters/0', kind: 'parameter', change: 'added',
    uses: [{ method: 'get', pathLevel: true }, { method: 'post', pathLevel: true }],
  }])
  expect(items[0].views.every(row => row.status === 'unverified' && row.reason.includes('路径级'))).toBe(true)
  expect(items[0].downloads.every(row => row.status === 'unverified' && !row.local?.definition)).toBe(true)
})
