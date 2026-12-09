'use strict'

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const localized = require('./localizedPageRouting')

const ROOT = localized.LOCALIZED_GUIDES_BUNDLE_ROOT
const BUNDLE_FILE_LIMIT = 16 * 1024 * 1024
const BUNDLE_TOTAL_LIMIT = 128 * 1024 * 1024

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function assertAllowedLocalizedOutputPath(outputPath, label = 'output') {
  if (typeof outputPath !== 'string' || !localized.safeHandoffPath(outputPath) || !localized.isAllowedLocalizedGuidesOutputPath(outputPath)) {
    throw new Error(`Unsafe localized ${label} path: ${String(outputPath)}`)
  }
  return outputPath
}

function assertSafePageSlug(slug) {
  if (
    typeof slug !== 'string'
    || !slug
    || slug === '.'
    || slug === '..'
    || slug.includes('..')
    || /[\/\\\x00-\x1f\x7f]/.test(slug)
  ) {
    throw new Error(`Unsafe localized page_slug: ${String(slug)}`)
  }
  return slug
}

function readRegularBytes(root, relativePath) {
  if (!localized.safeHandoffPath(relativePath)) {
    throw new Error(`Unsafe localized read path: ${relativePath}`)
  }
  const resolvedRoot = path.resolve(root)
  if (fs.lstatSync(resolvedRoot).isSymbolicLink()) {
    throw new Error(`Localized root must not be a symlink: ${resolvedRoot}`)
  }
  const target = path.resolve(resolvedRoot, relativePath)
  if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Localized read escapes root: ${relativePath}`)
  }
  let current = resolvedRoot
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment)
    const stat = fs.lstatSync(current)
    if (stat.isSymbolicLink()) {
      throw new Error(`Localized path must not traverse symlinks: ${relativePath}`)
    }
  }
  const stat = fs.lstatSync(target)
  if (!stat.isFile()) {
    throw new Error(`Localized path must be a regular file: ${relativePath}`)
  }
  return fs.readFileSync(target)
}

function lstatOrNull(targetPath) {
  try {
    return fs.lstatSync(targetPath)
  } catch (error) {
    if (error && error.code === 'ENOENT') return null
    throw error
  }
}

function safeWriteUnderRoot(root, relativePath, bytes, label = 'localized output') {
  if (!localized.safeHandoffPath(relativePath)) {
    throw new Error(`Unsafe ${label} path: ${String(relativePath)}`)
  }
  const resolvedRoot = path.resolve(root)
  const rootStat = fs.lstatSync(resolvedRoot)
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new Error(`Localized write root must be a non-symlink directory: ${resolvedRoot}`)
  }
  const target = path.resolve(resolvedRoot, relativePath)
  if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Localized ${label} escapes root: ${relativePath}`)
  }
  const segments = relativePath.split('/')
  let current = resolvedRoot
  for (const segment of segments.slice(0, -1)) {
    current = path.join(current, segment)
    const stat = lstatOrNull(current)
    if (stat) {
      if (stat.isSymbolicLink() || !stat.isDirectory()) {
        throw new Error(`Localized ${label} ancestor must be a non-symlink directory: ${relativePath}`)
      }
    } else {
      fs.mkdirSync(current)
      const createdStat = fs.lstatSync(current)
      if (createdStat.isSymbolicLink() || !createdStat.isDirectory()) {
        throw new Error(`Localized ${label} ancestor must be a non-symlink directory: ${relativePath}`)
      }
    }
  }
  const targetStat = lstatOrNull(target)
  if (targetStat && (targetStat.isSymbolicLink() || !targetStat.isFile())) {
    throw new Error(`Localized ${label} destination must not be a symlink or directory: ${relativePath}`)
  }
  const tmpPath = `${target}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`
  fs.writeFileSync(tmpPath, bytes, { flag: 'wx' })
  try {
    fs.renameSync(tmpPath, target)
  } catch (error) {
    fs.rmSync(tmpPath, { force: true })
    throw error
  }
  return target
}

