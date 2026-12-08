'use strict'

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const yaml = require('js-yaml')
const { loadTypeScript } = require('../../../../scripts/lib/load-typescript')

const cloudSourceState = loadTypeScript(path.resolve(__dirname, '../cloud-docs/core/handoff/source-state.ts'))
const cloudRoutingCore = loadTypeScript(path.resolve(__dirname, '../cloud-docs/core/handoff/routing.ts'))
const cloudReceipt = loadTypeScript(path.resolve(__dirname, '../cloud-docs/core/handoff/receipt.ts'))
const cloudRoutingAdapter = loadTypeScript(path.resolve(__dirname, '../cloud-docs/adapters/handoff/routing.ts'))

const ROOT = cloudReceipt.CLOUD_GUIDES_BUNDLE_ROOT
const BUNDLE_FILE_LIMIT = 16 * 1024 * 1024
const BUNDLE_TOTAL_LIMIT = 128 * 1024 * 1024

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function safeHandoffPath(value) {
  if (typeof value !== 'string' || !value || value.startsWith('/') || value.includes('\\') || value.includes('%') || value.includes('//')) {
    return false
  }
  const parts = value.split('/')
  return !parts.some(part => !part || part === '.' || part === '..')
}

function assertAllowedCloudOutputPath(outputPath, label = 'output') {
  if (!safeHandoffPath(outputPath) || !cloudReceipt.isAllowedCloudGuidesOutputPath(outputPath)) {
    throw new Error(`Unsafe cloud ${label} path: ${String(outputPath)}`)
  }
  return outputPath
}

function lstatOrNull(targetPath) {
  try {
    return fs.lstatSync(targetPath)
  } catch (error) {
    if (error && error.code === 'ENOENT') return null
    throw error
  }
}

function readRegularBytes(root, relativePath) {
  if (!safeHandoffPath(relativePath)) {
    throw new Error(`Unsafe cloud read path: ${relativePath}`)
  }
  const resolvedRoot = path.resolve(root)
  if (fs.lstatSync(resolvedRoot).isSymbolicLink()) {
    throw new Error(`Cloud bundle root must not be a symlink: ${resolvedRoot}`)
  }
  const target = path.resolve(resolvedRoot, relativePath)
  if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Cloud read escapes root: ${relativePath}`)
  }
  let current = resolvedRoot
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment)
    const stat = fs.lstatSync(current)
    if (stat.isSymbolicLink()) {
      throw new Error(`Cloud path must not traverse symlinks: ${relativePath}`)
    }
  }
  const stat = fs.lstatSync(target)
  if (!stat.isFile()) {
    throw new Error(`Cloud path must be a regular file: ${relativePath}`)
  }
  return fs.readFileSync(target)
}

function safeWriteUnderRoot(root, relativePath, bytes, label = 'cloud output') {
  if (!safeHandoffPath(relativePath)) {
    throw new Error(`Unsafe ${label} path: ${String(relativePath)}`)
  }
  const resolvedRoot = path.resolve(root)
  const rootStat = fs.lstatSync(resolvedRoot)
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new Error(`Cloud write root must be a non-symlink directory: ${resolvedRoot}`)
  }
  const target = path.resolve(resolvedRoot, relativePath)
  if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Cloud ${label} escapes root: ${relativePath}`)
  }
  const segments = relativePath.split('/')
  let current = resolvedRoot
  for (const segment of segments.slice(0, -1)) {
    current = path.join(current, segment)
    const stat = lstatOrNull(current)
    if (stat) {
      if (stat.isSymbolicLink() || !stat.isDirectory()) {
        throw new Error(`Cloud ${label} ancestor must be a non-symlink directory: ${relativePath}`)
      }
    } else {
      fs.mkdirSync(current)
      const createdStat = fs.lstatSync(current)
      if (createdStat.isSymbolicLink() || !createdStat.isDirectory()) {
        throw new Error(`Cloud ${label} ancestor must be a non-symlink directory: ${relativePath}`)
      }
    }
  }
  const existing = lstatOrNull(target)
  if (existing && (existing.isSymbolicLink() || !existing.isFile())) {
    throw new Error(`Cloud ${label} destination must not be a symlink or directory: ${relativePath}`)
  }
  fs.writeFileSync(target, bytes)
}

