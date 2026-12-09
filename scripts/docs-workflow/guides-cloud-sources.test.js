'use strict'

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const cloudSources = require('./guides-cloud-sources')
const cloudBundle = require('../../packages/docs-tooling/src/lark/cloudPageBundle')
const sharedRouting = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
const { createGuidesStageArtifact, validateGuidesStageArtifact } = require('./guides-stage-artifact')
const { cacheSaveRequired, semanticGuidesSnapshotHash } = require('./guides-cache-save-decision')
const { semanticSourceProjection } = require('./guides-assembly-identity')
const { createGenerationPayload } = require('./guides-source-cache-generation')
const { hashSnapshot } = require('../../packages/docs-tooling/src/lark/sourceCompleteness')

const tempDirs = []

function makeTempDir(prefix = 'zdoc-guides-cloud-sources-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

function git(cwd, args) {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).trim()
}

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function seedCloudRepo({ branch = 'master' } = {}) {
  const repo = makeTempDir('zdoc-cloud-repo-')
  git(repo, ['init', '-b', branch])
  git(repo, ['config', 'user.email', 'test@example.com'])
  git(repo, ['config', 'user.name', 'Test'])

  fs.mkdirSync(path.join(repo, 'config/guides/en/fragments'), { recursive: true })
  fs.writeFileSync(path.join(repo, 'config/guides/en/Variables.json'), JSON.stringify({ PRODUCT: 'Zilliz Cloud' }))
  fs.writeFileSync(path.join(repo, 'config/guides/en/fragments/prereq.md'), 'Cloud prerequisite.\n')

  fs.mkdirSync(path.join(repo, 'cloud-docs/guides/pages/alpha-cloud'), { recursive: true })
  fs.writeFileSync(
    path.join(repo, 'cloud-docs/guides/pages/alpha-cloud/page.yaml'),
    [
      'schema_version: 1',
      'legacy_feishu:',
      '  doc_token: wikcnAlphaOld',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/custom/alpha-cloud',
      '  - manual: guides-byoc',
      '    path: tutorials/byoc-only/alpha-cloud',
      '',
    ].join('\n'),
  )
  fs.writeFileSync(
    path.join(repo, 'cloud-docs/guides/pages/alpha-cloud/source.md'),
    '---\ntitle: Alpha Cloud\nsummary: Alpha summary\n---\n\n# Alpha Cloud\n\n{{fragments/prereq.md}}\n\n## Alpha Section\n\nBody.\n',
  )

  fs.mkdirSync(path.join(repo, 'cloud-docs/guides/pages/beta-cloud'), { recursive: true })
  fs.writeFileSync(
    path.join(repo, 'cloud-docs/guides/pages/beta-cloud/page.yaml'),
    'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/custom/beta-cloud\n',
  )
  fs.writeFileSync(
    path.join(repo, 'cloud-docs/guides/pages/beta-cloud/source.md'),
    '---\ntitle: Beta Cloud\nsummary: Beta summary\n---\n\n# Beta Cloud\n\nBeta body.\n',
  )

  git(repo, ['add', '.'])
  git(repo, ['commit', '-m', 'seed'])
  const masterSha = git(repo, ['rev-parse', 'HEAD'])
  return { repo, masterSha }
}

