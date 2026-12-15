// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { SharedReceipt } from '../../core/handoff/source-state'
import type { BatchPageObservation } from '../../core/updates/batch-discovery'
import { guidesSnapshotPath } from '../../adapters/guides-snapshot'
import { tocRecordId, tocTableId } from '../../adapters/toc-guides'
import {
  BatchNamespaceSchema,
  BatchQualificationRowSchema,
  BatchReceiptsRootSchema,
  batchSha256,
} from '../../adapters/updates/batch-collection-contract'
import { readBatchPublicationInventory, type BatchPublishedOutput } from '../../adapters/updates/batch-discovery'
import { isBatchMasterProtectedPath } from '../../adapters/updates/batch-github'
import { collectBatchPublishedDependencies } from '../../adapters/updates/batch-scope-published-dependencies'
import { BatchGitStore, batchBudget } from '../../adapters/updates/batch-source'
import { isNonGuidesFetchProfilePath } from '../../adapters/updates/fetch-producer-profile'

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
  const sectionLines = [
    'pages:',
    '  - alpha',
    '  - { page: beta-next, channel: next }',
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
  await put('generated/en/manifests/shared-pages/guides/alpha.json', makeReceipt('alpha', alphaPath, alphaDoc, null, true))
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
  it('protects toc/en/guides/ and packages/docs-tooling/src/toc/ on master', () => {
    expect(isBatchMasterProtectedPath('toc/en/guides/index.yaml')).toBe(true)
    expect(isBatchMasterProtectedPath('toc/en/guides/get-started.yaml')).toBe(true)
    expect(isBatchMasterProtectedPath('packages/docs-tooling/src/toc/core/control-plane.ts')).toBe(true)
    expect(isBatchMasterProtectedPath('toc/zh-CN/guides/index.yaml')).toBe(false)
    expect(isBatchMasterProtectedPath('README.md')).toBe(false)
  })

  it('excludes toc/zh-CN from English fetch producer profile while keeping toc/en and src/toc bound', () => {
    expect(isNonGuidesFetchProfilePath('toc/zh-CN/guides/index.yaml', 'blob')).toBe(true)
    expect(isNonGuidesFetchProfilePath('toc/zh-CN/guides/get-started.yaml', 'blob')).toBe(true)
    expect(isNonGuidesFetchProfilePath('toc/en/guides/index.yaml', 'blob')).toBe(false)
    expect(isNonGuidesFetchProfilePath('packages/docs-tooling/src/toc/adapters/control-plane.ts', 'blob')).toBe(false)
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
    const fx = await createDualBranchFixture()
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
})
