'use strict'

const fs = require('node:fs')
const path = require('node:path')
const slugify = require('slugify')
const { loadTypeScript } = require('../../../../scripts/lib/load-typescript')
const { guidesRecordChannel, guidesRecordPublishTargets } = require('./guidesBaseRecordSemantics')
const { guidesTableSlug } = require('./guidesTableSlugs')

const sourceState = loadTypeScript(path.resolve(__dirname, '../localized-docs/core/handoff/source-state.ts'))
const routingCore = loadTypeScript(path.resolve(__dirname, '../localized-docs/core/handoff/routing.ts'))
const receiptCore = loadTypeScript(path.resolve(__dirname, '../localized-docs/core/handoff/receipt.ts'))
const promoteCore = loadTypeScript(path.resolve(__dirname, '../localized-docs/core/handoff/promote.ts'))
const routingAdapter = loadTypeScript(path.resolve(__dirname, '../localized-docs/adapters/handoff/routing.ts'))
const fetchBuildAdapter = loadTypeScript(path.resolve(__dirname, '../localized-docs/adapters/handoff/fetch-build.ts'))

const LOCALIZED_GUIDES_SNAPSHOT_PATH = 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json'
const SOURCE_CACHE_DIR = 'packages/docs-tooling/src/lark/meta/source-cache'

function plain(value) {
  if (value == null) return ''
  if (Array.isArray(value)) return plain(value[0])
  if (typeof value === 'object') return plain(value.text ?? value.name ?? value.value ?? value.link ?? value.url)
  return String(value).trim()
}

function recordLink(record) {
  const field = record?.fields?.Docs ?? record?.fields?.Doc
  const value = Array.isArray(field) ? field[0] : field
  if (value && typeof value === 'object') return value.link || value.url || ''
  if (typeof value === 'string') return value.match(/\[[^\]]*\]\(([^)]+)\)/)?.[1] || value
  return record?.doc_link || ''
}

function recordPlacement(record) {
  const value = record?.base_placement_type ?? record?.placement_type ?? record?.fields?.['Placement Type']
  return String(typeof value === 'object' ? value?.text || value?.name || '' : value || '').trim().toLowerCase()
}

function explicitRecordPageUrl(record) {
  return (
    record?.page_url ||
    record?.localized_page?.page_url ||
    plain(record?.fields?.['Page URL']) ||
    plain(record?.fields?.['page_url']) ||
    ''
  )
}

function recordParentIds(record) {
  if (Array.isArray(record?.parent_record_ids)) {
    return record.parent_record_ids.filter(Boolean)
  }
  const parent = record?.fields?.Parent
  const values = Array.isArray(parent) ? parent : parent == null ? [] : [parent]
  return values.flatMap(value => {
    if (typeof value === 'string') return [value]
    if (Array.isArray(value?.record_ids)) return value.record_ids
    return [value?.record_id || value?.id].filter(Boolean)
  })
}

function recordTableName(record) {
  return record?.table_name || record?.base_table_name || record?.table_id || record?.base_table_id || ''
}

function recordSlug(record) {
  return plain(record?.fields?.Slug) || record?.slug || ''
}

function recordTitle(record) {
  return (
    record?.title ||
    plain(record?.fields?.Docs) ||
    plain(record?.fields?.Doc) ||
    plain(record?.fields?.Labels) ||
    record?.labels ||
    record?.record_id ||
    ''
  )
}

/**
 * Extracts the canonical target `page_url` primary key for a localized Chinese
 * Guides record, completely independent of Feishu Base `record_id`.
 */
function recordPageUrl(record, routingContext = null) {
  if (record?.record_id && routingContext?.pageUrlByRecordId?.has(record.record_id)) {
    return routingContext.pageUrlByRecordId.get(record.record_id)
  }
  const raw = explicitRecordPageUrl(record) || recordSlug(record) || ''
  if (!raw) return ''
  return routingCore.tryNormalizeLocalizedPageUrl(raw) || String(raw).trim()
}

/**
 * Derives canonical `tutorials/<table-slug>/<parent-slugs...>/<slug>` page URLs
 * for Chinese Guides Base records that omit an explicit `Page URL` column, while
 * preserving explicit `Page URL` values verbatim.
 */
