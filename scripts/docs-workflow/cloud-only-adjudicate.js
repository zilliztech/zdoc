#!/usr/bin/env node
'use strict'

// PR-comment adjudication executor for the four cloud-only reference lanes.
// Modeled on shared-docs `/adjudicate`: a human posts a short command on a
// refresh PR; this script authenticates the comment and applies the decision
// on that candidate branch. Snapshot identity is derived from the PR vs its
// merge base so already-open refresh PRs work after the workflow lands on
// master. Completeness gates stay fail-closed; this executor never calls a
// translation model.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {execFileSync, spawnSync} = require('node:child_process')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const adjudication = require(path.join(
  REPOSITORY_ROOT,
  'packages/docs-tooling/src/reference/common/upstream/cloud-only-adjudication.js',
))
const {parseArgs} = require('../rest-upstream/decide-batches')
const {
  appendDecisionRecord,
  createDecisionRecord,
  decisionInputHash,
} = require(path.join(REPOSITORY_ROOT, 'packages/docs-tooling/src/reference/common/upstream/decision-store.js'))
const {parseRestUpstreamLedger, assertLedgerShape} = require(path.join(
  REPOSITORY_ROOT,
  'packages/docs-tooling/src/reference/rest/upstreamDiff/ledger.js',
))
const {serializeDocument} = require(path.join(
  REPOSITORY_ROOT,
  'packages/docs-tooling/src/reference/rest/upstreamDiff/formatter.js',
))
const {createAdjudicationKit} = require('../rest-upstream/adjudication-lib')
const {englishSlugOf} = require('../rest-upstream/titles-proposals')
const {loadSpecFile} = require(path.join(
  REPOSITORY_ROOT,
  'packages/docs-tooling/src/reference/rest/upstreamDiff/cli.js',
))
const {refreshLifecycleEvidenceInventory} = require('../rest-upstream/refresh-lifecycle-inventory')
const {
  loadFragmentGroups,
  buildInventory,
  assertI18nCompleteness,
} = require(path.join(REPOSITORY_ROOT, 'packages/docs-tooling/src/reference/cli/cliFragments.js'))

const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace'])
const REST_META = 'packages/docs-tooling/src/reference/rest/meta'
const CLI_META = 'packages/docs-tooling/src/reference/cli/meta'
const TF_META = 'packages/docs-tooling/src/reference/terraform/meta'
const SDK_META = 'packages/docs-tooling/src/reference/cloud-sdk/meta'

function usage() {
  return [
    'Usage: node scripts/docs-workflow/cloud-only-adjudicate.js gate --branch <ref> --comment-author <login> --comment-type <type> --head-repository <owner/repo> --repository <owner/repo> [--allowlist <list>] [--fallback-allowlist <list>] [--comment-file <path>]',
    '       node scripts/docs-workflow/cloud-only-adjudicate.js apply --branch <ref> --head-sha <commit> --base-sha <commit> --comment-id <id> --comment-file <path> --workdir <pr-checkout> --out <dir> [--spec <path>] [--commit] [--push] [--remote <url>] [--decided-at <iso>] [--actor <login>]',
  ].join('\n')
}

function fail(message) {
  const error = new Error(message)
  error.code = 'CLOUD_ONLY_ADJUDICATE'
  throw error
}

