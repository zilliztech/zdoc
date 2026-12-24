#!/usr/bin/env node
// Integrated-spec generation smoke: the titles gate that nothing else
// covers. Chinese (and any language) generation fails hard when a fragment
// operation summary has no titles.json mapping — but no other gate runs
// generation, so a missing mapping used to surface only in the site build
// or, worse, not at all on master PRs (which skip site builds by design).
//
// It is also the only CI gate that assembles a canonical fragment
// collection from the REAL fragments (every test-matrix unit test rides
// synthetic fixtures, and the track-projection drift gate merges through
// the lenient specLoader path). loadFragmentCollection's strict contracts —
// REST_COMPONENT_CONFLICT among them — therefore only fire here, which is
// how cross-fragment same-name component drift stayed invisible until the
// data-plane generation had been broken for months. The smoke runs BOTH
// surfaces by default for exactly that reason; --api-surface narrows it.
//
// Assembles a canonical fragment collection from fragment-migration.json —
// the production assembly shape: fragments renamed to *.openapi.json, the
// x-zdoc-fragment identity injected (the meta fragments mostly carry
// legacy-shadow-required state and have no identity block), a
// collection-manifest.json with per-file sha256 and operationCount — then
// runs generate-integrated-spec into a scratch directory and asserts the
// surface's artifacts landed:
//   - control-plane: the bilingual en-US + target-language manifests;
//   - data-plane: the root manifest (protocolVersion v2) plus the en-US and
//     target-language integrated spec files (the production latest/v2 shape).
//
//   node scripts/rest-upstream/smoke-integrated-spec.mjs [--lang zh-CN] \
//     [--api-surface control-plane] [--out DIR] [--keep]

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..', '..')
const MIGRATION = path.join(REPO_ROOT, 'packages/docs-tooling/src/reference/rest/meta/fragment-migration.json')
const GENERATOR_CLI = path.join(REPO_ROOT, 'packages/docs-tooling/src/reference/rest/index.js')

// Per-surface production shape: the generation invocations and the artifacts
// a successful run must leave behind (relative to the surface's spec dir).
// The control-plane publisher is bilingual: one invocation writes the en-US
// and target-language specs. The data-plane latest publisher produces one
// language per invocation (mirroring scripts/verify-integrated-rest-publication.mjs:
// latest policy requires an explicit protocol version), so it runs once per
// language.
const SURFACES = {
  'control-plane': {
    invocations: lang => [{generationArgs: ['-p', 'latest'], lang}],
    artifacts: lang => [`en-US/manifest.json`, `${lang}/manifest.json`],
  },
  'data-plane': {
    invocations: lang => ['en-US', lang]
      .filter((lang, index, all) => all.indexOf(lang) === index)
      .map(lang => ({generationArgs: ['-p', 'latest', '-t', 'zilliz', '--protocol-version', 'v2'], lang})),
    artifacts: lang => [
      'manifest.json',
      'openapi-zilliz-data-plane-v2-en-US.json',
      `openapi-zilliz-data-plane-v2-${lang}.json`,
    ],
  },
}

const USAGE = 'Usage: smoke-integrated-spec.mjs [--lang zh-CN] [--api-surface control-plane|data-plane] [--out DIR] [--keep] [--revision SHA]'

function parseArgs(argv) {
  const args = {lang: 'zh-CN', apiSurface: null, out: null, keep: false, revision: null}
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index]
    const value = argv[index + 1]
    if (flag === '--lang') {args.lang = value; index += 1}
    else if (flag === '--api-surface') {
      if (!Object.hasOwn(SURFACES, value || '')) throw new Error(`${USAGE}\nUnsupported api surface: ${value}`)
      args.apiSurface = value
      index += 1
    }
    else if (flag === '--out') {args.out = value; index += 1}
    else if (flag === '--keep') {args.keep = true}
    else if (flag === '--revision') {args.revision = value; index += 1}
    else throw new Error(`${USAGE}\nUnsupported argument: ${flag}`)
  }
  return args
}

const sha256 = bytes => `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`

