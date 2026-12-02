'use strict'

// Unit tests for the integrated-spec smoke: the collection assembler must
// reproduce the production collection contract (per-surface fragments,
// .openapi.json naming, injected x-zdoc-fragment identity, sha256 +
// operationCount manifest entries) and the smoke must assert generation by
// the en-US + target-language manifest files.

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const crypto = require('node:crypto')

const {buildCollection, smoke} = require('./smoke-integrated-spec.mjs')

function fixture({extraSurfaceEntries = []} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-test-'))
  const fragmentsDir = path.join(root, 'openapi')
  fs.mkdirSync(fragmentsDir)
  const doc = {
    openapi: '3.1.0',
    paths: {
      '/v2/demos': {get: {responses: {200: {content: {'application/json': {schema: {}}}}}}},
    },
  }
  fs.writeFileSync(path.join(fragmentsDir, '99-demo-operations-v2.json'), JSON.stringify(doc))
  const migration = {
    fragments: [
      {file: '99-demo-operations-v2.json', apiSurface: 'control-plane', service: 'demo-operations', operationCount: 1},
      {file: '00-other.json', apiSurface: 'data-plane', service: 'other', operationCount: 3},
      ...extraSurfaceEntries,
    ],
  }
  return {root, fragmentsDir, migration}
}

test('buildCollection filters by surface, renames, injects identity, and hashes manifest entries', () => {
  const {root, fragmentsDir, migration} = fixture()
  const outDir = path.join(root, 'collection')
  const built = buildCollection({fragmentsDir, migration, apiSurface: 'control-plane', outDir, revision: 'a'.repeat(40)})
  assert.equal(built.serviceCount, 1)
  assert.equal(built.operationCount, 1)
  const renamed = path.join(outDir, '99-demo-operations-v2.openapi.json')
  assert.ok(fs.existsSync(renamed), 'fragment must be renamed to .openapi.json')
  assert.ok(!fs.existsSync(path.join(outDir, '99-demo-operations-v2.json')), 'unrenamed fragment must not remain')
  const doc = JSON.parse(fs.readFileSync(renamed, 'utf8'))
  assert.deepEqual(doc['x-zdoc-fragment'], {schemaVersion: '1.0', apiSurface: 'control-plane', service: 'demo-operations'})
  const manifest = JSON.parse(fs.readFileSync(path.join(outDir, 'collection-manifest.json'), 'utf8'))
  assert.equal(manifest.apiSurface, 'control-plane')
  assert.equal(manifest.generator.revision, 'a'.repeat(40))
  const service = manifest.services[0]
  assert.deepEqual(
    service,
    {
      id: 'demo-operations',
      fragment: '99-demo-operations-v2.openapi.json',
      sha256: `sha256:${crypto.createHash('sha256').update(fs.readFileSync(renamed)).digest('hex')}`,
      operationCount: 1,
    },
  )
})

test('buildCollection rejects a surface with no fragments', () => {
  const {root, fragmentsDir, migration} = fixture()
  assert.throws(
    () => buildCollection({fragmentsDir, migration, apiSurface: 'lakehouse-plane', outDir: path.join(root, 'c')}),
    /no lakehouse-plane fragments/,
  )
})

test('smoke passes only when generation exits 0 and both language manifests exist', () => {
  const {root, fragmentsDir, migration} = fixture()
  const migrationPath = path.join(root, 'fragment-migration.json')
  fs.writeFileSync(migrationPath, JSON.stringify(migration))
  const outDir = path.join(root, 'scratch')

  const good = smoke({
    lang: 'zh-CN',
    apiSurface: 'control-plane',
    outDir,
    revision: 'b'.repeat(40),
    fragmentsDir,
    migrationPath,
    spawnFn: (file, args) => {
      const outIdx = args.indexOf('--integrated-spec-output')
      const specOut = args[outIdx + 1]
      fs.mkdirSync(path.join(specOut, 'en-US'), {recursive: true})
      fs.mkdirSync(path.join(specOut, 'zh-CN'), {recursive: true})
      fs.writeFileSync(path.join(specOut, 'en-US', 'manifest.json'), '{}')
      fs.writeFileSync(path.join(specOut, 'zh-CN', 'manifest.json'), '{}')
      return {status: 0}
    },
  })
  assert.equal(good.ok, true)
  assert.equal(good.fragments, 1)
  assert.equal(good.operations, 1)
  assert.ok(!fs.existsSync(outDir), 'scratch is cleaned on success unless --keep')

  const bad = smoke({
    lang: 'zh-CN',
    apiSurface: 'control-plane',
    outDir: path.join(root, 'scratch2'),
    revision: 'c'.repeat(40),
    fragmentsDir,
    migrationPath,
    spawnFn: () => ({status: 1, stderr: 'missing title mapping'}),
  })
  assert.equal(bad.ok, false)
  assert.match(bad.detail, /generation failed/)

  const half = smoke({
    lang: 'zh-CN',
    apiSurface: 'control-plane',
    outDir: path.join(root, 'scratch3'),
    revision: 'd'.repeat(40),
    fragmentsDir,
    migrationPath,
    spawnFn: (file, args) => {
      const outIdx = args.indexOf('--integrated-spec-output')
      const specOut = args[outIdx + 1]
      fs.mkdirSync(path.join(specOut, 'en-US'), {recursive: true})
      fs.writeFileSync(path.join(specOut, 'en-US', 'manifest.json'), '{}')
      return {status: 0}
    },
  })
  assert.equal(half.ok, false, 'missing target-language manifest must fail the smoke')
})
