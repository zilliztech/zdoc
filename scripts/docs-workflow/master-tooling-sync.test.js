'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {execFileSync} = require('node:child_process');

const {
  SUPPORTED_CANDIDATE_DERIVED_PATHS,
  bootstrapStatus,
  inspectSync,
  isCandidateDerived,
  isDevOwned,
  isMasterAuthoritative,
  loadContract,
  pathMatches,
  changedPaths,
  supportedCandidateDerivedPaths,
  validateContract,
  verifySyncCandidate,
} = require('./master-tooling-sync');

const repositoryRoot = path.resolve(__dirname, '../..');
const contract = loadContract({cwd: repositoryRoot});
const inventoryPath = 'deploy/contracts/localization-inputs.inventory.json';

function contractInput(overrides = {}) {
  return {
    schemaVersion: contract.schemaVersion,
    enabled: contract.enabled,
    targetBranch: contract.targetBranch,
    syncBranchPrefix: contract.syncBranchPrefix,
    validationWorkflow: contract.validationWorkflow,
    devOwnedPaths: [...contract.devOwnedPaths],
    masterAuthoritativePaths: [...contract.masterAuthoritativePaths],
    candidateDerivedPaths: [inventoryPath],
    ...overrides,
  };
}

const derivedContract = Object.freeze({
  ...contract,
  candidateDerivedPaths: Object.freeze([inventoryPath]),
});

function git(cwd, ...args) {
  return execFileSync('git', args, {cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024}).trim();
}

function write(root, relative, contents) {
  const target = path.join(root, relative);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.writeFileSync(target, contents);
}

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zdoc-master-tooling-sync-'));
  git(root, 'init', '-q', '-b', 'master');
  git(root, 'config', 'user.name', 'Test');
  git(root, 'config', 'user.email', 'test@example.com');
  write(root, 'scripts/tool.js', 'base\n');
  write(root, 'content/en/page.md', 'base\n');
  write(root, 'config/reference-retirements.json', '{"schemaVersion":1}\n');
  write(root, inventoryPath, `${JSON.stringify({schemaVersion: 1, paths: ['content/en/page.md']}, null, 2)}\n`);
  write(root, 'deploy/contracts/master-tooling-sync.json', JSON.stringify(contract));
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'base');
  const base = git(root, 'rev-parse', 'HEAD');
  git(root, 'branch', 'dev');
  return {root, base};
}

function fixtureInventoryBytes(root) {
  const paths = git(root, 'ls-files', '-z', '--', 'content/en')
    .split('\0')
    .filter(Boolean)
    .sort();
  return `${JSON.stringify({schemaVersion: 1, paths}, null, 2)}\n`;
}

function checkFixtureInventory(root) {
  const current = fs.existsSync(path.join(root, inventoryPath))
    ? fs.readFileSync(path.join(root, inventoryPath), 'utf8')
    : '';
  if (current !== fixtureInventoryBytes(root)) {
    throw new Error('Localization input inventory is stale; run fixture inventory generation');
  }
}

function commit(root, branch, relative, contents, message) {
  git(root, 'switch', '-q', branch);
  write(root, relative, contents);
  git(root, 'add', relative);
  git(root, 'commit', '-qm', message);
  return git(root, 'rev-parse', 'HEAD');
}

const batchPush = {
  GITHUB_EVENT_NAME: 'push', GITHUB_REF: 'refs/heads/master', GITHUB_REF_PROTECTED: 'true',
  GITHUB_RUN_ATTEMPT: '1', GUIDES_PUBLISH_MODE: 'git', GUIDES_TOC_SOURCE: 'git',
};

function queuedDocs(t) {
  const {root} = fixture();
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const zh = 'localized-docs/zh-CN/guides/pages/example/';
  const en = 'cloud-docs/guides/pages/example/';
  for (const file of [zh + '.baseline.json', zh + 'source.md', en + 'source.md']) write(root, file, 'v0\n');
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'published inputs');
  const devSha = git(root, 'rev-parse', 'HEAD');
  const change = (file, text) => commit(root, 'master', file, text + '\n', text);
  const toolingSha = change(zh + '.baseline.json', 'v1');
  return {cwd: root, zh, en, devSha, toolingSha, change, environment: {...batchPush, GITHUB_SHA: toolingSha}};
}

