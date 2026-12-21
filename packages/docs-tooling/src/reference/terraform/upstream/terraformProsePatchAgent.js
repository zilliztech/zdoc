'use strict'

// Terraform prose-patch agent adapter on top of the shared agent runtime
// (US-10 / PR-10). The stage runs only on the isolated staged meta tree and
// may update existing prose nodes only: the page `summary` and the
// `description` of existing attributes/blocks keyed by attribute path. The
// structural page projection, page schema and every later parity/inventory/
// generation gate must stay unchanged, and English description changes are
// surfaced to the shared zh-CN overlay translation stage afterwards.
//
// Default mode is `off`. Short-term artifacts stay in the run artifact
// directory; final apply decisions append to the unified D4
// `meta/upstream/decisions.jsonl` store (new/empty for Terraform).

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const {fragmentPathFor} = require('../terraformFragments')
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

const LANE = 'terraform'
const CONTRACTS_DIR = path.join(__dirname, '..', 'contracts')
const inputSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'terraform-prose-patch-agent-input.schema.json'), 'utf8'))
const decisionSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'terraform-prose-patch-agent-decision.schema.json'), 'utf8'))
const pageSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'terraform-page-fragment.schema.json'), 'utf8'))
const validateCandidate = new Ajv2020({allErrors: true, strict: false}).compile(inputSchema)
const validateDecision = new Ajv2020({allErrors: true, strict: false}).compile(decisionSchema)
const validatePage = new Ajv2020({allErrors: true, strict: false}).compile(pageSchema)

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

function walkPageAttributes(page, visit) {
  const walk = (attributes, prefix) => {
    for (const attribute of attributes || []) {
      const attributePath = prefix ? `${prefix}.${attribute.name}` : attribute.name
      visit(attribute, attributePath)
      if (attribute.attributes) walk(attribute.attributes, attributePath)
      if (attribute.blocks) walk(attribute.blocks, attributePath)
    }
  }
  walk(page.attributes, '')
  walk(page.blocks, '')
}

function collectDescriptions(page) {
  const entries = []
  const seen = new Set()
  walkPageAttributes(page, (attribute, attributePath) => {
    if (seen.has(attributePath)) throw fail('TERRAFORM_PROSE_PATCH_PATH_DUPLICATE', attributePath)
    seen.add(attributePath)
    if (typeof attribute.description === 'string' && attribute.description.length > 0) {
      entries.push({path: attributePath, text: attribute.description})
    }
  })
  entries.sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0))
  return entries
}

function proseSignature(page) {
  return stableJson({summary: page.summary, descriptions: collectDescriptions(page)})
}

function candidateFromPage(page) {
  const descriptions = collectDescriptions(page)
  const base = {
    id: `${page.kind}:${page.name}`,
    kind: page.kind,
    name: page.name,
    slug: page.slug,
    file: page.file,
    order: page.order,
    summary: page.summary,
    descriptions,
  }
  return {...base, inputHash: sha256Hex(stableJson(base))}
}

/** Select pages whose prose differs from the committed baseline (new pages or
 * seeded/changed summaries/descriptions). An explicit candidate page id list
 * may override the default touched-page selection. */
function buildTerraformProsePatchCandidates({pages = [], previousPages = null, candidatePages = null} = {}) {
  const previousById = new Map((previousPages ?? []).map(page => [`${page.kind}:${page.name}`, page]))
  const allowed = Array.isArray(candidatePages) ? new Set(candidatePages) : null
  const candidates = []
  const candidateById = new Map()
  const pageByCandidate = new Map()
  for (const page of pages) {
    const id = `${page.kind}:${page.name}`
    if (allowed && !allowed.has(id)) continue
    if (!allowed) {
      const previous = previousById.get(id)
      if (previous && proseSignature(previous) === proseSignature(page)) continue
    }
    if (candidateById.has(id)) throw fail('TERRAFORM_PROSE_PATCH_DUPLICATE_PAGE', id)
    const candidate = candidateFromPage(page)
    if (!validateCandidate(candidate)) {
      throw fail('TERRAFORM_PROSE_PATCH_INPUT_INVALID', `${id}: ${formatAjvErrors(validateCandidate)}`)
    }
    candidates.push(candidate)
    candidateById.set(id, candidate)
    pageByCandidate.set(id, page)
  }
  candidates.sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0))
  return {candidates, candidateById, pageByCandidate}
}

