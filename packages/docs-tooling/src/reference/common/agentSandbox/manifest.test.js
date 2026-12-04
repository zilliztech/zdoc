'use strict'

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {buildAgentManifest, parseAgentManifest, sha256File, validateAgentManifest} = require('./manifest')

const TEMP_DIRS = []

test.after(() => {
  for (const directory of TEMP_DIRS) fs.rmSync(directory, {recursive: true, force: true})
})

function tempStaging() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-staging-'))
  TEMP_DIRS.push(root)
  fs.writeFileSync(path.join(root, 'fragment.json'), '{"schemaVersion":"1.0","commands":[]}\n')
  fs.mkdirSync(path.join(root, 'diff'))
  fs.writeFileSync(path.join(root, 'diff', 'fragment.json'), '{"entries":[]}\n')
  fs.writeFileSync(path.join(root, 'skeleton.json'), '{"commands":[]}\n')
  fs.mkdirSync(path.join(root, 'seeds'))
  fs.writeFileSync(path.join(root, 'seeds', 'zh.json'), '{"summary":"种子"}\n')
  return root
}

function inputs(staging) {
  return [
    {role: 'fragment', sourcePath: path.join(staging, 'fragment.json')},
    {role: 'diff', sourcePath: path.join(staging, 'diff', 'fragment.json')},
    {role: 'skeleton', sourcePath: path.join(staging, 'skeleton.json')},
    {role: 'seeds', sourcePath: path.join(staging, 'seeds', 'zh.json')},
  ]
}

function build(staging, overrides = {}) {
  return buildAgentManifest({
    product: 'zilliz-cli',
    batchId: 'cli-batch-1',
    groupId: 'CloudManagement-Backup',
    stagingRoot: staging,
    inputs: inputs(staging),
    allowedCommands: ['zilliz backup create'],
    limits: {targetChars: 16000, maxChars: 20000},
    ...overrides,
  })
}

test('buildAgentManifest binds every input by SHA-256 with sandbox paths', () => {
  const staging = tempStaging()
  const manifest = build(staging)
  assert.equal(manifest.schemaVersion, '1.0')
  assert.equal(manifest.product, 'zilliz-cli')
  assert.deepEqual(manifest.outputs, {patch: 'out/patch.json'})
  assert.equal(manifest.inputs.length, 4)
  const fragment = manifest.inputs.find(input => input.role === 'fragment')
  assert.equal(fragment.path, 'in/fragment.json')
  assert.equal(fragment.sha256, crypto.createHash('sha256').update(fs.readFileSync(path.join(staging, 'fragment.json'))).digest('hex'))
  const diff = manifest.inputs.find(input => input.role === 'diff')
  assert.equal(diff.path, 'in/diff/fragment.json')
  assert.equal(validateAgentManifest(manifest), manifest)
  assert.deepEqual(parseAgentManifest(JSON.stringify(manifest)), manifest)
})

test('buildAgentManifest fails closed on out-of-staging sources', () => {
  const staging = tempStaging()
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-outside-'))
  fs.writeFileSync(path.join(outside, 'x.json'), '{}\n')
  assert.throws(
    () => build(staging, {inputs: [...inputs(staging), {role: 'evidence', sourcePath: path.join(outside, 'x.json')}]}),
    /AGENT_SANDBOX_SOURCE_OUTSIDE_STAGING/,
  )
})

test('buildAgentManifest fails closed on duplicate inputs and missing roles', () => {
  const staging = tempStaging()
  assert.throws(
    () => build(staging, {inputs: [...inputs(staging), {role: 'seeds', sourcePath: path.join(staging, 'seeds', 'zh.json')}]}),
    /AGENT_SANDBOX_INPUT_DUPLICATE/,
  )
  assert.throws(
    () => build(staging, {inputs: inputs(staging).filter(input => input.role !== 'skeleton')}),
    /AGENT_SANDBOX_REQUIRED_ROLE/,
  )
})

test('buildAgentManifest rejects bad limits, empty commands, and bad identifiers', () => {
  const staging = tempStaging()
  assert.throws(() => build(staging, {allowedCommands: []}), /AGENT_SANDBOX_COMMANDS_EMPTY/)
  assert.throws(() => build(staging, {allowedCommands: ['zilliz x', 'zilliz x']}), /AGENT_SANDBOX_COMMANDS_DUPLICATE/)
  assert.throws(() => build(staging, {limits: {targetChars: 20000, maxChars: 16000}}), /AGENT_SANDBOX_LIMITS/)
  assert.throws(() => build(staging, {limits: {targetChars: 0, maxChars: 20000}}), /AGENT_SANDBOX_LIMITS/)
  assert.throws(() => build(staging, {product: 'Bad Product'}), /AGENT_SANDBOX_PRODUCT_INVALID/)
  assert.throws(() => build(staging, {batchId: '../escape'}), /AGENT_SANDBOX_BATCH_INVALID/)
})

test('parseAgentManifest rejects extra keys, non-in paths, and bad digests', () => {
  const staging = tempStaging()
  const manifest = build(staging)
  assert.throws(() => parseAgentManifest(JSON.stringify({...manifest, extra: true})), /AGENT_SANDBOX_KEYS/)
  const outsideIn = JSON.parse(JSON.stringify(manifest))
  outsideIn.inputs[0].path = 'out/fragment.json'
  assert.throws(() => parseAgentManifest(JSON.stringify(outsideIn)), /AGENT_SANDBOX_INPUT_OUTSIDE_IN/)
  const badDigest = JSON.parse(JSON.stringify(manifest))
  badDigest.inputs[0].sha256 = 'abc'
  assert.throws(() => parseAgentManifest(JSON.stringify(badDigest)), /AGENT_SANDBOX_INPUT_SHA/)
  const badOutput = JSON.parse(JSON.stringify(manifest))
  badOutput.outputs.patch = 'in/patch.json'
  assert.throws(() => parseAgentManifest(JSON.stringify(badOutput)), /AGENT_SANDBOX_OUTPUT_OUTSIDE_OUT/)
  const notesChannel = JSON.parse(JSON.stringify(manifest))
  notesChannel.outputs.notes = 'out/notes.json'
  assert.throws(() => parseAgentManifest(JSON.stringify(notesChannel)), /AGENT_SANDBOX_KEYS/)
  assert.throws(
    () => build(staging, {allowedCommands: ['zilliz backup create\nrm -rf /']}),
    /AGENT_SANDBOX_COMMAND_INVALID/,
  )
  assert.throws(() => parseAgentManifest('{'), /AGENT_SANDBOX_MANIFEST_JSON/)
})

test('sha256File is stable for identical bytes', () => {
  const staging = tempStaging()
  const file = path.join(staging, 'fragment.json')
  assert.match(sha256File(file), /^[a-f0-9]{64}$/)
  assert.equal(sha256File(file), sha256File(file))
})