test('queued Guides edits get one bounded refresh with the same dev and no waiting for a single edit', async t => {
  const {selectBatch} = require('./master-tooling-sync-batch');
  const options = queuedDocs(t);
  const {devSha, toolingSha, change, zh} = options;
  let tip = toolingSha;
  const reads = [], waits = [];
  const readRefs = () => { reads.push(tip); return {master: tip, dev: devSha}; };
  const pause = ms => { waits.push(ms); tip = change(zh + '.baseline.json', 'v3'); };
  assert.equal(await selectBatch({...options, readRefs, pause}), toolingSha);
  const second = tip = change(zh + 'source.md', 'v2');
  assert.equal(await selectBatch({...options, readRefs, pause}), tip);
  assert.deepEqual(waits, [10000]);
  assert.deepEqual(reads, [toolingSha, second, tip]);
  assert.equal(await selectBatch({...options, toolingSha: second, environment: {...batchPush, GITHUB_SHA: second},
    readRefs, pause() { tip = change('scripts/tool.js', 'ineligible'); }}), second);
});

test('queued Guides edits reject unsafe ranges, manual changes and a moved dev tip', async t => {
  const {selectBatch} = require('./master-tooling-sync-batch');
  const options = queuedDocs(t);
  const {devSha, toolingSha, change, en, zh, environment} = options;
  const unexpected = () => assert.fail('unexpected queue read or wait');
  for (const overrides of [
    {GITHUB_EVENT_NAME: 'schedule'}, {GITHUB_EVENT_NAME: 'workflow_dispatch'}, {GUIDES_PUBLISH_MODE: 'shadow'},
    {GUIDES_PUBLISH_MODE: 'fetch'}, {GITHUB_REF_PROTECTED: 'false'}, {GITHUB_RUN_ATTEMPT: '2'},
    {GUIDES_TOC_SOURCE: 'feishu'}, {GITHUB_REF: 'refs/heads/other'},
  ]) {
    assert.equal(await selectBatch({...options, environment: {...environment, ...overrides},
      readRefs: unexpected, pause: unexpected}), toolingSha);
  }
  // An optional read can fail before any candidate is pushed. The original
  // selection still goes through the mandatory pre-push and pre-merge checks.
  assert.equal(await selectBatch({...options, readRefs: () => null, pause: unexpected}), toolingSha);
  const next = change(zh + 'source.md', 'next');
  let read = 0;
  assert.equal(await selectBatch({...options, readRefs: () => read++ ? null : {master: next, dev: devSha},
    pause() {}}), toolingSha);
  const check = (master, dev = devSha) => selectBatch({...options, readRefs: () => ({master, dev}), pause: unexpected});
  await assert.rejects(check(next, toolingSha), /dev/i);
  await assert.rejects(check(devSha), /master/i);
  await assert.rejects(selectBatch({...options, readRefs: () => ({master: next, dev: devSha}),
    pause() { throw new Error('stop'); }}), /stop/);
  let count = 0;
  await assert.rejects(selectBatch({...options, readRefs: () => ({master: next, dev: ++count === 1 ? devSha : toolingSha}),
    pause() {}}), /dev/i);
  assert.equal(await check(change(en + 'source.md', 'mixed languages')), toolingSha);
  assert.equal(await check(change(en + 'source.md', 'v0')), toolingSha);
  assert.equal(await selectBatch({...options, toolingSha: git(options.cwd, 'rev-parse', 'HEAD'),
    readRefs: unexpected, pause: unexpected}), git(options.cwd, 'rev-parse', 'HEAD'));
});

test('queued Guides edits require existing regular sources and inspect intermediate commits', async t => {
  const {selectBatch} = require('./master-tooling-sync-batch');
  for (const file of ['scripts/tool.js', 'toc/en/guides/intro.yaml', '.github/workflows/sync-master-tooling-to-dev.yml',
    'localized-docs/zh-CN/guides/pages/new/source.md', 'content/zh-CN/guides/page.md']) {
    const options = queuedDocs(t);
    const {devSha, toolingSha, change} = options;
    const tip = change(file, 'unsupported');
    const readRefs = () => ({master: tip, dev: devSha});
    assert.equal(await selectBatch({...options, readRefs, pause: assert.fail}), toolingSha, file);
  }
  const options = queuedDocs(t);
  const {devSha, toolingSha, change, zh} = options;
  change('scripts/tool.js', 'temporarily changed');
  change('scripts/tool.js', 'base');
  const tip = change(zh + 'source.md', 'next');
  assert.equal(await selectBatch({...options, readRefs: () => ({master: tip, dev: devSha}), pause: assert.fail}), toolingSha);
});

