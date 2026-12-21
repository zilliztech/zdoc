'use strict'

// Fragment loading and publication-contract checks for the CLI reference.
//
// A fragment group file (meta/commands/<Category>-<Group>.json) is the source of
// truth for one command group: structure (command path, slug, lifecycle,
// options) plus English prose and the zh-CN / ja-JP translations in x-i18n.
// The contract enforced here is what makes the CLI instance simpler than REST:
//
//  - No titles.json: the slug is locale-invariant and stored in the fragment.
//  - No dual-target / plane / migration metadata: one product, one track.
//  - x-i18n completeness is fail-closed *before* generation: a locale missing
//    its summary, description, or any option description fails the contract,
//    which is how the generator avoids half-translated pages.

const fs = require('node:fs')
const path = require('node:path')
const Ajv2020 = require('ajv/dist/2020')

const CONTRACTS_DIR = path.join(__dirname, 'contracts')
const fragmentSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cli-command-fragment.schema.json'), 'utf8'))
const inventorySchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cli-fragment-inventory.schema.json'), 'utf8'))

const LOCALE_ROOTS = Object.freeze({
  en: 'content/en/reference/cli/cli',
  'zh-CN': 'content/zh-CN/reference/cli/cli',
  'ja-JP': 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli',
})
const LOCALES = Object.freeze(['en', 'zh-CN', 'ja-JP'])
const TRANSLATED_LOCALES = Object.freeze(['zh-CN', 'ja-JP'])

const validateFragmentGroup = new Ajv2020({allErrors: true, strict: false}).compile(fragmentSchema)
const validateInventory = new Ajv2020({allErrors: true, strict: false}).compile(inventorySchema)

function fail(code, message) {
  throw new Error(`${code}: ${message}`)
}

function formatAjvErrors(validate) {
  return validate.errors.map(error => `${error.instancePath || '/'} ${error.message}`).join('; ')
}

function assertFragmentGroupShape(group, label) {
  if (!validateFragmentGroup(group)) {
    fail('CLI_FRAGMENT_SCHEMA_INVALID', `${label}: ${formatAjvErrors(validateFragmentGroup)}`)
  }
}

function assertInventoryShape(inventory, label = 'fragment-inventory.json') {
  if (!validateInventory(inventory)) {
    fail('CLI_INVENTORY_SCHEMA_INVALID', `${label}: ${formatAjvErrors(validateInventory)}`)
  }
}

function fragmentFileName(category, group) {
  return `${category}-${group}.json`
}

function filePathFor(command) {
  return `${command.dir}/${command.baseName}.md`
}

function optionFlagSet(command) {
  return new Set((command.options || []).map(option => option.flag))
}

