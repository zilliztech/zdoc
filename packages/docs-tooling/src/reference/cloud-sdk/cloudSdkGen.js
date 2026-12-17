'use strict'

// Deterministic generator for the cloud-sdk reference (zilliz-sdk, design/13
// §5.3 + design/15).
//
// Input: meta/landing.json, meta/services/<mount>.json fragments and
//        meta/categories.json.
// Output per locale: one Markdown page per service client plus the landing
//        page, the cloud-sdk sidebar, and one derivation manifest. Section
//        labels come from a static per-locale dictionary; pages never store
//        them.
//
// The mechanical method truth (params, HTTP triples, pagination, iter
// pairing) is gated against the pinned skeleton by cloudSdkParity.js; the
// generator renders whatever the fragments carry. P0 publishes English only;
// zh-CN is the P3 flip (overlay + registry localizedSites), ja-JP stays
// deferred (D8).

const fs = require('node:fs')
const path = require('node:path')
const nunjucks = require('nunjucks')

const {
  LOCALES,
  LOCALE_ROOTS,
  PLANE_CATEGORIES,
  SUPPORTED_LOCALES,
  loadCategories,
  loadPages,
  loadTranslations,
  methodSummary,
  pageSummary,
  resolveNextChannel,
} = require('./cloudSdkFragments')
const {writeCloudSdkDerivationManifest} = require('./cloudSdkDerivationManifest')

const META_DIR = path.join(__dirname, 'meta')
const TEMPLATES_DIR = path.join(__dirname, 'templates')
const PAGE_TEMPLATE = 'page.md'

const SECTION_LABELS = Object.freeze({
  en: {
    client: 'Client',
    methods: 'Methods',
    paramColumn: 'Parameter',
    typeColumn: 'Type',
    requiredColumn: 'Required',
    defaultColumn: 'Default',
    requiredMark: 'Yes',
    transportNote: 'Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.',
    restful: 'RESTful API',
    restfulSameOperation: 'Same operation in the RESTful API reference:',
    restfulOperation: 'RESTful API operation',
    pagination: 'Pagination',
    paginationIntro: 'Paged with mode',
    iteration: 'Iteration',
    install: 'Installation',
    clientConstruction: 'Client construction',
    operationPlanes: 'Operation planes',
    planeCountColumn: 'Service clients',
    planeColumn: 'Plane',
    extras: 'Extras-gated clients',
    extrasNote: 'The `client.milvus`, `client.spark` and `client.ray` factories wrap external tools (pymilvus, Apache Spark, Ray). Install the matching extra and follow the wrapped tool\'s documentation for capability details; this reference only covers how the SDK hands off to them.',
    planeLabels: {global: 'Global control plane', region: 'Region control plane', data: 'Data plane'},
  },
  'zh-CN': {
    client: '客户端',
    methods: '方法',
    paramColumn: '参数',
    typeColumn: '类型',
    requiredColumn: '必填',
    defaultColumn: '默认值',
    requiredMark: '是',
    transportNote: '所有方法还接受传输层关键字参数 `extra_query`、`extra_body`、`extra_headers`、`return_raw` 与 `timeout`；参数表中不再重复列出。',
    restful: 'RESTful API',
    restfulSameOperation: '同一操作见 RESTful API 参考：',
    restfulOperation: 'RESTful API 操作',
    pagination: '分页',
    paginationIntro: '分页模式',
    iteration: '迭代',
    install: '安装',
    clientConstruction: '客户端构造',
    operationPlanes: '操作面',
    planeCountColumn: '服务客户端数',
    planeColumn: '操作面',
    extras: 'Extras 门控客户端',
    extrasNote: '`client.milvus`、`client.spark` 与 `client.ray` 是外部工具（pymilvus、Apache Spark、Ray）的包装入口。安装对应 extra 后请以外被包装工具的官方文档为准；本参考只覆盖 SDK 如何移交调用。',
    planeLabels: {global: '全局控制面', region: '区域控制面', data: '数据面'},
  },
})

