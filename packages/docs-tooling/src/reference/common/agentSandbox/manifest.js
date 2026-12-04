'use strict'

// Agent sandbox manifest: the allowlist contract shared by the CLI, Terraform,
// and cloud-sdk refresh agents (design/13 §2.4, D12).
//
// The manifest is the ONLY thing the model may treat as input, and the ONLY
// declaration of what may leave the sandbox. It is built on the host from a
// staging directory, copied read-only into the sandbox, and re-validated when
// the outputs are collected. Nothing here is product-specific: roles are
// generic (fragment / diff / skeleton / evidence / seeds) and the required set
// is injected by the instance adapter.
//
// A manifest declares one or more output channels:
//   patch (`out/*.json`) — the CLI/Terraform shape: one JSON document the host
//                          parses and validates structurally. Required when
//                          declared, so the CLI lane is unchanged;
//   draft (`out/*.md`)   — the writing shape: the model authors the finished
//                          Markdown body in the sandbox and the host collects
//                          it as text, never as JSON;
//   flags (`out/*.json`) — the writing lane's advisory half: a strict JSON
//                          document of findings that carry no body (an
//                          incompatibility, a marker request, …).
// `draft` and `flags` are optional individually — the model may produce either,
// both, or neither — but a manifest must declare at least one channel, and the
// sandbox's out/ inventory must be a subset of the declared ones.
// `patch` stays the default so the CLI lane and its adapters are unchanged.

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const SHA256 = /^[a-f0-9]{64}$/
const PRODUCT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SAFE_RELATIVE_PATH = /^(?![\\/])(?!.*(?:^|\/)\.\.(?:\/|$))[A-Za-z0-9._/-]+$/
const ROLES = new Set(['fragment', 'diff', 'skeleton', 'evidence', 'seeds'])
const MANIFEST_KEYS = ['allowedCommands', 'batchId', 'createdAt', 'groupId', 'inputs', 'limits', 'outputs', 'product', 'schemaVersion']
const INPUT_KEYS = ['bytes', 'path', 'role', 'sha256']
/** The allowed output channels and the file shape each one must declare. */
const OUTPUT_SUFFIX = Object.freeze({patch: '.json', draft: '.md', flags: '.json'})
const OUTPUT_KEYS = Object.keys(OUTPUT_SUFFIX)
const DOC_OUTPUT_KEYS = ['draft', 'flags']
const LIMIT_KEYS = ['maxChars', 'targetChars']

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

function assertSafeRelativePath(value, label) {
  if (typeof value !== 'string' || !SAFE_RELATIVE_PATH.test(value)) {
    fail('AGENT_SANDBOX_PATH_INVALID', `${label}: ${value}`)
  }
  if (path.isAbsolute(value) || value.split('/').includes('..')) {
    fail('AGENT_SANDBOX_PATH_INVALID', `${label}: ${value}`)
  }
  return value
}

function assertExactKeys(value, expected, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('AGENT_SANDBOX_SHAPE', `${label} must be an object`)
  const actual = Object.keys(value).sort()
  const wanted = [...expected].sort()
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
    fail('AGENT_SANDBOX_KEYS', `${label} must have exactly [${wanted.join(', ')}], found [${actual.join(', ')}]`)
  }
}

function assertInsideStaging(sourcePath, stagingRoot, label) {
  const resolved = fs.realpathSync(sourcePath)
  const root = fs.realpathSync(stagingRoot)
  const relative = path.relative(root, resolved)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    fail('AGENT_SANDBOX_SOURCE_OUTSIDE_STAGING', `${label}: ${resolved}`)
  }
  return {resolved, relative: relative.split(path.sep).join('/')}
}

function canonicalJson(value) {
  if (Array.isArray(value)) return value.map(canonicalJson)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalJson(value[key])]))
  }
  return value
}

function canonicalText(value) {
  return JSON.stringify(canonicalJson(value))
}

