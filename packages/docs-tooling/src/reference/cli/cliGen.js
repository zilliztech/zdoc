'use strict'

// Deterministic generator for the CLI reference.
//
// Input: meta/commands/*.json fragments (structure + English prose + x-i18n)
//        and meta/categories.json (sidebar order).
// Output per locale: one Markdown page per command plus the cli sidebar, plus
//        one cli-derivation manifest per locale. Section heading labels come
//        from a static per-locale dictionary; pages never store them.
//
// The generator is intentionally simpler than the REST refGen: one product,
// one release track, no titles.json (slugs are locale-invariant), no
// dual-target or plane projections.

const fs = require('node:fs')
const path = require('node:path')
const nunjucks = require('nunjucks')

const {LOCALES, LOCALE_ROOTS, filePathFor, loadFragmentGroups} = require('./cliFragments')
const {writeCliDerivationManifest} = require('./cliDerivationManifest')

const META_DIR = path.join(__dirname, 'meta')
const TEMPLATES_DIR = path.join(__dirname, 'templates')
const CATEGORIES_SCHEMA = JSON.parse(fs.readFileSync(path.join(__dirname, 'contracts', 'cli-categories.schema.json'), 'utf8'))

// Section heading dictionary per locale. The published dev pages drifted across
// many label variants (说明/概要/语法/概述/简介/摘要, Usage, Synposis typos); the
// generator normalizes to one dictionary and keeps the anchor stable.
const SECTION_LABELS = Object.freeze({
  en: {
    description: 'Description',
    synopsis: 'Synopsis',
    options: 'Options',
    example: 'Example',
    shellCompletion: 'Shell completion',
  },
  'zh-CN': {
    description: '说明',
    synopsis: '概要',
    options: '选项',
    example: '示例',
    shellCompletion: 'Shell 补全',
  },
  'ja-JP': {
    description: 'Description',
    synopsis: 'Synopsis',
    options: 'Options',
    example: 'Example',
    shellCompletion: 'シェル補完',
  },
})

const REQUIRED_LABELS = Object.freeze({en: 'REQUIRED', 'zh-CN': '必需', 'ja-JP': '必須'})

const NO_OPTIONS_TEXT = Object.freeze({
  en: 'This command has no command-specific options.',
  'zh-CN': '此命令没有特定于命令的选项。',
  'ja-JP': 'このコマンドには、コマンド固有のオプションはありません。',
})

const SECTION_ANCHORS = Object.freeze({
  description: 'description',
  synopsis: 'synopsis',
  options: 'options',
  example: 'example',
  shellCompletion: 'shell-completion',
})

const PAGE_TEMPLATE = 'page.md'

const environment = new nunjucks.Environment(
  new nunjucks.FileSystemLoader(TEMPLATES_DIR),
  {autoescape: false, throwOnUndefined: true},
)

