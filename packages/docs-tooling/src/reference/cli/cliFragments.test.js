'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const Ajv2020 = require('ajv/dist/2020')

const {
  LOCALES,
  assertInventoryMatches,
  buildInventory,
  loadFragmentGroups,
} = require('./cliFragments')

const META_DIR = path.join(__dirname, 'meta')
const COMMAND_ROOT = path.join(META_DIR, 'commands')
const INVENTORY_PATH = path.join(META_DIR, 'fragment-inventory.json')
const LOCK_PATH = path.join(META_DIR, 'upstream', 'cli-upstream-lock.json')
const LEDGER_PATH = path.join(META_DIR, 'upstream', 'ledger.json')

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function writeGroup(directory, file, group) {
  fs.mkdirSync(directory, {recursive: true})
  fs.writeFileSync(path.join(directory, file), `${JSON.stringify(group, null, 2)}\n`)
}

function validCommand(overrides = {}) {
  return {
    command: 'zilliz backup create',
    h1: 'create',
    dir: 'CloudManagement/CloudManagement-Backup',
    baseName: 'Backup-create',
    slug: '/cli/cli/Backup-create',
    sidebarLabel: 'create',
    title: 'create | Cloud',
    order: 1,
    lifecycle: {addedSince: 'v0.1.x', lastModified: false, deprecatedSince: false, beta: false},
    summary: 'Creates a backup.',
    description: 'Creates a backup.',
    synopsis: 'zilliz backup create',
    options: [
      {kind: 'option', flag: '--cluster-id', aliases: [], type: 'string', required: true, requiredUnless: null, description: '    Cluster ID.'},
    ],
    examples: 'zilliz backup create --cluster-id in01-x',
    'x-i18n': {
      'zh-CN': {summary: '创建备份。', description: '创建备份。', options: {'--cluster-id': '    集群 ID。'}},
      'ja-JP': {summary: 'バックアップを作成します。', description: 'バックアップを作成します。', options: {'--cluster-id': '    クラスター ID。'}},
    },
    ...overrides,
  }
}

function validGroup(commands, overrides = {}) {
  return {schemaVersion: '1.0', category: 'CloudManagement', group: 'Backup', commands, ...overrides}
}

test('committed fragments satisfy the publication contract', () => {
  const {groups, commandsBySlug} = loadFragmentGroups(COMMAND_ROOT)
  assert.ok(groups.length > 0)
  assert.ok(commandsBySlug.size > 0)
  const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, 'utf8'))
  assertInventoryMatches(inventory, groups)
  assert.equal(inventory.pageCount, commandsBySlug.size)
  for (const locale of LOCALES) assert.ok(inventory.locales[locale].root)
  const slugs = inventory.pages.map(page => page.slug)
  assert.equal(new Set(slugs).size, slugs.length)
  assert.equal(new Set(inventory.pages.map(page => page.filePath)).size, inventory.pages.length)
})

test('upstream lock pins the CLI release commit', () => {
  const lock = JSON.parse(fs.readFileSync(LOCK_PATH, 'utf8'))
  assert.equal(lock.schemaVersion, '1.0')
  assert.equal(lock.sources.length, 1)
  const [source] = lock.sources
  assert.equal(source.id, 'zilliz-cli')
  assert.equal(source.repository, 'zilliztech/zilliz-cloud')
  assert.equal(source.artifact.kind, 'source-tree')
  assert.deepEqual(source.artifact.paths, ['vdc/zilliz-cli'])
  const skeleton = JSON.parse(fs.readFileSync(path.join(META_DIR, 'upstream', 'cli-upstream-skeleton.json'), 'utf8'))
  assert.equal(source.release.version, skeleton.source.release)
  assert.equal(source.release.tag, `zilliz-v${skeleton.source.release}`)
  assert.equal(source.pin.commit, skeleton.source.commit)
  assert.match(source.pin.commit, /^[a-f0-9]{40}$/)
  assert.match(source.lastVerifiedAt, /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$/)
})

test('upstream ledger parses with the empty bootstrap state', () => {
  const ledger = JSON.parse(fs.readFileSync(LEDGER_PATH, 'utf8'))
  assert.equal(ledger.schemaVersion, '1.0')
  assert.ok(Array.isArray(ledger.entries))
})

