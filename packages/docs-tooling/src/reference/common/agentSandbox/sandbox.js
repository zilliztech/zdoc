'use strict'

// Sandbox lifecycle for the refresh agents (design/13 §2.4, D12):
//   prepare  → build in/ (read-only allowlist) + out/ (only writable area)
//   preflight → prove out/ is writable and in/ is not, before any paid call
//   collect  → accept exactly the declared outputs, verify inputs unchanged
//
// The model runs with cwd=out/ and workspace-write, so writes can only land
// under out/. in/ is additionally chmod-ed read-only here as a second line of
// defense (the preflight fails closed if the OS ignores it, e.g. when running
// as root).

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const {parseAgentManifest, sha256File, validateAgentManifest} = require('./manifest')

const DEFAULT_MAX_OUTPUT_BYTES = 512 * 1024

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

function chmodTree(directory, {fileMode, dirMode}) {
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      chmodTree(full, {fileMode, dirMode})
      fs.chmodSync(full, dirMode)
    } else if (entry.isFile()) {
      fs.chmodSync(full, fileMode)
    } else {
      fail('AGENT_SANDBOX_UNSUPPORTED_ENTRY', full)
    }
  }
}

/** Materialize one batch sandbox. `stagingRoot` holds the host-side inputs; the
 * manifest's input paths determine what gets copied where. The sandbox root
 * must not exist yet, so a previous batch can never leak into the next. */
function prepareSandbox({sandboxRoot, stagingRoot, manifest}) {
  validateAgentManifest(manifest)
  if (!sandboxRoot || !stagingRoot) fail('AGENT_SANDBOX_USAGE', 'sandboxRoot and stagingRoot are required')
  if (fs.existsSync(sandboxRoot) && fs.readdirSync(sandboxRoot).length > 0) {
    fail('AGENT_SANDBOX_NOT_EMPTY', sandboxRoot)
  }
  fs.mkdirSync(sandboxRoot, {recursive: true})
  const resolvedStaging = fs.realpathSync(stagingRoot)
  for (const input of manifest.inputs) {
    const sourceRelative = input.path.slice('in/'.length)
    const source = path.join(resolvedStaging, sourceRelative)
    const resolvedSource = fs.realpathSync(source)
    if (path.relative(resolvedStaging, resolvedSource).startsWith('..')) {
      fail('AGENT_SANDBOX_SOURCE_OUTSIDE_STAGING', resolvedSource)
    }
    if (sha256File(resolvedSource) !== input.sha256) {
      fail('AGENT_SANDBOX_INPUT_SHA', input.path)
    }
    const target = path.join(sandboxRoot, input.path)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.copyFileSync(resolvedSource, target)
    if (sha256File(target) !== input.sha256) fail('AGENT_SANDBOX_COPY_SHA', input.path)
  }
  const manifestPath = path.join(sandboxRoot, 'agent-manifest.json')
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  fs.chmodSync(manifestPath, 0o444)
  fs.mkdirSync(path.join(sandboxRoot, 'out'), {recursive: true})
  // in/ becomes read-only last so the copy above still works.
  const inputRoot = path.join(sandboxRoot, 'in')
  chmodTree(inputRoot, {fileMode: 0o444, dirMode: 0o555})
  fs.chmodSync(inputRoot, 0o555)
  return {sandboxRoot, manifestPath, inputRoot: path.join(sandboxRoot, 'in'), outputRoot: path.join(sandboxRoot, 'out')}
}

/** Prove the sandbox behaves as promised before spending model tokens:
 * out/ accepts a write, in/ rejects one. Throws (fail closed) otherwise. */
function preflightSandbox({sandboxRoot}) {
  const outProbe = path.join(sandboxRoot, 'out', '.preflight-probe')
  const inProbe = path.join(sandboxRoot, 'in', '.preflight-probe')
  try {
    fs.writeFileSync(outProbe, 'probe')
    fs.unlinkSync(outProbe)
  } catch (error) {
    fail('AGENT_SANDBOX_OUTPUT_UNWRITABLE', `${outProbe}: ${error.code || error.message}`)
  }
  try {
    fs.writeFileSync(inProbe, 'probe')
    fs.rmSync(inProbe, {force: true})
    fail('AGENT_SANDBOX_INPUT_WRITABLE', 'in/ accepted a write; refusing to run the model')
  } catch (error) {
    if (error.code === 'EACCES' || error.code === 'EPERM' || error.code === 'EROFS') return {writableOut: true, readOnlyIn: true}
    if (String(error.message || '').includes('AGENT_SANDBOX_INPUT_WRITABLE')) throw error
    fail('AGENT_SANDBOX_PREFLIGHT_FAILED', `${inProbe}: ${error.code || error.message}`)
  }
}

