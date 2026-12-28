import { createRequire } from 'node:module'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { validateChannelTags } from '../localized-docs/core/assemble.ts'
import { stripEnShell } from '../localized-docs/core/strip-en.ts'
import { maskCodeAndCommentsWithRanges, stripBlockquotePrefix } from '../localized-docs/core/ui-tags.ts'
import * as cli from '../reference/cli/cliFragments.js'
import { renderPage as renderCli } from '../reference/cli/cliGen.js'
import * as sdk from '../reference/cloud-sdk/cloudSdkFragments.js'
import { renderPage as renderSdk } from '../reference/cloud-sdk/cloudSdkGen.js'
import {
  docstringKey, evaluateCloudSdkP3bCompleteness, paramKey, summaryKey, TRANSPORT_KEY,
} from '../reference/cloud-sdk/cloudSdkTranslationContract.js'
import * as terraform from '../reference/terraform/terraformFragments.js'
import { renderPage as renderTerraform } from '../reference/terraform/terraformGen.js'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { parseChannelFrontmatter } from '../toc/adapters/shadow-inputs.ts'
import { CHANNEL_DIRECTIVE_PATTERNS } from '../toc/core/validate-toc.ts'
import { collect, type Candidate, type Evidence, type SourceResult } from './additional.ts'
import { readFiles } from './git.ts'

const reference = 'packages/docs-tooling/src/reference/'
const languages = ['en', 'zh-CN', 'ja-JP'] as const
type Language = typeof languages[number]
type Fields = Record<string, unknown>
type Files = Map<string, string>
type Page = {
  file: string
  output: string
  pointer?: string
  label: string
  evidence: string[]
  render: (language: Language) => string
  invalid?: string
  englishOnly?: boolean
}

const require = createRequire(import.meta.url)
const ajv = new Ajv2020({ strict: false })
const validEnglish = ajv.compile(require('../reference/cloud-sdk/contracts/cloud-sdk-english-overlay.schema.json'))
const validTranslation = ajv.compile(require('../reference/cloud-sdk/contracts/cloud-sdk-translation-overlay.schema.json'))
const validEnglishProvenance = ajv.compile(require('../reference/cloud-sdk/contracts/cloud-sdk-english-provenance.schema.json'))
const validTranslationProvenance = ajv.compile(require('../reference/cloud-sdk/contracts/cloud-sdk-translation-provenance.schema.json'))
const manuals = {
  cli: {
    source: 'CLI', roots: cli.LOCALE_ROOTS,
    fragment: /^commands\/[^/]+\.json$/u,
    valid: ajv.compile(require('../reference/cli/contracts/cli-command-fragment.schema.json')),
  },
  'cloud-sdk': {
    source: 'Cloud SDK', roots: { ...sdk.LOCALE_ROOTS, ...sdk.EXTRA_LOCALE_ROOTS },
    fragment: /^(?:landing|services\/.+)\.json$/u,
    valid: ajv.compile(require('../reference/cloud-sdk/contracts/cloud-sdk-page-fragment.schema.json')),
  },
  terraform: {
    source: 'Terraform', roots: { ...terraform.LOCALE_ROOTS, ...terraform.EXTRA_LOCALE_ROOTS },
    fragment: /^(?:provider|(?:resources|data-sources)\/[^/]+)\.json$/u,
    valid: ajv.compile(require('../reference/terraform/contracts/terraform-page-fragment.schema.json')),
  },
}
type Manual = keyof typeof manuals
const overview = cli.LOCALE_ROOTS.en + '/Overview.md'
const fields = (value: unknown): Fields => value && typeof value === 'object' && !Array.isArray(value) ? value as Fields : {}
const json = (text: string) => fields(parseStrictJson(Buffer.from(text)))

// The pointer is authoritative even for minified JSON and repeated strings.
// Add a physical line link only when the source token is unambiguous.
function lineLink(file: string, raw: string, token: string) {
  const offset = raw.indexOf(token)
  return offset >= 0 && offset === raw.lastIndexOf(token) ? file + '#L' + raw.slice(0, offset).split('\n').length : file
}

