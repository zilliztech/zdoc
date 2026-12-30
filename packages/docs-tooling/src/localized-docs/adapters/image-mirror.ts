import { createHash } from 'node:crypto'
import { extname } from 'node:path'
import {
  AliyunOssSharedImageUploader,
  MAX_UPLOAD_IMAGE_BYTES,
  type OssLikeClient,
} from '../../cloud-docs/adapters/image-uploader.ts'
import {
  DEFAULT_ZH_CN_IMAGE_BED_URL,
  extractImageReferences,
  FORBIDDEN_IMAGE_EXTENSIONS,
  isAmazonS3Hostname,
} from '../../cloud-docs/core/images.ts'
import { maskCodeAndCommentsWithRanges } from '../core/ui-tags.ts'

export interface MirroredImageRecord {
  sourceUrl: string
  targetUrl: string
  key: string
  sha256: string
  uploaded: boolean
}

export interface MirrorMarkdownImagesResult {
  markdown: string
  mirrored: MirroredImageRecord[]
}

export interface EnImageMirror {
  mirrorMarkdownImages(markdown: string): Promise<MirrorMarkdownImagesResult>
}

export interface CreateS3ToOssImageMirrorOptions {
  baseUrl?: string
  group?: string
  dryRun?: boolean
  env?: NodeJS.ProcessEnv
  ossClient?: OssLikeClient
  fetchImpl?: typeof fetch
  timeoutMs?: number
}

const CONTENT_TYPE_TO_EXT: Readonly<Record<string, string>> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'image/avif': '.avif',
  'image/bmp': '.bmp',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
}

const CONTENT_ADDRESSED_KEY_RE = /^\/?(shared\/[a-f0-9]{64}\.[a-z0-9]+)$/

