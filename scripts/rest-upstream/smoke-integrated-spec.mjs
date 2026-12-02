#!/usr/bin/env node
// Integrated-spec generation smoke: the titles gate that nothing else
// covers. Chinese (and any language) generation fails hard when a fragment
// operation summary has no titles.json mapping — but no other gate runs
// generation, so a missing mapping used to surface only in the site build
// or, worse, not at all on master PRs (which skip site builds by design).
//
// Assembles a canonical fragment collection from fragment-migration.json —
// the production assembly shape: fragments renamed to *.openapi.json, the
// x-zdoc-fragment identity injected (the meta fragments mostly carry
// legacy-shadow-required state and have no identity block), a
// collection-manifest.json with per-file sha256 and operationCount — then
// runs generate-integrated-spec into a scratch directory and asserts both
// language outputs landed.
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

const USAGE = 'Usage: smoke-integrated-spec.mjs [--lang zh-CN] [--api-surface control-plane] [--out DIR] [--keep] [--revision SHA]'

function parseArgs(argv) {
  const args = {lang: 'zh-CN', apiSurface: 'control-plane', out: null, keep: false, revision: null}
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index]
    const value = argv[index + 1]
    if (flag === '--lang') {args.lang = value; index += 1}
    else if (flag === '--api-surface') {args.apiSurface = value; index += 1}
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

function runGeneration({collectionDir, outDir, apiSurface, lang, cwd, spawnFn = spawnSync}) {
  const result = spawnFn(process.execPath, [
    GENERATOR_CLI,
    'generate-integrated-spec',
    '--fragment-collection', collectionDir,
    '--api-surface', apiSurface,
    '-p', 'latest',
    '-l', lang,
    '--integrated-spec-output', outDir,
  ], {cwd, encoding: 'utf8'})
  return result
}

export function smoke({lang, apiSurface, outDir, keep = false, revision = null, fragmentsDir, migrationPath = MIGRATION, cwd = REPO_ROOT, spawnFn} = {}) {
  const migration = JSON.parse(fs.readFileSync(migrationPath, 'utf8'))
  const scratch = outDir || fs.mkdtempSync(path.join(os.tmpdir(), 'rest-spec-smoke-'))
  const collectionDir = path.join(scratch, 'collection')
  const specOut = path.join(scratch, 'spec')

  let revisionUsed = revision
  if (!revisionUsed) {
    const rev = spawnSync('git', ['rev-parse', 'HEAD'], {cwd, encoding: 'utf8'})
    revisionUsed = rev.status === 0 ? rev.stdout.trim() : 'unspecified'
  }
  const built = buildCollection({fragmentsDir, migration, apiSurface, outDir: collectionDir, revision: revisionUsed})
  const result = runGeneration({collectionDir, outDir: specOut, apiSurface, lang, cwd, spawnFn: spawnFn || ((file, args, opts) => spawnSync(file, args, {...opts, cwd}))})
  const enManifest = path.join(specOut, 'en-US', 'manifest.json')
  const langManifest = path.join(specOut, lang, 'manifest.json')
  const ok = result.status === 0 && fs.existsSync(enManifest) && fs.existsSync(langManifest)
  if (!ok && result.stderr) console.error(result.stderr.slice(-2000))
  const summary = {
    ok,
    lang,
    apiSurface,
    fragments: built.serviceCount,
    operations: built.operationCount,
    outDir: keep ? specOut : null,
    detail: ok
      ? `generation succeeded: en-US + ${lang} integrated specs written (${built.serviceCount} fragments, ${built.operationCount} operations)`
      : `generation failed (exit ${result.status})`,
  }
  if (!keep && ok) fs.rmSync(scratch, {recursive: true, force: true})
  return summary
}

function main(argv) {
  const args = parseArgs(argv)
  const fragmentsDir = path.join(REPO_ROOT, 'packages/docs-tooling/src/reference/rest/meta/openapi')
  const summary = smoke({lang: args.lang, apiSurface: args.apiSurface, outDir: args.out, keep: args.keep, revision: args.revision, fragmentsDir})
  console.log(`smoke-integrated-spec: ${summary.detail}`)
  if (!summary.ok) process.exitCode = 1
}

if (process.argv[1] && process.argv[1].endsWith('smoke-integrated-spec.mjs')) {
  main(process.argv.slice(2))
}
