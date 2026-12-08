import { createHash } from 'node:crypto'
import { CLOUD_RESERVED_PAGE_IDS, validateCloudPageId } from '../config'
import type { CloudManual } from '../types'

export const CLOUD_LOCALE = 'en' as const
export const CLOUD_GROUP = 'guides' as const
export const CLOUD_ACTIVE_SCHEMA_VERSION = 1 as const

export const CLOUD_DOCS_URL_PREFIX = 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/'
export const CLOUD_DOCS_URL_PATTERN =
  /^https:\/\/github\.com\/zilliztech\/zdoc\/tree\/master\/cloud-docs\/guides\/pages\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/
const FEISHU_DOC_LINK_PATTERN = /^https:\/\/[^/]+\/(?:wiki|docx)\/([A-Za-z0-9_-]+)(?:[/?#].*)?$/

export type CloudRouteErrorCode = 'OWNERSHIP_PATH_MISMATCH' | 'OWNERSHIP_CONFIG_MISSING'

export interface CloudSourceRouteCloudPage {
  kind: 'cloud-page'
  group: 'guides'
  page: string
  directory: string
  url: string
}

export interface CloudSourceRouteFeishu {
  kind: 'feishu'
  token: string
  url: string
}

export interface CloudSourceRouteInvalid {
  kind: 'invalid'
  code: CloudRouteErrorCode
  message: string
  url?: string
  page?: string
}

export type CloudSourceRoute =
  | CloudSourceRouteCloudPage
  | CloudSourceRouteFeishu
  | CloudSourceRouteInvalid

export interface CloudPublishTarget {
  manual: CloudManual
  path: string
}

export interface ActiveCloudPage {
  page_url: string
  page: string
  feishu_doc_token: string | null
  feishu_aliases: string[]
  anchors: Record<string, string>
  last_seen_record_id: string | null
  record: string
  outputs?: CloudPublishTarget[]
}

export interface ActiveCloudRegistry {
  schema_version: 1
  locale: 'en'
  group: 'guides'
  pages: ActiveCloudPage[]
}

export type CloudFetchChannel = 'current' | 'next' | 'retire-in-next'

export interface CloudSnapshotMetadata {
  group: 'guides'
  page: string
  page_url: string
  record: string
  inputs_sha256?: string
  navigation_digest?: string
  channel?: CloudFetchChannel
  publish?: CloudPublishTarget[]
  last_seen_record_id?: string | null
}

const SHA256_RE = /^[0-9a-f]{64}$/
const SLUG_PATH_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/

export function isCloudDocsUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (trimmed.startsWith(CLOUD_DOCS_URL_PREFIX)) return true
  return /^https?:\/\/github\.com\/zilliztech\/zdoc\/(?:tree|blob)\/[^/]+\/cloud-docs(?:\/|$)/i.test(trimmed)
}

function hasAvailableCloudPage(
  availablePages: ReadonlySet<string> | readonly string[] | undefined,
  page: string,
): boolean {
  if (!availablePages) return true
  const key = `guides/${page}`
  if (availablePages instanceof Set) {
    return availablePages.has(page) || availablePages.has(key)
  }
  return Array.isArray(availablePages) && (availablePages.includes(page) || availablePages.includes(key))
}

export function classifyCloudSourceRoute(
  value: unknown,
  context: {
    site?: string
    availablePages?: ReadonlySet<string> | readonly string[]
  } = {},
): CloudSourceRoute {
  if (typeof value !== 'string' || !value.trim()) {
    return {
      kind: 'invalid',
      code: 'OWNERSHIP_PATH_MISMATCH',
      message: 'Source link must be a non-empty string.',
    }
  }
  const raw = value.trim()

  if (isCloudDocsUrl(raw)) {
    if (context.site && context.site !== 'en') {
      return {
        kind: 'invalid',
        code: 'OWNERSHIP_PATH_MISMATCH',
        message: `cloud-docs source links are restricted to site "en" (received site "${context.site}"): ${raw}`,
        url: raw,
      }
    }
    if (
      raw.includes('%') ||
      raw.includes('?') ||
      raw.includes('#') ||
      raw.includes('\\') ||
      /(?:^|\/)\.\.?(?:\/|$)/.test(raw.slice(CLOUD_DOCS_URL_PREFIX.length))
    ) {
      return {
        kind: 'invalid',
        code: 'OWNERSHIP_PATH_MISMATCH',
        message: `cloud-docs URL contains forbidden encoding, query/fragment, or traversal: ${raw}`,
        url: raw,
      }
    }
    const match = CLOUD_DOCS_URL_PATTERN.exec(raw)
    if (!match) {
      return {
        kind: 'invalid',
        code: 'OWNERSHIP_PATH_MISMATCH',
        message: `cloud-docs URL must match ${CLOUD_DOCS_URL_PREFIX}guides/pages/<page-id>: ${raw}`,
        url: raw,
      }
    }
    const page = match[1]
    if (CLOUD_RESERVED_PAGE_IDS.has(page)) {
      return {
        kind: 'invalid',
        code: 'OWNERSHIP_PATH_MISMATCH',
        message: `cloud-docs page ID "${page}" is reserved: ${raw}`,
        url: raw,
        page,
      }
    }
    const pageCheck = validateCloudPageId(page, { file: raw, page })
    if ('errors' in pageCheck) {
      return {
        kind: 'invalid',
        code: 'OWNERSHIP_PATH_MISMATCH',
        message: pageCheck.errors[0].message,
        url: raw,
        page,
      }
    }
    if (!hasAvailableCloudPage(context.availablePages, page)) {
      return {
        kind: 'invalid',
        code: 'OWNERSHIP_CONFIG_MISSING',
        message: `cloud-docs directory does not exist in pinned master commit: cloud-docs/guides/pages/${page}`,
        url: raw,
        page,
      }
    }
    return {
      kind: 'cloud-page',
      group: 'guides',
      page,
      directory: `cloud-docs/guides/pages/${page}`,
      url: raw,
    }
  }

  const feishu = FEISHU_DOC_LINK_PATTERN.exec(raw)
  if (feishu) {
    return {
      kind: 'feishu',
      token: feishu[1],
      url: raw,
    }
  }

  return {
    kind: 'invalid',
    code: 'OWNERSHIP_PATH_MISMATCH',
    message: `Unsupported source link: ${raw}`,
    url: raw,
  }
}

export function normalizeCloudSlugPath(value: unknown, label = 'page_url'): string {
  if (typeof value !== 'string') {
    throw new Error(`${label} must be a non-empty string`)
  }
  const trimmed = value.trim().replace(/^\/+/, '').replace(/\/+$/, '').replace(/\.mdx?$/i, '')
  if (!trimmed || trimmed.includes('%') || trimmed.includes('..') || trimmed.includes('\\')) {
    throw new Error(`Invalid ${label}: "${value}"`)
  }
  const lower = trimmed.toLowerCase()
  if (!SLUG_PATH_RE.test(lower)) {
    throw new Error(`Invalid ${label}: "${value}"`)
  }
  return lower
}

export function tryNormalizeCloudSlugPath(value: unknown): string | null {
  try {
    return normalizeCloudSlugPath(value)
  } catch {
    return null
  }
}

function validatePublishTargetList(value: unknown, context: string): CloudPublishTarget[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${context}.publish must be a non-empty array`)
  }
  const seenManuals = new Set<string>()
  const out: CloudPublishTarget[] = []
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(`${context}.publish entries must be objects`)
    }
    const item = entry as Record<string, unknown>
    if (item.manual !== 'guides' && item.manual !== 'guides-byoc') {
      throw new Error(`${context}.publish manual must be "guides" or "guides-byoc"`)
    }
    if (seenManuals.has(item.manual)) {
      throw new Error(`${context}.publish contains duplicate manual "${item.manual}"`)
    }
    seenManuals.add(item.manual)
    const cleanPath = normalizeCloudSlugPath(item.path, `${context}.publish.path`)
    out.push({ manual: item.manual, path: cleanPath })
  }
  return out
}

export function validateActiveCloudPage(value: unknown, label = 'active cloud page'): ActiveCloudPage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object`)
  }
  const record = value as Record<string, unknown>
  const pageUrl = normalizeCloudSlugPath(record.page_url, `${label}.page_url`)
  if (typeof record.page !== 'string' || 'errors' in validateCloudPageId(record.page, { file: label, page: record.page })) {
    throw new Error(`${label}.page is invalid: "${String(record.page)}"`)
  }
  const expectedReceiptPath = `generated/en/manifests/cloud-pages/guides/${record.page}.json`
  if (record.record !== expectedReceiptPath) {
    throw new Error(`${label}.record must be "${expectedReceiptPath}"`)
  }
  if (record.feishu_doc_token !== undefined && record.feishu_doc_token !== null && (typeof record.feishu_doc_token !== 'string' || !record.feishu_doc_token.trim())) {
    throw new Error(`${label}.feishu_doc_token must be a non-empty string or null`)
  }
  if (!Array.isArray(record.feishu_aliases) || record.feishu_aliases.some(alias => typeof alias !== 'string' || !alias.trim())) {
    throw new Error(`${label}.feishu_aliases must be an array of non-empty strings`)
  }
  const rawAnchors = record.anchors
  if (!rawAnchors || typeof rawAnchors !== 'object' || Array.isArray(rawAnchors)) {
    throw new Error(`${label}.anchors must be an object`)
  }
  const anchors: Record<string, string> = {}
  for (const [key, val] of Object.entries(rawAnchors as Record<string, unknown>)) {
    if (typeof key !== 'string' || !key || typeof val !== 'string' || !val) {
      throw new Error(`${label}.anchors entries must map non-empty strings to non-empty strings`)
    }
    anchors[key] = val
  }
  if (
    record.last_seen_record_id !== undefined &&
    record.last_seen_record_id !== null &&
    (typeof record.last_seen_record_id !== 'string' || !record.last_seen_record_id.trim())
  ) {
    throw new Error(`${label}.last_seen_record_id must be a non-empty string or null`)
  }
  const aliases = [...new Set(record.feishu_aliases.map(alias => alias.trim()))].sort()
  const docToken = typeof record.feishu_doc_token === 'string' ? record.feishu_doc_token.trim() : null
  if (docToken && !aliases.includes(docToken)) {
    throw new Error(`${label}.feishu_aliases must include feishu_doc_token "${docToken}"`)
  }
  const outputs = record.outputs === undefined
    ? undefined
    : validatePublishTargetList(record.outputs, label)
  return {
    page_url: pageUrl,
    page: record.page,
    feishu_doc_token: docToken,
    feishu_aliases: aliases,
    anchors,
    last_seen_record_id: typeof record.last_seen_record_id === 'string' ? record.last_seen_record_id.trim() : null,
    record: expectedReceiptPath,
    ...(outputs ? { outputs } : {}),
  }
}