function loadBundle(bundleRoot, expected = {}) {
  const resolvedRoot = path.resolve(bundleRoot)
  if (fs.lstatSync(resolvedRoot).isSymbolicLink()) {
    throw new Error(`Localized bundle root must not be a symlink: ${resolvedRoot}`)
  }
  const bundleBytes = readRegularBytes(resolvedRoot, 'bundle.json')
  if (bundleBytes.length > BUNDLE_FILE_LIMIT) {
    throw new Error('Localized bundle.json exceeds size limit')
  }
  const bundle = JSON.parse(bundleBytes.toString('utf8'))
  if (bundle.schema_version !== 1 || bundle.locale !== 'zh-CN' || bundle.group !== 'guides') {
    throw new Error('Invalid localized bundle identity')
  }
  if (expected.masterSha && bundle.master_commit !== expected.masterSha) {
    throw new Error(`Localized bundle master SHA mismatch: expected ${expected.masterSha}, got ${bundle.master_commit}`)
  }
  if (expected.devBaselineSha && bundle.dev_commit !== expected.devBaselineSha) {
    throw new Error(`Localized bundle dev baseline SHA mismatch: expected ${expected.devBaselineSha}, got ${bundle.dev_commit}`)
  }
  localized.validateActiveLocalizedRegistry(bundle.effective_active)
  if (bundle.baseline_active !== null) {
    localized.validateActiveLocalizedRegistry(bundle.baseline_active)
  }

  const files = new Map()
  const receiptsByPageUrl = new Map()
  let totalBytes = bundleBytes.length

  const loadRef = (ref, label) => {
    if (!ref) return null
    const bytes = readRegularBytes(resolvedRoot, ref.file)
    if (bytes.length > BUNDLE_FILE_LIMIT || (totalBytes += bytes.length) > BUNDLE_TOTAL_LIMIT) {
      throw new Error(`Localized bundle ${label} exceeds size limit`)
    }
    if (sha256(bytes) !== ref.sha256) {
      throw new Error(`Localized bundle ${label} digest mismatch: ${ref.file}`)
    }
    files.set(ref.file, bytes)
    return bytes
  }

  const validateMultiOutputs = (parsedReceipt, multiOutputs, pageLabel, label) => {
    if (multiOutputs === undefined) return
    if (!Array.isArray(multiOutputs) || multiOutputs.length === 0) {
      throw new Error(`Localized bundle ${label}s for "${pageLabel}" must be a non-empty array`)
    }
    if (!Array.isArray(parsedReceipt.outputs) || parsedReceipt.outputs.length !== multiOutputs.length) {
      throw new Error(`Localized bundle receipt/outputs count mismatch for "${pageLabel}"`)
    }
    for (const ref of multiOutputs) {
      if (ref.manual !== 'guides' && ref.manual !== 'guides-byoc') {
        throw new Error(`Localized bundle ${label} has invalid manual "${String(ref.manual)}" for "${pageLabel}"`)
      }
      assertAllowedLocalizedOutputPath(ref.path, label)
      loadRef(ref, label)
      const receiptEntry = parsedReceipt.outputs.find(item => item.manual === ref.manual)
      if (!receiptEntry || receiptEntry.path !== ref.path || receiptEntry.sha256 !== ref.sha256) {
        throw new Error(`Localized bundle receipt/${label} mismatch for "${pageLabel}" (${ref.manual})`)
      }
    }
  }

  for (const outcome of bundle.outcomes || []) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      if (!outcome.output || !outcome.receipt) {
        throw new Error(`Localized bundle outcome "${outcome.page}" is missing output or receipt`)
      }
      assertAllowedLocalizedOutputPath(outcome.output.path, 'output')
      loadRef(outcome.output, 'output')
      const receiptBytes = loadRef(outcome.receipt, 'receipt')
      const parsedReceipt = localized.validateLocalizedReceipt(JSON.parse(receiptBytes.toString('utf8')), {
        locale: 'zh-CN',
        group: 'guides',
        page: outcome.page,
        page_url: outcome.page_url,
      })
      if (parsedReceipt.output.path !== outcome.output.path || parsedReceipt.output.sha256 !== outcome.output.sha256) {
        throw new Error(`Localized bundle receipt/output mismatch for "${outcome.page}"`)
      }
      validateMultiOutputs(parsedReceipt, outcome.outputs, outcome.page, 'output')
      receiptsByPageUrl.set(outcome.page_url, parsedReceipt)
    } else if (outcome.status === 'fallback') {
      const hasOutputs = Array.isArray(outcome.baseline?.outputs) && outcome.baseline.outputs.length > 0
      if (outcome.baseline?.output) {
        assertAllowedLocalizedOutputPath(outcome.baseline.output.path, 'fallback output')
        loadRef(outcome.baseline.output, 'fallback output')
      }
      if (outcome.baseline?.receipt) {
        const receiptBytes = loadRef(outcome.baseline.receipt, 'fallback receipt')
        const parsedReceipt = localized.validateLocalizedReceipt(JSON.parse(receiptBytes.toString('utf8')), {
          locale: 'zh-CN',
          group: 'guides',
          page: outcome.baseline.active?.page ?? outcome.page,
          page_url: outcome.page_url,
        })
        if (
          outcome.baseline?.output
          && (parsedReceipt.output.path !== outcome.baseline.output.path || parsedReceipt.output.sha256 !== outcome.baseline.output.sha256)
        ) {
          throw new Error(`Localized bundle fallback receipt/output mismatch for "${outcome.page}"`)
        }
        if (hasOutputs) {
          validateMultiOutputs(parsedReceipt, outcome.baseline.outputs, outcome.page, 'fallback output')
        }
        receiptsByPageUrl.set(outcome.page_url, parsedReceipt)
      } else if (hasOutputs) {
        for (const ref of outcome.baseline.outputs) {
          assertAllowedLocalizedOutputPath(ref.path, 'fallback output')
          loadRef(ref, 'fallback output')
        }
      }
    } else {
      throw new Error(`Unknown localized bundle outcome status: ${String(outcome.status)}`)
    }
  }

  return { bundle, files, receiptsByPageUrl }
}

