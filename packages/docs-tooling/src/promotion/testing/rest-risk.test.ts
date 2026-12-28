// @vitest-environment node
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { buildPublicSpec } from '../../reference/rest/specBundle.js'
import { resolveRefs } from '../../reference/rest/specLoader.js'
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

function evidence(post: object, pageFor = (_lang: string) => post, extra = {}) {
  const { root, commit } = repository()
  const input = (operation: object) => JSON.stringify({ ...JSON.parse(spec(operation)), ...extra })
  return (original: object) => {
    const base = commit({ [file]: input(original) })
    const text = input(post)
    const toolingSha = commit({ [file]: text })
    const raw = JSON.parse(text)
    const merged = { ...raw, paths: resolveRefs(raw.paths, raw) }
    const artifacts: Record<string, string> = {}
    for (const [i, lang] of locales.entries()) {
      const locale = lang === 'en-US' ? 'en' : lang
      artifacts[pages[i]] = page(resolveRefs(pageFor(lang), raw), lang)
      artifacts['generated/' + locale + '/manifests/rest-derivation.json'] = JSON.stringify({
        schemaVersion: 1, generatedAt: '2026-12-28T03:04:05.000Z', locale, toolingSha,
        fragmentHashes: { 'api.json': createHash('sha256').update(text).digest('hex') },
      })
      artifacts[downloads[i]] = JSON.stringify(buildPublicSpec(merged, { target: 'zilliz', version: 'v2', lang }))
    }
    artifacts[downloads[3]] = artifacts[downloads[2]]
    const complete = commit(artifacts)
    return { review: (head = complete) => restRisk(root, base, head), artifacts, commit, toolingSha }
  }
}

it('checks parameters published only in the static downloads even without any page language', () => {
  const shared = { summary: op.summary, tags: op.tags, responses: {} }
  const target = param('future', { 'x-include-target': ['milvus'] })
  const { review, toolingSha } = evidence({ ...shared, parameters: [target] })(shared)
  for (const result of [review(), review(toolingSha)]) {
    expect(result.items.map(item => item.change)).toEqual(['added'])
    const [item] = result.items
    expect(item.status).toBe('review')
    expect(item.uses[0].languages).toEqual([])
    expect(item.downloads.map(d => d.local?.definition)).toEqual([true, true, true, true])
    expect(item.views.every(v => !v.local?.current.definition)).toBe(true)
  }
  const oneLanguage = { ...op, 'x-include-langs': ['en-US'] }
  const scoped = param('future', { 'x-include-langs': ['zh-CN'] })
  const conflict = evidence({ ...oneLanguage, parameters: [scoped] }, () => oneLanguage)(oneLanguage)
  expect(conflict.review().items[0]?.downloads.filter(d => d.actual?.definition)).toHaveLength(4)
})

it('checks separately targeted samples on pages where the definition was filtered out', () => {
  const response = (properties: object, samples = {}) => ({ ...op, responses: {
    200: body(schema(properties), { examples: samples }),
  } })
  const future = { ...field, 'x-include-langs': ['en-US'] }
  const samples = { zh: { 'x-target-lang': 'zh-CN', value: { future: 'private-sample' } } }
  const post = response({ future }, samples)
  const { review, toolingSha } = evidence(post, lang => lang === 'en-US' ? post : response({}, samples))(response({}))
  const [item] = review().items
  expect(item.views.map(v => v.status)).toEqual(['matched', 'leak', 'matched'])
  expect(item.views[1].actual?.current.example).toBe(true)
  expect(item.status).toBe('review')
  expect(review(toolingSha).items[0].reason).toContain('示例')
  expect(JSON.stringify(item)).not.toContain('private-sample')
  const safe = response({ future })
  const clean = evidence(safe, lang => lang === 'en-US' ? safe : response({}))(response({}))
  expect(clean.review().items[0].status).toBe('preview')
  const stale = clean.commit({ [pages[1]]: page(response({}, samples), 'zh-CN') })
  expect(clean.review(stale).items[0].views[1].status).toBe('leak')
})

const tabs = { 'x-base-urls': [{ key: 'cluster' }, { key: 'on-demand-compute' }] }
const tab = (key: string) => ({ 'x-base-url-target': [key] })

it('detects query samples rendered only after switching away from the first base URL', () => {
  const existing = param('normal', tab('on-demand-compute'))
  const old = { ...op, ...tabs, parameters: [existing], 'x-request-examples': [{ query: 'future=1' }] }
  const { review, toolingSha } = evidence({ ...old, parameters: [existing, param('future', include)] })(old)
  const [row] = review().items
  expect(row.views.map(v => v.status)).toEqual(['leak', 'leak', 'leak'])
  expect(row.views.every(v => v.local?.current.example && v.actual?.current.example)).toBe(true)
  expect(review(toolingSha).items[0].status).toBe('review')
})

