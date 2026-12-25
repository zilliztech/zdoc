'use strict'

// Anti-drift contract for the declarative lane configuration and the operator
// documentation (US-12 / PR-12). The lane `test_command` and package-script
// gates must exist in package.json and stay aligned with the selected
// docs-workflow test matrix; operator docs, runbooks, READMEs and the human
// matrix must not name removed scripts or configuration knobs that no longer
// exist. These assertions read machine sources (lane.yaml, package.json, the
// test matrix and workflow/YAML/code identifiers), not prose snapshots.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const {
  GENERATED_REFERENCE_LANE_IDS,
  SHARED_DOCS_MANUAL_GROUP_IDS,
  laneConfigPath,
  loadAllLaneConfigs,
} = require('../../packages/docs-tooling/src/reference/common/upstream/lane-config')
const {loadMatrix, matchesPattern} = require('./select-tests-for-changes')

const ROOT = path.resolve(__dirname, '../..')
const HUMAN_MATRIX = '.claude/specs/2026-08-31-docs-workflow-code-test-matrix.md'
const CONTRACT_TEST = 'scripts/docs-workflow/lane-doc-contract.test.js'
const CONTRACT_SCRIPT = 'pnpm test:lane-doc-contract'

function read(relative) {
  return fs.readFileSync(path.join(ROOT, relative), 'utf8')
}

function packageScripts() {
  return JSON.parse(read('package.json')).scripts
}

function packageScriptNames(command) {
  if (typeof command !== 'string') return []
  const names = []
  const pattern = /\bpnpm (?:run )?([a-z][A-Za-z0-9:_-]*)\b/gu
  let match
  while ((match = pattern.exec(command)) !== null) names.push(match[1])
  return names
}

function matchingEntries(matrix, file) {
  return matrix.entries.filter(entry => entry.paths.some(pattern => matchesPattern(file, pattern)))
}

function entryCommands(entry) {
  return [...(entry.focusedTests ?? []), ...(entry.harnesses ?? []), ...(entry.gates ?? [])]
}

function walkFiles(directory, extensions, results = []) {
  const absolute = path.join(ROOT, directory)
  if (!fs.existsSync(absolute)) return results
  for (const entry of fs.readdirSync(absolute, {withFileTypes: true})) {
    const relative = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'fixtures') continue
      walkFiles(relative, extensions, results)
    } else if (entry.isFile() && extensions.some(extension => entry.name.endsWith(extension))) {
      results.push(relative)
    }
  }
  return results
}

function documentationFiles() {
  const runbooks = fs.readdirSync(path.join(ROOT, 'runbook'))
    .filter(name => name.endsWith('.md'))
    .sort()
    .map(name => `runbook/${name}`)
  const referenceReadmes = fs.readdirSync(path.join(ROOT, 'packages/docs-tooling/src/reference'))
    .map(name => `packages/docs-tooling/src/reference/${name}/README.md`)
    .filter(file => fs.existsSync(path.join(ROOT, file)))
    .sort()
  return ['README.md', ...runbooks, ...referenceReadmes, 'packages/docs-tooling/src/shared-docs/README.md']
}

function laneDocFor(laneId) {
  return `runbook/${laneId === 'cloud-sdk' ? 'cloud-sdk' : laneId}-reference-pipeline.md`
}

