import { createRequire } from 'node:module'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { sha256Hex } from '../cloud-docs/core/types.ts'
import { validateChannelTags } from '../localized-docs/core/assemble.ts'
import { stripEnShell } from '../localized-docs/core/strip-en.ts'
import { maskCodeAndCommentsWithRanges, stripBlockquotePrefix } from '../localized-docs/core/ui-tags.ts'
import * as cli from '../reference/cli/cliFragments.js'
import { renderPage as renderCli } from '../reference/cli/cliGen.js'
import * as sdk from '../reference/cloud-sdk/cloudSdkFragments.js'
import { renderPage as renderSdk } from '../reference/cloud-sdk/cloudSdkGen.js'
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

function sourcePages(manual: Manual, files: Files, result: SourceResult) {
  const meta = reference + manual + '/meta/'
  const { fragment, valid } = manuals[manual]
  const pages: Page[] = []
  const fragments: Fields[] = []
  // Parse each shared overlay once, including the failure case.
  const overlays = new Map<Language, Fields | null>()
  function overlay(language: Language) {
    const path = meta + 'i18n/' + language + '.json'
    if (!files.has(path) && language === 'en') return null
    if (!overlays.has(language)) {
      overlays.set(language, null)
      const value = json(files.get(path) ?? '')
      const validate = language === 'en' ? validEnglish : validTranslation
      if (value.locale === language && (manual !== 'cloud-sdk' || validate(value))) overlays.set(language, value)
    }
    const value = overlays.get(language)
    if (!value) throw new Error('Invalid translation')
    return value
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
      if (exampleCode && /-channel-/u.test(exampleCode)) {
        const error = markers(exampleCode, true, meta + example, evidence)
        if (error) invalid = '示例通道标记无效 · ' + error
      }
      if (!invalid) fragments.push(data)
      pages.push({
        file, evidence, invalid, output: String(data.file),
        label: cloud ? sdk.pageIdentity(data) : data.kind + ' · ' + data.name,
        render(language) {
          const translations = language === 'en' ? null : overlay(language)
          if (cloud) {
            // Always pass an explicit value. An undefined transport fragment
            // makes the renderer fall back to the working tree.
            const transportParameters = files.get(meta + 'fragments/transport-parameters.md')?.trim() ?? ''
            const english = overlay('en')
            const summary = fields(english?.summaries)[String(data.slug)]
            if (summary && fields(summary).sourceHash !== sha256Hex(String(data.summary))) throw new Error('Stale summary')
            return renderSdk(data, language, translations, null, fragments, { transportParameters }, english, 'full')
          }
          if (example && !exampleCode) throw new Error('Missing example')
          if (language !== 'en') terraform.assertTranslationsComplete([data], translations, language)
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

// Compare all bytes before shortening a whole-page addition. Keep the body
// digest and the exact published path so repeated method boilerplate need not
// be reproduced for every language and every method.
function compare(page: Page, candidate: Candidate, language: Language, path: string, published?: string): Evidence {
  const target = { product: 'Cloud', language, path }
  const unknown = (reason: string): Evidence => ({ ...target, status: 'unverified', reason })
  if (page.invalid) return unknown(page.invalid)
  let expected: string
  try {
    expected = page.render(language)
  } catch {
    return unknown('无法从固定的源片段、示例和译文生成该语言页面')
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
  if (channel === 'current') return { ...target, status: 'verified', current: currentMarkdown, next: nextMarkdown }
  const body = channel === 'next' ? nextMarkdown : currentMarkdown
  const preview = Array.from(body.split(/\n{2,}/u, 2).join('\n\n')).slice(0, 360).join('')
  candidate.evidence.push(language + ' 整页摘要 · 正文 SHA-256 ' + sha256Hex(body))
  return { ...target, status: 'verified', current: channel === 'next' ? '' : preview, next: channel === 'next' ? preview : '' }
}

function scan(root: string, master: string, dev: string, manual: Manual): SourceResult {
  const { source, roots, fragment } = manuals[manual]
  const result: SourceResult = { source, scanned: 0, candidates: [], issues: [] }
  const meta = reference + manual + '/meta/'
  let pages: Page[]
  try {
    const files = readFiles(root, master, manual === 'cli' ? [meta + 'commands/', overview] : [meta], file => {
      const path = file.slice(meta.length)
      return file === overview || fragment.test(path) || /^i18n\/(?:en|zh-CN|ja-JP)\.json$/u.test(path) ||
        path === 'fragments/transport-parameters.md' || path.startsWith('examples/') && path.endsWith('.tf')
    })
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
      candidate.views.push(compare(page, candidate, language, path, published.get(path)))
    }
    result.candidates.push(candidate)
  }
  return result
}

export function scanReferenceManuals(root: string, master: string, dev: string): SourceResult[] {
  return (['cli', 'cloud-sdk', 'terraform'] as const).map(manual =>
    collect(manuals[manual].source, () => scan(root, master, dev, manual)))
}
