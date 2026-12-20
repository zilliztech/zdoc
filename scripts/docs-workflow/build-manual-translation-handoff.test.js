'use strict';

const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  buildManualTranslationHandoff,
  resolvePublishedSourceUnit,
} = require('./build-manual-translation-handoff');

const GROUPS = Object.freeze(['guides', 'python', 'java', 'node', 'go', 'cpp', 'rust']);
const COMMIT_MESSAGES = Object.freeze({
  guides: 'docs(guides): publish fetched content',
  python: 'docs(python): publish SDK reference',
  java: 'docs(java): publish SDK reference',
  node: 'docs(node): publish SDK reference',
  go: 'docs(go): publish SDK reference',
  rust: 'docs(rust): publish SDK reference',
  cpp: 'docs(cpp): publish SDK reference',
});

function git(repository, ...args) {
  const result = spawnSync('git', ['-C', repository, ...args], {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024});
  if (result.status !== 0) throw new Error(result.stderr.trim() || `git ${args[0]} exited ${result.status}`);
  return result.stdout.trim();
}

// Builds a hermetic bare-remote repository whose `dev` branch carries one
// published English source commit per translatable group, plus a `master`
// tooling branch. Mirrors the real history: publish commits touch English
// source paths and carry the registry's fixed subject line.
function fixture(t, {omit = []} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'manual-translation-handoff-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const remote = path.join(root, 'remote.git');
  const repository = path.join(root, 'repository');
  git(root, 'init', '--bare', remote);
  git(root, 'clone', remote, repository);
  git(repository, 'config', 'user.name', 'Manual Translation Test');
  git(repository, 'config', 'user.email', 'manual-translation@example.com');

  git(repository, 'switch', '-c', 'dev');
  fs.mkdirSync(path.join(repository, 'content/en'), {recursive: true});
  fs.writeFileSync(path.join(repository, 'content/en', 'base.md'), 'baseline\n');
  git(repository, 'add', 'content/en/base.md');
  git(repository, 'commit', '-m', 'baseline');

  git(repository, 'switch', '-c', 'master');
  fs.writeFileSync(path.join(repository, 'tooling.md'), 'tooling\n');
  git(repository, 'add', 'tooling.md');
  git(repository, 'commit', '-m', 'tooling baseline');
  const masterTip = git(repository, 'rev-parse', 'HEAD');
  git(repository, 'push', '-u', 'origin', 'master');

  git(repository, 'switch', 'dev');
  const publishes = {};
  for (const group of GROUPS) {
    if (omit.includes(group)) continue;
    const baseline = git(repository, 'rev-parse', 'HEAD');
    fs.writeFileSync(path.join(repository, `content/en/${group}.md`), `${group} published\n`);
    git(repository, 'add', `content/en/${group}.md`);
    git(repository, 'commit', '-m', COMMIT_MESSAGES[group], '-m', `group: ${group}\nstage: source`);
    publishes[group] = {checkpoint: git(repository, 'rev-parse', 'HEAD'), baseline};
  }
  const devTip = git(repository, 'rev-parse', 'HEAD');
  git(repository, 'push', '-u', 'origin', 'dev');
  return {root, repository, remote, masterTip, devTip, publishes};
}

test('derives a schema-v3 handoff from published dev history and self-validates', t => {
  const setup = fixture(t);
  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'all', locale: 'all',
  });

  assert.equal(handoff.schemaVersion, 3);
  assert.equal(handoff.locale, 'all');
  assert.equal(handoff.group, 'all');
  assert.equal(handoff.toolingSha, setup.masterTip);
  assert.equal(handoff.targetBranch, 'dev');
  assert.equal(handoff.targetBaselineSha, setup.devTip);

  // ja-JP: guides + six SDK groups; zh-CN-reference: six SDK groups.
  const byUnit = new Map(handoff.units.map(unit => [`${unit.target}/${unit.group}`, unit]));
  assert.equal(handoff.units.length, 13);
  for (const group of GROUPS) {
    for (const target of group === 'guides' ? ['ja-JP'] : ['ja-JP', 'zh-CN-reference']) {
      const unit = byUnit.get(`${target}/${group}`);
      assert.ok(unit, `missing ${target}/${group}`);
      assert.equal(unit.sourceCheckpointSha, setup.publishes[group].checkpoint);
      assert.equal(unit.sourceBaselineSha, setup.publishes[group].baseline);
    }
  }
});

