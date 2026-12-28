'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {buildPublicSpec, localizeAndCleanSpec, mergeSpecsByTargetAndVersion} = require('./specBundle');

function fixture() {
  return {
    info: {title: 'API', version: '1'},
    tags: [
      {
        name: 'Widgets (V2)',
        description: 'Widget operations',
        'x-i18n': {'zh-CN': {description: '部件操作'}},
      },
      {name: 'Legacy'},
      {name: 'Milvus Only', 'x-include-target': ['milvus']},
    ],
    paths: {
      '/v2/widgets': {
        get: {
          tags: ['Widgets (V2)'],
          summary: 'List widgets',
          'x-i18n': {'zh-CN': {summary: '列出部件'}},
          responses: {
            200: {
              description: 'ok',
              content: {'application/json': {schema: {$ref: '#/components/schemas/Widget'}}},
            },
          },
        },
      },
      '/v1/legacy': {
        get: {tags: ['Legacy'], responses: {200: {description: 'ok'}}},
      },
      '/v2/milvus-only': {
        get: {tags: ['Milvus Only'], 'x-include-target': ['milvus'], responses: {200: {description: 'ok'}}},
      },
    },
    components: {
      schemas: {
        Widget: {
          type: 'object',
          properties: {
            child: {$ref: '#/components/schemas/Widget'},
            name: {type: 'string'},
          },
        },
        Unused: {type: 'string'},
      },
    },
  };
}

test('splits fragments by publication target and version', () => {
  const merged = mergeSpecsByTargetAndVersion(fixture());
  assert.deepEqual(Object.keys(merged.zilliz), ['v1', 'v2']);
  assert.deepEqual(Object.keys(merged.zilliz.v2.paths), ['/v2/widgets']);
  assert.deepEqual(Object.keys(merged.zilliz.v1.paths), ['/v1/legacy']);
  assert.equal(merged.zilliz.v2.paths['/v1/legacy'], undefined);
  assert.equal(merged.zilliz.v2.paths['/v2/milvus-only'], undefined);
  assert.deepEqual(Object.keys(merged.milvus.v2.paths), ['/v2/widgets']);
  assert.deepEqual(Object.keys(merged.milvus.v1.paths), ['/v1/legacy', '/v2/milvus-only']);
});

test('reattaches only the components the selected paths reach', () => {
  const spec = buildPublicSpec(fixture(), {target: 'zilliz', version: 'v2', lang: 'en-US'});
  assert.deepEqual(Object.keys(spec.components.schemas), ['Widget']);
  assert.equal(spec.components.schemas.Widget.properties.child.$ref, '#/components/schemas/Widget');
});

const download = (input, lang = 'en-US') => buildPublicSpec(input, {target: 'zilliz', version: 'v2', lang});

test('downloads keep current operations and parameters without changing the shared source', () => {
  const input = fixture();
  const methods = input.paths['/v2/widgets'];
  methods.post = {tags: ['Widgets (V2)'], 'x-next-channel': 'include'};
  methods.get['x-next-channel'] = 'exclude';
  methods.get.parameters = [
    {name: 'limit', in: 'query', required: true, 'x-next-channel': 'exclude'},
    {name: 'cursor', in: 'query', 'x-next-channel': 'include'},
    {$ref: '#/components/parameters/Preview'},
  ];
  input.components.parameters = {Preview: {name: 'preview', in: 'query', 'x-next-channel': 'include'}};
  const before = structuredClone(input);
  const spec = download(input);
  assert.deepEqual(Object.keys(spec.paths['/v2/widgets']), ['get']);
  assert.deepEqual(spec.paths['/v2/widgets'].get.parameters, [{name: 'limit', in: 'query', required: true}]);
  assert.equal(spec.components.parameters, undefined);
  assert.deepEqual(input, before);
});