export function validateActiveCloudRegistry(value: unknown): ActiveCloudRegistry {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Active cloud registry must be an object')
  }
  const doc = value as Record<string, unknown>
  if (doc.schema_version !== CLOUD_ACTIVE_SCHEMA_VERSION) {
    throw new Error(`Unsupported active cloud registry schema_version: ${String(doc.schema_version)}`)
  }
  if (doc.locale !== CLOUD_LOCALE || doc.group !== CLOUD_GROUP) {
    throw new Error(`Active cloud registry must target locale "en" and group "guides"`)
  }
  if (!Array.isArray(doc.pages)) {
    throw new Error('Active cloud registry pages must be an array')
  }
  const seenUrls = new Set<string>()
  const seenPages = new Set<string>()
  const pages = doc.pages.map((entry, index) => {
    const validated = validateActiveCloudPage(entry, `active.pages[${index}]`)
    if (seenUrls.has(validated.page_url)) {
      throw new Error(`Duplicate active cloud page_url: ${validated.page_url}`)
    }
    if (seenPages.has(validated.page)) {
      throw new Error(`Duplicate active cloud page id: ${validated.page}`)
    }
    seenUrls.add(validated.page_url)
    seenPages.add(validated.page)
    return validated
  })
  pages.sort((a, b) => a.page_url.localeCompare(b.page_url))
  return {
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    pages,
  }
}

