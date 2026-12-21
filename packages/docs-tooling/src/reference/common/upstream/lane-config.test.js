'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const {
  ALL_LANE_IDS,
  GENERATED_REFERENCE_LANE_IDS,
  LANE_SCHEMA,
  SHARED_DOCS_MANUAL_GROUP_IDS,
  laneConfigPath,
  loadAllLaneConfigs,
  loadGeneratedLaneConfigs,
  normalizeLaneConfig,
  parseLaneConfig,
  resolveAgentMissingKeyPolicy,
  resolveMissingKeyPolicyForGroup,
} = require('./lane-config')
const {LANE_CONFIGS, LANES, projectLaneRegistryEntry} = require('./lanes')

const ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..')

function rawConfig(file) {
  return yaml.load(fs.readFileSync(path.join(ROOT, file), 'utf8'))
}

function mutateAtPath(root, segments, value) {
  let current = root
  for (const segment of segments.slice(0, -1)) current = current[segment]
  current[segments.at(-1)] = value
}

test('all ten declared lane configs load, validate and keep the current kind and paths', () => {
  assert.deepEqual(ALL_LANE_IDS, [...GENERATED_REFERENCE_LANE_IDS, ...SHARED_DOCS_MANUAL_GROUP_IDS])
  const configs = loadAllLaneConfigs()
  assert.deepEqual(Object.keys(configs), [...ALL_LANE_IDS])
  const packageScripts = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts

  for (const id of GENERATED_REFERENCE_LANE_IDS) {
    const config = configs[id]
    assert.equal(config.id, id)
    assert.equal(config.kind, 'generated-reference')
    assert.equal(config.pages.model, 'fragments-skeleton')
    assert.equal(config.translation.pipeline, 'shared-translation')
    assert.equal(config.source.adapter.length > 0, true, id)
    assert.equal(fs.existsSync(path.join(ROOT, config.source.pin.file)), true, `${id}: pin file`)
    assert.equal(fs.existsSync(path.join(ROOT, '.github/workflows', config.delivery.watchdog_workflow)), true, `${id}: watchdog workflow`)
    assert.equal(fs.existsSync(path.join(ROOT, '.github/workflows', config.delivery.refresh_workflow)), true, `${id}: refresh workflow`)
    assert.equal(config.delivery.branch_prefix, config.source.settlement.branch_prefix, `${id}: branch prefix stays canonical`)
    assert.equal(config.delivery.labels.includes(config.source.settlement.pr_label), true, `${id}: pr label`)
    for (const file of config.translation.overlay?.files ?? []) {
      assert.equal(fs.existsSync(path.join(ROOT, file)), true, `${id}: overlay ${file}`)
    }
    const scriptName = config.source.settlement.test_command.replace(/^pnpm (?:run )?/, '')
    assert.equal(typeof packageScripts[scriptName], 'string', `${id}: test command`)
  }

  for (const id of SHARED_DOCS_MANUAL_GROUP_IDS) {
    const config = configs[id]
    assert.equal(config.id, id)
    assert.equal(config.kind, 'shared-docs-manual')
    assert.equal(config.pages.model, 'manual-layout')
    assert.equal(config.translation.pipeline, 'fetch-manual')
    assert.equal(config.source.adapter, 'shared-docs-git-docs')
    assert.equal(fs.existsSync(path.join(ROOT, config.source.pin.file)), true, `${id}: lock`)
    assert.equal(fs.existsSync(path.join(ROOT, config.pages.manual_config)), true, `${id}: manual config`)
    assert.equal(fs.existsSync(path.join(ROOT, config.source.sdk_source.config)), true, `${id}: cloud-source config`)
    assert.equal(fs.existsSync(path.join(ROOT, config.source.sdk_source.lock)), true, `${id}: cloud-source lock`)
    assert.equal(fs.existsSync(path.join(ROOT, config.capabilities.lexicon.file)), true, `${id}: lexicon file`)
    assert.equal(fs.existsSync(path.join(ROOT, '.github/workflows', config.delivery.refresh_workflow)), true, `${id}: refresh workflow`)
    assert.equal(config.capabilities.markers.length > 0, true, `${id}: markers`)
    assert.equal(config.capabilities.discovery.report_truncation, true, `${id}: truncation reporting`)
    assert.equal(config.capabilities.upstream_contribution.content, 'disabled', `${id}: upstream content`)
    assert.equal(config.capabilities.upstream_contribution.markers.mode, 'propose-pr', `${id}: marker mode`)
    assert.equal(config.decisions.policy.zero_auto_adoption, true, `${id}: zero auto adoption`)
    assert.equal(config.staging.lock_last, true, `${id}: lock last`)
    assert.equal(config.delivery.draft_pr, true, `${id}: draft pr`)
    for (const reader of config.decisions.legacy_readers) {
      assert.equal(fs.existsSync(path.join(ROOT, reader)), true, `${id}: legacy reader ${reader}`)
    }
  }

  assert.deepEqual(loadGeneratedLaneConfigs(), Object.fromEntries(GENERATED_REFERENCE_LANE_IDS.map(id => [id, configs[id]])))
})

