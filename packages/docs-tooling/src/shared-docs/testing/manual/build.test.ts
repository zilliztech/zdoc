// @vitest-environment node
import { mkdtemp, readFile, readdir, rm, symlink, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { runBuild } from '../../commands/build'
import { runLock } from '../../commands/lock'
import { expandManualPages, deriveHeadingMetadata } from '../../adapters/manual-page'
import type { ManualConfig } from '../../core/types'
import { sha256, validateManualRecord } from '../../core/records/manual-record'
import { createManualDemo, git, write, sourceDir } from './demo'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 })

async function temp(prefix = 'manual-build-') {
  const root = await mkdtemp(join(tmpdir(), prefix))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  return root
}

it('expands the upstream tree into virtual pages with merged metadata', () => {
  const manual: ManualConfig = { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' },
    metadata: { 'Client/': { beta: 'ON REQUEST' } } }
  const files = [`${sourceDir}/Collections/createCollection.md`, `${sourceDir}/Collections/DataType.md`, `${sourceDir}/Client/MilvusClientV2.md`, `${sourceDir}/README.txt`]
  const { pages, errors } = expandManualPages(files, manual)
  expect(errors).toEqual([])
  expect([...pages.keys()]).toEqual(['Client-MilvusClientV2', 'Collections-DataType', 'Collections-createCollection'])
  const client = pages.get('Client-MilvusClientV2')!
  expect(client.config.publish).toEqual([{ manual: 'node', path: 'Client/Client-MilvusClientV2' }])
  expect(client.config.metadata).toEqual({ beta: 'ON REQUEST' })
  expect(JSON.parse(client.pageYaml).source.file).toBe(`${sourceDir}/Client/MilvusClientV2.md`)
})

