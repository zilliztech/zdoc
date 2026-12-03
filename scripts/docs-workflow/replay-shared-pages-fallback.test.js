'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {spawnSync} = require('node:child_process')
const replay = require('./replay-shared-pages')
const {loadTypeScript} = require('../lib/load-typescript')
const {git, write} = loadTypeScript(path.join(replay.TOOLING, 'packages/docs-tooling/src/shared-docs/testing/build/demo.ts'))
const publication = require('../../packages/docs-tooling/src/lark/sharedPagePublication')
const timeout = 120000

async function commitConfig(options, file, bytes) {
  if (bytes === null) fs.rmSync(path.join(options.repositoryRoot, file))
  else await write(options.repositoryRoot, file, bytes)
  await git(options.repositoryRoot, 'add', '.'); await git(options.repositoryRoot, 'commit', '--quiet', '-m', 'Replay input change')
  options.masterCommit = await git(options.repositoryRoot, 'rev-parse', 'HEAD')
}

async function seed(t) {
  const options = await replay.replayFixture(t)
  await replay.regenerate(options); await replay.assemble(options); await replay.publish(options)
  return options
}

test('a fallback bundle suppresses the en source-cache save through both workflow cache gates', {timeout}, async t => {
  const options = await seed(t)
  await commitConfig(options, 'shared-docs/guides/pages/sample/page.yaml', 'broken: [')
  await replay.prepare(options); await replay.regenerate(options)
  assert.ok(options.bundle.outcomes.some(row => row.status === 'fallback'), JSON.stringify(options.bundle.outcomes.map(row => [row.record_id, row.status])))
  // Both gates read the bundle from the job's relative ROOT, so present the
  // production fallback bundle under the same shape the workflow uses.
  const gateDir = path.join(options.root, 'cache-gate')
  fs.cpSync(options.out, path.join(gateDir, 'tmp/docs-tooling/en/shared-pages/guides'), {recursive: true})
  const candidate = path.join(gateDir, 'candidate.json')
  fs.writeFileSync(candidate, JSON.stringify(options.candidate))
  const baseline = path.join(gateDir, 'baseline.json')
  fs.writeFileSync(baseline, JSON.stringify(options.preparation.previous_snapshot))
  // Gate 1: the cache-save decision must force saveRequired=false.
  const decision = spawnSync(process.execPath, [
    path.resolve(__dirname, 'guides-cache-save-decision.js'), 'decide',
    '--cache-version', 'v5', '--prefetch-mode', 'incremental',
    '--candidate', candidate, '--baseline', baseline,
  ], {encoding: 'utf8', cwd: gateDir})
  assert.equal(decision.status, 0, decision.stderr)
  assert.equal(decision.stdout.trim(), 'false')
  // Gate 2: the lifecycle records the skipped-shared-failure persistence and
  // refuses to record cache persistence for a partial shared run.
  const report = path.join(gateDir, 'guides-cache-generation.json')
  const lifecycle = spawnSync(process.execPath, [
    path.resolve(__dirname, 'guides-cache-generation-lifecycle.js'), 'report',
    '--cache-version', 'v5', '--save-required', 'false',
    '--selection-outcome', 'skipped', '--manifest-outcome', 'skipped',
    '--preparation-outcome', 'skipped', '--save-outcome', 'skipped',
    '--save-key', '', '--output', report,
  ], {encoding: 'utf8', cwd: gateDir})
  assert.equal(lifecycle.status, 0, lifecycle.stderr)
  const persisted = JSON.parse(fs.readFileSync(report, 'utf8'))
  assert.equal(persisted.persistence, 'skipped-shared-failure')
  assert.equal(persisted.saveRequired, false)
  assert.equal(persisted.saveKey, null)
  assert.equal(persisted.sourceCacheVersion, 'v5')
  const refusing = spawnSync(process.execPath, [
    path.resolve(__dirname, 'guides-cache-generation-lifecycle.js'), 'report',
    '--cache-version', 'v5', '--save-required', 'true',
    '--selection-outcome', 'success', '--manifest-outcome', 'success',
    '--preparation-outcome', 'success', '--save-outcome', 'success',
    '--save-key', 'key', '--output', path.join(gateDir, 'refused.json'),
  ], {encoding: 'utf8', cwd: gateDir})
  assert.equal(refusing.status !== 0, true, refusing.stdout)
  assert.match(refusing.stderr, /Partial shared run attempted cache persistence/)
})

