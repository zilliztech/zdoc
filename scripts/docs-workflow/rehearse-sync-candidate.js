#!/usr/bin/env node
'use strict';

const {spawnSync} = require('node:child_process');
const path = require('node:path');

const {loadContract, verifySyncCandidate} = require('./master-tooling-sync');
const {regenerateSyncCandidate, worktreeChanges} = require('./regenerate-sync-candidate');

const COMMIT_SHA = /^[0-9a-f]{40}$/;

// The master-to-dev sync composes dev's exact tip with master's tooling,
// regenerates every candidate-derived group through the publication lanes, and
// verifies the composed candidate before it opens its PR. This rehearsal runs
// the same compose → regenerate → verify sequence plus an MDX compile sweep
// over the regenerated content (the sweep module's header explains the
// 2026-12-19 #2460 failure class it closes) and the Translation suite against
// the composed tree (the 2026-12-20 #2486 sync failed because PR CI ran those
// tests on master's leftover generated Python pages) in a read-only local
// checkout — nothing is pushed — so site validation's sync-candidate rehearsal
// job can surface a cross-boundary break (a tooling change the dev tip cannot
// absorb, or dev-owned drift master's harness cannot route) on the pull
// request instead of in the production sync. Attribution is the caller's
// business: rerun this script with origin/master's tip in a separate worktree
// and compare, exactly like the workflow's attribution step does.

// The rehearsal checks out the full `dev` tip, whose tracked-path listings
// already exceed Node's default 1 MiB spawnSync buffer. Keep the same 32 MiB
// ceiling as the other workflow git helpers.
const GIT_MAX_BUFFER = 32 * 1024 * 1024;

function runGit(cwd, args, {allowFailure = false} = {}) {
  const result = spawnSync('git', args, {cwd, encoding: 'utf8', maxBuffer: GIT_MAX_BUFFER});
  if (result.error) throw result.error;
  if (result.status !== 0 && !allowFailure) {
    throw new Error(result.stderr.trim() || result.stdout.trim() || `git ${args[0]} exited ${result.status}`);
  }
  return result;
}

function gitOutput(cwd, args) {
  return runGit(cwd, args).stdout.trim();
}

function requireSha(value, label) {
  if (!COMMIT_SHA.test(value || '')) throw new Error(`${label} must be an exact lowercase 40-character SHA`);
  return value;
}