function makeSnapshot({ repo, masterSha, recordIdAlpha = 'rec-alpha', recordIdBeta = 'rec-beta', records: customRecords = null }) {
  const tables = [{ table_id: 'tbl1', name: 'Cluster' }]
  const rawRecords = customRecords || [
    {
      record_id: recordIdAlpha,
      base_table_id: 'tbl1',
      base_table_name: 'Cluster',
      fields: {
        'Placement Type': 'canonical',
        Docs: { link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/alpha-cloud', text: 'Alpha' },
        Slug: 'alpha-cloud',
        Labels: 'Alpha Cloud',
        Progress: 'Published',
        'Sidebar Order': 1,
        'Page URL': 'tutorials/cluster/alpha-cloud',
      },
    },
    {
      record_id: recordIdBeta,
      base_table_id: 'tbl1',
      base_table_name: 'Cluster',
      fields: {
        'Placement Type': 'canonical',
        Docs: { link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/beta-cloud', text: 'Beta' },
        Slug: 'beta-cloud',
        Labels: 'Beta Cloud',
        Progress: 'Published',
        'Sidebar Order': 2,
        'Page URL': 'tutorials/cluster/beta-cloud',
      },
    },
  ]
  const ctx = sharedRouting.createRoutingContext({
    site: 'en',
    records: rawRecords,
    tables,
    repositoryRoot: repo,
    baselineRoot: repo,
    masterCommit: masterSha,
  })
  assert.deepEqual(ctx.errors, [])

  const snapshot = {
    schema_version: 3,
    manual: 'guides',
    build_env: 'uat',
    base_app_token: 'app-test',
    generated_at: new Date().toISOString(),
    source_dir: path.join(repo, 'sources'),
    records: rawRecords.map(rec => ({
      record_id: rec.record_id,
      table_id: rec.base_table_id,
      table_name: rec.base_table_name,
      placement_type: 'canonical',
      title: rec.fields.Labels,
      slug: rec.fields.Slug,
      doc_token: null,
      doc_link: rec.fields.Docs.link,
      source_file: null,
      source_hash: null,
      outgoing_tokens: [],
      ...sharedRouting.sourceFieldsForRecord(rec, ctx),
    })),
    navigation_records: rawRecords.map((rec, index) => ({
      record_id: rec.record_id,
      table_id: rec.base_table_id,
      table_name: rec.base_table_name,
      placement_type: 'canonical',
      parent_record_ids: [],
      order: index + 1,
      title: rec.fields.Labels,
      labels: rec.fields.Labels,
      slug: rec.fields.Slug,
      targets: ctx.cloudRouting.recordsById.get(rec.record_id).effective_targets,
      progress: 'Published',
      doc_token: null,
      doc_link: rec.fields.Docs.link,
      ref_target: null,
      ref_target_token: null,
      ...sharedRouting.sourceFieldsForRecord(rec, ctx),
    })),
    table_digests: { tbl1: sha256('tbl1') },
  }
  return { snapshot, ctx }
}

test.after(() => {
  while (tempDirs.length) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true })
  }
})

