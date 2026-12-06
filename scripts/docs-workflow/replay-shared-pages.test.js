'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const yaml = require('js-yaml')
const replay = require('./replay-shared-pages')
const {loadTypeScript} = require('../lib/load-typescript')
const {git, write} = loadTypeScript(path.join(replay.TOOLING, 'packages/docs-tooling/src/shared-docs/testing/build/demo.ts'))
const publication = require('../../packages/docs-tooling/src/lark/sharedPagePublication')
const {loadBundle} = require('../../packages/docs-tooling/src/lark/sharedPageBundle')
const timeout = 120000

async function commitConfig(options, file, bytes) {
  if (bytes === null) fs.rmSync(path.join(options.repositoryRoot, file))
  else await write(options.repositoryRoot, file, bytes)
  await git(options.repositoryRoot, 'add', '.'); await git(options.repositoryRoot, 'commit', '--quiet', '-m', 'Replay input change')
  options.masterCommit = await git(options.repositoryRoot, 'rev-parse', 'HEAD')
}

test('[9-2][9-6][T06] shared source artifact, offline tables, fresh assembly and local checkpoint publish activation and Cloud-only changes atomically', {timeout}, async t => {
  const {options, report} = await replay.runReplay()
  t.after(() => fs.rmSync(options.root, {recursive: true, force: true}))
  assert.equal(report.scenarios.length, 3)
  const sample = options.last.snapshot.records.find(row => row.record_id === 'rec0')
  assert.deepEqual(sample.output_paths, ['content/en/byoc/tutorials/manage-data/sample.mdx', 'content/en/guides/tutorials/manage-data/sample.md'])
  for (const file of sample.output_paths) {
    const text = fs.readFileSync(path.join(options.last.assembly, file), 'utf8')
    assert.match(text, /https:\/\/changed.example.test/)
    assert.match(text, /CHANGED_TOKEN/)
    assert.doesNotMatch(text, /OLD guides|OLD byoc/)
    assert.match(text, /!\[Diagram\]\(https:\/\/images\.example\.test\/shared\/[0-9a-f]{64}\.png\)/)
    assert.ok(text.includes('## Current heading\\{#current-heading}'))
    assert.match(text, /<Tabs/); assert.match(text, /value=['"]python['"]/); assert.match(text, /value=['"]java['"]/)
    const front = yaml.load(text.split('---')[1])
    assert.equal(front.channel, 'next'); assert.equal(front.sidebar_label, 'Fresh Base label')
    assert.equal(front.custom_edit_url, 'https://github.com/milvus-io/milvus-docs/edit/release%2Fdocs/site/en/sample.md')
  }
  for (const [manual, prefix] of [['guides', '/docs'], ['guides-byoc', '/docs/byoc']]) {
    const ref = options.last.sidebars[manual].flatMap(row => row.items || []).find(row => row.key === 'ref:tutorials/read-more/sample-reference')
    assert.equal(ref.label, 'Reference label'); assert.equal(ref.href, `${prefix}/sample#current-heading`)
  }
  const previousIdentity = sample.shared_page.inputs_sha256
  await write(options.repo, 'site/en/sample.md', fs.readFileSync(path.join(options.repo, 'site/en/sample.md'), 'utf8').replace('Body text.', 'Locked revision changed.').replace('assets/diagram.png', 'assets/new.png'))
  await write(options.repo, 'site/en/assets/new.png', Buffer.concat([replay.image, Buffer.from('new image revision')]))
  await git(options.repo, 'add', '.'); await git(options.repo, 'commit', '--quiet', '-m', 'A new pinned revision')
  const next = await git(options.repo, 'rev-parse', 'HEAD')
  await commitConfig(options, 'shared-docs/guides/pages/sample/lock.yaml', JSON.stringify({schema_version: 1, current: next, next}))
  await replay.prepare(options); await replay.regenerate(options)
  assert.deepEqual(options.oldReads, [])
  // The sample pin flips and rebuilds; the sibling replayed its pinned receipt.
  assert.ok(options.bundle.outcomes.every(row => row.status !== 'fallback'), JSON.stringify(options.bundle.outcomes))
  const warm = loadBundle(options.out)
  await replay.assemble(options); await replay.publish(options)
  assert.notEqual(options.last.snapshot.records.find(row => row.record_id === 'rec0').shared_page.inputs_sha256, previousIdentity)
  assert.match(fs.readFileSync(path.join(options.baselineRoot, sample.output_paths[0]), 'utf8'), /Locked revision changed/)
  // Identical pinned inputs with entirely new scratch and output directories must be byte-identical.
  // Keep the original prepared baseline for this comparison, not the newly published baseline.
  const pinned = options.preparation
  const baselineCopy = path.join(options.root, 'warm-baseline')
  await git(options.root, 'clone', '--quiet', options.baselineRoot, baselineCopy)
  await git(baselineCopy, 'checkout', '--quiet', '--detach', pinned.dev_commit)
  options.baselineRoot = baselineCopy
  options.devCommit = pinned.dev_commit
  await replay.regenerate(options)
  const cold = loadBundle(options.out)
  for (const row of warm.bundle.outcomes) for (const output of row.outputs) assert.deepEqual(cold.files.get(output.file), warm.files.get(output.file))
  assert.equal(options.store.calls.filter(call => call.operation === 'PutObjectCommand').length, 2)
  assert.equal(replay.files(options.store.root).length, 2, 'Old immutable objects remain available after adopting a new image URL')
})

test('ordinary Feishu and anchored Base refs produce identical blobs with valid and malformed inactive config', {timeout}, async t => {
  const options = await replay.replayFixture(t)
  const result = await replay.legacyComparison(options)
  assert.equal(result.mode, 'current-hermetic')
  assert.deepEqual(result.results.map(row => row.malformedInactiveConfig), [false, true])
  assert.ok(result.results.every(row => row.files >= 7 && row.sharedCalls === 0))
})

test('[9-1][ACTIVATE_CHECK_FAILED] current linking pages gate first activation, old-document failures isolate the page, and sealed output tampering rejects publication', {timeout}, async t => {
  for (const mode of ['missing-anchor', 'fetch-failure']) {
    const options = await replay.replayFixture(t)
    options.records = options.records.filter(row => row.record_id !== 'ref-only')
    const oldSources = path.join(options.root, 'historical-sources')
    fs.mkdirSync(oldSources)
    const oldRecords = options.records.filter(row => ['rec0', 'rec1'].includes(row.record_id)).map((row, index) => ({...row,
      fields: {...row.fields, Docs: {...row.fields.Docs, link: `https://example.feishu.cn/wiki/${index ? 'old1' : 'old'}`}}}))
    const outputPaths = new Map()
    for (const [index, row] of oldRecords.entries()) {
      const token = index ? 'old1' : 'old'
      await replay.put(oldSources, `${token}.json`, {node_token: token, obj_token: token, obj_type: 'docx', title: row.fields.Docs.text,
        blocks: {items: [{block_id: 'historical-page', block_type: 1, children: ['historical-text']},
          {block_id: 'historical-text', block_type: 2, text: {elements: [{text_run: {content: 'Historical content'}}]}}]}})
      const outputs = [`content/en/guides/tutorials/manage-data/${row.fields.Slug}.md`, `content/en/byoc/tutorials/manage-data/${row.fields.Slug}.mdx`]
      outputPaths.set(token, outputs)
      for (const file of outputs) await write(options.baselineRoot, file, `---\nslug: /${row.fields.Slug}\ntitle: Old\ntoken: ${token}\n---\nHistorical content.\n`)
    }
    const oldSnapshot = require('../../packages/docs-tooling/src/lark/sourceSnapshot').createSourceSnapshot({manualName: 'guides', buildEnv: 'uat',
      docSourceDir: oldSources, baseAppToken: 'base', records: oldRecords, outputPathsByToken: outputPaths})
    oldSnapshot.source_dir = replay.SOURCE
    await replay.put(options.baselineRoot, replay.SNAPSHOT, oldSnapshot)
    await git(options.baselineRoot, 'add', '.'); await git(options.baselineRoot, 'commit', '--quiet', '-m', 'Historical ordinary snapshot')
    options.devCommit = await git(options.baselineRoot, 'rev-parse', 'HEAD')
    await git(options.baselineRoot, 'push', '--quiet', 'replay', 'HEAD:refs/heads/dev')
    await replay.prepare(options)
    await replay.regenerate(options, {fetchOld: async token => {
      if (token === 'old' && mode === 'fetch-failure') throw new Error('Current old document unavailable')
      return {blocks: {items: []}}
    }})
    const failed = options.bundle.outcomes.find(row => row.record_id === 'rec0')
    assert.equal(failed.code, 'ACTIVATE_CHECK_FAILED')
    assert.ok(failed.detail.links.some(link => link.source_record_id === 'ref-only' || link.source_token === 'reader'))
    assert.equal(options.bundle.outcomes.find(row => row.record_id === 'rec1').status, 'success')
    await replay.assemble(options); await replay.publish(options)
    for (const output of failed.baseline.outputs) assert.deepEqual(fs.readFileSync(path.join(options.last.assembly, output.path)), fs.readFileSync(path.join(options.out, output.file)))
    assert.equal(options.last.snapshot.records.find(row => row.record_id === 'rec0').doc_token, 'old')
    assert.equal(options.bundle.effective_active.pages.some(row => row.page === 'sample'), false)
  }
  const options = await replay.replayFixture(t)
  await replay.regenerate(options); await replay.assemble(options)
  const file = options.last.manifest.files.find(file => file.path.endsWith('/sample.md'))
  fs.appendFileSync(path.join(options.last.checkpoint, 'payload', file.path), '\nTampered after sealing\n')
  await assert.rejects(replay.publish(options), /CHECKPOINT_INVALID/)
  assert.equal(await git(options.bareRemote, 'rev-parse', 'refs/heads/dev'), options.devCommit)
})
