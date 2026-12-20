'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  assertDisjointOwnership,
  getContentGroup,
  listContentGroups,
  validateDisjointOwnership,
} = require('./content-groups');

test('lists content groups in publication order', () => {
  assert.deepEqual(listContentGroups(), ['guides', 'python', 'java', 'node', 'go', 'cli', 'cpp', 'rust', 'rest', 'terraform', 'cloud-sdk']);
});

test('defines the Python content group ownership contract', () => {
  const python = getContentGroup('python');
  // Python joined the shared-docs whole-manual producer family (2026-12-20): no Lark
  // snapshots; shared pages and the manual record ride the checkpoint like node/go/java.
  assert.deepEqual(python.manuals, []);
  assert.equal(python.snapshotManual, null);
  assert.deepEqual(python.sourceSnapshots, []);
  assert.equal(python.hasLarkSources, false);
  assert.equal(python.hasSharedSources, true);
  assert.deepEqual(python.ownedPaths, [
    'content/en/reference/api/python/python',
    'generated/en/sidebars/python.sidebar.js',
    'content/en/reference/api/python/python/python.md',
    'content/en/reference/content-manifest.json',
    'generated/en/manifests/lark-revisions/python.json',
    'generated/en/manifests/shared-pages/python',
    'generated/en/manifests/shared-manuals/python.json',
  ]);
});

test('exposes publication-registry snapshots for revision inventory generation', () => {
  // rest, cli, terraform, and cloud-sdk are spec-generated, and node, rust,
  // cpp, go, java, and python generate from the shared-docs Git lock; none of them
  // resolves a Lark source snapshot.
  assert.equal(getContentGroup('rest').sourceSnapshots.length, 0);
  assert.equal(getContentGroup('cli').sourceSnapshots.length, 0);
  assert.equal(getContentGroup('cli').hasLarkSources, false);
  assert.equal(getContentGroup('node').sourceSnapshots.length, 0);
  assert.equal(getContentGroup('node').hasLarkSources, false);
  assert.equal(getContentGroup('node').hasSharedSources, true);
  assert.equal(getContentGroup('rust').sourceSnapshots.length, 0);
  assert.equal(getContentGroup('rust').hasLarkSources, false);
  assert.equal(getContentGroup('rust').hasSharedSources, true);
  assert.equal(getContentGroup('cpp').sourceSnapshots.length, 0);
  assert.equal(getContentGroup('cpp').hasLarkSources, false);
  assert.equal(getContentGroup('cpp').hasSharedSources, true);
  assert.equal(getContentGroup('go').sourceSnapshots.length, 0);
  assert.equal(getContentGroup('go').hasLarkSources, false);
  assert.equal(getContentGroup('go').hasSharedSources, true);
  assert.equal(getContentGroup('java').hasSharedSources, true);
  assert.equal(getContentGroup('java').hasLarkSources, false);
  assert.equal(getContentGroup('java').sourceSnapshots.length, 0);
  for (const group of listContentGroups().filter((name) => !['rest', 'cli', 'terraform', 'cloud-sdk', 'node', 'rust', 'cpp', 'go', 'java', 'python'].includes(name))) {
    assert.ok(getContentGroup(group).sourceSnapshots.length > 0, group);
    assert.equal(Object.isFrozen(getContentGroup(group).sourceSnapshots), true, group);
    assert.equal(getContentGroup(group).hasSharedSources, false, group);
  }
});

test('owns exactly one revision inventory per English publication group', () => {
  for (const group of listContentGroups()) {
    const revisionInventory = `generated/en/manifests/lark-revisions/${group}.json`;
    const revisionPaths = getContentGroup(group).ownedPaths.filter((owned) => owned.startsWith('generated/en/manifests/lark-revisions/'));
    assert.deepEqual(revisionPaths, [revisionInventory], group);
  }
});

test('checkpoints the English Reference root manifest with every English producer', () => {
  const manifest = 'content/en/reference/content-manifest.json';
  for (const group of listContentGroups()) {
    assert.equal(getContentGroup(group).ownedPaths.includes(manifest), true, group);
  }
});

