import { CLOUD_MANUALS } from '../cloud-docs/core/config.ts'
import { targetForCloudManual } from '../cloud-docs/core/handoff/receipt.ts'
import { sha256Hex, type CloudManual } from '../cloud-docs/core/types.ts'
import { filterCodeVariants } from '../localized-docs/adapters/code-variant-filter.ts'
import { markdownLines } from '../shared-docs/core/blocks.ts'
import { filterContent } from '../shared-docs/core/transforms/filter.ts'
import type { TocGuidesControlPlaneView } from '../toc/core/control-plane.ts'
import type { SidebarItem } from '../toc/core/types.ts'
import { guideSnapshot } from './sources.ts'
import type { GuideSource, ScanIssue } from './types.ts'

type Kind = 'new-page' | 'renamed' | 'moved' | 'visibility' | 'product-added' | 'product-removed' | 'removed' | 'body'
type Visibility = { current: boolean; next: boolean }

export interface GuideRiskItem extends Visibility {
  id: string
  fingerprint: string
  site: 'en'
  product: 'SaaS' | 'BYOC'
  manual: CloudManual
  page: string
  previousPage?: string
  file: string
  tocFiles: string[]
  kind: Kind
  status: 'review' | 'preview'
  /** Page visibility at base. For body rows current/next describe additions in each view. */
  before: Visibility
  reason: string
  fix: string
}

const sourceFile = (page: string) => 'cloud-docs/guides/pages/' + page + '/source.md'
const digest = (value: unknown) => sha256Hex(JSON.stringify(value))
const product = (manual: CloudManual) => manual === 'guides' ? 'SaaS' : 'BYOC'
const absent = { current: false, next: false }

type Position = { parent: string; key: string; siblings: string[] }

// A page can be mounted under different parents on SaaS and BYOC. Use the compiled
// sidebars for placement, ignoring line numbers and unrelated sibling insertions.
function placements(view: TocGuidesControlPlaneView) {
  const { compiled } = view
  const positions = new Map<string, Position[]>()
  function visit(sidebar: string, items: SidebarItem[], trail: string[]) {
    const siblings = items.flatMap(item => item.key ? [item.key] : [])
    const parent = digest(trail)
    for (const item of items) {
      if (item.key) {
        const id = sidebar + '/' + item.key
        positions.set(id, [...(positions.get(id) ?? []), { parent, key: item.key, siblings }])
      }
      if (item.type === 'category') visit(sidebar, item.items, [...trail, item.key ?? item.label])
    }
  }
  visit('guides', compiled.guidesSidebar, [])
  visit('guides-byoc', compiled.guidesByocSidebar, [])
  visit('releases', compiled.releasesSidebar, [])
  const extra = view.sections.find(section => section.isExtraSidebar)?.file
  const mounts = new Map<string, { file: string; placement: string; positions: Position[] }[]>()
  for (const binding of compiled.pageBindings) {
    if (binding.hidden) continue
    const { pageId, manual, key, sectionFile, label, isCategoryIndex } = binding
    const sidebar = sectionFile === extra ? 'releases' : manual
    const places = positions.get(sidebar + '/' + key) ?? []
    const placement = digest([key, label, isCategoryIndex, places.map(place => place.parent)])
    const id = pageId + '/' + manual
    mounts.set(id, [...(mounts.get(id) ?? []), { file: 'toc/en/guides/' + sectionFile, placement, positions: places }])
  }
  return mounts
}

// Compare rank among surviving siblings only. Inserting a new page at the
// beginning of a section must not turn every existing page into a move.
function ranks(positions: Position[], peer: Position[]) {
  return positions.map(({ key, siblings }, i) => {
    const retained = new Set(peer[i].siblings)
    return siblings.filter(sibling => retained.has(sibling)).indexOf(key)
  })
}

// Match the Cloud compiler's order: project Feature/NextChannel first, then
// select this manual's prose and code variants. Never return projected text.
function lines(markdown: string, file: string, manual: CloudManual) {
  const target = targetForCloudManual(manual)
  const filtered = filterContent(markdownLines(markdown).map((text, i) => ({
    text, origin: { file, line: i + 1, kind: 'inline' as const },
  })), target)
  if ('errors' in filtered) throw new Error('Invalid product filters')
  const text = filterCodeVariants(filtered.lines.map(line => line.text).join('\n'), target)
  return markdownLines(text).filter(line => line.trim())
}