test('queued Guides edits allow an English body merge but never a mode change or oversized batch', async t => {
  const {selectBatch} = require('./master-tooling-sync-batch');
  const options = queuedDocs(t);
  const {cwd, en, change} = options;
  const file = en + 'source.md';
  const devSha = options.toolingSha;
  const toolingSha = change(file, 'en first');
  git(cwd, 'switch', '-qc', 'review');
  commit(cwd, 'review', file, 'en second\n', 'reviewed');
  git(cwd, 'switch', '-q', 'master');
  git(cwd, 'merge', '-q', '--no-ff', 'review', '-m', 'merge English guide');
  const merged = git(cwd, 'rev-parse', 'HEAD');
  const select = (master, pause = assert.fail) => selectBatch({
    ...options, environment: {...batchPush, GITHUB_SHA: toolingSha},
    devSha, toolingSha, readRefs: () => ({master, dev: devSha}), pause,
  });
  assert.equal(await select(merged, () => {}), merged);
  for (let i = 0; i < 14; i++) change(file, 'edit ' + i);
  assert.equal(await select(git(cwd, 'rev-parse', 'HEAD')), toolingSha);
  git(cwd, 'switch', '-qc', 'mode', toolingSha);
  git(cwd, 'update-index', '--chmod=+x', '--', file);
  git(cwd, 'commit', '-qm', 'mode change');
  assert.equal(await select(git(cwd, 'rev-parse', 'HEAD')), toolingSha);
});

test('queued Guides edits can include a topic refreshed from the already published master', async t => {
  const {selectBatch} = require('./master-tooling-sync-batch');
  const {cwd, devSha: oldBase, zh} = queuedDocs(t);
  git(cwd, 'switch', '-qc', 'landing', oldBase);
  const devSha = commit(cwd, 'landing', 'scripts/tool.js', 'already published\n', 'published tooling');
  const toolingSha = commit(cwd, 'landing', zh + '.baseline.json', 'initial\n', 'initial docs edit');
  git(cwd, 'switch', '-qc', 'topic', oldBase);
  commit(cwd, 'topic', zh + 'source.md', 'translated text\n', 'topic edit');
  git(cwd, 'merge', '-q', '--no-ff', devSha, '-m', 'merge master into topic');
  git(cwd, 'switch', '-q', 'landing');
  git(cwd, 'merge', '-q', '--no-ff', 'topic', '-m', 'merge reviewed translation');
  const tip = git(cwd, 'rev-parse', 'HEAD');
  const selected = await selectBatch({
    cwd, devSha, toolingSha, environment: {...batchPush, GITHUB_SHA: toolingSha},
    readRefs: () => ({master: tip, dev: devSha}), pause() {},
  });
  assert.equal(selected, tip);
});