// Advances the fixture's dev tip with a Reference source manifest that binds a
// commit newer than every group publish, mirroring a queue tip whose manifest
// was advanced by another group's fetch (plus the reconcile commit itself).
// `touchPreservedLandingOf` edits a master-authoritative landing page (the
// group's preserved path) the way a master→dev sync does; `touchOwnedSourceOf`
// edits fetch-owned source the way a real fetch publish does. Both may combine.
function advanceReferenceManifest(setup, {touchOwnedSourceOf, touchPreservedLandingOf} = {}) {
  const repository = setup.repository;
  if (!touchOwnedSourceOf && !touchPreservedLandingOf) {
    fs.writeFileSync(path.join(repository, 'NOTES.md'), 'reconcile\n');
    git(repository, 'add', 'NOTES.md');
    git(repository, 'commit', '-m', 'side content');
  } else {
    if (touchPreservedLandingOf) {
      fs.mkdirSync(path.join(repository, `content/en/reference/api/${touchPreservedLandingOf}/${touchPreservedLandingOf}`), {recursive: true});
      fs.writeFileSync(path.join(repository, `content/en/reference/api/${touchPreservedLandingOf}/${touchPreservedLandingOf}/${touchPreservedLandingOf}.md`), `landing page advanced\n`);
    }
    if (touchOwnedSourceOf) {
      fs.mkdirSync(path.join(repository, `content/en/reference/api/${touchOwnedSourceOf}/${touchOwnedSourceOf}`), {recursive: true});
      fs.writeFileSync(path.join(repository, `content/en/reference/api/${touchOwnedSourceOf}/${touchOwnedSourceOf}/new.md`), 'new source\n');
    }
    git(repository, 'add', '.');
    // Not the group's publish message: resolvePublishedSourceUnit must keep
    // finding the older real publish as the group checkpoint.
    git(repository, 'commit', '-m', 'chore: reference content advanced outside a group publish');
  }
  const boundCommit = git(repository, 'rev-parse', 'HEAD');
  fs.mkdirSync(path.join(repository, 'generated/en/manifests'), {recursive: true});
  fs.writeFileSync(path.join(repository, 'generated/en/manifests/reference.json'), `${JSON.stringify({schemaVersion: 1, sourceCommit: boundCommit})}\n`);
  git(repository, 'add', 'generated/en/manifests/reference.json');
  git(repository, 'commit', '-m', 'chore(i18n): reconcile Fetch Reference state');
  git(repository, 'push', 'origin', 'dev');
  return {boundCommit, tip: git(repository, 'rev-parse', 'HEAD')};
}

test('forwards Reference group checkpoints to the manifest-bound commit at the queue tip', t => {
  const setup = fixture(t);
  const advanced = advanceReferenceManifest(setup);
  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'all', locale: 'all',
  });
  assert.equal(handoff.targetBaselineSha, advanced.tip);
  for (const unit of handoff.units) {
    if (unit.group === 'guides') {
      assert.equal(unit.sourceCheckpointSha, setup.publishes.guides.checkpoint, 'guides keeps its publish checkpoint');
    } else {
      assert.equal(unit.sourceCheckpointSha, advanced.boundCommit, `${unit.target}/${unit.group} carries the manifest-bound checkpoint`);
    }
  }
});

test('rejects a Reference manifest binding that changed a selected group source after its checkpoint', t => {
  const setup = fixture(t);
  // The binding commit publishes new python source: python's checkpoint predates it.
  advanceReferenceManifest(setup, {touchOwnedSourceOf: 'python'});
  assert.throws(() => buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'all', locale: 'all',
  }), /changed between the source checkpoint and the target baseline manifest commit/);
});