test('lane.yaml test commands and package-script gates exist and align with the test matrix', () => {
  const scripts = packageScripts()
  const configs = loadAllLaneConfigs()
  const matrix = loadMatrix()
  const human = read(HUMAN_MATRIX)

  assert.deepEqual(Object.keys(configs), [...GENERATED_REFERENCE_LANE_IDS, ...SHARED_DOCS_MANUAL_GROUP_IDS])

  for (const [laneId, config] of Object.entries(configs)) {
    const configFile = path.relative(ROOT, laneConfigPath(laneId))
    const entries = matchingEntries(matrix, configFile)
    assert.ok(entries.length > 0, `${laneId}: ${configFile} must be mapped by at least one matrix entry`)
    const union = new Set(entries.flatMap(entryCommands))

    const testCommand = config.source.settlement.test_command
    const match = /^pnpm (?:run )?(test:[A-Za-z0-9:_-]+)$/u.exec(testCommand ?? '')
    assert.ok(match, `${laneId}: source.settlement.test_command must be a pnpm test script, got ${JSON.stringify(testCommand)}`)
    const testScript = match[1]
    assert.equal(typeof scripts[testScript], 'string', `${laneId}: ${testScript} must exist in package.json`)
    assert.equal(union.has(`pnpm ${testScript}`), true,
      `${laneId}: matrix entries covering ${configFile} must run pnpm ${testScript}`)
    assert.equal(human.includes(`pnpm ${testScript}`), true,
      `${laneId}: human matrix must document pnpm ${testScript}`)

    if (GENERATED_REFERENCE_LANE_IDS.includes(laneId)) {
      assert.equal(testScript, `test:${laneId}-upstream`, `${laneId}: lane upstream test command`)
      const contractScript = `test:${laneId}-publication-contract`
      assert.equal(typeof scripts[contractScript], 'string', `${laneId}: ${contractScript} must exist in package.json`)
      assert.equal(union.has(`pnpm ${contractScript}`), true,
        `${laneId}: matrix entries covering the lane config must run its own publication contract pnpm ${contractScript}`)
      assert.equal(human.includes(`pnpm ${contractScript}`), true,
        `${laneId}: human matrix must document pnpm ${contractScript}`)
    } else {
      assert.equal(testScript, 'test:shared-docs', `${laneId}: shared-docs lane test command`)
    }

    for (const gate of config.staging.gates ?? []) {
      if (typeof gate.command !== 'string') continue
      const scriptNames = packageScriptNames(gate.command)
      for (const scriptName of scriptNames) {
        assert.equal(typeof scripts[scriptName], 'string',
          `${laneId}: gate ${gate.id ?? '<unnamed>'} references missing package script ${scriptName}`)
        if (scriptName.startsWith('test:')) {
          assert.equal(union.has(`pnpm ${scriptName}`), true,
            `${laneId}: matrix entries covering ${configFile} must include gate pnpm ${scriptName}`)
          assert.equal(human.includes(`pnpm ${scriptName}`), true,
            `${laneId}: human matrix must document gate pnpm ${scriptName}`)
        }
      }
      const nodeScript = /^node\s+(\S+\.(?:js|mjs|cjs))(?:\s|$)/u.exec(gate.command.trim())
      if (nodeScript) {
        assert.equal(fs.existsSync(path.join(ROOT, nodeScript[1])), true,
          `${laneId}: gate ${gate.id ?? '<unnamed>'} command script ${nodeScript[1]} must exist`)
      }
    }
  }
})