test('unknown fields fail closed at every schema level', () => {
  const baseFile = 'shared-docs/python/lane.yaml'
  const paths = [
    [],
    ['source'],
    ['source', 'pin'],
    ['source', 'sdk_source'],
    ['source', 'settlement'],
    ['capabilities'],
    ['capabilities', 'markers', 0],
    ['capabilities', 'lexicon'],
    ['capabilities', 'discovery'],
    ['capabilities', 'upstream_contribution'],
    ['capabilities', 'upstream_contribution', 'markers'],
    ['pages'],
    ['translation'],
    ['translation', 'gate'],
    ['agent'],
    ['agent', 'stages', 0],
    ['agent', 'limits'],
    ['agent', 'replay'],
    ['decisions'],
    ['decisions', 'policy'],
    ['staging'],
    ['staging', 'gates', 0],
    ['delivery'],
    ['ownership'],
    ['ownership', 'sync'],
    ['observability'],
  ]
  for (const segments of paths) {
    // The python lane uses fetch-manual translation (no gate); validate the generated-lane
    // translation.gate shape against the real REST config.
    const file = segments[0] === 'translation' && segments[1] === 'gate'
      ? 'packages/docs-tooling/src/reference/rest/lane.yaml'
      : baseFile
    const raw = rawConfig(file)
    if (segments.length === 0) raw.__unknown__ = true
    else mutateAtPath(raw, [...segments, '__unknown__'], true)
    assert.throws(
      () => normalizeLaneConfig(raw, {file}),
      /LANE_CONFIG_SCHEMA_INVALID:.*additional properties/,
      `unknown field at ${segments.join('.') || '<root>'}`,
    )
  }
  assert.equal(LANE_SCHEMA.additionalProperties, false)

  const raw = rawConfig(baseFile)
  raw.source.settlement.extra = 'nope'
  assert.throws(() => normalizeLaneConfig(raw, {file: `${baseFile}#unknown`}), /LANE_CONFIG_SCHEMA_INVALID/)
})

test('schema rejects bad values and semantic mismatches', () => {
  assert.throws(() => parseLaneConfig('schema_version: 2\n', {file: 'bad.yaml'}), /LANE_CONFIG_SCHEMA_INVALID/)
  assert.throws(() => parseLaneConfig('not: [valid', {file: 'bad.yaml'}), /LANE_CONFIG_YAML_INVALID/)

  const raw = rawConfig('packages/docs-tooling/src/reference/rest/lane.yaml')
  raw.source.pin.semantics = 'whenever'
  assert.throws(() => normalizeLaneConfig(raw, {file: 'bad-pin.yaml'}), /LANE_CONFIG_SCHEMA_INVALID/)

  const mismatch = rawConfig('packages/docs-tooling/src/reference/rest/lane.yaml')
  mismatch.pages.model = 'manual-layout'
  assert.throws(() => normalizeLaneConfig(mismatch, {file: 'bad-kind.yaml'}), /LANE_CONFIG_SEMANTIC_INVALID/)

  const marker = rawConfig('shared-docs/python/lane.yaml')
  marker.capabilities.markers[0].pattern = '['
  assert.throws(() => normalizeLaneConfig(marker, {file: 'bad-marker.yaml'}), /LANE_CONFIG_SEMANTIC_INVALID/)

  const primary = rawConfig('shared-docs/python/lane.yaml')
  primary.translation.primary = 'ja-JP'
  primary.translation.locales = ['zh-CN']
  assert.throws(() => normalizeLaneConfig(primary, {file: 'bad-primary.yaml'}), /LANE_CONFIG_SEMANTIC_INVALID/)
})

