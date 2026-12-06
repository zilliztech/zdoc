import {manualRegistry, publicationEntries} from '../registry.ts';

// Single derivation of which registered manual owns a reference path.
// publicationEntries covers both the en and zh-CN publications, so this
// answers for English reference sources (CLI manifest generation,
// translation bootstrap state) and Chinese reference targets alike — the
// reference translation manifest resolves ownership through it on both
// sides. The Guides home participates in reference publication as a
// supplemental landing mapping and as the reference-landings translation
// group, but it lives in the Guides tree outside every reference manual's
// output prefix. Every consumer must resolve ownership through this module
// so adding a manual only needs its registry declaration — there is no
// per-consumer ownership list to keep in sync.
const ownershipPrefixes = publicationEntries(manualRegistry)
  .filter(entry => entry.manual.kind === 'reference')
  .flatMap(entry => {
    const active = entry.publication.outputDir;
    const retired = (entry.publication.retiredPaths ?? []).map(retiredPath => `content/${entry.site}/${retiredPath}`);
    const referenceRoot = `content/${entry.site}/reference/`;
    const relative = active.slice(referenceRoot.length).split('/');
    const family = `${referenceRoot}${relative[0] === 'api' ? relative.slice(0, 2).join('/') : relative[0]}`;
    return [active, ...retired, family].map(prefix => ({manual: entry.manual.id, prefix}));
  })
  .sort((left, right) => right.prefix.length - left.prefix.length || (left.manual < right.manual ? -1 : left.manual > right.manual ? 1 : 0));

export function referenceManualForPath(filePath: string): string | undefined {
  // Guides home first: it is owned outside every reference manual prefix.
  if (filePath === 'content/en/guides/tutorials/home.md') return 'guides';
  return ownershipPrefixes.find(candidate => filePath === candidate.prefix || filePath.startsWith(`${candidate.prefix}/`))?.manual;
}

// Spec-generated manuals publish the same generated page set in every locale,
// so their target files are produced rather than translated. Callers that
// reconcile translation bookkeeping must skip them instead of treating a
// locale-to-locale difference as a retirement decision.
export function specGeneratedReferenceManuals(): ReadonlySet<string> {
  return new Set(manualRegistry
    .filter(manual => manual.kind === 'reference' && manual.presentation?.specGenerated === true)
    .map(manual => manual.id));
}