test('documented test commands and generated-lane operator knobs exist in code or config', () => {
  const scripts = packageScripts()
  const configs = loadAllLaneConfigs()
  const docs = documentationFiles()
  const human = read(HUMAN_MATRIX)

  for (const file of [...docs, HUMAN_MATRIX]) {
    const text = read(file)
    for (const match of text.matchAll(/\bpnpm (?:run )?(test:[A-Za-z0-9:_-]+)\b/gu)) {
      assert.equal(typeof scripts[match[1]], 'string', `${file} references missing package script ${match[1]}`)
    }
  }

  const codeRoots = [
    '.github/workflows',
    'shared-docs',
    'packages/docs-tooling/src/reference',
    'packages/docs-tooling/src/shared-docs/core',
    'scripts/rest-upstream',
    'scripts/cli-upstream',
    'scripts/terraform-upstream',
    'scripts/cloud-sdk-upstream',
    'scripts/docs-workflow',
  ]
  const codeFiles = codeRoots.flatMap(root => walkFiles(root, ['.js', '.mjs', '.cjs', '.ts', '.yml', '.yaml']))
  const codeHaystack = codeFiles.map(read).join('\n')

  const tokenPattern = /\b(?:(?:CLOUD_SDK|CLI|TERRAFORM|REST)_UPSTREAM_[A-Z0-9_]+|AGENTIC_[A-Z0-9_]+|DEEPSEEK_[A-Z0-9_]+|CLOUD_SDK_P3B_[A-Z0-9_]+|CLOUD_SDK_ENGLISH_POLISH_[A-Z0-9_]+|CLOUD_SDK_TRANSLATION_(?:SCOPE|LOCALES)|SHARED_DOCS_[A-Z0-9_]+|UPSTREAM_MARKER_PAT|TRANSLATION_DISPATCHER_DISPATCH)\b/gu
  const documentedTokens = new Set()
  for (const file of [...docs, HUMAN_MATRIX]) {
    for (const match of read(file).matchAll(tokenPattern)) documentedTokens.add(match[0])
  }
  assert.ok(documentedTokens.size > 0, 'operator docs must name the lane provider/agent variables')
  for (const token of [...documentedTokens].sort()) {
    assert.equal(codeHaystack.includes(token), true, `documented variable ${token} does not exist in code or config`)
  }

  for (const laneId of GENERATED_REFERENCE_LANE_IDS) {
    const config = configs[laneId]
    const docFile = laneDocFor(laneId)
    assert.equal(fs.existsSync(path.join(ROOT, docFile)), true, `${laneId}: missing ${docFile}`)
    const doc = read(docFile)

    const required = [
      path.basename(config.decisions.store),
      config.agent.replay.artifact,
      path.basename(config.translation.gate.pending_artifact),
    ]
    for (const stage of config.agent.stages ?? []) {
      if (stage.mode_var) required.push(stage.mode_var)
      if (stage.limits_var) required.push(stage.limits_var)
    }
    if (laneId === 'rest') {
      required.push(
        'REST_UPSTREAM_AGENT_MAX_ITEMS',
        'REST_UPSTREAM_AGENT_DEADLINE_MS',
        'REST_UPSTREAM_AGENT_MAX_CONCURRENCY',
        'REST_UPSTREAM_AGENT_MAX_COST_USD',
        'REST_UPSTREAM_AUTO_REFRESH_DISABLED',
      )
    }
    for (const token of required) {
      assert.equal(doc.includes(token), true, `${docFile} must document ${laneId} knob ${token}`)
    }
    assert.equal(doc.includes('--agent-decisions'), true, `${docFile} must document offline decision replay`)
  }
})

test('shared-docs operator documentation names the current cloud-source config and decision store', () => {
  const readme = read('packages/docs-tooling/src/shared-docs/README.md')
  const discovery = read('runbook/shared-docs-cloud-discovery.md')

  for (const token of ['sources', 'watchers', 'paths', 'symbols', 'discovery', 'cloud_pages']) {
    assert.equal(readme.includes(token), true, `shared-docs README must document config field ${token}`)
  }
  assert.equal(/`source_globs`/u.test(readme), false,
    'shared-docs README must not present legacy source_globs as the current config field')
  assert.equal(readme.includes('decisions.jsonl'), true, 'shared-docs README must document the canonical decision store')
  assert.equal(readme.includes('/adjudicate'), true, 'shared-docs README must document the short-command adjudication surface')
  assert.equal(discovery.includes('decisions.jsonl'), true, 'discovery runbook must document the canonical decision store')
  assert.equal(discovery.includes('ledger.json'), true, 'discovery runbook must keep the legacy ledger compatibility note')
  // The D2/H.9 and H.3 surfaces must stay documented where operators look.
  for (const token of ['shared-docs-deliver-marker-pr.yml', 'UPSTREAM_MARKER_PAT', 'write-review-approval.yml']) {
    assert.equal(discovery.includes(token), true, `discovery runbook must document ${token}`)
  }
})

test('operator docs and lane configs reference only existing workflow files', () => {
  const configs = loadAllLaneConfigs()
  const referenced = new Set()
  for (const config of Object.values(configs)) {
    for (const name of [
      config.delivery?.watchdog_workflow,
      config.delivery?.refresh_workflow,
      config.curation?.english?.workflow,
      ...(config.delivery?.validation_workflows ?? []),
    ]) {
      if (typeof name === 'string' && name !== '') referenced.add(name)
    }
  }
  assert.ok(referenced.size > 0, 'lane configs must reference their delivery workflows')

  const docs = documentationFiles()
  for (const file of [...docs, HUMAN_MATRIX]) {
    const text = read(file)
    for (const match of text.matchAll(/\.github\/workflows\/([A-Za-z0-9._-]+\.yml)/gu)) referenced.add(match[1])
    for (const match of text.matchAll(/gh workflow run\s+([A-Za-z0-9._-]+\.yml)/gu)) referenced.add(match[1])
  }
  for (const name of [...referenced].sort()) {
    assert.equal(fs.existsSync(path.join(ROOT, '.github/workflows', name)), true,
      `workflow ${name} referenced by a lane config or operator doc does not exist under .github/workflows`)
  }
})

