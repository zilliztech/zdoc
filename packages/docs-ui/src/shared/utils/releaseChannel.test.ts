import {describe, expect, it} from 'vitest';
import type {PropSidebarItem} from '@docusaurus/plugin-content-docs';

import {
  filterNextChannelPaginationLinks,
  filterNextChannelSidebarItems,
  filterRetiredChannelPaginationLinks,
  filterRetiredChannelSidebarItems,
  frontMatterReleaseChannel,
  isNextChannelSidebarItem,
  isRetiredChannelSidebarItem,
  normalizeReleaseChannel,
  runtimeReleaseChannel,
  sidebarPathIsNextChannel,
  sidebarPathIsRetiredChannel,
} from './releaseChannel';

describe('normalizeReleaseChannel', () => {
  it('accepts only an explicit NEXT value and fails closed otherwise', () => {
    expect(normalizeReleaseChannel('NEXT')).toBe('next');
    expect(normalizeReleaseChannel(' next ')).toBe('next');
    expect(normalizeReleaseChannel('current')).toBe('current');
    expect(normalizeReleaseChannel('CURRENT')).toBe('current');
    expect(normalizeReleaseChannel(undefined)).toBe('current');
    expect(normalizeReleaseChannel('beta')).toBe('current');
  });

  it('accepts an explicit RETIRE-IN-NEXT value and nothing adjacent to it', () => {
    expect(normalizeReleaseChannel('RETIRE-IN-NEXT')).toBe('retire-in-next');
    expect(normalizeReleaseChannel(' retire-in-next ')).toBe('retire-in-next');
    expect(normalizeReleaseChannel('retire')).toBe('current');
    expect(normalizeReleaseChannel('to-retire')).toBe('current');
    expect(normalizeReleaseChannel('retired')).toBe('current');
  });
});

describe('frontMatterReleaseChannel', () => {
  it('reads the channel front matter key', () => {
    expect(frontMatterReleaseChannel({channel: 'next'})).toBe('next');
    expect(frontMatterReleaseChannel({channel: 'retire-in-next'})).toBe('retire-in-next');
    expect(frontMatterReleaseChannel({})).toBe('current');
    expect(frontMatterReleaseChannel(null)).toBe('current');
  });
});

describe('runtimeReleaseChannel', () => {
  it('reads the injected env and fails closed without one', () => {
    expect(runtimeReleaseChannel()).toBe('current');
    const original = window.__ZDOC_ENV__;
    try {
      (window as {__ZDOC_ENV__?: {RELEASE_CHANNEL?: unknown}}).__ZDOC_ENV__ = {RELEASE_CHANNEL: 'next'};
      expect(runtimeReleaseChannel()).toBe('next');
      (window as {__ZDOC_ENV__?: {RELEASE_CHANNEL?: unknown}}).__ZDOC_ENV__ = {};
      expect(runtimeReleaseChannel()).toBe('current');
    } finally {
      (window as {__ZDOC_ENV__?: {RELEASE_CHANNEL?: unknown}}).__ZDOC_ENV__ = original;
    }
  });
});

function docItem(id: string, extra: Record<string, unknown> = {}): PropSidebarItem {
  return {type: 'doc', id, label: id, ...extra} as unknown as PropSidebarItem;
}

