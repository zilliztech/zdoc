'use strict'

// Runs from the pinned synthetic source checkout. The real publisher and the
// Shared regeneration guard both check the executing checkout's identity.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { createHash, createPublicKey } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { mock } = require('node:test')
const { loadTypeScript } = require('../lib/load-typescript')
const { publishPureGitGuides } = require('./pure-git-guides-publish')
const { validation } = require('./master-tooling-sync-guides')
const { createFirstRenderReplay } = require('./guides-shared-sources-replay')
const { readArtifact } = require('./replay-pure-git-publish-artifact')
const { pages, pilot } = require('./replay-feature-guides-compare')
const { gitBlobs } = require('../../packages/docs-tooling/src/lark/sharedPageFetch')
const localized = require('./guides-localized-sources')

const root = path.resolve(__dirname, '../..')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const tree = (commit, folder) => git('rev-parse', commit + (folder ? ':' + folder : '^{tree}'))
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const manifest = (tip, file) => JSON.parse(gitBlobs(root, tip, [file])[0])
const cloudFile = 'generated/en/manifests/cloud-pages/guides/_publication.json'
const zhBase = 'https://zdoc-images.oss-cn-hangzhou.aliyuncs.com'
const elapsed = start => Math.round(performance.now() - start)

async function verifyOverlay(master, final, validated) {
  const { localizationInputInventoryFile } = await import('../build/write-provenance.mjs')
  const { devOwnedPaths, masterAuthoritativePaths } = require('../../deploy/contracts/master-tooling-sync.json')
  const published = [...devOwnedPaths, localizationInputInventoryFile]
  const exclude = files => files.map(file => ':!' + file)
  // Compare tree objects even after the publisher removed its worktrees.
  git('diff', '--exit-code', '--name-only', final, validated, '--', ...published, ...exclude(masterAuthoritativePaths))
  git('diff', '--exit-code', '--name-only', master, validated, '--', '.', ...exclude(published))
  git('diff', '--exit-code', '--name-only', master, validated, '--', ...masterAuthoritativePaths)
}

function prepareCache({ master, dev, base, run, prior }) {
  // This models the offline producer contract. No GitHub identity is minted.
  const producer = {
    repository: 'zilliztech/zdoc', workflow: '.github/workflows/sync-master-tooling-to-dev.yml',
    ref: 'refs/heads/master', master, dev, run, attempt: 1,
  }
  const { createFeatureRun } = loadTypeScript(
    path.join(root, 'packages/docs-tooling/src/cloud-docs/adapters/handoff/feature-artifact.ts'))
  const cache = createFeatureRun({
    repositoryRoot: root, producer, base,
    prior: prior && {
      expected: prior.expected, published: prior.published, conclusion: 'success',
      receipts: new Map(prior.receipts), compiled: new Map(prior.compiled),
      publicKey: createPublicKey(prior.publicKey), read: limit => readArtifact(prior.storage, limit),
    },
  })
  assert.equal(cache.status, base ? 'verified' : 'cold')
  if (base) {
    assert.equal(cache.impact.experiment, 'english-body-only')
    assert.deepEqual(cache.impact.featureIds, [pilot])
    assert.deepEqual(cache.impact.navigation, [])
    assert.deepEqual(cache.impact.fallbackReasons, [])
    assert.deepEqual(cache.impact.bodies, pages.map(page => 'cloud-docs/guides/pages/' + page + '/source.md'))
  }
  return { cache, producer }
}

function seal({ cache, producer }, input, final, authority) {
  const bytes = gitBlobs(root, final, authority.pages.map(p => p.record))
  const receipts = new Map(authority.pages.map(({ page }, i) => [page, digest(bytes[i])]))
  const original = new Map(input.prior?.compiled)
  const compiled = new Map()
  for (const row of cache.audit) {
    const hit = row.reason === 'hit'
    const receipt = receipts.get(row.page)
    assert.equal(hit, Boolean(input.base) && !pages.includes(row.page), row.page + ': ' + row.reason)
    assert.equal(row.published.master, input.master)
    assert.equal(row.published.dev, input.dev)
    assert.equal(row.published.receipt, receipt)
    assert.equal(row.compiled.receipt, hit ? original.get(row.page) : receipt)
    compiled.set(row.page, row.compiled.receipt)
  }
  assert.equal(compiled.size, authority.pages.length)
  const payload = cache.finish(receipts, final)
  fs.writeFileSync(path.join(input.dir, 'payload'), payload, { flag: 'wx', mode: 0o600 })
  return { expected: producer, receipts: [...receipts], compiled: [...compiled] }
}