function assertI18nCompleteness(command, label, {allowIncomplete = false} = {}) {
  const flags = optionFlagSet(command)
  for (const locale of TRANSLATED_LOCALES) {
    const i18n = command['x-i18n'][locale]
    if (!i18n || typeof i18n !== 'object' || Array.isArray(i18n)) {
      if (locale === 'zh-CN' && allowIncomplete) continue
      fail('CLI_FRAGMENT_I18N_INCOMPLETE', `${label} ${locale}: missing locale translations`)
    }
    if (locale === 'zh-CN' && (i18n.provenance === 'seed' || i18n.provenance === 'pending')) {
      // Legacy English-machine seeds and pending entries never count as
      // reviewed zh-CN translations (D1); ja-JP keeps its independent legacy
      // provenance and is not gated by the zh translation stage.
      if (!allowIncomplete) {
        fail('CLI_FRAGMENT_I18N_UNREVIEWED', `${label} zh-CN: provenance=${i18n.provenance} never counts as reviewed`)
      }
    }
    if (command.description !== undefined && i18n.description === undefined) {
      if (locale === 'zh-CN' && allowIncomplete) continue
      fail('CLI_FRAGMENT_I18N_INCOMPLETE', `${label} ${locale}: missing description`)
    }
    if (command.description === undefined && i18n.description !== undefined) {
      fail('CLI_FRAGMENT_I18N_ORPHANED', `${label} ${locale}: description translated but English section absent`)
    }
    const localized = i18n.options || {}
    const localizedFlags = new Set(Object.keys(localized))
    if (flags.size !== localizedFlags.size) {
      if (locale === 'zh-CN' && allowIncomplete) continue
      fail(
        'CLI_FRAGMENT_I18N_OPTION_COVERAGE',
        `${label} ${locale}: expected ${flags.size} option descriptions, found ${localizedFlags.size}`,
      )
    }
    for (const flag of flags) {
      if (!localizedFlags.has(flag)) {
        if (locale === 'zh-CN' && allowIncomplete) continue
        fail('CLI_FRAGMENT_I18N_OPTION_COVERAGE', `${label} ${locale}: missing option description for ${flag}`)
      }
    }
    for (const flag of localizedFlags) {
      if (!flags.has(flag)) {
        fail('CLI_FRAGMENT_I18N_ORPHANED', `${label} ${locale}: option ${flag} translated but not defined in English`)
      }
    }
    if (command.shellCompletion !== undefined && i18n.shellCompletion === undefined) {
      if (locale === 'zh-CN' && allowIncomplete) continue
      fail('CLI_FRAGMENT_I18N_INCOMPLETE', `${label} ${locale}: missing shell completion section`)
    }
    if (command.shellCompletion === undefined && i18n.shellCompletion !== undefined) {
      fail('CLI_FRAGMENT_I18N_ORPHANED', `${label} ${locale}: shell completion translated but English section absent`)
    }
  }
}

function assertGroupConsistency(group, label, options = {}) {
  const expectedFileName = fragmentFileName(group.category, group.group)
  if (path.basename(label) !== expectedFileName) {
    fail('CLI_FRAGMENT_FILE_NAME', `${label}: expected ${expectedFileName}`)
  }
  for (const command of group.commands) {
    const label_ = `${label} ${command.command}`
    if (command.dir.split('/')[0] !== group.category) {
      fail('CLI_FRAGMENT_CATEGORY_MISMATCH', `${label_}: dir ${command.dir} is not under ${group.category}`)
    }
    const groupSegment = command.dir.split('/')[1]
    if (groupSegment !== `${group.category}-${group.group}`) {
      fail('CLI_FRAGMENT_GROUP_MISMATCH', `${label_}: dir ${command.dir} does not belong to group ${group.group}`)
    }
    for (const option of command.options || []) {
      if (option.kind === 'option' && !option.flag.startsWith('--')) {
        fail('CLI_FRAGMENT_OPTION_KIND', `${label_}: option ${option.flag} must start with --`)
      }
      if (option.kind === 'argument') {
        if (option.aliases.length > 0) fail('CLI_FRAGMENT_OPTION_KIND', `${label_}: argument ${option.flag} must not declare aliases`)
        if (option.flag.startsWith('--')) fail('CLI_FRAGMENT_OPTION_KIND', `${label_}: ${option.flag} must be kind argument`)
      }
    }
    assertI18nCompleteness(command, label_, options)
  }
  const orders = new Set()
  for (const command of group.commands) {
    if (orders.has(command.order)) fail('CLI_FRAGMENT_ORDER_DUPLICATE', `${label}: order ${command.order} is used twice`)
    orders.add(command.order)
  }
}

