'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {buildAgentManifest} = require('./manifest')
const {cleanupSandbox, collectSandboxOutputs, prepareSandbox, preflightSandbox} = require('./sandbox')

function stagingAndManifest() {
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-staging-'))
  fs.writeFileSync(path.join(staging, 'fragment.json'), '{"schemaVersion":"1.0","commands":[]}\n')
  fs.writeFileSync(path.join(staging, 'diff.json'), '{"entries":[]}\n')
  fs.writeFileSync(path.join(staging, 'skeleton.json'), '{"commands":[]}\n')
  const manifest = buildAgentManifest({
    product: 'zilliz-cli',
    batchId: 'cli-batch-1',
    groupId: 'CloudManagement-Backup',
    stagingRoot: staging,
    inputs: [
      {role: 'fragment', sourcePath: path.join(staging, 'fragment.json')},
      {role: 'diff', sourcePath: path.join(staging, 'diff.json')},
      {role: 'skeleton', sourcePath: path.join(staging, 'skeleton.json')},
    ],
    allowedCommands: ['zilliz backup create'],
    limits: {targetChars: 16000, maxChars: 20000},
  })
  const sandboxRoot = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'agent-sandbox-')), 'batch')
  return {staging, manifest, sandboxRoot}
}

function prepareFixture() {
  const fixture = stagingAndManifest()
  prepareSandbox({sandboxRoot: fixture.sandboxRoot, stagingRoot: fixture.staging, manifest: fixture.manifest})
  return fixture
}

function teardown(fixture) {
  cleanupSandbox(fixture.sandboxRoot)
  fs.rmSync(path.dirname(fixture.sandboxRoot), {recursive: true, force: true})
}

function writeOutput(fixture, relativePath, value) {
  const target = path.join(fixture.sandboxRoot, relativePath)
  fs.mkdirSync(path.dirname(target), {recursive: true})
  fs.writeFileSync(target, `${JSON.stringify(value)}\n`)
}

test('prepareSandbox materializes a read-only in/ and a writable out/', () => {
  const fixture = prepareFixture()
  assert.ok(fs.existsSync(path.join(fixture.sandboxRoot, 'in/fragment.json')))
  assert.ok(fs.existsSync(path.join(fixture.sandboxRoot, 'agent-manifest.json')))
  assert.equal(fs.statSync(path.join(fixture.sandboxRoot, 'in/fragment.json')).mode & 0o777, 0o444)
  assert.equal(fs.statSync(path.join(fixture.sandboxRoot, 'in')).mode & 0o777, 0o555)
  assert.equal(fs.statSync(path.join(fixture.sandboxRoot, 'out')).mode & 0o777, 0o755)
  teardown(fixture)
})

test('prepareSandbox refuses a non-empty sandbox root', () => {
  const fixture = prepareFixture()
  assert.throws(
    () => prepareSandbox({sandboxRoot: fixture.sandboxRoot, stagingRoot: fixture.staging, manifest: fixture.manifest}),
    /AGENT_SANDBOX_NOT_EMPTY/,
  )
  teardown(fixture)
})

test('preflightSandbox proves out/ writable and in/ read-only', () => {
  const fixture = prepareFixture()
  assert.deepEqual(preflightSandbox({sandboxRoot: fixture.sandboxRoot}), {writableOut: true, readOnlyIn: true})
  assert.ok(!fs.existsSync(path.join(fixture.sandboxRoot, 'in/.preflight-probe')))
  teardown(fixture)
})

test('collectSandboxOutputs accepts exactly the declared outputs', () => {
  const fixture = prepareFixture()
  writeOutput(fixture, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  writeOutput(fixture, 'out/notes.json', [{command: 'zilliz backup create', field: 'description', reason: 'no evidence'}])
  let validated = 0
  const collected = collectSandboxOutputs({
    sandboxRoot: fixture.sandboxRoot,
    manifest: fixture.manifest,
    validatePatch: (patch, manifest) => {
      assert.equal(manifest.batchId, 'cli-batch-1')
      assert.equal(patch.batchId, 'cli-batch-1')
      validated += 1
    },
  })
  assert.equal(validated, 1)
  assert.equal(collected.patch.batchId, 'cli-batch-1')
  assert.equal(collected.notes.length, 1)
  assert.deepEqual(collected.files.sort(), ['out/notes.json', 'out/patch.json'])
  teardown(fixture)
})

test('collectSandboxOutputs rejects undeclared files, a missing patch, and oversized output', () => {
  const undeclared = prepareFixture()
  writeOutput(undeclared, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  writeOutput(undeclared, 'out/extra.json', {nope: true})
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: undeclared.sandboxRoot, manifest: undeclared.manifest}),
    /AGENT_SANDBOX_UNDECLARED_OUTPUT/,
  )
  teardown(undeclared)

  const missing = prepareFixture()
  writeOutput(missing, 'out/notes.json', [])
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: missing.sandboxRoot, manifest: missing.manifest}),
    /AGENT_SANDBOX_PATCH_MISSING/,
  )
  teardown(missing)

  const oversized = prepareFixture()
  const big = {schemaVersion: '1.0', batchId: 'cli-batch-1', items: [], padding: 'x'.repeat(600 * 1024)}
  writeOutput(oversized, 'out/patch.json', big)
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: oversized.sandboxRoot, manifest: oversized.manifest}),
    /AGENT_SANDBOX_OUTPUT_TOO_LARGE/,
  )
  teardown(oversized)
})

test('collectSandboxOutputs rejects a mutated input and a mutated manifest', () => {
  const mutatedInput = prepareFixture()
  writeOutput(mutatedInput, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  const inputPath = path.join(mutatedInput.sandboxRoot, 'in/fragment.json')
  fs.chmodSync(path.dirname(inputPath), 0o755)
  fs.chmodSync(inputPath, 0o644)
  fs.writeFileSync(inputPath, '{"schemaVersion":"1.0","commands":[1]}\n')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: mutatedInput.sandboxRoot, manifest: mutatedInput.manifest}),
    /AGENT_SANDBOX_INPUT_MUTATED/,
  )
  teardown(mutatedInput)

  const mutatedManifest = prepareFixture()
  const manifestPath = path.join(mutatedManifest.sandboxRoot, 'agent-manifest.json')
  fs.chmodSync(manifestPath, 0o644)
  const changed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  changed.allowedCommands.push('zilliz backup delete')
  fs.writeFileSync(manifestPath, `${JSON.stringify(changed, null, 2)}\n`)
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: mutatedManifest.sandboxRoot, manifest: mutatedManifest.manifest}),
    /AGENT_SANDBOX_MANIFEST_MUTATED/,
  )
  teardown(mutatedManifest)
})

test('cleanupSandbox removes the sandbox and refuses paths outside the temp dir', () => {
  const fixture = prepareFixture()
  const parent = path.join(fixture.sandboxRoot, '..')
  cleanupSandbox(fixture.sandboxRoot)
  assert.ok(!fs.existsSync(fixture.sandboxRoot))
  fs.rmSync(parent, {recursive: true, force: true})
  assert.throws(() => cleanupSandbox(path.join(__dirname, '..', 'agentSandbox')), /AGENT_SANDBOX_CLEANUP_OUTSIDE_TEMP/)
})