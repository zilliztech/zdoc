'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const { createGuidesTableArtifact, validateGuidesTableArtifact } = require('./guides-table-artifact')

const identity = { site: 'en', table_id: 'tbl-tools', table_name: 'Tools', table_slug: 'tools', target: 'zilliz.saas', target_name: 'saas', cleanup: false }

test('creates and validates a table-scoped artifact', async () => {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'guides-table-artifact-'))
  const output = path.join(workspace, 'artifact')
  await fs.mkdir(path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools/agents'), { recursive: true })
  await fs.writeFile(path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools/agents/agent.md'), 'agent')
  const manifest = await createGuidesTableArtifact({ workspace, output, entry: identity, masterSha: 'a'.repeat(40), devBaselineSha: 'b'.repeat(40), sourceArtifactSha256: 'c'.repeat(64) })
  assert.deepEqual(manifest.files.map(file => file.path), ['tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools/agents/agent.md'])
  await validateGuidesTableArtifact(output, identity)
})

test('rejects artifact payload paths outside the owned table directory', async () => {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'guides-table-artifact-'))
  const output = path.join(workspace, 'artifact')
  await fs.mkdir(path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools'), { recursive: true })
  await fs.writeFile(path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools/page.md'), 'page')
  await createGuidesTableArtifact({ workspace, output, entry: identity, masterSha: 'a'.repeat(40), devBaselineSha: 'b'.repeat(40), sourceArtifactSha256: 'c'.repeat(64) })
  const manifestPath = path.join(output, 'manifest.json')
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'))
  manifest.files[0].path = 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/management/escape.md'
  await fs.writeFile(manifestPath, JSON.stringify(manifest))
  await assert.rejects(() => validateGuidesTableArtifact(output, identity), /unauthorized/i)
})

test('allows an empty cleanup artifact', async () => {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'guides-table-artifact-'))
  const output = path.join(workspace, 'artifact')
  const entry = { ...identity, cleanup: true }
  const manifest = await createGuidesTableArtifact({ workspace, output, entry, masterSha: 'a'.repeat(40), devBaselineSha: 'b'.repeat(40), sourceArtifactSha256: 'c'.repeat(64) })
  assert.deepEqual(manifest.files, [])
  await validateGuidesTableArtifact(output, entry)
})

test('allows an empty en artifact only when all publishable canonical rows in table/target are cross-path cloud-pages', async () => {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'guides-table-artifact-cloud-'))
  const candidatePath = path.join(workspace, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json')
  await fs.mkdir(path.dirname(candidatePath), { recursive: true })
  await fs.writeFile(candidatePath, JSON.stringify({
    schema_version: 3,
    manual: 'guides',
    navigation_records: [
      {
        record_id: 'rec-cloud-cross',
        table_id: 'tbl-tools',
        placement_type: 'canonical',
        progress: 'Draft',
        source_kind: 'cloud-page',
        targets: ['zilliz.saas'],
        cloud_page: {
          group: 'guides',
          page: 'cross-intro',
          page_url: 'tutorials/tools/cross-intro',
          record: 'generated/en/manifests/cloud-pages/guides/cross-intro.json',
          publish: [{ manual: 'guides', path: 'get-started/cross-intro' }],
        },
      },
    ],
  }))
  const output = path.join(workspace, 'artifact')
  const manifest = await createGuidesTableArtifact({ workspace, output, entry: identity, masterSha: 'a'.repeat(40), devBaselineSha: 'b'.repeat(40), sourceArtifactSha256: 'c'.repeat(64) })
  assert.equal(manifest.cloudOnlyCrossPath, true)
  assert.deepEqual(manifest.files, [])
  await validateGuidesTableArtifact(output, identity)

  // Restoring a cross-path cloudOnlyCrossPath table artifact clears stale ownedPath without failing.
  const target = path.join(workspace, 'target')
  await fs.mkdir(path.join(target, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools'), { recursive: true })
  await fs.writeFile(path.join(target, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools/stale.md'), 'stale')
  const { restoreGuidesTableArtifacts } = require('./restore-guides-table-artifacts')
  await restoreGuidesTableArtifacts({ matrix: [identity], artifactDirs: [output], target })
  await assert.rejects(() => fs.access(path.join(target, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools/stale.md')))

  // Non-en cloudOnlyCrossPath is rejected and empty non-cloud tables still fail closed.
  manifest.site = 'zh-CN'
  manifest.ownedPath = 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/tools'
  await fs.writeFile(path.join(output, 'manifest.json'), JSON.stringify(manifest))
  await assert.rejects(() => validateGuidesTableArtifact(output), /cloudOnlyCrossPath/i)

  const feishuWorkspace = await fs.mkdtemp(path.join(os.tmpdir(), 'guides-table-artifact-empty-'))
  await assert.rejects(() => createGuidesTableArtifact({
    workspace: feishuWorkspace,
    output: path.join(feishuWorkspace, 'artifact'),
    entry: identity,
    masterSha: 'a'.repeat(40),
    devBaselineSha: 'b'.repeat(40),
    sourceArtifactSha256: 'c'.repeat(64),
  }), /no files/i)
})

test('allows an empty zh-CN artifact only when all publishable canonical rows in table/target are cross-path localized-pages', async () => {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'guides-table-artifact-localized-'))
  try {
    const zhIdentity = {
      ...identity,
      site: 'zh-CN',
      table_name: '工具',
    }
    const candidatePath = path.join(workspace, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json')
    await fs.mkdir(path.dirname(candidatePath), { recursive: true })
    await fs.writeFile(candidatePath, JSON.stringify({
      schema_version: 3,
      manual: 'guides',
      records: [
        {
          record_id: 'rec-zh-cross',
          source_kind: 'localized-page',
          localized_page: {
            locale: 'zh-CN',
            group: 'guides',
            page: 'cross-zh',
            page_url: 'tutorials/tools/cross-zh',
            record: 'generated/zh-CN/manifests/localized-pages/guides/cross-zh.json',
            publish: [{ manual: 'guides', path: 'custom/cross-zh' }],
          },
        },
      ],
      navigation_records: [
        {
          record_id: 'rec-zh-cross',
          table_id: 'tbl-tools',
          placement_type: 'canonical',
          progress: 'Draft',
          targets: ['zilliz.saas'],
        },
      ],
    }))
    const output = path.join(workspace, 'artifact')
    const manifest = await createGuidesTableArtifact({
      workspace,
      output,
      entry: zhIdentity,
      masterSha: 'a'.repeat(40),
      devBaselineSha: 'b'.repeat(40),
      sourceArtifactSha256: 'c'.repeat(64),
    })
    assert.equal(manifest.localizedOnlyCrossPath, true)
    assert.deepEqual(manifest.files, [])
    await validateGuidesTableArtifact(output, zhIdentity)

    // Non-zh-CN localizedOnlyCrossPath must be rejected
    manifest.site = 'en'
    manifest.ownedPath = 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/tools'
    await fs.writeFile(path.join(output, 'manifest.json'), JSON.stringify(manifest))
    await assert.rejects(() => validateGuidesTableArtifact(output), /localizedOnlyCrossPath/i)
  } finally {
    await fs.rm(workspace, { recursive: true, force: true })
  }
})