test('[OWNERSHIP_PATH_MISMATCH][OWNERSHIP_CONFIG_MISSING][OWNERSHIP_REVERTED] per-page generation, path and configuration failures retain both outputs, receipt and active entry while sibling publishes', {timeout}, async t => {
  const options = await seed(t)
  const initialSnapshot = JSON.parse(fs.readFileSync(path.join(options.baselineRoot, replay.SNAPSHOT)))
  const previous = initialSnapshot.records.find(row => row.record_id === 'rec0')
  const preserved = [previous.shared_page.record, ...previous.output_paths]
  const before = Object.fromEntries(preserved.map(file => [file, fs.readFileSync(path.join(options.baselineRoot, file))]))
  const active = JSON.parse(fs.readFileSync(path.join(options.baselineRoot, publication.MANIFEST, 'active.json')))
  const config = 'shared-docs/guides/pages/sample/page.yaml'
  const original = fs.readFileSync(path.join(options.repositoryRoot, config), 'utf8')

  await write(options.repo, 'site/en/broken-image.md', fs.readFileSync(path.join(options.repo, 'site/en/sample.md'), 'utf8').replace('assets/diagram.png', 'assets/missing.png'))
  await write(options.repo, 'site/en/broken-link.md', fs.readFileSync(path.join(options.repo, 'site/en/sample.md'), 'utf8') + '\n[Missing destination](missing-destination.md)\n')
  await git(options.repo, 'add', '.'); await git(options.repo, 'commit', '--quiet', '-m', 'Invalid page fixtures')
  const invalidCommit = await git(options.repo, 'rev-parse', 'HEAD')
  await commitConfig(options, 'shared-docs/guides/pages/sample/lock.yaml', JSON.stringify({schema_version: 1, current: invalidCommit, next: invalidCommit}))

  for (const [name, bytes, code] of [
    ['generation', 'broken: [', 'SHARED_BUILD_FAILED'],
    ['target-path', original.replaceAll('tutorials/manage-data/sample', 'tutorials/missing/sample'), 'OWNERSHIP_PATH_MISMATCH'],
    ['missing-image', original.replace('site/en/sample.md', 'site/en/broken-image.md'), 'SHARED_BUILD_FAILED'],
    ['missing-link', original.replace('site/en/sample.md', 'site/en/broken-link.md'), 'SHARED_BUILD_FAILED'],
    ['config-missing', null, 'OWNERSHIP_CONFIG_MISSING'],
  ]) {
    await commitConfig(options, config, bytes)
    // The sibling must keep building rather than replaying, so the round still
    // pins a mixed build+fallback publication; rotate its pin per iteration.
    await write(options.repo, `site/en/iteration-${name}.md`, `---\nid: iteration-${name}.md\ntitle: Iteration ${name}\n---\n\nIteration body.\n`)
    await git(options.repo, 'add', '.'); await git(options.repo, 'commit', '--quiet', '-m', `Sibling pin ${name}`)
    const siblingCommit = await git(options.repo, 'rev-parse', 'HEAD')
    await commitConfig(options, 'shared-docs/guides/pages/sibling/lock.yaml', JSON.stringify({schema_version: 1, current: siblingCommit, next: siblingCommit}))
    await replay.prepare(options); await replay.regenerate(options)
    const failed = options.bundle.outcomes.find(row => row.record_id === 'rec0')
    assert.equal(failed.status, 'fallback', name); assert.equal(failed.code, code, name)
    assert.equal(options.bundle.outcomes.find(row => row.record_id === 'rec1').status, 'success')
    await replay.assemble(options); await replay.publish(options)
    for (const file of preserved) assert.deepEqual(fs.readFileSync(path.join(options.baselineRoot, file)), before[file], `${name}: ${file}`)
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(options.baselineRoot, publication.MANIFEST, 'active.json'))), active)
    assert.deepEqual(options.last.snapshot.records.find(row => row.record_id === 'rec0'), previous)
    assert.equal(options.last.result.publication.cache_eligible, false)
    assert.throws(() => require('./guides-source-cache').createSourceCacheManifest({workspace: options.last.assembly, snapshotPath: path.join(options.last.assembly, replay.SNAPSHOT)}), /Partial shared publication/)
    const note = require('../collect-build-card-notes').sharedPublicationNote({directory: path.join(options.last.assembly, 'packages/docs-tooling/src/lark/meta/reports')})
    assert.match(note, new RegExp(code)); assert.match(note, /rec0/)
  }
  // Active record reversal is a hard stop before a new source artifact or commit.
  const version = await git(options.bareRemote, 'rev-parse', 'refs/heads/dev')
  options.records[0].fields.Docs.link = 'https://example.feishu.cn/wiki/old'
  await assert.rejects(replay.prepare(options), /OWNERSHIP_REVERTED/)
  assert.equal(await git(options.bareRemote, 'rev-parse', 'refs/heads/dev'), version)
})

test('a failed new page with OWNERSHIP_PATH_MISMATCH never activates while existing selected siblings publish', {timeout}, async t => {
  const options = await replay.replayFixture(t)
  const added = structuredClone(options.records[0])
  added.record_id = 'new-record'; added.base_record_index = 3; added.fields.Slug = 'new'
  added.fields.Docs = {text: 'New page', link: 'https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/new'}
  options.records.push(added)
  const original = fs.readFileSync(path.join(options.repositoryRoot, 'shared-docs/guides/pages/sample/page.yaml'), 'utf8')
  await write(options.repositoryRoot, 'shared-docs/guides/pages/new/lock.yaml', JSON.stringify({schema_version: 1, current: options.upstreamCommit, next: options.upstreamCommit}))
  await commitConfig(options, 'shared-docs/guides/pages/new/page.yaml', original)
  await replay.prepare(options); await replay.regenerate(options)
  const failed = options.bundle.outcomes.find(row => row.record_id === 'new-record')
  assert.equal(failed.code, 'OWNERSHIP_PATH_MISMATCH'); assert.deepEqual(failed.baseline.outputs, [])
  await replay.assemble(options); await replay.publish(options)
  assert.equal(options.last.snapshot.records.some(row => row.record_id === 'new-record'), false)
  assert.equal(options.bundle.effective_active.pages.some(row => row.record === 'new-record'), false)
  assert.equal(fs.existsSync(path.join(options.last.assembly, publication.MANIFEST, 'new.json')), false)
  for (const physical of ['guides', 'byoc']) assert.equal(replay.files(path.join(options.last.assembly, `content/en/${physical}`)).some(file => /\/new\.mdx?$/.test(file)), false)
})
