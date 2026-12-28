import { DEFAULT_CLOUD_BETA_VALUES } from '../cloud-docs/adapters/fs-reader.ts'
import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { devOutputPathForTarget } from '../cloud-docs/core/receipt.ts'
import { sha256Hex, type CloudManual } from '../cloud-docs/core/types.ts'
import { validateChannelTags } from '../localized-docs/core/assemble.ts'
import { stripEnShell } from '../localized-docs/core/strip-en.ts'
import { maskCodeAndCommentsWithRanges, stripBlockquotePrefix } from '../localized-docs/core/ui-tags.ts'
import { parsePageConfig, parseSourceConfig } from '../shared-docs/core/config.ts'
import { isCanonicalSharedConfigRelPath, isLegacySharedConfigRelPath, resolvePinnedGuidesPathsFromTree } from '../shared-docs/core/guides-config.ts'
import { sharedReceiptPath, validateSharedReceipt, type SharedReceipt } from '../shared-docs/core/handoff/source-state.ts'
import { parseLock } from '../shared-docs/core/lock.ts'
import type { PageLock } from '../shared-docs/core/types.ts'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { buildTocGuidesControlPlaneFromBlobs, extractMarkdownTitleAndMetaLite } from '../toc/adapters/control-plane-blobs.ts'
import { compileToc } from '../toc/core/compile.ts'
import { isValidTocPageId } from '../toc/core/schema.ts'
import { CHANNEL_DIRECTIVE_PATTERNS } from '../toc/core/validate-toc.ts'
import type { Evidence, SourceResult } from './additional.ts'
import { guideScopes, publishedFiles, type Scope } from './guide-evidence.ts'
import { productRoutes } from './sources.ts'
import { readFiles } from './git.ts'

const group = 'shared-docs/guides/'
const pages = group + 'pages/'
const toc = 'toc/en/guides/'
const features = 'releases/features/'
const cloud = 'cloud-docs/guides/pages/'
const common = ['source.yaml', 'links.yaml', 'presentation/cloud-sdk-tabs.yaml'].map(name => group + name)
const globalInput = (path: string) => common.includes(path) ||
  isCanonicalSharedConfigRelPath('en', path) || isLegacySharedConfigRelPath('en', path)

function navigation(files: Map<string, string>) {
  const tocYamlBlobs = new Map<string, Buffer>()
  const featureFiles = new Map<string, string>()
  const sharedPageFiles = new Map<string, { pageYaml: string }>()
  const cloudPageFiles = new Map<string, { pageYaml: string }>()
  for (const [path, text] of files) {
    if (path.startsWith(toc)) tocYamlBlobs.set(path.slice(toc.length), Buffer.from(text))
    else if (path.startsWith(features)) featureFiles.set(path, text)
    else if (path.endsWith('/page.yaml')) {
      const target = path.startsWith(cloud) ? cloudPageFiles : sharedPageFiles
      target.set(path.split('/').at(-2)!, { pageYaml: text })
    }
  }
  const { view, tree, inventory } = buildTocGuidesControlPlaneFromBlobs({
    site: 'en', tocYamlBlobs, featureFiles, sharedPageFiles, cloudPageFiles, checkOrphans: false,
  })
  return { mounts: view.pagesById, routes: productRoutes(compileToc({ tree, inventory }, [])) }
}

function manualGates(path: string, text: string) {
  const evidence: string[] = []
  const body = text.replace(/\r\n?/gu, '\n')
  const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(body)
  const lines = body.split('\n')
  for (const match of masked.matchAll(/<NextChannel(?=[\s/>])/gu)) {
    evidence.push(path + '#L' + body.slice(0, match.index).split('\n').length + ' NextChannel')
  }
  for (const fence of fenceRanges) {
    for (let i = fence.start + 1; i < (fence.closed ? fence.end : fence.end + 1); i++) {
      const line = stripBlockquotePrefix(lines[i], fence.bqDepth).rest
      if (!CHANNEL_DIRECTIVE_PATTERNS.some(pattern => pattern.test(line))) continue
      const name = /(?:current|next)-channel-(?:start|next-line)/u.exec(line)?.[0]
      if (name) evidence.push(path + '#L' + (i + 1) + ' ' + name)
    }
  }
  const reason = /<Feature(?=[\s/>])/u.test(masked) ? '共享指南不支持 Feature' : validateChannelTags(body)[0]?.code
  return { evidence, reason }
}

interface Page {
  page: string
  lock?: PageLock
  source: string
  channel: string
  inputs: Map<string, string>
  targets: { manual: string; path: string; scope: Scope }[]
  file: string
  evidence: string[]
  invalid?: string
}

