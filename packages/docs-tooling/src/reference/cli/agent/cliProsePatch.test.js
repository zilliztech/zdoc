'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {applyProsePatch, structuralProjection, validateProsePatch} = require('./cliProsePatch')

function fragment() {
  return {
    schemaVersion: '1.0',
    category: 'CloudManagement',
    group: 'Backup',
    commands: [
      {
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
        description: 'Old description.',
        synopsis: 'zilliz backup create',
        options: [
          {kind: 'option', flag: '--cluster-id', aliases: [], type: 'string', required: true, requiredUnless: null, description: '    Old cluster id.'},
        ],
        examples: 'zilliz backup create --cluster-id in01-x',
        'x-i18n': {
          'zh-CN': {summary: '创建备份。', description: '旧描述。', options: {'--cluster-id': '    旧集群 ID。'}},
          'ja-JP': {summary: 'バックアップを作成します。', description: '古い説明。', options: {'--cluster-id': '    古いクラスター ID。'}},
        },
      },
    ],
  }
}

const MANIFEST = {batchId: 'cli-batch-1', allowedCommands: ['zilliz backup create']}

function patch(items, overrides = {}) {
  return {schemaVersion: '1.0', batchId: 'cli-batch-1', items, ...overrides}
}

test('a node-level prose patch updates only the touched prose fields', () => {
  const original = fragment()
  const before = structuralProjection(original.commands[0])
  const prosePatch = patch([
    {
      command: 'zilliz backup create',
      summary: 'Creates a cluster backup.',
      description: 'New description.',
      options: {'--cluster-id': '    Indicates the cluster ID.'},
      'x-i18n': {
        'zh-CN': {summary: '创建集群备份。', description: '新描述。', options: {'--cluster-id': '    指示集群 ID。'}},
        'ja-JP': {description: '新しい説明。'},
      },
    },
  ])
  validateProsePatch(prosePatch, MANIFEST)
  const {fragment: updated, applied} = applyProsePatch(original, prosePatch)

  const command = updated.commands[0]
  assert.equal(command.summary, 'Creates a cluster backup.')
  assert.equal(command.description, 'New description.')
  assert.equal(command.options[0].description, '    Indicates the cluster ID.')
  assert.equal(command['x-i18n']['zh-CN'].summary, '创建集群备份。')
  assert.equal(command['x-i18n']['zh-CN'].options['--cluster-id'], '    指示集群 ID。')
  assert.equal(command['x-i18n']['ja-JP'].description, '新しい説明。')
  assert.deepEqual(structuralProjection(command), before)
  assert.equal(original.commands[0].summary, 'Creates a backup.', 'input fragment must not be mutated')
  assert.ok(applied.some(entry => entry.path === 'options.--cluster-id'))
  assert.ok(applied.some(entry => entry.path === 'zh-CN.options.--cluster-id'))
})

test('the patch contract rejects structural keys outright', () => {
  assert.throws(
    () => validateProsePatch(patch([{command: 'zilliz backup create', h1: 'hacked'}]), MANIFEST),
    /CLI_PATCH_ITEM_KEY/,
  )
  assert.throws(
    () => validateProsePatch(patch([{command: 'zilliz backup create', options: [{flag: '--new'}]}]), MANIFEST),
    /CLI_PATCH_SHAPE/,
  )
})

test('the patch contract enforces manifest commands, batch identity, and non-empty edits', () => {
  assert.throws(
    () => validateProsePatch(patch([{command: 'zilliz backup delete', summary: 'x'}]), MANIFEST),
    /CLI_PATCH_COMMAND_NOT_ALLOWED/,
  )
  assert.throws(
    () => validateProsePatch({...patch([{command: 'zilliz backup create', summary: 'x'}]), batchId: 'other'}, MANIFEST),
    /CLI_PATCH_BATCH_MISMATCH/,
  )
  assert.throws(
    () => validateProsePatch(patch([{command: 'zilliz backup create'}]), MANIFEST),
    /CLI_PATCH_ITEM_EMPTY/,
  )
  assert.throws(
    () => validateProsePatch(patch([{command: 'zilliz backup create', summary: '  '}]), MANIFEST),
    /CLI_PATCH_VALUE_INVALID/,
  )
  assert.throws(
    () => validateProsePatch(patch([{command: 'zilliz backup create', 'x-i18n': {'fr-FR': {summary: 'x'}}}]), MANIFEST),
    /CLI_PATCH_LOCALE/,
  )
})

test('the patch contract rejects unknown options, unknown commands, and unknown locales at apply time', () => {
  const original = fragment()
  assert.throws(
    () => applyProsePatch(original, patch([{command: 'zilliz backup delete', summary: 'x'}])),
    /CLI_PATCH_UNKNOWN_COMMAND/,
  )
  assert.throws(
    () => applyProsePatch(original, patch([{command: 'zilliz backup create', options: {'--nope': 'x'}}])),
    /CLI_PATCH_UNKNOWN_OPTION/,
  )
  assert.throws(
    () => applyProsePatch(original, patch([{command: 'zilliz backup create', 'x-i18n': {'zh-CN': {options: {'--nope': 'x'}}}}])),
    /CLI_PATCH_UNKNOWN_OPTION/,
  )
})

test('fields the fragment does not carry are not writable', () => {
  const original = fragment()
  assert.throws(
    () => applyProsePatch(original, patch([{command: 'zilliz backup create', shellCompletion: 'new section'}])),
    /CLI_PATCH_FIELD_NOT_WRITABLE/,
  )
})

test('notes are validated but optional', () => {
  validateProsePatch(patch([{command: 'zilliz backup create', summary: 'x'}], {notes: [
    {command: 'zilliz backup create', field: 'description', reason: 'no evidence in upstream help'},
  ]}), MANIFEST)
  assert.throws(
    () => validateProsePatch(patch([{command: 'zilliz backup create', summary: 'x'}], {notes: [{command: 'x'}]}), MANIFEST),
    /AGENT_SANDBOX_KEYS/,
  )
})