describe('filterNextChannelSidebarItems', () => {
  it('removes NEXT docs, NEXT landing categories, and categories emptied by filtering', () => {
    const items: PropSidebarItem[] = [
      docItem('stable'),
      docItem('preview', {customProps: {channel: 'next'}}),
      {
        type: 'category',
        label: 'Security',
        items: [docItem('security/sso', {customProps: {channel: 'next'}})],
      } as unknown as PropSidebarItem,
      {
        type: 'category',
        label: 'Unreleased Section',
        customProps: {channel: 'next'},
        link: {type: 'doc', id: 'unreleased/landing'},
        items: [docItem('unreleased/page')],
      } as unknown as PropSidebarItem,
      {
        type: 'category',
        label: 'Pre-existing empty',
        items: [],
      } as unknown as PropSidebarItem,
    ];

    expect(filterNextChannelSidebarItems(items)).toEqual([
      docItem('stable'),
      {type: 'category', label: 'Pre-existing empty', items: []},
    ]);
    expect(isNextChannelSidebarItem(items[1]!)).toBe(true);
    expect(isNextChannelSidebarItem(items[0]!)).toBe(false);
  });

  it('keeps CURRENT categories that mix stable and NEXT children', () => {
    const items: PropSidebarItem[] = [
      {
        type: 'category',
        label: 'Mixed',
        items: [docItem('mixed/stable'), docItem('mixed/preview', {customProps: {channel: 'next'}})],
      } as unknown as PropSidebarItem,
    ];

    expect(filterNextChannelSidebarItems(items)).toEqual([
      {
        type: 'category',
        label: 'Mixed',
        items: [docItem('mixed/stable')],
      },
    ]);
  });

  it('keeps a doc-landing category emptied by filtering so its CURRENT landing page stays navigable', () => {
    // Regression: a CURRENT parent doc exists in the sidebar only as its
    // category's landing link; dropping the emptied category orphaned the
    // live parent page from navigation (zh "创建 External Collection").
    const items: PropSidebarItem[] = [
      {
        type: 'category',
        label: 'Create External Collection',
        link: {type: 'doc', id: 'collection/create-external-collection'},
        items: [docItem('collection/use-...-as-data-source', {customProps: {channel: 'next'}})],
      } as unknown as PropSidebarItem,
    ];

    expect(filterNextChannelSidebarItems(items)).toEqual([
      {
        type: 'category',
        label: 'Create External Collection',
        link: {type: 'doc', id: 'collection/create-external-collection'},
        items: [],
      },
    ]);
  });

  it('keeps an emptied category that carries a resolved landing href, like the theme receives', () => {
    // Docusaurus resolves raw `link: {type: 'doc'}` categories to a plain
    // `href` (and doc leaves to link items) before the theme sees them, so
    // the production shape of the zh "创建 External Collection" category has
    // no `link` field — only `href`.
    const items: PropSidebarItem[] = [
      {
        type: 'category',
        label: 'Create External Collection',
        key: 'category:collection/create-external-collection',
        href: '/docs/create-external-collection',
        collapsed: true,
        collapsible: true,
        items: [
          {
            type: 'link',
            key: 'doc:collection/use-...-as-data-source',
            href: '/docs/use-collection-from-a-serving-cluster-as-data-source',
            label: 'Collection as Source',
            customProps: {channel: 'next'},
            docId: 'collection/use-...-as-data-source',
          } as unknown as PropSidebarItem,
        ],
      } as unknown as PropSidebarItem,
    ];

    expect(filterNextChannelSidebarItems(items)).toEqual([
      {
        type: 'category',
        label: 'Create External Collection',
        key: 'category:collection/create-external-collection',
        href: '/docs/create-external-collection',
        collapsed: true,
        collapsible: true,
        items: [],
      },
    ]);
  });

  it('still collapses a link-less emptied category; a landing page of any kind survives', () => {
    const items: PropSidebarItem[] = [
      {
        type: 'category',
        label: 'Generated index section',
        link: {type: 'generated-index', permalink: '/docs/generated'},
        items: [docItem('generated/preview', {customProps: {channel: 'next'}})],
      } as unknown as PropSidebarItem,
      {
        type: 'category',
        label: 'Link-less section',
        items: [docItem('linkless/preview', {customProps: {channel: 'next'}})],
      } as unknown as PropSidebarItem,
    ];

    expect(filterNextChannelSidebarItems(items)).toEqual([
      {
        type: 'category',
        label: 'Generated index section',
        link: {type: 'generated-index', permalink: '/docs/generated'},
        items: [],
      },
    ]);
  });

  it('keeps a doc-landing category emptied by retire-in-next filtering on NEXT deployments', () => {
    const items: PropSidebarItem[] = [
      {
        type: 'category',
        label: 'Legacy Guide',
        link: {type: 'doc', id: 'legacy/landing'},
        items: [docItem('legacy/retired', {customProps: {channel: 'retire-in-next'}})],
      } as unknown as PropSidebarItem,
    ];

    expect(filterRetiredChannelSidebarItems(items)).toEqual([
      {
        type: 'category',
        label: 'Legacy Guide',
        link: {type: 'doc', id: 'legacy/landing'},
        items: [],
      },
    ]);
  });

  it('removes NEXT leaves nested below categories whose own child count is unchanged', () => {
    // Regression: the SSO leaf sits three levels deep, so every ancestor keeps
    // its direct child count while the filtered descendant disappears.
    const category = (label: string, items: PropSidebarItem[]): PropSidebarItem =>
      ({type: 'category', label, items}) as unknown as PropSidebarItem;

    const items: PropSidebarItem[] = [
      category('Management', [
        category('Identity Management', [
          category('Single Sign-on (SSO)', [
            docItem('sso/okta'),
            docItem('sso/ping-one', {customProps: {channel: 'next'}}),
            docItem('sso/other-idp'),
          ]),
        ]),
      ]),
    ];

    expect(filterNextChannelSidebarItems(items)).toEqual([
      category('Management', [
        category('Identity Management', [
          category('Single Sign-on (SSO)', [docItem('sso/okta'), docItem('sso/other-idp')]),
        ]),
      ]),
    ]);
  });

  it('drops a category emptied by a deeply nested removal, up to the top', () => {
    const items: PropSidebarItem[] = [
      {
        type: 'category',
        label: 'Outer',
        items: [
          {
            type: 'category',
            label: 'Inner',
            items: [docItem('outer/inner/only', {customProps: {channel: 'next'}})],
          } as unknown as PropSidebarItem,
          docItem('outer/keep'),
        ],
      } as unknown as PropSidebarItem,
    ];

    expect(filterNextChannelSidebarItems(items)).toEqual([
      {type: 'category', label: 'Outer', items: [docItem('outer/keep')]},
    ]);
  });

  it('keeps untouched subtrees reference-identical for React', () => {
    const untouched: PropSidebarItem = {
      type: 'category',
      label: 'Untouched',
      items: [docItem('untouched/a'), docItem('untouched/b')],
    } as unknown as PropSidebarItem;
    const items: PropSidebarItem[] = [
      untouched,
      {
        type: 'category',
        label: 'Touched',
        items: [docItem('touched/a'), docItem('touched/next', {customProps: {channel: 'next'}})],
      } as unknown as PropSidebarItem,
    ];

    const filtered = filterNextChannelSidebarItems(items);
    expect(filtered[0]).toBe(untouched);
    expect(filtered[1]).not.toBe(items[1]);
  });

  it('still removes a channel-marked navigation-only link row from the sidebar', () => {
    // The docId-less exemption lives in the path gate only: visibility
    // filtering must keep hiding the ref row itself on CURRENT deployments —
    // that filtering is the mechanism the staging phase relies on.
    const items: PropSidebarItem[] = [
      {type: 'link', key: 'ref:preview', href: '/docs/preview', label: 'Ref', customProps: {channel: 'next'}} as unknown as PropSidebarItem,
      docItem('stable'),
    ];
    expect(filterNextChannelSidebarItems(items)).toEqual([docItem('stable')]);
  });
});

