import { DEFAULT_CLOUD_BETA_VALUES } from '../cloud-docs/adapters/fs-reader.ts'
import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { validateChannelTags } from '../localized-docs/core/assemble.ts'
import { stripEnShell } from '../localized-docs/core/strip-en.ts'
import { maskCodeAndCommentsWithRanges, stripBlockquotePrefix } from '../localized-docs/core/ui-tags.ts'
import { manualRegistry, publicationPreservedPaths, resolveManualPublication } from '../manuals/registry.ts'
import { parseSourceConfig } from '../shared-docs/core/config.ts'
import { parseLock } from '../shared-docs/core/lock.ts'
import { parseManualConfig } from '../shared-docs/core/manual-config.ts'
import { manualPageIdentity } from '../shared-docs/core/manual-page-identity.ts'
import { parseProductNames } from '../shared-docs/core/product-names/rules.ts'
import { manualRecordPath, sha256, validateManualRecord, type ManualRecordPage,
  type RecordChannel, type SharedManualRecord } from '../shared-docs/core/records/manual-record.ts'
import type { ManualConfig, PageLock } from '../shared-docs/core/types.ts'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { parseVariables } from '../shared-docs/core/variables.ts'
import { isRepositoryPath, parseYaml } from '../shared-docs/core/yaml.ts'
import { CHANNEL_DIRECTIVE_PATTERNS } from '../toc/core/validate-toc.ts'
import type { Evidence, SourceResult } from './additional.ts'
import { readFiles } from './git.ts'

const upstreamRepository = 'https://github.com/milvus-io/web-content'
const configFiles = ['source.yaml', 'manual.yaml', 'Variables.json', 'product-names.yaml']
const unverified = (reason: string) => ({ status: 'unverified', reason } as const)
const waiting = (reason: string) => ({ status: 'waiting-sync', reason } as const)

function markers(text: string, channel: RecordChannel) {
  const names = new Set<string>()
  if (!/NextChannel|-channel-|<\/?Feature\b/u.test(text)) return { names }
  const normalized = text.replace(/\r\n?/gu, '\n')
  const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(normalized)
  const lines = normalized.split('\n')
  for (const match of masked.matchAll(/<NextChannel\s+action="(include|exclude)"\s*>/gu)) {
    names.add('NextChannel ' + match[1])
  }
  for (const fence of fenceRanges) {
    for (let i = fence.start + 1; i < (fence.closed ? fence.end : fence.end + 1); i++) {
      const line = stripBlockquotePrefix(lines[i], fence.bqDepth).rest
      if (CHANNEL_DIRECTIVE_PATTERNS.some(pattern => pattern.test(line))) {
        const name = /(?:current|next)-channel-(?:start|next-line)/u.exec(line)?.[0]
        if (name) names.add(name)
      }
    }
  }
  const error = /<\/?Feature\b/u.test(masked) ? 'SDK 手册不支持 Feature' : validateChannelTags(normalized, channel)[0]?.code
  return { names, error }
}

// Validate the common envelope once. A damaged page or duplicate output claim
// must not discard evidence for unrelated pages in the same manual.
function readRecord(text: string | undefined, group: string) {
  try {
    const raw = parseStrictJson(Buffer.from(text ?? '')) as SharedManualRecord
    if (!Array.isArray(raw.pages) || !raw.pages.length || !Array.isArray(raw.outputs)) return
    const header = { ...raw, pages: [], outputs: [] }
    const expected = { ...raw.inputs, group, manual: group, pages: [], outputs: [] }
    if (validateManualRecord(header, expected).length) return
    return raw
  } catch { return undefined }
}

function checkInputs(record: SharedManualRecord, files: Map<string, string>, lock: PageLock, publishedConfig: ManualConfig | undefined) {
  const { upstream, config } = record.inputs
  const claims = new Map(config.files.map(file => [file.path, file.sha256]))
  if (configFiles.some(path => !claims.has(path))) return unverified('手册回执缺少配置摘要')
  if (upstream.repository !== upstreamRepository || (publishedConfig && upstream.dir !== publishedConfig.source.dir)) {
    return unverified('手册回执的上游来源不符')
  }
  if (upstream.current !== lock.current || upstream.next !== lock.next || !publishedConfig) {
    return waiting('回执中的上游版本或手册配置尚未同步')
  }
  if (claims.size !== files.size || [...files.keys()].some(path => !claims.has(path))) {
    return unverified('手册回执的输入清单不符')
  }
  if ([...files].some(([path, text]) => claims.get(path) !== sha256(text))) {
    return waiting('回执中的手册输入尚未同步')
  }
}

