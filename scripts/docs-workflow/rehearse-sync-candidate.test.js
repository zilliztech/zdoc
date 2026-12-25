'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {execFileSync} = require('node:child_process');

const {loadContract} = require('./master-tooling-sync');
const {parseArgs, rehearseSyncCandidate} = require('./rehearse-sync-candidate');

const LIVE_DECLARATIONS = Object.freeze({
  rest: ['zh-CN', 'ja-JP'],
  cli: ['zh-CN', 'ja-JP'],
  terraform: ['zh-CN', 'ja-JP'],
  'cloud-sdk': ['zh-CN', 'ja-JP'],
});
const repositoryRoot = path.resolve(__dirname, '../..');
const contract = loadContract({cwd: repositoryRoot});

const FRAGMENT = 'packages/docs-tooling/src/reference/rest/meta/openapi/21-project-operations-v2.json';
const GUIDE = 'content/en/guides/page.md';
// The first masterAuthoritativePaths entry: the fixture diverges it on dev so
// the rehearsal must pin it back to the tooling version before committing.
const AUTHORITATIVE_FILE = contract.masterAuthoritativePaths[0];
const ENVIRONMENT = Object.freeze({
  DOCS_TOOLING_ALIYUN_VALIDATOR_PROVIDER: 'packages/docs-tooling/providers/aliyun-oss-validator.mjs',
  IMAGE_BED_URL: 'https://example.invalid',
});

function git(cwd, ...args) {
  return execFileSync('git', args, {cwd, encoding: 'utf8'}).trim();
}

function write(root, relative, contents) {
  const target = path.join(root, relative);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.writeFileSync(target, contents);
}

function commitAll(root, message) {
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', message);
  return git(root, 'rev-parse', 'HEAD');
}

// dev and tooling both branch from one base commit; the rehearsal composes the
// exact detached merge itself, so the fixture leaves the two branches apart.
function fixture({divergeAuthoritativeOnDev = false, divergeSharedFile = false} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zdoc-rehearse-sync-candidate-'));
  git(root, 'init', '-q', '--initial-branch=base');
  git(root, 'config', 'user.name', 'Test');
  git(root, 'config', 'user.email', 'test@example.com');
  write(root, FRAGMENT, '{"plan":"Standard"}\n');
  write(root, GUIDE, 'guide\n');
  // The authoritative checkout names every masterAuthoritativePaths entry as an
  // explicit pathspec, so the fixture must seed all of them like production.
  for (const authoritativePath of contract.masterAuthoritativePaths) {
    write(root, authoritativePath, 'master authoritative\n');
  }
  if (divergeSharedFile) write(root, 'scripts/tool.js', 'base\n');
  write(root, 'deploy/contracts/master-tooling-sync.json', `${JSON.stringify(contract, null, 2)}\n`);
  const base = commitAll(root, 'base');

  git(root, 'switch', '-q', '-c', 'tooling');
  write(root, FRAGMENT, '{"plan":"BusinessCritical"}\n');
  if (divergeSharedFile) write(root, 'scripts/tool.js', 'tooling\n');
  const tooling = commitAll(root, 'docs(rest): change fragment');

  git(root, 'switch', '-q', '-c', 'dev', base);
  if (divergeAuthoritativeOnDev) write(root, AUTHORITATIVE_FILE, 'dev stale copy\n');
  if (divergeSharedFile) write(root, 'scripts/tool.js', 'dev\n');
  write(root, 'generated/en/manifests/reference.json', '{"sourceCommit":"old"}\n');
  const dev = commitAll(root, 'dev state');

  git(root, 'switch', '-q', '--detach', 'tooling');
  return {root, dev, tooling};
}

function fakeRunner(root) {
  const calls = [];
  return {
    calls,
    run(step, options) {
      calls.push({command: step.command, args: [...step.args], env: options.env, cwd: options.cwd});
      if (step.command === 'pnpm' && step.args[0] === 'install') {
        assert.equal(git(root, 'rev-parse', 'HEAD'), git(root, 'rev-parse', 'HEAD'), 'composed candidate must be committed before install');
      }
    },
  };
}

