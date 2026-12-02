'use strict'

// Unit tests for the fragment audit report renderer, against synthetic
// findings shaped exactly like fragmentQualityScan output — the real scan
// over the live fragment tree is the lint test's job; here we pin the
// report contract (sections, counts, per-row fields).

const test = require('node:test')
const assert = require('node:assert/strict')
const {renderReport} = require('./fragment-audit-report.mjs')

const EMPTY = {
  misplacedExamples: [],
  placeholderData: [],
  opaqueData: [],
  successNoData: [],
  exampleShapeMismatches: [],
}

test('empty findings render five zero sections with none markers', () => {
  const report = renderReport(EMPTY)
  assert.match(report, /## Fragment response audit/)
  for (const title of [
    'Misplaced example blocks',
    'Placeholder data descriptions',
    'Opaque data objects',
    'Success envelopes without a declared data property',
    'Response examples contradicting the declared data schema',
  ]) {
    assert.match(report, new RegExp(`### ${title}[^\\n]*— 0`))
    assert.match(report, /\(none\)/)
  }
})

test('populated findings render op ids, codes, details, and example names', () => {
  const report = renderReport({
    ...EMPTY,
    misplacedExamples: [{id: '41 GET /v2/clusters/versions', code: '200', where: 'responses.200.content.examples'}],
    placeholderData: [{id: '30 GET /v2/globalClusters', code: '200'}],
    exampleShapeMismatches: [{id: '22 POST /v2/clusters/createDedicated', code: '200', example: '1', detail: 'example data is array but declared data is object'}],
  })
  assert.match(report, /### Misplaced example blocks \(must nest under the media type\) — 1/)
  assert.match(report, /- 41 GET \/v2\/clusters\/versions \(200\) at responses\.200\.content\.examples/)
  assert.match(report, /- 30 GET \/v2\/globalClusters \(200\)/)
  assert.match(report, /- 22 POST \/v2\/clusters\/createDedicated \(200\) — example data is array but declared data is object \[example 1\]/)
})
