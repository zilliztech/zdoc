#!/usr/bin/env node
'use strict'

// Shadow audit for the CLI reference P0 gate.
//
// Generates the reference from the committed fragments into a temp root and
// compares it with the published origin/dev tree (the lark-lane output being
// replaced). Hard gates:
//   - identical file set per locale (133 command pages, Overview excluded)
//   - slug parity page by page
//   - body semantic equality after the documented normalizations
//   - identical internal link sets per page; CLI-internal targets resolve
//   - sidebar tree deep-equal with the dev sidebar (en and zh-CN)
//
// Usage:
//   node scripts/shadow-audit.js --tree <dev-export> --out <temp-root> [--report <file>]

const fs = require('node:fs')
const path = require('node:path')

const {LOCALE_ROOTS} = require('../cliFragments')
const {generateReference} = require('../cliGen')

const AUDIT_LOCALES = ['en', 'zh-CN', 'ja-JP']
const GENERATED_AT = '2026-12-04T00:00:00.000Z'
const TOOLING_SHA = '0000000000000000000000000000000000000000'

const HEADING = /^## (.+)$/gm
const HEADING_ANCHOR = /\\\{#([a-z-]+)\}$/
const SECTION_ALIASES = {
  description: 'description',
  synopsis: 'synopsis',
  usage: 'synopsis',
  synposis: 'synopsis',
  synopisis: 'synopsis',
  options: 'options',
  example: 'example',
  'shell-completion': 'shellCompletion',
}
const REQUIRED_MARKER_LINE = /^\s*\*\*\[(REQUIRED|必需|必須)\]\*\*$/
const OPTIONS_LABEL_LINE = /^\*\*(OPTIONS:|选项：|オプション：)\*\*$/
const INTERNAL_LINK = /\]\((\/[^)\s]+|\.\/[^)\s]+)\)/g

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

function splitDocument(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) throw new Error('CLI_AUDIT_FRONTMATTER_MISSING')
  const fields = {}
  for (const line of match[1].split('\n')) {
    const field = line.match(/^([a-z_]+):\s*(.*)$/)
    if (!field) continue
    let value = field[2].trim()
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1)
    fields[field[1]] = value
  }
  return {fields, body: match[2]}
}

function stripMarkers(text) {
  return text
    .split('\n')
    .filter(line => !REQUIRED_MARKER_LINE.test(line) && !OPTIONS_LABEL_LINE.test(line))
    .map(line => (line.startsWith('- **') ? normalizeOptionType(line) : line))
    .join('\n')
}

// The dev pages wrap the type in (*string*) for most rows but drifted to
// （*string*） (fullwidth) or (string) on some rows. The generator emits one
// form; compare type text regardless of wrapper.
function normalizeOptionType(line) {
  return line
    .replace(/\*\*\s*[(（]/, '** (')
    .replace(/[(（]\s*\*?([a-zA-Z]+)\*?\s*[)）]\s*-\s*$/, '($1) -')
}

function collapse(text) {
  return text
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+$/gm, '')
    .trim()
}

/** Parse one page body into {h1, summary, sections} with semantic anchors.
 * Inline OPTIONS lists published inside a Usage/Synopsis section are folded
 * into a dedicated options section so both page shapes compare canonically. */