test('normalization applies documented defaults without mutating the caller or leaving unknowns', () => {
  const input = {
    schema_version: 1,
    id: 'demo',
    kind: 'generated-reference',
    display_name: 'Demo',
    source: {
      adapter: 'rest-openapi-track',
      pin: {file: 'demo-lock.json', semantics: 'per-source'},
    },
    pages: {model: 'fragments-skeleton'},
    translation: {pipeline: 'shared-translation', locales: ['zh-CN']},
    staging: {gates: ['build']},
  }
  const snapshot = structuredClone(input)
  const normalized = normalizeLaneConfig(input, {file: 'demo.yaml'})
  assert.deepEqual(input, snapshot, 'normalize must not mutate caller input')
  assert.equal(Object.isFrozen(normalized), true)
  assert.equal(Object.isFrozen(normalized.delivery), true)

  assert.equal(normalized.owner, 'docs-team')
  assert.equal(normalized.source.pin.pending, 'inline')
  assert.equal(normalized.capabilities.lexicon.file, 'packages/docs-tooling/src/shared-docs/core/cloud-param-lexicon.yaml')
  assert.equal(normalized.capabilities.upstream_contribution.content, 'disabled')
  assert.equal(normalized.capabilities.upstream_contribution.markers.mode, 'disabled')
  assert.equal(normalized.translation.primary, 'zh-CN')
  assert.deepEqual(normalized.translation.gate, {
    report: 'pending-list',
    stage: 'fail-closed',
    apply: 'fail-closed',
    publish: 'fail-closed',
    pending_artifact: 'translation-pending.json',
  })
  assert.equal(normalized.agent.runtime, 'shared')
  assert.equal(normalized.agent.default_mode, 'off')
  assert.equal(normalized.agent.limits.max_items, 60)
  assert.equal(normalized.agent.limits.deadline_ms, 1800000)
  assert.equal(normalized.agent.limits.overflow, 'process-partial-with-pending')
  assert.equal(normalized.agent.replay.persist, 'artifact')
  assert.equal(normalized.decisions.policy.zero_auto_adoption, true)
  assert.deepEqual(normalized.staging.modes, ['report', 'stage', 'apply'])
  assert.deepEqual(normalized.staging.gates, [{id: 'build'}])
  assert.equal(normalized.staging.lock_last, true)
  assert.equal(normalized.staging.retain_failed, true)
  assert.equal(normalized.delivery.rearm, 'delete-stale-when-no-open-pr')
  assert.equal(normalized.delivery.draft_pr, true)
  assert.deepEqual(normalized.delivery.validation_workflows, ['site-validation.yml', 'shared-docs-validate.yml', 'localized-docs-validate.yml'])
  assert.equal(normalized.delivery.kill_switch_blocks_delivery, true)
  assert.equal(normalized.ownership.sync.master_to_dev, true)
  assert.equal(normalized.observability.run_report, 'production-run.json')
  assert.equal(normalized.observability.rollback, 'close-pr')
})

