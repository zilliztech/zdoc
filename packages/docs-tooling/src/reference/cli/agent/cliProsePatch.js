'use strict'

// CLI instance adapter for the shared agent sandbox: the model may only edit
// prose (summary / description / shell completion / option descriptions and
// their zh-CN / ja-JP translations) on commands declared in the manifest.
// Structure — command path, flags, types, required-ness, examples, lifecycle —
// is owned by the extractor and the host assembler; a patch that tries to
// touch it is rejected here, before anything reaches the repository
// (design/13 §2.4, D12: node-level prose patch, never a whole-file overwrite).

const {assertExactKeys} = require('../../common/agentSandbox/manifest')

const PATCH_KEYS = ['batchId', 'items', 'notes', 'schemaVersion']
const ITEM_KEYS = ['command', 'description', 'options', 'shellCompletion', 'summary', 'x-i18n']
const PROSE_FIELDS = ['summary', 'description', 'shellCompletion']
const LOCALES = ['zh-CN', 'ja-JP']
const FLAG_OR_ARGUMENT = /^(?:--[a-z0-9][a-z0-9-]*|[A-Z][A-Z0-9_]*)$/
const NOTE_KEYS = ['command', 'field', 'reason']

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

function assertNonEmptyString(value, label) {
  if (typeof value !== 'string' || value.trim().length === 0) fail('CLI_PATCH_VALUE_INVALID', label)
  return value
}

function assertObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('CLI_PATCH_SHAPE', label)
  return value
}

function validateProsePatch(patch, manifest) {
  assertObject(patch, 'patch')
  for (const key of Object.keys(patch)) {
    if (!PATCH_KEYS.includes(key)) fail('CLI_PATCH_PATCH_KEY', key)
  }
  if (patch.schemaVersion !== '1.0') fail('CLI_PATCH_VERSION', String(patch.schemaVersion))
  if (patch.batchId !== manifest.batchId) fail('CLI_PATCH_BATCH_MISMATCH', `${patch.batchId} != ${manifest.batchId}`)
  if (!Array.isArray(patch.items)) fail('CLI_PATCH_ITEMS_EMPTY', 'items must be an array')
  if (patch.notes !== undefined && !Array.isArray(patch.notes)) fail('CLI_PATCH_NOTES', 'notes must be an array')
  if (patch.items.length === 0 && (!patch.notes || patch.notes.length === 0)) {
    fail('CLI_PATCH_ITEMS_EMPTY', 'a batch must carry at least one edit or one note')
  }

  const allowed = new Set(manifest.allowedCommands)
  const seen = new Set()
  for (const item of patch.items) {
    assertObject(item, 'item')
    for (const key of Object.keys(item)) {
      if (!ITEM_KEYS.includes(key)) fail('CLI_PATCH_ITEM_KEY', key)
    }
    assertNonEmptyString(item.command, 'item.command')
    if (!allowed.has(item.command)) fail('CLI_PATCH_COMMAND_NOT_ALLOWED', item.command)
    if (seen.has(item.command)) fail('CLI_PATCH_COMMAND_DUPLICATE', item.command)
    seen.add(item.command)
    let edits = 0
    for (const field of PROSE_FIELDS) {
      if (item[field] === undefined) continue
      assertNonEmptyString(item[field], `${item.command}.${field}`)
      edits += 1
    }
    if (item.options !== undefined) {
      assertObject(item.options, `${item.command}.options`)
      for (const [flag, text] of Object.entries(item.options)) {
        if (!FLAG_OR_ARGUMENT.test(flag)) fail('CLI_PATCH_FLAG_INVALID', flag)
        assertNonEmptyString(text, `${item.command}.options.${flag}`)
        edits += 1
      }
    }
    if (item['x-i18n'] !== undefined) {
      assertObject(item['x-i18n'], `${item.command}.x-i18n`)
      for (const locale of Object.keys(item['x-i18n'])) {
        if (!LOCALES.includes(locale)) fail('CLI_PATCH_LOCALE', locale)
        const localized = assertObject(item['x-i18n'][locale], `${item.command}.${locale}`)
        for (const key of Object.keys(localized)) {
          if (![...PROSE_FIELDS, 'options'].includes(key)) fail('CLI_PATCH_I18N_KEY', `${locale}.${key}`)
        }
        for (const field of PROSE_FIELDS) {
          if (localized[field] === undefined) continue
          assertNonEmptyString(localized[field], `${item.command}.${locale}.${field}`)
          edits += 1
        }
        if (localized.options !== undefined) {
          assertObject(localized.options, `${item.command}.${locale}.options`)
          for (const [flag, text] of Object.entries(localized.options)) {
            if (!FLAG_OR_ARGUMENT.test(flag)) fail('CLI_PATCH_FLAG_INVALID', `${locale}.${flag}`)
            assertNonEmptyString(text, `${item.command}.${locale}.options.${flag}`)
            edits += 1
          }
        }
      }
    }
    if (edits === 0) fail('CLI_PATCH_ITEM_EMPTY', item.command)
  }
  if (patch.notes !== undefined) {
    for (const note of patch.notes) {
      assertExactKeys(note, NOTE_KEYS, 'note')
      assertNonEmptyString(note.command, 'note.command')
      assertNonEmptyString(note.field, 'note.field')
      assertNonEmptyString(note.reason, 'note.reason')
    }
  }
  return patch
}