// A view consisting only of retained lines in their original order has no
// additions. Replacements (including typo fixes) stay advisory.
function added(before: string[], after: string[]) {
  let i = 0
  for (const line of after) {
    i = before.indexOf(line, i) + 1
    if (!i) return true
  }
  return false
}

type Target = {
  visibility: Visibility
  current: string[]
  next: string[]
  placement: string
  positions: Position[]
  files: string[]
  revision: string
}

function readRevision(root: string, sha: string, side: 'base' | 'head', issues: ScanIssue[]) {
  let snapshot: ReturnType<typeof guideSnapshot>
  try {
    snapshot = guideSnapshot(root, sha)
  } catch (error) {
    if (error instanceof Error && error.message === 'Expected an exact master commit') {
      throw new Error('Expected an exact local ' + side + ' commit')
    }
    const catalog = error instanceof Error && error.message === 'Invalid pinned feature catalog'
    issues.push({ file: catalog ? 'releases/features' : 'cloud-docs/guides', reason: side + ' 待核实，请检查源文件和特性声明' })
    return
  }
  const { pages, scan, projections, view } = snapshot
  for (const issue of scan.issues) issues.push({ file: issue.file, reason: side + ' 待核实 · ' + issue.reason })
  if (!view) return
  const sources = new Map(scan.sources.map(source => [source.page, source]))
  const mounts = placements(view)
  const targets = new Map<string, Target>()
  const invalid = new Set<string>()
  for (const source of scan.sources) {
    const { page, file, sourceSha256, activeFeatures } = source
    const projection = projections.get(page)!
    for (const { manual, path, routeChannel = source.channel } of source.publish) {
      const key = page + '/' + manual
      const entries = mounts.get(key)!
      const visibility = { current: routeChannel !== 'next', next: routeChannel !== 'retire-in-next' }
      const placement = digest([path, entries.map(entry => [entry.file, entry.placement])])
      try {
        const current = lines(projection.currentMarkdown, file, manual)
        const next = projection.hasChannelDiff ? lines(projection.nextMarkdown, file, manual) : current
        targets.set(key, {
          visibility, current, next, placement, files: entries.map(entry => entry.file),
          positions: entries.flatMap(entry => entry.positions),
          revision: digest([page, sourceSha256, activeFeatures, placement, visibility]),
        })
      } catch {
        invalid.add(key)
        issues.push({ file, reason: side + ' · ' + product(manual) + ' 待核实，请检查正文和代码中的产品筛选标记' })
      }
    }
  }
  return { pages, sources, targets, invalid, view, projections }
}

type Revision = NonNullable<ReturnType<typeof readRevision>>

// Only pair deleted and added page IDs with one-to-one evidence. A copy or
// ambiguous match must retain its own new-page warning.
function renames(base: Revision, head: Revision, issues: ScanIssue[]) {
  const removed = [...base.sources.values()].filter(row => !head.pages.has(row.page))
  const created = [...head.sources.values()].filter(row => !base.pages.has(row.page))
  const matches = (a: GuideSource, b: GuideSource) => a.sourceSha256 === b.sourceSha256 ||
    a.publish.some(old => b.publish.some(now => old.manual === now.manual && old.path === now.path))
  const pairs = new Map<string, string>()
  for (const now of created) {
    const prior = removed.filter(old => matches(old, now))
    if (!prior.length) continue
    if (prior.length === 1 && created.filter(row => matches(prior[0], row)).length === 1) {
      pairs.set(now.page, prior[0].page)
    } else {
      issues.push({ file: now.file, reason: '改名关系待核实，无法唯一匹配原页面，请核对删除和新增记录' })
    }
  }
  return pairs
}

const reasons: Record<Kind, string> = {
  'new-page': '新增英文 Cloud 指南',
  'product-added': '已有页面新增产品挂载或恢复可见',
  'product-removed': '该产品不再挂载此页面',
  removed: '原页面已删除',
  renamed: '疑似页面改名，请核对原页面',
  moved: '目录位置、名称或发布路径有变动',
  visibility: '整页的实际通道可见性已改变',
  body: '已有页面的正文、步骤或示例有新增或改写',
}

