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