/** Everything the patch may NOT change. Compared before/after apply as
 * defense in depth: the real boundary is the fixed assignment list above, and
 * this projection catches any future edit that widens it by accident. */
function structuralProjection(command) {
  const {summary, description, shellCompletion, options, 'x-i18n': i18n, ...rest} = command
  const projection = {...rest}
  if (options !== undefined) {
    projection.options = options.map(option => ({
      kind: option.kind,
      flag: option.flag,
      aliases: option.aliases,
      type: option.type,
      required: option.required,
      requiredUnless: option.requiredUnless,
    }))
  }
  if (i18n !== undefined) {
    // Localized prose is writable too; only locale presence is structural.
    projection['x-i18n'] = Object.fromEntries(Object.entries(i18n).map(([locale, value]) => {
      const {summary: _s, description: _d, shellCompletion: _c, options: _o, ...other} = value
      return [locale, other]
    }))
  }
  return projection
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

/** Apply a patch that the manifest authorises. The manifest is required so
 * validation and application cannot diverge; duplicate commands in the
 * fragment fail closed instead of resolving last-wins. Only existing prose
 * nodes are writable: a field the fragment does not carry is a structural
 * addition and must go through host seeding, not the model. */
function applyProsePatch(fragment, patch, manifest) {
  if (!manifest) fail('CLI_PATCH_MANIFEST_REQUIRED', 'applyProsePatch requires the batch manifest')
  validateProsePatch(patch, manifest)
  const updated = clone(fragment)
  const byCommand = new Map()
  for (const command of updated.commands) {
    if (byCommand.has(command.command)) fail('CLI_PATCH_DUPLICATE_COMMAND', command.command)
    byCommand.set(command.command, command)
  }
  const applied = []
  for (const item of patch.items) {
    const command = byCommand.get(item.command)
    if (!command) fail('CLI_PATCH_UNKNOWN_COMMAND', item.command)
    const before = structuralProjection(command)
    for (const field of PROSE_FIELDS) {
      if (item[field] === undefined) continue
      if (command[field] === undefined) fail('CLI_PATCH_FIELD_NOT_WRITABLE', `${item.command}.${field}`)
      command[field] = item[field]
      applied.push({command: item.command, path: field})
    }
    if (item.options !== undefined) {
      for (const [flag, text] of Object.entries(item.options)) {
        const option = (command.options || []).find(candidate => candidate.flag === flag)
        if (!option) fail('CLI_PATCH_UNKNOWN_OPTION', `${item.command} ${flag}`)
        option.description = text
        applied.push({command: item.command, path: `options.${flag}`})
      }
    }
    if (item['x-i18n'] !== undefined) {
      for (const [locale, localized] of Object.entries(item['x-i18n'])) {
        const target = command['x-i18n'] && command['x-i18n'][locale]
        if (!target) fail('CLI_PATCH_UNKNOWN_LOCALE', `${item.command} ${locale}`)
        for (const field of PROSE_FIELDS) {
          if (localized[field] === undefined) continue
          if (target[field] === undefined) fail('CLI_PATCH_FIELD_NOT_WRITABLE', `${item.command}.${locale}.${field}`)
          target[field] = localized[field]
          applied.push({command: item.command, path: `${locale}.${field}`})
        }
        if (localized.options !== undefined) {
          target.options = target.options || {}
          for (const [flag, text] of Object.entries(localized.options)) {
            const option = (command.options || []).find(candidate => candidate.flag === flag)
            if (!option) fail('CLI_PATCH_UNKNOWN_OPTION', `${item.command} ${locale} ${flag}`)
            target.options[flag] = text
            applied.push({command: item.command, path: `${locale}.options.${flag}`})
          }
        }
      }
    }
    const after = structuralProjection(command)
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      fail('CLI_PATCH_STRUCTURE_CHANGED', item.command)
    }
  }
  return {fragment: updated, applied}
}

module.exports = {applyProsePatch, structuralProjection, validateProsePatch}