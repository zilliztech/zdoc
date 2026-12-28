import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { cloudReceiptPath, validateCloudPageReceipt } from '../cloud-docs/core/receipt.ts'
import { validateChannelTags, validateSourceShell } from '../localized-docs/core/assemble.ts'
import { parseBaselineJson, validateBaselineConsistency } from '../localized-docs/core/baseline.ts'
import { parseLocalizedPageConfig, validatePageId } from '../localized-docs/core/config.ts'
import { localizedReceiptPath, validateLocalizedReceipt, type LocalizedReceipt } from '../localized-docs/core/handoff/receipt.ts'
import { normalizeLocalizedPageUrl } from '../localized-docs/core/handoff/routing.ts'
import { localizedPublishManuals, resolveLocalizedPublish } from '../localized-docs/core/publish.ts'
import { stripEnShell } from '../localized-docs/core/strip-en.ts'
import { sha256Hex, type BaselineEnBaseline, type ManualId, type PageConfig, type ReleaseChannel } from '../localized-docs/core/types.ts'
import { maskCodeAndComments, maskCodeAndCommentsWithRanges, stripBlockquotePrefix } from '../localized-docs/core/ui-tags.ts'
import { isCanonicalSharedConfigRelPath, isLegacySharedConfigRelPath } from '../shared-docs/core/guides-config.ts'
import { sharedReceiptPath, validateSharedReceipt } from '../shared-docs/core/handoff/source-state.ts'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { buildTocTreeFromYamlBlobs, createTocIdFactory, parsePageYamlMeta } from '../toc/adapters/control-plane-blobs.ts'
import { parseChannelFrontmatter } from '../toc/adapters/shadow-inputs.ts'
import { compileToc } from '../toc/core/compile.ts'
import { buildTocControlPlaneView } from '../toc/core/control-plane.ts'
import type { TocPageMetadata } from '../toc/core/types.ts'
import { CHANNEL_DIRECTIVE_PATTERNS, validateToc } from '../toc/core/validate-toc.ts'
import type { Candidate, Evidence, SourceResult } from './additional.ts'
import { guideScopes, publishedFiles, type Scope } from './guide-evidence.ts'
import { productRoutes } from './sources.ts'
import { readFiles } from './git.ts'

const group = 'localized-docs/zh-CN/guides/'
const pages = group + 'pages/'
const toc = 'toc/zh-CN/guides/'
const features = 'releases/features/'
const product = (manual: ManualId) => manual === 'guides' ? 'SaaS' : 'BYOC'
const common = (path: string) => isCanonicalSharedConfigRelPath('zh-CN', path) || isLegacySharedConfigRelPath('zh-CN', path)
const json = (text: string | undefined) => parseStrictJson(Buffer.from(text ?? ''))

function navigation(files: Map<string, string>, metadata: Map<string, TocPageMetadata>, result: SourceResult) {
  const blobs = new Map<string, Buffer>()
  const catalog = new Map<string, string>()
  for (const [path, text] of files) {
    if (path.startsWith(toc)) blobs.set(path.slice(toc.length), Buffer.from(text))
    if (path.startsWith(features)) catalog.set(path, text)
  }
  const { tree } = buildTocTreeFromYamlBlobs('zh-CN', blobs, 'master', catalog)
  const inventory = { site: 'zh-CN' as const, pages: metadata }
  const invalid = new Set<string>()
  for (const { code, file, page, line } of validateToc({ tree, inventory, checkOrphans: false }).errors) {
    result.issues.push({ file: toc + (file ?? 'index.yaml'), reason: code + (line ? ' L' + line : '') })
    if (page && code !== 'TOC_LINK_TARGET_UNRESOLVED') invalid.add(page)
  }
  const compiled = compileToc({ tree, inventory }, [])
  const view = buildTocControlPlaneView({ tree, inventory, compiled, idFactory: createTocIdFactory() })
  return { mounts: view.pagesById, invalid, routes: productRoutes(compiled) }
}

// Only the localized source can nominate a page. English gates and historical
// baseline hashes are comparison evidence, never additional Chinese bindings.
function markers(body: string) {
  const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(body)
  const lines = body.split('\n')
  const found: { line: number; name: string }[] = []
  for (const match of masked.matchAll(/<NextChannel\s+action="(include|exclude)"\s*>/gu)) {
    found.push({ line: body.slice(0, match.index).split('\n').length, name: 'NextChannel ' + match[1] })
  }
  for (const fence of fenceRanges) {
    for (let i = fence.start + 1; i < (fence.closed ? fence.end : fence.end + 1); i++) {
      const code = stripBlockquotePrefix(lines[i], fence.bqDepth).rest
      if (!CHANNEL_DIRECTIVE_PATTERNS.some(pattern => pattern.test(code))) continue
      const name = /(?:current|next)-channel-(?:start|next-line)/u.exec(code)?.[0]
      if (name) found.push({ line: i + 1, name })
    }
  }
  return found.sort((a, b) => a.line - b.line)
}

