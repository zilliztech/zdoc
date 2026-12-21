#!/usr/bin/env node
'use strict'

// Approved marker-only upstream Draft PR delivery CLI (US-06 / PR-6, D2 + H.9).
//
// Dry-run/plan is the default. `--execute` requires `--repo <upstream checkout>` and a
// delivery token env (UPSTREAM_MARKER_PAT by convention). The helper refuses any decision
// that is not a human-approved `propose_upstream_marker`, validates the marker-only diff
// whitelist (across batched markers too), uses the shared rearm helper, opens only a Draft
// PR with the configured label, persists PR URL/head/batch state, and never merges or
// auto-merges.
//
// Modes:
//   plan/execute one decision ...... --decision-id <id>
//   plan/execute every approved .... --all-approved   (pending approved markers of the group
//                                                      are batched per upstream repository)
//   refresh open upstream PRs ...... --refresh-open-state (read-only `gh pr view`; transitions
//                                                      open -> merged / closed-unmerged)
//   notify closed-unmerged ......... --notify-rejected   (idempotent, deduplicated issue per
//                                                      rejected marker; uses GH_TOKEN)

const fs = require('node:fs')
const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const {
  commitMarkerDeliveryPlan,
  deliverMarkerBatchPullRequest,
  loadMarkerState,
  markerKey,
  markerStatePath,
  mergeMarkerState,
  notifyRejectedMarkers,
  planMarkerDelivery,
  planMarkerDeliveryBatch,
  refreshOpenMarkerEntries,
} = require(path.join(REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'upstream', 'marker-delivery'))
const {
  readSharedDocsDecisions,
} = require(path.join(REPOSITORY_ROOT, 'scripts', 'lib', 'shared-docs-decisions'))

const FLAG_WITH_VALUE = new Set([
  '--shared-docs', '--decision-id', '--source-repository', '--repo', '--base-ref',
  '--label', '--branch-prefix', '--state', '--state-restore', '--token-env', '--report-out',
])
const FLAG_BOOLEAN = new Set(['--execute', '--all-approved', '--refresh-open-state', '--notify-rejected'])

function usage() {
  return [
    'Usage: node scripts/docs-workflow/shared-docs-deliver-marker-pr.js --shared-docs <groupDir>',
    '       (--decision-id <id> | --all-approved) [--source-repository owner/repo]',
    '       [--repo <upstream-checkout>] [--base-ref master] [--label cloud-marker]',
    '       [--branch-prefix cloud-marker/] [--state <path>] [--state-restore <path>]',
    '       [--refresh-open-state] [--execute --token-env UPSTREAM_MARKER_PAT]',
    '       [--notify-rejected] [--report-out <path>]',
  ].join('\n')
}

function parseArgs(argv) {
  const values = {}
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index]
    if (FLAG_BOOLEAN.has(flag)) { values[flag.slice(2)] = true; continue }
    if (flag === '--help' || flag === '-h') { values.help = true; continue }
    const next = argv[index + 1]
    if (next === undefined) throw new Error(`missing value for ${flag}\n${usage()}`)
    if (!FLAG_WITH_VALUE.has(flag)) throw new Error(`unknown option ${flag}\n${usage()}`)
    values[flag.slice(2)] = next
    index += 1
  }
  if (values['decision-id'] && values['all-approved']) {
    throw new Error(`--decision-id and --all-approved are mutually exclusive\n${usage()}`)
  }
  return values
}

function readApprovedDecisions({groupDir, decisionId}) {
  const group = path.basename(path.resolve(groupDir))
  const view = readSharedDocsDecisions({groupDir, group})
  if (decisionId) {
    const record = view.records.find(entry => entry.id === decisionId)
    if (!record) throw new Error(`decision ${JSON.stringify(decisionId)} was not found in ${groupDir} decisions/store or legacy files`)
    return [record]
  }
  // H.9 batch mode: only `propose_upstream_marker` records are considered; the planner
  // re-checks every record's human-approval gate itself (fail-closed) and reports anything
  // not approved as blocked instead of silently dropping it.
  return view.records
    .filter(record => (record.details?.kind ?? record.stage) === 'propose_upstream_marker')
}

function readStateEntries(statePath) {
  if (!fs.existsSync(statePath)) return []
  const text = fs.readFileSync(statePath, 'utf8')
  if (!text.trim()) return []
  return loadMarkerState(statePath).state.entries
}

function readStateEntry(statePath, key) {
  return readStateEntries(statePath).find(entry => entry.key === key)
}

function readUpstreamFileTexts(requests, repoDir) {
  const texts = {}
  for (const file of [...new Set(requests.map(request => request.file))].sort()) {
    const filePath = path.join(path.resolve(repoDir), file)
    texts[file] = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : undefined
  }
  return texts
}

