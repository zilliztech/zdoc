// @vitest-environment node
import { expect, it } from 'vitest'
import { computeUpdateUnits, provesStableFragmentPair, referencesPage } from '../../core/updates/units'
import { analyzeUpdates } from '../../core/updates/impact'
import type { PageObservation } from '../../core/updates/types'
const a = { pageId: 'alpha', manual: 'guides', path: 'tutorials/alpha' }
const b = { pageId: 'beta', manual: 'guides', path: 'tutorials/beta' }
const c = { pageId: 'gamma', manual: 'guides-byoc', path: 'tutorials/gamma' }
const edge = { from: a, to: b, evidence: { axis: 'current-to-candidate-next' as const,
  relation: { axis: 'current-to-candidate-next' as const, manual: 'guides', path: b.path, kind: 'renamed' as const, status: 'confirmed' as const,
    before: { anchor: 'old', text: 'Old', line: 1 }, after: { anchor: 'new', text: 'New', line: 1 }, reason: 'stable identity and context' },
  reference: { url: './beta#new', line: 1, start: 0, end: 10 } } }
it('closes evidenced adoption dependencies and existing units deterministically', () => {
  const first = computeUpdateUnits({ pages: [c, b, a], dependencies: [edge], existingUnits: [[b, c]] })
  expect(first).toHaveLength(1)
  expect(first[0].pages).toEqual([a, b, c])
  expect(computeUpdateUnits({ pages: [a, b, c], dependencies: [edge], existingUnits: [[c, b]] })).toEqual(first)
})
it('does not couple pages merely because they use the same fragment', () => {
  expect(computeUpdateUnits({ pages: [a, b], dependencies: [] }).map(unit => unit.pages)).toEqual([[a], [b]])
})
it('rejects unknown identities, duplicate pages and advisory evidence', () => {
  expect(() => computeUpdateUnits({ pages: [a], dependencies: [edge] })).toThrow(/unknown/i)
  expect(() => computeUpdateUnits({ pages: [a, a] })).toThrow(/duplicate/i)
  expect(() => computeUpdateUnits({ pages: [a, b], dependencies: [{ ...edge, evidence: { ...edge.evidence, relation: { ...edge.evidence.relation, status: 'advisory' } } }] })).toThrow(/confirmed/i)
  expect(() => computeUpdateUnits({ pages: [a, b], dependencies: [{ ...edge, evidence: { ...edge.evidence, reference: { ...edge.evidence.reference, url: '/unrelated#new' } } }] })).toThrow(/destination/i)
  expect(() => computeUpdateUnits({ pages: [a, b], existingUnits: [[{ ...b, path: 'other' }]] })).toThrow(/unknown/i)
})
it('keeps every publish manual of a shared page in one adoption unit', () => {
  const otherA = { ...a, manual: 'guides-byoc' }, otherB = { ...b, manual: 'guides-byoc' }
  const alone = computeUpdateUnits({ pages: [a, otherA, b, otherB] })
  expect(alone.map(unit => unit.pages)).toEqual([[a, otherA], [b, otherB]])
  expect(computeUpdateUnits({ pages: [a, otherA, b, otherB], dependencies: [edge] })[0].pages).toEqual([a, otherA, b, otherB])
})
it('rejects contradictory manual identities and duplicate publication destinations', () => {
  expect(() => computeUpdateUnits({ pages: [a, { ...a, path: 'other/path' }] })).toThrow(/identity/i)
  expect(() => computeUpdateUnits({ pages: [a, { ...a, pageId: 'other' }] })).toThrow(/destination/i)
})


it('resolves shared-page slug routes independently of publication directories', () => {
  const target = { ...b, path: 'concepts/beta' }
  for (const url of ['./beta#new', '/beta#new', 'beta#new']) {
    expect(referencesPage(a, target, url)).toBe(true)
    expect(computeUpdateUnits({ pages: [a, target], dependencies: [{ ...edge, to: target, evidence: { ...edge.evidence,
      relation: { ...edge.evidence.relation, path: target.path }, reference: { ...edge.evidence.reference, url } } }] })).toHaveLength(1)
  }
  expect(referencesPage(a, a, '#new')).toBe(true)
  expect(referencesPage(a, target, '#new')).toBe(false)
  expect(referencesPage(a, { ...target, manual: 'guides-byoc' }, './beta#new')).toBe(false)
})

it.each([
  './unrelated#new', '/unrelated#new', '../beta#new', './concepts/beta#new', '/concepts/beta#new',
  'https://example.test/beta#new', '//example.test/beta#new', '%2f%2fexample.test/beta#new',
  './%2e%2e/beta#new', './beta?x=1#new', './beta%3fx=1#new', './beta%23new#new', './%ZZ#new',
])('rejects nonmatching or unsafe slug destinations: %s', url => {
  expect(referencesPage(a, { ...b, path: 'concepts/beta' }, url)).toBe(false)
})

