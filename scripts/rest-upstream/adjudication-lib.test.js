'use strict'

// Unit tests for the adjudication toolkit. The buildResponses nesting
// assertion is the regression test for the #1583 defect: the scratch lib
// this toolkit replaces wrote response examples at content.examples (an
// invalid sibling of the media type) across 36 operations.

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const {createAdjudicationKit, ENV, JA_EN_ONLY, PLACEHOLDER_DATA_DESCRIPTION} = require('./adjudication-lib.js')

const UPSTREAM = {
  components: {
    schemas: {
      DemoDto: {
        type: 'object',
        description: 'A demo payload.',
        properties: {demoId: {type: 'string', description: 'The demo id.'}},
        required: ['demoId'],
      },
      ErrorResp: {type: 'object', properties: {code: {type: 'integer'}, message: {type: 'string'}}},
    },
  },
  paths: {
    '/v2/demos': {
      get: {
        summary: 'List Demos',
        description: 'Lists demos.',
        tags: ['Demos (V2)'],
        'x-i18n': {'zh-CN': {summary: 'demo 列表', description: '列出 demo。'}},
        responses: {
          200: {
            description: 'OK',
            content: {
              'application/json': {
                schema: {$ref: '#/components/schemas/GenericRespDemoList'},
                examples: {'1': {summary: 'success', value: {code: 0, data: {demos: []}}}},
              },
            },
          },
        },
      },
    },
  },
}
UPSTREAM.components.schemas.GenericRespDemoList = {
  type: 'object',
  properties: {
    code: {type: 'integer'},
    data: {$ref: '#/components/schemas/DemoDto'},
  },
}

function makeKit() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adj-lib-'))
  const specPath = path.join(dir, 'upstream.json')
  fs.writeFileSync(specPath, JSON.stringify(UPSTREAM))
  const fragmentsDir = path.join(dir, 'openapi')
  fs.mkdirSync(fragmentsDir)
  return {kit: createAdjudicationKit({upstreamSpecPath: specPath, fragmentsDir}), fragmentsDir, dir}
}

test('buildResponses nests schema and examples under the media type', () => {
  const {kit} = makeKit()
  const responses = kit.buildResponses(UPSTREAM.paths['/v2/demos'].get)
  const media = responses[200].content['application/json']
  assert.deepEqual(Object.keys(responses[200].content), ['application/json'])
  assert.deepEqual(Object.keys(media).sort(), ['examples', 'schema'])
  assert.equal(media.schema.oneOf.length, 2)
  assert.equal(media.schema.oneOf[0]['x-tab-label'], 'success')
  assert.equal(media.examples['1'].summary, 'success')
})

test('buildResponses derefs the data node and applies explicit data description', () => {
  const {kit} = makeKit()
  const responses = kit.buildResponses(UPSTREAM.paths['/v2/demos'].get, {
    dataDescription: 'The created demo.',
    dataDescriptionZh: '创建的 demo。',
    dataDescriptionJa: '作成されたデモ。',
  })
  const data = responses[200].content['application/json'].schema.oneOf[0].properties.data
  assert.equal(data.description, 'The created demo.')
  assert.equal(data.properties.demoId.type, 'string')
  assert.deepEqual(data.required, ['demoId'])
  assert.equal(data['x-i18n']['zh-CN'].description, '创建的 demo。')
  assert.equal(data['x-i18n']['ja-JP'].description, '作成されたデモ。')
})

