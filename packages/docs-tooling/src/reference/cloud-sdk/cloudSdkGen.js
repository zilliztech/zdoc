'use strict'

// Deterministic generator for the cloud-sdk reference (zilliz-sdk, design/13
// §5.3 + design/15).
//
// Input: meta/landing.json, meta/services/<mount-path>.json (client hub
//        fragments), meta/services/<mount-path>/<method>.json (method-page
//        fragments) and meta/categories.json.
// Output per locale: one Markdown page per client hub (pymilvus class-page
//        style) and per method (pymilvus method-page style — one method per
//        page, one parameter per signature line, **PARAMETERS:** bullets),
//        the cloud-sdk sidebar, and one derivation manifest. Section labels
//        come from a static per-locale dictionary; pages never store them.
//
// The mechanical method truth (params, HTTP triples, pagination, iter
// pairing, returns, the docstring body) is gated against the pinned skeleton
// by cloudSdkParity.js; the generator renders whatever the fragments carry,
// with an optional reviewed English prose overlay (meta/i18n/en.json)
// resolved render-time for narrative prose only. zh-CN is published from the
// summary overlay; P3b adds the full narrative overlay contract for zh-CN and
// ja-JP when translationScope is `full`, while the default scope and the
// committed publication locale set stay byte-identical to the legacy state.

const fs = require('node:fs')
const path = require('node:path')
const nunjucks = require('nunjucks')

const {
  EXTRA_LOCALE_ROOTS,
  LOCALES,
  LOCALE_ROOTS,
  PLANE_CATEGORIES,
  SUPPORTED_LOCALES,
  loadCategories,
  loadEnglishOverlay,
  loadPages,
  loadTranslationProvenance,
  loadTranslations,
  mountPath,
  normalizeP3bPilot,
  normalizeTranslationScope,
  resolveNextChannel,
  resolvePageProse,
  resolveTransportParameters,
} = require('./cloudSdkFragments')
const {evaluateCloudSdkP3bCompleteness} = require('./cloudSdkTranslationContract')
const {writeCloudSdkDerivationManifest} = require('./cloudSdkDerivationManifest')

const META_DIR = path.join(__dirname, 'meta')
const TEMPLATES_DIR = path.join(__dirname, 'templates')
const PAGE_TEMPLATE = 'page.md'
const TRANSPORT_FRAGMENT = 'fragments/transport-parameters.md'

