'use strict'

// Sandbox lifecycle for the refresh agents (design/13 §2.4, D12):
//   prepare   → build in/ (read-only allowlist) + out/ (only writable area)
//   preflight → prove out/ is writable and the root + in/ are not, before any paid call
//   collect   → accept the declared outputs only, no symlinks, inputs unchanged
//
// A manifest declares at least one output channel — `patch` (`out/*.json`, the
// CLI lane, required when declared), `draft` (`out/*.md`), `flags`
// (`out/*.json`) — and the collector accepts exactly a SUBSET of them: any
// declared draft/flags file may be absent (the model declined that channel), a
// declared patch may not, no undeclared entry may appear, and every present
// output is validated by its own handler (`validatePatch`, `validateDraft`,
// `validateFlags`).
//
// The model runs with cwd=out/, so its cwd contains only the writable area. As
// defense in depth the sandbox root is chmod-ed read-only too (only out/ stays
// writable), and the collector re-verifies the whole layout with lstat/O_NOFOLLOW
// — a replaced out/ symlink or a stray root file is a hard failure, not something
// the runner configuration is trusted to prevent. Note what this is and is not:
// on hosted runners `workspace-write` needs bubblewrap, so production agents run
// with `danger-full-access` and these permissions are context isolation, not a
// write barrier (CA-WP8 D8). Safety rests on the collector and the downstream
// gates, not on the model obeying the sandbox.

const fs = require('node:fs')
const path = require('node:path')

const {canonicalText, parseAgentManifest, sha256File, validateAgentManifest} = require('./manifest')

const DEFAULT_MAX_OUTPUT_BYTES = 512 * 1024
const NO_FOLLOW = fs.constants.O_NOFOLLOW || 0
const EXPECTED_ROOT_ENTRIES = ['agent-manifest.json', 'in', 'out']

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

function makeWritable(directory) {
  // Chmod before descending so a model-authored 000 directory cannot block us.
  fs.chmodSync(directory, 0o755)
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    const full = path.join(directory, entry.name)
    if (entry.isSymbolicLink()) {
      // A tampered sandbox may contain a replaced symlink; unlink it, never follow.
      fs.rmSync(full, {force: true})
    } else if (entry.isDirectory()) {
      makeWritable(full)
    } else if (entry.isFile()) {
      fs.chmodSync(full, 0o644)
    } else {
      fail('AGENT_SANDBOX_UNSUPPORTED_ENTRY', full)
    }
  }
}

function assertDirectoryNoFollow(target, label) {
  let stat
  try {
    stat = fs.lstatSync(target)
  } catch (error) {
    fail('AGENT_SANDBOX_LAYOUT', `${label}: ${error.code || error.message}`)
  }
  if (stat.isSymbolicLink()) fail('AGENT_SANDBOX_SYMLINK', label)
  if (!stat.isDirectory()) fail('AGENT_SANDBOX_LAYOUT', `${label} is not a directory`)
  return stat
}

/** Materialize one batch sandbox. The root must be absolute and empty/absent;
 * `stagingRoot` holds the host-side inputs; the manifest's input paths decide
 * what is copied. Any failure removes the partial tree before rethrowing so a
 * retry starts clean. */