test('buildResponses without explicit description keeps upstream prose, placeholder only as last resort', () => {
  const {kit, dir} = makeKit()
  const kept = kit.buildResponses(UPSTREAM.paths['/v2/demos'].get)
  // the $ref'd DTO carries its own description -> deref preserves it
  assert.equal(kept[200].content['application/json'].schema.oneOf[0].properties.data.description, 'A demo payload.')

  // a description-less DTO falls back to the upstream placeholder sentence
  const bare = JSON.parse(JSON.stringify(UPSTREAM))
  delete bare.components.schemas.DemoDto.description
  const specPath = path.join(dir, 'bare.json')
  fs.writeFileSync(specPath, JSON.stringify(bare))
  const bareKit = createAdjudicationKit({upstreamSpecPath: specPath, fragmentsDir: dir})
  const fallback = bareKit.buildResponses(bare.paths['/v2/demos'].get)
  assert.equal(fallback[200].content['application/json'].schema.oneOf[0].properties.data.description, PLACEHOLDER_DATA_DESCRIPTION)
})

test('envelope prose is local convention, not upstream text', () => {
  const {kit} = makeKit()
  const responses = kit.buildResponses(UPSTREAM.paths['/v2/demos'].get)
  const success = responses[200].content['application/json'].schema.oneOf[0]
  assert.equal(success.properties.code.description, ENV.codeDesc)
  assert.equal(success.properties.code['x-i18n']['ja-JP'].description, ENV.codeJa)
  const failure = responses[200].content['application/json'].schema.oneOf[1]
  assert.deepEqual(failure.required, ['code', 'message'])
})

test('placeOp mirrors an op with next-channel gating, no operationId, and a clean i18n audit', () => {
  const {kit, fragmentsDir} = makeKit()
  const file = '99-demo-operations-v2.json'
  fs.writeFileSync(path.join(fragmentsDir, file), JSON.stringify({openapi: '3.1.0', paths: {}}))
  const frag = kit.loadFragment(file)
  const report = kit.placeOp(frag, '/v2/demos', 'get', {
    jaSummary: 'デモ一覧',
    jaDesc: 'デモを一覧表示します。',
    ja: {'Lists demos.': 'デモを一覧表示します。', 'A demo payload.': {zh: '一个 demo 载荷。', ja: 'デモのペイロード。'}, 'The demo id.': {zh: 'demo の ID。', ja: 'デモの ID。'}},
    dataDescription: 'The demo list.',
    dataDescriptionZh: 'demo 列表。',
    dataDescriptionJa: 'デモのリスト。',
  })
  assert.deepEqual(report, [])
  const op = frag.paths['/v2/demos'].get
  assert.equal(op.summary, 'List Demos')
  assert.equal(op['x-next-channel'], 'include')
  assert.equal(op.operationId, undefined)
  assert.equal(op['x-i18n']['ja-JP'].summary, 'デモ一覧')
  const data = op.responses[200].content['application/json'].schema.oneOf[0].properties.data
  assert.equal(data['x-i18n']['zh-CN'].description, 'demo 列表。')
  kit.writeFragment(file, frag)
  assert.match(fs.readFileSync(path.join(fragmentsDir, file), 'utf8'), /\n$/)
})

test('attachJa reports missing table entries and skips example payloads', () => {
  const {kit} = makeKit()
  const node = {
    description: 'Unmapped prose.',
    items: {description: 'Mapped prose.', 'x-i18n': {'zh-CN': {description: '已映射。'}}},
    example: {description: 'Payload prose stays untouched.'},
  }
  const report = []
  kit.attachJa(node, {'Mapped prose.': 'マップ済み。'}, report)
  assert.equal(report.length, 1)
  assert.match(report[0], /missing table entry for "Unmapped prose\."/)
  assert.equal(node.example.description, 'Payload prose stays untouched.')
  assert.equal(node.items['x-i18n']['ja-JP'].description, 'マップ済み。')
})

test('auditZh flags ja-without-zh nodes', () => {
  const {kit} = makeKit()
  const report = []
  kit.auditZh({description: 'x', 'x-i18n': {'ja-JP': {description: 'のみ'}}}, report)
  assert.deepEqual(report, ['root: ja without zh'])
})

test('JA_EN_ONLY pins the upstream placeholder sentence', () => {
  assert.deepEqual([...JA_EN_ONLY], [PLACEHOLDER_DATA_DESCRIPTION])
})
