'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {loadTypeScript} = require('../../../../scripts/lib/load-typescript')
const core = loadTypeScript(path.resolve(__dirname, '../shared-docs/core/handoff/source-state.ts'))
const adapter = loadTypeScript(path.resolve(__dirname, '../shared-docs/adapters/handoff/routing.ts'))
const {isLocalizedDocsUrl} = loadTypeScript(path.resolve(__dirname, '../localized-docs/core/handoff/source-state.ts'))
const cloudSourceState = loadTypeScript(path.resolve(__dirname, '../cloud-docs/core/handoff/source-state.ts'))
const cloudRoutingCore = loadTypeScript(path.resolve(__dirname, '../cloud-docs/core/handoff/routing.ts'))
const cloudReceipt = loadTypeScript(path.resolve(__dirname, '../cloud-docs/core/handoff/receipt.ts'))
const cloudRoutingAdapter = loadTypeScript(path.resolve(__dirname, '../cloud-docs/adapters/handoff/routing.ts'))
const {guidesCanonicalIsPublishable, guidesRecordChannel, guidesRecordPublishTargets} = require('./guidesBaseRecordSemantics')
const {guidesTableSlug} = require('./guidesTableSlugs')
const slugify = require('slugify')
const yaml = require('js-yaml')

const LOCALIZED_ON_EN_MESSAGE = 'localized-docs URLs are exclusive to Chinese localized pages and cannot be routed on site "en"'

function classifySourceRoute(value, context = {}) {
  if (isLocalizedDocsUrl(value)) {
    return {kind: 'invalid', code: 'OWNERSHIP_PATH_MISMATCH', message: LOCALIZED_ON_EN_MESSAGE}
  }
  if (cloudSourceState.isCloudDocsUrl(value)) {
    return cloudSourceState.classifyCloudSourceRoute(value, {
      site: context.site || 'en',
      availablePages: context.availableCloudPages ?? context.availablePages,
    })
  }
  return core.classifySourceRoute(value, context)
}

function plainField(value) {
  if (value == null) return ''
  if (Array.isArray(value)) return plainField(value[0])
  if (typeof value === 'object') return plainField(value.text ?? value.name ?? value.value ?? value.link ?? value.url)
  return String(value).trim()
}

function recordParentIds(record) {
  if (Array.isArray(record?.parent_record_ids)) return record.parent_record_ids.filter(Boolean)
  const parent = record?.fields?.Parent ?? record?.fields?.['Parent Record'] ?? record?.fields?.['Parent record']
  const values = Array.isArray(parent) ? parent : parent == null ? [] : [parent]
  return values.flatMap(value => {
    if (typeof value === 'string') return [value]
    if (Array.isArray(value?.record_ids)) return value.record_ids
    return [value?.record_id || value?.id].filter(Boolean)
  })
}

