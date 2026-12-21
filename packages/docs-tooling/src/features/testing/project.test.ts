// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseFeatureCatalog } from '../schema.ts'
import { projectFeatures } from '../project.ts'

function project(source: string, current: string[] = []) {
  const catalog = parseFeatureCatalog(new Map(['a', 'b', 'c', 'd'].map(id => [
    `releases/features/${id}.yaml`,
    `id: ${id}\nsummary: Test\nstage: ${current.includes(id) ? 'current' : 'next'}\ndepends_on: ${id === 'b' ? '[a]' : id === 'd' ? '[b]' : '[]'}`,
  ])))
  return projectFeatures(source, catalog, 'en')
}

const add = '<Feature id="a">new</Feature>'
const remove = '<Feature id="a" action="remove">old</Feature>'
const chain = '<Feature id="a"><Current>O</Current><Next>OA</Next><Next id="b">OAB</Next></Feature>'
const legacy = '<NextChannel action="include">legacy</NextChannel>'
const directives = '\n```py\n# next-channel-next-line\nprint(1)\n```\n'
const table = '| role | access |\n| --- | --- |\n| user | read |\n'
const rows = '<Feature id="a">\n<Current>\n| old | write |\n</Current>\n<Next>\n| new | edit |\n</Next>\n</Feature>\n'

