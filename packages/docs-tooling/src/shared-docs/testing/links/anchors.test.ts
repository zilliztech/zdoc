// @vitest-environment node
import { createRequire } from 'node:module'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { cloudAnchor, collectHeadings, createAnchorResolver, headingText, milvusAnchor, rewriteLinksAndImages } from '../../core/links'
import { input } from './helpers'

const require = createRequire(import.meta.url)
const Writer = require('../../../lark/larkDocWriter.js')
const writer = Object.create(Writer.prototype)
writer.targets = 'zilliz.saas'
function pilotHeadings(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
    ? pilotHeadings(join(dir, entry.name)) : entry.name.endsWith('.md')
      ? collectHeadings(readFileSync(join(dir, entry.name), 'utf8')).map(heading => heading.text) : [])
}
it('matches the actual Feishu slug helper on all pilot headings and plain special characters', () => {
  const headings = pilotHeadings(fileURLToPath(new URL('../../fixtures/pilots/', import.meta.url)))
  expect(headings.length).toBeGreaterThanOrEqual(21)
  for (const text of [
    ...headings,
    'A & B',
    'A < B',
    'A | B',
    'Custom privilege groups | PRIVATE',
    'Sort search results by scalar fields | ONDEMAND',
    'Export dedicated clusters | ON REQUEST',
    'Deploy clusters | BYOC',
    'Manage clusters | CLOUD',
    '$ value',
    '50%',
    'Hello 👋🏽',
    'Café déjà vu',
    '中文标题',
    '日本語',
    'Phase 1: Ingestion & key classification',
  ]) {
    expect(cloudAnchor(text), text).toBe(writer.__heading_slug(text))
  }
})
it('strips visibility tags and version scopes instead of leaking the pipe into the slug', () => {
  // A heading annotation ("| PUBLIC", "| Milvus 3.0.7") is not part of the text.
  // Left in, slugify turns the "|" separator into "or", so the emitted anchor
  // read `...-or-public` / `...-or-milvus-307` and every inbound link to the
  // plain heading was reported as a broken anchor.
  for (const [text, expected] of [
    ['Bitwise operators | PUBLIC', 'bitwise-operators'],
    ['Add a Function and its generated vector field | PUBLIC', 'add-a-function-and-its-generated-vector-field'],
    ['Use a StructArray field in an external collection | Milvus 3.0.7', 'use-a-structarray-field-in-an-external-collection'],
    // Without a recognised suffix the pipe stays literal heading content.
    ['Public API | Notes', 'public-api-or-notes'],
  ] as const) {
    expect(cloudAnchor(text), text).toBe(expected)
  }
})
it('keeps the Cloud slug and the Feishu slug helper in step for annotated headings', () => {
  // Both implementations carry the same alternation; fixing one alone makes the
  // generated {#id} disagree with the anchor the report resolves against.
  for (const text of [
    'Bitwise operators | PUBLIC',
    'Add a Function and its generated vector field | PUBLIC',
    'Use a StructArray field in an external collection | Milvus 3.0.7',
    'Some heading | PRIVATE',
    'Some heading | ON REQUEST',
  ]) {
    expect(cloudAnchor(text), text).toBe(writer.__heading_slug(text))
  }
})
it('resolves a link to an annotated heading through its clean anchor', () => {
  const markdown = '# T\n\n## Bitwise operators | PUBLIC\n\n[bitwise](#Bitwise-operators--PUBLIC)'
  expect(collectHeadings(markdown).map(h => h.cloud)).toEqual(['t', 'bitwise-operators'])
  expect(rewriteLinksAndImages(input(markdown)))
    .toHaveProperty('markdown', markdown.replace('[bitwise](#Bitwise-operators--PUBLIC)', '[bitwise](#bitwise-operators)'))
})
it('extracts visible text while preserving operators, code contents and link labels', () => {
  expect(headingText('**Bold** and *emphasis* ~~old~~ `x < y` [label](page.md) <b>HTML</b> &amp; text'))
    .toBe('Bold and emphasis old x < y label HTML & text')
  expect(headingText('A < B')).toBe('A < B')
  expect(cloudAnchor(headingText('A < B'))).toBe('a-less-b')
  expect(headingText('![Alt](image.png)')).toBe('Alt')
  expect(headingText('<em>plain</em>')).toBe(writer.__clean_headings('<em>plain</em>'))
})
it('matches both published Milvus anchor examples', () => {
  expect(milvusAnchor('What’s next')).toBe('Whats-next')
  expect(milvusAnchor('Phase 1: Ingestion & key classification')).toBe('Phase-1-Ingestion--key-classification')
})
it('numbers explicit Cloud IDs in order, excluding H1, while identical Milvus anchors select the first', () => {
  const markdown = '# Example\n\n## Example\n\n## example\n\n## Example\n\n[x](#example) [first](#Example)'
  expect(collectHeadings(markdown).map(h => h.cloud)).toEqual(['example', 'example', 'example-1', 'example-2'])
  const result = rewriteLinksAndImages(input(markdown))
  expect(result).toHaveProperty('markdown', markdown.replace('[x](#example)', '[x](#example-1)').replace('[first](#Example)', '[first](#example)'))
})
it('skips Cloud IDs already assigned to either a heading slug or a generated suffix', () => {
  for (const [headings, expected, anchor] of [
    ['## Example\n\n## Example\n\n## Example 1', ['example', 'example-1', 'example-1-1'], 'example-1-1'],
    ['## Example 1\n\n## Example\n\n## Example', ['example-1', 'example', 'example-2'], 'example-1'],
  ] as const) {
    const markdown = `# Example\n\n${headings}\n\n[target](#Example-1)`
    expect(collectHeadings(markdown).map(heading => heading.cloud)).toEqual(['example', ...expected])
    expect(rewriteLinksAndImages(input(markdown)))
      .toHaveProperty('markdown', markdown.replace('[target](#Example-1)', `[target](#${anchor})`))
  }
})
it('ignores front matter and fenced code and reads setext headings', () => {
  const headings = collectHeadings('---\nid: foo.md\n---\n\n# Title\n\n```md\n## False\n```\n\nSetext\n------\n')
  expect(headings.map(h => h.text)).toEqual(['Title', 'Setext'])
  expect(headings.map(h => h.line)).toEqual([5, 11])
})
it('ignores headings in comments and HTML code while reading headings inside wrappers', () => {
  const markdown = '<!--\n## Comment\n-->\n<pre>\n## Code\n</pre>\n<div>\n\n## Real\n\n</div>'
  expect(collectHeadings(markdown).map(heading => heading.text)).toEqual(['Real'])
})
it('cleans reference-style link labels using the target document definitions', () => {
  expect(collectHeadings('# [Heading][label]\n\n[label]: foo.md')[0].text).toBe('Heading')
})
it('[5-1] resolves a version-suffixed fragment to the clean projected heading', () => {
  // Upstream headings carry version scopes ("## X | Milvus 3.0.6+") whose anchor
  // scheme yields fragments such as `X--Milvus-306` (spaces become dashes and the
  // stripped pipe leaves both), while the Cloud projection stores suffix-free
  // heading text, so the suffixed fragment must resolve through the bare base.
  const markdown = '# Page\n\n## Upsert ARRAY fields in merge mode\n\n## Add a sub-field to an existing StructArray field\n'
  expect(createAnchorResolver(markdown)('Upsert-ARRAY-fields-in-merge-mode--Milvus-2617'))
    .toEqual({ id: 'upsert-array-fields-in-merge-mode' })
  expect(createAnchorResolver(markdown)('Add-a-sub-field-to-an-existing-StructArray-field--Milvus-306'))
    .toEqual({ id: 'add-a-sub-field-to-an-existing-structarray-field' })
})
it('[5-1] reports ambiguity when several headings match the stripped version-suffix base', () => {
  const markdown = '## ARRAY_APPEND\n\n## ARRAY_APPEND\n'
  expect(createAnchorResolver(markdown)('ARRAY_APPEND--Milvus-2617')).toEqual({ ambiguous: true })
})
it('[ANCHOR_NOT_FOUND] keeps a version-suffixed fragment unresolved without a base-matching heading', () => {
  const resolve = createAnchorResolver('## Unrelated heading\n')
  expect(resolve('ARRAY_APPEND--Milvus-2617')).toEqual({})
  // The scope only strips at the very end; a mid-fragment scope stays unresolved.
  expect(resolve('Some--Milvus-306-heading')).toEqual({})
})
it('prefers explicit IDs and exact Milvus anchors over the version-suffix fallback', () => {
  // The explicit ID wins over the clean heading slug the fallback would emit.
  const resolve = createAnchorResolver('# Page\n\n<a id="X--Milvus-306"></a>\n\n## X\n')
  expect(resolve('X--Milvus-306')).toEqual({ id: 'X--Milvus-306' })
  // A raw upstream heading keeps its suffixed anchor as an exact milvus match; the
  // stripped-base lookup alone would pick the later deduped heading (x-1) instead.
  const raw = createAnchorResolver('## X | Milvus 3.0.6\n\n## X\n')
  expect(raw('X--Milvus-306')).toEqual({ id: 'x' })
})
it('strips x-suffixed and v-prefixed scopes and normalizes underscored bases', () => {
  const markdown = '## Set entity-level TTL\n\n## Add user-defined scalar fields\n\n## ARRAY_APPEND\n'
  const resolve = createAnchorResolver(markdown)
  expect(resolve('Set-entity-level-TTL--Milvus-30x')).toEqual({ id: 'set-entity-level-ttl' })
  expect(resolve('Add-user-defined-scalar-fields--Milvus-26x')).toEqual({ id: 'add-user-defined-scalar-fields' })
  // The underscored base only matches after milvusAnchor strips the underscore.
  expect(resolve('ARRAY_APPEND--Milvus-2617')).toEqual({ id: 'arrayappend' })
  expect(resolve('ARRAY_APPEND--Milvus-v262')).toEqual({ id: 'arrayappend' })
})