it('allows repeated basenames but rejects unused metadata keys and invalid page IDs', () => {
  const manual: ManualConfig = { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' },
    metadata: { 'Collections/createCollectionn.md': { added_since: 'v2.3.x' }, 'Collections/DataType.md': { beta: 'ON REQUEST' } } }
  const { errors } = expandManualPages([`${sourceDir}/Collections/createCollection.md`, `${sourceDir}/Collections/DataType.md`], manual)
  // The typo key fails; the correctly spelled page key is consumed.
  expect(errors.some(error => error.code === 'CONFIG_PATH_UNKNOWN' && error.message.includes('createCollectionn.md'))).toBe(true)
  expect(errors.filter(error => error.code === 'CONFIG_PATH_UNKNOWN')).toHaveLength(1)

  // Repeated basenames in different modules are legal: manual links resolve them by
  // source-relative path, while the page IDs stay distinct through the parent module.
  const collision = expandManualPages([`${sourceDir}/A/install.md`, `${sourceDir}/B/install.md`],
    { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' } })
  expect(collision.errors).toEqual([])
  expect([...collision.pages.keys()].sort()).toEqual(['A-install', 'B-install'])

  const invalid = expandManualPages([`${sourceDir}/Collections/dotted.name.md`],
    { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' } })
  expect(invalid.errors.some(error => error.code === 'CONFIG_PAGE_ID_INVALID')).toBe(true)
})

it('rejects upstream pages that collide case-insensitively', () => {
  const manual: ManualConfig = { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' } }
  const { errors } = expandManualPages([`${sourceDir}/Client/MilvusClientV2.md`, `${sourceDir}/client/milvusclientv2.md`], manual)
  expect(errors.some(error => error.code === 'CONFIG_SLUG_DUPLICATE')).toBe(true)
})

it('expands snake_case pages and nested module directories preserving upstream hierarchy', () => {
  // The rust upstream names method pages snake_case and nests Collections/Function/;
  // the page ID names the immediate parent module and the publish directory preserves
  // the nested directory structure.
  const manual: ManualConfig = { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'rust' },
    metadata: { 'Collections/Function/': { beta: 'PUBLIC' } } }
  const { pages, errors } = expandManualPages(
    [`${sourceDir}/Database/list_databases.md`, `${sourceDir}/Collections/Function/BoostRerank.md`], manual)
  expect(errors).toEqual([])
  expect([...pages.keys()].sort()).toEqual(['Database-list_databases', 'Function-BoostRerank'])
  const rerank = pages.get('Function-BoostRerank')!
  expect(JSON.parse(rerank.pageYaml).publish[0].path).toBe('Collections/Function/Function-BoostRerank')
  expect(rerank.config.metadata).toEqual({ beta: 'PUBLIC' })
})

it('expands excluded pages out of the manual while consuming their metadata', () => {
  const manual: ManualConfig = { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' },
    exclude: ['Collections/DataType.md'], metadata: { 'Collections/DataType.md': { added_since: 'v2.3.x' } } }
  const { pages, excluded, errors } = expandManualPages(
    [`${sourceDir}/Collections/createCollection.md`, `${sourceDir}/Collections/DataType.md`], manual)
  expect(errors).toEqual([])
  expect([...pages.keys()]).toEqual(['Collections-createCollection'])
  expect([...excluded]).toEqual(['datatype.md'])
  const unknown = expandManualPages([`${sourceDir}/Collections/createCollection.md`],
    { ...manual, metadata: {} }, new Map([['Overview.md', { file: 'shared-docs/node/content/overview.md', text: '' }]]))
  expect(unknown.errors.some(error => error.code === 'CONFIG_PATH_UNKNOWN' && error.message.includes('Collections/DataType.md'))).toBe(true)
  const moduleExclude = expandManualPages([`${sourceDir}/Collections/createCollection.md`, `${sourceDir}/Client/MilvusClientV2.md`],
    { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' }, exclude: ['Client/'] })
  expect(moduleExclude.errors).toEqual([])
  expect([...moduleExclude.pages.keys()]).toEqual(['Collections-createCollection'])
})

it('rejects cloud pages colliding with upstream, excluded, or sibling identities', () => {
  const base: ManualConfig = { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' } }
  const cloud = new Map([['Overview.md', { file: 'shared-docs/node/content/overview.md', text: '' }]])
  const upstream = expandManualPages([`${sourceDir}/Overview.md`], base, cloud)
  expect(upstream.errors.some(error => error.code === 'CONFIG_SLUG_DUPLICATE' && error.message.includes('Overview.md'))).toBe(true)
  const reserved = expandManualPages([`${sourceDir}/Collections/createCollection.md`, `${sourceDir}/Overview.md`],
    { ...base, exclude: ['Overview.md'] }, cloud)
  expect(reserved.errors.some(error => error.code === 'CONFIG_SLUG_DUPLICATE' && error.message.includes('excluded upstream page'))).toBe(true)
  // A nested excluded page reserves its deeper publish address against cloud identity.
  const nestedReserved = expandManualPages([`${sourceDir}/Collections/Function/BoostRerank.md`],
    { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'rust' }, exclude: ['Collections/Function/BoostRerank.md'] },
    new Map([['Collections/Function/BoostRerank.md', { file: 'shared-docs/node/content/x.md', text: '' }]]))
  expect(nestedReserved.errors.some(error => error.code === 'CONFIG_SLUG_DUPLICATE' && error.message.includes('excluded upstream page'))).toBe(true)
  const sibling = expandManualPages([], base, new Map([...cloud, ['overview.md', { file: 'shared-docs/node/content/other.md', text: '' }]]))
  expect(sibling.errors.some(error => error.code === 'CONFIG_SLUG_DUPLICATE')).toBe(true)
  const invalid = expandManualPages([], base, new Map([['MilvusCloud/dotted.name.md', { file: 'shared-docs/node/content/x.md', text: '' }]]))
  expect(invalid.errors.some(error => error.code === 'CONFIG_PAGE_ID_INVALID')).toBe(true)
})

it('lets a published upstream page win the identity of an excluded duplicate while clouds stay reserved', () => {
  // The python ORM retirement excludes ORM/CollectionSchema/CollectionSchema.md while the
  // live MilvusClient/Collections/CollectionSchema/ tree derives the same page ID. The
  // reservation binds cloud claims only; the published page claims the identity and the
  // same-basename excluded duplicate stops stripping links (mirroring the basename rule).
  const excluded = `${sourceDir}/ORM/CollectionSchema/CollectionSchema.md`
  const published = `${sourceDir}/MilvusClient/Collections/CollectionSchema/CollectionSchema.md`
  const base: ManualConfig = { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' }, exclude: ['ORM/'] }
  const kept = expandManualPages([excluded, published], base)
  expect(kept.errors).toEqual([])
  expect([...kept.pages.keys()]).toEqual(['CollectionSchema-CollectionSchema'])
  const cloudClaim = expandManualPages([excluded], base, new Map([['MilvusClient/Collections/CollectionSchema/CollectionSchema.md', { file: 'shared-docs/node/content/overview.md', text: '' }]]))
  expect(cloudClaim.errors.some(error => error.code === 'CONFIG_SLUG_DUPLICATE' && error.message.includes('excluded upstream page'))).toBe(true)
})

it('derives the title and description from the first heading', () => {
  expect(deriveHeadingMetadata('# createCollection()\n\nCreates a collection.\n\n## Example\n...')).toEqual({
    title: 'createCollection()', description: 'Creates a collection.' })
  expect(deriveHeadingMetadata('No heading here.').title).toBeUndefined()
  // The description is meta copy: inline links keep their label but never carry a raw
  // relative target past the link rewriter, which only rewrites body prose.
  expect(deriveHeadingMetadata('# BoostRerank\n\nBuild it with [FunctionScore](../../Vector/FunctionScore.md) and [search](../../Vector/search.md)\u0027s `rerank(...)`.'))
    .toEqual({ title: 'BoostRerank',
      description: 'Build it with FunctionScore and search\u0027s `rerank(...)`.' })
})

it('classifies one-sided pages and channel-absent basenames over the union of both trees', () => {
  const manual: ManualConfig = { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' },
    cloud_pages: { 'Extras/Cloud.md': { file: 'shared-docs/node/content/cloud.md', channel: 'next' } } }
  const current = [`${sourceDir}/Collections/createCollection.md`, `${sourceDir}/Collections/DataType.md`]
  const next = [`${sourceDir}/Collections/createCollection.md`, `${sourceDir}/Extras/pointer.md`]
  const { pages, channelAbsent, errors } = expandManualPages({ current, next }, manual,
    new Map([['Extras/Cloud.md', { file: 'shared-docs/node/content/cloud.md', text: '' }]]))
  expect(errors).toEqual([])
  expect(pages.get('Collections-createCollection')!.channel).toBeUndefined()
  expect(pages.get('Collections-DataType')!.channel).toBe('retire-in-next')
  expect(pages.get('Extras-pointer')!.channel).toBe('next')
  expect(pages.get('Extras-Cloud')!.channel).toBe('next')
  // A basename absent from a channel strips links there; visible ones never appear.
  expect([...channelAbsent.get('current')!].sort()).toEqual(['cloud.md', 'pointer.md'])
  expect([...channelAbsent.get('next')!].sort()).toEqual(['datatype.md'])
})

it('creates one group-level lock and skips it on the second run', async () => {
  const demo = await createManualDemo(await temp('manual-lock-'))
  let output = ''
  const write1 = (text: string) => { output += text }
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, write1)).toBe(0)
  expect(output).toMatch(/Created \S*shared-docs\/node\/lock\.yaml/)
  const lock = await readFile(join(demo.sharedDocs, 'lock.yaml'), 'utf8')
  expect(lock).toBe(`schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.commit}\n`)
  output = ''
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, write1)).toBe(0)
  expect(output).toMatch(/Skipped \S*shared-docs\/node\/lock\.yaml/)
  output = ''
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo, page: 'example' }, write1)).toBe(1)
  expect(output).toContain('--page is not supported for manual groups')
})

