'use strict'

// One writing unit: the per-unit sandbox both docs lanes draft into (CA-WP8).
//
// A unit is the smallest thing the model may be asked to write — one cloud page
// (CA-WP5) or one transform fragment (CA-WP2). For each unit the host stages
// only the declared materials as read-only files under `in/`, hands the model a
// prompt that lists those files by relative name, byte size and purpose, runs
// one thread with cwd = `out/`, and collects the declared outputs: `draft.md`
// (the finished body) and/or `flags.json` (advisory findings that carry no
// body, so they never need a second writing architecture).
//
// Paths are cwd-relative because the thread starts IN `out/`: materials are
// `../in/<name>` and the outputs are `draft.md` / `flags.json`, while the host
// keeps addressing them as `out/draft.md` / `out/flags.json`. Metadata (ids,
// pages, confidence) is derived by the host from facts it already holds, so the
// model never names a file, page or id. Validation stays outside the sandbox —
// the lane's prompt-time checks, its link proof, and its build gate all run on
// the collected text with the model out of the loop.
//
// Budgeting never truncates: if a unit's materials plus prompt exceed the byte
// budget, the caller gets `overBudget` and must quarantine the unit with that
// reason. Slicing a diff or a page body would hand the model a partial truth it
// cannot know is partial.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')
const { buildAgentManifest } = require(path.join(
  REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'agentSandbox', 'manifest',
))
const {
  cleanupSandbox,
  collectSandboxOutputs,
  prepareSandbox,
  preflightSandbox,
} = require(path.join(
  REPOSITORY_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'common', 'agentSandbox', 'sandbox',
))