// Assemble the canonical collection the production generation consumes.
// Only entries matching apiSurface are included: fragments of the other
// surface carry a different x-zdoc-fragment identity and would fail the
// collection validator.
export function buildCollection({fragmentsDir, migration, apiSurface, outDir, revision}) {
  fs.rmSync(outDir, {recursive: true, force: true})
  fs.mkdirSync(outDir, {recursive: true})
  const entries = migration.fragments.filter(entry => entry.apiSurface === apiSurface)
  if (entries.length === 0) throw new Error(`no ${apiSurface} fragments in fragment-migration.json`)
  const services = []
  for (const entry of entries) {
    const doc = JSON.parse(fs.readFileSync(path.join(fragmentsDir, entry.file), 'utf8'))
    doc['x-zdoc-fragment'] = {schemaVersion: '1.0', apiSurface: entry.apiSurface, service: entry.service}
    const fragment = entry.file.replace(/\.json$/, '.openapi.json')
    const bytes = Buffer.from(JSON.stringify(doc, null, 2) + '\n')
    fs.writeFileSync(path.join(outDir, fragment), bytes)
    services.push({id: entry.service, fragment, sha256: sha256(bytes), operationCount: entry.operationCount})
  }
  const manifest = {
    schemaVersion: '1.0',
    collectionId: 'rest-meta-smoke',
    apiSurface,
    source: {repository: 'zilliztech/zilliz-cloud', revision: revision || 'unspecified'},
    generator: {
      repository: 'zilliztech/zdoc',
      revision: revision || 'unspecified',
      configDigest: sha256(Buffer.from('rest-meta-smoke')),
    },
    review: {
      manifestDigest: sha256(Buffer.from(JSON.stringify(services))),
      approvalDigest: sha256(Buffer.from('rest-meta-smoke-approval')),
    },
    services,
  }
  fs.writeFileSync(path.join(outDir, 'collection-manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  return {collectionDir: outDir, serviceCount: services.length, operationCount: services.reduce((sum, s) => sum + s.operationCount, 0)}
}

function runGeneration({collectionDir, outDir, surface, lang, generationArgs, cwd, spawnFn = spawnSync}) {
  const result = spawnFn(process.execPath, [
    GENERATOR_CLI,
    'generate-integrated-spec',
    '--fragment-collection', collectionDir,
    '--api-surface', surface,
    ...generationArgs,
    '-l', lang,
    '--integrated-spec-output', outDir,
  ], {cwd, encoding: 'utf8'})
  return result
}

function assertArtifacts({specOut, surface, lang}) {
  for (const relative of SURFACES[surface].artifacts(lang)) {
    if (!fs.existsSync(path.join(specOut, relative))) {
      return `generation succeeded but ${relative} is missing`
    }
  }
  if (surface === 'data-plane') {
    const manifest = JSON.parse(fs.readFileSync(path.join(specOut, 'manifest.json'), 'utf8'))
    if (manifest.apiSurface !== 'data-plane' || manifest.protocolVersion !== 'v2') {
      return `data-plane manifest carries apiSurface=${manifest.apiSurface} protocolVersion=${manifest.protocolVersion}, expected data-plane/v2`
    }
  }
  return null
}

function runSurface({surface, lang, scratch, revision, fragmentsDir, migrationPath, cwd, spawnFn, keep}) {
  const migration = JSON.parse(fs.readFileSync(migrationPath, 'utf8'))
  const collectionDir = path.join(scratch, `collection-${surface}`)
  const specOut = path.join(scratch, `spec-${surface}`)
  const built = buildCollection({fragmentsDir, migration, apiSurface: surface, outDir: collectionDir, revision})
  let result = {status: 0, stderr: ''}
  for (const {generationArgs, lang: invocationLang} of SURFACES[surface].invocations(lang)) {
    result = runGeneration({collectionDir, outDir: specOut, surface, lang: invocationLang, generationArgs, cwd, spawnFn: spawnFn || ((file, args, opts) => spawnSync(file, args, {...opts, cwd}))})
    if (result.status !== 0) break
  }
  const missing = result.status === 0 ? assertArtifacts({specOut, surface, lang}) : null
  const ok = result.status === 0 && missing === null
  if (!ok && result.stderr) console.error(`[${surface}] ${result.stderr.slice(-2000)}`)
  return {
    surface,
    ok,
    fragments: built.serviceCount,
    operations: built.operationCount,
    outDir: keep && ok ? specOut : null,
    detail: ok
      ? `${surface} generation succeeded (${built.serviceCount} fragments, ${built.operationCount} operations)`
      : missing ?? `${surface} generation failed (exit ${result.status})`,
  }
}

export function smoke({lang, apiSurface = null, outDir, keep = false, revision = null, fragmentsDir, migrationPath = MIGRATION, cwd = REPO_ROOT, spawnFn} = {}) {
  const surfaces = apiSurface ? [apiSurface] : Object.keys(SURFACES)
  const scratch = outDir || fs.mkdtempSync(path.join(os.tmpdir(), 'rest-spec-smoke-'))

  let revisionUsed = revision
  if (!revisionUsed) {
    const rev = spawnSync('git', ['rev-parse', 'HEAD'], {cwd, encoding: 'utf8'})
    revisionUsed = rev.status === 0 ? rev.stdout.trim() : 'unspecified'
  }
  const results = surfaces.map(surface => runSurface({surface, lang, scratch, revision: revisionUsed, fragmentsDir, migrationPath, cwd, spawnFn, keep}))
  const ok = results.every(result => result.ok)
  const summary = {
    ok,
    lang,
    apiSurface: apiSurface ?? 'both',
    fragments: results.reduce((sum, result) => sum + result.fragments, 0),
    operations: results.reduce((sum, result) => sum + result.operations, 0),
    surfaces: results,
    outDir: keep ? scratch : null,
    detail: ok
      ? `generation succeeded: ${results.map(result => result.detail).join('; ')}`
      : `generation failed: ${results.filter(result => !result.ok).map(result => result.detail).join('; ')}`,
  }
  if (!keep && ok) fs.rmSync(scratch, {recursive: true, force: true})
  return summary
}

function main(argv) {
  const args = parseArgs(argv)
  const fragmentsDir = path.join(REPO_ROOT, 'packages/docs-tooling/src/reference/rest/meta/openapi')
  const summary = smoke({lang: args.lang, apiSurface: args.apiSurface, outDir: args.out, keep: args.keep, revision: args.revision, fragmentsDir})
  for (const surface of summary.surfaces) console.log(`smoke-integrated-spec [${surface.surface}]: ${surface.detail}`)
  console.log(`smoke-integrated-spec: ${summary.detail}`)
  if (!summary.ok) process.exitCode = 1
}

if (process.argv[1] && process.argv[1].endsWith('smoke-integrated-spec.mjs')) {
  main(process.argv.slice(2))
}