function git(cwd, args) {
  return execFileSync('git', args, {cwd, encoding: 'utf8'}).trim()
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), {recursive: true})
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`)
}

function showJson(cwd, sha, relative) {
  try {
    return JSON.parse(git(cwd, ['show', `${sha}:${relative}`]))
  } catch {
    return null
  }
}

function showText(cwd, sha, relative) {
  try {
    return git(cwd, ['show', `${sha}:${relative}`])
  } catch {
    return null
  }
}

function listAddedFiles(cwd, mergeBase, head, prefix) {
  const output = git(cwd, ['diff', '--name-status', `${mergeBase}`, head, '--', prefix])
  if (!output) return []
  return output.split('\n').flatMap(line => {
    const [status, file] = line.split('\t')
    return status === 'A' && file && file.endsWith('.json') ? [file] : []
  })
}

function collectCliLeaves(root) {
  const collected = []
  const visit = (node, hiddenByAncestor) => {
    if ((node.subcommands || []).length === 0) {
      collected.push({...node, hiddenByAncestor})
      return
    }
    for (const child of node.subcommands) visit(child, Boolean(node.hidden) || hiddenByAncestor)
  }
  visit(root, false)
  return collected
}

function cliCommandKeys(metaRoot) {
  const commandsRoot = path.join(metaRoot, 'commands')
  if (!fs.existsSync(commandsRoot)) return new Set()
  const files = fs.readdirSync(commandsRoot).filter(name => name.endsWith('.json'))
  if (files.length === 0) return new Set()
  const {groups} = loadFragmentGroups(commandsRoot, {allowIncompleteI18n: true})
  return new Set(groups.flatMap(group => group.commands.map(command => command.command)))
}

function collectRestItems({workdir, mergeBase, source}) {
  const ledgerRel = `${REST_META}/upstream/ledger.json`
  const headLedger = parseRestUpstreamLedger(fs.readFileSync(path.join(workdir, ledgerRel), 'utf8'))
  const baseLedgerText = showText(workdir, mergeBase, ledgerRel)
  const baseKeys = new Set(
    baseLedgerText
      ? parseRestUpstreamLedger(baseLedgerText).entries
        .filter(entry => entry.source === source)
        .map(entry => entry.opKey)
      : [],
  )
  return headLedger.entries
    .filter(entry => entry.source === source && entry.classification === 'deferred' && !baseKeys.has(entry.opKey))
    .map(entry => adjudication.makeItem({
      lane: 'rest',
      kind: 'new-operation',
      naturalKey: entry.opKey,
      mode: 'report',
      summary: entry.reason,
    }))
}

function collectCliItems({workdir, mergeBase}) {
  const metaRoot = path.join(workdir, CLI_META)
  const headCommands = cliCommandKeys(metaRoot)
  const baseCommandSet = new Set()
  try {
    const baseFiles = git(workdir, ['ls-tree', '-r', '--name-only', mergeBase, '--', `${CLI_META}/commands`])
    for (const file of baseFiles.split('\n').filter(name => name.endsWith('.json'))) {
      const group = JSON.parse(git(workdir, ['show', `${mergeBase}:${file}`]))
      for (const command of group.commands ?? []) baseCommandSet.add(command.command)
    }
  } catch {
    // A tree without CLI fragments (unit fixture) yields no baseline commands.
  }
  const items = []
  for (const command of [...headCommands].sort()) {
    if (baseCommandSet.has(command)) continue
    items.push(adjudication.makeItem({
      lane: 'cli',
      kind: 'seeded-command',
      naturalKey: command,
      mode: 'staging',
      summary: 'seeded from the new skeleton',
    }))
  }
  const headSkeleton = readJson(path.join(metaRoot, 'upstream/cli-upstream-skeleton.json'))
  const baseSkeleton = showJson(workdir, mergeBase, `${CLI_META}/upstream/cli-upstream-skeleton.json`)
  const baseLeaves = new Set(
    baseSkeleton?.cli?.commands?.[0]
      ? collectCliLeaves(baseSkeleton.cli.commands[0]).map(node => node.path.join(' '))
      : [],
  )
  const headLeaves = collectCliLeaves(headSkeleton.cli.commands[0])
  for (const node of headLeaves) {
    const key = node.path.join(' ')
    if (!(node.hidden || node.hiddenByAncestor)) continue
    if (baseLeaves.has(key) || headCommands.has(key)) continue
    items.push(adjudication.makeItem({
      lane: 'cli',
      kind: 'hidden-command',
      naturalKey: key,
      mode: 'ledger',
      summary: 'hidden command left ledger-gated',
    }))
  }
  return items
}

function collectTerraformItems({workdir, mergeBase}) {
  const added = [
    ...listAddedFiles(workdir, mergeBase, 'HEAD', `${TF_META}/resources`),
    ...listAddedFiles(workdir, mergeBase, 'HEAD', `${TF_META}/data-sources`),
  ]
  return added.map(file => {
    const page = readJson(path.join(workdir, file))
    const naturalKey = `${page.kind}:${page.name}`
    return adjudication.makeItem({
      lane: 'terraform',
      kind: 'seeded-page',
      naturalKey,
      mode: 'staging',
      summary: page.summary ?? naturalKey,
    })
  })
}

function collectCloudSdkItems({workdir, mergeBase}) {
  const added = listAddedFiles(workdir, mergeBase, 'HEAD', `${SDK_META}/services`)
  return added.map(file => {
    const page = readJson(path.join(workdir, file))
    const naturalKey = page.kind === 'method' ? `${page.mount}#${page.name}` : page.mount
    return adjudication.makeItem({
      lane: 'cloud-sdk',
      kind: page.kind === 'method' ? 'seeded-method' : 'seeded-page',
      naturalKey,
      mode: 'staging',
      summary: page.summary ?? naturalKey,
    })
  })
}

