#!/usr/bin/env node
'use strict';

// check:sync-policy — the master-side locale lockstep guard.
//
// Asserts that deploy/contracts/master-tooling-sync.json candidateDerivedPaths
// declares EXACTLY the derived paths the committed lane publication locales
// activate (see .claude/specs/2026-12-23-sync-locale-policy-lockstep-design.md).
// Directional drift output names the lane, the locale and which side lied:
//   DRIFT declared-not-generated <path> (<lane> <locale>)  — contract demands
//     paths the declared publication cannot regenerate (the 2026-12-22
//     sync failure).
//   DRIFT generated-not-declared <path> (<lane> <locale>)  — a flipped
//     publication locale without its contract entries.
//   DRIFT unknown-path <path>                              — a contract path
//     no lane group produces.
//
// Dependency-free (node builtins + local modules): runs in CI jobs without
// workspace dependencies installed.

const {spawnSync} = require('node:child_process');
const path = require('node:path');

const {
  GENERATED_LANE_IDS,
  LANE_PUBLICATION_PATH_GROUPS,
  activeDerivedPaths,
  lanePublicationLocales,
} = require('./sync-derived-paths');
const {loadContract} = require('./master-tooling-sync');

function locate(path_, {declared}) {
  for (const laneId of GENERATED_LANE_IDS) {
    const groups = LANE_PUBLICATION_PATH_GROUPS[laneId];
    for (const [locale, group] of Object.entries(groups)) {
      if (group.includes(path_)) {
        const activated = (declared[laneId] ?? []).includes(locale);
        return {lane: laneId, locale, activated};
      }
    }
  }
  return null;
}

/** Compare the contract against the publication-activated derivation.
 * `contractCandidatePathsOverride` / `publicationLocalesOverride` exist for
 * tests; production resolves both from the repository at `cwd`. */
function evaluateSyncPolicy({cwd = process.cwd(), contractCandidatePathsOverride, publicationLocalesOverride} = {}) {
  const contractPaths = contractCandidatePathsOverride
    ?? [...loadContract({cwd}).candidateDerivedPaths];
  const declared = publicationLocalesOverride;
  const active = activeDerivedPaths({cwd, publicationLocales: declared && {...declared}});
  const declaredResolved = declared ?? Object.fromEntries(GENERATED_LANE_IDS.map(laneId => [laneId, lanePublicationLocales({cwd, laneId})]));

  const activeSet = new Set(active);
  const contractSet = new Set(contractPaths);
  const drift = [];
  for (const relative of contractPaths) {
    if (activeSet.has(relative)) continue;
    const located = locate(relative, {declared: declaredResolved});
    if (!located) drift.push({kind: 'unknown-path', lane: null, locale: null, path: relative});
    else if (!located.activated) drift.push({kind: 'declared-not-generated', lane: located.lane, locale: located.locale, path: relative});
    else drift.push({kind: 'unknown-path', lane: located.lane, locale: located.locale, path: relative});
  }
  for (const relative of active) {
    if (contractSet.has(relative)) continue;
    const located = locate(relative, {declared: declaredResolved});
    drift.push(located
      ? {kind: 'generated-not-declared', lane: located.lane, locale: located.locale, path: relative}
      : {kind: 'unknown-path', lane: null, locale: null, path: relative});
  }
  return {
    ok: drift.length === 0,
    drift,
    declared: declaredResolved,
    active,
    contract: [...contractPaths].sort(),
  };
}

function parseArgs(argv) {
  const values = {check: false, cwd: process.cwd()};
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === '--check') values.check = true;
    else if (flag === '--cwd') values.cwd = argv[++index];
    else throw new Error(`Unknown argument: ${flag}`);
  }
  return values;
}

function main(argv) {
  const args = parseArgs(argv);
  const result = evaluateSyncPolicy({cwd: args.cwd});
  if (result.ok) {
    process.stdout.write(`sync policy ok: ${result.contract.length} declared paths == ${result.active.length} active derived paths\n`);
    return 0;
  }
  for (const entry of result.drift) {
    const where = [entry.lane, entry.locale].filter(Boolean).join(' ') || 'unknown';
    process.stdout.write(`DRIFT ${entry.kind} ${entry.path} (${where})\n`);
  }
  process.stdout.write(`sync policy drift: ${result.drift.length} path(s) disagree between the contract and the publication declarations\n`);
  return 1;
}

module.exports = {evaluateSyncPolicy, main, parseArgs};

if (require.main === module) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`sync policy check failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}
