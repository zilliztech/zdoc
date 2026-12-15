import MarkdownIt from 'markdown-it'
import {
  analysisMarkdown,
  cloudAnchor,
  collectExplicitAnchors,
  headingText,
  withoutFrontMatter,
} from '../../shared-docs/core/links/anchors.ts'
import { collectReferences } from '../../shared-docs/core/links/references.ts'
import type { CloudDocsError, CloudManual, DiagnosticContext, ZdocSiteIndex } from './types.ts'
import { cloudError } from './types.ts'

const EXPLICIT_HEADING_ID_RE = /\s*\\?\{#([A-Za-z0-9_.:-]+)\}\s*$/u
const mdxHeadingParser = new MarkdownIt({ html: false }).disable('code')

function stripBlockquoteMarkers(line: string, maxDepth = Number.POSITIVE_INFINITY): { bqDepth: number; rest: string } {
  let cursor = 0
  let bqDepth = 0
  while (cursor < line.length && bqDepth < maxDepth) {
    let ws = cursor
    while (ws < line.length && (line[ws] === ' ' || line[ws] === '\t')) ws += 1
    if (line[ws] === '>') {
      bqDepth += 1
      cursor = ws + 1
      if (line[cursor] === ' ') cursor += 1
      continue
    }
    break
  }
  return { bqDepth, rest: line.slice(cursor) }
}

function blankSpanPreservingNewlines(chars: string[], start: number, end: number): void {
  const limit = Math.min(end, chars.length)
  for (let i = Math.max(0, start); i < limit; i += 1) {
    if (chars[i] !== '\n') chars[i] = ' '
  }
}

/**
 * Prepare MDX/Markdown for heading extraction while preserving exact 1-based line numbers:
 * - Masks front matter, fenced code blocks at ANY indentation (including inside JSX containers
 *   such as `<Grid><div>` and blockquotes), HTML comments, MDX `{/* ... *\/}` comments, and
 *   opaque HTML code/script/style blocks.
 * - Dedents ATX heading lines outside those masked regions so `>=4`-space indented headings
 *   inside MDX JSX containers are parsed as live headings rather than CommonMark code blocks.
 */
export function prepareMdxHeadingMarkdown(markdown: string): string {
  const normalized = withoutFrontMatter(markdown.replace(/\r\n|\r/g, '\n'))
  const lines = normalized.split('\n')
  const lineStarts: number[] = []
  let offset = 0
  for (const line of lines) {
    lineStarts.push(offset)
    offset += line.length + 1
  }

  const chars = normalized.split('')
  let openFence: { char: string; len: number; bqDepth: number } | null = null
  let openComment: '-->' | '*/}' | null = null

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const line = lines[lineIdx]
    const lineStart = lineStarts[lineIdx]
    const lineEnd = lineStart + line.length

    if (openFence) {
      const { bqDepth } = stripBlockquoteMarkers(line)
      if (bqDepth < openFence.bqDepth) {
        openFence = null
      } else {
        blankSpanPreservingNewlines(chars, lineStart, lineEnd)
        const { rest: closeRest } = stripBlockquoteMarkers(line, openFence.bqDepth)
        const closeMatch = /^[ \t]*(`{3,}|~{3,})[ \t]*$/.exec(closeRest)
        if (closeMatch && closeMatch[1][0] === openFence.char && closeMatch[1].length >= openFence.len) {
          openFence = null
        }
        continue
      }
    }

    let col = 0
    if (openComment) {
      const closeIdx = line.indexOf(openComment)
      if (closeIdx < 0) {
        blankSpanPreservingNewlines(chars, lineStart, lineEnd)
        continue
      }
      const closeEnd = closeIdx + openComment.length
      blankSpanPreservingNewlines(chars, lineStart, lineStart + closeEnd)
      openComment = null
      col = closeEnd
    }

    if (col === 0) {
      const { bqDepth, rest } = stripBlockquoteMarkers(line)
      const openMatch = /^[ \t]*(`{3,}|~{3,})(.*)$/.exec(rest)
      if (openMatch && !(openMatch[1][0] === '`' && openMatch[2].includes('`'))) {
        openFence = { char: openMatch[1][0], len: openMatch[1].length, bqDepth }
        blankSpanPreservingNewlines(chars, lineStart, lineEnd)
        continue
      }
    }

    while (col < line.length) {
      const ch = line[col]
      if (ch === '\\') {
        col += 2
        continue
      }
      if (ch === '`') {
        let tickLen = 0
        while (col + tickLen < line.length && line[col + tickLen] === '`') tickLen += 1
        let cursor = col + tickLen
        let matchedEnd = -1
        while (cursor < line.length) {
          if (line[cursor] === '`') {
            let closeLen = 0
            while (cursor + closeLen < line.length && line[cursor + closeLen] === '`') closeLen += 1
            if (closeLen === tickLen) {
              matchedEnd = cursor + closeLen
              break
            }
            cursor += closeLen
            continue
          }
          cursor += 1
        }
        col = matchedEnd >= 0 ? matchedEnd : col + tickLen
        continue
      }
      if (line.startsWith('<!--', col)) {
        const endCol = line.indexOf('-->', col + 4)
        if (endCol >= 0) {
          blankSpanPreservingNewlines(chars, lineStart + col, lineStart + endCol + 3)
          col = endCol + 3
          continue
        }
        blankSpanPreservingNewlines(chars, lineStart + col, lineEnd)
        openComment = '-->'
        break
      }
      if (line.startsWith('{/*', col)) {
        const endCol = line.indexOf('*/}', col + 3)
        if (endCol >= 0) {
          blankSpanPreservingNewlines(chars, lineStart + col, lineStart + endCol + 3)
          col = endCol + 3
          continue
        }
        blankSpanPreservingNewlines(chars, lineStart + col, lineEnd)
        openComment = '*/}'
        break
      }
      col += 1
    }
  }

  const masked = analysisMarkdown(chars.join(''))
  return masked
    .split('\n')
    .map(line => {
      if (/^[ \t]+#{1,6}(?:[ \t]|$)/.test(line)) {
        return line.replace(/^[ \t]+/, '')
      }
      const bqHeading = /^([ \t]*(?:>[ \t]?)+)[ \t]+(#{1,6}(?:[ \t].*)?)$/.exec(line)
      if (bqHeading) {
        return `${bqHeading[1]}${bqHeading[2]}`
      }
      return line
    })
    .join('\n')
}

export function parseMdxHeadingTokens(markdown: string, env: Record<string, unknown> = {}) {
  return mdxHeadingParser.parse(prepareMdxHeadingMarkdown(markdown), env)
}

function safeDecodeFragment(fragment: string): string {
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}

export function normalizeRoutePath(routePath: string): string {
  const collapsed = routePath.replace(/\/+/g, '/')
  if (collapsed === '/') return '/'
  return collapsed.replace(/\/+$/, '') || '/'
}

export function manualRouteBase(manual: CloudManual): string {
  return manual === 'guides-byoc' ? '/docs/byoc' : '/docs'
}

export function pageRouteForManual(manual: CloudManual, pageId: string): string {
  return `${manualRouteBase(manual)}/${pageId}`
}

/**
 * Collect every live anchor ID on an adapted/authored Markdown page:
 * - Explicit `{#custom-id}` suffixes on headings (and deduplicated `cloudAnchor` fallback)
 * - Explicit `<a id="...">` and `<details id="...">` elements (including legacy/channel aliases)
 */
export function collectPageAnchors(markdown: string): Set<string> {
  const tokens = parseMdxHeadingTokens(markdown, {})
  const used = new Set<string>()
  const anchors = new Set<string>()

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (token.type !== 'heading_open') continue
    const rawContent = tokens[index + 1]?.content ?? ''
    const explicitMatch = EXPLICIT_HEADING_ID_RE.exec(rawContent)
    const level = Number(token.tag.slice(1))

    if (explicitMatch) {
      const explicitId = explicitMatch[1]
      if (level !== 1) {
        let resolved = explicitId
        for (let suffix = 1; used.has(resolved); suffix += 1) resolved = `${explicitId}-${suffix}`
        used.add(resolved)
        anchors.add(resolved)
      } else {
        anchors.add(explicitId)
      }
      continue
    }

    const stripped = rawContent.replace(/\s*\\?\{#[^}]*\}\s*$/u, '')
    const base = cloudAnchor(headingText(stripped))
    if (!base) continue
    let resolved = base
    if (level !== 1) {
      for (let suffix = 1; used.has(resolved); suffix += 1) resolved = `${base}-${suffix}`
      used.add(resolved)
    }
    anchors.add(resolved)
  }

  for (const explicit of collectExplicitAnchors(markdown)) {
    anchors.add(explicit.id)
  }

  return anchors
}

function resolveRedirectedRoute(route: string, siteIndex: ZdocSiteIndex): string {
  let current = normalizeRoutePath(route)
  const seen = new Set<string>()
  while (siteIndex.redirects?.has(current) && !seen.has(current)) {
    seen.add(current)
    current = normalizeRoutePath(siteIndex.redirects.get(current)!)
  }
  return current
}

export function validateInternalLinks(input: {
  markdown: string
  manual: CloudManual
  pageId: string
  siteIndex?: ZdocSiteIndex
  context?: DiagnosticContext
}): CloudDocsError[] {
  const errors: CloudDocsError[] = []
  const currentRoute = pageRouteForManual(input.manual, input.pageId)
  const currentAnchors = collectPageAnchors(input.markdown)
  const { links } = collectReferences(input.markdown)

  for (const link of links) {
    const rawUrl = link.url.trim()
    if (!rawUrl) {
      errors.push(
        cloudError('CLOUD_BROKEN_LINK', 'Link target must not be empty', input.context, link.line, {
          url: link.url,
        }),
      )
      continue
    }

    if (/^(?:https?:|mailto:|tel:)/i.test(rawUrl)) {
      continue
    }

    if (/^(?:javascript:|vbscript:|data:)/i.test(rawUrl)) {
      errors.push(
        cloudError(
          'CLOUD_BROKEN_LINK',
          `Unsupported link scheme "${rawUrl}"`,
          input.context,
          link.line,
          { url: rawUrl },
        ),
      )
      continue
    }

    const hashIdx = rawUrl.indexOf('#')
    const rawPathPart = hashIdx >= 0 ? rawUrl.slice(0, hashIdx) : rawUrl
    const rawFragment = hashIdx >= 0 ? rawUrl.slice(hashIdx + 1) : undefined
    const fragment = rawFragment !== undefined && rawFragment.length > 0 ? safeDecodeFragment(rawFragment) : undefined
    const pathWithoutQuery = rawPathPart.split('?')[0]

    // 1. Intra-page anchor link (#anchor)
    if (!pathWithoutQuery) {
      if (fragment !== undefined && !currentAnchors.has(fragment)) {
        errors.push(
          cloudError(
            'CLOUD_BROKEN_LINK',
            `Broken intra-page anchor "#${fragment}"`,
            input.context,
            link.line,
            { url: rawUrl, anchor: fragment },
          ),
        )
      }
      continue
    }

    // 2. Site-absolute (/docs/..., /reference/...) or extensionless relative (./cluster-privileges)
    let resolvedRoute: string
    if (pathWithoutQuery.startsWith('/')) {
      resolvedRoute = normalizeRoutePath(pathWithoutQuery)
    } else {
      try {
        const parsed = new URL(pathWithoutQuery, `https://zdoc.local${currentRoute}`)
        resolvedRoute = normalizeRoutePath(parsed.pathname)
      } catch {
        errors.push(
          cloudError(
            'CLOUD_BROKEN_LINK',
            `Invalid internal link path "${rawUrl}"`,
            input.context,
            link.line,
            { url: rawUrl },
          ),
        )
        continue
      }
    }

    // Check if it targets the current page itself
    const canonicalTargetRoute = input.siteIndex ? resolveRedirectedRoute(resolvedRoute, input.siteIndex) : resolvedRoute
    if (canonicalTargetRoute === currentRoute) {
      if (fragment !== undefined && !currentAnchors.has(fragment)) {
        errors.push(
          cloudError(
            'CLOUD_BROKEN_LINK',
            `Broken anchor "${rawUrl}": anchor "#${fragment}" not found on "${currentRoute}"`,
            input.context,
            link.line,
            { url: rawUrl, route: canonicalTargetRoute, anchor: fragment },
          ),
        )
      }
      continue
    }

    if (!input.siteIndex) {
      continue
    }

    const target = input.siteIndex.routes.get(canonicalTargetRoute)
    if (!target) {
      errors.push(
        cloudError(
          'CLOUD_BROKEN_LINK',
          `Broken site link "${rawUrl}": target route "${canonicalTargetRoute}" not found in zdoc site index`,
          input.context,
          link.line,
          { url: rawUrl, route: canonicalTargetRoute },
        ),
      )
      continue
    }

    if (fragment !== undefined && target.anchors !== null && !target.anchors.has(fragment)) {
      errors.push(
        cloudError(
          'CLOUD_BROKEN_LINK',
          `Broken cross-page anchor "${rawUrl}": anchor "#${fragment}" not found on "${canonicalTargetRoute}"`,
          input.context,
          link.line,
          { url: rawUrl, route: canonicalTargetRoute, anchor: fragment },
        ),
      )
    }
  }

  return errors
}
