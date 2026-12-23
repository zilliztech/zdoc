import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 })
import { sha256Hex } from '../../core/types.ts'
import { buildLocalizedFetchPage, readPinnedLocalizedPageConfig, resolveLocalizedFetchTargets, resolveLocalizedGuidesOutputPath, resolveLocalizedOutputPath } from './fetch-build.ts'
import {
  computeLocalizedCacheIdentity,
  computePinnedLocalizedInputDigests,
  createPinnedLocalizedPageReader,
  createLocalizedFetchRoutingContext,
  listPinnedLocalizedPages,
  pinnedLocalizedPages,
  readLocalizedActiveState,
  readLocalizedReceipt,
} from './routing.ts'

const tempDirs: string[] = []

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

function writeRel(root: string, rel: string, content: string): void {
  const full = join(root, rel)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content, 'utf8')
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', ['-C', cwd, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

function initGitRepo(root: string, branch = 'master'): void {
  git(root, 'init', '--quiet', `--initial-branch=${branch}`)
  git(root, 'config', 'user.name', 'Test Bot')
  git(root, 'config', 'user.email', 'test@example.com')
}

function commitAll(root: string, message: string): string {
  git(root, 'add', '.')
  git(root, 'commit', '--quiet', '-m', message)
  return git(root, 'rev-parse', 'HEAD')
}

const VALID_PAGE_YAML = `schema_version: 1
mode: incremental
en_source:
  manual: guides
  shared_page: delete-entities
sync_policy: independent
`

const VALID_SOURCE_MD = `# 删除实体

使用 {{var.endpoint}} 连接到 <UI>创建集群</UI> 页面。

<NextChannel action="exclude">
旧版本说明。
</NextChannel>

<NextChannel action="include">
新版本说明。
</NextChannel>
`

const NEXT_SHA = 'a'.repeat(64)
const CURRENT_SHA = 'b'.repeat(64)

function makeBaselineJson(pageId: string, sourceMd: string, devCommit: string): string {
  return JSON.stringify(
    {
      schema_version: 1,
      page_id: pageId,
      en_baseline: {
        manual: 'guides',
        shared_page: pageId,
        dev_commit: devCommit,
        en_path: `content/en/guides/tutorials/manage-data/${pageId}.md`,
        manifest_path: `generated/en/manifests/shared-pages/guides/${pageId}.json`,
        file_sha256: CURRENT_SHA,
        channels: {
          current_sha256: CURRENT_SHA,
          next_sha256: NEXT_SHA,
        },
      },
      zh_reviewed: {
        source_sha256: sha256Hex(sourceMd),
        reviewed_pr: 42,
        updated_at: '2026-11-26T00:00:00Z',
      },
      last_notified_en_sha: null,
      sections: [],
    },
    null,
    2,
  )
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
  }
})