function deriveLocalizedPageUrls(records, { navigationRecords = null } = {}) {
  const byId = new Map()
  const navList = Array.isArray(navigationRecords) && navigationRecords.length > 0 ? navigationRecords : (records || [])
  for (const row of navList) {
    if (row?.record_id) byId.set(row.record_id, row)
  }
  for (const row of records || []) {
    if (row?.record_id && !byId.has(row.record_id)) byId.set(row.record_id, row)
  }

  const hasChildren = new Set()
  for (const row of byId.values()) {
    for (const parentId of recordParentIds(row)) {
      if (byId.has(parentId)) hasChildren.add(parentId)
    }
  }

  const derived = new Map()
  for (const row of records || []) {
    if (!row?.record_id) continue
    const explicit = explicitRecordPageUrl(row)
    if (explicit) {
      derived.set(row.record_id, routingCore.tryNormalizeLocalizedPageUrl(explicit) || String(explicit).trim())
      continue
    }
    const navRow = byId.get(row.record_id) || row
    const tableName = recordTableName(navRow)
    if (!tableName) {
      const fallback = recordPageUrl(row)
      if (fallback) derived.set(row.record_id, fallback)
      continue
    }
    let tableSlug
    try {
      tableSlug = guidesTableSlug('zh-CN', tableName)
    } catch {
      const fallback = recordPageUrl(row)
      if (fallback) derived.set(row.record_id, fallback)
      continue
    }
    const segments = []
    const seen = new Set()
    let current = navRow
    let invalid = false
    while (current && !seen.has(current.record_id)) {
      if (current.record_id) seen.add(current.record_id)
      const seg = recordSlug(current) || slugify(recordTitle(current), { lower: true, strict: true })
      if (!seg) {
        invalid = true
        break
      }
      segments.unshift(seg)
      const parentId = recordParentIds(current).find(id => byId.has(id))
      current = parentId ? byId.get(parentId) : null
    }
    if (invalid || segments.length === 0) {
      const fallback = recordPageUrl(row)
      if (fallback) derived.set(row.record_id, fallback)
      continue
    }
    const parts = ['tutorials', tableSlug, ...segments]
    if (recordPlacement(navRow) === 'canonical' && navRow.record_id && hasChildren.has(navRow.record_id)) {
      parts.push(segments[segments.length - 1])
    }
    const rawUrl = parts.join('/')
    derived.set(row.record_id, routingCore.tryNormalizeLocalizedPageUrl(rawUrl) || rawUrl)
  }
  return derived
}

function recordPublishTargets(record) {
  const explicit = guidesRecordPublishTargets(record)
  if (explicit.length > 0) return explicit
  const raw = record?.publish_targets
  const values = Array.isArray(raw) ? raw : raw == null ? [] : [raw]
  return values.map(item => plain(item).toLowerCase()).filter(Boolean)
}

function normalizePreviousSnapshot(previousSnapshot) {
  if (!previousSnapshot || !Array.isArray(previousSnapshot.records)) return previousSnapshot
  const derivedById = deriveLocalizedPageUrls(previousSnapshot.records, {
    navigationRecords: previousSnapshot.navigation_records || null,
  })
  const records = []
  for (const row of previousSnapshot.records) {
    const pageUrl =
      row?.page_url !== undefined
        ? row.page_url
        : (row?.record_id && derivedById.get(row.record_id)) || recordPageUrl(row)
    if (row?.page_url === undefined && !pageUrl) continue
    records.push({
      ...row,
      page_url: pageUrl,
      publish_targets: recordPublishTargets(row),
    })
  }
  return { ...previousSnapshot, records }
}

function canonicalNavigationOrder(record) {
  const fields = record?.fields || {}
  const explicit = plain(fields['Sidebar Order'] ?? fields['Nav Order'] ?? fields.Order)
  if (explicit !== '' && Number.isFinite(Number(explicit))) return Number(explicit)
  if (record?.order !== undefined && record?.order !== null && Number.isFinite(Number(record.order))) {
    return Number(record.order)
  }
  if (record?.base_record_index !== undefined && record?.base_record_index !== null && Number.isFinite(Number(record.base_record_index))) {
    return Number(record.base_record_index)
  }
  return null
}