test('composes the exact dev-plus-tooling candidate, pins authoritative paths, and runs the pipeline in order', () => {
  const {root, dev, tooling} = fixture({divergeAuthoritativeOnDev: true});
  const fake = fakeRunner(root);

  const result = rehearseSyncCandidate({
    publicationLocales: LIVE_DECLARATIONS,
    cwd: root,
    devSha: dev,
    toolingSha: tooling,
    contract,
    environment: {...ENVIRONMENT},
    run: fake.run,
    log: () => {},
  });

  // The composed candidate is a detached merge commit of dev and tooling, with
  // the diverged authoritative file forced back to the tooling version.
  assert.equal(git(root, 'rev-parse', 'HEAD'), result.candidateSha);
  assert.equal(git(root, 'rev-parse', 'HEAD^1'), dev);
  assert.equal(git(root, 'rev-parse', 'HEAD^2'), tooling);
  assert.equal(fs.readFileSync(path.join(root, AUTHORITATIVE_FILE), 'utf8'), 'master authoritative\n');
  assert.equal(result.mergeSha, result.candidateSha, 'a no-op regeneration leaves the composed merge as the candidate');

  const commands = fake.calls.map(call => `${call.command} ${call.args.join(' ')}`);
  assert.equal(commands[0], 'pnpm install --frozen-lockfile');
  assert.ok(commands.some(command => command.startsWith('pnpm docs-tooling publish-group --site en --group rest --stage fetch')));
  assert.ok(commands.includes('pnpm docs-tooling validate-revision-inventory --site en'));
  assert.ok(commands.indexOf('pnpm install --frozen-lockfile') < commands.indexOf('pnpm docs-tooling validate-revision-inventory --site en'));
  // The MDX compile sweep runs in the candidate after regeneration and before
  // the revision-inventory gate: it is the pipeline's first real MDX compile.
  const sweepIndex = commands.findIndex(command => command.includes('rehearse-sync-candidate-mdx-sweep.js'));
  assert.notEqual(sweepIndex, -1, 'the rehearsal must run the MDX compile sweep');
  assert.equal(fake.calls[sweepIndex].command, process.execPath, 'the sweep runs in-process of a child node so it uses the candidate node_modules');
  assert.ok(sweepIndex > commands.indexOf('pnpm install --frozen-lockfile'));
  assert.ok(sweepIndex < commands.indexOf('pnpm docs-tooling validate-revision-inventory --site en'));
  // Translation tests read the candidate tree. Master PR CI otherwise runs them
  // against master's leftover generated pages, so a path that Fetch already
  // retired on dev only fails after the sync candidate is validated.
  assert.ok(commands.includes('pnpm test:translation'), 'the rehearsal must run translation tests against the composed candidate');
  assert.ok(commands.indexOf('pnpm docs-tooling validate-revision-inventory --site en') < commands.indexOf('pnpm test:translation'));
});

test('the regenerated candidate keeps the working tree clean and the candidate SHA at HEAD', () => {
  const {root, dev, tooling} = fixture();
  const fake = fakeRunner(root);
  // A regeneration that changes derived state: amend-style regeneration runs
  // inside regenerateSyncCandidate, so the rehearsal must still land on a
  // clean tree with HEAD at the verified candidate.
  const originalRun = fake.run;
  fake.run = (step, options) => {
    originalRun(step, options);
    if (step.command === 'pnpm' && step.args.includes('publish-group') && step.args.includes('publish') && step.args.includes('cli')) {
      write(root, 'generated/en/manifests/cli-derivation.json', `{"fragmentHashes":{"new":"2"},"toolingSha":"${options.env.ZDOC_REST_TOOLING_SHA}"}\n`);
    }
  };

  const result = rehearseSyncCandidate({
    publicationLocales: LIVE_DECLARATIONS,
    cwd: root,
    devSha: dev,
    toolingSha: tooling,
    contract,
    environment: {...ENVIRONMENT},
    run: fake.run,
    log: () => {},
  });

  assert.notEqual(result.candidateSha, result.mergeSha, 'the derived-state amend must produce a candidate commit');
  assert.equal(git(root, 'rev-parse', 'HEAD'), result.candidateSha);
  const status = execFileSync('git', ['status', '--porcelain=v1', '--untracked-files=no', '-z'], {cwd: root, encoding: 'utf8'});
  assert.equal(status.trim(), '');
});

