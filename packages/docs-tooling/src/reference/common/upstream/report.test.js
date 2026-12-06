'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {REPORT_SCHEMA_VERSION, renderReportMarkdown, reportStatus, validateReport, writeReport} = require('./report')

function report(overrides = {}) {
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    lane: 'rest',
    generatedOn: '2026-12-06T04:17:00.000Z',
    sources: [{id: 's', repository: 'o/r', trackedRef: 'master', pin: 'a'.repeat(40), head: 'a'.repeat(40), status: 'no-drift'}],
    ...overrides,
  }
}

test('validateReport accepts the v2 envelope and fails closed on each malformed shape', () => {
  validateReport(report(), {lane: {id: 'rest'}})
  assert.throws(() => validateReport(report({schemaVersion: '1.0'})), /schemaVersion must be 2.0/)
  assert.throws(() => validateReport(report({lane: undefined})), /no lane id/)
  assert.throws(() => validateReport(report(), {lane: {id: 'cli'}}), /lane rest is not cli/)
  assert.throws(() => validateReport(report({generatedOn: 'yesterday'})), /ISO generatedOn/)
  assert.throws(() => validateReport(report({sources: []})), /no sources/)
  assert.throws(() => validateReport(report({sources: [{id: 's', pin: 'x', head: null, status: 'broken'}]})), /unknown status/)
  assert.throws(() => validateReport(report({sources: [{id: 's', pin: 'x', head: 'y', status: 'drift'}]})), /no drift record/)
  assert.throws(() => validateReport(report({sources: [{id: 's', pin: 'x', head: 'y', status: 'no-drift', drift: {kind: 'x'}}]})), /not drifting but carries a drift record/)
  assert.throws(() => validateReport(report({sources: [
    {id: 's', pin: 'x', head: 'y', status: 'no-drift'},
    {id: 's', pin: 'x', head: 'y', status: 'no-drift'},
  ]})), /missing or duplicated/)
})

test('reportStatus is the single rule: a drifting source or lane attention fails', () => {
  assert.equal(reportStatus(report()), 'success')
  assert.equal(reportStatus(report({sources: [{id: 's', pin: 'a', head: 'b', status: 'drift', drift: {kind: 'upstream-change'}}]})), 'fail')
  assert.equal(reportStatus(report({details: {attention: true}})), 'fail')
  assert.equal(reportStatus(report({details: {attention: false}})), 'success')
})

test('the generic markdown carries the status line, the per-source markers and the detail', () => {
  const markdown = renderReportMarkdown(report({
    details: {attention: true},
    sources: [
      {id: 'a', pin: 'x', head: 'x', status: 'no-drift'},
      {id: 'b', pin: 'x', head: 'y', status: 'drift', drift: {kind: 'upstream-change'}},
    ],
  }), {title: 'REST upstream drift watchdog', detailOf: source => (source.status === 'drift' ? 'moved' : '')})
  assert.match(markdown, /^## REST upstream drift watchdog — 2026-12-06T04:17:00.000Z/m)
  assert.match(markdown, /- status: \*\*fail\*\*/)
  assert.match(markdown, /✅ no drift/)
  assert.match(markdown, /⚠️ drift; moved/)
  assert.match(markdown, /- attention:/)
})

test('writeReport writes the canonical JSON and the lane markdown side by side', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upstream-report-'))
  try {
    writeReport(dir, report(), {markdown: '## custom\n'})
    assert.equal(fs.readFileSync(path.join(dir, 'watchdog-report.json'), 'utf8'), `${JSON.stringify(report(), null, 2)}\n`)
    assert.equal(fs.readFileSync(path.join(dir, 'watchdog-report.md'), 'utf8'), '## custom\n')
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})
test('validateReport allows head:null for release-pinned lanes', () => {
  validateReport(report({sources: [{id: 's', pin: 'a'.repeat(40), head: null, status: 'no-drift'}]}))
})