test('removes staged fields from nested schemas, required lists and matching localized examples', () => {
  const input = fixture();
  const widget = input.components.schemas.Widget;
  widget.properties.pending = {$ref: '#/components/schemas/Unused', 'x-next-channel': 'include'};
  widget.properties.name['x-next-channel'] = 'exclude';
  widget.required = ['name', 'pending'];
  widget.example = {name: 'parent', child: {pending: 'hidden', name: 'child'}};
  const operation = input.paths['/v2/widgets'].get;
  const media = operation.responses[200].content['application/json'];
  media.schema = {anyOf: [{type: 'array', items: media.schema}, {type: 'string'}]};
  media.examples = {success: {value: [{pending: 1, name: 'visible'}]}};
  operation.requestBody = {content: {'application/json': {
    schema: {type: 'object', required: ['preview'], properties: {
      preview: {type: 'string', 'x-next-channel': 'include'}, pending: {type: 'boolean'},
    }},
    example: {pending: false, preview: 'hidden'},
    'x-i18n': {'zh-CN': {example: {pending: true, preview: '隐藏'}}},
  }}};

  const spec = download(input, 'zh-CN');
  const result = spec.paths['/v2/widgets'].get;
  const schema = spec.components.schemas.Widget;
  assert.deepEqual(Object.keys(spec.components.schemas), ['Widget']);
  assert.deepEqual(Object.keys(schema.properties), ['child', 'name']);
  assert.deepEqual(schema.required, ['name']);
  assert.deepEqual(schema.example, {name: 'parent', child: {name: 'child'}});
  assert.deepEqual(result.responses[200].content['application/json'].examples.success.value, [{name: 'visible'}]);
  const request = result.requestBody.content['application/json'];
  assert.equal(request.schema.required, undefined);
  assert.deepEqual(request.example, {pending: true});
  assert.doesNotMatch(JSON.stringify(spec), /x-next-channel|hidden|隐藏/);
});

test('rejects unknown channel values instead of publishing them as current', () => {
  const input = fixture();
  input.paths['/v2/widgets'].get['x-next-channel'] = 'typo';
  assert.throws(() => download(input), /Invalid x-next-channel/);
});

test('a shared example is filtered only for the schema that stages its field', () => {
  const input = fixture();
  const operation = input.paths['/v2/widgets'].get;
  input.components.examples = {Sample: {value: {name: 'widget', pending: true}}};
  const examples = {sample: {$ref: '#/components/examples/Sample'}};
  operation.requestBody = {content: {'application/json': {
    schema: {type: 'object', properties: {pending: {type: 'boolean', 'x-next-channel': 'include'}}},
    examples,
  }}};
  operation.responses[200].content['application/json'].examples = structuredClone(examples);
  const spec = download(input);
  const result = spec.paths['/v2/widgets'].get;
  assert.deepEqual(result.requestBody.content['application/json'].examples.sample.value, {name: 'widget'});
  assert.deepEqual(result.responses[200].content['application/json'].examples, examples);
  assert.deepEqual(spec.components.examples, input.components.examples);
});

test('localizes zh-CN and strips every authoring x- key', () => {
  const zh = buildPublicSpec(fixture(), {target: 'zilliz', version: 'v2', lang: 'zh-CN'});
  assert.equal(zh.paths['/v2/widgets'].get.summary, '列出部件');
  assert.equal(zh.tags[0].description, '部件操作');
  assert.doesNotMatch(JSON.stringify(zh), /"x-[a-z]/);

  const en = buildPublicSpec(fixture(), {target: 'zilliz', version: 'v2', lang: 'en-US'});
  assert.equal(en.paths['/v2/widgets'].get.summary, 'List widgets');
  assert.equal(en.tags[0].description, 'Widget operations');
  assert.doesNotMatch(JSON.stringify(en), /"x-[a-z]/);
});

test('localizeAndCleanSpec applies x-i18n only for the requested locale', () => {
  const input = {summary: 'EN', 'x-i18n': {'zh-CN': {summary: 'ZH'}, 'ja-JP': {summary: 'JA'}}, 'x-keep-out': true};
  assert.deepEqual(localizeAndCleanSpec(input, 'zh-CN'), {summary: 'ZH'});
  assert.deepEqual(localizeAndCleanSpec(input, 'ja-JP'), {summary: 'JA'});
  assert.deepEqual(localizeAndCleanSpec(input, 'en-US'), {summary: 'EN'});
});

test('fails closed when the requested target/version does not exist', () => {
  assert.throws(
    () => buildPublicSpec(fixture(), {target: 'zilliz', version: 'v3', lang: 'en-US'}),
    /REST_PUBLIC_SPEC_MISSING/,
  );
});
