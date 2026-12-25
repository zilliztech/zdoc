// @vitest-environment node
import { expect, it } from 'vitest'
import { classifyLink, imageAddress, imageDigest, linkCandidates, parseLinkMap, rewriteLinksAndImages } from '../../core/links'
import { context, input } from './helpers'

it('[5-1] classifies every link form and rewrites valid references without leaving unresolved links', () => {
  const forms = ['#Heading', 'https://example.test', 'mailto:docs@example.test', 'https://milvus.io/docs/a.md', 'boolean.md#Heading', '/api-reference/x', 'filtering']
  expect(forms.map(classifyLink)).toEqual(['anchor', 'external', 'external', 'milvus-url', 'page', 'root', 'unknown'])
  expect(['Client/Y.md', '../Collections/X.md', './Z.md'].map(classifyLink)).toEqual(['page-path', 'page-path', 'page-path'])
  const markdown = '# Title\n\n## Heading\n\n' + forms.slice(0, 5).map(url => `[x](${url})`).join(' ')
  const result = rewriteLinksAndImages(input(markdown, { linkMap: new Map([['boolean.md', 'filtering-overview']]), targets: new Map([['boolean.md', '## Heading']]) }))
  expect(result).toHaveProperty('markdown', markdown.replace('(#Heading)', '(#heading)').replace('(boolean.md#Heading)', '(./filtering-overview#heading)'))
  const failed = rewriteLinksAndImages(input(forms.slice(5).map(url => `[x](${url})`).join('\n')))
  expect(failed).not.toHaveProperty('markdown')
  expect(failed.errors?.map(error => error.code)).toEqual(['LINK_ROOT_PATH', 'LINK_UNKNOWN_FORM'])
})
it('[5-2] shares one validated map across pages and rejects duplicate keys', () => {
  const parsed = parseLinkMap('boolean.md: filtering-overview\n', { ...context, file: 'shared-docs/guides/links.yaml' })
  expect(parsed).toHaveProperty('map')
  if ('errors' in parsed) throw new Error('Invalid fixture')
  for (const page of ['first', 'second']) expect(rewriteLinksAndImages(input('[x](boolean.md)', { linkMap: parsed.map, context: { ...context, page } })))
    .toHaveProperty('markdown', '[x](./filtering-overview)')
  expect(parseLinkMap('boolean.md: one\nboolean.md: two\n', context)).toMatchObject({ errors: [{ code: 'LINK_MAP_INVALID', line: 2 }] })
})
it('resolves group-relative .md paths by unique basename only in path-link layouts', () => {
  const markdown = '[a](../Collections/X.md) [b](Client/Y.md#Heading) [c](Z.md)'
  const overrides = { targets: new Map([['X.md', '## Shared'], ['Y.md', '## Heading'], ['Z.md', '## Zed']]),
    sharedPages: new Map([['X.md', 'Collections-x'], ['Y.md', 'Client-y'], ['Z.md', 'Zed']]) }
  expect(rewriteLinksAndImages(input(markdown, { ...overrides, pathLinks: true })))
    .toHaveProperty('markdown', '[a](./Collections-x) [b](./Client-y#heading) [c](./Zed)')
  // Without a layout, group-relative paths stay rejected exactly as before.
  expect(rewriteLinksAndImages(input('[a](../Collections/X.md)', overrides)))
    .toMatchObject({ errors: [{ code: 'LINK_UNKNOWN_FORM' }] })
})
it('resolves repeated basenames by source-relative path in nested manual layouts', () => {
  const sourceFile = 'site/en/Collections/StructFieldSchema/StructFieldSchema.md'
  const sharedPages = new Map([
    ['site/en/Collections/StructFieldSchema/addField.md', 'StructFieldSchema-addField'],
    ['site/en/Collections/CollectionSchema/addField.md', 'CollectionSchema-addField']])
  const targets = new Map([
    ['site/en/Collections/StructFieldSchema/addField.md', '## Struct'],
    ['site/en/Collections/CollectionSchema/addField.md', '## Collection']])
  const overrides = { sourceFile, pathLinks: true, sharedPages, targets }
  expect(rewriteLinksAndImages(input('[local](addField.md) [peer](../CollectionSchema/addField.md)', overrides)))
    .toHaveProperty('markdown', '[local](./StructFieldSchema-addField) [peer](./CollectionSchema-addField)')
})
it('validates YAML shape, filename keys and destination values with source lines', () => {
  for (const yaml of ['[bad', '- boolean.md', 'plain', 'foo: page', '../a.md: page', 'a.md: /root', 'a.md: https://milvus.io.evil.test/x', 'a.md: https://example.test', 'a.md: 7']) {
    expect(parseLinkMap(yaml, context), yaml).toHaveProperty('errors')
  }
  expect(parseLinkMap('{}', context)).toHaveProperty('map')
  expect(parseLinkMap('a.md: https://milvus.io/docs/a.md', context)).toHaveProperty('map')
})
it('stops at the first lookup match, preserves explicit Milvus fragments, and validates shared targets', () => {
  const overrides = { sharedPages: new Map([['a.md', 'shared-a']]), linkMap: new Map([['a.md', 'mapped-a'], ['b.md', 'https://milvus.io/docs/b.md']]),
    cloudPages: [{ slug: 'a', title: 'A' }, { slug: 'c', title: 'C' }], targets: new Map([['a.md', '## Heading']]) }
  expect(rewriteLinksAndImages(input('[a](a.md) [b](b.md) [section](b.md#Keep-Case) [c](c.md)', overrides)))
    .toHaveProperty('markdown', '[a](./shared-a) [b](https://milvus.io/docs/b.md) [section](https://milvus.io/docs/b.md#Keep-Case) [c](./c)')
  expect(rewriteLinksAndImages(input('[a](a.md)', { ...overrides, targets: new Map([['a.md', null]]) })))
    .toMatchObject({ errors: [{ code: 'LINK_TARGET_ABSENT' }] })
  expect(rewriteLinksAndImages(input('[a](a.md)', { ...overrides, sharedPages: new Map() })))
    .toHaveProperty('markdown', '[a](./mapped-a)')
})
it('validates self-link fragments against the projected output instead of the raw upstream target', () => {
  const raw = '# WP5\n\n## Heading\n\n## Projected away\n'
  const overrides = { sharedPages: new Map([['wp5-links.md', 'wp5-links']]), targets: new Map([['wp5-links.md', raw]]) }
  expect(rewriteLinksAndImages(input('# WP5\n\n## Heading\n\n[x](wp5-links.md#Heading)', overrides)))
    .toHaveProperty('markdown', '# WP5\n\n## Heading\n\n[x](./wp5-links#heading)')
  expect(rewriteLinksAndImages(input('[x](wp5-links.md#Projected-away)', overrides)))
    .toMatchObject({ errors: [{ code: 'ANCHOR_NOT_FOUND', message: expect.stringContaining('the projection removes it'),
      detail: { target: 'wp5-links.md', anchor: 'Projected-away' } }] })
  expect(rewriteLinksAndImages(input('[x](other.md#Projected-away)', { sharedPages: new Map([['other.md', 'other-page']]), targets: new Map([['other.md', raw]]) })))
    .toHaveProperty('markdown', '[x](./other-page#projected-away)')
  expect(rewriteLinksAndImages(input('[x](wp5-links.md#Projected-away)', { cloudPages: [{ slug: 'wp5-links', title: 'WP5' }], targets: new Map([['wp5-links.md', raw]]) })))
    .toMatchObject({ errors: [{ code: 'ANCHOR_NOT_FOUND' }] })
})
it('resolves cross-page fragments with the Cloud anchor fallback in manual layouts', () => {
  const raw = '## QueryIterator::Cursor\n'
  const overrides = { sharedPages: new Map([['QueryIterator.md', 'Vector-QueryIterator']]),
    targets: new Map([['QueryIterator.md', raw]]) }
  expect(rewriteLinksAndImages(input('[x](QueryIterator.md#queryiteratorcursor)', { ...overrides, anchorCloudFallback: true })))
    .toHaveProperty('markdown', '[x](./Vector-QueryIterator#queryiteratorcursor)')
  // Guides layouts keep exact Milvus anchors; the fallback is manual-layout-only.
  expect(rewriteLinksAndImages(input('[x](QueryIterator.md#queryiteratorcursor)', overrides)))
    .toMatchObject({ errors: [{ code: 'ANCHOR_NOT_FOUND' }] })
})
it('rewrites a version-suffixed fragment to the clean projected heading id', () => {
  // Upstream body text keeps version-scoped fragments after the Cloud projection
  // replaces the heading with suffix-free text; stripping the scope lets the link
  // reach the clean emitted id instead of failing the page.
  const markdown = '# Add fields\n\n## Add a Function and its generated vector field\n\nSee [Add a Function](#Add-a-Function-and-its-generated-vector-field--Milvus-30x).'
  expect(rewriteLinksAndImages(input(markdown)))
    .toHaveProperty('markdown', markdown.replace('(#Add-a-Function-and-its-generated-vector-field--Milvus-30x)', '(#add-a-function-and-its-generated-vector-field)'))
})
it('[5-7] suggests equal and similar titles without adopting a differently named page', () => {
  const cloudPages = [{ slug: 'vector-embedding', title: 'Embedding Function Overview' }, { slug: 'functions', title: 'Embedding Functions' }]
  const result = rewriteLinksAndImages(input('[x](embedding-function-overview.md)', { cloudPages,
    targets: new Map([['embedding-function-overview.md', '# Embedding Function Overview']]) }))
  expect(result).toMatchObject({ errors: [{ code: 'LINK_UNRESOLVED', detail: { candidates: cloudPages } }] })
  expect(result).not.toHaveProperty('markdown')
  const candidates = linkCandidates('A B', ['d', 'b', 'c', 'a'].map(slug => ({ slug, title: 'A B' })))
  expect(candidates.map(page => page.slug)).toEqual(['a', 'b', 'c'])
  expect(linkCandidates('Unrelated', cloudPages)).toEqual([])
})
it('requires exact Milvus anchors and uses target headings rather than lowercasing the source fragment', () => {
  const targets = new Map([['a.md', '## Phase 1: Ingestion & key classification\n\n## Example\n\n## example']])
  const overrides = { targets, linkMap: new Map([['a.md', 'a']]) }
  expect(rewriteLinksAndImages(input('[x](a.md#Phase-1-Ingestion--key-classification) [y](a.md#example)', overrides)))
    .toHaveProperty('markdown', '[x](./a#phase-1-ingestion-and-key-classification) [y](./a#example-1)')
  expect(rewriteLinksAndImages(input('[x](a.md#EXAMPLE)', overrides))).toMatchObject({ errors: [{ code: 'ANCHOR_NOT_FOUND' }] })
})
it('[5-6] preserves recorded image digests and returns a notice without failing', () => {
  const bytes = new TextEncoder().encode('new image')
  const original = 'https://example.test/picture.PNG?download=.jpeg#foo'
  const recorded = 'a'.repeat(64)
  const result = rewriteLinksAndImages(input(`![alt](${original}) <img src="${original}">`, {
    recorded: new Map([[original, recorded]]), images: new Map([[original, { bytes, sha256: imageDigest(bytes) }]]) }))
  expect(result).toMatchObject({ images: [{ original, sha256: recorded, address: `shared/${recorded}.png` }],
    notices: [{ code: 'IMAGE_SOURCE_CHANGED', detail: { recorded, observed: imageDigest(bytes) } }] })
  expect(result.markdown).toBe(`![alt](shared/${recorded}.png) <img src="shared/${recorded}.png">`)
  expect(imageAddress('../image.SVG?download=x.jpg', recorded)).toBe(`shared/${recorded}.svg`)
})
it('combines preparation and independent link errors and returns no partial Markdown', () => {
  const failure = { ...context, code: 'IMAGE_FETCH_FAILED', line: 2, message: 'Download failed' }
  const result = rewriteLinksAndImages(input('[bad](unknown)\n![x](https://example.test/x.png)', { errors: [failure] }))
  expect(result.errors?.map(error => error.code)).toEqual(['IMAGE_FETCH_FAILED', 'LINK_UNKNOWN_FORM'])
  expect(result).not.toHaveProperty('markdown')
})
it('uses the target page title metadata for suggestions without resolving by title', () => {
  const result = rewriteLinksAndImages(input('[x](x.md)', { cloudPages: [{ slug: 'different', title: 'Target Page' }],
    targets: new Map([['x.md', '---\nid: x.md\ntitle: Target Page\n---\n## First section']]) }))
  expect(result).toMatchObject({ errors: [{ code: 'LINK_UNRESOLVED', detail: { candidates: [{ slug: 'different', title: 'Target Page' }] } }] })
})