function prepareSandbox({sandboxRoot, stagingRoot, manifest}) {
  validateAgentManifest(manifest)
  if (!sandboxRoot || !stagingRoot) fail('AGENT_SANDBOX_USAGE', 'sandboxRoot and stagingRoot are required')
  if (!path.isAbsolute(sandboxRoot)) fail('AGENT_SANDBOX_ROOT_NOT_ABSOLUTE', sandboxRoot)
  try {
    fs.mkdirSync(sandboxRoot, {recursive: true})
    if (fs.readdirSync(sandboxRoot).length > 0) fail('AGENT_SANDBOX_NOT_EMPTY', sandboxRoot)
    const resolvedStaging = fs.realpathSync(stagingRoot)
    for (const input of manifest.inputs) {
      const sourceRelative = input.path.slice('in/'.length)
      const source = path.join(resolvedStaging, sourceRelative)
      const resolvedSource = fs.realpathSync(source)
      if (path.relative(resolvedStaging, resolvedSource).startsWith('..')) {
        fail('AGENT_SANDBOX_SOURCE_OUTSIDE_STAGING', resolvedSource)
      }
      if (sha256File(resolvedSource) !== input.sha256) fail('AGENT_SANDBOX_INPUT_SHA', input.path)
      if (fs.statSync(resolvedSource).size !== input.bytes) fail('AGENT_SANDBOX_INPUT_BYTES', input.path)
      const target = path.join(sandboxRoot, input.path)
      fs.mkdirSync(path.dirname(target), {recursive: true})
      fs.copyFileSync(resolvedSource, target)
      if (sha256File(target) !== input.sha256) fail('AGENT_SANDBOX_COPY_SHA', input.path)
    }
    const manifestPath = path.join(sandboxRoot, 'agent-manifest.json')
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
    fs.chmodSync(manifestPath, 0o444)
    const inputRoot = path.join(sandboxRoot, 'in')
    const outputRoot = path.join(sandboxRoot, 'out')
    fs.mkdirSync(outputRoot, {recursive: true})
    // in/ and the sandbox root become read-only last so the writes above work.
    chmodTree(inputRoot, {fileMode: 0o444, dirMode: 0o555})
    fs.chmodSync(inputRoot, 0o555)
    fs.chmodSync(outputRoot, 0o755)
    fs.chmodSync(sandboxRoot, 0o555)
    return {sandboxRoot, manifestPath, inputRoot, outputRoot}
  } catch (error) {
    try {
      if (fs.existsSync(sandboxRoot)) {
        makeWritable(sandboxRoot)
        fs.rmSync(sandboxRoot, {recursive: true, force: true})
      }
    } catch {
      // Best-effort cleanup; the original error is the one worth reporting.
    }
    throw error
  }
}

function assertWriteDenied(target, code) {
  try {
    fs.writeFileSync(target, 'probe')
    fs.rmSync(target, {force: true})
    fail(code, 'accepted a write; refusing to run the model')
  } catch (error) {
    if (String(error.message || '').includes(code)) throw error
    if (error.code === 'EACCES' || error.code === 'EPERM' || error.code === 'EROFS') return
    fail('AGENT_SANDBOX_PREFLIGHT_FAILED', `${target}: ${error.code || error.message}`)
  }
}

/** Prove the sandbox behaves as promised before spending model tokens:
 * out/ accepts a write; the root, in/, and the manifest reject one. */
function preflightSandbox({sandboxRoot}) {
  assertDirectoryNoFollow(sandboxRoot, 'sandbox root')
  const outProbe = path.join(sandboxRoot, 'out', '.preflight-probe')
  try {
    fs.writeFileSync(outProbe, 'probe')
    fs.unlinkSync(outProbe)
  } catch (error) {
    fail('AGENT_SANDBOX_OUTPUT_UNWRITABLE', `${outProbe}: ${error.code || error.message}`)
  }
  assertWriteDenied(path.join(sandboxRoot, '.preflight-probe'), 'AGENT_SANDBOX_ROOT_WRITABLE')
  assertWriteDenied(path.join(sandboxRoot, 'in', '.preflight-probe'), 'AGENT_SANDBOX_INPUT_WRITABLE')
  if (listOutputFiles(sandboxRoot).length !== 0) fail('AGENT_SANDBOX_OUTPUT_NOT_EMPTY', 'out/ was not empty after preflight')
  return {writableOut: true, readOnlyRoot: true, readOnlyIn: true}
}

function listInputFiles(sandboxRoot) {
  const inputRoot = path.join(sandboxRoot, 'in')
  const files = []
  const walk = directory => {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const full = path.join(directory, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.isFile()) files.push(path.relative(inputRoot, full).split(path.sep).join('/'))
      else fail('AGENT_SANDBOX_UNSUPPORTED_ENTRY', full)
    }
  }
  walk(inputRoot)
  return files.sort()
}

