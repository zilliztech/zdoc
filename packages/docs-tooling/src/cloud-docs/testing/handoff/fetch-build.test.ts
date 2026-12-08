import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { buildCloudFetchPage } from '../../adapters/handoff/fetch-build'
import { createCloudFetchRoutingContext } from '../../adapters/handoff/routing'
import { buildZdocSiteIndex } from '../../adapters/zdoc-site-index'

const tempDirs: string[] = []

function makeTempDir(prefix = 'zdoc-cloud-build-'): string {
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

describe('cloud-docs fetch-build adapter', () => {
  it('compiles pinned masterCommit source with navigation frontmatter, fragments, and zero local images', async () => {
    const repo = makeTempDir()
    git(repo, ['init', '-b', 'master'])
    git(repo, ['config', 'user.email', 'test@example.com'])
    git(repo, ['config', 'user.name', 'Test'])

    mkdirSync(join(repo, 'config/guides/en/fragments'), { recursive: true })
    writeFileSync(
      join(repo, 'config/guides/en/Variables.json'),
      JSON.stringify({ CLOUD_PRODUCT: 'Zilliz Cloud' }),
    )
    writeFileSync(
      join(repo, 'config/guides/en/fragments/prereq.md'),
      'Ensure you have an account on {{var.CLOUD_PRODUCT}}.\n',
    )
    mkdirSync(join(repo, 'cloud-docs/guides/pages/create-cluster'), { recursive: true })
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/create-cluster/page.yaml'),
      [
        'schema_version: 1',
        'legacy_feishu:',
        '  doc_token: doc-legacy-abc',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/clusters/create-cluster',
        '  - manual: guides-byoc',
        '    path: tutorials/byoc-custom/create-cluster',
        '',
      ].join('\n'),
    )
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/create-cluster/source.md'),
      [
        '---',
        'title: Create Cluster',
        'summary: How to create a cluster.',
        '---',
        '',
        '# Create Cluster',
        '',
        '{{fragments/prereq.md}}',
        '',
        '## Cluster Steps',
        '',
        '![diagram](https://zdoc-images.s3.us-west-2.amazonaws.com/cluster.png)',
        '',
      ].join('\n'),
    )
    git(repo, ['add', '.'])
    git(repo, ['commit', '-m', 'seed'])
    const masterSha = git(repo, ['rev-parse', 'HEAD'])

    // Dirty local worktree must NOT be read by fetch-build
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/create-cluster/source.md'),
      '---\ntitle: Dirty\nsummary: Dirty\n---\n\n# Dirty\n\nShould not appear\n',
    )

    const { routing, pinned } = createCloudFetchRoutingContext({
      repositoryRoot: repo,
      baselineRoot: repo,
      masterCommit: masterSha,
      site: 'en',
      records: [
        {
          record_id: 'rec-1',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/create-cluster',
          slug: 'create-cluster',
          page_url: 'tutorials/clusters/create-cluster',
        },
      ],
    })
    expect(routing.errors).toEqual([])

    const siteIndex = await buildZdocSiteIndex({
      repositoryRoot: repo,
      devRoot: repo,
      includeSharedDocs: false,
    })

    const result = await buildCloudFetchPage({
      repositoryRoot: repo,
      devRoot: repo,
      pageId: 'create-cluster',
      pageUrl: 'tutorials/clusters/create-cluster',
      pinnedInput: pinned.byPageId.get('create-cluster')!,
      configTexts: pinned.configTexts,
      masterSha,
      devCommit: masterSha,
      channel: 'next',
      navigation: {
        sidebar_label: 'Provision Cluster',
        sidebar_position: 3,
      },
      siteIndex,
    })

    if (result.ok === false) throw new Error(result.message)
    expect(result.ok).toBe(true)
    expect(result.outputs.map(o => o.devOutputPath)).toEqual([
      'content/en/guides/tutorials/clusters/create-cluster.md',
      'content/en/byoc/tutorials/byoc-custom/create-cluster.md',
    ])
    for (const out of result.outputs) {
      expect(out.mdx).toContain('Zilliz Cloud')
      expect(out.mdx).not.toContain('Should not appear')
      expect(out.mdx).toContain('token: cloud-create-cluster')
      expect(out.mdx).toContain('sidebar_label: "Provision Cluster"')
      expect(out.mdx).toContain('sidebar_position: 3')
      expect(out.mdx).toContain('channel: next')
      expect(createHash('sha256').update(out.mdx, 'utf8').digest('hex')).toBe(out.sha256)
    }
    expect(result.receipt.legacy_feishu_doc_token).toBe('doc-legacy-abc')
    expect(result.anchors['Cluster Steps']).toBe('cluster-steps')
  })

  it('rejects binary image files or local relative images in pinned cloud page directory', async () => {
    const repo = makeTempDir()
    git(repo, ['init', '-b', 'master'])
    git(repo, ['config', 'user.email', 'test@example.com'])
    git(repo, ['config', 'user.name', 'Test'])

    mkdirSync(join(repo, 'config/guides/en'), { recursive: true })
    writeFileSync(join(repo, 'config/guides/en/Variables.json'), '{}')
    mkdirSync(join(repo, 'cloud-docs/guides/pages/bad-image'), { recursive: true })
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/bad-image/page.yaml'),
      'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/bad-image\n',
    )
    writeFileSync(
      join(repo, 'cloud-docs/guides/pages/bad-image/source.md'),
      '---\ntitle: Bad\nsummary: Bad\n---\n\n# Bad\n\n![local](./local.png)\n',
    )
    writeFileSync(join(repo, 'cloud-docs/guides/pages/bad-image/local.png'), 'not-a-real-png')
    git(repo, ['add', '.'])
    git(repo, ['commit', '-m', 'seed'])
    const masterSha = git(repo, ['rev-parse', 'HEAD'])

    const { pinned } = createCloudFetchRoutingContext({
      repositoryRoot: repo,
      baselineRoot: repo,
      masterCommit: masterSha,
      site: 'en',
      records: [
        {
          record_id: 'rec-bad',
          placement_type: 'canonical',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/bad-image',
          slug: 'bad-image',
          page_url: 'tutorials/bad-image',
        },
      ],
    })

    const result = await buildCloudFetchPage({
      repositoryRoot: repo,
      devRoot: repo,
      pageId: 'bad-image',
      pageUrl: 'tutorials/bad-image',
      pinnedInput: pinned.byPageId.get('bad-image')!,
      configTexts: pinned.configTexts,
      masterSha,
    })

    expect(result.ok).toBe(false)
    if (result.ok === false) {
      expect(result.errors.some(e => e.code === 'CLOUD_LOCAL_IMAGE_FORBIDDEN')).toBe(true)
    }
  })
})