function extractNavigationFromRecord(record, pageUrl, { canonicalOnly = false } = {}) {
  const fields = record?.fields || {}
  const nav = {}
  const labels = plain(fields.Labels)
  const slugField = plain(fields.Slug)

  if (labels) nav.sidebar_label = labels
  if (slugField) {
    nav.slug = slugField.startsWith('/') ? slugField : `/${slugField}`
  } else {
    const tail = pageUrl.split('/').at(-1)
    if (tail) nav.slug = `/${tail}`
  }

  if (!canonicalOnly) {
    const titleField = plain(fields.Title)
    const descField = plain(fields.Description)
    const beta = plain(fields.Beta)
    const addedSince = plain(fields['Added Since'] ?? fields.added_since)
    const lastModified = plain(fields['Last Modified'] ?? fields.last_modified)
    const deprecateSince = plain(fields['Deprecate Since'] ?? fields.deprecate_since)
    const notebookRaw = fields.Notebook ?? fields.notebook
    const customEditUrl = plain(fields['Custom Edit URL'] ?? fields.custom_edit_url)
    if (titleField) nav.title = titleField
    if (descField) nav.description = descField
    if (beta) nav.beta = beta
    if (addedSince) nav.added_since = addedSince
    if (lastModified) nav.last_modified = lastModified
    if (deprecateSince) nav.deprecate_since = deprecateSince
    if (typeof notebookRaw === 'boolean') nav.notebook = notebookRaw
    if (customEditUrl) nav.custom_edit_url = customEditUrl
  }

  const order = canonicalNavigationOrder(record)
  if (order !== null) {
    nav.sidebar_position = order
  }
  return nav
}

function createLocalizedRoutingContext(input) {
  const rawRecords = input.records || []
  const pageUrlByRecordId = deriveLocalizedPageUrls(rawRecords)
  const records = rawRecords.map(record => ({
    ...(record.record_id !== undefined ? { record_id: record.record_id } : {}),
    placement_type: recordPlacement(record),
    page_url: (record.record_id && pageUrlByRecordId.get(record.record_id)) || recordPageUrl(record),
    doc_link: recordLink(record),
    publish_targets: recordPublishTargets(record),
  }))
  const context = routingAdapter.createLocalizedFetchRoutingContext({
    ...input,
    site: input.site ?? 'zh-CN',
    records,
    ...(input.previousSnapshot !== undefined
      ? { previousSnapshot: normalizePreviousSnapshot(input.previousSnapshot) }
      : {}),
  })
  context.pageUrlByRecordId = pageUrlByRecordId
  if (input.publishByPageId instanceof Map) {
    context.publishByPageId = input.publishByPageId
  }
  return context
}

function isLocalizedRoutingContext(routingContext) {
  return Boolean(routingContext && (routingContext.site === 'zh-CN' || routingContext.routesByPageUrl instanceof Map))
}

function routeForLocalizedRecord(record, routingContext = null) {
  const link = recordLink(record)
  const site = routingContext?.site ?? 'zh-CN'
  const observed = sourceState.classifyLocalizedSourceRoute(link, {
    site,
    availablePages: routingContext?.availablePages,
  })
  if (!routingContext) return observed

  const rawPageUrl = recordPageUrl(record, routingContext)
  const normalizedUrl = routingCore.tryNormalizeLocalizedPageUrl(rawPageUrl)
  if (normalizedUrl && routingContext.activePageUrls?.has(normalizedUrl) && observed.kind === 'feishu') {
    const activeEntry = routingContext.activeByPageUrl?.get(normalizedUrl)
    throw Object.assign(
      new Error(`OWNERSHIP_REVERTED: activated page_url "${normalizedUrl}"${activeEntry ? ` (page "${activeEntry.page}")` : ''} cannot return to Feishu`),
      {
        code: 'OWNERSHIP_REVERTED',
        page_url: normalizedUrl,
        page: activeEntry?.page ?? null,
        record_id: record?.record_id ?? null,
      },
    )
  }

  if (normalizedUrl && routingContext.inspectedDocsByPageUrl?.has(normalizedUrl)) {
    const inspectedRoute = routingContext.routesByPageUrl.get(normalizedUrl)
    if (
      observed.kind === 'feishu' &&
      inspectedRoute?.kind === 'feishu' &&
      routingContext.inspectedFeishuLinksByPageUrl?.get(normalizedUrl)?.has(link)
    ) {
      return observed
    }
    if (routingContext.inspectedDocsByPageUrl.get(normalizedUrl) !== link) {
      return {
        kind: 'invalid',
        code: 'OWNERSHIP_CONFIG_MISSING',
        message: `Docs changed after route preflight for page_url "${normalizedUrl}"; repeat route preflight`,
      }
    }
    return inspectedRoute
  }

  if (recordPlacement(record) === 'canonical') {
    return {
      kind: 'invalid',
      code: 'OWNERSHIP_CONFIG_MISSING',
      message: `Canonical record for page_url "${rawPageUrl || record?.record_id || '(missing)'}" was not inspected by localized route preflight`,
    }
  }
  return observed
}