function markers(value: string, code: boolean, location: string, evidence: string[]) {
  const text = value.replace(/\r\n?/gu, '\n')
  const body = code ? ['```bash', text, '```'].join('\n') : text
  const { masked, fenceRanges } = maskCodeAndCommentsWithRanges(body)
  const lines = body.split('\n')
  for (const match of masked.matchAll(/<NextChannel\s+action="(include|exclude)"\s*>/gu)) {
    evidence.push(location + ' 第 ' + masked.slice(0, match.index).split('\n').length + ' 行 · NextChannel ' + match[1])
  }
  for (const fence of fenceRanges) {
    for (let i = fence.start + 1; i < (fence.closed ? fence.end : fence.end + 1); i++) {
      const line = stripBlockquotePrefix(lines[i], fence.bqDepth).rest
      if (!CHANNEL_DIRECTIVE_PATTERNS.some(pattern => pattern.test(line))) continue
      const name = /(?:current|next)-channel-(?:start|next-line)/u.exec(line)?.[0]
      if (name) evidence.push(location + ' 第 ' + (code ? i : i + 1) + ' 行 · ' + name)
    }
  }
  return validateChannelTags(body)[0]?.code
}

function cliPage(file: string, raw: string, group: Fields, command: Fields, index: number): Page {
  const pointer = '/commands/' + index
  const evidence: string[] = []
  let invalid: string | undefined
  function inspect(value: unknown, path: string, code = false) {
    if (typeof value !== 'string' || !/NextChannel|-channel-/u.test(value)) return
    const location = lineLink(file, raw, JSON.stringify(value)) + ' ' + pointer + path
    const error = markers(value, code, location, evidence)
    if (error) invalid = location + ' · 通道标记无效（' + error + '）'
  }
  // Only synopsis and examples are wrapped in fences by the producer.
  // Prose, including option descriptions, may itself contain fenced examples.
  function inspectFields(node: Fields, prefix: string) {
    for (const field of ['synopsis', 'examples', 'h1', 'summary', 'description', 'shellCompletion']) {
      inspect(node[field], prefix + '/' + field, field === 'synopsis' || field === 'examples')
    }
    if (Array.isArray(node.options)) {
      node.options.forEach((option, i) => inspect(fields(option).description, prefix + '/options/' + i + '/description'))
    } else {
      for (const [flag, description] of Object.entries(fields(node.options))) inspect(description, prefix + '/options/' + flag)
    }
  }
  inspectFields(command, '')
  for (const [locale, translated] of Object.entries(fields(command['x-i18n']))) {
    inspectFields(fields(translated), '/x-i18n/' + locale)
  }
  if (!manuals.cli.valid({ ...group, commands: [command] }) ||
      !file.endsWith('/' + cli.fragmentFileName(group.category, group.group)) ||
      command.dir !== group.category + '/' + group.category + '-' + group.group) {
    invalid = pointer + ' · CLI 命令片段格式或路径无效'
  }
  return {
    file, pointer, output: cli.filePathFor(command), label: String(command.baseName), evidence, invalid,
    render(language) {
      cli.assertI18nCompleteness(command, file)
      return renderCli(command, language)
    },
  }
}

class GenerationGap extends Error {}

// Scope the shared overlay and its provenance to exactly the fields a page
// consumes. A broken field on one method must not invalidate every client.
function pick(value: unknown, keys: string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value
  return Object.fromEntries(keys.filter(key => Object.hasOwn(value, key)).map(key => [key, fields(value)[key]]))
}