function loadBundle(bundleRoot, expected = {}) {
  const bundleBytes = readRegularBytes(bundleRoot, 'bundle.json')
  const bundle = JSON.parse(bundleBytes.toString('utf8'))
  if (!bundle || typeof bundle !== 'object' || Array.isArray(bundle)) {
    throw new Error('Cloud bundle.json must be an object')
  }
  if (bundle.schema_version !== 1 || bundle.locale !== 'en' || bundle.group !== 'guides') {
    throw new Error('Invalid cloud bundle identity')
  }
  if (expected.masterSha && bundle.master_sha !== expected.masterSha) {
    throw new Error(`Cloud bundle master SHA mismatch: expected ${expected.masterSha}, got ${bundle.master_sha}`)
  }
  if (expected.devBaselineSha && bundle.dev_baseline_commit !== expected.devBaselineSha) {
    throw new Error(
      `Cloud bundle dev baseline SHA mismatch: expected ${expected.devBaselineSha}, got ${bundle.dev_baseline_commit}`,
    )
  }
  if (bundle.baseline_active) {
    cloudSourceState.validateActiveCloudRegistry(bundle.baseline_active)
  }
  if (bundle.effective_active) {
    cloudSourceState.validateActiveCloudRegistry(bundle.effective_active)
  }

  let totalBytes = bundleBytes.length
  const files = new Map()
  const receiptsByPageUrl = new Map()
  const receiptsByPageId = new Map()

  const loadRef = (ref, label) => {
    if (!ref || typeof ref !== 'object') {
      throw new Error(`Cloud bundle ${label} reference is missing`)
    }
    if (files.has(ref.file)) return files.get(ref.file)
    const bytes = readRegularBytes(bundleRoot, ref.file)
    if (bytes.length > BUNDLE_FILE_LIMIT) {
      throw new Error(`Cloud bundle ${label} exceeds file size limit: ${ref.file}`)
    }
    totalBytes += bytes.length
    if (totalBytes > BUNDLE_TOTAL_LIMIT) {
      throw new Error(`Cloud bundle ${label} exceeds total size limit`)
    }
    if (sha256(bytes) !== ref.sha256) {
      throw new Error(`Cloud bundle ${label} digest mismatch: ${ref.file}`)
    }
    files.set(ref.file, bytes)
    return bytes
  }

  for (const outcome of bundle.outcomes || []) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      if (!Array.isArray(outcome.outputs) || outcome.outputs.length === 0 || !outcome.receipt) {
        throw new Error(`Cloud bundle outcome "${outcome.page}" is missing outputs or receipt`)
      }
      for (const out of outcome.outputs) {
        assertAllowedCloudOutputPath(out.path, 'output')
        loadRef(out, 'output')
      }
      const receiptBytes = loadRef(outcome.receipt, 'receipt')
      const parsedReceipt = cloudReceipt.validateCloudHandoffReceipt(
        JSON.parse(receiptBytes.toString('utf8')),
        outcome.page,
        outcome.publish,
      )
      for (const out of outcome.outputs) {
        const receiptOut = parsedReceipt.outputs.find(r => r.manual === out.manual && r.path === out.path)
        if (!receiptOut || receiptOut.sha256 !== out.sha256) {
          throw new Error(`Cloud bundle receipt/output mismatch for "${outcome.page}" (${out.path})`)
        }
      }
      receiptsByPageUrl.set(outcome.page_url, parsedReceipt)
      receiptsByPageId.set(outcome.page, parsedReceipt)
    } else if (outcome.status === 'fallback') {
      const baselineOutputs = outcome.baseline?.outputs || []
      for (const out of baselineOutputs) {
        assertAllowedCloudOutputPath(out.path, 'fallback output')
        loadRef(out, 'fallback output')
      }
      if (outcome.baseline?.receipt) {
        const receiptBytes = loadRef(outcome.baseline.receipt, 'fallback receipt')
        const parsedReceipt = cloudReceipt.validateCloudHandoffReceipt(
          JSON.parse(receiptBytes.toString('utf8')),
          outcome.baseline.active?.page ?? outcome.page,
        )
        for (const out of baselineOutputs) {
          const receiptOut = parsedReceipt.outputs.find(r => r.manual === out.manual && r.path === out.path)
          if (!receiptOut || receiptOut.sha256 !== out.sha256) {
            throw new Error(`Cloud bundle fallback receipt/output mismatch for "${outcome.page}" (${out.path})`)
          }
        }
        receiptsByPageUrl.set(outcome.page_url, parsedReceipt)
        receiptsByPageId.set(parsedReceipt.page_id, parsedReceipt)
      }
    } else {
      throw new Error(`Unknown cloud bundle outcome status: ${String(outcome.status)}`)
    }
  }

  return { bundle, files, receiptsByPageUrl, receiptsByPageId }
}