function sourceFieldsForLocalizedRecord(record, routingContext = null) {
  const route = routeForLocalizedRecord(record, routingContext)
  if (route.kind === 'feishu') return {}
  if (route.kind === 'invalid') {
    return { routing_error: { code: route.code, message: route.message } }
  }
  const normalizedUrl = routingCore.tryNormalizeLocalizedPageUrl(recordPageUrl(record, routingContext))
  const identity = normalizedUrl ? routingContext?.localizedInputsByPageUrl?.get(normalizedUrl) : null
  const publish = routingContext?.publishByPageId?.get(route.page)
  return {
    source_kind: 'localized-page',
    localized_page: identity || {
      locale: route.locale,
      group: route.group,
      page: route.page,
      page_url: normalizedUrl || route.page,
      record: receiptCore.localizedReceiptPath(route.locale, route.group, route.page),
      ...(Array.isArray(publish) && publish.length > 0 ? { publish } : {}),
    },
  }
}

function pendingLocalizedSourceSnapshot(candidate, routingContext) {
  const records = (candidate.records || []).filter(record => {
    if (record.source_kind !== 'localized-page') return true
    validateLocalizedSnapshotRecord(record)
    const pageUrl = record.localized_page?.page_url || recordPageUrl(record, routingContext)
    const route = routingContext?.routesByPageUrl?.get(pageUrl)
    if (route?.kind !== 'localized-page' || route.page !== record.localized_page.page) {
      throw new Error(`Unauthenticated pending localized source: ${pageUrl || record.record_id}`)
    }
    return false
  })
  return { ...candidate, records }
}

async function initializeLocalizedScraper(scraper, options = {}) {
  if (options.site !== 'zh-CN') return null
  if (options.requireCompleteScan || !scraper.records) {
    await scraper.__base({
      progressLabel: '[localized-routes] Base scan',
      requireComplete: options.requireCompleteScan === true,
    })
  }
  const records = scraper.records || []
  const repositoryRoot = options.repositoryRoot || process.cwd()
  const baselineRoot = options.baselineRoot || null
  const masterCommit = options.masterCommit || null

  const active =
    options.active !== undefined
      ? options.active
      : baselineRoot
        ? routingAdapter.readLocalizedActiveState(baselineRoot)
        : null

  let previousSnapshot = options.previousSnapshot !== undefined ? options.previousSnapshot : null
  if (previousSnapshot === null && baselineRoot) {
    const baselineSnapshotPath = path.join(baselineRoot, LOCALIZED_GUIDES_SNAPSHOT_PATH)
    if (fs.existsSync(baselineSnapshotPath)) {
      previousSnapshot = routingAdapter.readLocalizedHandoffJson(baselineRoot, LOCALIZED_GUIDES_SNAPSHOT_PATH)
    }
  }
  if (previousSnapshot === null && options.snapshotPath && fs.existsSync(options.snapshotPath)) {
    previousSnapshot = JSON.parse(fs.readFileSync(options.snapshotPath, 'utf8'))
  }

  let availablePages = options.availablePages
  if (availablePages === undefined && masterCommit) {
    const links = records.map(recordLink).filter(Boolean)
    availablePages = routingAdapter.pinnedLocalizedPages(repositoryRoot, masterCommit, links)
  }

  const context = createLocalizedRoutingContext({
    site: 'zh-CN',
    records,
    availablePages,
    active,
    previousSnapshot,
  })

  if (masterCommit) {
    const imageBaseUrl = options.imageBaseUrl || process.env.IMAGE_BED_URL || fetchBuildAdapter.DEFAULT_ZH_CN_IMAGE_BASE_URL
    const rawRecordsByPageUrl = new Map()
    for (const record of records) {
      const url = recordPageUrl(record, context)
      if (url && !rawRecordsByPageUrl.has(url)) {
        rawRecordsByPageUrl.set(url, record)
      }
    }
    const localizedInputsByPageUrl = new Map()
    const readPage = routingAdapter.createPinnedLocalizedPageReader(repositoryRoot, masterCommit,
      [...context.routesByPageUrl.values()].filter(route => route?.kind === 'localized-page').map(route => route.page))
    for (const [pageUrl, route] of context.routesByPageUrl.entries()) {
      if (route?.kind !== 'localized-page') continue
      const rawRecord = rawRecordsByPageUrl.get(pageUrl) || {}
      const channel = guidesRecordChannel(rawRecord)
      const receiptChannel = channel === 'current' ? null : channel
      const navigation = extractNavigationFromRecord(rawRecord, pageUrl, { canonicalOnly: true })
      const navigationDigest = fetchBuildAdapter.computeLocalizedNavigationDigest({ pageUrl, channel, navigation })
      try {
        const { pinnedDigests, pinnedPageConfig } = readPage(route.page)
        const cacheIdentity = routingAdapter.computeLocalizedCacheIdentity({
          page: route.page,
          pageUrl,
          sourceFiles: pinnedDigests.source_files,
          navigationDigest,
          channel: receiptChannel,
          imageBaseUrl,
          promoteExpectedEnNextSha: null,
        })
        const publish = pinnedPageConfig && fetchBuildAdapter.resolveLocalizedFetchTargets({
          repositoryRoot, masterCommit, page: route.page, pageUrl,
        }, pinnedPageConfig).publish
        localizedInputsByPageUrl.set(pageUrl, publish ? { ...cacheIdentity, publish } : cacheIdentity)
      } catch (_) {
        // Leave identity unset if pinned inputs cannot be computed; generateLocalizedSources
        // will emit the per-page fallback outcome without blocking sibling pages.
      }
    }
    context.localizedInputsByPageUrl = localizedInputsByPageUrl
  }

  scraper.routingContext = context
  return { context, active, previousSnapshot, availablePages }
}

