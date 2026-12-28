// @vitest-environment node
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { assign, readGroups } from '../assignment.ts'
import { parseOwnership } from '../ownership.ts'
import type { RestUse, RestGate } from '../rest-types.ts'

const toc = (page: string, line: number) => ({
  id: 'en/cloud/' + page, bindings: [{ kind: 'channel' as const, file: 'toc/en/guides/basic.yaml', line }],
})
const native = { id: 'alpha', targets: ['a', 'b'] }
const pages = [toc('intro', 2), toc('example', 3), ...native.targets.map(id => ({
  id, bindings: [{ kind: 'feature' as const, feature: 'alpha', file: id + '.md' }],
}))]
const use: RestUse = { method: 'post', path: '/search', location: ['parameters', '2'],
  parameter: { in: 'query', name: 'limit' }, languages: ['en-US', 'zh-CN'] }
function gate(id: string, uses: RestUse[]) {
  const rest: RestGate = { file: 'demo.json', pointer: '/' + id, channel: 'include', kind: 'parameter', uses }
  return { id, rest }
}
const rest = [gate('limit', [use, { ...use, path: '/lookup' }]),
  gate('count', [{ ...use, location: ['parameters', '3'], parameter: { in: 'query', name: 'count' } }])]
const path = 'config/promotion/groups/'
const text = [
  'schema_version: 1', 'mode: extend', 'id: alpha', 'planned_version: "2027.01"', 'owners: [alice]', 'bindings:',
  '  - {kind: toc-page, site: en, page: intro, key: guide, source_pr: 2917}',
  '  - {kind: reference, manual: rest, page: "post /search", segment: parameters/query/limit, key: api, owners: [bob]}',
  '  - {kind: toc-page, site: en, page: example, planned_version: null}', 'units:',
  '  - {id: launch, bindings: [guide, api]}',
].join('\n')
function parse(input = text) {
  return parseOwnership(new Map([[path + 'alpha.yaml', input]]), new Map([['alpha', []]]))
}

it('keeps native gates intact, links named parameters across operations, and inherits or overrides the plan', () => {
  const before = JSON.stringify({ pages, rest })
  const plan = assign(pages, rest, parse())
  expect(plan.features).toEqual([{ id: 'alpha', plannedVersion: '2027.01', targets: ['a', 'b', 'en/cloud/example', 'en/cloud/intro', 'limit'] }])
  expect(plan.unassigned).toEqual([])
  expect(plan.unassignedRest).toEqual(['count'])
  expect(plan.releaseUnits).toHaveLength(3)
  expect(plan.releaseUnits).toEqual(expect.arrayContaining([
    expect.objectContaining({ targets: ['a', 'b'], owners: ['alice'], plannedVersion: '2027.01' }),
    expect.objectContaining({ targets: ['en/cloud/intro', 'limit'], owners: ['alice', 'bob'], plannedVersion: '2027.01' }),
    expect.objectContaining({ targets: ['en/cloud/example'], plannedVersion: null }),
  ]))
  expect(JSON.stringify({ pages, rest })).toEqual(before)
  expect(assign(pages, rest, parse(text.replace('2027.01', '2027.05').replace('alice', 'other')))
    .releaseUnits.map(u => u.id)).toEqual(plan.releaseUnits.map(u => u.id))
})

it('rejects overlapping references, missing gates and partial ownership of inherited TOC switches', () => {
  const other = parseOwnership(new Map([[path + 'new.yaml', [
    'schema_version: 1', 'id: new', 'mode: standalone', 'summary: New', 'bindings:',
    '  - {kind: reference, manual: rest, page: "post /lookup"}',
  ].join('\n')]]), new Map())
  expect(() => assign(pages, rest, [...parse(), ...other])).toThrow(/new.yaml.*alpha.yaml/)
  expect(() => assign(pages, rest, parse(text.replace('query/limit', 'query/missing')))).toThrow(/alpha.yaml.*bindings/)
  expect(() => assign([...pages, toc('child', 2)], rest, parse())).toThrow(/child/)
  expect(() => assign(pages, rest, parse(text.replace('owners: [bob]', 'planned_version: null')))).toThrow(/launch/)
  expect(assign(pages, rest, other).unassignedRest).toEqual(['count'])
})

it('only reads the requested revision and rejects a second definition during migration', () => {
  const { root, commit } = repository()
  const first = commit({ [path + 'alpha.yaml']: text.replace('mode: extend', 'mode: standalone\nsummary: Project') })
  const invalid = commit({ 'releases/features/alpha.yaml': 'id: alpha\nsummary: Project\nstage: next\n' })
  const migrated = commit({ [path + 'alpha.yaml']: text })
  expect(readGroups(root, first)[0].mode).toBe('standalone')
  expect(() => readGroups(root, invalid)).toThrow(/alpha.yaml/)
  expect(readGroups(root, migrated)).toEqual(parse())
})

it('does not let a user binding key silently enlist the implicit native switch', () => {
  const overridden = parse(text.replace('key: guide', 'key: feature/alpha').replace('[guide, api]', '[feature/alpha, api]'))
  const plan = assign(pages, rest, overridden)
  expect(plan.releaseUnits.find(u => u.targets.includes('a'))?.targets).toEqual(['a', 'b'])
})

it('identifies a property under a media type using JSON Pointer escaping', () => {
  const property = gate('field', [{ ...use, parameter: undefined, location: ['responses', '200', 'application/json', 'a~b'] }])
  const proposed = parse(text.replace('parameters/query/limit', 'responses/200/application~1json/a~0b'))
  expect(assign(pages, [property], proposed).features[0].targets).toContain('field')
})