function readBaseline(text: string | undefined, page: string, config: PageConfig, source: string) {
  if (!config.en_source && text === undefined) return
  if (!text) throw new Error('Missing localized baseline')
  json(text) // Reject duplicate JSON keys before the schema parser sees them.
  const parsed = parseBaselineJson(text)
  if ('errors' in parsed || validateBaselineConsistency({
    baseline: parsed.baseline, dirPageId: page, pageConfig: config, sourceMdText: source,
  }).length) throw new Error('Invalid localized baseline')
  const en = parsed.baseline.en_baseline
  const expected = en.cloud_page ? cloudReceiptPath(en.cloud_page) : sharedReceiptPath('guides', en.shared_page!)
  if (en.manifest_path !== expected) throw new Error('Unlinked English baseline')
  return en
}

function unresolvedFeature(body: string) {
  const tag = /<\/?(?:Feature|Current|Next)(?![\w.:-])/u
  return tag.test(body) && tag.test(maskCodeAndComments(body))
}

function projection(files: Map<string, string>, output: { path: string; sha256: string }, channel: ReleaseChannel, effective = channel) {
  const text = files.get(output.path)
  if (!text || sha256Hex(text) !== output.sha256) return
  if ((parseChannelFrontmatter(text).channel ?? 'current') !== channel) return
  const shell = stripEnShell(text)
  if ('errors' in shell || !shell.body.trim() || unresolvedFeature(shell.body) || validateChannelTags(shell.body, channel).length) return
  const { currentMarkdown, nextMarkdown, hasChannelDiff } = projectCurrentNext(shell.body)
  const current = effective === 'next' ? '' : currentMarkdown
  const next = effective === 'retire-in-next' ? '' : nextMarkdown
  if (effective !== 'current') return { current, next, scope: '整页 ' + effective }
  if (!hasChannelDiff) return { current, next, scope: '无可见变化' }
  const directions = new Set(markers(shell.body).map(({ name }) =>
    name.endsWith('include') || name.startsWith('next-') ? '新增' : '删除'))
  const scope = directions.size > 1 ? '正文增删' : directions.has('新增') ? '正文新增' : '正文删除'
  return { current, next, scope }
}

function linkedReceipt(en: BaselineEnBaseline, files: Map<string, string>) {
  try {
    const raw = json(files.get(en.manifest_path))
    const receipt = en.cloud_page ? validateCloudPageReceipt(raw, en.cloud_page)
      : validateSharedReceipt(raw, { group: 'guides', page: en.shared_page! })
    const outputs = receipt.outputs.filter(output =>
      (output.manual === 'guides' && output.path.startsWith('content/en/guides/')) ||
      (output.manual === 'guides-byoc' && output.path.startsWith('content/en/byoc/')))
    return { outputs, channel: receipt.channel }
  } catch {
    return undefined
  }
}

function compareEnglish(files: Map<string, string>, en: BaselineEnBaseline, receipt: ReturnType<typeof linkedReceipt>,
  scopes: Map<ManualId, string>, evidence: string[]) {
  const { current_sha256, next_sha256 } = en.channels
  evidence.push(en.manifest_path, '英文基线（' + product(en.manual) + '）正文' +
    (current_sha256 === next_sha256 ? '无通道差异' : '有通道差异'))
  if (!receipt) {
    evidence.push('英文发布回执缺失或无效，范围待核实')
    return
  }
  for (const [manual, zh] of scopes) {
    const output = receipt.outputs.find(item => item.manual === manual)
    const view = output && projection(files, output, receipt.channel ?? 'current')
    if (!view) {
      evidence.push(product(manual) + ' 英文发布范围待核实')
      continue
    }
    if (manual === en.manual && output.sha256 !== en.file_sha256) evidence.push('英文发布文件与翻译基线不同')
    const note = zh === view.scope ? '' : ' · 中英文范围不同（通道标记）'
    evidence.push(product(manual) + ' 中文' + zh + '，英文' + view.scope + note)
  }
}

