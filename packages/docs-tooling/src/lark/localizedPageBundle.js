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

  for (const outcome of bundle.outcomes || []) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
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
      receiptsByPageUrl.set(outcome.page_url, parsedReceipt)
    } else if (outcome.status === 'fallback') {
      if (outcome.baseline?.output) {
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
        receiptsByPageUrl.set(outcome.page_url, parsedReceipt)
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

function adaptFrontMatterSuffixForByoc(mdx) {
  const match = /^(---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/.exec(mdx)
  if (!match) return mdx
  const updatedFrontMatter = match[2].replace(
    /^((?:title|description):\s*"[^"\r\n]*?) \| Cloud"$/gm,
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
  let outputRef = null
  if (outcome.status === 'success' || outcome.status === 'reused') {
    outputRef = outcome.output
  } else if (outcome.status === 'fallback') {
    if (!outcome.baseline?.output) return true
    outputRef = outcome.baseline.output
  } else {
    throw new Error(`Unknown localized bundle outcome status: ${String(outcome.status)}`)
  }
  const bytes = handoff.files.get(outputRef.file)
  if (!bytes) {
    throw new Error(`Localized bundle is missing staged file "${outputRef.file}"`)
  }
  const ext = path.posix.extname(outputRef.path) || '.md'
  if (ext !== '.md' && ext !== '.mdx') {
    throw new Error(`Unsupported localized output extension: ${ext}`)
  }
  const isByoc = String(writer.targets || '').toLowerCase() === 'zilliz.paas'
  const payload = isByoc ? Buffer.from(adaptFrontMatterSuffixForByoc(bytes.toString('utf8')), 'utf8') : bytes
  const destination = path.resolve(request.path, `${request.page_slug}${ext}`)
  const workspaceRoot = path.resolve(writer.localizedWorkspace || process.cwd())
  if (!destination.startsWith(`${workspaceRoot}${path.sep}`)) {
    throw new Error(`Localized prebuilt output escapes workspace: ${destination}`)
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true })
  fs.writeFileSync(destination, payload)
  return true
}

function restoreTableFallbacks(handoff, workspace, ownedPath) {
  if (!handoff) return []
  const emitted = []
  const isByoc = ownedPath.startsWith('tmp/docs-tooling/zh-CN/guides-byoc/')
  const manualPrefix = isByoc
    ? 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/'
    : 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/'
  for (const outcome of handoff.bundle?.outcomes || []) {
    if (outcome.status !== 'fallback' || !outcome.baseline?.output) continue
    const output = outcome.baseline.output
    if (!output.path.startsWith('content/zh-CN/guides/')) continue
    const relInsideGuides = output.path.slice('content/zh-CN/guides/'.length)
    const relative = `${manualPrefix}${relInsideGuides}`
    if (!relative.startsWith(`${ownedPath}/`)) continue
    const destination = path.join(workspace, relative)
    const bytes = handoff.files.get(output.file)
    if (!bytes) continue
    const payload = isByoc ? Buffer.from(adaptFrontMatterSuffixForByoc(bytes.toString('utf8')), 'utf8') : bytes
    fs.mkdirSync(path.dirname(destination), { recursive: true })
    fs.writeFileSync(destination, payload)
    emitted.push(relative)
  }
  return emitted
}

module.exports = {
  ROOT,
  BUNDLE_FILE_LIMIT,
  BUNDLE_TOTAL_LIMIT,
  loadBundle,
  outcomeForSource,
  activeAliasMatch,
  adaptFrontMatterSuffixForByoc,
  emitPrebuilt,
  restoreTableFallbacks,
}
