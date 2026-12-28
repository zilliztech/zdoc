import { createRequire } from 'node:module'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { JSON_SCHEMA, load } from 'js-yaml'
import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { validateChannelTags } from '../localized-docs/core/assemble.ts'
import { stripEnShell } from '../localized-docs/core/strip-en.ts'
import { maskCodeAndCommentsWithRanges, stripBlockquotePrefix } from '../localized-docs/core/ui-tags.ts'
import * as cli from '../reference/cli/cliFragments.js'
import { renderBody as cliBody } from '../reference/cli/cliGen.js'
import * as sdk from '../reference/cloud-sdk/cloudSdkFragments.js'
import * as sdkGen from '../reference/cloud-sdk/cloudSdkGen.js'
import {
  docstringKey, evaluateCloudSdkP3bCompleteness, paramKey, summaryKey, TRANSPORT_KEY,
} from '../reference/cloud-sdk/cloudSdkTranslationContract.js'
import * as terraform from '../reference/terraform/terraformFragments.js'
import * as terraformGen from '../reference/terraform/terraformGen.js'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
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

class GenerationGap extends Error {}

// The producers' renderPage functions load page.md from the checkout. Reuse
// their pure body renderers and substitute only the committed template's
// scalar fields and channel blocks. Never evaluate candidate template code.
function pageRenderer(manual: Manual, template?: string, invalid?: string) {
  return (page: Fields, header: Fields, summary: string, body: string) => {
    if (invalid) throw new GenerationGap(invalid)
    if (!template?.includes('{{body}}')) throw new GenerationGap('固定提交中的页面模板缺失或无效')
    const first = summary.split(/\n{2,}/u)[0].trim()
    const values: Fields = {
      ...fields(page.lifecycle), slug: page.slug, order: page.order, summary, body,
      title: header.h1 + ' | Cloud', ...header,
      description: (manual === 'cli' ? first : first.replace(/\s+/gu, ' ')) + ' | Cloud',
    }
    return template
      .replace(/\n\{%- if nextChannel %\}((?:[^{]|\{\{nextChannel\}\})*)\n\{%- endif %\}/gu, (_, block) => header.nextChannel ? block : '')
      .replace(/\{\{(\w+)\}\}|\{[{%#]/gu, (_, key) => {
        if (!key || !Object.hasOwn(values, key) || values[key] == null) throw new GenerationGap('页面模板含不支持的语法或字段')
        const text = String(values[key])
        return ['title', 'sidebarLabel', 'description'].includes(key) ? text.replace(/["\\]/gu, '\\$&') : text
      })
  }
}
type Renderer = ReturnType<typeof pageRenderer>

function cliPage(file: string, raw: string, group: Fields, command: Fields, index: number, fill: Renderer): Page {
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
      const localized = { ...command, ...fields(fields(command['x-i18n'])[language]) }
      const { title, sidebarLabel, h1, summary } = localized
      return fill(command, { title, sidebarLabel, h1 }, String(summary), cliBody(command, language))
    },
  }
}

// Scope the shared overlay and its provenance to exactly the fields a page
// consumes. A broken field on one method must not invalidate every client.
function pick(value: unknown, keys: string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value
  return Object.fromEntries(keys.filter(key => Object.hasOwn(value, key)).map(key => [key, fields(value)[key]]))
}

function sdkPage(page: Fields, language: Language, pages: Fields[], transportParameters: string,
  document: (name: string) => Fields | null, fill: Renderer, translationScope: string) {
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
  if (language !== 'en' && translationScope === 'summaries') {
    const summary = fields(translations?.summaries)[slug]
    if (typeof summary !== 'string' || !summary.trim()) throw new GenerationGap('缺少摘要译文 · ' + slug)
  } else if (language !== 'en') {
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
      translationScope, pages: [page], locale: language, translations, provenance: provenance(language),
      englishOverlay: english, englishProvenance: provenance('en'), transportParameters,
    }
    const { pending } = evaluateCloudSdkP3bCompleteness(inputs)
    const gap = pending.find((item: { key: string }) => method || item.key !== TRANSPORT_KEY)
    if (gap) throw new GenerationGap('译文或来源凭据未通过校验 · ' + gap.key + ' · ' + (gap.detail ?? gap.reason))
  }
  const prose = sdk.resolvePageProse(page, language, { translations, englishOverlay: english, translationScope })
  const h1 = sdkGen.titleFor(page, language)
  const body = page.kind === 'landing' ? sdkGen.renderLandingBody(pages, language)
    : page.kind === 'service' ? sdkGen.renderHubBody(page, pages, language, prose)
      : sdkGen.renderMethodPage(page, language, translations, { transportParameters }, { prose, translationScope })
  return fill(page, { h1, sidebarLabel: h1, beta: true, addedSince: false, nextChannel: sdk.resolveNextChannel(page) },
    sdkGen.mdxSafeText(prose.summary), body)
}

function sourcePages(manual: Manual, files: Files, result: SourceResult, fill: Renderer, translationScope: string) {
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
        data.commands.forEach((command, i) => pages.push(cliPage(file, raw, data, fields(command), i, fill)))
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
            return sdkPage(data, language, fragments, transport, document, fill, translationScope)
          }
          if (example && !exampleCode) throw new GenerationGap('缺少示例 · ' + example)
          const translations = language === 'en' ? null : document(language)
          if (language !== 'en') {
            if (translations?.locale !== language) throw new GenerationGap('译文缺失或语言不符')
            terraform.assertTranslationsComplete([data], translations, language)
          }
          const summary = terraformGen.mdxSafeText(terraform.pageSummary(data, language, translations))
          const body = terraformGen.renderBody({ ...data, exampleCode }, language, translations)
          return fill(data, {
            h1: terraformGen.titleFor(data, language), sidebarLabel: data.name, nextChannel: terraform.resolveNextChannel(data),
          }, summary, body)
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
    const channel = outputBody(text)?.channel ?? 'invalid'
    const evidence = channel === 'current' ? [] : [overview + ' · channel: ' + channel]
    const invalid = channel === 'invalid' ? 'CLI 概览页头或正文无效' : markers(text, false, overview, evidence)
    pages.push({ file: overview, label: 'Overview', output: 'Overview.md', englishOnly: true, evidence, invalid, render: () => text })
  }
  result.scanned = pages.length
  return pages
}