describe('localized-docs handoff adapters (routing & fetch-build)', () => {
  it('inspects available pages strictly from pinned master_sha, ignoring dirty worktree and symlinks', () => {
    const repo = makeTempDir('localized-routing-repo-')
    initGitRepo(repo)
    writeRel(repo, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/page.yaml', VALID_PAGE_YAML)
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/source.md', VALID_SOURCE_MD)
    const sha1 = commitAll(repo, 'initial pinned localized page')

    // Dirty worktree directory not committed at sha1 must be invisible
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/uncommitted-page/page.yaml', VALID_PAGE_YAML)
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/uncommitted-page/source.md', VALID_SOURCE_MD)

    const linkCommitted = 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/delete-entities'
    const linkDirty = 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/uncommitted-page'

    expect(listPinnedLocalizedPages(repo, sha1)).toEqual(['delete-entities'])
    expect(pinnedLocalizedPages(repo, sha1, [linkCommitted, linkDirty])).toEqual(['delete-entities'])

    // Symlink page directory committed at sha2 must be rejected
    rmSync(join(repo, 'localized-docs/zh-CN/guides/pages/uncommitted-page'), { recursive: true, force: true })
    symlinkSync('../../../..', join(repo, 'localized-docs/zh-CN/guides/pages/evil-link'))
    const sha2 = commitAll(repo, 'symlink page')
    const linkEvil = 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/evil-link'
    expect(pinnedLocalizedPages(repo, sha2, [linkCommitted, linkEvil])).toEqual(['delete-entities'])
  })

  it('pins English paths and advertises SaaS-only defaults to Feishu even for unchanged page URLs', () => {
    const repo = makeTempDir('localized-inherited-target-')
    initGitRepo(repo)
    const file = 'cloud-docs/guides/pages/cloud-source/page.yaml'
    const pageUrl = 'tutorials/new-page'
    const byoc = 'publish:\n  - { manual: guides-byoc, path: tutorials/byoc/cloud-source }\n'
    writeRel(repo, file, byoc)
    const onlyByoc = commitAll(repo, 'only BYOC')
    writeRel(repo, file, `${byoc}  - { manual: guides, path: ${pageUrl} }\n`)
    const input = { repositoryRoot: repo, masterCommit: commitAll(repo, 'add SaaS'), page: 'new-page', pageUrl }
    writeRel(repo, file, byoc)
    const config = {
      schema_version: 1, mode: 'incremental', en_source: { manual: 'guides', cloud_page: 'cloud-source' },
    } as const
    const targets = [{ manual: 'guides', path: pageUrl }]
    const feishu = { targets, publish: targets, emitOutputsArray: true }
    expect(resolveLocalizedFetchTargets(input, config)).toEqual(feishu)
    expect(resolveLocalizedFetchTargets(input, { schema_version: 1, mode: 'zh_only' })).toEqual(feishu)
    expect(() => resolveLocalizedFetchTargets({ ...input, masterCommit: onlyByoc }, config))
      .toThrow(/LOCALIZED_PUBLISH_SOURCE_MISSING/)
    // A Git read failure must never be mistaken for an old standalone snapshot.
    expect(() => resolveLocalizedFetchTargets({ ...input, masterCommit: '0'.repeat(40) }, config)).toThrow()
  })

  it('builds strictly from pinned master_sha (ignoring dirty worktree edits) and validates receipt', async () => {
    const repo = makeTempDir('localized-build-repo-')
    initGitRepo(repo)
    const devCommit = 'c'.repeat(40)
    writeRel(repo, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/page.yaml', VALID_PAGE_YAML)
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/source.md', VALID_SOURCE_MD)
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/.baseline.json', makeBaselineJson('delete-entities', VALID_SOURCE_MD, devCommit))
    const masterSha = commitAll(repo, 'pin localized page')

    // Mutate dirty worktree — pinned build MUST NOT see dirty bytes
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/source.md', '# DIRTY WORKTREE SHOULD NEVER APPEAR\n')
    writeRel(repo, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://dirty.invalid' }))

    const result = await buildLocalizedFetchPage({
      repositoryRoot: repo,
      masterCommit: masterSha,
      devCommit,
      page: 'delete-entities',
      pageUrl: 'tutorials/manage-data/delete-entities',
      fetchRunId: 'run-101',
      channel: 'current',
      navigation: {
        sidebar_label: '删除实体',
        sidebar_position: 3,
      },
      referenceRecordId: 'recNEW',
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.outputPath).toBe('content/zh-CN/guides/tutorials/manage-data/delete-entities.md')
    expect(result.mdx).toContain('https://cloud.zilliz.com.cn')
    expect(result.mdx).toContain('<UI>创建集群</UI>')
    expect(result.mdx).not.toContain('DIRTY WORKTREE')
    expect(result.mdx).not.toContain('dirty.invalid')
    expect(result.mdx).toContain('sidebar_label: "删除实体"')
    expect(result.mdx).toContain('sidebar_position: 3')
    expect(result.receipt.page).toBe('delete-entities')
    expect(result.receipt.page_url).toBe('tutorials/manage-data/delete-entities')
    expect(result.receipt.inputs.master_commit).toBe(masterSha)
    expect(result.receipt.inputs.dev_commit).toBe(devCommit)
    expect(result.receipt.reference_record_id).toBe('recNEW')
    expect(result.receipt.inputs.source_files.some(file => file.path === 'config/guides/zh-CN/Variables.json')).toBe(true)
  })

  it('batches exact pinned inputs and stays equivalent to individual reads across commits', () => {
    const repo = makeTempDir('localized-batch-')
    initGitRepo(repo)
    const pages = ['one', 'two', 'three']
    const root = 'localized-docs/zh-CN/guides/pages'
    writeRel(repo, 'config/guides/zh-CN/Variables.json', '{}')
    writeRel(repo, 'config/guides/zh-CN/fragments/nested/tip.md', '提示\n')
    for (const page of pages) {
      writeRel(repo, `${root}/${page}/page.yaml`, VALID_PAGE_YAML)
      writeRel(repo, `${root}/${page}/source.md`, '中文\n正文\n')
    }
    writeRel(repo, `${root}/two/.baseline.json`, '{}')
    writeRel(repo, `${root}/three/page.yaml`, 'invalid: [')
    const sha = commitAll(repo, 'same source blobs with different page IDs')
    writeRel(repo, `${root}/one/source.md`, 'changed in another commit')
    writeRel(repo, `${root}/one/page.yaml`, VALID_PAGE_YAML.replace('delete-entities', 'insert-entities'))
    const newer = commitAll(repo, 'change one page')
    writeRel(repo, `${root}/two/.baseline.json`, 'dirty')
    writeRel(repo, `${root}/two/page.yaml`, 'dirty')

    const trace = join(makeTempDir('localized-git-trace-'), 'commands.log')
    const links = pages.map(page => `https://github.com/zilliztech/zdoc/tree/master/${root}/${page}`)
    const individual = (commit: string, page: string) => ({
      pinnedDigests: computePinnedLocalizedInputDigests(repo, commit, page),
      pinnedPageConfig: readPinnedLocalizedPageConfig(repo, commit, page),
    })
    const expected = pages.map(page => individual(sha, page))
    expect(expected[0].pinnedPageConfig?.en_source?.shared_page).toBe('delete-entities')
    expect(expected[2].pinnedPageConfig).toBeNull()
    vi.stubEnv('GIT_TRACE', trace)
    try {
      expect(pinnedLocalizedPages(repo, sha, [...links, links[0]])).toEqual(['one', 'three', 'two'])
      const read = createPinnedLocalizedPageReader(repo, sha, pages)
      expect(pages.map(read)).toEqual(expected)
      expect(readFileSync(trace, 'utf8').match(/git cat-file --batch\b/g)).toHaveLength(1)
      expect(readFileSync(trace, 'utf8').match(/git cat-file blob\b/g)).toHaveLength(2)
      expect(readFileSync(trace, 'utf8').match(/git ls-tree\b/g)!.length).toBeLessThan(10)
      const next = createPinnedLocalizedPageReader(repo, newer, pages)
      expect(next('one')).toEqual(individual(newer, 'one'))
      expect(next('one').pinnedDigests.content_sha256).not.toEqual(read('one').pinnedDigests.content_sha256)
      expect(next('one').pinnedPageConfig?.en_source?.shared_page).toBe('insert-entities')
      expect(read('one')).toEqual(expected[0])
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it('preserves per-page failures for missing or unsafe pinned files in a mixed batch', () => {
    const repo = makeTempDir('localized-batch-invalid-')
    initGitRepo(repo)
    const pages = ['good', 'missing', 'linked', 'directory']
    const root = 'localized-docs/zh-CN/guides/pages'
    writeRel(repo, 'config/guides/zh-CN/Variables.json', '{}')
    for (const page of pages) {
      writeRel(repo, `${root}/${page}/page.yaml`, VALID_PAGE_YAML)
      if (page !== 'missing') writeRel(repo, `${root}/${page}/source.md`, VALID_SOURCE_MD)
    }
    symlinkSync('source.md', join(repo, root, 'linked/.baseline.json'))
    writeRel(repo, `${root}/directory/.baseline.json/file`, 'not a baseline')
    const sha = commitAll(repo, 'unsafe page inputs')
    const read = createPinnedLocalizedPageReader(repo, sha, pages)
    expect(read('good')).toEqual({
      pinnedDigests: computePinnedLocalizedInputDigests(repo, sha, 'good'),
      pinnedPageConfig: readPinnedLocalizedPageConfig(repo, sha, 'good'),
    })
    for (const page of ['missing', 'linked', 'directory', '../invalid']) {
      expect(() => read(page)).toThrow()
      expect(() => computePinnedLocalizedInputDigests(repo, sha, page)).toThrow()
    }
  })

  it('changes cache identity when Git Chinese source changes while Feishu record stays unchanged', () => {
    const repo = makeTempDir('localized-digest-repo-')
    initGitRepo(repo)
    writeRel(repo, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))
    writeRel(repo, 'config/guides/zh-CN/fragments/tip.md', '提示内容 v1\n')
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/page.yaml', VALID_PAGE_YAML)
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/source.md', VALID_SOURCE_MD)
    const sha1 = commitAll(repo, 'v1')

    const d1 = computePinnedLocalizedInputDigests(repo, sha1, 'delete-entities')
    const id1 = computeLocalizedCacheIdentity({
      page: 'delete-entities',
      pageUrl: 'tutorials/manage-data/delete-entities',
      sourceFiles: d1.source_files,
      navigationDigest: 'd'.repeat(64),
      channel: null,
      imageBaseUrl: 'https://zdoc-images.zilliz.com.cn',
    })

    // Edit fragment only (Feishu record unchanged)
    writeRel(repo, 'config/guides/zh-CN/fragments/tip.md', '提示内容 v2\n')
    const sha2 = commitAll(repo, 'v2 fragment')
    const d2 = computePinnedLocalizedInputDigests(repo, sha2, 'delete-entities')
    const id2 = computeLocalizedCacheIdentity({
      page: 'delete-entities',
      pageUrl: 'tutorials/manage-data/delete-entities',
      sourceFiles: d2.source_files,
      navigationDigest: 'd'.repeat(64),
      channel: null,
      imageBaseUrl: 'https://zdoc-images.zilliz.com.cn',
    })

    expect(id2.inputs_sha256).not.toBe(id1.inputs_sha256)
  })

  it('applies promoteLocalizedSource on matching EN NEXT SHA and fails closed on PROMOTE_EN_MISMATCH', async () => {
    const repo = makeTempDir('localized-promote-repo-')
    initGitRepo(repo)
    const devCommit = 'e'.repeat(40)
    writeRel(repo, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/page.yaml', VALID_PAGE_YAML)
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/source.md', VALID_SOURCE_MD)
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/.baseline.json', makeBaselineJson('delete-entities', VALID_SOURCE_MD, devCommit))
    const masterSha = commitAll(repo, 'pin promote page')

    const okResult = await buildLocalizedFetchPage({
      repositoryRoot: repo,
      masterCommit: masterSha,
      devCommit,
      page: 'delete-entities',
      pageUrl: 'tutorials/manage-data/delete-entities',
      fetchRunId: 'run-200',
      promote: { expectedEnNextSha: NEXT_SHA },
    })
    expect(okResult.ok).toBe(true)
    if (okResult.ok) {
      expect(okResult.mdx).toContain('新版本说明。')
      expect(okResult.mdx).not.toContain('旧版本说明。')
      expect(okResult.mdx).not.toContain('<NextChannel')
      expect(okResult.promoted?.unwrappedIncludeCount).toBe(1)
      expect(okResult.promoted?.removedExcludeCount).toBe(1)
    }

    const mismatchResult = await buildLocalizedFetchPage({
      repositoryRoot: repo,
      masterCommit: masterSha,
      devCommit,
      page: 'delete-entities',
      pageUrl: 'tutorials/manage-data/delete-entities',
      fetchRunId: 'run-201',
      promote: { expectedEnNextSha: 'f'.repeat(64) },
    })
    expect(mismatchResult.ok).toBe(false)
    if (!mismatchResult.ok && 'code' in mismatchResult) {
      expect(mismatchResult.code).toBe('PROMOTE_EN_MISMATCH')
    }
  })

  it('enforces strict zh-CN Guides output path isolation and record_id-decoupled routing context', () => {
    expect(resolveLocalizedGuidesOutputPath('tutorials/tools/cli')).toBe(
      'content/zh-CN/guides/tutorials/tools/cli.md',
    )
    expect(resolveLocalizedOutputPath('guides-byoc', 'tutorials/tools/cli')).toBe(
      'content/zh-CN/byoc/tutorials/tools/cli.md',
    )
    expect(() => resolveLocalizedOutputPath('guides-byoc', 'tutorials/home')).toThrow(/externally owned/)
    expect(() => resolveLocalizedGuidesOutputPath('home')).toThrow(/isolation/)
    expect(() => resolveLocalizedGuidesOutputPath('tutorials/home')).toThrow(/externally owned/)

    const baseline = makeTempDir('localized-baseline-')
    writeRel(
      baseline,
      'generated/zh-CN/manifests/localized-pages/guides/active.json',
      JSON.stringify({
        schema_version: 1,
        locale: 'zh-CN',
        group: 'guides',
        pages: [
          {
            page: 'delete-entities',
            page_url: 'tutorials/manage-data/delete-entities',
            feishu_token: 'oldtok',
            anchors: {},
            activated_in: 'run-1',
            last_seen_record_id: 'recOLD',
          },
        ],
      }),
    )

    const active = readLocalizedActiveState(baseline)
    expect(active?.pages[0].last_seen_record_id).toBe('recOLD')

    // Routing succeeds with changed record_id recNEW while page_url matches!
    const ctx = createLocalizedFetchRoutingContext({
      site: 'zh-CN',
      baselineRoot: baseline,
      availablePages: ['delete-entities'],
      records: [
        {
          record_id: 'recNEW',
          placement_type: 'canonical',
          page_url: 'tutorials/manage-data/delete-entities',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/localized-docs/zh-CN/guides/pages/delete-entities',
        },
      ],
    })
    expect(ctx.resolveRoute('tutorials/manage-data/delete-entities')?.kind).toBe('localized-page')
    const nextActive = ctx.computeNextActiveRegistry({ activatedIn: 'run-2' })
    expect(nextActive.pages[0].last_seen_record_id).toBe('recNEW')
    expect(nextActive.pages[0].activated_in).toBe('run-1')

    // Receipt reader rejects symlinks
    symlinkSync('/etc/passwd', join(baseline, 'generated/zh-CN/manifests/localized-pages/guides/delete-entities.json'))
    expect(() => readLocalizedReceipt(baseline, { page: 'delete-entities' })).toThrow(/symlink/)
  })

  it('rejects SHARED_CONFIG_LEGACY_DRIFT when pinned commit contains both config/guides/zh-CN/ and legacy files', async () => {
    const repo = makeTempDir('localized-drift-repo-')
    initGitRepo(repo)
    const devCommit = 'f'.repeat(40)
    writeRel(repo, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))
    writeRel(repo, 'localized-docs/zh-CN/guides/Variables.json', JSON.stringify({ endpoint: 'https://legacy.invalid' }))
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/page.yaml', VALID_PAGE_YAML)
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/delete-entities/source.md', VALID_SOURCE_MD)
    const masterSha = commitAll(repo, 'dual-copy drift commit')

    expect(() => computePinnedLocalizedInputDigests(repo, masterSha, 'delete-entities')).toThrow(/SHARED_CONFIG_LEGACY_DRIFT/)
    const driftResult = await buildLocalizedFetchPage({
      repositoryRoot: repo,
      masterCommit: masterSha,
      devCommit,
      page: 'delete-entities',
      pageUrl: 'tutorials/manage-data/delete-entities',
      fetchRunId: 'run-drift',
    })
    expect(driftResult.ok).toBe(false)
    if (!driftResult.ok && 'code' in driftResult) {
      expect(driftResult.code).toBe('SHARED_CONFIG_LEGACY_DRIFT')
    }
  })

  it('builds clean dual-manual outputs (content/zh-CN/guides and content/zh-CN/byoc) when page.yaml declares publish', async () => {
    const repo = makeTempDir('localized-multi-publish-repo-')
    initGitRepo(repo)
    const devCommit = 'e'.repeat(40)
    writeRel(repo, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))
    writeRel(
      repo,
      'localized-docs/zh-CN/guides/pages/billing-overview/page.yaml',
      `schema_version: 1
mode: zh_only
publish:
  - manual: guides
    path: tutorials/management/billing-overview
  - manual: guides-byoc
    path: tutorials/management/billing-overview
metadata:
  beta: PUBLIC
`,
    )
    writeRel(
      repo,
      'localized-docs/zh-CN/guides/pages/billing-overview/source.md',
      `# 计费概览

<include target="saas">
SaaS 专属计费说明。
</include>

<include target="paas">
BYOC 专属计费说明。
</include>
`,
    )
    const masterSha = commitAll(repo, 'dual-manual zh_only page')

    const result = await buildLocalizedFetchPage({
      repositoryRoot: repo,
      masterCommit: masterSha,
      devCommit,
      page: 'billing-overview',
      pageUrl: 'tutorials/management/billing-overview',
      fetchRunId: 'run-multi-1',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.outputs).toHaveLength(2)
    expect(result.receipt.outputs).toHaveLength(2)

    const saasOut = result.outputs!.find(o => o.manual === 'guides')!
    const byocOut = result.outputs!.find(o => o.manual === 'guides-byoc')!
    expect(saasOut.outputPath).toBe('content/zh-CN/guides/tutorials/management/billing-overview.md')
    expect(byocOut.outputPath).toBe('content/zh-CN/byoc/tutorials/management/billing-overview.md')
    expect(saasOut.mdx).toContain('title: "计费概览 | Cloud"')
    expect(saasOut.mdx).toContain('SaaS 专属计费说明')
    expect(saasOut.mdx).not.toContain('BYOC 专属计费说明')
    expect(byocOut.mdx).toContain('title: "计费概览 | BYOC"')
    expect(byocOut.mdx).toContain('BYOC 专属计费说明')
    expect(byocOut.mdx).not.toContain('SaaS 专属计费说明')
    expect(byocOut.mdx).toContain('beta: PUBLIC')
  })

  it('preserves a legacy Feishu BYOC input when no English Git source exists', async () => {
    const repo = makeTempDir('localized-byoc-default-repo-')
    initGitRepo(repo)
    const devCommit = 'e'.repeat(40)
    writeRel(repo, 'config/guides/zh-CN/Variables.json', JSON.stringify({ endpoint: 'https://cloud.zilliz.com.cn' }))
    writeRel(
      repo,
      'localized-docs/zh-CN/guides/pages/byoc-cloud-only/page.yaml',
      `schema_version: 1
mode: incremental
en_source:
  manual: guides-byoc
  cloud_page: byoc-cloud-only
`,
    )
    writeRel(repo, 'localized-docs/zh-CN/guides/pages/byoc-cloud-only/source.md', VALID_SOURCE_MD)
    writeRel(
      repo,
      'localized-docs/zh-CN/guides/pages/byoc-cloud-only/.baseline.json',
      makeBaselineJson('byoc-cloud-only', VALID_SOURCE_MD, devCommit),
    )
    const masterSha = commitAll(repo, 'guides-byoc default path page')

    const result = await buildLocalizedFetchPage({
      repositoryRoot: repo,
      masterCommit: masterSha,
      devCommit,
      page: 'byoc-cloud-only',
      pageUrl: 'tutorials/byoc/byoc-cloud-only',
      fetchRunId: 'run-byoc-default-1',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.outputPath).toBe('content/zh-CN/byoc/tutorials/byoc/byoc-cloud-only.md')
    expect(result.receipt.output.path).toBe('content/zh-CN/byoc/tutorials/byoc/byoc-cloud-only.md')
    expect(result.mdx).toContain('title: "删除实体 | BYOC"')
  })

  it('preserves metadata.displayed_sidebar: releasesSidebar from page.yaml through buildLocalizedFetchPage', async () => {
    const repo = makeTempDir('localized-releases-sidebar-repo-')
    initGitRepo(repo)
    const devCommit = 'f'.repeat(40)
    writeRel(repo, 'config/guides/zh-CN/Variables.json', '{}')
    writeRel(
      repo,
      'localized-docs/zh-CN/guides/pages/release-notes-2612/page.yaml',
      `schema_version: 1
mode: zh_only
publish:
  - manual: guides
    path: tutorials/get-started/release-notes/release-notes-2612
metadata:
  displayed_sidebar: releasesSidebar
`,
    )
    writeRel(
      repo,
      'localized-docs/zh-CN/guides/pages/release-notes-2612/source.md',
      `# December 2026 Release Notes

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-07**

    </div>

    <div>

        ## Service Accounts\\{#manage-service-accounts}

        Manage service accounts independently.

    </div>

</Grid>
`,
    )
    const masterSha = commitAll(repo, 'release notes with releasesSidebar')

    const result = await buildLocalizedFetchPage({
      repositoryRoot: repo,
      masterCommit: masterSha,
      devCommit,
      page: 'release-notes-2612',
      pageUrl: 'tutorials/get-started/release-notes/release-notes-2612',
      fetchRunId: 'run-releases-1',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.outputPath).toBe('content/zh-CN/guides/tutorials/get-started/release-notes/release-notes-2612.md')
    expect(result.mdx).toContain('displayed_sidebar: releasesSidebar')
    expect(result.mdx).not.toContain('displayed_sidebar: default')
  })
})
