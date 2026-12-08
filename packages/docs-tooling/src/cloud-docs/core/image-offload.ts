import { analysisMarkdown } from '../../shared-docs/core/links/anchors.ts'
import { collectReferences } from '../../shared-docs/core/links/references.ts'
import { isForbiddenImageFilePath } from './images.ts'
import type { CloudDocsError, DiagnosticContext } from './types.ts'
import { cloudError } from './types.ts'

export type OffloadSite = 'en' | 'zh-CN'

export const OFFLOAD_SCOPE_RULES: ReadonlyArray<{ prefix: string; site: OffloadSite }> = [
  { prefix: 'cloud-docs/guides/', site: 'en' },
  { prefix: 'config/guides/en/fragments/', site: 'en' },
  { prefix: 'localized-docs/zh-CN/guides/', site: 'zh-CN' },
  { prefix: 'config/guides/zh-CN/fragments/', site: 'zh-CN' },
]

export const ALL_OFFLOAD_GUARD_PREFIXES: readonly string[] = [
  'cloud-docs/guides/',
  'config/guides/en/',
  'localized-docs/zh-CN/guides/',
  'config/guides/zh-CN/',
]

const JSX_IMG_SRC_CAPTURE_RE = /<img\b[^>]*\bsrc\s*=\s*\{\s*("([^"]*)"|'([^']*)')\s*\}[^>]*>/giu
const UNBRACKETED_SPACE_IMAGE_RE =
  /!\[(?:[^\]\\]|\\.)*\]\(([^\s<"][^)\r\n]*?\.(?:png|jpe?g|gif|webp|svg|avif|bmp|ico))(?:\s+(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'))?\)/giu

export interface LocalImageOccurrence {
  rawUrl: string
  start: number
  end: number
  line: number
}

export interface ExtractLocalImageResult {
  occurrences: LocalImageOccurrence[]
  errors: CloudDocsError[]
}

export interface ImageUrlReplacement {
  start: number
  end: number
  replacementUrl: string
}

export interface PlannedUploadItem {
  repoPath: string
  site: OffloadSite
}

export interface PlannedReferenceReplacement {
  imageRepoPath: string
  rawUrl: string
  start: number
  end: number
  line: number
}

export interface PlannedMarkdownRewrite {
  repoPath: string
  site: OffloadSite
  originalContent: string
  references: PlannedReferenceReplacement[]
}

export interface PlanImageOffloadInput {
  markdownFiles: ReadonlyArray<{ repoPath: string; content: string }>
  changedImageFiles: ReadonlyArray<string>
  existingRepoFiles: ReadonlySet<string>
  extraMarkdownFiles?: ReadonlyArray<{ repoPath: string; content: string }>
}

export interface PlanImageOffloadResult {
  uploads: PlannedUploadItem[]
  rewrites: PlannedMarkdownRewrite[]
  deletes: string[]
  errors: CloudDocsError[]
}

export interface OffloadedImageSummaryEntry {
  originalPath: string
  site: OffloadSite
  url: string
  sha256: string
  uploaded: boolean
}

export interface OffloadSummaryOptions {
  branch?: string
  prNumber?: string | number
  entries: readonly OffloadedImageSummaryEntry[]
  rewrittenMarkdownFiles: readonly string[]
  deletedImageFiles: readonly string[]
  commitRewritten?: boolean
}

export function siteForOffloadPath(repoRelPath: string): OffloadSite | null {
  const normalized = normalizeRepoRelativePath(repoRelPath)
  if (!normalized) return null
  for (const rule of OFFLOAD_SCOPE_RULES) {
    if (normalized.startsWith(rule.prefix)) {
      return rule.site
    }
  }
  return null
}

export function isOffloadMarkdownPath(repoRelPath: string): boolean {
  const normalized = normalizeRepoRelativePath(repoRelPath)
  if (!normalized) return false
  return siteForOffloadPath(normalized) !== null && /\.md$/i.test(normalized)
}

export function isOffloadImagePath(repoRelPath: string): boolean {
  const normalized = normalizeRepoRelativePath(repoRelPath)
  if (!normalized) return false
  if (!isForbiddenImageFilePath(normalized)) return false
  return ALL_OFFLOAD_GUARD_PREFIXES.some(prefix => normalized.startsWith(prefix))
}

export function normalizeRepoRelativePath(input: string): string | null {
  if (!input || input.includes('\0') || input.includes('\\')) return null
  if (/^[a-zA-Z]:/.test(input)) return null
  if (input.startsWith('/')) return null

  const parts = input.split('/')
  const resolved: string[] = []
  for (const segment of parts) {
    if (segment === '' || segment === '.') continue
    if (segment === '..') {
      if (resolved.length === 0) return null
      resolved.pop()
      continue
    }
    resolved.push(segment)
  }
  return resolved.length > 0 ? resolved.join('/') : null
}

function posixDirname(repoRelPath: string): string {
  const idx = repoRelPath.lastIndexOf('/')
  return idx < 0 ? '' : repoRelPath.slice(0, idx)
}

function resolveRelativePosix(baseDir: string, relativeRef: string): string | null {
  if (!relativeRef || relativeRef.includes('\0') || relativeRef.includes('\\')) return null
  if (/^[a-zA-Z]:/.test(relativeRef)) return null
  const combined = relativeRef.startsWith('/')
    ? relativeRef.slice(1)
    : baseDir
      ? `${baseDir}/${relativeRef}`
      : relativeRef
  return normalizeRepoRelativePath(combined)
}

function lineNumberAtOffset(text: string, offset: number): number {
  let line = 1
  for (let i = 0; i < offset && i < text.length; i += 1) {
    if (text[i] === '\n') line += 1
  }
  return line
}

function overlapsAny(spanStart: number, spanEnd: number, existing: ReadonlyArray<{ start: number; end: number }>): boolean {
  return existing.some(item => spanStart < item.end && spanEnd > item.start)
}

function maskCodeCommentsAndInlineSpans(normalized: string): string {
  // analysisMarkdown masks frontmatter, fenced code blocks, <!-- ... -->, <pre>, <code>, <script>, <style>
  // while preserving exact UTF-16 offsets and leaving <img src="..."> attributes unmasked.
  let masked = analysisMarkdown(normalized)
  const maskMatch = (match: string) => match.replace(/[^\r\n]/g, ' ')
  // Mask inline code spans (`...`, ``...``, etc.) and JSX comments ({/* ... */}).
  masked = masked.replace(/(`+)([^\r\n]*?)\1/g, maskMatch)
  masked = masked.replace(/\{\/\*[\s\S]*?\*\/\}/g, maskMatch)
  return masked
}

export function extractLocalImageOccurrences(
  markdown: string,
  context: DiagnosticContext = {},
): ExtractLocalImageResult {
  const normalized = markdown.replace(/\r\n|\r/g, '\n')
  const masked = maskCodeCommentsAndInlineSpans(normalized)
  const occurrences: LocalImageOccurrence[] = []
  const errors: CloudDocsError[] = []
  const coveredSpans: Array<{ start: number; end: number }> = []

  const refs = collectReferences(normalized).images
  for (const ref of refs) {
    // Ignore references that sit inside masked regions (such as JSX comments {/* ... */}).
    if (masked[ref.start] === ' ' && normalized[ref.start] !== ' ') {
      continue
    }
    const isAngleBracketed =
      ref.start > 0 && normalized[ref.start - 1] === '<' && normalized[ref.end] === '>'
    const rawDest = isAngleBracketed ? normalized.slice(ref.start, ref.end) : ref.url
    const start = isAngleBracketed ? ref.start - 1 : ref.start
    const end = isAngleBracketed ? ref.end + 1 : ref.end
    coveredSpans.push({ start, end })
    classifyAndRecordRef(rawDest, start, end, ref.line, context, occurrences, errors)
  }

  for (const match of masked.matchAll(JSX_IMG_SRC_CAPTURE_RE)) {
    const fullMatch = match[0]
    const quotedLiteral = match[1]
    const innerValue = match[2] ?? match[3] ?? ''
    const matchIndex = match.index ?? 0
    const quotedOffsetInMatch = fullMatch.indexOf(quotedLiteral)
    if (quotedOffsetInMatch < 0) continue
    const urlStart = matchIndex + quotedOffsetInMatch + 1
    const urlEnd = urlStart + innerValue.length
    if (overlapsAny(urlStart, urlEnd, coveredSpans)) continue
    coveredSpans.push({ start: urlStart, end: urlEnd })
    const line = lineNumberAtOffset(normalized, urlStart)
    classifyAndRecordRef(innerValue, urlStart, urlEnd, line, context, occurrences, errors)
  }

  for (const match of masked.matchAll(UNBRACKETED_SPACE_IMAGE_RE)) {
    const fullMatch = match[0]
    const rawDest = match[1]
    const matchIndex = match.index ?? 0
    const parenIdx = fullMatch.indexOf('](')
    if (parenIdx < 0) continue
    const destOffsetInMatch = fullMatch.indexOf(rawDest, parenIdx + 2)
    if (destOffsetInMatch < 0) continue
    const urlStart = matchIndex + destOffsetInMatch
    const urlEnd = urlStart + rawDest.length
    if (overlapsAny(urlStart, urlEnd, coveredSpans)) continue
    coveredSpans.push({ start: urlStart, end: urlEnd })
    const line = lineNumberAtOffset(normalized, urlStart)
    classifyAndRecordRef(rawDest, urlStart, urlEnd, line, context, occurrences, errors)
  }

  occurrences.sort((a, b) => a.start - b.start || a.end - b.end)
  return { occurrences, errors }
}

function classifyAndRecordRef(
  rawUrlInput: string,
  start: number,
  end: number,
  line: number,
  context: DiagnosticContext,
  occurrences: LocalImageOccurrence[],
  errors: CloudDocsError[],
): void {
  const rawUrl = rawUrlInput.trim()
  if (!rawUrl) {
    errors.push(
      cloudError('CLOUD_LOCAL_IMAGE_FORBIDDEN', 'Image reference must not have an empty source path', context, line),
    )
    return
  }

  if (/\{\{[^}]+\}\}/.test(rawUrl)) {
    return
  }

  if (/^(?:file:|data:)/i.test(rawUrl)) {
    errors.push(
      cloudError(
        'CLOUD_LOCAL_IMAGE_FORBIDDEN',
        `Unsupported local/inline image URI scheme: ${rawUrl}`,
        context,
        line,
        { url: rawUrl },
      ),
    )
    return
  }

  if (/^https?:\/\//i.test(rawUrl)) {
    return
  }

  if (/^[a-z][a-z0-9+.-]*:/i.test(rawUrl)) {
    errors.push(
      cloudError(
        'CLOUD_UNTRUSTED_IMAGE_URL',
        `Unsupported image URL scheme: ${rawUrl}`,
        context,
        line,
        { url: rawUrl },
      ),
    )
    return
  }

  occurrences.push({ rawUrl, start, end, line })
}

export function resolveLocalImageRepoPath(
  markdownRepoPath: string,
  rawUrl: string,
  existingRepoFiles?: ReadonlySet<string>,
  context: DiagnosticContext = {},
  line = 1,
): { repoPath: string } | { error: CloudDocsError } {
  const normalizedMarkdown = normalizeRepoRelativePath(markdownRepoPath)
  if (!normalizedMarkdown) {
    return {
      error: cloudError(
        'PATH_TRAVERSAL',
        `Markdown path escapes repository boundaries: ${markdownRepoPath}`,
        context,
        line,
      ),
    }
  }

  const baseDir = posixDirname(normalizedMarkdown)
  const trimmed = rawUrl.trim()
  const candidates: string[] = []

  const direct = resolveRelativePosix(baseDir, trimmed)
  if (!direct) {
    return {
      error: cloudError(
        'PATH_TRAVERSAL',
        `Local image path escapes repository boundaries: ${rawUrl}`,
        context,
        line,
        { url: rawUrl },
      ),
    }
  }
  candidates.push(direct)

  try {
    const decoded = decodeURIComponent(trimmed)
    if (decoded !== trimmed) {
      const decodedCandidate = resolveRelativePosix(baseDir, decoded)
      if (!decodedCandidate) {
        return {
          error: cloudError(
            'PATH_TRAVERSAL',
            `Decoded local image path escapes repository boundaries: ${rawUrl}`,
            context,
            line,
            { url: rawUrl },
          ),
        }
      }
      candidates.push(decodedCandidate)
    }
  } catch {
    // Ignore malformed percent-encoding and rely on the direct path.
  }

  let matched = candidates[0]
  if (existingRepoFiles) {
    const found = candidates.find(candidate => existingRepoFiles.has(candidate))
    if (!found) {
      return {
        error: cloudError(
          'CLOUD_LOCAL_IMAGE_FORBIDDEN',
          `Referenced local image file does not exist in repository: ${rawUrl} (resolved to ${candidates[0]})`,
          context,
          line,
          { url: rawUrl, resolvedPath: candidates[0] },
        ),
      }
    }
    matched = found
  }

  if (!isForbiddenImageFilePath(matched)) {
    return {
      error: cloudError(
        'CLOUD_LOCAL_IMAGE_FORBIDDEN',
        `Referenced local image does not have a supported image extension: ${rawUrl}`,
        context,
        line,
        { url: rawUrl, resolvedPath: matched },
      ),
    }
  }

  return { repoPath: matched }
}

export function rewriteMarkdownImageUrls(
  markdown: string,
  replacements: readonly ImageUrlReplacement[],
): string {
  if (replacements.length === 0) return markdown

  const hadCrlf = /\r\n/.test(markdown) && !/(?<!\r)\n/.test(markdown)
  const normalized = markdown.replace(/\r\n|\r/g, '\n')
  const sorted = [...replacements].sort((a, b) => a.start - b.start || a.end - b.end)

  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i].start < sorted[i - 1].end) {
      throw new Error(
        `Overlapping image replacement spans at offsets ${sorted[i - 1].start}..${sorted[i - 1].end} and ${sorted[i].start}..${sorted[i].end}`,
      )
    }
  }

  let out = ''
  let cursor = 0
  for (const item of sorted) {
    out += normalized.slice(cursor, item.start)
    out += item.replacementUrl
    cursor = item.end
  }
  out += normalized.slice(cursor)

  return hadCrlf ? out.replace(/\n/g, '\r\n') : out
}

export function planImageOffload(input: PlanImageOffloadInput): PlanImageOffloadResult {
  const errors: CloudDocsError[] = []
  const uploadsMap = new Map<string, PlannedUploadItem>()
  const rewrites: PlannedMarkdownRewrite[] = []
  const referencedImagePaths = new Set<string>()
  const deleteSet = new Set<string>()

  const markdownByPath = new Map<string, string>()
  for (const entry of input.markdownFiles) {
    const normalizedPath = normalizeRepoRelativePath(entry.repoPath)
    if (!normalizedPath) {
      errors.push(
        cloudError('PATH_TRAVERSAL', `Markdown path escapes repository boundaries: ${entry.repoPath}`, {
          file: entry.repoPath,
        }),
      )
      continue
    }
    markdownByPath.set(normalizedPath, entry.content)
  }

  for (const [repoPath, content] of [...markdownByPath.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const site = siteForOffloadPath(repoPath)
    if (!site || !isOffloadMarkdownPath(repoPath)) {
      continue
    }
    const context: DiagnosticContext = { file: repoPath }
    const extracted = extractLocalImageOccurrences(content, context)
    errors.push(...extracted.errors)

    if (extracted.occurrences.length === 0) continue

    const plannedRefs: PlannedReferenceReplacement[] = []
    for (const occ of extracted.occurrences) {
      const resolved = resolveLocalImageRepoPath(
        repoPath,
        occ.rawUrl,
        input.existingRepoFiles,
        context,
        occ.line,
      )
      if ('error' in resolved) {
        errors.push(resolved.error)
        continue
      }

      const imageSite = siteForOffloadPath(resolved.repoPath)
      if (imageSite && imageSite !== site) {
        errors.push(
          cloudError(
            'CLOUD_LOCAL_IMAGE_FORBIDDEN',
            `Cross-site local image reference from ${site} markdown (${repoPath}) to ${imageSite} path (${resolved.repoPath}) is forbidden`,
            context,
            occ.line,
          ),
        )
        continue
      }

      referencedImagePaths.add(resolved.repoPath)
      deleteSet.add(resolved.repoPath)
      uploadsMap.set(`${site}\0${resolved.repoPath}`, { repoPath: resolved.repoPath, site })
      plannedRefs.push({
        imageRepoPath: resolved.repoPath,
        rawUrl: occ.rawUrl,
        start: occ.start,
        end: occ.end,
        line: occ.line,
      })
    }

    if (plannedRefs.length > 0) {
      rewrites.push({
        repoPath,
        site,
        originalContent: content,
        references: plannedRefs,
      })
    }
  }

  // Also scan any extra unchanged markdown files in the offload scopes so images referenced
  // by existing markdown files are not falsely flagged as orphaned.
  for (const extra of input.extraMarkdownFiles ?? []) {
    const normalizedPath = normalizeRepoRelativePath(extra.repoPath)
    if (!normalizedPath || markdownByPath.has(normalizedPath)) continue
    if (!isOffloadMarkdownPath(normalizedPath)) continue
    const site = siteForOffloadPath(normalizedPath)
    if (!site) continue
    const extracted = extractLocalImageOccurrences(extra.content, { file: normalizedPath })
    for (const occ of extracted.occurrences) {
      const resolved = resolveLocalImageRepoPath(
        normalizedPath,
        occ.rawUrl,
        input.existingRepoFiles,
        { file: normalizedPath },
        occ.line,
      )
      if ('repoPath' in resolved) {
        referencedImagePaths.add(resolved.repoPath)
      }
    }
  }

  const unreferencedImages: string[] = []
  for (const rawImagePath of [...input.changedImageFiles].sort()) {
    const normalizedImage = normalizeRepoRelativePath(rawImagePath)
    if (!normalizedImage) {
      errors.push(
        cloudError('PATH_TRAVERSAL', `Image path escapes repository boundaries: ${rawImagePath}`, {
          file: rawImagePath,
        }),
      )
      continue
    }
    if (!referencedImagePaths.has(normalizedImage)) {
      unreferencedImages.push(normalizedImage)
    } else {
      deleteSet.add(normalizedImage)
    }
  }

  if (unreferencedImages.length > 0) {
    errors.push(
      cloudError(
        'CLOUD_ORPHANED_LOCAL_IMAGE',
        `Unreferenced local image files found in PR tree (reference them in source.md/fragment or remove them): ${unreferencedImages.join(', ')}`,
        { file: unreferencedImages[0] },
        1,
        { files: unreferencedImages },
      ),
    )
  }

  return {
    uploads: [...uploadsMap.values()].sort((a, b) => a.repoPath.localeCompare(b.repoPath)),
    rewrites,
    deletes: [...deleteSet].sort(),
    errors,
  }
}

export function formatOffloadSummaryMarkdown(options: OffloadSummaryOptions): string {
  const branch = options.branch?.trim() || '<your-pr-branch>'
  const lines: string[] = [
    '## Cloud Docs Image Offload Summary',
    '',
  ]

  if (options.commitRewritten !== false) {
    lines.push(
      '> [!IMPORTANT]',
      '> **PR History Rewritten to a Single Commit**: This PR was automatically rewritten into a single clean commit based on `merge-base` with all local image binaries removed. If this PR already had earlier review rounds, please re-review the complete PR diff.',
      '',
    )
  }

  lines.push(
    `Uploaded and rewrote **${options.entries.length}** image(s) across **${options.rewrittenMarkdownFiles.length}** Markdown file(s); removed **${options.deletedImageFiles.length}** local image file(s).`,
    '',
  )

  if (options.entries.length > 0) {
    lines.push('| Original File | Site | CDN URL | Preview |')
    lines.push('|---|---|---|---|')
    for (const entry of options.entries) {
      const fileName = entry.originalPath.split('/').at(-1) ?? entry.originalPath
      const safeAlt = fileName.replace(/[|\[\]]/g, '')
      lines.push(
        `| \`${entry.originalPath}\` | \`${entry.site}\` | ${entry.url} | ![${safeAlt}](${entry.url}) |`,
      )
    }
    lines.push('')
  }

  lines.push(
    '### Sync Your Local Branch',
    '',
    'Run the following command locally before making further edits:',
    '',
    '```bash',
    `git fetch origin && git rebase origin/${branch}`,
    '```',
    '',
  )

  return lines.join('\n')
}