function listFiles(root) {
  const files = []
  const walk = directory => {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const full = path.join(directory, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.isFile()) files.push(path.relative(root, full).split(path.sep).join('/'))
      else fail('AGENT_SANDBOX_UNSUPPORTED_ENTRY', full)
    }
  }
  walk(root)
  return files.sort()
}

/** Collect exactly the declared outputs. Anything else under out/ (or a
 * mutated input, or an oversized file) fails closed — only finished content
 * leaves the sandbox. */
function collectSandboxOutputs({sandboxRoot, manifest, validatePatch, maxOutputBytes = DEFAULT_MAX_OUTPUT_BYTES}) {
  validateAgentManifest(manifest)
  const onDisk = parseAgentManifest(fs.readFileSync(path.join(sandboxRoot, 'agent-manifest.json'), 'utf8'))
  if (JSON.stringify(onDisk) !== JSON.stringify(manifest)) fail('AGENT_SANDBOX_MANIFEST_MUTATED', 'manifest changed inside the sandbox')
  for (const input of manifest.inputs) {
    if (sha256File(path.join(sandboxRoot, input.path)) !== input.sha256) fail('AGENT_SANDBOX_INPUT_MUTATED', input.path)
  }

  const expected = new Set([manifest.outputs.patch, manifest.outputs.notes])
  const present = listFiles(path.join(sandboxRoot, 'out'))
  for (const file of present) {
    const sandboxPath = `out/${file}`
    if (!expected.has(sandboxPath)) fail('AGENT_SANDBOX_UNDECLARED_OUTPUT', sandboxPath)
  }
  if (!present.includes(manifest.outputs.patch.slice('out/'.length))) {
    fail('AGENT_SANDBOX_PATCH_MISSING', manifest.outputs.patch)
  }

  const readJson = sandboxPath => {
    const full = path.join(sandboxRoot, sandboxPath)
    const stat = fs.statSync(full)
    if (stat.size > maxOutputBytes) fail('AGENT_SANDBOX_OUTPUT_TOO_LARGE', `${sandboxPath}: ${stat.size}`)
    try {
      return JSON.parse(fs.readFileSync(full, 'utf8'))
    } catch (error) {
      fail('AGENT_SANDBOX_OUTPUT_JSON', `${sandboxPath}: ${error.message}`)
    }
  }

  const patch = readJson(manifest.outputs.patch)
  if (validatePatch) validatePatch(patch, manifest)
  const notes = present.includes(manifest.outputs.notes.slice('out/'.length)) ? readJson(manifest.outputs.notes) : null
  return {patch, notes, files: present.map(file => `out/${file}`)}
}

/** Remove a prepared sandbox. Refuses paths outside the OS temp dir so a
 * mistaken argument cannot delete repository content. */
function makeWritable(directory) {
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      makeWritable(full)
      fs.chmodSync(full, 0o755)
    } else if (entry.isFile()) {
      fs.chmodSync(full, 0o644)
    }
  }
}

function cleanupSandbox(sandboxRoot) {
  const resolved = fs.realpathSync(sandboxRoot)
  const tempRoot = fs.realpathSync(os.tmpdir())
  if (!path.relative(tempRoot, resolved) || path.relative(tempRoot, resolved).startsWith('..')) {
    fail('AGENT_SANDBOX_CLEANUP_OUTSIDE_TEMP', resolved)
  }
  makeWritable(resolved)
  fs.chmodSync(resolved, 0o755)
  fs.rmSync(resolved, {recursive: true, force: true})
}

module.exports = {
  cleanupSandbox,
  collectSandboxOutputs,
  prepareSandbox,
  preflightSandbox,
}