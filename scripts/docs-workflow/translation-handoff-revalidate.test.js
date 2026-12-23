'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {execFileSync} = require('node:child_process');

const {
  CONTENT_DIR_BY_GROUP,
  classifyMovement,
  rebaselineHandoff,
  unitTargetRoots,
} = require('./translation-handoff-revalidate');

const OLD = 'a'.repeat(40);
const NEW = 'b'.repeat(40);
const OTHER = 'c'.repeat(40);

function handoff(overrides = {}) {
  return {
    schemaVersion: 3,
    locale: 'all',
    group: 'all',
    toolingSha: '1'.repeat(40),
    targetBranch: 'dev',
    targetBaselineSha: OLD,
    units: [
      {target: 'ja-JP', group: 'guides', sourceGroup: 'guides', targetBaselineSha: OLD},
      {target: 'zh-CN-reference', group: 'java', sourceGroup: 'java', targetBaselineSha: OLD},
      {target: 'ja-JP', group: 'java', sourceGroup: 'java', targetBaselineSha: OLD},
    ],
    ...overrides,
  };
}

test('content dir mapping covers the reference groups with the node special case', () => {
  assert.deepEqual(CONTENT_DIR_BY_GROUP, {
    node: 'nodejs', cpp: 'cpp', python: 'python', java: 'java', go: 'go', rust: 'rust',
  });
});

test('unit target roots follow the publication layout', () => {
  assert.deepEqual(unitTargetRoots({target: 'ja-JP', group: 'guides'}), [
    'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials',
    'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials',
  ]);
  assert.deepEqual(unitTargetRoots({target: 'zh-CN-reference', group: 'java'}), ['content/zh-CN/reference/api/java']);
  assert.deepEqual(unitTargetRoots({target: 'ja-JP', group: 'java'}), ['i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/java']);
});

test('tooling, docs and foreign-group movement is irrelevant and rebaselines', () => {
  const result = classifyMovement({
    handoff: handoff(),
    changedPaths: [
      'README.md',
      'scripts/docs-workflow/sync-derived-paths.js',
      'generated/en/manifests/rest-derivation.json',
      'content/en/reference/api/java/v1/v1-Alias/v1-Alias-alterAlias.md',
      'content/en/docs/develop/install.md',
      'content/zh-CN/reference/api/restful/restful/v2/x.md',
    ],
  });
  assert.equal(result.rebaseline, true);
  assert.deepEqual(result.drifted, []);
});

test('movement inside a unit target subtree is drift for that unit', () => {
  const result = classifyMovement({
    handoff: handoff(),
    changedPaths: [
      'README.md',
      'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/example.md',
      'content/zh-CN/reference/api/java/v2/v2-Client/v2-Client-ConnectConfig.md',
    ],
  });
  assert.equal(result.rebaseline, false);
  const units = result.drifted.flatMap(entry => entry.units);
  assert.ok(units.includes('ja-JP/guides'), JSON.stringify(result.drifted));
  assert.ok(units.includes('zh-CN-reference/java'), JSON.stringify(result.drifted));
  assert.ok(!units.includes('ja-JP/java'), JSON.stringify(result.drifted));
});

test('rebaselineHandoff re-stamps the handoff and every unit, and rejects mixed baselines', () => {
  const rebased = rebaselineHandoff(handoff(), NEW);
  assert.equal(rebased.targetBaselineSha, NEW);
  for (const unit of rebased.units) assert.equal(unit.targetBaselineSha, NEW);
  assert.notEqual(rebased, handoff());
  const mixed = handoff();
  mixed.units[1] = {...mixed.units[1], targetBaselineSha: OTHER};
  assert.throws(() => rebaselineHandoff(mixed, NEW), /target baselines must be identical/);
});