const environment = new nunjucks.Environment(
  new nunjucks.FileSystemLoader(TEMPLATES_DIR),
  {autoescape: false, throwOnUndefined: true},
)

function yamlString(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

// Docstrings are plain markdown, but the pages are MDX: a bare `{`/`}` starts
// a JSX expression and fails the build with an acorn error. Same sanitizer as
// the Terraform generator: multi-line code spans become fenced blocks
// (braces inside fences are safe), single-line code spans are preserved
// verbatim, and every remaining brace is backslash-escaped.
function mdxSafeText(text) {
  const protectedBlocks = []
  const protect = content => {
    protectedBlocks.push(content)
    return `\u0000${protectedBlocks.length - 1}\u0000`
  }
  return String(text)
    .replace(/`([^`]*)`/g, (match, content) => (
      content.includes('\n') ? `\n\`\`\`text\n${content}\n\`\`\`` : match
    ))
    .replace(/```[^`\n]*\n[\s\S]*?```/g, protect)
    .replace(/`[^`\n]*`/g, protect)
    .replace(/(?<!\\)\{/g, '\\{')
    .replace(/(?<!\\)\}/g, '\\}')
    .replace(/\u0000(\d+)\u0000/g, (match, index) => protectedBlocks[Number(index)])
}

function titleFor(page, locale) {
  if (page.kind === 'landing') return locale === 'en' ? page.title : `${page.title}`
  return `${page.title}`
}

function sectionHeading(level, text, anchor) {
  return `${'#'.repeat(level)} ${text}\\{#${anchor}}`
}

function anchorFor(mount, name) {
  return `${mount.replace(/\./g, '-')}-${name}`
}

// Python-literal rendering of an extracted default (signature fences and the
// Default column). Extracted tuples arrive as arrays of wrapped literals.
function pyLiteral(value) {
  if (value === null || value === undefined) return 'None'
  if (typeof value.literal !== 'undefined' && Object.keys(value).includes('literal')) {
    const literal = value.literal
    if (literal === null) return 'None'
    if (typeof literal === 'boolean') return literal ? 'True' : 'False'
    if (Array.isArray(literal)) {
      return `(${literal.map(item => (item !== null && typeof item === 'object' ? pyLiteral(item) : typeof item === 'string' ? `'${item}'` : String(item))).join(', ')})`
    }
    if (typeof literal === 'string') return `'${literal}'`
    return String(literal)
  }
  if (typeof value.repr === 'string') return value.repr
  return String(value.literal)
}

function tableCell(text) {
  return String(text).replace(/\|/g, '\\|')
}

function defaultFor(defaultValue) {
  if (defaultValue === null || defaultValue === undefined) return ''
  return `\`${tableCell(pyLiteral(defaultValue))}\``
}

function renderParamsTable(method, locale) {
  const labels = SECTION_LABELS[locale]
  const visible = method.params.filter(param => !param.plumbing && !param.variadic)
  if (visible.length === 0) return null
  const rows = visible.map(param => {
    const annotation = param.annotation ? `\`${tableCell(param.annotation)}\`` : ''
    const required = param.required ? labels.requiredMark : ''
    const fallback = defaultFor(param.default)
    return `| \`${param.name}\` | ${annotation} | ${required} | ${fallback} |`
  })
  return [`| ${labels.paramColumn} | ${labels.typeColumn} | ${labels.requiredColumn} | ${labels.defaultColumn} |`, '| --- | --- | --- | --- |', ...rows].join('\n')
}

function renderRestLine(method, locale) {
  const labels = SECTION_LABELS[locale]
  if (!method.http) return null
  const call = `\`${method.http.method} ${method.http.path}\``
  const restfulHref = locale === 'en' ? '/reference/restful' : '/zh-CN/reference/restful'
  if (method.restAnchor) {
    return `${labels.restfulSameOperation} [${labels.restful}](${restfulHref}) — ${call}`
  }
  return `${labels.restfulOperation}: ${call}`
}