test('documented gh workflow run dispatch inputs exist in the target workflow', () => {
  const dispatchInputs = new Map()
  const inputsOf = name => {
    if (!dispatchInputs.has(name)) {
      const lines = read(path.join('.github/workflows', name)).split('\n')
      const start = lines.findIndex(line => line.trim() === 'workflow_dispatch:')
      if (start === -1) {
        dispatchInputs.set(name, null)
        return null
      }
      let inputsAt = -1
      for (let index = start + 1; index < Math.min(start + 6, lines.length); index += 1) {
        if (lines[index] === '    inputs:') { inputsAt = index; break }
        if (/^ {2}\S/u.test(lines[index])) break
      }
      const names = []
      if (inputsAt !== -1) {
        for (let index = inputsAt + 1; index < lines.length; index += 1) {
          const match = /^ {6}([a-z_]+):\s*$/u.exec(lines[index])
          if (match) { names.push(match[1]); continue }
          if (/^ {8}/u.test(lines[index]) || lines[index].trim() === '') continue
          break
        }
      }
      dispatchInputs.set(name, names)
    }
    return dispatchInputs.get(name)
  }

  let documentedCommands = 0
  for (const file of documentationFiles()) {
    const text = read(file)
    for (const match of text.matchAll(/gh workflow run ([A-Za-z0-9._-]+\.yml)([\s\S]{0,500}?)(?=\n\n|gh workflow run|$)/gu)) {
      const flags = [...match[2].matchAll(/-f\s+([a-z_]+)=/gu)].map(flag => flag[1])
      if (flags.length === 0) continue
      documentedCommands += 1
      const inputs = inputsOf(match[1])
      assert.notEqual(inputs, null, `${file}: ${match[1]} has no workflow_dispatch trigger`)
      for (const flag of flags) {
        assert.equal(inputs.includes(flag), true,
          `${file}: documented dispatch input -f ${flag} is not an input of ${match[1]}`)
      }
    }
  }
  assert.ok(documentedCommands >= 5, 'operator docs must keep documenting runnable dispatch examples')
})

test('the lane documentation contract test is integrated into package scripts, the matrix and the human matrix', () => {
  const scripts = packageScripts()
  assert.equal(scripts['test:lane-doc-contract'], `node --test ${CONTRACT_TEST}`)

  const matrix = loadMatrix()
  const entries = matchingEntries(matrix, CONTRACT_TEST)
  assert.ok(entries.length > 0, `${CONTRACT_TEST} must be mapped in the test matrix`)
  assert.equal(entries.some(entry => entryCommands(entry).includes(CONTRACT_SCRIPT)), true,
    `matrix entries covering ${CONTRACT_TEST} must run ${CONTRACT_SCRIPT}`)
  assert.equal(read(HUMAN_MATRIX).includes(CONTRACT_SCRIPT), true,
    `human matrix must document ${CONTRACT_SCRIPT}`)
  assert.equal(read(HUMAN_MATRIX).includes(CONTRACT_TEST), true,
    `human matrix must name ${CONTRACT_TEST}`)
})

test('generated lanes declare translation.publication_locales; shared-docs lanes load unchanged', () => {
  const configs = loadAllLaneConfigs()
  const declared = {rest: ['zh-CN', 'ja-JP'], cli: ['zh-CN', 'ja-JP'], terraform: ['zh-CN', 'ja-JP'], 'cloud-sdk': ['zh-CN', 'ja-JP']}
  for (const laneId of GENERATED_REFERENCE_LANE_IDS) {
    assert.deepEqual(configs[laneId].translation.publication_locales, declared[laneId], laneId)
  }
  // The schema conditional must not demand the field from the manual-oriented
  // shared-docs groups (they ride the whole-manual Translation producer, not
  // the sync candidate's publication phases).
  for (const groupId of SHARED_DOCS_MANUAL_GROUP_IDS) {
    assert.ok(configs[groupId].id, `${groupId}: lane config must still validate`)
  }
})
