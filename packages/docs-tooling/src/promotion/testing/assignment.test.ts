// @vitest-environment node
import { expect, it } from 'vitest'
import { repository } from '../../features/testing/release-fixture.ts'
import { assign, readGroups } from '../assignment.ts'
import { parseOwnership } from '../ownership.ts'
import type { RestUse, RestGate } from '../rest-types.ts'

const toc = (page: string, line: number) => ({
  id: 'en/cloud/' + page, bindings: [{ kind: 'channel' as const, tocChannel: 'next' as const, file: 'toc/en/guides/basic.yaml', line }],
})
const native = { id: 'alpha', targets: ['a', 'b'] }
const pages = [toc('intro', 2), toc('example', 3), ...native.targets.map(id => ({
  id, bindings: [{ kind: 'feature' as const, feature: 'alpha', file: id + '.md' }],
}))]
const use: RestUse = { method: 'post', path: '/search', location: ['parameters', '2'],
  parameter: { in: 'query', name: 'limit' }, languages: ['en-US', 'zh-CN'] }
function gate(id: string, uses: RestUse[], kind: RestGate['kind'] = 'parameter', channel: RestGate['channel'] = 'include') {
  const rest: RestGate = { file: 'demo.json', pointer: '/' + id, channel, kind, uses }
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

it.each(['undo', 'refresh'])('refuses a native %s without a promotion file, including in fallback units', id => {
  const { root, commit } = repository()
  const file = `releases/features/${id}.yaml`
  const master = commit({ [file]: `id: ${id}\nsummary: Example\nstage: next\n` })
  expect(() => readGroups(root, master)).toThrow(file)
  const fallback = assign([{ id: 'page', bindings: [{ kind: 'feature', feature: id, file: 'page.md' }] }], [], [])
  expect(fallback).toMatchObject({ features: [], releaseUnits: [], unassigned: ['page'] })
})

const active: RestUse = { method: 'post', path: '/search', location: [], languages: ['en-US', 'zh-CN'] }
const search = gate('search', [active], 'operation')
const lookup = gate('lookup', [{ ...active, path: '/lookup' }], 'operation')
const page = { kind: 'reference', manual: 'rest', page: 'post /search' }
const operation = { ...page, segment: '$operation', key: 'op' }
const limit = { ...page, segment: 'parameters/query/limit', key: 'limit' }
function groups(...configs: { id: string; bindings: object[]; units?: object[]; depends_on?: string[] }[]) {
  return parseOwnership(new Map(configs.map(config => [path + config.id + '.yaml', JSON.stringify({
    schema_version: 1, mode: 'standalone', summary: 'Example', ...config,
  })])), new Map())
}

it('selects only the operation or the entire page and rejects overlaps across files', () => {
  const gates = [search, ...rest]
  const plan = assign([], gates, groups({ id: 'api', bindings: [operation, { ...limit, planned_version: 'later' }] }))
  expect(plan.releaseUnits).toMatchObject([
    { switches: ['search'], dependsOn: [], plannedVersion: null },
    { switches: ['limit'], dependsOn: ['api/switch/search'], plannedVersion: 'later' },
  ])
  expect(plan.unassignedRest).toEqual(['count'])
  const all = assign([], gates, groups({ id: 'api', bindings: [page] }))
  expect(all.unassignedRest).toEqual([])
  expect(all.releaseUnits.map(unit => unit.dependsOn)).toEqual([[], ['api/switch/search'], ['api/switch/search']])
  expect(() => assign([], gates, groups({ id: 'api', bindings: [page] }, { id: 'part', bindings: [operation] })))
    .toThrow(/part.yaml.*api.yaml.*search/)
  expect(() => assign([], rest, groups({ id: 'api', bindings: [operation] }))).toThrow(/api.yaml.*bindings/)
  expect(() => assign([], [gate('malformed', [active], 'property')], groups({ id: 'api', bindings: [operation] })))
    .toThrow(/api.yaml.*bindings/)
})

it('checks every live consumer of a shared parameter and keeps unassigned prerequisites visible', () => {
  const shared = gate('shared', [...rest[0].rest.uses, { ...use, path: '/old', revision: 'dev' }])
  const gates = [
    shared, search, lookup, gate('old', [{ ...active, path: '/old' }], 'operation'),
    gate('method', [{ ...active, method: 'get' }], 'operation'),
    gate('locale', [{ ...active, languages: ['ja-JP'] }], 'operation'),
    gate('retired', [active], 'operation', 'exclude'),
    gate('prior-use', [{ ...active, revision: 'dev' }], 'operation'),
    { ...gate('prior-candidate', [active], 'operation'), revision: 'dev' },
  ]
  const field = { id: 'field', bindings: [limit] }
  const alone = assign([], gates, groups(field))
  expect(alone.releaseUnits[0]).toMatchObject({ dependsOn: [], unresolvedSwitches: ['lookup', 'search'] })
  const config = groups(field, {
    id: 'later', bindings: [{ ...operation, page: 'post /lookup' }], units: [{ id: 'batch', bindings: ['op'] }],
  })
  expect(assign([], gates, config).releaseUnits[0]).toMatchObject({
    switches: ['shared'], dependsOn: ['later/unit/batch'], unresolvedSwitches: ['search'],
  })
})

it('matches exact ancestor paths, merges explicit dependencies and skips edges inside a linked unit', () => {
  const location = ['responses', '200', 'content', 'application/json', 'schema', 'properties', 'data']
  const parent = { ...active, location }
  const child = { ...active, location: [...location, 'items', 'properties', 'a/b'] }
  const gates = [
    search, gate('data', [parent], 'property'), gate('value', [child], 'property'),
    gate('prefix', [{ ...parent, location: [...location.slice(0, -1), 'dat'] }], 'property'),
    gate('status', [{ ...parent, location: ['responses', '201', ...location.slice(2)] }], 'property'),
  ]
  const segment = 'responses/200/content/application~1json/schema/properties/data'
  const data = { ...page, segment, key: 'data' }
  const value = { ...page, segment: segment + '/items/properties/a~1b', key: 'value' }
  const ambiguous = [...gates, gate('retiring', [parent], 'property', 'exclude')]
  const alone = assign([], ambiguous, groups({ id: 'single', bindings: [value] }))
  expect(alone.releaseUnits[0].unresolvedSwitches).toEqual(['data', 'search'])
  const config = groups({ id: 'api', bindings: [operation, data, value], units: [
    { id: 'root', bindings: ['data', 'op'] }, { id: 'leaf', bindings: ['value'], depends_on: ['root'] },
  ] })
  expect(() => assign([], ambiguous, config)).toThrow(/api.yaml.*bindings\[1\]/)
  expect(assign([], gates, config).releaseUnits).toMatchObject([
    { id: 'api/unit/root', dependsOn: [], unresolvedSwitches: [] },
    { id: 'api/unit/leaf', dependsOn: ['api/unit/root'], unresolvedSwitches: [] },
  ])
})

it('rejects structural cycles introduced by explicit dependencies or by linking units in different groups', () => {
  const config = groups({ id: 'api', bindings: [operation, limit], units: [
    { id: 'root', bindings: ['op'], depends_on: ['leaf'] }, { id: 'leaf', bindings: ['limit'] },
  ] })
  expect(() => assign([], [search, ...rest], config)).toThrow(/api.yaml.*cycle.*root.*leaf.*root/i)
  const units = [{ id: 'batch', bindings: ['op', 'limit'] }]
  const cross = groups(
    { id: 'alpha', bindings: [operation, { ...limit, page: 'post /lookup' }], units },
    { id: 'beta', bindings: [{ ...operation, page: 'post /lookup' }, limit], units },
  )
  const gates = [search, lookup, gate('a', [use]), gate('b', [{ ...use, path: '/lookup' }])]
  expect(() => assign([], gates, cross)).toThrow(/\.yaml.*cycle.*alpha\/unit\/batch.*beta\/unit\/batch/i)
})

it('detects a feature prerequisite that contradicts the operation required by its parameter', () => {
  const config = groups(
    { id: 'endpoint', bindings: [operation], depends_on: ['field'] },
    { id: 'field', bindings: [limit] },
  )
  expect(() => assign([], [search, ...rest], config)).toThrow(/\.yaml.*cycle.*endpoint.*field.*endpoint/i)
})

it('does not let a new plan claim removed TOC or native switches awaiting publication', () => {
  const old = pages.map(page => ({ ...page, bindings: page.bindings.map(b => ({ ...b, revision: 'published' })) }))
  expect(() => assign(old, rest, parse())).toThrow(/alpha.yaml.*bindings/)
  expect(assign(old, rest, []).releaseUnits).toEqual([])
  const mixed = assign([pages[0], pages[1], pages[2], old[3]], rest, parse())
  expect(mixed.releaseUnits.flatMap(unit => unit.targets)).not.toContain('b')
  expect(mixed.unassigned).toContain('b')
})

it('ignores old retirements while checking all current mounts for a toc-page claim', () => {
  const next = toc('foo', 3)
  const retired = { ...next.bindings[0], line: 2, tocChannel: 'retire-in-next' as const }
  const config = groups({ id: 'demo', bindings: [{ kind: 'toc-page', site: 'en', page: 'foo' }] })
  expect(() => assign([{ ...next, bindings: [retired, ...next.bindings] }], [], config))
    .toThrow(/demo.yaml.*bindings\[0\].*retire-in-next/)
  const old = { ...retired, revision: 'published' }
  expect(assign([{ ...next, bindings: [old, ...next.bindings] }], [], config).releaseUnits)
    .toMatchObject([{ targets: ['en/cloud/foo'], unresolvedSwitches: [] }])
})

it('checks cycles after linking the owning parent unit, using the YAML file as part of the switch identity', () => {
  const parent = { ...toc('parent', 1).bindings[0], tocNode: '/pages/0' }
  const child = { ...parent, tocNode: '/pages/0/pages/0', tocParents: [{ tocNode: parent.tocNode, channel: 'next' as const }] }
  const bindings = ['parent', 'child'].map(page => ({ page, kind: 'toc-page', site: 'en', key: page }))
  const config = groups({ id: 'demo', bindings, units: [
    { id: 'top', bindings: ['parent'], depends_on: ['bottom'] }, { id: 'bottom', bindings: ['child'] },
  ] })
  const top = { id: 'en/cloud/parent', bindings: [parent] }
  const bottom = { id: 'en/cloud/child', bindings: [child] }
  expect(() => assign([top, bottom], [], config)).toThrow(/demo.yaml.*cycle.*top.*bottom.*top/)
  const other = { ...top, bindings: [{ ...parent, file: 'toc/en/guides/other.yaml' }] }
  expect(assign([other, bottom], [], config).releaseUnits[1].unresolvedSwitches)
    .toEqual(['toc/en/guides/basic.yaml#/pages/0'])
})