function outcomeForSource(handoff, source) {
  if (!handoff || source?.source_kind !== 'cloud-page') return null
  const pageUrl = source.cloud_page?.page_url || source.page_url || null
  const page = source.cloud_page?.page || null
  const outcomes = handoff.bundle?.outcomes || []
  if (pageUrl) {
    const byUrl = outcomes.find(outcome => outcome.page_url === pageUrl)
    if (byUrl) return byUrl
  }
  if (page) {
    const byPage = outcomes.find(outcome => outcome.page === page)
    if (byPage) return byPage
  }
  return null
}

function activeAliasMatch(handoff, token) {
  if (!handoff || !token) return null
  const pages = handoff.bundle?.effective_active?.pages || []
  return pages.find(
    entry => entry.feishu_doc_token === token || (Array.isArray(entry.feishu_aliases) && entry.feishu_aliases.includes(token)),
  ) || null
}

function authenticatedFallbackRecordIds(handoff, snapshot = null) {
  const ids = new Set()
  if (!handoff?.bundle?.outcomes) return ids
  const fallbackUrls = new Set()
  for (const outcome of handoff.bundle.outcomes) {
    if (outcome.status !== 'fallback' || !(outcome.baseline?.outputs?.length > 0)) continue
    if (outcome.record_id) ids.add(outcome.record_id)
    if (outcome.page_url) fallbackUrls.add(outcome.page_url)
  }
  if (fallbackUrls.size > 0 && snapshot) {
    const sharedRouting = require('./sharedPageRouting')
    const derivedById = sharedRouting.deriveEnPageUrls((snapshot.records?.length ? snapshot.records : snapshot.navigation_records) || [])
    for (const row of snapshot.records || []) {
      const rowUrl = row.cloud_page?.page_url || row.page_url || (row.record_id && derivedById.get(row.record_id))
      if (rowUrl && fallbackUrls.has(rowUrl) && row.record_id) ids.add(row.record_id)
    }
    for (const nav of snapshot.navigation_records || []) {
      const navUrl = nav.cloud_page?.page_url || (nav.record_id && derivedById.get(nav.record_id))
      if (navUrl && fallbackUrls.has(navUrl) && nav.record_id) ids.add(nav.record_id)
    }
  }
  return ids
}

