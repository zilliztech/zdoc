'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

const {loadContract} = require('./master-tooling-sync');
const {
  GENERATED_LANE_IDS,
  LANE_PUBLICATION_PATH_GROUPS,
  RECONCILE_DERIVED_PATHS,
  activeDerivedPaths,
  allDerivedPaths,
  lanePublicationLocales,
  parsePublicationLocales,
  resolvePublicationLocales,
} = require('./sync-derived-paths');

const repositoryRoot = path.resolve(__dirname, '../..');
const contract = loadContract({cwd: repositoryRoot});

const COMMITTED_DECLARATIONS = resolvePublicationLocales({cwd: repositoryRoot});

test('active paths with the committed declarations equal the contract exactly', () => {
  const active = activeDerivedPaths({publicationLocales: COMMITTED_DECLARATIONS});
  assert.deepEqual(active, [...contract.candidateDerivedPaths].sort());
});

test('every declared path is derived and every active path is declared', () => {
  const active = new Set(activeDerivedPaths({publicationLocales: COMMITTED_DECLARATIONS}));
  for (const declared of contract.candidateDerivedPaths) assert.ok(active.has(declared), declared);
});

test('all supported paths are declared after Terraform Japanese activation', () => {
  assert.deepEqual(COMMITTED_DECLARATIONS.terraform, ['zh-CN', 'ja-JP']);
  assert.deepEqual(allDerivedPaths(), [...contract.candidateDerivedPaths].sort());
});

test('activating terraform ja pulls exactly its two paths into the active set', () => {
  const dormant = activeDerivedPaths({publicationLocales: {...COMMITTED_DECLARATIONS, terraform: ['zh-CN']}});
  const active = activeDerivedPaths({publicationLocales: COMMITTED_DECLARATIONS});
  const gained = active.filter(p => !dormant.includes(p)).sort();
  assert.deepEqual(gained, [
    'generated/ja-JP/manifests/terraform-derivation.json',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform',
  ]);
});

test('cloud-sdk Japanese publication adds only the manifest and localized pages', () => {
  const dormant = activeDerivedPaths({publicationLocales: {...COMMITTED_DECLARATIONS, 'cloud-sdk': ['zh-CN']}});
  const active = activeDerivedPaths({publicationLocales: COMMITTED_DECLARATIONS});
  assert.deepEqual(active.filter(p => !dormant.includes(p)).sort(), [
    'generated/ja-JP/manifests/cloud-sdk-derivation.json',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cloud-sdk',
  ]);
});

test('every group path is unique inside a lane and across the reconcile set', () => {
  const seen = new Set();
  for (const laneId of GENERATED_LANE_IDS) {
    const group = LANE_PUBLICATION_PATH_GROUPS[laneId];
    for (const locale of Object.keys(group)) {
      for (const p of group[locale]) {
        assert.ok(!seen.has(p), `${laneId}/${locale} duplicates ${p}`);
        seen.add(p);
      }
    }
  }
  for (const p of RECONCILE_DERIVED_PATHS) assert.ok(!seen.has(p), `reconcile duplicates ${p}`);
});

test('the reader parses block style, inline style, comments and CRLF', () => {
  const blockYaml = 'translation:\n  primary: zh-CN\n  publication_locales:\n    - zh-CN\n    - ja-JP\n  pipeline: shared-translation\ngate:\n  apply: fail-closed\n';
  assert.deepEqual(parsePublicationLocales(blockYaml), ['zh-CN', 'ja-JP']);
  assert.deepEqual(parsePublicationLocales('translation:\r\n  publication_locales: [zh-CN]\r\n'), ['zh-CN']);
  assert.deepEqual(parsePublicationLocales("translation:\n  publication_locales: [ 'zh-CN' , \"ja-JP\" ]  # same-batch\n"), ['zh-CN', 'ja-JP']);
  assert.deepEqual(parsePublicationLocales('source:\n  adapter: x\ntranslation:\n  primary: zh-CN\ncuration:\n  english:\n    publication_locales:\n      - ja-JP\n'), null,
    'a locales-shaped list outside the translation block never leaks in');
  assert.equal(parsePublicationLocales('translation:\n  primary: zh-CN\n'), null);
  assert.equal(parsePublicationLocales(''), null);
  assert.equal(parsePublicationLocales(undefined), null);
});

test('the file-backed wrapper is fail-closed on unreadable files and missing declarations', () => {
  assert.throws(() => lanePublicationLocales({cwd: repositoryRoot, laneId: 'no-such-lane'}), /CLOUD_SYNC_PUBLICATION_LOCALES_UNREADABLE/);
  assert.throws(
    () => lanePublicationLocales({laneId: 'terraform', laneYaml: 'source:\n  adapter: x\n'}),
    /CLOUD_SYNC_PUBLICATION_LOCALES_UNREADABLE/,
  );
  assert.deepEqual(
    lanePublicationLocales({laneId: 'terraform', laneYaml: 'translation:\n  publication_locales:\n    - zh-CN\n'}),
    ['zh-CN'],
  );
});
