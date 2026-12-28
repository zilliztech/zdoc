// @vitest-environment node
import { expect, it } from 'vitest'
import { generatedRestOperations, indexRestPages, restPageEvidence } from '../rest-outputs.ts'
import type { RestGate, RestUse } from '../rest-types.ts'

const roots = {
  'en-US': 'content/en/reference',
  'zh-CN': 'content/zh-CN/reference',
  'ja-JP': 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current',
}
const page = (lang: keyof typeof roots) => roots[lang] + '/api/restful/restful/v2/control-plane/demo/demo-v2.mdx'
const en = page('en-US')
const include = { 'x-next-channel': 'include' }
const exclude = { 'x-next-channel': 'exclude' }
const use: RestUse = { method: 'post', path: '/v2/demo', location: [], languages: Object.keys(roots) }
const operation = { summary: 'Demo', description: 'English', 'x-i18n': {
  'zh-CN': { summary: '演示', description: '中文' }, 'ja-JP': { summary: 'デモ', description: '日本語' },
} }
const media = (schema: object, examples = {}) => ({ content: { 'application/json': { schema, examples } } })
const object = (properties: object, required: string[] = []) => ({ type: 'object', properties, required })
const schema = ['content', 'application/json', 'schema']

function mdx(specs: object, lang = 'en-US', method = use.method, path = use.path) {
  const title = (operation['x-i18n'][lang as 'zh-CN' | 'ja-JP']?.summary ?? 'Demo') + ' (V2)'
  const channel = 'x-next-channel' in specs ? (specs['x-next-channel'] === 'include' ? 'next' : 'retire-in-next') : ''
  return [
    '---', 'slug: /restful/demo-v2', 'title: "' + title + ' | RESTful"', 'sidebar_label: "' + title + '"',
    ...(channel ? ['channel: ' + channel] : []), 'sidebar_custom_props:', '  badges: ["' + method + '"]',
    ...(channel ? ['  channel: ' + channel] : []), '---', '', '# ' + title, '',
    "import RestSpecs from '@site/src/components/RestSpecs';", '',
    '<RestSpecs specs={specs} endpoint={endpoint} method={method} target="zilliz" lang="' + lang + '" />', '',
    'export const specs = ' + JSON.stringify(specs), 'export const endpoint = "' + path + '"',
    'export const method = "' + method + '"', '',
  ].join('\n')
}

function evidence(source: object, output = mdx(source), location: string[] = [], channel: RestGate['channel'] = 'include') {
  const kind = !location.length ? 'operation' : location[0] === 'parameters' ? 'parameter' : 'property'
  const parameter = kind === 'parameter' ? { name: 'limit', in: 'query' } : undefined
  const consumer = { ...use, location, parameter }
  const gate: RestGate = { file: 'demo.json', pointer: '', kind, channel, uses: [consumer] }
  return restPageEvidence(indexRestPages(new Map([[en, output]])), gate, consumer, 'en-US', source)
}

it('matches method and endpoint in each output tree and projects the localized operation, including child gates', () => {
  const source = { ...operation, ...include, requestBody: media(object({
    active: { type: 'string' }, retired: { type: 'string', ...exclude },
  })) }
  const index = indexRestPages(new Map([
    [en, mdx(source)], [page('zh-CN'), mdx(source, 'zh-CN')], [page('ja-JP'), mdx(source, 'ja-JP')],
    [en + '.bak', mdx(source)], [en.replace('demo-v2', 'get'), mdx(source, 'en-US', 'get')],
    [en.replace('demo-v2', 'other'), mdx(source, 'en-US', 'post', '/v2/other')],
  ]))
  const gate: RestGate = { file: 'demo.json', pointer: '', kind: 'operation', channel: 'include', uses: [use] }
  for (const lang of ['en-US', 'zh-CN', 'ja-JP'] as const) {
    const view = restPageEvidence(index, gate, use, lang, source)
    expect(view).toMatchObject({ language: lang, product: 'REST 页面', path: page(lang), status: 'verified', current: '' })
    if (view.status !== 'verified') throw new Error(view.reason)
    expect(view.next).toContain(lang === 'en-US' ? 'English' : operation['x-i18n'][lang].description)
    expect(view.next).toContain('active')
    expect(view.next).not.toMatch(/retired|x-i18n|x-next-channel/)
    if (lang !== 'en-US') expect(view.next).not.toContain('English')
  }
  expect(restPageEvidence(new Map(), gate, use, 'en-US', source)).toMatchObject({ status: 'unverified' })
  const duplicate = indexRestPages(new Map([[en, mdx(source)], [en.replace('/demo/', '/other/'), mdx(source)]]))
  expect(restPageEvidence(duplicate, gate, use, 'en-US', source)).toMatchObject({ status: 'unverified' })
})