export function parseActiveCloudRegistry(text: string): ActiveCloudRegistry {
  return validateActiveCloudRegistry(JSON.parse(text))
}

export function validateCloudSnapshotRecord(record: unknown): CloudSnapshotMetadata {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new Error('Cloud snapshot record must be an object')
  }
  const entry = record as Record<string, unknown>
  if (entry.source_kind !== 'cloud-page') {
    throw new Error(`Expected source_kind "cloud-page", received "${String(entry.source_kind)}"`)
  }
  const meta = entry.cloud_page as Record<string, unknown> | undefined
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
    throw new Error(`Cloud snapshot record ${String(entry.record_id)} is missing cloud_page metadata`)
  }
  if (meta.group !== 'guides') {
    throw new Error(`Cloud snapshot record ${String(entry.record_id)} has invalid group "${String(meta.group)}"`)
  }
  if (typeof meta.page !== 'string' || 'errors' in validateCloudPageId(meta.page, { file: 'snapshot', page: meta.page })) {
    throw new Error(`Cloud snapshot record ${String(entry.record_id)} has invalid page "${String(meta.page)}"`)
  }
  const pageUrl = normalizeCloudSlugPath(meta.page_url, `cloud_page.page_url`)
  const expectedReceiptPath = `generated/en/manifests/cloud-pages/guides/${meta.page}.json`
  if (meta.record !== expectedReceiptPath) {
    throw new Error(`Cloud snapshot record ${String(entry.record_id)} must reference receipt "${expectedReceiptPath}"`)
  }
  if (meta.inputs_sha256 !== undefined && (typeof meta.inputs_sha256 !== 'string' || !SHA256_RE.test(meta.inputs_sha256))) {
    throw new Error(`Cloud snapshot record ${String(entry.record_id)} has invalid inputs_sha256`)
  }
  if (meta.navigation_digest !== undefined && (typeof meta.navigation_digest !== 'string' || !SHA256_RE.test(meta.navigation_digest))) {
    throw new Error(`Cloud snapshot record ${String(entry.record_id)} has invalid navigation_digest`)
  }
  if (
    meta.channel !== undefined &&
    meta.channel !== 'current' &&
    meta.channel !== 'next' &&
    meta.channel !== 'retire-in-next'
  ) {
    throw new Error(`Cloud snapshot record ${String(entry.record_id)} has invalid channel "${String(meta.channel)}"`)
  }
  const publish = meta.publish === undefined
    ? undefined
    : validatePublishTargetList(meta.publish, `cloud_page(${meta.page})`)
  return {
    group: 'guides',
    page: meta.page,
    page_url: pageUrl,
    record: expectedReceiptPath,
    ...(meta.inputs_sha256 ? { inputs_sha256: meta.inputs_sha256 as string } : {}),
    ...(meta.navigation_digest ? { navigation_digest: meta.navigation_digest as string } : {}),
    ...(meta.channel ? { channel: meta.channel as CloudFetchChannel } : {}),
    ...(publish ? { publish } : {}),
    ...(meta.last_seen_record_id !== undefined ? { last_seen_record_id: meta.last_seen_record_id as string | null } : {}),
  }
}