function renderPagination(method, locale) {
  const labels = SECTION_LABELS[locale]
  if (!method.pagination) return null
  const spec = method.pagination
  const parts = [
    `${labels.paginationIntro} \`${spec.mode}\``,
    `page=\`${spec.page_param}\``,
    `size=\`${spec.size_param}\``,
  ]
  if (spec.items_field) parts.push(`items=\`${spec.items_field}\``)
  if (spec.next_cursor_field) parts.push(`cursor=\`${spec.next_cursor_field}\``)
  if (spec.count_field) parts.push(`count=\`${spec.count_field}\``)
  return `**${labels.pagination}:** ${parts.join(', ')}`
}

function renderIterLine(section, method, locale) {
  const labels = SECTION_LABELS[locale]
  if (!method.iterVariant) return null
  const target = anchorFor(section.mount, method.iterVariant)
  return `**${labels.iteration}:** \`${method.iterVariant}(...)\` walks every page of this operation — see [\`${method.iterVariant}\`](#${target}).`
}

function renderMethod(section, method, locale, translations, singleSection) {
  const labels = SECTION_LABELS[locale]
  const anchor = anchorFor(section.mount, method.name)
  const headingLevel = singleSection ? 3 : 4
  const parts = [sectionHeading(headingLevel, `\`${method.name}\``, anchor)]
  const summary = mdxSafeText(methodSummary(section, method, locale, translations))
  parts.push(summary)
  const restLine = renderRestLine(method, locale)
  if (restLine) parts.push(restLine)
  const signatureParams = method.params
    .filter(param => !param.variadic)
    .map(param => `${param.name}: ${param.annotation ?? ''}${param.required ? '' : ` = ${pyLiteral(param.default)}`}`)
    .join(', ')
  const signature = `${method.name}(${signatureParams})${method.returns ? ` -> ${method.returns}` : ''}`
  parts.push(['```python', signature, '```'].join('\n'))
  const paramsTable = renderParamsTable(method, locale)
  if (paramsTable) parts.push(paramsTable)
  const pagination = renderPagination(method, locale)
  if (pagination) parts.push(pagination)
  const iterLine = renderIterLine(section, method, locale)
  if (iterLine) parts.push(iterLine)
  return parts.join('\n\n')
}

function renderSection(page, section, locale, translations, singleSection) {
  const parts = []
  if (!singleSection) {
    parts.push(sectionHeading(3, `\`${section.mount}\` — \`${section.clientClass}\``, `section-${section.mount.replace(/\./g, '-')}`))
  }
  for (const method of section.methods) {
    parts.push(renderMethod(section, method, locale, translations, singleSection))
  }
  return parts.join('\n\n')
}

function transportNote(page, locale) {
  const labels = SECTION_LABELS[locale]
  const plumbing = new Set()
  for (const section of page.sections) {
    for (const method of section.methods) {
      for (const param of method.params) {
        if (param.plumbing) plumbing.add(param.name)
      }
    }
  }
  return plumbing.size > 0 ? labels.transportNote : null
}

function renderServiceBody(page, locale, translations) {
  const labels = SECTION_LABELS[locale]
  const parts = []
  const clientLines = [
    `- ${labels.client}: \`${page.clientClass}\` — \`client.${page.mount}\``,
    `- ${labels.planeLabels[page.plane] ?? page.plane}`,
  ]
  parts.push([sectionHeading(2, labels.client, 'client'), ...clientLines].join('\n'))
  const note = transportNote(page, locale)
  if (note) parts.push(note)
  const singleSection = page.sections.length === 1 && page.sections[0].mount === page.mount
  parts.push(sectionHeading(2, labels.methods, 'methods'))
  for (const section of page.sections) {
    parts.push(renderSection(page, section, locale, translations, singleSection))
  }
  return parts.join('\n\n')
}

