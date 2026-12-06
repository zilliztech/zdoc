'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {loadTypeScript} = require('../../../../scripts/lib/load-typescript')
const core = loadTypeScript(path.resolve(__dirname, '../shared-docs/core/handoff/source-state.ts'))
const adapter = loadTypeScript(path.resolve(__dirname, '../shared-docs/adapters/handoff/routing.ts'))
const {isLocalizedDocsUrl} = loadTypeScript(path.resolve(__dirname, '../localized-docs/core/handoff/source-state.ts'))
const {guidesCanonicalIsPublishable, guidesRecordPublishTargets} = require('./guidesBaseRecordSemantics')
const {guidesTableSlug} = require('./guidesTableSlugs')
const slugify = require('slugify')
const yaml = require('js-yaml')

const LOCALIZED_ON_EN_MESSAGE = 'localized-docs URLs are exclusive to Chinese localized pages and cannot be routed on site "en"'

function classifySourceRoute(value, context = {}) {
  if (isLocalizedDocsUrl(value)) {
    return {kind: 'invalid', code: 'OWNERSHIP_PATH_MISMATCH', message: LOCALIZED_ON_EN_MESSAGE}
  }
  return core.classifySourceRoute(value, context)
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
function createRoutingContext(input) {
  const mappedRecords = (input.records || []).map(record => ({
    record_id: record.record_id, placement_type: recordPlacement(record), doc_link: recordLink(record),
  }))
  const context = adapter.createRoutingContext({...input, records: mappedRecords})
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
  return context
}
function routeForRecord(record, routingContext = null) {
  if (routingContext && (routingContext.site === 'zh-CN' || routingContext.routesByPageUrl instanceof Map)) {
    return require('./localizedPageRouting').routeForLocalizedRecord(record, routingContext)
  }
  const link = recordLink(record)
  const observed = classifySourceRoute(link, routingContext || {})
  if (!routingContext) return observed
  if (routingContext.activeRecordIds.has(record.record_id) && observed.kind === 'feishu') {
    throw Object.assign(new Error(`OWNERSHIP_REVERTED: activated record ${record.record_id} cannot return to Feishu`),
      {code: 'OWNERSHIP_REVERTED', record_id: record.record_id})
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
  return {source_kind: 'shared-page', shared_page: routingContext?.sharedInputsByRecordId?.get(record.record_id)
    || {group: route.group, page: route.page}}
}
function assertFeishuWriteAllowed(input) {
  const conflict = core.checkFeishuWriteOwnership(input)
  if (conflict) {
    const {message, ...rest} = conflict
    throw Object.assign(new Error(`${conflict.code}: ${message}`), rest)
  }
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
function buildCanonicalPathClaims(navigationRecords) {
  const rows = navigationRecords || []
  const byId = new Map(rows.map(row => [row.record_id, row]))
  const segmentFor = row => String(row.slug || '').trim() || slugify(row.title || row.record_id || '', {lower: true, strict: true})
  const claims = []
  for (const row of rows) {
    if (row.placement_type !== 'canonical' || row.routing_error) continue
    if (!guidesCanonicalIsPublishable(row)) continue
    if (row.source_kind === 'localized-page') continue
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
  listPinnedSharedPages,
  buildCanonicalPathClaims,
}