function observedPage(identity: typeof a, links: string[]) {
  const commit = 'a'.repeat(40), sha256 = 'b'.repeat(64), {pageId, manual, path} = identity
  const source = {file: pageId + '.md', text: '## Section\n', sha256}
  const role: PageObservation = {
    commit, buildLock: {current: commit, next: commit}, engine: {name: 'test', version: '1'},
    repository: 'fixture', track: 'test', sourceFile: source.file, source, files: [source], localInputs: [source],
    blocks: [], dependencies: [], targets: [{manual, path}], rawErrors: [], errors: [], images: [],
    imageStatus: 'observed', outputStatus: 'observed', hasChannelRules: false,
    manuals: [{manual, path, markdown: source.text, output: source.text, headings: [{anchor: 'section', text: 'Section', line: 1}],
      references: links.map(url => ({url, line: 2, start: 0, end: url.length}))}],
  }
  const page = {pageId, oldNext: role, current: role, candidateNext: role}
  const impact = analyzeUpdates({schema_version: 1, pages: [page], versions: {master: commit, dev: commit, tools: {test: '1'}}}).pages[0]
  return {page, impact}
}

const toPeer = './beta#section'
it('requires observed bytes, provenance and matching output for images on both pages', () => {
  const source = observedPage(a, [toPeer]), peer = observedPage(b, ['#section'])
  const original = 'https://example.test/figure.png', sha256 = 'c'.repeat(64)
  for (const item of [source, peer]) {
    const role = item.page.current, {commit} = role
    const image: PageObservation['images'][number] = {
      original, origin: {kind: 'external', uri: original, policy: 'paired-read'}, observed: {sha256, bytes: 42},
      emitted: {sha256, address: '/images/figure.png'},
      uses: [{...role.targets[0], channel: 'next', commit, adaptedLine: 3, origins: [],
        reference: {url: original, line: 3, start: 0, end: original.length}}],
    }
    const prove = (candidate: typeof image) => {
      const observed = {...role, images: [candidate]}
      const page = {...item.page, current: observed, oldNext: observed, candidateNext: observed}
      const impact = analyzeUpdates({schema_version: 1, pages: [page], versions: {master: commit, dev: commit, tools: {test: '1'}}}).pages[0]
      return item === source ? provesStableFragmentPair({page, impact}, peer, [a, b, c])
        : provesStableFragmentPair(source, {page, impact}, [a, b, c])
    }
    expect(prove(image)).toBe(true)
    expect(prove({...image, observed: null})).toBe(false)
    expect(prove({...image, origin: {kind: 'unavailable', reason: 'missing'}})).toBe(false)
    expect(prove({...image, emitted: {...image.emitted, sha256: 'd'.repeat(64)}})).toBe(false)
  }
})

it('accepts only a closed fragment pair with complete observations on both comparison axes', () => {
  const source = observedPage(a, [toPeer, 'https://example.test/page#external']), peer = observedPage(b, ['#section'])
  const members = [a, b, c]
  expect(provesStableFragmentPair(source, peer, members)).toBe(true)
  for (const item of [source, peer]) {
    const prove = (changed: typeof item) => item === source
      ? provesStableFragmentPair(changed, peer, members) : provesStableFragmentPair(source, changed, members)
    for (const role of ['current', 'oldNext', 'candidateNext'] as const) {
      for (const patch of [{imageStatus: 'unavailable'}, {outputStatus: 'unobserved'}, {manuals: []}, {source: null}] as const) {
        expect(prove({...item, page: {...item.page, [role]: {...item.page[role], ...patch}}})).toBe(false)
      }
    }
    for (const key of ['sourceImpact', 'promotion'] as const) {
      const axis = item.impact[key]
      for (const anchors of [[], [{...axis.anchors[0], status: 'advisory'}], [{...axis.anchors[0], kind: 'renamed'}]]) {
        expect(prove({...item, impact: {...item.impact, [key]: {...axis, anchors}}})).toBe(false)
      }
    }
  }
  expect(provesStableFragmentPair(source, peer, [...members, {...b, manual: c.manual}])).toBe(false)
  expect(provesStableFragmentPair(source, observedPage(b, ['./alpha#section']), members)).toBe(false)
})

it.each(['./beta#unknown', './alpha#section', './gamma#section', '#unknown', './beta?x#section', '../beta#section',
  './beta%23section#section', './beta#', './beta#section#part', 'https://#broken', '//other.test/#section',
])('falls back for an unresolved or ambiguous additional fragment: %s', url => {
  const source = observedPage(a, [toPeer, url]), peer = observedPage(b, [])
  expect(provesStableFragmentPair(source, peer, [a, b, c])).toBe(false)
  expect(provesStableFragmentPair(observedPage(a, [toPeer]), observedPage(b, [url]), [a, b, c])).toBe(false)
})
