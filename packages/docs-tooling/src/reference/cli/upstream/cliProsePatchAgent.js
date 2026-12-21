'use strict'

// CLI prose-patch agent adapter on top of the shared agent runtime (US-10 /
// PR-10). The existing `cliProsePatch` contract stays the only writer: the
// model returns closed prose decisions keyed by allowlisted command ids, every
// decision is schema-validated and simulated against the existing fragment
// boundary before acceptance, proposals mode writes nothing, and apply mode
// updates only the isolated staged command objects through `applyProsePatch`
// (structure is compared before/after and must stay identical).
//
// Default mode is `off`. Short-term artifacts (`agent-report.json`,
// `agent-candidates.json`, `agent-decisions.jsonl`,
// `prose-patch.proposals.json`) land in the run artifact directory; final
// decisions are appended to the unified D4 `decisions.jsonl` store, while the
// legacy `meta/upstream/ledger.json` stays read-only for dual-read.

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const {applyProsePatch, validateProsePatch} = require('../agent/cliProsePatch')
const {readDecisions} = require('../../common/upstream/decision-store')
const {loadLaneConfig, laneConfigPath} = require('../../common/upstream/lane-config')
const {
  PROSE_PATCH_STAGE_ID,
  buildProsePatchDecisionRecords,
  resolveProsePatchAgentSettings,
  stableJson,
  writeAgentDecisionRecords,
} = require('../../common/upstream/prose-patch-agent')
const {defineStage, runAgentStage, writeAgentRunArtifacts} = require('../../common/upstream/agent-runtime')
const {sha256Hex} = require('../../common/upstream/translation-stage')

const LANE = 'cli'
const CONTRACTS_DIR = path.join(__dirname, '..', 'contracts')
const inputSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cli-prose-patch-agent-input.schema.json'), 'utf8'))
const decisionSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cli-prose-patch-agent-decision.schema.json'), 'utf8'))
const validateCandidate = new Ajv2020({allErrors: true, strict: false}).compile(inputSchema)
const validateDecision = new Ajv2020({allErrors: true, strict: false}).compile(decisionSchema)

const PROSE_FIELDS = ['summary', 'description', 'shellCompletion']
const LOCALES = ['zh-CN', 'ja-JP']

function fail(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.code = code
  return error
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function formatAjvErrors(validate) {
  return (validate.errors ?? [])
    .map(error => `${error.instancePath || '/'} ${error.message || 'is invalid'}`)
    .join('; ')
}

function localeSnapshot(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const snapshot = {}
  for (const field of PROSE_FIELDS) {
    if (typeof value[field] === 'string') snapshot[field] = value[field]
  }
  if (value.options && typeof value.options === 'object' && !Array.isArray(value.options)) {
    const options = {}
    for (const [flag, text] of Object.entries(value.options)) {
      if (typeof text === 'string') options[flag] = text
    }
    if (Object.keys(options).length > 0) snapshot.options = options
  }
  return Object.keys(snapshot).length > 0 ? snapshot : null
}

function candidateFromCommand(command) {
  const translations = {}
  for (const locale of LOCALES) {
    const snapshot = localeSnapshot(command['x-i18n']?.[locale])
    if (snapshot) translations[locale] = snapshot
  }
  const options = (command.options || []).map(option => ({
    flag: option.flag,
    kind: option.kind === 'argument' ? 'argument' : 'option',
    description: typeof option.description === 'string' ? option.description : '',
  }))
  const base = {
    id: command.command,
    command: command.command,
    summary: command.summary,
    ...(typeof command.description === 'string' && command.description.trim() ? {description: command.description} : {}),
    ...(typeof command.shellCompletion === 'string' && command.shellCompletion.trim() ? {shellCompletion: command.shellCompletion} : {}),
    options,
    translations,
  }
  return {...base, inputHash: sha256Hex(stableJson(base))}
}

function targetCommandPaths(groups, pending = {}, candidateCommands = null) {
  if (Array.isArray(candidateCommands)) return new Set(candidateCommands)
  const targets = new Set()
  for (const command of pending.commands ?? []) if (typeof command === 'string' && command) targets.add(command)
  const known = groups.flatMap(group => (group.commands || []).map(command => command.command)).sort((a, b) => b.length - a.length)
  for (const label of pending.options ?? []) {
    if (typeof label !== 'string') continue
    for (const commandPath of known) {
      if (label === commandPath || label.startsWith(`${commandPath} `)) {
        targets.add(commandPath)
        break
      }
    }
  }
  return targets
}

/** Build and validate the allowlisted prose-patch candidates for this refresh.
 * By default only newly seeded commands and commands with seeded options are
 * offered; callers may pass an explicit `candidateCommands` allowlist. */
function buildCliProsePatchCandidates({groups = [], pending = {}, candidateCommands = null} = {}) {
  const targets = targetCommandPaths(groups, pending, candidateCommands)
  const candidates = []
  const candidateById = new Map()
  const groupByCandidate = new Map()
  const snapshotByCandidate = new Map()
  for (const group of groups) {
    for (const command of group.commands || []) {
      if (!targets.has(command.command)) continue
      if (candidateById.has(command.command)) {
        throw fail('CLI_PROSE_PATCH_DUPLICATE_COMMAND', command.command)
      }
      const candidate = candidateFromCommand(command)
      if (!validateCandidate(candidate)) {
        throw fail('CLI_PROSE_PATCH_INPUT_INVALID', `${candidate.id}: ${formatAjvErrors(validateCandidate)}`)
      }
      candidates.push(candidate)
      candidateById.set(candidate.id, candidate)
      groupByCandidate.set(candidate.id, group)
      snapshotByCandidate.set(candidate.id, clone(command))
    }
  }
  candidates.sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0))
  return {candidates, candidateById, groupByCandidate, snapshotByCandidate, targets}
}

