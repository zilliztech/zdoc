import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { CLOUD_MANUALS, parseCloudVariables } from '../cloud-docs/core/config.ts'
import { targetForCloudManual } from '../cloud-docs/core/handoff/receipt.ts'
import { sha256Hex, type CloudManual } from '../cloud-docs/core/types.ts'
import { filterCodeVariants } from '../localized-docs/adapters/code-variant-filter.ts'
import { maskCodeAndCommentsWithRanges } from '../localized-docs/core/ui-tags.ts'
import { RealMd2md } from '../shared-docs/adapters/md2md.ts'
import { markdownLines } from '../shared-docs/core/blocks.ts'
import { GUIDES_CANONICAL_CONFIG_DIR } from '../shared-docs/core/guides-config.ts'
import { filterContent } from '../shared-docs/core/transforms/filter.ts'
import { isRepositoryPath } from '../shared-docs/core/yaml.ts'
import type { TocGuidesControlPlaneView } from '../toc/core/control-plane.ts'
import type { SidebarItem, TocChannel } from '../toc/core/types.ts'
import { decode, readGit } from './git-reader.ts'
import { publishedFiles } from './guide-evidence.ts'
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
  incomplete?: (keyof Visibility)[]
  reason: string
  fix: string
}

const sourceFile = (page: string) => 'cloud-docs/guides/pages/' + page + '/source.md'
const digest = (value: unknown) => sha256Hex(JSON.stringify(value))
const product = (manual: CloudManual) => manual === 'guides' ? 'SaaS' : 'BYOC'
const absent = { current: false, next: false }

type Position = { parent: string; key: string; siblings: string[]; channel: TocChannel }