function collectItems({workdir, mergeBase, lane, source}) {
  if (lane === 'rest') return collectRestItems({workdir, mergeBase, source})
  if (lane === 'cli') return collectCliItems({workdir, mergeBase})
  if (lane === 'terraform') return collectTerraformItems({workdir, mergeBase})
  if (lane === 'cloud-sdk') return collectCloudSdkItems({workdir, mergeBase})
  fail(`unsupported lane ${lane}`)
}

function buildLaneSnapshot({workdir, headSha, baseSha, lane, source}) {
  const mergeBase = git(workdir, ['merge-base', baseSha, headSha])
  const items = collectItems({workdir, mergeBase, lane, source})
  return {
    mergeBase,
    snapshot: adjudication.buildSnapshot({lane, source, items, headSha, baseSha: mergeBase}),
  }
}

function alreadyApplied(workdir, commentId) {
  const log = git(workdir, ['log', '--format=%B%x00', '-n', '50'])
  return log.split('\0').some(message => message.includes(`comment_id ${commentId}`))
}

function outcomeForAction(action) {
  if (action === 'accept') return 'accepted'
  if (action === 'reject') return 'rejected'
  return 'deferred'
}

function decisionStorePath(workdir, lane) {
  const roots = {rest: REST_META, cli: CLI_META, terraform: TF_META, 'cloud-sdk': SDK_META}
  return path.join(workdir, roots[lane], 'upstream', 'decisions.jsonl')
}

function recordDecision({workdir, lane, source, item, decision, actor, decidedAt, snapshot}) {
  const storePath = decisionStorePath(workdir, lane)
  fs.mkdirSync(path.dirname(storePath), {recursive: true})
  if (!fs.existsSync(storePath)) fs.writeFileSync(storePath, '')
  const inputHash = decisionInputHash({
    lane,
    scope: source,
    stage: 'pr-adjudicate',
    candidateId: item.id,
    naturalKey: item.natural_key,
    proposalsSha256: snapshot.proposals_sha256,
    action: decision.action,
  })
  const record = createDecisionRecord({
    lane,
    scope: source,
    stage: 'pr-adjudicate',
    proposalId: `${lane}:pr-adjudicate:${source}:${item.id}`,
    candidateId: item.id,
    inputHash,
    actor: {type: 'human', id: actor || 'unknown'},
    outcome: outcomeForAction(decision.action),
    reason: decision.reason ?? decision.action,
    decidedAt,
    evidence: [{source: 'pr-comment', note: `comment ${snapshot.pr_head}`}],
    details: {
      kind: 'cloud_only_adjudication',
      naturalKey: item.natural_key,
      action: decision.action,
      ...(decision.fragment ? {fragment: decision.fragment} : {}),
      ...(decision.reason ? {rejectReason: decision.reason} : {}),
    },
  })
  appendDecisionRecord(storePath, record)
}

