#!/usr/bin/env node
'use strict';

// Semantic re-validation for a dispatched translation handoff whose target
// branch moved between dispatch and run (see
// .claude/specs/2026-12-23-handoff-rebaseline-design.md).
//
// The prepare job pins `targetBaselineSha` at dispatch time; any commit landing
// on the target branch before the task starts fails the strict head check. This
// classifier decides whether that movement could affect the handoff's units:
// only changes inside a unit's TARGET subtree (what the translation writes)
// are drift; everything else — tooling, other groups' content, and the English
// source (already pinned by the fetched source commits) — rebaselines the
// handoff to the moved head instead of stranding the batch.
//
// Dependency-free: runs in workflow jobs with or without workspace deps.

const fs = require('node:fs');
const {spawnSync} = require('node:child_process');

const COMMIT_SHA = /^[a-f0-9]{40}$/u;

// group → the content directory under the publication layout. `node` publishes
// under `nodejs` (registry outputDir reference/api/nodejs/nodejs); every other
// group publishes under its own id.
const CONTENT_DIR_BY_GROUP = Object.freeze({
  node: 'nodejs',
  cpp: 'cpp',
  python: 'python',
  java: 'java',
  go: 'go',
  rust: 'rust',
});

function contentDir(group) {
  return CONTENT_DIR_BY_GROUP[group] ?? group;
}

/** The target subtree roots a unit writes. English source is NOT here: the
 * translation reads English from the source commits fetched by SHA. */
function unitTargetRoots(unit) {
  const dir = contentDir(unit.group);
  if (unit.target === 'ja-JP') {
    if (unit.group === 'guides') return ['i18n/ja-JP/docusaurus-plugin-content-docs/current'];
    return [`i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/${dir}`];
  }
  return [`content/zh-CN/reference/api/${dir}`];
}

function unitKey(unit) {
  return `${unit.target}/${unit.group}`;
}

function isUnder(relativePath, root) {
  return relativePath === root || relativePath.startsWith(`${root}/`);
}

/** Split changed paths into rebaseline-safe movement and per-unit drift. */
function classifyMovement({handoff, changedPaths}) {
  if (!Array.isArray(changedPaths)) throw new Error('changedPaths must be an array of repository-relative paths');
  const drifted = [];
  const driftedUnits = new Map();
  for (const relative of changedPaths) {
    if (typeof relative !== 'string' || relative.length === 0) throw new Error('changedPaths must contain non-empty repository-relative paths');
    const units = handoff.units
      .filter(unit => unitTargetRoots(unit).some(root => isUnder(relative, root)))
      .map(unitKey);
    if (units.length > 0) {
      drifted.push({path: relative, units});
      for (const unit of units) driftedUnits.set(unit, relative);
    }
  }
  return {rebaseline: drifted.length === 0, drifted, driftedUnits: Object.fromEntries(driftedUnits)};
}

/** Re-stamp the handoff-level and every unit-level targetBaselineSha to the
 * moved head. Fails when the units disagreed with the handoff baseline (that
 * would mean the dispatch itself was inconsistent). */
function rebaselineHandoff(handoff, newSha) {
  if (!COMMIT_SHA.test(newSha)) throw new Error(`rebaseline target must be a lowercase 40-character commit SHA: ${JSON.stringify(newSha)}`);
  const mismatched = (handoff.units ?? []).filter(unit => unit.targetBaselineSha !== handoff.targetBaselineSha);
  if (mismatched.length > 0) {
    throw new Error(`unit target baselines must be identical to the handoff baseline before rebaselining: ${mismatched.map(unitKey).join(', ')}`);
  }
  return {
    ...handoff,
    targetBaselineSha: newSha,
    units: handoff.units.map(unit => ({...unit, targetBaselineSha: newSha})),
  };
}

/** Changed paths between the dispatched baseline and the moved head. */
function changedPathsBetween({repository, expectedSha, currentSha}) {
  const result = spawnSync('git', ['-C', repository, 'diff', '--name-only', `${expectedSha}..${currentSha}`], {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`git diff ${expectedSha}..${currentSha} failed: ${result.stderr.trim()}`);
  return result.stdout.split('\n').filter(Boolean);
}

function evaluate({handoff, expectedSha, currentSha, repository = process.cwd(), changedPaths} = {}) {
  const paths = changedPaths ?? changedPathsBetween({repository, expectedSha, currentSha});
  const verdict = classifyMovement({handoff, changedPaths: paths});
  if (verdict.rebaseline) {
    return {action: 'rebaseline', rebasedHandoff: rebaselineHandoff(handoff, currentSha), drift: verdict.drifted};
  }
  return {action: 'fail', drift: verdict.drifted};
}

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index];
    const value = argv[index + 1];
    if (!flag?.startsWith('--') || value === undefined) throw new Error('every option must have a value');
    values[flag.slice(2)] = value;
  }
  for (const key of ['handoff-json-file', 'expected-sha', 'current-sha', 'repository']) {
    if (!values[key]) throw new Error(`--${key} is required`);
  }
  return values;
}

function main(argv) {
  const args = parseArgs(argv);
  const handoff = JSON.parse(fs.readFileSync(args['handoff-json-file'], 'utf8'));
  const verdict = evaluate({handoff, expectedSha: args['expected-sha'], currentSha: args['current-sha'], repository: args.repository});
  process.stdout.write(`${JSON.stringify(verdict)}\n`);
  return 0;
}

module.exports = {
  CONTENT_DIR_BY_GROUP,
  classifyMovement,
  rebaselineHandoff,
  unitTargetRoots,
  changedPathsBetween,
  evaluate,
  parseArgs,
  main,
};

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`translation handoff revalidation failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}
