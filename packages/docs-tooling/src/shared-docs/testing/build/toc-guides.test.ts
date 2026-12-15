// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { runBuild } from '../../commands/build'
import {
  createGuidesControlPlaneAdapter,
  detectGuidesControlPlaneSource,
  GUIDES_TOC_INDEX_PATH,
  tocRecordId,
} from '../../adapters/toc-guides'
import { guidesSnapshotPath } from '../../adapters/guides-snapshot'

const roots: string[] = []
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

function tempDir(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  roots.push(dir)
  return dir
}

function put(root: string, rel: string, content: string): void {
  const full = join(root, rel)
  mkdirSync(dirname(full), { recursive: true })
  writeFileSync(full, content, 'utf8')
}

function git(root: string, ...args: string[]): string {
  return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim()
}

function initRepo(root: string): void {
  mkdirSync(root, { recursive: true })
  git(root, 'init', '-q')
  git(root, 'config', 'user.name', 'Test')
  git(root, 'config', 'user.email', 'test@example.test')
}

describe('detectGuidesControlPlaneSource precedence', () => {
  it('enforces explicit option > GUIDES_TOC_SOURCE env > dev snapshot presence > master TOC index', () => {
    const root = tempDir('toc-guides-prec-')
    const repo = join(root, 'master')
    const dev = join(root, 'dev')
    mkdirSync(repo, { recursive: true })
    mkdirSync(dev, { recursive: true })

    // Both absent -> legacy feishu-snapshot fallback
    expect(detectGuidesControlPlaneSource({ repositoryRoot: repo, devRoot: dev, env: {} })).toBe('feishu-snapshot')

    // Only TOC exists (no dev snapshot) -> git-toc
    put(repo, GUIDES_TOC_INDEX_PATH, 'sections:\n  - { group: Get Started, file: get-started.yaml }\n')
    expect(detectGuidesControlPlaneSource({ repositoryRoot: repo, devRoot: dev, env: {} })).toBe('git-toc')

    // CRITICAL: When dev snapshot ALSO exists and neither source nor env is set, stay feishu-snapshot!
    put(dev, guidesSnapshotPath, JSON.stringify({ records: [] }))
    expect(detectGuidesControlPlaneSource({ repositoryRoot: repo, devRoot: dev, env: {} })).toBe('feishu-snapshot')

    // GUIDES_TOC_SOURCE=git overrides existing dev snapshot
    expect(detectGuidesControlPlaneSource({ repositoryRoot: repo, devRoot: dev, env: { GUIDES_TOC_SOURCE: 'git' } })).toBe('git-toc')
    expect(detectGuidesControlPlaneSource({ repositoryRoot: repo, devRoot: dev, env: { GUIDES_TOC_SOURCE: 'feishu' } })).toBe('feishu-snapshot')

    // Explicit source option overrides env
    expect(detectGuidesControlPlaneSource({ source: 'git-toc', repositoryRoot: repo, devRoot: dev, env: { GUIDES_TOC_SOURCE: 'feishu' } })).toBe('git-toc')
    expect(detectGuidesControlPlaneSource({ source: 'feishu-snapshot', repositoryRoot: repo, devRoot: dev, env: { GUIDES_TOC_SOURCE: 'git' } })).toBe('feishu-snapshot')

    // Invalid values throw
    expect(() => detectGuidesControlPlaneSource({ source: 'invalid', env: {} })).toThrow(/Invalid Guides control-plane source/)
    expect(() => detectGuidesControlPlaneSource({ env: { GUIDES_TOC_SOURCE: 'invalid' } })).toThrow(/Invalid GUIDES_TOC_SOURCE/)
  })
})

