import { posix } from 'node:path'
import { resolveSiteProfile } from '@zilliz/site-config'
import { rewriteDocHref } from '../../../docs-ui/src/shared/links/rewriteDocLinks.ts'
import { collectPageAnchors, normalizeRoutePath, prepareMdxHeadingMarkdown } from '../cloud-docs/core/links.ts'
import type { CloudManual } from '../cloud-docs/core/types.ts'
import { isEscapedAt, maskCodeAndComments, scanJsxOpenTag } from '../localized-docs/core/ui-tags.ts'
import { addLegacyCloudAnchors } from '../shared-docs/adapters/channel-heading-aliases.ts'
import { maskMarkdownRanges } from '../shared-docs/core/links/anchors.ts'
import { collectReferences } from '../shared-docs/core/links/references.ts'

export type GuideLinkRoute = {
  page: string
  manual: CloudManual
  /** Compiled TOC route and the same product's page.yaml publish.path. */
  route: string
  path: string
  /** Product-expanded current Markdown. Only null means the mount is hidden. */
  before: string | null
  after: string | null
}

export type GuideLinkIssue = {
  page: string
  manual: CloudManual
  /** One-based line in the projected after view, at the use (not the definition). */
  line: number
  target: string
  reason: string
}

const site = resolveSiteProfile('en')
const redirects = new Map(site.redirects.rules.map(rule => [rule.from, rule.to]))

// The Cloud heading parser already masks front matter, nested fences, MDX
// comments and opaque HTML. CodeBlock examples are also opaque in both views.
function visibleMarkdown(markdown: string) {
  const source = prepareMdxHeadingMarkdown(markdown)
  if (!source.includes('<CodeBlock')) return source
  const masked = maskCodeAndComments(source)
  const ranges: [number, number][] = []
  for (const { index } of masked.matchAll(/<CodeBlock(?=[\s/>])/g)) {
    if (isEscapedAt(masked, index)) continue
    const tag = scanJsxOpenTag(source, index)
    if (!tag || tag.selfClosing) continue
    const end = masked.indexOf('</CodeBlock>', tag.end)
    if (end >= 0) ranges.push([index, end + '</CodeBlock>'.length])
  }
  return maskMarkdownRanges(source, ranges)
}

/** Include the same legacy bookmarks as compileCloudPage. Keep the inserted
 * lines out of the link scan so issue locations still refer to the projection. */
export function guideAnchors(body: string): Set<string> {
  const markdown = visibleMarkdown(body)
  if (!markdown.includes('<')) return collectPageAnchors(markdown)
  const inputLines = markdown.split('\n')
  const adapted = addLegacyCloudAnchors({
    markdown, components: [],
    provenance: { inputLines, outputLines: inputLines.map((_, index) => index + 1) },
  })
  return collectPageAnchors(adapted.markdown)
}

