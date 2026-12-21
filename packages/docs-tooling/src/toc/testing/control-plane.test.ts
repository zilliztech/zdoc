import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { loadTocGuidesControlPlaneFromStore } from '../../shared-docs/adapters/toc-guides-store.ts'
import { BatchGitStore, batchBudget } from '../../shared-docs/adapters/updates/batch-source.ts'
import { decodeGitBlobs } from '../adapters/git-blobs.ts'
import { readTocSiteFromGitRef } from '../adapters/git-reader.ts'
import { buildTocGuidesControlPlaneFromBlobs, localizedPagePublish, parsePageYamlMeta } from '../adapters/control-plane-blobs.ts'
import {
  assertZeroUnmigratedPages,
  computeTocTreeSha256,
  computeTocTreeSha256FromGit,
  createTocIdFactory,
  loadTocGuidesControlPlane,
  loadTocGuidesControlPlaneFromGit,
  resolveGuidesControlPlaneSource,
  resolveGuidesTocSource,
  synthesizeFetchInputs,
  tocBaseAppToken,
  tocRecordId,
  tocTableId,
  writeStagedSidebars,
} from '../adapters/control-plane.ts'
import {
  toActiveState,
  toChannelAbsentBasenames,
  toCompatibilitySnapshot,
  toGuidesRecords,
  toIncrementalFetchPlan,
  toVirtualSourceStubs,
} from '../core/control-plane.ts'

const ALPHANUMERIC_RE = /^[a-z0-9]+$/
const createdDirs: string[] = []

function makeTempDir(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  createdDirs.push(dir)
  return dir
}

function writeFileTree(root: string, files: Record<string, string>): void {
  for (const [relativePath, contents] of Object.entries(files)) {
    const abs = join(root, relativePath)
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, contents, 'utf8')
  }
}

function initGitCommit(root: string, message = 'init'): string {
  const git = (args: string[]): string =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'Test',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'Test',
        GIT_COMMITTER_EMAIL: 'test@example.com',
      },
    }).trim()
  if (!existsSync(join(root, '.git'))) {
    git(['init', '-b', 'master'])
  }
  git(['add', '-A'])
  git(['commit', '--allow-empty', '-m', message])
  return git(['rev-parse', 'HEAD'])
}