function defaultRun({command, args}, {cwd, env}) {
  const result = spawnSync(command, args, {cwd, env, stdio: 'inherit'});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} exited ${result.status ?? `signal ${result.signal}`}`);
}

// Detached throughout: the rehearsal never pushes, so it commits on detached
// HEADs instead of creating branch refs that could collide across the
// attribution rerun's worktree. The contract is read from the composed tree
// after the merge — exactly like the sync workflow's compose step, which
// resolves the authoritative pathspecs against the merge result — so a
// contract entry that only exists on the tooling side is honoured, and a
// not-yet-synced dev contract copy cannot skew the composition.
function composeCandidate(cwd, {devSha, toolingSha, log}) {
  runGit(cwd, ['checkout', '--detach', '--quiet', devSha]);
  // Fresh CI checkouts carry no committer identity; set the same repo-local
  // bot identity the sync workflow's compose step uses. No-op locally, where
  // an identity already exists.
  runGit(cwd, ['config', 'user.name', 'github-actions[bot]']);
  runGit(cwd, ['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com']);
  runGit(cwd, ['merge', '--no-ff', '--no-commit', toolingSha]);
  const contract = loadContract({cwd});
  const authoritativePaths = contract.masterAuthoritativePaths ?? [];
  if (authoritativePaths.length) {
    runGit(cwd, ['checkout', toolingSha, '--', ...authoritativePaths]);
  }
  // A tooling SHA already contained in dev (a merged PR's stale head) merges
  // as a no-op with nothing staged. Commit --allow-empty anyway: downstream
  // regeneration amends HEAD to carry derived state, and amending the dev tip
  // directly would replace the baseline the verification anchors on.
  const upToDate = runGit(cwd, ['diff', '--cached', '--quiet'], {allowFailure: true}).status === 0;
  runGit(cwd, ['commit', '-q', '--allow-empty',
    '-m', `chore(dev): rehearse master tooling sync ${toolingSha.slice(0, 12)}`,
    '-m', `Tooling-SHA: ${toolingSha}`,
    '-m', `Dev-Baseline-SHA: ${devSha}`]);
  if (upToDate) {
    log('[sync-candidate-rehearsal] tooling SHA is already contained in the dev tip; rehearsing on an empty candidate commit');
  }
  const mergeSha = gitOutput(cwd, ['rev-parse', 'HEAD']);
  log(`[sync-candidate-rehearsal] composed candidate ${mergeSha.slice(0, 12)}`);
  return {mergeSha, contract};
}

function requireNoTrackedChanges(cwd, moment) {
  const output = spawnSync('git', ['status', '--porcelain=v1', '--untracked-files=no', '-z'], {cwd, encoding: 'utf8', maxBuffer: GIT_MAX_BUFFER});
  if (output.error) throw output.error;
  if (output.stdout.trim()) throw new Error(`Working tree has uncommitted tracked changes ${moment}`);
}

function rehearseSyncCandidate({
  cwd = process.cwd(),
  devSha,
  toolingSha,
  contract,
  environment = process.env,
  run = defaultRun,
  log = () => {},
  publicationLocales,
}) {
  requireSha(devSha, 'devSha');
  requireSha(toolingSha, 'toolingSha');
  const changes = worktreeChanges(cwd);
  if (changes.length) throw new Error(`Rehearsal checkout must start clean: ${changes.join(', ')}`);

  composeCandidate(cwd, {devSha, toolingSha, log});
  const composedContract = contract ?? loadContract({cwd});
  run({command: 'pnpm', args: ['install', '--frozen-lockfile']}, {cwd, env: environment});

  const regenerated = regenerateSyncCandidate({cwd, devSha, toolingSha, contract: composedContract, environment, run, log, publicationLocales});
  verifySyncCandidate({cwd, devSha, toolingSha, candidateSha: regenerated.candidateSha, contract: composedContract});
  // Compile the regenerated Markdown while the verified candidate is checked
  // out: the sync's site validation would otherwise be the pipeline's first
  // real MDX compile. Scoped to the candidate-derived content groups; runs in
  // the candidate so @mdx-js/mdx resolves from the candidate's own apps/docs.
  run({command: process.execPath, args: [path.join(__dirname, 'rehearse-sync-candidate-mdx-sweep.js')]}, {cwd, env: environment});
  run({command: 'pnpm', args: ['docs-tooling', 'validate-revision-inventory', '--site', 'en']}, {cwd, env: environment});
  // PR tooling checks run on master's tree. The post-merge sync validates the
  // composed candidate, whose generated pages can already have moved. Run the
  // Translation suite here so that class of break fails the pull request.
  run({command: 'pnpm', args: ['test:translation']}, {cwd, env: environment});

  const headSha = gitOutput(cwd, ['rev-parse', 'HEAD']);
  if (headSha !== regenerated.candidateSha) throw new Error('HEAD moved away from the verified candidate');
  requireNoTrackedChanges(cwd, 'after the rehearsal');
  return Object.freeze({...regenerated, mergeSha: regenerated.mergeSha});
}

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (!flag?.startsWith('--') || value === undefined) throw new Error('Every option must have a value');
    const key = flag.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    if (Object.hasOwn(values, key)) throw new Error(`Duplicate option: ${flag}`);
    values[key] = value;
  }
  const allowed = new Set(['cwd', 'devSha', 'toolingSha', 'contract']);
  for (const key of Object.keys(values)) if (!allowed.has(key)) throw new Error(`Unknown option: ${key}`);
  if (!values.devSha) throw new Error('--dev-sha is required');
  if (!values.toolingSha) throw new Error('--tooling-sha is required');
  return values;
}

if (require.main === module) {
  try {
    const values = parseArgs(process.argv.slice(2));
    const result = rehearseSyncCandidate({
      cwd: values.cwd || process.cwd(),
      devSha: values.devSha,
      toolingSha: values.toolingSha,
      contract: values.contract ? loadContract({cwd: values.cwd || process.cwd(), contractPath: values.contract}) : undefined,
      log: message => process.stdout.write(`${message}\n`),
    });
    process.stdout.write(`${JSON.stringify({
      mergeSha: result.mergeSha,
      candidateSha: result.candidateSha,
      restChangeCount: result.restChanges.length,
      referenceChanged: result.referenceChanged,
      reconcileChangeCount: result.reconcileChanges.length,
    })}\n`);
  } catch (error) {
    console.error(`Sync candidate rehearsal failed: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = {composeCandidate, parseArgs, rehearseSyncCandidate};