test('queued Guides edits recompose from the same dev with the final master as second parent', t => {
  const {cwd, devSha, toolingSha, change, zh} = queuedDocs(t);
  const latest = change(zh + 'source.md', 'new body');
  const authoritative = 'config/reference-retirements.json';
  const config = 'deploy/contracts/master-tooling-sync.json';
  const fixtureContract = {...contract, masterAuthoritativePaths: [authoritative]};
  const prepare = (branch, from) => {
    git(cwd, 'switch', '-qc', branch, from);
    write(cwd, config, JSON.stringify(fixtureContract));
    git(cwd, 'add', config);
    git(cwd, 'commit', '-qm', 'narrow fixture ownership');
    return git(cwd, 'rev-parse', 'HEAD');
  };
  prepare('production', devSha);
  const baseline = commit(cwd, 'production', authoritative, 'dev only', 'older dev authority');
  const first = prepare('first', toolingSha);
  const final = prepare('final', latest);
  const compose = sha => {
    execFileSync('bash', ['-c', 'set -euo pipefail; source "$1"; compose_sync_candidate',
      'compose', path.join(__dirname, 'master-tooling-sync-compose.sh')], {
      cwd, stdio: 'pipe', env: {...process.env, DEV_SHA: baseline, TOOLING_SHA: sha, RUNNER_TEMP: cwd,
        SYNC_BRANCH_PREFIX: 'test/sync', GITHUB_RUN_ID: '17', GITHUB_RUN_ATTEMPT: '1',
        GITHUB_SERVER_URL: 'https://example.invalid', GITHUB_REPOSITORY: 'test/repo'},
    });
    assert.equal(git(cwd, 'show', '-s', '--format=%P', 'HEAD'), baseline + ' ' + sha);
    assert.equal(git(cwd, 'branch', '--show-current'), 'test/sync/' + sha.slice(0, 12) + '-17-1');
    assert.equal(git(cwd, 'show', 'HEAD:' + authoritative), git(cwd, 'show', sha + ':' + authoritative));
    return git(cwd, 'rev-parse', 'HEAD');
  };
  const initial = compose(first);
  const refreshed = compose(final);
  const diff = (a, b) => git(cwd, 'diff', '--raw', '-z', '--no-renames', '--no-abbrev', a, b);
  assert.equal(diff(initial, refreshed), diff(first, final));
  verifySyncCandidate({cwd, devSha: baseline, toolingSha: final, candidateSha: refreshed, contract: fixtureContract});
});

test('matches repository roots without matching sibling prefixes', () => {
  assert.equal(pathMatches('content/en/page.md', 'content'), true);
  assert.equal(pathMatches('content-other/page.md', 'content'), false);
  assert.equal(pathMatches('config/reference-retirements.json', 'config/reference-retirements.json'), true);
});

test('validates the exact candidate-derived ownership contract', () => {
  const validated = validateContract(contractInput());
  assert.deepEqual(validated.candidateDerivedPaths, [inventoryPath]);
  assert.deepEqual([...contract.candidateDerivedPaths].sort(), supportedCandidateDerivedPaths());

  // The terraform ja paths were dormant in the contract until the ja
  // activation flip (#2670/#2673) declared them; the supported universe still
  // contains them and the contract now declares every supported path, so the
  // dormant delta is empty. The structural check accepts them and the active
  // lockstep (assertPhasesMatchContract / check:sync-policy) now activates
  // them together with the lane config's publication locales.
  const dormantDelta = [...SUPPORTED_CANDIDATE_DERIVED_PATHS].filter(p => !contract.candidateDerivedPaths.includes(p)).sort();
  assert.deepEqual(dormantDelta, []);

  const missing = contractInput();
  delete missing.candidateDerivedPaths;
  assert.throws(() => validateContract(missing), /keys must be exactly.*candidateDerivedPaths/);
  assert.throws(() => validateContract({...contractInput(), unexpected: true}), /keys must be exactly/);
  assert.throws(() => validateContract(contractInput({candidateDerivedPaths: [inventoryPath, inventoryPath]})), /must not contain duplicates/);
  assert.throws(() => validateContract(contractInput({candidateDerivedPaths: ['../inventory.json']})), /unsafe repository path/);
  assert.throws(() => validateContract(contractInput({candidateDerivedPaths: ['deploy/contracts']})), /explicitly supported candidate-derived paths/);
  assert.throws(() => validateContract(contractInput({candidateDerivedPaths: ['content/generated.json']})), /explicitly supported candidate-derived paths/);
  assert.throws(() => validateContract(contractInput({candidateDerivedPaths: ['config/reference-retirements.json']})), /overlaps master-authoritative ownership/);
  assert.throws(
    () => validateContract(contractInput({candidateDerivedPaths: ['content/en/reference/api/restful/restful/restful.md']})),
    /overlaps master-authoritative ownership/,
  );
});

