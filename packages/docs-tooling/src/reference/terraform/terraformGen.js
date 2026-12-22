'use strict'

// Deterministic generator for the Terraform reference.
//
// Input: meta/provider.json, meta/{resources,data-sources}/*.json fragments,
//        meta/examples/**/*.tf (verbatim HCL) and meta/categories.json.
// Output per locale: one Markdown page per resource / data source plus the
//        provider landing page, the terraform sidebar, and one derivation
//        manifest. Section labels come from a static per-locale dictionary;
//        pages never store them.
//
// The generator is intentionally simpler than the CLI one: one provider, one
// release track, no titles.json, and the structural schema is a flat tree of
// attributes and nested blocks rather than a command tree. Locales: en from
// the fragments, zh-CN and (once the lane enables it) ja-JP from the
// `meta/i18n/<locale>.json` overlay — ja pages land in the Docusaurus i18n
// tree through `EXTRA_LOCALE_ROOTS`, never in a `content/ja-JP` tree.

const fs = require('node:fs')
const path = require('node:path')
const nunjucks = require('nunjucks')

const {
  EXTRA_LOCALE_ROOTS,
  LOCALES,
  LOCALE_ROOTS,
  NEXT_CHANNEL_VOCABULARY,
  SUPPORTED_LOCALES,
  descriptionIdentityKey,
  isIdentityDescriptions,
  loadCategories,
  loadPages,
  loadTranslations,
  assertTranslationsComplete,
  attributeDescription,
  pageSummary,
  resolveNextChannel,
} = require('./terraformFragments')
const {writeTerraformDerivationManifest} = require('./terraformDerivationManifest')

const META_DIR = path.join(__dirname, 'meta')
const TEMPLATES_DIR = path.join(__dirname, 'templates')
const PAGE_TEMPLATE = 'page.md'

// Static per-locale natural-language section/type/marker labels (H16: these
// generator dictionaries are the only localized static text; resource names,
// attribute paths, code blocks and schema identifiers stay invariant). The
// ja-JP entries (PR-11) keep the zh-CN precedent of leaving `Schema` and the
// type names' Latin half unlocalized where the zh dictionary does.
const SECTION_LABELS = Object.freeze({
  en: {
    example: 'Example Usage',
    schema: 'Schema',
    import: 'Import',
    importIntro: 'Import is supported using the following syntax:',
    provider: 'Provider',
    resource: 'Resource',
    dataSource: 'Data Source',
  },
  'zh-CN': {
    example: '示例',
    schema: 'Schema',
    import: '导入',
    importIntro: '可以使用以下语法导入：',
    provider: 'Provider',
    resource: '资源',
    dataSource: '数据源',
  },
  'ja-JP': {
    example: '使用例',
    schema: 'Schema',
    import: 'インポート',
    importIntro: '次の構文を使用してインポートできます：',
    provider: 'Provider',
    resource: 'リソース',
    dataSource: 'データソース',
  },
})

// Inline requirement markers (2026-12-10 format ruling): Required / Read-only
// ride at the end of each attribute row; Optional is the unmarked default and
// no other markers (Sensitive, Deprecated, …) are emitted.
const MARKER_LABELS = Object.freeze({
  en: {required: 'Required', readOnly: 'Read-only'},
  'zh-CN': {required: '必填', readOnly: '只读'},
  'ja-JP': {required: '必須', readOnly: '読み取り専用'},
})

const TYPE_LABELS = Object.freeze({
  en: {string: 'String', number: 'Number', bool: 'Boolean', list: 'List', set: 'Set', map: 'Map', attributes: 'Attributes', block: 'Block'},
  'zh-CN': {string: '字符串', number: '数字', bool: '布尔值', list: '列表', set: '集合', map: '映射', attributes: '属性', block: '块'},
  'ja-JP': {string: '文字列', number: '数値', bool: 'ブール値', list: 'リスト', set: 'セット', map: 'マップ', attributes: '属性', block: 'ブロック'},
})

const environment = new nunjucks.Environment(
  new nunjucks.FileSystemLoader(TEMPLATES_DIR),
  {autoescape: false, throwOnUndefined: true},
)

