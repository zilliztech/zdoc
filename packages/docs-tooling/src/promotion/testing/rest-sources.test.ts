// @vitest-environment node
import { expect, it } from 'vitest'
import { scanRestSources } from '../rest-sources.ts'

const root = 'packages/docs-tooling/src/reference/rest/meta/openapi/'
const api = root + '01-api.json'
const shared = root + '02-shared.json'
const languages = ['en-US', 'zh-CN', 'ja-JP']
const cloud = { 'x-include-target': ['zilliz'] }
const include = { ...cloud, 'x-next-channel': 'include' }
const exclude = { ...cloud, 'x-next-channel': 'exclude' }
const tag = { name: 'Example (V2)' }
const operation = { tags: [tag.name] }
const body = (schema: unknown) => ({ content: { 'application/json': { schema } } })
const schemaPath = ['content', 'application/json', 'schema']
const spec = (paths: object, components = {}) => JSON.stringify({ tags: [tag], paths, components })

it('keeps one original pointer and every resolved use across consumers, branches and recursive references', () => {
  const tree = { $ref: '#/components/schemas/A~1B~0' }
  const components = {
    schemas: {
      'A/B~': { properties: { 'a~/b': include, children: { items: tree } } },
    },
    requestBodies: { Create: body({ allOf: [tree] }) },
    responses: { Result: body({ anyOf: [tree, { items: tree, 'x-include-langs': 'zh-CN' }] }) },
  }
  const result = { $ref: '#/components/responses/Result' }
  const files = new Map([
    [shared, spec({}, components)],
    [api, spec({
      '/v2/x': { post: {
        ...operation, requestBody: { $ref: '#/components/requestBodies/Create' },
        responses: { 200: result, 201: body(tree) },
      } },
      '/v2/y': { get: { ...operation, 'x-include-langs': ['ja-JP'], responses: { 200: body(tree) } } },
    })],
  ])
  const post = { path: '/v2/x', method: 'post', languages }
  const field = ['properties', 'a~/b']
  const response = ['responses', '200', ...schemaPath, 'anyOf']
  const scan = scanRestSources(files)
  expect(scan).toEqual({
    issues: [],
    gates: [{
      file: shared, kind: 'property', pointer: '/components/schemas/A~1B~0/properties/a~0~1b', channel: 'include',
      uses: [
        { ...post, location: ['requestBody', ...schemaPath, 'allOf', '0', ...field] },
        { ...post, location: [...response, '0', ...field] },
        { ...post, languages: ['zh-CN'], location: [...response, '1', 'items', ...field] },
        { ...post, location: ['responses', '201', ...schemaPath, ...field] },
        { method: 'get', path: '/v2/y', languages: ['ja-JP'], location: ['responses', '200', ...schemaPath, ...field] },
      ],
    }],
  })
  expect(scanRestSources(new Map([...files].reverse()))).toEqual(scan)
})

it('retains the operation and parameter identity, using local components before the merged fallback and respecting siblings', () => {
  const path = '/v2/~a/{id}'
  const parameter = { name: 'id', in: 'path', ...exclude }
  const ref = { $ref: '#/components/parameters/Id' }
  const scan = scanRestSources(new Map([
    [api, spec({ [path]: { get: { ...operation, ...include, parameters: [ref, { ...ref, ...include, in: 'query' }] } } },
      { parameters: { Id: parameter } })],
    [shared, spec({}, { parameters: { Id: { ...parameter, name: 'different' } } })],
  ]))
  const use = { method: 'get', path, languages }
  const pointer = '/paths/~1v2~1~0a~1{id}/get'
  expect(scan.issues).toEqual([])
  expect(scan.gates).toHaveLength(3)
  expect(scan.gates).toEqual(expect.arrayContaining([
    { file: api, pointer, kind: 'operation', channel: 'include', uses: [{ ...use, location: [] }] },
    { file: api, pointer: '/components/parameters/Id', kind: 'parameter', channel: 'exclude',
      uses: [{ ...use, location: ['parameters', '0'], parameter: { name: 'id', in: 'path' } }] },
    { file: api, pointer: pointer + '/parameters/1', kind: 'parameter', channel: 'include',
      uses: [{ ...use, location: ['parameters', '1'], parameter: { name: 'id', in: 'query' } }] },
  ]))
})

