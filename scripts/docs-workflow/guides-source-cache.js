#!/usr/bin/env node
'use strict'

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { hashSnapshot, assertSourceCompleteness } = require('../../packages/docs-tooling/src/lark/sourceCompleteness')
const { assertMediaCoverage, collectMediaReferences, sourceFilesForSnapshot, validateEntries } = require('./guides-media-prefetch')

function readSnapshot(snapshotPath) { return JSON.parse(fs.readFileSync(snapshotPath, 'utf8')) }
function readRegularJson(file, label) {
  const stat = fs.lstatSync(file)
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`${label} must be a regular non-symlink file`)
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}
function sha(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex') }
function guidesSite(site) {
  if (site !== 'en' && site !== 'zh-CN') throw new Error(`Unsupported Guides site: ${site}`)
  return site
}
function sourceCacheKey(snapshotPath, { site = 'en', version = 3 } = {}) {
  if (![1, 2, 3, 4, 5].includes(version)) throw new Error(`Unsupported Guides source cache version: ${version}`)
  return `guides-source-${guidesSite(site)}-v${version}-${hashSnapshot(readSnapshot(snapshotPath))}`
}

function sourceFiles(sourceDir) {
  const sourceRoot = path.resolve(sourceDir)
  const sourceDirStat = fs.lstatSync(sourceRoot)
  if (!sourceDirStat.isDirectory() || sourceDirStat.isSymbolicLink()) throw new Error('Unsafe source cache directory')
  const canonicalSourceDir = fs.realpathSync(sourceRoot)
  return fs.readdirSync(sourceRoot).filter(file => file.endsWith('.json')).sort().map(file => {
    const full = path.join(sourceRoot, file), stat = fs.lstatSync(full)
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`Unsafe source cache file: ${file}`)
    const relative = path.relative(canonicalSourceDir, fs.realpathSync(full))
    if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error(`Unsafe source cache file: ${file}`)
    const bytes = fs.readFileSync(full)
    return { path: file, size: bytes.length, sha256: sha(bytes) }
  })
}

function mediaManifestFile(mediaManifestPath, sourceDir, snapshot) {
  if (!mediaManifestPath) throw new Error('Guides source cache requires a media manifest')
  const stat = fs.lstatSync(mediaManifestPath)
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Unsafe guides media manifest file')
  const bytes = fs.readFileSync(mediaManifestPath)
  const manifest = JSON.parse(bytes)
  if (manifest.schemaVersion !== 1) throw new Error('Guides media manifest identity is invalid')
  validateEntries(manifest.entries)
  assertMediaCoverage(manifest.entries, collectMediaReferences(sourceDir, sourceFilesForSnapshot(sourceDir, snapshot)))
  return { size: bytes.length, sha256: sha(bytes) }
}