function yamlString(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

// Upstream MarkdownDescription prose is plain markdown, but the pages are MDX:
// a bare `{`/`}` starts a JSX expression and fails the build with an acorn
// error, a bare `<name>` is parsed as a JSX element and fails with "Expected a
// closing tag" (2026-12-19 sync candidate: the CMEK descriptions carry
// `https://<vault-name>.vault.azure.net/keys/<key-name>`), and upstream
// sometimes writes multi-line "inline" code spans that MDX cannot parse
// either. The sanitizer is deterministic and content-preserving: multi-line
// code spans become fenced blocks (braces inside fences are safe), single-line
// code spans are preserved verbatim, and every remaining brace and every
// remaining `<` that could open a JSX tag is backslash-escaped so it renders
// literally.
function mdxSafeText(text) {
  const protectedBlocks = []
  const protect = content => {
    protectedBlocks.push(content)
    return `\u0000${protectedBlocks.length - 1}\u0000`
  }
  return String(text)
    // Multi-line "inline" spans are unparseable MDX; render them as fenced
    // blocks (their braces must stay literal, so they are protected below).
    .replace(/`([^`]*)`/g, (match, content) => (
      content.includes('\n') ? `\n\`\`\`text\n${content}\n\`\`\`` : match
    ))
    .replace(/```[^`\n]*\n[\s\S]*?```/g, protect)
    .replace(/`[^`\n]*`/g, protect)
    .replace(/(?<!\\)\{/g, '\\{')
    .replace(/(?<!\\)\}/g, '\\}')
    // Only a `<` followed by a letter or `/` can open a JSX tag (matching the
    // MDX parser's own heuristic); `<3`, `< ` and `<<` stay untouched.
    .replace(/(?<!\\)<(?=[A-Za-z/])/g, '\\<')
    .replace(/\u0000(\d+)\u0000/g, (match, index) => protectedBlocks[Number(index)])
}

function titleFor(page, locale) {
  if (page.kind === 'provider') return 'zillizcloud Provider'
  if (locale === 'en') return page.title
  const labels = SECTION_LABELS[locale] ?? SECTION_LABELS['zh-CN']
  const label = page.kind === 'resource' ? labels.resource : labels.dataSource
  return `${page.name}（${label}）`
}

function sectionHeading(level, text, anchor) {
  return `${'#'.repeat(level)} ${text}\\{#${anchor}}`
}

function formatElementType(elementType, locale) {
  const labels = TYPE_LABELS[locale]
  if (typeof elementType === 'string') return labels[elementType] ?? elementType
  return `${labels[elementType.type] ?? elementType.type} of ${formatElementType(elementType.elementType, locale)}`
}

function formatAttributeType(attribute, locale) {
  const labels = TYPE_LABELS[locale]
  if (attribute.type === 'object') {
    let base = attribute.block ? labels.block : labels.attributes
    if (attribute.nesting && attribute.nesting !== 'single') base = `${base} ${labels[attribute.nesting]}`
    return base
  }
  if (attribute.type === 'list' || attribute.type === 'set' || attribute.type === 'map') {
    return `${labels[attribute.type]} of ${formatElementType(attribute.elementType, locale)}`
  }
  return labels[attribute.type] ?? attribute.type
}

function hasChildren(attribute) {
  return (attribute.attributes && attribute.attributes.length > 0) || (attribute.blocks && attribute.blocks.length > 0)
}

function attributeMarker(attribute, locale) {
  if (attribute.required) return MARKER_LABELS[locale].required
  if (!attribute.optional && attribute.computed) return MARKER_LABELS[locale].readOnly
  return ''
}

// Upstream descriptions carry callout paragraphs as blockquotes, e.g.
// `> **Note:** The address must include the protocol.`. They render as bare
// blockquotes, so the 2026-12-11 format ruling converts them to Docusaurus
// admonitions: Note → :::note, Sensitive → :::caution[Sensitive]. The
// conversion is line-based and only recognizes whole-line blockquote callouts
// (`> **X:** …` plus `> …` continuation lines); any other blockquote shape is
// left untouched. Runs before mdxSafeText, so braces inside the callout body
// are still escaped for MDX.
const CALLOUT_ADMONITIONS = Object.freeze({
  Note: 'note',
  Sensitive: 'caution[Sensitive]',
})

function convertCalloutBlockquotes(text) {
  const lines = String(text).split('\n')
  const output = []
  for (let index = 0; index < lines.length; index += 1) {
    const callout = lines[index].match(/^> \*\*(Note|Sensitive):\*\*\s*(.*)$/)
    if (!callout) {
      output.push(lines[index])
      continue
    }
    output.push(`:::${CALLOUT_ADMONITIONS[callout[1]]}`)
    output.push(callout[2])
    while (index + 1 < lines.length && /^>(?: |$)/.test(lines[index + 1])) {
      index += 1
      output.push(lines[index].replace(/^> ?/, ''))
    }
    output.push(':::')
  }
  return output.join('\n')
}