// The landing body is curated in the generator (not per-fragment prose): the
// manual overview must stay coherent across releases, and its facts are the
// stable install/construction/plane taxonomy. P3 narrative passes may move it
// into fragment fields if it needs per-release facts.
function renderLandingBody(categories, pages, locale) {
  const labels = SECTION_LABELS[locale]
  const parts = []
  parts.push([sectionHeading(2, labels.install, 'installation'), ['```bash', 'pip install zilliz-sdk', '```'].join('\n')].join('\n\n'))
  parts.push([sectionHeading(2, labels.clientConstruction, 'client-construction'), ['```python', 'from zilliz_sdk import ZillizCloudClient', '', 'client = ZillizCloudClient(', '    project_url="https://in03-xxx.api.cloud.zilliz.com",', '    api_key="YOUR_API_KEY",', '    project_id="proj-xxx",', '    region_id="us-west-2",', ')', '```'].join('\n')].join('\n\n'))
  const planeRows = ['global', 'region', 'data'].map(plane => {
    const count = pages.filter(page => page.kind === 'service' && page.plane === plane).length
    return `| ${labels.planeLabels[plane]} | ${count} |`
  })
  parts.push([
    sectionHeading(2, labels.operationPlanes, 'operation-planes'),
    [`| ${labels.planeColumn} | ${labels.planeCountColumn} |`, '| --- | --- |', ...planeRows].join('\n'),
  ].join('\n\n'))
  parts.push(`${sectionHeading(2, labels.extras, 'extras-gated-clients')}\n\n${labels.extrasNote}`)
  return parts.join('\n\n')
}

function frontMatterDescription(summary) {
  const first = summary.split(/\n{2,}/)[0].replace(/\s+/g, ' ').trim()
  return `${first} | Cloud`
}

function renderPage(page, locale, translations, categories, pages) {
  if (!SUPPORTED_LOCALES.includes(locale)) throw new Error(`CLOUD_SDK_GEN_LOCALE_INVALID: ${locale}`)
  const summary = mdxSafeText(pageSummary(page, locale, translations))
  const h1 = titleFor(page, locale)
  const body = page.kind === 'landing'
    ? renderLandingBody(categories, pages, locale)
    : renderServiceBody(page, locale, translations)
  return environment.render(PAGE_TEMPLATE, {
    title: yamlString(`${h1} | Cloud`),
    slug: page.slug,
    sidebarLabel: yamlString(page.title),
    beta: true,
    addedSince: false,
    nextChannel: resolveNextChannel(page),
    description: yamlString(frontMatterDescription(summary)),
    order: page.order,
    h1,
    summary,
    body,
  })
}