test('forwards a Reference group checkpoint when only its preserved landing page changed', t => {
  const setup = fixture(t);
  // A master→dev sync edits the python landing page (master-authoritative,
  // preserved by the fetch unit) and the derived-state reconcile re-binds the
  // manifest to the sync candidate; python's fetch checkpoint cannot advance
  // for a preserved page, so the handoff must still forward.
  const advanced = advanceReferenceManifest(setup, {touchPreservedLandingOf: 'python'});
  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'all', locale: 'all',
  });
  const python = handoff.units.find(unit => unit.target === 'zh-CN-reference' && unit.group === 'python');
  assert.ok(python, 'missing zh-CN-reference/python');
  assert.equal(python.sourceCheckpointSha, advanced.boundCommit);
});

test('still rejects a Reference manifest binding that changed group source alongside a preserved landing page', t => {
  const setup = fixture(t);
  advanceReferenceManifest(setup, {touchOwnedSourceOf: 'python', touchPreservedLandingOf: 'python'});
  assert.throws(() => buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'all', locale: 'all',
  }), /changed between the source checkpoint and the target baseline manifest commit/);
});

test('selects the most recent English Guides publish over a newer zh-CN publish', t => {
  const setup = fixture(t);
  // A newer zh-CN Guides publish shares the subject but must not be mistaken
  // for the English checkpoint.
  fs.mkdirSync(path.join(setup.repository, 'content/zh-CN'), {recursive: true});
  fs.writeFileSync(path.join(setup.repository, 'content/zh-CN/guides.md'), 'zh-CN guides\n');
  git(setup.repository, 'add', 'content/zh-CN/guides.md');
  git(setup.repository, 'commit', '-m', COMMIT_MESSAGES.guides, '-m', 'group: guides\nstage: source');
  const zhTip = git(setup.repository, 'rev-parse', 'HEAD');
  git(setup.repository, 'push', 'origin', 'dev');

  const resolved = resolvePublishedSourceUnit(setup.repository, 'guides', zhTip);
  assert.equal(resolved.sourceCheckpointSha, setup.publishes.guides.checkpoint);
  assert.equal(resolved.sourceBaselineSha, setup.publishes.guides.baseline);

  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'guides', locale: 'ja-JP',
  });
  const unit = handoff.units[0];
  assert.equal(unit.target, 'ja-JP');
  assert.equal(unit.group, 'guides');
  assert.equal(unit.sourceCheckpointSha, setup.publishes.guides.checkpoint);
});

test('single-group selection yields only that group in both targets', t => {
  const setup = fixture(t);
  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'python', locale: 'all',
  });
  assert.equal(handoff.group, 'python');
  assert.deepEqual(handoff.units.map(unit => `${unit.target}/${unit.group}`), [
    'ja-JP/python', 'zh-CN-reference/python',
  ]);
});

test('zh-CN locale excludes the English-only Guides group', t => {
  const setup = fixture(t);
  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'all', locale: 'zh-CN',
  });
  assert.ok(handoff.units.length > 0);
  assert.ok(handoff.units.every(unit => unit.group !== 'guides'));
});

test('rejects a group with no published source commit', t => {
  const setup = fixture(t, {omit: ['cpp']});
  assert.throws(
    () => buildManualTranslationHandoff({repository: setup.repository, sourceBranch: 'dev', group: 'all', locale: 'all'}),
    /No published English source commit found for group cpp/,
  );
});

test('rejects master as the source branch and non-translatable groups', t => {
  const setup = fixture(t);
  assert.throws(
    () => buildManualTranslationHandoff({repository: setup.repository, sourceBranch: 'master', group: 'all', locale: 'all'}),
    /must target a content branch/,
  );
  assert.throws(
    () => buildManualTranslationHandoff({repository: setup.repository, sourceBranch: 'dev', group: 'rest', locale: 'all'}),
    /Unknown or non-translatable source group: rest/,
  );
  assert.throws(
    () => buildManualTranslationHandoff({repository: setup.repository, sourceBranch: 'dev', group: 'nope', locale: 'all'}),
    /Unknown or non-translatable source group: nope/,
  );
});