describe('filterNextChannelPaginationLinks', () => {
  // The NEXT-marked entry carries docId because this is the production shape
  // of a real NEXT doc page: Docusaurus resolves doc leaves into link items
  // before the theme sees them (only writer ref/link rows lack docId).
  const sidebar: PropSidebarItem[] = [
    {type: 'link', key: 'a', href: '/docs/stable', label: 'Stable'} as unknown as PropSidebarItem,
    {
      type: 'link',
      key: 'b',
      href: '/docs/single-sign-on-with-ping-one',
      label: 'PingOne',
      docId: 'single-sign-on-with-ping-one',
      customProps: {channel: 'next'},
    } as unknown as PropSidebarItem,
  ];

  it('drops pagination targets the sidebar hides on a CURRENT deployment', () => {
    const previous = {title: 'Google Workspace', permalink: '/docs/stable'};
    const next = {title: 'PingOne', permalink: '/docs/single-sign-on-with-ping-one'};

    expect(filterNextChannelPaginationLinks(previous, next, sidebar)).toEqual({
      previous,
      next: undefined,
    });
  });

  it('keeps every link on NEXT deployments, signalled by an absent sidebar', () => {
    const previous = {title: 'Google Workspace', permalink: '/docs/stable'};
    const next = {title: 'PingOne', permalink: '/docs/single-sign-on-with-ping-one'};

    expect(filterNextChannelPaginationLinks(previous, next, undefined)).toEqual({previous, next});
  });

  it('tolerates a trailing slash and a missing link', () => {
    const next = {title: 'PingOne', permalink: '/docs/single-sign-on-with-ping-one/'};

    expect(filterNextChannelPaginationLinks(undefined, next, sidebar)).toEqual({
      previous: undefined,
      next: undefined,
    });
    expect(filterNextChannelPaginationLinks(undefined, undefined, sidebar)).toEqual({
      previous: undefined,
      next: undefined,
    });
  });

  it('keeps pagination when the sidebar only hides a navigation-only ref row', () => {
    // A NEXT-marked docId-less ref pointing at a live page must not drop
    // prev/next links to that page: its channel describes the sidebar entry,
    // never the route (releaseChannel.ts isNavigationOnlyLinkItem).
    const navRefSidebar: PropSidebarItem[] = [
      {type: 'link', key: 'ref:preview', href: '/docs/stable', label: 'Ref', customProps: {channel: 'next'}} as unknown as PropSidebarItem,
    ];
    const previous = {title: 'Google Workspace', permalink: '/docs/stable'};
    const next = {title: 'Split Part A', permalink: '/docs/live'};

    expect(filterNextChannelPaginationLinks(previous, next, navRefSidebar)).toEqual({previous, next});
  });
});