function promptItem(candidate) {
  const {inputHash: _inputHash, ...rest} = candidate
  return rest
}

function renderPrompt({batch}) {
  const items = batch.map(promptItem)
  const system = [
    'You curate reviewed Terraform provider reference prose. You receive allowlisted pages and their existing prose nodes.',
    'Update only existing prose fields: the page summary and the description of existing attributes/blocks keyed by their attribute path.',
    'Never add or remove pages, attributes, blocks, types or flags; preserve Markdown, placeholders, code spans, HCL examples and product terminology.',
    'For each changed page return exactly one decision object with "id" equal to the candidate id and only the changed prose fields.',
    'Omit pages that need no change. Reply with strict JSON only: {"decisions":[...]}',
  ].join('\n')
  return {system, user: JSON.stringify({lane: LANE, stage: PROSE_PATCH_STAGE_ID, items}, null, 2)}
}

function parseProsePatchResponse(content) {
  const text = String(content ?? '').trim()
  if (!text) throw fail('TERRAFORM_PROSE_PATCH_RESPONSE_EMPTY', 'model returned an empty response')
  const unfenced = text.replace(/^```(?:json)?\s*\n?/u, '').replace(/\n?```\s*$/u, '')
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
      if (typeof parsed.id === 'string') return {decisions: [parsed], rejected: []}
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
    throw fail('TERRAFORM_PROSE_PATCH_RESPONSE_UNPARSEABLE', `no JSON decision payload in: ${text.slice(0, 120)}`)
  }
  return {decisions, rejected}
}

function persistedPageClone(page) {
  const copy = clone(page)
  delete copy.exampleCode
  return copy
}

function structuralProjection(page) {
  const projected = persistedPageClone(page)
  delete projected.summary
  const strip = attributes => {
    for (const attribute of attributes || []) {
      delete attribute.description
      if (attribute.attributes) strip(attribute.attributes)
      if (attribute.blocks) strip(attribute.blocks)
    }
  }
  strip(projected.attributes)
  strip(projected.blocks)
  return projected
}

function applyDecisionToPage(page, decision) {
  const updated = persistedPageClone(page)
  const changed = []
  if (decision.summary !== undefined) {
    if (updated.summary !== decision.summary) changed.push('summary')
    updated.summary = decision.summary
  }
  if (decision.descriptions && typeof decision.descriptions === 'object') {
    const byPath = new Map()
    walkPageAttributes(updated, (attribute, attributePath) => byPath.set(attributePath, attribute))
    for (const [attributePath, text] of Object.entries(decision.descriptions)) {
      const attribute = byPath.get(attributePath)
      if (!attribute || typeof attribute.description !== 'string') {
        throw fail('TERRAFORM_PROSE_PATCH_UNKNOWN_PROSE_NODE', attributePath)
      }
      if (attribute.description !== text) changed.push(`descriptions.${attributePath}`)
      attribute.description = text
    }
  }
  return {page: updated, changed: changed.sort()}
}

function validateDecisionBoundary(decision, snapshotPage) {
  if (!validateDecision(decision)) {
    return {ok: false, reason: `terraform-prose-patch-schema-invalid: ${formatAjvErrors(validateDecision)}`}
  }
  if (decision.summary !== undefined && decision.summary.trim().length === 0) {
    return {ok: false, reason: 'terraform-prose-patch-empty-summary'}
  }
  if (decision.descriptions) {
    for (const [attributePath, text] of Object.entries(decision.descriptions)) {
      if (text.trim().length === 0) return {ok: false, reason: `terraform-prose-patch-empty-description: ${attributePath}`}
    }
  }
  let updated
  try {
    updated = applyDecisionToPage(snapshotPage, decision)
  } catch (error) {
    return {ok: false, reason: error.message}
  }
  if (!validatePage(updated.page)) {
    return {ok: false, reason: `terraform-prose-patch-page-schema-invalid: ${formatAjvErrors(validatePage)}`}
  }
  if (stableJson(structuralProjection(snapshotPage)) !== stableJson(structuralProjection(updated.page))) {
    return {ok: false, reason: 'TERRAFORM_PROSE_PATCH_STRUCTURE_CHANGED'}
  }
  return {ok: true, changed: updated.changed}
}

