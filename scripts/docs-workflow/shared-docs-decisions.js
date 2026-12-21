#!/usr/bin/env node
'use strict'

// Shared decision query/record CLI for L1/L2 scripts (US-06 / PR-6).
//
// `query` dual-reads canonical `decisions.jsonl` plus the group's read-only legacy
// ledger/adjudication files. `record` appends one final decision to the canonical store
// only; legacy files are never written.

const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const {
  decisionsForPage,
  readSharedDocsDecisions,
  recordSharedDocsDecision,
} = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'shared-docs-decisions'))

function usage() {
  return [
    'Usage: node scripts/docs-workflow/shared-docs-decisions.js query --shared-docs <groupDir> [--latest] [--kind <kind>] [--page <page>] [--outcome <outcome>]',
    '       node scripts/docs-workflow/shared-docs-decisions.js record --shared-docs <groupDir> --kind <kind> --page <page> --outcome <outcome> [--target-file <file>] [--file <contentFile>] [--channel <channel>] [--metadata-json <json>] [--actor-type human|agent|policy|system] [--actor-id <id>] [--reason <text>] [--input-hash <sha256>] [--proposal-id <id>] [--candidate-id <id>] [--decided-at <iso>]',
  ].join('\n')
}

function parse(args) {
  const values = {}
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === '--latest') { values.latest = true; continue }
    if (arg === '--help' || arg === '-h') { values.help = true; continue }
    if (!arg.startsWith('--')) throw new Error(`unexpected argument ${arg}\n${usage()}`)
    const next = args[index + 1]
    if (next === undefined) throw new Error(`missing value for ${arg}\n${usage()}`)
    values[arg.slice(2)] = next
    index += 1
  }
  return values
}

function main(argv = process.argv.slice(2)) {
  const [command, ...rest] = argv
  if (!command || command === '--help' || command === '-h') {
    process.stdout.write(`${usage()}\n`)
    return undefined
  }
  const args = parse(rest)
  if (args.help) {
    process.stdout.write(`${usage()}\n`)
    return undefined
  }
  const groupDir = args['shared-docs']
  if (!groupDir) throw new Error(`--shared-docs is required\n${usage()}`)
  const group = args.group ?? path.basename(path.resolve(groupDir))
  if (command === 'query') {
    const filters = {
      groupDir,
      group,
      latest: args.latest === true,
      ...(args.kind ? {kind: args.kind} : {}),
      ...(args.outcome ? {outcome: args.outcome} : {}),
      ...(args.stage ? {stage: args.stage} : {}),
    }
    const result = args.page ? decisionsForPage({...filters, page: args.page}) : readSharedDocsDecisions(filters)
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
    return result
  }
  if (command === 'record') {
    if (!args.kind || !args.page || !args.outcome) throw new Error(`record requires --kind, --page and --outcome\n${usage()}`)
    let metadata
    if (args['metadata-json'] !== undefined) {
      try { metadata = JSON.parse(args['metadata-json']) } catch (error) { throw new Error(`--metadata-json is not valid JSON: ${error.message}`) }
    }
    const result = recordSharedDocsDecision({
      groupDir,
      group,
      kind: args.kind,
      page: args.page,
      outcome: args.outcome,
      ...(args['target-file'] !== undefined ? {targetFile: args['target-file']} : {}),
      ...(args.file !== undefined ? {file: args.file} : {}),
      ...(args.channel !== undefined ? {channel: args.channel} : {}),
      ...(metadata !== undefined ? {metadata} : {}),
      ...(args['actor-type'] || args['actor-id']
        ? {actor: {type: args['actor-type'] ?? 'human', id: args['actor-id'] ?? 'shared-docs-reviewer'}}
        : {}),
      ...(args.reason !== undefined ? {reason: args.reason} : {}),
      ...(args['input-hash'] !== undefined ? {inputHash: args['input-hash']} : {}),
      ...(args['proposal-id'] !== undefined ? {proposalId: args['proposal-id']} : {}),
      ...(args['candidate-id'] !== undefined ? {candidateId: args['candidate-id']} : {}),
      ...(args['decided-at'] !== undefined ? {decidedAt: args['decided-at']} : {}),
    })
    const summary = {path: result.path, appended: result.appended, duplicate: result.duplicate, written: result.written, record: result.record}
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
    return result
  }
  throw new Error(`unknown command ${command}\n${usage()}`)
}

if (require.main === module) {
  try {
    main()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}

module.exports = { main, parse, usage }