function outputBody(text: string) {
  const header = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*\r?$/mu.exec(text)
  if (!header || header.index !== 0) return null
  const shell = stripEnShell(text)
  if ('errors' in shell || !shell.body.trim()) return null
  let channel: unknown
  try {
    const meta = fields(load(header[1], { schema: JSON_SCHEMA }))
    channel = Object.hasOwn(meta, 'channel') ? meta.channel : 'current'
  } catch {
    return null
  }
  if ((channel !== 'current' && channel !== 'next' && channel !== 'retire-in-next') ||
      validateChannelTags(shell.body, channel).length) return null
  return { channel, body: shell.body }
}

function retainedMarkers(text: string, file: string) {
  const evidence: string[] = []
  if (!/NextChannel|-channel-|channel/mu.test(text)) return evidence
  const output = outputBody(text)
  if (!output) return [file + ' · 无法核实旧通道标记']
  if (output.channel !== 'current') evidence.push(file + ' · ' + output.channel)
  markers(output.body, false, file, evidence)
  return evidence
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
  const output = outputBody(published)
  if (!output) return unknown('生成页面的正文或通道标记无效')
  if (expected !== published) return { ...target, status: 'waiting-sync', reason: 'dev 页面与所选片段的生成结果不同' }
  const { channel, body } = output
  const { currentMarkdown, nextMarkdown } = projectCurrentNext(body)
  return { ...target, status: 'verified', current: channel === 'next' ? '' : currentMarkdown,
    next: channel === 'retire-in-next' ? '' : nextMarkdown }
}