/** A command allowlist is optional: only CLI-shaped products ask the model to run
 * commands. When present it must still be a unique list of bounded, control-free
 * strings, so an empty list and an absent one mean the same thing (no commands)
 * and neither can carry an injected newline. */
function assertAllowedCommandList(commands) {
  if (commands === undefined) return []
  if (!Array.isArray(commands)) fail('AGENT_SANDBOX_COMMANDS_INVALID', String(commands))
  if (new Set(commands).size !== commands.length) {
    fail('AGENT_SANDBOX_COMMANDS_DUPLICATE', 'allowedCommands must be unique')
  }
  for (const command of commands) {
    if (typeof command !== 'string' || command.length === 0 || command.length > 200) {
      fail('AGENT_SANDBOX_COMMAND_INVALID', String(command))
    }
    if (/[\u0000-\u001f\u007f]/.test(command)) fail('AGENT_SANDBOX_COMMAND_INVALID', JSON.stringify(command))
  }
  return [...commands]
}

/** Every declared output lives under `out/` with the extension its channel
 * requires, and a manifest declares at least one channel. Returns the declared
 * channel names in a stable order. */
function assertOutputs(outputs) {
  if (!outputs || typeof outputs !== 'object' || Array.isArray(outputs)) fail('AGENT_SANDBOX_SHAPE', 'outputs must be an object')
  for (const key of Object.keys(outputs)) {
    if (!OUTPUT_KEYS.includes(key)) {
      fail('AGENT_SANDBOX_KEYS', `outputs may only declare [${OUTPUT_KEYS.join(', ')}], found ${key}`)
    }
  }
  const declared = OUTPUT_KEYS.filter(key => outputs[key] !== undefined)
  if (declared.length === 0) {
    fail('AGENT_SANDBOX_OUTPUTS', `outputs must declare at least one of ${OUTPUT_KEYS.join(', ')}`)
  }
  for (const channel of declared) {
    assertSafeRelativePath(outputs[channel], `outputs.${channel}`)
    if (!outputs[channel].startsWith('out/')) {
      fail('AGENT_SANDBOX_OUTPUT_OUTSIDE_OUT', 'declared outputs must live under out/')
    }
    if (!outputs[channel].endsWith(OUTPUT_SUFFIX[channel])) {
      fail('AGENT_SANDBOX_OUTPUT_EXTENSION', `outputs.${channel} must end with ${OUTPUT_SUFFIX[channel]}`)
    }
  }
  return declared
}

function sha256Bytes(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function sha256File(file) {
  return sha256Bytes(fs.readFileSync(file))
}

/** Build the allowlist manifest for one batch. `inputs` are host-side source
 * files under `stagingRoot`; each is copied into the sandbox under
 * `in/<relative source path>` and bound by SHA-256. `allowedCommands` is
 * optional (non-CLI products pass nothing) and `outputs` defaults to the CLI
 * lane's single patch document. */
function buildAgentManifest({
  product,
  batchId,
  groupId,
  stagingRoot,
  inputs,
  allowedCommands,
  outputs = {patch: 'out/patch.json'},
  limits,
  requiredRoles = ['fragment', 'diff', 'skeleton'],
  createdAt = new Date().toISOString(),
}) {
  if (!PRODUCT.test(product || '')) fail('AGENT_SANDBOX_PRODUCT_INVALID', String(product))
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(batchId || '')) fail('AGENT_SANDBOX_BATCH_INVALID', String(batchId))
  if (!/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(groupId || '')) fail('AGENT_SANDBOX_GROUP_INVALID', String(groupId))
  if (!Array.isArray(inputs) || inputs.length === 0) fail('AGENT_SANDBOX_INPUTS_EMPTY', 'inputs must be non-empty')
  const commands = assertAllowedCommandList(allowedCommands)
  assertOutputs(outputs)
  assertLimits(limits)

  const records = []
  const seenPaths = new Set()
  for (const input of inputs) {
    if (!ROLES.has(input.role)) fail('AGENT_SANDBOX_ROLE_INVALID', String(input.role))
    const {relative} = assertInsideStaging(input.sourcePath, stagingRoot, input.role)
    const sandboxPath = `in/${relative}`
    assertSafeRelativePath(sandboxPath, 'sandbox input path')
    if (seenPaths.has(sandboxPath)) fail('AGENT_SANDBOX_INPUT_DUPLICATE', sandboxPath)
    seenPaths.add(sandboxPath)
    const bytes = fs.statSync(input.sourcePath).size
    records.push({
      role: input.role,
      path: sandboxPath,
      sha256: sha256File(input.sourcePath),
      bytes,
    })
  }
  for (const role of requiredRoles) {
    if (!records.some(record => record.role === role)) {
      fail('AGENT_SANDBOX_REQUIRED_ROLE', `missing required role ${role}`)
    }
  }

  const manifest = {
    schemaVersion: '1.0',
    product,
    batchId,
    groupId,
    inputs: records,
    allowedCommands: commands,
    outputs: {...outputs},
    limits,
    createdAt,
  }
  validateAgentManifest(manifest)
  return manifest
}

