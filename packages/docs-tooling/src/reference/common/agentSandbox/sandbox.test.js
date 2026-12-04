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
  fs.rmSync(fixture.staging, {recursive: true, force: true})
}

function writeOutput(fixture, relativePath, value) {
  const target = path.join(fixture.sandboxRoot, relativePath)
  fs.mkdirSync(path.dirname(target), {recursive: true})
  fs.writeFileSync(target, `${JSON.stringify(value)}\n`)
}

const noopValidator = () => {}

test('prepareSandbox materializes a read-only root and in/, with out/ writable', () => {
  const fixture = prepareFixture()
  assert.ok(fs.existsSync(path.join(fixture.sandboxRoot, 'in/fragment.json')))
  assert.equal(fs.statSync(path.join(fixture.sandboxRoot, 'in/fragment.json')).mode & 0o777, 0o444)
  assert.equal(fs.statSync(path.join(fixture.sandboxRoot, 'in')).mode & 0o777, 0o555)
  assert.equal(fs.statSync(path.join(fixture.sandboxRoot, 'out')).mode & 0o777, 0o755)
  assert.equal(fs.statSync(fixture.sandboxRoot).mode & 0o777, 0o555)
  teardown(fixture)
})

test('prepareSandbox requires an absolute root and refuses a non-empty one', () => {
  const fixture = prepareFixture()
  assert.throws(
    () => prepareSandbox({sandboxRoot: fixture.sandboxRoot, stagingRoot: fixture.staging, manifest: fixture.manifest}),
    /AGENT_SANDBOX_NOT_EMPTY/,
  )
  assert.throws(
    () => prepareSandbox({sandboxRoot: 'relative/sandbox', stagingRoot: fixture.staging, manifest: fixture.manifest}),
    /AGENT_SANDBOX_ROOT_NOT_ABSOLUTE/,
  )
  teardown(fixture)
})

test('prepareSandbox removes a partial tree when an input hash mismatches', () => {
  const fixture = stagingAndManifest()
  const tampered = JSON.parse(JSON.stringify(fixture.manifest))
  tampered.inputs[0].sha256 = '0'.repeat(64)
  assert.throws(
    () => prepareSandbox({sandboxRoot: fixture.sandboxRoot, stagingRoot: fixture.staging, manifest: tampered}),
    /AGENT_SANDBOX_INPUT_SHA/,
  )
  assert.ok(!fs.existsSync(fixture.sandboxRoot), 'partial sandbox must be removed')
  fs.rmSync(path.dirname(fixture.sandboxRoot), {recursive: true, force: true})
  fs.rmSync(fixture.staging, {recursive: true, force: true})
})

test('preflightSandbox proves out/ writable and root + in/ read-only', t => {
  if (process.getuid && process.getuid() === 0) {
    t.skip('running as root: permission-based sandbox enforcement cannot be exercised')
    return
  }
  const fixture = prepareFixture()
  assert.deepEqual(preflightSandbox({sandboxRoot: fixture.sandboxRoot}), {
    writableOut: true,
    readOnlyRoot: true,
    readOnlyIn: true,
  })
  assert.ok(!fs.existsSync(path.join(fixture.sandboxRoot, 'in/.preflight-probe')))
  assert.ok(!fs.existsSync(path.join(fixture.sandboxRoot, '.preflight-probe')))
  teardown(fixture)
})

test('collectSandboxOutputs accepts exactly the declared patch', () => {
  const fixture = prepareFixture()
  writeOutput(fixture, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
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
  assert.deepEqual(collected.files, ['out/patch.json'])
  teardown(fixture)
})

test('collectSandboxOutputs requires a validator', () => {
  const fixture = prepareFixture()
  writeOutput(fixture, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: fixture.sandboxRoot, manifest: fixture.manifest}),
    /AGENT_SANDBOX_VALIDATOR_REQUIRED/,
  )
  teardown(fixture)
})

test('collectSandboxOutputs rejects undeclared files, extra root entries, and extra inputs', () => {
  const undeclared = prepareFixture()
  writeOutput(undeclared, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  writeOutput(undeclared, 'out/extra.json', {nope: true})
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: undeclared.sandboxRoot, manifest: undeclared.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_OUTPUT_INVENTORY/,
  )
  teardown(undeclared)

  const rootFile = prepareFixture()
  writeOutput(rootFile, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  fs.chmodSync(rootFile.sandboxRoot, 0o755)
  fs.writeFileSync(path.join(rootFile.sandboxRoot, 'evil.txt'), 'x')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: rootFile.sandboxRoot, manifest: rootFile.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_UNEXPECTED_ROOT_ENTRY/,
  )
  cleanupSandbox(rootFile.sandboxRoot)
  fs.rmSync(path.dirname(rootFile.sandboxRoot), {recursive: true, force: true})
  fs.rmSync(rootFile.staging, {recursive: true, force: true})

  const extraInput = prepareFixture()
  writeOutput(extraInput, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  fs.chmodSync(path.join(extraInput.sandboxRoot, 'in'), 0o755)
  fs.writeFileSync(path.join(extraInput.sandboxRoot, 'in', 'evil.json'), '{}')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: extraInput.sandboxRoot, manifest: extraInput.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_INPUT_INVENTORY/,
  )
  teardown(extraInput)
})