function harvestTranslations(openapiDir) {
  const ja = {}
  const zhSummary = new Map()
  const jaSummary = new Map()
  for (const file of fs.readdirSync(openapiDir).filter(name => name.endsWith('.json'))) {
    const doc = JSON.parse(fs.readFileSync(path.join(openapiDir, file), 'utf8'))
    const walk = node => {
      if (Array.isArray(node)) {
        node.forEach(walk)
        return
      }
      if (!node || typeof node !== 'object') return
      if (typeof node.description === 'string') {
        const zh = node['x-i18n']?.['zh-CN']?.description
        const jaText = node['x-i18n']?.['ja-JP']?.description
        if (zh || jaText) ja[node.description] = {zh, ja: jaText}
      }
      if (typeof node.summary === 'string') {
        const zh = node['x-i18n']?.['zh-CN']?.summary
        const jaText = node['x-i18n']?.['ja-JP']?.summary
        if (typeof zh === 'string') zhSummary.set(node.summary, zh)
        if (typeof jaText === 'string') jaSummary.set(node.summary, jaText)
      }
      for (const [key, value] of Object.entries(node)) {
        if (key === 'x-i18n') continue
        walk(value)
      }
    }
    walk(doc)
  }
  return {ja, zhSummary, jaSummary}
}

function listRestFragments(openapiDir) {
  return fs.readdirSync(openapiDir).filter(name => name.endsWith('.json')).sort().map(file => {
    const doc = JSON.parse(fs.readFileSync(path.join(openapiDir, file), 'utf8'))
    const tags = new Set()
    for (const tag of doc.tags ?? []) if (tag?.name) tags.add(tag.name)
    for (const pathItem of Object.values(doc.paths ?? {})) {
      if (!pathItem || typeof pathItem !== 'object') continue
      for (const [method, operation] of Object.entries(pathItem)) {
        if (!HTTP_METHODS.has(method) || !operation) continue
        for (const tag of operation.tags ?? []) tags.add(tag)
      }
    }
    return {file, doc, tags}
  })
}

function resolveRestFragment({openapiDir, spec, opKey, requested}) {
  const [method, endpoint] = opKey.split(' ')
  const upstream = spec?.paths?.[endpoint]?.[method]
  if (!upstream) fail(`upstream operation ${opKey} is missing from the injected spec`)
  const fragments = listRestFragments(openapiDir)
  if (requested) {
    const match = fragments.find(entry => entry.file === requested)
    if (!match) fail(`fragment ${requested} does not exist`)
    return match
  }
  const wanted = new Set(upstream.tags ?? [])
  const matches = fragments.filter(entry => [...wanted].some(tag => entry.tags.has(tag)))
  if (matches.length === 1) return matches[0]
  if (matches.length === 0) fail(`no fragment uniquely hosts ${opKey}; pass fragment=<file.json>`)
  fail(`multiple fragments match ${opKey} (${matches.map(entry => entry.file).join(', ')}); pass fragment=<file.json>`)
}

function ensureJsonSpec(specPath) {
  const loaded = loadSpecFile(specPath)
  if (/\.json$/i.test(specPath)) return {specPath, document: loaded.document}
  const jsonPath = path.join(os.tmpdir(), `cloud-only-adjudicate-spec-${process.pid}.json`)
  fs.writeFileSync(jsonPath, `${JSON.stringify(loaded.document, null, 2)}\n`)
  return {specPath: jsonPath, document: loaded.document}
}

function recountOperations(doc) {
  let count = 0
  for (const pathItem of Object.values(doc.paths ?? {})) {
    if (!pathItem || typeof pathItem !== 'object') continue
    for (const method of Object.keys(pathItem)) {
      if (HTTP_METHODS.has(method.toLowerCase())) count += 1
    }
  }
  return count
}

function writeTitlesMapping({workdir, zhTitle, summary}) {
  const titlesPath = path.join(workdir, REST_META, 'titles.json')
  const titles = readJson(titlesPath)
  const slug = englishSlugOf(summary)
  if (titles[zhTitle] && titles[zhTitle] !== slug) {
    fail(`titles.json already maps ${JSON.stringify(zhTitle)} to ${titles[zhTitle]}, not ${slug}`)
  }
  const owner = Object.entries(titles).find(([title, value]) => value === slug && title !== zhTitle)
  if (owner) fail(`slug ${slug} is already claimed by ${JSON.stringify(owner[0])}`)
  titles[zhTitle] = slug
  writeJson(titlesPath, titles)
}