function pageProblem(record: SharedManualRecord, page: ManualRecordPage, config: ManualConfig | undefined, text: string) {
  const { logical, channel } = page
  const { pageId, publishPath } = manualPageIdentity(logical)
  const path = record.manual + '/' + publishPath + '.md'
  const output = { path, sha256: sha256(text) }
  const cloud = config?.cloud_pages?.[logical]
  const { upstream } = record.inputs
  // A newer manual.yaml can legitimately retire a cloud page or change its
  // channel or token. In that case check the old publication against its own claims.
  let cloudFile = cloud && 'content/' + cloud.file
  if (!config && page.source?.kind === 'cloud') {
    cloudFile = page.source.file
    if (typeof cloudFile !== 'string' || !/^content\/[^/]+$/u.test(cloudFile)) return unverified('云端页面回执来源无效')
  }
  const paths = config ? [...contentNames(config, logical)].map(name => 'content/' + name) : cloudFile ? [cloudFile] : []
  if (paths.some(path => !record.inputs.config.files.some(file => file.path === path))) {
    return unverified('手册回执缺少本页引用的云端正文或转换文件')
  }
  const source = cloudFile ? { kind: 'cloud' as const, file: cloudFile }
    : { kind: 'upstream' as const, file: upstream.dir + '/' + logical,
      commit: channel === 'next' ? upstream.next : channel === 'retire-in-next' ? upstream.current : null }
  const token = config ? config.metadata?.[logical]?.token : page.token
  const entry = { logical, channel: cloud ? cloud.channel ?? 'current' : channel, source, token, output }
  const pages = record.pages.filter(p => p?.logical === logical || p?.output?.path === path || (token && p?.token === token))
  const outputs = record.outputs.filter(o => o?.path === path)
  if (validateManualRecord({ ...record, pages, outputs }, {
    ...record.inputs, group: record.group, manual: record.manual, pages: [entry], outputs: [output],
  }).length || (!cloudFile && upstream.current === upstream.next && channel !== 'current')) {
    return unverified('页面来源、通道、输出路径或文件摘要与回执不符')
  }
  const front = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/u.exec(text)
  const parsed = parseYaml(front?.[1] ?? '', 'CONFIG_SYNTAX_INVALID', {})
  const meta = 'document' in parsed ? parsed.document.value as Record<string, unknown> : undefined
  const sidebar = meta?.sidebar_custom_props as Record<string, unknown> | undefined
  if (meta?.token !== (token ?? 'shared-' + pageId) ||
      (meta.channel === undefined ? 'current' : meta.channel) !== channel ||
      (sidebar?.channel === undefined ? 'current' : sidebar.channel) !== channel) {
    return unverified('发布页面的标识、整页通道或侧栏通道与回执不符')
  }
}

// The build attests only registered Cloud content and transform files, never
// the auxiliary SDK watcher lock or orphaned content left by a retirement.
function contentNames(manual: ManualConfig, logical: string) {
  const names = new Set<string>()
  const cloud = manual.cloud_pages?.[logical]
  if (cloud) names.add(cloud.file)
  for (const rule of manual.transforms?.[logical] ?? []) if (rule.content?.file) names.add(rule.content.file)
  return names
}

// Isolate a non-text blob or symlink without retrying general Git failures.
function readBatch(root: string, sha: string, paths: string[]): Map<string, string> {
  try {
    return readFiles(root, sha, paths)
  } catch (error) {
    if (!(error instanceof TypeError) && !(error instanceof Error && /^Expected a (bounded regular Git|text) file$/u.test(error.message))) throw error
    if (paths.length <= 1) return new Map()
    const mid = Math.floor(paths.length / 2)
    return new Map([...readBatch(root, sha, paths.slice(0, mid)), ...readBatch(root, sha, paths.slice(mid))])
  }
}