test('defines a bounded translation-only landing group', () => {
  const landings = getContentGroup('reference-landings');
  assert.deepEqual(landings.manuals, []);
  assert.equal(landings.snapshotManual, 'reference-landings');
  assert.equal(landings.translate, true);
  assert.deepEqual(landings.ownedPaths, [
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
  assert.deepEqual(landings.forceTranslationPaths, landings.ownedPaths);
  assert.equal(Object.isFrozen(landings.forceTranslationPaths), true);
  for (const group of listContentGroups()) assert.equal(getContentGroup(group).forceTranslationPaths, undefined, group);
  // cloud-sdk stays out of the translation-only landing group at P0
  // (`localizedSites: []`, the terraform-before-P3 shape); the P3 zh flip
  // lands it here like the terraform landing did.
  assert.deepEqual(listContentGroups(), ['guides', 'python', 'java', 'node', 'go', 'cli', 'cpp', 'rust', 'rest', 'terraform', 'cloud-sdk']);
});

test('consumes the Chinese manifest-owned Guides registry contract', () => {
  const guides = getContentGroup('guides', 'zh-CN');
  assert.deepEqual(guides.ownedPaths.slice(0, 5), [
    'content/zh-CN/guides',
    'content/zh-CN/byoc',
    'generated/zh-CN/sidebars/guides.sidebar.js',
    'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
    'generated/zh-CN/sidebars/tools.sidebar.js',
  ]);
  assert.equal(guides.publicationManifest, 'generated/zh-CN/manifests/guides-source-publication.json');
  for (const group of ['guides', 'onpremise']) {
    assert.equal(
      getContentGroup(group, 'zh-CN').ownedPaths.some((owned) => owned.startsWith('generated/en/manifests/lark-revisions/')),
      false,
      group,
    );
  }
});

test('derives preservation metadata without a legacy path map', () => {
  assert.deepEqual(getContentGroup('java').preservedPaths, [
    'content/en/reference/api/java/java/java.md',
  ]);
  assert.deepEqual(getContentGroup('go').preservedPaths, [
    'content/en/reference/api/go/go/go.md',
  ]);
});

test('configures durable translation batches for Guides only', () => {
  assert.equal(getContentGroup('guides').durableTranslationBatchSize, 15);
  for (const group of ['python', 'java', 'node', 'go', 'cli', 'cpp', 'rust', 'rest']) {
    assert.equal(getContentGroup(group).durableTranslationBatchSize, 0);
  }
  assert.throws(() => { getContentGroup('guides').durableTranslationBatchSize = 10; }, TypeError);
});

test('Guides exclusively owns the committed assembly descriptor', () => {
  const enDescriptor = 'packages/docs-tooling/src/lark/meta/assembly/guides.json';
  const zhDescriptor = 'packages/docs-tooling/src/lark/meta/assembly/guides-zh-CN.json';
  assert.equal(getContentGroup('guides').ownedPaths.filter((owned) => owned === enDescriptor).length, 1);
  assert.equal(getContentGroup('guides').ownedPaths.includes(zhDescriptor), false);
  for (const group of listContentGroups().filter((name) => name !== 'guides')) {
    assert.equal(getContentGroup(group).ownedPaths.includes(enDescriptor), false, group);
    assert.equal(getContentGroup(group).ownedPaths.includes(zhDescriptor), false, group);
  }
  assert.equal(getContentGroup('guides', 'zh-CN').ownedPaths.filter((owned) => owned === zhDescriptor).length, 1);
  assert.equal(getContentGroup('guides', 'zh-CN').ownedPaths.includes(enDescriptor), false);
  for (const group of listContentGroups('zh-CN').filter((name) => name !== 'guides')) {
    assert.equal(getContentGroup(group, 'zh-CN').ownedPaths.includes(zhDescriptor), false, `zh-CN:${group}`);
    assert.equal(getContentGroup(group, 'zh-CN').ownedPaths.includes(enDescriptor), false, `zh-CN:${group}`);
  }
});

test('production ownership is disjoint', () => {
  assert.doesNotThrow(() => assertDisjointOwnership());
});

test('rejects an unknown content group', () => {
  assert.throws(() => getContentGroup('ruby'), /Unknown publication group for site en: ruby/);
  assert.throws(() => getContentGroup('constructor'), /Unknown publication group for site en: constructor/);
  assert.throws(() => getContentGroup('__proto__'), /Unknown publication group for site en: __proto__/);
});

test('definitions and returned arrays cannot be mutated by callers', () => {
  const python = getContentGroup('python');
  assert.equal(Object.isFrozen(python), true);
  assert.equal(Object.isFrozen(python.manuals), true);
  assert.equal(Object.isFrozen(python.ownedPaths), true);
  assert.throws(() => python.manuals.push('ruby'), TypeError);
  assert.throws(() => { python.snapshotManual = 'python'; }, TypeError);
  assert.equal(getContentGroup('python').snapshotManual, null);
});

test('rejects exact and directory-prefix ownership overlaps', () => {
  assert.throws(
    () => validateDisjointOwnership({ one: ['content/en/guides'], two: ['content/en/guides'] }),
    /ownership overlap/i,
  );
  assert.throws(
    () => validateDisjointOwnership({ one: ['content/en/guides'], two: ['content/en/guides/tutorials'] }),
    /ownership overlap/i,
  );
  assert.doesNotThrow(
    () => validateDisjointOwnership({ one: ['content/en/guides'], two: ['content/en/byoc'] }),
  );
});

test('rejects a slash-delimited ancestor overlap without changing production definitions', () => {
  assert.throws(
    () => validateDisjointOwnership({ broad: ['content/en/reference/api/python'], python: ['content/en/reference/api/python/python'] }),
    /ownership overlap/i,
  );
  assert.doesNotThrow(() => assertDisjointOwnership());
});

test('rejects ambiguous or unsafe ownership paths', () => {
  for (const path of ['', '/content', 'content/', 'content//guide', 'content/./guide', 'content/../guide']) {
    assert.throws(() => validateDisjointOwnership({ one: [path] }), /Invalid ownership path/);
  }
});