function assertLimits(limits) {
  if (!limits || typeof limits !== 'object' || Array.isArray(limits)) fail('AGENT_SANDBOX_LIMITS', 'limits required')
  const target = limits.targetChars
  const max = limits.maxChars
  if (!Number.isInteger(target) || target <= 0) fail('AGENT_SANDBOX_LIMITS', 'targetChars must be a positive integer')
  if (!Number.isInteger(max) || max < target) fail('AGENT_SANDBOX_LIMITS', 'maxChars must be >= targetChars')
}

function validateAgentManifest(manifest) {
  assertExactKeys(manifest, MANIFEST_KEYS, 'manifest')
  if (manifest.schemaVersion !== '1.0') fail('AGENT_SANDBOX_VERSION', String(manifest.schemaVersion))
  if (!PRODUCT.test(manifest.product || '')) fail('AGENT_SANDBOX_PRODUCT_INVALID', String(manifest.product))
  if (typeof manifest.createdAt !== 'string' || Number.isNaN(new Date(manifest.createdAt).getTime())) {
    fail('AGENT_SANDBOX_CREATED_AT', String(manifest.createdAt))
  }
  assertLimits(manifest.limits)
  assertAllowedCommandList(manifest.allowedCommands)
  assertOutputs(manifest.outputs)
  if (!Array.isArray(manifest.inputs) || manifest.inputs.length === 0) fail('AGENT_SANDBOX_INPUTS_EMPTY', 'inputs')
  const seenPaths = new Set()
  for (const input of manifest.inputs) {
    assertExactKeys(input, INPUT_KEYS, 'input')
    if (!ROLES.has(input.role)) fail('AGENT_SANDBOX_ROLE_INVALID', String(input.role))
    assertSafeRelativePath(input.path, 'input.path')
    if (!input.path.startsWith('in/')) fail('AGENT_SANDBOX_INPUT_OUTSIDE_IN', input.path)
    if (!SHA256.test(input.sha256 || '')) fail('AGENT_SANDBOX_INPUT_SHA', input.path)
    if (!Number.isInteger(input.bytes) || input.bytes < 0) fail('AGENT_SANDBOX_INPUT_BYTES', input.path)
    if (seenPaths.has(input.path)) fail('AGENT_SANDBOX_INPUT_DUPLICATE', input.path)
    seenPaths.add(input.path)
  }
  return manifest
}

function parseAgentManifest(text) {
  let manifest
  try {
    manifest = JSON.parse(text)
  } catch (error) {
    fail('AGENT_SANDBOX_MANIFEST_JSON', error.message)
  }
  return validateAgentManifest(manifest)
}

module.exports = {
  DOC_OUTPUT_KEYS,
  OUTPUT_KEYS,
  OUTPUT_SUFFIX,
  SHA256,
  canonicalText,
  assertExactKeys,
  assertSafeRelativePath,
  buildAgentManifest,
  parseAgentManifest,
  sha256File,
  validateAgentManifest,
}