describe('sidebarPathIsNextChannel', () => {
  const items: PropSidebarItem[] = [
    {type: 'doc', id: 'stable', label: 'Stable', href: '/docs/stable'} as unknown as PropSidebarItem,
    {
      type: 'doc',
      id: 'preview',
      label: 'Preview',
      href: '/docs/preview',
      customProps: {channel: 'next'},
    } as unknown as PropSidebarItem,
    {
      type: 'category',
      label: 'Unreleased',
      href: '/docs/unreleased',
      customProps: {channel: 'next'},
      items: [
        {type: 'doc', id: 'unreleased/landing', label: 'Landing', href: '/docs/unreleased'} as unknown as PropSidebarItem,
        {type: 'doc', id: 'unreleased/stable-child', label: 'Child', href: '/docs/unreleased/child'} as unknown as PropSidebarItem,
      ],
    } as unknown as PropSidebarItem,
  ];

  it('matches NEXT doc and NEXT category-landing paths for the docs shell gate', () => {
    expect(sidebarPathIsNextChannel(items, '/docs/preview')).toBe(true);
    expect(sidebarPathIsNextChannel(items, '/docs/preview/')).toBe(true);
    expect(sidebarPathIsNextChannel(items, '/docs/unreleased')).toBe(true);
    expect(sidebarPathIsNextChannel(items, '/docs/stable')).toBe(false);
  });

  it('stays page-exact: a CURRENT child of a NEXT category renders normally', () => {
    expect(sidebarPathIsNextChannel(items, '/docs/unreleased/child')).toBe(false);
  });

  it('does not gate navigation-only link rows even when their href matches a live page', () => {
    // Writer-produced ref rows are docId-less links whose channel marks the
    // sidebar entry, not the target route: a NEXT-marked ref pointing at a
    // CURRENT-live page must not swap the docs shell for the 404 page.
    const withNavRef: PropSidebarItem[] = [
      {type: 'link', key: 'ref:preview', href: '/docs/stable', label: 'Ref', customProps: {channel: 'next'}} as unknown as PropSidebarItem,
    ];
    expect(sidebarPathIsNextChannel(withNavRef, '/docs/stable')).toBe(false);
  });

  it('still gates resolved doc leaves that arrive as docId-bearing links', () => {
    // The exemption is keyed on the absence of docId: the production shape of
    // a real NEXT page is a link item with docId and keeps gating its route.
    const withDocLeaf: PropSidebarItem[] = [
      {type: 'link', key: 'doc:preview', href: '/docs/stable', label: 'Page', docId: 'preview', customProps: {channel: 'next'}} as unknown as PropSidebarItem,
    ];
    expect(sidebarPathIsNextChannel(withDocLeaf, '/docs/stable')).toBe(true);
  });

  it('does not gate a navigation-only ref row nested inside categories', () => {
    // Real ref rows live under section categories: the exemption must hold at
    // depth, where the gate recurses.
    const nested: PropSidebarItem[] = [
      {
        type: 'category',
        label: 'Agentbase',
        items: [
          {type: 'link', key: 'ref:preview', href: '/docs/stable', label: 'Ref', customProps: {channel: 'next'}} as unknown as PropSidebarItem,
        ],
      } as unknown as PropSidebarItem,
    ];
    expect(sidebarPathIsNextChannel(nested, '/docs/stable')).toBe(false);
  });
});