export function cloudSourceProjection(record: {
  source_kind?: string
  cloud_page?: CloudSnapshotMetadata
}): Record<string, unknown> {
  if (record.source_kind !== 'cloud-page') return {}
  const meta = validateCloudSnapshotRecord(record)
  return {
    source_kind: 'cloud-page',
    cloud_page: {
      group: meta.group,
      page: meta.page,
      page_url: meta.page_url,
      record: meta.record,
      ...(meta.inputs_sha256 ? { inputs_sha256: meta.inputs_sha256 } : {}),
      ...(meta.navigation_digest ? { navigation_digest: meta.navigation_digest } : {}),
      ...(meta.channel ? { channel: meta.channel } : {}),
      ...(meta.publish ? { publish: meta.publish } : {}),
    },
  }
}

export function activeCloudTokens(active: ActiveCloudRegistry | null | undefined): Map<string, ActiveCloudPage> {
  const byToken = new Map<string, ActiveCloudPage>()
  for (const entry of active?.pages || []) {
    for (const alias of entry.feishu_aliases || []) {
      if (!byToken.has(alias)) byToken.set(alias, entry)
    }
    if (entry.feishu_doc_token && !byToken.has(entry.feishu_doc_token)) {
      byToken.set(entry.feishu_doc_token, entry)
    }
  }
  return byToken
}

export function sha256Canonical(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}