function updateFragmentMigration({workdir, fragmentFile, operationCount}) {
  const migrationPath = path.join(workdir, REST_META, 'fragment-migration.json')
  const migration = readJson(migrationPath)
  const entry = migration.fragments.find(item => item.file === fragmentFile)
  if (!entry) fail(`fragment-migration.json has no entry for ${fragmentFile}`)
  entry.operationCount = operationCount
  writeJson(migrationPath, migration)
}

function regenerateRestInventories(workdir) {
  const generated = spawnSync(process.execPath, [
    path.join(workdir, 'packages/docs-tooling/src/reference/rest/conformance/inventory/generate-inventory.mjs'),
  ], {cwd: workdir, encoding: 'utf8'})
  if (generated.status !== 0) fail(`schema-inventory regeneration failed: ${generated.stderr || generated.stdout}`)
  refreshLifecycleEvidenceInventory({
    root: workdir,
    restMeta: path.join(workdir, REST_META),
  })
}

function updateRestLedgerEntry({workdir, source, opKey, classification, reason, actor, fragment, today}) {
  const ledgerPath = path.join(workdir, REST_META, 'upstream/ledger.json')
  const ledger = parseRestUpstreamLedger(fs.readFileSync(ledgerPath, 'utf8'))
  const entry = ledger.entries.find(item => item.source === source && item.opKey === opKey)
  if (!entry) fail(`ledger has no ${source} ${opKey} entry`)
  entry.classification = classification
  entry.reason = reason
  entry.owner = actor || entry.owner
  entry.decidedAt = today
  if (classification === 'adopted') entry.fragment = fragment
  else delete entry.fragment
  ledger.entries.sort((left, right) => (left.source === right.source
    ? (left.opKey < right.opKey ? -1 : left.opKey > right.opKey ? 1 : 0)
    : (left.source < right.source ? -1 : 1)))
  assertLedgerShape(ledger)
  writeJson(ledgerPath, ledger)
}

function applyRestAccept({workdir, source, decision, specPath, actor, today}) {
  const lock = readJson(path.join(workdir, REST_META, 'upstream/rest-upstream-lock.json'))
  const lockSource = lock.sources.find(entry => entry.id === source)
  if (!lockSource) fail(`lock has no source ${source}`)
  if (lockSource.artifact?.kind !== 'spec-file' && !specPath) {
    fail(`${source} is a source-tree pin; accept requires an injected spec and a follow-up commit`)
  }
  if (!specPath) fail('REST accept requires the pinned upstream spec')
  const {specPath: jsonSpec, document} = ensureJsonSpec(specPath)
  const openapiDir = path.join(workdir, REST_META, 'openapi')
  const target = resolveRestFragment({
    openapiDir,
    spec: document,
    opKey: decision.natural_key,
    requested: decision.fragment,
  })
  const [method, endpoint] = decision.natural_key.split(' ')
  const harvest = harvestTranslations(openapiDir)
  const upstream = document.paths[endpoint][method]
  const zhSummary = upstream['x-i18n']?.['zh-CN']?.summary ?? harvest.zhSummary.get(upstream.summary)
  const jaSummary = harvest.jaSummary.get(upstream.summary)
  if (!zhSummary) fail(`${decision.natural_key} has no zh-CN summary; complete translations in a follow-up commit`)
  if (!jaSummary) fail(`${decision.natural_key} has no ja-JP summary mapping in existing fragments`)
  const kit = createAdjudicationKit({upstreamSpecPath: jsonSpec, fragmentsDir: openapiDir})
  const frag = kit.loadFragment(target.file)
  const report = kit.placeOp(frag, endpoint, method, {
    ja: harvest.ja,
    jaSummary,
    jaDesc: harvest.ja[upstream.description]?.ja,
  })
  if (report.length > 0) fail(`${decision.natural_key} translations are incomplete: ${report.slice(0, 5).join('; ')}`)
  kit.writeFragment(target.file, frag)
  fs.writeFileSync(path.join(openapiDir, target.file), serializeDocument(frag))
  writeTitlesMapping({workdir, zhTitle: zhSummary, summary: upstream.summary})
  updateFragmentMigration({workdir, fragmentFile: target.file, operationCount: recountOperations(frag)})
  regenerateRestInventories(workdir)
  updateRestLedgerEntry({
    workdir,
    source,
    opKey: decision.natural_key,
    classification: 'adopted',
    reason: `accepted via /adjudicate by ${actor || 'reviewer'}`,
    actor,
    fragment: target.file,
    today,
  })
  return {detail: `placed in ${target.file} and reclassified adopted`}
}

