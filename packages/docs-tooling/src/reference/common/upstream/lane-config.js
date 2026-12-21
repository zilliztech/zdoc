'use strict'

// Declarative lane configuration loader for the shared upstream loop.
//
// Every cloud-only generated reference lane and every manual-oriented shared-docs group owns a
// `lane.yaml` validated against `lane.schema.json`. Validation is fail-closed: unknown fields are
// rejected at every level, and the normalized result (schema defaults applied, derived delivery
// defaults filled) is the sole shape consumers project from. Existing hard-coded lane fields in
// `lanes.js` are projected from these configs; the remaining read-point migrations land in later
// PRs without changing any runtime behavior here.

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')
const yaml = require('js-yaml')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..')
const LANE_SCHEMA_PATH = path.join(__dirname, 'lane.schema.json')
const LANE_SCHEMA = JSON.parse(fs.readFileSync(LANE_SCHEMA_PATH, 'utf8'))
const validate = new Ajv2020({allErrors: true, strict: false}).compile(LANE_SCHEMA)

const GENERATED_REFERENCE_LANE_IDS = Object.freeze(['rest', 'cli', 'terraform', 'cloud-sdk'])
const SHARED_DOCS_MANUAL_GROUP_IDS = Object.freeze(['node', 'cpp', 'python', 'java', 'go', 'rust'])
const ALL_LANE_IDS = Object.freeze([...GENERATED_REFERENCE_LANE_IDS, ...SHARED_DOCS_MANUAL_GROUP_IDS])

const DEFAULT_LEXICON_FILE = 'packages/docs-tooling/src/shared-docs/core/cloud-param-lexicon.yaml'
const DEFAULT_VALIDATION_WORKFLOWS = Object.freeze([
  'site-validation.yml',
  'shared-docs-validate.yml',
  'localized-docs-validate.yml',
])

const DEFAULTS = Object.freeze({
  owner: 'docs-team',
  source: {
    pin: {pending: 'inline'},
  },
  capabilities: {
    probes: [],
    markers: [],
    lexicon: {
      file: DEFAULT_LEXICON_FILE,
      excludes: [],
      test_file_globs: [],
      test_block_adapter: null,
    },
    discovery: {
      enabled: true,
      report_truncation: true,
      scope: ['sdk-source', 'upstream-doc'],
    },
    upstream_contribution: {
      content: 'disabled',
      markers: {
        mode: 'disabled',
        target_repository: null,
        marker_only: true,
        approval: 'required',
        draft_pr: true,
        branch_prefix: 'cloud-marker/',
        labels: ['cloud-marker'],
        credentials_ref: null,
      },
    },
  },
  translation: {
    primary: 'zh-CN',
    legacy_compat: true,
  },
  curation: {
    english: {
      mode: 'off',
      candidate_set: 'new-or-changed',
      paths: [],
    },
  },
  agent: {
    runtime: 'shared',
    default_mode: 'off',
    missing_key: 'degrade',
    stages: [],
    limits: {
      max_items: 60,
      max_batches: null,
      deadline_ms: 1800000,
      max_concurrency: 1,
      max_cost_usd: null,
      overflow: 'process-partial-with-pending',
    },
    replay: {
      decisions_input: '--agent-decisions',
      artifact: 'agent-decisions.jsonl',
      persist: 'artifact',
    },
  },
  decisions: {
    store: null,
    legacy_readers: [],
    appliers: [],
    artifacts: [],
    policy: {
      zero_auto_adoption: true,
      exited_state_stages: [],
    },
  },
  staging: {
    modes: ['report', 'stage', 'apply'],
    gates: [],
    gate_adapters: [],
    install_order: [],
    lock_last: true,
    retain_failed: true,
  },
  delivery: {
    watchdog_workflow: null,
    refresh_workflow: null,
    branch_prefix: null,
    rearm: 'delete-stale-when-no-open-pr',
    draft_pr: true,
    labels: [],
    validation_workflows: [...DEFAULT_VALIDATION_WORKFLOWS],
    kill_switch_blocks_delivery: true,
  },
  ownership: {
    publication_outputs: [],
    sync: {
      master_to_dev: true,
      derived_paths: [],
      commands: [],
    },
  },
  observability: {
    run_report: 'production-run.json',
    retained_replay: null,
    rollback: 'close-pr',
  },
})

