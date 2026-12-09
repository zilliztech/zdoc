import slugify from 'slugify'
import { analysisMarkdown } from '../../shared-docs/core/links/anchors.ts'
import { collectReferences } from '../../shared-docs/core/links/references.ts'
import type { CloudDocsError, CloudManual, DiagnosticContext } from './types.ts'
import { cloudError } from './types.ts'

const FEISHU_DOC_URL_RE =
  /^https?:\/\/(?:[a-z0-9-]+\.)?(?:feishu\.cn|larksuite\.com|larkoffice\.com)\/(?:wiki|doc|docs|docx)\/([A-Za-z0-9_-]+)(?:[/?][^#]*)?(?:#(.*))?$/iu
const FEISHU_ANY_HOST_URL_RE =
  /^https?:\/\/(?:[a-z0-9-]+\.)?(?:feishu\.cn|larksuite\.com|larkoffice\.com)(?:\/[^\s)>\]"']*)?$/iu
const BARE_FEISHU_URL_RE =
  /https?:\/\/(?:[a-z0-9-]+\.)?(?:feishu\.cn|larksuite\.com|larkoffice\.com)\/(?:wiki|doc|docs|docx)\/([A-Za-z0-9_-]+)(?:[/?#][^\s)>\]"']*)?/giu
const FEISHU_BLOCK_ID_RE = /^(?:dox[A-Za-z0-9]{10,}|(?=.*[A-Z])(?=.*\d)[A-Za-z0-9]{20,})$/u
const PUBLIC_FEISHU_PLATFORM_HOSTS = new Set([
  'open.feishu.cn',
  'open.larksuite.com',
  'open.larkoffice.com',
  'www.feishu.cn',
  'www.larksuite.com',
  'www.larkoffice.com',
])

function isPublicFeishuPlatformUrl(rawUrl: string): boolean {
  if (FEISHU_DOC_URL_RE.test(rawUrl)) return false
  try {
    const parsed = new URL(rawUrl)
    return PUBLIC_FEISHU_PLATFORM_HOSTS.has(parsed.hostname.toLowerCase())
  } catch {
    return false
  }
}

export interface FeishuSnapshotRecordInput {
  record_id?: string
  title?: string
  slug?: string
  placement_type?: string
  doc_token?: string | null
  node_token?: string | null
  origin_node_token?: string | null
  obj_token?: string | null
  doc_link?: string | null
  source_kind?: string
  shared_page?: {
    group?: string
    page?: string
  } | null
  publish_targets?: readonly string[]
  output_paths?: readonly string[]
  anchors?: Readonly<Record<string, string>>
  block_anchors?: Readonly<Record<string, string>>
}

export interface FeishuSnapshotInput {
  schema_version?: number
  manual?: string
  records?: readonly FeishuSnapshotRecordInput[]
  navigation_records?: readonly FeishuSnapshotRecordInput[]
}

export interface ActivePageAliasInput {
  page: string
  record?: string
  feishu_token?: string
  feishu_aliases?: readonly string[]
  anchors?: Readonly<Record<string, string>>
}

export interface LinkOverrideEntry {
  target: string
  anchors?: Record<string, string>
}

export interface FeishuLinkTarget {
  pageId: string
  slug: string
  publishTargets: string[]
  blockAnchors: Map<string, string>
  knownAnchors?: ReadonlySet<string>
}

export interface FeishuLinkIndex {
  byToken: Map<string, FeishuLinkTarget>
  byPageId: Map<string, FeishuLinkTarget>
  overridesByToken: Map<string, LinkOverrideEntry>
  overridesByUrl: Map<string, LinkOverrideEntry>
}

export interface RewrittenFeishuLink {
  line: number
  originalUrl: string
  rewrittenUrl: string
  token: string | null
  anchor?: string
}

export interface RewriteFeishuLinksResult {
  markdown: string
  rewrites: RewrittenFeishuLink[]
  errors: CloudDocsError[]
}

function safeDecodeFragment(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function extractFeishuDocToken(rawUrl: string): string | null {
  const trimmed = rawUrl.trim()
  const match = FEISHU_DOC_URL_RE.exec(trimmed)
  if (match) return match[1]
  try {
    const parsed = new URL(trimmed)
    const host = parsed.hostname.toLowerCase()
    if (/(?:^|\.)(?:feishu\.cn|larksuite\.com|larkoffice\.com)$/.test(host)) {
      const segments = parsed.pathname.split('/').filter(Boolean)
      return segments.at(-1) ?? null
    }
  } catch {
    return null
  }
  return null
}

export function collectRecordTokenAliases(record: FeishuSnapshotRecordInput): string[] {
  const fromLink = record.doc_link ? extractFeishuDocToken(record.doc_link) : null
  const raw = [
    record.doc_token,
    record.node_token,
    record.origin_node_token,
    record.obj_token,
    fromLink,
  ]
  const seen = new Set<string>()
  for (const candidate of raw) {
    if (typeof candidate === 'string' && candidate.trim()) {
      seen.add(candidate.trim())
    }
  }
  return [...seen]
}

function deriveSlug(record: FeishuSnapshotRecordInput): string | null {
  if (record.source_kind === 'shared-page' && record.shared_page?.page) {
    return record.shared_page.page
  }
  if (typeof record.slug === 'string' && record.slug.trim()) {
    return record.slug.trim().replace(/^\/+/, '')
  }
  if (typeof record.title === 'string' && record.title.trim()) {
    const computed = slugify(record.title.trim(), { lower: true, strict: true })
    return computed || null
  }
  return null
}

function normalizePublishTargets(targets: readonly string[] | undefined): string[] {
  return (targets ?? []).map(t => t.trim().toLowerCase()).filter(Boolean)
}

export function parseLinkOverridesJson(
  jsonText: string,
  fileLabel = 'link-overrides.json',
): {
  byToken: Map<string, LinkOverrideEntry>
  byUrl: Map<string, LinkOverrideEntry>
} {
  let raw: unknown
  try {
    raw = JSON.parse(jsonText)
  } catch (error) {
    throw new Error(
      `Invalid JSON in ${fileLabel}: ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  const byToken = new Map<string, LinkOverrideEntry>()
  const byUrl = new Map<string, LinkOverrideEntry>()

  const registerEntry = (
    keyOrToken: string | undefined,
    sourceUrl: string | undefined,
    target: string,
    anchors?: Record<string, string>,
  ) => {
    const entry: LinkOverrideEntry = {
      target,
      ...(anchors ? { anchors } : {}),
    }
    if (sourceUrl) {
      byUrl.set(sourceUrl.split('#')[0], entry)
      const tokenFromUrl = extractFeishuDocToken(sourceUrl)
      if (tokenFromUrl && !byToken.has(tokenFromUrl)) {
        byToken.set(tokenFromUrl, entry)
      }
    }
    if (keyOrToken) {
      if (/^https?:\/\//i.test(keyOrToken)) {
        byUrl.set(keyOrToken.split('#')[0], entry)
        const tokenFromUrl = extractFeishuDocToken(keyOrToken)
        if (tokenFromUrl) byToken.set(tokenFromUrl, entry)
      } else {
        byToken.set(keyOrToken, entry)
      }
    }
  }

  const validateAnchorMap = (anchors: unknown): Record<string, string> | undefined => {
    if (anchors === undefined) return undefined
    if (!anchors || typeof anchors !== 'object' || Array.isArray(anchors)) {
      throw new Error(`Invalid anchors map in ${fileLabel}: expected object`)
    }
    const result: Record<string, string> = {}
    for (const [blockId, slug] of Object.entries(anchors)) {
      if (typeof slug !== 'string' || !slug.trim()) {
        throw new Error(`Invalid anchor target for "${blockId}" in ${fileLabel}`)
      }
      result[blockId] = slug.trim()
    }
    return result
  }

  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { replacements?: unknown }).replacements)
      ? ((raw as { replacements: unknown[] }).replacements)
      : null

  if (list) {
    for (const item of list) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error(`Invalid replacement entry in ${fileLabel}`)
      }
      const rec = item as Record<string, unknown>
      const target =
        typeof rec.target === 'string'
          ? rec.target
          : typeof rec.replacement_url === 'string'
            ? rec.replacement_url
            : typeof rec.target_url === 'string'
              ? rec.target_url
              : typeof rec.url === 'string'
                ? rec.url
                : typeof rec.slug === 'string'
                  ? `./${rec.slug.replace(/^\/+/, '')}`
                  : undefined
      if (!target || !target.trim()) {
        throw new Error(`Link override entry in ${fileLabel} is missing target/replacement_url`)
      }
      const token =
        typeof rec.source_token === 'string'
          ? rec.source_token
          : typeof rec.token === 'string'
            ? rec.token
            : typeof rec.old_token === 'string'
              ? rec.old_token
              : undefined
      const sourceUrl =
        typeof rec.source_url === 'string'
          ? rec.source_url
          : typeof rec.source === 'string' && /^https?:\/\//i.test(rec.source)
            ? rec.source
            : undefined
      const anchors = validateAnchorMap(rec.anchors ?? rec.anchor_map)
      registerEntry(token, sourceUrl, target.trim(), anchors)
    }
    return { byToken, byUrl }
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`${fileLabel} must be a JSON object or array`)
  }

  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') {
      if (!value.trim()) throw new Error(`Empty link override target for "${key}" in ${fileLabel}`)
      registerEntry(key, undefined, value.trim())
      continue
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const rec = value as Record<string, unknown>
      const target =
        typeof rec.target === 'string'
          ? rec.target
          : typeof rec.replacement_url === 'string'
            ? rec.replacement_url
            : typeof rec.target_url === 'string'
              ? rec.target_url
              : typeof rec.url === 'string'
                ? rec.url
                : typeof rec.slug === 'string'
                  ? `./${rec.slug.replace(/^\/+/, '')}`
                  : undefined
      if (!target || !target.trim()) {
        throw new Error(`Link override for "${key}" in ${fileLabel} is missing target`)
      }
      const anchors = validateAnchorMap(rec.anchors ?? rec.anchor_map)
      registerEntry(key, undefined, target.trim(), anchors)
      continue
    }
    throw new Error(`Invalid link override value for "${key}" in ${fileLabel}`)
  }

  return { byToken, byUrl }
}

export function buildFeishuLinkIndex(input: {
  snapshot: FeishuSnapshotInput
  activePages?: readonly ActivePageAliasInput[]
  linkOverrides?: {
    byToken: ReadonlyMap<string, LinkOverrideEntry>
    byUrl: ReadonlyMap<string, LinkOverrideEntry>
  }
  knownAnchorsByPageId?: ReadonlyMap<string, ReadonlySet<string>>
}): FeishuLinkIndex {
  const byToken = new Map<string, FeishuLinkTarget>()
  const byPageId = new Map<string, FeishuLinkTarget>()

  const navByRecordId = new Map<string, FeishuSnapshotRecordInput>()
  for (const nav of input.snapshot.navigation_records ?? []) {
    if (nav.record_id) navByRecordId.set(nav.record_id, nav)
  }

  const registerRecord = (record: FeishuSnapshotRecordInput) => {
    const nav = record.record_id ? navByRecordId.get(record.record_id) : undefined
    const slug = deriveSlug(record) ?? (nav ? deriveSlug(nav) : null)
    if (!slug) return
    const pageId = record.shared_page?.page || slug

    let target = byPageId.get(pageId)
    if (!target) {
      target = {
        pageId,
        slug,
        publishTargets: normalizePublishTargets(record.publish_targets ?? nav?.publish_targets),
        blockAnchors: new Map<string, string>(),
        ...(input.knownAnchorsByPageId?.has(pageId)
          ? { knownAnchors: input.knownAnchorsByPageId.get(pageId) }
          : {}),
      }
      byPageId.set(pageId, target)
    } else if (target.publishTargets.length === 0) {
      target.publishTargets = normalizePublishTargets(record.publish_targets ?? nav?.publish_targets)
    }

    for (const [blockId, headingSlug] of Object.entries(record.block_anchors ?? record.anchors ?? {})) {
      if (blockId && headingSlug) {
        target.blockAnchors.set(blockId, headingSlug)
      }
    }

    const aliases = [
      ...collectRecordTokenAliases(record),
      ...(nav ? collectRecordTokenAliases(nav) : []),
    ]
    for (const alias of aliases) {
      if (!byToken.has(alias)) {
        byToken.set(alias, target)
      }
    }
  }

  for (const record of input.snapshot.records ?? []) {
    registerRecord(record)
  }
  for (const nav of input.snapshot.navigation_records ?? []) {
    if (nav.placement_type === 'canonical' || nav.doc_token) {
      registerRecord(nav)
    }
  }

  for (const active of input.activePages ?? []) {
    const existing = byPageId.get(active.page)
    const target: FeishuLinkTarget = existing ?? {
      pageId: active.page,
      slug: active.page,
      publishTargets: [],
      blockAnchors: new Map<string, string>(),
      ...(input.knownAnchorsByPageId?.has(active.page)
        ? { knownAnchors: input.knownAnchorsByPageId.get(active.page) }
        : {}),
    }
    if (!existing) byPageId.set(active.page, target)

    for (const [blockId, headingSlug] of Object.entries(active.anchors ?? {})) {
      if (blockId && headingSlug) {
        target.blockAnchors.set(blockId, headingSlug)
      }
    }
    const tokens = [active.feishu_token, ...(active.feishu_aliases ?? [])].filter(
      (t): t is string => typeof t === 'string' && t.trim().length > 0,
    )
    for (const token of tokens) {
      if (!byToken.has(token)) {
        byToken.set(token, target)
      }
    }
  }

  return {
    byToken,
    byPageId,
    overridesByToken: new Map(input.linkOverrides?.byToken ?? []),
    overridesByUrl: new Map(input.linkOverrides?.byUrl ?? []),
  }
}

function chooseSiteTargetPath(
  target: FeishuLinkTarget,
  currentManuals: readonly CloudManual[],
): string {
  const hasSaas = target.publishTargets.includes('zilliz.saas')
  const hasPaas = target.publishTargets.includes('zilliz.paas')
  const currentHasSaas = currentManuals.includes('guides')
  const currentHasPaas = currentManuals.includes('guides-byoc')

  if (hasPaas && !hasSaas && currentHasSaas) {
    return `/docs/byoc/${target.slug}`
  }
  if (hasSaas && !hasPaas && currentHasPaas) {
    return `/docs/${target.slug}`
  }
  return `./${target.slug}`
}

function maskInlineCodeRanges(masked: string): string {
  const chars = [...masked]
  for (let i = 0; i < chars.length; i += 1) {
    if (chars[i] !== '`') continue
    let runLen = 1
    while (chars[i + runLen] === '`') runLen += 1
    let close = -1
    for (let j = i + runLen; j < chars.length; j += 1) {
      if (chars[j] !== '`') continue
      let closeLen = 1
      while (chars[j + closeLen] === '`') closeLen += 1
      if (closeLen === runLen) {
        close = j + closeLen
        break
      }
      j += closeLen - 1
    }
    if (close >= 0) {
      for (let k = i; k < close; k += 1) {
        if (chars[k] !== '\n' && chars[k] !== '\r') chars[k] = ' '
      }
      i = close - 1
    }
  }
  return chars.join('')
}

function lineNumberAtOffset(text: string, offset: number): number {
  let line = 1
  for (let i = 0; i < offset && i < text.length; i += 1) {
    if (text[i] === '\n') line += 1
  }
  return line
}

export function rewriteFeishuLinks(input: {
  markdown: string
  currentPageId: string
  currentManuals: readonly CloudManual[]
  index: FeishuLinkIndex
  context?: DiagnosticContext
}): RewriteFeishuLinksResult {
  const normalized = input.markdown.replace(/\r\n|\r/g, '\n')
  const errors: CloudDocsError[] = []
  const rewrites: RewrittenFeishuLink[] = []
  const edits: { start: number; end: number; replacement: string }[] = []
  const coveredSpans: [number, number][] = []

  const resolveFeishuUrl = (
    rawUrl: string,
    line: number,
  ): { rewrittenUrl: string; token: string | null; anchor?: string } | null => {
    const trimmed = rawUrl.trim()
    const hashIdx = trimmed.indexOf('#')
    const urlWithoutHash = hashIdx >= 0 ? trimmed.slice(0, hashIdx) : trimmed
    const rawFragment = hashIdx >= 0 ? trimmed.slice(hashIdx + 1) : undefined
    const fragment =
      rawFragment !== undefined && rawFragment.length > 0
        ? safeDecodeFragment(rawFragment)
        : undefined

    const docMatch = FEISHU_DOC_URL_RE.exec(trimmed)
    const isFeishuHost =
      docMatch !== null || (FEISHU_ANY_HOST_URL_RE.test(trimmed) && !isPublicFeishuPlatformUrl(trimmed))
    const override =
      input.index.overridesByUrl.get(urlWithoutHash) ??
      (docMatch ? input.index.overridesByToken.get(docMatch[1]) : undefined)

    if (!isFeishuHost && !override) {
      return null
    }

    const token = docMatch?.[1] ?? extractFeishuDocToken(trimmed)
    const target = token ? input.index.byToken.get(token) : undefined

    if (!override && !target) {
      errors.push(
        cloudError(
          'IMPORT_UNRESOLVED_FEISHU_LINK',
          `Unresolved Feishu internal link "${trimmed}" (token: ${token ?? 'unknown'})`,
          input.context,
          line,
          { url: trimmed, token },
        ),
      )
      return null
    }

    const baseTarget = override ? override.target.split('#')[0] : chooseSiteTargetPath(target!, input.currentManuals)
    const overrideAnchor = override?.target.includes('#')
      ? override.target.slice(override.target.indexOf('#') + 1)
      : undefined

    let resolvedAnchor: string | undefined = overrideAnchor
    if (fragment) {
      const mappedFromOverride = override?.anchors?.[fragment]
      const mappedFromTarget = target?.blockAnchors.get(fragment)
      if (mappedFromOverride) {
        resolvedAnchor = mappedFromOverride
      } else if (mappedFromTarget) {
        resolvedAnchor = mappedFromTarget
      } else if (target?.knownAnchors?.has(fragment)) {
        resolvedAnchor = fragment
      } else if (
        FEISHU_BLOCK_ID_RE.test(fragment) ||
        (target?.knownAnchors !== undefined && !target.knownAnchors.has(fragment))
      ) {
        errors.push(
          cloudError(
            'IMPORT_UNRESOLVED_FEISHU_LINK',
            `Unresolved Feishu block anchor "#${fragment}" in link "${trimmed}" (token: ${token ?? 'unknown'})`,
            input.context,
            line,
            { url: trimmed, token, fragment },
          ),
        )
        return null
      } else {
        resolvedAnchor = fragment
      }
    }

    const rewrittenUrl = resolvedAnchor ? `${baseTarget}#${resolvedAnchor}` : baseTarget
    return {
      rewrittenUrl,
      token,
      ...(resolvedAnchor ? { anchor: resolvedAnchor } : {}),
    }
  }

  const { links } = collectReferences(normalized)
  for (const link of links) {
    coveredSpans.push([link.start, link.end])
    if (link.full) coveredSpans.push([link.full.start, link.full.end])
    const resolved = resolveFeishuUrl(link.url, link.line)
    if (!resolved) continue

    const isAutolink =
      link.full !== undefined &&
      normalized.slice(link.full.start, link.full.end).startsWith('<') &&
      normalized.slice(link.full.start, link.full.end).endsWith('>')

    if (isAutolink && link.full) {
      const label = resolved.rewrittenUrl.replace(/^\.\//, '')
      edits.push({
        start: link.full.start,
        end: link.full.end,
        replacement: `[${label}](${resolved.rewrittenUrl})`,
      })
    } else {
      edits.push({
        start: link.start,
        end: link.end,
        replacement: resolved.rewrittenUrl,
      })
    }
    rewrites.push({
      line: link.line,
      originalUrl: link.url,
      rewrittenUrl: resolved.rewrittenUrl,
      token: resolved.token,
      ...(resolved.anchor ? { anchor: resolved.anchor } : {}),
    })
  }

  // Catch bare Feishu doc URLs in prose outside fenced/inline code and outside parsed links
  const proseMasked = maskInlineCodeRanges(analysisMarkdown(normalized))
  for (const match of proseMasked.matchAll(BARE_FEISHU_URL_RE)) {
    const start = match.index ?? 0
    const end = start + match[0].length
    if (coveredSpans.some(([s, e]) => start >= s && end <= e)) {
      continue
    }
    const rawUrl = normalized.slice(start, end)
    const line = lineNumberAtOffset(normalized, start)
    const resolved = resolveFeishuUrl(rawUrl, line)
    if (!resolved) continue

    edits.push({
      start,
      end,
      replacement: resolved.rewrittenUrl,
    })
    rewrites.push({
      line,
      originalUrl: rawUrl,
      rewrittenUrl: resolved.rewrittenUrl,
      token: resolved.token,
      ...(resolved.anchor ? { anchor: resolved.anchor } : {}),
    })
  }

  let rewritten = normalized
  for (const edit of edits.sort((a, b) => b.start - a.start || b.end - a.end)) {
    rewritten = rewritten.slice(0, edit.start) + edit.replacement + rewritten.slice(edit.end)
  }

  return {
    markdown: rewritten,
    rewrites: rewrites.sort((a, b) => a.line - b.line || a.originalUrl.localeCompare(b.originalUrl)),
    errors,
  }
}