// Probe the real zero-drift decision independently. Reused receipts retain
// their original provenance and cannot replace a fresh full publication.
async function probeLocalized({ dir, master, dev, run }, final) {
  const baseline = path.join(dir, 'localized-baseline')
  git('worktree', 'add', '-q', '--detach', baseline, dev)
  try {
    const snapshot = path.join(dir, 'snapshot.json')
    const previous = 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json'
    const out = path.join(dir, 'localized')
    fs.writeFileSync(snapshot, gitBlobs(root, final, [previous])[0], { flag: 'wx' })
    await localized.main([
      '--operation', 'generate', '--workspace', root, '--baseline', baseline,
      '--master-sha', master, '--dev-baseline-sha', dev, '--snapshot', snapshot,
      '--out', out, '--previous-snapshot', previous, '--run-id', run, '--image-base-url', zhBase,
    ])
    const { bundle } = localized.loadLocalizedBundle(out, { masterSha: master, devBaselineSha: dev })
    assert.deepEqual(bundle.errors, [])
    const full = manifest(final, localized.LOCALIZED_PUBLICATION_AUTHORITY)
    const receipts = gitBlobs(root, final, full.pages.map(row => row.receipt))
    const expected = new Map(full.pages.map((row, i) => [row.page, receipts[i]]))
    let reused = 0
    let receiptsChanged = 0
    for (const row of bundle.outcomes) {
      assert.ok(['reused', 'success'].includes(row.status))
      if (row.status === 'reused') reused++
      const actual = expected.get(row.page)
      assert.ok(expected.delete(row.page), row.page)
      const receipt = JSON.parse(actual)
      const outputs = list => list.map(({ path, sha256 }) => [path, sha256]).sort()
      assert.deepEqual(outputs(row.outputs || [row.output]), outputs(receipt.outputs || [receipt.output]))
      if (row.receipt.sha256 !== digest(actual)) receiptsChanged++
    }
    assert.equal(expected.size, 0)
    return { reused, compiled: bundle.outcomes.length - reused, receiptsChanged, outputsChanged: 0 }
  } finally {
    git('worktree', 'remove', baseline)
  }
}

