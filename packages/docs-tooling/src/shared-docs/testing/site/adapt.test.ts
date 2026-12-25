// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { compile } from '@mdx-js/mdx'
import { load } from 'js-yaml'
import { expect, it, vi } from 'vitest'
import * as mdxRuntime from '../../../mdx/index'
import { createHistoricalMdxFinalizer, toMdx } from '../../adapters/mdx'
import { CLOUD_HEADING_VISIBILITY_SUFFIX, cloudAnchor, headingText } from '../../core/links'
import { parseTabsRules } from '../../core/site'
import { adapt, adapted, context, group, page, rules, rulesText } from './helpers'

it('[2-6] rebuilds Tabs from code and rule order instead of switcher links', () => {
  const source = group('curl', 'cpp', 'python', 'java').replace('<a>Ignored</a>', '<a href="#rust">Totally wrong</a>')
  const result = adapted(page(source))
  expect(result.markdown).toContain('<Tabs groupId="code" defaultValue=\'python\' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"},{"label":"C++","value":"c++"},{"label":"cURL","value":"bash"}]}>')
  expect([...result.markdown.matchAll(/<TabItem value='([^']+)'>/g)].map(match => match[1])).toEqual(['python', 'java', 'c++', 'bash'])
  expect(result.markdown).toContain('```c++')
  expect(result.markdown).toContain('```bash')
  expect(result.markdown).not.toContain('Totally wrong')
  expect(result.components).toEqual(['Tabs', 'TabItem'])
  const fallback = rules(rulesText.replace('default: python', 'default: rust'))
  expect(adapted(page(source), { tabsRules: fallback }).markdown).toContain("defaultValue='python'")
})

it('only rewrites aliases inside groups and leaves ungrouped fences unchanged', () => {
  const isolated = '```cpp title="example"\n{a} <b>\n```'
  const result = adapted(page(group('curl') + '\n\nSeparate example:\n\n' + isolated))
  expect(result.markdown).toContain('```bash\nvalue\n```')
  expect(result.markdown).toContain(isolated)
  expect(result.components).toEqual([])
})

it.each(['Python', '', 'scala'])('[TABS_UNKNOWN_LANGUAGE] rejects unknown or absent group language %s', language => {
  const result = adapt(page(group('python', language)))
  expect(result).toMatchObject({ errors: [expect.objectContaining({ code: 'TABS_UNKNOWN_LANGUAGE', ...context })] })
})

it('[TABS_REQUIRED_MISSING] enforces required languages only for multi-language groups', () => {
  expect(adapt(page(group('java', 'go')))).toMatchObject({ errors: [expect.objectContaining({ code: 'TABS_REQUIRED_MISSING' })] })
  expect(adapted(page(group('java'))).components).toEqual([])
})

it.each([
  rulesText.replace('value: java', 'value: python'), rulesText.replace('default: python', 'default: absent'), '[not: yaml',
  rulesText.replace('aliases: [cpp]', 'aliases: [python]'), rulesText.replace('aliases: [curl]', 'aliases: [cpp]'),
  rulesText.replace('required: true', 'required: yes'), rulesText.replace('schema_version: 1', 'schema_version: 2'),
])('[TABS_RULES_INVALID] rejects invalid YAML/schema/ambiguous names', text => {
  const result = parseTabsRules(text, context)
  expect(result).toHaveProperty('errors')
  if ('errors' in result) for (const error of result.errors) {
    expect(error).toMatchObject({ ...context, code: 'TABS_RULES_INVALID', line: expect.any(Number), detail: { text: expect.any(String) } })
  }
})

it.each(['alert notes', 'alert alert-info', 'admonition note', 'start_card_container', 'card-wrapper', 'filter'])
('[ADAPT_UNSUPPORTED_MARKUP] rejects unsupported div %s before patching', classes => {
  expect(adapt(page(`<div class="${classes}">\nText\n</div>`))).toMatchObject({ errors: [expect.objectContaining({ code: 'ADAPT_UNSUPPORTED_MARKUP', line: 6 })] })
})

it.each([['python', 'python'], ['python', 'cpp', 'c++'], ['python', 'bash', 'curl']])
('[ADAPT_UNSUPPORTED_MARKUP] rejects duplicate canonical languages %s', (...languages) => {
  expect(adapt(page(group(...languages)))).toMatchObject({ errors: [expect.objectContaining({ code: 'ADAPT_UNSUPPORTED_MARKUP' })] })
})

it('aggregates malformed div errors and ignores literal examples', () => {
  expect(adapt(page('</div>\n<div class="alert note">'))).toMatchObject({ errors: [
    expect.objectContaining({ line: 6 }), expect.objectContaining({ line: 7 }),
  ] })
  const literal = '`<div class="alert notes">`\n\n```html\n<div class="alert notes">\n</div>\n```\n<!--\n<div class="bad">\n-->'
  expect(adapted(page(literal)).markdown).toContain(literal)
  const quoted = '> ```html\n> <div class="alert notes">\n> ```\n\n    <div class="alert notes">'
  expect(adapted(page(quoted)).markdown).toContain(quoted)
  const comment = '<!--\n## Hidden\n' + group('java', 'go') + '\n-->\n\n## Visible'
  const anchor = vi.fn(() => 'visible')
  expect(adapted(page(comment), { headingAnchor: anchor }).markdown).toContain(comment.replace('## Visible', '## Visible{#visible}'))
  expect(anchor).toHaveBeenCalledExactlyOnceWith('Visible')
})

it('converts nested Admonitions and their code groups without consuming other closes', async () => {
  const body = '<div class="alert note">\n\nOuter\n\n<div class="alert warning">\n\n' + group('python', 'java') + '\n\n</div>\n\nStill outer\n\n</div>'
  const result = adapted(page(body))
  expect(result.components).toEqual(['Admonition', 'Tabs', 'TabItem'])
  expect(result.markdown).toContain('<Admonition type="info" icon="📘" title="Notes">')
  expect(result.markdown).toContain('<Admonition type="warning" icon="🚧" title="Warning">')
  expect(result.markdown).toContain('</Admonition>\n\nStill outer\n\n</Admonition>')
  expect(await toMdx(result, context)).toHaveProperty('mdx')
})

it('detects authored component tags and emits their imports once', async () => {
  const result = adapted(page('<Tabs>\n\n<TabItem value="a">Cloud</TabItem>\n\n</Tabs>\n\n<Admonition type="info">\n\nNote\n\n</Admonition>\n\n<Supademo id="demo" title="" />'))
  expect(result.components).toEqual(['Admonition', 'Tabs', 'TabItem', 'Supademo'])
  expect(result.markdown.match(/^import (Admonition|Tabs|TabItem|Supademo) from/gm)).toHaveLength(4)
  expect(result.markdown).toContain("import Supademo from '@site/src/components/Supademo';")
  expect(await toMdx(result, context)).toHaveProperty('mdx')
})

it('detects <Grid> components and emits @site/src/components/Grid once', async () => {
  const result = adapted(page('<Grid columnSize="2">\n\nCard A\n\n</Grid>\n\n<Grid columnSize="2">\n\nCard B\n\n</Grid>'))
  expect(result.components).toEqual(['Grid'])
  expect(result.markdown.match(/^import Grid from '@site\/src\/components\/Grid';$/gm)).toHaveLength(1)
  expect(await toMdx(result, context)).toHaveProperty('mdx')
})

it('preserves globally registered <UI> tags across paragraphs, lists and NextChannel without emitting an import', async () => {
  const body = [
    'Click <UI>Create Cluster</UI>.',
    '',
    '- Open <UI>Create Cluster</UI>.',
    '',
    '<NextChannel action="include">',
    '',
    'Confirm <UI>Create Cluster</UI>.',
    '',
    '</NextChannel>',
  ].join('\n')
  const result = adapted(page(body))
  expect(result.components).toEqual([])
  expect(result.markdown).not.toMatch(/^import UI\b/m)
  expect(result.markdown).toContain('Click <UI>Create Cluster</UI>.')
  expect(result.markdown).toContain('- Open <UI>Create Cluster</UI>.')
  expect(result.markdown).toContain('Confirm <UI>Create Cluster</UI>.')

  const mdx = await toMdx(result, context)
  if ('errors' in mdx) throw new Error(JSON.stringify(mdx.errors))
  expect(mdx.mdx).toContain('Click <UI>Create Cluster</UI>.')
  expect(mdx.mdx).toContain('- Open <UI>Create Cluster</UI>.')
  expect(mdx.mdx).toContain('Confirm <UI>Create Cluster</UI>.')
  expect(mdx.mdx).not.toContain('&lt;UI&gt;')
  expect(mdx.mdx).not.toMatch(/^import UI\b/m)

  const withTabs = adapted(page('<Tabs>\n\n<TabItem value="a">Click <UI>Create Cluster</UI>.</TabItem>\n\n</Tabs>'))
  expect(withTabs.components).toEqual(['Tabs', 'TabItem'])
  expect(withTabs.markdown).not.toMatch(/^import UI\b/m)
})

it('caches only exact historical parser input and preserves individual diagnostic context', async () => {
  const finalize = createHistoricalMdxFinalizer()
  const sample = adapted(page('A value {name} is <10.'), {metadata: {title: 'Title {name}'}})
  const normalized = await toMdx(sample, context)
  const preserved = await toMdx(sample, context, {preserveFrontMatter: true})
  expect(normalized).toHaveProperty('mdx')
  expect(preserved).toHaveProperty('mdx')
  expect(normalized).not.toEqual(preserved)
  expect(await finalize(sample, context)).toEqual(normalized)
  expect(await finalize(sample, context, {preserveFrontMatter: true})).toEqual(preserved)
  expect(await finalize(sample, context)).toEqual(normalized)
  const invalid = adapted(page('export const value ='))
  expect(await finalize(invalid, context)).toHaveProperty('errors')
  const nextContext = {...context, file: 'site/en/another-page.md', channel: 'next' as const}
  const result = await finalize(invalid, nextContext)
  expect(result).toEqual(await toMdx(invalid, nextContext))
  expect(result).toMatchObject({errors: [expect.objectContaining(nextContext)]})
})

it('coalesces concurrent identical MDX while preserving per-caller failure diagnostics', async () => {
  const patches = vi.spyOn(mdxRuntime, 'applyMdxPatches')
  try {
    const finalize = createHistoricalMdxFinalizer()
    const sample = adapted(page('Unique overlap example {name}.'))
    const other = { ...context, file: 'other.md', channel: 'next' as const }
    const [first, second] = await Promise.all([finalize(sample, context), finalize(sample, other)])
    expect(first).toHaveProperty('mdx')
    expect(second).toEqual(first)
    expect(patches).toHaveBeenCalledTimes(1)
    if ('mdx' in first) first.mdx = 'caller mutation'
    expect(await finalize(sample, context)).toEqual(second)
    expect(patches).toHaveBeenCalledTimes(1)

    const invalid = adapted(page('export const broken ='))
    const failures = await Promise.all([finalize(invalid, context), finalize(invalid, other)])
    expect(failures[0]).toMatchObject({errors: [expect.objectContaining(context)]})
    expect(failures[1]).toMatchObject({errors: [expect.objectContaining(other)]})
    expect(patches).toHaveBeenCalledTimes(3)
  } finally {
    patches.mockRestore()
  }
})

it('does not evict a newer success when an older in-flight entry fails after eviction', async () => {
  let release!: () => void
  const delayed = new Promise<void>(resolve => { release = resolve })
  const patches = vi.spyOn(mdxRuntime, 'applyMdxPatches').mockImplementationOnce(async () => {
    await delayed
    throw new Error('first attempt failed')
  })
  try {
    const finalize = createHistoricalMdxFinalizer()
    const sample = adapted(page('Evicted first request.'))
    const first = finalize(sample, context)
    for (let i = 0; i < 32; i++) await finalize(adapted(page('Another page ' + i)), context)
    const accepted = await finalize(sample, context)
    expect(accepted).toHaveProperty('mdx')
    release()
    expect(await first).toMatchObject({errors: [expect.objectContaining({message: 'first attempt failed'})]})
    expect(await finalize(sample, context)).toEqual(accepted)
    expect(patches).toHaveBeenCalledTimes(34)
  } finally {
    release()
    patches.mockRestore()
  }
})

it('does not count authored component tags inside fenced or inline code', () => {
  const source = '```md\n<Tabs>\n```\n\nInline `<Supademo id="x" />` stays literal.'
  const result = adapted(page(source))
  expect(result.components).toEqual([])
  expect(result.markdown).not.toContain('import ')
})

it.each(['1. ', '- ', '- Outer\n  - '])('keeps compiled Tabs in the list item for %s', async marker => {
  const fixture = readFileSync(new URL('../../fixtures/site/list-tabs.md', import.meta.url), 'utf8')
  const indent = marker.startsWith('- Outer') ? '      ' : '    '
  const source = fixture.replace('1. Run', `${marker}Run`).replace(/^    /gm, indent)
  const result = adapted(source)
  expect(result.markdown).toContain(`${indent}<Tabs `)
  expect(result.markdown).toContain(`${indent}<TabItem value='python'>`)
  expect(result.markdown).toContain(`${indent}if ready:\n${indent}  run()`)
  const parents: string[][] = []
  const inspect = () => (tree: any) => {
    const walk = (node: any, ancestors: string[]) => {
      if (node.type === 'mdxJsxFlowElement' && node.name === 'Tabs') parents.push(ancestors)
      for (const child of node.children ?? []) walk(child, [...ancestors, node.type])
    }
    walk(tree, [])
  }
  const mdx = await toMdx(result, context)
  if ('errors' in mdx) throw new Error(JSON.stringify(mdx.errors))
  await compile(mdx.mdx, { remarkPlugins: [inspect] })
  expect(parents).toHaveLength(1)
  expect(parents[0]).toContain('listItem')
})

it('[3-5] generates ordered front matter and matches the two Lark suffixes', () => {
  const require = createRequire(import.meta.url)
  const Writer = require('../../../lark/larkDocWriter.js')
  for (const manual of ['guides', 'guides-byoc'] as const) {
    const result = adapted(page('# Example'), { manual, metadata: { title: 'Custom title', description: 'Custom description', beta: 'PUBLIC' },
      navigation: { sidebar_label: 'Sidebar', sidebar_position: 4 } })
    const front = result.markdown.split('---')[1]
    const value = load(front) as Record<string, unknown>
    const suffix = Writer.prototype.__title_suffix(`content/en/${manual}/tutorials/example.md`)
    expect(value).toMatchObject({ title: `Custom title | ${suffix}`, description: `Custom description | ${suffix}`,
      slug: '/example', token: 'shared-example', beta: 'PUBLIC', sidebar_label: 'Sidebar', sidebar_position: 4, displayed_sidebar: 'default' })
    expect(Object.keys(value)).toEqual(['title', 'slug', 'sidebar_label', 'beta', 'added_since', 'last_modified', 'deprecate_since',
      'notebook', 'description', 'type', 'token', 'sidebar_position', 'displayed_sidebar'])
    expect(front.endsWith('displayed_sidebar: default\n\n')).toBe(true)
  }
  const original = page('# Example').replace('summary: An example.', 'summary: An example.\nid: discarded\nbeta: PUBLIC\nchannel: next')
  const front = load(adapted(original).markdown.split('---')[1]) as Record<string, unknown>
  expect(front).toMatchObject({ title: 'Example | Cloud', description: 'An example. | Cloud', beta: false })
  expect(front).not.toHaveProperty('id')
  expect(front).not.toHaveProperty('channel')
  expect(front).not.toHaveProperty('sidebar_position')
})

it('validates YAML and supplied beta values without importing the UI into core', () => {
  expect(adapt('---\ntitle: [\n---\n')).toHaveProperty('errors')
  expect(adapt(page('Body'), { metadata: { beta: 'BYOC' } })).toHaveProperty('errors')
  expect(adapted(page('Body'), { betaValues: ['FALSE', 'NEW'], metadata: { beta: 'NEW' } }).markdown).toContain('beta: NEW')
})

it('uses the injected heading function, skips H1/code, and numbers only anchored headings', async () => {
  const anchor = vi.fn((_text: string) => 'same')
  const result = adapted(page('# Title\n\n## **One**\n\n### Two\n\n```md\n## Not a heading\n```\n\nSetext\n------'), { headingAnchor: anchor })
  expect(anchor.mock.calls.map(call => call[0])).toEqual(['**One**', 'Two', 'Setext'])
  expect(result.markdown).toContain('# Title\n')
  expect(result.markdown).toContain('## **One**{#same}')
  expect(result.markdown).toContain('### Two{#same-1}')
  expect(result.markdown).toContain('## Setext{#same-2}')
  expect(result.markdown).toContain('```md\n## Not a heading\n```')
  const mdx = await toMdx(result, context)
  expect(mdx).toHaveProperty('mdx')
  if ('mdx' in mdx) expect(mdx.mdx).toContain('## **One**\\{#same}')
})

it('strips engine-version suffixes from the emitted heading text while ids keep the clean cloud slug', () => {
  const anchor = vi.fn((text: string) => cloudAnchor(headingText(text)))
  const strip = (text: string) => text.replace(CLOUD_HEADING_VISIBILITY_SUFFIX, '')
  const result = adapted(page([
    '## Use a StructArray field in an external collection | Milvus 3.0.6',
    '',
    '## Bitwise operators | Milvus 2.6.17+',
    '',
    '## Plain heading',
  ].join('\n')), { headingAnchor: anchor, headingText: strip })
  expect(result.markdown).toContain('## Use a StructArray field in an external collection{#use-a-structarray-field-in-an-external-collection}')
  expect(result.markdown).toContain('## Bitwise operators{#bitwise-operators}')
  expect(result.markdown).toContain('## Plain heading{#plain-heading}')
  expect(result.markdown).not.toContain('| Milvus')
  // The anchor still derives from the raw inline text, so ids are unchanged.
  expect(anchor.mock.calls.map(call => call[0])).toContain('Use a StructArray field in an external collection | Milvus 3.0.6')
  // Provenance stays one-to-one: the emitted heading maps to its original suffixed source line.
  const headingSource = result.provenance.inputLines.indexOf('## Use a StructArray field in an external collection | Milvus 3.0.6') + 1
  const emittedAt = result.provenance.outputLines.indexOf(headingSource)
  expect(result.markdown.split('\n')[emittedAt]).toBe('## Use a StructArray field in an external collection{#use-a-structarray-field-in-an-external-collection}')
  // A suffix-free page is byte-identical with and without the transform.
  const plain = page('## Plain heading')
  expect(adapted(plain, { headingAnchor: anchor, headingText: strip })).toEqual(adapted(plain, { headingAnchor: anchor }))
})

it('[ADAPT_MDX_INVALID] maps compiler errors through reordered Tabs and generated front matter', async () => {
  const source = page(group('java', 'python') + '\n\nexport const broken = ;')
  const result = await toMdx(adapted(source), context)
  expect(result).toMatchObject({ errors: [expect.objectContaining({ ...context, code: 'ADAPT_MDX_INVALID',
    line: source.split('\n').indexOf('export const broken = ;') + 1, detail: { text: 'export const broken = ;' } })] })
})

it('maps input diagnostics after the existing patcher collapses multiline inline code', async () => {
  const source = page('<code>\n{placeholder}\n</code>\n\nexport const broken = ;')
  const result = await toMdx(adapted(source), context)
  expect(result).toMatchObject({ errors: [expect.objectContaining({ code: 'ADAPT_MDX_INVALID',
    line: source.split('\n').indexOf('export const broken = ;') + 1, detail: { text: 'export const broken = ;' } })] })
})

it('uses existing MDX patches outside fences while preserving example bytes', async () => {
  const code = '```python\nvalue = {"key": "<text>"}\n```'
  const result = await toMdx(adapted(page('A value {name} is <10.\n\n' + code)), context)
  expect(result).toHaveProperty('mdx')
  if ('mdx' in result) {
    expect(result.mdx).toContain('\\{name\\}')
    expect(result.mdx).toContain('&lt;10')
    expect(result.mdx).toContain(code)
  }
})

it('maps body-only Fetch compiler errors through preserved front matter', async () => {
  const source = page(group('java', 'python') + '\n\nexport const broken = ;')
  const result = await toMdx(adapted(source), context, {preserveFrontMatter: true})
  expect(result).toMatchObject({errors: [expect.objectContaining({code: 'ADAPT_MDX_INVALID',
    line: source.split('\n').indexOf('export const broken = ;') + 1, detail: {text: 'export const broken = ;'}})]})
})

it('renders manual presentation and per-page version metadata into the front matter', () => {
  const markdown = '# createCollection()\n\nBody.\n'
  const node = adapted(markdown, { pageId: 'Collections-createCollection', manual: 'node',
    presentation: { titleSuffix: 'Node.js', slugPrefix: '/node/node', displayedSidebar: 'nodeSidebar' },
    metadata: { title: 'createCollection()', description: 'Creates a collection', added_since: 'v2.3.x', last_modified: 'v3.0.x' },
    navigation: { sidebar_label: 'createCollection()' } })
  expect(node.markdown.split('\n').slice(0, 14)).toEqual([
    '---',
    'title: "createCollection() | Node.js"',
    'slug: /node/node/Collections-createCollection',
    'sidebar_label: "createCollection()"',
    'beta: FALSE',
    'added_since: v2.3.x',
    'last_modified: v3.0.x',
    'deprecate_since: FALSE',
    'notebook: FALSE',
    'description: "Creates a collection | Node.js"',
    'type: origin',
    'token: shared-Collections-createCollection',
    'displayed_sidebar: nodeSidebar',
    '',
  ])
  // Absent presentation keeps the guides defaults byte-for-byte.
  const guides = adapted(markdown, { metadata: { title: 'createCollection()', description: 'Creates a collection' } })
  expect(guides.markdown).toContain('title: "createCollection() | Cloud"')
  expect(guides.markdown).toContain('slug: /example')
  expect(guides.markdown).toContain('added_since: FALSE')
  expect(guides.markdown).toContain('displayed_sidebar: default')
})