function manualInputs(root: string, master: string, dir: string, group: string, result: SourceResult) {
  const configPath = dir + 'manual.yaml'
  const lockPath = dir + 'lock.yaml'
  const inputs = readFiles(root, master, [lockPath, ...configFiles.map(name => dir + name)])
  const variables = parseVariables(inputs.get(dir + 'Variables.json') ?? '{}')
  const manual = parseManualConfig(inputs.get(configPath) ?? '', {
    manuals: [group], betaValues: DEFAULT_CLOUD_BETA_VALUES, variables: 'variables' in variables ? variables.variables : {},
  })
  const origin = parseSourceConfig(inputs.get(dir + 'source.yaml') ?? '')
  const product = parseProductNames(inputs.get(dir + 'product-names.yaml') ?? '', {})
  const locked = parseLock(inputs.get(lockPath))
  if ('errors' in locked) result.issues.push({ file: lockPath, reason: '手册锁文件缺失或无效' })
  if ('errors' in variables) result.issues.push({ file: dir + 'Variables.json', reason: '手册变量无效' })
  if ('errors' in product) result.issues.push({ file: dir + 'product-names.yaml', reason: '产品名称规则缺失或无效' })
  if ('errors' in origin || origin.config.repository !== upstreamRepository) {
    result.issues.push({ file: dir + 'source.yaml', reason: '手册上游配置缺失或无效' })
  }
  if ('errors' in manual) {
    result.issues.push({ file: configPath, reason: '手册配置缺失或无效 · ' + manual.errors[0].code })
    return
  }
  const { config } = manual
  const lock = 'lock' in locked ? locked.lock : undefined
  const files = new Map(configFiles.map(name => [name, inputs.get(dir + name) ?? '{}']))
  const registered = [...Object.keys(config.cloud_pages ?? {}), ...Object.keys(config.transforms ?? {})]
  const names = new Set(registered.flatMap(logical => [...contentNames(config, logical)]))
  const paths = [...names].filter(name => isRepositoryPath(name) && !name.includes('/')).map(name => dir + 'content/' + name)
  const contents = paths.length ? readBatch(root, master, paths) : new Map<string, string>()
  for (const name of names) {
    const path = 'content/' + name
    const content = contents.get(dir + path)
    if (!content?.trim()) result.issues.push({ file: configPath, reason: '云端页面或转换正文缺失或无效 · ' + name })
    else files.set(path, content)
  }
  return { configPath, lockPath, config, lock, files }
}

// This inverse is only for missing evidence. A path alone can never verify a
// page, even when it round-trips through the generator's identity function.
function logicalFromOutput(path: string) {
  if (!isRepositoryPath(path) || !path.endsWith('.md')) return
  const parts = path.split('/')
  const file = parts.pop()!
  const prefix = parts.length ? parts.at(-1) + '-' : ''
  const logical = [...parts, file.slice(prefix.length)].join('/')
  if (file.startsWith(prefix) && manualPageIdentity(logical).publishPath + '.md' === path) return logical
}

