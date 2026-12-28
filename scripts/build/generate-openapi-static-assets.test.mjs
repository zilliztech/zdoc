import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

import test from 'node:test';
import assert from 'node:assert/strict';

import {buildOpenApiStaticAssets} from './generate-openapi-static-assets.mjs';

function fixtureRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'openapi-static-'));
  fs.writeFileSync(path.join(root, '01-widget-v2.json'), JSON.stringify({
    openapi: '3.0.1',
    info: {title: 'API', version: '1'},
    tags: [{name: 'Widgets (V2)'}, {name: 'Preview (V2)'}, {name: 'Legacy'}, {name: 'Milvus Only', 'x-include-target': ['milvus']}],
    paths: {
      '/v2/preview': {post: {tags: ['Preview (V2)'], 'x-next-channel': 'include'}},
      '/v2/widgets': {
        get: {
          tags: ['Widgets (V2)'],
          summary: 'List widgets',
          'x-i18n': {
            'zh-CN': {summary: '列出部件'},
            'ja-JP': {summary: 'ウィジェットを一覧表示'},
          },
          responses: {
            200: {
              description: 'ok',
              content: {'application/json': {schema: {$ref: '#/components/schemas/Widget'}}},
            },
          },
        },
      },
      '/v1/legacy': {get: {tags: ['Legacy'], responses: {200: {description: 'ok'}}}},
      '/v2/milvus-only': {get: {tags: ['Milvus Only'], responses: {200: {description: 'ok'}}}},
    },
    components: {
      schemas: {
        Widget: {type: 'object', properties: {
          child: {$ref: '#/components/schemas/Widget'},
          previewOnly: {type: 'string', 'x-next-channel': 'include', 'x-include-target': ['zilliz']},
        }},
        Unused: {type: 'string'},
      },
    },
  }), 'utf8');
  return root;
}

function artifactByPath(artifacts, outputPath) {
  const artifact = artifacts.find(entry => `${entry.outputSubdirectory}/${entry.filename}` === outputPath);
  assert.ok(artifact, `missing artifact ${outputPath}`);
  return artifact;
}

