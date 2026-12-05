'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {buildAgentManifest} = require('./manifest')
const {createFlagsValidator} = require('./flags')
const {cleanupSandbox, collectSandboxOutputs, prepareSandbox, preflightSandbox} = require('./sandbox')

function stagingAndManifest({outputs} = {}) {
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
    ...(outputs ? {outputs} : {}),
  })
  const sandboxRoot = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'agent-sandbox-')), 'batch')
  return {staging, manifest, sandboxRoot}
}

/** The writing lane's shape: Markdown materials, no commands, one draft. */
function stagingAndDraftManifest() {
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-staging-'))
  fs.writeFileSync(path.join(staging, 'current.md'), '# Page\n\nCurrent body.\n')
  fs.writeFileSync(path.join(staging, 'diff.patch'), 'diff --git a/x b/x\n')
  fs.writeFileSync(path.join(staging, 'index.md'), 'Storage.md  (upstream page Storage.md)\n')
  const manifest = buildAgentManifest({
    product: 'zilliz-docs',
    batchId: 'doc-unit-1',
    groupId: 'node',
    stagingRoot: staging,
    inputs: [
      {role: 'fragment', sourcePath: path.join(staging, 'current.md')},
      {role: 'diff', sourcePath: path.join(staging, 'diff.patch')},
      {role: 'skeleton', sourcePath: path.join(staging, 'index.md')},
    ],
    outputs: {draft: 'out/draft.md'},
    limits: {targetChars: 16000, maxChars: 20000},
  })
  const sandboxRoot = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'agent-sandbox-')), 'unit')
  return {staging, manifest, sandboxRoot}
}

function prepareFixture() {
  const fixture = stagingAndManifest()
  prepareSandbox({sandboxRoot: fixture.sandboxRoot, stagingRoot: fixture.staging, manifest: fixture.manifest})
  return fixture
}

/** The writing lanes' shape: a body and an advisory document, no commands. */
function stagingAndDocManifest() {
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-staging-'))
  fs.writeFileSync(path.join(staging, 'current.md'), '# Page\n\nCurrent body.\n')
  fs.writeFileSync(path.join(staging, 'diff.patch'), 'diff --git a/x b/x\n')
  fs.writeFileSync(path.join(staging, 'index.md'), 'Storage.md  (upstream page Storage.md)\n')
  const manifest = buildAgentManifest({
    product: 'zilliz-docs',
    batchId: 'doc-unit-2',
    groupId: 'node',
    stagingRoot: staging,
    inputs: [
      {role: 'fragment', sourcePath: path.join(staging, 'current.md')},
      {role: 'diff', sourcePath: path.join(staging, 'diff.patch')},
      {role: 'skeleton', sourcePath: path.join(staging, 'index.md')},
    ],
    outputs: {draft: 'out/draft.md', flags: 'out/flags.json'},
    limits: {targetChars: 16000, maxChars: 20000},
  })
  const sandboxRoot = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'agent-sandbox-')), 'unit')
  return {staging, manifest, sandboxRoot}
}

const flagsValidator = createFlagsValidator({allowedKinds: ['flag_cloud_incompatibility']})
const flagsDocument = {items: [{kind: 'flag_cloud_incompatibility', summary: 'Cloud does not support this.', evidence: [{source: 'sdk-source', ref: 'src/a.ts:Thing'}]}]}

function prepareDraftFixture() {
  const fixture = stagingAndDraftManifest()
  prepareSandbox({sandboxRoot: fixture.sandboxRoot, stagingRoot: fixture.staging, manifest: fixture.manifest})
  return fixture
}