test('generated lane projection equals the historical hard-coded registry fields', () => {
  const legacy = {
    rest: {
      id: 'rest',
      displayName: 'REST',
      watchdogWorkflow: 'rest-upstream-drift-watchdog.yml',
      refreshWorkflow: 'rest-upstream-refresh.yml',
      lockPath: 'packages/docs-tooling/src/reference/rest/meta/upstream/rest-upstream-lock.json',
      lockApiPath: 'packages/docs-tooling/src/reference/rest/meta/upstream/rest-upstream-lock.json',
      branchPrefix: 'rest-upstream-refresh',
      prLabel: 'rest-upstream-refresh',
      killSwitchVar: 'REST_UPSTREAM_AUTO_REFRESH_DISABLED',
      patSecret: 'REST_UPSTREAM_REFRESH_PAT',
      refreshDeliveryToken: 'github-token',
      privateTokenEnvs: ['REST_UPSTREAM_GITHUB_TOKEN', 'PRODUCT_DOC_LINKS_GITHUB_TOKEN'],
      publicTokenEnvs: ['REST_UPSTREAM_PUBLIC_GITHUB_TOKEN', 'GITHUB_TOKEN'],
      driftDir: 'tmp/rest-upstream-watchdog',
      refreshDir: 'tmp/rest-upstream-refresh',
      driftArtifact: 'rest-upstream-drift',
      refreshArtifact: 'rest-upstream-refresh',
      testCommand: 'pnpm test:rest-upstream',
    },
    cli: {
      id: 'cli',
      displayName: 'CLI',
      watchdogWorkflow: 'cli-upstream-drift-watchdog.yml',
      refreshWorkflow: 'cli-upstream-refresh.yml',
      lockPath: 'packages/docs-tooling/src/reference/cli/meta/upstream/cli-upstream-lock.json',
      lockApiPath: 'packages/docs-tooling/src/reference/cli/meta/upstream/cli-upstream-lock.json',
      branchPrefix: 'cli-upstream-refresh',
      prLabel: 'cli-upstream-refresh',
      killSwitchVar: 'CLI_UPSTREAM_AUTO_REFRESH_DISABLED',
      patSecret: 'REST_UPSTREAM_REFRESH_PAT',
      refreshDeliveryToken: 'github-token',
      privateTokenEnvs: ['CLI_UPSTREAM_GITHUB_TOKEN', 'REST_UPSTREAM_GITHUB_TOKEN', 'PRODUCT_DOC_LINKS_GITHUB_TOKEN'],
      publicTokenEnvs: ['GITHUB_TOKEN'],
      driftDir: 'tmp/cli-upstream-watchdog',
      refreshDir: 'tmp/cli-upstream-refresh',
      driftArtifact: 'cli-upstream-drift',
      refreshArtifact: 'cli-upstream-refresh',
      testCommand: 'pnpm test:cli-upstream',
    },
    terraform: {
      id: 'terraform',
      displayName: 'Terraform',
      watchdogWorkflow: 'terraform-upstream-drift-watchdog.yml',
      refreshWorkflow: 'terraform-upstream-refresh.yml',
      lockPath: 'packages/docs-tooling/src/reference/terraform/meta/upstream/terraform-upstream-lock.json',
      lockApiPath: 'packages/docs-tooling/src/reference/terraform/meta/upstream/terraform-upstream-lock.json',
      branchPrefix: 'terraform-upstream-refresh',
      prLabel: 'terraform-upstream-refresh',
      killSwitchVar: 'TERRAFORM_UPSTREAM_AUTO_REFRESH_DISABLED',
      patSecret: 'REST_UPSTREAM_REFRESH_PAT',
      refreshDeliveryToken: 'github-token',
      privateTokenEnvs: [],
      publicTokenEnvs: ['TERRAFORM_UPSTREAM_GITHUB_TOKEN', 'GITHUB_TOKEN'],
      driftDir: 'tmp/terraform-upstream-watchdog',
      refreshDir: 'tmp/terraform-upstream-refresh',
      driftArtifact: 'terraform-upstream-drift',
      refreshArtifact: 'terraform-upstream-refresh',
      testCommand: 'pnpm test:terraform-upstream',
    },
    'cloud-sdk': {
      id: 'cloud-sdk',
      displayName: 'Cloud SDK',
      watchdogWorkflow: 'cloud-sdk-upstream-drift-watchdog.yml',
      refreshWorkflow: 'cloud-sdk-upstream-refresh.yml',
      lockPath: 'packages/docs-tooling/src/reference/cloud-sdk/meta/upstream/cloud-sdk-upstream-lock.json',
      lockApiPath: 'packages/docs-tooling/src/reference/cloud-sdk/meta/upstream/cloud-sdk-upstream-lock.json',
      branchPrefix: 'cloud-sdk-upstream-refresh',
      prLabel: 'cloud-sdk-upstream-refresh',
      killSwitchVar: 'CLOUD_SDK_UPSTREAM_AUTO_REFRESH_DISABLED',
      patSecret: 'REST_UPSTREAM_REFRESH_PAT',
      refreshDeliveryToken: 'github-token',
      privateTokenEnvs: ['CLOUD_SDK_UPSTREAM_GITHUB_TOKEN', 'REST_UPSTREAM_GITHUB_TOKEN', 'PRODUCT_DOC_LINKS_GITHUB_TOKEN'],
      publicTokenEnvs: ['GITHUB_TOKEN'],
      driftDir: 'tmp/cloud-sdk-upstream-watchdog',
      refreshDir: 'tmp/cloud-sdk-upstream-refresh',
      driftArtifact: 'cloud-sdk-upstream-drift',
      refreshArtifact: 'cloud-sdk-upstream-refresh',
      testCommand: 'pnpm test:cloud-sdk-upstream',
    },
  }
  assert.deepEqual(Object.keys(LANES), GENERATED_REFERENCE_LANE_IDS)
  for (const [id, expected] of Object.entries(legacy)) {
    assert.deepEqual(LANES[id], expected, id)
    assert.equal(Object.isFrozen(LANES[id]), true, id)
  }
})