function yamlString(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function localized(command, locale, field) {
  if (locale === 'en') return command[field]
  const translated = command['x-i18n'][locale][field]
  return translated === undefined ? command[field] : translated
}

function localizedOptionDescription(command, option, locale) {
  if (locale === 'en') return option.description
  const translated = command['x-i18n'][locale].options[option.flag]
  return translated === undefined ? option.description : translated
}

function formatFlags(option) {
  return [option.flag, ...option.aliases].join(', ')
}

/** Render the Options section body, or null when the page has no Options
 * section. An empty options array renders the localized "no command-specific
 * options" sentence (Global-version's current shape). */
function renderOptionsBody(command, locale) {
  if (command.options === undefined) return null
  if (command.options.length === 0) return NO_OPTIONS_TEXT[locale]
  const blocks = command.options.map(option => {
    let block = `- **${formatFlags(option)}** (*${option.type}*) -\n\n`
    if (option.required) block += `    **[${REQUIRED_LABELS[locale]}]**\n\n`
    block += localizedOptionDescription(command, option, locale)
    return block
  })
  return blocks.join('\n\n')
}

function sectionHeading(key, locale) {
  const anchor = SECTION_ANCHORS[key]
  return `## ${SECTION_LABELS[locale][key]}\\{#${anchor}}`
}

function codeBlock(content) {
  return ['```bash', content, '```'].join('\n')
}

/** Assemble the section list in the published order: Description (optional),
 * Synopsis, Options (optional), Example, Shell completion (optional). */
function renderBody(command, locale) {
  const sections = []
  if (command.description !== undefined) {
    sections.push({key: 'description', body: localized(command, locale, 'description')})
  }
  sections.push({key: 'synopsis', body: codeBlock(localized(command, locale, 'synopsis'))})
  const optionsBody = renderOptionsBody(command, locale)
  if (optionsBody !== null) sections.push({key: 'options', body: optionsBody})
  sections.push({key: 'example', body: codeBlock(localized(command, locale, 'examples'))})
  if (command.shellCompletion !== undefined) {
    sections.push({key: 'shellCompletion', body: localized(command, locale, 'shellCompletion')})
  }
  return sections.map(section => `${sectionHeading(section.key, locale)}\n\n${section.body}`).join('\n\n')
}

function renderPage(command, locale) {
  if (!LOCALES.includes(locale)) throw new Error(`CLI_GEN_LOCALE_INVALID: ${locale}`)
  const summary = localized(command, locale, 'summary')
  return environment.render(PAGE_TEMPLATE, {
    title: yamlString(localized(command, locale, 'title')),
    slug: command.slug,
    sidebarLabel: yamlString(localized(command, locale, 'sidebarLabel')),
    beta: command.lifecycle.beta,
    addedSince: command.lifecycle.addedSince,
    lastModified: command.lifecycle.lastModified,
    deprecatedSince: command.lifecycle.deprecatedSince,
    description: yamlString(`${summary.split(/\n{2,}/)[0].trim()} | Cloud`),
    order: command.order,
    h1: localized(command, locale, 'h1'),
    summary,
    body: renderBody(command, locale),
  })
}

// Sidebar keys as published on dev: the top category lowercases its whole path
// segment, the sub-group lowercases only its own segment, the doc key
// lowercases the file base name.
function sidebarTopKey(category) {
  return `category:cli/cli/${category.dir.toLowerCase()}`
}

function sidebarGroupKey(category, group) {
  return `category:cli/cli/${category.dir}/${group.dir.toLowerCase()}`
}

function sidebarDocKey(command) {
  return `doc:cli/cli/${command.dir}/${command.baseName.toLowerCase()}`
}

function viewGroups(groups, categories) {
  const byDir = new Map(groups.map(group => [`${group.category}/${group.group}`, group]))
  const ordered = []
  for (const category of categories.categories) {
    for (const group of category.groups) {
      const groupName = group.dir.replace(`${category.dir}-`, '')
      const found = byDir.get(`${category.dir}/${groupName}`)
      if (!found) {
        // Dead navigation node carried over from the dev sidebar (e.g. an empty
        // "Completion" group). Keep rendering it empty so navigation matches the
        // published tree until a reviewed IA change removes it.
        ordered.push({category, group: {dir: group.dir, label: group.label}, fragments: {commands: []}})
        continue
      }
      ordered.push({category, group: {dir: group.dir, label: group.label}, fragments: found})
      byDir.delete(`${category.dir}/${groupName}`)
    }
  }
  if (byDir.size > 0) {
    throw new Error(`CLI_GEN_FRAGMENT_GROUP_ORPHANED: ${[...byDir.keys()].join(', ')}`)
  }
  return ordered
}

function renderSidebar(categories, groups, locale) {
  if (!['en', 'zh-CN'].includes(locale)) throw new Error(`CLI_GEN_SIDEBAR_LOCALE: ${locale}`)
  const items = [
    {
      type: 'doc',
      id: categories.landing.documentId,
      label: categories.landing.labels[locale] ?? categories.landing.labels.en,
    },
  ]
  const ordered = viewGroups(groups, categories)
  for (const category of categories.categories) {
    const groupItems = []
    for (const entry of ordered.filter(candidate => candidate.category.dir === category.dir)) {
      const docs = [...entry.fragments.commands]
        .sort((left, right) => left.order - right.order)
        .map(command => ({
          type: 'doc',
          id: `cli/cli/${command.dir}/${command.baseName}`,
          label: command['x-i18n'][locale]?.sidebarLabel ?? command.sidebarLabel,
          key: sidebarDocKey(command),
        }))
      groupItems.push({
        type: 'category',
        label: entry.group.label,
        key: sidebarGroupKey(category, entry.group),
        items: docs,
      })
    }
    items.push({
      type: 'category',
      label: category.label,
      key: sidebarTopKey(category),
      items: groupItems,
    })
  }
  return `module.exports = ${JSON.stringify(items, null, 2)}\n`
}

const validateCategories = new (require('ajv/dist/2020'))({allErrors: true, strict: false}).compile(CATEGORIES_SCHEMA)

function loadCategories(categoriesPath = path.join(META_DIR, 'categories.json')) {
  let categories
  try {
    categories = JSON.parse(fs.readFileSync(categoriesPath, 'utf8'))
  } catch (error) {
    throw new Error(`CLI_GEN_CATEGORIES_INVALID: ${error.message}`)
  }
  if (!validateCategories(categories)) {
    const details = validateCategories.errors.map(error => `${error.instancePath || '/'} ${error.message}`).join('; ')
    throw new Error(`CLI_GEN_CATEGORIES_INVALID: ${details}`)
  }
  return categories
}

/** Generate the CLI reference set below outputRoot using the repository layout
 * (content/<locale>/reference/cli/cli plus generated/<locale>/...). */
function generateReference(options) {
  const {
    outputRoot,
    fragmentRoot = path.join(META_DIR, 'commands'),
    categoriesPath = path.join(META_DIR, 'categories.json'),
    locales = LOCALES,
    sidebarLocales = ['en', 'zh-CN'],
    toolingSha,
    generatedAt,
    writeManifests = true,
    allowIncompleteI18n = false,
  } = options
  if (!outputRoot) throw new Error('CLI_GEN_OUTPUT_ROOT_REQUIRED: pass outputRoot')
  const {groups} = loadFragmentGroups(fragmentRoot, {allowIncompleteI18n})
  const categories = loadCategories(categoriesPath)
  viewGroups(groups, categories) // fail early on category/fragment drift

  const files = []
  for (const locale of locales) {
    const root = path.join(outputRoot, LOCALE_ROOTS[locale])
    for (const group of groups) {
      for (const command of group.commands) {
        const target = path.join(root, filePathFor(command))
        fs.mkdirSync(path.dirname(target), {recursive: true})
        fs.writeFileSync(target, renderPage(command, locale))
        files.push(target)
      }
    }
  }

  const sidebars = {}
  for (const locale of sidebarLocales) {
    const target = path.join(outputRoot, 'generated', locale, 'sidebars', 'cli.sidebar.js')
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderSidebar(categories, groups, locale))
    sidebars[locale] = target
  }

  const manifests = {}
  if (writeManifests) {
    for (const locale of locales) {
      const target = path.join(outputRoot, 'generated', locale, 'manifests', 'cli-derivation.json')
      writeCliDerivationManifest({fragmentRoot, locale, toolingSha, generatedAt, outputPath: target})
      manifests[locale] = target
    }
  }

  return {files, sidebars, manifests, groups, categories}
}

module.exports = {
  NO_OPTIONS_TEXT,
  REQUIRED_LABELS,
  SECTION_LABELS,
  generateReference,
  renderBody,
  renderOptionsBody,
  renderPage,
  renderSidebar,
}