function completenessInputsForSnapshot(handoff, snapshot) {
  if (!handoff || !snapshot) {
    return {
      snapshot,
      cloudReceiptsByPageUrl: handoff?.receiptsByPageUrl,
      authenticatedFallbackIds: new Set(),
    }
  }
  const authenticatedFallbackIds = authenticatedFallbackRecordIds(handoff, snapshot)
  const droppedUrls = new Set(
    (handoff.bundle?.outcomes || [])
      .filter(outcome => outcome.status === 'fallback' && !(outcome.baseline?.outputs?.length > 0))
      .map(outcome => outcome.page_url),
  )
  if (droppedUrls.size === 0 || !Array.isArray(snapshot.records)) {
    return {
      snapshot,
      cloudReceiptsByPageUrl: handoff.receiptsByPageUrl,
      authenticatedFallbackIds,
    }
  }
  const sharedRouting = require('./sharedPageRouting')
  const derivedById = sharedRouting.deriveEnPageUrls((snapshot.records?.length ? snapshot.records : snapshot.navigation_records) || [])
  const filteredRecords = snapshot.records.filter(row => {
    if (row.source_kind !== 'cloud-page') return true
    const rowUrl = row.cloud_page?.page_url || row.page_url || (row.record_id && derivedById.get(row.record_id))
    return !rowUrl || !droppedUrls.has(rowUrl)
  })
  return {
    snapshot: { ...snapshot, records: filteredRecords },
    cloudReceiptsByPageUrl: handoff.receiptsByPageUrl,
    authenticatedFallbackIds,
  }
}

function manualRootFromRequestPath(writer, manual, requestPath) {
  const workspaceRoot = path.resolve(writer.cloudWorkspace || process.cwd())
  const resolvedRequest = path.resolve(requestPath)
  const normalizedRequest = resolvedRequest.replace(/\\/g, '/')
  const stageSegment = `/tmp/docs-tooling/en/${manual}/`
  const stageIdx = normalizedRequest.indexOf(stageSegment)
  if (stageIdx >= 0) {
    return path.resolve(normalizedRequest.slice(0, stageIdx + `/tmp/docs-tooling/en/${manual}`.length))
  }
  const contentMarker = manual === 'guides-byoc' ? '/content/en/byoc' : '/content/en/guides'
  const markerIdx = normalizedRequest.indexOf(contentMarker)
  if (markerIdx >= 0) {
    return path.resolve(normalizedRequest.slice(0, markerIdx))
  }
  if (resolvedRequest.startsWith(`${workspaceRoot}${path.sep}`) || resolvedRequest === workspaceRoot) {
    return workspaceRoot
  }
  return resolvedRequest
}

