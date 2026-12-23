'use strict'

const assert = require('node:assert/strict')
const {spawnSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')
const {buildFetchPublicationSelection, FETCH_UNIT_KEYS} = require('./fetch-publication-selection')

const root = path.resolve(__dirname, '../..')
const load = name => yaml.load(fs.readFileSync(path.join(root, '.github/workflows', name), 'utf8'))
const ordinary = load('fetch-docs.yml')
const byId = (workflow, id) => workflow.jobs.prepare.steps.find(step => step.id === id)
const bash = (script, env) => spawnSync('/bin/bash', ['--noprofile', '--norc', '-euo', 'pipefail', '-c', script],
  {cwd: root, encoding: 'utf8', env: {PATH: process.env.PATH, ...env}})

function temporaryDirectory(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fetch-guides-mode-'))
  t.after(() => fs.rmSync(directory, {recursive: true, force: true}))
  return directory
}

// Execute the workflow's actual preflight through the input checks, without Git or a remote.
function preflight(workflow, overrides = {}) {
  const refs = byId(workflow, 'refs')
  const end = refs.run.indexOf('git check-ref-format')
  assert.ok(end > 0 && end < refs.run.indexOf('git fetch'))
  return bash(refs.run.slice(0, end), {
    GUIDES_PUBLISH_MODE: 'git', TARGET_BRANCH: 'dev', SELECTED_GROUP: 'guides', PUBLISH: 'true',
    MEDIA_UPLOAD_MODE: 'write', EXECUTION_MODE: 'artifact', PAGES: 'page', SITE: 'both',
    RETENTION_DAYS: '3', RUN_TRANSLATIONS: 'false', GITHUB_OUTPUT: '/dev/null', ...overrides,
  })
}

function selection(selectedGroup, publish = true, targetBranch = 'dev') {
  return buildFetchPublicationSelection({
    selectedGroup, publish, targetBranch, runId: 123, runAttempt: 1, runTranslations: false,
    repository: 'zilliztech/zdoc', toolingSha: 'a'.repeat(40), initialTargetSha: 'b'.repeat(40),
    sourceBaselineSha: 'b'.repeat(40),
  })
}

test('Git TOC sends no source credentials in either site and Feishu rollback keeps its explicit bindings', () => {
  const workflow = load('_fetch-guides-sources.yml')
  const credentials = ['APP_ID', 'APP_SECRET', 'SPACE_ID', 'FIGMA_API_KEY', 'MODEL_API_KEY']
  for (const name of ['produce_guides_sources', 'produce_zh_guides_sources']) {
    const job = ordinary.jobs[name]
    for (const key of credentials) {
      assert.equal(job.secrets[key], `\${{ needs.prepare.outputs.guides_toc_source == 'feishu' && secrets.${key} || '' }}`)
      assert.equal(workflow.on.workflow_call.secrets[key].required, false)
    }
    assert.equal(job.with.guides_toc_source, '${{ needs.prepare.outputs.guides_toc_source }}')
  }
  assert.equal(ordinary.jobs.produce_sdk_reference.secrets.APP_ID, '${{ secrets.APP_ID }}')
  assert.equal(ordinary.jobs.monitor_docs_progress.secrets.APP_SECRET, '${{ secrets.APP_SECRET }}')
})

test('Guides credential preflight rejects leaks and missing Feishu access before checkout', () => {
  const guard = load('_fetch-guides-sources.yml').jobs.fetch.steps[0]
  assert.equal(guard.id, 'source_credentials')
  const keys = ['APP_ID', 'APP_SECRET', 'SPACE_ID', 'FIGMA_API_KEY', 'MODEL_API_KEY']
  for (const key of keys) assert.equal(guard.env['HAS_' + key], `\${{ secrets.${key} != '' }}`)
  const check = (source, supplied) => bash(guard.run, {
    GUIDES_TOC_SOURCE: source, ...Object.fromEntries(keys.map(key => ['HAS_' + key, String(supplied.includes(key))])),
  })
  assert.equal(check('git', []).status, 0)
  for (const key of keys) assert.equal(check('git', [key]).status, 2)
  assert.equal(check('feishu', keys).status, 0)
  assert.equal(check('feishu', keys.slice(0, 3)).status, 0)
  for (const key of keys.slice(0, 3)) assert.equal(check('feishu', keys.filter(k => k !== key)).status, 2)
  for (const mode of ['GIT', 'default', '', 'bad']) assert.equal(check(mode, []).status, 2)
})

test('the Fetch entry point defaults to fetch and rejects invalid owner names before resolving refs', () => {
  assert.equal(ordinary.env.GUIDES_PUBLISH_MODE, "${{ vars.GUIDES_PUBLISH_MODE || 'fetch' }}")
  assert.equal(ordinary.on.workflow_dispatch.inputs.guides_publish_mode, undefined)
  for (const mode of ['fetch', 'shadow']) assert.equal(preflight(ordinary, {GUIDES_PUBLISH_MODE: mode}).status, 0)
  for (const mode of ['GIT', 'git ', 'unknown']) {
    const result = preflight(ordinary, {GUIDES_PUBLISH_MODE: mode, PUBLISH: 'false'})
    assert.equal(result.status, 2)
    assert.match(result.stderr, /Invalid GUIDES_PUBLISH_MODE/)
  }
  assert.equal(preflight(ordinary, {PUBLISH: 'false', MEDIA_UPLOAD_MODE: 'skip'}).status, 0)
})

test('Git ownership blocks ordinary and mixed Guides writes regardless of TOC or tooling override', () => {
  for (const group of ['guides', 'guides,java', 'rust, guides ,rest', ',guides,,', 'guides,guides']) {
    const result = preflight(ordinary, {SELECTED_GROUP: group, GUIDES_TOC_SOURCE_INPUT: 'feishu',
      FORCE_FULL_FETCH: 'true', TOOLING_REF: 'a'.repeat(40)})
    assert.equal(result.status, 2, group)
    assert.match(result.stderr, /Git publisher owns Guides/)
  }
  assert.equal(preflight(ordinary, {SELECTED_GROUP: 'python,\nselected_group=all'}).status, 2)
  assert.equal(preflight(ordinary, {TARGET_BRANCH: 'isolated'}).status, 0)
  assert.equal(preflight(ordinary, {SELECTED_GROUP: 'java,python'}).status, 0)
})

test('Git all keeps every Reference publication unit in the matrix and immutable selection', t => {
  const sdk = byId(ordinary, 'sdk_groups')
  const effectiveGroup = '${{ steps.sdk_groups.outputs.selected_group }}'
  assert.equal(ordinary.jobs.prepare.outputs.selected_group, effectiveGroup)
  for (const id of ['translation_units', 'publication_selection']) assert.equal(byId(ordinary, id).env.SELECTED_GROUP, effectiveGroup)
  assert.equal(sdk.env.SELECTED_GROUP, '${{ steps.refs.outputs.selected_group }}')
  assert.equal(sdk.env.PUBLISH, '${{ steps.refs.outputs.publish }}')
  assert.equal(sdk.env.TARGET_BRANCH, '${{ steps.refs.outputs.target_branch }}')
  assert.equal(preflight(ordinary, {SELECTED_GROUP: 'all'}).status, 0)
  const output = path.join(temporaryDirectory(t), 'output')
  function resolveGroups(mode, group, publish = 'true') {
    fs.writeFileSync(output, '')
    const result = bash(sdk.run, {GUIDES_PUBLISH_MODE: mode, TARGET_BRANCH: 'dev', PUBLISH: publish,
      SELECTED_GROUP: group, GITHUB_OUTPUT: output})
    assert.equal(result.status, 0, result.stderr)
    return Object.fromEntries(fs.readFileSync(output, 'utf8').trim().split('\n').map(line => line.split('=')))
  }
  const {selected_group, groups, count} = resolveGroups('git', 'all')
  assert.deepEqual(selection(selected_group).units.map(unit => unit.unitKey),
    FETCH_UNIT_KEYS.filter(key => !key.startsWith('source/guides-')))
  assert.deepEqual(JSON.parse(groups), selected_group.split(','))
  assert.equal(Number(count), JSON.parse(groups).length)
  for (const mode of ['fetch', 'shadow']) assert.equal(resolveGroups(mode, 'all').selected_group, 'all')
  assert.equal(resolveGroups('git', 'java,python').selected_group, 'java,python')
  assert.equal(resolveGroups('git', 'guides', 'false').selected_group, 'guides')
})

test('a Git-mode writer rejects a retained Guides selection before it can call the coordinator', t => {
  const runner = temporaryDirectory(t)
  const folder = path.join(runner, 'publication-selection')
  fs.mkdirSync(folder)
  const steps = ordinary.jobs.publish_ready.steps
  const validate = steps[steps.findIndex(step => step.id === 'publish') - 1]
  assert.equal(validate.env.PUBLISH, '${{ needs.prepare.outputs.publish }}')
  const check = (value, mode = 'git') => {
    fs.writeFileSync(path.join(folder, 'publication-selection.json'), JSON.stringify(value))
    return bash(validate.run, {RUNNER_TEMP: runner, GUIDES_PUBLISH_MODE: mode,
      PUBLISH: String(value.inputs.publish), EXPECTED_SELECTION_SHA256: value.selectionSha256})
  }
  assert.equal(check(selection('all')).status, 2)
  assert.equal(check(selection('java,guides')).status, 2)
  assert.equal(check(selection('rest,terraform,python')).status, 0)
  const blocked = check(selection('guides'))
  assert.equal(blocked.status, 2, blocked.stderr)
  assert.match(blocked.stderr, /Git publisher owns Guides/)
  assert.equal(check(selection('guides', false)).status, 0)
  assert.equal(check(selection('guides'), 'shadow').status, 0)
  assert.equal(check(selection('guides'), 'unknown').status, 2)
})