it('isolates invalid exports, component wiring, language and frontmatter from valid but stale output', () => {
  const source = { ...operation, ...include }
  const body = mdx(source)
  for (const broken of [
    body.replace('specs = {', 'specs = (() => {})() || {'), body + 'export const specs = {}',
    body.replace('specs={specs}', 'specs={{}}'), body.replace('lang="en-US"', 'lang="ja-JP"'),
    body.replace('channel: next', 'channel: current'), body.replace('  channel: next', '  channel: current'),
    body.replace('---', '---\nchannel: next'), body.replace('---', ''),
  ]) expect(evidence(source, broken)).toMatchObject({ status: 'unverified', path: en })
  expect(evidence(source, mdx(operation))).toMatchObject({ status: 'waiting-sync', path: en })
  expect(evidence(source, mdx({ ...source, description: 'stale' }))).toMatchObject({ status: 'waiting-sync' })
  expect(evidence(source, mdx({ ...source, 'x-i18n': {} }))).toMatchObject({ status: 'verified' })
})

it('uses parameter name and location after language filtering, checking required state and the chosen example', () => {
  const param = { ...exclude, name: 'limit', in: 'query', schema: { type: 'integer' }, required: true,
    examples: { fr: { 'x-target-lang': 'fr', value: 789 }, en: { value: 123 } } }
  const other = { ...param, in: 'header', description: 'Header' }
  const source = { ...operation, parameters: [{ ...param, 'x-include-langs': ['ja-JP'] }, param, other] }
  const run = (...parameters: object[]) => evidence(source, mdx({ ...operation, parameters }), ['parameters', '1'], 'exclude')
  const view = run(other, param)
  expect(view).toMatchObject({ status: 'verified', next: '' })
  if (view.status !== 'verified') throw new Error(view.reason)
  expect(view.current).toMatch(/limit/)
  expect(view.current).toMatch(/123/)
  expect(view.current).not.toMatch(/789|Header/)
  expect(run(other).status).toBe('waiting-sync')
  expect(run(param, param).status).toBe('unverified')
  expect(run({ ...param, required: false }).status).toBe('waiting-sync')
  expect(run({ ...param, examples: { en: { value: 124 } } }).status).toBe('waiting-sync')
})

it('scopes examples and required chips to the selected response, branch, array and nested property', () => {
  const location = ['responses', '201', ...schema, 'anyOf', '1', 'properties', 'data', 'items', 'properties', 'limit']
  const field = { ...include, type: 'integer', description: 'Nested' }
  const branch = (required = ['limit']) => object({ data: { type: 'array', items: object({ limit: field }, required) } })
  const sample = (value: number) => ({ value: { data: [{ limit: value, public: 'unrelated' }], limit: 777 } })
  const response = (anyOf: object[], value: number) => media({ anyOf }, {
    demo: { ...sample(value), 'x-target-response': 'OPTION 1' },
    other: { ...sample(444), 'x-target-response': 'OPTION 2' }, ja: { ...sample(555), 'x-target-lang': 'ja-JP' },
  })
  const source = { ...operation, requestBody: response([branch()], 111), responses: {
    200: response([branch()], 222), 201: response([{ 'x-include-langs': ['ja-JP'] }, branch(), branch()], 333),
  } }
  const run = (first: object, value = 333) => evidence(source, mdx({
    ...operation, responses: { 201: response([first, branch()], value) },
  }), location)
  const view = run(branch())
  if (view.status !== 'verified') throw new Error(view.reason)
  expect(view.next).toMatch(/Nested/)
  expect(view.next).toMatch(/required/)
  expect(view.current).not.toMatch(/Nested|required/)
  // RestSpecs gates the property, but the JSON sample is a separate code block in both channels.
  for (const text of [view.current, view.next]) {
    expect(text).toContain('333')
    expect(text).not.toMatch(/111|222|444|555|777|unrelated/)
  }
  expect(run(branch([])).status).toBe('waiting-sync')
  expect(run(branch(), 888).status).toBe('waiting-sync')
  expect(run(object({})).status).toBe('waiting-sync')
})