function localizedReceiptsFromManifest(workspace, sourceDirName, snapshot) {
  const { hashSnapshot } = require('./sourceCompleteness')
  const manifestPath = path.join(workspace, SOURCE_CACHE_DIR, `${sourceDirName}-manifest.json`)
  const stat = fs.lstatSync(manifestPath)
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error('source cache manifest must be a regular file')
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  if (manifest.manual !== 'guides' || manifest.snapshotHash !== hashSnapshot(snapshot)) {
    throw new Error('source cache manifest does not describe this snapshot')
  }
  if (!manifest.localizedReceipts || typeof manifest.localizedReceipts !== 'object' || Array.isArray(manifest.localizedReceipts)) {
    throw new Error('source cache manifest has no localized receipts')
  }
  return new Map(Object.entries(manifest.localizedReceipts))
}

function localizedReceiptsFromPublishedManifests(root, snapshot) {
  const receipts = new Map()
  for (const record of snapshot?.records || []) {
    if (record.source_kind !== 'localized-page') continue
    validateLocalizedSnapshotRecord(record)
    const pageUrl = record.localized_page.page_url
    const receipt = routingAdapter.readLocalizedReceipt(root, {
      locale: 'zh-CN',
      group: 'guides',
      page: record.localized_page.page,
      page_url: pageUrl,
    })
    receipts.set(pageUrl, receipt)
  }
  return receipts
}

function localizedReceiptsForPlanning({
  workspace = process.cwd(),
  baselineRoot = null,
  sourceDirName = 'guides-zh-CN',
  snapshot = null,
  diagnostics = [],
} = {}) {
  const localizedRows = (snapshot?.records || []).filter(record => record.source_kind === 'localized-page')
  if (localizedRows.length === 0) return new Map()
  const sources = [
    ['source cache manifest', () => localizedReceiptsFromManifest(workspace, sourceDirName, snapshot)],
    ['workspace localized manifests', () => localizedReceiptsFromPublishedManifests(workspace, snapshot)],
    ...(baselineRoot ? [['baseline localized manifests', () => localizedReceiptsFromPublishedManifests(baselineRoot, snapshot)]] : []),
  ]
  for (const [label, source] of sources) {
    try {
      const receipts = source()
      if (receipts.size > 0) return receipts
      diagnostics.push(`${label}: no localized receipts recorded`)
    } catch (error) {
      diagnostics.push(`${label}: ${error.message}`)
    }
  }
  return new Map()
}