function promptItem(candidate) {
  const {inputHash: _inputHash, ...rest} = candidate
  return rest
}

function renderPrompt({batch}) {
  const items = batch.map(promptItem)
  const system = [
    'You curate reviewed CLI reference prose. You receive allowlisted commands and their existing prose nodes.',
    'Update only existing prose fields on those commands: summary, description, shellCompletion, existing option descriptions (keyed by flag), and existing zh-CN/ja-JP locale prose entries.',
    'Never add commands, options, locales or fields; never return structural data. Preserve Markdown, placeholders, code spans and product terminology.',
    'For each changed command return exactly one decision object with "id" equal to the candidate id and only the changed prose fields.',
    'Omit commands that need no change. Reply with strict JSON only: {"decisions":[...]}',
  ].join('\n')
  return {system, user: JSON.stringify({lane: LANE, stage: PROSE_PATCH_STAGE_ID, items}, null, 2)}
}

function parseProsePatchResponse(content) {
  const text = String(content ?? '').trim()
  if (!text) throw fail('CLI_PROSE_PATCH_RESPONSE_EMPTY', 'model returned an empty response')
  const unfenced = text.replace(/^```(?:json)?\s*\n?/u, '').replace(/\n?```\s*$/u, '')
  const collect = raw => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {decisions: [], rejected: [{id: null, reason: 'invalid-decision'}]}
    return {decisions: [raw], rejected: []}
  }
  let parsed
  try {
    parsed = JSON.parse(unfenced)
  } catch {
    parsed = undefined
  }
  if (parsed !== undefined) {
    if (Array.isArray(parsed)) {
      return {
        decisions: parsed.filter(entry => entry && typeof entry === 'object' && !Array.isArray(entry)),
        rejected: parsed.filter(entry => !entry || typeof entry !== 'object' || Array.isArray(entry)).map(() => ({id: null, reason: 'invalid-decision'})),
      }
    }
    if (parsed && typeof parsed === 'object') {
      const list = Array.isArray(parsed.decisions) ? parsed.decisions : Array.isArray(parsed.items) ? parsed.items : null
      if (list) {
        return {
          decisions: list.filter(entry => entry && typeof entry === 'object' && !Array.isArray(entry)),
          rejected: list.filter(entry => !entry || typeof entry !== 'object' || Array.isArray(entry)).map(() => ({id: null, reason: 'invalid-decision'})),
        }
      }
      if (typeof parsed.id === 'string' || typeof parsed.command === 'string') return collect(parsed)
    }
    return {decisions: [], rejected: [{id: null, reason: 'invalid-decision'}]}
  }
  const decisions = []
  const rejected = []
  for (const line of unfenced.split('\n')) {
    if (!line.trim()) continue
    let entry
    try {
      entry = JSON.parse(line)
    } catch {
      rejected.push({id: null, reason: 'malformed-line'})
      continue
    }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) rejected.push({id: null, reason: 'invalid-decision'})
    else decisions.push(entry)
  }
  if (decisions.length === 0 && rejected.length === 0) {
    throw fail('CLI_PROSE_PATCH_RESPONSE_UNPARSEABLE', `no JSON decision payload in: ${text.slice(0, 120)}`)
  }
  return {decisions, rejected}
}

