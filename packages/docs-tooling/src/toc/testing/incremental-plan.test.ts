// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DEV_OWNED_PATHS,
  DEFAULT_MASTER_AUTHORITATIVE_PATHS,
  planGuidesIncrementalPublish,
} from '../core/incremental-plan.ts'

const syncContractPath = fileURLToPath(
  new URL('../../../../../deploy/contracts/master-tooling-sync.json', import.meta.url),
)

describe('planGuidesIncrementalPublish', () => {
  it('keeps default ownership lists locked to deploy/contracts/master-tooling-sync.json', () => {
    const contract = JSON.parse(readFileSync(syncContractPath, 'utf8')) as {
      devOwnedPaths: string[]
      masterAuthoritativePaths: string[]
    }
    expect(DEFAULT_DEV_OWNED_PATHS).toEqual(contract.devOwnedPaths)
    expect(DEFAULT_MASTER_AUTHORITATIVE_PATHS).toEqual(contract.masterAuthoritativePaths)
  })

  it('returns noop when changedPaths is empty and forceBootstrap is false', () => {
    const plan = planGuidesIncrementalPublish({ changedPaths: [] })
    expect(plan.schemaVersion).toBe(1)
    expect(plan.route).toBe('noop')
    expect(plan.needsToolingSync).toBe(false)
    expect(plan.needsGuidesPublish).toBe(false)
    expect(plan.en.affected).toBe(false)
    expect(plan.zh.affected).toBe(false)
    expect(plan.forbiddenDevOwned).toEqual([])
  })

  it('forces full EN+ZH rebuild with upstream milvus repo on forceBootstrap even with empty diff', () => {
    const plan = planGuidesIncrementalPublish({ changedPaths: [], forceBootstrap: true })
    expect(plan.route).toBe('guides-only')
    expect(plan.needsToolingSync).toBe(false)
    expect(plan.needsGuidesPublish).toBe(true)
    expect(plan.forceBootstrap).toBe(true)
    expect(plan.en.affected).toBe(true)
    expect(plan.en.rebuildAll).toBe(true)
    expect(plan.en.needsUpstreamMilvusRepo).toBe(true)
    expect(plan.zh.affected).toBe(true)
    expect(plan.zh.rebuildAll).toBe(true)
  })

  it.each(['shared-docs', 'cloud-docs'])('checks inherited ZH paths incrementally when %s page.yaml changes', owner => {
    const plan = planGuidesIncrementalPublish({
      changedPaths: [`${owner}/guides/pages/english-id/page.yaml`],
    })
    expect(plan.route).toBe('guides-only')
    expect(plan.en.affected).toBe(true)
    expect(plan.en.rebuildAll).toBe(false)
    expect(plan.en.needsUpstreamMilvusRepo).toBe(owner === 'shared-docs')
    expect(plan.zh.affected).toBe(true)
    expect(plan.zh.rebuildAll).toBe(false)
    expect(plan.zh.tocChanged).toBe(false)
    expect(plan.zh.localizedPages).toEqual([])
    expect(plan.zh.reasons).toEqual(['inherited-english-publish'])
  })

  it('keeps shared Guides locks and variants scoped to EN pages needing upstream milvus-docs', () => {
    const plan = planGuidesIncrementalPublish({
      changedPaths: [
        'shared-docs/guides/pages/delete-entities/lock.yaml',
        'shared-docs/guides/pages/insert-entities/variants/cloud.md',
      ],
    })
    expect(plan.route).toBe('guides-only')
    expect(plan.needsToolingSync).toBe(false)
    expect(plan.needsGuidesPublish).toBe(true)
    expect(plan.en.affected).toBe(true)
    expect(plan.en.rebuildAll).toBe(false)
    expect(plan.en.needsUpstreamMilvusRepo).toBe(true)
    expect(plan.en.sharedPages).toEqual(['delete-entities', 'insert-entities'])
    expect(plan.en.cloudPages).toEqual([])
    expect(plan.zh.affected).toBe(false)
  })

  it('classifies shared-docs/guides/** outside pages/<id>/** as EN rebuildAll needing upstream milvus-docs', () => {
    for (const file of [
      'shared-docs/guides/source.yaml',
      'shared-docs/guides/links.yaml',
      'shared-docs/guides/presentation/cloud-sdk-tabs.yaml',
      'shared-docs/guides/pages/README.md',
    ]) {
      const plan = planGuidesIncrementalPublish({ changedPaths: [file] })
      expect(plan.route, file).toBe('guides-only')
      expect(plan.en.rebuildAll, file).toBe(true)
      expect(plan.en.needsUpstreamMilvusRepo, file).toBe(true)
      expect(plan.en.sharedPages, file).toEqual([])
      expect(plan.zh.affected, file).toBe(false)
    }
  })

  it('classifies cloud-docs/guides/pages/<id>/** as page-scoped EN Guides WITHOUT upstream milvus-docs', () => {
    const plan = planGuidesIncrementalPublish({
      changedPaths: ['cloud-docs/guides/pages/cloud-guide/source.md'],
    })
    expect(plan.route).toBe('guides-only')
    expect(plan.needsToolingSync).toBe(false)
    expect(plan.needsGuidesPublish).toBe(true)
    expect(plan.en.affected).toBe(true)
    expect(plan.en.rebuildAll).toBe(false)
    expect(plan.en.needsUpstreamMilvusRepo).toBe(false)
    expect(plan.en.cloudPages).toEqual(['cloud-guide'])
    expect(plan.en.sharedPages).toEqual([])
    expect(plan.zh.affected).toBe(false)
  })

  it('classifies cloud-docs/guides/** outside pages/<id>/** as EN rebuildAll WITHOUT upstream milvus-docs', () => {
    const plan = planGuidesIncrementalPublish({
      changedPaths: ['cloud-docs/guides/README.md'],
    })
    expect(plan.route).toBe('guides-only')
    expect(plan.en.affected).toBe(true)
    expect(plan.en.rebuildAll).toBe(true)
    expect(plan.en.needsUpstreamMilvusRepo).toBe(false)
    expect(plan.zh.affected).toBe(false)
  })

  it('classifies localized-docs/zh-CN/guides/pages/<id>/** and root-level files strictly to ZH Guides', () => {
    const single = planGuidesIncrementalPublish({
      changedPaths: ['localized-docs/zh-CN/guides/pages/quick-start/source.md'],
    })
    expect(single.route).toBe('guides-only')
    expect(single.en.affected).toBe(false)
    expect(single.zh.affected).toBe(true)
    expect(single.zh.rebuildAll).toBe(false)
    expect(single.zh.localizedPages).toEqual(['quick-start'])

    const root = planGuidesIncrementalPublish({
      changedPaths: ['localized-docs/zh-CN/guides/README.md'],
    })
    expect(root.route).toBe('guides-only')
    expect(root.en.affected).toBe(false)
    expect(root.zh.affected).toBe(true)
    expect(root.zh.rebuildAll).toBe(true)
    expect(root.zh.localizedPages).toEqual([])
  })

  it('classifies toc/en/guides/** (with needsUpstreamMilvusRepo) and toc/zh-CN/guides/** independently', () => {
    const enToc = planGuidesIncrementalPublish({
      changedPaths: ['toc/en/guides/management.yaml', 'toc/en/guides/index.yaml'],
    })
    expect(enToc.route).toBe('guides-only')
    expect(enToc.en.affected).toBe(true)
    expect(enToc.en.tocChanged).toBe(true)
    expect(enToc.en.rebuildAll).toBe(false)
    expect(enToc.en.needsUpstreamMilvusRepo).toBe(true)
    expect(enToc.en.changedTocFiles).toEqual(['toc/en/guides/index.yaml', 'toc/en/guides/management.yaml'])
    expect(enToc.zh.affected).toBe(false)

    const zhToc = planGuidesIncrementalPublish({
      changedPaths: ['toc/zh-CN/guides/tools.yaml'],
    })
    expect(zhToc.route).toBe('guides-only')
    expect(zhToc.en.affected).toBe(false)
    expect(zhToc.zh.affected).toBe(true)
    expect(zhToc.zh.tocChanged).toBe(true)
    expect(zhToc.zh.rebuildAll).toBe(false)
    expect(zhToc.zh.changedTocFiles).toEqual(['toc/zh-CN/guides/tools.yaml'])
  })

  it('classifies config/guides/{en,zh-CN}/** and Phase 4 releases/** accurately', () => {
    const enConfig = planGuidesIncrementalPublish({
      changedPaths: ['config/guides/en/Variables.json'],
    })
    expect(enConfig.route).toBe('guides-only')
    expect(enConfig.en.rebuildAll).toBe(true)
    expect(enConfig.en.needsUpstreamMilvusRepo).toBe(true)
    expect(enConfig.zh.affected).toBe(false)

    const zhConfig = planGuidesIncrementalPublish({
      changedPaths: ['config/guides/zh-CN/product-names.yaml'],
    })
    expect(zhConfig.route).toBe('guides-only')
    expect(zhConfig.en.affected).toBe(false)
    expect(zhConfig.zh.rebuildAll).toBe(true)

    const releases = planGuidesIncrementalPublish({
      changedPaths: ['releases/features/dynamic-schema-v2.yaml'],
    })
    expect(releases.route).toBe('guides-only')
    expect(releases.en.affected).toBe(true)
    expect(releases.en.rebuildAll).toBe(true)
    expect(releases.en.needsUpstreamMilvusRepo).toBe(true)
    expect(releases.zh.affected).toBe(true)
    expect(releases.zh.rebuildAll).toBe(true)
  })

  it('routes production compiler kernels (including mdx) to mixed with exact site rebuildAll flags', () => {
    const sharedKernel = planGuidesIncrementalPublish({
      changedPaths: ['packages/docs-tooling/src/shared-docs/core/compile.ts'],
    })
    expect(sharedKernel.route).toBe('mixed')
    expect(sharedKernel.needsToolingSync).toBe(true)
    expect(sharedKernel.needsGuidesPublish).toBe(true)
    expect(sharedKernel.en.rebuildAll).toBe(true)
    expect(sharedKernel.en.needsUpstreamMilvusRepo).toBe(true)
    expect(sharedKernel.zh.affected).toBe(false)
    expect(sharedKernel.compilerKernelPaths).toEqual(['packages/docs-tooling/src/shared-docs/core/compile.ts'])

    const mdxKernel = planGuidesIncrementalPublish({
      changedPaths: ['packages/docs-tooling/src/mdx/validate.cjs'],
    })
    expect(mdxKernel.route).toBe('mixed')
    expect(mdxKernel.needsToolingSync).toBe(true)
    expect(mdxKernel.needsGuidesPublish).toBe(true)
    expect(mdxKernel.en.rebuildAll).toBe(true)
    expect(mdxKernel.en.needsUpstreamMilvusRepo).toBe(true)
    expect(mdxKernel.zh.affected).toBe(false)
    expect(mdxKernel.compilerKernelPaths).toEqual(['packages/docs-tooling/src/mdx/validate.cjs'])

    const cloudKernel = planGuidesIncrementalPublish({
      changedPaths: ['packages/docs-tooling/src/cloud-docs/core/compile.ts'],
    })
    expect(cloudKernel.route).toBe('mixed')
    expect(cloudKernel.en.rebuildAll).toBe(true)
    expect(cloudKernel.en.needsUpstreamMilvusRepo).toBe(false)
    expect(cloudKernel.zh.affected).toBe(false)

    const localizedKernel = planGuidesIncrementalPublish({
      changedPaths: ['packages/docs-tooling/src/localized-docs/core/compile.ts'],
    })
    expect(localizedKernel.route).toBe('mixed')
    expect(localizedKernel.en.affected).toBe(false)
    expect(localizedKernel.zh.rebuildAll).toBe(true)

    const pubAdapterKernel = planGuidesIncrementalPublish({
      changedPaths: ['packages/publication-adapters/src/zh-CN/normalizer.ts'],
    })
    expect(pubAdapterKernel.route).toBe('mixed')
    expect(pubAdapterKernel.en.affected).toBe(false)
    expect(pubAdapterKernel.zh.rebuildAll).toBe(true)

    for (const bothKernelPath of [
      'packages/docs-tooling/src/toc/core/compile.ts',
      'packages/docs-tooling/src/manuals/registry.ts',
      'packages/docs-tooling/src/markdown/accidentalMathSpans.js',
      'packages/docs-ui/src/shared/utils/docHeadingTags.ts',
    ]) {
      const plan = planGuidesIncrementalPublish({ changedPaths: [bothKernelPath] })
      expect(plan.route, bothKernelPath).toBe('mixed')
      expect(plan.en.rebuildAll, bothKernelPath).toBe(true)
      expect(plan.en.needsUpstreamMilvusRepo, bothKernelPath).toBe(true)
      expect(plan.zh.rebuildAll, bothKernelPath).toBe(true)
    }
  })

  const review = 'packages/docs-tooling/src/shared-docs/core/cloud-adjudication.ts'
  const prose = 'packages/docs-tooling/src/shared-docs/README.md'
  const zh = 'localized-docs/zh-CN/guides/pages/text-match/source.md'
  const batchReason = 'shared-docs-tooling-batch'

  it.each([
    { paths: [review] }, { paths: [prose] }, { paths: [review, prose] },
    { paths: ['./' + review, review.replaceAll('/', '\\'), '/' + prose, '.', ''] },
  ])('syncs only the normalized manual tooling paths $paths without publishing', ({ paths }) => {
    const expected = paths.length === 1 ? paths : [prose, review]
    expect(planGuidesIncrementalPublish({ changedPaths: paths })).toMatchObject({
      route: 'tooling-only', needsToolingSync: true, needsGuidesPublish: false,
      changedPaths: expected, toolingPaths: expected, guidesPaths: [], compilerKernelPaths: [],
      en: { affected: false, rebuildAll: false, needsUpstreamMilvusRepo: false, reasons: [] },
      zh: { affected: false, reasons: [] },
    })
  })

  it('keeps a manual review update with only Reference adjudication companions out of Guides', () => {
    const paths = [
      review,
      '.github/workflows/cloud-only-upstream-adjudicate.yml',
      'packages/docs-tooling/src/reference/cli/upstream/cliUpstreamRefresh.test.js',
      'packages/docs-tooling/src/reference/common/upstream/cloud-only-adjudication.js',
      'packages/docs-tooling/src/reference/common/upstream/cloud-only-adjudication.test.js',
      'packages/docs-tooling/src/reference/terraform/upstream/terraformUpstreamRefresh.test.js',
      'packages/docs-tooling/src/shared-docs/testing/manual/cloud-adjudication.test.ts',
      'scripts/rest-upstream/build-refresh-pr-body.test.js',
      'shared-docs/go/lane.yaml',
      'shared-docs/node/decisions.jsonl',
    ]
    expect(planGuidesIncrementalPublish({ changedPaths: paths })).toMatchObject({
      route: 'tooling-only', needsToolingSync: true, needsGuidesPublish: false,
      toolingPaths: [...paths].sort(), en: { affected: false }, zh: { affected: false },
    })
    for (const file of ['scripts/helper.js', 'shared-docs/unknown/lane.yaml', 'shared-docs/guides/lane.yaml',
      'scripts/rest-upstream/build-refresh-pr-body.js', 'packages/docs-tooling/src/reference/common/upstream/new.js',
      'shared-docs/go/pages/lane.yaml', zh]) {
      const plan = planGuidesIncrementalPublish({ changedPaths: [...paths, file] })
      expect(plan.en.reasons, file).toContain(batchReason)
    }
  })

  it.each([
    { tooling: [review, 'scripts/helper.js'], localized: [], pages: [] },
    { tooling: [prose], localized: [zh], pages: ['text-match'] },
    { tooling: [prose, review], localized: [zh], pages: ['text-match'] },
    { tooling: [prose, review], localized: ['localized-docs/zh-CN/guides/pages/quick-start/.baseline.json', zh],
      pages: ['quick-start', 'text-match'] },
  ])('refreshes Cloud with a companion and preserves localized pages $pages', ({ tooling, localized, pages }) => {
    const plan = planGuidesIncrementalPublish({ changedPaths: [...tooling, ...localized] })
    expect(plan).toMatchObject({
      route: 'mixed', needsToolingSync: true, needsGuidesPublish: true,
      toolingPaths: tooling, guidesPaths: localized, compilerKernelPaths: [],
      en: { affected: true, rebuildAll: true, needsUpstreamMilvusRepo: false, tocChanged: false,
        cloudPages: [], sharedPages: [], reasons: [batchReason] },
      zh: { affected: pages.length > 0, rebuildAll: false, tocChanged: false, localizedPages: pages,
        reasons: pages.map(page => 'localized-page:' + page) },
    })
  })

  it('keeps English page IDs, inherited paths and independent upstream requirements in mixed batches', () => {
    const cloud = 'cloud-docs/guides/pages/cloud-guide/page.yaml'
    const shared = 'shared-docs/guides/pages/insert-entities/lock.yaml'
    for (const paths of [[cloud], [cloud, shared, zh], [shared], ['toc/en/guides/index.yaml'],
      ['config/guides/en/product-names.yaml'], ['releases/features/dynamic-schema-v2.yaml']]) {
      const content = planGuidesIncrementalPublish({ changedPaths: paths })
      const plan = planGuidesIncrementalPublish({ changedPaths: [review, prose, ...paths] })
      expect(plan, paths.join(', ')).toMatchObject({
        route: 'mixed', toolingPaths: [prose, review], guidesPaths: content.guidesPaths,
        compilerKernelPaths: [], zh: content.zh,
        en: { ...content.en, rebuildAll: true, reasons: [...content.en.reasons, batchReason].sort() },
      })
    }
  })

  it('leaves adjacent and unknown shared-docs compiler inputs bound even with exempt paths', () => {
    for (const file of ['core/cloud-proposal.ts', 'core/cloud-adjudication.tsx', 'core/cloud-adjudication.ts/other',
      'core/README.md', 'README.md.bak', 'adapters/updates/new.ts']) {
      const input = 'packages/docs-tooling/src/shared-docs/' + file
      expect(planGuidesIncrementalPublish({ changedPaths: [review, prose, input] }), input).toMatchObject({
        route: 'mixed', compilerKernelPaths: [input], toolingPaths: [review, prose, input].sort(),
        en: { affected: true, rebuildAll: true, needsUpstreamMilvusRepo: true,
          reasons: ['compiler-kernel:shared-docs', batchReason] }, zh: { affected: false },
      })
    }
  })

  it('checks ownership before manual tooling classification and preserves bootstrap', () => {
    const forbidden = 'content/en/forbidden.md'
    expect(planGuidesIncrementalPublish({ changedPaths: [review, forbidden] }).forbiddenDevOwned).toEqual([forbidden])
    expect(planGuidesIncrementalPublish({
      changedPaths: [review, prose, zh], devOwnedPaths: [review, prose], masterAuthoritativePaths: [prose],
    })).toMatchObject({
      forbiddenDevOwned: [review], toolingPaths: [prose], en: { affected: false, reasons: [] },
    })
    expect(planGuidesIncrementalPublish({ changedPaths: [review, prose], forceBootstrap: true })).toMatchObject({
      route: 'mixed', forceBootstrap: true, toolingPaths: [prose, review], compilerKernelPaths: [],
      en: { affected: true, rebuildAll: true, needsUpstreamMilvusRepo: true, reasons: ['force-bootstrap'] },
      zh: { affected: true, rebuildAll: true, reasons: ['force-bootstrap'] },
    })
  })

  const featureRoot = 'packages/docs-tooling/src/features/'
  const releaseTools = [
    'release.ts', 'adapters/github.ts', 'adapters/pilot.ts',
    'adapters/release.ts', 'adapters/review.ts', 'adapters/uat.ts',
  ].map(file => featureRoot + file)

  it.each(releaseTools)('syncs the CLI module %s without publishing Guides', file => {
    expect(planGuidesIncrementalPublish({ changedPaths: [file] })).toMatchObject({
      route: 'tooling-only', needsToolingSync: true, needsGuidesPublish: false,
      toolingPaths: [file], compilerKernelPaths: [],
      en: { affected: false, needsUpstreamMilvusRepo: false }, zh: { affected: false },
    })
  })

  it('keeps content scope when release tools and translations or ordinary edits land together', () => {
    const translations = Array.from({ length: 18 }, (_, n) =>
      'localized-docs/zh-CN/guides/pages/topic-' + n + '/.baseline.json')
    for (const paths of [translations, ['cloud-docs/guides/pages/topic/source.md']]) {
      const content = planGuidesIncrementalPublish({ changedPaths: paths })
      const mixed = planGuidesIncrementalPublish({ changedPaths: [...paths, ...releaseTools] })
      expect(mixed).toMatchObject({
        route: 'mixed', needsToolingSync: true, needsGuidesPublish: true,
        compilerKernelPaths: [], en: content.en, zh: content.zh,
      })
    }
  })

  it('retains the compiler, bootstrap and ownership safeguards with a release CLI edit', () => {
    for (const file of [
      'parser.ts', 'project.ts', 'schema.ts', 'adapters/catalog.ts', 'impact.ts',
      'report.ts', 'new.ts', 'adapters/github.tsx', 'adapters/uat.ts/other.ts',
    ]) {
      const input = featureRoot + file
      expect(planGuidesIncrementalPublish({ changedPaths: [...releaseTools, input] })).toMatchObject({
        compilerKernelPaths: [input], en: { rebuildAll: true, needsUpstreamMilvusRepo: true },
        zh: { rebuildAll: true },
      })
    }
    for (const forceBootstrap of [false, true]) {
      const paths = forceBootstrap ? [] : ['releases/features/removed.yaml']
      const plan = planGuidesIncrementalPublish({
        changedPaths: [...releaseTools, ...paths, 'content/en/forbidden.md'], forceBootstrap,
      })
      expect(plan).toMatchObject({
        en: { rebuildAll: true }, zh: { rebuildAll: true },
        forbiddenDevOwned: ['content/en/forbidden.md'],
      })
    }
  })

  it('keeps test-only files inside compiler kernel trees strictly tooling-only', () => {
    const plan = planGuidesIncrementalPublish({
      changedPaths: [
        'packages/docs-tooling/src/shared-docs/core/compile.test.ts',
        'packages/docs-tooling/src/shared-docs/testing/helpers.ts',
        'packages/docs-tooling/src/cloud-docs/core/compile.spec.ts',
        'packages/docs-tooling/src/cloud-docs/testing/fixtures/sample.md',
        'packages/docs-tooling/src/localized-docs/testing/check.test.ts',
        'packages/docs-tooling/src/mdx/validate.test.cjs',
        'packages/docs-tooling/src/mdx/cli.test.ts',
        'packages/docs-tooling/src/toc/testing/incremental-plan.test.ts',
        'packages/docs-tooling/src/manuals/registry.test.ts',
        'packages/docs-tooling/src/markdown/accidentalMathSpans.test.js',
        'packages/publication-adapters/src/zh-CN/normalizer.test.ts',
        'packages/docs-ui/src/shared/utils/docHeadingTags.test.ts',
      ],
    })
    expect(plan.route).toBe('tooling-only')
    expect(plan.needsToolingSync).toBe(true)
    expect(plan.needsGuidesPublish).toBe(false)
    expect(plan.en.affected).toBe(false)
    expect(plan.zh.affected).toBe(false)
    expect(plan.compilerKernelPaths).toEqual([])
  })

  it('routes every known tooling-only blind spot strictly to tooling-only (NEVER guides-only)', () => {
    const blindSpots = [
      'shared-docs/node/pages/search/page.yaml',
      'shared-docs/rust/source.yaml',
      'shared-docs/cpp/pages/overview/lock.yaml',
      'shared-docs/go/links.yaml',
      'shared-docs/python/pages/connect/page.yaml',
      'config/translation/ja-JP-sidebar-labels.json',
      'content/en/guides/tutorials/home.md',
      'content/en/reference/api/python/python/python.md',
      'content/en/reference/cli/cli/Overview.md',
      'config/reference-retirements.json',
      'deploy/en/nginx.conf',
      'deploy/zh-CN/nginx.conf',
      'deploy/contracts/path-filters.json',
      'apps/docs/docusaurus.config.ts',
      'packages/site-config/src/sites/en.ts',
      'packages/docs-ui/src/shared/components/Hero/index.tsx',
      'packages/docs-tooling/src/reference/rest/meta/openapi/01-cluster.json',
      '.github/workflows/site-validation.yml',
      'scripts/docs-workflow/pure-git-guides-publish.js',
      'package.json',
      'pnpm-lock.yaml',
    ]

    for (const file of blindSpots) {
      const plan = planGuidesIncrementalPublish({ changedPaths: [file] })
      expect(plan.route, file).toBe('tooling-only')
      expect(plan.needsToolingSync, file).toBe(true)
      expect(plan.needsGuidesPublish, file).toBe(false)
      expect(plan.en.affected, file).toBe(false)
      expect(plan.zh.affected, file).toBe(false)
      expect(plan.forbiddenDevOwned, file).toEqual([])
    }
  })

  it('flags devOwnedPaths outside masterAuthoritativePaths in forbiddenDevOwned fail-closed', () => {
    const plan = planGuidesIncrementalPublish({
      changedPaths: [
        'content/en/guides/tutorials/get-started/quickstart.md',
        'content/en/guides/tutorials/home.md',
        'generated/en/sidebars/guides.sidebar.js',
        'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/foo.md',
        '.translation-cache/ja-JP.json',
        'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json',
        'sidebar-overrides/en/guides.json',
      ],
    })
    expect(plan.forbiddenDevOwned).toEqual([
      '.translation-cache/ja-JP.json',
      'content/en/guides/tutorials/get-started/quickstart.md',
      'generated/en/sidebars/guides.sidebar.js',
      'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/foo.md',
      'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json',
      'sidebar-overrides/en/guides.json',
    ])
    // home.md is masterAuthoritativePaths so it must NOT be flagged forbidden
    expect(plan.toolingPaths).toEqual(['content/en/guides/tutorials/home.md'])
  })

  it('supports caller-supplied masterAuthoritativePaths and devOwnedPaths overrides', () => {
    const plan = planGuidesIncrementalPublish({
      changedPaths: ['custom-dev/page.md', 'custom-dev/allowed.md'],
      devOwnedPaths: ['custom-dev'],
      masterAuthoritativePaths: ['custom-dev/allowed.md'],
    })
    expect(plan.forbiddenDevOwned).toEqual(['custom-dev/page.md'])
    expect(plan.toolingPaths).toEqual(['custom-dev/allowed.md'])
  })

  it('hardens path normalization against leading slashes, dot segments, traversal, and control characters', () => {
    const normalizedBypass = planGuidesIncrementalPublish({
      changedPaths: [
        '/content/en/guides/tutorials/foo.md',
        './content/./en/guides/tutorials/bar.md',
        '.',
        './',
      ],
    })
    expect(normalizedBypass.forbiddenDevOwned).toEqual([
      'content/en/guides/tutorials/bar.md',
      'content/en/guides/tutorials/foo.md',
    ])
    expect(normalizedBypass.changedPaths).toEqual([
      'content/en/guides/tutorials/bar.md',
      'content/en/guides/tutorials/foo.md',
    ])

    for (const unsafe of [
      'deploy/../content/en/foo.md',
      'shared-docs/guides/pages/../source.yaml',
      '../escape.md',
      'cloud-docs/guides/pages/foo\u0000/source.md',
      'cloud-docs/guides/pages/foo\n/source.md',
    ]) {
      expect(() => planGuidesIncrementalPublish({ changedPaths: [unsafe] }), unsafe).toThrow(/Unsafe repository path/u)
    }
  })

  it('classifies mixed guides + tooling changes as mixed and normalizes paths deterministically', () => {
    const plan = planGuidesIncrementalPublish({
      changedPaths: [
        './deploy/en/nginx.conf',
        'cloud-docs\\guides\\pages\\cloud-guide\\source.md',
        'cloud-docs/guides/pages/cloud-guide/source.md',
        'localized-docs/zh-CN/guides/pages/quick-start/source.md',
        '',
      ],
    })
    expect(plan.route).toBe('mixed')
    expect(plan.needsToolingSync).toBe(true)
    expect(plan.needsGuidesPublish).toBe(true)
    expect(plan.en.affected).toBe(true)
    expect(plan.en.cloudPages).toEqual(['cloud-guide'])
    expect(plan.en.needsUpstreamMilvusRepo).toBe(false)
    expect(plan.zh.affected).toBe(true)
    expect(plan.zh.localizedPages).toEqual(['quick-start'])
    expect(plan.toolingPaths).toEqual(['deploy/en/nginx.conf'])
    expect(plan.changedPaths).toEqual([
      'cloud-docs/guides/pages/cloud-guide/source.md',
      'deploy/en/nginx.conf',
      'localized-docs/zh-CN/guides/pages/quick-start/source.md',
    ])
  })
})