test('registry projection follows lane.yaml and fails closed on incomplete settlement', () => {
  const clone = structuredClone(LANE_CONFIGS.cli)
  clone.display_name = 'CLI Renamed'
  clone.delivery.refresh_workflow = 'cli-upstream-refresh-v2.yml'
  clone.source.settlement.branch_prefix = 'cli-upstream-refresh-v2'
  const projected = projectLaneRegistryEntry(clone)
  assert.equal(projected.displayName, 'CLI Renamed')
  assert.equal(projected.refreshWorkflow, 'cli-upstream-refresh-v2.yml')
  assert.equal(projected.branchPrefix, 'cli-upstream-refresh-v2')

  const incomplete = structuredClone(LANE_CONFIGS.rest)
  delete incomplete.source.settlement
  assert.throws(() => projectLaneRegistryEntry(incomplete), /UPSTREAM_LANE_CONFIG_FIELD_MISSING/)
})

test('laneConfigPath resolves every declared config under its documented root', () => {
  for (const id of GENERATED_REFERENCE_LANE_IDS) {
    assert.equal(fs.existsSync(laneConfigPath(id)), true, id)
    assert.match(laneConfigPath(id), new RegExp(`/packages/docs-tooling/src/reference/${id}/lane\\.yaml$`))
  }
  for (const id of SHARED_DOCS_MANUAL_GROUP_IDS) {
    assert.equal(fs.existsSync(laneConfigPath(id)), true, id)
    assert.match(laneConfigPath(id), new RegExp(`/shared-docs/${id}/lane\\.yaml$`))
  }
  assert.throws(() => laneConfigPath('guides'), /UPSTREAM_LANE_CONFIG_UNKNOWN/)
})