const SECTION_LABELS = Object.freeze({
  en: {
    client: 'Client',
    methods: 'Methods',
    requestSyntax: 'Request syntax',
    parameters: 'PARAMETERS',
    returnType: 'RETURN TYPE',
    transportParameters: 'TRANSPORT PARAMETERS',
    restful: 'RESTful API',
    restfulSameOperation: 'Same operation in the RESTful API reference:',
    restfulOperation: 'RESTful API operation',
    restfulApi: 'RESTFUL API',
    pagination: 'PAGINATION',
    paginationIntro: 'Paged with mode',
    iteration: 'ITERATION',
    example: 'Example',
    subClients: 'Sub-clients',
    install: 'Installation',
    clientConstruction: 'Client construction',
    operationPlanes: 'Operation planes',
    planeCountColumn: 'Service clients',
    planeColumn: 'Plane',
    extras: 'Extras-gated clients',
    extrasIntro: 'The `client.milvus`, `client.spark` and `client.ray` factories wrap external tools (pymilvus, Apache Spark, Ray). Install the matching optional extra before calling them:',
    extrasInstall: 'pip install "zilliz-sdk[milvus]"   # pymilvus\npip install "zilliz-sdk[spark]"    # Apache Spark\npip install "zilliz-sdk[ray]"      # Ray\n\n# Combine extras when needed:\npip install "zilliz-sdk[milvus,spark,ray]"',
    extrasNote: 'The base `pip install zilliz-sdk` includes only the HTTP client (`requests`). Inside Zilliz Cloud Notebook runtime images the package is pre-installed with the `[milvus]` extra. Follow the wrapped tool\'s documentation for capability details; this reference only covers how the SDK hands off to them.',
    planeLabels: {global: 'Global control plane', region: 'Region control plane', data: 'Data plane'},
  },
  'zh-CN': {
    client: '客户端',
    methods: '方法',
    requestSyntax: '请求语法',
    parameters: '参数',
    returnType: '返回类型',
    transportParameters: '传输层参数',
    restful: 'RESTful API',
    restfulSameOperation: '同一操作见 RESTful API 参考：',
    restfulOperation: 'RESTful API 操作',
    restfulApi: 'RESTFUL API',
    pagination: '分页',
    paginationIntro: '分页模式',
    iteration: '迭代',
    example: '示例',
    subClients: '子客户端',
    install: '安装',
    clientConstruction: '客户端构造',
    operationPlanes: '操作面',
    planeCountColumn: '服务客户端数',
    planeColumn: '操作面',
    extras: 'Extras 门控客户端',
    extrasIntro: '`client.milvus`、`client.spark` 与 `client.ray` 是外部工具（pymilvus、Apache Spark、Ray）的包装入口。调用前请先安装对应的可选 extra：',
    extrasInstall: 'pip install "zilliz-sdk[milvus]"   # pymilvus\npip install "zilliz-sdk[spark]"    # Apache Spark\npip install "zilliz-sdk[ray]"      # Ray\n\n# 需要多个 extra 时可合并安装：\npip install "zilliz-sdk[milvus,spark,ray]"',
    extrasNote: '基础安装 `pip install zilliz-sdk` 只包含 HTTP 客户端（`requests`）。Zilliz Cloud Notebook 运行镜像已预装该包及 `[milvus]` extra。请以外被包装工具的官方文档为准；本参考只覆盖 SDK 如何移交调用。',
    planeLabels: {global: '全局控制面', region: '区域控制面', data: '数据面'},
  },
})

// Static section labels are not translated for ja-JP (H.16): the locale falls
// back to the English label dictionary while narrative prose comes from the
// complete P3b overlay.
function labelsFor(locale) {
  return SECTION_LABELS[locale] ?? SECTION_LABELS.en
}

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
  if (page.kind === 'method') return `${page.name}()`
  return `${page.title}`
}

function sidebarLabelFor(page) {
  if (page.kind === 'method') return `${page.name}()`
  return page.title
}

