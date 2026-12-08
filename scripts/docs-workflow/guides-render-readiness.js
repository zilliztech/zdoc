#!/usr/bin/env node
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { loadTypeScript } = require('../lib/load-typescript')
const { resolveBootstrapSite } = loadTypeScript('../../packages/site-config/src/resolve.ts')
const { resolveManualPublication } = loadTypeScript('../../packages/docs-tooling/src/manuals/registry.ts')
const { larkDocsConfigForSite } = loadTypeScript('../../packages/docs-tooling/src/manuals/derive/larkConfigView.ts')
const { assertSourceCompleteness } = require('../../packages/docs-tooling/src/lark/sourceCompleteness')

function normalizeRepositoryPath(value) {
  return path.posix.normalize(String(value).replace(/^\.\//, ''))
}

function validateGuidesRenderReadiness(options) {
  const site = resolveBootstrapSite(options.site)
  const workspace = path.resolve(options.workspace)
  const manual = options.manual || larkDocsConfigForSite(site).guides
  const expectedSource = options.expectedSource || resolveManualPublication('guides', site).source
  const actualIdentity = {
    root: manual?.root,
    base: manual?.base,
    sourceDir: normalizeRepositoryPath(manual?.docSourceDir),
  }
  const expectedIdentity = {
    root: expectedSource?.root,
    base: expectedSource?.base,
    sourceDir: normalizeRepositoryPath(expectedSource?.sourceDir),
  }
  if (JSON.stringify(actualIdentity) !== JSON.stringify(expectedIdentity)) {
    throw new Error(`Guides renderer source identity mismatch for ${site}: expected ${JSON.stringify(expectedIdentity)}, received ${JSON.stringify(actualIdentity)}`)
  }
  let snapshot = options.snapshot || JSON.parse(fs.readFileSync(options.snapshotPath, 'utf8'))
  const sharedBundle = require('../../packages/docs-tooling/src/lark/sharedPageBundle')
  const cloudBundle = require('../../packages/docs-tooling/src/lark/cloudPageBundle')
  const localizedSources = require('./guides-localized-sources')
  const bundlePath = path.join(workspace, sharedBundle.ROOT)
  const cloudBundlePath = path.join(workspace, cloudBundle.ROOT)
  let sharedReceiptsByRecordId
  let cloudReceiptsByPageUrl
  let localizedReceiptsByPageUrl
  let authenticatedFallbackIds = new Set()
  if (site === 'en' && fs.existsSync(bundlePath)) {
    const handoff = sharedBundle.loadBundle(bundlePath)
    if (handoff.continuation) {
      // Requested sources retain final receipts, authenticated against the pinned Git baseline.
      sharedReceiptsByRecordId = require('../../packages/docs-tooling/src/lark/sharedPagePublication')
        .authenticateContinuation(workspace, handoff, snapshot).receipts
    } else {
      // Ordinary source jobs have validated drafts, not final publication receipts.
      snapshot = require('../../packages/docs-tooling/src/lark/sharedPageFetch').pendingSourceSnapshot(snapshot, handoff.routing)
    }
  }
  if (site === 'en' && fs.existsSync(cloudBundlePath)) {
    const cloudHandoff = cloudBundle.loadBundle(cloudBundlePath)
    const cloudCompleteness = cloudBundle.completenessInputsForSnapshot(cloudHandoff, snapshot)
    snapshot = cloudCompleteness.snapshot
    cloudReceiptsByPageUrl = cloudCompleteness.cloudReceiptsByPageUrl
    for (const id of cloudCompleteness.authenticatedFallbackIds) authenticatedFallbackIds.add(id)
  }
  const localizedBundlePath = path.join(workspace, localizedSources.LOCALIZED_BUNDLE_ROOT)
  if (site === 'zh-CN' && fs.existsSync(localizedBundlePath)) {
    const localizedHandoff = localizedSources.loadLocalizedBundle(localizedBundlePath)
    const completeness = require('../../packages/docs-tooling/src/lark/localizedPageBundle').completenessInputsForSnapshot(localizedHandoff, snapshot)
    snapshot = completeness.snapshot
    localizedReceiptsByPageUrl = completeness.localizedReceiptsByPageUrl
    for (const id of completeness.authenticatedFallbackIds) authenticatedFallbackIds.add(id)
  }
  return assertSourceCompleteness({
    manual: 'guides',
    buildEnv: 'uat',
    rootToken: expectedIdentity.root,
    sourceDir: path.join(workspace, expectedIdentity.sourceDir),
    snapshot,
    sharedReceiptsByRecordId,
    localizedReceiptsByPageUrl,
    cloudReceiptsByPageUrl,
    authenticatedFallbackIds,
  })
}

function parseArgs(argv) {
  const result = {}
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index], value = argv[index + 1]
    if (!flag?.startsWith('--') || value === undefined) throw new Error('Invalid Guides render readiness arguments')
    const key = flag.slice(2)
    if (!['workspace', 'site', 'snapshot'].includes(key) || Object.hasOwn(result, key)) throw new Error(`Invalid argument: ${flag}`)
    result[key] = value
  }
  for (const key of ['workspace', 'site', 'snapshot']) if (!result[key]) throw new Error(`Missing required argument: --${key}`)
  return result
}

if (require.main === module) {
  try {
    const args = parseArgs(process.argv.slice(2))
    const result = validateGuidesRenderReadiness({ workspace: args.workspace, site: args.site, snapshotPath: args.snapshot })
    process.stdout.write(`${JSON.stringify({ site: args.site, canonicalSources: result.validCanonicalSources })}\n`)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}

module.exports = { validateGuidesRenderReadiness }
