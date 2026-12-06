#!/usr/bin/env node
'use strict'

// One-off bootstrap: convert the published (origin/dev) trilingual CLI command
// pages into the initial in-repo command fragments.
//
// The dev pages are the lark-lane output of the Feishu cliv14 source. This
// script preserves the reviewed English prose, Admonitions, examples, and the
// zh-CN / ja-JP translations, and fixes the page identity (filePath and slug
// stay 100% unchanged). Section heading labels are NOT preserved: the generator
// normalizes them from its per-locale dictionary, because the dev pages drifted
// across many label variants (说明/概要/语法/概述/Usage/Synposis ...). The shadow
// audit classifies those as expected normalization diffs.
//
// Usage:
//   node scripts/bootstrap-from-dev.js --tree <dev-export> --out <meta-dir> [--report <file>]
//
// The dev export must contain:
//   content/en/reference/cli/cli/**, content/zh-CN/reference/cli/cli/**,
//   i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli/**,
//   generated/en/sidebars/cli.sidebar.js
//
// This is bootstrap tooling only; it never runs in CI or in the fetch pipeline.

const fs = require('node:fs')
const path = require('node:path')

const {buildInventory, fragmentFileName} = require('../cliFragments')

const LOCALE_ROOTS = {
  en: 'content/en/reference/cli/cli',
  'zh-CN': 'content/zh-CN/reference/cli/cli',
  'ja-JP': 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli',
}

const H1 = /^# (.+)$/m
const SECTION = /^## (.+)$/gm
const SECTION_ANCHOR = /\\\{#([a-z-]+)\}$/
const ANCHOR_ALIASES = {
  synopsis: 'synopsis',
  usage: 'synopsis',
  synposis: 'synopsis',
  synopisis: 'synopsis',
  description: 'description',
  options: 'options',
  example: 'example',
  'shell-completion': 'shellCompletion',
}
const REQUIRED_MARKER = /^\s*\*\*\[(REQUIRED|必需|必須)\]\*\*\s*$/
const OPTION_LINE = /^- \*\*(.+?)\*\*[^(（]*[(（]\s*\*?([a-zA-Z]+)\*?\s*[)）]\s*-?\s*$/
const LIFECYCLE_FIELDS = ['beta', 'added_since', 'last_modified', 'deprecate_since']

function parseFrontmatter(frontmatter) {
  const fields = {}
  for (const line of frontmatter.split('\n')) {
    const match = line.match(/^([a-z_]+):\s*(.*)$/)
    if (!match) continue
    let value = match[2].trim()
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1)
    fields[match[1]] = value
  }
  return fields
}

function splitDocument(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) throw new Error('CLI_BOOTSTRAP_FRONTMATTER_MISSING')
  return {frontmatter: parseFrontmatter(match[1]), body: match[2]}
}

function stripImportLine(body) {
  return body.replace(/^import .*$\n?/m, '')
}

/** Split one page body into {h1, summary, sections}. Sections are keyed by the
 * normalized semantic anchor; the localized heading label is discarded. */