// A page can be mounted under different parents on SaaS and BYOC. Use the compiled
// sidebars for placement, ignoring line numbers and unrelated sibling insertions.
function placements(view: TocGuidesControlPlaneView) {
  const { compiled } = view
  const positions = new Map<string, Position[]>()
  // A shortcut to an existing route has no compiled page binding. Keep
  // its location together with that route, including navigation-only moves.
  const links = new Map<string, (Position & { label: string })[]>()
  function visit(sidebar: string, items: SidebarItem[], trail: string[]) {
    const siblings = items.flatMap(item => item.key ? [item.key] : [])
    const parent = digest(trail)
    for (const item of items) {
      if (item.key) {
        const id = sidebar + '/' + item.key
        const channel = item.customProps?.channel ?? 'current'
        if (item.type === 'link') {
          const route = sidebar + ':' + item.href.split('#')[0]
          const link: Position & { label: string } = { parent, key: item.key, siblings, channel, label: item.label }
          links.set(route, [...(links.get(route) ?? []), link])
        }
        positions.set(id, [...(positions.get(id) ?? []), { parent, key: item.key, siblings, channel }])
      }
      if (item.type === 'category') visit(sidebar, item.items, [...trail, item.key ?? item.label])
    }
  }
  visit('guides', compiled.guidesSidebar, [])
  visit('guides-byoc', compiled.guidesByocSidebar, [])
  visit('releases', compiled.releasesSidebar, [])
  const extra = view.sections.find(section => section.isExtraSidebar)?.file
  const mounts = new Map<string, { file: string; placement: string; positions: Position[]; channel: TocChannel }[]>()
  for (const binding of compiled.pageBindings) {
    if (binding.hidden) continue
    const { pageId, manual, key, sectionFile, label, isCategoryIndex, channel } = binding
    const sidebar = sectionFile === extra ? 'releases' : manual
    const places = (positions.get(sidebar + '/' + key) ?? []).filter(place => place.channel === channel)
    const shortcuts = links.get(sidebar + ':' + binding.route) ?? []
    const placement = digest([key, label, isCategoryIndex, places.map(place => place.parent),
      shortcuts.map(link => [link.key, link.label, link.parent, link.channel])])
    places.push(...shortcuts.filter(link => link.key !== key))
    const id = pageId + '/' + manual
    mounts.set(id, [...(mounts.get(id) ?? []), { file: 'toc/en/guides/' + sectionFile, placement, positions: places, channel }])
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

// Strip only prose comments. The same delimiters inside code are visible.
function visibleLines(markdown: string) {
  const text = markdown.replace(/\r\n?/g, '\n')
  if (!/<!--|\{\s*\/|\S $/m.test(text)) return markdownLines(text).filter(line => line.trim())
  const { proseCommentRanges, htmlCommentRanges, fenceRanges, masked } = maskCodeAndCommentsWithRanges(text)
  const chars = text.split('')
  for (const [start, end] of [...proseCommentRanges, ...htmlCommentRanges]) {
    for (let i = start; i < end; i++) if (chars[i] !== '\n') chars[i] = ''
  }
  const code = new Set<number>()
  for (const { start, end } of fenceRanges) {
    for (let i = start; i <= end; i++) code.add(i)
  }
  const maskedLines = markdownLines(masked)
  return markdownLines(chars.join('')).map((line, i) => {
    // Projection can leave a separator before an inline preview. Preserve
    // fenced and indented code, backslashes and Markdown's two-space breaks.
    if (code.has(i) || (/^(?: {4}|\t)/.test(line) && !maskedLines[i].trim())) return line
    return line.replace(/(?<=[^\s\\]) $/u, '')
  }).filter(line => line.trim())
}

const config = GUIDES_CANONICAL_CONFIG_DIR.en + '/'
const variablesFile = config + 'Variables.json'

// md2md resolves nested fragments from disk. Supply only regular Git blobs
// from this commit, in a private directory shared by this revision's views.
export function templates(root: string, sha: string, fragmentRoot: string, side: string, issues: ScanIssue[]) {
  const listing = readGit(root, ['ls-tree', '-rz', '--name-only', sha, '--', variablesFile, config + 'fragments/'])
  const paths = decode(listing).split('\0').filter(path => path === variablesFile ||
    (path.startsWith(config + 'fragments/') && path.endsWith('.md') && isRepositoryPath(path)))
  const files = publishedFiles(root, sha, paths)
  const parsed = parseCloudVariables(files.get(variablesFile) ?? '{}')
  if ('errors' in parsed || (paths.includes(variablesFile) && !files.has(variablesFile))) {
    issues.push({ file: variablesFile, reason: side + ' 待核实，请检查英文指南变量配置的格式和文件类型' })
  }
  const variables = 'variables' in parsed ? parsed.variables : {}
  for (const [file, text] of files) {
    if (file === variablesFile) continue
    const path = join(fragmentRoot, file.slice(config.length))
    try {
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, text, { flag: 'wx' })
    } catch {
      // A filename collision or filesystem limit affects only its consumers.
      files.delete(file)
    }
  }
  const md2md = new RealMd2md()
  return (content: string, sourceName: string) => {
    let result: ReturnType<RealMd2md['preprocess']>
    try {
      result = md2md.preprocess({ content, sourceName, variables, fragmentRoot })
    } catch {
      return { issue: 'PREPROCESS_FAILED' }
    }
    if (!result.ok) {
      // Error messages contain the original token and sometimes private values.
      const { code, file, line } = result.errors[0]
      const origin = file && files.has(config + file) ? config + file : sourceName
      return { issue: code + ' · ' + origin + (line ? ' · ' + line : '') }
    }
    // Case-insensitive filesystems must not resolve a different Git path.
    if (result.dependencies.fragments.some(dep => !files.has(config + dep.path))) return { issue: 'FRAGMENT_NOT_FOUND' }
    return { lines: visibleLines(result.content), markdown: result.content }
  }
}

// Match the Cloud compiler's order: project Feature/NextChannel first, then
// select this manual's prose and code variants before expanding templates.
export function productText(markdown: string, file: string, manual: CloudManual) {
  const target = targetForCloudManual(manual)
  const filtered = filterContent(markdownLines(markdown).map((text, i) => ({
    text, origin: { file, line: i + 1, kind: 'inline' as const },
  })), target)
  if ('errors' in filtered) throw new Error('Invalid product filters')
  return filterCodeVariants(filtered.lines.map(line => line.text).join('\n'), target)
}

// Use the same visibility rules for a feature block in the ownership summary.
export function visibleProductText(text: string, file: string, manual: CloudManual) {
  return visibleLines(productText(text, file, manual)).join('\n')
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
  current?: string[]
  next?: string[]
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
  const { pages, scan, projections, view, keyOwners } = snapshot
  for (const issue of scan.issues) issues.push({ file: issue.file, reason: side + ' 待核实 · ' + issue.reason })
  if (!view) return
  const sources = new Map(scan.sources.map(source => [source.page, source]))
  const mounts = placements(view)
  const fragmentRoot = mkdtempSync(join(tmpdir(), 'guide-risk-'))
  try {
    const expand = templates(root, sha, fragmentRoot, side, issues)
    const targets = compareInputs(scan.sources, projections, mounts, expand, side, issues)
    return { pages, sources, targets, view, projections, keyOwners }
  } catch {
    issues.push({ file: config, reason: side + ' 待核实，无法读取英文指南变量和片段' })
  } finally {
    rmSync(fragmentRoot, { recursive: true, force: true })
  }
}

function compareInputs(sources: GuideSource[], projections: ReturnType<typeof guideSnapshot>['projections'],
  mounts: ReturnType<typeof placements>, expand: ReturnType<typeof templates>, side: string, issues: ScanIssue[]) {
  const targets = new Map<string, Target>()
  for (const source of sources) {
    const { page, file, sourceSha256, activeFeatures } = source
    const projection = projections.get(page)!
    for (const { manual, path, routeChannel = source.channel } of source.publish) {
      const key = page + '/' + manual
      const entries = mounts.get(key)!
      const visibility = { current: routeChannel !== 'next', next: routeChannel !== 'retire-in-next' }
      // For a paired route the page stays live on both deployments, but which
      // parent serves which channel can change. A single gate has its own row.
      const placement = digest([path, entries.map(entry => [entry.file, entry.placement, entries.length > 1 && entry.channel])])
      function lines(markdown: string, channel: string) {
        const scope = [side, product(manual), channel].join(' · ') + ' 待核实'
        let text: string
        try {
          text = productText(markdown, file, manual)
        } catch {
          issues.push({ file, reason: scope + '，请检查正文和代码中的产品筛选标记' })
          return
        }
        const result = expand(text, file)
        if (result.issue) issues.push({ file, reason: scope + '，请检查变量或片段 · ' + result.issue })
        return result.lines
      }
      const current = lines(projection.currentMarkdown, projection.hasChannelDiff ? 'current' : 'current/next')
      const next = projection.hasChannelDiff ? lines(projection.nextMarkdown, 'next') : current
      targets.set(key, {
        visibility, current, next, placement, files: entries.map(entry => entry.file),
        positions: entries.flatMap(entry => entry.positions),
        revision: digest([page, sourceSha256, activeFeatures, placement, visibility, current, next]),
      })
    }
  }
  return targets
}

type Revision = NonNullable<ReturnType<typeof readRevision>>

// Only pair deleted and added page IDs with one-to-one evidence. A copy or
// ambiguous match must retain its own new-page warning.
function renames(base: Revision, head: Revision, issues: ScanIssue[]) {
  const removed = [...base.sources.values()].filter(row => !head.pages.has(row.page))
  const created = [...head.sources.values()].filter(row => !base.pages.has(row.page))
  const stable = new Set<string>()
  const ambiguous = new Set<string>()
  for (const [key, prior] of base.keyOwners) {
    const current = head.keyOwners.get(key)
    if (!current) continue
    if (prior.size === 1 && current.size === 1) {
      stable.add([...prior][0] + '/' + [...current][0])
    } else if (removed.some(row => prior.has(row.page))) {
      for (const page of current) ambiguous.add(page)
    }
  }
  const matches = (a: GuideSource, b: GuideSource) => stable.has(a.page + '/' + b.page) || a.sourceSha256 === b.sourceSha256 ||
    a.publish.some(old => b.publish.some(now => old.manual === now.manual && old.path === now.path))
  const pairs = new Map<string, string>()
  for (const now of created) {
    const prior = removed.filter(old => matches(old, now))
    if (!prior.length && !ambiguous.has(now.page)) continue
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
      const a = old.targets.get(oldKey)
      const b = now.targets.get(key)
      if (!a && !b) continue
      // A broken new or removed page has no trustworthy body evidence.
      // A retained page still has independent placement/visibility evidence.
      if (!a && !b?.current && !b?.next || !b && !a?.current && !a?.next) continue
      const before = a?.visibility ?? absent
      const after = b?.visibility ?? absent
      function report(kind: Kind, visibility = after, order?: number[][]) {
        const id = 'en/cloud/' + key + '/' + kind
        const incomplete = (['current', 'next'] as const).filter(channel =>
          (a && !a[channel]) || (b && !b[channel]))
        const hint = advice(kind, visibility)
        if (kind === 'body' && incomplete.length) {
          hint.reason = (visibility.current ? '当前版' : '预览版') + ' · ' + reasons.body + '，另一版待核实'
        }
        items.push({
          id, fingerprint: digest([id, a?.revision, b?.revision, order]), site: 'en', product: product(manual), manual,
          page, ...(prior === page ? {} : { previousPage: prior }), file: sourceFile(page),
          tocFiles: [...new Set([...(a?.files ?? []), ...(b?.files ?? [])])].sort(),
          kind, status: !incomplete.length && !visibility.current && visibility.next ? 'preview' : 'review',
          before, ...visibility, ...hint, ...(incomplete.length ? { incomplete } : {}),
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
        const current = after.current && !!a.current && !!b.current && added(a.current, b.current)
        const next = after.next && !!a.next && !!b.next && added(a.next, b.next)
        if (current || next) report('body', { current, next })
      }
    }
  }
  return { items, issues }
}