function requestsOfRecords(records) {
  const requests = []
  for (const record of records) {
    const details = record.details ?? {}
    const request = details.upstream_marker_request ?? details.marker_request ?? details.request ?? details
    if (request && typeof request.file === 'string') requests.push(request)
  }
  return requests
}

/** GitHub adapter backed by the `gh` CLI (argv arrays only; no shell interpolation). */
function ghIssueAdapter({repository, spawn}) {
  const runner = spawn ?? require('node:child_process').spawnSync
  const run = args => {
    const result = runner('gh', args, {encoding: 'utf8'})
    if (result?.error || result?.status !== 0) {
      throw new Error(`gh ${args.join(' ')} failed: ${String(result?.stderr || result?.error?.message || '').trim().slice(0, 500)}`)
    }
    return String(result.stdout || '')
  }
  return {
    findOpenIssueByTitle(title) {
      const output = run(['issue', 'list', '--repo', repository, '--state', 'open', '--search', `${title} in:title`, '--json', 'number,title,url', '--limit', '10'])
      let issues
      try { issues = JSON.parse(output || '[]') } catch { issues = [] }
      return issues.find(issue => issue.title === title) ?? null
    },
    createIssue({title, body}) {
      const output = run(['issue', 'create', '--repo', repository, '--title', title, '--body', body])
      const url = output.split('\n').filter(line => /^https:\/\/github\.com\//.test(line.trim())).pop()
      if (!url) throw new Error('gh issue create returned no issue URL')
      return {url: url.trim()}
    },
  }
}

function reportFor({group, records, plan, results, statePath, notifications}) {
  const deliveries = (plan?.deliveries ?? []).map(delivery => ({
    repository: delivery.repository,
    batch: delivery.batch,
    ...(delivery.batch_id ? {batch_id: delivery.batch_id} : {}),
    branch: delivery.branch,
    draft: true,
    no_auto_merge: true,
    files: delivery.files.map(file => ({path: file.path, blocks: file.blocks.map(block => block.block_id)})),
    markers: delivery.markers.map(marker => ({key: marker.key, decision_id: marker.decision_id, block_id: marker.block_id})),
    ...(delivery.prArgs ? {pr_args: delivery.prArgs} : {}),
  }))
  return {
    schema_version: 1,
    kind: 'shared-docs-marker-delivery',
    group,
    approved: true,
    ...(records && records.length > 0 && decisionIdOfSingle(records) ? {decision_id: decisionIdOfSingle(records)} : {}),
    considered_decisions: records?.length ?? 0,
    blocked: plan?.blocked ?? [],
    handled: (plan?.handled ?? []).map(entry => ({
      key: entry.key,
      status: entry.status,
      decision_id: entry.decision_id,
      ...(entry.noAutoReopen ? {no_auto_reopen: true} : {}),
      ...(entry.pr_url ? {pr_url: entry.pr_url} : {}),
    })),
    deliveries,
    ...(results ? {results: results.map(result => ({
      status: result.status,
      branch: result.branch,
      batch: result.batch === true,
      ...(result.batchId ? {batch_id: result.batchId} : {}),
      ...(result.prUrl ? {pr_url: result.prUrl} : {}),
      ...(result.headSha ? {head_sha: result.headSha} : {}),
      ...(result.status === 'open-existing' ? {deduped: true} : {}),
    }))} : {}),
    ...(statePath ? {state_path: path.relative(REPOSITORY_ROOT, statePath) || statePath} : {}),
    ...(notifications !== undefined ? {notifications} : {}),
  }
}

function decisionIdOfSingle(records) {
  return records.length === 1 ? records[0].id : undefined
}

function deliverMarkerCli(argv = process.argv.slice(2), env = process.env) {
  const args = parseArgs(argv)
  if (args.help) {
    process.stdout.write(`${usage()}\n`)
    return undefined
  }
  if (!args['shared-docs'] || (!args['decision-id'] && !args['all-approved'] && !args['notify-rejected'])) {
    throw new Error(usage())
  }
  const groupDir = path.resolve(args['shared-docs'])
  if (!fs.existsSync(path.join(groupDir, 'manual.yaml'))) throw new Error(`${groupDir} is not a shared-docs group`)
  const statePath = args.state ? path.resolve(args.state) : markerStatePath(groupDir)
  const group = path.basename(groupDir)
  const spawn = require('node:child_process').spawnSync

  // Restore durable marker state from a previous run's retained artifact (H.9: dedupe,
  // closed-unmerged rejections and notification records survive across runs).
  if (args['state-restore']) {
    const restoredPath = path.resolve(args['state-restore'])
    if (!fs.existsSync(restoredPath)) throw new Error(`--state-restore file does not exist: ${restoredPath}`)
    mergeMarkerState({statePath, restoredPath})
  }

  if (args['notify-rejected']) {
    const token = env.GH_TOKEN
    if (!token) throw new Error('notify mode requires GH_TOKEN for the issue API')
    const notifications = notifyRejectedMarkers({
      statePath,
      github: ghIssueAdapter({repository: env.GITHUB_REPOSITORY ?? env.REPOSITORY, spawn}),
    })
    const report = {
      schema_version: 1,
      kind: 'shared-docs-marker-delivery',
      group,
      notify_rejected: true,
      notifications,
      state_path: path.relative(REPOSITORY_ROOT, statePath) || statePath,
    }
    writeReport(args['report-out'], report)
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
    return {notifications}
  }

  const records = readApprovedDecisions({groupDir, decisionId: args['decision-id']})
  const sourceRepository = args['source-repository']
    ?? requestsOfRecords(records)[0]?.repository
  if (!sourceRepository) throw new Error('no marker request repository found; pass --source-repository owner/repo')

  // Read-only upstream state refresh (H.9): transition open marker PRs to merged/rejected
  // before planning so dedupe and closed-unmerged notification work in one pass.
  if (args['refresh-open-state']) {
    refreshOpenMarkerEntries({statePath, spawn})
  }

  let plan
  let results
  if (args['all-approved']) {
    plan = planMarkerDeliveryBatch({
      decisions: records,
      sourceRepository,
      group,
      baseRef: args['base-ref'] ?? 'master',
      label: args.label ?? 'cloud-marker',
      branchPrefix: args['branch-prefix'] ?? 'cloud-marker/',
      upstreamFileTexts: args.repo
        ? readUpstreamFileTexts(requestsOfRecords(records), args.repo)
        : {},
      stateEntries: readStateEntries(statePath),
    })
    if (args.execute) {
      if (!args.repo) throw new Error('--execute requires --repo pointing at the source.repository checkout')
      const tokenEnv = args['token-env'] ?? 'UPSTREAM_MARKER_PAT'
      const token = env[tokenEnv]
      if (!token) throw new Error(`delivery token env ${tokenEnv} is not set`)
      results = []
      for (const delivery of plan.deliveries) {
        results.push(deliverMarkerBatchPullRequest({
          delivery,
          upstreamRepoDir: path.resolve(args.repo),
          token,
          statePath,
        }))
      }
      // Persist the dedupe/transition entries of this run (already-present etc.).
      for (const handled of plan.handled) {
        if (handled.entry) commitMarkerDeliveryPlan({plan: {status: handled.status, entry: handled.entry}, statePath})
      }
    }
  } else {
    const record = records[0]
    const details = record.details ?? {}
    const request = details.upstream_marker_request ?? details.marker_request ?? details.request ?? details
    const key = markerKey({
      repository: request.repository,
      file: request.file,
      proposed_block_id: request.proposed_block_id,
    })
    const upstreamFileText = args.repo && request.file
      ? (() => {
          const filePath = path.join(path.resolve(args.repo), request.file)
          return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : undefined
        })()
      : undefined
    plan = planMarkerDelivery({
      decision: record,
      sourceRepository,
      group,
      baseRef: args['base-ref'] ?? 'master',
      label: args.label ?? 'cloud-marker',
      branchPrefix: args['branch-prefix'] ?? 'cloud-marker/',
      upstreamFileText,
      previousEntry: readStateEntry(statePath, key),
    })
    if (args.execute && plan.status === 'approved') {
      if (!args.repo) throw new Error('--execute requires --repo pointing at the source.repository checkout')
      const tokenEnv = args['token-env'] ?? 'UPSTREAM_MARKER_PAT'
      const token = env[tokenEnv]
      if (!token) throw new Error(`delivery token env ${tokenEnv} is not set`)
      results = [deliverMarkerBatchPullRequest({
        delivery: {
          repository: plan.repository,
          batch: false,
          branch: plan.branch,
          baseRef: plan.baseRef,
          files: [{path: plan.request.file, baseText: plan.baseText, nextText: plan.nextText}],
          markers: [{key: plan.key, decision_id: plan.record.id, block_id: plan.request.proposed_block_id, file: plan.request.file, request: plan.request}],
          title: plan.title,
          prBody: plan.prBody,
          prBodyFile: plan.prBodyFile,
          prArgs: plan.prArgs,
          entries: [plan.entry],
        },
        upstreamRepoDir: path.resolve(args.repo),
        token,
        statePath,
      })]
    } else if (args.execute && plan.entry && ['rejected', 'merged', 'open-existing', 'already-present'].includes(plan.status)) {
      commitMarkerDeliveryPlan({plan, statePath})
    }
  }

  const report = reportFor({group, records, plan, results, statePath})
  writeReport(args['report-out'], report)
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  return {plan, results, report}
}

function writeReport(reportOut, report) {
  if (!reportOut) return
  const out = path.resolve(reportOut)
  fs.mkdirSync(path.dirname(out), {recursive: true})
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`)
}

if (require.main === module) {
  try {
    deliverMarkerCli()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}

module.exports = {deliverMarkerCli, ghIssueAdapter, parseArgs, usage}