describe('filterRetiredChannelSidebarItems', () => {
  it('removes RETIRE-IN-NEXT entries while keeping NEXT ones for the preview', () => {
    const items: PropSidebarItem[] = [
      docItem('live'),
      docItem('split-successor', {customProps: {channel: 'next'}}),
      docItem('legacy-monolith', {customProps: {channel: 'retire-in-next'}}),
      {
        type: 'category',
        label: 'Restructured',
        customProps: {channel: 'retire-in-next'},
        link: {type: 'doc', id: 'legacy/landing'},
        items: [docItem('legacy/page')],
      } as unknown as PropSidebarItem,
      {
        type: 'category',
        label: 'Split',
        items: [
          docItem('split/part-a', {customProps: {channel: 'next'}}),
          docItem('split/part-b', {customProps: {channel: 'next'}}),
        ],
      } as unknown as PropSidebarItem,
    ];

    expect(filterRetiredChannelSidebarItems(items)).toEqual([
      docItem('live'),
      docItem('split-successor', {customProps: {channel: 'next'}}),
      {
        type: 'category',
        label: 'Split',
        items: [
          docItem('split/part-a', {customProps: {channel: 'next'}}),
          docItem('split/part-b', {customProps: {channel: 'next'}}),
        ],
      },
    ]);
    expect(isRetiredChannelSidebarItem(items[2]!)).toBe(true);
    expect(isRetiredChannelSidebarItem(items[1]!)).toBe(false);
    expect(isNextChannelSidebarItem(items[1]!)).toBe(true);
  });

  it('still removes a channel-marked navigation-only link row from the sidebar', () => {
    // Mirror of the NEXT pin: the docId-less path-gate exemption must not
    // leak into visibility filtering — a RETIRE-marked ref row stays hidden
    // on NEXT deployments.
    const items: PropSidebarItem[] = [
      docItem('live'),
      {type: 'link', key: 'ref:legacy', href: '/docs/legacy', label: 'Ref', customProps: {channel: 'retire-in-next'}} as unknown as PropSidebarItem,
    ];
    expect(filterRetiredChannelSidebarItems(items)).toEqual([docItem('live')]);
  });
});

describe('filterRetiredChannelPaginationLinks', () => {
  // Same production shape as the NEXT fixture: the RETIRE-IN-NEXT-marked doc
  // page arrives as a link item carrying docId.
  const sidebar: PropSidebarItem[] = [
    {type: 'link', key: 'a', href: '/docs/live', label: 'Live'} as unknown as PropSidebarItem,
    {
      type: 'link',
      key: 'b',
      href: '/docs/legacy-monolith',
      label: 'Legacy Monolith',
      docId: 'legacy-monolith',
      customProps: {channel: 'retire-in-next'},
    } as unknown as PropSidebarItem,
  ];

  it('drops pagination targets the sidebar hides on a NEXT deployment', () => {
    const previous = {title: 'Legacy Monolith', permalink: '/docs/legacy-monolith'};
    const next = {title: 'Split Part A', permalink: '/docs/live'};

    expect(filterRetiredChannelPaginationLinks(previous, next, sidebar)).toEqual({
      previous: undefined,
      next,
    });
  });

  it('keeps every link without a sidebar signal', () => {
    const previous = {title: 'Legacy Monolith', permalink: '/docs/legacy-monolith'};
    const next = {title: 'Split Part A', permalink: '/docs/live'};

    expect(filterRetiredChannelPaginationLinks(previous, next, undefined)).toEqual({previous, next});
  });

  it('keeps pagination when the sidebar only hides a navigation-only ref row', () => {
    const navRefSidebar: PropSidebarItem[] = [
      {type: 'link', key: 'ref:legacy', href: '/docs/live', label: 'Ref', customProps: {channel: 'retire-in-next'}} as unknown as PropSidebarItem,
    ];
    const previous = {title: 'Legacy Monolith', permalink: '/docs/legacy-monolith'};
    const next = {title: 'Live', permalink: '/docs/live'};

    expect(filterRetiredChannelPaginationLinks(previous, next, navRefSidebar)).toEqual({previous, next});
  });
});