function applyRestDecision({workdir, source, decision, specPath, actor, today}) {
  if (decision.action === 'accept') return applyRestAccept({workdir, source, decision, specPath, actor, today})
  const classification = decision.action === 'reject' ? 'rejected' : 'deferred'
  updateRestLedgerEntry({
    workdir,
    source,
    opKey: decision.natural_key,
    classification,
    reason: decision.reason ?? `kept deferred via /adjudicate by ${actor || 'reviewer'}`,
    actor,
    today,
  })
  return {detail: `ledger reclassified ${classification}`}
}

function writeCliInventory(metaRoot) {
  const {groups} = loadFragmentGroups(path.join(metaRoot, 'commands'), {allowIncompleteI18n: true})
  writeJson(path.join(metaRoot, 'fragment-inventory.json'), buildInventory(groups))
}

function findCliCommand(metaRoot, command) {
  const {groups} = loadFragmentGroups(path.join(metaRoot, 'commands'), {allowIncompleteI18n: true})
  for (const group of groups) {
    const found = group.commands.find(entry => entry.command === command)
    if (found) return {group, command: found}
  }
  return null
}

function appendCliLedger({metaRoot, command, decision, reason, today, evidence}) {
  const ledgerPath = path.join(metaRoot, 'upstream/ledger.json')
  const ledger = readJson(ledgerPath)
  const slug = command.replace(/^zilliz\s+/u, '').replace(/\s+/g, '-')
  ledger.entries.push({
    id: `adjudicate-${slug}-${decision}`,
    command,
    decision,
    reason,
    date: today,
    evidence,
  })
  writeJson(ledgerPath, ledger)
}

function removeCliCommand({metaRoot, command}) {
  const commandsRoot = path.join(metaRoot, 'commands')
  const found = findCliCommand(metaRoot, command)
  if (!found) fail(`seeded command ${command} is not in the fragments`)
  const file = path.join(commandsRoot, found.group.file)
  const group = readJson(file)
  group.commands = group.commands.filter(entry => entry.command !== command)
  if (group.commands.length === 0) fs.unlinkSync(file)
  else writeJson(file, group)
  const remaining = fs.readdirSync(commandsRoot).filter(name => name.endsWith('.json'))
  if (remaining.length === 0) fail('removing this command would empty the CLI fragment tree')
  writeCliInventory(metaRoot)
}

function applyCliDecision({workdir, item, decision, actor, today}) {
  const metaRoot = path.join(workdir, CLI_META)
  if (item.kind === 'hidden-command') {
    if (decision.action === 'accept') {
      fail(`${item.natural_key} is hidden; accept requires a follow-up commit that seeds and translates the command`)
    }
    const classification = decision.action === 'reject' ? 'rejected' : 'deferred'
    appendCliLedger({
      metaRoot,
      command: item.natural_key,
      decision: classification,
      reason: decision.reason ?? `${classification} via /adjudicate by ${actor || 'reviewer'}`,
      today,
      evidence: `PR adjudication ${decision.action}`,
    })
    return {detail: `hidden command recorded as ${classification}`}
  }
  if (decision.action === 'accept') {
    const found = findCliCommand(metaRoot, item.natural_key)
    if (!found) fail(`seeded command ${item.natural_key} is missing`)
    try {
      assertI18nCompleteness(found.command, item.natural_key)
    } catch (error) {
      fail(`${item.natural_key} translations are incomplete: ${error.message}`)
    }
    return {detail: 'seeded command kept'}
  }
  removeCliCommand({metaRoot, command: item.natural_key})
  if (decision.action === 'reject') {
    appendCliLedger({
      metaRoot,
      command: item.natural_key,
      decision: 'rejected',
      reason: decision.reason,
      today,
      evidence: 'PR adjudication reject',
    })
  }
  return {detail: decision.action === 'reject' ? 'seeded command removed and ledger rejected' : 'seeded command removed; next refresh may re-seed'}
}