function outcomeForSource(handoff, source) {
  if (!handoff || source?.source_kind !== 'localized-page') return null
  const pageUrl = source.localized_page?.page_url || null
  const page = source.localized_page?.page || null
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
  return pages.find(entry => entry.feishu_token === token || (Array.isArray(entry.feishu_aliases) && entry.feishu_aliases.includes(token))) || null
}

function authenticatedFallbackRecordIds(handoff, snapshot = null) {
  const ids = new Set()
  if (!handoff?.bundle?.outcomes) return ids
  const fallbackUrls = new Set()
  for (const outcome of handoff.bundle.outcomes) {
    if (outcome.status !== 'fallback' || !outcome.baseline?.output) continue
    if (outcome.record_id) ids.add(outcome.record_id)
    if (outcome.page_url) fallbackUrls.add(outcome.page_url)
  }
  if (fallbackUrls.size > 0 && snapshot) {
    const derivedById = localized.deriveLocalizedPageUrls(snapshot.records || [], {
      navigationRecords: snapshot.navigation_records || null,
    })
    for (const row of snapshot.records || []) {
      const rowUrl = row.localized_page?.page_url || row.page_url || (row.record_id && derivedById.get(row.record_id)) || localized.recordPageUrl(row)
      if (rowUrl && fallbackUrls.has(rowUrl) && row.record_id) ids.add(row.record_id)
    }
    for (const nav of snapshot.navigation_records || []) {
      const navUrl = nav.localized_page?.page_url || (nav.record_id && derivedById.get(nav.record_id)) || localized.recordPageUrl(nav)
      if (navUrl && fallbackUrls.has(navUrl) && nav.record_id) ids.add(nav.record_id)
    }
  }
  return ids
}

