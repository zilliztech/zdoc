import type { CloudManual } from '../types'
import {
  devOutputPathForTarget,
  manualForCloudTarget,
  targetForCloudManual,
} from './receipt'
import {
  CLOUD_ACTIVE_SCHEMA_VERSION,
  CLOUD_GROUP,
  CLOUD_LOCALE,
  activeCloudTokens,
  classifyCloudSourceRoute,
  isCloudDocsUrl,
  normalizeCloudSlugPath,
  sha256Canonical,
  tryNormalizeCloudSlugPath,
  type ActiveCloudPage,
  type ActiveCloudRegistry,
  type CloudFetchChannel,
  type CloudPublishTarget,
  type CloudRouteErrorCode,
  type CloudSnapshotMetadata,
  type CloudSourceRoute,
} from './source-state'

export type CloudRoutingErrorCode =
  | CloudRouteErrorCode
  | 'OWNERSHIP_REVERTED'
  | 'OWNERSHIP_WRITE_DENIED'
  | 'CLOUD_FEISHU_DUPLICATE'
  | 'CLOUD_PENDING_ALIAS_CONFLICT'

export interface CloudRoutingError {
  code: CloudRoutingErrorCode
  message: string
  record_id?: string
  page?: string
  page_url?: string
  conflicting_record_id?: string
  conflicting_page?: string
  conflicting_page_url?: string
  path?: string
}

export interface CloudRoutingRecordInput {
  record_id: string
  table_id?: string | null
  placement_type?: string | null
  doc_link?: string | null
  doc_token?: string | null
  slug?: string | null
  page_url?: string | null
  targets?: string[]
  channel?: CloudFetchChannel
}

export interface CloudResolvedRecordEntry {
  record_id: string
  page_url: string
  route: CloudSourceRoute
  publish: CloudPublishTarget[]
  effective_targets: string[]
  output_paths: string[]
  channel: CloudFetchChannel
}

export interface CloudRoutingContext {
  site: string
  recordsById: Map<string, CloudResolvedRecordEntry>
  recordsByPageUrl: Map<string, CloudResolvedRecordEntry>
  active: ActiveCloudRegistry
  activeByPageUrl: Map<string, ActiveCloudPage>
  aliasesByToken: Map<string, string>
  claimedOutputPaths: Map<string, { page: string; page_url: string }>
  cloudInputsByPageUrl: Map<string, CloudSnapshotMetadata>
  errors: CloudRoutingError[]
}

export function normalizeCloudPageUrl(value: unknown): string {
  return normalizeCloudSlugPath(value, 'page_url')
}

export function tryNormalizeCloudPageUrl(value: unknown): string | null {
  return tryNormalizeCloudSlugPath(value)
}

export function effectiveTargetsForCloudPublish(publish: ReadonlyArray<CloudPublishTarget>): string[] {
  const targets = new Set<string>()
  for (const item of publish) {
    targets.add(targetForCloudManual(item.manual))
  }
  return [...targets].sort()
}

export function outputPathsForCloudPublish(publish: ReadonlyArray<CloudPublishTarget>): string[] {
  return publish.map(item => devOutputPathForTarget(item.manual, item.path)).sort()
}

export function extractSlugFromCloudOutputPath(filePath: string): string | null {
  if (typeof filePath !== 'string') return null
  const prefixes = ['content/en/guides/', 'content/en/byoc/']
  for (const prefix of prefixes) {
    if (filePath.startsWith(prefix) && filePath.endsWith('.md')) {
      return filePath.slice(prefix.length, -'.md'.length)
    }
  }
  return null
}

function collectClaimedOutputs(
  active: ActiveCloudRegistry | null | undefined,
  extraClaimed?: Map<string, { page: string; page_url: string }> | ReadonlyArray<{ path: string; page: string; page_url: string }>,
): Map<string, { page: string; page_url: string }> {
  const claimed = new Map<string, { page: string; page_url: string }>()
  for (const entry of active?.pages || []) {
    for (const out of entry.outputs || []) {
      const diskPath = devOutputPathForTarget(out.manual, out.path)
      if (!claimed.has(diskPath)) {
        claimed.set(diskPath, { page: entry.page, page_url: entry.page_url })
      }
    }
  }
  if (extraClaimed instanceof Map) {
    for (const [diskPath, owner] of extraClaimed.entries()) {
      claimed.set(diskPath, owner)
    }
  } else if (Array.isArray(extraClaimed)) {
    for (const item of extraClaimed) {
      claimed.set(item.path, { page: item.page, page_url: item.page_url })
    }
  }
  return claimed
}

