import React, {type ReactNode} from 'react';
import MDXA from '@theme/MDXComponents/A';
import useBrokenLinks from '@docusaurus/useBrokenLinks';

type Props = React.ComponentProps<'a'>;

/**
 * MDX `<a>` renderer that registers its `id` as a navigable anchor.
 *
 * Docusaurus collects anchors from headings, `<li id>` and `<details id>` only.
 * Pages that publish bare `<a id="...">` aliases (guides and shared content
 * still emit legacy ids such as `Queries-accelerated-by-TRIE`) are navigable in
 * browsers, but the build-time broken-anchor report flagged every link to them.
 * Collecting the id here keeps the checker aligned with browser behavior
 * instead of suppressing each legacy id in the broken-links ledger.
 */
export default function MDXAnchor({id, ...props}: Props): ReactNode {
  const brokenLinks = useBrokenLinks();
  if (id) brokenLinks.collectAnchor(id);
  return <MDXA id={id} {...props} />;
}