function sdkPage(page: Fields, language: Language, pages: Fields[], transportParameters: string,
  document: (name: string) => Fields | null) {
  const slug = String(page.slug)
  const identity = sdk.pageIdentity(page)
  const method = page.kind === 'method'
  const params = new Map<string, Fields>()
  if (method && Array.isArray(page.params)) {
    for (const param of page.params) if (!param.plumbing) params.set(param.name, param)
  }
  function overlay(locale: Language) {
    const source = document(locale)
    if (!source && locale === 'en') return null
    const scoped = {
      ...source, summaries: pick(source?.summaries, [slug]), docstrings: pick(source?.docstrings, [identity]),
      paramDescriptions: pick(source?.paramDescriptions, [identity]),
      ...(locale !== 'en' && !method ? { transportParameters: undefined } : {}),
    }
    const validate = locale === 'en' ? validEnglish : validTranslation
    if (source?.locale !== locale || !validate(scoped)) throw new GenerationGap(locale + ' 覆盖层缺失或无效')
    return scoped
  }
  const english = overlay('en')
  // loadEnglishOverlay reads from disk. Use its prose and source-hash
  // validators on the pinned values before the overlay hides the seed text.
  function check(key: string, entry: unknown, expected: string, hash = 'sourceHash') {
    if (!entry) return
    sdk.assertCuratedProse(fields(entry).text, key)
    if (fields(entry)[hash] !== expected) throw new GenerationGap('英文覆盖层来源已过期 · ' + key)
  }
  check(summaryKey(slug), fields(english?.summaries)[slug], sdk.sha256Text(page.summary))
  check(docstringKey(identity), fields(english?.docstrings)[identity], sdk.overlayDocstringSourceHash(page), 'sourceDocstringSha256')
  for (const [name, entry] of Object.entries(fields(fields(english?.paramDescriptions)[identity]))) {
    const param = params.get(name)
    if (!param) throw new GenerationGap('英文覆盖层参数无效 · ' + paramKey(identity, name))
    check(paramKey(identity, name), entry, sdk.sha256Text(param.description))
  }
  if (method && !transportParameters) throw new GenerationGap('缺少传输参数说明')
  const translations = language === 'en' ? null : overlay(language)
  if (language !== 'en') {
    const keys = [summaryKey(slug), slug, docstringKey(identity)]
    if (method) keys.push(TRANSPORT_KEY, ...[...params.keys()].map(name => paramKey(identity, name)))
    function provenance(locale: Language) {
      const source = document(locale + '.provenance')
      if (!source) return null
      const scoped = { ...source, entries: pick(source.entries, keys) }
      const validate = locale === 'en' ? validEnglishProvenance : validTranslationProvenance
      if (source.locale !== locale || !validate(scoped)) throw new GenerationGap(locale + ' 来源凭据无效')
      return scoped
    }
    // Explicit nulls and a string prevent all three filesystem fallbacks
    // in collectCloudSdkP3bFields, including when a sidecar is absent.
    const inputs = {
      translationScope: 'full', pages: [page], locale: language, translations, provenance: provenance(language),
      englishOverlay: english, englishProvenance: provenance('en'), transportParameters,
    }
    const { pending } = evaluateCloudSdkP3bCompleteness(inputs)
    const gap = pending.find((item: { key: string }) => method || item.key !== TRANSPORT_KEY)
    if (gap) throw new GenerationGap('译文或来源凭据未通过校验 · ' + gap.key + ' · ' + (gap.detail ?? gap.reason))
  }
  return renderSdk(page, language, translations, null, pages, { transportParameters }, english, 'full')
}