function prepareDocFixture() {
  const fixture = stagingAndDocManifest()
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

test('collectSandboxOutputs accepts exactly the declared draft as text', () => {
  const fixture = prepareDraftFixture()
  // Deliberately valid JSON text: a draft must come back verbatim, never parsed.
  const body = '{"looks":"like json"}\n\n# Real body\n'
  fs.writeFileSync(path.join(fixture.sandboxRoot, 'out/draft.md'), body)
  let seen = null
  const collected = collectSandboxOutputs({
    sandboxRoot: fixture.sandboxRoot,
    manifest: fixture.manifest,
    validateDraft: (text, manifest) => {
      seen = {text, batchId: manifest.batchId}
    },
  })
  assert.equal(collected.draft, body)
  assert.deepEqual(collected.files, ['out/draft.md'])
  assert.equal(collected.patch, undefined)
  assert.deepEqual(seen, {text: body, batchId: 'doc-unit-1'})
  // The hook is optional; the collector alone still returns the text.
  assert.equal(collectSandboxOutputs({sandboxRoot: fixture.sandboxRoot, manifest: fixture.manifest}).draft, body)
  teardown(fixture)
})

test('collectSandboxOutputs fails a draft closed on a stray file, a symlink, and a mutated input', () => {
  const stray = prepareDraftFixture()
  fs.writeFileSync(path.join(stray.sandboxRoot, 'out/draft.md'), '# Draft\n')
  fs.writeFileSync(path.join(stray.sandboxRoot, 'out/notes.json'), '{"notes":[]}\n')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: stray.sandboxRoot, manifest: stray.manifest}),
    /AGENT_SANDBOX_OUTPUT_INVENTORY/,
  )
  teardown(stray)

  const symlinked = prepareDraftFixture()
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-outside-'))
  fs.writeFileSync(path.join(outside, 'draft.md'), '# Escaped\n')
  fs.symlinkSync(path.join(outside, 'draft.md'), path.join(symlinked.sandboxRoot, 'out', 'draft.md'))
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: symlinked.sandboxRoot, manifest: symlinked.manifest}),
    /AGENT_SANDBOX_OUTPUT_ENTRY_INVALID/,
  )
  cleanupSandbox(symlinked.sandboxRoot)
  fs.rmSync(path.dirname(symlinked.sandboxRoot), {recursive: true, force: true})
  fs.rmSync(symlinked.staging, {recursive: true, force: true})
  fs.rmSync(outside, {recursive: true, force: true})

  const mutatedInput = prepareDraftFixture()
  fs.writeFileSync(path.join(mutatedInput.sandboxRoot, 'out/draft.md'), '# Draft\n')
  const inputPath = path.join(mutatedInput.sandboxRoot, 'in/current.md')
  fs.chmodSync(path.dirname(inputPath), 0o755)
  fs.chmodSync(inputPath, 0o644)
  fs.writeFileSync(inputPath, '# Tampered\n')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: mutatedInput.sandboxRoot, manifest: mutatedInput.manifest}),
    /AGENT_SANDBOX_INPUT_MUTATED/,
  )
  teardown(mutatedInput)

  const mutatedManifest = prepareDraftFixture()
  fs.writeFileSync(path.join(mutatedManifest.sandboxRoot, 'out/draft.md'), '# Draft\n')
  const manifestPath = path.join(mutatedManifest.sandboxRoot, 'agent-manifest.json')
  fs.chmodSync(manifestPath, 0o644)
  const changed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  changed.outputs = {draft: 'out/other.md'}
  fs.writeFileSync(manifestPath, `${JSON.stringify(changed, null, 2)}\n`)
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: mutatedManifest.sandboxRoot, manifest: mutatedManifest.manifest}),
    /AGENT_SANDBOX_MANIFEST_MUTATED/,
  )
  teardown(mutatedManifest)
})

test('collectSandboxOutputs caps a draft and rejects an invalid draft validator', () => {
  const oversized = prepareDraftFixture()
  fs.writeFileSync(path.join(oversized.sandboxRoot, 'out/draft.md'), `# Draft\n${'x'.repeat(600 * 1024)}`)
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: oversized.sandboxRoot, manifest: oversized.manifest}),
    /AGENT_SANDBOX_OUTPUT_TOO_LARGE/,
  )
  teardown(oversized)

  const badHook = prepareDraftFixture()
  fs.writeFileSync(path.join(badHook.sandboxRoot, 'out/draft.md'), '# Draft\n')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: badHook.sandboxRoot, manifest: badHook.manifest, validateDraft: 'nope'}),
    /AGENT_SANDBOX_VALIDATOR_INVALID/,
  )
  teardown(badHook)
})

