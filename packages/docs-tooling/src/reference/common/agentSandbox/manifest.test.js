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

test('buildAgentManifest defaults to the CLI patch output and accepts an empty command list', () => {
  const staging = tempStaging()
  const manifest = build(staging)
  assert.equal(manifest.schemaVersion, '1.0')
  assert.equal(manifest.product, 'zilliz-cli')
  assert.deepEqual(manifest.outputs, {patch: 'out/patch.json'})
  assert.deepEqual(manifest.allowedCommands, ['zilliz backup create'])
  assert.equal(manifest.inputs.length, 4)
  const fragment = manifest.inputs.find(input => input.role === 'fragment')
  assert.equal(fragment.path, 'in/fragment.json')
  assert.equal(fragment.sha256, crypto.createHash('sha256').update(fs.readFileSync(path.join(staging, 'fragment.json'))).digest('hex'))
  const diff = manifest.inputs.find(input => input.role === 'diff')
  assert.equal(diff.path, 'in/diff/fragment.json')
  assert.equal(validateAgentManifest(manifest), manifest)
  assert.deepEqual(parseAgentManifest(JSON.stringify(manifest)), manifest)

  // A non-CLI product runs no commands: absent and empty are the same thing.
  assert.deepEqual(build(staging, {allowedCommands: undefined}).allowedCommands, [])
  assert.deepEqual(build(staging, {allowedCommands: []}).allowedCommands, [])
})

test('buildAgentManifest declares one or more output channels under out/', () => {
  const staging = tempStaging()
  // The CLI lane's shape, unchanged and still the default.
  assert.deepEqual(build(staging).outputs, {patch: 'out/patch.json'})
  assert.deepEqual(build(staging, {outputs: {patch: 'out/result.json'}}).outputs, {patch: 'out/result.json'})
  // The writing lanes: a body, an advisory document, or both.
  const draftOnly = build(staging, {outputs: {draft: 'out/draft.md'}, allowedCommands: []})
  assert.deepEqual(draftOnly.outputs, {draft: 'out/draft.md'})
  assert.deepEqual(draftOnly.allowedCommands, [])
  const flagsOnly = build(staging, {outputs: {flags: 'out/flags.json'}, allowedCommands: []})
  assert.deepEqual(flagsOnly.outputs, {flags: 'out/flags.json'})
  assert.deepEqual(parseAgentManifest(JSON.stringify(flagsOnly)), flagsOnly)
  const both = build(staging, {outputs: {draft: 'out/draft.md', flags: 'out/flags.json'}, allowedCommands: []})
  assert.deepEqual(both.outputs, {draft: 'out/draft.md', flags: 'out/flags.json'})
  assert.deepEqual(parseAgentManifest(JSON.stringify(both)), both)

  // At least one channel, only the known channels.
  assert.throws(() => build(staging, {outputs: {}}), /AGENT_SANDBOX_OUTPUTS/)
  assert.throws(() => build(staging, {outputs: null}), /AGENT_SANDBOX_SHAPE/)
  assert.throws(() => build(staging, {outputs: {notes: 'out/notes.md'}}), /AGENT_SANDBOX_KEYS/)
  assert.throws(() => build(staging, {outputs: {draft: 'out/draft.md', report: 'out/report.json'}}), /AGENT_SANDBOX_KEYS/)
  // Each channel keeps its file shape.
  assert.throws(() => build(staging, {outputs: {draft: 'out/draft.json'}}), /AGENT_SANDBOX_OUTPUT_EXTENSION/)
  assert.throws(() => build(staging, {outputs: {flags: 'out/flags.md'}}), /AGENT_SANDBOX_OUTPUT_EXTENSION/)
  assert.throws(() => build(staging, {outputs: {patch: 'out/patch.md'}}), /AGENT_SANDBOX_OUTPUT_EXTENSION/)
  // A draft or flags path outside out/ is refused exactly like a patch.
  assert.throws(() => build(staging, {outputs: {draft: 'in/draft.md'}}), /AGENT_SANDBOX_OUTPUT_OUTSIDE_OUT/)
  assert.throws(() => build(staging, {outputs: {flags: 'in/flags.json'}}), /AGENT_SANDBOX_OUTPUT_OUTSIDE_OUT/)
  assert.throws(() => build(staging, {outputs: {draft: '../draft.md'}}), /AGENT_SANDBOX_PATH_INVALID/)
  // Omitting the option keeps the CLI lane's patch default.
  assert.deepEqual(build(staging, {outputs: undefined}).outputs, {patch: 'out/patch.json'})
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

test('buildAgentManifest rejects bad limits, malformed commands, and bad identifiers', () => {
  const staging = tempStaging()
  assert.throws(() => build(staging, {allowedCommands: 'zilliz backup create'}), /AGENT_SANDBOX_COMMANDS_INVALID/)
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