it('builds the whole manual with registry presentation, migrated identity, and rewritten links', async () => {
  const demo = await createManualDemo(await temp('manual-build-'))
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  const dev = join(demo.root, 'dev-unused')
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev, out: demo.out }, text => { output += text })
  expect(code).toBe(0)
  expect(output).toContain('"pages"')
  const created = await readFile(join(demo.out, 'node/Collections/Collections-createCollection.md'), 'utf8')
  expect(created).toContain('title: "createCollection() | Node.js"')
  expect(created).toContain('slug: /node/node/Collections-createCollection')
  expect(created).toContain('sidebar_label: "createCollection()"')
  expect(created).toContain('beta: FALSE')
  expect(created).toContain('added_since: v2.3.x')
  expect(created).toContain('last_modified: v3.0.x')
  expect(created).toContain('deprecate_since: FALSE')
  expect(created).toContain('notebook: false')
  expect(created).toContain('type: docx')
  expect(created).toContain('token: KPZZd2TiAodSeWxUdlJciHGcnbg')
  expect(created).toContain('sidebar_position: 5')
  expect(created).toContain('keywords: \n  - Vector retrieval')
  expect(created).toContain('displayed_sidebar: nodeSidebar')
  expect(created).toContain('](./Collections-DataType)')
  expect(created).toContain('](./Client-MilvusClientV2)')
  expect(created).toContain('](https://milvus.io/docs/english-analyzer.md)')
  const client = await readFile(join(demo.out, 'node/Client/Client-MilvusClientV2.md'), 'utf8')
  expect(client).toContain('beta: ON REQUEST')
  expect(client).toContain('type: origin')
  expect(client).toContain('token: shared-Client-MilvusClientV2')
  expect(client).toContain('](./Collections-createCollection)')
  expect(client).not.toContain('sidebar_position')
  expect(await readdir(join(demo.out, 'node/Collections'))).toEqual(['Collections-DataType.md', 'Collections-createCollection.md'])
})

it('fails closed on a missing lock', async () => {
  const demo = await createManualDemo(await temp('manual-lock-missing-'))
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out }, text => { output += text })
  expect(code).toBe(1)
  expect(output).toContain('Required file not found:')
  expect(output).toMatch(/lock\.yaml/)
})

it('fails closed when an upstream link leaves the manual', async () => {
  const demo = await createManualDemo(await temp('manual-link-'))
  await write(demo.repo, `${sourceDir}/Client/extra.md`, '# extra\n\nLinks to [nowhere](Missing.md).\n')
  await git(demo.repo, 'add', '.')
  await git(demo.repo, 'commit', '--quiet', '-m', 'Add broken link')
  const head = await git(demo.repo, 'rev-parse', 'HEAD')
  await writeFile(join(demo.sharedDocs, 'lock.yaml'), `schema_version: 1\ncurrent: ${head}\nnext: ${head}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out }, text => { output += text })
  expect(code).toBe(1)
  expect(output).toContain('LINK_UNRESOLVED')
})

it('rejects groups that combine both layouts', async () => {
  const demo = await createManualDemo(await temp('manual-both-'))
  await mkdir(join(demo.sharedDocs, 'pages'))
  let output = ''
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, text => { output += text })).toBe(1)
  expect(output).toContain('cannot combine the pages and manual layouts')
  output = ''
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out }, text => { output += text })).toBe(1)
  expect(output).toContain('cannot combine the pages and manual layouts')
})

it('rejects --page for manual builds', async () => {
  const demo = await createManualDemo(await temp('manual-page-'))
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out, page: 'Collections-DataType' }, text => { output += text })
  expect(code).toBe(1)
  expect(output).toContain('--page is not supported for manual groups')
})

it('strips links to excluded pages and keeps their text', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
exclude:
  - Collections/DataType.md
`
  const demo = await createManualDemo(await temp('manual-exclude-'), { manual })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out }, text => { output += text })
  expect(code).toBe(0)
  expect(output).toContain('LINK_TARGET_EXCLUDED')
  const created = await readFile(join(demo.out, 'node/Collections/Collections-createCollection.md'), 'utf8')
  expect(created).toContain('See DataType,')
  expect(created).not.toContain('](DataType.md)')
  expect(await readdir(join(demo.out, 'node/Collections'))).toEqual(['Collections-createCollection.md'])
})

it('replaces milvus_values inside code blocks only', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
milvus_values:
  example_endpoint: localhost:19530
`
  const demo = await createManualDemo(await temp('manual-milvus-'), {
    manual,
    variables: JSON.stringify({ example_endpoint: 'YOUR_CLUSTER_ENDPOINT', example_token: 'YOUR_CLUSTER_TOKEN' }),
    upstream: { 'Client/values.md': `# values

The body keeps localhost:19530 verbatim.

\`\`\`javascript
const client = new MilvusClient({ address: 'localhost:19530' });
const other = 'localhost:19530';
\`\`\`
` } })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out }, text => { output += text })
  expect(code).toBe(0)
  const values = await readFile(join(demo.out, 'node/Client/Client-values.md'), 'utf8')
  expect(values).toContain('The body keeps localhost:19530 verbatim.')
  expect(values).toContain(`address: 'YOUR_CLUSTER_ENDPOINT'`)
  expect(values).toContain(`const other = 'YOUR_CLUSTER_ENDPOINT'`)
  expect(values).not.toContain(`address: 'localhost:19530'`)
})