it('keeps direct schema property references together, including unchanged consumers and local wrapper gates', () => {
  const ref = () => ({ $ref: '#/components/schemas/Common/properties/id' })
  const components = { schemas: { Common: schema({ id: field }) } }
  const old = { ...op, requestBody: body(schema({ id: ref() }), { example: { id: 'private-sample' } }) }
  const post = { ...old, responses: { 200: body(schema({ id: ref(), local: { ...ref(), ...include } })) } }
  const { review } = evidence(post, () => post, { components })(old)
  const result = review()
  expect(result.items).toHaveLength(2)
  const row = result.items.find(item => item.pointer === '/components/schemas/Common/properties/id')
  expect(row?.uses.map(use => [use.location[0], use.change])).toEqual([['requestBody', 'unchanged'], ['responses', 'added']])
  expect(row?.views.map(v => v.status)).toEqual(['leak', 'leak', 'leak', 'matched', 'matched', 'matched'])
  expect(row?.status).toBe('review')
  expect(result.items.find(item => item.pointer.endsWith('/local'))?.uses).toHaveLength(1)
  expect(JSON.stringify(result)).not.toContain('private-sample')
})

it('checks inherited path parameters in each final download, including references', () => {
  const { review, artifacts, commit } = evidence({ ...op, parameters: [param('future', include)] })(op)
  expect(review().items[0].status).toBe('preview')
  const parsed = JSON.parse(artifacts[downloads[3]])
  parsed.components = { parameters: { inherited: param('future', { required: true, example: 2 }) } }
  parsed.paths[path].parameters = [{ $ref: '#/components/parameters/inherited' }]
  const head = commit({ [downloads[3]]: JSON.stringify(parsed) })
  const [item] = review(head).items
  expect(item.downloads.map(d => d.status)).toEqual(['matched', 'matched', 'matched', 'leak'])
  expect(item.downloads[3].actual).toEqual({ definition: true, required: true, example: true })
  expect(item.status).toBe('review')
})

it('attributes same-name parameters to their own base URL before checking stripped downloads', () => {
  const auth = (key: string, extra = {}) => param('Authorization', { in: 'header', ...tab(key), ...extra })
  const existing = auth('cluster', { required: true })
  const old = { ...op, ...tabs, parameters: [existing] }
  const post = { ...old, parameters: [existing, auth('on-demand-compute', include)] }
  const { review, artifacts, commit, toolingSha } = evidence(post)(old)
  const result = review()
  expect(result.items.map(r => r.change)).toEqual(['added'])
  const [item] = result.items
  expect(item.status).toBe('preview')
  expect(item.views.every(v => v.actual?.next.definition && !v.actual.current.definition && !v.actual.next.required)).toBe(true)
  expect(item.downloads.every(d => d.status === 'matched' && !d.local?.definition && !d.actual?.definition)).toBe(true)
  expect(review(toolingSha).items[0].status).toBe('unverified')
  const parsed = JSON.parse(artifacts[downloads[1]])
  parsed.paths[path].post.parameters.push(param('Authorization', { in: 'header' }))
  const stale = commit({ [downloads[1]]: JSON.stringify(parsed) })
  expect(review(stale).items[0].downloads[1].status).toBe('leak')
})

it('keeps an independent body sample hint alongside a staged parameter or unrelated field', () => {
  const old = { ...op, requestBody: body(schema({}), { example: { note: 'before-private' } }) }
  const post = { ...op, parameters: [param('future', include)],
    requestBody: body(schema({ staged: field }), { example: { note: 'after-private' } }) }
  const result = evidence(post)(old).review()
  expect(result.items.map(item => item.kind).sort()).toEqual(['operation', 'parameter', 'property'])
  const hint = result.items.find(item => item.kind === 'operation')
  expect(hint?.change).toBe('updated')
  expect(hint?.status).toBe('review')
  expect(JSON.stringify(result)).not.toContain('private')
})

it('attributes a public query sample only to the tab that renders its request section', () => {
  const current = param('limit', tab('cluster'))
  const staged = param('limit', { ...tab('on-demand-compute'), ...include })
  const old = { ...op, ...tabs, parameters: [current], 'x-request-examples': [{ query: 'limit=1' }] }
  const post = { ...old, parameters: [current, staged] }
  const { review } = evidence(post)(old)
  const result = review()
  expect(result.items.map(item => item.status)).toEqual(['preview'])
  expect(result.items[0].views.every(v => !v.actual?.current.example && v.actual?.next.example)).toBe(true)
  const visibleOnBoth = { ...post, parameters: [...post.parameters, param('always')] }
  const mixed = evidence(visibleOnBoth)(old).review()
  const row = mixed.items.find(item => item.uses[0].baseUrls?.includes('on-demand-compute'))
  expect(row?.views.map(v => v.status)).toEqual(['leak', 'leak', 'leak'])
})

