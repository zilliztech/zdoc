import { previewGuides } from './guide-preview.ts'
import { readGroups } from './assignment.ts'
import { writingReview } from './writing.ts'
import { parseArgs } from 'node:util'
import { pinned, readGit } from './git-reader.ts'
import { cloudPublicationPath } from '../cloud-docs/core/handoff/receipt.ts'
import { fallbackRevision, readAuthority, readGuideOutputs } from './outputs.ts'
import { collect, type SourceResult } from './additional.ts'
import { scanLocalizedGuides } from './localized-guides.ts'
import { scanSharedGuides } from './shared-guides.ts'
import { scanReferenceManuals } from './reference-manuals.ts'
import { scanSdkManuals } from './sdk-manuals.ts'
import { scanRest } from './rest.ts'
import { buildInventory, renderMarkdown } from './report.ts'
import { scanGuides } from './sources.ts'
import type { GuideSource, ScanIssue } from './types.ts'

function options([action, ...args]: string[]) {
  const usage = new Error('Usage: promotion inventory --master <commit> --dev <commit> [--format json|markdown]')
  if (action !== 'inventory') throw usage
  try {
    const { values, tokens } = parseArgs({
      args, tokens: true,
      options: { master: { type: 'string' }, dev: { type: 'string' }, format: { type: 'string' } },
    })
    const flags = tokens.filter(token => token.kind === 'option')
    if (new Set(flags.map(flag => flag.name)).size !== tokens.length) throw usage
    const { master, dev, format = 'json' } = values
    if (!master || !dev || !pinned.test(master) || !pinned.test(dev)) throw usage
    if (format !== 'json' && format !== 'markdown') throw usage
    return { master, dev, format }
  } catch {
    throw usage
  }
}

// A promotion can remove the final marker from master before dev has published
// the change. Include the last published candidates when inspecting master.
function guideInventory(root: string, master: string, dev: string, sources: SourceResult[]) {
  const issues: ScanIssue[] = []
  const authority = readAuthority(root, dev, issues)
  const published = authority?.master_commit
  const history = new Map<string, Map<string, GuideSource>>()
  function at(revision: string) {
    if (!history.has(revision)) {
      const pages = new Map<string, GuideSource>()
      try {
        // A new product gate can affect a page with no previous markers.
        const previous = scanGuides(root, revision, 'all')
        for (const row of previous.sources) pages.set(row.page, row)
        if (previous.issues.length) {
          issues.push({ file: cloudPublicationPath(), reason: '上次发布的部分来源无法核对' })
        }
      } catch {
        issues.push({ file: cloudPublicationPath(), reason: '无法读取上次发布的源提交 ' + revision })
      }
      history.set(revision, pages)
    }
    return history.get(revision)!
  }
  if (!published) {
    issues.push({ file: cloudPublicationPath(), reason: '缺少有效的英文发布记录，无法核对尚未同步的旧标记' })
  }
  const old = new Map(published && published !== master ? at(published) : [])
  const revisions = new Map<string, string>()
  for (const row of authority?.pages ?? []) {
    if (row.status !== 'fallback') continue
    const sha = fallbackRevision(root, dev, row.page)
    const retained = sha && at(sha).get(row.page)
    if (sha && retained) {
      old.set(row.page, retained)
      revisions.set(row.page, sha)
    } else {
      issues.push({ file: cloudPublicationPath(), reason: '无法追溯回退页面的旧标记 · ' + row.page })
    }
  }
  const gated = new Set([...old.values()].filter(row => row.bindings.length).map(row => row.page))
  let scan
  try {
    scan = scanGuides(root, master, gated)
  } catch {
    issues.push({ file: 'cloud-docs/guides', reason: '英文指南扫描未完成，请核对源提交和特性声明' })
    return buildInventory(master, dev, { pagesScanned: 0, sources: [], issues }, () => [], sources)
  }
  scan.issues.push(...issues)
  for (const source of scan.sources) {
    const before = old.get(source.page)
    for (const binding of before?.bindings ?? []) {
      const retained = source.bindings.some(b => b.kind === binding.kind && b.feature === binding.feature)
      if (!retained) source.bindings.push({ ...binding, revision: revisions.get(source.page) ?? published })
    }
  }
  const found = new Set(scan.sources.map(row => row.page))
  for (const missing of old.values()) {
    if (!gated.has(missing.page) || found.has(missing.page)) continue
    const revision = revisions.get(missing.page) ?? published
    scan.sources.push({ ...missing, revision, bindings: missing.bindings.map(binding => ({ ...binding, revision })) })
  }
  return buildInventory(master, dev, scan, source => {
    const before = old.get(source.page)
    // Keep removed routes visible until the new table of contents is published.
    const active = source.revision ? [] : source.publish
    const removed = (before?.publish ?? []).filter(route =>
      !active.some(current => current.manual === route.manual))
    const outputs = readGuideOutputs(root, dev, { ...source, publish: [...active, ...removed] }, authority)
    if (published === master) return outputs
    // The receipt can stay at "current" while one product route changes.
    return outputs.map((view, index) => {
      const prior = before?.publish.find(target => target.manual === view.manual)
      if (view.status !== 'verified') return view
      if (!prior) {
        return { manual: view.manual, path: view.path, status: 'unverified' as const, reason: '无法核对已发布的产品目录通道' }
      }
      if (!active[index] || prior.routeChannel !== active[index].routeChannel) {
        return { manual: view.manual, path: view.path, status: 'waiting-sync' as const, reason: '该产品的目录通道尚未同步' }
      }
      return view
    })
  }, sources, () => readGroups(root, master))
}

export function inventoryCommand(root: string, argv: string[]) {
  if (argv[0] === 'preview-guides') return previewGuides(root, argv.slice(1))
  if (argv[0] === 'review') return writingReview(root, argv.slice(1))
  const { master, dev, format } = options(argv)
  for (const [name, sha] of Object.entries({ master, dev })) {
    try {
      if (readGit(root, ['cat-file', '-t', sha]).toString().trim() === 'commit') continue
    } catch {
      // A missing object must fail the scan without exposing the local Git command or paths.
    }
    throw new Error('Expected an available ' + name + ' commit')
  }
  const report = guideInventory(root, master, dev, [
    collect('REST', () => scanRest(root, master, dev)),
    collect('共享指南', () => scanSharedGuides(root, master, dev)),
    collect('中文指南', () => scanLocalizedGuides(root, master, dev)),
    ...scanReferenceManuals(root, master, dev),
    ...scanSdkManuals(root, master, dev),
  ])
  return format === 'markdown' ? renderMarkdown(report) : JSON.stringify(report, null, 2) + '\n'
}