it('builds cloud pages from the group content directory', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
cloud_pages:
  Overview.md:
    file: overview.md
  MilvusCloud/Backup.md:
    file: backup.md
`
  const demo = await createManualDemo(await temp('manual-cloud-'), {
    manual,
    upstream: { 'Extras/pointer.md': '# pointer\n\nSee [the overview](../Overview.md) and [the backup](../MilvusCloud/Backup.md#anchor).\n' },
    cloud: { 'overview.md': '# Overview\n\nManual-local page about [createCollection](Collections/createCollection.md).\n',
      'backup.md': '# Backup\n\nBackup details.\n\n## anchor\n\nAnchor target body.\n' } })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out }, text => { output += text })
  expect(code).toBe(0)
  const overview = await readFile(join(demo.out, 'node/Overview.md'), 'utf8')
  expect(overview).toContain('title: "Overview | Node.js"')
  expect(overview).toContain('](./Collections-createCollection)')
  const pointer = await readFile(join(demo.out, 'node/Extras/Extras-pointer.md'), 'utf8')
  expect(pointer).toContain('](./Overview)')
  // Module-scoped cloud pages resolve by basename like upstream pages, anchors included.
  expect(pointer).toContain('](./MilvusCloud-Backup#anchor)')
  const backup = await readFile(join(demo.out, 'node/MilvusCloud/MilvusCloud-Backup.md'), 'utf8')
  expect(backup).toContain('title: "Backup | Node.js"')
})

it('fails the validating build on content no declaration owns, and only when asked', async () => {
  // The regression this guards: the refresh lane stages a new Cloud page's content file before
  // its manual.yaml registration exists (plan A), and the build reads only declared files — so
  // an orphan would otherwise be invisible and could merge without ever publishing.
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
`
  const demo = await createManualDemo(await temp('manual-orphan-'), {
    manual,
    cloud: { 'orphan.md': '# Orphan\n\nNo declaration owns this file.\n' },
  })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  // The drafting and refresh sandboxes stage that unregistered draft on purpose, so the default
  // build stays permissive.
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text })).toBe(0)

  output = ''
  const reported: { code?: string; fix?: string }[] = []
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: join(demo.root, 'strict-output'),
    requireRegisteredContent: true }, text => { output += text }, { onErrors: errors => reported.push(...errors) })).toBe(1)
  expect(output).toContain('CONTENT_NOT_REGISTERED')
  expect(output).toContain('content/orphan.md')
  expect(reported.find(error => error.code === 'CONTENT_NOT_REGISTERED')?.fix).toContain('Register the page in manual.yaml under cloud_pages')
})

it('accepts a declared transform fragment and ignores hidden files when the validating check is on', async () => {
  const marked = `# createCollection()

Creates a collection.

- **external_source** (*string*) -

    <!-- doc:block:start id="demo-anchor" -->
    The external source path.
    <!-- doc:block:end id="demo-anchor" -->
`
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
transforms:
  Collections/createCollection.md:
    - operation: add
      position: after
      target:
        block: demo-anchor
      content:
        file: create-collection-schemes.md
`
  const demo = await createManualDemo(await temp('manual-registered-content-'), {
    upstream: { 'Collections/createCollection.md': marked },
    manual,
    cloud: { 'create-collection-schemes.md': 'On Zilliz Cloud, external_source accepts two schemes.\n', '.gitkeep': '' },
  })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out,
    requireRegisteredContent: true }, text => { output += text })).toBe(0)
  expect(output).not.toContain('CONTENT_NOT_REGISTERED')
})

it('fails closed on cloud content that is missing or empty of headings', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
cloud_pages:
  Overview.md:
    file: overview.md
`
  const demo = await createManualDemo(await temp('manual-cloud-bad-'), { manual })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out }, text => { output += text })
  expect(code).toBe(1)
  expect(output).toContain('TRANSFORM_CONTENT_NOT_FOUND')
  // A heading-less cloud page fails at build time with its own diagnostic.
  const noHeading = await createManualDemo(await temp('manual-cloud-no-h1-'), {
    manual, cloud: { 'overview.md': 'No heading here.\n' } })
  expect(await runLock({ fromFork: false, sharedDocs: noHeading.sharedDocs, repo: noHeading.repo }, () => {})).toBe(0)
  output = ''
  expect(await runBuild({ sharedDocs: noHeading.sharedDocs, repo: noHeading.repo, dev: join(noHeading.root, 'dev'), out: noHeading.out },
    text => { output += text })).toBe(1)
  // Cloud shape checks run once, not per channel.
  expect(output.match(/CONFIG_CONTENT_INVALID/g)).toHaveLength(1)
})

it('fails the lock preflight on symlinked cloud content', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
cloud_pages:
  Overview.md:
    file: overview.md
`
  const demo = await createManualDemo(await temp('manual-cloud-link-'), {
    manual, cloud: { 'overview.md': '# Overview\n\nManual-local page.\n' } })
  await symlink(join(demo.sharedDocs, 'content', 'overview.md'), join(demo.sharedDocs, 'content', 'linked.md'))
  await write(demo.sharedDocs, 'manual.yaml', `${manual}  Linked.md:
    file: linked.md
`)
  let output = ''
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, text => { output += text })).toBe(1)
  expect(output).toContain('Symbolic link is not allowed')
})

it('reports warning-severity product names without failing the manual build', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
`
  const demo = await createManualDemo(await temp('manual-severity-'), {
    manual,
    productNames: 'check:\n  - text: Milvus\n    severity: warning\nallow: []\n' })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out }, text => { output += text })
  expect(code).toBe(0)
  expect(output).toContain('PRODUCT_NAME_FOUND')
  expect(output).toContain('warning severity')
  // The same spelling at the default severity still fails the whole manual.
  const failing = await createManualDemo(await temp('manual-severity-error-'), {
    productNames: 'check: [Milvus]\nallow: []\n' })
  expect(await runLock({ fromFork: false, sharedDocs: failing.sharedDocs, repo: failing.repo }, () => {})).toBe(0)
  output = ''
  expect(await runBuild({ sharedDocs: failing.sharedDocs, repo: failing.repo, dev: join(failing.root, 'dev'), out: failing.out },
    text => { output += text })).toBe(1)
  expect(output).toContain('PRODUCT_NAME_FOUND')
})

const TOOLING = 'a1b2c3d4'.repeat(5)

it('merges dual-channel upstream edits into generated NextChannel regions', async () => {
  const demo = await createManualDemo(await temp('manual-dual-'), {
    later: { 'Client/MilvusClientV2.md': `# MilvusClientV2

The client for a Milvus instance, updated upstream between the pins.

See [createCollection](../Collections/createCollection.md).
` } })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.nextCommit}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text }, { toolingCommit: TOOLING })
  expect(code).toBe(0)
  const client = await readFile(join(demo.out, 'node/Client/Client-MilvusClientV2.md'), 'utf8')
  // Same-commit pages stay wrapper-free; differing paragraphs become one exclude/include pair.
  expect(client).toContain('<NextChannel action="exclude">')
  expect(client).toContain('<NextChannel action="include">')
  expect(client).toContain('](./Collections-createCollection)')
  const created = await readFile(join(demo.out, 'node/Collections/Collections-createCollection.md'), 'utf8')
  expect(created).not.toContain('NextChannel')
})