function patchItemFromDecision(decision) {
  const {id, ...rest} = decision
  return {command: id, ...rest}
}

function validateDecisionBoundary(decision, snapshot, manifest, batchId) {
  if (!validateDecision(decision)) {
    return {ok: false, reason: `cli-prose-patch-schema-invalid: ${formatAjvErrors(validateDecision)}`}
  }
  try {
    const patch = {schemaVersion: '1.0', batchId, items: [patchItemFromDecision(decision)]}
    validateProsePatch(patch, manifest)
    applyProsePatch({commands: [clone(snapshot)]}, patch, manifest)
  } catch (error) {
    return {ok: false, reason: error.message}
  }
  return {ok: true}
}

function decisionChangedKeys(decision, snapshot) {
  const keys = []
  const zh = decision['x-i18n']?.['zh-CN'] && typeof decision['x-i18n']['zh-CN'] === 'object' ? decision['x-i18n']['zh-CN'] : null
  for (const field of PROSE_FIELDS) {
    if (decision[field] === undefined) continue
    if (decision[field] === snapshot[field]) continue
    const zhValue = zh?.[field]
    if (typeof zhValue !== 'string' || zhValue.trim() === '') keys.push(`${decision.id} zh-CN ${field}`)
  }
  if (decision.options && typeof decision.options === 'object') {
    for (const [flag, value] of Object.entries(decision.options)) {
      const previous = (snapshot.options || []).find(option => option.flag === flag)
      if (previous && previous.description === value) continue
      const zhValue = zh?.options?.[flag]
      if (typeof zhValue !== 'string' || zhValue.trim() === '') keys.push(`${decision.id} zh-CN ${flag}`)
    }
  }
  return keys
}

/** Read the unified CLI decision store with the legacy ledger as a read-only
 * dual-read input. The legacy file is never written or migrated here. */
function readCliDecisionState({metaRoot, storePath = null, legacyLedgerPath = null} = {}) {
  const effectiveStore = storePath ?? (metaRoot ? path.join(metaRoot, 'upstream', 'decisions.jsonl') : null)
  const legacyFile = legacyLedgerPath ?? (metaRoot ? path.join(metaRoot, 'upstream', 'ledger.json') : null)
  return readDecisions({
    storePath: effectiveStore,
    legacyFiles: legacyFile && fs.existsSync(legacyFile) ? [legacyFile] : [],
    lane: LANE,
    scope: LANE,
  })
}

function loadCliLaneConfig(laneConfig) {
  return laneConfig ?? loadLaneConfig(laneConfigPath(LANE), {expectedId: LANE})
}

/**
 * Run the CLI prose-patch stage against in-memory staged command groups.
 * `groups` are only mutated in apply mode through `applyProsePatch`; proposals
 * mode and replay never write repository state.
 */
