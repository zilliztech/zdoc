import {manualRegistry, publicationEntries} from '../registry.ts';

// Single derivation of which registered manual owns an English reference
// source path. Every consumer (CLI manifest generation, translation
// candidates, translation bootstrap state) must resolve ownership through
// this function so adding a manual only needs its registry declaration —
// there is no per-consumer ownership list to keep in sync.
export function referenceManualForPath(filePath: string): string | undefined {
  // The Guides home participates in reference publication as a supplemental
  // landing mapping and as the reference-landings translation group, but it
  // lives in the Guides tree outside every reference manual's output prefix.
  if (filePath === 'content/en/guides/tutorials/home.md') return 'guides';
  const candidates = publicationEntries(manualRegistry)
    .filter(entry => entry.manual.kind === 'reference')
    .flatMap(entry => {
      const active = entry.publication.outputDir;
      const retired = (entry.publication.retiredPaths ?? []).map(retiredPath => `content/${entry.site}/${retiredPath}`);
      const referenceRoot = `content/${entry.site}/reference/`;
      const relative = active.slice(referenceRoot.length).split('/');
      const family = `${referenceRoot}${relative[0] === 'api' ? relative.slice(0, 2).join('/') : relative[0]}`;
      return [active, ...retired, family].map(prefix => ({manual: entry.manual.id, prefix}));
    })
    .filter(candidate => filePath === candidate.prefix || filePath.startsWith(`${candidate.prefix}/`))
    .sort((left, right) => right.prefix.length - left.prefix.length || (left.manual < right.manual ? -1 : left.manual > right.manual ? 1 : 0));
  return candidates[0]?.manual;
}