it('does not match a page missing one of several intended base URL tabs', () => {
  const scoped = param('future', { ...include, 'x-base-url-target': ['cluster', 'on-demand-compute'] })
  const old = { ...op, ...tabs }
  const post = { ...old, parameters: [scoped] }
  const { review } = evidence(post, lang => lang === 'en-US' ? { ...post, 'x-base-urls': tabs['x-base-urls'].slice(0, 1) } : post)(old)
  expect(review().items[0].views.map(v => v.status)).toEqual(['mismatch', 'matched', 'matched'])
})

it('uses the runtime language filter on named examples and the generator filter on arrays', () => {
  const sample = { 'x-include-langs': ['zh-CN'], value: { future: 'private-example' } }
  const media = body(schema({ future: field }), { examples: { demo: sample } })
  const old = { ...op, 'x-include-langs': ['en-US'] }
  const post = { ...old, requestBody: media, responses: { 200: media },
    parameters: [param('normal'), param('future', include)],
    'x-request-examples': [{ 'x-include-langs': ['zh-CN'], query: 'future=2' }] }
  const { review, toolingSha } = evidence(post, () => ({ ...post, 'x-request-examples': [] }))(old)
  const result = review()
  const fields = result.items.filter(item => item.kind === 'property')
  expect(fields).toHaveLength(2)
  for (const item of fields) {
    expect(item.status).toBe('review')
    expect(item.views).toMatchObject([{ language: 'en-US', status: 'leak',
      local: { current: { example: true } }, actual: { current: { example: true } } }])
  }
  expect(result.items.find(item => item.uses[0].parameter?.name === 'future')?.status).toBe('preview')
  expect(review(toolingSha).items.filter(item => item.kind === 'property').every(item => item.reason.includes('示例'))).toBe(true)
  expect(JSON.stringify(result)).not.toContain('private-example')
})

it('detects overlapping public parameters on a stale page even when the exact staged variant is present', () => {
  const old = { ...op, ...tabs, 'x-base-urls': [...tabs['x-base-urls'], { key: 'extra' }] }
  const staged = param('future', { ...include, 'x-base-url-target': ['cluster', 'on-demand-compute'] })
  const post = { ...old, parameters: [staged] }
  const peers = [
    { 'x-base-url-target': ['on-demand-compute', 'cluster'] },
    {},
    { 'x-base-url-target': ['extra', 'on-demand-compute'] },
  ]
  const { review, commit } = evidence(post, lang => ({ ...post, parameters: [
    param('future', { ...peers[locales.indexOf(lang)], required: true }), staged,
  ] }))(old)
  const [item] = review().items
  expect(item.status).toBe('review')
  expect(item.views.map(v => v.status)).toEqual(['leak', 'leak', 'leak'])
  expect(item.views.every(v => !v.local?.current.definition && v.actual?.current.definition && v.actual.current.required)).toBe(true)
  const safe = { ...post, parameters: [staged, param('future', tab('extra')),
    param('future', { in: 'header' }), param('future', { 'x-include-target': ['milvus'] })] }
  const clean = commit(Object.fromEntries(locales.map((lang, i) => [pages[i], page(safe, lang)])))
  expect(review(clean).items[0].status).toBe('preview')
})

it('checks an unrestricted staged parameter against public siblings even without committed pages', () => {
  const old = { ...op, ...tabs, parameters: [param('future', tab('on-demand-compute'))] }
  const post = { ...old, parameters: [...old.parameters, param('future', include)] }
  const { review, toolingSha } = evidence(post)(old)
  for (const result of [review(), review(toolingSha)]) {
    const item = result.items.find(row => row.change === 'added')!
    expect(item.status).toBe('review')
    expect(item.views.every(v => v.local?.current.definition)).toBe(true)
    expect(item.reason).toContain('当前版')
  }
})

it('keeps independent primitive and nested schema example edits alongside staged parameters and fields', () => {
  const post = (value: string, added = false) => ({
    ...op, parameters: added ? [param('sortBy', include)] : [],
    requestBody: body(schema(added ? { future: field } : {})),
    responses: { 200: body({ type: 'string', example: value }) },
  })
  const mixed = evidence(post('after-private', true))(post('before-private')).review()
  expect(mixed.items.map(item => item.kind).sort()).toEqual(['operation', 'parameter', 'property'])
  expect(mixed.items.find(item => item.kind === 'operation')).toMatchObject({ change: 'updated', status: 'review' })
  expect(JSON.stringify(mixed)).not.toContain('private')
  const nested = (value: string, added = false) => ({ ...op, parameters: added ? [param('sortBy', include)] : [],
    requestBody: body({ oneOf: [{ type: 'string', 'x-i18n': { 'zh-CN': { example: value } } }] }) })
  expect(evidence(nested('after', true))(nested('before')).review().items.map(i => i.kind).sort()).toEqual(['operation', 'parameter'])
  expect(evidence(post('same', true))(post('same')).review().items.map(i => i.kind).sort()).toEqual(['parameter', 'property'])
})