function advice(kind: Kind, visibility: Visibility) {
  const { current, next } = visibility
  const scope = current ? next ? '当前版和预览版均可见' : '仅当前版可见' : next ? '仅预览版可见' : '两版均不可见'
  if (kind === 'body') {
    const changed = current ? next ? '当前版和预览版' : '仅当前版' : '仅预览版'
    const reason = changed + ' · ' + reasons.body
    return { reason, fix: current ? '请核对当前版新增内容。普通纠错无需登记，未上线内容请用有效的正文或代码预览标记。'
      : '请核对预览版新增内容和产品范围，保留有效的正文或整页预览限制。' }
  }
  const reason = reasons[kind] + '，' + scope
  if (kind === 'new-page' || kind === 'product-added' || kind === 'visibility' && current) {
    return { reason, fix: current ? '未上线内容请为该产品的所有挂载设置 channel: next 或生效的特性限制。已上线补录须由作者逐项确认。'
      : '请保留该产品的整页预览限制，并核对所有目录挂载。' }
  }
  return { reason, fix: '请核对原页面、目录挂载、链接和适用产品，确认可见范围符合预期。' }
}

/** Advisory source comparison only. No publication, approval or merge decision. */
export function guideRisk(root: string, base: string, head: string): { items: GuideRiskItem[]; issues: ScanIssue[] } {
  const items: GuideRiskItem[] = []
  const issues: ScanIssue[] = []
  const old = readRevision(root, base, 'base', issues)
  const now = readRevision(root, head, 'head', issues)
  if (!old || !now) return { items, issues }
  const renamed = renames(old, now, issues)
  const previous = new Set(renamed.values())
  for (const page of [...new Set([...old.pages, ...now.pages])].sort()) {
    if (previous.has(page)) continue
    const prior = renamed.get(page) ?? page
    const existed = old.pages.has(prior)
    const exists = now.pages.has(page)
    // A rejected source or mount is not evidence of a deletion or a new page.
    if (exists && !now.sources.has(page) && !now.view.pagesById.get(page)?.hidden) {
      if (now.projections.has(page) && !now.view.pagesById.has(page) &&
          (!old.projections.has(prior) || old.sources.has(prior) ||
            digest(now.projections.get(page)) !== digest(old.projections.get(prior)))) {
        issues.push({ file: sourceFile(page), reason: '目录挂载待核实，请将页面加入英文指南目录并检查产品范围' })
      }
      continue
    }
    if (existed && !old.sources.has(prior) && (!old.projections.has(prior) ||
        old.view.pagesById.get(prior)?.hidden === false)) continue
    for (const manual of CLOUD_MANUALS) {
      const oldKey = prior + '/' + manual
      const key = page + '/' + manual
      if (old.invalid.has(oldKey) || now.invalid.has(key)) continue
      const a = old.targets.get(oldKey)
      const b = now.targets.get(key)
      if (!a && !b) continue
      const before = a?.visibility ?? absent
      const after = b?.visibility ?? absent
      function report(kind: Kind, visibility = after, order?: number[][]) {
        const id = 'en/cloud/' + key + '/' + kind
        items.push({
          id, fingerprint: digest([id, a?.revision, b?.revision, order]), site: 'en', product: product(manual), manual,
          page, ...(prior === page ? {} : { previousPage: prior }), file: sourceFile(page),
          tocFiles: [...new Set([...(a?.files ?? []), ...(b?.files ?? [])])].sort(),
          kind, status: !visibility.current && visibility.next ? 'preview' : 'review',
          before, ...visibility, ...advice(kind, visibility),
        })
      }
      if (!a) report(existed ? 'product-added' : 'new-page')
      else if (!b) report(exists ? 'product-removed' : 'removed')
      else {
        if (prior !== page) report('renamed')
        else if (a.placement !== b.placement) report('moved')
        else {
          const from = ranks(a.positions, b.positions)
          const to = ranks(b.positions, a.positions)
          if (from.some((rank, i) => rank !== to[i])) report('moved', after, [from, to])
        }
        if (before.current !== after.current || before.next !== after.next) report('visibility')
        const current = after.current && added(a.current, b.current)
        const next = after.next && added(a.next, b.next)
        if (current || next) report('body', { current, next })
      }
    }
  }
  return { items, issues }
}