test('fragment loader rejects duplicate slugs across files', () => {
  const root = tempDir('cli-fragments-dup-')
  writeGroup(root, 'CloudManagement-Backup.json', validGroup([validCommand()]))
  writeGroup(root, 'CloudManagement-Cluster.json', validGroup([
    validCommand({
      command: 'zilliz cluster create',
      dir: 'CloudManagement/CloudManagement-Cluster',
      baseName: 'Cluster-create',
      slug: '/cli/cli/Backup-create',
    }),
  ], {group: 'Cluster'}))
  assert.throws(() => loadFragmentGroups(root), /CLI_FRAGMENT_SLUG_DUPLICATE/)
})

test('fragment loader rejects incomplete x-i18n', () => {
  const root = tempDir('cli-fragments-i18n-')
  const command = validCommand()
  delete command['x-i18n']['ja-JP'].description
  writeGroup(root, 'CloudManagement-Backup.json', validGroup([command]))
  assert.throws(() => loadFragmentGroups(root), /CLI_FRAGMENT_I18N_INCOMPLETE/)
})

test('fragment loader rejects zh-CN seed/pending provenance but allows independent ja-JP seeds', () => {
  const root = tempDir('cli-fragments-zh-seed-')
  const zhSeed = validCommand()
  zhSeed['x-i18n']['zh-CN'].provenance = 'seed'
  writeGroup(root, 'CloudManagement-Backup.json', validGroup([zhSeed]))
  assert.throws(() => loadFragmentGroups(root), /CLI_FRAGMENT_I18N_UNREVIEWED/)

  const root2 = tempDir('cli-fragments-ja-seed-')
  const jaSeed = validCommand()
  jaSeed['x-i18n']['ja-JP'] = {...jaSeed['x-i18n']['ja-JP'], provenance: 'seed'}
  writeGroup(root2, 'CloudManagement-Backup.json', validGroup([jaSeed]))
  assert.doesNotThrow(() => loadFragmentGroups(root2))
})

test('fragment loader rejects option descriptions missing for a locale', () => {
  const root = tempDir('cli-fragments-option-i18n-')
  const command = validCommand()
  delete command['x-i18n']['zh-CN'].options['--cluster-id']
  writeGroup(root, 'CloudManagement-Backup.json', validGroup([command]))
  assert.throws(() => loadFragmentGroups(root), /CLI_FRAGMENT_I18N_OPTION_COVERAGE/)
})

test('fragment loader rejects a translated option the English side does not define', () => {
  const root = tempDir('cli-fragments-option-orphan-')
  const command = validCommand()
  command['x-i18n']['zh-CN'].options['--legacy'] = '    旧选项。'
  writeGroup(root, 'CloudManagement-Backup.json', validGroup([command]))
  assert.throws(() => loadFragmentGroups(root), /CLI_FRAGMENT_I18N_OPTION_COVERAGE|CLI_FRAGMENT_I18N_ORPHANED/)
})

test('fragment loader rejects a positional argument declared as an option', () => {
  const root = tempDir('cli-fragments-kind-')
  const command = validCommand({
    options: [
      {kind: 'option', flag: 'ORG_ID', aliases: [], type: 'string', required: false, requiredUnless: null, description: '    Org.'},
    ],
  })
  command['x-i18n']['zh-CN'].options = {ORG_ID: '    组织。'}
  command['x-i18n']['ja-JP'].options = {ORG_ID: '    組織。'}
  writeGroup(root, 'CloudManagement-Backup.json', validGroup([command]))
  assert.throws(() => loadFragmentGroups(root), /CLI_FRAGMENT_(SCHEMA_INVALID|OPTION_KIND)/)
})

test('fragment loader rejects a category/dir mismatch', () => {
  const root = tempDir('cli-fragments-category-')
  writeGroup(root, 'CloudManagement-Backup.json', validGroup([validCommand({dir: 'DataOperations/DataOperations-Backup'})]))
  assert.throws(() => loadFragmentGroups(root), /CLI_FRAGMENT_(CATEGORY_MISMATCH|GROUP_MISMATCH)/)
})

test('fragment loader rejects duplicate sidebar order within a group', () => {
  const root = tempDir('cli-fragments-order-')
  writeGroup(root, 'CloudManagement-Backup.json', validGroup([
    validCommand(),
    validCommand({
      command: 'zilliz backup delete',
      baseName: 'Backup-delete',
      slug: '/cli/cli/Backup-delete',
      order: 1,
    }),
  ]))
  assert.throws(() => loadFragmentGroups(root), /CLI_FRAGMENT_ORDER_DUPLICATE/)
})

