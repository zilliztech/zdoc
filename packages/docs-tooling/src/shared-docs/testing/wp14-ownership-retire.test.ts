// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import yaml from 'js-yaml'
import { runBuild } from '../commands/build'
import { classifyPromotion, selectPromotionPages } from '../core/promotion'
import { git, write } from './build/demo'

vi.setConfig({ testTimeout: 180_000, hookTimeout: 180_000 })

const require = createRequire(import.meta.url)
const repoRoot = resolve(fileURLToPath(new URL('../../../../..', import.meta.url)))
const replay = require(join(repoRoot, 'scripts/docs-workflow/replay-shared-pages.js'))
const sharedFetch = require(join(repoRoot, 'packages/docs-tooling/src/lark/sharedPageFetch.js'))
const sharedRouting = require(join(repoRoot, 'packages/docs-tooling/src/lark/sharedPageRouting.js'))
const sharedPublication = require(join(repoRoot, 'packages/docs-tooling/src/lark/sharedPagePublication.js'))
const { validateGuidesBasePreflight } = require(join(repoRoot, 'packages/docs-tooling/src/lark/guidesBasePreflight.js'))
const Writer = require(join(repoRoot, 'packages/docs-tooling/src/lark/larkDocWriter.js'))
const Scraper = require(join(repoRoot, 'packages/docs-tooling/src/lark/larkDocScraper.js'))
const { cleanupRemovedIncrementalRecords } = require(join(repoRoot, 'packages/docs-tooling/src/lark/incrementalReconciliation.js'))
const { sharedPublicationNote } = require(join(repoRoot, 'scripts/collect-build-card-notes.js'))
const reconciliationDiscovery = require(join(repoRoot, 'scripts/translation/reconciliation-discovery.js'))

const tempRoots: string[] = []
afterEach(() => {
  for (const root of tempRoots.splice(0)) rmSync(root, { recursive: true, force: true })
})

function trackTemp(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  tempRoots.push(dir)
  return dir
}

function makeFixtureCleanup() {
  const cleanups: (() => void)[] = []
  return {
    after(fn: () => void) {
      cleanups.push(fn)
    },
    dispose() {
      for (const fn of cleanups.splice(0)) fn()
    },
  }
}

async function commitRepoFile(repo: string, relativePath: string, bytes: string | Buffer | null, message = 'WP14 test change') {
  const full = join(repo, relativePath)
  if (bytes === null) rmSync(full, { recursive: true, force: true })
  else await write(repo, relativePath, bytes)
  await git(repo, 'add', '-A')
  await git(repo, '-c', 'user.name=WP14 Test', '-c', 'user.email=wp14@example.test', 'commit', '--quiet', '-m', message)
  return git(repo, 'rev-parse', 'HEAD')
}

async function createIsolatedReplay(fixtureOptions: Record<string, unknown> = {}) {
  const cleaner = makeFixtureCleanup()
  const options = await replay.replayFixture(cleaner, fixtureOptions)
  tempRoots.push(options.root)
  return options
}

async function activateReplay(options: any) {
  await replay.regenerate(options)
  await replay.assemble(options)
  return replay.publish(options)
}

