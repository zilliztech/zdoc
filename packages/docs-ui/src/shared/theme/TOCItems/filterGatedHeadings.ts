export type TOCItemWithChildren = {
  readonly id?: string;
  readonly value?: string;
  readonly releaseChannel?: 'current' | 'next';
  readonly children?: readonly TOCItemWithChildren[];
};

// Docusaurus passes a flat TOC before building its tree. Match the body
// channel immediately, then check the mounted DOM for other hidden targets.
export function filterTOCItemsWithoutTargets<T extends TOCItemWithChildren>(
  items: readonly T[] | undefined,
  hasTarget: (id: string) => boolean,
  channel: 'current' | 'next' = 'current',
): readonly T[] | undefined {
  if (!items) return items;
  const kept = items.filter(item =>
    (!item.releaseChannel || item.releaseChannel === channel)
    && (typeof item.id !== 'string' || hasTarget(item.id)),
  );
  return kept.length === items.length ? items : kept;
}
