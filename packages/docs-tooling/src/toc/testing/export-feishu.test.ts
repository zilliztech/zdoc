// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { compileToc } from '../core/compile.ts'
import {
  exportFeishuToToc,
  extractReleaseNotesFromSidebar,
  pruneEmptyCategories,
  spliceZhToolsSidebar,
} from '../core/export-feishu.ts'
import { parseTocIndexYaml, parseTocSectionYaml } from '../core/schema.ts'
import type { SidebarItem, TocPageInventory, TocSectionDocument, TocTreeDocument } from '../core/types.ts'
import { validateToc } from '../core/validate.ts'

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize)
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    return Object.fromEntries(
      Object.keys(record)
        .sort()
        .map(key => [key, canonicalize(record[key])]),
    )
  }
  return value
}

function roundTripFromSerialized(
  site: 'en' | 'zh-CN',
  files: ReadonlyMap<string, string>,
  inventory: TocPageInventory,
) {
  const indexText = files.get('index.yaml')!
  const parsedIndex = parseTocIndexYaml(indexText, { site })
  expect('index' in parsedIndex, JSON.stringify(parsedIndex)).toBe(true)
  if (!('index' in parsedIndex)) throw new Error('index parse failed')

  const sections = new Map<string, TocSectionDocument>()
  const extraSidebars = new Map<string, TocSectionDocument>()
  const extraFile = parsedIndex.index.extra_sidebars?.releasesSidebar?.file

  for (const [file, text] of files) {
    if (file === 'index.yaml') continue
    const parsed = parseTocSectionYaml(file, text, { site })
    expect('section' in parsed, `${file}: ${JSON.stringify(parsed)}`).toBe(true)
    if (!('section' in parsed)) throw new Error(`${file} parse failed`)
    if (file === extraFile) extraSidebars.set(file, parsed.section)
    else sections.set(file, parsed.section)
  }

  const tree: TocTreeDocument = {
    site,
    index: parsedIndex.index,
    sections,
    extraSidebars,
    allYamlFiles: [...files.keys()].sort(),
  }

  const validation = validateToc({ tree, inventory })
  expect(validation.errors).toEqual([])
  expect(validation.ok).toBe(true)

  return compileToc({ tree, inventory })
}