// Give the shared Markdown scanner a static href for MDX link props. Preserve the
// opening line, let it handle escapes and code spans, and never run expressions.
function linkMarkdown(source: string) {
  if (!/\s(?:to|href)\s*=/.test(source)) return source
  const masked = maskCodeAndComments(source)
  let result = ''
  let cursor = 0
  for (let at = masked.indexOf('<'); at >= 0; at = masked.indexOf('<', at + 1)) {
    if (isEscapedAt(masked, at)) continue
    const tag = scanJsxOpenTag(source, at)
    if (!tag) continue
    const start = at
    at = tag.end - 1
    if (!tag.exprRanges.length && !/\sto\s*=/.test(tag.rawTag)) continue
    const values = [...tag.attrStringRanges.map(([a, b]) => [a - 1, b + 1]), ...tag.exprRanges]
    for (const [from, to] of values) {
      if (!/\s(?:href|to)\s*=\s*$/.test(source.slice(start, from))) continue
      const value = source.slice(from, to)
      const literal = value.startsWith('{') ? value.slice(1, -1).trim() : value
      const quoted = /^(?:"[^"\\\n]*"|'[^'\\\n]*'|`[^`\\\n]*`)$/.test(literal) && !literal.includes('${')
      const href = quoted ? literal.slice(1, -1).replace(/"/g, '&quot;') : '{dynamic}'
      result += source.slice(cursor, start) + '<a href="' + href + '" />' + '\n'.repeat(tag.rawTag.split('\n').length - 1)
      cursor = tag.end
      break
    }
  }
  return result + source.slice(cursor)
}

const fileKey = (manual: CloudManual, path: string) => manual + '/' + path.replace(/\.mdx?$/i, '')

type Destination = { target: string; route: string; fragment: string } | { target: string; reason: string }

function destination(source: GuideLinkRoute, url: string, files: Map<string, string>): Destination | undefined {
  const href = rewriteDocHref(url.trim(), 'en')
  const unknown = { target: '链接目标', reason: '链接地址或锚点待核实，无法静态解析' }
  if (!href) return unknown
  try {
    const resolved = new URL(href, site.url + source.route)
    if (resolved.origin !== site.url) return
    let route = normalizeRoutePath(decodeURIComponent(resolved.pathname))
    const path = href.split(/[?#]/, 1)[0]
    const relativeFile = !path.startsWith('/') && /\.mdx?$/i.test(path)
    if (!relativeFile && !/^\/(?:en\/)?docs(?:\/|$)/.test(route)) return
    const fragment = decodeURIComponent(resolved.hash.slice(1))
    // Report a route and fragment only, never query values or arbitrary MDX.
    if (/[^\p{L}\p{M}\p{N}./_:~-]/u.test(route + fragment) || /%2f|%5c/i.test(resolved.pathname)) return unknown
    // A Markdown filename is relative to the published document within its
    // manual. Extensionless links instead resolve against the public TOC URL.
    if (relativeFile) {
      const file = posix.join(posix.dirname(source.path), decodeURIComponent(path))
      const match = files.get(fileKey(source.manual, file))
      if (!match) return { target: file, reason: '发布文件路径待核实，未找到对应的指南页面' }
      route = match
    }
    const visited = new Set<string>()
    while (redirects.has(route) && !visited.has(route)) {
      visited.add(route)
      route = redirects.get(route)!
    }
    return { route, fragment, target: route + (fragment ? '#' + fragment : '') }
  } catch {
    return unknown
  }
}

export type RetiredRoute = Pick<GuideLinkRoute, 'manual' | 'route' | 'path'>

/** Compare projected current views only. A surviving source can lose its target
 * even when the source itself was outside the selection. */
export function guideLinkIssues(routes: GuideLinkRoute[], retired: RetiredRoute[] = []): GuideLinkIssue[] {
  const pages = new Map(routes.map(page => [normalizeRoutePath(page.route), page]))
  const files = new Map([...routes, ...retired].map(page => [fileKey(page.manual, page.path), normalizeRoutePath(page.route)]))
  const removed = new Set(retired.map(page => normalizeRoutePath(page.route)))
  const anchors = new Map<string, Set<string>>()
  const issues: GuideLinkIssue[] = []
  const changedTargets = new Set(routes.filter(page => page.before !== null && page.before !== page.after)
    .map(page => normalizeRoutePath(page.route)))
  for (const route of removed) changedTargets.add(route)
  function reason(link: Destination, side: 'before' | 'after') {
    if ('reason' in link) return link.reason
    // A shared mount proves removal of the route, even without its source.
    if (removed.has(link.route)) return side === 'before' ? undefined : '该链接指向将退役的页面，请核对发布范围'
    const page = pages.get(link.route)
    if (!page) return '目标路由待核实，当前指南目录中没有对应页面'
    const body = page[side]
    if (body === null) return '目标页面在试算后的当前版不可见，请核对发布范围'
    if (!link.fragment) return
    if (!anchors.has(body)) anchors.set(body, guideAnchors(body))
    if (!anchors.get(body)!.has(link.fragment)) return '当前版目标页面缺少该锚点，请核对对应章节'
  }
  for (const source of routes) {
    const unchanged = source.after === source.before
    if (source.after === null || (unchanged && !changedTargets.size)) continue
    function links(body: string | null) {
      if (body === null) return []
      return collectReferences(linkMarkdown(visibleMarkdown(body))).links.flatMap(ref => {
        const link = destination(source, ref.url, files)
        if (!link || (unchanged && (!('route' in link) || !changedTargets.has(link.route)))) return []
        return [{ link, line: ref.line, label: ref.text }]
      })
    }
    const after = links(source.after)
    // Match unchanged uses first, then label-only edits. Line numbers can
    // shift, and a second use of a broken link can precede the original.
    const remaining = after.flatMap(({ link, line, label }) => {
      const problem = reason(link, 'after')
      return problem ? [{ target: link.target, line, label, reason: problem }] : []
    })
    if (!remaining.length) continue
    const previous = (unchanged ? after : links(source.before)).filter(({ link }) => reason(link, 'before'))
    for (const exact of [true, false]) {
      for (let i = previous.length - 1; i >= 0; i--) {
        const { link, label } = previous[i]
        const index = remaining.findIndex(item => item.target === link.target && (!exact || item.label === label))
        if (index < 0) continue
        previous.splice(i, 1)
        remaining.splice(index, 1)
      }
    }
    for (const { line, target, reason } of remaining) {
      issues.push({ page: source.page, manual: source.manual, line, target, reason })
    }
  }
  return issues
}
