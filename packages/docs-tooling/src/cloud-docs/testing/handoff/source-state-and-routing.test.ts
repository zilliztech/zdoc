import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  assertAllowedCloudGuidesOutputPath,
  isAllowedCloudGuidesOutputPath,
  manualForCloudTarget,
  validateCloudHandoffReceipt,
  validateCloudPublicationAuthority,
} from '../../core/handoff/receipt'
import {
  assertCloudFeishuWriteAllowed,
  checkCloudFeishuWriteOwnership,
  computeNextCloudActiveRegistry,
  createCloudRoutingContext,
} from '../../core/handoff/routing'
import {
  classifyCloudSourceRoute,
  validateActiveCloudRegistry,
  validateCloudSnapshotRecord,
} from '../../core/handoff/source-state'
import {
  computeCloudCacheIdentity,
  createCloudFetchRoutingContext,
} from '../../adapters/handoff/routing'

const SHA256_A = 'a'.repeat(64)
const SHA40_A = '1'.repeat(40)
const SHA40_B = '2'.repeat(40)
const tempDirs: string[] = []

function makeTempDir(prefix = 'zdoc-cloud-routing-'): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

function git(cwd: string, args: string[]): string {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).trim()
}

afterEach(() => {
  while (tempDirs.length) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
  }
})