it('strips links to channel-absent targets before they resolve to their shared destination', () => {
  const markdown = 'See [Scalar Index](scalar-index-overview.md#autoindex-behavior) for selections.'
  const result = rewriteLinksAndImages(input(markdown, { channelAbsent: new Set(['scalar-index-overview.md']) }))
  expect(result).toHaveProperty('markdown', 'See Scalar Index for selections.')
  expect(result.notices?.map(notice => notice.code)).toEqual(['LINK_TARGET_EXCLUDED'])
})

it('[LINK_INTRA_DOC] strips rustdoc intra-document paths to bracketed text instead of failing', () => {
  // A Rust generic type signature parses as a CommonMark autolink (`response:` looks like
  // a URI scheme). The construct keeps its angle brackets — they are generic syntax — and
  // the notice replaces the fail-closed unknown-form error for `::` destinations only.
  const markdown = '- `next()` (*Result<Option<response::dql::QueryResponse>>*) -'
  const result = rewriteLinksAndImages(input(markdown, {}))
  expect(result).toHaveProperty('markdown', markdown)
  expect(result.notices?.map(notice => notice.code)).toEqual(['LINK_INTRA_DOC'])
  // A labeled link keeps just its visible label.
  const labeled = rewriteLinksAndImages(input('See [QueryResponse](response::dql::QueryResponse).', {}))
  expect(labeled).toHaveProperty('markdown', 'See QueryResponse.')
  expect(labeled.notices?.map(notice => notice.code)).toEqual(['LINK_INTRA_DOC'])
  // Unknown forms without `::` stay fail-closed.
  const bare = rewriteLinksAndImages(input('[x](filtering)', {}))
  expect(bare).not.toHaveProperty('markdown')
  expect(bare.errors?.map(error => error.code)).toEqual(['LINK_UNKNOWN_FORM'])
})