describe('WP14 ownership, cutover, and retirement', () => {
  it('[9-5][OWNERSHIP_DUPLICATE_PATH] fails generation when a Feishu page and a Git shared page claim the same output path or public URL while preserving zh-CN isolation', async () => {
    const options = await createIsolatedReplay({ pages: ['sample'] })
    const collidingFeishuRecord = {
      record_id: 'rec-feishu-collision',
      base_table_id: 'table',
      base_table_name: 'Manage Data',
      base_record_index: 9,
      fields: {
        Docs: { text: 'Sample Feishu Duplicate', link: 'https://example.feishu.cn/wiki/feishu-dup-token' },
        Slug: 'sample',
        Labels: 'Sample Feishu Duplicate',
        Targets: ['Zilliz.SaaS', 'Zilliz.PaaS'],
        Progress: 'Published',
        'Placement Type': 'Canonical',
        'Release Channel': 'CURRENT',
      },
    }
    const collidedRecords = [...options.records, collidingFeishuRecord]

    // 1. Guides Base preflight rejects duplicate Feishu + Git path/URL ownership on site "en".
    const routingContext = sharedRouting.createRoutingContext({
      records: collidedRecords,
      availablePages: ['guides/sample'],
    })
    expect(() => validateGuidesBasePreflight({
      site: 'en',
      tables: [
        { table_id: 'table', name: 'Manage Data' },
        { table_id: 'reader-table', name: 'Read More' },
      ],
      records: collidedRecords,
      routingContext,
    })).toThrow(/OWNERSHIP_DUPLICATE_PATH/)

    // 2. Shared source preparation fails closed with OWNERSHIP_DUPLICATE_PATH (same path).
    expect(() => sharedFetch.prepareSharedSources({
      records: collidedRecords,
      repositoryRoot: options.repositoryRoot,
      baselineRoot: options.baselineRoot,
      masterCommit: options.masterCommit,
      devCommit: options.devCommit,
    })).toThrow(/OWNERSHIP_DUPLICATE_PATH/)

    // 3. Even across different tables, colliding public URL slug (/sample) on the same target fails with OWNERSHIP_DUPLICATE_PATH.
    const crossTableCollision = {
      ...collidingFeishuRecord,
      record_id: 'rec-feishu-cross-table',
      base_table_id: 'reader-table',
      base_table_name: 'Read More',
      fields: { ...collidingFeishuRecord.fields, Targets: ['Zilliz.SaaS'] },
    }
    expect(() => sharedFetch.prepareSharedSources({
      records: [...options.records, crossTableCollision],
      repositoryRoot: options.repositoryRoot,
      baselineRoot: options.baselineRoot,
      masterCommit: options.masterCommit,
      devCommit: options.devCommit,
    })).toThrow(/OWNERSHIP_DUPLICATE_PATH/)

    // 4. Writer-level collision guard also refuses Feishu write onto a sharedBundle-claimed output path.
    await replay.regenerate(options)
    const handoff = require(join(repoRoot, 'packages/docs-tooling/src/lark/sharedPageBundle.js')).loadBundle(options.out)
    const writer = new Writer('root', 'base:*', 'default', options.sourceDir, null, 'zilliz.saas', true, false)
    writer.sharedBundle = handoff
    writer.activeSharedState = { schema_version: 1, pages: [] }
    try {
      expect(() => writer.__assert_feishu_write_not_shared({
        path: 'content/en/guides/tutorials/manage-data',
        slug: 'sample',
        token: 'unrelated-feishu-token',
      })).toThrow(/OWNERSHIP_DUPLICATE_PATH/)
    } finally {
      writer.destroy()
    }

    // 5. Non-overlapping target (only BYOC for Feishu, only SaaS for Git) is isolated; zh-CN preflight is unaffected.
    const zhPreflight = validateGuidesBasePreflight({
      site: 'zh-CN',
      tables: [{ table_id: 'table', name: '开发指南' }],
      records: [
        {
          record_id: 'rec-zh-feishu',
          base_table_id: 'table',
          base_table_name: '开发指南',
          fields: {
            Docs: { text: '示例', link: 'https://zilliverse.feishu.cn/wiki/zh-ordinary-doc' },
            Slug: 'sample',
            Labels: '示例',
            Targets: ['Zilliz.SaaS'],
            Progress: 'Published',
            'Placement Type': 'Canonical',
          },
        },
      ],
    })
    expect(zhPreflight.tables).toBe(1)
  })

  it('[9-4][OWNERSHIP_WRITE_DENIED] blocks Feishu full fetch, stale cache, deletion list, and restore from modifying or deleting activated Git pages and translations while ordinary Feishu pages update normally', async () => {
    const options = await createIsolatedReplay({ pages: ['sample'] })
    await activateReplay(options)

    const activeState = sharedRouting.readActiveState(options.baselineRoot)
    expect(activeState.pages.map((p: any) => p.page)).toEqual(['sample'])

    const activeSampleMd = 'content/en/guides/tutorials/manage-data/sample.md'
    const activeSampleByoc = 'content/en/byoc/tutorials/manage-data/sample.mdx'
    const activeSampleJa = 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/manage-data/sample.md'
    const activeSampleByocJa = 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials/manage-data/sample.mdx'
    const ordinaryReaderMd = 'content/en/guides/tutorials/read-more/reader.md'
    const ordinaryReaderJa = 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/read-more/reader.md'

    await write(options.baselineRoot, activeSampleJa, '---\nslug: /sample\ntitle: サンプル\n---\nJA active sample.\n')
    await write(options.baselineRoot, activeSampleByocJa, '---\nslug: /sample\ntitle: サンプル BYOC\n---\nJA active BYOC sample.\n')
    await write(options.baselineRoot, ordinaryReaderJa, '---\nslug: /reader\ntitle: リーダー\n---\nJA ordinary reader.\n')
    const beforeSample = readFileSync(join(options.baselineRoot, activeSampleMd), 'utf8')
    const beforeSampleJa = readFileSync(join(options.baselineRoot, activeSampleJa), 'utf8')

    // 1. Feishu full-fetch writer attempting to overwrite activated Git page fails closed with OWNERSHIP_WRITE_DENIED.
    const rogueSourceDir = trackTemp('wp14-rogue-sources-')
    writeFileSync(join(rogueSourceDir, 'old.json'), JSON.stringify({
      node_token: 'old',
      obj_token: 'old',
      obj_type: 'docx',
      title: 'Stale Feishu Sample',
      slug: 'sample',
      blocks: {
        items: [
          { block_id: 'p1', block_type: 1, children: ['b1'], page: { elements: [] } },
          { block_id: 'b1', block_type: 2, text: { elements: [{ text_run: { content: 'Feishu hijack body', text_element_style: {} } }] } },
        ],
      },
    }))
    writeFileSync(join(rogueSourceDir, 'reader.json'), JSON.stringify({
      node_token: 'reader',
      obj_token: 'reader',
      obj_type: 'docx',
      title: 'Updated Ordinary Reader',
      slug: 'reader',
      blocks: {
        items: [
          { block_id: 'rp1', block_type: 1, children: ['rb1'], page: { elements: [] } },
          { block_id: 'rb1', block_type: 2, text: { elements: [{ text_run: { content: 'Fresh ordinary Feishu update.', text_element_style: {} } }] } },
        ],
      },
    }))

    const writer = new Writer('root', 'base:*', 'default', rogueSourceDir, null, 'zilliz.saas', true, false)
    writer.activeSharedState = activeState
    writer.activeSharedOutputPaths = [activeSampleMd, activeSampleByoc]
    try {
      await expect(writer.write_doc({
        path: join(options.baselineRoot, 'content/en/guides/tutorials/manage-data'),
        page_title: 'Stale Feishu Sample',
        page_slug: 'sample',
        page_token: 'old',
        sidebar_position: 1,
        sidebar_label: 'Sample',
      })).rejects.toMatchObject({ code: 'OWNERSHIP_WRITE_DENIED' })

      // Even with a fabricated token trying to overwrite the on-disk file bearing `token: shared-sample`:
      expect(() => writer.__assert_feishu_write_not_shared({
        path: join(options.baselineRoot, 'content/en/guides/tutorials/manage-data'),
        slug: 'sample',
        token: 'fabricated-token',
      })).toThrow(/OWNERSHIP_WRITE_DENIED/)

      // Stale-token removal / restore path refuses deleting active Git output.
      writer.docSourceDir = rogueSourceDir
      writer.outputRoot = join(options.baselineRoot, 'content/en/guides/tutorials')
      expect(() => writer.__remove_stale_token_files('shared-sample', null)).toThrow(/OWNERSHIP_WRITE_DENIED/)

      // Unmigrated Feishu page updates normally through the exact same writer!
      await writer.write_doc({
        path: join(options.baselineRoot, 'content/en/guides/tutorials/read-more'),
        page_title: 'Updated Ordinary Reader',
        page_slug: 'reader',
        page_token: 'reader',
        sidebar_position: 1,
        sidebar_label: 'Reader',
      })
      expect(readFileSync(join(options.baselineRoot, ordinaryReaderMd), 'utf8')).toContain('Fresh ordinary Feishu update.')
    } finally {
      writer.destroy()
    }

    // 2. Stale Feishu cache / explicit scraper token fetch for active page fails closed with OWNERSHIP_WRITE_DENIED.
    const scraper = new Scraper('root', 'base:*', 'wiki', rogueSourceDir)
    scraper.activeSharedState = activeState
    await expect(scraper.fetch_source_tokens(['old'])).rejects.toMatchObject({ code: 'OWNERSHIP_WRITE_DENIED' })

    // 3. Feishu deletion list cleanup refuses deleting activated page outputs AND its ja-JP translations!
    const cleanupCases = [
      { record_id: 'rec0', doc_token: 'old', slug: 'sample', output_paths: [activeSampleMd] },
      { record_id: 'stale-alias-rec', doc_token: 'old', slug: 'other', output_paths: [] },
      { record_id: 'stale-path-rec', doc_token: 'unrelated', slug: 'other', output_paths: [activeSampleMd] },
      { record_id: 'stale-ja-rec', doc_token: 'unrelated', slug: 'other', output_paths: [activeSampleJa] },
    ]
    for (const removedRecord of cleanupCases) {
      expect(() => cleanupRemovedIncrementalRecords({
        cwd: options.baselineRoot,
        docSourceDir: join(options.baselineRoot, 'packages/docs-tooling/src/lark/meta/sources'),
        targetOutputDir: join(options.baselineRoot, removedRecord.output_paths[0]?.startsWith('i18n/') ? 'i18n' : 'content/en/guides'),
        plan: { removed_records: [removedRecord] },
        activeSharedState: activeState,
        activeOutputPaths: [activeSampleMd, activeSampleByoc],
      })).toThrow(/OWNERSHIP_WRITE_DENIED/)
    }

    // Active English output and ja-JP translation bytes remain untouched!
    expect(readFileSync(join(options.baselineRoot, activeSampleMd), 'utf8')).toBe(beforeSample)
    expect(readFileSync(join(options.baselineRoot, activeSampleJa), 'utf8')).toBe(beforeSampleJa)

    // Path normalization bypasses (./, //, .., trailing slash, staged tmp/ path) are blocked with OWNERSHIP_WRITE_DENIED.
    for (const bypassPath of [
      './content/en//guides/tutorials/manage-data/sample.md',
      'content/en/guides/tutorials/other/../manage-data/sample.md',
      './i18n/ja-JP//docusaurus-plugin-content-docs/current/tutorials/manage-data/sample.md',
      'tmp/docs-tooling/en/guides/content/en/guides/tutorials/manage-data/sample.md',
    ]) {
      expect(() => sharedRouting.assertFeishuWriteAllowed({
        active: activeState,
        outputPath: sharedRouting.canonicalSharedOutputPath(bypassPath, options.baselineRoot),
        knownOutputPaths: [activeSampleMd, activeSampleByoc],
      })).toThrow(/OWNERSHIP_WRITE_DENIED/)
    }
    expect(() => sharedRouting.assertFeishuWriteAllowed({
      active: activeState,
      slug: '/sample/',
      target: 'zilliz.saas',
      knownOutputPaths: [activeSampleMd],
    })).toThrow(/OWNERSHIP_WRITE_DENIED/)

    // Legacy incremental cleanup fallback (`determineFilePath` when output_paths is empty) ALSO enforces
    // OWNERSHIP_WRITE_DENIED before deleting any file on disk!
    mkdirSync(join(options.baselineRoot, 'packages/docs-tooling/src/lark/meta/sources'), { recursive: true })
    expect(() => cleanupRemovedIncrementalRecords({
      cwd: options.baselineRoot,
      docSourceDir: join(options.baselineRoot, 'packages/docs-tooling/src/lark/meta/sources'),
      targetOutputDir: join(options.baselineRoot, 'content/en/guides'),
      plan: {
        removed_records: [{
          record_id: 'legacy-unknown-rec',
          slug: 'unrelated-slug',
          doc_token: 'legacy-unlisted-tok',
          output_paths: [],
        }],
      },
      determineFilePath: () => 'tutorials/manage-data/sample.md',
    })).toThrow(/OWNERSHIP_WRITE_DENIED/)
    expect(existsSync(join(options.baselineRoot, activeSampleMd))).toBe(true)

    // Site & manual isolation: removing a zh-CN Guides page or non-Guides SDK page whose slug collides with
    // active English shared page `sample` succeeds cleanly without triggering English OWNERSHIP_WRITE_DENIED!
    const zhSampleRel = 'content/zh-CN/guides/tutorials/manage-data/sample.md'
    const zhSampleAbs = join(options.baselineRoot, zhSampleRel)
    mkdirSync(dirname(zhSampleAbs), { recursive: true })
    writeFileSync(zhSampleAbs, '---\nslug: /sample\ntitle: ZH Sample\ntoken: zh-tok\n---\nZH content\n')
    const zhCleaned = cleanupRemovedIncrementalRecords({
      cwd: options.baselineRoot,
      docSourceDir: join(options.baselineRoot, 'packages/docs-tooling/src/lark/meta/sources'),
      targetOutputDir: join(options.baselineRoot, 'content/zh-CN/guides'),
      plan: { removed_records: [{ record_id: 'rec-zh-sample', slug: 'sample', doc_token: 'zh-tok', output_paths: [zhSampleRel] }] },
    })
    expect(zhCleaned.removedOutputs).toEqual([zhSampleRel])
    expect(existsSync(zhSampleAbs)).toBe(false)
    expect(existsSync(join(options.baselineRoot, activeSampleMd))).toBe(true)

    const sdkSampleRel = 'content/en/sdks/python/sample.md'
    const sdkSampleAbs = join(options.baselineRoot, sdkSampleRel)
    mkdirSync(dirname(sdkSampleAbs), { recursive: true })
    writeFileSync(sdkSampleAbs, '---\nslug: /sample\ntitle: SDK Sample\ntoken: sdk-tok\n---\nSDK content\n')
    const sdkCleaned = cleanupRemovedIncrementalRecords({
      cwd: options.baselineRoot,
      docSourceDir: join(options.baselineRoot, 'packages/docs-tooling/src/lark/meta/sources'),
      targetOutputDir: join(options.baselineRoot, 'content/en/sdks/python'),
      plan: { removed_records: [{ record_id: 'rec-sdk-sample', slug: 'sample', doc_token: 'sdk-tok', output_paths: [sdkSampleRel] }] },
    })
    expect(sdkCleaned.removedOutputs).toEqual([sdkSampleRel])
    expect(existsSync(sdkSampleAbs)).toBe(false)

    // Unmigrated Feishu page cleanup succeeds normally.
    const cleaned = cleanupRemovedIncrementalRecords({
      cwd: options.baselineRoot,
      docSourceDir: join(options.baselineRoot, 'packages/docs-tooling/src/lark/meta/sources'),
      targetOutputDir: join(options.baselineRoot, 'content/en/guides'),
      plan: { removed_records: [{ record_id: 'reader-record', doc_token: 'reader', slug: 'reader', output_paths: [ordinaryReaderMd] }] },
      activeSharedState: activeState,
      activeOutputPaths: [activeSampleMd, activeSampleByoc],
    })
    expect(cleaned.removedOutputs).toEqual([ordinaryReaderMd])
    expect(existsSync(join(options.baselineRoot, ordinaryReaderMd))).toBe(false)
    expect(existsSync(join(options.baselineRoot, activeSampleMd))).toBe(true)
  })

  it('[9-7] keeps activation independent from promotion and allows activating an unreleased NEXT page UAT-only', async () => {
    const options = await createIsolatedReplay({ pages: ['sample'], old: false })
    // Unreleased new page: Release Channel = NEXT, no prior Feishu page.
    options.records = options.records.filter((row: any) => row.record_id !== 'ref-only')
    options.records[0].fields['Release Channel'] = 'NEXT'
    await replay.prepare(options)
    await activateReplay(options)

    // 1. Activated once on UAT-only channel without needing any promotion.
    const activeAfterFirst = sharedRouting.readActiveState(options.baselineRoot)
    expect(activeAfterFirst.pages).toHaveLength(1)
    expect(activeAfterFirst.pages[0]).toMatchObject({
      page: 'sample',
      record: 'rec0',
      feishu_token: null,
      activated_in: '123',
    })
    for (const [manual, physical] of [['guides', 'guides'], ['guides-byoc', 'byoc']]) {
      const mdx = readFileSync(join(options.baselineRoot, `content/en/${physical}/tutorials/manage-data/sample.mdx`), 'utf8')
      const front = yaml.load(mdx.split('---')[1]) as Record<string, any>
      expect(front.channel).toBe('next')
      expect(front.sidebar_custom_props?.channel).toBe('next')
      const sidebar = options.last.sidebars[manual].find((row: any) => row.key === 'category:tutorials/manage-data')
      expect(sidebar.items[0].customProps?.channel).toBe('next')
    }

    // 2. Right after activation (current === next), promotion reports unnecessary (independent of activation).
    const initialPromo = classifyPromotion({
      page: 'sample',
      lock: { schema_version: 1, current: options.upstreamCommit, next: options.upstreamCommit },
      acceptedNext: options.upstreamCommit,
      targets: [{ manual: 'guides', path: 'tutorials/manage-data/sample', sha256: 'a'.repeat(64) }],
      inputs: { active: 'a'.repeat(64), receipt: 'b'.repeat(64), overlay: 'c'.repeat(64), snapshot: 'd'.repeat(64) },
    })
    expect(initialPromo.status).toBe('unnecessary')
    const nothingToDo = selectPromotionPages({ pages: [initialPromo] }, 'all-eligible')
    expect(nothingToDo.pages).toEqual([])
    expect(nothingToDo.notices[0]?.code).toBe('PROMOTE_NOTHING_TO_DO')

    // 3. Advancing lock.next enables promotion on each release without re-activating the page.
    await write(options.repo, 'site/en/sample.md', readFileSync(join(options.repo, 'site/en/sample.md'), 'utf8') + '\nRelease 2 note.\n')
    await git(options.repo, 'add', '.')
    await git(options.repo, '-c', 'user.name=WP14 Test', '-c', 'user.email=wp14@example.test', 'commit', '--quiet', '-m', 'Release 2')
    const nextCommit = await git(options.repo, 'rev-parse', 'HEAD')
    options.masterCommit = await commitRepoFile(
      options.repositoryRoot,
      'shared-docs/guides/pages/sample/lock.yaml',
      JSON.stringify({ schema_version: 1, current: options.upstreamCommit, next: nextCommit }),
      'Advance next lock',
    )
    options.runId = '456'
    await replay.prepare(options)
    await activateReplay(options)
    const activeAfterSecond = sharedRouting.readActiveState(options.baselineRoot)
    // Activation happened once: activated_in stays '123', never overwritten by run '456'.
    expect(activeAfterSecond.pages[0].activated_in).toBe('123')

    const eligiblePromo = classifyPromotion({
      page: 'sample',
      lock: { schema_version: 1, current: options.upstreamCommit, next: nextCommit },
      acceptedNext: nextCommit,
      targets: [{ manual: 'guides', path: 'tutorials/manage-data/sample', sha256: 'a'.repeat(64) }],
      inputs: { active: 'a'.repeat(64), receipt: 'b'.repeat(64), overlay: 'c'.repeat(64), snapshot: 'd'.repeat(64) },
    })
    expect(eligiblePromo.status).toBe('eligible')
    expect(selectPromotionPages({ pages: [eligiblePromo] }, 'all-eligible').pages.map(p => p.page)).toEqual(['sample'])
  })

  it('[9-8] preserves Git edit authority after activation even if site deployment fails or rolls back', async () => {
    const options = await createIsolatedReplay({ pages: ['sample'] })
    const activationCommit = await activateReplay(options)
    const devAfterActivation = await git(options.bareRemote, 'rev-parse', 'refs/heads/dev')
    expect(devAfterActivation).toBe(activationCommit.resultSha)

    // Activation has already committed to dev BEFORE site deployment runs.
    // Even if a downstream site build/deploy step fails or rolls back the served bundle,
    // dev authority (active.json, Git outputs, and receipt) remains Git-owned and is NEVER returned to Feishu.
    const sampleBytesAtActivation = readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')
    const receiptAtActivation = readFileSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'sample.json'), 'utf8')

    // 1. Authoritative active.json & publishedEvidence on dev still bind `sample` to Git.
    const active = sharedRouting.readActiveState(options.baselineRoot)
    expect(active.pages.find((entry: any) => entry.page === 'sample')?.activated_in).toBe('123')
    const snapshotAfterActivation = JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8'))
    const evidenceBeforeRetry = sharedPublication.publishedEvidence(options.baselineRoot, snapshotAfterActivation, { verifyFiles: true })
    expect(evidenceBeforeRetry.active.pages.map((p: any) => p.page)).toEqual(['sample'])

    // 2. Attempting to revert Docs back to Feishu fails closed with OWNERSHIP_REVERTED and never modifies dev.
    const revertedRecords = structuredClone(options.records)
    revertedRecords[0].fields.Docs.link = 'https://example.feishu.cn/wiki/old'
    expect(() => sharedFetch.prepareSharedSources({
      records: revertedRecords,
      repositoryRoot: options.repositoryRoot,
      baselineRoot: options.baselineRoot,
      masterCommit: options.masterCommit,
      devCommit: options.devCommit,
    })).toThrow(/OWNERSHIP_REVERTED/)
    expect(await git(options.bareRemote, 'rev-parse', 'refs/heads/dev')).toBe(devAfterActivation)

    // 3. Attempting a Feishu write back onto `sample` fails closed with OWNERSHIP_WRITE_DENIED.
    expect(() => sharedRouting.assertFeishuWriteAllowed({
      active,
      token: 'old',
      recordId: 'rec0',
      slug: 'sample',
      outputPath: 'content/en/guides/tutorials/manage-data/sample.md',
      knownOutputPaths: ['content/en/guides/tutorials/manage-data/sample.md'],
    })).toThrow(/OWNERSHIP_WRITE_DENIED/)

    // 4. Retrying Fetch & publication continues generating from Git with original activation provenance intact.
    options.runId = '789'
    await replay.prepare(options)
    await replay.regenerate(options)
    expect(options.bundle.outcomes[0].status).toMatch(/^(?:success|reused)$/)
    expect(options.bundle.effective_active.pages[0].activated_in).toBe('123')
    await replay.assemble(options)
    await replay.publish(options)
    expect(readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')).toBe(sampleBytesAtActivation)
    const receiptAfterRetry = JSON.parse(readFileSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'sample.json'), 'utf8'))
    expect(receiptAfterRetry.outputs).toEqual(JSON.parse(receiptAtActivation).outputs)
    expect(receiptAfterRetry.inputs.fetch.active?.activated_in).toBe('123')
    expect(sharedRouting.readActiveState(options.baselineRoot).pages[0].activated_in).toBe('123')
  })

  it('[10-1][10-2][10-4][RETIRE_DIR_LEFTOVER] retires an active page from RETIRE-IN-NEXT through record deletion, atomic removal of outputs/translations/receipt/active.json, and leftover directory diagnostics in Fetch and PR checks', async () => {
    const options = await createIsolatedReplay({ pages: ['sample', 'sibling'] })
    // Stage ja-JP translations on dev before activation/retirement.
    const sampleJaGuides = 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/manage-data/sample.md'
    const sampleJaByoc = 'i18n/ja-JP/docusaurus-plugin-content-docs-byoc/current/tutorials/manage-data/sample.mdx'
    const siblingJaGuides = 'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/manage-data/sibling.md'
    await write(options.baselineRoot, sampleJaGuides, '---\nslug: /sample\ntitle: サンプル\n---\nJA sample.\n')
    await write(options.baselineRoot, sampleJaByoc, '---\nslug: /sample\ntitle: サンプル BYOC\n---\nJA BYOC sample.\n')
    await write(options.baselineRoot, siblingJaGuides, '---\nslug: /sibling\ntitle: シブリング\n---\nJA sibling.\n')
    await git(options.baselineRoot, 'add', '.')
    await git(options.baselineRoot, '-c', 'user.name=WP14 Test', '-c', 'user.email=wp14@example.test', 'commit', '--quiet', '-m', 'Seed ja-JP translations')
    options.devCommit = await git(options.baselineRoot, 'rev-parse', 'HEAD')
    await git(options.baselineRoot, 'push', '--quiet', 'replay', 'HEAD:refs/heads/dev')

    // Activate both pages on CURRENT.
    options.records[0].fields['Release Channel'] = 'CURRENT'
    options.records[1].fields['Release Channel'] = 'CURRENT'
    await replay.prepare(options)
    await activateReplay(options)

    // Safety guard (9-3 / deletion protection): deleting an unretired CURRENT active record MUST still throw OWNERSHIP_REVERTED.
    const unretiredDeleted = options.records.filter((row: any) => row.record_id !== 'rec0' && row.record_id !== 'ref-only')
    expect(() => sharedFetch.prepareSharedSources({
      records: unretiredDeleted,
      repositoryRoot: options.repositoryRoot,
      baselineRoot: options.baselineRoot,
      masterCommit: options.masterCommit,
      devCommit: options.devCommit,
    })).toThrow(/OWNERSHIP_REVERTED/)

    // Step 1 [10-1]: Set sample to RETIRE-IN-NEXT and publish.
    options.records[0].fields['Release Channel'] = 'RETIRE-IN-NEXT'
    await replay.prepare(options)
    await activateReplay(options)
    for (const [manual, physical, ext] of [['guides', 'guides', 'md'], ['guides-byoc', 'byoc', 'mdx']]) {
      const mdx = readFileSync(join(options.baselineRoot, `content/en/${physical}/tutorials/manage-data/sample.${ext}`), 'utf8')
      const front = yaml.load(mdx.split('---')[1]) as Record<string, any>
      expect(front.channel).toBe('retire-in-next')
      expect(front.sidebar_custom_props?.channel).toBe('retire-in-next')
      expect(mdx).not.toContain('<NextChannel')
      const tableSidebar = options.last.sidebars[manual].find((row: any) => row.key === 'category:tutorials/manage-data')
      const sampleItem = tableSidebar.items.find((item: any) => item.id === 'tutorials/manage-data/sample')
      expect(sampleItem.customProps?.channel).toBe('retire-in-next')
      const refItem = options.last.sidebars[manual]
        .flatMap((row: any) => row.items || [])
        .find((item: any) => item.key === 'ref:tutorials/read-more/sample-reference')
      expect(refItem.customProps?.channel).toBe('retire-in-next')
    }
    const retiredChannelReceipt = JSON.parse(readFileSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'sample.json'), 'utf8'))
    expect(retiredChannelReceipt.channel).toBe('retire-in-next')

    const devBeforeDelete = options.devCommit

    // Step 1b (Security guards):
    // - Empty Base scan fails closed with OWNERSHIP_REVERTED even when an active page is RETIRE-IN-NEXT.
    expect(() => sharedFetch.prepareSharedSources({
      records: [],
      repositoryRoot: options.repositoryRoot,
      baselineRoot: options.baselineRoot,
      masterCommit: options.masterCommit,
      devCommit: options.devCommit,
    })).toThrow(/OWNERSHIP_REVERTED/)

    // - Disagreement between snapshot (current) and receipt (retire-in-next) fails closed with OWNERSHIP_REVERTED.
    const disagreedRoot = trackTemp('wp14-disagree-')
    execFileSync('cp', ['-R', `${options.baselineRoot}/.`, disagreedRoot])
    const snapCopy = JSON.parse(readFileSync(join(disagreedRoot, replay.SNAPSHOT), 'utf8'))
    snapCopy.records.find((r: any) => r.record_id === 'rec0').release_channel = 'current'
    writeFileSync(join(disagreedRoot, replay.SNAPSHOT), JSON.stringify(snapCopy))
    expect(() => sharedFetch.prepareSharedSources({
      records: options.records.filter((row: any) => row.record_id !== 'rec0' && row.record_id !== 'ref-only'),
      repositoryRoot: options.repositoryRoot,
      baselineRoot: disagreedRoot,
      masterCommit: options.masterCommit,
      devCommit: options.devCommit,
    })).toThrow(/OWNERSHIP_REVERTED/)

    // Step 2 [10-2]: Delete sample's Base record (and its ref), while leaving shared-docs/guides/pages/sample/ directory on master!
    options.records = options.records.filter((row: any) => row.record_id !== 'rec0' && row.record_id !== 'ref-only')
    await replay.prepare(options)
    await replay.regenerate(options)

    // Verify bundle validation rejects tampered removed_receipt / removed_outputs and finalizePublication enforces verification-before-mutation!
    const { validateBundle, loadBundle } = require(join(repoRoot, 'packages/docs-tooling/src/lark/sharedPageBundle.js'))
    const validLoaded = loadBundle(options.out)
    const tamperedReceiptFiles = new Map(validLoaded.files)
    const tamperedReceiptBundle = structuredClone(validLoaded.bundle)
    tamperedReceiptBundle.outcomes.find((row: any) => row.record_id === 'rec0').removed_receipt = '../outside.json'
    tamperedReceiptFiles.set('bundle.json', Buffer.from(JSON.stringify(tamperedReceiptBundle)))
    expect(() => validateBundle(tamperedReceiptFiles)).toThrow(/invalid retired receipt path/)

    const tamperedOutputsFiles = new Map(validLoaded.files)
    const tamperedOutputsBundle = structuredClone(validLoaded.bundle)
    tamperedOutputsBundle.outcomes.find((row: any) => row.record_id === 'rec0').removed_outputs = []
    tamperedOutputsFiles.set('bundle.json', Buffer.from(JSON.stringify(tamperedOutputsBundle)))
    expect(() => validateBundle(tamperedOutputsFiles)).toThrow(/invalid retired outputs/)

    // Verification-before-mutation:
    // 1) If a sibling fails verification AFTER a retired outcome is checked, the baseline receipt stays UNTOUCHED!
    const scratchWsSiblingFail = trackTemp('wp14-verify-first-sibling-')
    execFileSync('cp', ['-R', `${options.baselineRoot}/.`, scratchWsSiblingFail])
    rmSync(join(scratchWsSiblingFail, 'content/en/guides/tutorials/manage-data/sample.md'), { force: true })
    rmSync(join(scratchWsSiblingFail, 'content/en/byoc/tutorials/manage-data/sample.mdx'), { force: true })
    expect(() => sharedPublication.finalizePublication({
      workspace: scratchWsSiblingFail,
      handoff: validLoaded,
      candidate: options.candidate,
    })).toThrow(/output digest mismatch/)
    expect(existsSync(join(scratchWsSiblingFail, sharedPublication.MANIFEST, 'sample.json'))).toBe(true)

    // 2) If retired output still exists while sibling outputs match, finalizePublication fails closed with
    //    /retired output still present/ and still leaves the baseline receipt UNTOUCHED!
    const scratchWsRetiredPresent = trackTemp('wp14-verify-first-retired-')
    execFileSync('cp', ['-R', `${options.baselineRoot}/.`, scratchWsRetiredPresent])
    for (const outcome of validLoaded.bundle.outcomes) {
      for (const out of outcome.outputs || []) {
        writeFileSync(join(scratchWsRetiredPresent, out.path), validLoaded.files.get(out.file))
      }
    }
    expect(() => sharedPublication.finalizePublication({
      workspace: scratchWsRetiredPresent,
      handoff: validLoaded,
      candidate: options.candidate,
    })).toThrow(/retired output still present/)
    expect(existsSync(join(scratchWsRetiredPresent, sharedPublication.MANIFEST, 'sample.json'))).toBe(true)

    // Verify Fetch emits retired outcome AND RETIRE_DIR_LEFTOVER notice without generating sample!
    const retiredOutcome = options.bundle.outcomes.find((row: any) => row.record_id === 'rec0')
    expect(retiredOutcome).toMatchObject({
      record_id: 'rec0',
      page: 'sample',
      status: 'retired',
      leftover_directory: 'shared-docs/guides/pages/sample',
    })
    expect(options.bundle.notices.some((n: any) => n.code === 'RETIRE_DIR_LEFTOVER' && n.page === 'sample')).toBe(true)

    await replay.assemble(options)
    const cardNote = sharedPublicationNote({
      directory: join(options.last.assembly, 'packages/docs-tooling/src/lark/meta/reports'),
    })
    expect(cardNote).toContain('RETIRE_DIR_LEFTOVER')
    expect(cardNote).toContain('sample')

    const retirePublish = await replay.publish(options)
    expect(retirePublish.commitShas).toHaveLength(1)

    // Verify single atomic commit removed sample's English pages, receipt, sidebar entries, and active.json entry while preserving sibling!
    expect(existsSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'))).toBe(false)
    expect(existsSync(join(options.baselineRoot, 'content/en/byoc/tutorials/manage-data/sample.mdx'))).toBe(false)
    expect(existsSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'sample.json'))).toBe(false)
    expect(existsSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sibling.md'))).toBe(true)
    expect(existsSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'sibling.json'))).toBe(true)

    const activeAfterRetire = sharedRouting.readActiveState(options.baselineRoot)
    expect(activeAfterRetire.pages.map((entry: any) => entry.page)).toEqual(['sibling'])
    const snapshotAfterRetire = JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8'))
    expect(snapshotAfterRetire.records.some((row: any) => row.record_id === 'rec0')).toBe(false)
    expect(snapshotAfterRetire.retired_shared_pages).toEqual(['sample'])

    // Verify publishedEvidence authenticates the retired baseline cleanly.
    sharedPublication.publishedEvidence(options.baselineRoot, snapshotAfterRetire)

    // Verify translation reconciliation discovers exact ja-JP deletions for the retired page in the same publication chain!
    const jaDiscovery = reconciliationDiscovery.discoverReconciliation({
      repository: options.baselineRoot,
      target: 'ja-JP',
      group: 'guides',
      sourceBaselineSha: devBeforeDelete,
      sourceCheckpointSha: retirePublish.resultSha,
      targetBaselineSha: devBeforeDelete,
    })
    const deletedCandidates = jaDiscovery.candidates.filter((c: any) => c.discovery === 'source_delta')
    expect(deletedCandidates.map((c: any) => c.sourcePath).sort()).toEqual([
      'content/en/byoc/tutorials/manage-data/sample.mdx',
      'content/en/guides/tutorials/manage-data/sample.md',
    ])
    const deletedTargets = deletedCandidates.map((c: any) => c.targetPath).sort()
    expect(deletedTargets).toEqual([sampleJaByoc, sampleJaGuides].sort())
    expect(deletedTargets).not.toContain(siblingJaGuides)

    // Step 3 [10-4][RETIRE_DIR_LEFTOVER]: PR check (shared-docs build) prompts deletion of leftover directory, does NOT generate sample, and validates live sibling!
    // Remove replayFixture's synthetic malformed `inactive` placeholder so PR build validates the real pages.
    options.masterCommit = await commitRepoFile(options.repositoryRoot, 'shared-docs/guides/pages/inactive', null, 'Remove fixture inactive stub')
    const prBuildOut = join(options.root, 'pr-validate-leftover')
    let prLog = ''
    const buildExit = await runBuild(
      {
        sharedDocs: join(options.repositoryRoot, 'shared-docs/guides'),
        repo: options.repo,
        dev: options.baselineRoot,
        out: prBuildOut,
      },
      text => { prLog += text },
      { repositoryRoot: options.repositoryRoot },
    )
    expect(buildExit).toBe(0)
    expect(prLog).toContain('RETIRE_DIR_LEFTOVER')
    expect(prLog).toContain('shared-docs/guides/pages/sample')
    expect(existsSync(join(prBuildOut, 'guides/tutorials/manage-data/sample.mdx'))).toBe(false)
    expect(existsSync(join(prBuildOut, 'guides-byoc/tutorials/manage-data/sample.mdx'))).toBe(false)
    expect(existsSync(join(prBuildOut, 'guides/tutorials/manage-data/sibling.mdx'))).toBe(true)

    // Step 4: Deleting the leftover directory on master clears RETIRE_DIR_LEFTOVER cleanly on next Fetch and PR build.
    options.masterCommit = await commitRepoFile(options.repositoryRoot, 'shared-docs/guides/pages/sample', null, 'Remove retired sample directory')
    await replay.prepare(options)
    await replay.regenerate(options)
    expect(options.bundle.notices.some((n: any) => n.code === 'RETIRE_DIR_LEFTOVER')).toBe(false)
  })

  it('[T07] covers the complete Design 05b cutover, mixed-source, comparison, and 4-case retirement matrix end-to-end', async () => {
    const options = await createIsolatedReplay({ pages: ['sample'] })
    // Add an ordinary Feishu page in the same `Manage Data` table so mixed-source behavior
    // is verified within the same table and `table` remains non-empty after `sample` retires.
    writeFileSync(
      join(options.sourceDir, 'keepfeishu.json'),
      JSON.stringify({
        node_token: 'keepfeishu',
        obj_token: 'keepfeishu',
        obj_type: 'docx',
        title: 'Keep Feishu',
        slug: 'keep-feishu',
        blocks: {
          items: [
            { block_id: 'keep-page', block_type: 1, page: { elements: [] }, children: ['keep-body'] },
            { block_id: 'keep-body', block_type: 2, text: { elements: [{ text_run: { content: 'Ordinary Feishu sibling in Manage Data.', text_element_style: {} } }] } },
          ],
        },
      }),
    )
    options.records.push({
      record_id: 'rec-keep-feishu',
      base_table_id: 'table',
      base_table_name: 'Manage Data',
      base_record_index: 5,
      fields: {
        Docs: { text: 'Keep Feishu', link: 'https://example.feishu.cn/wiki/keepfeishu' },
        Slug: 'keep-feishu',
        Labels: 'Keep Feishu',
        Targets: ['Zilliz.SaaS', 'Zilliz.PaaS'],
        Progress: 'Published',
        'Placement Type': 'Canonical',
        'Release Channel': 'CURRENT',
      },
    })
    const initialDevSha = await git(options.bareRemote, 'rev-parse', 'refs/heads/dev')

    // Case 1: Onboarded on master, NOT activated in Base (Docs still Feishu) -> Fetch does not touch dev!
    const feishuOnlyRecords = options.records.map((row: any) =>
      row.record_id === 'rec0'
        ? { ...row, fields: { ...row.fields, Docs: { text: 'Sample', link: 'https://example.feishu.cn/wiki/old' } } }
        : row,
    )
    const unactivatedPrep = sharedFetch.prepareSharedSources({
      records: feishuOnlyRecords,
      repositoryRoot: options.repositoryRoot,
      baselineRoot: options.baselineRoot,
      masterCommit: options.masterCommit,
      devCommit: options.devCommit,
    })
    expect(unactivatedPrep).toBeNull()
    expect(await git(options.bareRemote, 'rev-parse', 'refs/heads/dev')).toBe(initialDevSha)

    // Case 2: Comparison build (`runBuild`) writes only to --out and never mutates dev!
    // Remove replayFixture's synthetic malformed `inactive` placeholder so comparison build validates `sample`.
    options.masterCommit = await commitRepoFile(options.repositoryRoot, 'shared-docs/guides/pages/inactive', null, 'Remove fixture inactive stub')
    const compareOut = join(options.root, 'compare-only')
    const devStatusBefore = await git(options.baselineRoot, 'status', '--porcelain')
    let compareLog = ''
    const compareCode = await runBuild(
      {
        sharedDocs: join(options.repositoryRoot, 'shared-docs/guides'),
        repo: options.repo,
        dev: options.baselineRoot,
        out: compareOut,
        page: 'sample',
      },
      text => { compareLog += text },
      { repositoryRoot: options.repositoryRoot },
    )
    expect(compareCode, compareLog).toBe(0)
    expect(existsSync(join(compareOut, 'guides/tutorials/manage-data/sample.mdx'))).toBe(true)
    expect(await git(options.baselineRoot, 'rev-parse', 'HEAD')).toBe(initialDevSha)
    expect(await git(options.baselineRoot, 'status', '--porcelain')).toBe(devStatusBefore)

    // Case 3: Docs switched to Git page directory, but activation check fails (broken anchor) -> retains existing dev version, never activates!
    // Seed source_file/source_hash on the pre-activation legacy snapshot so full assembly & fallback verification runs cleanly.
    const savedRefOnly = options.records.find(row => row.record_id === 'ref-only')
    options.records = options.records.filter(row => row.record_id !== 'ref-only')
    const preActivationSnap = JSON.parse(readFileSync(join(options.baselineRoot, replay.SNAPSHOT), 'utf8'))
    preActivationSnap.base_app_token ??= 'base'
    for (const rec of preActivationSnap.records) {
      rec.table_id ??= 'table'
      rec.title ??= rec.slug
      rec.doc_link ??= `https://example.feishu.cn/wiki/${rec.doc_token}`
      rec.node_token ??= rec.doc_token
      rec.origin_node_token ??= rec.doc_token
      rec.obj_token ??= rec.doc_token
      rec.obj_type ??= 'docx'
      rec.source_file ??= `${rec.doc_token}.json`
      rec.source_hash ??= 'a'.repeat(64)
      rec.node_metadata ??= null
      rec.outgoing_tokens ??= []
    }
    for (const [physical, ext] of [['guides', 'md'], ['byoc', 'mdx']] as const) {
      await commitRepoFile(
        options.baselineRoot,
        `content/en/${physical}/tutorials/manage-data/sample.${ext}`,
        `---\nslug: /sample\ntitle: Old\ntoken: old\n---\nOLD ${physical} sample\n`,
        `Seed Feishu token frontmatter on baseline ${physical} sample`,
      )
    }
    options.devCommit = await commitRepoFile(options.baselineRoot, replay.SNAPSHOT, JSON.stringify(preActivationSnap), 'Complete legacy baseline metadata')
    await git(options.baselineRoot, 'push', '--quiet', 'replay', 'HEAD:refs/heads/dev')
    await replay.prepare(options)
    const beforeSampleBytes = readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')
    await replay.regenerate(options, {
      fetchOld: async () => { throw new Error('Simulated missing heading anchor') },
    })
    expect(options.bundle.outcomes[0]).toMatchObject({ status: 'fallback', code: 'ACTIVATE_CHECK_FAILED' })
    expect(options.bundle.effective_active.pages).toEqual([])
    await replay.assemble(options)
    expect(readFileSync(join(options.last.assembly, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')).toBe(beforeSampleBytes)
    expect(existsSync(join(options.last.assembly, sharedPublication.MANIFEST, 'active.json'))).toBe(false)

    // Case 4: Valid activation -> single atomic commit with active.json, content, sidebars, receipt; inbound Feishu links & anchors remain valid!
    if (savedRefOnly) options.records.push(savedRefOnly)
    options.records[0].fields['Release Channel'] = 'CURRENT'
    await replay.prepare(options)
    const activated = await activateReplay(options)
    expect(activated.commitShas).toHaveLength(1)
    expect(activated.changed).toContain(`${sharedPublication.MANIFEST}/active.json`)
    expect(activated.changed).toContain(`${sharedPublication.MANIFEST}/sample.json`)
    expect(activated.changed).toContain('generated/en/sidebars/guides.sidebar.js')
    expect(activated.changed).toContain('generated/en/sidebars/guides-byoc.sidebar.js')
    for (const physical of ['guides', 'byoc']) {
      const readerMd = readFileSync(join(options.baselineRoot, `content/en/${physical}/tutorials/read-more/reader.md`), 'utf8')
      expect(readerMd).toContain('[Read 0](./sample)')
      expect(readerMd).toContain('[Read 1](./sample#current-heading)')
    }

    // Case 5: Docs changed back to Feishu -> fails closed with OWNERSHIP_REVERTED, dev untouched.
    const shaBeforeRevert = await git(options.bareRemote, 'rev-parse', 'refs/heads/dev')
    expect(() => sharedFetch.prepareSharedSources({
      records: feishuOnlyRecords,
      repositoryRoot: options.repositoryRoot,
      baselineRoot: options.baselineRoot,
      masterCommit: options.masterCommit,
      devCommit: options.devCommit,
    })).toThrow(/OWNERSHIP_REVERTED/)
    expect(await git(options.bareRemote, 'rev-parse', 'refs/heads/dev')).toBe(shaBeforeRevert)

    // Case 6 (4th retirement shape — "目录先删"): Delete page directory on master BEFORE deleting Base record!
    // 6a) Deleting the whole page directory while Base still references it fails closed at routing/snapshot with
    //     OWNERSHIP_CONFIG_MISSING — zero writes to dev, preserving live outputs, receipt, and active.json without reverting to Feishu!
    const liveSampleAfterActivation = readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')
    const devShaBeforeDirDelete = await git(options.bareRemote, 'rev-parse', 'refs/heads/dev')
    options.masterCommit = await commitRepoFile(options.repositoryRoot, 'shared-docs/guides/pages/sample', null, 'Delete directory before Base record')
    await expect(replay.prepare(options)).rejects.toMatchObject({ code: 'OWNERSHIP_CONFIG_MISSING' })
    expect(await git(options.bareRemote, 'rev-parse', 'refs/heads/dev')).toBe(devShaBeforeDirDelete)
    expect(readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')).toBe(liveSampleAfterActivation)
    expect(sharedRouting.readActiveState(options.baselineRoot).pages.map((p: any) => p.page)).toEqual(['sample'])

    // 6b) Missing page.yaml inside the pinned directory isolates the page with OWNERSHIP_CONFIG_MISSING fallback,
    //     keeping live outputs, receipt, and active.json intact!
    options.masterCommit = await commitRepoFile(
      options.repositoryRoot,
      'shared-docs/guides/pages/sample/lock.yaml',
      JSON.stringify({ schema_version: 1, current: options.upstreamCommit, next: options.upstreamCommit }),
      'Leave lock.yaml without page.yaml',
    )
    await replay.prepare(options)
    await replay.regenerate(options)
    const dirDeletedFirst = options.bundle.outcomes.find((row: any) => row.record_id === 'rec0')
    expect(dirDeletedFirst).toMatchObject({ status: 'fallback', code: 'OWNERSHIP_CONFIG_MISSING' })
    expect(options.bundle.effective_active.pages.map((p: any) => p.page)).toEqual(['sample'])
    await replay.assemble(options)
    await replay.publish(options)
    expect(readFileSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'), 'utf8')).toBe(liveSampleAfterActivation)
    expect(sharedRouting.readActiveState(options.baselineRoot).pages.map((p: any) => p.page)).toEqual(['sample'])

    // Restore page.yaml to publish RETIRE-IN-NEXT, then delete BOTH directory and Base record to verify clean final retirement with empty active.json removed!
    const samplePageYaml = `schema_version: 1\nsource:\n  file: site/en/sample.md\npublish:\n  - manual: guides\n    path: tutorials/manage-data/sample\n  - manual: guides-byoc\n    path: tutorials/manage-data/sample\n`
    options.masterCommit = await commitRepoFile(
      options.repositoryRoot,
      'shared-docs/guides/pages/sample/page.yaml',
      samplePageYaml,
      'Restore page.yaml for RETIRE-IN-NEXT',
    )
    options.records[0].fields['Release Channel'] = 'RETIRE-IN-NEXT'
    await replay.prepare(options)
    await activateReplay(options)

    // Delete directory first, then delete the Base record: clean retirement with ZERO leftover directory notice AND active.json removed because it was the last active page!
    options.masterCommit = await commitRepoFile(options.repositoryRoot, 'shared-docs/guides/pages/sample', null, 'Delete directory ahead of final record deletion')
    options.records = options.records.filter((row: any) => row.record_id !== 'rec0' && row.record_id !== 'ref-only')
    await replay.prepare(options)
    await replay.regenerate(options)
    expect(options.bundle.outcomes).toHaveLength(1)
    expect(options.bundle.outcomes[0]).toMatchObject({ record_id: 'rec0', page: 'sample', status: 'retired' })
    expect(options.bundle.outcomes[0].leftover_directory).toBeUndefined()
    expect(options.bundle.notices.some((n: any) => n.code === 'RETIRE_DIR_LEFTOVER')).toBe(false)
    await replay.assemble(options)
    await replay.publish(options)
    expect(existsSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'active.json'))).toBe(false)
    expect(existsSync(join(options.baselineRoot, sharedPublication.MANIFEST, 'sample.json'))).toBe(false)
    expect(existsSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/sample.md'))).toBe(false)
    expect(existsSync(join(options.baselineRoot, 'content/en/byoc/tutorials/manage-data/sample.mdx'))).toBe(false)
    expect(existsSync(join(options.baselineRoot, 'content/en/guides/tutorials/manage-data/keep-feishu.md'))).toBe(true)
  })
})