async function runStage(input) {
  const { lane, step, dir, master, base, dev, date, run, milvusRepo, dependencyRoot } = input
  assert.equal(git('rev-parse', 'HEAD'), master)
  assert.equal(git('remote'), 'replay')
  const remote = git('remote', 'get-url', '--all', 'replay')
  assert.equal(remote, path.join(path.dirname(dir), 'replay.git'))
  assert.equal(git('remote', 'get-url', '--push', '--all', 'replay'), remote)
  assert.equal(git('-C', remote, 'rev-parse', '--is-bare-repository'), 'true')
  const timing = {}
  const audit = []
  const start = performance.now()
  const handoff = lane === 'incremental' ? prepareCache(input) : null
  timing.restore = elapsed(start)
  const shared = handoff && base ? { replayFirstRender: createFirstRenderReplay(audit) } : {}
  const checks = site => [...validation(site), 'node scripts/docs-workflow/replay-feature-guides-validation.js']
  // Pin volatile publication times only. The parent's wall clock and each
  // worker's monotonic stage measurements continue to advance.
  mock.timers.enable({ apis: ['Date'], now: Date.parse(date) })
  const result = await publishPureGitGuides({
    repositoryRoot: root, remote: 'replay', dryRun: true, maxAttempts: 1, runnerTemp: dir,
    masterSha: master, baseMasterSha: base || master, forceBootstrap: !base,
    dependencyRoot, milvusRepo, runId: run, zhImageBaseUrl: zhBase,
    enImageBaseUrl: 'https://zdoc-images.s3.us-west-2.amazonaws.com',
    dependencies: handoff ? { buildCloudPageFn: handoff.cache.buildPageFn, sharedDependencies: shared } : {},
    siteValidationCommands: base ? { en: checks('en'), 'zh-CN': checks('zh-CN') } : {},
    environment: { ...process.env, FEATURE_REPLAY_STEP: step },
    onTiming: event => {
      timing[event.stage] = event.elapsedMs
      console.info('[feature-phase]', step, event.stage, event.elapsedMs)
    },
  })
  mock.timers.reset()
  assert.equal(result.status, 'dry_run', JSON.stringify(result.failure))
  assert.equal(result.baseSha, dev)
  const final = result.resultSha
  const state = manifest(final, 'generated/guides-publish-state.json')
  assert.equal(state.last_published_master_sha, master)
  assert.equal(state.dev_baseline_sha, dev)
  const en = state.sites.en
  const zh = state.sites['zh-CN']
  const counts = {
    shared: en.shared_outcomes.success, cloud: en.cloud_outcomes.success, localized: zh.localized_outcomes.success,
  }
  for (const [key, folder] of Object.entries({
    shared: 'shared-docs/guides/pages', cloud: 'cloud-docs/guides/pages', localized: 'localized-docs/zh-CN/guides/pages',
  })) {
    const directories = fs.readdirSync(folder, { withFileTypes: true }).filter(d => d.isDirectory())
    assert.equal(counts[key], directories.length, key + ' page coverage')
  }
  const authority = manifest(final, cloudFile)
  assert.ok(en.rebuild_all && zh.rebuild_all && !en.shared_skipped && authority.cache_eligible)
  assert.equal(authority.master_commit, master)
  assert.equal(authority.dev_baseline_commit, dev)
  assert.equal(authority.pages.length, counts.cloud)
  const proof = {
    master, dev, enTree: tree(result.enCommitSha), final, tree: tree(final),
    english: tree(final, 'content/en'), chinese: tree(final, 'content/zh-CN'), counts,
    toc: { en: en.toc_tree_sha256, 'zh-CN': zh.toc_tree_sha256 },
  }
  if (base) {
    const english = json(path.join(dir, 'validated-en.json'))
    const chinese = json(path.join(dir, 'validated-zh-CN.json'))
    assert.equal(english.tree, chinese.tree)
    proof.validation = english.tree
    await verifyOverlay(master, final, proof.validation)
    proof.routes = { ...english.routes, ...chinese.routes }
    proof.views = english.views
    const diff = git('diff', '--name-only', dev, final, '--', 'content/en').split('\n')
    const affected = authority.pages.filter(row => pages.includes(row.page))
    assert.equal(affected.length, pages.length)
    assert.deepEqual(diff.sort(), affected.flatMap(row => row.outputs.map(file => file.path)).sort())
  }
  const sealStart = performance.now()
  const retained = handoff && seal(handoff, input, final, authority)
  timing.seal = elapsed(sealStart)
  const probe = handoff && base
  if (probe) {
    assert.deepEqual(handoff.cache.impact.tocFingerprints.head, proof.toc)
    assert.equal(audit.length, counts.shared)
  }
  const probeStart = performance.now()
  const localized = probe ? { ...await probeLocalized(input, final), ms: elapsed(probeStart) } : null
  const summary = {
    step, proof, timing, cloudHits: handoff?.cache.audit.filter(row => row.reason === 'hit').length || 0,
    shared: audit.filter(row => row.reason === 'candidate').length,
    sharedReasons: Object.fromEntries(Object.entries(Object.groupBy(audit, row => row.reason)).map(([k, v]) => [k, v.length])),
    localized,
  }
  fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify({ summary, retained }), { flag: 'wx' })
}

if (require.main === module) {
  runStage(JSON.parse(fs.readFileSync(0))).catch(error => { console.error(error); process.exitCode = 1 })
}
