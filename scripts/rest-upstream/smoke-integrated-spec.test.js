'use strict'

// Unit tests for the integrated-spec smoke: the collection assembler must
// reproduce the production collection contract (per-surface fragments,
// .openapi.json naming, injected x-zdoc-fragment identity, sha256 +
// operationCount manifest entries) and the smoke must assert generation by
// the production artifacts of each surface — the bilingual en-US +
// target-language manifests for control-plane, and the root manifest
// (protocolVersion v2) plus both integrated spec files for data-plane. The
// default (no --api-surface) runs BOTH surfaces: the smoke is the only gate
// that assembles the real fragments through the strict collection loader,
// so a surface silently dropped from the default would reopen the blind
// spot that hid the 2026-08 data-plane REST_COMPONENT_CONFLICT drift.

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
  fs.writeFileSync(path.join(fragmentsDir, '00-other.json'), JSON.stringify(doc))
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

function bilingualStub(file, args) {
  const outIdx = args.indexOf('--integrated-spec-output')
  const specOut = args[outIdx + 1]
  fs.mkdirSync(path.join(specOut, 'en-US'), {recursive: true})
  fs.mkdirSync(path.join(specOut, 'zh-CN'), {recursive: true})
  fs.writeFileSync(path.join(specOut, 'en-US', 'manifest.json'), '{}')
  fs.writeFileSync(path.join(specOut, 'zh-CN', 'manifest.json'), '{}')
  return {status: 0}
}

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
    spawnFn: bilingualStub,
  })
  assert.equal(good.ok, true)
  assert.equal(good.fragments, 1)
  assert.equal(good.operations, 1)
  assert.equal(good.surfaces.length, 1)
  assert.equal(good.surfaces[0].surface, 'control-plane')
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

function dataPlaneStub(file, args) {
  assert.equal(args[args.indexOf('--api-surface') + 1], 'data-plane')
  // Production latest data-plane shape: explicit target and protocol version.
  const policy = args[args.indexOf('-p') + 1]
  const target = args[args.indexOf('-t') + 1]
  const protocolVersion = args[args.indexOf('--protocol-version') + 1]
  assert.equal(policy, 'latest')
  assert.equal(target, 'zilliz')
  assert.equal(protocolVersion, 'v2')
  const outIdx = args.indexOf('--integrated-spec-output')
  const specOut = args[outIdx + 1]
  fs.mkdirSync(specOut, {recursive: true})
  fs.writeFileSync(path.join(specOut, 'manifest.json'), JSON.stringify({apiSurface: 'data-plane', protocolVersion: 'v2'}))
  for (const lang of ['en-US', 'zh-CN']) {
    fs.writeFileSync(path.join(specOut, `openapi-zilliz-data-plane-v2-${lang}.json`), '{}')
  }
  return {status: 0}
}

test('data-plane smoke rides the production latest/v2 invocation and asserts the root manifest plus spec files', () => {
  const {root, fragmentsDir, migration} = fixture()
  const migrationPath = path.join(root, 'fragment-migration.json')
  fs.writeFileSync(migrationPath, JSON.stringify(migration))

  const good = smoke({
    lang: 'zh-CN',
    apiSurface: 'data-plane',
    outDir: path.join(root, 'scratch-data'),
    revision: 'e'.repeat(40),
    fragmentsDir,
    migrationPath,
    spawnFn: dataPlaneStub,
  })
  assert.equal(good.ok, true)
  assert.equal(good.surfaces[0].surface, 'data-plane')

  const wrongShape = smoke({
    lang: 'zh-CN',
    apiSurface: 'data-plane',
    outDir: path.join(root, 'scratch-data2'),
    revision: 'f'.repeat(40),
    fragmentsDir,
    migrationPath,
    spawnFn: (file, args) => {
      const outIdx = args.indexOf('--integrated-spec-output')
      const specOut = args[outIdx + 1]
      fs.mkdirSync(specOut, {recursive: true})
      fs.writeFileSync(path.join(specOut, 'manifest.json'), JSON.stringify({apiSurface: 'data-plane'}))
      fs.writeFileSync(path.join(specOut, 'openapi-zilliz-data-plane-v2-en-US.json'), '{}')
      fs.writeFileSync(path.join(specOut, 'openapi-zilliz-data-plane-v2-zh-CN.json'), '{}')
      return {status: 0}
    },
  })
  assert.equal(wrongShape.ok, false, 'a data-plane manifest without protocolVersion v2 must fail the smoke')
  assert.match(wrongShape.detail, /protocolVersion=undefined/)
})

test('default smoke runs both surfaces and fails when either one fails', () => {
  const {root, fragmentsDir, migration} = fixture()
  const migrationPath = path.join(root, 'fragment-migration.json')
  fs.writeFileSync(migrationPath, JSON.stringify(migration))

  const both = smoke({
    lang: 'zh-CN',
    outDir: path.join(root, 'scratch-both'),
    revision: '1'.repeat(40),
    fragmentsDir,
    migrationPath,
    spawnFn: (file, args) => {
      const surface = args[args.indexOf('--api-surface') + 1]
      return surface === 'control-plane' ? bilingualStub(file, args) : dataPlaneStub(file, args)
    },
  })
  assert.equal(both.ok, true)
  assert.equal(both.apiSurface, 'both')
  assert.deepEqual(both.surfaces.map(result => result.surface), ['control-plane', 'data-plane'])
  assert.equal(both.fragments, 2, 'fragment counts sum across both surfaces')
  assert.equal(both.operations, 4)

  const partial = smoke({
    lang: 'zh-CN',
    outDir: path.join(root, 'scratch-partial'),
    revision: '2'.repeat(40),
    fragmentsDir,
    migrationPath,
    spawnFn: (file, args) => {
      const surface = args[args.indexOf('--api-surface') + 1]
      return surface === 'control-plane' ? bilingualStub(file, args) : {status: 1, stderr: 'conflict'}
    },
  })
  assert.equal(partial.ok, false, 'a data-plane failure must fail the default both-surface smoke')
  assert.match(partial.detail, /data-plane generation failed/)

  const filtered = smoke({
    lang: 'zh-CN',
    apiSurface: 'control-plane',
    outDir: path.join(root, 'scratch-filtered'),
    revision: '3'.repeat(40),
    fragmentsDir,
    migrationPath,
    spawnFn: () => ({status: 1, stderr: 'conflict'}),
  })
  assert.equal(filtered.ok, false)
  assert.equal(filtered.surfaces.length, 1, 'an explicit --api-surface runs exactly one surface')
})