/** Inventory out/ strictly: regular files only, no directories (not even empty
 * ones), no symlinks or other special entries. */
function listOutputFiles(sandboxRoot) {
  const outputRoot = path.join(sandboxRoot, 'out')
  if (!fs.existsSync(outputRoot)) return []
  assertDirectoryNoFollow(outputRoot, 'out/')
  const files = []
  for (const entry of fs.readdirSync(outputRoot, {withFileTypes: true})) {
    const full = path.join(outputRoot, entry.name)
    if (entry.isSymbolicLink() || entry.isDirectory() || !entry.isFile()) {
      fail('AGENT_SANDBOX_OUTPUT_ENTRY_INVALID', path.relative(sandboxRoot, full))
    }
    files.push(path.relative(outputRoot, full).split(path.sep).join('/'))
  }
  return files.sort()
}

function readRegularFileNoFollow(file, sandboxPath, maxBytes) {
  let descriptor
  try {
    descriptor = fs.openSync(file, fs.constants.O_RDONLY | NO_FOLLOW)
  } catch (error) {
    fail('AGENT_SANDBOX_OUTPUT_ENTRY_INVALID', `${sandboxPath}: ${error.code || error.message}`)
  }
  try {
    const stat = fs.fstatSync(descriptor)
    if (!stat.isFile()) fail('AGENT_SANDBOX_OUTPUT_ENTRY_INVALID', `${sandboxPath}: not a regular file`)
    if (stat.nlink !== 1) fail('AGENT_SANDBOX_OUTPUT_ENTRY_INVALID', `${sandboxPath}: hard link`)
    if (stat.size > maxBytes) fail('AGENT_SANDBOX_OUTPUT_TOO_LARGE', `${sandboxPath}: ${stat.size}`)
    return fs.readFileSync(descriptor, 'utf8')
  } finally {
    fs.closeSync(descriptor)
  }
}

/** Collect the declared outputs. The root layout must be the manifest plus in/
 * plus out/; in/ must still hold exactly the declared inputs; out/ must hold a
 * subset of the declared outputs with no strays and no symlinks. A declared
 * `patch` is required (the CLI contract); a declared `draft` and `flags` are
 * optional, because a writing unit may decline to propose anything, propose a
 * body, an advisory finding, or both. Every present output is validated by its
 * own hook: `validatePatch` for patch, `validateFlags` for flags, and the
 * optional `validateDraft(text, manifest)` for a draft (never JSON-parsed). */