function parseBody(body) {
  const content = body.replace(/^import .*$\n?/m, '')
  const h1Match = content.match(/^# (.+)$/m)
  if (!h1Match) throw new Error('CLI_AUDIT_H1_MISSING')
  const h1 = h1Match[1].trim()
  const afterH1 = content.slice(content.indexOf(h1Match[0]) + h1Match[0].length)
  const firstSection = afterH1.search(/^## /m)
  const summary = (firstSection < 0 ? afterH1 : afterH1.slice(0, firstSection)).trim()
  const source = firstSection < 0 ? '' : afterH1.slice(firstSection)
  const matches = [...source.matchAll(HEADING)]
  const sections = {}
  for (let index = 0; index < matches.length; index += 1) {
    const heading = matches[index][1].trim()
    const start = matches[index].index + matches[index][0].length
    const end = index + 1 < matches.length ? matches[index + 1].index : source.length
    const anchor = heading.match(HEADING_ANCHOR)
    if (!anchor) throw new Error(`CLI_AUDIT_SECTION_WITHOUT_ANCHOR: ${heading}`)
    const semantic = SECTION_ALIASES[anchor[1]]
    if (!semantic) throw new Error(`CLI_AUDIT_SECTION_UNKNOWN: ${heading}`)
    if (sections[semantic] !== undefined) throw new Error(`CLI_AUDIT_SECTION_DUPLICATE: ${heading}`)
    sections[semantic] = collapse(source.slice(start, end))
  }
  // Fold inline OPTIONS lists (Usage shape) into the options section.
  if (sections.synopsis) {
    const fence = sections.synopsis.match(/^(```[a-zA-Z]*\n[\s\S]*?\n```)\n*([\s\S]*)$/)
    if (fence && fence[2].trim()) {
      sections.synopsis = collapse(fence[1])
      if (sections.options !== undefined) throw new Error('CLI_AUDIT_OPTIONS_AMBIGUOUS')
      sections.options = collapse(fence[2])
    }
  }
  return {h1, summary, sections}
}

/** Required-ness as data: parse the options table and record which rows carry
 * a **[REQUIRED]**-family marker. The text comparison strips those markers, so
 * this map is what actually proves the generator did not lose or invent a
 * required flag (a flipped fragment `required` is invisible otherwise). */
function parseRequiredFlags(body) {
  let sections
  try {
    sections = parseBody(body).sections
  } catch {
    return new Map()
  }
  const text = sections.options
  if (!text) return new Map()
  const flags = new Map()
  let current = null
  for (const line of text.split('\n')) {
    const bullet = line.match(/^- \*\*(.+?)\*\*/)
    if (bullet) {
      current = bullet[1].split(',')[0].trim()
      if (!flags.has(current)) flags.set(current, false)
      continue
    }
    if (current && REQUIRED_MARKER_LINE.test(line)) flags.set(current, true)
  }
  return flags
}

function sameFlagMap(left, right) {
  return JSON.stringify([...left.entries()].sort()) === JSON.stringify([...right.entries()].sort())
}

function canonicalBody(body) {
  const {h1, summary, sections} = parseBody(body)
  const order = ['description', 'synopsis', 'options', 'example', 'shellCompletion']
  const parts = [`# ${h1}`, summary]
  for (const key of order) {
    if (sections[key] === undefined) continue
    parts.push(`## {#${key}}`, stripMarkers(sections[key]))
  }
  return collapse(parts.join('\n\n'))
}

function extractLinks(body) {
  const links = new Set()
  for (const match of body.matchAll(INTERNAL_LINK)) links.add(match[1])
  return links
}

function frontmatterFields(fields) {
  const kept = ['title', 'slug', 'sidebar_label', 'sidebar_position', 'beta', 'added_since', 'last_modified', 'deprecate_since', 'description']
  return Object.fromEntries(kept.map(key => [key, fields[key]]))
}

function compareLocale({tree, out, locale, result, enRequired}) {
  const devRoot = path.join(tree, LOCALE_ROOTS[locale])
  const genRoot = path.join(out, LOCALE_ROOTS[locale])
  const devPages = walkPages(devRoot).filter(page => page !== 'Overview.md')
  const genPages = walkPages(genRoot)
  const devSet = new Set(devPages)
  const genSet = new Set(genPages)
  for (const page of devPages) if (!genSet.has(page)) result.missingFiles.push(`${locale}:${page}`)
  for (const page of genPages) if (!devSet.has(page)) result.extraFiles.push(`${locale}:${page}`)

  for (const page of devPages) {
    if (!genSet.has(page)) continue
    const dev = splitDocument(fs.readFileSync(path.join(devRoot, page), 'utf8'))
    const gen = splitDocument(fs.readFileSync(path.join(genRoot, page), 'utf8'))
    const label = `${locale}:${page}`

    const devFrontmatter = frontmatterFields(dev.fields)
    const genFrontmatter = frontmatterFields(gen.fields)
    const {description: devDescription, ...devStructural} = devFrontmatter
    const {description: genDescription, ...genStructural} = genFrontmatter
    if (JSON.stringify(devStructural) !== JSON.stringify(genStructural)) {
      result.unexpected.push({label, kind: 'frontmatter', dev: devStructural, gen: genStructural})
      continue
    }
    // The lark lane kept a stale meta description on some pages (frontmatter
    // text differs from the reviewed body summary). The generator derives the
    // meta description from the summary; report the drift instead of failing.
    if (devDescription !== genDescription) {
      result.metaDescriptionDrift.push({label, dev: devDescription, gen: genDescription})
    }
    if (devFrontmatter.slug !== genFrontmatter.slug) {
      result.unexpected.push({label, kind: 'slug', dev: devFrontmatter.slug, gen: genFrontmatter.slug})
      continue
    }
    result.slugs.add(devFrontmatter.slug)

    const devBody = canonicalBody(dev.body)
    const genBody = canonicalBody(gen.body)
    if (devBody !== genBody) {
      let diffAt = 0
      while (diffAt < devBody.length && devBody[diffAt] === genBody[diffAt]) diffAt += 1
      result.unexpected.push({
        label,
        kind: 'body',
        diffAt,
        dev: devBody.slice(Math.max(0, diffAt - 100), diffAt + 220),
        gen: genBody.slice(Math.max(0, diffAt - 100), diffAt + 220),
      })
      continue
    }

    const devLinks = extractLinks(dev.body)
    const genLinks = extractLinks(gen.body)
    const missing = [...devLinks].filter(link => !genLinks.has(link))
    const added = [...genLinks].filter(link => !devLinks.has(link))
    if (missing.length > 0 || added.length > 0) {
      result.linkDrift.push({label, missing, added})
    }

    const devRequired = parseRequiredFlags(dev.body)
    const genRequired = parseRequiredFlags(gen.body)
    const expectedRequired = locale === 'en' ? devRequired : (enRequired.get(page) || new Map())
    if (!sameFlagMap(genRequired, expectedRequired)) {
      result.unexpected.push({label, kind: 'required', dev: [...devRequired.entries()], gen: [...genRequired.entries()], expected: [...expectedRequired.entries()]})
      continue
    }
    if (locale !== 'en' && !sameFlagMap(devRequired, genRequired)) {
      result.requiredMarkerNormalized.push({label, restored: [...genRequired.entries()].filter(([flag, value]) => value && devRequired.get(flag) !== true).map(([flag]) => flag)})
    }
    if (locale === 'en' && ['type', 'token', 'keywords', 'notebook'].some(key => dev.fields[key] !== undefined)) {
      result.feishuFrontmatterDropped += 1
    }
    result.contentIdentical += 1
  }
}

function resolveCliLinks(result) {
  const slugs = result.slugs
  const unresolved = new Set()
  let external = 0
  for (const [label, targets] of result.pageLinks) {
    for (const target of targets) {
      if (target.startsWith('/cli/cli/')) {
        const slug = target.split('#')[0]
        if (!slugs.has(slug)) unresolved.add(`${label} -> ${slug}`)
      } else if (target.startsWith('./')) {
        const name = target.slice(2).split('#')[0]
        const slug = `/cli/cli/${name}`
        if (!slugs.has(slug)) unresolved.add(`${label} -> ${slug}`)
      } else {
        external += 1
      }
    }
  }
  result.unresolvedCliLinks = [...unresolved]
  result.externalLinkTargets = external
}

// The lark-lane sidebars disagree with each other about dead empty groups (en
// carries an empty "Completion" node, zh does not). Compare navigation after
// dropping empty categories and record what was dropped.
function withoutEmptyCategories(items, dropped) {
  return items
    .filter(item => {
      if (item.type !== 'category') return true
      const kept = withoutEmptyCategories(item.items || [], dropped)
      if (kept.length === 0) {
        dropped.push(item.label)
        return false
      }
      return true
    })
    .map(item => (item.type === 'category' ? {...item, items: withoutEmptyCategories(item.items || [], dropped)} : item))
}

function compareSidebars({tree, out, result}) {
  for (const locale of ['en', 'zh-CN']) {
    const devFile = path.join(tree, 'generated', locale, 'sidebars', 'cli.sidebar.js')
    const genFile = path.join(out, 'generated', locale, 'sidebars', 'cli.sidebar.js')
    if (!fs.existsSync(devFile) || !fs.existsSync(genFile)) {
      result.sidebarMismatch.push({locale, error: 'sidebar file missing'})
      continue
    }
    delete require.cache[require.resolve(devFile)]
    delete require.cache[require.resolve(genFile)]
    // eslint-disable-next-line import/no-dynamic-require
    const devSidebar = require(devFile)
    // eslint-disable-next-line import/no-dynamic-require
    const genSidebar = require(genFile)
    const dropped = []
    const devJson = JSON.stringify(withoutEmptyCategories(devSidebar, dropped))
    // Do NOT normalize the generated side: a group that renders empty by
    // mistake must show up as a mismatch, not disappear into the comparison.
    const genJson = JSON.stringify(genSidebar)
    if (dropped.length > 0) result.droppedEmptyGroups.push({locale, groups: [...new Set(dropped)]})
    if (devJson !== genJson) {
      let diffAt = 0
      while (diffAt < devJson.length && devJson[diffAt] === genJson[diffAt]) diffAt += 1
      result.sidebarMismatch.push({
        locale,
        diffAt,
        dev: devJson.slice(Math.max(0, diffAt - 120), diffAt + 240),
        gen: genJson.slice(Math.max(0, diffAt - 120), diffAt + 240),
      })
    }
  }
}

function run({tree, out, report}) {
  if (!tree || !out) throw new Error('usage: shadow-audit.js --tree <dev-export> --out <temp-root> [--report <file>]')
  generateReference({outputRoot: out, toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT})
  const enRequired = new Map()
  for (const page of walkPages(path.join(tree, LOCALE_ROOTS.en)).filter(candidate => candidate !== 'Overview.md')) {
    const {body} = splitDocument(fs.readFileSync(path.join(tree, LOCALE_ROOTS.en, page), 'utf8'))
    enRequired.set(page, parseRequiredFlags(body))
  }
  const result = {
    locales: AUDIT_LOCALES,
    contentIdentical: 0,
    missingFiles: [],
    overviewPresent: Object.fromEntries(AUDIT_LOCALES.map(locale => [
      locale,
      fs.existsSync(path.join(tree, LOCALE_ROOTS[locale], 'Overview.md')),
    ])),
    requiredMarkerNormalized: [],
    feishuFrontmatterDropped: 0,
    extraFiles: [],
    unexpected: [],
    metaDescriptionDrift: [],
    droppedEmptyGroups: [],
    linkDrift: [],
    sidebarMismatch: [],
    slugs: new Set(),
    pageLinks: new Map(),
    unresolvedCliLinks: [],
    externalLinkTargets: 0,
  }
  for (const locale of AUDIT_LOCALES) compareLocale({tree, out, locale, result, enRequired})
  for (const [locale, present] of Object.entries(result.overviewPresent)) {
    if (!present) result.missingFiles.push(`${locale}:Overview.md`)
  }
  // Collect link sets for CLI-internal resolution over all generated pages.
  for (const locale of AUDIT_LOCALES) {
    const genRoot = path.join(out, LOCALE_ROOTS[locale])
    if (!fs.existsSync(genRoot)) continue
    for (const page of walkPages(genRoot)) {
      const {body} = splitDocument(fs.readFileSync(path.join(genRoot, page), 'utf8'))
      result.pageLinks.set(`${locale}:${page}`, extractLinks(body))
    }
  }
  resolveCliLinks(result)
  compareSidebars({tree, out, result})

  const summary = {
    locales: AUDIT_LOCALES,
    pagesCompared: result.contentIdentical,
    slugs: result.slugs.size,
    missingFiles: result.missingFiles.length,
    extraFiles: result.extraFiles.length,
    unexpectedDiffs: result.unexpected.length,
    metaDescriptionDrift: result.metaDescriptionDrift.length,
    requiredMarkerNormalized: result.requiredMarkerNormalized.length,
    feishuFrontmatterDropped: result.feishuFrontmatterDropped,
    overviewPresent: result.overviewPresent,
    droppedEmptyGroups: result.droppedEmptyGroups,
    linkDrift: result.linkDrift.length,
    unresolvedCliLinks: result.unresolvedCliLinks.length,
    externalLinkTargets: result.externalLinkTargets,
    sidebarMismatch: result.sidebarMismatch.length,
  }
  console.log(JSON.stringify(summary, null, 2))
  const findings = {
    summary,
    missingFiles: result.missingFiles,
    extraFiles: result.extraFiles,
    unexpected: result.unexpected,
    metaDescriptionDrift: result.metaDescriptionDrift,
    requiredMarkerNormalized: result.requiredMarkerNormalized,
    overviewPresent: result.overviewPresent,
    linkDrift: result.linkDrift,
    unresolvedCliLinks: result.unresolvedCliLinks,
    sidebarMismatch: result.sidebarMismatch,
  }
  if (report) {
    fs.mkdirSync(path.dirname(report), {recursive: true})
    fs.writeFileSync(report, `${JSON.stringify(findings, null, 2)}\n`)
    console.log(`report written to ${report}`)
  }
  const failed = result.missingFiles.length + result.extraFiles.length + result.unexpected.length
    + result.linkDrift.length + result.unresolvedCliLinks.length + result.sidebarMismatch.length
  if (failed > 0) process.exitCode = 1
  return findings
}

function parseArgs(argv) {
  const args = {}
  for (let index = 0; index < argv.length; index += 1) {
    if (!argv[index].startsWith('--')) continue
    args[argv[index].slice(2)] = argv[index + 1]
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

module.exports = {canonicalBody, extractLinks, parseBody, parseRequiredFlags, run}