test('inventory contract rejects an orphan page', () => {
  const {groups} = loadFragmentGroups(COMMAND_ROOT)
  const inventory = buildInventory(groups)
  inventory.pages.push({...inventory.pages[0], slug: '/cli/cli/Ghost'})
  inventory.pageCount += 1
  assert.throws(() => assertInventoryMatches(inventory, groups), /CLI_INVENTORY_ORPHAN/)
})

test('inventory contract rejects a mismatched order', () => {
  const {groups} = loadFragmentGroups(COMMAND_ROOT)
  const inventory = buildInventory(groups)
  inventory.pages[0] = {...inventory.pages[0], order: inventory.pages[0].order + 1}
  assert.throws(() => assertInventoryMatches(inventory, groups), /CLI_INVENTORY_MISMATCH/)
})
test('the upstream lock and ledger are validated by their committed schemas', () => {
  const ajv = new Ajv2020({allErrors: true, strict: false})
  const lockSchema = JSON.parse(fs.readFileSync(path.join(__dirname, 'contracts', 'cli-upstream-lock.schema.json'), 'utf8'))
  const ledgerSchema = JSON.parse(fs.readFileSync(path.join(__dirname, 'contracts', 'cli-upstream-ledger.schema.json'), 'utf8'))
  const lock = JSON.parse(fs.readFileSync(LOCK_PATH, 'utf8'))
  const ledger = JSON.parse(fs.readFileSync(LEDGER_PATH, 'utf8'))
  assert.equal(ajv.compile(lockSchema)(lock), true, JSON.stringify(ajv.errors))
  assert.equal(ajv.compile(ledgerSchema)(ledger), true, JSON.stringify(ajv.errors))

  const secondSource = JSON.parse(JSON.stringify(lock))
  secondSource.sources.push(JSON.parse(JSON.stringify(secondSource.sources[0])))
  secondSource.sources[1].id = 'other'
  assert.equal(ajv.compile(lockSchema)(secondSource), false, 'the CLI lock must pin exactly one source')
  const badLedger = {schemaVersion: '1.0', entries: [{id: 'x', command: 'zilliz x', decision: 'maybe', reason: 'r', date: '2026-12-04'}]}
  assert.equal(ajv.compile(ledgerSchema)(badLedger), false)
})

test('the skeleton schema validates a minimal extractor output', () => {
  const ajv = new Ajv2020({allErrors: true, strict: false})
  const schema = JSON.parse(fs.readFileSync(path.join(__dirname, 'contracts', 'cli-upstream-skeleton.schema.json'), 'utf8'))
  const validate = ajv.compile(schema)
  const skeleton = {
    schemaVersion: '1.0',
    source: {repository: 'zilliztech/zilliz-cloud', commit: 'a'.repeat(40), paths: ['vdc/zilliz-cli'], release: '2.0.5'},
    cli: {
      name: 'zilliz',
      entrypoint: 'zilliz_cli.cli:main',
      commands: [{
        name: 'backup',
        path: ['backup'],
        hidden: false,
        help: null,
        params: [],
        subcommands: [{
          name: 'create',
          path: ['backup', 'create'],
          hidden: false,
          params: [{name: 'cluster_id', opts: ['--cluster-id'], kind: 'option', type: 'STRING', required: true, hidden: false, requiredUnless: null}],
          subcommands: [],
        }],
      }],
    },
  }
  assert.equal(validate(skeleton), true, JSON.stringify(validate.errors))
  skeleton.cli.commands[0].subcommands[0].params[0].required = 'yes'
  assert.equal(validate(skeleton), false)
  delete skeleton.cli.commands[0].path
  assert.equal(validate(skeleton), false)
})

test('fragment loader rejects slugs that differ only by case', () => {
  const root = tempDir('cli-fragments-case-')
  writeGroup(root, 'CloudManagement-Backup.json', validGroup([validCommand()]))
  writeGroup(root, 'CloudManagement-Cluster.json', validGroup([
    validCommand({
      command: 'zilliz cluster create',
      dir: 'CloudManagement/CloudManagement-Cluster',
      baseName: 'backup-create',
      slug: '/cli/cli/backup-create',
      order: 1,
    }),
  ], {group: 'Cluster'}))
  assert.throws(() => loadFragmentGroups(root), /CLI_FRAGMENT_SLUG_CASE_DUPLICATE/)
})