describe('sidebarPathIsRetiredChannel', () => {
  const items: PropSidebarItem[] = [
    {type: 'doc', id: 'live', label: 'Live', href: '/docs/live'} as unknown as PropSidebarItem,
    {
      type: 'doc',
      id: 'legacy',
      label: 'Legacy',
      href: '/docs/legacy-monolith',
      customProps: {channel: 'retire-in-next'},
    } as unknown as PropSidebarItem,
  ];

  it('matches RETIRE-IN-NEXT paths for the docs shell gate on NEXT deployments', () => {
    expect(sidebarPathIsRetiredChannel(items, '/docs/legacy-monolith')).toBe(true);
    expect(sidebarPathIsRetiredChannel(items, '/docs/legacy-monolith/')).toBe(true);
    expect(sidebarPathIsRetiredChannel(items, '/docs/live')).toBe(false);
  });

  it('is independent of the NEXT predicate', () => {
    const nextOnly: PropSidebarItem[] = [
      {type: 'doc', id: 'preview', label: 'Preview', href: '/docs/preview', customProps: {channel: 'next'}} as unknown as PropSidebarItem,
    ];
    expect(sidebarPathIsRetiredChannel(nextOnly, '/docs/preview')).toBe(false);
    expect(sidebarPathIsNextChannel(items, '/docs/legacy-monolith')).toBe(false);
  });

  it('does not gate navigation-only link rows even when their href matches a live page', () => {
    const withNavRef: PropSidebarItem[] = [
      {type: 'link', key: 'ref:legacy', href: '/docs/live', label: 'Ref', customProps: {channel: 'retire-in-next'}} as unknown as PropSidebarItem,
    ];
    expect(sidebarPathIsRetiredChannel(withNavRef, '/docs/live')).toBe(false);
  });

  it('still gates resolved doc leaves that arrive as docId-bearing links', () => {
    const withDocLeaf: PropSidebarItem[] = [
      {type: 'link', key: 'doc:legacy', href: '/docs/live', label: 'Page', docId: 'legacy', customProps: {channel: 'retire-in-next'}} as unknown as PropSidebarItem,
    ];
    expect(sidebarPathIsRetiredChannel(withDocLeaf, '/docs/live')).toBe(true);
  });
});

describe('filterRetiredChannelSidebarItems at nesting depth', () => {
  // Regression guard for the PR #681 bug class, mirrored onto the retired
  // predicate: a leaf removed at depth >= 2 must not survive because every
  // ancestor keeps its direct child count.
  it('removes RETIRE-IN-NEXT leaves nested below categories whose own child count is unchanged', () => {
    const category = (label: string, items: PropSidebarItem[]): PropSidebarItem =>
      ({type: 'category', label, items}) as unknown as PropSidebarItem;

    const items: PropSidebarItem[] = [
      category('Management', [
        category('Identity Management', [
          category('Legacy Monolith Section', [
            docItem('legacy/keep'),
            docItem('legacy/old-split-target', {customProps: {channel: 'retire-in-next'}}),
            docItem('legacy/other'),
          ]),
        ]),
      ]),
    ];

    expect(filterRetiredChannelSidebarItems(items)).toEqual([
      category('Management', [
        category('Identity Management', [
          category('Legacy Monolith Section', [docItem('legacy/keep'), docItem('legacy/other')]),
        ]),
      ]),
    ]);
  });

  it('drops a fully retired branch emptied at depth, up to the top', () => {
    const category = (label: string, items: PropSidebarItem[]): PropSidebarItem =>
      ({type: 'category', label, items}) as unknown as PropSidebarItem;

    const items: PropSidebarItem[] = [
      docItem('live'),
      category('Outer', [
        category('Inner', [docItem('outer/inner/only', {customProps: {channel: 'retire-in-next'}})]),
      ]),
    ];

    expect(filterRetiredChannelSidebarItems(items)).toEqual([docItem('live')]);
  });

  it('keeps untouched subtrees reference-identical for React', () => {
    const untouched: PropSidebarItem = {
      type: 'category',
      label: 'Untouched',
      items: [docItem('untouched/a'), docItem('untouched/b')],
    } as unknown as PropSidebarItem;
    const items: PropSidebarItem[] = [
      untouched,
      {
        type: 'category',
        label: 'Touched',
        items: [docItem('touched/a'), docItem('touched/retired', {customProps: {channel: 'retire-in-next'}})],
      } as unknown as PropSidebarItem,
    ];

    const filtered = filterRetiredChannelSidebarItems(items);
    expect(filtered[0]).toBe(untouched);
    expect(filtered[1]).not.toBe(items[1]);
  });
});