// One indented tree per Schema section (2026-12-10 format ruling, amended
// 2026-12-11): every attribute of a level lives in a single alphabetically
// sorted list. The row carries only the name, type and the inline Required /
// Read-only marker; the description is the attribute's child node on its own
// rendered line — a trailing backslash hard break on the row keeps Docusaurus
// from collapsing the first description line back into the row as a soft-break
// space. Every description line stays indented inside the item, and nested
// attributes indent one level under their parent. No Nested Schema sections,
// no cross-links.
function renderAttributeRows(attributes, locale, translations, depth, pageSlug, prefix = '') {
  const indent = '    '.repeat(depth)
  const identity = isIdentityDescriptions(translations)
  return [...attributes]
    .sort((left, right) => left.name.localeCompare(right.name, 'en'))
    .map(attribute => {
      const attributePath = prefix ? `${prefix}.${attribute.name}` : attribute.name
      const marker = attributeMarker(attribute, locale)
      const description = mdxSafeText(convertCalloutBlockquotes(attributeDescription(
        attribute,
        locale,
        translations,
        identity ? descriptionIdentityKey(pageSlug, attributePath) : null,
      )))
      const hasDescription = description.trim() !== ''
      const row = `${indent}- \`${attribute.name}\` (${formatAttributeType(attribute, locale)})${marker ? ` **${marker}**` : ''}${hasDescription ? '\\' : ''}`
      const parts = [row]
      if (hasDescription) {
        const childIndent = `${indent}    `
        parts.push(description
          .split('\n')
          .map(line => (line.trim() === '' ? '' : `${childIndent}${line}`))
          .join('\n')
          .replace(/\n{3,}/g, '\n\n'))
      }
      const children = [...(attribute.attributes ?? []), ...(attribute.blocks ?? [])]
      if (children.length > 0) parts.push(renderAttributeRows(children, locale, translations, depth + 1, pageSlug, attributePath))
      return parts.join('\n')
    })
    .join('\n')
}

function renderSchema(page, locale, translations) {
  const attributes = [...(page.attributes ?? []), ...(page.blocks ?? [])]
  return `${sectionHeading(2, SECTION_LABELS[locale].schema, 'schema')}\n\n${renderAttributeRows(attributes, locale, translations, 0, page.slug)}`
}

function codeBlock(language, content) {
  return ['```' + language, content, '```'].join('\n')
}

function renderBody(page, locale, translations) {
  const sections = []
  if (page.exampleCode) {
    sections.push(`${sectionHeading(2, SECTION_LABELS[locale].example, 'example-usage')}\n\n${codeBlock(page.example.language, page.exampleCode)}`)
  }
  sections.push(renderSchema(page, locale, translations))
  if (page.import) {
    sections.push(`${sectionHeading(2, SECTION_LABELS[locale].import, 'import')}\n\n${SECTION_LABELS[locale].importIntro}\n\n${codeBlock(page.import.language, page.import.code)}`)
  }
  return sections.join('\n\n')
}

function frontMatterDescription(summary) {
  const first = summary.split(/\n{2,}/)[0].replace(/\s+/g, ' ').trim()
  return `${first} | Cloud`
}

function renderPage(page, locale, translations) {
  if (!SUPPORTED_LOCALES.includes(locale)) throw new Error(`TERRAFORM_GEN_LOCALE_INVALID: ${locale}`)
  const summary = mdxSafeText(pageSummary(page, locale, translations))
  const h1 = titleFor(page, locale)
  return environment.render(PAGE_TEMPLATE, {
    title: yamlString(`${h1} | Cloud`),
    slug: page.slug,
    sidebarLabel: yamlString(page.name),
    beta: page.lifecycle.beta,
    addedSince: page.lifecycle.addedSince === false ? false : page.lifecycle.addedSince,
    nextChannel: resolveNextChannel(page),
    description: yamlString(frontMatterDescription(summary)),
    order: page.order,
    h1,
    summary,
    body: renderBody(page, locale, translations),
  })
}