function recordManualsFromTargets(targets: ReadonlyArray<string> | undefined): CloudManual[] {
  if (!targets || targets.length === 0) return ['guides', 'guides-byoc']
  const manuals = new Set<CloudManual>()
  for (const target of targets) {
    const manual = manualForCloudTarget(target)
    if (manual) manuals.add(manual)
  }
  return [...manuals]
}

export function createCloudRoutingContext(input: {
  site?: string
  records: ReadonlyArray<CloudRoutingRecordInput>
  availablePages?: ReadonlySet<string> | readonly string[]
  active?: ActiveCloudRegistry | null
  publishByPageId?: Map<string, CloudPublishTarget[]>
  cloudInputsByPageUrl?: Map<string, CloudSnapshotMetadata>
  claimedOutputPaths?:
    | Map<string, { page: string; page_url: string }>
    | ReadonlyArray<{ path: string; page: string; page_url: string }>
  pendingLegacyAliases?: ReadonlyMap<string, string>
  pendingLegacyAliasConflicts?: ReadonlyArray<{ token: string; page_urls: string[] }>
}): CloudRoutingContext {
  const site = input.site || 'en'
  const active: ActiveCloudRegistry = input.active || {
    schema_version: CLOUD_ACTIVE_SCHEMA_VERSION,
    locale: CLOUD_LOCALE,
    group: CLOUD_GROUP,
    pages: [],
  }
  const activeByPageUrl = new Map<string, ActiveCloudPage>()
  for (const page of active.pages) {
    activeByPageUrl.set(page.page_url, page)
  }

  const aliasesByToken = new Map<string, string>()
  for (const [token, entry] of activeCloudTokens(active).entries()) {
    aliasesByToken.set(token, entry.page_url)
  }

  const claimedOutputPaths = collectClaimedOutputs(active, input.claimedOutputPaths)
  const recordsById = new Map<string, CloudResolvedRecordEntry>()
  const recordsByPageUrl = new Map<string, CloudResolvedRecordEntry>()
  const cloudInputsByPageUrl = new Map<string, CloudSnapshotMetadata>(input.cloudInputsByPageUrl || [])
  const errors: CloudRoutingError[] = []

  // Cut-over bootstrap: a cloud page that is pinned on master but not yet activated
  // owns its legacy Feishu token only through this pending alias map, so sibling ref
  // records keep resolving until the activation run writes the active registry.
  for (const conflict of input.pendingLegacyAliasConflicts || []) {
    errors.push({
      code: 'CLOUD_PENDING_ALIAS_CONFLICT',
      message: `Pinned page.yaml legacy_feishu.doc_token "${conflict.token}" is claimed by multiple cloud pages (${conflict.page_urls.join(', ')})`,
      page: conflict.token,
      page_url: conflict.page_urls[0],
    })
  }
  for (const [token, pageUrl] of input.pendingLegacyAliases || []) {
    const existing = aliasesByToken.get(token)
    if (existing && existing !== pageUrl) {
      errors.push({
        code: 'CLOUD_PENDING_ALIAS_CONFLICT',
        message: `Pending legacy alias "${token}" (${pageUrl}) conflicts with existing alias owner (${existing})`,
        page: token,
        page_url: pageUrl,
        conflicting_page: existing,
      })
      continue
    }
    if (!existing) aliasesByToken.set(token, pageUrl)
  }

  interface CanonicalOwnerInfo {
    kind: 'cloud-page' | 'feishu'
    record_id: string
    page?: string
    page_url: string
    slug: string | null
    manuals: CloudManual[]
    output_paths: string[]
  }

  const canonicalCloudEntries: CanonicalOwnerInfo[] = []
  const canonicalFeishuEntries: CanonicalOwnerInfo[] = []
  const resolvedRowsById = new Map<string, CloudResolvedRecordEntry>()

  for (const record of input.records) {
    const placement = record.placement_type || 'canonical'
    const route = classifyCloudSourceRoute(record.doc_link || '', {
      site,
      availablePages: input.availablePages,
    })
    const normalizedPageUrl = tryNormalizeCloudPageUrl(record.page_url) || ''

    if (placement === 'canonical' && route.kind === 'invalid') {
      if (isCloudDocsUrl(record.doc_link) || (normalizedPageUrl && activeByPageUrl.has(normalizedPageUrl))) {
        errors.push({
          code: route.code,
          message: `${route.message} (record ${record.record_id})`,
          record_id: record.record_id,
          ...(route.page ? { page: route.page } : {}),
          ...(normalizedPageUrl ? { page_url: normalizedPageUrl } : {}),
        })
      }
    }

    if (placement === 'canonical' && normalizedPageUrl && activeByPageUrl.has(normalizedPageUrl)) {
      const activeEntry = activeByPageUrl.get(normalizedPageUrl)!
      if (route.kind === 'feishu') {
        errors.push({
          code: 'OWNERSHIP_REVERTED',
          message: `Active cloud page "${activeEntry.page}" (${normalizedPageUrl}) was reverted to a Feishu link in record ${record.record_id}`,
          record_id: record.record_id,
          page: activeEntry.page,
          page_url: normalizedPageUrl,
        })
      } else if (route.kind === 'cloud-page' && route.page !== activeEntry.page) {
        errors.push({
          code: 'OWNERSHIP_REVERTED',
          message: `Active cloud page "${normalizedPageUrl}" is bound to "${activeEntry.page}", not "${route.page}" (record ${record.record_id})`,
          record_id: record.record_id,
          page: route.page,
          page_url: normalizedPageUrl,
          conflicting_page: activeEntry.page,
        })
      }
    }

    let publish: CloudPublishTarget[] = []
    if (route.kind === 'cloud-page') {
      publish = input.publishByPageId?.get(route.page)
        || (normalizedPageUrl ? cloudInputsByPageUrl.get(normalizedPageUrl)?.publish : undefined)
        || []
    }
    const effectiveTargets = route.kind === 'cloud-page'
      ? effectiveTargetsForCloudPublish(publish)
      : [...(record.targets || [])]
    const outputPaths = route.kind === 'cloud-page'
      ? outputPathsForCloudPublish(publish)
      : []

    const resolved: CloudResolvedRecordEntry = {
      record_id: record.record_id,
      page_url: normalizedPageUrl,
      route,
      publish,
      effective_targets: effectiveTargets,
      output_paths: outputPaths,
      channel: record.channel || 'current',
    }
    recordsById.set(record.record_id, resolved)
    resolvedRowsById.set(record.record_id, resolved)
    if (normalizedPageUrl && !recordsByPageUrl.has(normalizedPageUrl)) {
      recordsByPageUrl.set(normalizedPageUrl, resolved)
    }

    if (placement !== 'canonical') continue

    if (route.kind === 'cloud-page') {
      for (const diskPath of outputPaths) {
        if (!claimedOutputPaths.has(diskPath)) {
          claimedOutputPaths.set(diskPath, {
            page: route.page,
            page_url: normalizedPageUrl || route.page,
          })
        }
      }
      canonicalCloudEntries.push({
        kind: 'cloud-page',
        record_id: record.record_id,
        page: route.page,
        page_url: normalizedPageUrl,
        slug: route.page,
        manuals: publish.map(p => p.manual),
        output_paths: outputPaths,
      })
    } else if (route.kind === 'feishu') {
      const feishuManuals = recordManualsFromTargets(record.targets)
      const feishuOutputs = normalizedPageUrl
        ? feishuManuals.map(manual => devOutputPathForTarget(manual, normalizedPageUrl))
        : []
      canonicalFeishuEntries.push({
        kind: 'feishu',
        record_id: record.record_id,
        page_url: normalizedPageUrl,
        slug: tryNormalizeCloudSlugPath(record.slug),
        manuals: feishuManuals,
        output_paths: feishuOutputs,
      })
    }
  }

  // Dual-source conflict checks (cloud vs cloud, cloud vs feishu)
  const seenDuplicatePairs = new Set<string>()
  const pushDuplicate = (left: CanonicalOwnerInfo, right: CanonicalOwnerInfo, reason: string, conflictPath?: string) => {
    const pairKey = [left.record_id, right.record_id, reason, conflictPath || ''].sort().join('|')
    if (seenDuplicatePairs.has(pairKey)) return
    seenDuplicatePairs.add(pairKey)
    errors.push({
      code: 'CLOUD_FEISHU_DUPLICATE',
      message: `Duplicate ownership (${reason}) between cloud page "${left.page || left.record_id}" (${left.record_id}, page_url=${left.page_url || 'none'}) and ${right.kind} "${right.page || right.record_id}" (${right.record_id}, page_url=${right.page_url || 'none'})${conflictPath ? ` at ${conflictPath}` : ''}`,
      record_id: left.record_id,
      ...(left.page ? { page: left.page } : {}),
      ...(left.page_url ? { page_url: left.page_url } : {}),
      conflicting_record_id: right.record_id,
      ...(right.page ? { conflicting_page: right.page } : {}),
      ...(right.page_url ? { conflicting_page_url: right.page_url } : {}),
      ...(conflictPath ? { path: conflictPath } : {}),
    })
  }

  for (let i = 0; i < canonicalCloudEntries.length; i += 1) {
    const left = canonicalCloudEntries[i]
    for (let j = i + 1; j < canonicalCloudEntries.length; j += 1) {
      const right = canonicalCloudEntries[j]
      if (left.page && right.page && left.page === right.page) {
        pushDuplicate(left, right, 'page_id')
      } else if (left.page_url && right.page_url && left.page_url === right.page_url) {
        pushDuplicate(left, right, 'page_url')
      }
      const rightOutputs = new Set(right.output_paths)
      for (const p of left.output_paths) {
        if (rightOutputs.has(p)) {
          pushDuplicate(left, right, 'publish_path', p)
        }
      }
      if (left.slug && right.slug && left.slug === right.slug) {
        const rightManualSet = new Set(right.manuals)
        if (left.manuals.some(manual => rightManualSet.has(manual))) {
          pushDuplicate(left, right, 'slug')
        }
      }
    }

    for (const right of canonicalFeishuEntries) {
      if (left.page_url && right.page_url && left.page_url === right.page_url) {
        pushDuplicate(left, right, 'page_url')
      }
      const rightOutputs = new Set(right.output_paths)
      for (const p of left.output_paths) {
        if (rightOutputs.has(p)) {
          pushDuplicate(left, right, 'publish_path', p)
        }
      }
      if (left.slug && right.slug && left.slug === right.slug) {
        const rightManualSet = new Set(right.manuals)
        if (left.manuals.some(manual => rightManualSet.has(manual))) {
          pushDuplicate(left, right, 'slug')
        }
      }
      if (left.slug && right.slug && left.slug === right.slug) {
        const rightManualSet = new Set(right.manuals)
        if (left.manuals.some(manual => rightManualSet.has(manual))) {
          pushDuplicate(left, right, 'slug')
        }
      }
    }
  }

  return {
    site,
    recordsById,
    recordsByPageUrl,
    active,
    activeByPageUrl,
    aliasesByToken,
    claimedOutputPaths,
    cloudInputsByPageUrl,
    errors,
  }
}