describe('toc export-feishu baseline exporter', () => {
  it('exports EN sidebars with Deployment first, Release notes extracted, and per-target order/label divergence at 0-diff', () => {
    const guidesSidebar: SidebarItem[] = [
      {
        type: 'category',
        label: 'Get Started',
        key: 'category:tutorials/get-started',
        items: [
          {
            type: 'doc',
            id: 'tutorials/get-started/quick-start',
            label: 'Quickstart',
            key: 'doc:tutorials/get-started/quick-start',
          },
          {
            type: 'category',
            label: 'Release notes',
            key: 'category:tutorials/get-started/release-notes',
            items: [
              {
                type: 'doc',
                id: 'tutorials/get-started/release-notes/release-notes-2612',
                label: 'Dec, 2026',
                key: 'doc:tutorials/get-started/release-notes/release-notes-2612',
              },
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Development',
        key: 'category:tutorials/development',
        items: [
          {
            type: 'category',
            label: 'Storage Integration',
            key: 'category:tutorials/development/storage-integration',
            items: [
              {
                type: 'doc',
                id: 'tutorials/development/storage-integration/integrate-aws',
                label: 'AWS S3',
                key: 'doc:tutorials/development/storage-integration/integrate-aws',
              },
              {
                type: 'doc',
                id: 'tutorials/development/storage-integration/integrate-gcp',
                label: 'GCP',
                key: 'doc:tutorials/development/storage-integration/integrate-gcp',
              },
              {
                type: 'doc',
                id: 'tutorials/development/storage-integration/integrate-azure',
                label: 'Azure',
                key: 'doc:tutorials/development/storage-integration/integrate-azure',
              },
            ],
          },
          {
            type: 'link',
            href: '/docs/integrate-aws',
            label: 'Integrate with AWS S3',
            key: 'ref:tutorials/development/integrate-aws',
          },
        ],
      },
      {
        type: 'category',
        label: 'Solution',
        key: 'category:tutorials/solution',
        items: [
          {
            type: 'doc',
            id: 'tutorials/solution/rag-pipeline',
            label: 'RAG Pipeline',
            key: 'doc:tutorials/solution/rag-pipeline',
          },
        ],
      },
    ]

    const guidesByocSidebar: SidebarItem[] = [
      {
        type: 'category',
        label: 'Deployment',
        key: 'category:tutorials/deployment',
        items: [
          {
            type: 'doc',
            id: 'tutorials/deployment/byoc-intro',
            label: 'BYOC Overview',
            key: 'doc:tutorials/deployment/byoc-intro',
          },
        ],
      },
      {
        type: 'category',
        label: 'Get Started',
        key: 'category:tutorials/get-started',
        items: [
          {
            type: 'doc',
            id: 'tutorials/get-started/quick-start',
            label: 'Quickstart',
            key: 'doc:tutorials/get-started/quick-start',
          },
          {
            type: 'category',
            label: 'Release notes',
            key: 'category:tutorials/get-started/release-notes',
            items: [],
          },
        ],
      },
      {
        type: 'category',
        label: 'Development',
        key: 'category:tutorials/development',
        items: [
          {
            type: 'category',
            label: 'Storage Integration',
            key: 'category:tutorials/development/storage-integration',
            // Divergent order: Azure before GCP on BYOC!
            items: [
              {
                type: 'doc',
                id: 'tutorials/development/storage-integration/integrate-aws',
                label: 'AWS S3',
                key: 'doc:tutorials/development/storage-integration/integrate-aws',
              },
              {
                type: 'doc',
                id: 'tutorials/development/storage-integration/integrate-azure',
                label: 'Azure',
                key: 'doc:tutorials/development/storage-integration/integrate-azure',
              },
              {
                type: 'doc',
                id: 'tutorials/development/storage-integration/integrate-gcp',
                label: 'GCP',
                key: 'doc:tutorials/development/storage-integration/integrate-gcp',
              },
            ],
          },
          // Divergent label on BYOC!
          {
            type: 'link',
            href: '/docs/byoc/integrate-aws',
            label: 'Integrate with Amazon S3',
            key: 'ref:tutorials/development/integrate-aws',
          },
        ],
      },
    ]

    const inventory: TocPageInventory = {
      site: 'en',
      pages: new Map([
        ['byoc-intro', { pageId: 'byoc-intro', owner: 'cloud-docs', publish: [{ manual: 'guides-byoc', path: 'tutorials/deployment/byoc-intro' }], title: 'BYOC Overview', defaultLabel: 'BYOC Overview' }],
        ['quick-start', { pageId: 'quick-start', owner: 'cloud-docs', publish: [{ manual: 'guides', path: 'tutorials/get-started/quick-start' }, { manual: 'guides-byoc', path: 'tutorials/get-started/quick-start' }], title: 'Quickstart', defaultLabel: 'Quickstart' }],
        ['release-notes-2612', { pageId: 'release-notes-2612', owner: 'cloud-docs', publish: [{ manual: 'guides', path: 'tutorials/get-started/release-notes/release-notes-2612' }], title: 'December 2026 Release Notes', defaultLabel: 'December 2026 Release Notes' }],
        ['integrate-aws', { pageId: 'integrate-aws', owner: 'cloud-docs', publish: [{ manual: 'guides', path: 'tutorials/development/storage-integration/integrate-aws' }, { manual: 'guides-byoc', path: 'tutorials/development/storage-integration/integrate-aws' }], title: 'AWS S3', defaultLabel: 'AWS S3' }],
        ['integrate-gcp', { pageId: 'integrate-gcp', owner: 'cloud-docs', publish: [{ manual: 'guides', path: 'tutorials/development/storage-integration/integrate-gcp' }, { manual: 'guides-byoc', path: 'tutorials/development/storage-integration/integrate-gcp' }], title: 'GCP', defaultLabel: 'GCP' }],
        ['integrate-azure', { pageId: 'integrate-azure', owner: 'cloud-docs', publish: [{ manual: 'guides', path: 'tutorials/development/storage-integration/integrate-azure' }, { manual: 'guides-byoc', path: 'tutorials/development/storage-integration/integrate-azure' }], title: 'Azure', defaultLabel: 'Azure' }],
        ['rag-pipeline', { pageId: 'rag-pipeline', owner: 'cloud-docs', publish: [{ manual: 'guides', path: 'tutorials/solution/rag-pipeline' }], title: 'RAG Pipeline', defaultLabel: 'RAG Pipeline' }],
      ]),
    }

    const exported = exportFeishuToToc({
      site: 'en',
      guidesSidebar,
      guidesByocSidebar,
      inventory,
    })

    // Verify index.yaml places Deployment first (paas) and Solution last (saas)
    expect(exported.tree.index.sections.map(s => s.group)).toEqual([
      'Deployment',
      'Get Started',
      'Development',
      'Solution',
    ])
    expect(exported.tree.index.sections[0].targets).toEqual(['paas'])
    expect(exported.tree.index.sections[3].targets).toEqual(['saas'])
    // Comma label in releases.yaml must be safely quoted in flow mapping
    expect(exported.files.get('releases.yaml')).toContain('"Dec, 2026"')
    // Regular matching pages fold to shorthand
    expect(exported.files.get('get-started.yaml')).toContain('  - quick-start\n')
    // Redundant default link keys (both extracted Release notes and shortcut ref:) are omitted in YAML
    expect(exported.files.get('get-started.yaml')).not.toContain('key: link:tutorials/get-started/release-notes')
    expect(exported.files.get('development.yaml')).not.toContain('key: ref:tutorials/development/integrate-aws')

    // Full YAML serialize -> parse -> validate -> compile round-trip
    const compiled = roundTripFromSerialized('en', exported.files, inventory)

    const expectedEnSaas = extractReleaseNotesFromSidebar('en', pruneEmptyCategories(guidesSidebar))
    const expectedEnByoc = pruneEmptyCategories(guidesByocSidebar)
    expect(canonicalize(compiled.guidesSidebar)).toEqual(canonicalize(expectedEnSaas.transformed))
    expect(canonicalize(compiled.guidesByocSidebar)).toEqual(canonicalize(expectedEnByoc))
    expect(canonicalize(compiled.releasesSidebar)).toEqual(canonicalize(expectedEnSaas.releasesItems))
  })

  it('merges zh-CN tools.sidebar.js at index 4, preserves product-architecture/solutions keys, and extracts 版本说明书', () => {
    const guidesSidebar: SidebarItem[] = [
      {
        type: 'category',
        label: '从这里开始',
        key: 'category:tutorials/get-started',
        items: [
          { type: 'doc', id: 'tutorials/get-started/register', label: '创建账号', key: 'doc:tutorials/get-started/register' },
          {
            type: 'category',
            label: '版本说明书',
            key: 'category:tutorials/get-started/release-notes',
            items: [
              { type: 'doc', id: 'tutorials/get-started/release-notes/rn-2612', label: '2026/12', key: 'doc:tutorials/get-started/release-notes/rn-2612' },
            ],
          },
        ],
      },
      { type: 'category', label: '开发指南', key: 'category:tutorials/development', items: [{ type: 'doc', id: 'tutorials/development/schema', label: 'Schema', key: 'doc:tutorials/development/schema' }] },
      { type: 'category', label: '运维指南', key: 'category:tutorials/management', items: [{ type: 'doc', id: 'tutorials/management/clusters', label: '集群', key: 'doc:tutorials/management/clusters' }] },
      { type: 'category', label: '客户端参考', key: 'category:tutorials/client-libraries', items: [{ type: 'link', href: '/reference/python', label: 'Python', key: 'link:tutorials/client-libraries/python' }] },
      { type: 'category', label: '工具', key: 'category:tutorials/tools', items: [{ type: 'link', href: '/reference/cli/cli/overview', label: 'Zilliz CLI', key: 'link:tutorials/tools/zilliz-cli' }] },
      { type: 'category', label: 'AI 模型', key: 'category:tutorials/ai-models', items: [{ type: 'doc', id: 'tutorials/ai-models/model-a', label: '模型 A', key: 'doc:tutorials/ai-models/model-a' }] },
      { type: 'category', label: '产品架构', key: 'category:tutorials/product-architecture', items: [{ type: 'doc', id: 'tutorials/product-architecture/arch', label: '架构', key: 'doc:tutorials/product-architecture/arch' }] },
      { type: 'category', label: '解决方案', key: 'category:tutorials/solutions', items: [{ type: 'doc', id: 'tutorials/solutions/sol', label: '方案', key: 'doc:tutorials/solutions/sol' }] },
    ]

    const toolsSidebar: SidebarItem[] = [
      {
        type: 'category',
        label: '工具',
        key: 'category:tutorials/tools',
        items: [
          {
            type: 'category',
            label: '智能体与提示词',
            key: 'category:tutorials/tools/agents-and-prompts',
            link: { type: 'doc', id: 'tutorials/tools/agents-and-prompts/agents-and-prompts' },
            items: [
              { type: 'doc', id: 'tutorials/tools/agents-and-prompts/zilliz-skill', label: 'Zilliz Skill', key: 'doc:tutorials/tools/agents-and-prompts/zilliz-skill' },
            ],
          },
          { type: 'link', href: '/reference/cli/cli/overview', label: 'Zilliz CLI', key: 'link:tutorials/tools/zilliz-cli' },
        ],
      },
    ]

    const guidesByocSidebar: SidebarItem[] = [
      { type: 'category', label: '从这里开始', key: 'category:tutorials/get-started', items: [{ type: 'doc', id: 'tutorials/get-started/register', label: '创建账号', key: 'doc:tutorials/get-started/register' }] },
      { type: 'category', label: '开发指南', key: 'category:tutorials/development', items: [{ type: 'doc', id: 'tutorials/development/schema', label: 'Schema', key: 'doc:tutorials/development/schema' }] },
      { type: 'category', label: '运维指南', key: 'category:tutorials/management', items: [{ type: 'doc', id: 'tutorials/management/clusters', label: '集群', key: 'doc:tutorials/management/clusters' }] },
      { type: 'category', label: '客户端参考', key: 'category:tutorials/client-libraries', items: [{ type: 'link', href: '/reference/python', label: 'Python', key: 'link:tutorials/client-libraries/python' }] },
      {
        type: 'category',
        label: '工具',
        key: 'category:tutorials/tools',
        items: [
          { type: 'link', href: '/reference/cli/cli/overview', label: 'Zilliz CLI', key: 'link:tutorials/tools/zilliz-cli' },
        ],
      },
      { type: 'category', label: '产品架构', key: 'category:tutorials/product-architecture', items: [{ type: 'doc', id: 'tutorials/product-architecture/arch', label: '架构', key: 'doc:tutorials/product-architecture/arch' }] },
    ]

    const inventory: TocPageInventory = {
      site: 'zh-CN',
      pages: new Map([
        ['register', { pageId: 'register', owner: 'localized-docs', publish: [{ manual: 'guides', path: 'tutorials/get-started/register' }, { manual: 'guides-byoc', path: 'tutorials/get-started/register' }], title: '创建账号', defaultLabel: '创建账号' }],
        ['rn-2612', { pageId: 'rn-2612', owner: 'localized-docs', publish: [{ manual: 'guides', path: 'tutorials/get-started/release-notes/rn-2612' }], title: '版本说明书', defaultLabel: '版本说明书' }],
        ['schema', { pageId: 'schema', owner: 'localized-docs', publish: [{ manual: 'guides', path: 'tutorials/development/schema' }, { manual: 'guides-byoc', path: 'tutorials/development/schema' }], title: 'Schema', defaultLabel: 'Schema' }],
        ['clusters', { pageId: 'clusters', owner: 'localized-docs', publish: [{ manual: 'guides', path: 'tutorials/management/clusters' }, { manual: 'guides-byoc', path: 'tutorials/management/clusters' }], title: '集群', defaultLabel: '集群' }],
        ['agents-and-prompts', { pageId: 'agents-and-prompts', owner: 'localized-docs', publish: [{ manual: 'guides', path: 'tutorials/tools/agents-and-prompts/agents-and-prompts' }], title: '智能体与提示词', defaultLabel: '智能体与提示词' }],
        ['zilliz-skill', { pageId: 'zilliz-skill', owner: 'localized-docs', publish: [{ manual: 'guides', path: 'tutorials/tools/agents-and-prompts/zilliz-skill' }], title: 'Zilliz Skill', defaultLabel: 'Zilliz Skill' }],
        ['model-a', { pageId: 'model-a', owner: 'localized-docs', publish: [{ manual: 'guides', path: 'tutorials/ai-models/model-a' }], title: '模型 A', defaultLabel: '模型 A' }],
        ['arch', { pageId: 'arch', owner: 'localized-docs', publish: [{ manual: 'guides', path: 'tutorials/product-architecture/arch' }, { manual: 'guides-byoc', path: 'tutorials/product-architecture/arch' }], title: '架构', defaultLabel: '架构' }],
        ['sol', { pageId: 'sol', owner: 'localized-docs', publish: [{ manual: 'guides', path: 'tutorials/solutions/sol' }], title: '方案', defaultLabel: '方案' }],
      ]),
    }

    const exported = exportFeishuToToc({
      site: 'zh-CN',
      guidesSidebar,
      guidesByocSidebar,
      toolsSidebar,
      inventory,
    })

    // Verify canonical filenames and preserved stable keys
    const archSection = exported.tree.index.sections.find(s => s.group === '产品架构')
    const solSection = exported.tree.index.sections.find(s => s.group === '解决方案')
    expect(archSection).toMatchObject({ file: 'architecture.yaml', key: 'category:tutorials/product-architecture' })
    expect(solSection).toMatchObject({ file: 'solution.yaml', key: 'category:tutorials/solutions', targets: ['saas'] })
    expect(exported.tree.index.sections[4].group).toBe('工具')

    const compiled = roundTripFromSerialized('zh-CN', exported.files, inventory)
    const expectedBase = extractReleaseNotesFromSidebar('zh-CN', pruneEmptyCategories(guidesSidebar))
    const expectedZhSaas = spliceZhToolsSidebar(expectedBase.transformed, pruneEmptyCategories(toolsSidebar))
    expect(canonicalize(compiled.guidesSidebar)).toEqual(canonicalize(expectedZhSaas))
    expect(canonicalize(compiled.guidesByocSidebar)).toEqual(canonicalize(pruneEmptyCategories(guidesByocSidebar)))
    expect(canonicalize(compiled.releasesSidebar)).toEqual(canonicalize(expectedBase.releasesItems))
  })
})