it('intersects tag, operation, parameter and property visibility, ignoring non-schema data and non-gated positions', () => {
  const other = { 'x-include-target': ['milvus'] }
  const example = { properties: { fake: include }, $ref: '#/missing' }
  const input = {
    tags: [{ ...tag, 'x-include-langs': ['en-US', 'ja-JP'] }, { name: 'Other', ...other }],
    paths: {
      '/other': { get: { ...include, tags: ['Other'], requestBody: example } },
      '/public': {
        delete: { ...operation, ...include, ...other, requestBody: example },
        patch: {
          ...operation, ...cloud, 'x-include-langs': ['zh-CN', 'ja-JP'],
          parameters: [
            { ...include, name: 'old', in: 'query', 'x-include-langs': 'en-US' },
            { ...exclude, name: 'sort', in: 'query', example },
          ],
          requestBody: body({ oneOf: [
            { ...include, ...other, properties: { ignore: include } },
            { ...exclude, properties: {
              nested: { 'x-include-langs': 'zh-CN', properties: { hidden: include } },
              description: { 'x-next-channel': 'include' },
              other: { example, examples: [example], default: example, items: include },
            } },
          ] }),
          responses: { 200: { content: { 'application/json': { examples: { demo: { value: example } } } } } },
        },
      },
    },
    components: { schemas: { Unused: { properties: { unused: exclude } } } },
  }
  const scan = scanRestSources(new Map([[api, JSON.stringify(input)]]))
  const use = { path: '/public', method: 'patch', languages: ['ja-JP'] }
  expect(scan.issues).toEqual([])
  expect(scan.gates).toHaveLength(2)
  expect(scan.gates).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: 'parameter', uses: [{ ...use, location: ['parameters', '1'], parameter: { name: 'sort', in: 'query' } }] }),
    expect.objectContaining({ kind: 'property', uses: [{ ...use, location: ['requestBody', ...schemaPath, 'oneOf', '1', 'properties', 'description'] }] }),
  ]))
})

it('isolates unreadable fragments and unresolved references without copying raw input into issues', () => {
  const scan = scanRestSources(new Map([
    [api, spec({ '/v2/x': { get: { ...operation, ...exclude, responses: { 200: body({ $ref: '#/private/token' }) } } } })],
    [shared, '{ "private": "token", invalid }'],
  ]))
  expect(scan.gates).toMatchObject([{ kind: 'operation', channel: 'exclude' }])
  expect(scan.issues).toHaveLength(2)
  expect(scan.issues).toEqual(expect.arrayContaining([
    { file: api, reason: expect.stringContaining('$ref') },
    { file: shared, reason: expect.any(String) },
  ]))
  expect(JSON.stringify(scan)).not.toMatch(/private|token/)
})

it('groups repeated parameter uses with their effective name, location and language', () => {
  const ref = { $ref: '#/components/parameters/Filter' }
  const components = { parameters: { Filter: { name: 'filter', in: 'query', ...include, 'x-include-langs': ['en-US'] } } }
  const paths = { '/v2/x': {
    get: { ...operation, parameters: [ref] },
    post: { ...operation, parameters: [{ ...ref, name: 'region', in: 'header', 'x-include-langs': 'ja-JP' }] },
  } }
  const use = { path: '/v2/x', location: ['parameters', '0'] }
  expect(scanRestSources(new Map([[api, spec(paths, components)]]))).toEqual({
    issues: [],
    gates: [{
      file: api, pointer: '/components/parameters/Filter', kind: 'parameter', channel: 'include',
      uses: [
        { ...use, method: 'get', parameter: { name: 'filter', in: 'query' }, languages: ['en-US'] },
        { ...use, method: 'post', parameter: { name: 'region', in: 'header' }, languages: ['ja-JP'] },
      ],
    }],
  })
})

it('reports unresolved references once per relevant operation, including operations with no known gates', () => {
  const broken = { $ref: 'https://example.org/private?token=secret' }
  const paths = {
    '/live': { get: { ...operation, parameters: [broken], requestBody: broken } },
    '/hidden': { get: { ...operation, 'x-include-langs': [], requestBody: broken } },
    '/visible': { get: { ...operation, responses: { 'x-example': broken } } },
  }
  const scan = scanRestSources(new Map([[api, spec(paths)]]))
  expect(scan.gates).toEqual([])
  expect(scan.issues).toEqual([{ file: api, reason: expect.stringContaining('/live') }])
  expect(JSON.stringify(scan.issues)).not.toMatch(/private|secret/)
})

it('resolves path items and keeps each endpoint using the shared operation', () => {
  const item = { $ref: '#/components/pathItems/Shared' }
  const scan = scanRestSources(new Map([
    [api, spec({ '/first': item, '/second': item })],
    [shared, spec({}, { pathItems: { Shared: { post: { ...operation, ...include } } } })],
  ]))
  const use = { method: 'post', languages, location: [] }
  expect(scan).toEqual({
    issues: [],
    gates: [{
      file: shared, pointer: '/components/pathItems/Shared/post', kind: 'operation', channel: 'include',
      uses: [{ ...use, path: '/first' }, { ...use, path: '/second' }],
    }],
  })
})

it('limits a gated property to the language of its containing response branch', () => {
  const response = body({ anyOf: [{ properties: {} },
    { 'x-target-lang': 'en-US', properties: { code: include } }] })
  const scan = scanRestSources(new Map([[api, spec({ '/x': { get: { ...operation, responses: { 200: response } } } })]]))
  expect(scan.gates).toMatchObject([{ uses: [{ languages: ['en-US'] }] }])
})
