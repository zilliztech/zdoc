import { collectReferences } from '../../shared-docs/core/links/references.ts'
import { maskCodeAndComments } from '../../localized-docs/core/ui-tags.ts'
import type { CloudDocsError, DiagnosticContext } from './types.ts'
import { cloudError } from './types.ts'

export const DEFAULT_EN_IMAGE_BED_URL = 'https://zdoc-images.s3.us-west-2.amazonaws.com'
export const DEFAULT_ZH_CN_IMAGE_BED_URL = 'https://zdoc-images.zilliz.com.cn'

export const FORBIDDEN_IMAGE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.avif',
  '.bmp',
  '.ico',
])

const IMAGE_EXTENSION_RE = /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico)$/iu
const AMAZON_S3_HOST_RE = /(?:^|\.)s3(?:[.-][a-z0-9-]+)?\.amazonaws\.com$/iu
const JSX_IMG_SRC_RE = /<img\b[^>]*\bsrc\s*=\s*\{\s*(?:"([^"]*)"|'([^']*)')\s*\}[^>]*>/giu

export interface ExtractedImageRef {
  url: string
  line: number
}

export interface ImageValidationOptions {
  site: 'en' | 'zh-CN'
  imageBedUrl?: string
  allowedOrigins?: readonly string[]
  context?: DiagnosticContext
  allowTemplateVariables?: boolean
}

export function isAmazonS3Hostname(hostname: string): boolean {
  return AMAZON_S3_HOST_RE.test(hostname)
}

export function isForbiddenImageFilePath(filePath: string): boolean {
  return IMAGE_EXTENSION_RE.test(filePath.trim())
}

export function findForbiddenImageFiles(
  filePaths: Iterable<string>,
  context: DiagnosticContext = {},
): CloudDocsError[] {
  const errors: CloudDocsError[] = []
  for (const filePath of [...filePaths].sort()) {
    if (isForbiddenImageFilePath(filePath)) {
      errors.push(
        cloudError(
          'CLOUD_LOCAL_IMAGE_FORBIDDEN',
          `Binary image file is forbidden in repository tree: ${filePath}`,
          { ...context, file: filePath },
          1,
        ),
      )
    }
  }
  return errors
}

function lineNumberAtOffset(text: string, offset: number): number {
  let line = 1
  for (let i = 0; i < offset && i < text.length; i += 1) {
    if (text[i] === '\n') line += 1
  }
  return line
}

export function extractImageReferences(markdown: string): ExtractedImageRef[] {
  const normalized = markdown.replace(/\r\n|\r/g, '\n')
  const refs = collectReferences(normalized).images.map(image => ({
    url: image.url,
    line: image.line,
  }))
  const seen = new Set(refs.map(ref => `${ref.line}\0${ref.url}`))

  // Supplement with JSX expression attributes (<img src={"..."} />) ignored by html_inline.
  const masked = maskCodeAndComments(normalized)
  for (const match of masked.matchAll(JSX_IMG_SRC_RE)) {
    const url = match[1] ?? match[2] ?? ''
    const line = lineNumberAtOffset(masked, match.index ?? 0)
    const key = `${line}\0${url}`
    if (!seen.has(key)) {
      seen.add(key)
      refs.push({ url, line })
    }
  }

  return refs.sort((a, b) => a.line - b.line || a.url.localeCompare(b.url))
}

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim()
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  return new URL(candidate).origin
}

function resolveTrustedOrigins(options: ImageValidationOptions): Set<string> {
  const origins = new Set<string>()
  const primary =
    options.imageBedUrl ??
    (options.site === 'zh-CN' ? DEFAULT_ZH_CN_IMAGE_BED_URL : DEFAULT_EN_IMAGE_BED_URL)
  if (primary) {
    origins.add(normalizeOrigin(primary))
  }
  for (const extra of options.allowedOrigins ?? []) {
    if (extra.trim()) origins.add(normalizeOrigin(extra))
  }
  return origins
}

export function validateMarkdownImages(
  markdown: string,
  options: ImageValidationOptions,
): { urls: string[]; errors: CloudDocsError[] } {
  const refs = extractImageReferences(markdown)
  const trustedOrigins = resolveTrustedOrigins(options)
  const urls = new Set<string>()
  const errors: CloudDocsError[] = []

  for (const ref of refs) {
    const rawUrl = ref.url.trim()
    if (!rawUrl) {
      errors.push(
        cloudError(
          'CLOUD_LOCAL_IMAGE_FORBIDDEN',
          'Image reference must not have an empty source path',
          options.context,
          ref.line,
        ),
      )
      continue
    }

    if (options.allowTemplateVariables && /\{\{[^}]+\}\}/.test(rawUrl)) {
      continue
    }

    if (/^(?:file:|data:)/i.test(rawUrl) || !/^[a-z][a-z0-9+.-]*:/i.test(rawUrl)) {
      errors.push(
        cloudError(
          'CLOUD_LOCAL_IMAGE_FORBIDDEN',
          `Local image path is forbidden in cloud-docs; upload to image bed and use HTTPS URL: ${rawUrl}`,
          options.context,
          ref.line,
          { url: rawUrl },
        ),
      )
      continue
    }

    let parsed: URL
    try {
      parsed = new URL(rawUrl)
    } catch {
      errors.push(
        cloudError(
          'CLOUD_UNTRUSTED_IMAGE_URL',
          `Malformed image URL: ${rawUrl}`,
          options.context,
          ref.line,
          { url: rawUrl },
        ),
      )
      continue
    }

    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      errors.push(
        cloudError(
          'CLOUD_UNTRUSTED_IMAGE_URL',
          `Image URL must use credential-free https://: ${rawUrl}`,
          options.context,
          ref.line,
          { url: rawUrl },
        ),
      )
      continue
    }

    if (options.site === 'zh-CN' && isAmazonS3Hostname(parsed.hostname)) {
      errors.push(
        cloudError(
          'CLOUD_UNTRUSTED_IMAGE_URL',
          `Chinese site image URL must use Aliyun OSS, never Amazon S3: ${rawUrl}`,
          options.context,
          ref.line,
          { url: rawUrl },
        ),
      )
      continue
    }

    if (trustedOrigins.size > 0 && !trustedOrigins.has(parsed.origin)) {
      errors.push(
        cloudError(
          'CLOUD_UNTRUSTED_IMAGE_URL',
          `Image URL origin "${parsed.origin}" is not in the trusted image bed allowlist: ${rawUrl}`,
          options.context,
          ref.line,
          { url: rawUrl, origin: parsed.origin, allowedOrigins: [...trustedOrigins] },
        ),
      )
      continue
    }

    urls.add(rawUrl)
  }

  return { urls: [...urls].sort(), errors }
}