it('respects enclosing gates even when both projections hide a request field', () => {
  const location = ['requestBody', ...schema, 'properties', 'parent', 'properties', 'child']
  const body = (gate: object) => media(object({ parent: { ...gate, ...object({ child: { type: 'string', ...include } }) } }))
  const source = { ...operation, requestBody: body(exclude) }
  expect(evidence(source, mdx(source), location)).toMatchObject({ status: 'verified', current: '', next: '' })
  expect(evidence(source, mdx({ ...source, requestBody: body({}) }), location)).toMatchObject({ status: 'waiting-sync' })
  expect(evidence(source, mdx(source).replace('"type":"string"', '"type":"integer"'), location).status).toBe('waiting-sync')
  expect(evidence({ ...operation, ...exclude }, undefined, [], 'exclude')).toMatchObject({
    status: 'verified', current: expect.stringContaining('English'), next: '',
  })
})

it('checks localized field text separately from the translated title and other languages', () => {
  const field = { ...include, type: 'string', description: 'English field', 'x-i18n': {
    'ja-JP': { description: '説明', example: '例' }, 'zh-CN': { description: '字段' },
  } }
  const op = (prop: object) => ({ ...operation, requestBody: media(object({ name: prop })) })
  const consumer = { ...use, location: ['requestBody', ...schema, 'properties', 'name'] }
  const gate: RestGate = { file: 'demo.json', pointer: '', kind: 'property', channel: 'include', uses: [consumer] }
  function run(prop: object) {
    const output = mdx(op(prop), 'ja-JP').replaceAll('デモ (V2)', '別の見出し (V2)')
    const index = indexRestPages(new Map([[page('ja-JP'), output]]))
    return restPageEvidence(index, gate, consumer, 'ja-JP', op(field))
  }
  const result = run({ ...field, description: 'edited' })
  if (result.status !== 'verified') throw new Error(result.reason)
  expect(result.next).toContain('説明')
  expect(result.next).toContain('例')
  expect(result.next).not.toMatch(/edited|字段|English/)
  expect(run({ ...field, 'x-i18n': {} }).status).toBe('waiting-sync')
})

it('checks only the active request sample and flags schema shapes with no reliable rendering', () => {
  const location = ['requestBody', ...schema, 'properties', 'key']
  function op(value: string, hidden: string) {
    return { ...operation, requestBody: { content: { 'application/json': {
      schema: object({ key: { ...include, type: 'string' } }),
      example: { key: value, otherKey: 'other' }, examples: { ignored: { value: { key: hidden } } },
    } } } }
  }
  const source = op('one', 'two')
  const result = evidence(source, mdx(op('one', 'changed')), location)
  if (result.status !== 'verified') throw new Error(result.reason)
  expect(result.current).toContain('one')
  expect(result.current).not.toMatch(/other|changed/)
  expect(evidence(source, mdx(op('changed', 'two')), location).status).toBe('waiting-sync')
  const unsupported = { ...operation, requestBody: media({ additionalProperties: object({ key: include }) }) }
  expect(evidence(unsupported, mdx(unsupported), ['requestBody', ...schema, 'additionalProperties', 'properties', 'key']))
    .toMatchObject({ status: 'unverified' })
})

it('detects stale operation examples assigned to a different visible response tab', () => {
  const op = (target: string) => ({ ...operation, ...include, responses: {
    200: media({ oneOf: [object({}), object({})] }, {
      success: { value: { id: 1 }, 'x-target-response': target },
      hidden: { value: { id: 999 }, 'x-target-response': 'OPTION 3' },
    }),
  } })
  const source = op('OPTION 1')
  expect(evidence(source, mdx(op('OPTION 2')))).toMatchObject({ status: 'waiting-sync' })
  expect(evidence(source)).toMatchObject({ status: 'verified', next: expect.not.stringContaining('999') })
})