export interface FeishuWriteOwnershipCheckInput {
  pageUrl?: string | null
  token?: string | null
  existingFrontMatterToken?: string | null
  outputPaths?: ReadonlyArray<string>
  active?: ActiveCloudRegistry | null
  claimedOutputPaths?: Map<string, { page: string; page_url: string }>
}

export interface FeishuWriteOwnershipCheckResult {
  allowed: boolean
  code?: 'OWNERSHIP_WRITE_DENIED'
  message?: string
  page?: string
  page_url?: string
  path?: string
}

export function checkCloudFeishuWriteOwnership(
  input: FeishuWriteOwnershipCheckInput,
): FeishuWriteOwnershipCheckResult {
  const active = input.active || {
    schema_version: CLOUD_ACTIVE_SCHEMA_VERSION,
    locale: CLOUD_LOCALE,
    group: CLOUD_GROUP,
    pages: [],
  }
  const activeByPageUrl = new Map(active.pages.map(page => [page.page_url, page]))
  const tokens = activeCloudTokens(active)
  const claimed = collectClaimedOutputs(active, input.claimedOutputPaths)

  const normalizedUrl = tryNormalizeCloudPageUrl(input.pageUrl)
  if (normalizedUrl && activeByPageUrl.has(normalizedUrl)) {
    const owner = activeByPageUrl.get(normalizedUrl)!
    return {
      allowed: false,
      code: 'OWNERSHIP_WRITE_DENIED',
      message: `Feishu writer/reconciler cannot write active cloud page "${owner.page}" (${normalizedUrl})`,
      page: owner.page,
      page_url: owner.page_url,
    }
  }

  for (const candidateToken of [input.token, input.existingFrontMatterToken]) {
    if (!candidateToken) continue
    if (tokens.has(candidateToken)) {
      const owner = tokens.get(candidateToken)!
      return {
        allowed: false,
        code: 'OWNERSHIP_WRITE_DENIED',
        message: `Feishu token "${candidateToken}" is owned by active cloud page "${owner.page}" (${owner.page_url})`,
        page: owner.page,
        page_url: owner.page_url,
      }
    }
    if (candidateToken.startsWith('cloud-')) {
      return {
        allowed: false,
        code: 'OWNERSHIP_WRITE_DENIED',
        message: `Existing front matter token "${candidateToken}" belongs to a cloud-owned page`,
        page: candidateToken.slice('cloud-'.length),
      }
    }
  }

  for (const outputPath of input.outputPaths || []) {
    if (claimed.has(outputPath)) {
      const owner = claimed.get(outputPath)!
      return {
        allowed: false,
        code: 'OWNERSHIP_WRITE_DENIED',
        message: `Output path "${outputPath}" is claimed by cloud page "${owner.page}" (${owner.page_url})`,
        page: owner.page,
        page_url: owner.page_url,
        path: outputPath,
      }
    }
  }

  return { allowed: true }
}

