#!/usr/bin/env node
'use strict'

// Approved marker-only upstream Draft PR delivery CLI (US-06 / PR-6, D2).
//
// Dry-run/plan is the default. `--execute` requires `--repo <upstream checkout>` and a
// delivery token env (UPSTREAM_MARKER_PAT by convention). The helper refuses any decision
// that is not a human-approved `propose_upstream_marker`, validates the marker-only diff
// whitelist, uses the shared rearm helper, opens only a Draft PR with the configured label,
// persists PR URL/head/status, and never merges or auto-merges.

const fs = require('node:fs')
const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const {
  commitMarkerDeliveryPlan,
  deliverMarkerPullRequest,
  markerKey,
  markerStatePath,
  planMarkerDelivery,
} = require(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'marker-delivery'))
const {
  readSharedDocsDecisions,
} = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'shared-docs-decisions'))

function usage() {
  return [
    'Usage: node scripts/docs-workflow/shared-docs-deliver-marker-pr.js --shared-docs <groupDir> --decision-id <id>',
    '       [--source-repository owner/repo] [--repo <upstream-checkout>] [--base-ref master]',
    '       [--label cloud-marker] [--branch-prefix cloud-marker/] [--state <path>]',
    '       [--execute --token-env UPSTREAM_MARKER_PAT] [--report-out <path>]',
  ].join('\n')
}

function parseArgs(argv) {
  const values = {}
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index]
    if (flag === '--execute') { values.execute = true; continue }
    if (flag === '--help' || flag === '-h') { values.help = true; continue }
    const next = argv[index + 1]
    if (next === undefined) throw new Error(`missing value for ${flag}\n${usage()}`)
    const known = new Set([
      '--shared-docs', '--decision-id', '--source-repository', '--repo', '--base-ref',
      '--label', '--branch-prefix', '--state', '--token-env', '--report-out',
    ])
    if (!known.has(flag)) throw new Error(`unknown option ${flag}\n${usage()}`)
    values[flag.slice(2)] = next
    index += 1
  }
  return values
}

function readApprovedDecision({groupDir, decisionId}) {
  const group = path.basename(path.resolve(groupDir))
  const view = readSharedDocsDecisions({groupDir, group})
  const record = view.records.find(entry => entry.id === decisionId)
  if (!record) throw new Error(`decision ${JSON.stringify(decisionId)} was not found in ${groupDir} decisions/store or legacy files`)
  return record
}

function readStateEntry(statePath, key) {
  if (!fs.existsSync(statePath)) return undefined
  const text = fs.readFileSync(statePath, 'utf8')
  if (!text.trim()) return undefined
  const parsed = JSON.parse(text)
  return Array.isArray(parsed.entries) ? parsed.entries.find(entry => entry.key === key) : undefined
}

function deliverMarkerCli(argv = process.argv.slice(2), env = process.env) {
  const args = parseArgs(argv)
  if (args.help) {
    process.stdout.write(`${usage()}\n`)
    return undefined
  }
  const groupDir = path.resolve(args['shared-docs'] ?? '')
  if (!args['shared-docs'] || !args['decision-id']) throw new Error(usage())
  if (!fs.existsSync(path.join(groupDir, 'manual.yaml'))) throw new Error(`${groupDir} is not a shared-docs group`)
  const record = readApprovedDecision({groupDir, decisionId: args['decision-id']})
  const statePath = args.state ? path.resolve(args.state) : markerStatePath(groupDir)
  const details = record.details ?? {}
  const request = details.upstream_marker_request ?? details.marker_request ?? details.request ?? details
  const key = markerKey({
    repository: request.repository,
    file: request.file,
    proposed_block_id: request.proposed_block_id,
  })
  const previousEntry = readStateEntry(statePath, key)
  const upstreamFile = args.repo && request.file
    ? path.join(path.resolve(args.repo), request.file)
    : undefined
  const upstreamFileText = upstreamFile && fs.existsSync(upstreamFile)
    ? fs.readFileSync(upstreamFile, 'utf8')
    : undefined
  const plan = planMarkerDelivery({
    decision: record,
    sourceRepository: args['source-repository'] ?? request.repository,
    group: path.basename(groupDir),
    baseRef: args['base-ref'] ?? 'master',
    label: args.label ?? 'cloud-marker',
    branchPrefix: args['branch-prefix'] ?? 'cloud-marker/',
    upstreamFileText,
    previousEntry,
  })
  let result = plan
  if (args.execute && plan.status === 'approved') {
    if (!args.repo) throw new Error('--execute requires --repo pointing at the source.repository checkout')
    const tokenEnv = args['token-env'] ?? 'UPSTREAM_MARKER_PAT'
    const token = env[tokenEnv]
    if (!token) throw new Error(`delivery token env ${tokenEnv} is not set`)
    result = deliverMarkerPullRequest({
      plan,
      upstreamRepoDir: path.resolve(args.repo),
      token,
      statePath,
    })
  } else if (args.execute && plan.entry && ['rejected', 'merged', 'open-existing', 'already-present'].includes(plan.status)) {
    commitMarkerDeliveryPlan({plan, statePath})
  }
  const report = {
    schema_version: 1,
    kind: 'shared-docs-marker-delivery',
    group: path.basename(groupDir),
    decision_id: record.id,
    approved: plan.approved === true,
    status: result.status,
    ...(result.reason ? {reason: result.reason} : {}),
    ...(plan.branch ? {branch: plan.branch} : {}),
    ...(plan.repository ? {repository: plan.repository} : {}),
    ...(plan.file ? {file: plan.file} : {}),
    ...(plan.draft ? {draft: true, no_auto_merge: true} : {}),
    ...(plan.prArgs ? {pr_args: plan.prArgs} : {}),
    ...(result.prUrl ? {pr_url: result.prUrl} : {}),
    ...(result.headSha ? {head_sha: result.headSha} : {}),
    ...(result.entry?.pr_url && !result.prUrl ? {pr_url: result.entry.pr_url} : {}),
  }
  if (args['report-out']) {
    const out = path.resolve(args['report-out'])
    fs.mkdirSync(path.dirname(out), {recursive: true})
    fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`)
  }
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  return result
}

if (require.main === module) {
  try {
    deliverMarkerCli()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}

module.exports = { deliverMarkerCli, parseArgs, usage }
