import {describe, expect, it} from 'vitest';

import {
  buildChineseGuidesSidebars,
  hasPopulatedToolsCategory,
  insertToolsSidebarFragment,
} from './guides-layout.ts';

describe('Chinese Guides Tools navigation position', () => {
  it('replaces the thin base Tools slot with the owned fragment without moving other sections', () => {
    const base = [
      {label: '从这里开始'},
      {label: '开发指南'},
      {label: '运维指南'},
      {label: '客户端参考'},
      {label: '工具'},
      {label: 'AI 模型'},
    ];
    const fragment = [{label: '工具（完整）'}];

    expect(insertToolsSidebarFragment(base, fragment).map(item => item.label)).toEqual([
      '从这里开始', '开发指南', '运维指南', '客户端参考', '工具（完整）', 'AI 模型',
    ]);
    expect(base.map(item => item.label)).toEqual([
      '从这里开始', '开发指南', '运维指南', '客户端参考', '工具', 'AI 模型',
    ]);
  });

  it('splices tools fragment for thin Feishu slot and falls back to inline release notes when releases sidebar is absent', () => {
    const base = [
      {
        type: 'category',
        label: '从这里开始',
        key: 'category:tutorials/item',
        items: [
          {
            type: 'category',
            label: '版本说明书',
            items: [{type: 'doc', id: 'tutorials/release-2604', label: '2026-04'}],
          },
        ],
      },
      {type: 'category', label: '开发指南', items: [{type: 'doc', id: 'tutorials/dev'}]},
      {type: 'category', label: '运维指南', items: [{type: 'doc', id: 'tutorials/ops'}]},
      {type: 'category', label: '客户端参考', items: [{type: 'doc', id: 'tutorials/sdk'}]},
      {type: 'category', label: '工具', key: 'category:tutorials/item', items: [{type: 'link', label: 'CLI', href: '/cli'}]},
      {type: 'category', label: 'AI 模型', items: [{type: 'doc', id: 'tutorials/ai'}]},
    ];
    const tools = [
      {
        type: 'category',
        label: '工具',
        key: 'category:tutorials/tools',
        items: [{type: 'doc', id: 'tutorials/tools/terraform-provider', label: 'Terraform'}],
      },
    ];

    expect(hasPopulatedToolsCategory(base)).toBe(false);
    const sidebars = buildChineseGuidesSidebars(base, tools) as Record<string, Array<Record<string, unknown>>>;
    expect(sidebars.default.map(item => item.label)).toEqual([
      '从这里开始', '开发指南', '运维指南', '客户端参考', '工具', 'AI 模型',
    ]);
    expect(sidebars.default[4].key).toBe('category:tutorials/tools');
    expect(sidebars.releasesSidebar).toEqual([
      {type: 'doc', id: 'tutorials/release-2604', label: '2026-04'},
    ]);
  });

  it('preserves YAML-declared Tools position and prefers generated releasesSidebar when populated category:tutorials/tools exists', () => {
    const base = [
      {
        type: 'category',
        label: '从这里开始',
        key: 'category:tutorials/get-started',
        items: [
          {
            type: 'link',
            label: '版本说明书',
            href: '/docs/changelogs',
            key: 'link:tutorials/get-started/release-notes',
          },
        ],
      },
      {
        type: 'category',
        label: '工具',
        key: 'category:tutorials/tools',
        items: [{type: 'doc', id: 'tutorials/tools/terraform-provider', label: 'Terraform'}],
      },
      {type: 'category', label: '开发指南', items: [{type: 'doc', id: 'tutorials/dev'}]},
    ];
    const tools = [
      {
        type: 'category',
        label: '工具',
        key: 'category:tutorials/tools',
        items: [{type: 'doc', id: 'tutorials/tools/other', label: 'Other'}],
      },
    ];
    const generatedReleases = [
      {type: 'doc', id: 'tutorials/get-started/release-notes/release-notes-2605', label: '2026-05'},
    ];

    expect(hasPopulatedToolsCategory(base)).toBe(true);
    const sidebars = buildChineseGuidesSidebars(base, tools, generatedReleases) as Record<string, Array<Record<string, unknown>>>;
    // Tools stays at authored index 1 instead of being forced to index 4
    expect(sidebars.default.map(item => item.label)).toEqual(['从这里开始', '工具', '开发指南']);
    const getStartedItems = sidebars.default[0].items as Array<Record<string, unknown>>;
    expect(getStartedItems[0]).toEqual({
      type: 'link',
      label: '版本说明书',
      href: '/docs/changelogs',
      key: 'link:tutorials/get-started/release-notes',
    });
    expect(sidebars.releasesSidebar).toEqual(generatedReleases);
  });
});