it('publishes next-only upstream pages as whole-page next channels', async () => {
  const demo = await createManualDemo(await temp('manual-next-only-'), {
    upstream: { 'Client/MilvusClientV2.md': `# MilvusClientV2

The client for a Milvus instance.

See [pointer](../Extras/pointer.md).
` },
    later: { 'Extras/pointer.md': '# pointer\n\nA brand new upstream page.\n' } })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.nextCommit}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text }, { toolingCommit: TOOLING })
  expect(code).toBe(0)
  // The current channel cannot resolve the target: it loses the link, keeps the text.
  expect(output).toContain('only visible in the next channel')
  const client = await readFile(join(demo.out, 'node/Client/Client-MilvusClientV2.md'), 'utf8')
  expect(client).toContain('See pointer.')
  expect(client).toContain('](./Extras-pointer)')
  const pointer = await readFile(join(demo.out, 'node/Extras/Extras-pointer.md'), 'utf8')
  expect(pointer).toContain('title: "pointer | Node.js"')
  expect(pointer).toContain('channel: next')
  expect(pointer).toContain('sidebar_custom_props:')
  expect(pointer).toContain('  channel: next')
})

it('publishes upstream-deleted pages as retire-in-next channels', async () => {
  const demo = await createManualDemo(await temp('manual-retire-'))
  await git(demo.repo, 'rm', '-q', `${sourceDir}/Collections/DataType.md`)
  await git(demo.repo, 'commit', '--quiet', '-m', 'Remove DataType upstream')
  const nextCommit = await git(demo.repo, 'rev-parse', 'HEAD')
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${nextCommit}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text }, { toolingCommit: TOOLING })
  expect(code).toBe(0)
  const dataType = await readFile(join(demo.out, 'node/Collections/Collections-DataType.md'), 'utf8')
  expect(dataType).toContain('channel: retire-in-next')
  const created = await readFile(join(demo.out, 'node/Collections/Collections-createCollection.md'), 'utf8')
  // The current channel keeps the working link; the next channel keeps only the text.
  expect(created).toContain('](./Collections-DataType)')
  expect(created).toContain('See DataType,')
})

it('activates cloud_pages one-sided channels with per-channel link targets', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
cloud_pages:
  Overview.md:
    file: overview.md
    channel: next
  MilvusCloud/Legacy.md:
    file: legacy.md
    channel: retire-in-next
`
  const demo = await createManualDemo(await temp('manual-cloud-channel-'), {
    manual,
    upstream: { 'Client/MilvusClientV2.md': `# MilvusClientV2

The client for a Milvus instance.

See [the overview](../Overview.md).
` },
    later: { 'Extras/pointer.md': '# pointer\n\nUnreleased upstream page.\n\n## anchor\n\nAnchor body.\n' },
    cloud: { 'overview.md': '# Overview\n\nManual-local page linking [pointer](Extras/pointer.md#anchor) and [createCollection](Collections/createCollection.md).\n',
      'legacy.md': '# Legacy\n\nLegacy cloud page.\n' } })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.nextCommit}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text }, { toolingCommit: TOOLING })
  expect(code).toBe(0)
  // The next-only cloud page answers anchors from the next tree, where the next-only
  // upstream target exists; pinning it to current would fail the anchor check.
  const overview = await readFile(join(demo.out, 'node/Overview.md'), 'utf8')
  expect(overview).toContain('channel: next')
  expect(overview).toContain('](./Extras-pointer#anchor)')
  expect(overview).toContain('](./Collections-createCollection)')
  const legacy = await readFile(join(demo.out, 'node/MilvusCloud/MilvusCloud-Legacy.md'), 'utf8')
  expect(legacy).toContain('channel: retire-in-next')
  // The two-sided client page sees the next-only cloud page in next and only its text in current.
  const client = await readFile(join(demo.out, 'node/Client/Client-MilvusClientV2.md'), 'utf8')
  expect(client).toContain('](./Overview)')
  expect(client).toContain('See the overview.')
})

it('replaces milvus_values inside list-indented code fences', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
milvus_values:
  example_endpoint: localhost:19530
`
  const demo = await createManualDemo(await temp('manual-milvus-indent-'), {
    manual,
    variables: JSON.stringify({ example_endpoint: 'YOUR_CLUSTER_ENDPOINT' }),
    upstream: { 'Client/indented.md': '# indented\n\nSteps:\n\n1. First:\n\n    ```javascript\n    const client = new MilvusClient({ address: \'localhost:19530\' });\n    ```\n\n2. The body stays verbatim: localhost:19530.\n' } })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out }, text => { output += text })
  expect(code).toBe(0)
  const indented = await readFile(join(demo.out, 'node/Client/Client-indented.md'), 'utf8')
  expect(indented).toContain(`address: 'YOUR_CLUSTER_ENDPOINT'`)
  expect(indented).toContain('The body stays verbatim: localhost:19530.')
  expect(indented).not.toContain(`address: 'localhost:19530'`)
})