it('keeps a query sample visible only for its own parameter and checks it independently', () => {
  const param = { ...include, name: 'limit', in: 'query', schema: { type: 'integer' } }
  const op = (query: string) => ({ ...operation, parameters: [param], 'x-request-examples': [{ query }] })
  const source = op('limit=13&other=777')
  const location = ['parameters', '0']
  const result = evidence(source, mdx(op('other=888&limit=13')), location)
  if (result.status !== 'verified') throw new Error(result.reason)
  expect(result.current).toBe('')
  expect(result.next).toContain('13')
  expect(result.next).not.toMatch(/777|888/)
  expect(evidence(source, mdx(op('limit=14')), location).status).toBe('waiting-sync')
})

it('checks the export referenced by a query value without comparing unrelated variables or language variants', () => {
  const parameter = { name: 'regionId', in: 'query' }
  const consumer = { ...use, parameter, location: ['parameters', '0'] }
  const gate: RestGate = { file: 'demo.json', pointer: '', kind: 'parameter', channel: 'include', uses: [consumer] }
  const op = (region: string, other: string) => ({
    ...operation, parameters: [{ ...include, ...parameter, schema: { type: 'string' } }],
    'x-request-examples': [
      { query: 'regionId=${REGION_ID}&backupId=${BACKUP_ID}', exports: { REGION_ID: region, BACKUP_ID: other } },
      { query: 'regionId=${REGION_ID}', exports: { REGION_ID: other }, 'x-target-lang': 'ja-JP' },
    ],
  })
  const source = op('gcp-us-west1', 'unrelated')
  const run = (output: object) =>
    restPageEvidence(indexRestPages(new Map([[en, mdx(output)]])), gate, consumer, 'en-US', source)
  const result = run(op('gcp-us-west1', 'changed'))
  if (result.status !== 'verified') throw new Error(result.reason)
  expect(result.current).toBe('')
  expect(result.next).toContain('gcp-us-west1')
  expect(result.next).not.toMatch(/BACKUP_ID|unrelated|changed/)
  expect(run(op('gcp-us-west2', 'unrelated')).status).toBe('waiting-sync')
})

it('shows the request example when a body or another visible parameter keeps the section open', () => {
  const param = { ...include, name: 'limit', in: 'query', schema: { type: 'integer' } }
  const other = { name: 'token', in: 'header', schema: { type: 'string' } }
  const source = { ...operation, parameters: [param], 'x-request-examples': [{ query: 'limit=13' }] }
  const run = (extra: object) => evidence({ ...source, ...extra }, undefined, ['parameters', '0'])
  const shown = { status: 'verified', current: expect.stringContaining('13') }
  expect(run({ requestBody: media(object({})) })).toMatchObject(shown)
  expect(run({ parameters: [param, other] })).toMatchObject(shown)
  expect(run({ parameters: [param, { ...other, 'x-include-langs': ['ja-JP'] }] }))
    .toMatchObject({ status: 'verified', current: '' })
  const retiring = { ...source, parameters: [{ ...param, ...exclude }] }
  expect(evidence(retiring, undefined, ['parameters', '0'], 'exclude')).toMatchObject({ status: 'verified', next: '' })
  const gatedOp = { ...retiring, ...include }
  expect(evidence(gatedOp)).toMatchObject({ status: 'verified', next: expect.not.stringContaining('limit=13') })
})

it('enumerates only parsed operation payloads with their language, route and source file', () => {
  const old = { ...operation, ...exclude, tags: ['Demo (V2)'] }
  const index = indexRestPages(new Map([
    [page('ja-JP'), mdx(old, 'ja-JP', 'get', '/v2/old')], [en, mdx(operation)],
    [page('zh-CN'), mdx(old, 'zh-CN').replace('specs = {', 'specs = doSomething() || {')],
    [en.replace('/demo/', '/invalid/'), mdx(old).replace('channel: retire-in-next', 'channel: next')],
  ]))
  expect(generatedRestOperations(index)).toEqual(expect.arrayContaining([
    { language: 'ja-JP', method: 'get', path: '/v2/old', file: page('ja-JP'), operation: old },
    { language: 'en-US', method: 'post', path: use.path, file: en, operation },
  ]))
  expect(generatedRestOperations(index)).toHaveLength(2)
})