function completenessInputsForSnapshot(handoff, snapshot) {
  if (!handoff || !snapshot) {
    return {
      snapshot,
      localizedReceiptsByPageUrl: handoff?.receiptsByPageUrl,
      authenticatedFallbackIds: new Set(),
    }
  }
  const authenticatedFallbackIds = authenticatedFallbackRecordIds(handoff, snapshot)
  const droppedUrls = new Set(
    (handoff.bundle?.outcomes || [])
      .filter(outcome => outcome.status === 'fallback' && !outcome.baseline?.output)
      .map(outcome => outcome.page_url),
  )
  if (droppedUrls.size === 0 || !Array.isArray(snapshot.records)) {
    return {
      snapshot,
      localizedReceiptsByPageUrl: handoff.receiptsByPageUrl,
      authenticatedFallbackIds,
    }
  }
  const derivedById = localized.deriveLocalizedPageUrls(snapshot.records, {
    navigationRecords: snapshot.navigation_records || null,
  })
  const filteredRecords = snapshot.records.filter(row => {
    const rowUrl =
      row.localized_page?.page_url ||
      row.page_url ||
      (row.record_id && derivedById.get(row.record_id)) ||
      localized.recordPageUrl(row)
    return !rowUrl || !droppedUrls.has(rowUrl)
  })
  return {
    snapshot: { ...snapshot, records: filteredRecords },
    localizedReceiptsByPageUrl: handoff.receiptsByPageUrl,
    authenticatedFallbackIds,
  }
}

function manualRootFromRequestPath(writer, manual, requestPath) {
  const workspaceRoot = path.resolve(writer.localizedWorkspace || process.cwd())
  const resolvedRequest = path.resolve(requestPath)
  const normalizedRequest = resolvedRequest.replace(/\\/g, '/')
  const stageSegment = `/tmp/docs-tooling/zh-CN/${manual}/`
  const stageIdx = normalizedRequest.indexOf(stageSegment)
  if (stageIdx >= 0) {
    return path.resolve(normalizedRequest.slice(0, stageIdx + `/tmp/docs-tooling/zh-CN/${manual}`.length))
  }
  const contentMarker = manual === 'guides-byoc' ? '/content/zh-CN/byoc' : '/content/zh-CN/guides'
  const markerIdx = normalizedRequest.indexOf(contentMarker)
  if (markerIdx >= 0) {
    return path.resolve(normalizedRequest.slice(0, markerIdx))
  }
  if (resolvedRequest.startsWith(`${workspaceRoot}${path.sep}`) || resolvedRequest === workspaceRoot) {
    return workspaceRoot
  }
  return resolvedRequest
}

function adaptFrontMatterSuffixForByoc(mdx) {
  const match = /^(---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/.exec(mdx)
  if (!match) return mdx
  const updatedFrontMatter = match[2].replace(
    /^((?:title|description):\s*"(?:\\.|[^"\\\r\n])*?) \| Cloud"$/gm,
    '$1 | BYOC"',
  )
  return `${match[1]}${updatedFrontMatter}${match[3]}${mdx.slice(match[0].length)}`
}

