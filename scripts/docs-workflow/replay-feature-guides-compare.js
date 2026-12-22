'use strict'

const assert = require('node:assert/strict')
const pilot = 'external-collection-structarray-projection'
const pages = ['external-collection-limits', 'use-collection-from-a-dedicated-cluster-as-data-source']
const steps = ['seed', 'promote', 'withdraw']
const sha = /^[0-9a-f]{40}$/
const digest = /^[0-9a-f]{64}$/

function checkReport(report, lane, expected) {
  assert.equal(report.lane, lane)
  for (const [key, value] of Object.entries(expected)) assert.equal(report.identity[key], value, key)
  for (const key of ['head', 'source', 'dev', 'tree', 'baseline']) assert.match(report.identity[key], sha)
  assert.deepEqual(report.results.map(row => row.step), steps)
  let baseline = report.identity.baseline
  for (const row of report.results) {
    const { step, proof, timing, totalMs, cloudHits, shared, localized } = row
    const candidate = lane === 'incremental' && step !== 'seed'
    assert.equal(proof.dev, baseline)
    for (const key of ['master', 'enTree', 'final', 'tree', 'english', 'chinese']) assert.match(proof[key], sha)
    baseline = proof.final
    for (const key of ['en', 'zh-CN']) assert.match(proof.toc[key], digest)
    const { cloud, shared: sharedPages, localized: zh } = proof.counts
    for (const n of [cloud, sharedPages, zh]) assert.ok(Number.isSafeInteger(n) && n > 0)
    assert.ok(cloud > pages.length)
    assert.equal(cloudHits, candidate ? cloud - pages.length : 0)
    assert.ok(Number.isSafeInteger(shared) && shared <= sharedPages)
    if (candidate) {
      assert.ok(shared > 0, 'No Shared first-render candidate was verified')
      assert.equal(localized.reused + localized.compiled, zh)
      assert.equal(localized.outputsChanged, 0)
    } else {
      assert.equal(shared, 0)
      assert.equal(localized, null)
    }
    const required = ['en.shared-generate', 'en.cloud-generate', 'zh-CN.prepare-and-build']
    if (step !== 'seed') {
      required.push('validation.en.build', 'validation.zh-CN.build')
      assert.match(proof.validation, sha)
      for (const locale of ['en', 'ja-JP', 'zh-CN']) assert.match(proof.routes[locale], digest)
      assert.equal(proof.views, 8)
    }
    for (const key of required) assert.ok(Number.isSafeInteger(timing[key]) && timing[key] > 0, key)
    assert.ok(Number.isSafeInteger(totalMs) && totalMs > 0)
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
      step, fullMs: totalMs, incrementalMs: other.totalMs,
      fullCloudMs: timing['en.cloud-generate'], incrementalCloudMs: other.timing['en.cloud-generate'],
      fullSharedMs: timing['en.shared-generate'], incrementalSharedMs: other.timing['en.shared-generate'],
      cloudHits: other.cloudHits, sharedFirstRenders: other.shared,
      localizedProbeHits: other.localized?.reused ?? null, localizedProbeMs: other.localized?.ms ?? null,
    }
  })
}

module.exports = { compareReports, pilot, pages, steps }