function scanManual(root: string, master: string, dev: string, group: string, result: SourceResult) {
  const { source, publication } = resolveManualPublication(group, 'en')
  const dir = source.sourceDir + '/'
  const inputs = manualInputs(root, master, dir, group, result)
  if (!inputs) return
  const { configPath, lockPath, config, lock, files } = inputs
  const cloud = config.cloud_pages ?? {}
  const transforms = config.transforms ?? {}
  const recordPath = 'generated/en/' + manualRecordPath(group)
  const preserved = new Set(publicationPreservedPaths(publication))
  const base = publication.outputDir + '/'
  const paths: string[] = []
  // Enumerate actual outputs independently. Some upstream pages have no
  // metadata in manual.yaml, so otherwise an omitted receipt row looks like zero.
  readFiles(root, dev, [base], path => {
    if (/\.mdx?$/u.test(path) && !preserved.has(path) && isRepositoryPath(path)) paths.push(path)
    return false
  })
  const published = readBatch(root, dev, [recordPath, ...paths])
  const record = readRecord(published.get(recordPath), group)
  if (!record) result.issues.push({ file: recordPath, reason: '手册发布回执缺失、为空或无效，无法核实完整页集' })
  const manualDigest = record?.inputs.config.files.find(file => file.path === 'manual.yaml')?.sha256
  const publishedConfig = manualDigest === sha256(files.get('manual.yaml')!) ? config : undefined
  const problem = !record || !lock || result.issues.length ? unverified('手册来源或发布回执不完整')
    : checkInputs(record, files, lock, publishedConfig)
  if (problem && !result.issues.length) result.issues.push({ file: recordPath, reason: problem.reason })

  const pages = new Map<string, ManualRecordPage>()
  for (const page of record?.pages ?? []) {
    if (typeof page?.logical !== 'string' || !isRepositoryPath(page.logical) || !page.logical.endsWith('.md')) {
      result.issues.push({ file: recordPath, reason: '手册回执含无效的页面路径' })
    } else pages.set(page.logical, page)
  }
  const excluded = (key: string) => config.exclude?.some(entry => entry === key || (entry.endsWith('/') && key.startsWith(entry)))
  const declared = [...Object.keys(config.metadata ?? {}), ...Object.keys(transforms)]
    .filter(key => key.endsWith('.md') && !excluded(key))
  const logicals = new Set([...pages.keys(), ...declared, ...Object.keys(cloud)])
  for (const path of paths) {
    const logical = logicalFromOutput(path.slice(base.length))
    if (logical) logicals.add(logical)
    else result.issues.push({ file: path, reason: '发布路径不符合 SDK 手册的页面命名规则' })
  }
  for (const output of record?.outputs ?? []) {
    if (output?.path === 'images.json') continue
    const logical = typeof output?.path === 'string' && output.path.startsWith(group + '/') &&
      logicalFromOutput(output.path.slice(group.length + 1))
    if (logical) logicals.add(logical)
    else result.issues.push({ file: recordPath, reason: '回执中的输出路径无效' })
  }
  const bundled = Object.values(cloud).filter(entry => entry.channel && entry.channel !== 'current').length
  const previous = record?.inputs.upstream
  for (const logical of [...logicals].sort()) {
    const page = pages.get(logical)
    const path = base + manualPageIdentity(logical).publishPath + '.md'
    const text = published.get(path)
    const local = cloud[logical]
    const removedCloud = !local && page?.source?.kind === 'cloud'
    const channel = local?.channel ?? 'current'
    const evidence: string[] = []
    let issue: typeof problem
    let file = local || removedCloud ? configPath : lockPath
    const changed = lock && lock.current !== lock.next
    const lockTarget = !local && !removedCloud && (changed || (previous && previous.current !== previous.next))
    if (local && channel !== 'current') evidence.push(configPath + ' cloud_pages · 整页 channel: ' + channel)
    for (const [i, rule] of (transforms[logical] ?? []).entries()) {
      const location = configPath + ' transforms[' + i + ']'
      if (rule.channel) {
        file = configPath
        evidence.push(location + ' channel: ' + rule.channel)
      }
      if (rule.content?.lines) {
        const gates = markers('~~~\n' + rule.content.lines + '\n~~~', 'current')
        if (gates.error) issue = unverified('转换规则中的代码通道无效 · ' + gates.error)
        if (gates.names.size) {
          file = configPath
          evidence.push(location + ' · ' + [...gates.names].join('、'))
        }
      }
    }
    for (const name of contentNames(config, logical)) {
      const content = files.get('content/' + name)
      if (!content) continue
      const gates = markers(content, channel)
      if (gates.error) issue = unverified('手写通道标记无效 · ' + gates.error)
      if (!gates.names.size) continue
      file = dir + 'content/' + name
      evidence.push(file + ' · ' + [...gates.names].join('、'), '手写标记需作者单独处理，整本提升不会自动解包')
    }
    if (page?.channel === 'next' || page?.channel === 'retire-in-next') {
      evidence.push(recordPath + ' · 整页 channel: ' + page.channel)
    }
    if (!text || !page || !record) issue ??= unverified('缺少发布页面或对应的手册回执条目')
    else if (publishedConfig && excluded(logical)) issue ??= unverified('回执含已排除的上游页面')
    else issue ??= pageProblem(record, page, publishedConfig, text)
    const shell = stripEnShell(text ?? '')
    const body = 'body' in shell ? shell.body : ''
    const gates = markers(body, page?.channel ?? channel)
    if (!body.trim() || gates.error) issue ??= unverified('发布正文或通道标记无效')
    if (gates.names.size) evidence.push('英文输出 · ' + [...gates.names].join('、'))
    // A stale manual explains a pending sync only for intact page evidence.
    issue ??= problem
    if (!lockTarget && !evidence.length && !issue) continue
    if (lock) evidence.push(lockPath + ' ' + lock.current + (changed ? ' → ' + lock.next : '（current = next）'))
    evidence.push(local ? '云端页面 · ' + dir + 'content/' + local.file :
      removedCloud ? '上次回执为云端页面，当前配置已移除' : '上游页面 · ' + config.source.dir + '/' + logical)
    evidence.push('只读 · 仅核对英文发布结果，未检查上游历史、引用依赖和翻译',
      '整本提升会联动 ' + bundled + ' 个云端整页通道，无法按页或按段独立提升')
    const target = { product: result.source, language: 'en', path }
    let view: Evidence
    if (issue) view = { ...target, ...issue }
    else {
      const { currentMarkdown, nextMarkdown } = gates.names.size ? projectCurrentNext(body)
        : { currentMarkdown: body, nextMarkdown: body }
      view = { ...target, status: 'verified', current: page?.channel === 'next' ? '' : currentMarkdown,
        next: page?.channel === 'retire-in-next' ? '' : nextMarkdown }
    }
    result.candidates.push({ id: 'en/sdk/' + group + '/' + logical, label: logical, file, evidence, views: [view] })
  }
  result.scanned = logicals.size
}

const sdkManuals = manualRegistry.filter(manual => manual.publications.en &&
  manual.sources[manual.publications.en.source].sourceType === 'shared')
export const sdkNames = sdkManuals.map(manual => manual.presentation?.label['zh-CN'] ?? manual.id)

export function scanSdkManuals(root: string, master: string, dev: string): SourceResult[] {
  return sdkManuals.map((manual, index) => {
    const result: SourceResult = { source: sdkNames[index], scanned: 0, candidates: [], issues: [] }
    try {
      scanManual(root, master, dev, manual.id, result)
    } catch {
      result.issues.push({ file: 'shared-docs/' + manual.id, reason: '无法从指定提交读取或核对该 SDK 手册' })
    }
    return result
  })
}