function createSourceCacheManifest({ workspace = process.cwd(), site = 'en', sourceDir, snapshotPath, manifestPath, mediaManifestPath, rootToken }) {
  const snapshot = readSnapshot(snapshotPath)
  const authority = path.join(workspace, 'generated/en/manifests/shared-pages/guides/_publication.json')
  if (site === 'en' && fs.existsSync(authority) && JSON.parse(fs.readFileSync(authority)).cache_eligible !== true) throw new Error('Partial shared publication cannot create a source cache')
  const cloudAuthority = path.join(workspace, 'generated/en/manifests/cloud-pages/guides/_publication.json')
  if (site === 'en' && fs.existsSync(cloudAuthority) && JSON.parse(fs.readFileSync(cloudAuthority)).cache_eligible !== true) throw new Error('Partial cloud publication cannot create a source cache')
  const localizedAuthority = path.join(workspace, 'generated/zh-CN/manifests/localized-pages/guides/_publication.json')
  if (site === 'zh-CN' && fs.existsSync(localizedAuthority) && JSON.parse(fs.readFileSync(localizedAuthority)).cache_eligible !== true) throw new Error('Partial localized publication cannot create a source cache')
  const shared = snapshot.records.some(record => record.source_kind === 'shared-page')
  const cloud = snapshot.records.some(record => record.source_kind === 'cloud-page')
  const localized = snapshot.records.some(record => record.source_kind === 'localized-page')
  let evidence = null
  let cloudReceipts = null
  let localizedReceipts = null
  if (shared) {
    const publication = require('../../packages/docs-tooling/src/lark/sharedPagePublication')
    const sharedBundle = require('../../packages/docs-tooling/src/lark/sharedPageBundle')
    const bundlePath = path.join(workspace, sharedBundle.ROOT)
    if (site === 'en' && !fs.existsSync(authority) && fs.existsSync(bundlePath)) {
      const handoff = sharedBundle.loadBundle(bundlePath)
      if (!handoff.continuation) throw new Error('Shared draft bundle cannot create a source cache')
      // The requested source worker has no final manifests yet. Authenticate retained final
      // authority in the continuation, including its binding to this changed candidate.
      evidence = publication.authenticateContinuation(workspace, handoff, snapshot)
      const retainedAuthority = JSON.parse(handoff.retained.get(`${publication.MANIFEST}/_publication.json`))
      if (retainedAuthority.cache_eligible !== true) throw new Error('Partial shared publication cannot create a source cache')
    } else evidence = publication.publishedEvidence(workspace, snapshot)
  }
  if (localized) {
    const localizedRouting = require('../../packages/docs-tooling/src/lark/localizedPageRouting')
    localizedReceipts = new Map()
    for (const record of snapshot.records) {
      if (record.source_kind !== 'localized-page') continue
      localizedRouting.validateLocalizedSnapshotRecord(record)
      const pageUrl = record.localized_page.page_url
      localizedReceipts.set(pageUrl, localizedRouting.readLocalizedReceipt(workspace, {
        locale: 'zh-CN',
        group: 'guides',
        page: record.localized_page.page,
        page_url: pageUrl,
      }))
    }
  }
  if (cloud) {
    const { loadTypeScript } = require('../lib/load-typescript')
    const cloudAdapter = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/adapters/handoff/routing.ts'))
    const { validateCloudSnapshotRecord } = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/core/handoff/source-state.ts'))
    cloudReceipts = new Map()
    for (const record of snapshot.records) {
      if (record.source_kind !== 'cloud-page') continue
      validateCloudSnapshotRecord(record)
      const pageUrl = record.cloud_page.page_url
      cloudReceipts.set(pageUrl, cloudAdapter.readCloudReceipt(workspace, record.cloud_page.page, record.cloud_page.publish))
    }
  }
  if (evidence?.fallbackIds.size) throw new Error('Partial shared publication cannot create a source cache')
  assertSourceCompleteness({
    manual: 'guides',
    buildEnv: 'uat',
    rootToken,
    sourceDir,
    snapshot,
    sharedReceiptsByRecordId: evidence?.receipts,
    localizedReceiptsByPageUrl: localizedReceipts || undefined,
    cloudReceiptsByPageUrl: cloudReceipts || undefined,
  })
  const manifest = {
    schemaVersion: 2,
    site: guidesSite(site),
    manual: 'guides',
    buildEnv: 'uat',
    snapshotHash: hashSnapshot(snapshot),
    createdAt: new Date().toISOString(),
    files: sourceFiles(sourceDir),
    mediaManifest: mediaManifestFile(mediaManifestPath, sourceDir, snapshot),
    ...(evidence ? {sharedReceipts: Object.fromEntries(evidence.receipts)} : {}),
    ...(cloudReceipts ? {cloudReceipts: Object.fromEntries(cloudReceipts)} : {}),
    ...(localizedReceipts ? {localizedReceipts: Object.fromEntries(localizedReceipts)} : {}),
  }
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true })
  const temporary = `${manifestPath}.${process.pid}.tmp`
  fs.writeFileSync(temporary, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' })
  fs.renameSync(temporary, manifestPath)
  return manifest
}