function renderSidebar(categories, pages, locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) throw new Error(`TERRAFORM_GEN_SIDEBAR_LOCALE: ${locale}`)
  // Docusaurus keys sidebar translations by the item label, and resource vs
  // data source names collide for six pages (cluster, project, partitions, ...).
  // The explicit `key` attributes keep every translation key unique while the
  // visible labels stay the upstream type names, mirroring the CLI sidebar.
  // NEXT-gated pages carry `customProps.channel` so the docs-ui release-channel
  // sidebar filters hide them on CURRENT deployments (releaseChannel.ts).
  const landingPage = pages.find(page => page.file === 'index.md')
  const landingChannel = landingPage ? resolveNextChannel(landingPage) : null
  const items = [{
    type: 'doc',
    id: categories.landing.documentId,
    label: categories.landing.labels[locale] ?? categories.landing.labels.en,
    key: `doc:${categories.landing.documentId}`,
    ...(landingChannel ? {customProps: {channel: landingChannel}} : {}),
  }]
  for (const category of categories.categories) {
    const kind = category.dir === 'resources' ? 'resource' : 'data-source'
    const docs = pages
      .filter(page => page.kind === kind)
      .sort((left, right) => left.order - right.order)
      .map(page => {
        const channel = resolveNextChannel(page)
        return {
          type: 'doc',
          id: `terraform/${page.file.replace(/\.md$/u, '')}`,
          label: page.name,
          key: `doc:terraform/${page.file.replace(/\.md$/u, '')}`,
          ...(channel ? {customProps: {channel}} : {}),
        }
      })
    items.push({
      type: 'category',
      label: category.labels[locale] ?? category.labels.en,
      key: `category:terraform/${category.dir}`,
      items: docs,
    })
  }
  return `module.exports = ${JSON.stringify(items, null, 2)}\n`
}

function generateReference(options) {
  const {
    outputRoot,
    fragmentRoot = META_DIR,
    categoriesPath = path.join(META_DIR, 'categories.json'),
    locales = LOCALES,
    localeRoots = LOCALE_ROOTS,
    sidebarLocales = locales,
    toolingSha,
    generatedAt,
    writeManifests = true,
  } = options
  if (!outputRoot) throw new Error('TERRAFORM_GEN_OUTPUT_ROOT_REQUIRED: pass outputRoot')
  // ja-JP rides the Docusaurus i18n tree (the CLI/cloud-sdk lane model), so an
  // explicit `localeRoots` for the content-tree locales merges over the extra
  // i18n roots and never disables them.
  const effectiveLocaleRoots = {...LOCALE_ROOTS, ...EXTRA_LOCALE_ROOTS, ...localeRoots}
  const {pages} = loadPages(fragmentRoot)
  const categories = loadCategories(categoriesPath)
  for (const category of categories.categories) {
    const kind = category.dir === 'resources' ? 'resource' : 'data-source'
    if (!pages.some(page => page.kind === kind)) throw new Error(`TERRAFORM_GEN_CATEGORY_EMPTY: ${category.dir}`)
  }
  for (const locale of locales) {
    if (!SUPPORTED_LOCALES.includes(locale)) throw new Error(`TERRAFORM_GEN_LOCALE_INVALID: ${locale}`)
    if (!Object.hasOwn(effectiveLocaleRoots, locale)) throw new Error(`TERRAFORM_GEN_LOCALE_ROOT_MISSING: ${locale}`)
  }
  const translationsByLocale = {}
  for (const locale of locales) {
    if (locale === 'en') {
      translationsByLocale[locale] = null
      continue
    }
    const translations = loadTranslations(fragmentRoot, locale)
    assertTranslationsComplete(pages, translations, locale)
    translationsByLocale[locale] = translations
  }

  const files = []
  for (const locale of locales) {
    const root = path.join(outputRoot, effectiveLocaleRoots[locale])
    for (const page of pages) {
      const target = path.join(root, page.file)
      fs.mkdirSync(path.dirname(target), {recursive: true})
      fs.writeFileSync(target, renderPage(page, locale, translationsByLocale[locale]))
      files.push(target)
    }
  }

  const sidebars = {}
  for (const locale of sidebarLocales) {
    const target = path.join(outputRoot, 'generated', locale, 'sidebars', 'terraform.sidebar.js')
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderSidebar(categories, pages, locale))
    sidebars[locale] = target
  }

  const manifests = {}
  if (writeManifests) {
    for (const locale of locales) {
      const target = path.join(outputRoot, 'generated', locale, 'manifests', 'terraform-derivation.json')
      writeTerraformDerivationManifest({fragmentRoot, locale, toolingSha, generatedAt, outputPath: target})
      manifests[locale] = target
    }
  }

  return {files, sidebars, manifests, pages, categories}
}

module.exports = {
  CALLOUT_ADMONITIONS,
  MARKER_LABELS,
  NEXT_CHANNEL_VOCABULARY,
  SECTION_LABELS,
  TYPE_LABELS,
  attributeMarker,
  convertCalloutBlockquotes,
  formatAttributeType,
  generateReference,
  mdxSafeText,
  renderAttributeRows,
  renderBody,
  renderPage,
  renderSchema,
  renderSidebar,
  resolveNextChannel,
  titleFor,
}