function sourcePages(manual: Manual, files: Files, result: SourceResult) {
  const meta = reference + manual + '/meta/'
  const { fragment, valid } = manuals[manual]
  const pages: Page[] = []
  const fragments: Fields[] = []
  // Parse each shared overlay once, including the failure case.
  const documents = new Map<string, Fields | null>()
  function document(name: string) {
    const raw = files.get(meta + 'i18n/' + name + '.json')
    if (raw === undefined) return null
    if (!documents.has(name)) {
      try { documents.set(name, json(raw)) } catch { documents.set(name, null) }
    }
    const data = documents.get(name)
    if (!data) throw new GenerationGap(name + '.json 无法读取')
    return data
  }
  for (const [file, raw] of files) {
    const path = file.slice(meta.length)
    if (!fragment.test(path)) continue
    try {
      const data = json(raw)
      if (manual === 'cli') {
        if (!Array.isArray(data.commands) || !data.commands.length) throw new Error()
        data.commands.forEach((command, i) => pages.push(cliPage(file, raw, data, fields(command), i)))
        continue
      }
      const cloud = manual === 'cloud-sdk'
      const producer = cloud ? sdk : terraform
      const evidence: string[] = []
      if (data.nextChannel !== undefined) {
        evidence.push(lineLink(file, raw, '"nextChannel"') + ' /nextChannel · 整页 ' + String(data.nextChannel))
      }
      const example = fields(data.example).file
      const exampleCode = typeof example === 'string' ? files.get(meta + example)?.trimEnd() : undefined
      let invalid = !valid(data) || producer.fragmentPathFor(data) !== path ||
        (cloud && data.kind !== 'landing' && data.file !== path.slice(0, -5) + '.md')
        ? '页面片段格式、通道或路径无效' : undefined
      const code = cloud ? data.example : fields(data.import).code
      if (typeof code === 'string' && /-channel-/u.test(code)) {
        const location = lineLink(file, raw, JSON.stringify(code)) + (cloud ? ' /example' : ' /import/code')
        const error = markers(code, true, location, evidence)
        if (error) invalid = location + ' · ' + error
      }
      if (!cloud && !invalid && typeof example === 'string' && !exampleCode) {
        result.issues.push({ file: meta + example, reason: '示例缺失或为空，无法检查通道指令 · ' + path })
      }
      if (exampleCode && /-channel-/u.test(exampleCode)) {
        const error = markers(exampleCode, true, meta + example, evidence)
        if (error) invalid = '示例通道标记无效 · ' + error
      }
      if (!invalid) fragments.push(data)
      pages.push({
        file, evidence, invalid, output: String(data.file),
        label: cloud ? sdk.pageIdentity(data) : data.kind + ' · ' + data.name,
        render(language) {
          if (cloud) {
            const transport = files.get(meta + 'fragments/transport-parameters.md')?.trim() ?? ''
            return sdkPage(data, language, fragments, transport, document)
          }
          if (example && !exampleCode) throw new GenerationGap('缺少示例 · ' + example)
          const translations = language === 'en' ? null : document(language)
          if (language !== 'en') {
            if (translations?.locale !== language) throw new GenerationGap('译文缺失或语言不符')
            terraform.assertTranslationsComplete([data], translations, language)
          }
          return renderTerraform({ ...data, exampleCode }, language, translations)
        },
      })
    } catch {
      result.issues.push({ file, reason: '无法解析参考手册片段' })
    }
  }
  if (!pages.length) result.issues.push({ file: meta, reason: '缺少参考手册片段' })
  // This is the only master-owned Markdown page in the CLI output directory.
  if (manual === 'cli' && files.has(overview)) {
    const text = files.get(overview)!
    const channel = parseChannelFrontmatter(text).channel ?? 'current'
    const evidence = channel === 'current' ? [] : [overview + ' · channel: ' + channel]
    const invalid = markers(text, false, overview, evidence)
    pages.push({ file: overview, label: 'Overview', output: 'Overview.md', englishOnly: true, evidence, invalid, render: () => text })
  }
  result.scanned = pages.length
  return pages
}

// The report computes hashes and line counts before shortening a diff for display.
function compare(page: Page, language: Language, path: string, published?: string): Evidence {
  const target = { product: 'Cloud', language, path }
  const unknown = (reason: string): Evidence => ({ ...target, status: 'unverified', reason })
  if (page.invalid) return unknown(page.invalid)
  let expected: string
  try {
    expected = page.render(language)
  } catch (error) {
    const detail = error instanceof GenerationGap ? ' · ' + error.message : ''
    return unknown('无法从固定的源片段、示例和译文生成该语言页面' + detail)
  }
  if (!published?.trim()) return unknown('dev 生成页面缺失或无法读取')
  if (expected !== published) return { ...target, status: 'waiting-sync', reason: 'dev 页面与所选片段的生成结果不同' }
  const channel = parseChannelFrontmatter(published).channel ?? 'current'
  const shell = stripEnShell(published)
  if ('errors' in shell || !shell.body.trim() || (channel !== 'current' && channel !== 'next' && channel !== 'retire-in-next') ||
      validateChannelTags(shell.body, channel).length) {
    return unknown('生成页面的正文或通道标记无效')
  }
  const { currentMarkdown, nextMarkdown } = projectCurrentNext(shell.body)
  return { ...target, status: 'verified', current: channel === 'next' ? '' : currentMarkdown,
    next: channel === 'retire-in-next' ? '' : nextMarkdown }
}

