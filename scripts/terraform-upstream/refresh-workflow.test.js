'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const yaml = require('js-yaml')

const refreshSource = fs.readFileSync('.github/workflows/terraform-upstream-refresh.yml', 'utf8')
const refresh = yaml.load(refreshSource)

function stepNamed(job, name) {
  return job.steps.find(step => step.name === name)
}

test('the Terraform refresh workflow exposes the prose agent mode/max-items inputs, vars and shared provider chain', () => {
  const refreshJob = refresh.jobs.refresh
  const inputs = refresh.on.workflow_dispatch.inputs
  assert.equal(inputs.agent_mode.type, 'choice')
  assert.equal(inputs.agent_mode.default, 'default')
  assert.deepEqual(inputs.agent_mode.options, ['default', 'off', 'proposals', 'apply'])
  assert.equal(inputs.agent_max_items.type, 'string')
  assert.equal(inputs.agent_max_items.default, '')

  const resolver = stepNamed(refreshJob, 'Resolve the agent stage mode')
  assert.equal(resolver.id, 'agent')
  assert.equal(resolver.env.AGENT_MODE_INPUT, "${{ inputs.agent_mode || 'default' }}")
  assert.equal(resolver.env.AGENT_MODE_VAR, "${{ vars.TERRAFORM_UPSTREAM_AGENT_MODE || '' }}")
  assert.equal(resolver.env.AGENT_MAX_ITEMS_INPUT, "${{ inputs.agent_max_items || '' }}")
  assert.equal(resolver.env.AGENT_MAX_ITEMS_VAR, "${{ vars.TERRAFORM_UPSTREAM_AGENT_MAX_ITEMS || '' }}")
  assert.match(resolver.run, /''\|default\) mode="\$\{AGENT_MODE_VAR:-off\}"/)
  assert.match(resolver.run, /off\|proposals\|apply\)/)
  assert.doesNotMatch(resolver.run, /\$\{\{/)
  const steps = refreshJob.steps
  assert.ok(steps.indexOf(resolver) < steps.findIndex(step => step.name === 'Resolve and apply the pin bump'))

  const apply = stepNamed(refreshJob, 'Resolve and apply the pin bump')
  assert.equal(apply.env.TERRAFORM_UPSTREAM_AGENT_MODE, '${{ steps.agent.outputs.mode }}')
  assert.equal(apply.env.TERRAFORM_UPSTREAM_AGENT_MAX_ITEMS, '${{ steps.agent.outputs.max_items }}')
  assert.equal(apply.env.AGENTIC_PROVIDER_API_KEY, '${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}')
  assert.equal(apply.env.REST_UPSTREAM_AGENT_MODEL, '${{ vars.REST_UPSTREAM_AGENT_MODEL || vars.AGENTIC_TRANSLATION_MODEL }}')
  assert.equal(apply.env.REST_UPSTREAM_AGENT_BASE_URL, '${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}')
  assert.match(apply.run, /--agent-mode "\$\{TERRAFORM_UPSTREAM_AGENT_MODE:-off\}"/)
  assert.match(apply.run, /args\+=\(--agent-max-items "\$TERRAFORM_UPSTREAM_AGENT_MAX_ITEMS"\)/)
  assert.doesNotMatch(apply.run, /\$\{\{\s*inputs\./)
  // The stage defaults off unless the dispatch input or repo var enables it.
  assert.match(resolver.run, /mode="\$\{AGENT_MODE_VAR:-off\}"/)

  const upload = stepNamed(refreshJob, 'Upload refresh evidence')
  assert.equal(upload.with.path, 'tmp/terraform-upstream-refresh')
  assert.equal(upload.with['retention-days'], 14)
  // The D6 provider chain stays the shared REST/translation chain; no lane-private credential is added.
  assert.doesNotMatch(refreshSource, /secrets\.TERRAFORM_UPSTREAM_AGENT/)
})

test('the Terraform refresh script parses the agent mode, limits and replay artifact flags', () => {
  const {parseArgs} = require('./refresh')
  const parsed = parseArgs([
    '--agent-mode', 'apply',
    '--agent-max-items', '9',
    '--agent-deadline-ms', '12000',
    '--agent-decisions', 'tmp/terraform-upstream-refresh/agent-decisions.jsonl',
    '--translation-locales', 'zh-CN,ja-JP',
  ])
  assert.equal(parsed.agentMode, 'apply')
  assert.equal(parsed.agentMaxItems, '9')
  assert.equal(parsed.agentDeadlineMs, '12000')
  assert.equal(parsed.agentDecisions, 'tmp/terraform-upstream-refresh/agent-decisions.jsonl')
  assert.equal(parsed.translationLocales, 'zh-CN,ja-JP')
})

test('PR-11 (H14): translation locales resolve from the lane config with an explicit per-run override', () => {
  const {resolveTranslationLocales, DEFAULT_TRANSLATION_LOCALES} = require('./refresh')
  // The committed lane default stays zh-CN-only.
  assert.deepEqual(DEFAULT_TRANSLATION_LOCALES, ['zh-CN'])
  const zhOnlyLane = {translation: {locales: ['zh-CN']}}
  assert.deepEqual(resolveTranslationLocales({laneConfig: zhOnlyLane}), ['zh-CN'])
  // Adding ja-JP to the lane config is the activation: the same refresh run
  // processes both locales.
  const jaLane = {translation: {locales: ['zh-CN', 'ja-JP']}}
  assert.deepEqual(resolveTranslationLocales({laneConfig: jaLane}), ['zh-CN', 'ja-JP'])
  // A per-run flag overrides the lane for exactly one run.
  assert.deepEqual(resolveTranslationLocales({flag: 'zh-CN', laneConfig: jaLane}), ['zh-CN'])
  assert.deepEqual(resolveTranslationLocales({flag: ' zh-CN, ja-JP ', laneConfig: zhOnlyLane}), ['zh-CN', 'ja-JP'])
  // A missing/unreadable lane config degrades to the committed default…
  assert.deepEqual(resolveTranslationLocales({laneConfig: null}), ['zh-CN'])
  assert.deepEqual(resolveTranslationLocales({}), ['zh-CN'])
  // …while unknown locales or a dropped primary fail closed.
  assert.throws(() => resolveTranslationLocales({flag: 'zh-CN,fr-FR'}), /TERRAFORM_TRANSLATION_LOCALES_INVALID/)
  assert.throws(() => resolveTranslationLocales({laneConfig: {translation: {locales: ['ja-JP']}}}), /zh-CN is the primary locale/)
})
