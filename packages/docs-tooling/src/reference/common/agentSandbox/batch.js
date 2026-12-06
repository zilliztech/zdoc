'use strict'

// Context budgeting for refresh batches (design/13 §2.4, D12).
//
// Units are the smallest thing the model may be asked about (for the CLI: one
// changed command with its skeleton node, diff slice, and evidence). Batches
// pack units greedily up to the hard character ceiling while aiming at the
// target; a unit that alone exceeds the ceiling fails closed instead of being
// silently truncated — truncation would drop the evidence the model needs.

const DEFAULT_TARGET_CHARS = 16000
const DEFAULT_MAX_CHARS = 20000

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

function serializedChars(value) {
  return JSON.stringify(value).length
}

/** Greedy, order-preserving packing. Units: [{id, chars}] (chars computed by
 * the caller from exactly what will be sent to the model). Returns
 * [{index, unitIds, chars}]. */
function planBatches(units, {targetChars = DEFAULT_TARGET_CHARS, maxChars = DEFAULT_MAX_CHARS} = {}) {
  if (!Array.isArray(units) || units.length === 0) fail('AGENT_BATCH_UNITS_EMPTY', 'units must be non-empty')
  if (!Number.isInteger(targetChars) || targetChars <= 0) fail('AGENT_BATCH_LIMITS', 'targetChars must be a positive integer')
  if (!Number.isInteger(maxChars) || maxChars < targetChars) fail('AGENT_BATCH_LIMITS', 'maxChars must be >= targetChars')
  const seen = new Set()
  for (const unit of units) {
    if (!unit || typeof unit.id !== 'string' || unit.id.length === 0) fail('AGENT_BATCH_UNIT_ID', String(unit && unit.id))
    if (seen.has(unit.id)) fail('AGENT_BATCH_UNIT_DUPLICATE', unit.id)
    seen.add(unit.id)
    if (!Number.isInteger(unit.chars) || unit.chars <= 0) fail('AGENT_BATCH_UNIT_SIZE', `${unit.id}: ${unit.chars}`)
    if (unit.chars > maxChars) {
      fail('AGENT_BATCH_UNIT_TOO_LARGE', `${unit.id}: ${unit.chars} > ${maxChars}; split the unit, never truncate it`)
    }
  }

  const batches = []
  let current = {index: batches.length, unitIds: [], chars: 0}
  for (const unit of units) {
    if (current.chars > 0 && current.chars + unit.chars > maxChars) {
      batches.push(current)
      current = {index: batches.length, unitIds: [], chars: 0}
    }
    current.unitIds.push(unit.id)
    current.chars += unit.chars
    if (current.chars >= targetChars) {
      batches.push(current)
      current = {index: batches.length, unitIds: [], chars: 0}
    }
  }
  if (current.chars > 0) batches.push(current)
  return batches
}

module.exports = {DEFAULT_MAX_CHARS, DEFAULT_TARGET_CHARS, planBatches, serializedChars}