function scan(root: string, master: string, dev: string, manual: Manual): SourceResult {
  const { source, roots, fragment } = manuals[manual]
  const result: SourceResult = { source, scanned: 0, candidates: [], issues: [] }
  const meta = reference + manual + '/meta/'
  let pages: Page[]
  try {
    const files = readFiles(root, master, manual === 'cli' ? [meta + 'commands/', overview] : [meta], file => {
      const path = file.slice(meta.length)
      if (manual === 'cloud-sdk') return fragment.test(path) || path === 'fragments/transport-parameters.md'
      return file === overview || fragment.test(path) || /^i18n\/(?:zh-CN|ja-JP)\.json$/u.test(path) ||
        path.startsWith('examples/') && path.endsWith('.tf')
    })
    if (manual === 'cloud-sdk') {
      // Isolate unreadable Git objects by locale. Keep a read error distinct
      // from an absent optional English sidecar, which the producer accepts.
      for (const language of languages) {
        for (const suffix of ['.json', '.provenance.json']) {
          const file = meta + 'i18n/' + language + suffix
          try {
            const raw = readFiles(root, master, [file]).get(file)
            if (raw !== undefined) files.set(file, raw)
          } catch {
            result.issues.push({ file, reason: '无法读取 Cloud SDK 固定提交中的语言文件' })
            files.set(file, '')
          }
        }
      }
    }
    pages = sourcePages(manual, files, result)
  } catch {
    result.issues.push({ file: meta, reason: '无法读取固定提交中的手册来源' })
    return result
  }
  const outputs = new Map<string, Page>()
  for (const page of pages) {
    const key = page.output.toLowerCase()
    const previous = outputs.get(key)
    if (previous) previous.invalid = page.invalid = '多个片段指向同一生成路径'
    outputs.set(key, page)
  }
  const selected = pages.filter(page => {
    if (page.invalid) result.issues.push({ file: page.file, reason: page.invalid })
    return page.evidence.length
  })
  const published = new Map<string, string>()
  for (const language of languages) {
    const paths = pages.filter(page => !page.invalid && (language === 'en' || !page.englishOnly))
      .map(page => roots[language] + '/' + page.output)
    // Isolate a bad blob without turning a missing pack into thousands of Git calls.
    let failures = 0
    function readBatch(batch: string[]) {
      try {
        for (const [file, text] of readFiles(root, dev, batch)) published.set(file, text)
      } catch {
        if (++failures >= 32 || batch.length === 1) {
          result.issues.push({ file: batch.length === 1 ? batch[0] : roots[language], reason: '无法读取 dev 生成页面' })
          return
        }
        const mid = Math.floor(batch.length / 2)
        readBatch(batch.slice(0, mid))
        readBatch(batch.slice(mid))
      }
    }
    if (paths.length) readBatch(paths)
  }
  // Publication may still contain the last gate after its source marker
  // has been removed. Check the projected outputs before reporting zero.
  for (const page of pages) {
    if (page.invalid || page.evidence.length) continue
    for (const language of languages) {
      const path = roots[language] + '/' + page.output
      const text = published.get(path)
      if (!text || !/NextChannel|-channel-|^channel:/mu.test(text)) continue
      const channel = parseChannelFrontmatter(text).channel ?? 'current'
      const shell = stripEnShell(text)
      const evidence: string[] = []
      if (channel !== 'current') evidence.push(path + ' · ' + channel)
      if (!('errors' in shell)) markers(shell.body, false, path, evidence)
      if (!evidence.length) continue
      page.evidence.push('dev 仍保留旧通道标记', ...evidence)
      selected.push(page)
      break
    }
  }
  for (const page of selected) {
    const { file, label, evidence } = page
    const id = manual + '/' + (page.invalid ? file + '#' + (page.pointer ?? '/nextChannel') : page.output)
    const candidate: Candidate = { id, file, label, evidence, views: [] }
    evidence.push('首期只读，暂不支持提升')
    for (const language of languages) {
      if (page.englishOnly && language !== 'en') continue
      const path = roots[language] + '/' + page.output
      candidate.views.push(compare(page, language, path, published.get(path)))
    }
    result.candidates.push(candidate)
  }
  return result
}

export function scanReferenceManuals(root: string, master: string, dev: string): SourceResult[] {
  return (['cli', 'cloud-sdk', 'terraform'] as const).map(manual =>
    collect(manuals[manual].source, () => scan(root, master, dev, manual)))
}
