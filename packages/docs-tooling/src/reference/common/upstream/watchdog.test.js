'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {runWatchdogLoop} = require('./watchdog')

test('runWatchdogLoop assembles the v2 envelope, writes it, and treats drift as data', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upstream-watchdog-'))
  try {
    const report = await runWatchdogLoop({
      lane: {id: 'rest'},
      outDir: dir,
      now: new Date('2026-12-06T04:17:00.000Z'),
      scan: async () => ({
        sources: [{id: 's', repository: 'o/r', trackedRef: 'master', pin: 'a'.repeat(40), head: 'b'.repeat(40), status: 'drift', drift: {kind: 'upstream-change'}}],
        details: {attention: false},
      }),
    })
    assert.equal(report.schemaVersion, '2.0')
    assert.equal(report.lane, 'rest')
    assert.equal(report.generatedOn, '2026-12-06T04:17:00.000Z')
    assert.deepEqual(report.details, {attention: false})
    const written = JSON.parse(fs.readFileSync(path.join(dir, 'watchdog-report.json'), 'utf8'))
    assert.deepEqual(written, report)
    assert.ok(fs.existsSync(path.join(dir, 'watchdog-report.md')))
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('runWatchdogLoop requires a scan function and a valid clock', async () => {
  await assert.rejects(() => runWatchdogLoop({lane: {id: 'x'}}), /SCAN_REQUIRED/)
  await assert.rejects(
    () => runWatchdogLoop({lane: {id: 'x'}, scan: async () => ({sources: []}), now: new Date('nope')}),
    /NOW_INVALID/,
  )
  await assert.rejects(
    () => runWatchdogLoop({lane: {id: 'x'}, scan: async () => ({})}),
    /SCAN_INVALID/,
  )
})
test('runWatchdogLoop applies the lane title and detail lines without a bespoke renderer', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'upstream-watchdog-title-'))
  try {
    await runWatchdogLoop({
      lane: {id: 'test'},
      outDir: dir,
      now: new Date('2026-12-06T04:17:00.000Z'),
      title: 'TEST upstream drift watchdog',
      detailOf: source => `pin ${source.pin}`,
      scan: async () => ({sources: [{id: 's', pin: 'a'.repeat(40), head: 'a'.repeat(40), status: 'no-drift'}]}),
    })
    const markdown = fs.readFileSync(path.join(dir, 'watchdog-report.md'), 'utf8')
    assert.match(markdown, /^## TEST upstream drift watchdog — 2026-12-06T04:17:00\.000Z/m)
    assert.match(markdown, /✅ no drift; pin a{40}/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})