function loadFragmentGroups(fragmentRoot, {allowIncompleteI18n = false} = {}) {
  if (!fs.existsSync(fragmentRoot)) fail('CLI_FRAGMENT_ROOT_MISSING', fragmentRoot)
  const files = fs.readdirSync(fragmentRoot).filter(name => name.endsWith('.json')).sort()
  if (files.length === 0) fail('CLI_FRAGMENT_ROOT_EMPTY', fragmentRoot)
  const groups = []
  const commandsByPath = new Map()
  const commandsBySlug = new Map()
  const commandsByFile = new Map()
  // Sidebar doc keys and slug routing are case-insensitive downstream, so two
  // fragments differing only by case must fail here rather than collide later.
  const commandsBySlugCase = new Map()
  const commandsByFileCase = new Map()
  for (const file of files) {
    const label = path.join(fragmentRoot, file)
    const group = JSON.parse(fs.readFileSync(label, 'utf8'))
    assertFragmentGroupShape(group, label)
    assertGroupConsistency(group, file, allowIncompleteI18n ? {allowIncomplete: true} : {})
    for (const command of group.commands) {
      const duplicateChecks = [
        [commandsByPath, command.command, 'CLI_FRAGMENT_COMMAND_DUPLICATE'],
        [commandsBySlug, command.slug, 'CLI_FRAGMENT_SLUG_DUPLICATE'],
        [commandsByFile, filePathFor(command), 'CLI_FRAGMENT_FILE_DUPLICATE'],
        [commandsBySlugCase, command.slug.toLowerCase(), 'CLI_FRAGMENT_SLUG_CASE_DUPLICATE'],
        [commandsByFileCase, filePathFor(command).toLowerCase(), 'CLI_FRAGMENT_FILE_CASE_DUPLICATE'],
      ]
      for (const [registry, key, code] of duplicateChecks) {
        if (registry.has(key)) fail(code, `${key} (${registry.get(key)} and ${file})`)
        registry.set(key, file)
      }
    }
    groups.push({file, category: group.category, group: group.group, commands: group.commands})
  }
  return {groups, commandsByPath, commandsBySlug, commandsByFile}
}

function buildInventory(groups, localeRoots = LOCALE_ROOTS) {
  const pages = []
  for (const group of groups) {
    for (const command of group.commands) {
      pages.push({
        filePath: filePathFor(command),
        command: command.command,
        slug: command.slug,
        category: group.category,
        group: group.group,
        fragment: group.file,
        order: command.order,
      })
    }
  }
  pages.sort((left, right) => left.slug.localeCompare(right.slug))
  return {
    schemaVersion: '1.0',
    pageCount: pages.length,
    locales: Object.fromEntries(LOCALES.map(locale => [locale, {root: localeRoots[locale]}])),
    pages,
  }
}

function assertInventoryMatches(inventory, groups) {
  assertInventoryShape(inventory)
  const expected = buildInventory(groups)
  for (const locale of LOCALES) {
    if (inventory.locales[locale]?.root !== expected.locales[locale].root) {
      fail('CLI_INVENTORY_LOCALE_ROOT', `${locale}: ${inventory.locales[locale]?.root}`)
    }
  }
  const actual = new Map(inventory.pages.map(page => [page.slug, page]))
  if (actual.size !== inventory.pages.length) fail('CLI_INVENTORY_PAGE_DUPLICATE', 'inventory pages must be slug-unique')
  for (const page of expected.pages) {
    const recorded = actual.get(page.slug)
    if (!recorded) fail('CLI_INVENTORY_ORPHAN', `${page.slug} is generated but not inventoried`)
    if (JSON.stringify(recorded) !== JSON.stringify(page)) {
      fail('CLI_INVENTORY_MISMATCH', `${page.slug}: inventory entry differs from fragments`)
    }
    actual.delete(page.slug)
  }
  if (actual.size > 0) fail('CLI_INVENTORY_ORPHAN', `inventory lists unknown pages: ${[...actual.keys()].join(', ')}`)
  if (inventory.pageCount !== expected.pageCount || inventory.pageCount !== inventory.pages.length) {
    fail('CLI_INVENTORY_PAGE_COUNT', `inventory declares ${inventory.pageCount}, fragments define ${expected.pageCount}`)
  }
  return expected
}

module.exports = {
  LOCALES,
  LOCALE_ROOTS,
  TRANSLATED_LOCALES,
  assertInventoryMatches,
  assertInventoryShape,
  assertI18nCompleteness,
  buildInventory,
  filePathFor,
  fragmentFileName,
  loadFragmentGroups,
}