const CONDITIONAL_DEFAULTS = Object.freeze({
  source: {
    settlement: {
      branch_prefix: null,
      pr_label: null,
      kill_switch_var: null,
      pat_secret: null,
      refresh_delivery_token: 'github-token',
      private_token_envs: [],
      public_token_envs: [],
      drift_dir: null,
      refresh_dir: null,
      drift_artifact: null,
      refresh_artifact: null,
      test_command: null,
      evidence_dir: null,
      artifact_prefix: null,
    },
    sdk_source: {
      pin_semantics: 'per-watcher',
      pending: 'inline',
    },
  },
  translation: {
    secondary: {},
    overlay: {
      files: [],
      scope: 'summaries',
      provenance_required_keys: ['reviewed'],
    },
    gate: {
      report: 'pending-list',
      stage: 'fail-closed',
      apply: 'fail-closed',
      publish: 'fail-closed',
      pending_artifact: 'translation-pending.json',
    },
    future_scope: {},
    legacy_compat: true,
    legacy_seed: {
      locales: [],
      counts_as_reviewed: false,
    },
  },
})

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function cloneValue(value) {
  if (Array.isArray(value)) return value.map(cloneValue)
  if (isPlainObject(value)) {
    const out = {}
    for (const [key, entry] of Object.entries(value)) out[key] = cloneValue(entry)
    return out
  }
  return value
}

function applyDefaults(value, defaults) {
  if (value === undefined) return cloneValue(defaults)
  if (Array.isArray(value)) return cloneValue(value)
  if (isPlainObject(value) && isPlainObject(defaults)) {
    const out = cloneValue(value)
    for (const [key, fallback] of Object.entries(defaults)) {
      out[key] = key in out ? applyDefaults(out[key], fallback) : cloneValue(fallback)
    }
    return out
  }
  return cloneValue(value)
}

function fillIfPresent(target, key, defaults) {
  if (!isPlainObject(target) || !(key in target)) return
  target[key] = applyDefaults(target[key], defaults)
}

function deepFreeze(value) {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const entry of Object.values(value)) deepFreeze(entry)
    Object.freeze(value)
  }
  return value
}

function formatAjvErrors() {
  return (validate.errors ?? [])
    .map(error => `${error.instancePath || '/'} ${error.message}`)
    .join('; ')
}

function assertValidSchema(input, file = '<inline>') {
  if (!validate(input)) {
    throw new Error(`LANE_CONFIG_SCHEMA_INVALID: ${file}: ${formatAjvErrors()}`)
  }
  return input
}

/**
 * Validate + normalize a lane config from plain data. The caller's object is never mutated;
 * defaults are applied to a clone and the result is deep-frozen. Unknown fields fail closed via
 * the schema before any defaults are filled.
 */