test('CLI classifies a real git repository movement', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-revalidate-'));
  const run = (...args) => execFileSync('git', args, {cwd: fixture, encoding: 'utf8'}).trim();
  run('init', '-b', 'master');
  run('config', 'user.name', 'Test');
  run('config', 'user.email', 'test@example.com');
  fs.writeFileSync(path.join(fixture, 'base.txt'), 'base\n');
  fs.mkdirSync(path.join(fixture, 'content/en/docs/develop'), {recursive: true});
  fs.writeFileSync(path.join(fixture, 'content/en/docs/develop/install.md'), 'en\n');
  run('add', '-A');
  run('commit', '-m', 'base');
  const base = run('rev-parse', 'HEAD');
  fs.writeFileSync(path.join(fixture, 'README.md'), 'changed\n');
  run('add', '-A');
  run('commit', '-m', 'move');
  const head = run('rev-parse', 'HEAD');

  const handoffFile = path.join(fixture, 'handoff.json');
  fs.writeFileSync(handoffFile, JSON.stringify(handoff()));
  const out = execFileSync(process.execPath, [
    path.join(__dirname, 'translation-handoff-revalidate.js'),
    '--handoff-json-file', handoffFile,
    '--expected-sha', base,
    '--current-sha', head,
    '--repository', fixture,
  ], {encoding: 'utf8'});
  const verdict = JSON.parse(out);
  assert.equal(verdict.action, 'rebaseline');
  assert.equal(verdict.rebasedHandoff.targetBaselineSha, head);
  for (const unit of verdict.rebasedHandoff.units) assert.equal(unit.targetBaselineSha, head);
  fs.rmSync(fixture, {recursive: true, force: true});
});

test('guides ja target subtrees include the BYOC publication tree (review I-1)', () => {
  const roots = unitTargetRoots({target: 'ja-JP', group: 'guides'});
  assert.deepEqual(roots, [
    'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials',
    'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials',
  ]);
  const result = classifyMovement({
    handoff: handoff(),
    changedPaths: ['i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials/architecture/x.md'],
  });
  assert.equal(result.rebaseline, false);
  assert.deepEqual(result.drifted[0].units, ['ja-JP/guides']);
});

test('reference-landings units own their exact landing pages (review I-2)', () => {
  const workflowUnits = {referenceLandingsZhCn: () => ['content/zh-CN/guides/tutorials/home.md', 'content/zh-CN/reference/api/java/java/java.md']};
  const landingsHandoff = handoff({units: [{target: 'zh-CN-reference', group: 'reference-landings', sourceGroup: 'reference-landings', targetBaselineSha: OLD}]});
  const result = classifyMovement({
    handoff: landingsHandoff,
    changedPaths: ['content/zh-CN/reference/api/java/java/java.md'],
    workflowUnits,
  });
  assert.equal(result.rebaseline, false);
  assert.deepEqual(result.drifted[0].units, ['zh-CN-reference/reference-landings']);
  const irrelevant = classifyMovement({
    handoff: landingsHandoff,
    changedPaths: ['content/zh-CN/reference/api/java/v2/v2-Client/v2-Client-ConnectConfig.md'],
    workflowUnits,
  });
  assert.equal(irrelevant.rebaseline, true, 'a non-landing zh change must not fail the landings unit');
});

test('sibling prefixes and exact roots are classified precisely (review M-5)', () => {
  const roots = unitTargetRoots({target: 'ja-JP', group: 'java'});
  assert.ok(roots[0].startsWith('i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/java'));
  const result = classifyMovement({
    handoff: handoff(),
    changedPaths: ['i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/javascript/x.md'],
  });
  assert.equal(result.rebaseline, true, 'javascript must not collide with java');
  const exact = classifyMovement({handoff: handoff(), changedPaths: unitTargetRoots({target: 'ja-JP', group: 'guides'})});
  assert.equal(exact.rebaseline, false, 'exact-root changes are drift');
});

test('changedPathsBetween reads non-ASCII paths through -z with core.quotepath off (review M-1)', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-nonascii-'));
  const run = (...args) => execFileSync('git', args, {cwd: fixture, encoding: 'utf8'}).trim();
  run('init', '-b', 'master');
  run('config', 'user.name', 'Test');
  run('config', 'user.email', 'test@example.com');
  fs.mkdirSync(path.join(fixture, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials'), {recursive: true});
  fs.writeFileSync(path.join(fixture, 'seed.txt'), 'seed\n');
  run('add', '-A');
  run('commit', '-m', 'seed');
  fs.writeFileSync(path.join(fixture, 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/チュートリアル.md'), 'ja\n');
  run('add', '-A');
  run('commit', '-m', 'ja page');
  const head = run('rev-parse', 'HEAD');
  const paths = require('./translation-handoff-revalidate').changedPathsBetween({repository: fixture, expectedSha: `${head}^`, currentSha: head});
  assert.deepEqual(paths, ['i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/チュートリアル.md']);
  fs.rmSync(fixture, {recursive: true, force: true});
});
