// @vitest-environment node
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { guideRisk } from '../guide-risk.ts'
import { folder } from '../rest-provenance.ts'
import { writingScope, scopeSummary } from '../writing-scope.ts'

const file = 'config/promotion/groups/search.yaml'
const native = 'releases/features/search.yaml'
const other = 'config/promotion/groups/other.yaml'
const page = 'cloud-docs/guides/pages/demo/'
const guide = {
  'toc/en/guides/index.yaml': 'sections: [{group: Examples, file: examples.yaml}]',
  'toc/en/guides/examples.yaml': 'pages: [{page: demo, channel: next}]',
  [page + 'source.md']: '# Demo\n\nPRIVATE\n',
  [page + 'page.yaml']: 'schema_version: 1\npublish: [{manual: guides, path: demo}]\n',
}
const route = '/v2/demo'
const param = (name: string) => ({ in: 'query', name, 'x-next-channel': 'include', 'x-include-target': ['zilliz'],
  schema: { type: 'integer' } })
const api = { [folder + 'demo.json']: JSON.stringify({
  openapi: '3.0.1', tags: [{ name: 'Demo (V2)' }], paths: {
    [route]: { post: { 'x-include-target': ['zilliz'], tags: ['Demo (V2)'], summary: 'PRIVATE',
      parameters: [param('limit'), param('offset')], responses: {} } },
  },
}) }
const plan = [
  'schema_version: 1', 'mode: standalone', 'id: search', 'summary: PRIVATE', 'planned_version: "2027.01"',
  'owners: [alice]', 'bindings:', '  - {kind: toc-page, page: demo, site: en}',
].join('\n')
const bind = '\n  - {kind: reference, manual: rest, page: "post /v2/demo", segment: parameters/query/limit, owners: [bob]}'
const open = { complete: true, candidates: [] }

it('uses only the declared parameter, retains unrelated legacy inventory and detects a plan-only PR', () => {
  const { root, commit, git } = repository()
  const base = commit({ ...guide, ...api, [file]: plan })
  const head = commit({ [file]: plan + bind })
  const scope = writingScope(root, base, head, base, open)
  expect(scope.issues).toEqual([])
  expect(scope.catalog).toMatchObject([{ id: 'search', state: 'reuse', file }])
  expect(scope.units).toMatchObject([{ feature: 'search', plannedVersion: '2027.01', owners: ['bob'] }])
  expect(scope.units[0].items[0].labels[0]).toContain('query/limit')
  expect(scope.unassigned).toHaveLength(1)
  expect(scope.unassigned[0].labels[0]).toContain('query/offset')
  const summary = scopeSummary(scope).join('\n')
  expect(summary).toMatch(/复用.*search/)
  expect(summary).toContain('query/limit')
  expect(summary).not.toMatch(/PRIVATE|@bob/)
  const revised = commit({ [file]: plan.replace('2027.01', '2027.03') + bind })
  expect(writingScope(root, base, revised, base, open).units).toHaveLength(2)
  const revert = commit({ [file]: plan })
  expect(writingScope(root, head, revert, head, open).removed).toHaveLength(1)
  expect(git(['status', '--porcelain'])).toBe('')
})

it('does not bind to another draft before or after a rename or close, even if the branch is stale', () => {
  const { root, commit } = repository()
  const base = commit({ ...guide, ...api })
  const head = commit({ [page + 'source.md']: '# Demo\n\nUpdated' })
  const draft = { id: 'search', file, draft: true, number: 512, head }
  const pending = writingScope(root, base, head, base, { complete: true, candidates: [draft] })
  expect(pending.catalog).toEqual([])
  expect(pending.unassigned).toHaveLength(3)
  expect(scopeSummary(pending).join('\n')).toContain('/pull/512')
  const renamed = writingScope(root, base, head, base, { complete: true, candidates: [{ ...draft, id: 'other', file: other }] })
  expect(renamed.units).toEqual([])
  expect(scopeSummary(renamed).join('\n')).not.toContain('search')
  expect(writingScope(root, base, head, base, open).units).toEqual([])
  const branch = commit({ [file]: plan })
  expect(writingScope(root, base, branch, base, open).catalog[0].state).toBe('new')
  expect(writingScope(root, base, branch, base, { complete: true, candidates: [draft] }).catalog[0].state).toBe('review')
  const upstream = commit({ [file]: null, [native]: 'id: search\nsummary: PRIVATE\nstage: next' })
  expect(writingScope(root, base, branch, upstream, open).catalog[0].state).toBe('review')
  const merged = writingScope(root, base, head, upstream, open)
  expect(merged.catalog).toMatchObject([{ id: 'search', file: native, state: 'available' }])
  expect(merged.units).toEqual([])
})

it('records conflicts without asserting author approval or exposing raw diagnostics', () => {
  const { root, commit } = repository()
  const base = commit({ ...guide, ...api })
  const head = commit({ [file]: plan.replace('standalone', 'extend') })
  const scope = writingScope(root, base, head, base, { complete: false, candidates: [] })
  expect(scope.issues.length).toBeGreaterThan(0)
  expect(scope.units).toEqual([])
  expect(scope.unassigned).toHaveLength(3)
  const summary = scopeSummary(scope).join('\n')
  expect(summary).toContain('检索不完整')
  expect(summary).not.toContain('PRIVATE')
})

it('separates unassigned edits from untouched inventory and does not suggest a confirmed match', () => {
  const { root, commit } = repository()
  const base = commit({ ...guide, ...api, [native]: 'id: search\nsummary: Internal\nstage: next' })
  const head = commit({ [page + 'source.md']: '# Demo\n\nPRIVATE updated' })
  const { items } = guideRisk(root, base, head)
  const scope = writingScope(root, base, head, base, open, items)
  expect(scope.pending.map(item => item.id)).toEqual(['en/cloud/demo'])
  expect(scope.unassigned).toHaveLength(3)
  expect(scope.catalog[0].state).toBe('available')
  expect(scopeSummary(scope).join('\n').split('<details>')[0]).toContain('本次待确认 · 未归组')
  const target = commit({ [native]: 'id: search\nsummary: Internal\nstage: current' })
  expect(writingScope(root, base, head, target, open).catalog[0].state).toBe('review')
})
