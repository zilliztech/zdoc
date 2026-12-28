import type { TocGuidesControlPlaneView } from '../toc/core/control-plane.ts'
import type { SidebarItem, TocManual } from '../toc/core/types.ts'
import { guideAnchors, type GuideLinkRoute } from './guide-links.ts'

type NavigationIssue = { code: 'extra' | 'link'; target: string; manual: string; reason: string }

function navigation(view: TocGuidesControlPlaneView) {
  const { compiled } = view
  const next = new Set(compiled.expectedChannelRoutes.nextRoutes)
  const visible = new Map<string, { target: string; manual: TocManual }>()
  const documents = new Map<string, string>()
  for (const binding of compiled.pageBindings) {
    if (binding.hidden) continue
    const { route, manual, docId, pageId } = binding
    const scope = view.pagesById.get(pageId)?.owner === 'shared-docs' ? 'shared' : 'cloud'
    documents.set(manual + '/' + docId, route)
    if (!next.has(route)) visible.set(route, { manual, target: 'en/' + scope + '/' + pageId })
  }
  // A child's explicit current channel does not overcome a hidden category.
  // Compare the actual sidebar entries separately from published page routes.
  const entries = new Map<string, { href: string; manual: TocManual; shortcut: boolean }>()
  function visit(items: SidebarItem[], manual: TocManual, parent: string) {
    for (const [i, item] of items.entries()) {
      if (item.customProps?.channel === 'next' || item.type === 'html') continue
      const key = parent + '/' + (item.key ?? i)
      const id = item.type === 'category' ? item.link?.id : item.type === 'doc' ? item.id : undefined
      const href = item.type === 'link' ? item.href : id && documents.get(manual + '/' + id)
      if (href) entries.set(key + ':' + href, { href, manual, shortcut: item.type === 'link' })
      if (item.type === 'category') visit(item.items, manual, key)
    }
  }
  visit(compiled.guidesSidebar, 'guides', 'saas')
  visit(compiled.guidesByocSidebar, 'guides-byoc', 'paas')
  const extra = view.sections.find(section => section.isExtraSidebar)
  const manual = compiled.pageBindings.find(b => b.sectionFile === extra?.file)?.manual
  visit(compiled.releasesSidebar, manual ?? 'guides', 'releases')
  return { visible, entries }
}

export function navigationIssues(before: TocGuidesControlPlaneView, after: TocGuidesControlPlaneView,
  pages: GuideLinkRoute[]): NavigationIssue[] {
  const issues: NavigationIssue[] = []
  const a = navigation(before)
  const b = navigation(after)
  const bodies = new Map(pages.map(page => [page.route, page]))
  for (const [route, { target, manual }] of new Map([...a.visible, ...b.visible])) {
    if (a.visible.has(route) === b.visible.has(route) || bodies.has(route)) continue
    issues.push({ code: 'extra', target, manual, reason: '该开关还会改变试算范围外的页面，请另行核对。' })
  }
  for (const [key, { href, manual, shortcut }] of b.entries) {
    const added = !a.entries.has(key)
    const [route, anchor] = href.split('#')
    const page = bodies.get(route)
    if (!added && (!page || page.before === page.after)) continue
    if (!route.startsWith('/docs/')) {
      if (added) issues.push({ code: 'extra', manual, target: '目录链接', reason: '将同时显示其他目录链接，请核对目标。' })
      continue
    }
    const target = href
    if (!b.visible.has(route) && (added || a.visible.has(route))) {
      issues.push({ code: 'link', manual, target, reason: '目录指向的页面在试算后不可见。' })
    } else if (anchor && (!page?.after || !guideAnchors(page.after).has(anchor)) &&
        (added || (page?.before && guideAnchors(page.before).has(anchor)))) {
      issues.push({ code: 'link', manual, target, reason: '目录指向的锚点在试算后无法核实。' })
    } else if (added && (shortcut || a.visible.has(route))) {
      issues.push({ code: 'extra', manual, target, reason: '将同时显示其他目录入口，请核对导航范围。' })
    }
  }
  return issues
}