const DRAFT_OUTPUT = 'out/draft.md'
const FLAGS_OUTPUT = 'out/flags.json'
const OUTPUTS = Object.freeze({draft: DRAFT_OUTPUT, flags: FLAGS_OUTPUT})
// A malformed advisory document or malformed JSON is the model's own output, so
// it is a repair diagnostic; a tampered layout is not.
const REPAIRABLE_OUTPUT = /^AGENT_SANDBOX_(?:FLAGS_|OUTPUT_JSON)/
const DEFAULT_MAX_REPAIR_TURNS = 3
const DEFAULT_UNIT_BUDGET_BYTES = 120 * 1024
const DEFAULT_UNIT_TARGET_CHARS = 16000
const DEFAULT_UNIT_MAX_CHARS = 20000
const SAFE_MATERIAL_NAME = /^(?![\\/])(?!.*(?:^|\/)\.\.(?:\/|$))[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

/**
 * Replace every sandbox-local absolute path in `text` with a stable placeholder
 * so a repair prompt can carry build diagnostics without teaching the model the
 * runner's filesystem layout. The lane adds its own repository roots.
 */
function sanitizePaths(text, roots) {
  let sanitized = String(text ?? '')
  for (const [root, placeholder] of roots) {
    if (!root) continue
    sanitized = sanitized.split(root).join(placeholder)
    // A build may print the realpath of a symlinked temp dir.
    try {
      const real = fs.realpathSync(root)
      if (real !== root) sanitized = sanitized.split(real).join(placeholder)
    } catch {
      // The root is checked lazily; a missing one simply has nothing to replace.
    }
  }
  return sanitized
}

/** The file list the prompt is allowed to carry: relative sandbox paths, roles,
 * byte sizes and purposes. Never contents, never absolute paths. `path` is the
 * host-side view the report records; `promptPath` is what resolves from the
 * thread's cwd (`out/`), which is the sibling of `in/`. */
function describeMaterials(materials) {
  return materials.map(material => ({
    path: `in/${material.name}`,
    promptPath: `../in/${material.name}`,
    name: material.name,
    role: material.role,
    bytes: Buffer.byteLength(material.text, 'utf8'),
    purpose: material.purpose,
  }))
}

function assertMaterials(materials) {
  if (!Array.isArray(materials) || materials.length === 0) fail('AGENT_UNIT_MATERIALS_EMPTY', 'a unit needs at least one material')
  const seen = new Set()
  for (const material of materials) {
    if (!material || typeof material !== 'object') fail('AGENT_UNIT_MATERIAL_INVALID', String(material))
    if (!SAFE_MATERIAL_NAME.test(material.name || '')) fail('AGENT_UNIT_MATERIAL_NAME', String(material.name))
    if (seen.has(material.name)) fail('AGENT_UNIT_MATERIAL_DUPLICATE', material.name)
    seen.add(material.name)
    if (typeof material.text !== 'string') fail('AGENT_UNIT_MATERIAL_TEXT', material.name)
    if (typeof material.role !== 'string' || material.role.length === 0) fail('AGENT_UNIT_MATERIAL_ROLE', material.name)
    if (typeof material.purpose !== 'string' || material.purpose.length === 0) fail('AGENT_UNIT_MATERIAL_PURPOSE', material.name)
  }
}

/**
 * Materialize one unit and return a handle the caller drives:
 *
 *   const unit = prepareWritingUnit({...})
 *   if (unit.overBudget) { quarantine(unit.overBudget) } else {
 *     await unit.run()                 // one paid turn, cwd = out/
 *     const draft = unit.collect()     // {text} | {absent: true}, throws when tampered
 *     ... validate outside the sandbox ...
 *     await unit.repair(diagnostics)   // bounded; returns the same shape as collect()
 *     unit.cleanup()
 *   }
 *
 * `runThread` is the injected model transport (`scripts/lib/agent-thread.js` in
 * production, a fake runner in tests). It receives `{prompt, workingDirectory,
 * unit}` where `unit` is opaque metadata for test runners — the production
 * runner ignores it.
 */
function prepareWritingUnit({
  scratchRoot,
  unitId,
  product,
  groupId,
  materials,
  budgetBytes = DEFAULT_UNIT_BUDGET_BYTES,
  maxRepairTurns = DEFAULT_MAX_REPAIR_TURNS,
  promptBuilder,
  repairPromptBuilder,
  runThread,
  validateFlags,
  // Repair turns get the same transport retries as the first turn (`--retries`). A failed
  // attempt does not consume a repair turn: only a completed turn does.
  transportAttempts = 1,
  limits = { targetChars: DEFAULT_UNIT_TARGET_CHARS, maxChars: DEFAULT_UNIT_MAX_CHARS },
  unit = {},
}) {
  if (!scratchRoot || !path.isAbsolute(scratchRoot)) fail('AGENT_UNIT_SCRATCH_ROOT', String(scratchRoot))
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(unitId || '')) fail('AGENT_UNIT_ID', String(unitId))
  if (typeof promptBuilder !== 'function') fail('AGENT_UNIT_PROMPT_BUILDER', 'promptBuilder is required')
  if (typeof repairPromptBuilder !== 'function') fail('AGENT_UNIT_PROMPT_BUILDER', 'repairPromptBuilder is required')
  if (typeof runThread !== 'function') fail('AGENT_UNIT_RUN_THREAD', 'runThread is required')
  // The advisory channel is declared by every unit, so its validator is part of
  // the wiring: without it a flags document would be collected unvalidated.
  if (typeof validateFlags !== 'function') fail('AGENT_UNIT_FLAGS_VALIDATOR', 'validateFlags is required')
  if (!Number.isInteger(transportAttempts) || transportAttempts < 1) fail('AGENT_UNIT_TRANSPORT_ATTEMPTS', String(transportAttempts))
  if (!Number.isInteger(budgetBytes) || budgetBytes <= 0) fail('AGENT_UNIT_BUDGET', String(budgetBytes))
  if (!Number.isInteger(maxRepairTurns) || maxRepairTurns < 0) fail('AGENT_UNIT_REPAIR_TURNS', String(maxRepairTurns))
  assertMaterials(materials)

  const files = describeMaterials(materials)
  const prompt = String(promptBuilder({ files }) ?? '')
  const materialBytes = files.reduce((total, file) => total + file.bytes, 0)
  const promptBytes = Buffer.byteLength(prompt, 'utf8')
  const bytes = materialBytes + promptBytes
  if (bytes > budgetBytes) {
    const overBudget = {
      reason: 'unit_too_large',
      bytes,
      budget_bytes: budgetBytes,
      material_bytes: materialBytes,
      prompt_bytes: promptBytes,
      files: files.map(({ path: filePath, bytes: fileBytes }) => ({ path: filePath, bytes: fileBytes })),
    }
    const refuse = () => fail('AGENT_UNIT_OVER_BUDGET', `${bytes} > ${budgetBytes}; split the unit, never truncate it`)
    return {
      unitId,
      overBudget,
      prompt,
      files,
      bytes,
      sandboxRoot: undefined,
      outDir: undefined,
      sandboxPaths: [],
      repairTurns: 0,
      canRepair: () => false,
      run: async() => refuse(),
      collect: () => refuse(),
      repair: async() => refuse(),
      cleanup: () => {},
    }
  }

  fs.mkdirSync(scratchRoot, { recursive: true })
  const unitRoot = fs.mkdtempSync(path.join(path.resolve(scratchRoot), 'agentic-write-'))
  const stagingRoot = path.join(unitRoot, 'staging')
  const sandboxRoot = path.join(unitRoot, 'sandbox')
  const outDir = path.join(sandboxRoot, 'out')

  let manifest
  try {
    fs.mkdirSync(stagingRoot, { recursive: true })
    for (const material of materials) {
      const target = path.join(stagingRoot, material.name)
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.writeFileSync(target, material.text)
    }
    manifest = buildAgentManifest({
      product,
      batchId: unitId,
      groupId,
      stagingRoot,
      inputs: materials.map(material => ({ role: material.role, sourcePath: path.join(stagingRoot, material.name) })),
      outputs: { ...OUTPUTS },
      limits,
    })
    prepareSandbox({ sandboxRoot, stagingRoot, manifest })
    preflightSandbox({ sandboxRoot })
  } catch (error) {
    try {
      if (fs.existsSync(sandboxRoot)) cleanupSandbox(sandboxRoot)
    } catch {
      // Best effort: the original error is the one worth reporting.
    }
    fs.rmSync(unitRoot, { recursive: true, force: true })
    throw error
  }

  let repairTurns = 0
  const sandboxPaths = [
    [sandboxRoot, '<sandbox>'],
    [stagingRoot, '<staging>'],
    [unitRoot, '<unit>'],
  ]

  const handle = {
    unitId,
    unitRoot,
    stagingRoot,
    sandboxRoot,
    outDir,
    manifest,
    files,
    prompt,
    bytes,
    overBudget: null,
    /** Absolute paths the lane must also scrub from any diagnostic it feeds back. */
    sandboxPaths: sandboxPaths.map(([root]) => root),
    get repairTurns() {
      return repairTurns
    },
    canRepair() {
      return repairTurns < maxRepairTurns
    },
    /**
     * Run one turn. `options` are forwarded to the caller's `runThread` (CA-WP10 uses
     * `timeoutMs` to cap a turn by what is left of the run's wall-clock budget); the pool
     * cannot let them override the prompt, the workspace or the unit identity.
     */
    async run(turnPrompt = prompt, options = {}) {
      return runThread({ ...options, prompt: turnPrompt, workingDirectory: outDir, unit: { unitId, ...unit } })
    },
    /**
     * Collect the declared outputs (`draft.md` and/or `flags.json`). An empty
     * `out/` is a declined proposal (the model wrote neither file); any other
     * entry reaches the collector, so a stray file, a directory, a symlink (even
     * a dangling one), a mutated input or a rewritten manifest fails closed. A
     * malformed `flags.json` or malformed JSON is returned as `invalid` instead:
     * it is the model's own output, so the lane can hand it back as a repair
     * diagnostic.
     */
    collect() {
      let entries
      try {
        entries = fs.readdirSync(outDir)
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
        return { absent: true }
      }
      if (entries.length === 0) return { absent: true }
      try {
        const collected = collectSandboxOutputs({ sandboxRoot, manifest, validateFlags })
        const result = { files: collected.files }
        if (collected.draft !== undefined) result.text = collected.draft
        if (collected.flags !== undefined) result.flags = collected.flags
        return result
      } catch (error) {
        if (REPAIRABLE_OUTPUT.test(String(error && error.message))) {
          return { invalid: String(error.message), files: [] }
        }
        throw error
      }
    },
    /**
     * Run one bounded repair turn with sanitized diagnostics. Returns the same
     * shape as `collect()` plus `turn` — both channels, so a caller can replace
     * a revised `flags.json` or honour a deletion as a withdrawal. When the
     * budget is spent it returns `{exhausted: true}` without paying for another
     * turn; a transport failure is retried `transportAttempts` times and then
     * thrown, so the caller degrades the unit instead of losing the run.
     */
    async repair({ diagnostics, validate, ...options } = {}) {
      if (!handle.canRepair()) return { exhausted: true, turn: repairTurns, text: undefined }
      repairTurns += 1
      const sanitized = (Array.isArray(diagnostics) ? diagnostics : [diagnostics])
        .filter(value => value !== undefined && value !== null)
        .map(value => sanitizePaths(value, sandboxPaths))
      const repairPrompt = String(repairPromptBuilder({ files: handle.files, diagnostics: sanitized, turn: repairTurns }) ?? '')
      // A transient gateway failure on a repair turn must not abort the lane: retry it the same
      // way the first turn is retried, and only then let the error reach the caller (which
      // degrades that unit and keeps going).
      let lastError = null
      for (let attempt = 0; attempt < transportAttempts; attempt += 1) {
        try {
          await handle.run(repairPrompt, options)
          lastError = null
          break
        } catch (error) {
          lastError = error
        }
      }
      if (lastError) throw lastError
      const collected = handle.collect()
      if (validate && collected.text !== undefined) {
        const verdict = await validate(collected.text)
        return { ...collected, turn: repairTurns, verdict }
      }
      return { ...collected, turn: repairTurns }
    },
    cleanup() {
      try {
        if (fs.existsSync(sandboxRoot)) cleanupSandbox(sandboxRoot)
      } finally {
        fs.rmSync(unitRoot, { recursive: true, force: true })
      }
    },
  }
  return handle
}

/** A scratch root under the system temp directory, resolved so a sandbox never
 * lives under a symlinked ancestor (`/var` -> `/private/var` on macOS). */
function defaultScratchRoot(label = 'agentic-unit-') {
  return fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), label))
}

module.exports = {
  DEFAULT_MAX_REPAIR_TURNS,
  DEFAULT_UNIT_BUDGET_BYTES,
  DRAFT_OUTPUT,
  FLAGS_OUTPUT,
  OUTPUTS,
  defaultScratchRoot,
  describeMaterials,
  prepareWritingUnit,
  sanitizePaths,
}