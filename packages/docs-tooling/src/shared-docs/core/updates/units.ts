import type { AdoptionDependency, AnchorRelation, FixedPageInput, PageIdentity, PageImpact, ReferenceObservation, UpdateUnit } from './types'

export const pageIdentityKey = (page: PageIdentity): string => JSON.stringify([page.pageId, page.manual, page.path])

/** Shared-page routes use page IDs; publication directories only identify artifacts. */
export function referencesPage(from: PageIdentity, to: PageIdentity, url: string): boolean {
  if (from.manual !== to.manual || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return false
  const destination = url.split('#')[0]
  if (destination.includes('?')) return false
  let decoded: string
  try { decoded = decodeURIComponent(destination) } catch { return false }
  const pageId = /^[A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*$/
  if (!pageId.test(from.pageId) || !pageId.test(to.pageId)) return false
  if (!decoded) return from.pageId === to.pageId
  return decoded === `./${to.pageId}` || decoded === `/${to.pageId}` || decoded === to.pageId
}

/** The exact confirmed pair matcher used by the full impact oracle and compact batch projections. */
export function confirmedAdoptionDependencies(pages: readonly {
  pageId: string; promotionAnchors: readonly AnchorRelation[];
  manuals: readonly {manual: string; path: string; references: readonly ReferenceObservation[]}[]
}[]): AdoptionDependency[] {
  const dependencies: AdoptionDependency[] = []
  for (const target of pages) for (const relation of target.promotionAnchors) {
    if (relation.status !== 'confirmed' || relation.kind !== 'renamed' || !relation.after) continue
    const to = {pageId: target.pageId, manual: relation.manual, path: relation.path}
    for (const source of pages) for (const manual of source.manuals) {
      if (source.pageId === target.pageId) continue
      const from = {pageId: source.pageId, manual: manual.manual, path: manual.path}
      for (const reference of manual.references) if (reference.url.split('#')[1] === relation.after.anchor && referencesPage(from, to, reference.url)) {
        dependencies.push({from, to, evidence: {axis: 'current-to-candidate-next', relation, reference}})
      }
    }
  }
  return dependencies
}

/** Prove absence of both endpoints used by analyzeUpdates. Any fragment link or changed/ambiguous
 * promotion anchor requires full collection. Track possible peers so a failed sibling observation cannot hide an edge. */
export function selectedAdoptionScope(page: FixedPageInput, impact: PageImpact, members: readonly PageIdentity[]) {
  const identities = members.filter(member => member.pageId === page.pageId)
  if (!identities.length || impact.pageId !== page.pageId || impact.promotion.axis !== 'current-to-candidate-next') return null
  for (const observation of [page.current, page.oldNext, page.candidateNext]) {
    if (observation.outputStatus !== 'observed' || observation.imageStatus !== 'observed' || observation.rawErrors.length ||
      observation.manuals.length !== identities.length || identities.some(member =>
        !observation.manuals.some(manual => manual.manual === member.manual && manual.path === member.path))) return null
  }
  // A full group validates uniqueness across configured page/manual pairs and publication destinations.
  computeUpdateUnits({pages: members})
  const unchanged = impact.promotion.anchors.every(relation => relation.status === 'confirmed' && relation.kind === 'unchanged')
  const hasFragment = page.candidateNext.manuals.some(manual => manual.references.some(ref => ref.url.includes('#')))
  const peers = new Set<string>()
  if (unchanged && !hasFragment) return {independent: true, peers}
  for (const to of members) {
    if (to.pageId === page.pageId) continue
    if (impact.promotion.anchors.some(relation => relation.manual === to.manual &&
      (relation.status !== 'confirmed' || relation.kind !== 'unchanged'))) peers.add(to.pageId)
    for (const manual of page.candidateNext.manuals) {
      const from = {pageId: page.pageId, manual: manual.manual, path: manual.path}
      if (manual.references.some(ref => ref.url.includes('#') && referencesPage(from, to, ref.url))) peers.add(to.pageId)
    }
  }
  return {independent: false, peers}
}

type ObservedPage = { page: FixedPageInput; impact: PageImpact }

/** A confirmed adoption edge needs a renamed target. Both endpoints must have fully observed,
 * unchanged anchors, and every local fragment must terminate inside this pair in its own manual. */
export function provesStableFragmentPair(source: ObservedPage, peer: ObservedPage, members: readonly PageIdentity[]): boolean {
  if (source.page.pageId === peer.page.pageId) return false
  for (const {page, impact} of [source, peer]) {
    if (!selectedAdoptionScope(page, impact, members) || impact.errors.length || impact.rawErrors.length) return false
    for (const role of [page.current, page.oldNext, page.candidateNext]) {
      if (!role.source || role.errors.length || role.dependencies.some(d => d.state !== 'resolved') ||
          role.manuals.some(m => !m.output)) return false
      // The aggregate image status covers uses, not the provenance or bytes of each image.
      if (role.images.some(image => image.origin.kind === 'unavailable' || !image.observed ||
          image.observed.sha256 !== image.emitted.sha256)) return false
    }
    for (const axis of [impact.sourceImpact, impact.promotion]) {
      if (axis.outputChanged === 'unknown' || axis.anchors.some(a => a.axis !== axis.axis || a.status !== 'confirmed' ||
          a.kind !== 'unchanged' || !a.before || !a.after || a.before.anchor !== a.after.anchor)) return false
      for (const manual of page.candidateNext.manuals) {
        const relations = axis.anchors.filter(a => a.manual === manual.manual && a.path === manual.path)
        if (relations.length !== manual.headings.length || manual.headings.some(h =>
          relations.filter(a => a.after?.anchor === h.anchor).length !== 1)) return false
      }
    }
  }
  if ([peer.impact.sourceImpact, peer.impact.promotion].some(axis => axis.outputChanged || axis.changes.length)) return false

  let linked = false
  for (const {page} of [source, peer]) for (const manual of page.candidateNext.manuals) {
    const from = {pageId: page.pageId, manual: manual.manual, path: manual.path}
    for (const {url} of manual.references) {
      if (!url.includes('#')) continue
      const [route, fragment, extra] = url.split('#')
      if (!fragment || extra !== undefined || /[\s\\%?]/.test(url)) return false
      if (route.startsWith('https://')) {
        try { if (!new URL(url).hostname) return false } catch { return false }
        continue
      }
      const target = route === '' ? page : peer.page
      if (route && (page !== source.page || route !== './' + peer.page.pageId)) return false
      const destination = target.candidateNext.manuals.find(m => m.manual === manual.manual)
      if (!destination || !referencesPage(from, {pageId: target.pageId, manual: destination.manual, path: destination.path}, url) ||
          destination.headings.filter(h => h.anchor === fragment).length !== 1) return false
      if (route) linked = true
    }
  }
  return linked
}

/** Only adoption evidence couples pages. Shared preprocessing dependencies are not edges. */
export function computeUpdateUnits(input: { pages: readonly PageIdentity[]; dependencies?: readonly AdoptionDependency[];
  existingUnits?: readonly (readonly PageIdentity[])[] }): UpdateUnit[] {
  const pages = new Map<string, PageIdentity>()
  const manuals = new Set<string>(), destinations = new Set<string>()
  for (const page of input.pages) {
    if (!page.pageId || !page.manual || !page.path) throw new Error('Incomplete page identity')
    const key = pageIdentityKey(page)
    if (pages.has(key)) throw new Error(`Duplicate page identity: ${key}`)
    const manual = JSON.stringify([page.pageId, page.manual]), destination = JSON.stringify([page.manual, page.path])
    if (manuals.has(manual)) throw new Error(`Contradictory page/manual identity: ${manual}`)
    if (destinations.has(destination)) throw new Error(`Duplicate publication destination: ${destination}`)
    manuals.add(manual); destinations.add(destination)
    pages.set(key, { ...page })
  }
  const parent = new Map([...pages.keys()].map(key => [key, key]))
  const known = (page: PageIdentity) => {
    const key = pageIdentityKey(page)
    if (!pages.has(key)) throw new Error(`Unknown page identity: ${key}`)
    return key
  }
  const root = (key: string): string => parent.get(key) === key ? key : root(parent.get(key)!)
  const union = (a: string, b: string) => { const roots = [root(a), root(b)].sort(); parent.set(roots[1], roots[0]) }
  const samePage = new Map<string, string>()
  for (const [key, page] of pages) {
    if (samePage.has(page.pageId)) union(key, samePage.get(page.pageId)!)
    else samePage.set(page.pageId, key)
  }
  const dependencies = new Map<string, AdoptionDependency>()
  for (const dependency of input.dependencies ?? []) {
    const a = known(dependency.from), b = known(dependency.to)
    const { relation, reference, axis } = dependency.evidence
    if (relation.status !== 'confirmed' || relation.kind !== 'renamed' || !relation.before || !relation.after
      || axis !== 'current-to-candidate-next' || relation.axis !== axis
      || relation.manual !== dependency.to.manual || relation.path !== dependency.to.path
      || dependency.from.manual !== dependency.to.manual || reference.url.split('#')[1] !== relation.after.anchor) {
      throw new Error('Adoption dependency requires confirmed current-to-candidate-next anchor evidence')
    }
    if (!referencesPage(dependency.from, dependency.to, reference.url)) throw new Error('Adoption reference destination does not identify the target page')
    dependencies.set(JSON.stringify(dependency), dependency)
    union(a, b)
  }
  for (const unit of input.existingUnits ?? []) {
    const keys = unit.map(known)
    for (const key of keys.slice(1)) union(keys[0], key)
  }
  const groups = new Map<string, string[]>()
  for (const key of [...pages.keys()].sort()) {
    const id = root(key)
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id)!.push(key)
  }
  return [...groups.values()].sort((a, b) => a[0].localeCompare(b[0])).map(keys => ({
    id: keys.map(key => { const page = pages.get(key)!; return `${page.pageId}@${page.manual}:${page.path}` }).join('|'),
    pages: keys.map(key => pages.get(key)!),
    dependencies: [...dependencies.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, dependency]) => dependency).filter(dependency => keys.includes(pageIdentityKey(dependency.from))),
  }))
}