it('stages a validated manual record with channels, digests, and the tooling identity', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
metadata:
  Collections/createCollection.md:
    token: KPZZd2TiAodSeWxUdlJciHGcnbg
    type: docx
cloud_pages:
  Overview.md:
    file: overview.md
`
  const demo = await createManualDemo(await temp('manual-record-'), {
    manual,
    later: { 'Extras/pointer.md': '# pointer\n\nA brand new upstream page.\n' },
    cloud: { 'overview.md': '# Overview\n\nManual-local page.\n' } })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.nextCommit}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text }, { toolingCommit: TOOLING })
  expect(code).toBe(0)
  expect(output).toContain('"record"')
  const recordText = await readFile(join(demo.out, 'manifests/shared-manuals/node.json'), 'utf8')
  const record = JSON.parse(recordText)
  expect(record.kind).toBe('shared-manual')
  expect(record.schema_version).toBe(1)
  expect(record.group).toBe('node')
  expect(record.manual).toBe('node')
  expect(record.site).toBe('en')
  expect(record.inputs.upstream).toEqual({ repository: 'https://github.com/milvus-io/web-content', dir: sourceDir, current: demo.commit, next: demo.nextCommit })
  expect(record.inputs.tools).toEqual({ zdoc: TOOLING })
  const recordPages = new Map<string, typeof record.pages[number]>(record.pages.map((page: typeof record.pages[number]) => [page.logical, page]))
  // One-sided pages record the commit they exist at; two-sided pages leave it null.
  expect(recordPages.get('Extras/pointer.md').channel).toBe('next')
  expect(recordPages.get('Extras/pointer.md').source.commit).toBe(demo.nextCommit)
  expect(recordPages.get('Collections/createCollection.md').channel).toBe('current')
  expect(recordPages.get('Collections/createCollection.md').source.commit).toBeNull()
  expect(recordPages.get('Collections/createCollection.md').token).toBe('KPZZd2TiAodSeWxUdlJciHGcnbg')
  expect(recordPages.get('Overview.md').source).toEqual({ kind: 'cloud', file: 'content/overview.md' })
  const outputs = new Map<string, string>(record.outputs.map((output: { path: string; sha256: string }) => [output.path, output.sha256]))
  expect(outputs.has('images.json')).toBe(true)
  expect(outputs.size).toBe(record.pages.length + 1)

  // Independent expectation: digests recomputed from the staged bytes must validate,
  // and the upstream identity comes from the demo, not from the record under test.
  const digestOf = async (path: string) => sha256(await readFile(join(demo.out, path), 'utf8'))
  const configOf = async (name: string) => ({ path: name, sha256: sha256(await readFile(join(demo.sharedDocs, name), 'utf8')) })
  const expectedPages = await Promise.all(record.pages.map(async (page: typeof record.pages[number]) => ({
    logical: page.logical, ...(page.token !== undefined ? { token: page.token } : {}), source: page.source, channel: page.channel,
    output: { path: page.output.path, sha256: await digestOf(page.output.path) } })))
  const stagedImages = (JSON.parse(await readFile(join(demo.out, 'images.json'), 'utf8')) as { original: string; sha256: string; address: string }[])
    .map(image => ({ source: image.original, sha256: image.sha256, address: image.address }))
  const expectation = {
    group: 'node', manual: 'node',
    upstream: { repository: 'https://github.com/milvus-io/web-content', dir: sourceDir, current: demo.commit, next: demo.nextCommit },
    tools: { zdoc: TOOLING },
    config: { files: [...await Promise.all(['manual.yaml', 'source.yaml', 'product-names.yaml'].map(configOf)),
      { path: 'Variables.json', sha256: sha256('{}') }, { path: 'content/overview.md', sha256: sha256('# Overview\n\nManual-local page.\n') }] },
    images: stagedImages, pages: expectedPages,
    outputs: [...expectedPages.map(page => page.output), { path: 'images.json', sha256: await digestOf('images.json') }],
  }
  expect(validateManualRecord(record, expectation)).toEqual([])
  const reject = (mutate: (copy: typeof record) => void, message: string) => {
    const copy = structuredClone(record)
    mutate(copy)
    expect(validateManualRecord(copy, expectation).map(error => error.message).join('\n')).toContain(message)
  }
  reject(copy => { copy.kind = 'shared-page' }, 'Unknown record kind')
  reject(copy => { copy.schema_version = 2 }, 'Unsupported record schema_version')
  reject(copy => { copy.inputs.tools.zdoc = 'b'.repeat(40) }, 'Record inputs.tools.zdoc')
  reject(copy => { copy.inputs.upstream.current = null }, 'Record inputs.upstream.current must be a complete lowercase commit SHA')
  reject(copy => { copy.inputs.upstream.next = demo.commit }, 'Record inputs.upstream.next')
  reject(copy => { copy.pages[0].output.sha256 = '0'.repeat(64) }, 'Record output mismatch')
  const pointer = copy => { for (const page of copy.pages) if (page.channel === 'next') return page; throw new Error('no next-only page') }
  reject(copy => { pointer(copy).source.commit = demo.commit }, 'a next-only page must pin the next commit')
  reject(copy => { copy.pages[0].token = copy.pages[1].token = 'DUP' }, 'claimed by more than one page')
  reject(copy => { copy.outputs.pop() }, 'Record.outputs is missing')
  reject(copy => { copy.outputs[0].path = 'elsewhere.md' }, 'Record.outputs has an unexpected entry')
  reject(copy => { copy.inputs.tools.zdoc = 'short' }, 'Record inputs.tools.zdoc must be a complete lowercase commit SHA')
})

it('rejects authored block-level gates on whole-page channel pages', async () => {
  const demo = await createManualDemo(await temp('manual-gate-'), {
    later: { 'Extras/gated.md': '# gated\n\n<NextChannel action="include">\n\nPreview-only content.\n\n</NextChannel>\n' } })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.nextCommit}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text }, { toolingCommit: TOOLING })
  expect(code).toBe(1)
  expect(output).toContain('MERGE_NESTED_CHANNEL')
  expect(output).toContain('whole-page next page must not contain block-level NextChannel')
})

it('lets a published page win its basename over an excluded upstream duplicate', () => {
  // Upstream carried true duplicates (Collections/ vs Snapshot/ createSnapshot.md) and
  // later deleted them; the manual must publish the live sibling while excluding the
  // duplicate. Address reservations (id, publishPath) still hold for cloud identity.
  const manual: ManualConfig = { schema_version: 1, source: { dir: sourceDir }, publish: { manual: 'node' },
    exclude: ['Collections/createCollection.md'] }
  const { pages, excluded, errors } = expandManualPages(
    [`${sourceDir}/Collections/createCollection.md`, `${sourceDir}/Snapshot/createCollection.md`], manual)
  expect(errors).toEqual([])
  expect([...pages.keys()]).toEqual(['Snapshot-createCollection'])
  expect([...excluded]).toEqual([])
  // Without a live sibling the exclusion still reserves the basename.
  const reserved = expandManualPages(
    [`${sourceDir}/Collections/createCollection.md`, `${sourceDir}/Client/MilvusClientV2.md`], manual)
  expect(reserved.errors).toEqual([])
  expect([...reserved.excluded]).toEqual(['createcollection.md'])
})

it('uses each method’s own source for relative links and fragment checks', async () => {
  const demo = await createManualDemo(await temp('manual-methods-'), {
    upstream: {
      'Writers/Local/close.md': '# close()\n\nCloses the writer.\n\n## Local\n',
      'Writers/Remote/close.md': '# close()\n\nCloses the writer.\n\n## Remote\n',
      'Writers/Local/example.md': '# Example\n\n[local](close.md#Local) and [remote](../Remote/close.md#Remote).\n',
    } })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.commit}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text }, { toolingCommit: TOOLING })
  expect(code, output).toBe(0)
  const built = await readFile(join(demo.out, 'node/Writers/Local/Local-example.md'), 'utf8')
  expect(built).toContain('[local](./Local-close#local) and [remote](./Remote-close#remote)')
})

it('accepts lowercase cloud-slug anchors and rewrites them to the heading id', async () => {
  const demo = await createManualDemo(await temp('manual-anchor-'), {
    upstream: { 'Collections/anchor.md': '# anchor()\n\nSee [Types](#types) below.\n\n## Types\n\n- **a** (*string*) -\n' } })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.commit}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text }, { toolingCommit: TOOLING })
  expect(code).toBe(0)
  const built = await readFile(join(demo.out, 'node/Collections/Collections-anchor.md'), 'utf8')
  expect(built).toContain('](#types)')
  expect(built).toContain('## Types\\{#types}')
})

it('strips engine-version suffixes from emitted manual headings while keeping the clean anchor id', async () => {
  const demo = await createManualDemo(await temp('manual-suffix-'), {
    upstream: { 'Collections/versioned.md': '# versioned()\n\nSee [Types](#types) below.\n\n## Types | Milvus 3.0.6\n\n- **a** (*string*) -\n' } })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.commit}\n`)
  let output = ''
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text }, { toolingCommit: TOOLING })
  expect(code, output).toBe(0)
  const built = await readFile(join(demo.out, 'node/Collections/Collections-versioned.md'), 'utf8')
  expect(built).toContain('](#types)')
  expect(built).toContain('## Types\\{#types}')
  expect(built).not.toContain('| Milvus')
})

