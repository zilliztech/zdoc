import {describe, expect, it} from 'vitest';

import {
  buildEnglishGuidesSidebars,
  transformReleaseNotes,
} from './guides-layout.ts';

describe('English Guides sidebar layout', () => {
  it('converts a legacy Release notes category into a link and extracts releasesSidebar when generatedReleases is absent', () => {
    const generated = [
      {
        type: 'category',
        label: 'Get Started',
        key: 'category:tutorials/get-started',
        items: [
          {type: 'doc', id: 'tutorials/quick-start', label: 'Quickstart'},
          {
            type: 'category',
            label: 'Release notes',
            items: [
              {type: 'doc', id: 'tutorials/get-started/release-notes/release-notes-2604', label: 'April 2026'},
            ],
          },
        ],
      },
    ];

    const sidebars = buildEnglishGuidesSidebars(generated) as Record<string, unknown[]>;
    const getStarted = sidebars.default[0] as {items: Array<Record<string, unknown>>};
    expect(getStarted.items[1]).toEqual({
      type: 'link',
      label: 'Release notes',
      href: '/docs/changelogs',
    });
    expect(sidebars.tutorialSidebar).toEqual(sidebars.default);
    expect(sidebars.releasesSidebar).toEqual([
      {type: 'doc', id: 'tutorials/get-started/release-notes/release-notes-2604', label: 'April 2026'},
    ]);
  });

  it('prefers generatedReleases when present and preserves already-emitted Release notes link metadata', () => {
    const generated = [
      {
        type: 'category',
        label: 'Get Started',
        key: 'category:tutorials/get-started',
        items: [
          {
            type: 'link',
            label: 'Release notes',
            href: '/docs/changelogs',
            key: 'link:tutorials/get-started/release-notes',
            customProps: {channel: 'current'},
          },
        ],
      },
    ];
    const generatedReleases = [
      {type: 'doc', id: 'tutorials/get-started/release-notes/release-notes-2605', label: 'May 2026'},
    ];

    const sidebars = buildEnglishGuidesSidebars(generated, generatedReleases) as Record<string, unknown[]>;
    const getStarted = sidebars.default[0] as {items: Array<Record<string, unknown>>};
    expect(getStarted.items[0]).toEqual({
      type: 'link',
      label: 'Release notes',
      href: '/docs/changelogs',
      key: 'link:tutorials/get-started/release-notes',
      customProps: {channel: 'current'},
    });
    expect(sidebars.releasesSidebar).toEqual(generatedReleases);
    expect(transformReleaseNotes(generated as never)[0].items?.[0]).toEqual(generated[0].items[0]);
  });
});
