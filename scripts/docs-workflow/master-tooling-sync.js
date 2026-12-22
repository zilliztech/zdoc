#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const COMMIT_SHA = /^[0-9a-f]{40}$/;
const DEFAULT_CONTRACT = 'deploy/contracts/master-tooling-sync.json';
const SUPPORTED_CANDIDATE_DERIVED_PATHS = Object.freeze([
  'content/en/reference/api/restful/restful',
  'content/en/reference/cli/cli',
  'content/en/reference/cloud-sdk',
  'content/en/reference/terraform',
  'content/zh-CN/reference/api/restful/restful',
  'content/zh-CN/reference/cli/cli',
  'content/zh-CN/reference/cloud-sdk',
  'content/zh-CN/reference/terraform',
  'deploy/contracts/localization-inputs.inventory.json',
  'generated/en/manifests/cli-derivation.json',
  'generated/en/manifests/cloud-sdk-derivation.json',
  'generated/en/manifests/reference.json',
  'generated/en/manifests/rest-derivation.json',
  'generated/en/manifests/terraform-derivation.json',
  'generated/en/sidebars/cli.sidebar.js',
  'generated/en/sidebars/cloud-sdk.sidebar.js',
  'generated/en/sidebars/restful.sidebar.js',
  'generated/en/sidebars/terraform.sidebar.js',
  'generated/ja-JP/manifests/cli-derivation.json',
  'generated/ja-JP/manifests/rest-derivation.json',
  // The terraform ja paths follow the lane's `translation.locales` gate
  // (regenerate-sync-candidate.js `TERRAFORM_JA_DERIVED_PATHS`): they are
  // supported — and declared in candidateDerivedPaths — exactly while the
  // gate is on. Declaring them while dormant made the 2026-12-22 sync
  // candidate require ja outputs nobody generated. The ja activation flip
  // re-adds them here, in the contract, and flips the lane together.
  'generated/zh-CN/manifests/cli-derivation.json',
  'generated/zh-CN/manifests/cloud-sdk-derivation.json',
  'generated/zh-CN/manifests/reference-translations.json',
  'generated/zh-CN/manifests/rest-derivation.json',
  'generated/zh-CN/manifests/terraform-derivation.json',
  'generated/zh-CN/sidebars/cli.sidebar.js',
  'generated/zh-CN/sidebars/cloud-sdk.sidebar.js',
  'generated/zh-CN/sidebars/restful.sidebar.js',
  'generated/zh-CN/sidebars/terraform.sidebar.js',
  'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful',
  'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli',
]);
const CONTRACT_KEYS = Object.freeze([
  'schemaVersion',
  'enabled',
  'targetBranch',
  'syncBranchPrefix',
  'validationWorkflow',
  'devOwnedPaths',
  'masterAuthoritativePaths',
  'candidateDerivedPaths',
]);
const LEGACY_CONTRACT_KEYS = Object.freeze(CONTRACT_KEYS.filter(key => key !== 'candidateDerivedPaths'));