function sectionHeading(level, text, anchor) {
  return `${'#'.repeat(level)} ${text}\\{#${anchor}}`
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

// The method signature in pymilvus style: one parameter per line inside the
// fenced block, types and defaults inline, `**kwargs` kept, `-> returns` at
// the end.
function renderSignature(method) {
  const returns = method.returns ? ` -> ${method.returns}` : ''
  const lines = method.params.map(param => {
    if (param.variadic) return `    **${param.name},`
    const annotation = param.annotation ?? ''
    const suffix = param.required ? '' : ` = ${pyLiteral(param.default)}`
    return `    ${param.name}: ${annotation}${suffix},`
  })
  if (lines.length === 0) return `${method.name}()${returns}`
  return [`${method.name}(`, ...lines, `)${returns}`].join('\n')
}

function renderRestLine(method, locale) {
  const labels = labelsFor(locale)
  if (!method.http) return null
  const call = `\`${method.http.method} ${method.http.path}\``
  // The locale prefix is added by the site router, not the document URL; generated
  // links use the shared canonical route in every locale (integrity scans only allow
  // /docs, /img and /reference route prefixes).
  const restfulHref = '/reference/restful'
  if (method.restAnchor) {
    return `**${labels.restfulApi}:** ${labels.restfulSameOperation} [${labels.restful}](${restfulHref}) — ${call}`
  }
  return `**${labels.restfulApi}:** ${labels.restfulOperation}: ${call}`
}

// pymilvus-style parameter bullets: `- **name** (*type*) -`, `**[REQUIRED]**`
// as a standalone indented paragraph, the curated description indented four
// spaces. Plumbing kwargs stay out (the transport note covers them); the
// upstream docstrings carry no parameter documentation, so a bullet without a
// curated `description` simply has none — nothing is invented.
function renderParameterList(method, locale, prose = null) {
  const visible = method.params.filter(param => !param.plumbing)
  if (visible.length === 0) return null
  const bullets = visible.map(param => {
    const lines = [`- **${param.name}**${param.annotation ? ` (*${param.annotation}*)` : ''} -`]
    if (param.required) lines.push('', '    **[REQUIRED]**')
    const description = prose?.paramDescriptions?.[param.name] ?? param.description
    if (description) lines.push('', `    ${mdxSafeText(description)}`)
    return lines.join('\n')
  })
  return [`**${labelsFor(locale).parameters}:**`, '', ...bullets].join('\n')
}

function renderPagination(method, locale) {
  const labels = labelsFor(locale)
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

// The iter variant has its own method page (it is a skeleton method), so the
// pairing line links to that sibling page — both live in the client's
// directory, so the source-relative target is the bare file name.
function renderIterLine(page, locale) {
  const labels = labelsFor(locale)
  if (!page.iterVariant) return null
  return `**${labels.iteration}:** \`${page.iterVariant}(...)\` walks every page of this operation — see [\`${page.iterVariant}()\`](./${page.iterVariant}.md).`
}

// The transport section is shared prose, not a per-page string: one markdown
// fragment under meta/fragments/ is included on every method page, so adding a
// transport kwarg is a one-file change followed by regeneration.
function loadTransportParametersFragment(fragmentRoot = META_DIR) {
  const file = path.join(fragmentRoot, TRANSPORT_FRAGMENT)
  if (!fs.existsSync(file)) throw new Error(`CLOUD_SDK_GEN_FRAGMENT_MISSING: ${TRANSPORT_FRAGMENT}`)
  const content = fs.readFileSync(file, 'utf8').trim()
  if (!content) throw new Error(`CLOUD_SDK_GEN_FRAGMENT_EMPTY: ${TRANSPORT_FRAGMENT}`)
  return content
}

function renderExample(page, locale) {
  const labels = labelsFor(locale)
  if (!page.example) return null
  return [
    sectionHeading(2, labels.example, 'example'),
    ['```python', page.example.trim(), '```'].join('\n'),
  ].join('\n\n')
}

function renderMethodPage(page, locale, translations, fragments, options = {}) {
  const labels = labelsFor(locale)
  const translationScope = options.translationScope ?? 'summaries'
  // The summary is the template's intro paragraph; the docstring body after
  // the first line is additional prose (mechanical, parity-checked in the
  // fragment; a reviewed English overlay may replace only the rendered body).
  // Single-line docstrings render no extra paragraphs unless curated.
  const prose = options.prose ?? resolvePageProse(page, locale, {
    translations,
    englishOverlay: options.englishOverlay ?? null,
    translationScope,
  })
  const parts = []
  if (prose.docstring) parts.push(mdxSafeText(prose.docstring))
  parts.push(sectionHeading(2, labels.requestSyntax, 'request-syntax'))
  parts.push(['```python', renderSignature(page), '```'].join('\n'))
  const restLine = renderRestLine(page, locale)
  if (restLine) parts.push(restLine)
  const parameters = renderParameterList(page, locale, prose)
  if (parameters) parts.push(parameters)
  // The transport kwargs are documented once in a shared markdown fragment
  // (meta/fragments/transport-parameters.md) included on every method page;
  // the signature shows which ones the method accepts. The fragment is the
  // curated English single source and is resolved through the shared resolver
  // (P3b full renders the localized overlay section for translated locales).
  const transportFragment = fragments?.transportParameters !== undefined
    ? resolveTransportParameters({fragments, locale, translations, translationScope, pilot: options.pilot})
    : loadTransportParametersFragment()
  parts.push([`**${labels.transportParameters}:**`, mdxSafeText(transportFragment)].join('\n\n'))
  const pagination = renderPagination(page, locale)
  if (pagination) parts.push(pagination)
  const iterLine = renderIterLine(page, locale)
  if (iterLine) parts.push(iterLine)
  if (page.returns) parts.push([`**${labels.returnType}:**`, '', `*${mdxSafeText(page.returns)}*`].join('\n'))
  const example = renderExample(page, locale)
  if (example) parts.push(example)
  return parts.join('\n\n')
}

// Client hub page, the pymilvus class-page analog: the fully qualified class
// fence, the client facts, and link indexes of this client's methods and
// sub-client hubs. Links are source-relative `.md` targets — the docs
// resolver rewrites only `.md` links, and with `trailingSlash: false` a bare
// `./<name>` from a hub permalink would land on a nonexistent route.
function renderHubBody(page, pages, locale, prose = null) {
  const labels = labelsFor(locale)
  const parts = []
  // A reviewed English hub docstring renders as intro prose before the client
  // section, mirroring the method page's summary -> docstring -> body order.
  if (prose?.docstring) parts.push(mdxSafeText(prose.docstring))
  const clientLines = [
    `- ${labels.client}: \`${page.clientClass}\` — \`client.${page.mount}\``,
    `- ${labels.planeLabels[page.plane] ?? page.plane}`,
  ]
  parts.push([sectionHeading(2, labels.client, 'client'), ['```python', `${page.module}.${page.clientClass}`, '```'].join('\n'), clientLines.join('\n')].join('\n\n'))
  const clientPath = mountPath(page.mount)
  // Source-relative targets: the hub file sits at services/<clientPath>.md, so
  // its directory is services/<dirname>; a child hub file or a method file is
  // addressed relative to that directory.
  const hubDir = clientPath.includes('/') ? clientPath.slice(0, clientPath.lastIndexOf('/')) : ''
  const relativeToHub = targetPath => (hubDir && targetPath.startsWith(`${hubDir}/`) ? targetPath.slice(hubDir.length + 1) : targetPath)
  const childHubs = pages
    .filter(candidate => candidate.kind === 'service' && candidate.mount.startsWith(`${page.mount}.`))
    .sort((left, right) => left.order - right.order)
  const methodPages = pages
    .filter(candidate => candidate.kind === 'method' && candidate.mount === page.mount)
    .sort((left, right) => left.order - right.order)
  if (methodPages.length > 0) {
    const methodLinks = methodPages.map(method => `- [\`${method.name}()\`](./${relativeToHub(`${clientPath}/${method.name}`)}.md)`)
    parts.push([sectionHeading(2, labels.methods, 'methods'), ...methodLinks].join('\n'))
  }
  if (childHubs.length > 0) {
    const childLinks = childHubs.map(child => `- [\`${child.title}\`](./${relativeToHub(mountPath(child.mount))}.md)`)
    parts.push([sectionHeading(2, labels.subClients, 'sub-clients'), ...childLinks].join('\n'))
  }
  return parts.join('\n\n')
}

// The landing body is curated in the generator (not per-fragment prose): the
// manual overview must stay coherent across releases, and its facts are the
// stable install/construction/plane taxonomy. P3 narrative passes may move it
// into fragment fields if it needs per-release facts.
function renderLandingBody(pages, locale) {
  const labels = labelsFor(locale)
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
  parts.push([
    sectionHeading(2, labels.extras, 'extras-gated-clients'),
    labels.extrasIntro,
    ['```bash', labels.extrasInstall, '```'].join('\n'),
    labels.extrasNote,
  ].join('\n\n'))
  return parts.join('\n\n')
}

function frontMatterDescription(summary) {
  const first = summary.split(/\n{2,}/)[0].replace(/\s+/g, ' ').trim()
  return `${first} | Cloud`
}

function renderPage(page, locale, translations, categories, pages, fragments, englishOverlay = null, translationScope = 'summaries', pilot = undefined) {
  if (!SUPPORTED_LOCALES.includes(locale)) throw new Error(`CLOUD_SDK_GEN_LOCALE_INVALID: ${locale}`)
  const prose = resolvePageProse(page, locale, {translations, englishOverlay, translationScope, pilot})
  const summary = mdxSafeText(prose.summary)
  const h1 = titleFor(page, locale)
  const body = page.kind === 'landing'
    ? renderLandingBody(pages, locale)
    : page.kind === 'service'
      ? renderHubBody(page, pages, locale, prose)
      : renderMethodPage(page, locale, translations, fragments, {prose, translationScope, pilot})
  return environment.render(PAGE_TEMPLATE, {
    title: yamlString(`${h1} | Cloud`),
    slug: page.slug,
    sidebarLabel: yamlString(sidebarLabelFor(page)),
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
  if (!SUPPORTED_LOCALES.includes(locale)) throw new Error(`CLOUD_SDK_GEN_SIDEBAR_LOCALE: ${locale}`)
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
  const clientPage = page => {
    const channel = resolveNextChannel(page)
    const stem = page.file.replace(/\.md$/u, '')
    return {
      type: 'doc',
      id: `cloud-sdk/${stem}`,
      label: page.title,
      key: `doc:cloud-sdk/${stem}`,
      ...(channel ? {customProps: {channel}} : {}),
    }
  }
  const methodPage = page => {
    const channel = resolveNextChannel(page)
    const stem = page.file.replace(/\.md$/u, '')
    return {
      type: 'doc',
      id: `cloud-sdk/${stem}`,
      label: `${page.name}()`,
      key: `doc:cloud-sdk/${stem}`,
      ...(channel ? {customProps: {channel}} : {}),
    }
  }
  // One category per client, hub doc first, then the sub-client categories
  // and the method docs, each at its hub/method sidebar order (pymilvus
  // nests module → class → method the same way).
  const clientCategory = hub => {
    const entries = [{order: hub.order, item: clientPage(hub)}]
    for (const child of pages
      .filter(candidate => candidate.kind === 'service' && candidate.mount.startsWith(`${hub.mount}.`) && !candidate.mount.slice(hub.mount.length + 1).includes('.'))
      .sort((left, right) => left.order - right.order)) {
      entries.push({order: child.order, item: clientCategory(child)})
    }
    for (const method of pages
      .filter(candidate => candidate.kind === 'method' && candidate.mount === hub.mount)
      .sort((left, right) => left.order - right.order)) {
      entries.push({order: method.order, item: methodPage(method)})
    }
    entries.sort((left, right) => left.order - right.order)
    return {
      type: 'category',
      label: hub.title,
      key: `category:cloud-sdk/${hub.file.replace(/\.md$/u, '')}`,
      items: entries.map(entry => entry.item),
    }
  }
  for (const category of categories.categories) {
    const rootHubs = pages
      .filter(page => page.kind === 'service' && PLANE_CATEGORIES[page.plane] === category.dir && !page.mount.includes('.'))
      .sort((left, right) => left.order - right.order)
    items.push({
      type: 'category',
      label: category.labels[locale] ?? category.labels.en,
      key: `category:cloud-sdk/${category.dir}`,
      items: rootHubs.map(clientCategory),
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
    translationScope = 'summaries',
    translationPilot = undefined,
  } = options
  if (!outputRoot) throw new Error('CLOUD_SDK_GEN_OUTPUT_ROOT_REQUIRED: pass outputRoot')
  const scope = normalizeTranslationScope(translationScope)
  // P3b pilot scope (PR-8): one validated filter shared with the translation
  // stage and the refresh gate; undefined/empty keeps every consumer on the
  // full-universe default (byte-identical).
  const pilot = normalizeP3bPilot(translationPilot)
  const effectiveLocaleRoots = {...LOCALE_ROOTS, ...EXTRA_LOCALE_ROOTS, ...localeRoots}
  const {pages} = loadPages(fragmentRoot)
  const categories = loadCategories(categoriesPath)
  const fragments = {transportParameters: loadTransportParametersFragment(fragmentRoot)}
  // Optional reviewed English prose overlay (meta/i18n/en.json); absent keeps
  // every rendered byte identical to the fragments-only fallback.
  const englishOverlay = loadEnglishOverlay(fragmentRoot, {pages})
  for (const category of categories.categories) {
    const plane = category.dir === 'global-plane' ? 'global' : category.dir === 'region-plane' ? 'region' : 'data'
    if (!pages.some(page => page.kind === 'service' && page.plane === plane)) {
      throw new Error(`CLOUD_SDK_GEN_CATEGORY_EMPTY: ${category.dir}`)
    }
  }
  for (const locale of locales) {
    if (!SUPPORTED_LOCALES.includes(locale)) throw new Error(`CLOUD_SDK_GEN_LOCALE_INVALID: ${locale}`)
    if (!Object.hasOwn(effectiveLocaleRoots, locale)) throw new Error(`CLOUD_SDK_GEN_LOCALE_ROOT_MISSING: ${locale}`)
  }
  const translationsByLocale = {}
  for (const locale of locales) {
    if (locale === 'en') {
      translationsByLocale[locale] = null
      continue
    }
    const translations = loadTranslations(fragmentRoot, locale, {pages})
    if (!translations) {
      throw new Error(`CLOUD_SDK_TRANSLATION_MISSING: ${locale}: i18n/${locale}.json`)
    }
    if (scope === 'full') {
      // P3b completeness gate: every covered narrative field must have a
      // reviewed English source, a valid localized translation and matching
      // reviewed source provenance. No model call happens here; missing
      // reviewed English is `pending-english-review` and fails closed. An
      // active pilot narrows the required universe to the same deterministic
      // subset the translation stage planned.
      const provenance = loadTranslationProvenance(fragmentRoot, locale, {pages})
      const completeness = evaluateCloudSdkP3bCompleteness({
        fragmentRoot,
        locale,
        translations,
        provenance,
        pages,
        englishOverlay,
        ...(pilot !== null ? {pilot} : {}),
      })
      if (!completeness.complete) {
        const summary = completeness.pending
          .slice(0, 5)
          .map(entry => `${entry.key} (${entry.reason}${entry.detail ? `: ${entry.detail}` : ''})`)
          .join(', ')
        throw new Error(`CLOUD_SDK_TRANSLATION_INCOMPLETE: ${locale}: ${summary}${completeness.pending.length > 5 ? ` (+${completeness.pending.length - 5})` : ''}`)
      }
      translationsByLocale[locale] = translations
      continue
    }
    // Legacy summary-only completeness gate: every page summary (method pages
    // included) must have a translation in `summaries[slug]` once the locale
    // is generated (fail-closed, terraform TERRAFORM_TRANSLATION_INCOMPLETE
    // precedent).
    const missing = []
    for (const page of pages) {
      const value = (translations.summaries ?? {})[page.slug]
      if (typeof value !== 'string' || value.trim().length === 0) missing.push(`${page.slug} summary`)
    }
    if (missing.length > 0) {
      throw new Error(`CLOUD_SDK_TRANSLATION_INCOMPLETE: ${locale}: ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ` (+${missing.length - 5})` : ''}`)
    }
    translationsByLocale[locale] = translations
  }

  const files = []
  for (const locale of locales) {
    const root = path.join(outputRoot, effectiveLocaleRoots[locale])
    for (const page of pages) {
      const target = path.join(root, page.file)
      fs.mkdirSync(path.dirname(target), {recursive: true})
      fs.writeFileSync(target, renderPage(page, locale, translationsByLocale[locale], categories, pages, fragments, englishOverlay, scope, pilot))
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
  generateReference,
  mdxSafeText,
  renderHubBody,
  renderLandingBody,
  renderMethodPage,
  loadTransportParametersFragment,
  renderPage,
  renderParameterList,
  renderRestLine,
  renderSignature,
  renderSidebar,
  titleFor,
}