function emitPrebuilt(writer, request) {
  const handoff = writer.cloudBundle
  if (!handoff) return false
  const source = writer.__fetch_base_source_meta(request.page_title, request.page_slug, request.page_token)
  if (source?.source_kind !== 'cloud-page') return false
  const outcome = outcomeForSource(handoff, source)
  if (!outcome) {
    throw new Error(`Cloud bundle is missing outcome for "${source.cloud_page?.page_url || source.cloud_page?.page || request.page_slug}"`)
  }
  if (outcome.status === 'fallback') {
    return true
  }
  if (outcome.status !== 'success' && outcome.status !== 'reused') {
    throw new Error(`Unknown cloud bundle outcome status: ${String(outcome.status)}`)
  }
  const target = String(writer.targets || '').toLowerCase()
  const manual = target === 'zilliz.paas' ? 'guides-byoc' : 'guides'
  const outputRef = (outcome.outputs || []).find(out => out.manual === manual)
  if (!outputRef) {
    // Cloud page does not publish to this manual; skip without writing.
    return true
  }
  assertAllowedCloudOutputPath(outputRef.path, 'prebuilt output')
  const bytes = handoff.files.get(outputRef.file)
  if (!bytes) {
    throw new Error(`Cloud bundle is missing staged file "${outputRef.file}"`)
  }
  const original = bytes.toString('utf8')
  const frontLines = original.split('\n')
  const frontEnd = frontLines.indexOf('---', 1)
  if (frontLines[0] !== '---' || frontEnd < 0) {
    throw new Error(`Cloud prebuilt output requires complete front matter: ${outputRef.path}`)
  }
  const front = yaml.load(frontLines.slice(1, frontEnd).join('\n'))
  let payload = bytes
  if (request.sidebar_label !== undefined || request.sidebar_position !== undefined || request.page_channel !== undefined) {
    const finalized = cloudReceipt.finalizeCloudFetchFrontMatter(original, {
      pageId: outcome.page,
      customEditUrl: front?.custom_edit_url,
      navigation: {
        ...(request.sidebar_label !== undefined ? { sidebar_label: request.sidebar_label } : {}),
        ...(request.sidebar_position !== undefined ? { sidebar_position: request.sidebar_position } : {}),
      },
      releaseChannel: request.page_channel,
    })
    if (sha256(Buffer.from(finalized, 'utf8')) === outputRef.sha256) {
      payload = Buffer.from(finalized, 'utf8')
    }
  }

  const baseRoot = manualRootFromRequestPath(writer, manual, request.path)
  const contentPrefix = manual === 'guides-byoc' ? 'content/en/byoc/' : 'content/en/guides/'
  const normalizedBase = baseRoot.replace(/\\/g, '/')
  const useRelativeInsideManual = !normalizedBase.includes('/tmp/docs-tooling/en/')
    && !fs.existsSync(path.join(baseRoot, 'content'))
    && !path.resolve(request.path).replace(/\\/g, '/').includes(contentPrefix.slice(0, -1))
  const relativeDest = useRelativeInsideManual
    ? outputRef.path.slice(contentPrefix.length)
    : outputRef.path
  safeWriteUnderRoot(baseRoot, relativeDest, payload, 'prebuilt output')
  return true
}

function restoreTableFallbacks(handoff, workspace, ownedPath, { includeOutsideOwnedPath = false } = {}) {
  if (!handoff) return []
  if (typeof ownedPath !== 'string' || !safeHandoffPath(ownedPath)) {
    throw new Error(`Unsafe cloud fallback owned path: ${String(ownedPath)}`)
  }
  const workspaceRoot = path.resolve(workspace)
  const ownedRoot = path.resolve(workspaceRoot, ownedPath)
  if (!ownedRoot.startsWith(`${workspaceRoot}${path.sep}`)) {
    throw new Error(`Cloud fallback owned path escapes workspace: ${ownedPath}`)
  }
  const emitted = []
  const isByoc = ownedPath.startsWith('tmp/docs-tooling/en/guides-byoc/')
  const expectedManual = isByoc ? 'guides-byoc' : 'guides'
  for (const outcome of handoff.bundle?.outcomes || []) {
    if (outcome.status !== 'fallback' || !(outcome.baseline?.outputs?.length > 0)) continue
    for (const output of outcome.baseline.outputs) {
      if (output.manual !== expectedManual) continue
      assertAllowedCloudOutputPath(output.path, 'fallback output')
      const relative = `tmp/docs-tooling/en/${expectedManual}/${output.path}`
      if (!includeOutsideOwnedPath && !relative.startsWith(`${ownedPath}/`)) continue
      const bytes = handoff.files.get(output.file)
      if (!bytes) continue
      safeWriteUnderRoot(workspaceRoot, relative, bytes, 'fallback output')
      emitted.push(relative)
    }
  }
  return emitted
}

module.exports = {
  ROOT,
  BUNDLE_FILE_LIMIT,
  BUNDLE_TOTAL_LIMIT,
  safeHandoffPath,
  assertAllowedCloudOutputPath,
  safeWriteUnderRoot,
  loadBundle,
  outcomeForSource,
  activeAliasMatch,
  authenticatedFallbackRecordIds,
  completenessInputsForSnapshot,
  emitPrebuilt,
  restoreTableFallbacks,
  readCloudActiveState: cloudRoutingAdapter.readCloudActiveState,
  readAllClaimedCloudOutputPaths: cloudRoutingAdapter.readAllClaimedCloudOutputPaths,
}
