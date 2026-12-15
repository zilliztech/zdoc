import MarkdownIt from 'markdown-it'
import { prepareMdxHeadingMarkdown } from '../../localized-docs/core/review-gate.ts'
import { cloudAnchor, collectExplicitAnchors, headingText } from '../../shared-docs/core/links/anchors.ts'
import { collectReferences } from '../../shared-docs/core/links/references.ts'
import type { CloudDocsError, CloudManual, DiagnosticContext, ZdocSiteIndex } from './types.ts'
import { cloudError } from './types.ts'

export { prepareMdxHeadingMarkdown }

const EXPLICIT_HEADING_ID_RE = /\s*\\?\{#([A-Za-z0-9_.:-]+)\}\s*$/u
const mdxHeadingParser = new MarkdownIt({ html: false }).disable('code')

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