describe('createGuidesControlPlaneAdapter & shared-docs build in git-toc mode', () => {
  it('loads canonical records from toc/en/guides without guides-uat-last-success.json or active.json', async () => {
    const root = tempDir('toc-guides-adapter-')
    const repo = join(root, 'master')
    const dev = join(root, 'dev')
    mkdirSync(dev, { recursive: true })
    put(repo, 'toc/en/guides/index.yaml', 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n')
    put(repo, 'toc/en/guides/get-started.yaml', [
      'pages:',
      '  - alpha-page',
      '  - { page: beta-next, channel: next }',
      '  - { page: gamma-retire, channel: retire-in-next }',
      '',
    ].join('\n'))
    for (const pageId of ['alpha-page', 'beta-next', 'gamma-retire']) {
      put(repo, `shared-docs/guides/pages/${pageId}/page.yaml`, [
        'schema_version: 1',
        'source:',
        `  file: site/en/${pageId}.md`,
        'publish:',
        '  - manual: guides',
        `    path: tutorials/get-started/${pageId}`,
        '  - manual: guides-byoc',
        `    path: tutorials/get-started/${pageId}`,
        '',
      ].join('\n'))
    }

    const adapter = createGuidesControlPlaneAdapter({ repositoryRoot: repo, devRoot: dev, env: {} })
    expect(adapter.source).toBe('git-toc')
    const records = await adapter.getRecords()
    expect(records.map(r => [r.slug, r.release_channel, r.record_id]).sort()).toEqual([
      ['alpha-page', 'CURRENT', tocRecordId('en', 'alpha-page')],
      ['beta-next', 'NEXT', tocRecordId('en', 'beta-next')],
      ['gamma-retire', 'RETIRE-IN-NEXT', tocRecordId('en', 'gamma-retire')],
    ])

    // Defensive clone: mutating returned records does not corrupt cache
    records[0].slug = 'mutated'
    const second = await adapter.getRecords()
    expect(second.some(r => r.slug === 'mutated')).toBe(false)
  })

  it('builds shared pages and reports RETIRE_DIR_LEFTOVER purely from toc/en/guides and _publication.json', async () => {
    const root = tempDir('toc-guides-build-')
    const upstream = join(root, 'upstream')
    const repo = join(root, 'master')
    const dev = join(root, 'dev')
    const out = join(root, 'out')
    initRepo(upstream)
    put(upstream, 'site/en/userGuide/alpha-page.md', '---\nid: alpha-page.md\ntitle: Alpha Page\nsummary: Alpha summary.\n---\n# Alpha Page\n\nAlpha body.\n')
    put(upstream, 'site/en/userGuide/retired-leftover.md', '---\nid: retired-leftover.md\ntitle: Retired\nsummary: Retired.\n---\n# Retired\n\nRetired body.\n')
    git(upstream, 'add', '.')
    git(upstream, 'commit', '-qm', 'upstream')
    const upstreamSha = git(upstream, 'rev-parse', 'HEAD')
    git(upstream, 'branch', '-M', 'v3.0.x')

    put(repo, 'toc/en/guides/index.yaml', 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n')
    put(repo, 'toc/en/guides/get-started.yaml', 'pages:\n  - alpha-page\n')
    put(repo, 'shared-docs/guides/source.yaml', 'schema_version: 1\nrepository: https://github.com/milvus-io/milvus-docs\ntrack: v3.0.x\n')
    put(repo, 'shared-docs/guides/links.yaml', '{}\n')
    put(repo, 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml', 'schema_version: 1\ngroup_id: code\ndefault: python\nlanguages:\n  - value: python\n    label: Python\n    required: true\n')
    put(repo, 'config/guides/en/Variables.json', '{}\n')
    put(repo, 'config/guides/en/product-names.yaml', 'check:\n  - Milvus\n')
    for (const id of ['alpha-page', 'retired-leftover']) {
      put(repo, `shared-docs/guides/pages/${id}/page.yaml`, [
        'schema_version: 1',
        'source:',
        `  file: site/en/userGuide/${id}.md`,
        'publish:',
        '  - manual: guides',
        `    path: tutorials/get-started/${id}`,
        '',
      ].join('\n'))
      put(repo, `shared-docs/guides/pages/${id}/lock.yaml`, `schema_version: 1\ncurrent: ${upstreamSha}\nnext: ${upstreamSha}\n`)
    }

    // dev has ZERO guides-uat-last-success.json and ZERO active.json; only dev output & _publication.json
    put(dev, 'content/en/guides/tutorials/get-started/alpha-page.mdx', '---\nslug: /alpha-page\nsidebar_label: Alpha Page\nsidebar_position: 1\n---\n# Alpha Page\n')
    put(dev, 'generated/en/manifests/shared-pages/guides/_publication.json', JSON.stringify({
      schema_version: 1,
      retired_pages: [{ page: 'retired-leftover', record: tocRecordId('en', 'retired-leftover') }],
    }))

    let output = ''
    const code = await runBuild(
      { sharedDocs: join(repo, 'shared-docs/guides'), repo: upstream, dev, out },
      chunk => { output += chunk },
      { repositoryRoot: repo },
    )
    expect(code).toBe(0)
    expect(output).toContain('RETIRE_DIR_LEFTOVER')
    expect(output).toContain('retired-leftover')

    // Multi-round Fetch persistence: Round N+1 clears single-round retired_pages but retains cumulative retired_shared_pages
    put(dev, 'generated/en/manifests/shared-pages/guides/_publication.json', JSON.stringify({
      schema_version: 1,
      retired_shared_pages: ['retired-leftover'],
    }))
    let round2Output = ''
    const round2Code = await runBuild(
      { sharedDocs: join(repo, 'shared-docs/guides'), repo: upstream, dev, out: join(root, 'out-round2') },
      chunk => { round2Output += chunk },
      { repositoryRoot: repo },
    )
    expect(round2Code).toBe(0)
    expect(round2Output).toContain('RETIRE_DIR_LEFTOVER')
    expect(round2Output).toContain('retired-leftover')

    // Malformed toc/en/guides/ must NOT be swallowed during RETIRE_DIR_LEFTOVER check (P1-2)
    put(repo, 'toc/en/guides/get-started.yaml', 'pages:\n  - alpha-page\n  - alpha-page\n')
    let malformedOutput = ''
    const malformedCode = await runBuild(
      { sharedDocs: join(repo, 'shared-docs/guides'), repo: upstream, dev, out: join(root, 'out-bad-toc') },
      chunk => { malformedOutput += chunk },
      { repositoryRoot: repo },
    )
    expect(malformedCode).toBe(1)
    expect(malformedOutput).toContain('TOC_DUPLICATE_SLUG')
  })

  it('fails closed with CONFIG_PATH_UNKNOWN when a page is absent from toc/en/guides in git-toc mode', async () => {
    const root = tempDir('toc-guides-missing-')
    const upstream = join(root, 'upstream')
    const repo = join(root, 'master')
    const dev = join(root, 'dev')
    const out = join(root, 'out')
    initRepo(upstream)
    put(upstream, 'site/en/userGuide/unmounted-page.md', '---\nid: unmounted-page.md\ntitle: Unmounted\nsummary: Unmounted.\n---\n# Unmounted\n')
    git(upstream, 'add', '.')
    git(upstream, 'commit', '-qm', 'upstream')
    const upstreamSha = git(upstream, 'rev-parse', 'HEAD')
    git(upstream, 'branch', '-M', 'v3.0.x')

    put(repo, 'toc/en/guides/index.yaml', 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n')
    put(repo, 'toc/en/guides/get-started.yaml', 'pages:\n  - other-cloud-page\n')
    put(repo, 'cloud-docs/guides/pages/other-cloud-page/page.yaml', 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/other-cloud-page\n')
    put(repo, 'cloud-docs/guides/pages/other-cloud-page/source.md', '---\ntitle: Other\n---\n# Other\n')
    put(repo, 'shared-docs/guides/source.yaml', 'schema_version: 1\nrepository: https://github.com/milvus-io/milvus-docs\ntrack: v3.0.x\n')
    put(repo, 'shared-docs/guides/links.yaml', '{}\n')
    put(repo, 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml', 'schema_version: 1\ngroup_id: code\ndefault: python\nlanguages:\n  - value: python\n    label: Python\n    required: true\n')
    put(repo, 'config/guides/en/Variables.json', '{}\n')
    put(repo, 'config/guides/en/product-names.yaml', 'check:\n  - Milvus\n')
    put(repo, 'shared-docs/guides/pages/unmounted-page/page.yaml', 'schema_version: 1\nsource:\n  file: site/en/userGuide/unmounted-page.md\npublish:\n  - manual: guides\n    path: tutorials/get-started/unmounted-page\n')
    put(repo, 'shared-docs/guides/pages/unmounted-page/lock.yaml', `schema_version: 1\ncurrent: ${upstreamSha}\nnext: ${upstreamSha}\n`)
    put(dev, 'content/en/guides/tutorials/get-started/unmounted-page.mdx', '---\nslug: /unmounted-page\nsidebar_label: Unmounted\nsidebar_position: 1\n---\n# Unmounted\n')

    let output = ''
    const code = await runBuild(
      { sharedDocs: join(repo, 'shared-docs/guides'), repo: upstream, dev, out },
      chunk => { output += chunk },
      { repositoryRoot: repo },
    )
    expect(code).toBe(1)
    expect(output).toContain('CONFIG_PATH_UNKNOWN')
  })
})