describe('chapter hat pruning during channel filtering', () => {
  const hat = (label: string): PropSidebarItem => ({
    type: 'html',
    value: `<span class="sidebar-chapter-hat">${label}</span>`,
    defaultStyle: false,
    className: 'sidebar-chapter-hat',
  }) as unknown as PropSidebarItem;
  const category = (label: string, items: PropSidebarItem[]): PropSidebarItem =>
    ({type: 'category', label, items}) as unknown as PropSidebarItem;

  it('drops orphaned chapter hats and collapses an all-NEXT product table on CURRENT', () => {
    const items: PropSidebarItem[] = [
      category('Get Started', [docItem('get-started/register')]),
      category('Vector Database', [
        hat('Development'),
        category('Search & Query', [docItem('vdb/search', {customProps: {channel: 'next'}})]),
        hat('Management'),
        docItem('vdb/clusters', {customProps: {channel: 'next'}}),
      ]),
    ];

    expect(filterNextChannelSidebarItems(items)).toEqual([
      category('Get Started', [docItem('get-started/register')]),
    ]);
  });

  it('prunes only the emptied chapter hat when another chapter survives on CURRENT', () => {
    const devHat = hat('Development');
    const items: PropSidebarItem[] = [
      category('Vector Database', [
        devHat,
        docItem('vdb/search'),
        hat('Management'),
        docItem('vdb/clusters', {customProps: {channel: 'next'}}),
      ]),
    ];

    expect(filterNextChannelSidebarItems(items)).toEqual([
      category('Vector Database', [devHat, docItem('vdb/search')]),
    ]);
  });

  it('mirrors chapter hat pruning for RETIRE-IN-NEXT on NEXT deployments', () => {
    const items: PropSidebarItem[] = [
      category('Live', [docItem('live/doc')]),
      category('Legacy Table', [
        hat('Development'),
        docItem('legacy/dev', {customProps: {channel: 'retire-in-next'}}),
        hat('Management'),
        docItem('legacy/mgmt', {customProps: {channel: 'retire-in-next'}}),
      ]),
    ];

    expect(filterRetiredChannelSidebarItems(items)).toEqual([
      category('Live', [docItem('live/doc')]),
    ]);
  });

  it('keeps an untouched chaptered table reference-identical for React', () => {
    const vdb = category('Vector Database', [
      hat('Development'),
      docItem('vdb/search'),
      hat('Management'),
      docItem('vdb/clusters'),
    ]);

    const filtered = filterNextChannelSidebarItems([vdb]);
    expect(filtered[0]).toBe(vdb);
  });

  it('hides navOnly RETIRE-IN-NEXT entries from the NEXT sidebar without 404ing their route', () => {
    const items: PropSidebarItem[] = [
      category('Development', [
        docItem('dev/kept', {
          href: '/docs/manage-clusters',
          customProps: {channel: 'retire-in-next', navOnly: true},
        }),
        docItem('dev/deleted', {
          href: '/docs/truly-deleted',
          customProps: {channel: 'retire-in-next'},
        }),
      ]),
      category('Vector Database', [
        hat('Management'),
        {
          type: 'link',
          label: 'Manage Clusters',
          href: '/docs/manage-clusters',
          customProps: {channel: 'next'},
        } as unknown as PropSidebarItem,
      ]),
    ];

    // On NEXT: legacy Development disappears completely, Vector Database survives.
    expect(filterRetiredChannelSidebarItems(items)).toEqual([items[1]]);
    // Route gating: navOnly retired doc stays 200 OK on NEXT, while truly deleted doc still 404s.
    expect(sidebarPathIsRetiredChannel(items, '/docs/manage-clusters')).toBe(false);
    expect(sidebarPathIsRetiredChannel(items, '/docs/truly-deleted')).toBe(true);
    // On CURRENT: Vector Database collapses and /docs/manage-clusters stays 200 OK.
    expect(filterNextChannelSidebarItems(items)).toEqual([items[0]]);
    expect(sidebarPathIsNextChannel(items, '/docs/manage-clusters')).toBe(false);
  });
});