test('agent missing_key policy resolves from lane.yaml with degrade default and fail-closed malformed config', () => {
  const config = loadAllLaneConfigs().node
  assert.equal(resolveAgentMissingKeyPolicy(config, 'manual-decide'), 'degrade')
  assert.equal(resolveAgentMissingKeyPolicy(config, 'cloud-propose'), 'degrade')
  const failConfig = structuredClone(config)
  failConfig.agent.missing_key = 'fail'
  assert.equal(resolveAgentMissingKeyPolicy(failConfig, 'unknown-stage'), 'fail')
  failConfig.agent.stages[0].missing_key = 'degrade'
  assert.equal(resolveAgentMissingKeyPolicy(failConfig, failConfig.agent.stages[0].id), 'degrade')

  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'lane-config-policy-'))
  try {
    assert.equal(resolveMissingKeyPolicyForGroup(dir, 'cloud-propose', {expectedId: 'node'}), 'degrade')
    fs.writeFileSync(path.join(dir, 'lane.yaml'), fs.readFileSync(path.join(ROOT, 'shared-docs/node/lane.yaml'), 'utf8').replaceAll('missing_key: degrade', 'missing_key: fail'))
    assert.equal(resolveMissingKeyPolicyForGroup(dir, 'cloud-propose', {expectedId: 'node'}), 'fail')
    fs.writeFileSync(path.join(dir, 'lane.yaml'), 'schema_version: 1\n__unknown__: true\n')
    assert.throws(() => resolveMissingKeyPolicyForGroup(dir, 'cloud-propose', {expectedId: 'node'}), /LANE_CONFIG/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('enforces D2 upstream contribution policy and supported test block adapters', () => {
  const baseFile = 'shared-docs/python/lane.yaml'

  const advisory = rawConfig(baseFile)
  advisory.capabilities.upstream_contribution.markers.approval = 'advisory'
  assert.throws(() => normalizeLaneConfig(advisory, {file: baseFile}),
    /LANE_CONFIG_SEMANTIC_INVALID:.*approval must be required when mode is propose-pr/)

  const markerOnly = rawConfig(baseFile)
  markerOnly.capabilities.upstream_contribution.markers.marker_only = false
  assert.throws(() => normalizeLaneConfig(markerOnly, {file: baseFile}),
    /LANE_CONFIG_SEMANTIC_INVALID:.*marker_only must be true when mode is propose-pr/)

  const draftPr = rawConfig(baseFile)
  draftPr.capabilities.upstream_contribution.markers.draft_pr = false
  assert.throws(() => normalizeLaneConfig(draftPr, {file: baseFile}),
    /LANE_CONFIG_SEMANTIC_INVALID:.*draft_pr must be true when mode is propose-pr/)

  const target = rawConfig(baseFile)
  target.capabilities.upstream_contribution.markers.target_repository = 'milvus-io'
  assert.throws(() => normalizeLaneConfig(target, {file: baseFile}),
    /LANE_CONFIG_SEMANTIC_INVALID:.*target_repository must be an owner\/repo slug/)

  const defaultTarget = rawConfig(baseFile)
  delete defaultTarget.capabilities.upstream_contribution.markers.target_repository
  assert.equal(normalizeLaneConfig(defaultTarget, {file: baseFile})
    .capabilities.upstream_contribution.markers.target_repository, 'milvus-io/web-content')

  const content = rawConfig(baseFile)
  content.capabilities.upstream_contribution.content = 'enabled'
  assert.throws(() => normalizeLaneConfig(content, {file: baseFile}), /LANE_CONFIG_SCHEMA_INVALID/)

  const adapter = rawConfig(baseFile)
  adapter.capabilities.lexicon.test_block_adapter = 'go-inline'
  assert.throws(() => normalizeLaneConfig(adapter, {file: baseFile}),
    /LANE_CONFIG_SEMANTIC_INVALID:.*test_block_adapter/)

  const configs = loadAllLaneConfigs()
  for (const id of SHARED_DOCS_MANUAL_GROUP_IDS) {
    const config = configs[id]
    const pattern = config.capabilities.markers.map(marker => marker.pattern).join('|')
    assert.ok(new RegExp(pattern, 'i').test('Zilliz Cloud-only'), id)
    assert.ok(new RegExp(pattern, 'i').test('Zilliz Cloud only'), id)
    assert.ok(new RegExp(pattern, 'i').test('@zillizCloudOnly'), id)
    assert.ok(config.capabilities.lexicon.test_file_globs.length > 0, `${id}: test globs`)
  }
  assert.equal(configs.rust.capabilities.lexicon.test_block_adapter, 'rust-cfg-test')
  assert.ok(configs.go.capabilities.lexicon.test_file_globs.includes('**/*_test.go'))
  assert.ok(configs.python.capabilities.lexicon.test_file_globs.includes('**/test_*.py'))
  assert.ok(configs.java.capabilities.lexicon.test_file_globs.includes('**/*Test.java'))
})

test('curation.english defaults to off and rejects unknown fields fail-closed', () => {
  const configs = loadAllLaneConfigs()
  for (const config of Object.values(configs)) {
    assert.equal(config.curation.english.mode, 'off')
    assert.equal(config.curation.english.candidate_set, 'new-or-changed')
    assert.deepEqual(config.curation.english.paths, [])
  }
  const cloudSdk = rawConfig('packages/docs-tooling/src/reference/cloud-sdk/lane.yaml')
  assert.equal(cloudSdk.curation.english.mode_var, 'CLOUD_SDK_ENGLISH_POLISH_MODE')
  assert.equal(cloudSdk.curation.english.proposal_overlay.schema.endsWith('cloud-sdk-english-proposals.schema.json'), true)
  const unknownTop = rawConfig('packages/docs-tooling/src/reference/cloud-sdk/lane.yaml')
  unknownTop.curation.english.__unknown__ = true
  assert.throws(() => normalizeLaneConfig(unknownTop, {file: 'cloud-sdk/lane.yaml'}), /LANE_CONFIG_SCHEMA_INVALID/)
  const unknownOverlay = rawConfig('packages/docs-tooling/src/reference/cloud-sdk/lane.yaml')
  unknownOverlay.curation.english.proposal_overlay.__unknown__ = true
  assert.throws(() => normalizeLaneConfig(unknownOverlay, {file: 'cloud-sdk/lane.yaml'}), /LANE_CONFIG_SCHEMA_INVALID/)
  const badSelection = rawConfig('packages/docs-tooling/src/reference/cloud-sdk/lane.yaml')
  badSelection.curation.english.candidate_set = 'everything'
  assert.throws(() => normalizeLaneConfig(badSelection, {file: 'cloud-sdk/lane.yaml'}), /LANE_CONFIG_SCHEMA_INVALID/)
})