test('emits the primary and ja-JP specs for the English site', () => {
  const root = fixtureRoot();
  try {
    const artifacts = buildOpenApiStaticAssets({site: 'en', fragmentRoot: root});
    // The ja-JP spec is emitted twice: once at the locale-neutral path, and
    // once under /ja-JP where Docusaurus points the rendered Japanese link.
    assert.deepEqual(artifacts.map(entry => `${entry.outputSubdirectory}/${entry.filename}`), [
      'openapi/zilliz-v2.json',
      'openapi/zilliz-v2-ja-JP.json',
      'ja-JP/openapi/zilliz-v2-ja-JP.json',
    ]);

    const en = artifactByPath(artifacts, 'openapi/zilliz-v2.json');
    assert.match(en.bytes, /"summary": "List widgets"/);
    assert.doesNotMatch(en.bytes, /\/v1\/legacy|\/v2\/milvus-only/);
    assert.doesNotMatch(en.bytes, /"x-[a-z]/);
    assert.deepEqual(JSON.parse(en.bytes).components.schemas, {
      Widget: {type: 'object', properties: {child: {$ref: '#/components/schemas/Widget'}}},
    });

    const ja = artifactByPath(artifacts, 'openapi/zilliz-v2-ja-JP.json');
    assert.match(ja.bytes, /"summary": "ウィジェットを一覧表示"/);
    assert.doesNotMatch(ja.bytes, /"x-[a-z]/);

    // Both copies carry identical bytes; only the served path differs.
    const jaLocalized = artifactByPath(artifacts, 'ja-JP/openapi/zilliz-v2-ja-JP.json');
    assert.equal(jaLocalized.bytes, ja.bytes);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('emits only the primary spec for the Chinese site', () => {
  const root = fixtureRoot();
  try {
    const artifacts = buildOpenApiStaticAssets({site: 'zh-CN', fragmentRoot: root});
    assert.deepEqual(artifacts.map(entry => `${entry.outputSubdirectory}/${entry.filename}`), ['openapi/zilliz-v2.json']);
    assert.match(artifacts[0].bytes, /"summary": "列出部件"/);
    assert.doesNotMatch(artifacts[0].bytes, /"x-[a-z]/);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('all four served files contain only current operations, tags and fields', t => {
  const fragmentRoot = fixtureRoot();
  t.after(() => fs.rmSync(fragmentRoot, {recursive: true, force: true}));
  const artifacts = ['en', 'zh-CN'].flatMap(site => buildOpenApiStaticAssets({site, fragmentRoot}));
  assert.equal(artifacts.length, 4);
  for (const {bytes, lang} of artifacts) {
    const spec = JSON.parse(bytes);
    assert.deepEqual(Object.keys(spec.paths), ['/v2/widgets'], lang);
    assert.deepEqual(spec.tags.map(tag => tag.name), ['Widgets (V2)'], lang);
    assert.doesNotMatch(bytes, /previewOnly|x-next-channel/, lang);
  }
});

test('is byte-identical across runs', () => {
  const root = fixtureRoot();
  try {
    const first = buildOpenApiStaticAssets({site: 'en', fragmentRoot: root});
    const second = buildOpenApiStaticAssets({site: 'en', fragmentRoot: root});
    assert.deepEqual(first.map(entry => entry.bytes), second.map(entry => entry.bytes));
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('rejects an unsupported site', () => {
  assert.throws(() => buildOpenApiStaticAssets({site: 'ja-JP', fragmentRoot: fixtureRoot()}), /Unknown site/);
});

test('the real fragment set produces self-contained primary and ja-JP specs', () => {
  const artifacts = buildOpenApiStaticAssets({site: 'en'});
  const en = artifactByPath(artifacts, 'openapi/zilliz-v2.json');
  const ja = artifactByPath(artifacts, 'openapi/zilliz-v2-ja-JP.json');
  assert.ok(en.bytes.length > 1_000_000);
  assert.ok(ja.bytes.length > 1_000_000);
  assert.doesNotMatch(en.bytes, /"x-[a-z]/);
  assert.doesNotMatch(ja.bytes, /"x-[a-z]/);
});

test('writes every artifact under its served path via the CLI', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'openapi-static-out-'));
  const fragments = fixtureRoot();
  try {
    execFileSync(process.execPath, [
      fileURLToPath(new URL('./generate-openapi-static-assets.mjs', import.meta.url)),
      '--site', 'en',
      '--out', 'asset-out',
      '--fragment-root', fragments,
    ], {stdio: 'pipe', cwd: out});
    for (const relativePath of ['openapi/zilliz-v2.json', 'openapi/zilliz-v2-ja-JP.json', 'ja-JP/openapi/zilliz-v2-ja-JP.json']) {
      const written = path.join(out, 'asset-out', relativePath);
      assert.ok(fs.existsSync(written), relativePath);
    }
    assert.match(fs.readFileSync(path.join(out, 'asset-out', 'openapi', 'zilliz-v2.json'), 'utf8'), /"summary": "List widgets"/);
    assert.match(fs.readFileSync(path.join(out, 'asset-out', 'openapi', 'zilliz-v2-ja-JP.json'), 'utf8'), /ウィジェットを一覧表示/);
    // The localized copy must be byte-identical to the locale-neutral one.
    assert.equal(
      fs.readFileSync(path.join(out, 'asset-out', 'ja-JP', 'openapi', 'zilliz-v2-ja-JP.json'), 'utf8'),
      fs.readFileSync(path.join(out, 'asset-out', 'openapi', 'zilliz-v2-ja-JP.json'), 'utf8'),
    );
  } finally {
    fs.rmSync(out, {recursive: true, force: true});
    fs.rmSync(fragments, {recursive: true, force: true});
  }
});