test('treats REST reference outputs as candidate-derived beneath dev-owned roots while preserved pages stay master-authoritative', () => {
  const restPage = 'content/en/reference/api/restful/restful/v2/control-plane/project-operations-v2/upgrade-project-v2.mdx';
  const preserved = 'content/en/reference/api/restful/restful/restful.md';
  assert.equal(isDevOwned(restPage, contract), true);
  assert.equal(isCandidateDerived(restPage, contract), true);
  assert.equal(isCandidateDerived('generated/ja-JP/manifests/rest-derivation.json', contract), true);
  assert.equal(isCandidateDerived(preserved, contract), false);
  assert.equal(isMasterAuthoritative(preserved, contract), true);
  assert.equal(isCandidateDerived('content/en/reference/api/python/python/page.md', contract), false);

  const {root} = fixture();
  const dev = commit(root, 'dev', restPage, 'published page\n', 'publish rest');
  const tooling = commit(root, 'master', 'packages/docs-tooling/src/reference/rest/meta/openapi/21.json', '{"plan":"BusinessCritical"}\n', 'change fragment');
  assert.throws(
    () => inspectSync({cwd: root, devSha: dev, toolingSha: commit(root, 'master', restPage, 'hand edit\n', 'edit output on master'), contract}),
    /modifies dev-owned paths: content\/en\/reference\/api\/restful\/restful\/v2/,
  );

  git(root, 'switch', '-q', 'dev');
  git(root, 'merge', '-q', '--no-ff', '--no-commit', tooling);
  write(root, restPage, 'regenerated page\n');
  write(root, 'generated/en/manifests/rest-derivation.json', '{"fragmentHashes":{"21.json":"new"}}\n');
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'merge tooling with regenerated REST outputs');
  const candidate = git(root, 'rev-parse', 'HEAD');
  const verified = verifySyncCandidate({cwd: root, devSha: dev, toolingSha: tooling, candidateSha: candidate, contract});
  assert.deepEqual(verified.changedDevOwned, []);
  assert.deepEqual(verified.changedToolingOwned, []);
  assert.deepEqual(verified.candidateVsDev, [
    restPage,
    'generated/en/manifests/rest-derivation.json',
    'packages/docs-tooling/src/reference/rest/meta/openapi/21.json',
  ]);

  git(root, 'switch', '-q', '-c', 'tampered-preserved', candidate);
  write(root, preserved, 'tampered landing\n');
  git(root, 'add', preserved);
  git(root, 'commit', '-qm', 'tamper preserved landing page');
  assert.throws(
    () => verifySyncCandidate({cwd: root, devSha: dev, toolingSha: tooling, candidateSha: git(root, 'rev-parse', 'HEAD'), contract}),
    /does not match master outside dev-owned paths: content\/en\/reference\/api\/restful\/restful\/restful\.md/,
  );

  git(root, 'switch', '-q', '-c', 'other-reference', candidate);
  write(root, 'content/en/reference/api/python/python/page.md', 'not candidate-derived\n');
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'touch another reference manual');
  assert.throws(
    () => verifySyncCandidate({cwd: root, devSha: dev, toolingSha: tooling, candidateSha: git(root, 'rev-parse', 'HEAD'), contract}),
    /changes dev-owned paths: content\/en\/reference\/api\/python\/python\/page\.md/,
  );
});

test('accepts a normal tooling merge while preserving dev content byte-for-byte', () => {
  const {root} = fixture();
  const dev = commit(root, 'dev', 'content/en/page.md', 'dev content\n', 'publish content');
  const tooling = commit(root, 'master', 'scripts/tool.js', 'new tooling\n', 'update tooling');
  git(root, 'switch', '-q', 'dev');
  git(root, 'merge', '-q', '--no-ff', '-m', 'merge tooling', tooling);
  const candidate = git(root, 'rev-parse', 'HEAD');
  const inspected = inspectSync({cwd: root, devSha: dev, toolingSha: tooling, contract});
  assert.equal(inspected.needsSync, true);
  assert.deepEqual(inspected.toolingChanges, ['scripts/tool.js']);
  const verified = verifySyncCandidate({cwd: root, devSha: dev, toolingSha: tooling, candidateSha: candidate, contract});
  assert.deepEqual(verified.changedDevOwned, []);
  assert.deepEqual(verified.changedToolingOwned, []);
  assert.equal(fs.readFileSync(path.join(root, 'content/en/page.md'), 'utf8'), 'dev content\n');
});