function normalizeLaneConfig(input, {file = '<inline>'} = {}) {
  if (!isPlainObject(input)) throw new Error(`LANE_CONFIG_SCHEMA_INVALID: ${file}: root must be an object`)
  const raw = cloneValue(input)
  assertValidSchema(raw, file)

  const normalized = applyDefaults(raw, DEFAULTS)

  // Optional sections only receive their defaults when declared; a shared-docs config should
  // not grow an `sdk_source` or a lane without capabilities should not grow marker definitions.
  fillIfPresent(normalized.source, 'settlement', CONDITIONAL_DEFAULTS.source.settlement)
  fillIfPresent(normalized.source, 'sdk_source', CONDITIONAL_DEFAULTS.source.sdk_source)
  fillIfPresent(normalized.translation, 'gate', CONDITIONAL_DEFAULTS.translation.gate)
  fillIfPresent(normalized.translation, 'overlay', CONDITIONAL_DEFAULTS.translation.overlay)
  fillIfPresent(normalized.translation, 'future_scope', CONDITIONAL_DEFAULTS.translation.future_scope)
  fillIfPresent(normalized.translation, 'secondary', CONDITIONAL_DEFAULTS.translation.secondary)
  fillIfPresent(normalized.translation, 'legacy_seed', CONDITIONAL_DEFAULTS.translation.legacy_seed)

  // Shared-reference translation lanes are always fail-closed at publish while report may list
  // exact pending keys. A lane that declared shared-translation without a gate still normalizes
  // to that contract instead of silently dropping it.
  if (normalized.translation.pipeline === 'shared-translation' && !('gate' in normalized.translation)) {
    normalized.translation.gate = cloneValue(CONDITIONAL_DEFAULTS.translation.gate)
  }

  // Normalize gate shorthand (`- build`) into the object form the engine consumes.
  normalized.staging.gates = (normalized.staging.gates ?? []).map(gate => (
    typeof gate === 'string' ? {id: gate} : cloneValue(gate)
  ))

  if (isPlainObject(normalized.agent)) {
    normalized.agent.stages = (normalized.agent.stages ?? []).map(stage => {
      const next = cloneValue(stage)
      if (next.missing_key === undefined) next.missing_key = normalized.agent.missing_key ?? 'degrade'
      return next
    })
  }

  // D2 marker target defaults to the group's source repository when a lane declares
  // `markers.mode: propose-pr` without repeating the slug (schema: target_repository defaults
  // from the group's source.repository).
  const markerPolicy = normalized.capabilities?.upstream_contribution?.markers
  if (isPlainObject(markerPolicy) && markerPolicy.mode === 'propose-pr'
    && (markerPolicy.target_repository === null || markerPolicy.target_repository === undefined)
    && typeof normalized.source?.repository === 'string' && normalized.source.repository.trim() !== '') {
    markerPolicy.target_repository = normalized.source.repository
  }

  // Preserve the existing lane-registry fields as a single canonical value while keeping the
  // planning aliases (`delivery.branch_prefix`, `delivery.labels`) in sync when one side is set.
  const settlement = normalized.source.settlement
  if (isPlainObject(settlement)) {
    if (settlement.branch_prefix === null || settlement.branch_prefix === undefined) {
      if (typeof normalized.delivery.branch_prefix === 'string') settlement.branch_prefix = normalized.delivery.branch_prefix
    } else if (normalized.delivery.branch_prefix === null || normalized.delivery.branch_prefix === undefined) {
      normalized.delivery.branch_prefix = settlement.branch_prefix
    }
    if (settlement.pr_label === null || settlement.pr_label === undefined) {
      if (Array.isArray(normalized.delivery.labels) && normalized.delivery.labels.length > 0) {
        settlement.pr_label = normalized.delivery.labels[0]
      }
    } else if (Array.isArray(normalized.delivery.labels) && normalized.delivery.labels.length === 0) {
      normalized.delivery.labels = [settlement.pr_label]
    }
  }

  assertLaneConfigSemantics(normalized, file)
  return deepFreeze(normalized)
}

function assertLaneConfigSemantics(config, file) {
  const fail = message => {
    throw new Error(`LANE_CONFIG_SEMANTIC_INVALID: ${file}: ${message}`)
  }
  if (config.kind === 'generated-reference') {
    if (config.pages.model !== 'fragments-skeleton') fail('generated-reference lanes must use the fragments-skeleton page model')
    if (config.translation.pipeline !== 'shared-translation') fail('generated-reference lanes must use the shared-translation pipeline')
  }
  if (config.kind === 'shared-docs-manual') {
    if (config.pages.model !== 'manual-layout') fail('shared-docs-manual groups must use the manual-layout page model')
    if (config.translation.pipeline !== 'fetch-manual') fail('shared-docs-manual groups must keep the fetch-manual translation pipeline')
  }
  if (config.translation.primary !== undefined && !config.translation.locales.includes(config.translation.primary)) {
    fail(`translation.primary ${config.translation.primary} must appear in translation.locales`)
  }
  for (const marker of config.capabilities.markers) {
    try {
      new RegExp(marker.pattern)
    } catch (error) {
      fail(`capabilities.markers ${marker.id} has an invalid pattern: ${error.message}`)
    }
  }
  const adapter = config.capabilities.lexicon?.test_block_adapter
  if (adapter !== null && adapter !== undefined && adapter !== 'rust-cfg-test') {
    fail(`capabilities.lexicon.test_block_adapter ${JSON.stringify(adapter)} is not supported`)
  }
  // D2 capability policy: cloud-only content is never written upstream, and a propose-pr marker
  // mode is marker-only, human-approved and draft PR only.
  const contribution = config.capabilities.upstream_contribution
  if (contribution !== undefined) {
    if (contribution.content !== 'disabled') {
      fail('capabilities.upstream_contribution.content must be disabled; cloud-only content is never written upstream')
    }
    const markers = contribution.markers ?? {}
    if (markers.mode === 'propose-pr') {
      if (markers.marker_only !== true) fail('capabilities.upstream_contribution.markers.marker_only must be true when mode is propose-pr')
      if (markers.approval !== 'required') fail('capabilities.upstream_contribution.markers.approval must be required when mode is propose-pr')
      if (markers.draft_pr !== true) fail('capabilities.upstream_contribution.markers.draft_pr must be true when mode is propose-pr')
      if (typeof markers.target_repository !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/.test(markers.target_repository)) {
        fail('capabilities.upstream_contribution.markers.target_repository must be an owner/repo slug when mode is propose-pr')
      }
    }
  }
}

