// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseOwnership, type Group } from '../ownership.ts'

const path = (id: string) => `config/promotion/groups/${id}.yaml`
const native = new Map([['project', ['base']], ['base', []]])
const guide = { kind: 'toc-page', site: 'en', page: 'intro', key: 'guide' }
const rest = { kind: 'reference', manual: 'rest', page: 'get /v2/{id}', key: 'api' }
const studio = { schema_version: 1, id: 'studio', mode: 'standalone', summary: 'Studio', bindings: [guide, rest] }
const project = { schema_version: 1, id: 'project', mode: 'extend' }
const unit = { id: 'first', bindings: ['guide'] }

function parse(config: object, id = 'studio'): Group {
  return parseOwnership(new Map([[path(id), JSON.stringify(config)]]), native)[0]
}

describe('promotion ownership', () => {
  it('keeps only supplied groups, resolves forward references and inherits native dependencies', () => {
    expect(parseOwnership(new Map(), native)).toEqual([])
    const groups = parseOwnership(new Map([
      [path('studio'), JSON.stringify({ ...studio, depends_on: ['project', 'extra'] })],
      [path('project'), JSON.stringify({ ...project, owners: ['Writer'] })],
      [path('extra'), JSON.stringify({ ...studio, id: 'extra' })],
    ]), native)
    expect(groups.map(group => group.id)).toEqual(['extra', 'project', 'studio'])
    expect(groups[1]).toStrictEqual({
      id: 'project', mode: 'extend', file: path('project'), dependsOn: ['base'],
      plannedVersion: null, owners: ['Writer'], bindings: [], units: [],
    })
    expect(groups[2].dependsOn).toEqual(['project', 'extra'])
    expect(groups[2].bindings[0]).toMatchObject({ plannedVersion: null, owners: [] })
  })

  it('normalizes the three binding kinds and explicit units, preserving unscheduled overrides', () => {
    const yaml = `schema_version: 1
mode: extend
id: project
planned_version: "2027.01"
owners: [Li-Yun, writer2]
bindings:
  - {kind: feature, key: stage, source_pr: 2369}
  - {kind: toc-page, site: en, page: intro, key: guide, planned_version: null}
  - kind: reference
    manual: rest
    page: "get /v2/{id}"
    segment: parameters/0
    key: api
    owners: [other]
    planned_version: "2027.02"
units:
  - {id: docs, bindings: [guide, api], depends_on: [core]}
  - {id: core, bindings: [stage]}
`
    const owners = ['Li-Yun', 'writer2']
    expect(parseOwnership(new Map([[path('project'), yaml]]), native)).toStrictEqual([{
      id: 'project', mode: 'extend', file: path('project'), dependsOn: ['base'], plannedVersion: '2027.01', owners,
      bindings: [
        { kind: 'feature', key: 'stage', plannedVersion: '2027.01', owners, sourcePr: 2369 },
        { ...guide, plannedVersion: null, owners },
        { ...rest, segment: 'parameters/0', plannedVersion: '2027.02', owners: ['other'] },
      ],
      units: [
        { id: 'docs', bindings: ['guide', 'api'], dependsOn: ['core'] },
        { id: 'core', bindings: ['stage'], dependsOn: [] },
      ],
    }])
  })

  it('derives distinct keys from locators, independent of order and scheduling metadata', () => {
    const bindings = [
      { ...guide, key: undefined },
      { ...rest, key: undefined, segment: 'parameters/0' },
      { ...rest, key: undefined, segment: 'parameters/1' },
    ]
    const group = parse({ ...studio, bindings })
    expect(group).toMatchObject({ id: 'studio', summary: 'Studio', dependsOn: [], units: [] })
    const keys = group.bindings.map(binding => binding.key)
    expect(new Set(keys).size).toBe(3)
    expect(keys.every(key => !!key)).toBe(true)
    const reordered = bindings.slice().reverse().map(item => Object.fromEntries(Object.entries(item).reverse()))
    const changed = parse({ ...studio, bindings: reordered, owners: ['A'], planned_version: 'v2' })
    expect(changed.bindings.map(binding => binding.key)).toEqual(keys.slice().reverse())
  })

  it('leaves unlisted bindings out of explicit units and keeps inherited owner lists independent', () => {
    const group = parse({
      ...studio, planned_version: null, owners: ['writer'], units: [unit],
      bindings: [guide, rest, { ...guide, key: 'other', page: 'other', owners: [] }],
    })
    expect(group.units).toEqual([{ ...unit, dependsOn: [] }])
    group.bindings[0].owners.push('reviewer')
    expect(group.owners).toEqual(['writer'])
    expect(group.bindings[1].owners).toEqual(['writer'])
    expect(group.bindings[2].owners).toEqual([])
  })

  it('reports the source line and nested field, including duplicate YAML keys', () => {
    const read = (tail: string) => parseOwnership(new Map([[path('studio'),
      'schema_version: 1\nid: studio\nmode: standalone\nsummary: Studio\nbindings:\n  - kind: toc-page\n    site: en\n' + tail,
    ]]), native)
    expect(() => read('    page: intro\n    surprise: true')).toThrow(/studio\.yaml:9.*bindings\[0\]\.surprise/)
    expect(() => read('    page: intro\n    page: other')).toThrow(/studio\.yaml:9.*duplicat/i)
    expect(() => read('    page: [')).toThrow(/studio\.yaml:\d+/)
  })

  it.each([
    [{ schema_version: undefined }, 'schema_version'], [{ schema_version: '1' }, 'schema_version'],
    [{ schema_version: 2 }, 'schema_version'], [{ mode: 'new' }, 'mode'], [{ id: 'bad_id' }, 'id'],
    [{ id: 'different' }, 'id'], [{ summary: ' ' }, 'summary'], [{ summary: undefined }, 'summary'],
    [{ depends_on: 'base' }, 'depends_on'], [{ depends_on: ['base', 'base'] }, 'depends_on'],
    [{ planned_version: 1 }, 'planned_version'], [{ planned_version: ' ' }, 'planned_version'],
    [{ owners: 'writer' }, 'owners'], [{ owners: ['@writer'] }, 'owners'], [{ owners: ['a--b'] }, 'owners'],
    [{ owners: ['a'.repeat(40)] }, 'owners'], [{ owners: ['writer', 'Writer'] }, 'owners'],
    [{ stage: 'next' }, 'stage'], [{ bindings: {} }, 'bindings'], [{ units: null }, 'units'],
  ])('rejects invalid group fields %j', (override, field) => {
    expect(() => parse({ ...studio, ...override })).toThrow(`${path('studio')}:1`)
    expect(() => parse({ ...studio, ...override })).toThrow(field)
  })

  it.each(['undo', 'refresh'])('reserves the command %s', id => {
    expect(() => parse({ ...studio, id }, id)).toThrow(/\.yaml:1.*id.*reserved/i)
    expect(() => parseOwnership(new Map(), new Map([[id, []]]))).toThrow(`releases/features/${id}.yaml: id`)
  })

  it('forbids mismatched paths, missing native features and native redefinitions', () => {
    expect(() => parseOwnership(new Map([['studio.yaml', JSON.stringify(studio)]]), native)).toThrow(/studio\.yaml:1.*id/)
    expect(() => parse({ ...project, id: 'studio' })).toThrow(/studio\.yaml:1.*native/i)
    expect(() => parse({ ...studio, id: 'project' }, 'project')).toThrow(/project\.yaml:1.*native/i)
    expect(() => parse({ ...project, summary: 'again' }, 'project')).toThrow(/project\.yaml:1.*summary/)
    expect(() => parse({ ...project, depends_on: [] }, 'project')).toThrow(/project\.yaml:1.*depends_on/)
  })

  it.each([
    [{ kind: 'feature' }, 'kind'], [{ kind: 'shared-guide' }, 'kind'],
    [{ ...guide, site: 'zh-CN' }, 'site'], [{ ...guide, site: undefined }, 'site'],
    [{ ...guide, page: 'bad/page' }, 'page'], [{ ...guide, segment: 'x' }, 'segment'],
    [{ ...rest, manual: 'cli' }, 'manual'], [{ ...rest, page: undefined }, 'page'],
    [{ ...rest, page: 'fetch /v2' }, 'page'], [{ ...rest, page: 'post v2' }, 'page'],
    [{ ...rest, page: 'get /v2 x' }, 'page'], [{ ...rest, segment: ' ' }, 'segment'],
    [{ ...rest, segment: 12 }, 'segment'], [{ ...rest, planned_version: false }, 'planned_version'],
    [{ ...guide, source_pr: 0 }, 'source_pr'], [{ ...guide, source_pr: 1.5 }, 'source_pr'],
    [{ ...guide, key: '' }, 'key'], [{ ...guide, owners: ['bad name'] }, 'owners'],
  ])('rejects invalid bindings %j', (binding, field) => {
    expect(() => parse({ ...studio, bindings: [binding] })).toThrow(`bindings[0].${field}`)
  })

  it('rejects duplicate keys, repeated or overlapping locators and subdivision of a native stage', () => {
    const check = (...bindings: object[]) => parse({ ...studio, bindings })
    expect(() => check(guide, { ...rest, key: 'guide' })).toThrow('bindings[1].key')
    expect(() => check(guide, { ...guide, key: 'second' })).toThrow('bindings[1]')
    const parameter = { ...rest, key: 'part', segment: 'parameters/0' }
    const operation = { ...rest, key: 'operation', segment: '$operation' }
    expect(check(operation, parameter).bindings).toMatchObject([operation, parameter])
    expect(() => check(operation, rest)).toThrow('bindings[1]')
    expect(() => check(operation, { ...operation, key: 'alias' })).toThrow('bindings[1]')
    expect(() => check(parameter, rest)).toThrow('bindings[1]')
    expect(() => check(rest, parameter)).toThrow('bindings[1]')
    expect(() => check(parameter, { ...parameter, key: 'other' })).toThrow('bindings[1]')
    const extend = (...bindings: object[]) => parse({ ...project, bindings }, 'project')
    expect(() => extend({ kind: 'feature', page: 'intro' })).toThrow('bindings[0].page')
    expect(() => extend({ kind: 'feature', key: 'a' }, { kind: 'feature', key: 'b' })).toThrow('bindings[1]')
  })

  it.each([
    [[{ ...unit, extra: true }], 'units[0].extra'],
    [[{ ...unit, bindings: [] }], 'units[0].bindings'],
    [[{ ...unit, bindings: ['missing'] }], 'units[0].bindings[0]'],
    [[{ ...unit, bindings: ['guide', 'guide'] }], 'units[0].bindings[1]'],
    [[unit, { id: 'second', bindings: ['guide'] }], 'units[1].bindings[0]'],
    [[unit, { ...unit, bindings: ['api'] }], 'units[1].id'],
    [[{ ...unit, depends_on: ['unknown'] }], 'units[0].depends_on[0]'],
    [[{ ...unit, depends_on: ['first'] }], 'units[0].depends_on[0]'],
    [[unit, { id: 'second', bindings: ['api'], depends_on: ['first', 'first'] }], 'units[1].depends_on[1]'],
  ])('rejects invalid or overlapping units %j', (units, field) => {
    expect(() => parse({ ...studio, units })).toThrow(field)
  })

  it('locates unit and feature dependency cycles and missing prerequisites, including native edges', () => {
    const units = [{ ...unit, depends_on: ['second'] }, { id: 'second', bindings: ['api'], depends_on: ['first'] }]
    expect(() => parse({ ...studio, units })).toThrow(/units\[1\]\.depends_on\[0\].*first -> second -> first/)
    expect(() => parse({ ...studio, depends_on: ['missing'] })).toThrow(/studio\.yaml:1.*depends_on\[0\].*missing/)
    const files = new Map([
      [path('studio'), JSON.stringify({ ...studio, depends_on: ['second'] })],
      [path('second'), JSON.stringify({ ...studio, id: 'second', depends_on: ['studio'] })],
    ])
    expect(() => parseOwnership(files, native)).toThrow(/\.yaml:1.*depends_on\[0\].*cycle/i)
    const mixed = new Map([[path('studio'), JSON.stringify({ ...studio, depends_on: ['project'] })]])
    expect(() => parseOwnership(mixed, new Map([['project', ['studio']]]))).toThrow(/depends_on\[0\].*cycle/i)
    expect(() => parseOwnership(mixed, new Map([['project', ['missing']]])))
      .toThrow(/releases\/features\/project\.yaml.*depends_on\[0\].*missing/)
  })
})