function scan(root: string, master: string, dev: string, manual: Manual): SourceResult {
  const { source, roots, fragment } = manuals[manual]
  const result: SourceResult = { source, scanned: 0, candidates: [], issues: [] }
  const meta = reference + manual + '/meta/'
  let pages: Page[]
  let activeLanguages: readonly Language[] = languages
  try {
    const files = readFiles(root, master, manual === 'cli' ? [meta + 'commands/', overview] : [meta], file => {
      const path = file.slice(meta.length)
      if (manual === 'cloud-sdk') return fragment.test(path) || path === 'fragments/transport-parameters.md'
      return file === overview || fragment.test(path) || path.startsWith('examples/') && path.endsWith('.tf')
    })
    const pinned = (file: string) => readFiles(root, master, [file]).get(file)
    const templateFile = reference + manual + '/templates/page.md'
    let template: string | undefined
    try { template = pinned(templateFile) } catch {
      result.issues.push({ file: templateFile, reason: '无法读取固定提交中的页面模板' })
    }
    let translationScope = 'summaries'
    let invalid: string | undefined
    if (manual !== 'cli') {
      const file = reference + manual + '/lane.yaml'
      try {
        const lane = fields(load(pinned(file) ?? '', { schema: JSON_SCHEMA }))
        const translation = fields(lane.translation)
        const locales = translation.locales
        if (lane.id !== manual || !Array.isArray(locales)) throw new Error()
        // Match localizedRestTargets and check that sync owns the same locales.
        if (manual === 'cloud-sdk') translationScope = sdk.normalizeTranslationScope(fields(translation.overlay).scope)
        const japanese = manual === 'cloud-sdk' ? translationScope === 'full' : locales.includes('ja-JP')
        activeLanguages = japanese ? languages : ['en', 'zh-CN']
        let declared = translation.publication_locales
        if (declared === undefined) {
          // Older lanes derived the enabled languages directly. Only allow
          // this fallback if the schema in that same commit predates the key.
          const schema = json(pinned(reference + 'common/upstream/lane.schema.json') ?? '')
          const properties = fields(fields(fields(schema.$defs).translation).properties)
          if (!Object.hasOwn(properties, 'locales') || Object.hasOwn(properties, 'publication_locales')) throw new Error()
          declared = activeLanguages.slice(1)
        }
        if (!Array.isArray(declared) || declared.length !== activeLanguages.length - 1 ||
            activeLanguages.some(lang => lang !== 'en' && (!declared.includes(lang) || !locales.includes(lang)))) throw new Error()
      } catch {
        invalid = '固定提交中的翻译或发布语言配置缺失、无效或不一致'
        result.issues.push({ file, reason: invalid })
        activeLanguages = ['en', 'zh-CN']
      }
      // Isolate unreadable Git objects by locale. Keep a read error distinct
      // from an absent optional English sidecar, which the producer accepts.
      for (const language of activeLanguages) {
        if (manual === 'terraform' && language === 'en') continue
        for (const suffix of translationScope === 'full' ? ['.json', '.provenance.json'] : ['.json']) {
          const file = meta + 'i18n/' + language + suffix
          try {
            const raw = pinned(file)
            if (raw !== undefined) files.set(file, raw)
          } catch {
            result.issues.push({ file, reason: '无法读取 ' + source + ' 固定提交中的语言文件' })
            files.set(file, '')
          }
        }
      }
    }
    pages = sourcePages(manual, files, result, pageRenderer(manual, template, invalid), translationScope)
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
  const retained = new Map<string, Candidate>()
  const published = new Map<string, string>()
  for (const language of activeLanguages) {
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
    // A rename or deletion may leave no source page pointing at the old path.
    // Enumerate that locale independently without rereading known outputs.
    const prefix = roots[language] + '/'
    const known = new Set(paths)
    try {
      const old = readFiles(root, dev, [prefix], file => !known.has(file) && /[.]mdx?$/u.test(file))
      for (const [file, text] of old) {
        const evidence = retainedMarkers(text, file)
        if (!evidence.length) continue
        const label = file.slice(prefix.length)
        const id = manual + '/' + label
        const row: Candidate = retained.get(id) ?? {
          id, file, revision: dev, label, evidence: ['仅 dev 保留旧页面 · 首期只读，暂不支持提升'], views: [],
        }
        row.evidence.push(...evidence)
        const target = { product: 'Cloud', language, path: file }
        row.views.push(outputBody(text)
          ? { ...target, status: 'waiting-sync', reason: '来源已移除或改名，dev 仍保留原页面' }
          : { ...target, status: 'unverified', reason: '无法核实旧页面的正文或通道标记' })
        retained.set(id, row)
      }
    } catch {
      result.issues.push({ file: prefix, reason: '无法核实 dev 是否保留未同步的旧页面' })
    }
  }
  result.candidates.push(...retained.values())
  // Publication may still contain the last gate after its source marker
  // has been removed. Check the projected outputs before reporting zero.
  for (const page of pages) {
    if (page.invalid || page.evidence.length) continue
    for (const language of activeLanguages) {
      const path = roots[language] + '/' + page.output
      const text = published.get(path)
      const evidence = text ? retainedMarkers(text, path) : []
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
    for (const language of activeLanguages) {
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