function validateSourceCache({ site = 'en', sourceDir, snapshotPath, manifestPath, rootToken, acceptedSchemaVersions = [2] }) {
  if (!Array.isArray(acceptedSchemaVersions) || acceptedSchemaVersions.length === 0 || acceptedSchemaVersions.some(version => ![1, 2].includes(version))) {
    throw new Error('Accepted source cache schemas must contain only versions 1 or 2')
  }
  const snapshot = readSnapshot(snapshotPath), manifest = readRegularJson(manifestPath, 'Guides source cache manifest')
  if (!acceptedSchemaVersions.includes(manifest.schemaVersion) || manifest.manual !== 'guides' || manifest.buildEnv !== 'uat') throw new Error('Source cache manifest identity is invalid')
  const expectedSite = guidesSite(site)
  if ((manifest.site === undefined && expectedSite !== 'en') || (manifest.site !== undefined && manifest.site !== expectedSite)) throw new Error('Source cache site identity mismatch')
  if (manifest.snapshotHash !== hashSnapshot(snapshot)) throw new Error('Source cache snapshot identity mismatch')
  const actual = sourceFiles(sourceDir)
  if (JSON.stringify(actual) !== JSON.stringify(manifest.files)) throw new Error('Source cache is invalid: file manifest mismatch')
  return assertSourceCompleteness({ manual: 'guides', buildEnv: 'uat', rootToken, sourceDir, snapshot,
    sharedReceiptsByRecordId: new Map(Object.entries(manifest.sharedReceipts || {})),
    cloudReceiptsByPageUrl: new Map(Object.entries(manifest.cloudReceipts || {})),
    localizedReceiptsByPageUrl: new Map(Object.entries(manifest.localizedReceipts || {})) })
}

function validateMediaCache({ site = 'en', sourceDir, snapshotPath, manifestPath, mediaManifestPath }) {
  const snapshot = readSnapshot(snapshotPath), manifest = readRegularJson(manifestPath, 'Guides source cache manifest')
  if (manifest.schemaVersion !== 2 || manifest.manual !== 'guides' || manifest.buildEnv !== 'uat' || !manifest.mediaManifest) {
    throw new Error('Source cache does not contain v2 media identity')
  }
  const expectedSite = guidesSite(site)
  if ((manifest.site === undefined && expectedSite !== 'en') || (manifest.site !== undefined && manifest.site !== expectedSite)) throw new Error('Source cache site identity mismatch')
  if (manifest.snapshotHash !== hashSnapshot(snapshot)) throw new Error('Source cache snapshot identity mismatch')
  const actualMedia = mediaManifestFile(mediaManifestPath, sourceDir, snapshot)
  if (JSON.stringify(actualMedia) !== JSON.stringify(manifest.mediaManifest)) throw new Error('Source cache is invalid: media manifest mismatch')
  return actualMedia
}

function args(argv) {
  const operation = argv.shift(), result = { operation }
  while (argv.length) {
    const key = argv.shift(), value = argv.shift()
    if (!key?.startsWith('--') || value === undefined || Object.hasOwn(result, key.slice(2))) throw new Error('Invalid arguments')
    result[key.slice(2)] = value
  }
  return result
}

if (require.main === module) {
  try {
    const input = args(process.argv.slice(2))
    if (input.operation === 'key') process.stdout.write(sourceCacheKey(input.snapshot, { site: input.site || 'en', version: Number(input.version || 2) }))
    else if (input.operation === 'create') createSourceCacheManifest({ site: input.site || 'en', sourceDir: input['source-dir'], snapshotPath: input.snapshot, manifestPath: input.output, mediaManifestPath: input['media-manifest'], rootToken: input['root-token'] })
    else if (input.operation === 'validate-source') validateSourceCache({
      sourceDir: input['source-dir'],
      site: input.site || 'en',
      snapshotPath: input.snapshot,
      manifestPath: input.manifest,
      rootToken: input['root-token'],
      acceptedSchemaVersions: String(input.schemas || '2').split(',').map(Number),
    })
    else if (input.operation === 'validate-media') validateMediaCache({ site: input.site || 'en', sourceDir: input['source-dir'], snapshotPath: input.snapshot, manifestPath: input.manifest, mediaManifestPath: input['media-manifest'] })
    else if (input.operation === 'validate') {
      validateSourceCache({ site: input.site || 'en', sourceDir: input['source-dir'], snapshotPath: input.snapshot, manifestPath: input.manifest, rootToken: input['root-token'] })
      validateMediaCache({ site: input.site || 'en', sourceDir: input['source-dir'], snapshotPath: input.snapshot, manifestPath: input.manifest, mediaManifestPath: input['media-manifest'] })
    }
    else throw new Error('Unknown operation')
  } catch (error) { console.error(error.message); process.exitCode = 1 }
}

module.exports = { sourceCacheKey, createSourceCacheManifest, validateMediaCache, validateSourceCache }