export function assertCloudFeishuWriteAllowed(input: FeishuWriteOwnershipCheckInput): void {
  const result = checkCloudFeishuWriteOwnership(input)
  if (!result.allowed) {
    const message = result.message || 'Feishu write denied by cloud page ownership guard'
    const error = new Error(message.startsWith(`${result.code}:`) ? message : `${result.code}: ${message}`) as Error & {
      code?: string
      page?: string
      page_url?: string
      path?: string
    }
    error.code = result.code
    if (result.page) error.page = result.page
    if (result.page_url) error.page_url = result.page_url
    if (result.path) error.path = result.path
    throw error
  }
}

export function computeNextCloudActiveRegistry(input: {
  previousActive?: ActiveCloudRegistry | null
  previousRecords?: ReadonlyArray<{
    record_id?: string
    page_url?: string | null
    doc_token?: string | null
    node_token?: string | null
    origin_node_token?: string | null
    obj_token?: string | null
  }>
  entries: ReadonlyArray<{
    page_url: string
    page: string
    record_id?: string | null
    legacy_feishu_doc_token?: string | null
    extra_aliases?: ReadonlyArray<string>
    anchors?: Record<string, string>
    publish?: CloudPublishTarget[]
  }>
}): ActiveCloudRegistry {
  const previousByUrl = new Map<string, ActiveCloudPage>()
  for (const page of input.previousActive?.pages || []) {
    previousByUrl.set(page.page_url, page)
  }
  const previousRecordByUrl = new Map<string, NonNullable<typeof input.previousRecords>[number]>()
  for (const prev of input.previousRecords || []) {
    const url = tryNormalizeCloudPageUrl(prev.page_url)
    if (url && !previousRecordByUrl.has(url)) {
      previousRecordByUrl.set(url, prev)
    }
  }

  const nextByUrl = new Map<string, ActiveCloudPage>()
  for (const item of input.entries) {
    const pageUrl = normalizeCloudPageUrl(item.page_url)
    const prevActive = previousByUrl.get(pageUrl)
    const prevRecord = previousRecordByUrl.get(pageUrl)
    const docToken =
      item.legacy_feishu_doc_token ||
      prevActive?.feishu_doc_token ||
      prevRecord?.doc_token ||
      null
    const aliasSet = new Set<string>(prevActive?.feishu_aliases || [])
    if (docToken) aliasSet.add(docToken)
    for (const token of [
      prevRecord?.doc_token,
      prevRecord?.node_token,
      prevRecord?.origin_node_token,
      prevRecord?.obj_token,
      ...(item.extra_aliases || []),
    ]) {
      if (typeof token === 'string' && token.trim()) {
        aliasSet.add(token.trim())
      }
    }
    const anchors: Record<string, string> = {
      ...(prevActive?.anchors || {}),
      ...(item.anchors || {}),
    }
    const outputs = item.publish || prevActive?.outputs
    nextByUrl.set(pageUrl, {
      page_url: pageUrl,
      page: item.page,
      feishu_doc_token: docToken,
      feishu_aliases: [...aliasSet].sort(),
      anchors,
      last_seen_record_id: item.record_id ?? prevActive?.last_seen_record_id ?? prevRecord?.record_id ?? null,
      record: `generated/en/manifests/cloud-pages/guides/${item.page}.json`,
      ...(outputs ? { outputs } : {}),
    })
  }

  return {
    schema_version: CLOUD_ACTIVE_SCHEMA_VERSION,
    locale: CLOUD_LOCALE,
    group: CLOUD_GROUP,
    pages: [...nextByUrl.values()].sort((a, b) => a.page_url.localeCompare(b.page_url)),
  }
}

export function cloudNavigationDigest(navigation: {
  title?: string | null
  slug?: string | null
  sidebar_label?: string | null
  sidebar_position?: number | null
  channel?: CloudFetchChannel
  parent_page_url?: string | null
}): string {
  return sha256Canonical({
    title: navigation.title || null,
    slug: navigation.slug || null,
    sidebar_label: navigation.sidebar_label ?? null,
    sidebar_position: navigation.sidebar_position ?? null,
    channel: navigation.channel || 'current',
    parent_page_url: navigation.parent_page_url || null,
  })
}
