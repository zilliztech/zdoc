// @vitest-environment node
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { SharedReceipt } from '../../core/handoff/source-state'
import type { BatchPageObservation } from '../../core/updates/batch-discovery'
import { guidesSnapshotPath } from '../../adapters/guides-snapshot'
import { loadTocGuidesControlPlane } from '../../../toc/adapters/control-plane'
import { exportTree } from '../../adapters/updates/git'
import { GUIDES_TOC_EXPORT_ROOTS, loadTocGuidesControlPlaneFromStore, tocBaseAppToken, tocRecordId, tocTableId } from '../../adapters/toc-guides'
import {
  BatchNamespaceSchema,
  BatchQualificationRowSchema,
  BatchQualificationSchema,
  BatchReceiptsRootSchema,
  batchSha256,
} from '../../adapters/updates/batch-collection-contract'
import { readBatchPublicationInventory, type BatchPublishedOutput } from '../../adapters/updates/batch-discovery'
import { assertScopedForwardCompare, isBatchMasterProtectedPath } from '../../adapters/updates/batch-github'
import { collectBatchPublishedDependencies } from '../../adapters/updates/batch-scope-published-dependencies'
import { BatchGitStore, batchBudget } from '../../adapters/updates/batch-source'
import { SHARED_DOC_GROUPS } from '../../core/groups'
import { isNonGuidesFetchProfilePath } from '../../adapters/updates/fetch-producer-profile'
import { observedRecord, readReviewedObservation } from '../../adapters/updates/selected-lifecycle'

const requireHere = createRequire(import.meta.url)
const renderIdentity = requireHere('../../../lark/sharedPageRenderIdentity.js')

const roots: string[] = []
afterEach(async () => {
  for (const root of roots.splice(0)) {
    await rm(root, { recursive: true, force: true })
  }
})

const oid = 'a'.repeat(40)
const sha64 = 'b'.repeat(64)
const imageSha = 'e'.repeat(64)
const imageBase = 'https://images.example.invalid'
const imageAddr = `${imageBase}/shared/${imageSha}.png`
const imageOrigin = 'https://docs.example.invalid/diagram.png'