function productReceipt(raw: LocalizedReceipt, page: string, manual: ManualId) {
  // Keep all claims for this manual, so duplicates cannot be silently accepted.
  // The common output is the primary product, including for legacy single-output receipts.
  if (manual === 'guides' && Array.isArray(raw.outputs)) {
    raw = { ...raw, outputs: raw.outputs.filter(item => item?.manual === manual) }
  }
  const receipt = validateLocalizedReceipt(raw, { page })
  const output = receipt.outputs ? receipt.outputs.find(item => item.manual === manual) : receipt.output
  return { receipt, output }
}

interface SelectedPage {
  page: string
  channel: ReleaseChannel
  targets: { manual: ManualId; path?: string; scope: Scope }[]
  inputs: Map<string, string>
  baseline?: BaselineEnBaseline
  invalid?: string
  candidate: Candidate
}

function readViews(item: SelectedPage, files: Map<string, string>, english: ReturnType<typeof linkedReceipt>,
  enFiles: Map<string, string>) {
  const { page, channel, candidate, baseline, inputs } = item
  const scopes = new Map<ManualId, string>()
  let raw: LocalizedReceipt | undefined
  try {
    raw = json(files.get(localizedReceiptPath('zh-CN', 'guides', page))) as LocalizedReceipt
  } catch { /* Preserve the expected paths for missing or unreadable evidence. */ }
  candidate.views = item.targets.map(({ manual, path, scope }): Evidence => {
    const target = { product: product(manual), language: 'zh-CN', path }
    const unverified = (reason: string): Evidence => ({ ...target, status: 'unverified', reason })
    if (!path) return unverified('无法解析中文发布路径或关联英文页')
    if (item.invalid) return unverified(item.invalid)
    if (scope.issue?.status === 'unverified') return { ...target, ...scope.issue }
    if (!raw) return unverified('中文发布回执缺失或无法读取')
    try {
      const { receipt, output } = productReceipt(raw, page, manual)
      if (!output || (output.path !== path && output.path !== path + 'x')) return unverified('产品路径缺失或与回执不符')
      target.path = output.path
      const view = projection(files, output, receipt.channel ?? 'current', scope.channel)
      if (!view) return unverified('发布文件缺失、摘要不符或通道无效')
      const claims = new Map(receipt.inputs.source_files.map(file => [file.path, file.sha256]))
      if (claims.size !== inputs.size || [...inputs.keys()].some(path => !claims.has(path))) {
        return unverified('中文源文件或回执中的输入不完整')
      }
      if (scope.issue) return { ...target, ...scope.issue }
      // Unchanged pages can retain older commit IDs after incremental publication.
      if ([...inputs].some(([path, hash]) => claims.get(path) !== hash) || (receipt.channel ?? 'current') !== channel) {
        return { ...target, status: 'waiting-sync', reason: '回执中的中文输入或整页通道与所选版本不同' }
      }
      scopes.set(manual, view.scope)
      return { ...target, status: 'verified', current: view.current, next: view.next }
    } catch {
      return unverified('中文产品回执缺失、重复或格式无效')
    }
  })
  if (baseline) compareEnglish(enFiles, baseline, english, scopes, candidate.evidence)
}

