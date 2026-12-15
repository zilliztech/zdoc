#!/usr/bin/env node
'use strict'

const fs = require('node:fs')
const {spawnSync} = require('node:child_process')
const {loadTypeScript} = require('../lib/load-typescript')

const {runDerivedStateRefresh} = require('./translation-publication-reconciliation')

const SHA = /^[0-9a-f]{40}$/u
const {parseSelectedGroups, referenceSidebars} =
  loadTypeScript('../../packages/docs-tooling/src/manuals/derive/workflowUnits.ts')

const INVENTORY_PATH = 'deploy/contracts/localization-inputs.inventory.json'
const MANIFEST_PATHS = Object.freeze([
  'generated/en/manifests/reference.json',
  'generated/zh-CN/manifests/reference-translations.json',
])

// `reference-manifest --write` rewrites every English reference sidebar and
// every zh sidebar that is not generator-published (not just the repaired
// groups), so the allowlist must cover the full set. This exactly matches what
// the normal `reconcile_reference_state` job publishes, including its
// restful-specific retirement exclusion.
function sidebarPaths() {
  return Object.freeze(referenceSidebars().flatMap(name => [
    `generated/en/sidebars/${name}.sidebar.js`,
    `generated/zh-CN/sidebars/${name}.sidebar.js`,
  ]))
}

// Validates the requested scope and fails closed on unknown groups. The actual
// regenerated paths are the full derived set regardless of the subset named —
// that is the same behaviour as a partial fetch publish, whose reference
// reconciliation still refreshes every manifest and sidebar.
function validateGroups(value) {
  parseSelectedGroups(value ?? 'all')
  return value ?? 'all'
}

// The canonical fetch derived-state producers. `reference-manifest --write`
// must pin `--source-commit` to the target tip being reconciled (the same
// identity the publication coordinator publishes against) — the `HEAD`
// shorthand would instead resolve to the generation worktree's detached HEAD,
// which is the tooling SHA and mismatches the reference content provenance.
// `--authorize-checkpoint-deletions` matches the reference reconciliation the
// same repair mirrors: after an upstream restructure deletes or moves English
// sources whose Chinese translations still exist (2026-12-14 fetch run
// 49357906097), generation fails closed on the retirement gate unless the
// deletions are authorized from the checkpoint evidence between the previous
// manifest's source commit and the target tip — exactly what
// `resolveCheckpointDeletionEvidence` derives on the content branch, so the
// repair can authorize them without any fetch-run-specific context.
function repairCommands({latestDevSha}) {
  return Object.freeze([
    Object.freeze(['pnpm', ['generate:localization-input-inventory']]),
    Object.freeze(['pnpm', ['docs-tooling', 'reference-manifest', '--source', 'content/en/reference', '--target', 'content/zh-CN/reference', '--source-commit', latestDevSha, '--authorize-checkpoint-deletions', '--write']]),
  ])
}

function validationCommands() {
  return Object.freeze([
    Object.freeze(['pnpm', ['check:localization-input-inventory']]),
    Object.freeze(['pnpm', ['docs-tooling', 'validate-reference', '--site', 'zh-CN']]),
    Object.freeze(['pnpm', ['docs-tooling', 'validate-revision-inventory', '--site', 'en']]),
  ])
}

// `runDerivedStateRefresh` reads only `selection.toolingSha` and
// `selection.targetBranch`; the other selection fields are irrelevant to repair.
function minimalSelection({toolingSha, targetBranch}) {
  return Object.freeze({toolingSha, targetBranch})
}

function git(cwd, args, options = {}) {
  const result = spawnSync('git', args, {cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024})
  if (result.error) throw result.error
  if (!options.allowFailure && result.status !== 0) throw new Error(result.stderr.trim() || result.stdout.trim() || `git exited ${result.status}`)
  return result
}

function resolveTip(repositoryRoot, remote, branch) {
  git(repositoryRoot, ['fetch', '--no-tags', remote, `+refs/heads/${branch}:refs/remotes/${remote}/${branch}`])
  return git(repositoryRoot, ['rev-parse', `refs/remotes/${remote}/${branch}`]).stdout.trim()
}