// A receipt includes the whole batch. Only this page and common configuration
// are authoritative here, even when an unrelated commit advanced master.
function checkInputs(item: Page, receipt: SharedReceipt) {
  const { milvus_docs: upstream, zdoc, tools, fetch } = receipt.inputs
  const nav = fetch.navigation
  if (typeof nav !== 'string' && nav.navigationRecords.filter(row =>
    row.source_kind === 'shared-page' && row.slug === item.page && row.shared_page?.group === 'guides' &&
    row.shared_page.page === item.page).length !== 1) {
    return { status: 'unverified', reason: '回执中的共享指南目录记录缺失或重复' } as const
  }
  const proof = upstream.files.find(file => file.path === item.source)
  if (!proof?.current || !proof.next || (upstream.current === upstream.next && proof.current !== proof.next)) {
    return { status: 'unverified', reason: '上游源文件的两版摘要缺失或矛盾' } as const
  }
  const dir = pages + item.page + '/'
  const local = new Map(zdoc.files.filter(f => f.path.startsWith(dir) || globalInput(f.path)).map(f => [f.path, f.sha256]))
  if (tools.zdoc !== zdoc.commit || [...item.inputs.keys()].some(path => !local.has(path))) {
    return { status: 'unverified', reason: '回执缺少本页输入或构建版本不一致' } as const
  }
  if (!item.lock || upstream.current !== item.lock.current || upstream.next !== item.lock.next ||
      local.size !== item.inputs.size || [...item.inputs].some(([path, hash]) => local.get(path) !== hash) ||
      (receipt.channel ?? 'current') !== item.channel) {
    return { status: 'waiting-sync', reason: '回执中的上游版本、页面输入或整页通道与所选版本不同' } as const
  }
}

// Keep duplicate claims for the selected manual, but isolate a damaged sibling.
function productReceipt(raw: SharedReceipt, page: string, manual: string) {
  const fetch = raw.inputs.fetch
  const targets = fetch.render_targets
  const outputs = raw.outputs.filter(output => output?.manual === manual)
  const inputs = targets === undefined ? raw.inputs : {
    ...raw.inputs, fetch: { ...fetch, render_targets: { ...targets, targets: targets.targets.filter(t => t?.manual === manual) } },
  }
  return validateSharedReceipt({ ...raw, inputs, outputs }, { group: 'guides', page })
}

function views(item: Page, dev: Map<string, string>): Evidence[] {
  const record = sharedReceiptPath('guides', item.page)
  let raw: SharedReceipt | undefined
  try {
    raw = parseStrictJson(Buffer.from(dev.get(record) ?? '')) as SharedReceipt
  } catch { /* Keep the configured product paths when evidence is missing. */ }
  return item.targets.map(({ manual, path, scope }): Evidence => {
    const target = { product: manual === 'guides' ? 'SaaS' : 'BYOC', language: 'en', path }
    const unverified = (reason: string): Evidence => ({ ...target, status: 'unverified', reason })
    if (item.invalid) return unverified(item.invalid)
    if (scope.issue?.status === 'unverified') return { ...target, ...scope.issue }
    if (!raw) return unverified('发布回执缺失或无法读取')
    try {
      const receipt = productReceipt(raw, item.page, manual)
      const [output] = receipt.outputs
      if (output.path !== path && output.path !== path + 'x') return unverified('产品发布路径与回执不符')
      target.path = output.path
      const text = dev.get(output.path)
      if (!text || sha256Hex(text) !== output.sha256) return unverified('发布文件缺失或摘要与回执不符')
      const meta = extractMarkdownTitleAndMetaLite(text)
      if (meta.token !== receipt.token || (meta.channel ?? 'current') !== (receipt.channel ?? 'current')) {
        return unverified('发布文件的页面标识或通道与回执不符')
      }
      const shell = stripEnShell(text)
      if ('errors' in shell || !shell.body.trim() || validateChannelTags(shell.body, receipt.channel ?? 'current').length) {
        return unverified('发布文件正文或通道标记无效')
      }
      const issue = checkInputs(item, receipt)
      if (issue) return { ...target, ...issue }
      if (scope.issue) return { ...target, ...scope.issue }
      const { currentMarkdown, nextMarkdown } = projectCurrentNext(shell.body)
      return { ...target, status: 'verified', current: scope.channel === 'next' ? '' : currentMarkdown,
        next: scope.channel === 'retire-in-next' ? '' : nextMarkdown }
    } catch {
      return unverified('产品回执缺失、重复或格式无效')
    }
  })
}

