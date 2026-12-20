/**
 * Derive a manual page's stable identity from its logical upstream path.
 *
 * The page ID names the defining module (the immediate parent directory, mirroring the node
 * `<Module>-<Page>` precedent), and the publish directory preserves the upstream directory
 * hierarchy: `Collections/Function/BoostRerank.md` publishes as
 * `Collections/Function/Function-BoostRerank`. Root-level pages publish flat.
 *
 * Kept in core so both the manual expansion adapter and the cloud-source binding validator
 * use the same derivation instead of copying it.
 */
export interface ManualPageIdentity {
  pageId: string
  publishPath: string
  basename: string
}

export function manualPageIdentity(logical: string): ManualPageIdentity {
  const segments = logical.split('/')
  const stem = segments[segments.length - 1].slice(0, -3)
  const dirSegments = segments.slice(0, -1)
  const idModule = dirSegments.at(-1)
  const pageId = idModule ? `${idModule}-${stem}` : stem
  return {
    pageId,
    publishPath: dirSegments.length ? `${dirSegments.join('/')}/${pageId}` : pageId,
    basename: logical.slice(logical.lastIndexOf('/') + 1).toLowerCase(),
  }
}