test('collectSandboxOutputs rejects a symlinked out/ and any directory under out/', () => {
  const symlinked = prepareFixture()
  const outDir = path.join(symlinked.sandboxRoot, 'out')
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-outside-'))
  fs.writeFileSync(path.join(outside, 'patch.json'), '{"schemaVersion":"1.0","batchId":"cli-batch-1","items":[]}\n')
  fs.chmodSync(symlinked.sandboxRoot, 0o755)
  fs.rmSync(outDir, {recursive: true, force: true})
  fs.symlinkSync(outside, outDir)
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: symlinked.sandboxRoot, manifest: symlinked.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_SYMLINK/,
  )
  cleanupSandbox(symlinked.sandboxRoot)
  fs.rmSync(path.dirname(symlinked.sandboxRoot), {recursive: true, force: true})
  fs.rmSync(symlinked.staging, {recursive: true, force: true})
  fs.rmSync(outside, {recursive: true, force: true})

  const withDir = prepareFixture()
  writeOutput(withDir, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  fs.mkdirSync(path.join(withDir.sandboxRoot, 'out', 'nested'))
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: withDir.sandboxRoot, manifest: withDir.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_OUTPUT_ENTRY_INVALID/,
  )
  teardown(withDir)
})

test('collectSandboxOutputs rejects a missing patch, oversized output, and non-JSON output', () => {
  const missing = prepareFixture()
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: missing.sandboxRoot, manifest: missing.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_OUTPUT_INVENTORY/,
  )
  teardown(missing)

  const oversized = prepareFixture()
  writeOutput(oversized, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: [], padding: 'x'.repeat(600 * 1024)})
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: oversized.sandboxRoot, manifest: oversized.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_OUTPUT_TOO_LARGE/,
  )
  teardown(oversized)

  const nonJson = prepareFixture()
  fs.writeFileSync(path.join(nonJson.sandboxRoot, 'out/patch.json'), 'not json\n')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: nonJson.sandboxRoot, manifest: nonJson.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_OUTPUT_JSON/,
  )
  teardown(nonJson)
})

test('collectSandboxOutputs rejects a mutated input and a mutated manifest', () => {
  const mutatedInput = prepareFixture()
  writeOutput(mutatedInput, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  const inputPath = path.join(mutatedInput.sandboxRoot, 'in/fragment.json')
  fs.chmodSync(path.dirname(inputPath), 0o755)
  fs.chmodSync(inputPath, 0o644)
  fs.writeFileSync(inputPath, '{"schemaVersion":"1.0","commands":[1]}\n')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: mutatedInput.sandboxRoot, manifest: mutatedInput.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_INPUT_MUTATED/,
  )
  teardown(mutatedInput)

  const mutatedManifest = prepareFixture()
  writeOutput(mutatedManifest, 'out/patch.json', {schemaVersion: '1.0', batchId: 'cli-batch-1', items: []})
  const manifestPath = path.join(mutatedManifest.sandboxRoot, 'agent-manifest.json')
  fs.chmodSync(manifestPath, 0o644)
  const changed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  changed.allowedCommands.push('zilliz backup delete')
  fs.writeFileSync(manifestPath, `${JSON.stringify(changed, null, 2)}\n`)
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: mutatedManifest.sandboxRoot, manifest: mutatedManifest.manifest, validatePatch: noopValidator}),
    /AGENT_SANDBOX_MANIFEST_MUTATED/,
  )
  teardown(mutatedManifest)
})

test('cleanupSandbox is idempotent and refuses an unmarked directory', () => {
  const fixture = prepareFixture()
  cleanupSandbox(fixture.sandboxRoot)
  assert.ok(!fs.existsSync(fixture.sandboxRoot))
  cleanupSandbox(fixture.sandboxRoot)
  fs.rmSync(path.dirname(fixture.sandboxRoot), {recursive: true, force: true})
  fs.rmSync(fixture.staging, {recursive: true, force: true})
  assert.throws(() => cleanupSandbox(path.join(__dirname, '..', 'agentSandbox')), /AGENT_SANDBOX_CLEANUP_UNMARKED/)
  assert.throws(() => cleanupSandbox('relative'), /AGENT_SANDBOX_ROOT_NOT_ABSOLUTE/)
})