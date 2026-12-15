import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
import {toDocusaurusSidebar} from '../runtime.ts';

export type GuidesNode = {
  label?: string;
  key?: string;
  items?: GuidesNode[];
  type?: string;
  href?: string;
  customProps?: Record<string, unknown>;
};

const RELEASE_NOTES_HREF = '/docs/changelogs';

// Turn the collapsible "Release notes" category under "Get Started" into a
// plain internal link to the changelogs landing page. Clicking it drills into
// the dedicated `releasesSidebar` instead of expanding an inline category.
// Already-emitted links (such as Git TOC `releases` links) pass through untouched.
export function transformReleaseNotes(nodes: GuidesNode[]): GuidesNode[] {
  return nodes.map(node => {
    if (node.label !== 'Get Started' || !Array.isArray(node.items)) return node;
    return {
      ...node,
      items: node.items.map(child => {
        if (child.label !== 'Release notes') return child;
        if (child.type === 'link' && child.href === RELEASE_NOTES_HREF) return child;
        return {type: 'link', label: child.label, href: RELEASE_NOTES_HREF};
      }),
    };
  });
}

// Release notes docs declare `displayed_sidebar: releasesSidebar`, so this
// sidebar must hold only the release-notes list. Reusing the full guides tree
// here is what made release-notes pages render the entire nav (including the
// primary rail) in the secondary column.
export function releaseNotesSidebar(nodes: GuidesNode[]): GuidesNode[] {
  const getStarted = nodes.find(node => node.label === 'Get Started');
  const releaseNotes = getStarted?.items?.find(node => node.label === 'Release notes');
  return releaseNotes?.items ?? [];
}

export function buildEnglishGuidesSidebars(
  generatedItems: readonly (string | Record<string, unknown>)[],
  generatedReleases?: readonly (string | Record<string, unknown>)[],
): SidebarsConfig {
  const items = toDocusaurusSidebar(generatedItems) as unknown as GuidesNode[];
  const navItems = transformReleaseNotes(items);
  const releasesSidebar =
    generatedReleases !== undefined
      ? (toDocusaurusSidebar(generatedReleases) as unknown as GuidesNode[])
      : releaseNotesSidebar(items);

  return {
    default: navItems,
    tutorialSidebar: navItems,
    releasesSidebar,
  } as unknown as SidebarsConfig;
}
