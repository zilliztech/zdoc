// @vitest-environment node
import { expect, it } from 'vitest'
import { alpha, beta, pending, repository } from '../../features/testing/release-fixture.ts'
import { guideRisk } from '../guide-risk.ts'
import { scopeSummary, writingScope } from '../writing-scope.ts'

const toc = 'toc/en/guides/examples.yaml'
const source = 'cloud-docs/guides/pages/demo/source.md'
const group = 'config/promotion/groups/search.yaml'
const plan = 'schema_version: 1\nmode: standalone\nid: search\nsummary: PRIVATE\nbindings:\n  - {kind: toc-page, page: demo, site: en}'
const open = { complete: true, candidates: [] }
const demo = {
  'toc/en/guides/index.yaml': 'sections: [{group: Examples, file: examples.yaml}]',
  [toc]: 'pages: [demo]',
  'cloud-docs/guides/pages/demo/page.yaml':
    'schema_version: 1\npublish: [{manual: guides, path: demo}, {manual: guides-byoc, path: other/demo}]',
  [source]: '# Demo\n\nPublic\n',
}

it('uses the changed native block only, even on a shared page and on an ordinary correction', () => {
  const { root, commit } = repository()
  const text = demo[source] + '\n<Feature id="alpha">\n<include target="saas">\nPRIVATE\n</include>\n</Feature>\n\n' +
    '<Feature id="beta">Second</Feature>\n'
  const base = commit({ ...demo, [source]: text, [alpha]: pending, [beta]: pending.replace('alpha', 'beta') })
  const head = commit({ [source]: text.replace('PRIVATE', 'PRIVATE updated') })
  const risk = guideRisk(root, base, head)
  expect(risk.items.map(i => i.product)).toEqual(['SaaS'])
  const scope = writingScope(root, base, head, base, open, risk.items)
  expect(scope.issues).toEqual([])
  expect(scope.units).toMatchObject([{ feature: 'alpha', items: [{ audiences: ['en SaaS'] }] }])
  expect(JSON.stringify(scope)).not.toMatch(/PRIVATE|Second/)
  const correction = commit({ [source]: text.replace('Public', 'Public correction') })
  expect(writingScope(root, base, correction, base, open, guideRisk(root, base, correction).items).units).toEqual([])
  const metadata = commit({ [source]: text, [alpha]: pending.replace('Sample', 'PRIVATE meaning') })
  const changed = writingScope(root, base, metadata, base, open)
  expect(changed.units).toMatchObject([{ feature: 'alpha', items: [{ audiences: ['en SaaS'] }] }])
  expect(scopeSummary(changed).join('\n')).not.toMatch(/PRIVATE|BYOC/)
})

it('limits TOC-only ownership to the gated manual for claims, pending changes and removals', () => {
  const { root, commit } = repository()
  const base = commit({ ...demo, [toc]: 'pages: [{page: demo, targets: [saas], channel: next}, {page: demo, targets: [paas]}]' })
  const head = commit({ [group]: plan })
  const claim = writingScope(root, base, head, base, open)
  expect(claim.issues).toEqual([])
  expect(claim.units).toMatchObject([{ feature: 'search', items: [{ audiences: ['en SaaS'] }] }])
  const edit = commit({ [source]: demo[source] + '\n<include target="paas">\nPRIVATE\n</include>\n' })
  const risk = guideRisk(root, head, edit)
  expect(risk.items.map(i => i.product)).toEqual(['BYOC'])
  expect(writingScope(root, head, edit, head, open, risk.items).units).toEqual([])
  const unbind = commit({ [group]: null })
  const scope = writingScope(root, edit, unbind, edit, open)
  expect(scope.removed[0].items[0].audiences).toEqual(['en SaaS'])
  expect(scope.pending[0].audiences).toEqual(['en SaaS'])
})

it('keeps projections that cannot prove a product out of the scope summary', () => {
  const { root, commit } = repository()
  const base = commit({ ...demo, [alpha]: pending })
  const head = commit({ [source]: demo[source] + '\n<Feature id="alpha">\n<include target="other">\nPRIVATE\n</include>\n</Feature>\n' })
  const scope = writingScope(root, base, head, base, open)
  expect(scope.issues.length).toBeGreaterThan(0)
  expect(scopeSummary(scope).join('\n')).toContain('待核实')
  expect(JSON.stringify(scope)).not.toMatch(/PRIVATE|en SaaS|en BYOC/)
})

it('shows a released TOC claim even when a separate legacy block was already unassigned', () => {
  const { root, commit } = repository()
  const base = commit({ ...demo, [group]: plan,
    [toc]: 'pages: [{page: demo, channel: next, targets: [saas]}, {page: demo, targets: [paas]}]',
    [source]: demo[source] + '\n<NextChannel action="include">\n<include target="paas">\nPRIVATE\n</include>\n</NextChannel>\n' })
  const head = commit({ [group]: null })
  const scope = writingScope(root, base, head, base, open)
  expect(scope.issues).toEqual([])
  expect(scope.removed).toHaveLength(1)
  expect(scope.pending).toMatchObject([{ audiences: ['en SaaS'] }])
})