function emitPrebuilt(writer, request) {
  const handoff = writer.localizedBundle
  if (!handoff) return false
  const source = writer.__fetch_base_source_meta(request.page_title, request.page_slug, request.page_token)
  if (source?.source_kind !== 'localized-page') return false
  const outcome = outcomeForSource(handoff, source)
  if (!outcome) {
    throw new Error(`Localized bundle is missing outcome for "${source.localized_page?.page_url || source.localized_page?.page || request.page_slug}"`)
  }
  if (outcome.status === 'fallback') {
    // Fallback outputs are placed exclusively by restoreTableFallbacks so there is a single placement authority.
    return true
  }
  if (outcome.status !== 'success' && outcome.status !== 'reused') {
    throw new Error(`Unknown localized bundle outcome status: ${String(outcome.status)}`)
  }
  const isByoc = String(writer.targets || '').toLowerCase() === 'zilliz.paas'
  const desiredManual = isByoc ? 'guides-byoc' : 'guides'
  const hasMultiOutputs = Array.isArray(outcome.outputs) && outcome.outputs.length > 0
  let outputRef = outcome.output
  if (hasMultiOutputs) {
    const matchedOutput = outcome.outputs.find(entry => entry.manual === desiredManual)
    if (!matchedOutput) {
      // Localized page with explicit publish does not publish to this manual; skip without writing.
      return true
    }
    outputRef = matchedOutput
  }
  assertAllowedLocalizedOutputPath(outputRef?.path, 'prebuilt output')
  const safeSlug = assertSafePageSlug(request.page_slug)
  const bytes = handoff.files.get(outputRef.file)
  if (!bytes) {
    throw new Error(`Localized bundle is missing staged file "${outputRef.file}"`)
  }
  const ext = path.posix.extname(outputRef.path) || '.md'
  if (ext !== '.md' && ext !== '.mdx') {
    throw new Error(`Unsupported localized output extension: ${ext}`)
  }
  const payload = hasMultiOutputs || !isByoc
    ? bytes
    : Buffer.from(adaptFrontMatterSuffixForByoc(bytes.toString('utf8')), 'utf8')
  if (hasMultiOutputs) {
    const tableSlug = String(writer.localizedTableSlug || process.env.ZDOC_GUIDES_TABLE_SLUG || '').trim()
    const contentPrefix = desiredManual === 'guides-byoc' ? 'content/zh-CN/byoc/' : 'content/zh-CN/guides/'
    const baseRoot = manualRootFromRequestPath(writer, desiredManual, request.path)
    if (tableSlug) {
      const tableOwnedPrefix = `${contentPrefix}tutorials/${tableSlug}/`
      if (!outputRef.path.startsWith(tableOwnedPrefix)) {
        // Cross-path publish outputs belong outside this table's directory; skip in table
        // render so normalizeChineseTableOutput never double-nests them under <table_slug>/.
        // stageLocalizedOutputs stages all publish outputs before code-locale normalization and publish.
        return true
      }
      const relInsideTable = outputRef.path.slice(tableOwnedPrefix.length)
      const normalizedRequest = path.resolve(request.path).replace(/\\/g, '/')
      const tableDirSuffix = `/${contentPrefix}tutorials/${tableSlug}`
      const requestUsesTableDir =
        normalizedRequest.endsWith(tableDirSuffix) ||
        normalizedRequest.includes(`${tableDirSuffix}/`)
      const targetRel = requestUsesTableDir
        ? outputRef.path
        : `${contentPrefix}tutorials/${relInsideTable}`
      safeWriteUnderRoot(baseRoot, targetRel, payload, 'prebuilt output')
      return true
    }
    const normalizedBase = baseRoot.replace(/\\/g, '/')
    const useRelativeInsideManual = !normalizedBase.includes('/tmp/docs-tooling/zh-CN/')
      && !fs.existsSync(path.join(baseRoot, 'content'))
      && !path.resolve(request.path).replace(/\\/g, '/').includes(contentPrefix.slice(0, -1))
    const relativeDest = useRelativeInsideManual
      ? outputRef.path.slice(contentPrefix.length)
      : outputRef.path
    safeWriteUnderRoot(baseRoot, relativeDest, payload, 'prebuilt output')
    return true
  }
  const workspaceRoot = path.resolve(writer.localizedWorkspace || process.cwd())
  const resolvedRequestPath = path.resolve(request.path)
  if (!resolvedRequestPath.startsWith(`${workspaceRoot}${path.sep}`)) {
    throw new Error(`Localized prebuilt output directory escapes workspace: ${resolvedRequestPath}`)
  }
  const destination = path.resolve(resolvedRequestPath, `${safeSlug}${ext}`)
  if (!destination.startsWith(`${resolvedRequestPath}${path.sep}`) || !destination.startsWith(`${workspaceRoot}${path.sep}`)) {
    throw new Error(`Localized prebuilt output escapes target directory: ${destination}`)
  }
  const relativeDestination = path.relative(workspaceRoot, destination).split(path.sep).join('/')
  safeWriteUnderRoot(workspaceRoot, relativeDestination, payload, 'prebuilt output')
  return true
}