it('skips markup wrapper lines when deriving the page description', () => {
  const derived = deriveHeadingMetadata('# addCollectionFunction()\n\n<div class="alert warning">\n\n**Deprecated.**\n\nUse the replacement.\n\n</div>\n\nBody prose.\n')
  expect(derived.title).toBe('addCollectionFunction()')
  // The wrapper line is not prose; the description comes from the first real paragraph.
  expect(derived.description).toBe('**Deprecated.**')
})

it('emits the lowercase beta spelling and backfilled descriptions for manual pages', async () => {
  const demo = await createManualDemo(await temp('manual-beta-'), {
    manual: `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
metadata:
  Collections/createCollection.md:
    beta: false
    description: Custom summary kept verbatim.
    sidebar_position: 5
` })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.commit}\n`)
  const code = await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    () => {}, { toolingCommit: TOOLING })
  expect(code).toBe(0)
  const created = await readFile(join(demo.out, 'node/Collections/Collections-createCollection.md'), 'utf8')
  expect(created).toContain('beta: false')
  expect(created).toContain('description: "Custom summary kept verbatim. | Node.js"')
})

it('applies manual transforms at the marked region and strips the markers', async () => {
  const marked = `# createCollection()

Creates a collection.

- **external_source** (*string*) -

    <!-- doc:block:start id="demo-anchor" -->
    The external source path.
    <!-- doc:block:end id="demo-anchor" -->

- **next_param** (*string*) -

    Another parameter.
`
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
transforms:
  Collections/createCollection.md:
    - operation: add
      position: after
      target:
        block: demo-anchor
      content:
        file: create-collection-schemes.md
`
  const demo = await createManualDemo(await temp('manual-transform-'), {
    upstream: { 'Collections/createCollection.md': marked }, manual,
    cloud: { 'create-collection-schemes.md': 'On Zilliz Cloud, external_source accepts two schemes.\n' } })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text })).toBe(0)
  const created = await readFile(join(demo.out, 'node/Collections/Collections-createCollection.md'), 'utf8')
  expect(created).toContain('On Zilliz Cloud, external_source accepts two schemes.')
  // The inserted paragraph stays inside the list item: the marker indent carries the content indent.
  expect(created).toContain('    On Zilliz Cloud, external_source accepts two schemes.')
  expect(created).not.toContain('doc:block')
})

it('fails closed when a transforms key names no published upstream page', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
transforms:
  Collections/unknown-page.md:
    - operation: add
      position: after
      target:
        block: demo-anchor
      content:
        file: schemes.md
`
  // The content file exists so the stale-key failure surfaces at expansion, not at the content read.
  const demo = await createManualDemo(await temp('manual-transform-unknown-'), { manual, cloud: { 'schemes.md': 'On Zilliz Cloud.\n' } })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text })).toBe(1)
  expect(output).toContain('CONFIG_PATH_UNKNOWN')
  expect(output).toContain('Transforms key does not match any published upstream page')
})

it('rejects a transforms key that names a cloud_pages page at parse time', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
cloud_pages:
  Client/Overview.md:
    file: overview.md
transforms:
  Client/Overview.md:
    - operation: add
      position: after
      target:
        block: demo-anchor
      content:
        file: schemes.md
`
  const demo = await createManualDemo(await temp('manual-transform-cloud-'), {
    manual, cloud: { 'overview.md': '# Overview\n\nCloud overview.\n' } })
  let output = ''
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text })).toBe(1)
  expect(output).toContain('CONFIG_TRANSFORM_CLOUD_PAGE')
})