function deriveEnPageUrls(records, {tables = []} = {}) {
  const tableById = new Map((tables || []).map(table => [table.table_id || table.id, table.table_name || table.name || '']))
  const byId = new Map((records || []).filter(row => row?.record_id).map(row => [row.record_id, row]))
  const hasChildren = new Set()
  for (const row of byId.values()) {
    for (const parentId of recordParentIds(row)) {
      if (byId.has(parentId)) hasChildren.add(parentId)
    }
  }
  const derived = new Map()
  for (const row of records || []) {
    if (!row?.record_id) continue
    const explicit = row?.page_url || row?.cloud_page?.page_url || plainField(row?.fields?.['Page URL']) || plainField(row?.fields?.page_url)
    if (explicit) {
      derived.set(row.record_id, cloudRoutingCore.tryNormalizeCloudPageUrl(explicit) || String(explicit).trim())
      continue
    }
    const slug = plainField(row?.fields?.Slug) || row?.slug || ''
    const tableName = row?.table_name || row?.base_table_name || tableById.get(row?.base_table_id || row?.table_id) || ''
    if (!tableName) {
      const normalized = cloudRoutingCore.tryNormalizeCloudPageUrl(slug)
      if (normalized) derived.set(row.record_id, normalized)
      continue
    }
    let tableSlug
    try { tableSlug = guidesTableSlug('en', tableName) }
    catch { tableSlug = slugify(tableName, {lower: true, strict: true}) || '' }
    const segments = []
    const seen = new Set()
    let current = row
    while (current && !seen.has(current.record_id)) {
      if (current.record_id) seen.add(current.record_id)
      const seg = plainField(current?.fields?.Slug) || current?.slug
        || slugify(plainField(current?.fields?.Labels ?? current?.fields?.Docs ?? current?.fields?.Doc) || current?.title || current?.record_id || '', {lower: true, strict: true})
      if (!seg) break
      segments.unshift(seg)
      const parentId = recordParentIds(current).find(id => byId.has(id))
      current = parentId ? byId.get(parentId) : null
    }
    if (!tableSlug || segments.length === 0) {
      const normalized = cloudRoutingCore.tryNormalizeCloudPageUrl(slug)
      if (normalized) derived.set(row.record_id, normalized)
      continue
    }
    const parts = ['tutorials', tableSlug, ...segments]
    if (recordPlacement(row) === 'canonical' && hasChildren.has(row.record_id)) parts.push(segments[segments.length - 1])
    const rawUrl = parts.join('/')
    derived.set(row.record_id, cloudRoutingCore.tryNormalizeCloudPageUrl(rawUrl) || rawUrl)
  }
  return derived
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
function createRoutingContext(input = {}) {
  const site = input.site || 'en'
  const rawRecords = input.records || []
  const pageUrlByRecordId = deriveEnPageUrls(rawRecords, {tables: input.tables || []})
  const mappedRecords = rawRecords.map(record => ({
    record_id: record.record_id,
    placement_type: recordPlacement(record),
    doc_link: recordLink(record),
    doc_token: record.doc_token || null,
    slug: plainField(record?.fields?.Slug) || record?.slug || null,
    page_url: pageUrlByRecordId.get(record.record_id) || null,
    targets: guidesRecordPublishTargets(record),
    channel: guidesRecordChannel(record),
  }))

  const sharedInputRecords = mappedRecords.map(record => (
    cloudSourceState.isCloudDocsUrl(record.doc_link)
      ? {...record, placement_type: 'section', doc_link: ''}
      : record
  ))
  const context = adapter.createRoutingContext({...input, records: sharedInputRecords})
  for (const record of mappedRecords) {
    if (!isLocalizedDocsUrl(record.doc_link)) continue
    if (context.routesByRecordId.has(record.record_id)) {
      context.routesByRecordId.set(record.record_id, {
        kind: 'invalid', code: 'OWNERSHIP_PATH_MISMATCH', message: LOCALIZED_ON_EN_MESSAGE,
      })
    }
    for (const error of context.errors) {
      if (error.record_id === record.record_id) {
        error.code = 'OWNERSHIP_PATH_MISMATCH'
        error.message = LOCALIZED_ON_EN_MESSAGE
      }
    }
  }

  let cloudResult
  const baselineRoot = input.baselineRoot || input.repositoryRoot || null
  const hasPinnedRepo = Boolean(input.repositoryRoot && input.masterCommit)
  if (site === 'en' && hasPinnedRepo && input.availableCloudPages === undefined) {
    cloudResult = cloudRoutingAdapter.createCloudFetchRoutingContext({
      repositoryRoot: input.repositoryRoot,
      baselineRoot: baselineRoot || input.repositoryRoot,
      masterCommit: input.masterCommit,
      site,
      records: mappedRecords,
      navigationByPageUrl: input.navigationByPageUrl,
    })
  } else {
    const cloudActive = input.cloudActive
      ?? (baselineRoot && site === 'en' ? cloudRoutingAdapter.readCloudActiveState(baselineRoot) : null)
    const claimedCloudOutputPaths = input.claimedCloudOutputPaths
      ?? (baselineRoot && site === 'en' ? cloudRoutingAdapter.readAllClaimedCloudOutputPaths(baselineRoot, cloudActive) : undefined)
    const routing = cloudRoutingCore.createCloudRoutingContext({
      site,
      records: mappedRecords,
      availablePages: input.availableCloudPages,
      active: cloudActive,
      publishByPageId: input.publishByPageId,
      cloudInputsByPageUrl: input.cloudInputsByPageUrl,
      claimedOutputPaths: claimedCloudOutputPaths,
      pendingLegacyAliases: input.pendingLegacyAliases,
      pendingLegacyAliasConflicts: input.pendingLegacyAliasConflicts,
    })
    cloudResult = {routing, pinned: null}
  }

  const cloudRouting = cloudResult.routing
  for (const record of mappedRecords) {
    if (!cloudSourceState.isCloudDocsUrl(record.doc_link)) continue
    const resolved = cloudRouting.recordsById.get(record.record_id)
    if (resolved) {
      context.routesByRecordId.set(record.record_id, resolved.route)
      context.inspectedDocsByRecordId.set(record.record_id, record.doc_link)
    }
  }
  for (const [token, pageUrl] of cloudRouting.aliasesByToken.entries()) {
    if (!context.aliasesByToken.has(token)) context.aliasesByToken.set(token, pageUrl)
  }
  context.site = site
  context.pageUrlByRecordId = pageUrlByRecordId
  context.cloudRouting = cloudRouting
  context.cloudActive = cloudRouting.active
  context.cloudPinned = cloudResult.pinned
  context.cloudAliasByToken = cloudRouting.aliasesByToken
  context.cloudInputsByPageUrl = cloudRouting.cloudInputsByPageUrl
  context.claimedCloudOutputPaths = cloudRouting.claimedOutputPaths
  context.errors = [...(context.errors || []), ...(cloudRouting.errors || [])]
  return context
}
function routeForRecord(record, routingContext = null) {
  if (routingContext && (routingContext.site === 'zh-CN' || routingContext.routesByPageUrl instanceof Map)) {
    return require('./localizedPageRouting').routeForLocalizedRecord(record, routingContext)
  }
  const link = recordLink(record)
  const observed = classifySourceRoute(link, {
    ...(routingContext || {}),
    availableCloudPages: routingContext?.cloudPinned?.availablePages ?? routingContext?.availableCloudPages,
  })
  if (!routingContext) return observed
  if (routingContext.activeRecordIds.has(record.record_id) && observed.kind === 'feishu') {
    throw Object.assign(new Error(`OWNERSHIP_REVERTED: activated record ${record.record_id} cannot return to Feishu`),
      {code: 'OWNERSHIP_REVERTED', record_id: record.record_id})
  }
  const pageUrl = routingContext.pageUrlByRecordId?.get(record.record_id)
    || cloudRoutingCore.tryNormalizeCloudPageUrl(record?.page_url || plainField(record?.fields?.['Page URL']))
  if (pageUrl && routingContext.cloudRouting?.activeByPageUrl?.has(pageUrl) && observed.kind === 'feishu') {
    const activeCloud = routingContext.cloudRouting.activeByPageUrl.get(pageUrl)
    throw Object.assign(
      new Error(`OWNERSHIP_REVERTED: activated cloud page "${activeCloud.page}" (${pageUrl}) cannot return to Feishu`),
      {code: 'OWNERSHIP_REVERTED', record_id: record.record_id, page: activeCloud.page, page_url: pageUrl},
    )
  }
  const cloudEntry = routingContext.cloudRouting?.recordsById?.get(record.record_id)
  if (cloudEntry && (cloudEntry.route.kind === 'cloud-page' || cloudSourceState.isCloudDocsUrl(link))) {
    if (cloudEntry.route.kind === 'cloud-page' && cloudEntry.route.url !== link) {
      return {
        kind: 'invalid',
        code: 'OWNERSHIP_CONFIG_MISSING',
        message: `Docs changed after cloud route preflight for ${record.record_id}; repeat route preflight`,
      }
    }
    return cloudEntry.route
  }
  const inspected = routingContext.inspectedDocsByRecordId
  if (inspected.has(record.record_id)) {
    if (inspected.get(record.record_id) !== link) return {kind: 'invalid', code: 'OWNERSHIP_CONFIG_MISSING',
      message: `Docs changed after route preflight for ${record.record_id}; repeat route preflight`}
    return routingContext.routesByRecordId.get(record.record_id)
  }
  if (recordPlacement(record) === 'canonical') return {kind: 'invalid', code: 'OWNERSHIP_CONFIG_MISSING',
    message: `Canonical record ${record.record_id} was not inspected by route preflight`}
  return observed
}
function sourceFieldsForRecord(record, routingContext = null) {
  if (routingContext && (routingContext.site === 'zh-CN' || routingContext.routesByPageUrl instanceof Map)) {
    return require('./localizedPageRouting').sourceFieldsForLocalizedRecord(record, routingContext)
  }
  const route = routeForRecord(record, routingContext)
  if (route.kind === 'feishu') return {}
  if (route.kind === 'invalid') return {routing_error: {code: route.code, message: route.message}}
  if (route.kind === 'cloud-page') {
    const pageUrl = routingContext?.pageUrlByRecordId?.get(record.record_id)
      || cloudRoutingCore.tryNormalizeCloudPageUrl(record?.page_url || plainField(record?.fields?.['Page URL']))
      || route.page
    const entry = routingContext?.cloudRouting?.recordsById?.get(record.record_id)
    const meta = (pageUrl && routingContext?.cloudInputsByPageUrl?.get(pageUrl)) || {
      group: 'guides',
      page: route.page,
      page_url: pageUrl,
      record: cloudReceipt.cloudReceiptPath(route.page),
      ...(entry?.publish?.length ? {publish: entry.publish} : {}),
      ...(entry?.channel ? {channel: entry.channel} : {}),
    }
    return {source_kind: 'cloud-page', page_url: pageUrl, cloud_page: meta}
  }
  return {source_kind: 'shared-page', shared_page: routingContext?.sharedInputsByRecordId?.get(record.record_id)
    || {group: route.group, page: route.page}}
}
function assertFeishuWriteAllowed(input) {
  const conflict = core.checkFeishuWriteOwnership(input)
  if (conflict) {
    const {message, ...rest} = conflict
    throw Object.assign(new Error(`${conflict.code}: ${message}`), rest)
  }
  cloudRoutingCore.assertCloudFeishuWriteAllowed({
    pageUrl: input?.pageUrl,
    token: input?.token,
    existingFrontMatterToken: input?.existingFrontMatterToken,
    outputPaths: input?.outputPaths,
    active: input?.cloudActive,
    claimedOutputPaths: input?.claimedCloudOutputPaths,
  })
}
function assertNoDuplicatePathOwnership(claims) {
  const conflict = core.checkDuplicatePathOwnership(claims)
  if (conflict) {
    const {message, ...rest} = conflict
    throw Object.assign(new Error(`${conflict.code}: ${message}`), rest)
  }
}
function extractFrontMatterToken(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return null
  try {
    const stat = fs.lstatSync(filePath)
    if (stat.isSymbolicLink() || !stat.isFile()) return null
    const content = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')
    const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content)
    if (!front) return null
    const parsed = yaml.load(front[1])
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const token = parsed.token
    return typeof token === 'string' && token.trim() ? token.trim() : null
  } catch {
    return null
  }
}
function canonicalSharedOutputPath(filePath, workspaceRoot = null) {
  if (!filePath || typeof filePath !== 'string') return null
  let normalized = filePath
  if (workspaceRoot && path.isAbsolute(filePath)) {
    const root = path.resolve(workspaceRoot)
    const resolved = path.resolve(filePath)
    if (resolved === root || resolved.startsWith(`${root}${path.sep}`)) {
      normalized = path.relative(root, resolved)
    }
  }
  normalized = normalized.replace(/\\/g, '/').replace(/\/+$/, '')
  const staged = normalized.match(/(?:^|\/)tmp\/docs-tooling\/en\/[^/]+\/(.+)$/)
  if (staged) return staged[1]
  const anchored = normalized.match(/(?:^|\/)((?:content\/en\/(?:guides|byoc)|i18n\/ja-JP\/docusaurus-plugin-content-docs(?:-byoc)?)\/.+)$/)
  if (anchored) return anchored[1]
  return normalized.replace(/^\/+/, '')
}
function readActiveOutputPaths(workspaceRoot, active, group = 'guides') {
  if (!workspaceRoot || !active?.pages?.length) return []
  const outputs = new Set()
  for (const entry of active.pages) {
    if (!entry?.page || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.page)) continue
    const receiptRel = core.sharedReceiptPath(group, entry.page)
    const receiptAbs = path.join(workspaceRoot, receiptRel)
    try {
      const stat = fs.lstatSync(receiptAbs)
      if (stat.isSymbolicLink() || !stat.isFile()) continue
      const parsed = JSON.parse(fs.readFileSync(receiptAbs, 'utf8'))
      for (const output of parsed?.outputs || []) {
        if (typeof output?.path === 'string' && output.path) outputs.add(output.path)
      }
    } catch {
      // Missing or unreadable receipt is handled separately by receipt/publication validators.
    }
  }
  return [...outputs].sort()
}
function listPinnedSharedPages(repositoryRoot, masterCommit, group = 'guides') {
  if (typeof masterCommit !== 'string' || !/^[a-f0-9]{40}$/.test(masterCommit)) {
    throw new Error('Pinned master commit must be a full Git SHA')
  }
  if (typeof group !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(group)) {
    throw new Error(`Invalid shared group name: ${String(group)}`)
  }
  try {
    const raw = execFileSync(
      'git',
      ['-C', repositoryRoot, '--no-replace-objects', 'ls-tree', '-z', `${masterCommit}:shared-docs/${group}/pages`],
      {
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {...process.env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0'},
      },
    )
    const pages = []
    for (const line of raw.split('\0').filter(Boolean)) {
      const match = /^040000 tree [a-f0-9]{40}\t(.+)$/.exec(line)
      if (match && match[1]) pages.push(match[1])
    }
    return pages.sort()
  } catch {
    return []
  }
}
function normalizeGuidesTargetForClaim(target) {
  const value = String(target || '').trim().toLowerCase()
  if (value === 'saas') return 'zilliz.saas'
  if (value === 'paas' || value === 'byoc' || value === 'zilliz.byoc') return 'zilliz.paas'
  return value
}
function readActiveCloudOutputPaths(workspaceRoot, cloudActive = null) {
  if (!workspaceRoot) return []
  const active = cloudActive ?? cloudRoutingAdapter.readCloudActiveState(workspaceRoot)
  return [...cloudRoutingAdapter.readAllClaimedCloudOutputPaths(workspaceRoot, active).keys()].sort()
}
function buildCanonicalPathClaims(navigationRecords) {
  const rows = navigationRecords || []
  const byId = new Map(rows.map(row => [row.record_id, row]))
  const segmentFor = row => String(row.slug || '').trim() || slugify(row.title || row.record_id || '', {lower: true, strict: true})
  const claims = []
  for (const row of rows) {
    if (row.placement_type !== 'canonical' || row.routing_error) continue
    if (!guidesCanonicalIsPublishable(row)) continue
    if (row.source_kind === 'localized-page') continue
    if (row.source_kind === 'cloud-page') {
      const publish = row.cloud_page?.publish || []
      for (const targetEntry of publish) {
        const target = targetEntry.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas'
        const physical = targetEntry.manual === 'guides-byoc' ? 'byoc' : 'guides'
        claims.push({
          record_id: row.record_id,
          source_kind: 'cloud-page',
          target,
          output_path: `content/en/${physical}/${targetEntry.path}`,
          slug: String(row.slug || row.cloud_page?.page || '').trim(),
        })
      }
      continue
    }
    const sourceKind = row.source_kind === 'shared-page' ? 'shared-page' : 'feishu'
    const segments = []
    const seen = new Set()
    let cursor = row
    while (cursor && !seen.has(cursor.record_id)) {
      seen.add(cursor.record_id)
      segments.unshift(segmentFor(cursor))
      const parentId = (cursor.parent_record_ids || []).find(id => byId.has(id))
      cursor = parentId ? byId.get(parentId) : null
    }
    let tableSlug
    try { tableSlug = guidesTableSlug('en', row.table_name || row.table_id) }
    catch { tableSlug = slugify(row.table_name || row.table_id || 'table', {lower: true, strict: true}) || 'table' }
    const configuredTargets = guidesRecordPublishTargets(row).map(normalizeGuidesTargetForClaim).filter(t => t === 'zilliz.saas' || t === 'zilliz.paas')
    const targets = configuredTargets.length ? [...new Set(configuredTargets)] : ['zilliz.saas', 'zilliz.paas']
    for (const target of targets) {
      const physical = target === 'zilliz.paas' ? 'byoc' : 'guides'
      claims.push({
        record_id: row.record_id,
        source_kind: sourceKind,
        target,
        output_path: `content/en/${physical}/tutorials/${tableSlug}/${segments.join('/')}`,
        slug: String(row.slug || '').trim(),
      })
    }
  }
  return claims
}
module.exports = {
  ...core,
  ...adapter,
  classifySourceRoute,
  createRoutingContext,
  routeForRecord,
  sourceFieldsForRecord,
  recordLink,
  assertFeishuWriteAllowed,
  assertNoDuplicatePathOwnership,
  extractFrontMatterToken,
  canonicalSharedOutputPath,
  readActiveOutputPaths,
  readActiveCloudOutputPaths,
  readCloudActiveState: cloudRoutingAdapter.readCloudActiveState,
  cloudSourceProjection: cloudSourceState.cloudSourceProjection,
  deriveEnPageUrls,
  listPinnedSharedPages,
  buildCanonicalPathClaims,
}