function applyCoverageLaneDecision({lane, decision}) {
  if (decision.action === 'accept') return {detail: 'seeded page kept; review recorded'}
  fail(`${lane} ${decision.natural_key} is required by skeleton coverage; ${decision.action} would fail the parity gate. Close the pull request if the pin bump should not land.`)
}

function applyDecisions({workdir, snapshot, decisions, specPath, actor, decidedAt}) {
  const today = String(decidedAt).slice(0, 10)
  const outcomes = []
  for (const decision of decisions) {
    const item = snapshot.items.find(entry => entry.id === decision.id)
    let result
    if (snapshot.lane === 'rest') {
      result = applyRestDecision({workdir, source: snapshot.source, decision, specPath, actor, today})
    } else if (snapshot.lane === 'cli') {
      result = applyCliDecision({workdir, item, decision, actor, today})
    } else {
      result = applyCoverageLaneDecision({lane: snapshot.lane, decision})
    }
    recordDecision({
      workdir,
      lane: snapshot.lane,
      source: snapshot.source,
      item,
      decision,
      actor,
      decidedAt,
      snapshot,
    })
    outcomes.push({
      id: decision.id,
      natural_key: decision.natural_key,
      action: decision.action,
      detail: result.detail,
    })
  }
  return outcomes
}

function restoreWorkdir(workdir) {
  git(workdir, ['checkout', '--', '.'])
  git(workdir, ['clean', '-fd', '--', REST_META, CLI_META, TF_META, SDK_META, 'packages/docs-tooling/src/reference/rest/conformance/inventory/schema-inventory.json'])
}

function writeOutputs(outDir, {result, confirmation}) {
  fs.mkdirSync(outDir, {recursive: true})
  fs.writeFileSync(path.join(outDir, 'adjudication-result.json'), `${JSON.stringify(result, null, 2)}\n`)
  fs.writeFileSync(path.join(outDir, 'confirmation.md'), confirmation)
}

function runGate(args) {
  const commentBody = args.get('comment-file') ? fs.readFileSync(args.get('comment-file'), 'utf8') : undefined
  const verdict = adjudication.gateComment({
    branch: args.get('branch'),
    commentAuthor: args.get('comment-author'),
    commentType: args.get('comment-type'),
    headRepository: args.get('head-repository'),
    repository: args.get('repository'),
    allowlist: args.get('allowlist') ?? process.env.CLOUD_ONLY_ADJUDICATION_ALLOWLIST,
    fallbackAllowlist: args.get('fallback-allowlist') ?? process.env.SHARED_DOCS_ADJUDICATION_ALLOWLIST,
    commentBody,
  })
  process.stdout.write(`${JSON.stringify(verdict)}\n`)
}

