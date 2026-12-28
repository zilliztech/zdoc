'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {injectOpenApiDownloads, renderOpenApiDownloadsBlock, resolveOpenApiDownloadTargets} = require('./openapiDownloads');

const BASE = '# RESTful API\n\nSome prose.\n\n{/* openapi-downloads */}\n';

test('replaces the preserved source marker with the zh-CN download block', () => {
  const injected = injectOpenApiDownloads(BASE, 'zh-CN');
  assert.match(injected, /## OpenAPI 规范/);
  assert.match(injected, /当前已发布版本/);
  assert.match(injected, /\[Zilliz Cloud OpenAPI 规范（V2）\]\(\/openapi\/zilliz-v2\.json\)/);
  assert.doesNotMatch(injected, /openapi-downloads \*\//);
  assert.ok(injected.startsWith('# RESTful API\n\nSome prose.\n\n'));
});

test('is idempotent when the staged copy already carries the sentinel block', () => {
  const once = injectOpenApiDownloads(BASE, 'zh-CN');
  const twice = injectOpenApiDownloads(once, 'zh-CN');
  assert.equal(twice, once);
});

test('appends the block when the source has no marker', () => {
  const injected = injectOpenApiDownloads('# RESTful API\n\nSome prose.\n', 'zh-CN');
  assert.match(injected, /Some prose\.\n\n\{\/\* openapi-downloads:start \*\/\}/);
  assert.equal(injected, injectOpenApiDownloads(injected, 'zh-CN'));
});

test('renders the English block for the master-authoritative landing page', () => {
  const block = renderOpenApiDownloadsBlock('en-US');
  assert.match(block, /## OpenAPI Specification/);
  assert.match(block, /current release/);
  assert.match(block, /\(\/openapi\/zilliz-v2\.json\)/);
  const landing = path.resolve(__dirname, '../../../../../content/en/reference/api/restful/restful/restful.md');
  const body = block.split('\n').slice(1, -1).join('\n');
  assert.ok(fs.readFileSync(landing, 'utf8').endsWith(`${body}\n`));
});

test('renders the ja-JP block with the Japanese spec link', () => {
  const block = renderOpenApiDownloadsBlock('ja-JP');
  assert.match(block, /## OpenAPI 仕様/);
  assert.match(block, /現在公開中のバージョン/);
  assert.match(block, /\(\/openapi\/zilliz-v2-ja-JP\.json\)/);
});

test('resolves the zh-CN landing on the Chinese site', () => {
  const targets = resolveOpenApiDownloadTargets({
    site: 'zh-CN',
    landingPage: 'api/restful/restful/restful.md',
    publication: {contentRoot: 'content/zh-CN/reference', outputDir: 'content/zh-CN/reference/api/restful/restful'},
  });
  assert.deepEqual(targets, [
    {relativePath: 'content/zh-CN/reference/api/restful/restful/restful.md', lang: 'zh-CN'},
  ]);
});

test('resolves only the ja-JP localized landing on the English site', () => {
  const targets = resolveOpenApiDownloadTargets({
    site: 'en',
    landingPage: 'api/restful/restful/restful.md',
    publication: {contentRoot: 'content/en/reference', outputDir: 'content/en/reference/api/restful/restful'},
    localizedTargets: [
      {lang: 'ja-JP', outputDir: 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful'},
    ],
  });
  assert.deepEqual(targets, [{
    relativePath: 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful/restful.md',
    lang: 'ja-JP',
  }]);
});

test('rejects an unsupported language', () => {
  assert.throws(() => renderOpenApiDownloadsBlock('fr-FR'), /REST_OPENAPI_DOWNLOADS_LANG_INVALID/);
  assert.throws(() => injectOpenApiDownloads(BASE, 'fr-FR'), /REST_OPENAPI_DOWNLOADS_LANG_INVALID/);
});