function writeJsonAtomic(filePath, value) {
  const directory = path.dirname(filePath)
  fs.mkdirSync(directory, {recursive: true})
  const temp = path.join(directory, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
  try {
    fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`)
    fs.renameSync(temp, filePath)
  } catch (error) {
    try {
      fs.rmSync(temp, {force: true})
    } catch {
      // Best-effort temp cleanup.
    }
    throw error
  }
}

function loadTerraformLaneConfig(laneConfig) {
  return laneConfig ?? loadLaneConfig(laneConfigPath(LANE), {expectedId: LANE})
}

/**
 * Run the Terraform prose-patch stage. Only apply mode writes the staged page
 * files and the staged decision store; proposals mode and replay leave the
 * staged tree untouched.
 */
async function runTerraformProsePatchStage({
  pages = [],
  previousPages = null,
  candidatePages = null,
  stageRoot = null,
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
  generatedAt = null,
} = {}) {
  const settings = resolveProsePatchAgentSettings({
    lane: LANE,
    laneConfig: loadTerraformLaneConfig(laneConfig),
    env,
    explicitMode: mode,
    explicitLimits: limits,
  })
  if (settings.mode === 'off') {
    return {mode: 'off', report: null, candidates: [], changedKeys: [], decisionStore: null}
  }
  const built = buildTerraformProsePatchCandidates({pages, previousPages, candidatePages})
  const {candidates, candidateById, pageByCandidate} = built
  const snapshotByCandidate = new Map()
  for (const [id, page] of pageByCandidate.entries()) snapshotByCandidate.set(id, persistedPageClone(page))
  const changedKeys = new Set()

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
      const validation = validateDecisionBoundary(decision, snapshotByCandidate.get(item.id))
      if (!validation.ok) return validation
      return {ok: true, decision: clone(decision)}
    },
    apply: async ({accepted}) => {
      if (!stageRoot) throw fail('TERRAFORM_PROSE_PATCH_STAGE_ROOT_REQUIRED', 'apply mode requires stageRoot')
      const applied = []
      for (const entry of accepted) {
        const page = pageByCandidate.get(entry.id)
        if (!page) throw fail('TERRAFORM_PROSE_PATCH_UNKNOWN_CANDIDATE', entry.id)
        const snapshot = snapshotByCandidate.get(entry.id)
        const updated = applyDecisionToPage(page, entry.decision)
        writeJsonAtomic(path.join(stageRoot, fragmentPathFor(page)), updated.page)
        Object.assign(page, updated.page, {exampleCode: page.exampleCode})
        if (entry.decision.summary !== undefined && entry.decision.summary !== snapshot.summary) {
          changedKeys.add(`${page.slug} summary`)
        }
        applied.push({id: entry.id, paths: updated.changed})
      }
      return {applied, proposals: []}
    },
  })

  const report = await runAgentStage({
    stage,
    lane: LANE,
    scope: LANE,
    items: candidates,
    context: {stageRoot},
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
      decisionStore = {...written, legacyReaders: [], totalRecords: written.records}
    }
  }

  return {
    mode: settings.mode,
    report,
    candidates,
    changedKeys: [...changedKeys].sort(),
    artifactFiles,
    decisionStore,
    settings,
  }
}

module.exports = {
  LANE,
  buildTerraformProsePatchCandidates,
  collectDescriptions,
  parseProsePatchResponse,
  runTerraformProsePatchStage,
  structuralProjection,
  validateDecisionBoundary,
}