it('fails closed when a transform marker is missing upstream', async () => {
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
transforms:
  Collections/createCollection.md:
    - operation: add
      position: after
      target:
        block: vanished-anchor
      content:
        file: create-collection-schemes.md
`
  const demo = await createManualDemo(await temp('manual-transform-missing-'), {
    manual, cloud: { 'create-collection-schemes.md': 'On Zilliz Cloud.\n' } })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text })).toBe(1)
  expect(output).toContain('TRANSFORM_TARGET_NOT_FOUND')
})

it('fails closed when transform content is missing from the group content directory', async () => {
  const marked = `# createCollection()

Creates a collection.

<!-- doc:block:start id="demo-anchor" -->
Anchor paragraph.
<!-- doc:block:end id="demo-anchor" -->
`
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
transforms:
  Collections/createCollection.md:
    - operation: add
      position: after
      target:
        block: demo-anchor
      content:
        file: absent-content.md
`
  const demo = await createManualDemo(await temp('manual-transform-nocontent-'), {
    upstream: { 'Collections/createCollection.md': marked }, manual })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text })).toBe(1)
  expect(output).toContain('TRANSFORM_CONTENT_NOT_FOUND')
})

it('filters product-filter directives inside manual transform fragments', async () => {
  const marked = `# createCollection()

Creates a collection.

<!-- doc:block:start id="demo-anchor" -->
Base paragraph.
<!-- doc:block:end id="demo-anchor" -->
`
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
transforms:
  Collections/createCollection.md:
    - operation: add
      position: after
      target:
        block: demo-anchor
      content:
        file: filtered-note.md
`
  const fragment = `<include target="saas">
Visible on Zilliz Cloud SaaS.
</include>
<exclude target="saas">
Hidden on Zilliz Cloud SaaS.
</exclude>
`
  const demo = await createManualDemo(await temp('manual-transform-filter-'), {
    upstream: { 'Collections/createCollection.md': marked }, manual,
    cloud: { 'filtered-note.md': fragment } })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text })).toBe(0)
  const created = await readFile(join(demo.out, 'node/Collections/Collections-createCollection.md'), 'utf8')
  expect(created).toContain('Visible on Zilliz Cloud SaaS.')
  expect(created).not.toContain('Hidden on Zilliz Cloud SaaS.')
  expect(created).not.toContain('<include')
  expect(created).not.toContain('<exclude')
})

it('attributes forbidden connection values inside a transform fragment to the content file', async () => {
  const marked = `# createCollection()

Creates a collection.

<!-- doc:block:start id="demo-anchor" -->
Base paragraph.
<!-- doc:block:end id="demo-anchor" -->
`
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
transforms:
  Collections/createCollection.md:
    - operation: add
      position: after
      target:
        block: demo-anchor
      content:
        file: milvus-client-ssl.md
`
  const productNames = `check:
  - localhost:19530
allow: []
`
  const demo = await createManualDemo(await temp('manual-transform-product-name-'), {
    upstream: { 'Collections/createCollection.md': marked }, manual, productNames,
    cloud: { 'milvus-client-ssl.md': 'Connect via localhost:19530 for local testing.\n' } })
  expect(await runLock({ fromFork: false, sharedDocs: demo.sharedDocs, repo: demo.repo }, () => {})).toBe(0)
  let output = ''
  expect(await runBuild({ sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text })).toBe(1)
  expect(output).toContain('PRODUCT_NAME_FOUND')
  expect(output).toContain('content/milvus-client-ssl.md')
  expect(output).not.toContain(`${sourceDir}/Collections/createCollection.md`)
})

it('produces byte-identical output for plain transform fragments compared to a no-transform baseline', async () => {
  const fragment = 'On Zilliz Cloud, external_source accepts two schemes.\n'
  const baselineUpstream = `# createCollection()

Creates a collection.

Base paragraph.

On Zilliz Cloud, external_source accepts two schemes.

Following paragraph.
`
  const markedUpstream = `# createCollection()

Creates a collection.

<!-- doc:block:start id="demo-anchor" -->
Base paragraph.
<!-- doc:block:end id="demo-anchor" -->

Following paragraph.
`
  const baselineManual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
`
  const transformManual = `${baselineManual}transforms:
  Collections/createCollection.md:
    - operation: add
      position: after
      target:
        block: demo-anchor
      content:
        file: plain-fragment.md
`
  const baselineDemo = await createManualDemo(await temp('manual-transform-baseline-'), {
    upstream: { 'Collections/createCollection.md': baselineUpstream }, manual: baselineManual })
  const transformDemo = await createManualDemo(await temp('manual-transform-plain-'), {
    upstream: { 'Collections/createCollection.md': markedUpstream }, manual: transformManual,
    cloud: { 'plain-fragment.md': fragment } })
  expect(await runLock({ fromFork: false, sharedDocs: baselineDemo.sharedDocs, repo: baselineDemo.repo }, () => {})).toBe(0)
  expect(await runLock({ fromFork: false, sharedDocs: transformDemo.sharedDocs, repo: transformDemo.repo }, () => {})).toBe(0)
  expect(await runBuild({ sharedDocs: baselineDemo.sharedDocs, repo: baselineDemo.repo, dev: join(baselineDemo.root, 'dev'), out: baselineDemo.out }, () => {})).toBe(0)
  expect(await runBuild({ sharedDocs: transformDemo.sharedDocs, repo: transformDemo.repo, dev: join(transformDemo.root, 'dev'), out: transformDemo.out }, () => {})).toBe(0)
  const baselineOut = await readFile(join(baselineDemo.out, 'node/Collections/Collections-createCollection.md'), 'utf8')
  const transformOut = await readFile(join(transformDemo.out, 'node/Collections/Collections-createCollection.md'), 'utf8')
  expect(transformOut).toBe(baselineOut)
})