function validateLocalizedPageIdentity(identity) {
  if (!identity || typeof identity !== 'object' || Array.isArray(identity)) {
    throw new Error('Localized snapshot identity must be an object')
  }
  if (identity.locale !== 'zh-CN') throw new Error(`Invalid localized snapshot locale: ${String(identity.locale)}`)
  if (identity.group !== 'guides') throw new Error(`Invalid localized snapshot group: ${String(identity.group)}`)
  const expectedRecord = receiptCore.localizedReceiptPath('zh-CN', 'guides', identity.page)
  const normalizedUrl = routingCore.normalizeLocalizedPageUrl(identity.page_url)
  if (normalizedUrl !== identity.page_url) {
    throw new Error(`Localized snapshot page_url must be canonical: ${identity.page_url}`)
  }
  if (identity.record !== expectedRecord) {
    throw new Error(`Localized snapshot receipt path mismatch: expected "${expectedRecord}", got "${String(identity.record)}"`)
  }
  if (identity.inputs_sha256 !== undefined && !sourceState.SHA256_HEX_RE.test(identity.inputs_sha256)) {
    throw new Error(`Localized snapshot inputs_sha256 is invalid for "${identity.page}"`)
  }
  if (identity.publish !== undefined) {
    if (!Array.isArray(identity.publish) || identity.publish.length === 0) {
      throw new Error(`Localized snapshot publish must be a non-empty array for "${identity.page}"`)
    }
    const seenManuals = new Set()
    for (const item of identity.publish) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error(`Localized snapshot publish entry must be an object for "${identity.page}"`)
      }
      if (item.manual !== 'guides' && item.manual !== 'guides-byoc') {
        throw new Error(`Invalid localized snapshot publish manual "${String(item.manual)}" for "${identity.page}"`)
      }
      if (seenManuals.has(item.manual)) {
        throw new Error(`Duplicate localized snapshot publish manual "${item.manual}" for "${identity.page}"`)
      }
      seenManuals.add(item.manual)
      if (typeof item.path !== 'string' || !item.path.trim() || item.path.startsWith('/') || item.path.includes('..')) {
        throw new Error(`Invalid localized snapshot publish path "${String(item.path)}" for "${identity.page}"`)
      }
    }
  }
  return identity
}

function validateLocalizedSnapshotRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new Error('Localized snapshot record must be an object')
  }
  if (record.source_kind !== 'localized-page') {
    throw new Error('Localized snapshot record requires source_kind "localized-page"')
  }
  validateLocalizedPageIdentity(record.localized_page)
  if (record.doc_token !== null && record.doc_token !== undefined) {
    throw new Error('Localized snapshot record must not carry a Feishu doc_token')
  }
  if (record.source_file !== null && record.source_file !== undefined) {
    throw new Error('Localized snapshot record must not carry a Feishu source_file')
  }
  if (record.source_hash !== null && record.source_hash !== undefined) {
    throw new Error('Localized snapshot record must not carry a Feishu source_hash')
  }
  if (Array.isArray(record.outgoing_tokens) && record.outgoing_tokens.length > 0) {
    throw new Error('Localized snapshot record must not carry Feishu outgoing_tokens')
  }
  return record
}

function localizedSourceProjection(record) {
  validateLocalizedSnapshotRecord(record)
  return {
    source_kind: 'localized-page',
    localized_page: {
      locale: record.localized_page.locale,
      group: record.localized_page.group,
      page: record.localized_page.page,
      page_url: record.localized_page.page_url,
      inputs_sha256: record.localized_page.inputs_sha256 ?? null,
      record: record.localized_page.record,
      ...(Array.isArray(record.localized_page.publish) && record.localized_page.publish.length > 0
        ? {
            publish: record.localized_page.publish.map(item => ({
              manual: item.manual,
              path: item.path,
            })),
          }
        : {}),
    },
  }
}

function pinnedLocalizedPublishTargets(repositoryRoot, masterCommit, page) {
  if (!repositoryRoot || !masterCommit || !page) return null
  const config = fetchBuildAdapter.readPinnedLocalizedPageConfig(repositoryRoot, masterCommit, page)
  if (!config?.publish?.length) return null
  return config.publish.map(entry => ({
    manual: entry.manual,
    path: entry.path,
    target: entry.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas',
  }))
}

module.exports = {
  ...sourceState,
  ...routingCore,
  ...receiptCore,
  ...promoteCore,
  ...routingAdapter,
  ...fetchBuildAdapter,
  LOCALIZED_GUIDES_SNAPSHOT_PATH,
  canonicalNavigationOrder,
  extractNavigationFromRecord,
  recordLink,
  recordPlacement,
  recordPageUrl,
  deriveLocalizedPageUrls,
  normalizePreviousSnapshot,
  isLocalizedRoutingContext,
  createLocalizedRoutingContext,
  routeForLocalizedRecord,
  sourceFieldsForLocalizedRecord,
  pendingLocalizedSourceSnapshot,
  initializeLocalizedScraper,
  localizedReceiptsForPlanning,
  validateLocalizedPageIdentity,
  validateLocalizedSnapshotRecord,
  localizedSourceProjection,
  pinnedLocalizedPublishTargets,
}
