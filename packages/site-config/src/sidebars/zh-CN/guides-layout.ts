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

// The base zh-CN guides tree carries a thin "工具" slot (a single Zilliz CLI
// link) left over from Lark nav generation. The owned Tools fragment is the
// canonical Tools entry, so drop the thin slot and insert the fragment at the
// Tools position (right before "AI 模型").
const TOOLS_NAV_POSITION = 4;
const RELEASE_NOTES_HREF = '/docs/changelogs';

export function insertToolsSidebarFragment<T>(base: readonly T[], fragment: readonly T[]): T[] {
  const items = base.filter(item => (item as {label?: string})?.label !== '工具');
  items.splice(Math.min(TOOLS_NAV_POSITION, items.length), 0, ...fragment);
  return items;
}

export function hasPopulatedToolsCategory(nodes: readonly GuidesNode[]): boolean {
  return nodes.some(
    node =>
      node?.type === 'category' &&
      node.key === 'category:tutorials/tools' &&
      Array.isArray(node.items) &&
      node.items.length > 0,
  );
}

// Turn the collapsible "版本说明书" category under "从这里开始" into a plain
// internal link to the changelogs landing page, mirroring the English layout.
// Already-emitted links (such as Git TOC `releases` links) pass through untouched.
export function transformReleaseNotes(nodes: GuidesNode[]): GuidesNode[] {
  return nodes.map(node => {
    if (node.label !== '从这里开始' || !Array.isArray(node.items)) return node;
    return {
      ...node,
      items: node.items.map(child => {
        if (child.label !== '版本说明书') return child;
        if (child.type === 'link' && child.href === RELEASE_NOTES_HREF) return child;
        return {type: 'link', label: child.label, href: RELEASE_NOTES_HREF};
      }),
    };
  });
}

// Release notes docs declare `displayed_sidebar: releasesSidebar`, so this
// sidebar must hold only the release-notes list — not the full guides tree.
export function releaseNotesSidebar(nodes: GuidesNode[]): GuidesNode[] {
  const getStarted = nodes.find(node => node.label === '从这里开始');
  const releaseNotes = getStarted?.items?.find(node => node.label === '版本说明书');
  return releaseNotes?.items ?? [];
}

export function buildChineseGuidesSidebars(
  generatedItems: readonly (string | Record<string, unknown>)[],
  generatedTools: readonly (string | Record<string, unknown>)[],
  generatedReleases?: readonly (string | Record<string, unknown>)[],
): SidebarsConfig {
  const baseItems = toDocusaurusSidebar(generatedItems) as unknown as GuidesNode[];
  const toolsItems = toDocusaurusSidebar(generatedTools) as unknown as GuidesNode[];
  const transformedBase = transformReleaseNotes(baseItems);
  const items = hasPopulatedToolsCategory(transformedBase)
    ? transformedBase
    : insertToolsSidebarFragment(transformedBase, toolsItems);
  const releasesSidebar =
    generatedReleases !== undefined
      ? (toDocusaurusSidebar(generatedReleases) as unknown as GuidesNode[])
      : releaseNotesSidebar(baseItems);

  return {
    default: items,
    tutorialSidebar: items,
    releasesSidebar,
  } as unknown as SidebarsConfig;
}
