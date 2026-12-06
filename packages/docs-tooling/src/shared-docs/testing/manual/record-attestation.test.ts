// @vitest-environment node
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { collectManualConfigFiles, runBuild } from '../../commands/build'
import { buildManualRecord, sha256, validateManualRecord } from '../../core/records/manual-record'
import type { SharedManualRecord } from '../../core/records/manual-record'
import type { ManualConfig } from '../../core/types'
import { createManualDemo, sourceDir, write } from './demo'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 })

const TOOLING = 'a1b2c3d4'.repeat(5)

async function temp(prefix = 'manual-record-attestation-') {
  const root = await mkdtemp(join(tmpdir(), prefix))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  return root
}

function configMap(record: SharedManualRecord): Map<string, string> {
  return new Map(record.inputs.config.files.map(entry => [entry.path, entry.sha256]))
}

function outputMap(record: SharedManualRecord): Map<string, string> {
  return new Map(record.outputs.map(entry => [entry.path, entry.sha256]))
}

async function verifyStagedRecord(demo: { sharedDocs: string; commit: string; nextCommit: string }, outDir: string,
  expectedConfigPaths: readonly string[]): Promise<SharedManualRecord> {
  const record = JSON.parse(await readFile(join(outDir, 'manifests/shared-manuals/node.json'), 'utf8')) as SharedManualRecord
  const digestOf = async (path: string) => sha256(await readFile(join(outDir, path), 'utf8'))
  const configOf = async (path: string) => ({
    path,
    sha256: path === 'Variables.json' ? sha256('{}') : sha256(await readFile(join(demo.sharedDocs, path), 'utf8')),
  })
  const expectedPages = await Promise.all(record.pages.map(async page => ({
    logical: page.logical,
    ...(page.token !== undefined ? { token: page.token } : {}),
    source: page.source,
    channel: page.channel,
    output: { path: page.output.path, sha256: await digestOf(page.output.path) },
  })))
  const stagedImages = (JSON.parse(await readFile(join(outDir, 'images.json'), 'utf8')) as { original: string; sha256: string; address: string }[])
    .map(image => ({ source: image.original, sha256: image.sha256, address: image.address }))
  const expectation = {
    group: 'node',
    manual: 'node',
    upstream: { repository: 'https://github.com/milvus-io/web-content', dir: sourceDir, current: demo.commit, next: demo.nextCommit },
    tools: { zdoc: TOOLING },
    config: { files: await Promise.all(expectedConfigPaths.map(configOf)) },
    images: stagedImages,
    pages: expectedPages,
    outputs: [...expectedPages.map(page => page.output), { path: 'images.json', sha256: await digestOf('images.json') }],
  }
  expect(validateManualRecord(record, expectation)).toEqual([])
  return record
}

it('attests transform content files alongside cloud_pages and updates digest when only a transform fragment changes', async () => {
  const markedCreate = `# createCollection()

Creates a collection.

<!-- doc:block:start id="create-anchor" -->
Upstream create details.
<!-- doc:block:end id="create-anchor" -->
`
  const markedClient = `# MilvusClientV2

The client for a Milvus instance.

<!-- doc:block:start id="client-anchor" -->
Upstream client details.
<!-- doc:block:end id="client-anchor" -->
`
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
cloud_pages:
  Overview.md:
    file: overview.md
transforms:
  Collections/createCollection.md:
    - operation: add
      position: after
      target:
        block: create-anchor
      content:
        file: create-collection-schemes.md
  Client/MilvusClientV2.md:
    - operation: add
      position: after
      target:
        block: client-anchor
      content:
        file: client-cloud-note.md
`
  const initialSchemes = 'On Zilliz Cloud, external_source accepts two schemes.\n'
  const updatedSchemes = 'On Zilliz Cloud, external_source accepts three schemes including GCS.\n'
  const clientNote = 'On Zilliz Cloud, connect with your cluster endpoint and API key.\n'
  const overview = '# Overview\n\nManual-local cloud page.\n'

  const demo = await createManualDemo(await temp('manual-record-transform-'), {
    manual,
    upstream: {
      'Collections/createCollection.md': markedCreate,
      'Client/MilvusClientV2.md': markedClient,
    },
    cloud: {
      'overview.md': overview,
      'create-collection-schemes.md': initialSchemes,
      'client-cloud-note.md': clientNote,
    },
  })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.nextCommit}\n`)

  const expectedConfigPaths = [
    'Variables.json',
    'content/client-cloud-note.md',
    'content/create-collection-schemes.md',
    'content/overview.md',
    'manual.yaml',
    'product-names.yaml',
    'source.yaml',
  ]

  let output = ''
  expect(await runBuild(
    { sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    text => { output += text },
    { toolingCommit: TOOLING },
  )).toBe(0)

  const first = await verifyStagedRecord(demo, demo.out, expectedConfigPaths)
  // Canonical sorted order in record.inputs.config.files.
  expect(first.inputs.config.files.map(entry => entry.path)).toEqual(expectedConfigPaths)
  const firstConfigs = configMap(first)
  expect(firstConfigs.get('content/create-collection-schemes.md')).toBe(sha256(initialSchemes))
  expect(firstConfigs.get('content/client-cloud-note.md')).toBe(sha256(clientNote))
  expect(firstConfigs.get('content/overview.md')).toBe(sha256(overview))

  const firstOutputs = outputMap(first)
  expect(firstOutputs.size).toBe(first.pages.length + 1)
  expect(firstOutputs.has('images.json')).toBe(true)
  for (const page of first.pages) {
    expect(firstOutputs.get(page.output.path)).toBe(page.output.sha256)
  }

  // Edit ONLY one transform fragment file; all other inputs stay untouched.
  await write(demo.sharedDocs, 'content/create-collection-schemes.md', updatedSchemes)
  const out2 = join(demo.root, 'output-2')
  output = ''
  expect(await runBuild(
    { sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: out2 },
    text => { output += text },
    { toolingCommit: TOOLING },
  )).toBe(0)

  const second = await verifyStagedRecord(demo, out2, expectedConfigPaths)
  const secondConfigs = configMap(second)
  // The edited transform fragment's config digest changes; all other config digests stay identical.
  expect(secondConfigs.get('content/create-collection-schemes.md')).toBe(sha256(updatedSchemes))
  expect(secondConfigs.get('content/create-collection-schemes.md')).not.toBe(firstConfigs.get('content/create-collection-schemes.md'))
  for (const unchanged of ['Variables.json', 'content/client-cloud-note.md', 'content/overview.md', 'manual.yaml', 'product-names.yaml', 'source.yaml']) {
    expect(secondConfigs.get(unchanged)).toBe(firstConfigs.get(unchanged))
  }
  // Emitted page digest changes for the transformed page and stays covered in outputs.
  const secondOutputs = outputMap(second)
  expect(secondOutputs.size).toBe(second.pages.length + 1)
  expect(secondOutputs.get('node/Collections/Collections-createCollection.md')).not.toBe(firstOutputs.get('node/Collections/Collections-createCollection.md'))
  expect(secondOutputs.get('node/Overview.md')).toBe(firstOutputs.get('node/Overview.md'))
  expect(secondOutputs.get('node/Client/Client-MilvusClientV2.md')).toBe(firstOutputs.get('node/Client/Client-MilvusClientV2.md'))
})