describe('feature projection', () => {
  it('preserves plain Markdown and inert markers byte for byte', () => {
    const text = '\uFEFF# Intro\r\n\r\n`' + add + '`\r\n~~~js\r\n' + chain + '\r\n~~~\r\n<!-- ' + remove + ' -->\r\n{/* <Next> */}'
    expect(project(text)).toEqual({ currentMarkdown: text, nextMarkdown: text, hasChannelDiff: false, featureIds: [] })
  })

  it('does not pair an indented marker with the end of a separate code example', () => {
    const text = '# Heading\n\nCommon.\n\n    ~~~\n\n<Feature id="unknown">new</Feature>\n\n~~~py\nx\n~~~'
    expect(() => project(text)).toThrow(/FEATURE_UNKNOWN_ID/)
  })

  it('ignores opaque markers alongside live tags and respects site scope', () => {
    const text = ['`<Feature>`', '<!-- <NextChannel> -->', '~~~', chain, '~~~', ''].join('\n')
    const features = parseFeatureCatalog(new Map([
      ['releases/features/a.yaml', 'id: a\nstage: next\nsummary: A\nsites: [zh-CN]'],
    ]))
    expect(projectFeatures(text + add, features, 'zh-CN')).toMatchObject({
      currentMarkdown: text, nextMarkdown: text + 'new', featureIds: ['a'],
    })
    expect(() => projectFeatures(text + add, features, 'en')).toThrow(/FEATURE_UNKNOWN_ID/)
  })

  it('uses the legacy projector on separate pages, rejecting mixed source', () => {
    expect(project(legacy + directives)).toMatchObject({ featureIds: [], currentMarkdown: '```py\n```\n', nextMarkdown: 'legacy' + directives.replace('# next-channel-next-line\n', '') })
    for (const suffix of [legacy, directives]) {
      expect(() => project(add + suffix)).toThrow(/CLOUD_SOURCE_RAW_NEXT_CHANNEL_FORBIDDEN/)
    }
    expect(project(add + ' `' + legacy + '`').nextMarkdown).toBe('new `' + legacy + '`')
  })

  it('adds, removes and replaces content without touching surrounding prose', () => {
    const source = `Keep ${remove}${add}.\n\n<Feature id="c"><Current>v1</Current><Next>v2</Next></Feature>`
    expect(project(source)).toEqual({ currentMarkdown: 'Keep old.\n\nv1', nextMarkdown: 'Keep new.\n\nv2', hasChannelDiff: true, featureIds: ['a', 'c'] })
    expect(project(source, ['a']).currentMarkdown).toBe('Keep new.\n\nv1')
    expect(project(source, ['a', 'c']).hasChannelDiff).toBe(false)
    expect(project('<Feature id="a"><include target="saas">x</include></Feature>').nextMarkdown).toBe('<include target="saas">x</include>')
  })

  it('chooses the furthest active branch in declared order', () => {
    expect(project(chain)).toEqual({ currentMarkdown: 'O', nextMarkdown: 'OAB', hasChannelDiff: true, featureIds: ['a', 'b'] })
    expect(project(chain, ['a']).currentMarkdown).toBe('OA')
    expect(project(chain, ['a', 'b'])).toMatchObject({ currentMarkdown: 'OAB', hasChannelDiff: false })
  })

  it('retains contiguous GFM rows with standalone tags', () => {
    const tail = '| admin | all |\n'
    const source = table + rows + tail
    expect(project(source)).toMatchObject({ currentMarkdown: table + '| old | write |\n' + tail, nextMarkdown: table + '| new | edit |\n' + tail })
    const indented = rows.replaceAll('<Current>\n|', '  <Current>\n    |').replace('</Current>', '  </Current>')
    expect(project(table + indented).currentMarkdown).toBe(table + '  | old | write |\n')
    const appended = table + '<Feature id="a">\n| test | edit |\n</Feature>\n' + tail
    expect(project(appended).currentMarkdown).toBe(table + tail)
    expect(project(appended).nextMarkdown).toBe(table + '| test | edit |\n' + tail)
  })

  it('requires a linear dependency in one table or paragraph, including removed rows', () => {
    const row = '<Feature id="c" action="remove">| c | all |</Feature>\n'
    expect(() => project(table + rows + row)).toThrow(/FEATURE_CONFLICT_UNORDERED/)
    expect(() => project(table + rows + row.replace('"c"', '"b"'))).not.toThrow()
    expect(() => project(table + rows + '\n' + table + row)).not.toThrow()
    expect(() => project(add + ' and ' + add.replace('"a"', '"c"'))).toThrow(/FEATURE_CONFLICT_UNORDERED/)
    expect(() => project(chain.replace('"b"', '"d"'))).toThrow(/FEATURE_CONFLICT_UNORDERED/)
    expect(() => project(chain.replace('</Feature>', '<Next id="d">extra</Next></Feature>'))).toThrow(/FEATURE_CONFLICT_UNORDERED/)
  })

  it.each([
    '<Feature="a">', '<Feature>', '<Feature id="a" />', '</Feature>', '<Feature id="a"', '<Feature id="a">x', '<Current>x</Current>',
    '<Feature id="a" action="include">x</Feature>', '<Feature id="a" foo="bar">x</Feature>',
    '<Feature id="a" id="b">x</Feature>', '<Feature id="a"></Feature>', '<Feature id="a">x</Next>',
    add.replace('new', '<Next>one</Next>'), add.replace('new', '<Next>x</Next><Current>y</Current>'),
    add.replace('new', '<Current>o</Current>stray<Next>n</Next>'),
    remove.replace('old', '<Current>x</Current><Next>y</Next>'), chain.replace('<Next>OA</Next>', ''),
  ])('rejects malformed source %s', source => {
    expect(() => project(source)).toThrow(/FEATURE_TAG_INVALID/)
  })

  it('rejects missing IDs, nested gates and reversed product filters', () => {
    expect(() => project(add.replace('"a"', '"missing"'))).toThrow(/FEATURE_UNKNOWN_ID/)
    expect(() => project(add.replace('new', add))).toThrow(/FEATURE_NESTING_FORBIDDEN/)
    for (const name of ['include', 'exclude']) {
      expect(() => project(`<${name} target="saas">\n${add}\n</${name}>`)).toThrow(/FEATURE_TAG_ORDER_INVALID/)
    }
  })
})

it('checks ownership in the current and successor layouts when replacements split a table', () => {
  const other = '<Feature id="c"><Current>| c | c |</Current><Next>## Heading</Next></Feature>'
  expect(() => project(table + rows + other)).toThrow(/FEATURE_CONFLICT_UNORDERED/)
  const successor = chain.replace('OAB', '| a | b |').replace('OA', '## Separate')
  expect(() => project(table + successor + '\n<Feature id="c">| c | c |</Feature>')).toThrow(/FEATURE_CONFLICT_UNORDERED/)
})

it('keeps a replacement inside the same numbered list item', () => {
  const source = '1. Open.\n\n   ' + chain + '\n\n   Confirm.\n\n2. Finish.'
  expect(project(source)).toMatchObject({
    currentMarkdown: source.replace(chain, 'O'),
    nextMarkdown: source.replace(chain, 'OAB'),
  })
})