test('accepts only declared candidate-derived inventory while retaining both ownership boundaries', () => {
  const {root} = fixture();
  const dev = commit(root, 'dev', 'content/en/dev-only.md', 'dev content\n', 'publish content');
  const tooling = commit(root, 'master', 'scripts/tool.js', 'new tooling\n', 'update tooling');
  git(root, 'switch', '-q', 'dev');
  git(root, 'merge', '-q', '--no-ff', '--no-commit', tooling);

  assert.throws(() => checkFixtureInventory(root), /inventory is stale/);
  write(root, inventoryPath, fixtureInventoryBytes(root));
  checkFixtureInventory(root);
  git(root, 'add', inventoryPath);
  git(root, 'commit', '-qm', 'merge tooling with derived inventory');
  const candidate = git(root, 'rev-parse', 'HEAD');
  const verified = verifySyncCandidate({cwd: root, devSha: dev, toolingSha: tooling, candidateSha: candidate, contract: derivedContract});
  assert.deepEqual(verified.changedDevOwned, []);
  assert.deepEqual(verified.changedToolingOwned, []);

  git(root, 'switch', '-q', '-c', 'bad-tooling', candidate);
  write(root, 'scripts/tool.js', 'candidate tooling\n');
  git(root, 'add', 'scripts/tool.js');
  git(root, 'commit', '-qm', 'mutate tooling');
  assert.throws(
    () => verifySyncCandidate({cwd: root, devSha: dev, toolingSha: tooling, candidateSha: git(root, 'rev-parse', 'HEAD'), contract: derivedContract}),
    /does not match master outside dev-owned paths: scripts\/tool\.js/,
  );

  git(root, 'switch', '-q', '-c', 'bad-content', candidate);
  write(root, 'content/en/dev-only.md', 'candidate content\n');
  git(root, 'add', 'content/en/dev-only.md');
  git(root, 'commit', '-qm', 'mutate content');
  assert.throws(
    () => verifySyncCandidate({cwd: root, devSha: dev, toolingSha: tooling, candidateSha: git(root, 'rev-parse', 'HEAD'), contract: derivedContract}),
    /changes dev-owned paths: content\/en\/dev-only\.md/,
  );

  git(root, 'switch', '-q', '-c', 'forged-derived', candidate);
  write(root, inventoryPath, '{"schemaVersion":1,"paths":[]}\n');
  git(root, 'add', inventoryPath);
  git(root, 'commit', '-qm', 'forge derived inventory');
  verifySyncCandidate({cwd: root, devSha: dev, toolingSha: tooling, candidateSha: git(root, 'rev-parse', 'HEAD'), contract: derivedContract});
  assert.throws(() => checkFixtureInventory(root), /inventory is stale/);

  git(root, 'switch', '-q', '-c', 'deleted-derived', candidate);
  git(root, 'rm', '-q', inventoryPath);
  git(root, 'commit', '-qm', 'delete derived inventory');
  verifySyncCandidate({cwd: root, devSha: dev, toolingSha: tooling, candidateSha: git(root, 'rev-parse', 'HEAD'), contract: derivedContract});
  assert.throws(() => checkFixtureInventory(root), /inventory is stale/);
});

test('rejects master history that modifies dev-owned content', () => {
  const {root, base} = fixture();
  const tooling = commit(root, 'master', 'content/en/page.md', 'wrong owner\n', 'modify content from master');
  assert.throws(
    () => inspectSync({cwd: root, devSha: base, toolingSha: tooling, contract}),
    /modifies dev-owned paths: content\/en\/page\.md/,
  );
});

test('treats preserved landing pages as master-authoritative despite living under content/', () => {
  assert.equal(isDevOwned('content/en/reference/api/cpp/cpp/cpp.md', contract), false);
  assert.equal(isDevOwned('content/en/page.md', contract), true);

  const {root, base} = fixture();
  const tooling = commit(root, 'master', 'content/en/reference/api/cpp/cpp/cpp.md', 'new landing\n', 'update landing page');
  const inspected = inspectSync({cwd: root, devSha: base, toolingSha: tooling, contract});
  assert.deepEqual(inspected.forbiddenToolingChanges, []);
  assert.deepEqual(inspected.toolingChanges, ['content/en/reference/api/cpp/cpp/cpp.md']);
});

