// Fragment structural and quality gates, run whenever a fragment changes.
//
// Structural rules hard-fail: they assert OpenAPI structural legality that
// every other gate (canonical bytes, inventory, publication contract)
// silently ignores. The #1583 refresh landed 36 response examples at
// `content.examples` — a sibling of the media type, invalid OpenAPI — and
// nothing noticed until a hand audit did. This file exists so that class of
// defect cannot land again.
//
// Quality rules ratchet against fragment-quality-baseline.json: upstream's
// placeholder `data` description ("Response payload; the type varies by
// endpoint.") and opaque unexpanded `data` objects flow into published docs
// verbatim. Occurrences already on the baseline are tolerated (they are
// known debt on published pages, tracked for a cleanup pass); ANY new
// occurrence fails, so every refresh that adopts upstream ops must either
// normalize the descriptions or tighten the baseline in the same reviewed
// change. Lower counts than the baseline are fine — tighten the baseline
// when you clean up.

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

import {scanFragmentsDir} from './fragmentQualityScan.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REST = path.resolve(HERE, '..')
const FRAGMENTS = path.join(REST, 'meta', 'openapi')
const BASELINE = JSON.parse(fs.readFileSync(path.join(HERE, 'fragment-quality-baseline.json'), 'utf8'))

const findings = scanFragmentsDir(FRAGMENTS)

test('response examples nest under the media type, not beside it', () => {
  assert.deepEqual(
    findings.misplacedExamples,
    [],
    `invalid example placement (examples must live in content/<media-type>, not on content):\n` +
      findings.misplacedExamples.map(x => `  ${x.id} ${x.code} at ${x.where}`).join('\n'),
  )
})

test('placeholder data descriptions stay within the baseline ratchet', () => {
  const unknown = findings.placeholderData.filter(x => !BASELINE.placeholderData.includes(x.id))
  assert.deepEqual(
    unknown,
    [],
    `new placeholder data descriptions beyond the baseline (${BASELINE.placeholderData.length} tolerated):\n` +
      `${unknown.map(x => `  ${x.id}`).join('\n')}\n` +
      `normalize the description (en/zh/ja) or tighten fragment-quality-baseline.json in the same change`,
  )
  const stale = BASELINE.placeholderData.filter(id => !findings.placeholderData.some(x => x.id === id))
  if (stale.length > 0) {
    console.log(`fragment-lint: ${stale.length} baseline placeholder entr(y/ies) no longer occur — tighten fragment-quality-baseline.json: ${stale.join('; ')}`)
  }
})

test('opaque unexpanded data objects stay within the baseline ratchet', () => {
  const unknown = findings.opaqueData.filter(x => !BASELINE.opaqueData.includes(x.id))
  assert.deepEqual(
    unknown,
    [],
    `new opaque data objects (type object, no properties) beyond the baseline:\n` +
      `${unknown.map(x => `  ${x.id}`).join('\n')}\n` +
      `expand the data schema or tighten fragment-quality-baseline.json in the same change`,
  )
  const stale = BASELINE.opaqueData.filter(id => !findings.opaqueData.some(x => x.id === id))
  if (stale.length > 0) {
    console.log(`fragment-lint: ${stale.length} baseline opaque entr(y/ies) no longer occur — tighten fragment-quality-baseline.json: ${stale.join('; ')}`)
  }
})