async function repairFetchDev(input = {}) {
  const repositoryRoot = fs.realpathSync(input.repositoryRoot)
  const runnerTemp = fs.realpathSync(input.runnerTemp)
  const transactionContext = input.transactionContext || {}
  const dependencies = {...(transactionContext.dependencies || {})}
  const remote = transactionContext.remote || 'origin'

  validateGroups(input.groups)
  const tooling = dependencies.toolingSha
  const targetBranch = dependencies.targetBranch || 'dev'
  if (!tooling || !SHA.test(tooling)) throw new Error('repair-fetch-dev requires an exact tooling SHA')

  git(repositoryRoot, ['check-ref-format', '--branch', targetBranch])
  git(repositoryRoot, ['config', '--get', `remote.${remote}.url`])

  const latestDevSha = dependencies.latestDevSha || resolveTip(repositoryRoot, remote, targetBranch)

  // Refresh every dev-owned derived path that depends on the target tip and can
  // be regenerated without paid reference-content provenance. `validationCommands`
  // is injected so the full validation suite runs inside the strategy's `validate`
  // phase (or `validateNoChanges` when nothing changed) BEFORE the reconciled tip
  // is promoted to dev — the allowlist only proves "only allowed paths changed",
  // not "the generation is correct", so validation must precede the push.
  const derived = await runDerivedStateRefresh({
    selection: minimalSelection({toolingSha: tooling, targetBranch}),
    groups: [],
    commands: repairCommands,
    validationCommands: validationCommands(),
    repositoryRoot,
    runnerTemp,
    transactionContext: {...transactionContext, dependencies},
    worktreePrefix: 'fetch-repair-generation',
    extraAllowedPaths: [...MANIFEST_PATHS, ...sidebarPaths()],
    commitSubject: 'chore(i18n): reconcile Fetch Reference state',
    commitTrailers: ({latestDevSha: sha}) => [`sourceSha: ${sha}`],
  })

  if (dependencies.validate) return dependencies.validate({result: derived})
  return derived
}

function parseArguments(argv) {
  const [command, ...flags] = argv
  if (!['repair', '--help'].includes(command)) {
    throw new Error('Usage: repair-fetch-dev.js repair --repository-root <dir> --runner-temp <dir> [--groups <groups>] [--target-branch <branch>] [--remote <name>]')
  }
  const allowed = new Set(['--repository-root', '--runner-temp', '--groups', '--target-branch', '--remote'])
  const values = {}
  for (let index = 0; index < flags.length; index += 2) {
    const flag = flags[index]
    const value = flags[index + 1]
    if (!allowed.has(flag) || value === undefined || Object.hasOwn(values, flag)) throw new Error(`Invalid repair-fetch-dev argument: ${flag}`)
    values[flag] = value
  }
  if (!values['--repository-root'] || !values['--runner-temp']) {
    throw new Error('repair-fetch-dev requires --repository-root and --runner-temp')
  }
  return {values}
}

async function main(argv = process.argv.slice(2), environment = process.env, transactionDependencies = {}) {
  if (argv[0] === '--help') {
    process.stdout.write('Usage: repair-fetch-dev.js repair --repository-root <dir> --runner-temp <dir> [--groups <groups>] [--target-branch <branch>] [--remote <name>]\n')
    return null
  }
  const {values} = parseArguments(argv)
  const toolingSha = environment.TOOLING_SHA
  if (!toolingSha || !SHA.test(toolingSha)) throw new Error('TOOLING_SHA must be an exact lowercase 40-character SHA')
  const outcome = await repairFetchDev({
    repositoryRoot: values['--repository-root'],
    runnerTemp: values['--runner-temp'],
    groups: values['--groups'],
    transactionContext: {remote: values['--remote'] || 'origin', dependencies: {toolingSha, targetBranch: values['--target-branch'] || 'dev', ...transactionDependencies}},
  })
  process.stdout.write(`${JSON.stringify(outcome)}\n`)
  if (environment.GITHUB_OUTPUT) {
    fs.appendFileSync(environment.GITHUB_OUTPUT, `status=${outcome.status}\nfinal_target_sha=${outcome.resultSha || ''}\n`)
  }
  if (!['published', 'no_changes'].includes(outcome.status)) {
    const error = new Error(`${outcome.failure?.code || 'REPAIR_FETCH_DEV_FAILED'}: ${outcome.failure?.message || 'repair-fetch-dev failed'}`)
    error.outcome = outcome
    throw error
  }
  return outcome
}

if (require.main === module) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}

module.exports = {
  main,
  repairFetchDev,
  validateGroups,
  repairCommands,
  validationCommands,
  sidebarPaths,
  MANIFEST_PATHS,
  INVENTORY_PATH,
}