function buildEnFixture(root: string): void {
  writeFileTree(root, {
    'toc/en/guides/index.yaml': [
      'sections:',
      '  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }',
      '  - { group: Manage, file: management.yaml, key: category:tutorials/management }',
      'extra_sidebars:',
      '  releasesSidebar:',
      '    file: releases.yaml',
      '    key: category:tutorials/get-started/release-notes',
      '    label: Release notes',
      '    targets: [saas]',
      '',
    ].join('\n'),
    'toc/en/guides/get-started.yaml': [
      'pages:',
      '  - shared-intro',
      '  - cloud-guide',
      '  - { page: next-only-page, channel: next }',
      '  - { page: retired-page, channel: retire-in-next }',
      '  - { page: nav-only-page, channel: retire-in-next, nav_only: true }',
      '  - { page: hidden-fallback, status: hidden }',
      '  - { label: Release notes, link: /docs/changelogs, key: link:tutorials/get-started/release-notes }',
      '',
    ].join('\n'),
    'toc/en/guides/management.yaml': [
      'pages:',
      '  - page: byoc-only-cloud',
      '    targets: [paas]',
      '',
    ].join('\n'),
    'toc/en/guides/releases.yaml': [
      'pages:',
      '  - release-notes-2604',
      '',
    ].join('\n'),
    'config/guides/en/Variables.json': '{}\n',
    'shared-docs/guides/source.yaml': [
      'schema_version: 1',
      'repository: https://github.com/milvus-io/milvus-docs',
      'track: v3.0.x',
      '',
    ].join('\n'),
    'shared-docs/guides/pages/shared-intro/page.yaml': [
      'schema_version: 1',
      'source:',
      '  file: site/en/userGuide/shared-intro.md',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/get-started/shared-intro',
      '  - manual: guides-byoc',
      '    path: tutorials/get-started/shared-intro',
      '',
    ].join('\n'),
    'shared-docs/guides/pages/shared-intro/lock.yaml': [
      'schema_version: 1',
      `current: ${'1'.repeat(40)}`,
      `next: ${'1'.repeat(40)}`,
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/cloud-guide/page.yaml': [
      'schema_version: 1',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/get-started/cloud-guide',
      '  - manual: guides-byoc',
      '    path: tutorials/get-started/cloud-guide',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/cloud-guide/source.md': '---\ntitle: Cloud Guide\n---\n# Cloud Guide\n\n## Overview\n',
    'cloud-docs/guides/pages/next-only-page/page.yaml': [
      'schema_version: 1',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/get-started/next-only-page',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/next-only-page/source.md': '---\ntitle: Next Only Page\n---\n# Next Only\n',
    'cloud-docs/guides/pages/retired-page/page.yaml': [
      'schema_version: 1',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/get-started/retired-page',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/retired-page/source.md': '---\ntitle: Retired Page\n---\n# Retired\n',
    'cloud-docs/guides/pages/nav-only-page/page.yaml': [
      'schema_version: 1',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/get-started/nav-only-page',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/nav-only-page/source.md': '---\ntitle: Nav Only Page\n---\n# Nav Only\n',
    'cloud-docs/guides/pages/hidden-fallback/page.yaml': [
      'schema_version: 1',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/get-started/hidden-fallback',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/hidden-fallback/source.md': '---\ntitle: Hidden Fallback\n---\n# Hidden Fallback\n',
    'cloud-docs/guides/pages/byoc-only-cloud/page.yaml': [
      'schema_version: 1',
      'publish:',
      '  - manual: guides-byoc',
      '    path: tutorials/management/byoc-only-cloud',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/byoc-only-cloud/source.md': '---\ntitle: BYOC Only Cloud\n---\n# BYOC Only\n',
    'cloud-docs/guides/pages/release-notes-2604/page.yaml': [
      'schema_version: 1',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/get-started/release-notes/release-notes-2604',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/release-notes-2604/source.md': '---\ntitle: April 2026\ndisplayed_sidebar: releasesSidebar\n---\n# April 2026\n',
  })
}

afterEach(() => {
  while (createdDirs.length > 0) {
    const dir = createdDirs.pop()!
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('toc control-plane', () => {
  it('resolves GUIDES_TOC_SOURCE with feishu default and fails closed on invalid values', () => {
    expect(resolveGuidesTocSource({})).toBe('feishu')
    expect(resolveGuidesTocSource({ GUIDES_TOC_SOURCE: '' })).toBe('feishu')
    expect(resolveGuidesTocSource({ GUIDES_TOC_SOURCE: 'feishu' })).toBe('feishu')
    expect(resolveGuidesTocSource({ GUIDES_TOC_SOURCE: 'git' })).toBe('git')
    expect(() => resolveGuidesTocSource({ GUIDES_TOC_SOURCE: 'invalid' })).toThrow(/Invalid GUIDES_TOC_SOURCE/)

    expect(resolveGuidesControlPlaneSource({ env: {} })).toBe('feishu-snapshot')
    expect(resolveGuidesControlPlaneSource({ env: { GUIDES_TOC_SOURCE: 'git' } })).toBe('git-toc')
    expect(resolveGuidesControlPlaneSource({ source: 'feishu', env: { GUIDES_TOC_SOURCE: 'git' } })).toBe('feishu-snapshot')
    expect(resolveGuidesControlPlaneSource({ source: 'git-toc', env: { GUIDES_TOC_SOURCE: 'feishu' } })).toBe('git-toc')
    expect(resolveGuidesControlPlaneSource({ env: {}, fallback: 'git-toc' })).toBe('git-toc')
    expect(() => resolveGuidesControlPlaneSource({ source: 'unknown' })).toThrow(/Invalid Guides control-plane source/)
  })

  it('produces deterministic strictly alphanumeric synthetic IDs compatible with selected-lifecycle regex', () => {
    const recEn = tocRecordId('en', 'shared-intro')
    const recZh = tocRecordId('zh-CN', 'shared-intro')
    const tblEn = tocTableId('en', 'get-started.yaml')
    const tblZh = tocTableId('zh-CN', 'get-started.yaml')

    expect(recEn).toBe(tocRecordId('en', 'shared-intro'))
    expect(recEn).not.toBe(recZh)
    expect(recEn).toHaveLength(27)
    expect(recEn.startsWith('toc')).toBe(true)
    expect(ALPHANUMERIC_RE.test(recEn)).toBe(true)
    expect(ALPHANUMERIC_RE.test(recZh)).toBe(true)

    expect(tblEn).toBe(tocTableId('en', 'get-started.yaml'))
    expect(tblEn).not.toBe(tblZh)
    expect(tblEn).toHaveLength(24)
    expect(tblEn.startsWith('toctbl')).toBe(true)
    expect(ALPHANUMERIC_RE.test(tblEn)).toBe(true)
    expect(ALPHANUMERIC_RE.test(tblZh)).toBe(true)

    expect(ALPHANUMERIC_RE.test(tocBaseAppToken('en'))).toBe(true)
    expect(ALPHANUMERIC_RE.test(tocBaseAppToken('zh-CN'))).toBe(true)
  })

  it('projects control-plane view, guides records, channel-absent basenames, active state, snapshot, plan, and virtual stubs', async () => {
    const repo = makeTempDir('toc-cp-en-')
    const baseline = makeTempDir('toc-cp-en-base-')
    buildEnFixture(repo)
    writeFileTree(baseline, {
      'generated/en/manifests/shared-pages/guides/active.json': JSON.stringify({
        schema_version: 1,
        pages: [{
          record: 'recPreservedLegacy123',
          page: 'shared-intro',
          feishu_token: 'docLegacy123',
          feishu_aliases: ['docLegacy123'],
          anchors: {},
          activated_in: '42',
        }],
      }),
    })

    const loaded = await loadTocGuidesControlPlane({
      site: 'en',
      repositoryRoot: repo,
      baselineActiveRoot: baseline,
    })
    expect(() => assertZeroUnmigratedPages(loaded.view)).not.toThrow()

    const sharedPage = loaded.view.pagesById.get('shared-intro')!
    expect(sharedPage.recordId).toBe('recPreservedLegacy123')
    expect(sharedPage.owner).toBe('shared-docs')
    expect(sharedPage.channel).toBe('current')

    // nav_only: true on retire-in-next stays live on both deployments (effective channel === 'current')
    expect(loaded.view.pagesById.get('nav-only-page')?.channel).toBe('current')
    expect(loaded.view.pagesById.get('next-only-page')?.channel).toBe('next')
    expect(loaded.view.pagesById.get('retired-page')?.channel).toBe('retire-in-next')

    const guidesRecords = toGuidesRecords(loaded.view)
    expect(guidesRecords.some(r => r.record_id === 'recPreservedLegacy123' && r.slug === 'shared-intro')).toBe(true)
    expect(guidesRecords.some(r => r.slug === 'hidden-fallback')).toBe(false)

    // Channel-absent basenames
    expect([...toChannelAbsentBasenames(loaded.view, 'current')]).toEqual(['next-only-page'])
    expect([...toChannelAbsentBasenames(loaded.view, 'next')]).toEqual(['retired-page'])

    // Active state (default activated_in matches /^\d+$/)
    const active = toActiveState(loaded.view)
    expect(active.pages.map(p => p.page)).toEqual(['shared-intro'])
    expect(active.pages[0].record).toBe('recPreservedLegacy123')
    expect(active.pages[0].activated_in).toMatch(/^\d+$/)

    // Compatibility snapshot
    const snapshot = toCompatibilitySnapshot(loaded.view, {
      tocTreeSha256: loaded.tocTreeSha256,
      sourceDir: 'packages/docs-tooling/src/lark/meta/sources/guides',
      baseAppToken: tocBaseAppToken('en'),
      generatedAt: '2026-12-15T00:00:00.000Z',
      idFactory: createTocIdFactory(),
    })
    expect(snapshot.schema_version).toBe(3)
    expect(snapshot.control_plane_source).toBe('git-toc')
    expect(snapshot.records.every(r => r.source_kind !== undefined && r.source_file === null && r.doc_token === null)).toBe(true)
    expect(snapshot.records.find(r => r.slug === 'shared-intro')?.record_id).toBe('recPreservedLegacy123')
    expect(snapshot.records.find(r => r.slug === 'release-notes-2604')?.table_name).toBe('Get Started')
    expect(Object.keys(snapshot.table_digests).length).toBeGreaterThan(0)

    const plan = toIncrementalFetchPlan({
      tocTreeSha256: loaded.tocTreeSha256,
      generatedAt: '2026-12-15T00:00:00.000Z',
    })
    expect(plan.mode).toBe('incremental')
    expect(plan.affected_tables).toEqual([])
    expect(plan.table_records).toEqual({})

    const stubs = toVirtualSourceStubs(loaded.view, {
      rootToken: 'Tg6mwbRGDitPQ3kLUQzc44I7nth',
      digest: createTocIdFactory().digest,
    })
    const rootStub = stubs.find(s => s.fileName === 'Tg6mwbRGDitPQ3kLUQzc44I7nth.json')
    expect(rootStub).toBeDefined()
    expect(Array.isArray(rootStub!.payload.children)).toBe(true)
    expect((rootStub!.payload.children as unknown[]).length).toBeGreaterThan(0)
  })

  it('fails closed in assertZeroUnmigratedPages when a mounted non-hidden page is dev-fallback', async () => {
    const repo = makeTempDir('toc-cp-unmigrated-')
    const dev = makeTempDir('toc-cp-unmigrated-dev-')
    buildEnFixture(repo)
    const originalGetStarted = readFileSync(join(repo, 'toc/en/guides/get-started.yaml'), 'utf8')
    writeFileSync(
      join(repo, 'toc/en/guides/get-started.yaml'),
      `${originalGetStarted}  - unmigrated-feishu-page\n`,
      'utf8',
    )
    // Present only in dev content tree (not migrated to shared-docs or cloud-docs)
    writeFileTree(dev, {
      'content/en/guides/tutorials/get-started/unmigrated-feishu-page.md':
        '---\ntitle: Legacy Feishu Page\nslug: /unmigrated-feishu-page\ntoken: docLegacyFeishu1\n---\n# Legacy\n',
    })

    const loaded = await loadTocGuidesControlPlane({ site: 'en', repositoryRoot: repo, devRoot: dev })
    expect(loaded.view.pagesById.get('unmigrated-feishu-page')?.owner).toBe('dev-fallback')
    expect(() => assertZeroUnmigratedPages(loaded.view)).toThrow(/TOC_UNMIGRATED_PAGES.*unmigrated-feishu-page/)
  })

  it('loads control plane directly from a pinned Git commit via loadTocGuidesControlPlaneFromGit', async () => {
    const repo = makeTempDir('toc-cp-git-')
    buildEnFixture(repo)
    const masterSha = initGitCommit(repo, 'seed toc')

    const loaded = await loadTocGuidesControlPlaneFromGit({
      site: 'en',
      masterRepository: repo,
      masterCommit: masterSha,
    })
    expect(loaded.view.pages.filter(p => !p.hidden).map(p => p.pageId).sort()).toEqual([
      'byoc-only-cloud',
      'cloud-guide',
      'nav-only-page',
      'next-only-page',
      'release-notes-2604',
      'retired-page',
      'shared-intro',
    ])
    expect(loaded.tocTreeSha256).toMatch(/^[a-f0-9]{64}$/)
  })

  it('rejects legacy keep-alive pairings only when they bypass whole-page feature gates', () => {
    const build = (nodes: string) => buildTocGuidesControlPlaneFromBlobs({
      site: 'en',
      tocYamlBlobs: new Map([
        ['index.yaml', Buffer.from('sections: [{ group: Start, file: start.yaml, targets: [saas] }]')],
        ['start.yaml', Buffer.from(`pages: [${nodes}]`)],
      ]),
      featureFiles: new Map([['releases/features/launch.yaml', 'id: launch\nstage: next\nsummary: Launch']]),
      cloudPageFiles: new Map([['old', { pageYaml: 'publish: [{ manual: guides, path: tutorials/old }]' }]]),
    })
    for (const next of [
      '{ link: old, label: Continue, channel: next }',
      '{ page: old, channel: next }',
      '{ group: Continue, channel: next, index: old, pages: [] }',
      '{ group: Continue, channel: next, pages: [{ link: old, label: More }] }',
    ]) {
      expect(() => build(`{ page: old, retired_by: launch }, ${next}`)).toThrow(/TOC_CHANNEL_AMBIGUOUS.*old/)
      const legacy = build(`{ page: old, channel: retire-in-next }, ${next}`)
      expect(legacy.view.expectedChannelRoutes.retiredRoutes).toEqual([])
      expect(legacy.view.pagesById.get('old')?.navOnly).toBe(true)
    }
    expect(() => build('{ page: old, channel: retire-in-next }, { page: old, feature: launch }'))
      .toThrow(/TOC_CHANNEL_AMBIGUOUS.*old/)
    const valid = build('{ page: old, retired_by: launch }, { link: old, label: Continue }')
    expect(valid.view.expectedChannelRoutes.retiredRoutes).toEqual(['/docs/old'])
    expect(valid.view.pagesById.get('old')?.navOnly).toBe(false)
  })

  it('requires the same whole-page binding across both manuals, including hidden retirements', () => {
    const build = (saas: string, paas: string) => buildTocGuidesControlPlaneFromBlobs({
      site: 'en',
      tocYamlBlobs: new Map([
        ['index.yaml', Buffer.from('sections: [{ group: Start, file: start.yaml }]')],
        ['start.yaml', Buffer.from(`pages: [{page: old, targets: [saas], ${saas}}, {page: old, targets: [paas], ${paas}}]`)],
      ]),
      featureFiles: new Map([
        ['releases/features/launch.yaml', 'id: launch\nstage: next\nsummary: Launch'],
        ['releases/features/live.yaml', 'id: live\nstage: current\nsummary: Live'],
      ]),
      cloudPageFiles: new Map([['old', { pageYaml: 'publish: [{manual: guides, path: tutorials/old}, {manual: guides-byoc, path: tutorials/old}]' }]]),
    })
    for (const binding of ['feature: launch', 'retired_by: launch', 'retired_by: live']) {
      expect(() => build(binding, 'label: Old')).toThrow(/TOC_CHANNEL_AMBIGUOUS.*old/)
    }
    expect(() => build('feature: live', 'feature: launch')).toThrow(/TOC_CHANNEL_AMBIGUOUS.*old/)
    const same = build('feature: launch', 'feature: launch')
    expect(toGuidesRecords(same.view)).toMatchObject([{ slug: 'old', release_channel: 'NEXT' }])
  })

  it('hydrates missing historical declarations only for PR comparisons in a partial clone', () => {
    const repositoryRoot = makeTempDir('toc-history-')
    const clone = makeTempDir('toc-partial-')
    const path = 'releases/features/launch.yaml'
    const yaml = 'id: launch\nstage: next\nsummary: Launch\n'
    writeFileTree(repositoryRoot, {
      [path]: yaml,
      'toc/en/guides/index.yaml': 'sections: [{ group: Start, file: start.yaml }]',
      'toc/en/guides/start.yaml': 'pages: [{page: new, feature: launch}]',
    })
    const baseCommitSha = initGitCommit(repositoryRoot)
    const run = (...args: string[]) => execFileSync('git', ['-C', repositoryRoot, ...args], { stdio: 'pipe' })
    writeFileTree(repositoryRoot, { [path]: yaml.replace('next', 'current') })
    run('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '--no-gpg-sign', '-am', 'Promote')
    run('config', 'uploadpack.allowFilter', 'true')
    run('clone', '--no-local', '--filter=blob:none', repositoryRoot, clone)
    const missing = () => run('-C', clone, 'rev-list', '--objects', '--all', '--missing=print').toString().includes('\n?')
    expect(missing()).toBe(true)
    const base = readTocSiteFromGitRef({ repositoryRoot: clone, baseCommitSha, site: 'en' })
    expect(base.tree?.sections.get('start.yaml')?.pages[0]).toMatchObject({ channel: 'next' })
    expect(missing()).toBe(false)
  })

  it('keeps unprojected feature text out of both manuals in every reader', async () => {
    const repositoryRoot = makeTempDir('toc-heading-')
    const site = 'en'
    const storePath = 'cloud-docs/guides/pages/intro'
    writeFileTree(repositoryRoot, {
      'releases/features/launch.yaml': 'id: launch\nstage: next\nsummary: Launch\n',
      'toc/en/guides/index.yaml': 'sections: [{ group: Start, file: start.yaml }]',
      'toc/en/guides/start.yaml': 'pages: [intro]',
      [storePath + '/page.yaml']: 'publish: [{ manual: guides, path: tutorials/intro }, { manual: guides-byoc, path: tutorials/intro }]',
    })
    for (const body of [
      '# New <Feature id="launch">Secret</Feature> Guide',
      '<Feature id="launch">\n# Secret\n</Feature>',
    ]) {
      writeFileTree(repositoryRoot, { [storePath + '/source.md']: body })
      const masterCommit = initGitCommit(repositoryRoot)
      const store = await BatchGitStore.open(repositoryRoot, batchBudget())
      for (const loaded of [
        await loadTocGuidesControlPlane({ site, repositoryRoot }),
        await loadTocGuidesControlPlaneFromGit({ site, masterRepository: repositoryRoot, masterCommit }),
        await loadTocGuidesControlPlaneFromStore({ store, masterCommit }),
      ]) {
        expect(JSON.stringify(loaded.view.compiled)).not.toMatch(/Secret|<Feature/)
      }
    }
  })

  it('pins page visibility and tree hashes to feature manifests in every reader', async () => {
    const repositoryRoot = makeTempDir('toc-features-')
    const site = 'en'
    const path = 'releases/features/launch.yaml'
    const yaml = 'id: launch\nstage: next\nsummary: Launch\n'
    const section = 'toc/en/guides/start.yaml'
    const pages = 'pages: [{ page: new, feature: launch }, { page: old, retired_by: launch }]'
    writeFileTree(repositoryRoot, {
      [path]: yaml,
      'toc/en/guides/index.yaml': 'sections: [{ group: Start, file: start.yaml }]',
      [section]: pages,
      'shared-docs/guides/pages/new/page.yaml': 'publish: [{ manual: guides, path: tutorials/new }]',
      'cloud-docs/guides/pages/old/page.yaml': 'publish: [{ manual: guides, path: tutorials/old }]',
      'cloud-docs/guides/pages/old/source.md': 'Example: `<Feature id="launch">`',
    })
    const masterCommit = initGitCommit(repositoryRoot)
    const load = () => loadTocGuidesControlPlane({ site, repositoryRoot })
    const before = await load()
    expect(before.view.expectedChannelRoutes).toEqual({ nextRoutes: ['/docs/new'], retiredRoutes: ['/docs/old'] })
    writeFileTree(repositoryRoot, { [path]: yaml.replace('next', 'current') })
    const after = await load()
    expect(toGuidesRecords(after.view)).toMatchObject([{ slug: 'new', release_channel: 'CURRENT' }])
    expect(JSON.stringify(after.view.compiled.guidesSidebar)).not.toContain('tutorials/old')
    expect(after.view.expectedChannelRoutes).toEqual({ nextRoutes: [], retiredRoutes: [] })
    expect(after.tocTreeSha256).not.toBe(before.tocTreeSha256)
    expect(await computeTocTreeSha256(join(repositoryRoot, 'toc'), site)).toBe(after.tocTreeSha256)
    expect(computeTocTreeSha256FromGit(repositoryRoot, masterCommit, site)).toBe(before.tocTreeSha256)
    expect(readTocSiteFromGitRef({ repositoryRoot, baseCommitSha: masterCommit, site }).tree).toEqual(before.tree)
    const store = await BatchGitStore.open(repositoryRoot, batchBudget())
    for (const loaded of [
      await loadTocGuidesControlPlaneFromGit({ site, masterRepository: repositoryRoot, masterCommit }),
      await loadTocGuidesControlPlaneFromStore({ store, masterCommit, checkOrphans: true }),
    ]) {
      expect(loaded.tocTreeSha256).toBe(before.tocTreeSha256)
      expect(loaded.tree).toEqual(before.tree)
    }

    writeFileTree(repositoryRoot, { [section]: pages.replace('new, feature', 'old, feature') })
    await expect(load()).rejects.toThrow(/TOC_DUPLICATE_SLUG/)
    writeFileTree(repositoryRoot, { [section]: 'pages: [{ page: old, retired_by: launch }]' })
    await expect(load()).rejects.toThrow(/TOC_ORPHAN_PAGE.*new/)
    writeFileTree(repositoryRoot, {
      [section]: pages,
      [path]: yaml,
      'cloud-docs/guides/pages/old/source.md': '<Feature id="launch">\nAdded\n</Feature>',
    })
    await expect(load()).rejects.toThrow(/RETIRE_IN_NEXT_WITH_NEXT_CHANNEL/)
    const bad = initGitCommit(repositoryRoot)
    await expect(loadTocGuidesControlPlaneFromStore({ store, masterCommit: bad }))
      .rejects.toThrow(/RETIRE_IN_NEXT_WITH_NEXT_CHANNEL/)
  })

  it('writes staged sidebars and synthesizes fetch inputs with zero Lark credentials while preserving active shared record IDs', async () => {
    const workspace = makeTempDir('toc-cp-synth-ws-')
    const baseline = makeTempDir('toc-cp-synth-base-')
    buildEnFixture(workspace)
    const masterSha = initGitCommit(workspace, 'master toc')

    // Seed baseline active.json with a legacy Feishu record ID for shared-intro
    writeFileTree(baseline, {
      'generated/en/manifests/shared-pages/guides/active.json': JSON.stringify({
        schema_version: 1,
        pages: [{
          record: 'recLegacySharedActive123',
          page: 'shared-intro',
          feishu_token: 'docLegacy123',
          feishu_aliases: ['docLegacy123'],
          anchors: {},
          activated_in: '42',
        }],
      }, null, 2),
      'generated/en/manifests/shared-pages/guides/shared-intro.json': JSON.stringify({
        schema_version: 1,
        group: 'guides',
        page: 'shared-intro',
        record: 'recLegacySharedActive123',
        inputs: {
          upstream_commit: '1'.repeat(40),
          master_commit: '2'.repeat(40),
          dev_commit: '3'.repeat(40),
          source_files: [{ path: 'shared-docs/guides/pages/shared-intro/page.yaml', sha256: '4'.repeat(64) }],
          navigation_digest: '5'.repeat(64),
          image_base_url: 'https://assets.zilliz.com',
          images: [],
        },
        outputs: [{ manual: 'guides', path: 'content/en/guides/tutorials/get-started/shared-intro.md', sha256: '6'.repeat(64) }],
        fetch_run_id: '42',
      }, null, 2),
    })
    const devSha = initGitCommit(baseline, 'baseline dev')

    const saasOut = join(workspace, 'tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js')
    const byocOut = join(workspace, 'tmp/docs-tooling/en/guides-byoc/generated/en/sidebars/guides-byoc.sidebar.js')
    const releasesOut = join(workspace, 'tmp/docs-tooling/en/guides/generated/en/sidebars/releases.sidebar.js')

    const sidebars = await writeStagedSidebars({
      site: 'en',
      workspace,
      baselineRoot: baseline,
    })
    expect(existsSync(saasOut)).toBe(true)
    expect(existsSync(byocOut)).toBe(true)
    expect(existsSync(releasesOut)).toBe(true)
    expect(sidebars.expectedChannelRoutes.nextRoutes).toContain('/docs/next-only-page')
    expect(sidebars.expectedChannelRoutes.retiredRoutes).toContain('/docs/retired-page')
    expect(sidebars.expectedChannelRoutes.retiredRoutes).not.toContain('/docs/nav-only-page')

    const snapshotRel = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json'
    const planRel = 'packages/docs-tooling/src/lark/meta/reports/guides-en-incremental-fetch-plan.json'
    const prepOut = join(workspace, 'tmp/shared-preparation.json')
    const sourceDirRel = 'packages/docs-tooling/src/lark/meta/sources/guides'

    const result = await synthesizeFetchInputs({
      site: 'en',
      workspace,
      baselineRoot: baseline,
      sourceDir: sourceDirRel,
      rootToken: 'Tg6mwbRGDitPQ3kLUQzc44I7nth',
      snapshotCandidatePath: snapshotRel,
      incrementalPlanPath: planRel,
      sharedPreparationPath: prepOut,
      masterSha,
      devBaselineSha: devSha,
    })

    const snapshot = JSON.parse(readFileSync(result.snapshotPath, 'utf8'))
    const plan = JSON.parse(readFileSync(result.planPath, 'utf8'))
    expect(snapshot.control_plane_source).toBe('git-toc')
    expect(snapshot.records.find((r: { slug: string }) => r.slug === 'shared-intro')?.record_id).toBe('recLegacySharedActive123')
    expect(plan.affected_tables).toEqual([])
    expect(existsSync(join(result.sourceDir, 'Tg6mwbRGDitPQ3kLUQzc44I7nth.json'))).toBe(true)
    expect(existsSync(prepOut)).toBe(true)
    const preparation = JSON.parse(readFileSync(prepOut, 'utf8'))
    expect(Object.keys(preparation.inputs)).toEqual(['recLegacySharedActive123'])
  })

  it('preserves exact 1-based sidebar_position in virtual stubs when parent directories also contain subdirectories', async () => {
    const repo = makeTempDir('toc-cp-vstub-order-')
    writeFileTree(repo, {
      'toc/en/guides/index.yaml': 'sections:\n  - { group: Develop, file: development.yaml, key: category:tutorials/development }\n',
      'toc/en/guides/development.yaml': [
        'pages:',
        '  - shared-root-first',
        '  - group: Subtopic',
        '    key: category:tutorials/development/subtopic',
        '    pages:',
        '      - shared-nested',
        '  - shared-root-third',
        '',
      ].join('\n'),
      'shared-docs/guides/pages/shared-root-first/page.yaml': [
        'schema_version: 1',
        'source: { file: site/en/userGuide/a.md }',
        'publish:',
        '  - { manual: guides, path: tutorials/development/shared-root-first }',
        '',
      ].join('\n'),
      'shared-docs/guides/pages/shared-nested/page.yaml': [
        'schema_version: 1',
        'source: { file: site/en/userGuide/b.md }',
        'publish:',
        '  - { manual: guides, path: tutorials/development/subtopic/shared-nested }',
        '',
      ].join('\n'),
      'shared-docs/guides/pages/shared-root-third/page.yaml': [
        'schema_version: 1',
        'source: { file: site/en/userGuide/c.md }',
        'publish:',
        '  - { manual: guides, path: tutorials/development/shared-root-third }',
        '',
      ].join('\n'),
    })

    const loaded = await loadTocGuidesControlPlane({ site: 'en', repositoryRoot: repo })
    const stubs = toVirtualSourceStubs(loaded.view, {
      rootToken: 'Tg6mwbRGDitPQ3kLUQzc44I7nth',
      digest: createTocIdFactory().digest,
    })
    const byToken = new Map(stubs.map(s => [String(s.payload.node_token), s.payload]))
    const firstLeaf = stubs.find(s => s.payload.slug === 'shared-root-first')!.payload
    const thirdLeaf = stubs.find(s => s.payload.slug === 'shared-root-third')!.payload
    const parent = byToken.get(String(firstLeaf.parent_node_token))!
    const children = parent.children as Array<{ node_token: string; obj_type?: string }>
    const nonBitable = children.filter(c => c && c.obj_type !== 'bitable')
    const firstPos = nonBitable.findIndex(c => c.node_token === firstLeaf.node_token) + 1
    const thirdPos = nonBitable.findIndex(c => c.node_token === thirdLeaf.node_token) + 1

    expect(firstPos).toBe(loaded.view.pagesById.get('shared-root-first')!.order)
    expect(thirdPos).toBe(loaded.view.pagesById.get('shared-root-third')!.order)
    // Subdirectory `subtopic` must appear AFTER leaf positions so it never shifts sibling positions
    const subtopicIdx = nonBitable.findIndex(c => String(c.node_token).startsWith('vdir'))
    expect(subtopicIdx).toBeGreaterThan(nonBitable.findIndex(c => c.node_token === thirdLeaf.node_token))
  })

  it('reads pinned multi-byte page bodies in order and stops on a missing listed object', async () => {
    const repo = makeTempDir('toc-cp-batch-')
    buildEnFixture(repo)
    // Put the page definition and its body on opposite sides of a 128-blob batch.
    writeFileTree(repo, Object.fromEntries(Array.from({ length: 127 }, (_, i) =>
      [`cloud-docs/guides/pages/aaa-${i}/source.md`, `# 见出し ${i}\n`])))
    const source = 'cloud-docs/guides/pages/cloud-guide/source.md'
    writeFileSync(join(repo, source), '# 测试指南\n\n## More details\n')
    const masterCommit = initGitCommit(repo)
    writeFileSync(join(repo, source), '# Uncommitted change\n')
    const pinned = await loadTocGuidesControlPlaneFromGit({ site: 'en', masterRepository: repo, masterCommit })
    expect(pinned.view.pagesById.get('cloud-guide')?.title).toBe('测试指南')
    expect(pinned.view.pagesById.get('next-only-page')?.title).toBe('Next Only Page')

    // Create a separate tree referencing an absent blob. Leave HEAD intact.
    const git = (...args: string[]) => execFileSync('git', ['-C', repo, ...args], {
      encoding: 'utf8',
      env: { ...process.env, GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com' },
    }).trim()
    git('update-index', '--cacheinfo', '100644', 'a'.repeat(40), source)
    const incomplete = git('commit-tree', git('write-tree', '--missing-ok'), '-m', 'missing object')
    await expect(loadTocGuidesControlPlaneFromGit({
      site: 'en', masterRepository: repo, masterCommit: incomplete,
    })).rejects.toThrow(/Invalid pinned Git page blob/)
  })

  it('fails closed on stray YAML files and validateToc static errors in both filesystem and Git loaders', async () => {
    const repo = makeTempDir('toc-cp-validate-fail-')
    buildEnFixture(repo)
    // Add an unreferenced/stray YAML file not listed in index.yaml
    writeFileSync(join(repo, 'toc/en/guides/stray-section.yaml'), 'pages:\n  - cloud-guide\n', 'utf8')
    const strayCommit = initGitCommit(repo, 'add stray yaml')

    await expect(
      loadTocGuidesControlPlane({ site: 'en', repositoryRoot: repo }),
    ).rejects.toThrow(/TOC_INDEX_FILE_MISMATCH.*stray-section\.yaml/)

    await expect(
      loadTocGuidesControlPlaneFromGit({ site: 'en', masterRepository: repo, masterCommit: strayCommit }),
    ).rejects.toThrow(/TOC_INDEX_FILE_MISMATCH.*stray-section\.yaml/)

    // Remove stray file and introduce duplicate slug mount -> validateToc fails closed
    rmSync(join(repo, 'toc/en/guides/stray-section.yaml'))
    writeFileSync(
      join(repo, 'toc/en/guides/management.yaml'),
      'pages:\n  - page: byoc-only-cloud\n    targets: [paas]\n  - cloud-guide\n',
      'utf8',
    )
    const dupCommit = initGitCommit(repo, 'duplicate cloud-guide mount')

    await expect(
      loadTocGuidesControlPlane({ site: 'en', repositoryRoot: repo }),
    ).rejects.toThrow(/TOC_DUPLICATE_SLUG.*cloud-guide/)

    await expect(
      loadTocGuidesControlPlaneFromGit({ site: 'en', masterRepository: repo, masterCommit: dupCommit }),
    ).rejects.toThrow(/TOC_DUPLICATE_SLUG.*cloud-guide/)
  })

  it('canonicalizes symlinked root directories while rejecting internal symlinks, and resolves staged MDX titles for shared-docs', async () => {
    const outer = makeTempDir('toc-cp-symlink-root-')
    const realWorkspace = join(outer, 'real-ws')
    const realBaseline = join(outer, 'real-base')
    const linkWorkspace = join(outer, 'link-ws')
    const linkBaseline = join(outer, 'link-base')
    mkdirSync(realWorkspace, { recursive: true })
    mkdirSync(realBaseline, { recursive: true })
    buildEnFixture(realWorkspace)
    // Stage a freshly rendered shared-docs MDX file (shared-intro omits metadata.title and has no source.md)
    writeFileTree(realWorkspace, {
      'tmp/docs-tooling/en/guides/content/en/guides/tutorials/get-started/shared-intro.mdx': [
        '---',
        'title: "BM25 Full-Text Search | Zilliz Cloud"',
        'slug: /shared-intro',
        'sidebar_label: "shared-intro"',
        '---',
        '# BM25 Full-Text Search',
        '',
      ].join('\n'),
    })
    const masterSha = initGitCommit(realWorkspace, 'seed workspace')
    const devSha = initGitCommit(realBaseline, 'seed baseline')

    symlinkSync(realWorkspace, linkWorkspace)
    symlinkSync(realBaseline, linkBaseline)

    // Calling via symlinked root paths (analogous to macOS /tmp -> /private/tmp) must succeed
    const sidebars = await writeStagedSidebars({
      site: 'en',
      workspace: linkWorkspace,
      baselineRoot: linkBaseline,
    })
    const saasItem = (sidebars.view.compiled.guidesSidebar[0] as { items: Array<{ label: string; id?: string }> }).items
      .find(item => item.id === 'tutorials/get-started/shared-intro')
    expect(saasItem?.label).toBe('BM25 Full-Text Search')

    // Synthesize with sharedPreparationPath under a symlinked parent dir writes atomically
    const prepOut = join(linkWorkspace, 'tmp/nested-prep/shared-preparation.json')
    const synth = await synthesizeFetchInputs({
      site: 'en',
      workspace: linkWorkspace,
      baselineRoot: linkBaseline,
      masterSha,
      devBaselineSha: devSha,
      sharedPreparationPath: prepOut,
    })
    expect(existsSync(synth.snapshotPath)).toBe(true)

    // Symlink INSIDE the workspace (`toc` replaced by symlink) must still fail closed!
    const badWs = makeTempDir('toc-cp-inner-symlink-')
    const externalToc = makeTempDir('toc-cp-ext-toc-')
    buildEnFixture(badWs)
    rmSync(join(badWs, 'toc'), { recursive: true, force: true })
    symlinkSync(externalToc, join(badWs, 'toc'))
    await expect(
      loadTocGuidesControlPlane({ site: 'en', repositoryRoot: badWs }),
    ).rejects.toThrow(/must not use symlinks/)
  })
})

describe('Chinese page configuration across TOC readers', () => {
  it('matches the workspace, pinned Git and blob inventories even when dev has stale paths and manuals', async () => {
    const root = makeTempDir('toc-localized-')
    const devRoot = makeTempDir('toc-localized-dev-')
    const index = 'sections:\n  - { group: 入门, file: start.yaml, key: category:tutorials/start }\n'
    const section = 'pages:\n  - shared-intro\n  - cloud-guide\n  - local-note\n'
    const english = (id: string) => `publish:\n  - { manual: guides-byoc, path: tutorials/byoc/${id} }\n  - { manual: guides, path: tutorials/start/${id} }\n`
    const localizedPageFiles = new Map([
      ['shared-intro', { pageYaml: 'schema_version: 1\nmode: incremental\nen_source:\n  shared_page: shared-intro\n', sourceMd: '# 共享介绍\n' }],
      ['cloud-guide', { pageYaml: 'schema_version: 1\nmode: incremental\nen_source:\n  cloud_page: cloud-guide\n', sourceMd: '# 云服务\n' }],
      ['local-note', { pageYaml: 'schema_version: 1\nmode: zh_only\n', sourceMd: '# 中文原创\n' }],
    ])
    writeFileTree(root, {
      'toc/zh-CN/guides/index.yaml': index,
      'toc/zh-CN/guides/start.yaml': section,
      'shared-docs/guides/pages/shared-intro/page.yaml': english('shared-intro'),
      'cloud-docs/guides/pages/cloud-guide/page.yaml': english('cloud-guide'),
    })
    for (const [id, entry] of localizedPageFiles) {
      const dir = `localized-docs/zh-CN/guides/pages/${id}`
      writeFileTree(root, { [`${dir}/page.yaml`]: entry.pageYaml, [`${dir}/source.md`]: entry.sourceMd })
    }
    writeFileTree(devRoot, {
      'content/zh-CN/guides/tutorials/previous/cloud-guide.md': '---\nslug: /cloud-guide\n---\n# 旧页面\n',
      'content/zh-CN/guides/tutorials/previous/local-note.md': '---\nslug: /local-note\n---\n# 旧页面\n',
      'content/zh-CN/byoc/tutorials/byoc/cloud-guide.md': '---\nslug: /cloud-guide\n---\n# 旧页面\n',
    })
    const site = 'zh-CN'
    const masterCommit = initGitCommit(root)
    const workspace = await loadTocGuidesControlPlane({ site, repositoryRoot: root, devRoot })
    const pinned = await loadTocGuidesControlPlaneFromGit({ site, masterRepository: root, masterCommit })
    const blobs = buildTocGuidesControlPlaneFromBlobs({
      site,
      tocYamlBlobs: new Map([['index.yaml', Buffer.from(index)], ['start.yaml', Buffer.from(section)]]),
      sharedPageFiles: new Map([['shared-intro', { pageYaml: english('shared-intro') }]]),
      cloudPageFiles: new Map([['cloud-guide', { pageYaml: english('cloud-guide') }]]),
      localizedPageFiles,
    })
    for (const { view } of [workspace, pinned, blobs]) {
      expect(view.pages.flatMap(page => page.outputPaths).sort()).toEqual([
        'content/zh-CN/guides/tutorials/local-note.md',
        'content/zh-CN/guides/tutorials/start/cloud-guide.md',
        'content/zh-CN/guides/tutorials/start/shared-intro.md',
      ])
    }
  })

  it('rejects ambiguous inheritance even if the second English guides path is malformed', () => {
    const page = parsePageYamlMeta('schema_version: 1\nmode: incremental\nen_source:\n  shared_page: example\n', 'example')
    const info = parsePageYamlMeta('publish:\n  - { manual: guides, path: tutorials/example }\n  - { manual: guides, path: null }\n')
    expect(() => localizedPagePublish('example', page, new Map([['example', { info }]]), new Map()))
      .toThrow(/LOCALIZED_PUBLISH_SOURCE_MISSING/)
  })

  it.each(['[]', 'null', '[{ manual: guides, path: ../unsafe }]'])('rejects invalid publish: %s instead of treating it as omitted', value => {
    expect(() => parsePageYamlMeta(`schema_version: 1\nmode: zh_only\npublish: ${value}\n`, 'example')).toThrow(/CONFIG_/)
  })
})

it('rejects a missing, misbound, truncated or surplus Git batch frame', () => {
  const oid = 'a'.repeat(40)
  const frame = Buffer.from(oid + ' blob 4\n文\n\n')
  const expected = [{ path: 'a.md', oid }]
  expect(decodeGitBlobs(frame, expected)[0].bytes.toString()).toBe('文\n')
  expect(() => decodeGitBlobs(frame, [{ path: 'a.md', oid: 'b'.repeat(40) }])).toThrow(/Invalid pinned/)
  expect(() => decodeGitBlobs(frame.subarray(0, -1), expected)).toThrow(/Invalid pinned/)
  expect(() => decodeGitBlobs(Buffer.from(oid + ' missing\n'), expected)).toThrow(/Invalid pinned/)
  expect(() => decodeGitBlobs(Buffer.concat([frame, frame]), expected)).toThrow(/trailing Git/)
})