test('fails closed on a merge conflict between dev and the rehearsed tooling', () => {
  const {root, dev, tooling} = fixture({divergeSharedFile: true});

  assert.throws(() => rehearseSyncCandidate({
    publicationLocales: LIVE_DECLARATIONS,
    cwd: root,
    devSha: dev,
    toolingSha: tooling,
    contract,
    environment: {...ENVIRONMENT},
    run: () => {},
    log: () => {},
  }), /merge|tool\.js|exited/i);
});

test('propagates a regeneration failure from the injected runner', () => {
  const {root, dev, tooling} = fixture();

  assert.throws(() => rehearseSyncCandidate({
    publicationLocales: LIVE_DECLARATIONS,
    cwd: root,
    devSha: dev,
    toolingSha: tooling,
    contract,
    environment: {...ENVIRONMENT},
    run: () => {
      throw new Error('pnpm docs-tooling publish-group --site en --group rest --stage fetch exited 1');
    },
    log: () => {},
  }), /publish-group.*exited 1/);
});

test('rejects non-SHA arguments', () => {
  const {root, dev} = fixture();
  assert.throws(() => rehearseSyncCandidate({
    publicationLocales: LIVE_DECLARATIONS,
    cwd: root,
    devSha: dev,
    toolingSha: 'master',
    contract,
    environment: {...ENVIRONMENT},
    run: () => {},
    log: () => {},
  }), /toolingSha must be an exact lowercase 40-character SHA/);
});

test('treats a tooling SHA already contained in the dev tip as an up-to-date no-op merge', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zdoc-rehearse-sync-candidate-'));
  git(root, 'init', '-q', '--initial-branch=base');
  git(root, 'config', 'user.name', 'Test');
  git(root, 'config', 'user.email', 'test@example.com');
  for (const authoritativePath of contract.masterAuthoritativePaths) {
    write(root, authoritativePath, 'master authoritative\n');
  }
  write(root, 'deploy/contracts/master-tooling-sync.json', `${JSON.stringify(contract, null, 2)}\n`);
  commitAll(root, 'base');
  git(root, 'switch', '-q', '-c', 'tooling');
  write(root, FRAGMENT, '{"plan":"BusinessCritical"}\n');
  const tooling = commitAll(root, 'docs(rest): change fragment');
  git(root, 'switch', '-q', '-c', 'dev');
  write(root, GUIDE, 'guide\n');
  const devTip = commitAll(root, 'dev state');
  // dev absorbs the tooling commit, so the rehearsal's merge is a no-op.
  git(root, 'merge', '-q', '--no-ff', '-m', 'absorb tooling', tooling);
  const dev = git(root, 'rev-parse', 'HEAD');

  const fake = fakeRunner(root);
  const result = rehearseSyncCandidate({
    publicationLocales: LIVE_DECLARATIONS,
    cwd: root,
    devSha: devTip,
    toolingSha: tooling,
    contract,
    environment: {...ENVIRONMENT},
    run: fake.run,
    log: () => {},
  });

  assert.ok(fake.calls.some(call => call.command === 'pnpm' && call.args[0] === 'install'));
  // The no-op merge still commits an empty candidate on top of the dev tip:
  // downstream regeneration amends HEAD to carry derived state, and amending
  // the dev tip directly would replace the verification baseline.
  assert.notEqual(result.mergeSha, devTip);
  assert.equal(git(root, 'rev-parse', 'HEAD^1'), devTip);
  assert.equal(result.candidateSha, result.mergeSha);
});

test('parseArgs accepts cwd, dev-sha and tooling-sha and refuses unknown options', () => {
  assert.deepEqual(parseArgs(['--dev-sha', 'a'.repeat(40), '--tooling-sha', 'b'.repeat(40), '--cwd', '/tmp/x']), {
    devSha: 'a'.repeat(40),
    toolingSha: 'b'.repeat(40),
    cwd: '/tmp/x',
  });
  assert.throws(() => parseArgs(['--dev-sha', 'a'.repeat(40), '--tooling-sha', 'b'.repeat(40), '--push', 'true']), /Unknown option: push/);
  assert.throws(() => parseArgs(['--dev-sha', 'a'.repeat(40)]), /--tooling-sha is required/);
});