function runApply(args) {
  const workdir = path.resolve(args.get('workdir') ?? process.cwd())
  const outDir = path.resolve(args.get('out'))
  const commentId = args.get('comment-id')
  const commentBody = fs.readFileSync(args.get('comment-file'), 'utf8')
  const headSha = args.get('head-sha')
  const baseSha = args.get('base-sha')
  const branch = args.get('branch')
  const actor = args.get('actor') ?? ''
  const decidedAt = args.get('decided-at') ?? new Date().toISOString()
  const described = adjudication.describeBranch(branch)
  if ('error' in described) fail(described.error)
  const currentHead = git(workdir, ['rev-parse', 'HEAD'])
  let snapshot
  try {
    if (adjudication.isExecutorOutput(commentBody)) {
      writeOutputs(outDir, {
        result: {status: 'ignored'},
        confirmation: `${adjudication.REJECTION_PREFIX}. This comment is executor output; it was not interpreted.\n`,
      })
      process.stdout.write('{"status":"ignored"}\n')
      return
    }
    if (currentHead !== headSha) fail(`workdir HEAD ${currentHead} is not the gated head ${headSha}`)
    const built = buildLaneSnapshot({
      workdir,
      headSha,
      baseSha,
      lane: described.lane,
      source: described.source,
    })
    snapshot = built.snapshot
    if (alreadyApplied(workdir, commentId)) {
      const confirmation = adjudication.renderConfirmation({
        applied: true,
        duplicate: true,
        commentId,
        snapshot,
        prHead: headSha,
      })
      writeOutputs(outDir, {result: {status: 'duplicate', committed: false}, confirmation})
      process.stdout.write('{"status":"duplicate","committed":false}\n')
      return
    }
    const parsed = adjudication.parseAdjudicationCommandReply(commentBody, {snapshot})
    if ('errors' in parsed) {
      const confirmation = adjudication.renderConfirmation({
        applied: false,
        commentId,
        snapshot,
        problems: parsed.errors,
      })
      writeOutputs(outDir, {result: {status: 'rejected', committed: false, problems: parsed.errors}, confirmation})
      process.stdout.write('{"status":"rejected","committed":false}\n')
      process.exitCode = 1
      return
    }
    const outcomes = applyDecisions({
      workdir,
      snapshot,
      decisions: parsed.decisions,
      specPath: args.get('spec'),
      actor,
      decidedAt,
    })
    let committed = false
    let newHead = headSha
    const dirty = git(workdir, ['status', '--porcelain'])
    if (args.has('commit') && dirty) {
      git(workdir, ['add', '-A', '--', REST_META, CLI_META, TF_META, SDK_META, 'packages/docs-tooling/src/reference/rest/conformance/inventory/schema-inventory.json'])
      const message = [
        `chore(${described.lane}): adjudicate ${described.source} refresh (comment ${commentId})`,
        '',
        `comment_id ${commentId}`,
        `proposals_sha256 ${snapshot.proposals_sha256}`,
        `pr_head ${headSha}`,
        ...outcomes.map(outcome => `- ${outcome.id} ${outcome.action} ${outcome.natural_key}`),
      ].join('\n')
      git(workdir, ['commit', '-m', message])
      committed = true
      newHead = git(workdir, ['rev-parse', 'HEAD'])
      if (args.has('push')) {
        git(workdir, ['push', args.get('remote') ?? 'origin', `HEAD:refs/heads/${branch}`])
      }
    }
    const confirmation = adjudication.renderConfirmation({
      applied: true,
      commentId,
      snapshot,
      prHead: headSha,
      newHead,
      outcomes,
    })
    writeOutputs(outDir, {
      result: {status: 'applied', committed, outcomes, newHead, proposals_sha256: snapshot.proposals_sha256},
      confirmation,
    })
    process.stdout.write(`${JSON.stringify({status: 'applied', committed})}\n`)
  } catch (error) {
    try { restoreWorkdir(workdir) } catch { /* best-effort rollback */ }
    const confirmation = adjudication.renderConfirmation({
      applied: false,
      commentId,
      snapshot,
      problems: [error.message],
    })
    writeOutputs(outDir, {result: {status: 'rejected', committed: false, problems: [error.message]}, confirmation})
    process.stderr.write(`${error.message}\n`)
    process.exitCode = 1
  }
}

function main() {
  const argv = process.argv.slice(2)
  const subcommand = argv[0]
  if (subcommand === undefined || subcommand === '--help' || subcommand === 'help') {
    process.stdout.write(`${usage()}\n`)
    return
  }
  if (subcommand !== 'gate' && subcommand !== 'apply') fail(`${usage()}\nunknown subcommand: ${subcommand}`)
  const args = parseArgs(argv.slice(1))
  if (subcommand === 'gate') {
    runGate(args)
    return
  }
  for (const required of ['branch', 'head-sha', 'base-sha', 'comment-id', 'comment-file', 'out']) {
    if (!args.get(required)) fail(`${usage()}\n--${required} is required`)
  }
  runApply(args)
}

if (require.main === module) {
  try {
    main()
  } catch (error) {
    process.stderr.write(`${error.message}\n`)
    process.exit(1)
  }
}

module.exports = {
  applyDecisions,
  buildLaneSnapshot,
  collectItems,
  runApply,
  runGate,
}