function splitSections(body, anomalies, label) {
  const h1Match = body.match(H1)
  if (!h1Match) throw new Error(`CLI_BOOTSTRAP_H1_MISSING: ${label}`)
  const h1 = h1Match[1].trim()
  const afterH1 = body.slice(body.indexOf(h1Match[0]) + h1Match[0].length)
  const firstSection = afterH1.search(/^## /m)
  const summary = (firstSection < 0 ? afterH1 : afterH1.slice(0, firstSection)).trim()
  const sections = {}
  const source = firstSection < 0 ? '' : afterH1.slice(firstSection)
  const matches = [...source.matchAll(SECTION)]
  for (let index = 0; index < matches.length; index += 1) {
    const heading = matches[index][1].trim()
    const start = matches[index].index + matches[index][0].length
    const end = index + 1 < matches.length ? matches[index + 1].index : source.length
    const anchorMatch = heading.match(SECTION_ANCHOR)
    if (!anchorMatch) {
      anomalies.push({code: 'CLI_BOOTSTRAP_SECTION_WITHOUT_ANCHOR', label, heading})
      continue
    }
    const semantic = ANCHOR_ALIASES[anchorMatch[1]]
    if (!semantic) {
      anomalies.push({code: 'CLI_BOOTSTRAP_SECTION_UNKNOWN', label, heading})
      continue
    }
    if (sections[semantic] !== undefined) {
      anomalies.push({code: 'CLI_BOOTSTRAP_SECTION_DUPLICATE', label, heading})
      continue
    }
    if (semantic === 'synopsis' && anchorMatch[1] !== 'synopsis') {
      anomalies.push({code: 'CLI_BOOTSTRAP_HEADING_NORMALIZED', label, from: anchorMatch[1], to: 'synopsis'})
    }
    sections[semantic] = source.slice(start, end).replace(/^\n+/, '').replace(/\n+$/, '')
  }
  return {h1, summary, sections}
}

function parseFence(content, label) {
  const match = content.match(/^```(?:bash)?\n([\s\S]*?)\n```$/)
  if (!match) throw new Error(`CLI_BOOTSTRAP_FENCE_MALFORMED: ${label}`)
  return match[1]
}

function parseOptions(content, label, anomalies) {
  const trimmed = content.trim()
  if (!/^- \*\*/m.test(trimmed)) {
    return []
  }
  const chunks = trimmed.split(/\n(?=- \*\*)/)
  const options = []
  for (const chunk of chunks) {
    const lines = chunk.split('\n')
    const optionMatch = lines[0].match(OPTION_LINE)
    if (!optionMatch) throw new Error(`CLI_BOOTSTRAP_OPTION_LINE: ${label}: ${lines[0]}`)
    const flags = optionMatch[1].split(',').map(flag => flag.trim())
    const type = optionMatch[2].toLowerCase()
    let rest = chunk.slice(lines[0].length).replace(/^\n+/, '')
    const restLines = rest.split('\n')
    const markerIndex = restLines.findIndex(line => REQUIRED_MARKER.test(line))
    let required = false
    if (markerIndex >= 0) {
      required = true
      restLines.splice(markerIndex, 1)
      if (restLines[markerIndex] === '') restLines.splice(markerIndex, 1)
      rest = restLines.join('\n')
    }
    rest = rest.replace(/\n+$/, '')
    const requiredUnless = rest.match(/\(unless (--[a-z0-9-]+)\)/)
    const option = {
      kind: flags[0].startsWith('--') ? 'option' : 'argument',
      flag: flags[0],
      aliases: flags[0].startsWith('--') ? flags.slice(1) : [],
      type,
      required,
      requiredUnless: requiredUnless ? requiredUnless[1] : null,
      description: rest,
    }
    if (option.requiredUnless) {
      anomalies.push({code: 'CLI_BOOTSTRAP_REQUIRED_UNLESS_DETECTED', label, flag: option.flag, unless: option.requiredUnless})
    }
    options.push(option)
  }
  return options
}

function parsePage(text, label, anomalies) {
  const {frontmatter, body} = splitDocument(text)
  const {h1, summary, sections} = splitSections(stripImportLine(body), anomalies, label)
  if (sections.synopsis === undefined) throw new Error(`CLI_BOOTSTRAP_SYNOPSIS_MISSING: ${label}`)
  if (sections.example === undefined) throw new Error(`CLI_BOOTSTRAP_EXAMPLE_MISSING: ${label}`)

  // Some pages publish the synopsis under a "Usage" heading with an inline
  // OPTIONS list instead of separate Synopsis/Options sections. Fold that shape
  // into the fragment model: synopsis fence + options list.
  let synopsisSource = sections.synopsis
  let inlineOptions
  const fenceMatch = synopsisSource.match(/^```(?:bash)?\n([\s\S]*?)\n```/)
  if (fenceMatch) {
    const remainder = synopsisSource.slice(fenceMatch[0].length).trim()
    synopsisSource = fenceMatch[1]
    if (remainder) {
      const labelMatch = remainder.match(/^\*\*(OPTIONS:|选项：|オプション：)\*\*\n/)
      if (!labelMatch) throw new Error(`CLI_BOOTSTRAP_USAGE_TRAILING: ${label}: ${remainder.slice(0, 60)}`)
      anomalies.push({code: 'CLI_BOOTSTRAP_INLINE_OPTIONS', label})
      inlineOptions = parseOptions(remainder.slice(labelMatch[0].length), `${label} inline options`, anomalies)
    }
  } else if (/^```/.test(synopsisSource)) {
    throw new Error(`CLI_BOOTSTRAP_FENCE_MALFORMED: ${label} synopsis`)
  }

  const optionsSource = sections.options === undefined ? undefined : parseOptions(sections.options, `${label} options`, anomalies)
  if (optionsSource !== undefined && inlineOptions !== undefined) {
    throw new Error(`CLI_BOOTSTRAP_OPTIONS_AMBIGUOUS: ${label}`)
  }

  const command = {
    h1,
    summary,
    description: sections.description,
    synopsis: synopsisSource,
    options: optionsSource === undefined ? inlineOptions : optionsSource,
    examples: parseFence(sections.example, `${label} example`),
    shellCompletion: sections.shellCompletion,
    frontmatter,
  }
  return command
}

function walkPages(root) {
  const pages = []
  const walk = directory => {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const full = path.join(directory, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.md')) pages.push(path.relative(root, full))
    }
  }
  walk(root)
  return pages.sort()
}

function lifecycleFrom(frontmatter, label) {
  const parseTrack = (value, field) => {
    if (value === 'false') return false
    if (!/^v[0-9]+\.[0-9]+\.x$/.test(value || '')) {
      throw new Error(`CLI_BOOTSTRAP_LIFECYCLE_INVALID: ${label} ${field}=${value}`)
    }
    return value
  }
  if (frontmatter.beta !== 'false' && frontmatter.beta !== 'true') {
    throw new Error(`CLI_BOOTSTRAP_LIFECYCLE_INVALID: ${label} beta=${frontmatter.beta}`)
  }
  return {
    addedSince: parseTrack(frontmatter.added_since, 'added_since'),
    lastModified: parseTrack(frontmatter.last_modified, 'last_modified'),
    deprecatedSince: parseTrack(frontmatter.deprecate_since, 'deprecate_since'),
    beta: frontmatter.beta === 'true',
  }
}

function commandPathFromSynopsis(synopsis) {
  const firstLine = synopsis.split('\n')[0].trim()
  const path = []
  for (const token of firstLine.split(/\s+/)) {
    if (token.startsWith('-') || token.startsWith('[') || token.startsWith('<')) break
    path.push(token)
  }
  return path.join(' ')
}

function requireSidebar(treeRoot) {
  const file = path.join(treeRoot, 'generated/en/sidebars/cli.sidebar.js')
  if (!fs.existsSync(file)) throw new Error(`CLI_BOOTSTRAP_SIDEBAR_MISSING: ${file}`)
  delete require.cache[require.resolve(file)]
  // eslint-disable-next-line import/no-dynamic-require
  return require(file)
}

function categoryOrderFromSidebar(items, anomalies) {
  const order = []
  for (const item of items) {
    if (item.type !== 'category') continue
    const topDir = item.key.replace('category:cli/cli/', '')
    const groups = []
    for (const group of item.items || []) {
      if (group.type !== 'category') continue
      const groupDir = group.key.split('/').pop()
      groups.push({label: group.label, dirLower: groupDir})
    }
    order.push({label: item.label, dirLower: topDir, groups})
  }
  return order
}

function run({tree, out, report}) {
  if (!tree || !out) throw new Error('usage: bootstrap-from-dev.js --tree <dev-export> --out <meta-dir> [--report <file>]')
  const anomalies = []
  const sidebar = requireSidebar(tree)
  const sidebarOrder = categoryOrderFromSidebar(sidebar, anomalies)

  const enRoot = path.join(tree, LOCALE_ROOTS.en)
  const enPages = walkPages(enRoot).filter(relative => relative !== 'Overview.md')
  const groups = new Map()
  const localeOverrides = new Map()
  const stats = {pages: enPages.length, optionsPages: 0, translated: 0}

  for (const relative of enPages) {
    const label = relative
    const en = parsePage(fs.readFileSync(path.join(tree, LOCALE_ROOTS.en, relative), 'utf8'), label, anomalies)
    const zh = parsePage(fs.readFileSync(path.join(tree, LOCALE_ROOTS['zh-CN'], relative), 'utf8'), label, anomalies)
    const ja = parsePage(fs.readFileSync(path.join(tree, LOCALE_ROOTS['ja-JP'], relative), 'utf8'), label, anomalies)

    for (const locale of ['zh-CN', 'ja-JP']) {
      const candidate = locale === 'zh-CN' ? zh : ja
      const checks = [
        ['slug', candidate.frontmatter.slug, en.frontmatter.slug],
        ['sidebar_position', candidate.frontmatter.sidebar_position, en.frontmatter.sidebar_position],
      ]
      for (const [field, actual, expected] of checks) {
        if (actual !== expected) anomalies.push({code: 'CLI_BOOTSTRAP_LOCALE_FIELD_DRIFT', label, locale, field, expected, actual})
      }
      for (const [field, actual, expected] of [
        ['title', candidate.frontmatter.title, en.frontmatter.title],
        ['sidebarLabel', candidate.frontmatter.sidebar_label, en.frontmatter.sidebar_label],
        ['h1', candidate.h1, en.h1],
      ]) {
        if (actual === expected) continue
        if (!localeOverrides.has(label)) localeOverrides.set(label, {})
        const overrides = localeOverrides.get(label)
        overrides[locale] = overrides[locale] || {}
        overrides[locale][field] = actual
        anomalies.push({code: 'CLI_BOOTSTRAP_LOCALE_LABEL_OVERRIDE', label, locale, field, expected, actual})
      }
      stats.translated += 1
    }

    const [category, groupDir] = relative.split('/')
    const group = groupDir.replace(`${category}-`, '')
    const baseName = path.basename(relative, '.md')
    if (!groups.has(`${category}/${group}`)) groups.set(`${category}/${group}`, [])
    const enOptions = en.options || []
    if (enOptions.length > 0) stats.optionsPages += 1

    const localizedOptions = locale => {
      const source = locale === 'zh-CN' ? zh : ja
      const options = source.options
      if (options === undefined) {
        if (en.options !== undefined) anomalies.push({code: 'CLI_BOOTSTRAP_OPTIONS_MISSING', label, locale})
        return undefined
      }
      const byFlag = new Map(options.map(option => [option.flag, option.description]))
      const localized = {}
      for (const option of enOptions) {
        if (!byFlag.has(option.flag)) {
          anomalies.push({code: 'CLI_BOOTSTRAP_OPTION_FLAG_MISSING', label, locale, flag: option.flag})
          continue
        }
        localized[option.flag] = byFlag.get(option.flag)
      }
      for (const flag of byFlag.keys()) {
        if (!enOptions.some(option => option.flag === flag)) {
          anomalies.push({code: 'CLI_BOOTSTRAP_OPTION_FLAG_EXTRA', label, locale, flag})
        }
      }
      return localized
    }

    const i18n = locale => {
      const source = locale === 'zh-CN' ? zh : ja
      const entry = {summary: source.summary}
      const override = localeOverrides.get(label)?.[locale]
      if (override) {
        if (override.title !== undefined) entry.title = override.title
        if (override.sidebarLabel !== undefined) entry.sidebarLabel = override.sidebarLabel
        if (override.h1 !== undefined) entry.h1 = override.h1
      }
      if (en.description !== undefined) {
        if (source.description === undefined) anomalies.push({code: 'CLI_BOOTSTRAP_DESCRIPTION_MISSING', label, locale})
        else entry.description = source.description
      }
      if (en.options !== undefined) {
        entry.options = localizedOptions(locale) || {}
      }
      if (en.shellCompletion !== undefined) {
        if (source.shellCompletion === undefined) anomalies.push({code: 'CLI_BOOTSTRAP_SHELL_COMPLETION_MISSING', label, locale})
        else entry.shellCompletion = source.shellCompletion
      }
      return entry
    }

    const command = {
      command: commandPathFromSynopsis(en.synopsis),
      h1: en.h1,
      dir: `${category}/${groupDir}`,
      baseName,
      slug: en.frontmatter.slug,
      sidebarLabel: en.frontmatter.sidebar_label,
      title: en.frontmatter.title,
      order: Number.parseInt(en.frontmatter.sidebar_position, 10),
      lifecycle: lifecycleFrom(en.frontmatter, label),
      summary: en.summary,
      synopsis: en.synopsis,
      examples: en.examples,
      'x-i18n': {'zh-CN': i18n('zh-CN'), 'ja-JP': i18n('ja-JP')},
    }
    if (en.description !== undefined) command.description = en.description
    if (en.options !== undefined) command.options = enOptions
    if (en.shellCompletion !== undefined) command.shellCompletion = en.shellCompletion
    groups.get(`${category}/${group}`).push(command)
  }

  // Write category ordering from the dev sidebar (with fragment-derived case).
  const categoryDirs = new Map()
  const groupDirs = new Map()
  for (const key of groups.keys()) {
    const [category, group] = key.split('/')
    categoryDirs.set(category.toLowerCase(), category)
    groupDirs.set(`${category}/${group}`.toLowerCase(), `${category}/${group}`)
  }
  const categories = {schemaVersion: '1.0', landing: {documentId: 'cli/cli/Overview', labels: {en: 'Overview', 'zh-CN': '概述'}}, categories: []}
  const seenGroups = new Set()
  for (const entry of sidebarOrder) {
    const category = categoryDirs.get(entry.dirLower.toLowerCase())
    if (!category) throw new Error(`CLI_BOOTSTRAP_CATEGORY_UNKNOWN: ${entry.dirLower}`)
    const categoryEntry = {label: entry.label, dir: category, groups: []}
    for (const group of entry.groups) {
      const prefix = `${category.toLowerCase()}-`
      const groupName = group.dirLower.startsWith(prefix) ? group.dirLower.slice(prefix.length) : group.dirLower
      const key = `${category.toLowerCase()}/${groupName}`
      if (!groupDirs.has(key)) {
        // The dev sidebar still carries dead navigation nodes (an empty
        // "Completion" group after the command was removed). Do not carry them
        // into the generated navigation.
        anomalies.push({code: 'CLI_BOOTSTRAP_EMPTY_SIDEBAR_GROUP', category, group: group.dirLower})
        continue
      }
      const [, groupNameFromFragments] = groupDirs.get(key).split('/')
      categoryEntry.groups.push({label: group.label, dir: `${category}-${groupNameFromFragments}`})
      seenGroups.add(key)
    }
    categories.categories.push(categoryEntry)
  }
  for (const key of groups.keys()) {
    if (!seenGroups.has(key.toLowerCase())) throw new Error(`CLI_BOOTSTRAP_GROUP_NOT_IN_SIDEBAR: ${key}`)
  }

  fs.mkdirSync(path.join(out, 'commands'), {recursive: true})
  for (const [key, commands] of groups) {
    commands.sort((left, right) => left.order - right.order)
    const [category, group] = key.split('/')
    const file = path.join(out, 'commands', fragmentFileName(category, group))
    fs.writeFileSync(file, `${JSON.stringify({schemaVersion: '1.0', category, group, commands}, null, 2)}\n`)
  }
  fs.writeFileSync(path.join(out, 'categories.json'), `${JSON.stringify(categories, null, 2)}\n`)

  const fragmentGroups = [...groups.entries()].map(([key, commands]) => {
    const [category, group] = key.split('/')
    return {file: fragmentFileName(category, group), category, group, commands}
  })
  fs.writeFileSync(path.join(out, 'fragment-inventory.json'), `${JSON.stringify(buildInventory(fragmentGroups), null, 2)}\n`)

  const summary = {
    pages: stats.pages,
    fragmentFiles: groups.size,
    optionsPages: stats.optionsPages,
    anomalies: anomalies.length,
    anomalyCounts: anomalies.reduce((counts, anomaly) => {
      counts[anomaly.code] = (counts[anomaly.code] || 0) + 1
      return counts
    }, {}),
  }
  console.log(JSON.stringify(summary, null, 2))
  if (report) {
    fs.mkdirSync(path.dirname(report), {recursive: true})
    fs.writeFileSync(report, `${JSON.stringify({summary, anomalies}, null, 2)}\n`)
    console.log(`report written to ${report}`)
  }
  return {summary, anomalies}
}

function parseArgs(argv) {
  const args = {}
  for (let index = 0; index < argv.length; index += 1) {
    if (!argv[index].startsWith('--')) continue
    const key = argv[index].slice(2)
    args[key] = argv[index + 1]
    index += 1
  }
  return args
}

if (require.main === module) {
  try {
    run(parseArgs(process.argv.slice(2)))
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}

module.exports = {parseFrontmatter, parseOptions, parsePage, run, splitSections}