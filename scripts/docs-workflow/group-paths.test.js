'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { getGroupPaths, referenceTranslationPath } = require('./group-paths');

test('rest group paths include English outputs and translated reference root', () => {
  const paths = getGroupPaths('rest');

  assert.deepEqual(paths.englishOutputs, [
    'content/en/reference/api/restful/restful',
    'generated/en/sidebars/restful.sidebar.js',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful',
    'generated/en/manifests/rest-derivation.json',
    'generated/ja-JP/manifests/rest-derivation.json',
  ]);
  assert.deepEqual(paths.translationOutputs, [
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful',
  ]);
  assert.deepEqual(paths.sidebars, ['generated/en/sidebars/restful.sidebar.js']);
  assert.equal(paths.snapshot, null);
});

test('guides group paths include SaaS, BYOC, and translated docs roots', () => {
  const paths = getGroupPaths('guides');

  assert.ok(paths.englishOutputs.includes('content/en/guides'));
  assert.ok(paths.englishOutputs.includes('content/en/byoc'));
  assert.ok(paths.englishOutputs.includes('generated/en/sidebars/guides.sidebar.js'));
  assert.ok(paths.englishOutputs.includes('generated/en/sidebars/guides-byoc.sidebar.js'));
  assert.deepEqual(paths.translationOutputs, [
    'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials',
    'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials',
  ]);
  assert.equal(paths.snapshot, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json');
});

test('reference groups map reference outputs into docs-reference i18n', () => {
  assert.deepEqual(getGroupPaths('python').translationOutputs, [
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/python/python',
  ]);
  assert.deepEqual(getGroupPaths('java').translationOutputs, [
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/java/java',
  ]);
  assert.deepEqual(getGroupPaths('node').translationOutputs, [
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/nodejs/nodejs',
  ]);
  assert.deepEqual(getGroupPaths('go').translationOutputs, [
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/go/go',
  ]);
  assert.deepEqual(getGroupPaths('cli').translationOutputs, [
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/v0.1',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/v1.3',
  ]);
  assert.deepEqual(getGroupPaths('rust').translationOutputs, [
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/rust/rust',
  ]);
});

test('landing paths remain a bounded translation-only group', () => {
  const paths = getGroupPaths('reference-landings');

  assert.deepEqual(paths.englishOutputs, [
    'content/en/guides/tutorials/home.md',
    'content/en/reference/api/python/python/python.md',
    'content/en/reference/api/java/java/java.md',
    'content/en/reference/api/nodejs/nodejs/nodejs.md',
    'content/en/reference/api/go/go/go.md',
    'content/en/reference/cli/cli/Overview.md',
    'content/en/reference/api/cpp/cpp/cpp.md',
    'content/en/reference/api/rust/rust/rust.md',
    'content/en/reference/terraform/index.md',
    'content/en/reference/cloud-sdk/index.md',
  ]);
  assert.deepEqual(paths.translationOutputs, [
    'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/home.md',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/python/python/python.md',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/java/java/java.md',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/nodejs/nodejs/nodejs.md',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/go/go/go.md',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli/Overview.md',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/cpp/cpp/cpp.md',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/rust/rust/rust.md',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform/index.md',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cloud-sdk/index.md',
  ]);
  assert.deepEqual(paths.sidebars, []);
});

test('SDK and CLI groups declare master-owned landing pages to preserve', () => {
  assert.equal(getGroupPaths('python').preservedEnglish.includes(
    'content/en/reference/api/python/python/python.md',
  ), true);
  assert.deepEqual(getGroupPaths('python').preservedEnglish, [
    'content/en/reference/api/python/python/python.md',
  ]);
  assert.deepEqual(getGroupPaths('java').preservedEnglish, [
    'content/en/reference/api/java/java/java.md',
  ]);
  assert.deepEqual(getGroupPaths('node').preservedEnglish, [
    'content/en/reference/api/nodejs/nodejs/nodejs.md',
  ]);
  assert.deepEqual(getGroupPaths('go').preservedEnglish, [
    'content/en/reference/api/go/go/go.md',
  ]);
  assert.deepEqual(getGroupPaths('cli').preservedEnglish, [
    'content/en/reference/cli/cli/Overview.md',
  ]);
  assert.deepEqual(getGroupPaths('rust').preservedEnglish, [
    'content/en/reference/api/rust/rust/rust.md',
  ]);
  assert.deepEqual(getGroupPaths('guides').preservedEnglish, ['content/en/guides/tutorials/home.md']);
  assert.deepEqual(getGroupPaths('rest').preservedEnglish, [
    'content/en/reference/api/restful/restful/restful.md',
    'content/en/reference/api/restful/restful/versioning.md',
    'content/en/reference/api/restful/restful/v1/error-codes.md',
    'content/en/reference/api/restful/restful/v2/error-codes-v2.md',
  ]);
});

test('landing translation mapping includes the exact Guides home only', () => {
  assert.equal(referenceTranslationPath('content/en/guides/tutorials/home.md'), 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/home.md');
  assert.equal(referenceTranslationPath('content/en/guides/tutorials/other.md'), null);
  assert.equal(referenceTranslationPath('generated/en/sidebars/python.sidebar.js'), null);
});

test('returned path metadata cannot be mutated by callers', () => {
  const paths = getGroupPaths('python');

  assert.equal(Object.isFrozen(paths), true);
  assert.equal(Object.isFrozen(paths.englishOutputs), true);
  assert.equal(Object.isFrozen(paths.preservedEnglish), true);
  assert.throws(() => paths.englishOutputs.push('other'), TypeError);
});
