'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {evaluateSyncPolicy} = require('./sync-policy');
const {LANE_PUBLICATION_PATH_GROUPS, resolvePublicationLocales} = require('./sync-derived-paths');

const repositoryRoot = path.resolve(__dirname, '../..');

test('the live repository passes the policy evaluation', () => {
  const result = evaluateSyncPolicy({cwd: repositoryRoot});
  assert.equal(result.ok, true);
  assert.ok(result.active.length > 0);
  assert.deepEqual(result.drift, []);
});

test('a contract declaring a dormant lane locale reports declared-not-generated', () => {
  const drift = [
    {kind: 'declared-not-generated', lane: 'terraform', locale: 'ja-JP', path: 'generated/ja-JP/manifests/terraform-derivation.json'},
    {kind: 'declared-not-generated', lane: 'terraform', locale: 'ja-JP', path: 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform'},
  ];
  const result = evaluateSyncPolicy({
    cwd: repositoryRoot,
    publicationLocalesOverride: {...resolvePublicationLocales({cwd: repositoryRoot}), terraform: ['zh-CN']},
  });
  assert.equal(result.ok, false);
  assert.deepEqual(result.drift, drift);
});

function liveContractPaths() {
  const {loadContract} = require('./master-tooling-sync');
  return [...loadContract({cwd: repositoryRoot}).candidateDerivedPaths];
}

test('an activated lane locale without contract entries reports generated-not-declared', () => {
  const result = evaluateSyncPolicy({
    cwd: repositoryRoot,
    contractCandidatePathsOverride: liveContractPaths().filter(p => !LANE_PUBLICATION_PATH_GROUPS.terraform['ja-JP'].includes(p)),
  });
  assert.equal(result.ok, false);
  assert.deepEqual(result.drift, [
    {kind: 'generated-not-declared', lane: 'terraform', locale: 'ja-JP', path: 'generated/ja-JP/manifests/terraform-derivation.json'},
    {kind: 'generated-not-declared', lane: 'terraform', locale: 'ja-JP', path: 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform'},
  ]);
});

test('declarations outside the derivation universe report unknown-path drift', () => {
  const result = evaluateSyncPolicy({cwd: repositoryRoot, contractCandidatePathsOverride: [...liveContractPaths(), 'content/generated.json']});
  assert.equal(result.ok, false);
  assert.deepEqual(result.drift, [
    {kind: 'unknown-path', lane: null, locale: null, path: 'content/generated.json'},
  ]);
});

test('the CLI exits nonzero with directional drift lines on a broken fixture', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-policy-'));
  const contractDir = path.join(fixture, 'deploy', 'contracts');
  fs.mkdirSync(contractDir, {recursive: true});
  const live = fs.readFileSync(path.join(repositoryRoot, 'deploy', 'contracts', 'master-tooling-sync.json'), 'utf8');
  const broken = JSON.parse(live);
  broken.candidateDerivedPaths = broken.candidateDerivedPaths.filter(p => p !== 'generated/ja-JP/manifests/terraform-derivation.json');
  fs.writeFileSync(path.join(contractDir, 'master-tooling-sync.json'), JSON.stringify(broken, null, 2));
  // lane.yaml files for the declaration side live under packages/...; the CLI
  // resolves them from the fixture cwd, so copy the real ones over.
  for (const lane of ['rest', 'cli', 'terraform', 'cloud-sdk']) {
    const dir = path.join(fixture, 'packages', 'docs-tooling', 'src', 'reference', lane);
    fs.mkdirSync(dir, {recursive: true});
    fs.copyFileSync(path.join(repositoryRoot, 'packages', 'docs-tooling', 'src', 'reference', lane, 'lane.yaml'), path.join(dir, 'lane.yaml'));
  }
  const {spawnSync} = require('node:child_process');
  const run = spawnSync(process.execPath, [path.join(__dirname, 'sync-policy.js'), '--check', '--cwd', fixture], {encoding: 'utf8'});
  assert.equal(run.status, 1);
  assert.match(run.stdout, /generated-not-declared.*terraform-derivation\.json/);
  assert.match(run.stdout, /terraform/);
  fs.rmSync(fixture, {recursive: true, force: true});
});