function parseLaneConfig(text, {file = '<inline>'} = {}) {
  let parsed
  try {
    parsed = yaml.load(text)
  } catch (error) {
    throw new Error(`LANE_CONFIG_YAML_INVALID: ${file}: ${error.message}`)
  }
  return normalizeLaneConfig(parsed, {file})
}

function loadLaneConfig(filePath, {repositoryRoot = REPOSITORY_ROOT, expectedId} = {}) {
  const absolute = path.isAbsolute(filePath) ? filePath : path.resolve(repositoryRoot, filePath)
  const text = fs.readFileSync(absolute, 'utf8')
  const config = parseLaneConfig(text, {file: filePath})
  if (expectedId !== undefined && config.id !== expectedId) {
    throw new Error(`LANE_CONFIG_SEMANTIC_INVALID: ${filePath}: id ${config.id} does not match expected ${expectedId}`)
  }
  return config
}

function laneConfigPath(id, {repositoryRoot = REPOSITORY_ROOT} = {}) {
  if (GENERATED_REFERENCE_LANE_IDS.includes(id)) {
    return path.join(repositoryRoot, 'packages', 'docs-tooling', 'src', 'reference', id, 'lane.yaml')
  }
  if (SHARED_DOCS_MANUAL_GROUP_IDS.includes(id)) {
    return path.join(repositoryRoot, 'shared-docs', id, 'lane.yaml')
  }
  throw new Error(`UPSTREAM_LANE_CONFIG_UNKNOWN: ${id}`)
}

function loadGeneratedLaneConfigs({repositoryRoot = REPOSITORY_ROOT} = {}) {
  const configs = {}
  for (const id of GENERATED_REFERENCE_LANE_IDS) {
    configs[id] = loadLaneConfig(laneConfigPath(id, {repositoryRoot}), {repositoryRoot, expectedId: id})
  }
  return deepFreeze(configs)
}

function loadAllLaneConfigs({repositoryRoot = REPOSITORY_ROOT} = {}) {
  const configs = {}
  for (const id of ALL_LANE_IDS) {
    configs[id] = loadLaneConfig(laneConfigPath(id, {repositoryRoot}), {repositoryRoot, expectedId: id})
  }
  return deepFreeze(configs)
}

/** Resolve the configured missing-model-key policy for one agent stage. Defaults to
 * `degrade` so advisory stages stay advisory unless a lane explicitly opts into fail. */
function resolveAgentMissingKeyPolicy(config, stageId) {
  if (!isPlainObject(config)) return 'degrade'
  const stage = Array.isArray(config.agent?.stages)
    ? config.agent.stages.find(entry => entry && entry.id === stageId)
    : undefined
  const policy = stage?.missing_key ?? config.agent?.missing_key ?? 'degrade'
  return policy === 'fail' ? 'fail' : 'degrade'
}

/** Read a lane.yaml next to a shared-docs group and resolve the stage policy. A missing
 * lane.yaml keeps the historical degrade default; a malformed one fails closed. */
function resolveMissingKeyPolicyForGroup(groupDir, stageId, {expectedId} = {}) {
  const file = path.join(path.resolve(groupDir), 'lane.yaml')
  if (!fs.existsSync(file)) return 'degrade'
  const config = loadLaneConfig(file, {expectedId: expectedId ?? path.basename(path.resolve(groupDir))})
  return resolveAgentMissingKeyPolicy(config, stageId)
}

module.exports = {
  ALL_LANE_IDS,
  DEFAULT_VALIDATION_WORKFLOWS,
  GENERATED_REFERENCE_LANE_IDS,
  LANE_SCHEMA,
  LANE_SCHEMA_PATH,
  SHARED_DOCS_MANUAL_GROUP_IDS,
  assertLaneConfigSemantics,
  deepFreeze,
  laneConfigPath,
  loadAllLaneConfigs,
  loadGeneratedLaneConfigs,
  loadLaneConfig,
  normalizeLaneConfig,
  parseLaneConfig,
  resolveAgentMissingKeyPolicy,
  resolveMissingKeyPolicyForGroup,
  validateLaneConfig: assertValidSchema,
}
