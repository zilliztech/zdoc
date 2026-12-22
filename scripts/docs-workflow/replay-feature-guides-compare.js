'use strict'

const assert = require('node:assert/strict')
const pilot = 'external-collection-structarray-projection'
const pages = ['external-collection-limits', 'use-collection-from-a-dedicated-cluster-as-data-source']
const steps = ['seed', 'promote', 'withdraw']
const sha = /^[0-9a-f]{40}$/
const digest = /^[0-9a-f]{64}$/

function count(value, max = Number.MAX_SAFE_INTEGER) {
  assert.ok(Number.isSafeInteger(value) && value >= 0 && value <= max, 'Invalid count or duration')
}

function checkReport(report, lane, expected) {
  assert.equal(report.lane, lane)
  for (const [key, value] of Object.entries(expected)) assert.equal(report.identity[key], value, key)
  for (const key of ['head', 'source', 'dev', 'tree', 'baseline']) assert.match(report.identity[key], sha)
  assert.deepEqual(report.results.map(row => row.step), steps)
  let baseline = report.identity.baseline
  for (const row of report.results) {
    const { step, proof, timing, totalMs, cloudHits, shared, sharedReasons, localized } = row
    const candidate = lane === 'incremental' && step !== 'seed'
    assert.equal(proof.dev, baseline)
    for (const key of ['master', 'enTree', 'final', 'tree', 'english', 'chinese']) assert.match(proof[key], sha)
    baseline = proof.final
    for (const key of ['en', 'zh-CN']) assert.match(proof.toc[key], digest)
    const { cloud, shared: sharedPages, localized: zh } = proof.counts
    for (const n of [cloud, sharedPages, zh]) assert.ok(Number.isSafeInteger(n) && n > 0)
    assert.ok(cloud > pages.length)
    assert.equal(cloudHits, candidate ? cloud - pages.length : 0)
    count(shared, sharedPages)
    assert.ok(sharedReasons && typeof sharedReasons === 'object' && !Array.isArray(sharedReasons))
    let audited = 0
    for (const [reason, n] of Object.entries(sharedReasons)) {
      assert.match(reason, /^[a-z][a-z-]{0,48}$/)
      count(n, sharedPages)
      audited += n
    }
    assert.equal(audited, candidate ? sharedPages : 0)
    assert.equal(sharedReasons.candidate ?? 0, shared)
    if (candidate) {
      assert.ok(shared > 0, 'No Shared first-render candidate was verified')
      count(localized.reused, zh)
      count(localized.compiled, zh)
      count(localized.receiptsChanged, zh)
      count(localized.ms, totalMs - 1)
      assert.ok(localized.ms > 0)
      assert.equal(localized.reused + localized.compiled, zh)
      assert.equal(localized.outputsChanged, 0)
    } else {
      assert.equal(shared, 0)
      assert.equal(localized, null)
    }
    const required = ['en.shared-generate', 'en.cloud-generate', 'en.assembly', 'zh-CN.prepare-and-build', 'composition']
    if (step !== 'seed') {
      for (const site of ['en', 'zh-CN']) required.push('validation.' + site + '.build', 'validation.' + site + '.links')
      assert.match(proof.validation, sha)
      for (const locale of ['en', 'ja-JP', 'zh-CN']) assert.match(proof.routes[locale], digest)
      assert.equal(proof.views, 8)
    }
    assert.ok(Number.isSafeInteger(totalMs) && totalMs > 0)
    for (const key of [...required, 'seal', 'restore', ...Object.keys(timing)]) count(timing[key], totalMs)
    for (const key of required) assert.ok(timing[key] > 0, key)
  }
  const [seed, promote, withdraw] = report.results.map(row => row.proof)
  assert.notEqual(seed.english, promote.english)
  assert.equal(seed.english, withdraw.english)
  assert.equal(seed.chinese, promote.chinese)
  assert.equal(seed.chinese, withdraw.chinese)
  assert.deepEqual(seed.toc, withdraw.toc)
}

function compareReports(full, incremental, expected) {
  checkReport(full, 'full', expected)
  checkReport(incremental, 'incremental', expected)
  assert.deepEqual(incremental.identity, full.identity)
  return full.results.map(({ step, proof, totalMs, timing }, index) => {
    const other = incremental.results[index]
    assert.deepEqual(other.proof, proof, step + ' output or validation mismatch')
    return {
      step, fullMs: totalMs, incrementalMs: other.totalMs - (other.localized?.ms ?? 0),
      incrementalWithProbeMs: other.totalMs,
      fullCloudMs: timing['en.cloud-generate'], incrementalCloudMs: other.timing['en.cloud-generate'],
      fullSharedMs: timing['en.shared-generate'], incrementalSharedMs: other.timing['en.shared-generate'],
      cloudHits: other.cloudHits, sharedFirstRenders: other.shared,
      localizedProbeHits: other.localized?.reused ?? null, localizedProbeMs: other.localized?.ms ?? null,
    }
  })
}

module.exports = { compareReports, pilot, pages, steps }