function normalizedPath(value) {
  return String(value).replace(/^\.\//, '').replace(/\/+$/, '');
}

function pathMatches(relativePath, root) {
  const relative = normalizedPath(relativePath);
  const normalizedRoot = normalizedPath(root);
  return relative === normalizedRoot || relative.startsWith(`${normalizedRoot}/`);
}

function exactKeys(value, expected, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label} must be an object`);
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) throw new Error(`${label} keys must be exactly: ${wanted.join(', ')}`);
}

function validatePathList(value, label) {
  if (!Array.isArray(value) || value.length === 0) throw new Error(`${label} must be a non-empty array`);
  const normalized = value.map(item => normalizedPath(item));
  if (normalized.some(item => !item || item.startsWith('/') || item.includes('..'))) {
    throw new Error(`${label} contains an unsafe repository path`);
  }
  if (new Set(normalized).size !== normalized.length) throw new Error(`${label} must not contain duplicates`);
  return Object.freeze(normalized);
}

function validateContract(input, {allowLegacyCandidateDerivedPaths = false} = {}) {
  const actualKeys = input && typeof input === 'object' && !Array.isArray(input) ? Object.keys(input).sort() : [];
  const legacyKeys = [...LEGACY_CONTRACT_KEYS].sort();
  const normalizedInput = allowLegacyCandidateDerivedPaths && JSON.stringify(actualKeys) === JSON.stringify(legacyKeys)
    ? {...input, candidateDerivedPaths: [...SUPPORTED_CANDIDATE_DERIVED_PATHS]}
    : input;
  exactKeys(normalizedInput, CONTRACT_KEYS, 'Master tooling sync contract');
  if (normalizedInput.schemaVersion !== 1) throw new Error('Master tooling sync contract schemaVersion must be 1');
  if (typeof normalizedInput.enabled !== 'boolean') throw new Error('Master tooling sync contract enabled must be boolean');
  for (const key of ['targetBranch', 'syncBranchPrefix', 'validationWorkflow']) {
    if (typeof normalizedInput[key] !== 'string' || normalizedInput[key] === '' || normalizedInput[key] !== normalizedInput[key].trim()) {
      throw new Error(`Master tooling sync contract ${key} must be a non-empty string`);
    }
  }
  for (const key of ['targetBranch', 'syncBranchPrefix']) {
    const value = normalizedInput[key];
    if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(value) || value.includes('..') || value.includes('//') || value.includes('@{') || value.endsWith('.lock')) {
      throw new Error(`Master tooling sync contract ${key} must be a safe Git ref component`);
    }
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.ya?ml$/.test(normalizedInput.validationWorkflow)) {
    throw new Error('Master tooling sync contract validationWorkflow must name one YAML workflow file');
  }
  const contract = Object.freeze({
    ...normalizedInput,
    devOwnedPaths: validatePathList(normalizedInput.devOwnedPaths, 'devOwnedPaths'),
    masterAuthoritativePaths: validatePathList(normalizedInput.masterAuthoritativePaths, 'masterAuthoritativePaths'),
    candidateDerivedPaths: validatePathList(normalizedInput.candidateDerivedPaths, 'candidateDerivedPaths'),
  });
  // Both master-authoritative and candidate-derived paths may sit beneath a
  // dev-owned root (preserved landing pages, REST reference outputs regenerated
  // on the sync candidate). Nested candidate-derived paths stay dev-owned for
  // isDevOwned(), so master history still may not touch them; only
  // verifySyncCandidate() exempts them. A candidate-derived directory may contain
  // master-authoritative files, which keep winning, but may never be or sit
  // below one.
  for (const derived of contract.candidateDerivedPaths) {
    if (contract.masterAuthoritativePaths.some(root => pathMatches(derived, root))) {
      throw new Error(`Candidate-derived path overlaps master-authoritative ownership: ${derived}`);
    }
    if (!SUPPORTED_CANDIDATE_DERIVED_PATHS.includes(derived)) {
      throw new Error(`candidateDerivedPaths must contain only explicitly supported candidate-derived paths: ${SUPPORTED_CANDIDATE_DERIVED_PATHS.join(', ')}`);
    }
  }
  return contract;
}

function loadContract({cwd = process.cwd(), contractPath = DEFAULT_CONTRACT} = {}) {
  return validateContract(JSON.parse(fs.readFileSync(path.resolve(cwd, contractPath), 'utf8')));
}

// `git diff --name-only -z` between master tooling and a composed dev candidate
// lists every published content path. That listing crossed Node's default 1 MiB
// spawnSync buffer after the 2026-12-20 python shared-docs publish. Keep the
// same 32 MiB ceiling used by the other workflow git helpers.
const GIT_MAX_BUFFER = 32 * 1024 * 1024;

function runGit(cwd, args, {allowFailure = false} = {}) {
  const result = spawnSync('git', args, {cwd, encoding: 'utf8', maxBuffer: GIT_MAX_BUFFER});
  if (result.error) throw result.error;
  if (result.status !== 0 && !allowFailure) {
    throw new Error(result.stderr.trim() || result.stdout.trim() || `git ${args[0]} exited ${result.status}`);
  }
  return result;
}

function requireCommit(cwd, sha, label) {
  if (!COMMIT_SHA.test(sha || '')) throw new Error(`${label} must be an exact lowercase 40-character SHA`);
  runGit(cwd, ['cat-file', '-e', `${sha}^{commit}`]);
  return sha;
}

function isAncestor(cwd, ancestor, descendant) {
  const result = runGit(cwd, ['merge-base', '--is-ancestor', ancestor, descendant], {allowFailure: true});
  if (result.status !== 0 && result.status !== 1) throw new Error(result.stderr.trim() || 'Unable to compare commit ancestry');
  return result.status === 0;
}

function gitOutput(cwd, args) {
  return runGit(cwd, args).stdout.trim();
}

function changedPaths(cwd, left, right) {
  const output = runGit(cwd, ['diff', '--name-only', '-z', '--no-renames', `${left}..${right}`]).stdout;
  return Object.freeze(output.split('\0').filter(Boolean).sort());
}

function isDevOwned(relativePath, contract) {
  if (isMasterAuthoritative(relativePath, contract)) return false;
  return contract.devOwnedPaths.some(root => pathMatches(relativePath, root));
}

function isMasterAuthoritative(relativePath, contract) {
  return contract.masterAuthoritativePaths.some(root => pathMatches(relativePath, root));
}

function isCandidateDerived(relativePath, contract) {
  if (isMasterAuthoritative(relativePath, contract)) return false;
  return contract.candidateDerivedPaths.some(root => pathMatches(relativePath, root));
}

function inspectSync({cwd = process.cwd(), devSha, toolingSha, contract = loadContract({cwd})}) {
  requireCommit(cwd, devSha, 'devSha');
  requireCommit(cwd, toolingSha, 'toolingSha');
  const mergeBase = gitOutput(cwd, ['merge-base', devSha, toolingSha]);
  requireCommit(cwd, mergeBase, 'mergeBase');
  const toolingChanges = changedPaths(cwd, mergeBase, toolingSha);
  const forbiddenToolingChanges = toolingChanges.filter(relative => isDevOwned(relative, contract));
  if (forbiddenToolingChanges.length) {
    throw new Error(`Master tooling history modifies dev-owned paths: ${forbiddenToolingChanges.join(', ')}`);
  }
  return Object.freeze({
    mergeBase,
    toolingChanges,
    forbiddenToolingChanges,
    needsSync: contract.enabled && !isAncestor(cwd, toolingSha, devSha) && toolingChanges.length > 0,
  });
}

function verifySyncCandidate({cwd = process.cwd(), devSha, toolingSha, candidateSha, contract = loadContract({cwd})}) {
  const inspection = inspectSync({cwd, devSha, toolingSha, contract});
  requireCommit(cwd, candidateSha, 'candidateSha');
  if (!isAncestor(cwd, devSha, candidateSha)) throw new Error('Candidate does not contain the exact dev baseline');
  if (!isAncestor(cwd, toolingSha, candidateSha)) throw new Error('Candidate does not contain the exact master tooling SHA');

  const candidateVsDev = changedPaths(cwd, devSha, candidateSha);
  const changedDevOwned = candidateVsDev.filter(relative => isDevOwned(relative, contract) && !isCandidateDerived(relative, contract));
  if (changedDevOwned.length) throw new Error(`Candidate changes dev-owned paths: ${changedDevOwned.join(', ')}`);

  const candidateVsTooling = changedPaths(cwd, toolingSha, candidateSha);
  const changedToolingOwned = candidateVsTooling.filter(relative => (
    !isCandidateDerived(relative, contract) &&
    (!isDevOwned(relative, contract) || isMasterAuthoritative(relative, contract))
  ));
  if (changedToolingOwned.length) {
    throw new Error(`Candidate does not match master outside dev-owned paths: ${changedToolingOwned.join(', ')}`);
  }

  return Object.freeze({
    ...inspection,
    candidateVsDev,
    candidateVsTooling,
    changedDevOwned,
    changedToolingOwned,
  });
}

function contractAtCommit({cwd = process.cwd(), sha, contractPath = DEFAULT_CONTRACT}) {
  requireCommit(cwd, sha, 'devSha');
  const result = runGit(cwd, ['show', `${sha}:${contractPath}`], {allowFailure: true});
  if (result.status !== 0) return null;
  return validateContract(JSON.parse(result.stdout), {allowLegacyCandidateDerivedPaths: true});
}

function bootstrapStatus({cwd = process.cwd(), devSha, contract = loadContract({cwd}), contractPath = DEFAULT_CONTRACT}) {
  const devContract = contractAtCommit({cwd, sha: devSha, contractPath});
  return Object.freeze({
    bootstrapped: Boolean(devContract?.enabled),
    targetBranch: contract.targetBranch,
  });
}

function parseArgs(argv) {
  const [command, ...flags] = argv;
  if (!['bootstrap', 'inspect', 'verify'].includes(command)) throw new Error('Usage: master-tooling-sync.js <bootstrap|inspect|verify> [options]');
  const values = {};
  for (let index = 0; index < flags.length; index += 2) {
    const flag = flags[index];
    const value = flags[index + 1];
    if (!flag?.startsWith('--') || value === undefined) throw new Error('Every option must have a value');
    const key = flag.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    if (Object.hasOwn(values, key)) throw new Error(`Duplicate option: ${flag}`);
    values[key] = value;
  }
  const allowed = new Set(['devSha', 'toolingSha', 'candidateSha', 'contract', 'githubOutput']);
  for (const key of Object.keys(values)) if (!allowed.has(key)) throw new Error(`Unknown option: ${key}`);
  if (!values.devSha) throw new Error('--dev-sha is required');
  if (command !== 'bootstrap' && !values.toolingSha) throw new Error('--tooling-sha is required');
  if (command === 'verify' && !values.candidateSha) throw new Error('--candidate-sha is required');
  return {command, values};
}

function writeOutputs(file, values) {
  if (!file) return;
  const lines = Object.entries(values).map(([key, value]) => `${key}=${value}\n`).join('');
  fs.appendFileSync(file, lines);
}

if (require.main === module) {
  try {
    const {command, values} = parseArgs(process.argv.slice(2));
    const cwd = process.cwd();
    const contract = loadContract({cwd, contractPath: values.contract || DEFAULT_CONTRACT});
    let result;
    if (command === 'bootstrap') {
      result = bootstrapStatus({cwd, devSha: values.devSha, contract, contractPath: values.contract || DEFAULT_CONTRACT});
      writeOutputs(values.githubOutput, {
        bootstrapped: result.bootstrapped,
        target_branch: result.targetBranch,
        sync_branch_prefix: contract.syncBranchPrefix,
        validation_workflow: contract.validationWorkflow,
      });
    } else if (command === 'inspect') {
      result = inspectSync({cwd, devSha: values.devSha, toolingSha: values.toolingSha, contract});
      writeOutputs(values.githubOutput, {
        needs_sync: result.needsSync,
        merge_base: result.mergeBase,
        tooling_change_count: result.toolingChanges.length,
      });
    } else {
      result = verifySyncCandidate({
        cwd,
        devSha: values.devSha,
        toolingSha: values.toolingSha,
        candidateSha: values.candidateSha,
        contract,
      });
      writeOutputs(values.githubOutput, {
        candidate_change_count: result.candidateVsDev.length,
        preserved_dev_owned_count: result.candidateVsTooling.filter(relative => isDevOwned(relative, contract)).length,
      });
    }
    const printable = command === 'bootstrap'
      ? result
      : command === 'inspect'
        ? {mergeBase: result.mergeBase, toolingChangeCount: result.toolingChanges.length, needsSync: result.needsSync}
        : {
            mergeBase: result.mergeBase,
            toolingChangeCount: result.toolingChanges.length,
            candidateChangeCount: result.candidateVsDev.length,
            preservedDevOwnedCount: result.candidateVsTooling.filter(relative => isDevOwned(relative, contract)).length,
          };
    process.stdout.write(`${JSON.stringify(printable)}\n`);
  } catch (error) {
    console.error(`Master tooling sync validation failed: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = {
  DEFAULT_CONTRACT,
  SUPPORTED_CANDIDATE_DERIVED_PATHS,
  bootstrapStatus,
  changedPaths,
  inspectSync,
  isCandidateDerived,
  isDevOwned,
  isMasterAuthoritative,
  loadContract,
  pathMatches,
  validateContract,
  verifySyncCandidate,
};