function collectSandboxOutputs({
  sandboxRoot, manifest, validatePatch, validateDraft, validateFlags, maxOutputBytes = DEFAULT_MAX_OUTPUT_BYTES,
}) {
  validateAgentManifest(manifest)
  const declared = manifest.outputs
  if (declared.patch !== undefined && typeof validatePatch !== 'function') {
    fail('AGENT_SANDBOX_VALIDATOR_REQUIRED', 'collectSandboxOutputs requires validatePatch for a patch output')
  }
  if (declared.flags !== undefined && typeof validateFlags !== 'function') {
    fail('AGENT_SANDBOX_VALIDATOR_REQUIRED', 'collectSandboxOutputs requires validateFlags for a flags output')
  }
  if (validateDraft !== undefined && typeof validateDraft !== 'function') {
    fail('AGENT_SANDBOX_VALIDATOR_INVALID', 'validateDraft must be a function when provided')
  }
  assertDirectoryNoFollow(sandboxRoot, 'sandbox root')
  assertDirectoryNoFollow(path.join(sandboxRoot, 'in'), 'in/')
  assertDirectoryNoFollow(path.join(sandboxRoot, 'out'), 'out/')

  const rootEntries = fs.readdirSync(sandboxRoot).sort()
  if (JSON.stringify(rootEntries) !== JSON.stringify(EXPECTED_ROOT_ENTRIES)) {
    fail('AGENT_SANDBOX_UNEXPECTED_ROOT_ENTRY', `expected ${EXPECTED_ROOT_ENTRIES.join(', ')}, found ${rootEntries.join(', ')}`)
  }

  const manifestPath = path.join(sandboxRoot, 'agent-manifest.json')
  const onDisk = parseAgentManifest(readRegularFileNoFollow(manifestPath, 'agent-manifest.json', maxOutputBytes))
  if (canonicalText(onDisk) !== canonicalText(manifest)) fail('AGENT_SANDBOX_MANIFEST_MUTATED', 'manifest changed inside the sandbox')

  const expectedInputs = manifest.inputs.map(input => input.path.slice('in/'.length)).sort()
  if (JSON.stringify(listInputFiles(sandboxRoot)) !== JSON.stringify(expectedInputs)) {
    fail('AGENT_SANDBOX_INPUT_INVENTORY', 'in/ does not match the declared inputs')
  }
  for (const input of manifest.inputs) {
    if (sha256File(path.join(sandboxRoot, input.path)) !== input.sha256) fail('AGENT_SANDBOX_INPUT_MUTATED', input.path)
  }

  const allowed = Object.keys(declared).map(channel => declared[channel].slice('out/'.length)).sort()
  const present = listOutputFiles(sandboxRoot)
  const stray = present.filter(name => !allowed.includes(name))
  if (stray.length > 0) {
    fail('AGENT_SANDBOX_OUTPUT_INVENTORY', `expected a subset of [${allowed.join(', ')}], found [${present.join(', ')}]`)
  }
  if (declared.patch !== undefined) {
    const patchName = declared.patch.slice('out/'.length)
    if (!present.includes(patchName)) {
      fail('AGENT_SANDBOX_OUTPUT_INVENTORY', `the declared patch ${patchName} is missing; found [${present.join(', ')}]`)
    }
  }

  const collected = {files: present.map(name => `out/${name}`)}
  if (declared.patch !== undefined && present.includes(declared.patch.slice('out/'.length))) {
    collected.patch = parseCollectedJson(sandboxRoot, declared.patch, maxOutputBytes)
    validatePatch(collected.patch, manifest)
  }
  if (declared.draft !== undefined && present.includes(declared.draft.slice('out/'.length))) {
    collected.draft = readRegularFileNoFollow(path.join(sandboxRoot, declared.draft), declared.draft, maxOutputBytes)
    if (validateDraft) validateDraft(collected.draft, manifest)
  }
  if (declared.flags !== undefined && present.includes(declared.flags.slice('out/'.length))) {
    collected.flags = parseCollectedJson(sandboxRoot, declared.flags, maxOutputBytes)
    validateFlags(collected.flags, manifest)
  }
  return collected
}

function parseCollectedJson(sandboxRoot, declaredPath, maxOutputBytes) {
  const text = readRegularFileNoFollow(path.join(sandboxRoot, declaredPath), declaredPath, maxOutputBytes)
  try {
    return JSON.parse(text)
  } catch (error) {
    fail('AGENT_SANDBOX_OUTPUT_JSON', `${declaredPath}: ${error.message}`)
  }
}

/** Remove a prepared sandbox. The agent-manifest.json marker must exist, so a
 * mistaken path cannot delete repository content; a missing sandbox is a
 * no-op (error-path cleanup stays idempotent). */
function cleanupSandbox(sandboxRoot) {
  if (!path.isAbsolute(sandboxRoot)) fail('AGENT_SANDBOX_ROOT_NOT_ABSOLUTE', sandboxRoot)
  if (!fs.existsSync(sandboxRoot)) return
  if (!fs.existsSync(path.join(sandboxRoot, 'agent-manifest.json'))) {
    fail('AGENT_SANDBOX_CLEANUP_UNMARKED', sandboxRoot)
  }
  makeWritable(sandboxRoot)
  fs.rmSync(sandboxRoot, {recursive: true, force: true})
}

module.exports = {
  cleanupSandbox,
  collectSandboxOutputs,
  prepareSandbox,
  preflightSandbox,
}