it('deduplicates a shared content/ filename referenced by both cloud_pages and transforms deterministically', async () => {
  const markedCreate = `# createCollection()

Creates a collection.

<!-- doc:block:start id="shared-anchor" -->
Upstream create details.
<!-- doc:block:end id="shared-anchor" -->
`
  const manual = `schema_version: 1
source:
  dir: ${sourceDir}
publish:
  manual: node
cloud_pages:
  SharedNote.md:
    file: shared-note.md
transforms:
  Collections/createCollection.md:
    - operation: add
      position: after
      target:
        block: shared-anchor
      content:
        file: shared-note.md
`
  const sharedText = '# Shared Note\n\nReusable cloud note.\n'
  const demo = await createManualDemo(await temp('manual-record-shared-key-'), {
    manual,
    upstream: { 'Collections/createCollection.md': markedCreate },
    cloud: { 'shared-note.md': sharedText },
  })
  await write(demo.sharedDocs, 'lock.yaml', `schema_version: 1\ncurrent: ${demo.commit}\nnext: ${demo.nextCommit}\n`)

  const expectedConfigPaths = [
    'Variables.json',
    'content/shared-note.md',
    'manual.yaml',
    'product-names.yaml',
    'source.yaml',
  ]
  expect(await runBuild(
    { sharedDocs: demo.sharedDocs, repo: demo.repo, dev: join(demo.root, 'dev'), out: demo.out },
    () => {},
    { toolingCommit: TOOLING },
  )).toBe(0)

  const record = await verifyStagedRecord(demo, demo.out, expectedConfigPaths)
  expect(record.inputs.config.files.filter(entry => entry.path === 'content/shared-note.md')).toEqual([
    { path: 'content/shared-note.md', sha256: sha256(sharedText) },
  ])
})

it('fails closed when cloud_pages and transformContentFiles supply conflicting bytes for the same content/ key', () => {
  const manualConfig: ManualConfig = {
    schema_version: 1,
    source: { dir: sourceDir },
    publish: { manual: 'node' },
    cloud_pages: { 'SharedNote.md': { file: 'shared-note.md' } },
  }
  const base = {
    manualYaml: 'schema_version: 1\n',
    sourceYaml: 'schema_version: 1\n',
    variablesJson: '{}',
    productNamesYaml: 'check: []\nallow: []\n',
    manualConfig,
  }

  // Identical content under the shared key succeeds and canonicalizes identically.
  const identical = collectManualConfigFiles({
    ...base,
    cloudFiles: new Map([['SharedNote.md', { file: 'shared-docs/node/content/shared-note.md', text: 'same\n' }]]),
    transformContentFiles: new Map([['shared-note.md', { file: 'shared-docs/node/content/shared-note.md', text: 'same\n' }]]),
  })
  expect([...identical.entries()]).toContainEqual(['content/shared-note.md', 'same\n'])
  const record = buildManualRecord({
    group: 'node',
    manual: 'node',
    upstream: { repository: 'https://github.com/milvus-io/web-content', dir: sourceDir, current: 'a'.repeat(40), next: 'a'.repeat(40) },
    tools: { zdoc: TOOLING },
    config: { files: [...identical].map(([path, text]) => ({ path, text })) },
    images: [],
    pages: [],
    artifacts: [{ path: 'images.json', text: '[]\n' }],
  })
  expect(record.inputs.config.files.map(entry => entry.path)).toEqual([
    'Variables.json',
    'content/shared-note.md',
    'manual.yaml',
    'product-names.yaml',
    'source.yaml',
  ])

  // Non-identical content under the same key fails closed instead of silently overwriting.
  expect(() => collectManualConfigFiles({
    ...base,
    cloudFiles: new Map([['SharedNote.md', { file: 'shared-docs/node/content/shared-note.md', text: 'version-a\n' }]]),
    transformContentFiles: new Map([['shared-note.md', { file: 'shared-docs/node/content/shared-note.md', text: 'version-b\n' }]]),
  })).toThrow('Conflicting config file content for content/shared-note.md')
})