describe('cloud-docs core handoff source-state and routing', () => {
  it('recognizes exact cloud-docs URLs on en and rejects bad paths and zh-CN site', () => {
    const valid = 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster'
    expect(
      classifyCloudSourceRoute(`${valid}/`, {
        site: 'en',
        availablePages: new Set(['create-cluster']),
      }),
    ).toEqual({
      kind: 'cloud-page',
      group: 'guides',
      page: 'create-cluster',
      directory: 'cloud-docs/guides/pages/create-cluster',
      url: `${valid}/`,
    })

    expect(
      classifyCloudSourceRoute(valid, {
        site: 'en',
        availablePages: new Set(['other-page']),
      }),
    ).toMatchObject({ kind: 'invalid', code: 'OWNERSHIP_CONFIG_MISSING' })

    expect(
      classifyCloudSourceRoute(valid, {
        site: 'zh-CN',
        availablePages: new Set(['create-cluster']),
      }),
    ).toMatchObject({ kind: 'invalid', code: 'OWNERSHIP_PATH_MISMATCH' })

    for (const bad of [
      'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/active',
      'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create%2Dcluster',
      'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/../active',
      'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster?foo=1',
      'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/node/pages/create-cluster',
    ]) {
      expect(classifyCloudSourceRoute(bad, { site: 'en' })).toMatchObject({
        kind: 'invalid',
        code: 'OWNERSHIP_PATH_MISMATCH',
      })
    }
  })

  it('enforces page_url primary key, publish override, CLOUD_FEISHU_DUPLICATE, and WP14 guards', () => {
    const active = validateActiveCloudRegistry({
      schema_version: 1,
      locale: 'en',
      group: 'guides',
      pages: [
        {
          page_url: 'tutorials/clusters/create-cluster',
          page: 'create-cluster',
          feishu_doc_token: 'doc-legacy-1',
          feishu_aliases: ['doc-legacy-1', 'wiki-legacy-1'],
          anchors: { 'Before you start': 'before-you-start' },
          last_seen_record_id: 'rec-old',
          record: 'generated/en/manifests/cloud-pages/guides/create-cluster.json',
          outputs: [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }],
        },
      ],
    })

    // Record ID drifted from rec-old -> rec-new, page_url still binds cleanly.
    const clean = createCloudRoutingContext({
      site: 'en',
      active,
      availablePages: new Set(['create-cluster']),
      publishByPageId: new Map([
        ['create-cluster', [{ manual: 'guides-byoc', path: 'tutorials/custom/create-cluster' }]],
      ]),
      records: [
        {
          record_id: 'rec-new',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster',
          slug: 'create-cluster',
          page_url: 'tutorials/clusters/create-cluster',
          targets: ['zilliz.saas'], // ignored in favor of publish
        },
      ],
    })
    expect(clean.errors).toEqual([])
    expect(clean.recordsById.get('rec-new')?.effective_targets).toEqual(['zilliz.paas'])
    expect(clean.recordsById.get('rec-new')?.output_paths).toEqual(['content/en/byoc/tutorials/custom/create-cluster.md'])

    // Reverted back to Feishu link triggers OWNERSHIP_REVERTED
    const reverted = createCloudRoutingContext({
      site: 'en',
      active,
      records: [
        {
          record_id: 'rec-reverted',
          placement_type: 'canonical',
          doc_link: 'https://zilliz.feishu.cn/wiki/wiki-legacy-1',
          slug: 'create-cluster',
          page_url: 'tutorials/clusters/create-cluster',
        },
      ],
    })
    expect(reverted.errors.map(e => e.code)).toContain('OWNERSHIP_REVERTED')

    // Dual-source duplicate on page_url
    const dupPageUrl = createCloudRoutingContext({
      site: 'en',
      availablePages: new Set(['create-cluster']),
      publishByPageId: new Map([
        ['create-cluster', [{ manual: 'guides', path: 'tutorials/custom/create-cluster' }]],
      ]),
      records: [
        {
          record_id: 'rec-cloud',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster',
          slug: 'create-cluster',
          page_url: 'tutorials/clusters/create-cluster',
        },
        {
          record_id: 'rec-feishu',
          placement_type: 'canonical',
          doc_link: 'https://zilliz.feishu.cn/wiki/wiki-other',
          slug: 'other-slug',
          page_url: 'tutorials/clusters/create-cluster',
          targets: ['zilliz.paas'],
        },
      ],
    })
    expect(dupPageUrl.errors.map(e => e.code)).toContain('CLOUD_FEISHU_DUPLICATE')

    // Dual-source duplicate on publish path vs Feishu page_url output path
    const dupPublishPath = createCloudRoutingContext({
      site: 'en',
      availablePages: new Set(['create-cluster']),
      publishByPageId: new Map([
        ['create-cluster', [{ manual: 'guides', path: 'tutorials/clusters/legacy-path' }]],
      ]),
      records: [
        {
          record_id: 'rec-cloud',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster',
          slug: 'create-cluster',
          page_url: 'tutorials/clusters/new-url',
        },
        {
          record_id: 'rec-feishu',
          placement_type: 'canonical',
          doc_link: 'https://zilliz.feishu.cn/wiki/wiki-other',
          slug: 'legacy-path',
          page_url: 'tutorials/clusters/legacy-path',
          targets: ['zilliz.saas'],
        },
      ],
    })
    expect(dupPublishPath.errors.map(e => e.code)).toContain('CLOUD_FEISHU_DUPLICATE')

    // WP14 guards: block write by page_url, token, frontmatter token, and claimed output path
    expect(
      checkCloudFeishuWriteOwnership({ active, pageUrl: 'tutorials/clusters/create-cluster' }),
    ).toMatchObject({ allowed: false, code: 'OWNERSHIP_WRITE_DENIED' })
    expect(
      checkCloudFeishuWriteOwnership({ active, token: 'wiki-legacy-1' }),
    ).toMatchObject({ allowed: false, code: 'OWNERSHIP_WRITE_DENIED' })
    expect(
      checkCloudFeishuWriteOwnership({ active, existingFrontMatterToken: 'cloud-create-cluster' }),
    ).toMatchObject({ allowed: false, code: 'OWNERSHIP_WRITE_DENIED' })
    expect(() =>
      assertCloudFeishuWriteAllowed({
        active,
        outputPaths: ['content/en/byoc/tutorials/custom/create-cluster.md'],
      }),
    ).toThrow(/OWNERSHIP_WRITE_DENIED|claimed by cloud page/)
  })

  it('validates output path boundaries, receipts, publication authority, and next active registry', () => {
    expect(isAllowedCloudGuidesOutputPath('content/en/guides/tutorials/foo.md')).toBe(true)
    expect(isAllowedCloudGuidesOutputPath('content/en/byoc/tutorials/foo.md')).toBe(true)
    for (const forbidden of [
      'content/en/guides/home.md',
      'content/en/guides/reference/api.md',
      'content/zh-CN/guides/tutorials/foo.md',
      'i18n/ja-JP/docusaurus-plugin-content-docs/current/foo.md',
      'content/en/guides/../byoc/foo.md',
    ]) {
      expect(isAllowedCloudGuidesOutputPath(forbidden)).toBe(false)
      expect(() => assertAllowedCloudGuidesOutputPath(forbidden)).toThrow()
    }

    const receipt = validateCloudHandoffReceipt(
      {
        schema_version: 1,
        page_id: 'create-cluster',
        master_sha: SHA40_A,
        dev_commit: SHA40_B,
        channel: null,
        source_sha256: SHA256_A,
        shared_config_sha256: SHA256_A,
        outputs: [
          {
            manual: 'guides',
            path: 'content/en/guides/tutorials/create-cluster.md',
            sha256: SHA256_A,
            channels: {
              current_sha256: SHA256_A,
              next_sha256: SHA256_A,
            },
          },
        ],
        legacy_feishu_doc_token: 'doc-legacy-1',
      },
      'create-cluster',
      [{ manual: 'guides', path: 'tutorials/create-cluster' }],
    )
    expect(receipt.page_id).toBe('create-cluster')

    const pub = validateCloudPublicationAuthority({
      schema_version: 1,
      locale: 'en',
      group: 'guides',
      master_commit: SHA40_A,
      dev_baseline_commit: SHA40_B,
      cache_eligible: true,
      pages: [
        {
          page_url: 'tutorials/clusters/create-cluster',
          page: 'create-cluster',
          status: 'published',
          record: 'generated/en/manifests/cloud-pages/guides/create-cluster.json',
          outputs: [
            {
              manual: 'guides',
              path: 'content/en/guides/tutorials/create-cluster.md',
              sha256: SHA256_A,
            },
          ],
          inputs_sha256: SHA256_A,
        },
      ],
    })
    expect(pub.pages).toHaveLength(1)

    const snap = validateCloudSnapshotRecord({
      record_id: 'rec-1',
      source_kind: 'cloud-page',
      cloud_page: {
        group: 'guides',
        page: 'create-cluster',
        page_url: 'tutorials/clusters/create-cluster',
        record: 'generated/en/manifests/cloud-pages/guides/create-cluster.json',
        inputs_sha256: SHA256_A,
        publish: [{ manual: 'guides', path: 'tutorials/create-cluster' }],
      },
    })
    expect(snap.publish).toEqual([{ manual: 'guides', path: 'tutorials/create-cluster' }])

    const nextActive = computeNextCloudActiveRegistry({
      previousActive: null,
      previousRecords: [
        {
          record_id: 'rec-old',
          page_url: 'tutorials/clusters/create-cluster',
          doc_token: 'doc-1',
          node_token: 'node-1',
        },
      ],
      entries: [
        {
          page_url: 'tutorials/clusters/create-cluster',
          page: 'create-cluster',
          record_id: 'rec-new',
          anchors: { Overview: 'overview' },
          publish: [{ manual: 'guides', path: 'tutorials/create-cluster' }],
        },
      ],
    })
    expect(nextActive.pages[0]).toMatchObject({
      page: 'create-cluster',
      feishu_doc_token: 'doc-1',
      feishu_aliases: ['doc-1', 'node-1'],
      last_seen_record_id: 'rec-new',
      anchors: { Overview: 'overview' },
    })
  })

  it('reads pinned masterCommit Git objects for routing and cache identity without reading dirty worktree', () => {
    const repo = makeTempDir()
    git(repo, ['init', '-b', 'master'])
    git(repo, ['config', 'user.email', 'test@example.com'])
    git(repo, ['config', 'user.name', 'Test'])

    mkdirSync(join(repo, 'config/guides/en/fragments'), { recursive: true })
    writeFileSync(join(repo, 'config/guides/en/Variables.json'), JSON.stringify({ CLOUD_NAME: 'Zilliz Cloud' }))
    writeFileSync(join(repo, 'config/guides/en/fragments/note.md'), 'Pinned fragment v1\n')
    mkdirSync(join(repo, 'cloud-docs/guides/pages/hello-cloud'), { recursive: true })
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/hello-cloud/page.yaml'),
      'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/hello-cloud\n',
    )
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/hello-cloud/source.md'),
      '---\ntitle: Hello Cloud\nsummary: Intro\n---\n\n# Hello Cloud\n\nBody v1\n',
    )
    git(repo, ['add', '.'])
    git(repo, ['commit', '-m', 'v1'])
    const commit1 = git(repo, ['rev-parse', 'HEAD'])

    // Dirty the worktree without committing
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/hello-cloud/page.yaml'),
      'schema_version: 1\npublish:\n  - manual: guides-byoc\n    path: tutorials/dirty-only\n',
    )

    const ctx1 = createCloudFetchRoutingContext({
      repositoryRoot: repo,
      baselineRoot: repo,
      masterCommit: commit1,
      site: 'en',
      records: [
        {
          record_id: 'rec-1',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/hello-cloud',
          slug: 'hello-cloud',
          page_url: 'tutorials/hello-cloud',
        },
      ],
    })
    expect(ctx1.routing.errors).toEqual([])
    expect(ctx1.routing.recordsById.get('rec-1')?.effective_targets).toEqual(['zilliz.saas'])
    const digest1 = ctx1.routing.cloudInputsByPageUrl.get('tutorials/hello-cloud')!.inputs_sha256!

    // Update fragment and commit as commit2 -> cache digest must change even with identical Feishu table!
    writeFileSync(join(repo, 'config/guides/en/fragments/note.md'), 'Pinned fragment v2\n')
    git(repo, ['add', '.'])
    git(repo, ['commit', '-m', 'v2'])
    const commit2 = git(repo, ['rev-parse', 'HEAD'])

    const ctx2 = createCloudFetchRoutingContext({
      repositoryRoot: repo,
      baselineRoot: repo,
      masterCommit: commit2,
      site: 'en',
      records: [
        {
          record_id: 'rec-1',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/hello-cloud',
          slug: 'hello-cloud',
          page_url: 'tutorials/hello-cloud',
        },
      ],
    })
    const digest2 = computeCloudCacheIdentity({
      page: 'hello-cloud',
      pageUrl: 'tutorials/hello-cloud',
      pinnedInput: ctx2.pinned.byPageId.get('hello-cloud')!,
    }).inputsSha256
    expect(digest2).not.toBe(digest1)
  })

  it('normalizes cloud target aliases and checks slug collisions using route.page', () => {
    expect(manualForCloudTarget('saas')).toBe('guides')
    expect(manualForCloudTarget('zilliz.saas')).toBe('guides')
    expect(manualForCloudTarget('paas')).toBe('guides-byoc')
    expect(manualForCloudTarget('byoc')).toBe('guides-byoc')
    expect(manualForCloudTarget('zilliz.byoc')).toBe('guides-byoc')
    expect(manualForCloudTarget('zilliz.paas')).toBe('guides-byoc')

    const dup = createCloudRoutingContext({
      site: 'en',
      availablePages: ['create-cluster'],
      publishByPageId: new Map([
        ['create-cluster', [{ manual: 'guides', path: 'get-started/create-cluster' }]],
      ]),
      records: [
        {
          record_id: 'rec-cloud',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster',
          slug: 'legacy-feishu-slug',
          page_url: 'tutorials/clusters/create-cluster',
        },
        {
          record_id: 'rec-feishu',
          placement_type: 'canonical',
          doc_link: 'https://example.feishu.cn/wiki/feishu-dup',
          slug: 'create-cluster',
          page_url: 'tutorials/other/other-page',
          targets: ['saas'],
        },
      ],
    })
    expect(dup.errors.some(e => e.code === 'CLOUD_FEISHU_DUPLICATE' && /slug/i.test(e.message))).toBe(true)
  })

  it('merges pending legacy aliases and reports conflicts for cut-over bootstrap', () => {
    const pending = createCloudRoutingContext({
      site: 'en',
      availablePages: new Set(['create-cluster']),
      publishByPageId: new Map([
        ['create-cluster', [{ manual: 'guides', path: 'tutorials/custom/create-cluster' }]],
      ]),
      records: [
        {
          record_id: 'rec-cut',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster',
          slug: 'create-cluster',
          page_url: 'tutorials/clusters/create-cluster',
        },
      ],
      pendingLegacyAliases: new Map([['wiki-pending-1', 'tutorials/clusters/create-cluster']]),
    })
    expect(pending.errors).toEqual([])
    expect(pending.aliasesByToken.get('wiki-pending-1')).toBe('tutorials/clusters/create-cluster')

    const active = validateActiveCloudRegistry({
      schema_version: 1,
      locale: 'en',
      group: 'guides',
      pages: [
        {
          page_url: 'tutorials/clusters/create-cluster',
          page: 'create-cluster',
          feishu_doc_token: 'doc-legacy-1',
          feishu_aliases: ['doc-legacy-1'],
          anchors: {},
          last_seen_record_id: 'rec-old',
          record: 'generated/en/manifests/cloud-pages/guides/create-cluster.json',
        },
      ],
    })
    const conflicting = createCloudRoutingContext({
      site: 'en',
      active,
      records: [],
      pendingLegacyAliases: new Map([['doc-legacy-1', 'tutorials/other/url']]),
    })
    expect(conflicting.errors.map(e => e.code)).toContain('CLOUD_PENDING_ALIAS_CONFLICT')
    expect(conflicting.aliasesByToken.get('doc-legacy-1')).toBe('tutorials/clusters/create-cluster')

    // An identical pending claim under an active owner is a no-op, not a conflict.
    const identical = createCloudRoutingContext({
      site: 'en',
      active,
      records: [],
      pendingLegacyAliases: new Map([['doc-legacy-1', 'tutorials/clusters/create-cluster']]),
    })
    expect(identical.errors).toEqual([])
    expect(identical.aliasesByToken.get('doc-legacy-1')).toBe('tutorials/clusters/create-cluster')

    const ambiguous = createCloudRoutingContext({
      site: 'en',
      records: [],
      pendingLegacyAliasConflicts: [{ token: 'wiki-pending-1', page_urls: ['tutorials/a/x', 'tutorials/b/y'] }],
    })
    expect(ambiguous.errors.map(e => e.code)).toContain('CLOUD_PENDING_ALIAS_CONFLICT')
  })

  it('derives pending legacy aliases from pinned page.yaml so cut-over refs resolve before activation', () => {
    const repo = makeTempDir()
    git(repo, ['init', '-b', 'master'])
    git(repo, ['config', 'user.email', 'test@example.com'])
    git(repo, ['config', 'user.name', 'Test'])

    mkdirSync(join(repo, 'config/guides/en/fragments'), { recursive: true })
    writeFileSync(join(repo, 'config/guides/en/Variables.json'), JSON.stringify({ CLOUD_NAME: 'Zilliz Cloud' }))
    writeFileSync(join(repo, 'config/guides/en/fragments/note.md'), 'Pinned fragment\n')
    mkdirSync(join(repo, 'cloud-docs/guides/pages/pending-page'), { recursive: true })
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/pending-page/page.yaml'),
      'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/pending-page\nlegacy_feishu:\n  doc_token: "wiki-not-yet-active"\n  migrated_from_dev_sha: "0000000000000000000000000000000000000000"\n',
    )
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/pending-page/source.md'),
      '---\ntitle: Pending Page\nsummary: Intro\n---\n\n# Pending Page\n\nBody\n',
    )
    git(repo, ['add', '.'])
    git(repo, ['commit', '-m', 'v1'])
    const commit = git(repo, ['rev-parse', 'HEAD'])

    const cutOverRecord = {
      record_id: 'rec-cut-1',
      placement_type: 'canonical',
      doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/pending-page',
      slug: 'pending-page',
      page_url: 'tutorials/pending-page',
    }
    const ctx = createCloudFetchRoutingContext({
      repositoryRoot: repo,
      baselineRoot: repo,
      masterCommit: commit,
      site: 'en',
      records: [cutOverRecord],
    })
    expect(ctx.routing.errors).toEqual([])
    expect(ctx.routing.aliasesByToken.get('wiki-not-yet-active')).toBe('tutorials/pending-page')

    // A non-canonical record must not mint a pending alias claim.
    const refOnly = createCloudFetchRoutingContext({
      repositoryRoot: repo,
      baselineRoot: repo,
      masterCommit: commit,
      site: 'en',
      records: [{ ...cutOverRecord, record_id: 'rec-ref-1', placement_type: 'ref' }],
    })
    expect(refOnly.routing.aliasesByToken.has('wiki-not-yet-active')).toBe(false)
  })

  it('reports a pending alias conflict when two pinned pages share one legacy token', () => {
    const repo = makeTempDir()
    git(repo, ['init', '-b', 'master'])
    git(repo, ['config', 'user.email', 'test@example.com'])
    git(repo, ['config', 'user.name', 'Test'])

    mkdirSync(join(repo, 'config/guides/en/fragments'), { recursive: true })
    writeFileSync(join(repo, 'config/guides/en/Variables.json'), JSON.stringify({ CLOUD_NAME: 'Zilliz Cloud' }))
    writeFileSync(join(repo, 'config/guides/en/fragments/note.md'), 'Pinned fragment\n')
    for (const [page, path] of [['conflict-a', 'tutorials/conflict-a'], ['conflict-b', 'tutorials/conflict-b']] as const) {
      mkdirSync(join(repo, `cloud-docs/guides/pages/${page}`), { recursive: true })
      writeFileSync(
        join(repo, `cloud-docs/guides/pages/${page}/page.yaml`),
        `schema_version: 1\npublish:\n  - manual: guides\n    path: ${path}\nlegacy_feishu:\n  doc_token: "wiki-shared-token"\n  migrated_from_dev_sha: "0000000000000000000000000000000000000000"\n`,
      )
      writeFileSync(
        join(repo, `cloud-docs/guides/pages/${page}/source.md`),
        `---\ntitle: ${page}\nsummary: Intro\n---\n\n# ${page}\n\nBody\n`,
      )
    }
    git(repo, ['add', '.'])
    git(repo, ['commit', '-m', 'v1'])
    const commit = git(repo, ['rev-parse', 'HEAD'])

    const ctx = createCloudFetchRoutingContext({
      repositoryRoot: repo,
      baselineRoot: repo,
      masterCommit: commit,
      site: 'en',
      records: [
        {
          record_id: 'rec-a',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/conflict-a',
          slug: 'conflict-a',
          page_url: 'tutorials/conflict-a',
        },
        {
          record_id: 'rec-b',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/conflict-b',
          slug: 'conflict-b',
          page_url: 'tutorials/conflict-b',
        },
      ],
    })
    expect(ctx.routing.errors.map(e => e.code)).toContain('CLOUD_PENDING_ALIAS_CONFLICT')
    expect(ctx.routing.aliasesByToken.has('wiki-shared-token')).toBe(false)
  })
})