test('collectSandboxOutputs validates both a draft and a flags document when both are present', () => {
  const fixture = prepareDocFixture()
  fs.writeFileSync(path.join(fixture.sandboxRoot, 'out/draft.md'), '# Draft\n')
  fs.writeFileSync(path.join(fixture.sandboxRoot, 'out/flags.json'), `${JSON.stringify(flagsDocument)}\n`)
  let drafts = 0
  let flags = 0
  const collected = collectSandboxOutputs({
    sandboxRoot: fixture.sandboxRoot,
    manifest: fixture.manifest,
    validateDraft: () => {
      drafts += 1
    },
    validateFlags: (parsed, manifest) => {
      flags += 1
      assert.equal(manifest.batchId, 'doc-unit-2')
      return flagsValidator(parsed, manifest)
    },
  })
  assert.equal(drafts, 1)
  assert.equal(flags, 1)
  assert.equal(collected.draft, '# Draft\n')
  assert.deepEqual(collected.flags, flagsDocument)
  assert.deepEqual(collected.files, ['out/draft.md', 'out/flags.json'])
  assert.equal(collected.patch, undefined)
  teardown(fixture)
})

test('collectSandboxOutputs accepts flags only and draft only for a two-channel manifest', () => {
  const flagsOnly = prepareDocFixture()
  fs.writeFileSync(path.join(flagsOnly.sandboxRoot, 'out/flags.json'), JSON.stringify(flagsDocument))
  const collectedFlags = collectSandboxOutputs({
    sandboxRoot: flagsOnly.sandboxRoot,
    manifest: flagsOnly.manifest,
    validateFlags: flagsValidator,
  })
  assert.deepEqual(collectedFlags.flags, flagsDocument)
  assert.equal(collectedFlags.draft, undefined)
  assert.deepEqual(collectedFlags.files, ['out/flags.json'])
  teardown(flagsOnly)

  const draftOnly = prepareDocFixture()
  fs.writeFileSync(path.join(draftOnly.sandboxRoot, 'out/draft.md'), '# Draft\n')
  const collectedDraft = collectSandboxOutputs({
    sandboxRoot: draftOnly.sandboxRoot,
    manifest: draftOnly.manifest,
    validateFlags: flagsValidator,
  })
  assert.equal(collectedDraft.draft, '# Draft\n')
  assert.equal(collectedDraft.flags, undefined)
  assert.deepEqual(collectedDraft.files, ['out/draft.md'])
  teardown(draftOnly)

  // Neither file is the "declined proposal" case: collecting succeeds with no outputs.
  const neither = prepareDocFixture()
  const collectedNone = collectSandboxOutputs({
    sandboxRoot: neither.sandboxRoot,
    manifest: neither.manifest,
    validateFlags: flagsValidator,
  })
  assert.deepEqual(collectedNone.files, [])
  assert.equal(collectedNone.draft, undefined)
  assert.equal(collectedNone.flags, undefined)
  teardown(neither)
})

test('collectSandboxOutputs fails closed on a stray file in a two-channel unit', () => {
  const fixture = prepareDocFixture()
  fs.writeFileSync(path.join(fixture.sandboxRoot, 'out/draft.md'), '# Draft\n')
  fs.writeFileSync(path.join(fixture.sandboxRoot, 'out/notes.json'), '{}')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: fixture.sandboxRoot, manifest: fixture.manifest, validateFlags: flagsValidator}),
    /AGENT_SANDBOX_OUTPUT_INVENTORY/,
  )
  teardown(fixture)
})

test('collectSandboxOutputs requires the flags validator and propagates its rejection', () => {
  const missingHook = prepareDocFixture()
  fs.writeFileSync(path.join(missingHook.sandboxRoot, 'out/flags.json'), JSON.stringify(flagsDocument))
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: missingHook.sandboxRoot, manifest: missingHook.manifest}),
    /AGENT_SANDBOX_VALIDATOR_REQUIRED/,
  )
  teardown(missingHook)

  const rejected = prepareDocFixture()
  fs.writeFileSync(path.join(rejected.sandboxRoot, 'out/flags.json'), JSON.stringify({items: [{kind: 'update_metadata', summary: 'x', evidence: [{source: 'a', ref: 'b'}]}]}))
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: rejected.sandboxRoot, manifest: rejected.manifest, validateFlags: flagsValidator}),
    /AGENT_SANDBOX_FLAGS_KIND/,
  )
  teardown(rejected)

  const notJson = prepareDocFixture()
  fs.writeFileSync(path.join(notJson.sandboxRoot, 'out/flags.json'), 'not json\n')
  assert.throws(
    () => collectSandboxOutputs({sandboxRoot: notJson.sandboxRoot, manifest: notJson.manifest, validateFlags: flagsValidator}),
    /AGENT_SANDBOX_OUTPUT_JSON/,
  )
  teardown(notJson)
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