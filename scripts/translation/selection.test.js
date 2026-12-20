'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {buildTranslationSelection} = require('./selection');
const {loadTypeScript} = require('../lib/load-typescript');
const {sourcePublicationGroups} = loadTypeScript('../../packages/docs-tooling/src/manuals/derive/workflowUnits.ts');

test('selects one Chinese SDK translation group', () => {
  assert.deepEqual(buildTranslationSelection({locale: 'zh-CN', group: 'python'}), [{
    locale: 'zh-CN', target: 'zh-CN-reference', group: 'python', sourceGroup: 'python', order: 0,
    publicationOrder: 0,
  }]);
});

test('orders all Chinese Reference groups', () => {
  assert.deepEqual(buildTranslationSelection({locale: 'zh-CN', group: 'all'}).map(item => item.group), [
    'python', 'java', 'node', 'go', 'cpp', 'rust',
  ]);
});

test('expands all locales deterministically', () => {
  const selected = buildTranslationSelection({locale: 'all', group: 'all'});
  assert.deepEqual(selected.map(item => `${item.target}/${item.group}`), [
    'ja-JP/guides',
    'ja-JP/python', 'zh-CN-reference/python',
    'ja-JP/java', 'zh-CN-reference/java',
    'ja-JP/node', 'zh-CN-reference/node',
    'ja-JP/go', 'zh-CN-reference/go',
    'ja-JP/cpp', 'zh-CN-reference/cpp',
    'ja-JP/rust', 'zh-CN-reference/rust',
  ]);
  assert.deepEqual(selected.map(item => item.publicationOrder), selected.map((_, index) => index));
});

test('rejects both Japanese and Chinese REST as canonical selections', () => {
  assert.throws(() => buildTranslationSelection({locale: 'all', group: 'rest'}), /unsupported translation selection/i);
  assert.throws(() => buildTranslationSelection({locale: 'ja-JP', group: 'rest'}), /unsupported translation selection/i);
  assert.throws(() => buildTranslationSelection({locale: 'zh-CN', group: 'rest'}), /unsupported translation selection/i);
});

test('pairs Japanese and Chinese SDK translations in publication order', () => {
  assert.deepEqual(
    buildTranslationSelection({locale: 'all', group: 'java'}).map(item => `${item.target}/${item.group}`),
    ['ja-JP/java', 'zh-CN-reference/java'],
  );
});

test('never selects Chinese Guides translation', () => {
  assert.deepEqual(
    buildTranslationSelection({locale: 'all', group: 'guides'}).map(item => `${item.target}/${item.group}`),
    ['ja-JP/guides'],
  );
});

test('preserves the manual-only Chinese reference landings selection', () => {
  assert.deepEqual(buildTranslationSelection({locale: 'zh-CN', group: 'reference-landings'}), [{
    locale: 'zh-CN', target: 'zh-CN-reference', group: 'reference-landings', sourceGroup: 'reference-landings',
    order: 0, publicationOrder: 0,
  }]);
});

test('selects Japanese and all-locale Reference landings', () => {
  assert.deepEqual(buildTranslationSelection({locale: 'ja-JP', group: 'reference-landings'}), [{
    locale: 'ja-JP', target: 'ja-JP', group: 'reference-landings', sourceGroup: 'reference-landings',
    order: 0, publicationOrder: 0,
  }]);
  assert.deepEqual(
    buildTranslationSelection({locale: 'all', group: 'reference-landings'}).map(item => `${item.target}/${item.group}`),
    ['ja-JP/reference-landings', 'zh-CN-reference/reference-landings'],
  );
});

test('derives the canonical source-group set from the manual registry', () => {
  const groups = [...new Set(buildTranslationSelection({locale: 'all', group: 'all'}).map(item => item.sourceGroup))];
  assert.deepEqual(groups, [...sourcePublicationGroups()].filter(group => !['rest', 'cli', 'terraform', 'cloud-sdk'].includes(group)));
});

test('spec-generated reference groups are never selected for translation', () => {
  // REST, CLI, and Terraform publish zh from the in-repo generators; the
  // generic Translation chain must reject every locale for them. Terraform ja
  // is additionally absent from localizedSites (D8 deferral).
  for (const group of ['rest', 'cli', 'terraform', 'cloud-sdk']) {
    for (const locale of ['ja-JP', 'zh-CN', 'all']) {
      assert.throws(() => buildTranslationSelection({locale, group}), /Unsupported translation selection/, `${locale}/${group}`);
    }
    assert.throws(() => buildTranslationSelection({locale: 'all', group: `guides,${group}`}), /Unsupported translation selection/);
  }
});

test('fails unsupported locale and group combinations before translation', () => {
  assert.throws(() => buildTranslationSelection({locale: 'zh-CN', group: 'guides'}), /unsupported/i);
  assert.throws(() => buildTranslationSelection({locale: 'ja-JP', group: 'tools'}), /unsupported/i);
});

test('comma group lists select a canonical-order subset and fail closed on unknown tokens', () => {
  assert.deepEqual(
    buildTranslationSelection({locale: 'all', group: 'python,guides'}).map(item => `${item.target}/${item.group}`),
    ['ja-JP/guides', 'ja-JP/python', 'zh-CN-reference/python'],
  );
  assert.deepEqual(
    buildTranslationSelection({locale: 'all', group: 'guides'}).map(item => item.publicationOrder),
    buildTranslationSelection({locale: 'all', group: 'guides,guides'}).map(item => item.publicationOrder),
    'duplicate tokens collapse',
  );
  assert.throws(() => buildTranslationSelection({locale: 'all', group: ',,'}), /Unsupported translation selection/);
});