export function scanSharedGuides(root: string, master: string, dev: string): SourceResult {
  const result: SourceResult = { source: '共享指南', scanned: 0, candidates: [], issues: [] }
  const files = readFiles(root, master, [group, 'config/guides/en/', toc, features, cloud], path =>
    globalInput(path) || path.startsWith(pages) || path.startsWith(toc) ||
    (path.startsWith(features) && path.endsWith('.yaml')) || path.endsWith('/page.yaml'))
  const globals = new Map<string, string>()
  const byPage = new Map<string, Map<string, string>>()
  for (const [path, text] of files) {
    if (globalInput(path)) globals.set(path, sha256Hex(text))
    if (!path.startsWith(pages)) continue
    const page = path.slice(pages.length).split('/')[0]
    if (!isValidTocPageId(page) || page === 'active') {
      result.issues.push({ file: pages, reason: '共享指南页面 ID 无效' })
      continue
    }
    const entries = byPage.get(page) ?? new Map<string, string>()
    entries.set(path, text)
    byPage.set(page, entries)
  }
  result.scanned = byPage.size
  if (!byPage.size) result.issues.push({ file: pages, reason: '缺少共享指南源文件' })
  const source = parseSourceConfig(files.get(group + 'source.yaml') ?? '')
  const validSource = 'config' in source && source.config.repository === 'https://github.com/milvus-io/milvus-docs'
  if (!validSource) result.issues.push({ file: group + 'source.yaml', reason: '共享指南上游配置缺失或无效' })
  const sharedConfig = resolvePinnedGuidesPathsFromTree('en', globals.keys())
  const missing = [...common, sharedConfig.variablesPath, sharedConfig.productNamesPath!].filter(file => !globals.has(file))
  for (const file of missing) result.issues.push({ file, reason: '缺少共享指南配置' })
  let mounts: ReturnType<typeof navigation> | undefined
  try {
    mounts = navigation(files)
  } catch {
    result.issues.push({ file: toc, reason: '英文指南目录缺失或无效' })
  }

  const scopes = guideScopes(root, dev, 'en', mounts?.routes, () => navigation(readFiles(root, dev,
    [pages, toc, features, cloud], path => path.startsWith(toc) || path.startsWith(features) || path.endsWith('/page.yaml'))).routes)
  const selected: Page[] = []
  for (const page of [...byPage.keys()].sort()) {
    const dir = pages + page + '/'
    const entries = byPage.get(page)!
    const config = dir + 'page.yaml'
    const lockFile = dir + 'lock.yaml'
    const parsed = parsePageConfig(page, entries.get(config) ?? '', {
      manuals: ['guides', 'guides-byoc'], betaValues: DEFAULT_CLOUD_BETA_VALUES,
    })
    const locked = parseLock(entries.get(lockFile))
    if ('errors' in locked) result.issues.push({ file: lockFile, reason: locked.errors[0].code })
    if ('errors' in parsed) {
      result.issues.push({ file: config, reason: parsed.errors[0].code })
      continue
    }
    const lock = 'lock' in locked ? locked.lock : undefined
    const mount = mounts?.mounts.get(page)
    if (mount?.hidden) continue
    const evidence: string[] = []
    let file: string | undefined
    let invalid = !validSource || missing.length || !lock || !mount ? '共享配置、锁文件或目录挂载无法核实' : undefined
    if (lock && lock.current !== lock.next) {
      file = lockFile
      evidence.push(lockFile + ' ' + lock.current + ' → ' + lock.next)
    }
    const content = new Set<string>()
    for (const [index, rule] of (parsed.config.transforms ?? []).entries()) {
      if (rule.channel) {
        file ??= config
        evidence.push(config + ' transforms[' + index + '] channel: ' + rule.channel)
      }
      if (rule.content?.file) content.add(dir + rule.content.file)
    }
    if (mount && mount.channel !== 'current') {
      file ??= toc + mount.sectionFile
      evidence.push(toc + mount.sectionFile + ' channel: ' + mount.channel)
    }
    for (const path of content) {
      const text = entries.get(path)
      const { evidence: bindings, reason } = text === undefined
        ? { evidence: [], reason: 'TRANSFORM_CONTENT_NOT_FOUND' } : manualGates(path, text)
      if (bindings.length) file ??= path
      evidence.push(...bindings)
      if (reason) {
        invalid = reason
        result.issues.push({ file: text === undefined ? config : path, reason })
      }
    }
    const scope = scopes(page, mount?.channel ?? 'current', evidence)
    const targets = (mount?.publish ?? parsed.config.publish).map(({ manual, path }) =>
      ({ manual, path: devOutputPathForTarget(manual as CloudManual, path), scope: scope(manual) }))
    if (!file && mount && evidence.length) file = toc + mount.sectionFile
    if (!file) continue
    if (lock && lock.current === lock.next) evidence.push(lockFile + ' current = next = ' + lock.current)
    const inputs = new Map(globals)
    for (const [path, text] of entries) inputs.set(path, sha256Hex(text))
    selected.push({ page, lock, source: parsed.config.source.file, channel: mount?.channel ?? 'current',
      inputs, targets, file, evidence, invalid })
  }

  const paths = selected.flatMap(item => [sharedReceiptPath('guides', item.page),
    ...item.targets.flatMap(({ path }) => [path, path + 'x'])])
  const published = publishedFiles(root, dev, paths)
  result.candidates = selected.map(item => ({ id: 'en/shared/' + item.page, label: item.page,
    file: item.file, evidence: item.evidence, views: views(item, published) }))
  return result
}