function restoreTableFallbacks(handoff, workspace, ownedPath) {
  if (!handoff) return []
  if (typeof ownedPath !== 'string' || !localized.safeHandoffPath(ownedPath)) {
    throw new Error(`Unsafe localized fallback owned path: ${String(ownedPath)}`)
  }
  const workspaceRoot = path.resolve(workspace)
  const ownedRoot = path.resolve(workspaceRoot, ownedPath)
  if (!ownedRoot.startsWith(`${workspaceRoot}${path.sep}`)) {
    throw new Error(`Localized fallback owned path escapes workspace: ${ownedPath}`)
  }
  const emitted = []
  const isByoc = ownedPath.startsWith('tmp/docs-tooling/zh-CN/guides-byoc/')
  const desiredManual = isByoc ? 'guides-byoc' : 'guides'
  const manualPrefix = isByoc
    ? 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/'
    : 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/'
  for (const outcome of handoff.bundle?.outcomes || []) {
    if (outcome.status !== 'fallback') continue
    const baselineOutputs = outcome.baseline?.outputs
    if (Array.isArray(baselineOutputs) && baselineOutputs.length > 0) {
      const matchedOutput = baselineOutputs.find(entry => entry.manual === desiredManual)
      if (!matchedOutput) continue
      assertAllowedLocalizedOutputPath(matchedOutput.path, 'fallback output')
      const expectedRoot = isByoc ? 'content/zh-CN/byoc/' : 'content/zh-CN/guides/'
      const relInsideManual = matchedOutput.path.slice(expectedRoot.length)
      const relative = `${manualPrefix}${relInsideManual}`
      if (!relative.startsWith(`${ownedPath}/`)) continue
      const destination = path.resolve(workspaceRoot, relative)
      if (!destination.startsWith(`${ownedRoot}${path.sep}`)) {
        throw new Error(`Localized fallback output escapes owned directory: ${relative}`)
      }
      const bytes = handoff.files.get(matchedOutput.file)
      if (!bytes) continue
      safeWriteUnderRoot(workspaceRoot, relative, bytes, 'fallback output')
      emitted.push(relative)
      continue
    }
    if (!outcome.baseline?.output) continue
    const output = outcome.baseline.output
    assertAllowedLocalizedOutputPath(output.path, 'fallback output')
    const relInsideGuides = output.path.slice('content/zh-CN/guides/'.length)
    const relative = `${manualPrefix}${relInsideGuides}`
    if (!relative.startsWith(`${ownedPath}/`)) continue
    const destination = path.resolve(workspaceRoot, relative)
    if (!destination.startsWith(`${ownedRoot}${path.sep}`)) {
      throw new Error(`Localized fallback output escapes owned directory: ${relative}`)
    }
    const bytes = handoff.files.get(output.file)
    if (!bytes) continue
    const payload = isByoc ? Buffer.from(adaptFrontMatterSuffixForByoc(bytes.toString('utf8')), 'utf8') : bytes
    safeWriteUnderRoot(workspaceRoot, relative, payload, 'fallback output')
    emitted.push(relative)
  }
  return emitted
}

module.exports = {
  ROOT,
  BUNDLE_FILE_LIMIT,
  BUNDLE_TOTAL_LIMIT,
  assertAllowedLocalizedOutputPath,
  assertSafePageSlug,
  safeWriteUnderRoot,
  loadBundle,
  outcomeForSource,
  activeAliasMatch,
  authenticatedFallbackRecordIds,
  completenessInputsForSnapshot,
  adaptFrontMatterSuffixForByoc,
  emitPrebuilt,
  restoreTableFallbacks,
}
