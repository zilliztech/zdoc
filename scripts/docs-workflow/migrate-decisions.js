#!/usr/bin/env node
'use strict'

// Deterministic one-time decision-store migration CLI (US-06 / PR-6, D4).
//
// Dry-run by default: prints a JSON plan and writes nothing. `--write` writes only the
// canonical `decisions.jsonl` store; legacy files are read-only inputs and the migration
// refuses to target a legacy path. Re-running with unchanged inputs is a no-op; conflicting
// records for the same proposal revision fail closed.
//
// Examples:
//   node scripts/docs-workflow/migrate-decisions.js --shared-docs shared-docs/node
//   node scripts/docs-workflow/migrate-decisions.js --shared-docs shared-docs/node --write
//   node scripts/docs-workflow/migrate-decisions.js --lane rest \
//     --legacy packages/docs-tooling/src/reference/rest/meta/upstream/ledger.json \
//     --legacy packages/docs-tooling/src/reference/rest/meta/upstream/adjudications.json \
//     --store packages/docs-tooling/src/reference/rest/meta/upstream/decisions.jsonl
//   node scripts/docs-workflow/migrate-decisions.js --lane terraform \
//     --store packages/docs-tooling/src/reference/terraform/meta/upstream/decisions.jsonl \
//     --create-empty --write

const fs = require('node:fs')
const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { migrateDecisionStore, planDecisionMigration } = require(path.join(
  REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'decision-store',
))

function usage() {
  return [
    'Usage: node scripts/docs-workflow/migrate-decisions.js [--shared-docs <groupDir>]',
    '       [--lane <lane>] [--scope <scope>] [--group <group>] [--store <decisions.jsonl>]',
    '       [--legacy <path>]... [--legacy-format <shared-docs-ledger|shared-docs-adjudication|rest-ledger|rest-adjudications|cli-ledger>]',
    '       [--create-empty] [--write] [--quiet]',
  ].join('\n')
}

function parseArgs(argv) {
  const values = {legacy: []}
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index]
    if (flag === '--write') { values.write = true; continue }
    if (flag === '--create-empty') { values.createEmpty = true; continue }
    if (flag === '--quiet') { values.quiet = true; continue }
    if (flag === '--help' || flag === '-h') { values.help = true; continue }
    const next = argv[index + 1]
    if (next === undefined) throw new Error(`missing value for ${flag}\n${usage()}`)
    if (flag === '--legacy') { values.legacy.push(next); index += 1; continue }
    if (!['--shared-docs', '--lane', '--scope', '--group', '--store', '--legacy-format'].includes(flag)) {
      throw new Error(`unknown option ${flag}\n${usage()}`)
    }
    values[flag.slice(2)] = next
    index += 1
  }
  return values
}

function migrateCli(argv = process.argv.slice(2)) {
  const args = parseArgs(argv)
  if (args.help) {
    process.stdout.write(`${usage()}\n`)
    return undefined
  }
  let lane = args.lane
  let scope = args.scope
  let group = args.group
  let storePath = args.store
  const legacyFiles = args.legacy.map(file => path.resolve(file))
  if (args['shared-docs']) {
    const groupDir = path.resolve(args['shared-docs'])
    group = group ?? path.basename(groupDir)
    lane = lane ?? `shared-docs/${group}`
    scope = scope ?? group
    storePath = storePath ?? path.join(groupDir, 'decisions.jsonl')
    for (const name of ['ledger.json', 'cloud-proposals-adjudication.json', 'cloud-pages-adjudication.json']) {
      const file = path.join(groupDir, name)
      if (fs.existsSync(file) && !legacyFiles.includes(file)) legacyFiles.push(file)
    }
  }
  if (!lane) throw new Error(`--lane or --shared-docs is required\n${usage()}`)
  scope = scope ?? lane
  if (args.write && !storePath) throw new Error(`--write requires --store or --shared-docs\n${usage()}`)
  if (args['legacy-format'] && legacyFiles.length > 1) {
    throw new Error('--legacy-format applies to a single legacy file; pass one --legacy when specifying a format')
  }
  const displayLegacyPath = file => {
    const relative = path.relative(REPOSITORY_ROOT, file)
    return relative !== '' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative)
      ? relative.split(path.sep).join('/')
      : file
  }
  const specs = legacyFiles.map((file, index) => ({
    path: file,
    displayPath: displayLegacyPath(file),
    ...(args['legacy-format'] && index === 0 ? {format: args['legacy-format']} : {}),
    ...(group ? {group} : {}),
  }))
  const options = {
    lane,
    scope,
    ...(group ? {group} : {}),
    ...(storePath ? {storePath: path.resolve(storePath)} : {}),
    legacyFiles: specs,
    createEmpty: args.createEmpty === true,
    write: args.write === true,
  }
  const result = args.write ? migrateDecisionStore(options) : planDecisionMigration(options)
  const summary = {
    lane: result.lane,
    scope: result.scope,
    store: result.store,
    legacy: result.legacy,
    existingRecords: result.existingRecords,
    legacyRecords: result.legacyRecords,
    deduped: result.deduped,
    total: result.total,
    changed: result.changed,
    written: result.written === true,
    dryRun: args.write !== true,
  }
  if (!args.quiet) process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
  return result
}

if (require.main === module) {
  try {
    migrateCli()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}

module.exports = { migrateCli, parseArgs, usage }