function renderSidebar(categories, pages, locale) {
  if (!['en', 'zh-CN'].includes(locale)) throw new Error(`CLOUD_SDK_GEN_SIDEBAR_LOCALE: ${locale}`)
  // Explicit translation keys per item: sub-client mounts repeat surface
  // names across parents (milvus.collections vs databases both expose list_*),
  // so label-derived keys would collide in the ja locale build. Mirrors the
  // CLI/terraform sidebar contract.
  const landingPage = pages.find(page => page.kind === 'landing')
  const landingChannel = landingPage ? resolveNextChannel(landingPage) : null
  const items = [{
    type: 'doc',
    id: categories.landing.documentId,
    label: categories.landing.labels[locale] ?? categories.landing.labels.en,
    key: `doc:${categories.landing.documentId}`,
    ...(landingChannel ? {customProps: {channel: landingChannel}} : {}),
  }]
  const planes = ['global', 'region', 'data']
  for (const category of categories.categories) {
    const plane = planes[category.dir === 'global-plane' ? 0 : category.dir === 'region-plane' ? 1 : 2]
    const docs = pages
      .filter(page => page.kind === 'service' && PLANE_CATEGORIES[page.plane] === category.dir)
      .sort((left, right) => left.order - right.order)
      .map(page => {
        const channel = resolveNextChannel(page)
        return {
          type: 'doc',
          id: `cloud-sdk/${page.file.replace(/\.md$/u, '')}`,
          label: page.title,
          key: `doc:cloud-sdk/${page.file.replace(/\.md$/u, '')}`,
          ...(channel ? {customProps: {channel}} : {}),
        }
      })
    items.push({
      type: 'category',
      label: category.labels[locale] ?? category.labels.en,
      key: `category:cloud-sdk/${category.dir}`,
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
  if (!outputRoot) throw new Error('CLOUD_SDK_GEN_OUTPUT_ROOT_REQUIRED: pass outputRoot')
  const {pages} = loadPages(fragmentRoot)
  const categories = loadCategories(categoriesPath)
  for (const category of categories.categories) {
    const plane = category.dir === 'global-plane' ? 'global' : category.dir === 'region-plane' ? 'region' : 'data'
    if (!pages.some(page => page.kind === 'service' && page.plane === plane)) {
      throw new Error(`CLOUD_SDK_GEN_CATEGORY_EMPTY: ${category.dir}`)
    }
  }
  for (const locale of locales) {
    if (!Object.hasOwn(localeRoots, locale)) throw new Error(`CLOUD_SDK_GEN_LOCALE_ROOT_MISSING: ${locale}`)
  }
  const translationsByLocale = {}
  for (const locale of locales) {
    if (locale === 'en') {
      translationsByLocale[locale] = null
      continue
    }
    const translations = loadTranslations(fragmentRoot, locale)
    if (translations) {
      // P3 completeness gate: every page summary and every method summary
      // must have a translation once the locale is generated (fail-closed,
      // terraform TERRAFORM_TRANSLATION_INCOMPLETE precedent).
      const missing = []
      const methodSummaries = translations.methodSummaries ?? {}
      for (const page of pages) {
        if (typeof (translations.summaries ?? {})[page.slug] !== 'string') missing.push(`${page.slug} summary`)
        for (const section of page.sections) {
          for (const method of section.methods) {
            if (typeof methodSummaries[`${section.mount}#${method.name}`] !== 'string') {
              missing.push(`${section.mount}#${method.name} summary`)
            }
          }
        }
      }
      if (missing.length > 0) {
        throw new Error(`CLOUD_SDK_TRANSLATION_INCOMPLETE: ${locale}: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ` (+${missing.length - 5})` : ''}`)
      }
    }
    translationsByLocale[locale] = translations
  }

  const files = []
  for (const locale of locales) {
    const root = path.join(outputRoot, localeRoots[locale])
    for (const page of pages) {
      const target = path.join(root, page.file)
      fs.mkdirSync(path.dirname(target), {recursive: true})
      fs.writeFileSync(target, renderPage(page, locale, translationsByLocale[locale], categories, pages))
      files.push(target)
    }
  }

  const sidebars = {}
  for (const locale of sidebarLocales) {
    const target = path.join(outputRoot, 'generated', locale, 'sidebars', 'cloud-sdk.sidebar.js')
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderSidebar(categories, pages, locale))
    sidebars[locale] = target
  }

  const manifests = {}
  if (writeManifests) {
    for (const locale of locales) {
      const target = path.join(outputRoot, 'generated', locale, 'manifests', 'cloud-sdk-derivation.json')
      writeCloudSdkDerivationManifest({fragmentRoot, locale, toolingSha, generatedAt, outputPath: target})
      manifests[locale] = target
    }
  }

  return {files, sidebars, manifests, pages, categories}
}

module.exports = {
  SECTION_LABELS,
  anchorFor,
  defaultFor,
  generateReference,
  mdxSafeText,
  renderLandingBody,
  renderMethod,
  renderPage,
  renderRestLine,
  renderServiceBody,
  renderSidebar,
  titleFor,
}