export function scanLocalizedGuides(root: string, master: string, dev: string): SourceResult {
  const result: SourceResult = { source: '中文指南', scanned: 0, candidates: [], issues: [] }
  const files = readFiles(root, master, [group, 'config/guides/zh-CN/', toc, features,
    'cloud-docs/guides/pages/', 'shared-docs/guides/pages/'], path =>
    path.startsWith(pages) || common(path) || path.startsWith(toc) || path.startsWith(features) || path.endsWith('/page.yaml'))
  const globals = new Map<string, string>()
  const ids = new Set<string>()
  for (const [path, text] of files) {
    if (common(path)) globals.set(path, sha256Hex(text))
    if (!path.startsWith(pages)) continue
    const page = path.slice(pages.length).split('/')[0]
    if ('errors' in validatePageId(page)) result.issues.push({ file: pages, reason: '中文页面 ID 无效' })
    else ids.add(page)
  }
  result.scanned = ids.size
  if (!ids.size) result.issues.push({ file: pages, reason: '缺少中文指南源文件' })
  const metadata = new Map<string, TocPageMetadata>()
  const configs = new Map<string, PageConfig>()
  for (const page of [...ids].sort()) {
    const file = pages + page + '/page.yaml'
    const parsed = parseLocalizedPageConfig(page, files.get(file) ?? '')
    if ('errors' in parsed) {
      result.issues.push({ file, reason: parsed.errors[0].code })
      continue
    }
    const { config } = parsed
    configs.set(page, config)
    const en = config.en_source
    try {
      const owner = en?.shared_page ? 'shared-docs' : 'cloud-docs'
      const linked = owner + '/guides/pages/' + (en?.shared_page ?? en?.cloud_page) + '/page.yaml'
      const inherited = en && !config.publish ? parsePageYamlMeta(files.get(linked) ?? '').inheritableGuides : undefined
      const publish = resolveLocalizedPublish(page, config, inherited)
      for (const target of publish) normalizeLocalizedPageUrl(target.path)
      metadata.set(page, { pageId: page, owner: 'localized-docs', publish })
    } catch {
      result.issues.push({ file, reason: '无法解析中文发布路径或关联英文页' })
    }
  }
  let nav: ReturnType<typeof navigation> | undefined
  try {
    nav = navigation(files, metadata, result)
  } catch {
    result.issues.push({ file: toc, reason: '中文指南目录缺失或无效' })
  }
  const scopes = guideScopes(root, dev, 'zh-CN', nav?.routes, () =>
    navigation(readFiles(root, dev, [toc, features]), metadata, { ...result, issues: [] }).routes)
  const selected: SelectedPage[] = []
  for (const [page, config] of configs) {
    const mount = nav?.mounts.get(page)
    if (mount?.hidden) continue
    const channel = mount?.channel ?? 'current'
    const dir = pages + page + '/'
    const file = dir + 'source.md'
    const source = files.get(file) ?? ''
    const evidence: string[] = []
    if (mount && channel !== 'current') evidence.push(toc + mount.sectionFile + ' channel: ' + channel)
    let invalid: string | undefined
    if (!source.trim()) invalid = '缺少中文正文'
    else if (/NextChannel|-channel-|<\/?(?:Feature|Current|Next)/u.test(source) || evidence.length) {
      const shell = validateSourceShell(source)
      if ('errors' in shell) invalid = shell.errors[0].code
      else {
        invalid = unresolvedFeature(shell.bodyText) ? 'SOURCE_SHELL_FORBIDDEN' : validateChannelTags(shell.bodyText, channel)[0]?.code
        for (const { line, name } of markers(shell.bodyText)) {
          evidence.push(file + '#L' + (line + shell.bodyStart) + ' ' + name)
        }
      }
    }
    if (invalid) result.issues.push({ file, reason: invalid })
    const scope = scopes(page, channel, evidence)
    // Never use a compiler fallback doc ID for a missing inherited path.
    const declared = metadata.get(page)?.publish
    const targets = declared ? (mount?.publish ?? declared).map(({ manual, path }) => ({
      manual, scope: scope(manual), path: 'content/zh-CN/' + (manual === 'guides' ? 'guides/' : 'byoc/') + path + '.md',
    })) : localizedPublishManuals(page, config).map(manual => ({ manual, scope: scope(manual) }))
    if (!evidence.length) continue
    if (!mount || nav?.invalid.has(page)) invalid = '中文目录挂载无法核实'
    const inputs = new Map(globals)
    for (const name of ['source.md', 'page.yaml', '.baseline.json']) {
      const text = files.get(dir + name)
      if (text !== undefined) inputs.set(dir + name, sha256Hex(text))
    }
    let baseline: BaselineEnBaseline | undefined
    try {
      baseline = readBaseline(files.get(dir + '.baseline.json'), page, config, source)
      if (!baseline) evidence.push('中文独立页面（zh_only）')
    } catch {
      invalid = '中文基线缺失、无效或与来源不符'
      result.issues.push({ file: dir + '.baseline.json', reason: invalid })
    }
    const candidate = { id: 'zh-CN/guides/' + page, label: page, file, evidence, views: [] }
    selected.push({ page, channel, targets, inputs, baseline, candidate, invalid })
  }
  const paths = selected.flatMap(({ page, targets, baseline }) => [
    localizedReceiptPath('zh-CN', 'guides', page), ...targets.flatMap(({ path }) => path ? [path, path + 'x'] : []),
    ...(baseline ? [baseline.manifest_path] : []),
  ])
  const published = publishedFiles(root, dev, [...new Set(paths)])
  const english = selected.map(item => item.baseline && linkedReceipt(item.baseline, published))
  const enPaths = english.flatMap(receipt => receipt?.outputs.map(output => output.path) ?? [])
  const enFiles = publishedFiles(root, dev, [...new Set(enPaths)])
  for (const [index, item] of selected.entries()) {
    readViews(item, published, english[index], enFiles)
    result.candidates.push(item.candidate)
  }
  return result
}