test('guides-cloud-sources generates from pinned masterCommit, finalizes manifests, reuses cache, and invalidates on Git edits', async () => {
  const { repo, masterSha: commit1 } = seedCloudRepo()
  const baseline = makeTempDir('zdoc-cloud-baseline-')
  fs.cpSync(repo, baseline, { recursive: true })

  // Dirty worktree on repo must be ignored by pinned commit build
  fs.writeFileSync(
    path.join(repo, 'cloud-docs/guides/pages/alpha-cloud/source.md'),
    '---\ntitle: Dirty\nsummary: Dirty\n---\n\n# Dirty\n\nDirty worktree content\n',
  )

  const { snapshot: snap1 } = makeSnapshot({ repo, masterSha: commit1 })
  const candidatePath = path.join(repo, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json')
  fs.mkdirSync(path.dirname(candidatePath), { recursive: true })
  fs.writeFileSync(candidatePath, JSON.stringify(snap1, null, 2))

  const gen1 = await cloudSources.generateCloudSources({
    workspace: repo,
    baselineRoot: baseline,
    masterSha: commit1,
    devBaselineSha: commit1,
    snapshotPath: candidatePath,
    runId: 'run-1',
  })
  assert.equal(gen1.skipped, false)
  assert.equal(gen1.bundle.cache_eligible, true)
  assert.deepEqual(gen1.bundle.outcomes.map(o => o.status), ['success', 'success'])

  // Finalize writes outputs, per-page receipts, active.json, _publication.json
  const fin1 = cloudSources.finalizeCloudPublication({
    workspace: repo,
    masterSha: commit1,
    devBaselineSha: commit1,
  })
  assert.equal(fin1.publication.cache_eligible, true)
  const alphaSaas = path.join(repo, 'content/en/guides/tutorials/custom/alpha-cloud.md')
  const alphaByoc = path.join(repo, 'content/en/byoc/tutorials/byoc-only/alpha-cloud.md')
  assert.ok(fs.existsSync(alphaSaas))
  assert.ok(fs.existsSync(alphaByoc))
  assert.ok(!fs.readFileSync(alphaSaas, 'utf8').includes('Dirty worktree content'))
  assert.ok(fs.existsSync(path.join(repo, 'generated/en/manifests/cloud-pages/guides/alpha-cloud.json')))
  assert.ok(fs.existsSync(path.join(repo, 'generated/en/manifests/cloud-pages/guides/active.json')))
  assert.ok(fs.existsSync(path.join(repo, 'generated/en/manifests/cloud-pages/guides/_publication.json')))

  const val1 = cloudSources.validateCloudPublication({ workspace: repo, snapshotPath: candidatePath })
  assert.equal(val1.pages, 2)
  assert.equal(val1.cache_eligible, true)

  // Semantic projection & cache decision support cloud-page
  assert.equal(semanticSourceProjection(snap1).records.length, 2)
  assert.ok(semanticGuidesSnapshotHash(candidatePath))

  // Copy finalized outputs & manifests into baseline, promote snap1, then re-run with drifted record_id -> both pages reused!
  const baseline2 = makeTempDir('zdoc-cloud-baseline2-')
  fs.cpSync(repo, baseline2, { recursive: true, filter: p => !p.includes(`${path.sep}.git`) })
  const prevSnapPath = path.join(repo, 'prev-snapshot.json')
  cloudSources.promoteCloudSnapshot({
    workspace: repo,
    candidatePath,
    outputPath: prevSnapPath,
    masterSha: commit1,
    devBaselineSha: commit1,
  })
  const { snapshot: snapDrifted } = makeSnapshot({
    repo,
    masterSha: commit1,
    recordIdAlpha: 'rec-alpha-drifted',
    recordIdBeta: 'rec-beta-drifted',
  })
  fs.writeFileSync(candidatePath, JSON.stringify(snapDrifted, null, 2))

  const gen2 = await cloudSources.generateCloudSources({
    workspace: repo,
    baselineRoot: baseline2,
    masterSha: commit1,
    devBaselineSha: commit1,
    snapshotPath: candidatePath,
    previousSnapshotPath: prevSnapPath,
    runId: 'run-2',
  })
  assert.deepEqual(gen2.bundle.outcomes.map(o => o.status), ['reused', 'reused'])

  // Update fragment in Git commit -> hash & cache identity change even when Feishu record is unchanged!
  fs.writeFileSync(path.join(repo, 'config/guides/en/fragments/prereq.md'), 'Updated fragment v2.\n')
  git(repo, ['add', 'config/guides/en/fragments/prereq.md'])
  git(repo, ['commit', '-m', 'update fragment'])
  const commit2 = git(repo, ['rev-parse', 'HEAD'])

  const { snapshot: snap2 } = makeSnapshot({ repo, masterSha: commit2 })
  const snap2Path = path.join(repo, 'snap2.json')
  fs.writeFileSync(snap2Path, JSON.stringify(snap2, null, 2))
  assert.notEqual(semanticGuidesSnapshotHash(snap2Path), semanticGuidesSnapshotHash(prevSnapPath))

  const gen3 = await cloudSources.generateCloudSources({
    workspace: repo,
    baselineRoot: baseline2,
    masterSha: commit2,
    devBaselineSha: commit1,
    snapshotPath: snap2Path,
    previousSnapshotPath: prevSnapPath,
    runId: 'run-3',
  })
  assert.deepEqual(gen3.bundle.outcomes.map(o => o.status), ['success', 'success'])
})

test('single-page build failure falls back by page_url without affecting siblings and disables cache save', async () => {
  const { repo, masterSha: commit1 } = seedCloudRepo()
  const baseline = makeTempDir('zdoc-cloud-fallback-base-')
  fs.cpSync(repo, baseline, { recursive: true })

  // First clean run -> finalize into baseline
  const { snapshot: snap1 } = makeSnapshot({ repo, masterSha: commit1 })
  const candidatePath = path.join(repo, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json')
  fs.mkdirSync(path.dirname(candidatePath), { recursive: true })
  fs.writeFileSync(candidatePath, JSON.stringify(snap1, null, 2))
  await cloudSources.generateCloudSources({
    workspace: repo,
    baselineRoot: baseline,
    masterSha: commit1,
    devBaselineSha: commit1,
    snapshotPath: candidatePath,
  })
  cloudSources.finalizeCloudPublication({ workspace: repo, masterSha: commit1, devBaselineSha: commit1 })
  const baselineWithOutputs = makeTempDir('zdoc-cloud-fallback-ready-')
  fs.cpSync(repo, baselineWithOutputs, { recursive: true, filter: p => !p.includes(`${path.sep}.git`) })
  const prevSnapPath = path.join(repo, 'prev.json')
  cloudSources.promoteCloudSnapshot({
    workspace: repo,
    candidatePath,
    outputPath: prevSnapPath,
    masterSha: commit1,
    devBaselineSha: commit1,
  })

  // Introduce local image failure on alpha-cloud in commit2, keep beta-cloud healthy
  fs.writeFileSync(path.join(repo, 'cloud-docs/guides/pages/alpha-cloud/bad.png'), 'png')
  fs.writeFileSync(
    path.join(repo, 'cloud-docs/guides/pages/alpha-cloud/source.md'),
    '---\ntitle: Alpha\nsummary: Alpha\n---\n\n# Alpha\n\n![bad](./bad.png)\n',
  )
  git(repo, ['add', 'cloud-docs/guides/pages/alpha-cloud'])
  git(repo, ['commit', '-m', 'break alpha'])
  const commit2 = git(repo, ['rev-parse', 'HEAD'])

  const { snapshot: snap2 } = makeSnapshot({
    repo,
    masterSha: commit2,
    recordIdAlpha: 'rec-alpha-new-id',
  })
  fs.writeFileSync(candidatePath, JSON.stringify(snap2, null, 2))

  const genFallback = await cloudSources.generateCloudSources({
    workspace: repo,
    baselineRoot: baselineWithOutputs,
    masterSha: commit2,
    devBaselineSha: commit1,
    snapshotPath: candidatePath,
    previousSnapshotPath: prevSnapPath,
    runId: 'run-fallback',
  })
  assert.equal(genFallback.bundle.cache_eligible, false)
  assert.equal(genFallback.bundle.outcomes[0].status, 'fallback')
  assert.equal(genFallback.bundle.outcomes[0].baseline.outputs.length, 2)
  assert.equal(genFallback.bundle.outcomes[1].status, 'reused')

  // cacheSaveRequired returns false when cloud bundle has fallback
  const prevCwd = process.cwd()
  process.chdir(repo)
  try {
    assert.equal(
      cacheSaveRequired({
        cacheVersion: 'v5',
        prefetchMode: 'incremental',
        candidateSnapshotPath: candidatePath,
        baselineSnapshotPath: prevSnapPath,
      }),
      false,
    )
  } finally {
    process.chdir(prevCwd)
  }

  // Stage + finalize keeps baseline alpha-cloud output intact while publishing updated beta-cloud
  const staged = cloudSources.stageCloudFallbacks({
    workspace: repo,
    masterSha: commit2,
    devBaselineSha: commit1,
  })
  assert.deepEqual(staged.staged, [
    'tmp/docs-tooling/en/guides-byoc/content/en/byoc/tutorials/byoc-only/alpha-cloud.md',
    'tmp/docs-tooling/en/guides/content/en/guides/tutorials/custom/alpha-cloud.md',
    'tmp/docs-tooling/en/guides/content/en/guides/tutorials/custom/beta-cloud.md',
  ])
  assert.equal(fs.existsSync(path.join(repo, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/custom/alpha-cloud.md')), true)
  assert.equal(fs.existsSync(path.join(repo, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/custom/beta-cloud.md')), true)
  const fin = cloudSources.finalizeCloudPublication({
    workspace: repo,
    masterSha: commit2,
    devBaselineSha: commit1,
  })
  assert.equal(fin.publication.cache_eligible, false)
  assert.equal(fin.publication.pages.find(p => p.page === 'alpha-cloud').status, 'fallback')
  assert.equal(fin.publication.pages.find(p => p.page === 'beta-cloud').status, 'published')

  // Stage artifact create/validate accepts cloud-pages bundle alongside source metadata
  fs.mkdirSync(path.join(repo, 'packages/docs-tooling/src/lark/meta/sources/guides'), { recursive: true })
  fs.writeFileSync(path.join(repo, 'packages/docs-tooling/src/lark/meta/sources/guides/root-tok.json'), JSON.stringify({ node_token: 'root-tok', children: [{ node_token: 'c1' }] }))
  fs.mkdirSync(path.join(repo, 'packages/docs-tooling/src/lark/meta/media-cache'), { recursive: true })
  fs.writeFileSync(path.join(repo, 'packages/docs-tooling/src/lark/meta/media-cache/guides.json'), JSON.stringify({ schemaVersion: 1, entries: [] }))
  fs.writeFileSync(
    path.join(repo, 'packages/docs-tooling/src/lark/meta/reports/guides-media-prefetch.json'),
    JSON.stringify({
      schemaVersion: 1,
      generated_at: new Date().toISOString(),
      mode: 'incremental',
      cacheState: 'valid',
      metrics: {
        canonicalReferencesRequired: 0,
        selectedReferences: 0,
        validatedManifestReuse: 0,
        committedDocsReconstruction: 0,
        resolvedByNetwork: 0,
        staleEntriesDropped: 0,
        finalManifestEntries: 0,
      },
    }),
  )
  const { validateAssemblyDecision } = require('./guides-assembly-identity')
  const zeroSha = sha256('zero')
  const decision = validateAssemblyDecision({
    schemaVersion: 1,
    generated_at: new Date().toISOString(),
    masterSha: commit2,
    devBaselineSha: commit1,
    baselineSourceSha: commit1,
    mode: 'regenerate',
    reasons: ['table-render-required'],
    tableCount: 1,
    semanticSourceGraphSha256: zeroSha,
    navigationOwnershipSha256: zeroSha,
    generatorFingerprintSha256: zeroSha,
    baselineDescriptorPresent: false,
    baselineDescriptorValid: false,
    baselineDescriptorSha256: null,
    baselineSaasSidebarPresent: false,
    baselineSaasSidebarValid: false,
    baselineSaasSidebarSha256: null,
    baselineByocSidebarPresent: false,
    baselineByocSidebarValid: false,
    baselineByocSidebarSha256: null,
  })
  fs.writeFileSync(path.join(repo, 'packages/docs-tooling/src/lark/meta/reports/guides-assembly-decision.json'), JSON.stringify(decision, null, 2))

  // Put candidate records with only beta-cloud + empty baseline fallback omitted in effective snapshot, wait: here alpha-cloud has baseline outputs so completeness passes!
  const artifactOut = makeTempDir('zdoc-cloud-stage-artifact-')
  await createGuidesStageArtifact({
    site: 'en',
    stage: 'source',
    workspace: repo,
    baselineDir: baselineWithOutputs,
    output: path.join(artifactOut, 'guides-source'),
    masterSha: commit2,
    devBaselineSha: commit1,
    snapshotCandidatePath: 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json',
    rootToken: 'root-tok',
  })
  const validated = await validateGuidesStageArtifact(path.join(artifactOut, 'guides-source'), {
    site: 'en',
    stage: 'source',
    masterSha: commit2,
    devBaselineSha: commit1,
  })
  assert.ok(validated.files.some(f => f.path.startsWith('tmp/docs-tooling/en/cloud-pages/guides/')))
})

test('finalizeCloudPublication and promoteCloudSnapshot preserve shared-pages effective_sha256 binding and reject corrupted bindings', async () => {
  const { repo, masterSha: commit1 } = seedCloudRepo()
  const { snapshot: candidate } = makeSnapshot({ repo, masterSha: commit1 })
  const candidatePath = path.join(repo, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json')
  const effectivePath = path.join(repo, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-effective.json')
  const promotedPath = path.join(repo, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json')
  const sharedAuthorityPath = path.join(repo, 'generated/en/manifests/shared-pages/guides/_publication.json')
  fs.mkdirSync(path.dirname(candidatePath), { recursive: true })
  fs.mkdirSync(path.dirname(promotedPath), { recursive: true })
  fs.mkdirSync(path.dirname(sharedAuthorityPath), { recursive: true })
  fs.writeFileSync(candidatePath, `${JSON.stringify(candidate, null, 2)}\n`)

  await cloudSources.generateCloudSources({
    workspace: repo,
    baselineRoot: repo,
    masterSha: commit1,
    devBaselineSha: commit1,
    snapshotPath: candidatePath,
    runId: 'run-coexist',
  })

  // Simulate Finalize shared Guides publication writing effective snapshot and binding _publication.json before cloud finalizes.
  fs.writeFileSync(effectivePath, `${JSON.stringify(candidate, null, 2)}\n`)
  const preCloudEffectiveHash = hashSnapshot(candidate)
  fs.writeFileSync(sharedAuthorityPath, `${JSON.stringify({
    schema_version: 1,
    dev_commit: commit1,
    observed_sha256: preCloudEffectiveHash,
    effective_sha256: preCloudEffectiveHash,
    cache_eligible: true,
    fallbacks: [],
    active: { schema_version: 1, pages: [] },
  }, null, 2)}\n`)

  const finalized = cloudSources.finalizeCloudPublication({
    workspace: repo,
    candidatePath,
    masterSha: commit1,
    devBaselineSha: commit1,
  })
  assert.ok(finalized.effectiveSnapshot)
  const effectiveAfterCloud = JSON.parse(fs.readFileSync(effectivePath, 'utf8'))
  assert.ok(effectiveAfterCloud.records.every(r => /^[0-9a-f]{64}$/.test(r.cloud_page.inputs_sha256)))
  const authorityAfterFinalize = JSON.parse(fs.readFileSync(sharedAuthorityPath, 'utf8'))
  assert.equal(authorityAfterFinalize.effective_sha256, hashSnapshot(effectiveAfterCloud))
  assert.notEqual(authorityAfterFinalize.effective_sha256, preCloudEffectiveHash)

  // Simulate guides-shared-publication promote writing promoted snapshot & binding authority, then guides-cloud-sources promote running.
  const promotedByShared = {
    ...effectiveAfterCloud,
    targets_built: ['zilliz.saas', 'zilliz.paas'],
    source_branch: 'dev',
    publish_url: 'https://docs.cloud-uat3.zilliz.com',
    link_check_remote: 'https://docs.zilliz.com',
  }
  fs.writeFileSync(promotedPath, `${JSON.stringify(promotedByShared, null, 2)}\n`)
  authorityAfterFinalize.effective_sha256 = hashSnapshot(promotedByShared)
  fs.writeFileSync(sharedAuthorityPath, `${JSON.stringify(authorityAfterFinalize, null, 2)}\n`)

  const promotedByCloud = cloudSources.promoteCloudSnapshot({
    workspace: repo,
    candidatePath,
    outputPath: promotedPath,
    sourceBranch: 'dev',
    masterSha: commit1,
    devBaselineSha: commit1,
  })
  const finalAuthority = JSON.parse(fs.readFileSync(sharedAuthorityPath, 'utf8'))
  assert.equal(finalAuthority.effective_sha256, hashSnapshot(promotedByCloud))

  // Also verify promoteCloudSnapshot rebinds when called directly on a shared-promoted snapshot lacking cloud inputs_sha256.
  const preCloudPromoted = {
    ...candidate,
    targets_built: ['zilliz.saas', 'zilliz.paas'],
    source_branch: 'dev',
    publish_url: 'https://docs.cloud-uat3.zilliz.com',
    link_check_remote: 'https://docs.zilliz.com',
  }
  fs.writeFileSync(promotedPath, `${JSON.stringify(preCloudPromoted, null, 2)}\n`)
  finalAuthority.effective_sha256 = hashSnapshot(preCloudPromoted)
  fs.writeFileSync(sharedAuthorityPath, `${JSON.stringify(finalAuthority, null, 2)}\n`)

  const reboundPromoted = cloudSources.promoteCloudSnapshot({
    workspace: repo,
    candidatePath,
    outputPath: promotedPath,
    sourceBranch: 'dev',
    masterSha: commit1,
    devBaselineSha: commit1,
  })
  assert.equal(JSON.parse(fs.readFileSync(sharedAuthorityPath, 'utf8')).effective_sha256, hashSnapshot(reboundPromoted))

  // Fail-closed: an unrelated/corrupted shared authority binding must NOT be overwritten.
  const corruptedHash = 'f'.repeat(64)
  fs.writeFileSync(promotedPath, `${JSON.stringify(preCloudPromoted, null, 2)}\n`)
  fs.writeFileSync(sharedAuthorityPath, `${JSON.stringify({ ...finalAuthority, effective_sha256: corruptedHash }, null, 2)}\n`)
  cloudSources.promoteCloudSnapshot({
    workspace: repo,
    candidatePath,
    outputPath: promotedPath,
    sourceBranch: 'dev',
    masterSha: commit1,
    devBaselineSha: commit1,
  })
  assert.equal(JSON.parse(fs.readFileSync(sharedAuthorityPath, 'utf8')).effective_sha256, corruptedHash)

  // guides-source-cache-generation rejects partial cloud publication (cache_eligible: false).
  const cloudAuthPath = path.join(repo, 'generated/en/manifests/cloud-pages/guides/_publication.json')
  const cloudAuth = JSON.parse(fs.readFileSync(cloudAuthPath, 'utf8'))
  fs.writeFileSync(cloudAuthPath, `${JSON.stringify({ ...cloudAuth, cache_eligible: false }, null, 2)}\n`)
  assert.throws(
    () => createGenerationPayload({
      site: 'en',
      workspace: repo,
      snapshotPath: promotedPath,
      rootToken: 'root-tok',
      outputDir: path.join(repo, 'tmp/cache-gen-out'),
    }),
    /Partial cloud publication cannot save a cache generation/,
  )
})