function digestSha256(bytes: Uint8Array | string): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function stripTrailingSlashes(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

export function resolveZhCnOssBaseUrl(
  env: NodeJS.ProcessEnv = process.env,
  explicitBaseUrl?: string,
): string | undefined {
  const direct = explicitBaseUrl?.trim() || env.ZH_CN_IMAGE_BED_URL?.trim()
  if (direct) {
    return stripTrailingSlashes(direct)
  }
  const bucket = env.OSS_BUCKET?.trim()
  const region = env.OSS_REGION?.trim()
  const endpoint = env.OSS_ENDPOINT?.trim()
  if (bucket && endpoint) {
    try {
      const parsed = new URL(/^https?:\/\//i.test(endpoint) ? endpoint : `https://${endpoint}`)
      if (parsed.hostname) {
        return `https://${bucket}.${parsed.hostname}`
      }
    } catch {
      // Fall through to region-based derivation
    }
  }
  if (bucket && region) {
    return `https://${bucket}.${region}.aliyuncs.com`
  }
  return undefined
}

export function hasAliyunOssCredentials(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(
    env.OSS_ACCESS_KEY_ID?.trim() &&
      env.OSS_ACCESS_KEY_SECRET?.trim() &&
      env.OSS_REGION?.trim() &&
      env.OSS_BUCKET?.trim() &&
      env.OSS_ENDPOINT?.trim(),
  )
}

function resolveImageExtension(pathname: string, contentType: string | null): string | null {
  const fromPath = extname(pathname).toLowerCase()
  if (FORBIDDEN_IMAGE_EXTENSIONS.has(fromPath)) {
    return fromPath
  }
  if (contentType) {
    const normalizedType = contentType.split(';')[0].trim().toLowerCase()
    const mapped = CONTENT_TYPE_TO_EXT[normalizedType]
    if (mapped && FORBIDDEN_IMAGE_EXTENSIONS.has(mapped)) {
      return mapped
    }
  }
  return null
}

function collectAmazonS3ImageUrls(markdown: string): string[] {
  const refs = extractImageReferences(markdown)
  const urls = new Set<string>()
  for (const ref of refs) {
    const raw = ref.url.trim()
    if (!raw) continue
    let parsed: URL
    try {
      parsed = new URL(raw)
    } catch {
      continue
    }
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) continue
    if (isAmazonS3Hostname(parsed.hostname)) {
      urls.add(raw)
    }
  }
  return [...urls].sort()
}

function buildUnmaskedCodeRanges(normalized: string): [number, number][] {
  const excluded: [number, number][] = []
  const { fenceRanges } = maskCodeAndCommentsWithRanges(normalized)
  const lines = normalized.split('\n')
  const lineStarts: number[] = []
  let offset = 0
  for (const line of lines) {
    lineStarts.push(offset)
    offset += line.length + 1
  }
  for (const fence of fenceRanges) {
    const startOffset = lineStarts[fence.start] ?? 0
    const endLine = Math.min(fence.end, lines.length - 1)
    const endOffset = (lineStarts[endLine] ?? normalized.length) + (lines[endLine]?.length ?? 0)
    excluded.push([startOffset, endOffset])
  }

  // Mask HTML comments and inline code spans outside fenced blocks
  const isInsideExcluded = (pos: number) =>
    excluded.some(([s, e]) => pos >= s && pos < e)

  for (const match of normalized.matchAll(/<!--[\s\S]*?-->/g)) {
    const start = match.index ?? 0
    if (!isInsideExcluded(start)) {
      excluded.push([start, start + match[0].length])
    }
  }

  let i = 0
  while (i < normalized.length) {
    if (normalized[i] !== '`' || isInsideExcluded(i)) {
      i += 1
      continue
    }
    if (i > 0 && normalized[i - 1] === '\\') {
      i += 1
      continue
    }
    let tickLen = 0
    while (i + tickLen < normalized.length && normalized[i + tickLen] === '`') tickLen += 1
    let cursor = i + tickLen
    let closeStart = -1
    while (cursor < normalized.length) {
      if (normalized[cursor] === '`') {
        let len = 0
        while (cursor + len < normalized.length && normalized[cursor + len] === '`') len += 1
        if (len === tickLen) {
          closeStart = cursor
          break
        }
        cursor += len
        continue
      }
      cursor += 1
    }
    if (closeStart >= 0) {
      excluded.push([i, closeStart + tickLen])
      i = closeStart + tickLen
    } else {
      i += tickLen
    }
  }

  return excluded
}

function replaceImageUrlsOutsideCode(
  markdown: string,
  replacements: ReadonlyMap<string, string>,
): string {
  if (replacements.size === 0) return markdown
  const normalized = markdown.replace(/\r\n|\r/g, '\n')
  const excludedRanges = buildUnmaskedCodeRanges(normalized)
  const sortedSources = [...replacements.keys()].sort((a, b) => b.length - a.length)

  interface Span {
    start: number
    end: number
    target: string
  }

  const spans: Span[] = []
  const overlaps = (start: number, end: number) =>
    spans.some(span => start < span.end && end > span.start) ||
    excludedRanges.some(([es, ee]) => start < ee && end > es)

  for (const sourceUrl of sortedSources) {
    const targetUrl = replacements.get(sourceUrl)!
    let cursor = 0
    while (cursor < normalized.length) {
      const idx = normalized.indexOf(sourceUrl, cursor)
      if (idx < 0) break
      const end = idx + sourceUrl.length
      const nextCh = end < normalized.length ? normalized[end] : ''
      const bounded = nextCh === '' || /[)\s"'<>}]/.test(nextCh)
      if (bounded && !overlaps(idx, end)) {
        spans.push({ start: idx, end, target: targetUrl })
      }
      cursor = end
    }
  }

  if (spans.length === 0) return normalized
  spans.sort((a, b) => a.start - b.start)

  let out = ''
  let pos = 0
  for (const span of spans) {
    out += normalized.slice(pos, span.start)
    out += span.target
    pos = span.end
  }
  out += normalized.slice(pos)
  return out
}

export function createS3ToOssImageMirror(
  options: CreateS3ToOssImageMirrorOptions = {},
): EnImageMirror {
  const env = options.env ?? process.env
  const dryRun = options.dryRun === true
  const group = options.group ?? 'guides'
  const fetchImpl = options.fetchImpl ?? globalThis.fetch
  const timeoutMs = options.timeoutMs ?? 30_000
  const cache = new Map<string, Promise<MirroredImageRecord>>()
  let uploaderInstance: AliyunOssSharedImageUploader | undefined

  const getUploader = (): AliyunOssSharedImageUploader => {
    if (!uploaderInstance) {
      const resolvedBaseUrl =
        resolveZhCnOssBaseUrl(env, options.baseUrl) ??
        (dryRun ? DEFAULT_ZH_CN_IMAGE_BED_URL : undefined)
      if (!resolvedBaseUrl) {
        throw new Error(
          'ZH_CN_IMAGE_MIRROR_UNCONFIGURED: Cannot resolve Aliyun OSS base URL (set ZH_CN_IMAGE_BED_URL or OSS_BUCKET + OSS_REGION/OSS_ENDPOINT)',
        )
      }
      uploaderInstance = new AliyunOssSharedImageUploader({
        client: options.ossClient,
        baseUrl: resolvedBaseUrl,
        accessKeyId: env.OSS_ACCESS_KEY_ID,
        accessKeySecret: env.OSS_ACCESS_KEY_SECRET,
        sessionToken: env.OSS_SESSION_TOKEN,
        region: env.OSS_REGION,
        bucket: env.OSS_BUCKET,
        endpoint: env.OSS_ENDPOINT,
        mode: dryRun ? 'skip' : 'upload',
      })
    }
    return uploaderInstance
  }

  const mirrorSingleUrl = async (sourceUrl: string): Promise<MirroredImageRecord> => {
    const existing = cache.get(sourceUrl)
    if (existing) return await existing

    const task = (async (): Promise<MirroredImageRecord> => {
      const parsed = new URL(sourceUrl)
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !isAmazonS3Hostname(parsed.hostname)) {
        throw new Error(`Refusing to mirror non-S3 or credentialed image URL: ${sourceUrl}`)
      }

      const uploader = getUploader()

      if (dryRun) {
        const keyMatch = CONTENT_ADDRESSED_KEY_RE.exec(parsed.pathname)
        if (keyMatch) {
          const key = keyMatch[1]
          const sha256 = key.slice('shared/'.length, 'shared/'.length + 64)
          return {
            sourceUrl,
            targetUrl: `${uploader.baseUrl}/${key}`,
            key,
            sha256,
            uploaded: false,
          }
        }
        const ext = resolveImageExtension(parsed.pathname, null) ?? '.png'
        const sha256 = digestSha256(sourceUrl)
        const key = `shared/${sha256}${ext}`
        return {
          sourceUrl,
          targetUrl: `${uploader.baseUrl}/${key}`,
          key,
          sha256,
          uploaded: false,
        }
      }

      if (typeof fetchImpl !== 'function') {
        throw new Error('Fetch API is unavailable for S3-to-OSS image mirroring')
      }

      const response = await fetchImpl(sourceUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} fetching source S3 image ${sourceUrl}`)
      }
      const buffer = new Uint8Array(await response.arrayBuffer())
      if (buffer.byteLength === 0) {
        throw new Error(`Empty response body fetching source S3 image ${sourceUrl}`)
      }
      if (buffer.byteLength > MAX_UPLOAD_IMAGE_BYTES) {
        throw new Error(
          `Source S3 image exceeds 32 MiB limit (${buffer.byteLength} bytes): ${sourceUrl}`,
        )
      }

      const extWithDot = resolveImageExtension(parsed.pathname, response.headers.get('content-type'))
      if (!extWithDot) {
        throw new Error(
          `Unsupported image extension or Content-Type (${response.headers.get('content-type') ?? 'none'}) for ${sourceUrl}`,
        )
      }

      const sha256 = digestSha256(buffer)
      const key = `shared/${sha256}${extWithDot}`
      const res = await uploader.uploadDetailed({
        group,
        key,
        sha256,
        bytes: buffer,
      })

      return {
        sourceUrl,
        targetUrl: res.url,
        key,
        sha256,
        uploaded: res.uploaded,
      }
    })()

    cache.set(sourceUrl, task)
    try {
      return await task
    } catch (error) {
      cache.delete(sourceUrl)
      throw error
    }
  }

  return {
    async mirrorMarkdownImages(markdown: string): Promise<MirrorMarkdownImagesResult> {
      const s3Urls = collectAmazonS3ImageUrls(markdown)
      if (s3Urls.length === 0) {
        return { markdown, mirrored: [] }
      }
      const mirrored: MirroredImageRecord[] = []
      const replacements = new Map<string, string>()
      for (const sourceUrl of s3Urls) {
        const record = await mirrorSingleUrl(sourceUrl)
        mirrored.push(record)
        replacements.set(record.sourceUrl, record.targetUrl)
      }
      const rewritten = replaceImageUrlsOutsideCode(markdown, replacements)
      return { markdown: rewritten, mirrored }
    },
  }
}