test('rejects merge resolutions that change dev-owned content or retain dev tooling', () => {
  const first = fixture();
  const dev = commit(first.root, 'dev', 'content/en/page.md', 'dev content\n', 'publish content');
  const tooling = commit(first.root, 'master', 'scripts/tool.js', 'master tooling\n', 'update tooling');
  git(first.root, 'switch', '-q', 'dev');
  git(first.root, 'merge', '-q', '--no-ff', '-m', 'merge tooling', tooling);
  write(first.root, 'content/en/page.md', 'mutated candidate\n');
  git(first.root, 'add', '.');
  git(first.root, 'commit', '-qm', 'bad content resolution');
  assert.throws(
    () => verifySyncCandidate({cwd: first.root, devSha: dev, toolingSha: tooling, candidateSha: git(first.root, 'rev-parse', 'HEAD'), contract}),
    /changes dev-owned paths/,
  );

  const second = fixture();
  const secondDev = commit(second.root, 'dev', 'scripts/tool.js', 'dev tooling\n', 'diverge tooling');
  const secondTooling = commit(second.root, 'master', 'config/reference-retirements.json', '{"schemaVersion":2}\n', 'update retirements');
  git(second.root, 'switch', '-q', 'dev');
  git(second.root, 'merge', '-q', '--no-ff', '-m', 'merge tooling', secondTooling);
  assert.throws(
    () => verifySyncCandidate({cwd: second.root, devSha: secondDev, toolingSha: secondTooling, candidateSha: git(second.root, 'rev-parse', 'HEAD'), contract}),
    /does not match master outside dev-owned paths: scripts\/tool\.js/,
  );
});

test('reads a master-to-dev name-only diff larger than the default spawn buffer', () => {
  const {root, base} = fixture();
  git(root, 'switch', '-q', 'dev');
  for (let index = 0; index < 11000; index += 1) {
    const relative = `content/en/pad/${'p'.repeat(80)}-${String(index).padStart(5, '0')}.md`;
    write(root, relative, 'pad\n');
  }
  git(root, 'add', 'content/en/pad');
  git(root, 'commit', '-qm', 'publish a large content tree');
  const candidate = git(root, 'rev-parse', 'HEAD');
  const listing = git(root, 'diff', '--name-only', '-z', '--no-renames', `${base}..${candidate}`);
  assert.ok(Buffer.byteLength(listing) > 1024 * 1024, 'fixture diff must exceed the default 1 MiB spawn buffer');
  const paths = changedPaths(root, base, candidate);
  assert.equal(paths.length, 11000);
  assert.equal(paths[0].startsWith('content/en/pad/'), true);
});

test('treats the retirement registry as master-authoritative and requires bootstrap on dev', () => {
  const {root, base} = fixture();
  assert.equal(bootstrapStatus({cwd: root, devSha: base, contract}).bootstrapped, true);
  git(root, 'switch', '-q', 'dev');
  const legacyContract = JSON.parse(JSON.stringify(contract));
  delete legacyContract.candidateDerivedPaths;
  write(root, 'deploy/contracts/master-tooling-sync.json', JSON.stringify(legacyContract));
  git(root, 'add', 'deploy/contracts/master-tooling-sync.json');
  git(root, 'commit', '-qm', 'retain the enabled pre-derived bootstrap contract');
  assert.equal(bootstrapStatus({cwd: root, devSha: git(root, 'rev-parse', 'HEAD'), contract}).bootstrapped, true);
  git(root, 'rm', '-q', 'deploy/contracts/master-tooling-sync.json');
  git(root, 'commit', '-qm', 'pre-bootstrap dev');
  assert.equal(bootstrapStatus({cwd: root, devSha: git(root, 'rev-parse', 'HEAD'), contract}).bootstrapped, false);
  const tooling = commit(root, 'master', 'config/reference-retirements.json', '{"schemaVersion":2}\n', 'update retirements');
  const inspected = inspectSync({cwd: root, devSha: base, toolingSha: tooling, contract});
  assert.deepEqual(inspected.toolingChanges, ['config/reference-retirements.json']);
});

test('legacy contracts normalize candidateDerivedPaths to the active universe', () => {
  const legacyInput = contractInput();
  delete legacyInput.candidateDerivedPaths;
  const keys = Object.keys(legacyInput);
  assert.equal(keys.includes('candidateDerivedPaths'), false);
  const validated = validateContract(legacyInput, {allowLegacyCandidateDerivedPaths: true});
  assert.deepEqual([...validated.candidateDerivedPaths].sort(), supportedCandidateDerivedPaths());
});