test('reference-landings anchors the English source to the content branch tip', t => {
  const setup = fixture(t);
  const devTipParent = git(setup.repository, 'rev-parse', `${setup.devTip}^`);

  const resolved = resolvePublishedSourceUnit(setup.repository, 'reference-landings', setup.devTip);
  assert.deepEqual(resolved, {sourceCheckpointSha: setup.devTip, sourceBaselineSha: devTipParent});

  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'reference-landings', locale: 'all',
  });
  assert.equal(handoff.group, 'reference-landings');
  assert.deepEqual(handoff.units.map(unit => `${unit.target}/${unit.group}`), [
    'ja-JP/reference-landings', 'zh-CN-reference/reference-landings',
  ]);
  for (const unit of handoff.units) {
    assert.equal(unit.sourceCheckpointSha, setup.devTip);
    assert.equal(unit.sourceBaselineSha, devTipParent);
    assert.equal(unit.targetBaselineSha, setup.devTip);
  }
});

test('reference-landings respects the locale selector', t => {
  const setup = fixture(t);
  const ja = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'reference-landings', locale: 'ja-JP',
  });
  assert.deepEqual(ja.units.map(unit => `${unit.target}/${unit.group}`), ['ja-JP/reference-landings']);

  const zh = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'reference-landings', locale: 'zh-CN',
  });
  assert.deepEqual(zh.units.map(unit => `${unit.target}/${unit.group}`), ['zh-CN-reference/reference-landings']);
});

test('all-group selection still excludes reference-landings', t => {
  const setup = fixture(t);
  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'all', locale: 'all',
  });
  assert.ok(handoff.units.every(unit => unit.group !== 'reference-landings'));
});

test('comma group selection yields the subset in canonical order with renumbered publication order', t => {
  const setup = fixture(t);
  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'python,guides', locale: 'all',
  });
  assert.equal(handoff.group, 'python,guides');
  assert.deepEqual(handoff.units.map(unit => `${unit.target}/${unit.group}`), [
    'ja-JP/guides', 'ja-JP/python', 'zh-CN-reference/python',
  ]);
  assert.deepEqual(handoff.units.map(unit => unit.publicationOrder), [0, 1, 2]);
  assert.throws(
    () => buildManualTranslationHandoff({repository: setup.repository, sourceBranch: 'dev', group: 'guides,rest', locale: 'all'}),
    /Unknown or non-translatable source group/,
  );
});

test('reads content-branch history whose git log output exceeds the default spawn buffer', t => {
  const setup = fixture(t);
  const messageFile = path.join(setup.root, 'huge-subject.txt');
  fs.writeFileSync(messageFile, `${'x'.repeat(1_200_000)}\n`);
  const tree = git(setup.repository, 'rev-parse', 'HEAD^{tree}');
  const parent = git(setup.repository, 'rev-parse', 'HEAD');
  const padded = spawnSync(
    'git',
    ['-C', setup.repository, 'commit-tree', tree, '-p', parent, '-F', messageFile],
    {encoding: 'utf8'},
  );
  if (padded.status !== 0) throw new Error(padded.stderr.trim() || 'commit-tree failed');
  const paddedSha = padded.stdout.trim();
  git(setup.repository, 'reset', '--hard', paddedSha);
  git(setup.repository, 'push', 'origin', 'dev');

  const history = spawnSync(
    'git',
    ['-C', setup.repository, 'log', '--format=%H%x00%s', paddedSha],
    {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024},
  );
  assert.equal(history.status, 0);
  assert.ok(Buffer.byteLength(history.stdout) > 1024 * 1024, 'fixture history must exceed the default 1 MiB spawn buffer');

  const resolved = resolvePublishedSourceUnit(setup.repository, 'python', paddedSha);
  assert.equal(resolved.sourceCheckpointSha, setup.publishes.python.checkpoint);
  assert.equal(resolved.sourceBaselineSha, setup.publishes.python.baseline);

  const handoff = buildManualTranslationHandoff({
    repository: setup.repository, sourceBranch: 'dev', group: 'python', locale: 'all',
  });
  assert.equal(handoff.targetBaselineSha, paddedSha);
  assert.deepEqual(handoff.units.map(unit => unit.sourceCheckpointSha), [
    setup.publishes.python.checkpoint,
    setup.publishes.python.checkpoint,
  ]);
});