async function runCliProsePatchStage({
  groups = [],
  pending = {},
  laneConfig = null,
  mode = null,
  limits = null,
  env = process.env,
  client,
  createClient,
  provider = null,
  providerOptions = null,
  account = null,
  accountId,
  pricing = null,
  totalBudgetUsd = null,
  scopeBudgetsUsd = null,
  replayContent = null,
  replayDecisionsPath = null,
  now,
  sleep,
  hooks,
  estimateCostUsd = 0,
  secretValues = [],
  artifactDir = null,
  storePath = null,
  legacyLedgerPath = null,
  generatedAt = null,
  candidateCommands = null,
} = {}) {
  const settings = resolveProsePatchAgentSettings({
    lane: LANE,
    laneConfig: loadCliLaneConfig(laneConfig),
    env,
    explicitMode: mode,
    explicitLimits: limits,
  })
  if (settings.mode === 'off') {
    return {mode: 'off', report: null, candidates: [], changedKeys: [], decisionStore: null}
  }
  const built = buildCliProsePatchCandidates({groups, pending, candidateCommands})
  const {candidates, candidateById, groupByCandidate, snapshotByCandidate} = built
  const batchId = `cli-prose-patch-${sha256Hex(stableJson(candidates.map(candidate => [candidate.id, candidate.inputHash]))).slice(0, 12)}`
  const manifest = {batchId, allowedCommands: candidates.map(candidate => candidate.id)}
  const changedKeys = new Set()
  const appliedPathsByCommand = new Map()

  const stage = defineStage({
    id: PROSE_PATCH_STAGE_ID,
    renderPrompt,
    parse: parseProsePatchResponse,
    decisionId: decision => decision?.id,
    validateDecision: async (decision, {item}) => {
      if (!decision || typeof decision !== 'object' || Array.isArray(decision)) {
        return {ok: false, reason: 'invalid-decision'}
      }
      if (decision.id !== item.id) return {ok: false, reason: 'id-mismatch'}
      const validation = validateDecisionBoundary(decision, snapshotByCandidate.get(item.id), manifest, batchId)
      if (!validation.ok) return validation
      return {ok: true, decision: clone(decision)}
    },
    apply: async ({accepted}) => {
      const byGroup = new Map()
      for (const entry of accepted) {
        const group = groupByCandidate.get(entry.id)
        if (!group) throw fail('CLI_PROSE_PATCH_UNKNOWN_CANDIDATE', entry.id)
        if (!byGroup.has(group)) byGroup.set(group, [])
        byGroup.get(group).push(patchItemFromDecision(entry.decision))
      }
      const applied = []
      for (const [group, items] of byGroup.entries()) {
        const patch = {schemaVersion: '1.0', batchId, items}
        const {fragment, applied: appliedEntries} = applyProsePatch({commands: clone(group.commands)}, patch, manifest)
        group.commands = fragment.commands
        for (const item of items) {
          const decision = accepted.find(entry => entry.id === item.command)?.decision
          const snapshot = snapshotByCandidate.get(item.command)
          if (decision && snapshot) {
            for (const key of decisionChangedKeys(decision, snapshot)) changedKeys.add(key)
          }
          const zhPatch = decision?.['x-i18n']?.['zh-CN']
          if (zhPatch && typeof zhPatch === 'object') {
            const command = group.commands.find(entry => entry.command === item.command)
            if (command && command['x-i18n']?.['zh-CN']) {
              command['x-i18n']['zh-CN'].provenance = 'translated'
            }
          }
          const paths = appliedEntries
            .filter(entry => entry.command === item.command)
            .map(entry => entry.path)
            .sort()
          appliedPathsByCommand.set(item.command, paths)
          applied.push({id: item.command, paths})
        }
      }
      return {applied, proposals: []}
    },
  })

  const report = await runAgentStage({
    stage,
    lane: LANE,
    scope: LANE,
    items: candidates,
    context: {groups},
    mode: settings.mode,
    missingKey: settings.missingKey,
    limits: settings.limits,
    stageConfig: settings.stageConfig,
    client,
    createClient,
    provider,
    providerOptions,
    account,
    accountId: accountId ?? LANE,
    pricing,
    totalBudgetUsd,
    scopeBudgetsUsd: scopeBudgetsUsd ?? (settings.budgetUsd !== null ? {[LANE]: settings.budgetUsd} : null),
    replayContent,
    replayDecisionsPath,
    now,
    sleep,
    hooks,
    estimateCostUsd,
    secretValues,
    env,
  })

  let artifactFiles = null
  if (artifactDir) {
    const written = writeAgentRunArtifacts({
      outDir: artifactDir,
      lane: LANE,
      stage: PROSE_PATCH_STAGE_ID,
      report,
      candidates,
      proposals: report.results.proposals,
      replaySourcePath: replayDecisionsPath ?? null,
    })
    artifactFiles = written.files
  }

  let decisionStore = null
  if (settings.mode === 'apply' && storePath) {
    const records = buildProsePatchDecisionRecords({
      report,
      candidatesById: candidateById,
      lane: LANE,
      scope: LANE,
      stage: PROSE_PATCH_STAGE_ID,
      decidedAt: generatedAt ?? new Date().toISOString(),
      artifactRef: artifactFiles?.report ?? 'agent-report.json',
      mode: settings.mode,
    })
    if (records.length > 0) {
      const written = writeAgentDecisionRecords(storePath, records)
      const dual = readCliDecisionState({storePath, legacyLedgerPath})
      decisionStore = {
        ...written,
        legacyReaders: dual.legacy,
        totalRecords: dual.records.length,
      }
    }
  }

  return {
    mode: settings.mode,
    report,
    candidates,
    changedKeys: [...changedKeys].sort(),
    appliedPathsByCommand,
    artifactFiles,
    decisionStore,
    settings,
  }
}

module.exports = {
  LANE,
  buildCliProsePatchCandidates,
  candidateFromCommand,
  decisionChangedKeys,
  parseProsePatchResponse,
  readCliDecisionState,
  runCliProsePatchStage,
  validateDecisionBoundary,
}