async function createDualBranchFixture(options: {
  includeDevSnapshot?: boolean
  duplicateStem?: boolean
  tamperToken?: boolean
  largeReceipt?: boolean
} = {}) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'zdoc-git-toc-updates-')))
  roots.push(root)
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', root, ...args], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_AUTHOR_NAME: 'Test',
        GIT_AUTHOR_EMAIL: 'test@example.invalid',
        GIT_COMMITTER_NAME: 'Test',
        GIT_COMMITTER_EMAIL: 'test@example.invalid',
      },
    }).trim()

  async function put(relPath: string, content: string | object) {
    const abs = join(root, relPath)
    await mkdir(dirname(abs), { recursive: true })
    await writeFile(abs, typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n')
  }

  git('init', '-b', 'master')
  await put('toc/en/guides/index.yaml', 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n')
  await put('releases/features/launch.yaml', 'id: launch\nstage: next\nsummary: Launch\n')
  const sectionLines = [
    'pages:',
    '  - alpha',
    '  - { page: beta-next, feature: launch }',
    '  - { page: gamma-retire, channel: retire-in-next }',
    '  - cloud-home',
  ]
  if (options.duplicateStem) {
    sectionLines.push('  - dup-cloud')
  }
  await put('toc/en/guides/get-started.yaml', sectionLines.join('\n') + '\n')
  await put('shared-docs/guides/source.yaml', 'schema_version: 1\nrepository: https://github.com/milvus-io/milvus-docs\ntrack: v3.0.x\n')
  for (const pageId of ['alpha', 'beta-next', 'gamma-retire', 'unmounted']) {
    await put(
      `shared-docs/guides/pages/${pageId}/page.yaml`,
      [
        'schema_version: 1',
        'source:',
        `  file: site/en/${pageId}.md`,
        'publish:',
        '  - manual: guides',
        `    path: tutorials/get-started/${pageId}`,
        '',
      ].join('\n'),
    )
    await put(
      `shared-docs/guides/pages/${pageId}/lock.yaml`,
      `schema_version: 1\ncurrent: ${oid}\nnext: ${oid}\n`,
    )
  }
  await put(
    'cloud-docs/guides/pages/cloud-home/page.yaml',
    'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/cloud-home\n',
  )
  await put('cloud-docs/guides/pages/cloud-home/source.md', '---\ntitle: Cloud Home\n---\n# Cloud Home\n')
  if (options.duplicateStem) {
    await put(
      'cloud-docs/guides/pages/dup-cloud/page.yaml',
      'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/alpha\n',
    )
    await put('cloud-docs/guides/pages/dup-cloud/source.md', '---\ntitle: Dup\n---\n# Dup\n')
  }
  git('add', '-A')
  git('commit', '-qm', 'seed master')
  const master = git('rev-parse', 'HEAD')

  git('checkout', '--orphan', 'dev')
  git('rm', '-rf', '--quiet', '.')

  const alphaPath = 'content/en/guides/tutorials/get-started/alpha.mdx'
  const alphaToken = options.tamperToken ? 'shared-wrong' : 'shared-alpha'
  const alphaDoc = `---\ntoken: ${alphaToken}\nslug: /alpha\n---\n# Alpha\n\n![diagram](${imageAddr})\n`
  const betaPath = 'content/en/guides/tutorials/get-started/beta-next.mdx'
  const betaDoc = `---\ntoken: shared-beta-next\nslug: /beta-next\n---\n# Beta\n\n[Alpha](./alpha)\n`

  const makeReceipt = (page: string, outPath: string, doc: string, channel: 'next' | null, withImage: boolean): SharedReceipt => ({
    schema_version: 1,
    page,
    token: `shared-${page}`,
    channel,
    notes: [],
    inputs: {
      milvus_docs: { repository: 'milvus-io/milvus-docs', current: oid, next: oid, files: [] },
      zdoc: { repository: 'zilliztech/zdoc', commit: master, files: [] },
      dev: { commit: oid, files: [] },
      tools: { zdoc: master, md2md: '1.3.0' },
      fetch: {
        navigation: {
          navigationRecords: [{
            record_id: tocRecordId('en', page),
            table_id: tocTableId('en', 'get-started.yaml'),
            slug: page,
            source_kind: 'shared-page',
            shared_page: { group: 'guides', page },
            doc_link: `https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/${page}`,
          }],
          tableDigests: {},
        },
        image_base_url: imageBase,
        render_targets: {
          schema_version: 1,
          targets: [{
            manual: 'guides',
            path: `tutorials/get-started/${page}`,
            extension: '.mdx',
            navigation: { sidebar_label: page, sidebar_position: 1 },
            channel: channel ?? 'current',
          }],
        },
        active: null,
      },
      images: withImage ? [{ source: imageOrigin, sha256: imageSha, object: `shared/${imageSha}.png` }] : [],
    },
    outputs: [{ manual: 'guides', path: outPath, sha256: batchSha256(Buffer.from(doc)) }],
  })

  await put(alphaPath, alphaDoc)
  const alphaReceipt = makeReceipt('alpha', alphaPath, alphaDoc, null, true)
  // Git TOC receipts include site-wide navigation and regularly exceed 1 MiB.
  if (options.largeReceipt) {
    const navigation = alphaReceipt.inputs.fetch.navigation
    if (typeof navigation === 'string') throw Error('Expected a navigation record')
    navigation.navigationRecords[0].title = 'x'.repeat(1024 * 1024)
  }
  await put('generated/en/manifests/shared-pages/guides/alpha.json', alphaReceipt)
  await put(betaPath, betaDoc)
  await put('generated/en/manifests/shared-pages/guides/beta-next.json', makeReceipt('beta-next', betaPath, betaDoc, 'next', false))
  if (options.includeDevSnapshot) {
    // Deliberately minimal invalid snapshot so feishu-snapshot mode vs git-toc mode is distinguishable
    await put(guidesSnapshotPath, {
      schema_version: 3,
      build_env: 'uat',
      manual: 'guides',
      source_branch: 'dev',
      targets_built: ['zilliz.saas'],
      records: [],
    })
  }
  git('add', '-A')
  git('commit', '-qm', 'seed dev')
  const dev = git('rev-parse', 'HEAD')
  git('checkout', '-q', 'master')

  return { root, master, dev }
}

describe('TOC-WP3b shared-guides update boundaries', () => {
  it('loads feature bindings from the exported Git snapshot when observing shared pages', async () => {
    const { root, master } = await createDualBranchFixture()
    const destination = join(root, 'export')
    await writeFile(join(root, 'releases/features/launch.yaml'), 'id: launch\nstage: current\nsummary: Launch\n')
    await exportTree(root, master, ['shared-docs/guides', ...GUIDES_TOC_EXPORT_ROOTS], destination)
    const loaded = await loadTocGuidesControlPlane({ site: 'en', repositoryRoot: destination, checkOrphans: false })
    expect(loaded.view.pagesById.get('beta-next')?.channel).toBe('next')
  })

  it('protects toc/en/guides/ and packages/docs-tooling/src/toc/ on master', () => {
    expect(isBatchMasterProtectedPath('toc/en/guides/index.yaml')).toBe(true)
    expect(isBatchMasterProtectedPath('toc/en/guides/get-started.yaml')).toBe(true)
    expect(isBatchMasterProtectedPath('packages/docs-tooling/src/toc/core/control-plane.ts')).toBe(true)
    expect(isBatchMasterProtectedPath('toc/zh-CN/guides/index.yaml')).toBe(false)
    expect(isBatchMasterProtectedPath('releases/features/launch.yaml')).toBe(true)
    expect(isBatchMasterProtectedPath('packages/docs-tooling/src/features/schema.ts')).toBe(true)
    expect(isBatchMasterProtectedPath('README.md')).toBe(false)
  })

  it('rejects a forward master change to just the Guides publication state reader', () => {
    const compare = {
      status: 'ahead', ahead_by: 1, behind_by: 0, total_commits: 1,
      base_commit: { sha: oid }, merge_base_commit: { sha: oid },
      files: [{ filename: 'scripts/docs-workflow/master-tooling-sync-guides-state.js', status: 'modified' }],
    }
    expect(() => assertScopedForwardCompare(compare, oid, 'b'.repeat(40), isBatchMasterProtectedPath))
      .toThrow('BATCH_PIN_CHANGED')
  })

  it('excludes toc/zh-CN from English fetch producer profile while keeping toc/en and src/toc bound', () => {
    expect(isNonGuidesFetchProfilePath('toc/zh-CN/guides/index.yaml', 'blob')).toBe(true)
    expect(isNonGuidesFetchProfilePath('toc/zh-CN/guides/get-started.yaml', 'blob')).toBe(true)
    expect(isNonGuidesFetchProfilePath('toc/en/guides/index.yaml', 'blob')).toBe(false)
    expect(isNonGuidesFetchProfilePath('packages/docs-tooling/src/toc/adapters/control-plane.ts', 'blob')).toBe(false)
  })

  it('answers the non-Guides group question from the pinned group list, not a restated copy', () => {
    // The predicate is SHARED_DOC_GROUPS minus guides. Restating it as a literal is
    // how the previous copy drifted: it listed cli, which has no shared-docs/
    // directory, while omitting nothing real.
    for (const group of SHARED_DOC_GROUPS) {
      const path = `shared-docs/${group}/manual.yaml`
      expect(isNonGuidesFetchProfilePath(path, 'blob')).toBe(group !== 'guides')
    }
    // A group with no shared-docs/ overlay is never a non-Guides shared group.
    for (const absent of ['cli']) {
      expect(SHARED_DOC_GROUPS).not.toContain(absent)
      expect(isNonGuidesFetchProfilePath(`shared-docs/${absent}/manual.yaml`, 'blob')).toBe(false)
    }
  })

  it('accepts optional controlPlaneSource on batch contract schemas while preserving legacy omission', () => {
    const ref = { path: 'blobs/' + sha64, sha256: sha64, bytes: 12 }
    const baseNs = {
      commit: oid,
      activeRef: ref,
      snapshotRef: ref,
      outputs: [{ manual: 'guides' as const, path: 'content/en/guides/alpha.mdx', oid, ref }],
    }
    expect(BatchNamespaceSchema.parse(baseNs).controlPlaneSource).toBeUndefined()
    expect(BatchNamespaceSchema.parse({ ...baseNs, controlPlaneSource: 'git-toc' }).controlPlaneSource).toBe('git-toc')
    expect(() => BatchNamespaceSchema.parse({ ...baseNs, controlPlaneSource: 'invalid' })).toThrow()

    const baseRow = {
      pageId: 'alpha',
      materialDigest: sha64,
      configuredTargets: [{ manual: 'guides' as const, path: 'tutorials/get-started/alpha' }],
      current: oid,
      oldNext: oid,
      target: oid,
      observedTrackHead: oid,
      runId: 100,
      attempt: 1 as const,
      method: { kind: 'fetch-producer-profile-v2' as const, trustedTools: oid, producer: oid, profileSha256: sha64 },
      recordId: tocRecordId('en', 'alpha'),
      tableId: tocTableId('en', 'get-started.yaml'),
      sourceJobId: 200,
      baseline: oid,
      resultSha: oid,
      sampledDev: oid,
      outcomeKind: 'success' as const,
      receiptPath: 'generated/en/manifests/shared-pages/guides/alpha.json',
      receiptOid: oid,
      receiptBytes: 128,
      receiptSha256: sha64,
      outputTuples: [{ manual: 'guides' as const, path: 'content/en/guides/alpha.mdx', oid, bytes: 64, sha256: sha64 }],
      bundleSha256: sha64,
      publicationSnapshotSha256: sha64,
      publishedOutputsSha256: sha64,
      classification: { state: 'active' as const, channel: 'current' as const, reasons: [] as [] },
    }
    expect(BatchQualificationRowSchema.parse(baseRow).controlPlaneSource).toBeUndefined()
    expect(BatchQualificationRowSchema.parse({ ...baseRow, controlPlaneSource: 'git-toc' }).controlPlaneSource).toBe('git-toc')

    const baseRoot = {
      base: {
        origin: { kind: 'observed' as const },
        session: sha64,
        pins: { master: oid, dev: oid, source: oid, trustedTools: oid, toolsetSha256: sha64 },
      },
      scopeDigest: sha64,
      qualifierRawSha256: sha64,
      pages: [{
        pageId: 'alpha',
        recordId: tocRecordId('en', 'alpha'),
        receiptPath: 'generated/en/manifests/shared-pages/guides/alpha.json',
        receiptRef: ref,
        outputs: [{ manual: 'guides' as const, path: 'content/en/guides/alpha.mdx', ref }],
      }],
    }
    expect(BatchReceiptsRootSchema.parse(baseRoot).controlPlaneSource).toBeUndefined()
    expect(BatchReceiptsRootSchema.parse({ ...baseRoot, controlPlaneSource: 'git-toc' }).controlPlaneSource).toBe('git-toc')
  })

  it('readBatchPublicationInventory resolves active, current, next, and unmounted pages in git-toc mode without snapshot or active.json', async () => {
    const fx = await createDualBranchFixture()
    const store = await BatchGitStore.open(fx.root, batchBudget())
    const pages: BatchPageObservation[] = ['alpha', 'beta-next', 'gamma-retire', 'unmounted'].map(pageId => ({
      pageId,
      sourceFile: `site/en/${pageId}.md`,
      publish: [{ manual: 'guides', path: `tutorials/get-started/${pageId}` }],
      current: oid,
      oldNext: oid,
      target: oid,
      active: null,
      published: null,
      intervals: [],
      seedKeys: [],
      reasons: [],
      evidence: [],
    }))
    const reasons: string[] = []
    const outputs = new Map<string, BatchPublishedOutput[]>()

    await readBatchPublicationInventory(store, { pins: { master: fx.master, dev: fx.dev, source: oid }, pages, reasons }, outputs)

    expect(reasons).toEqual([])
    const byId = new Map(pages.map(p => [p.pageId, p]))
    expect(byId.get('alpha')).toMatchObject({ active: true, published: true, reasons: [] })
    expect(byId.get('alpha')!.evidence.some(e => e.startsWith('toc:'))).toBe(true)
    expect(byId.get('alpha')!.evidence.some(e => e.startsWith('receipt:'))).toBe(true)
    expect(byId.get('alpha')!.evidence.some(e => e.startsWith('output:guides:mdx:'))).toBe(true)
    expect(outputs.get('alpha')?.map(o => o.path)).toEqual(['content/en/guides/tutorials/get-started/alpha.mdx'])

    // Next-channel page has active=true, published=false, and verified next output path
    expect(byId.get('beta-next')).toMatchObject({ active: true, published: false, reasons: [] })
    expect(outputs.get('beta-next')?.map(o => o.path)).toEqual(['content/en/guides/tutorials/get-started/beta-next.mdx'])

    // Retire-in-next without receipt and unmounted page are both inactive & unpublished
    expect(byId.get('gamma-retire')).toMatchObject({ active: false, published: false, reasons: [] })
    expect(byId.get('unmounted')).toMatchObject({ active: false, published: false, reasons: [] })
  })

  it('charges Git TOC receipt bodies separately, retains their proofs and fails closed on exhaustion', async () => {
    const fx = await createDualBranchFixture({ largeReceipt: true })
    const pins = { master: fx.master, dev: fx.dev, source: oid }
    const pages: BatchPageObservation[] = ['alpha', 'beta-next', 'gamma-retire'].map(pageId => ({
      pageId, sourceFile: `site/en/${pageId}.md`, current: oid, oldNext: oid, target: oid,
      publish: [{ manual: 'guides', path: `tutorials/get-started/${pageId}` }],
      active: null, published: null, intervals: [], seedKeys: [], reasons: [], evidence: [],
    }))
    const budget = batchBudget()
    // Simulate a nearly full ordinary Git budget, leaving room for tree and output checks.
    budget.gitBytes = 64 * 1024 ** 2 - 128 * 1024
    const store = await BatchGitStore.open(fx.root, budget)
    await readBatchPublicationInventory(store, { pins, pages, reasons: [] })
    await store.verify()
    expect(pages.map(p => p.active)).toEqual([true, true, false])
    expect(pages[0].published).toBe(true)
    const receiptOid = pages[0].evidence.find(e => e.startsWith('receipt:'))!.slice('receipt:'.length)
    const proof = store.evidenceObjects().find(e => e.oid === receiptOid)!
    expect(proof.kind).toBe('blob')
    expect(proof.bytes.length).toBeGreaterThan(1024 ** 2)
    expect(JSON.parse(proof.bytes.toString()).page).toBe('alpha')
    expect(budget.receiptBytes).toBeGreaterThan(proof.bytes.length)
    expect(budget.gitBytes).toBeLessThan(64 * 1024 ** 2)

    const before = budget.receiptBytes
    const receiptPath = 'generated/en/manifests/shared-pages/guides/alpha.json'
    const reread = await store.guidesReceipt(pins.dev, 'alpha', receiptPath)
    expect(reread.oid).toBe(receiptOid)
    expect(reread.bytes.equals(proof.bytes)).toBe(true)
    expect(budget.receiptBytes).toBe(before)
    await expect(store.guidesReceipt(pins.dev, 'beta-next', receiptPath)).rejects.toThrow('GIT_RECEIPT_PATH_MISMATCH')
    await expect(store.guidesReceipt(pins.dev, 'gamma-retire', receiptPath.replace('alpha', 'gamma-retire')))
      .rejects.toThrow('GIT_PATH_MISSING')

    // A failed receipt read cannot turn a published page into an inactive page.
    const nextStore = await BatchGitStore.open(fx.root, budget)
    budget.receiptBytes = 256 * 1024 ** 2 - 1
    await expect(readBatchPublicationInventory(nextStore, { pins, pages, reasons: [] }))
      .rejects.toThrow('GIT_RECEIPT_BYTE_LIMIT')
  })

  it('readBatchPublicationInventory holds duplicate output stem ownership in git-toc mode', async () => {
    const fx = await createDualBranchFixture({ duplicateStem: true })
    const store = await BatchGitStore.open(fx.root, batchBudget())
    const pages: BatchPageObservation[] = [{
      pageId: 'alpha',
      sourceFile: 'site/en/alpha.md',
      publish: [{ manual: 'guides', path: 'tutorials/get-started/alpha' }],
      current: oid,
      oldNext: oid,
      target: oid,
      active: null,
      published: null,
      intervals: [],
      seedKeys: [],
      reasons: [],
      evidence: [],
    }]
    const reasons: string[] = []
    await readBatchPublicationInventory(store, { pins: { master: fx.master, dev: fx.dev, source: oid }, pages, reasons })
    expect(pages[0].published).toBeNull()
    expect(pages[0].reasons).toContain('PUBLISHED_OUTPUT_OWNERSHIP_AMBIGUOUS')
  })

  it('readBatchPublicationInventory preserves feishu-snapshot default when dev snapshot exists unless GUIDES_TOC_SOURCE=git', async () => {
    const fx = await createDualBranchFixture({ includeDevSnapshot: true })
    const store = await BatchGitStore.open(fx.root, batchBudget())
    const makePage = (): BatchPageObservation => ({
      pageId: 'alpha',
      sourceFile: 'site/en/alpha.md',
      publish: [{ manual: 'guides', path: 'tutorials/get-started/alpha' }],
      current: oid,
      oldNext: oid,
      target: oid,
      active: null,
      published: null,
      intervals: [],
      seedKeys: [],
      reasons: [],
      evidence: [],
    })

    const prev = process.env.GUIDES_TOC_SOURCE
    delete process.env.GUIDES_TOC_SOURCE
    try {
      const feishuReasons: string[] = []
      await readBatchPublicationInventory(store, { pins: { master: fx.master, dev: fx.dev, source: oid }, pages: [makePage()], reasons: feishuReasons })
      // Entered feishu-snapshot branch (where active.json is missing and empty records fail snapshot schema)
      expect(feishuReasons).toContain('ACTIVE_INVENTORY_UNAVAILABLE')

      process.env.GUIDES_TOC_SOURCE = 'git'
      const gitPages: BatchPageObservation[] = ['alpha', 'beta-next', 'gamma-retire'].map(pageId => ({
        pageId,
        sourceFile: `site/en/${pageId}.md`,
        publish: [{ manual: 'guides', path: `tutorials/get-started/${pageId}` }],
        current: oid,
        oldNext: oid,
        target: oid,
        active: null,
        published: null,
        intervals: [],
        seedKeys: [],
        reasons: [],
        evidence: [],
      }))
      const gitReasons: string[] = []
      await readBatchPublicationInventory(store, { pins: { master: fx.master, dev: fx.dev, source: oid }, pages: gitPages, reasons: gitReasons })
      expect(gitReasons).toEqual([])
      expect(gitPages[0]).toMatchObject({ active: true, published: true })
    } finally {
      if (prev === undefined) delete process.env.GUIDES_TOC_SOURCE
      else process.env.GUIDES_TOC_SOURCE = prev
    }
  })

  it('collectBatchPublishedDependencies verifies receipts and frontmatter token in git-toc mode without dev snapshot', async () => {
    const fx = await createDualBranchFixture({ largeReceipt: true })
    const result = await collectBatchPublishedDependencies({
      zdocRepository: fx.root,
      pins: { master: fx.master, dev: fx.dev, source: oid },
      pages: [
        { pageId: 'alpha', sourceFile: 'site/en/alpha.md', current: oid, oldNext: oid, publish: [{ manual: 'guides', path: 'tutorials/get-started/alpha' }] },
        { pageId: 'beta-next', sourceFile: 'site/en/beta-next.md', current: oid, oldNext: oid, publish: [{ manual: 'guides', path: 'tutorials/get-started/beta-next' }] },
        { pageId: 'gamma-retire', sourceFile: 'site/en/gamma-retire.md', current: oid, oldNext: oid, publish: [{ manual: 'guides', path: 'tutorials/get-started/gamma-retire' }] },
      ],
      selectedPageIds: ['alpha'],
    })
    expect(result.writeEligible).toBe(false)
    expect(result.snapshotOid).toBeNull()
    const byPage = new Map(result.pages.map(p => [p.pageId, p]))
    expect(byPage.get('alpha')).toMatchObject({
      receipt: { state: 'verified' },
      emittedImages: 'observed',
      manuals: [{ images: [{ address: imageAddr, origin: { state: 'observed', kind: 'external', source: imageOrigin, sha256: imageSha } }] }],
    })
    expect(byPage.get('beta-next')).toMatchObject({
      selectedLinks: 'observed',
      receipt: { state: 'not-read' },
    })

    const tampered = await createDualBranchFixture({ tamperToken: true })
    const tamperedResult = await collectBatchPublishedDependencies({
      zdocRepository: tampered.root,
      pins: { master: tampered.master, dev: tampered.dev, source: oid },
      pages: [
        { pageId: 'alpha', sourceFile: 'site/en/alpha.md', current: oid, oldNext: oid, publish: [{ manual: 'guides', path: 'tutorials/get-started/alpha' }] },
        { pageId: 'beta-next', sourceFile: 'site/en/beta-next.md', current: oid, oldNext: oid, publish: [{ manual: 'guides', path: 'tutorials/get-started/beta-next' }] },
        { pageId: 'gamma-retire', sourceFile: 'site/en/gamma-retire.md', current: oid, oldNext: oid, publish: [{ manual: 'guides', path: 'tutorials/get-started/gamma-retire' }] },
      ],
      selectedPageIds: ['alpha'],
    })
    expect(tamperedResult.pages[0].receipt).toMatchObject({ state: 'invalid' })
  })

  it('[P0-1] loadTocGuidesControlPlaneFromStore unconditionally enforces validateToc invariants', async () => {
    const makeStoreCommit = async (setup: (put: (rel: string, content: string) => Promise<void>) => Promise<void>) => {
      const root = await realpath(await mkdtemp(join(tmpdir(), 'zdoc-toc-store-validate-')))
      roots.push(root)
      const git = (...args: string[]) =>
        execFileSync('git', ['-C', root, ...args], {
          encoding: 'utf8',
          env: {
            ...process.env,
            GIT_CONFIG_GLOBAL: '/dev/null',
            GIT_CONFIG_NOSYSTEM: '1',
            GIT_AUTHOR_NAME: 'Test',
            GIT_AUTHOR_EMAIL: 'test@example.invalid',
            GIT_COMMITTER_NAME: 'Test',
            GIT_COMMITTER_EMAIL: 'test@example.invalid',
          },
        }).trim()
      const put = async (rel: string, content: string) => {
        const abs = join(root, rel)
        await mkdir(dirname(abs), { recursive: true })
        await writeFile(abs, content)
      }
      git('init', '-b', 'master')
      await setup(put)
      git('add', '-A')
      git('commit', '-qm', 'seed')
      const master = git('rev-parse', 'HEAD')
      const store = await BatchGitStore.open(root, batchBudget())
      return { store, master }
    }

    // 1. TOC_DUPLICATE_SLUG
    const dup = await makeStoreCommit(async put => {
      await put('toc/en/guides/index.yaml', 'sections:\n  - { group: G, file: g.yaml, key: category:tutorials/g }\n')
      await put('toc/en/guides/g.yaml', 'pages:\n  - alpha\n  - alpha\n')
      await put('shared-docs/guides/pages/alpha/page.yaml', 'schema_version: 1\nsource:\n  file: site/en/alpha.md\npublish:\n  - manual: guides\n    path: tutorials/g/alpha\n')
    })
    await expect(loadTocGuidesControlPlaneFromStore({ store: dup.store, masterCommit: dup.master, checkOrphans: false }))
      .rejects.toThrow(/TOC_DUPLICATE_SLUG/)

    // 2. TOC_TARGET_EXCEEDS_PAGE
    const targetExceeds = await makeStoreCommit(async put => {
      await put('toc/en/guides/index.yaml', 'sections:\n  - { group: G, file: g.yaml, key: category:tutorials/g }\n')
      await put('toc/en/guides/g.yaml', 'pages:\n  - { page: alpha, targets: [saas, paas] }\n')
      await put('shared-docs/guides/pages/alpha/page.yaml', 'schema_version: 1\nsource:\n  file: site/en/alpha.md\npublish:\n  - manual: guides\n    path: tutorials/g/alpha\n')
    })
    await expect(loadTocGuidesControlPlaneFromStore({ store: targetExceeds.store, masterCommit: targetExceeds.master, checkOrphans: false }))
      .rejects.toThrow(/TOC_TARGET_EXCEEDS_PAGE/)

    // 3. RETIRE_IN_NEXT_WITH_NEXT_CHANNEL detected from cloud-docs source.md without markdown-it
    const retireWithNext = await makeStoreCommit(async put => {
      await put('toc/en/guides/index.yaml', 'sections:\n  - { group: G, file: g.yaml, key: category:tutorials/g }\n')
      await put('toc/en/guides/g.yaml', 'pages:\n  - { page: cloud-retiring, channel: retire-in-next }\n')
      await put('cloud-docs/guides/pages/cloud-retiring/page.yaml', 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/g/cloud-retiring\n')
      await put('cloud-docs/guides/pages/cloud-retiring/source.md', '---\ntitle: Retiring\n---\n<NextChannel action="include">\nStill has next channel\n</NextChannel>\n')
    })
    await expect(loadTocGuidesControlPlaneFromStore({ store: retireWithNext.store, masterCommit: retireWithNext.master, checkOrphans: false }))
      .rejects.toThrow(/RETIRE_IN_NEXT_WITH_NEXT_CHANNEL/)

    // 4. TOC_PAGE_AMBIGUOUS_OWNER (even when hidden)
    const ambiguous = await makeStoreCommit(async put => {
      await put('toc/en/guides/index.yaml', 'sections:\n  - { group: G, file: g.yaml, key: category:tutorials/g }\n')
      await put('toc/en/guides/g.yaml', 'pages:\n  - { page: clash, status: hidden }\n')
      await put('shared-docs/guides/pages/clash/page.yaml', 'schema_version: 1\nsource:\n  file: site/en/clash.md\npublish:\n  - manual: guides\n    path: tutorials/g/clash\n')
      await put('cloud-docs/guides/pages/clash/page.yaml', 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/g/clash\n')
      await put('cloud-docs/guides/pages/clash/source.md', '---\ntitle: Clash\n---\n')
    })
    await expect(loadTocGuidesControlPlaneFromStore({ store: ambiguous.store, masterCommit: ambiguous.master, checkOrphans: false }))
      .rejects.toThrow(/TOC_PAGE_AMBIGUOUS_OWNER/)
  })

  it('[P0-7/P2-2] BatchQualificationSchema rejects mixed controlPlaneSource across rows', () => {
    const baseRow = (pageId: string, controlPlaneSource?: 'git-toc' | 'feishu-snapshot') => ({
      pageId,
      materialDigest: sha64,
      configuredTargets: [{ manual: 'guides' as const, path: `tutorials/get-started/${pageId}` }],
      current: oid,
      oldNext: oid,
      target: oid,
      observedTrackHead: oid,
      runId: 100,
      attempt: 1 as const,
      method: { kind: 'fetch-producer-profile-v2' as const, trustedTools: oid, producer: oid, profileSha256: sha64 },
      recordId: tocRecordId('en', pageId),
      tableId: tocTableId('en', 'get-started.yaml'),
      sourceJobId: 200,
      baseline: oid,
      resultSha: oid,
      sampledDev: oid,
      outcomeKind: 'success' as const,
      receiptPath: `generated/en/manifests/shared-pages/guides/${pageId}.json`,
      receiptOid: oid,
      receiptBytes: 128,
      receiptSha256: sha64,
      outputTuples: [{ manual: 'guides' as const, path: `content/en/guides/${pageId}.mdx`, oid, bytes: 64, sha256: sha64 }],
      bundleSha256: sha64,
      publicationSnapshotSha256: sha64,
      publishedOutputsSha256: sha64,
      classification: { state: 'active' as const, channel: 'current' as const, reasons: [] as [] },
      ...(controlPlaneSource !== undefined ? { controlPlaneSource } : {}),
    })
    const makeQualification = (rows: ReturnType<typeof baseRow>[]) => ({
      kind: 'guides-batch-qualification-v1' as const,
      base: {
        origin: { kind: 'observed' as const },
        session: sha64,
        pins: { master: oid, dev: oid, source: oid, trustedTools: oid, toolsetSha256: sha64 },
      },
      run: { id: 100, attempt: 1 as const, head: oid },
      scopeDigest: sha64,
      method: { kind: 'fetch-producer-profile-v2' as const, trustedTools: oid, producer: oid, profileSha256: sha64 },
      sourceArtifact: { id: 1, bytes: 10, sha256: sha64 },
      publicationArtifact: { id: 2, bytes: 10, sha256: sha64 },
      scanStartMs: 1_700_000_000_000,
      rows,
    })

    expect(() => BatchQualificationSchema.parse(makeQualification([baseRow('alpha'), baseRow('beta')]))).not.toThrow()
    expect(() => BatchQualificationSchema.parse(makeQualification([baseRow('alpha', 'git-toc'), baseRow('beta', 'git-toc')]))).not.toThrow()
    expect(() => BatchQualificationSchema.parse(makeQualification([baseRow('alpha'), baseRow('beta', 'git-toc')]))).toThrow()
    expect(() => BatchQualificationSchema.parse(makeQualification([baseRow('alpha', 'feishu-snapshot'), baseRow('beta', 'git-toc')]))).toThrow()
    expect(() => BatchQualificationSchema.parse(makeQualification([baseRow('alpha'), baseRow('beta', 'feishu-snapshot')]))).toThrow()
  })

  it('[P0-4] selected-lifecycle enforces strict mode agreement, mandatory toc_tree_sha256, and full !effective receipt authentication', { timeout: 30_000 }, async () => {
    const page = 'alpha'
    const link = `https://github.com/zilliztech/zdoc/tree/master/shared-docs/guides/pages/${page}`
    const recId = tocRecordId('en', page)
    const tblId = tocTableId('en', 'get-started.yaml')
    const baseRecord = {
      record_id: recId,
      table_id: tblId,
      table_name: 'Get Started',
      placement_type: 'canonical',
      title: 'Alpha',
      labels: 'Alpha',
      slug: page,
      release_channel: 'current',
      doc_token: null,
      doc_link: link,
      source_kind: 'shared-page',
      shared_page: { group: 'guides', page, inputs_sha256: sha64, record: `generated/en/manifests/shared-pages/guides/${page}.json` },
      source_file: null,
      source_hash: null,
      node_metadata: null,
      output_paths: [`content/en/guides/tutorials/get-started/${page}.mdx`],
      publish_targets: ['Zilliz.SaaS'],
      publish_status: 'PUBLISHED',
      parent_record_ids: [],
      order: 1,
      outgoing_tokens: [],
    }
    const baseBundle = {
      preparation: { control_plane_source: 'git-toc', records: [{ record_id: recId, base_table_id: tblId }] },
      outcomes: [{ record_id: recId, page, status: 'success', identity: baseRecord.shared_page }],
    }
    const baseSnapshot = {
      control_plane_source: 'git-toc',
      base_app_token: tocBaseAppToken('en'),
      records: [baseRecord],
    }

    // 1. Cross-mode mismatch in observedRecord must fail closed
    expect(observedRecord(baseBundle, baseSnapshot, page)).toBeDefined()
    expect(observedRecord(baseBundle, { ...baseSnapshot, control_plane_source: undefined }, page)).toBeUndefined()
    expect(observedRecord(baseBundle, { ...baseSnapshot, control_plane_source: 'feishu-snapshot' }, page)).toBeUndefined()
    expect(observedRecord(
      { ...baseBundle, preparation: { ...baseBundle.preparation, control_plane_source: 'feishu-snapshot' } },
      baseSnapshot,
      page,
    )).toBeUndefined()
    expect(observedRecord(baseBundle, { ...baseSnapshot, base_app_token: 'Ac7xbs2k1ad7bjsCXr0ccHe9nMh' }, page)).toBeUndefined()

    // 2. End-to-end readReviewedObservation negative checks without guides-uat-last-success.json
    const root = await realpath(await mkdtemp(join(tmpdir(), 'zdoc-lifecycle-neg-')))
    roots.push(root)
    const git = (cwd: string, ...args: string[]) =>
      execFileSync('git', ['-C', cwd, ...args], {
        encoding: 'utf8',
        env: {
          ...process.env,
          GIT_CONFIG_GLOBAL: '/dev/null',
          GIT_CONFIG_NOSYSTEM: '1',
          GIT_AUTHOR_NAME: 'Test',
          GIT_AUTHOR_EMAIL: 'test@example.invalid',
          GIT_COMMITTER_NAME: 'Test',
          GIT_COMMITTER_EMAIL: 'test@example.invalid',
        },
      }).trim()
    const put = async (cwd: string, rel: string, content: string | object) => {
      const abs = join(cwd, rel)
      await mkdir(dirname(abs), { recursive: true })
      await writeFile(abs, typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n')
    }

    const repo = join(root, 'repo')
    await mkdir(repo, { recursive: true })
    git(repo, 'init', '-b', 'master')
    await put(repo, 'toc/en/guides/index.yaml', 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n')
    await put(repo, 'toc/en/guides/get-started.yaml', 'pages:\n  - alpha\n')
    await put(repo, 'shared-docs/guides/pages/alpha/page.yaml', 'schema_version: 1\nsource:\n  file: site/en/alpha.md\npublish:\n  - manual: guides\n    path: tutorials/get-started/alpha\n')
    await put(repo, 'shared-docs/guides/pages/alpha/lock.yaml', `schema_version: 1\ncurrent: ${oid}\nnext: ${oid}\n`)
    git(repo, 'add', '-A')
    git(repo, 'commit', '-qm', 'seed master')
    const masterSha = git(repo, 'rev-parse', 'HEAD')

    const store = await BatchGitStore.open(repo, batchBudget())
    const loadedToc = await loadTocGuidesControlPlaneFromStore({ store, masterCommit: masterSha, checkOrphans: false })
    const validTocSha = loadedToc.tocTreeSha256

    const devRepo = join(root, 'dev')
    await mkdir(devRepo, { recursive: true })
    git(devRepo, 'init', '-b', 'dev')
    await put(devRepo, 'README.md', 'baseline\n')
    git(devRepo, 'add', '-A')
    git(devRepo, 'commit', '-qm', 'dev baseline')
    const devBaselineSha = git(devRepo, 'rev-parse', 'HEAD')

    const outPath = 'content/en/guides/tutorials/get-started/alpha.mdx'
    const outDoc = '---\ntoken: shared-alpha\nslug: /alpha\n---\n# Alpha\n'
    const outSha = batchSha256(Buffer.from(outDoc))
    const makeValidReceipt = (overrides: {
      navigation?: unknown
      channel?: null | 'next' | 'retire-in-next'
      renderTargets?: unknown
      active?: null
    } = {}) => ({
      schema_version: 1,
      page,
      token: `shared-${page}`,
      channel: overrides.channel !== undefined ? overrides.channel : null,
      notes: [],
      inputs: {
        milvus_docs: { repository: 'milvus-io/milvus-docs', current: oid, next: oid, files: [] },
        zdoc: { repository: 'zilliztech/zdoc', commit: masterSha, files: [] },
        dev: { commit: devBaselineSha, files: [] },
        tools: { zdoc: masterSha, md2md: '1.3.0' },
        fetch: {
          navigation: overrides.navigation !== undefined ? overrides.navigation : {
            navigationRecords: [{
              record_id: recId,
              table_id: tblId,
              slug: page,
              source_kind: 'shared-page',
              shared_page: { group: 'guides', page },
              doc_link: link,
            }],
            tableDigests: { [tblId]: sha64 },
          },
          image_base_url: imageBase,
          render_targets: overrides.renderTargets !== undefined ? overrides.renderTargets : {
            schema_version: 1,
            targets: [{
              manual: 'guides',
              path: 'tutorials/get-started/alpha',
              extension: '.mdx',
              navigation: { sidebar_label: 'Alpha', sidebar_position: 1 },
              channel: (overrides.channel !== undefined ? overrides.channel : null) ?? 'current',
            }],
          },
          active: null,
        },
        images: [],
      },
      outputs: [{ manual: 'guides', path: outPath, sha256: outSha }],
    })

    const runCase = async (name: string, opts: {
      receipt: Record<string, any>
      tocTreeSha?: string | null
      bundleControlPlane?: string
      inputsShaOverride?: string
      publishTargetsOverride?: string[]
    }) => {
      const caseDev = join(root, `dev-${name}`)
      await mkdir(caseDev, { recursive: true })
      git(caseDev, 'init', '-b', 'dev')
      await put(caseDev, 'README.md', 'baseline\n')
      git(caseDev, 'add', '-A')
      git(caseDev, 'commit', '-qm', 'dev baseline')
      const baseDevSha = git(caseDev, 'rev-parse', 'HEAD')
      const receipt = structuredClone(opts.receipt)
      receipt.inputs.dev.commit = baseDevSha
      await put(caseDev, outPath, outDoc)
      await put(caseDev, `generated/en/manifests/shared-pages/guides/${page}.json`, receipt)
      git(caseDev, 'add', '-A')
      git(caseDev, 'commit', '-qm', 'published result')
      const resultSha = git(caseDev, 'rev-parse', 'HEAD')

      const computedIdentity = renderIdentity.retainedReceiptIdentity(receipt.inputs, page, 'guides').current
      const record = {
        ...baseRecord,
        publish_targets: opts.publishTargetsOverride ?? ['Zilliz.SaaS'],
        shared_page: { ...baseRecord.shared_page, inputs_sha256: opts.inputsShaOverride ?? computedIdentity },
      }
      const bundle = {
        preparation: {
          ...(opts.bundleControlPlane !== undefined ? { control_plane_source: opts.bundleControlPlane } : { control_plane_source: 'git-toc' }),
          records: [{ record_id: recId, base_table_id: tblId }],
        },
        outcomes: [{
          record_id: recId,
          page,
          status: 'success',
          identity: record.shared_page,
          outputs: [{ manual: 'guides', path: outPath, sha256: outSha }],
        }],
      }
      const payloadDir = join(root, `payload-${name}`)
      const bundleRel = 'tmp/docs-tooling/en/shared-pages/guides/bundle.json'
      await put(payloadDir, bundleRel, bundle)

      const pubResult = {
        schemaVersion: 1,
        document: 'publication-results',
        workflow: 'fetch',
        repository: 'zilliztech/zdoc',
        runId: 777,
        runAttempt: 1,
        selectionSha256: '1'.repeat(64),
        mode: 'publish',
        targetBranch: 'dev',
        initialTargetSha: baseDevSha,
        finalTargetSha: resultSha,
        startedAt: '2026-12-15T10:04:00.000Z',
        completedAt: '2026-12-15T10:05:00.000Z',
        overallStatus: 'success',
        orchestratorFailure: null,
        units: [{
          unitKey: 'source/guides-en',
          producerJobId: 902,
          producerCompletedAt: '2026-12-15T10:04:00.000Z',
          readyAt: '2026-12-15T10:04:00.000Z',
          sequence: 1,
          publishStartedAt: '2026-12-15T10:04:00.000Z',
          publishCompletedAt: '2026-12-15T10:05:00.000Z',
          baseSha: baseDevSha,
          resultSha,
          commitShas: [resultSha],
          attempts: 1,
          status: 'published',
          failure: null,
          reconciled: null,
        }],
      }
      const pubZipPath = join(root, `pub-${name}.zip`)
      execFileSync('python3', [
        '-c',
        'import sys, zipfile\nwith zipfile.ZipFile(sys.argv[1], "w", zipfile.ZIP_DEFLATED) as z: z.writestr("publication-results.json", sys.stdin.buffer.read())',
        pubZipPath,
      ], { input: JSON.stringify(pubResult) })
      const pubZipBytes = execFileSync('cat', [pubZipPath])

      const facts = {
        run: {
          id: 777,
          run_attempt: 1,
          head_sha: masterSha,
          head_branch: 'master',
          event: 'schedule',
          status: 'completed',
          conclusion: 'success',
          workflow_id: 83360731,
          path: '.github/workflows/fetch-docs.yml',
          repository: { id: 660446555 },
          head_repository: { id: 660446555 },
        },
        jobs: [
          {
            id: 901,
            run_id: 777,
            run_attempt: 1,
            head_sha: masterSha,
            name: 'produce_guides_sources / fetch',
            status: 'completed',
            conclusion: 'success',
            steps: [
              { name: 'Fetch shared guides sources', status: 'completed', conclusion: 'skipped' },
              { name: 'Synthesize Git TOC Guides fetch inputs', status: 'completed', conclusion: 'success', started_at: '2026-12-15T10:00:00Z', completed_at: '2026-12-15T10:02:00Z' },
              { name: 'Generate selected shared Guides sources', status: 'completed', conclusion: 'success', started_at: '2026-12-15T10:02:00Z', completed_at: '2026-12-15T10:03:00Z' },
              { name: 'Run actions/upload-artifact@v6', status: 'completed', conclusion: 'success', started_at: '2026-12-15T10:03:00Z', completed_at: '2026-12-15T10:04:00Z' },
            ],
          },
          {
            id: 902,
            run_id: 777,
            run_attempt: 1,
            head_sha: masterSha,
            name: 'produce_guides / assemble',
            status: 'completed',
            conclusion: 'success',
            steps: [],
          },
          {
            id: 903,
            run_id: 777,
            run_attempt: 1,
            head_sha: masterSha,
            name: 'publish_ready',
            status: 'completed',
            conclusion: 'success',
            steps: [
              { name: 'Publish ready Fetch units in producer completion FIFO order', status: 'completed', conclusion: 'success', started_at: '2026-12-15T10:04:00Z', completed_at: '2026-12-15T10:06:00Z' },
            ],
          },
        ],
        artifact: { id: 501, created_at: '2026-12-15T10:03:30Z' },
        artifacts: [{
          id: 502,
          name: 'publication-results-fetch-777-1',
          expired: false,
          created_at: '2026-12-15T10:05:10Z',
          size_in_bytes: pubZipBytes.length,
          digest: `sha256:${batchSha256(pubZipBytes)}`,
          workflow_run: { id: 777, repository_id: 660446555, head_repository_id: 660446555, head_sha: masterSha, head_branch: 'master' },
        }],
      }
      const api = {
        get: async (route: string) => {
          if (route.includes('/actions/workflows/fetch-docs.yml/runs')) {
            return { total_count: 1, workflow_runs: [{ ...facts.run, updated_at: '2026-12-15T10:06:00Z' }] }
          }
          if (route.includes('/actions/workflows/fetch-guides-requested.yml/runs') ||
              route.includes('/actions/workflows/sync-master-tooling-to-dev.yml/runs')) {
            return { total_count: 0, workflow_runs: [] }
          }
          if (route.includes('/git/ref/heads/dev')) return { ref: 'refs/heads/dev', object: { type: 'commit', sha: resultSha } }
          if (route.includes('/branches/dev')) return { name: 'dev', commit: { sha: resultSha } }
          throw new Error(`Unexpected GET ${route}`)
        },
        zip: async (id: number) => {
          if (id === 502) return pubZipBytes
          throw new Error(`Unexpected ZIP ${id}`)
        },
      }
      const snapshot = {
        control_plane_source: 'git-toc',
        base_app_token: tocBaseAppToken('en'),
        generated_at: '2026-12-15T10:01:00.000Z',
        ...(opts.tocTreeSha === null ? {} : { toc_tree_sha256: opts.tocTreeSha ?? validTocSha }),
        records: [record],
      }
      const manifest = { devBaselineSha: baseDevSha, files: [{ path: bundleRel }] }
      return readReviewedObservation(api as never, facts as never, manifest, snapshot, payloadDir, {
        page,
        producerRepo: repo,
        devRepo: caseDev,
        dev: resultSha,
      })
    }

    // Positive baseline: valid git-toc receipt without guides-uat-last-success.json succeeds
    await expect(runCase('valid', { receipt: makeValidReceipt() })).resolves.toMatchObject({
      recordId: recId,
      outputPaths: [outPath],
    })

    // Missing toc_tree_sha256 -> BASE_SCAN_PRODUCER_UNPROVEN
    await expect(runCase('missing-toc-sha', { receipt: makeValidReceipt(), tocTreeSha: null })).resolves.toEqual({
      reason: 'BASE_SCAN_PRODUCER_UNPROVEN',
    })

    // Bundle claims feishu-snapshot while snapshot claims git-toc -> BASE_SCAN_PRODUCER_UNPROVEN
    await expect(runCase('cross-mode', { receipt: makeValidReceipt(), bundleControlPlane: 'feishu-snapshot' })).resolves.toEqual({
      reason: 'BASE_SCAN_PRODUCER_UNPROVEN',
    })

    // Draft string navigation in !effective receipt -> PUBLICATION_RECEIPT_IDENTITY_MISMATCH
    await expect(runCase('draft-nav', { receipt: makeValidReceipt({ navigation: sha64 }) })).resolves.toEqual({
      reason: 'PUBLICATION_RECEIPT_IDENTITY_MISMATCH',
    })

    // Channel mismatch on success outcome (receipt.channel='next' vs record.release_channel='current') -> PUBLICATION_RECEIPT_IDENTITY_MISMATCH
    await expect(runCase('channel-mismatch', { receipt: makeValidReceipt({ channel: 'next' }) })).resolves.toEqual({
      reason: 'PUBLICATION_RECEIPT_IDENTITY_MISMATCH',
    })

    // Tampered inputs_sha256 (retainedReceiptIdentity mismatch) -> PUBLICATION_RECEIPT_IDENTITY_MISMATCH
    await expect(runCase('identity-mismatch', { receipt: makeValidReceipt(), inputsShaOverride: 'f'.repeat(64) })).resolves.toEqual({
      reason: 'PUBLICATION_RECEIPT_IDENTITY_MISMATCH',
    })

    // Record publish_targets disagreeing with tocControlPlane -> BASE_SCAN_RECORD_UNPROVEN
    await expect(runCase('targets-mismatch-toc', {
      receipt: makeValidReceipt(),
      publishTargetsOverride: ['Zilliz.SaaS', 'Zilliz.PaaS'],
    })).resolves.toEqual({
      reason: 'BASE_SCAN_RECORD_UNPROVEN',
    })

    // Missing render_targets in !effective receipt -> PUBLISHED_RECORD_MISMATCH
    const receiptWithoutRenderTargets = makeValidReceipt()
    delete (receiptWithoutRenderTargets.inputs.fetch as Record<string, unknown>).render_targets
    await expect(runCase('missing-render-targets', {
      receipt: receiptWithoutRenderTargets,
    })).resolves.toEqual({
      reason: 'PUBLISHED_RECORD_MISMATCH',
    })
  })
})
