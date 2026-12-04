'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  NO_OPTIONS_TEXT,
  SECTION_LABELS,
  generateReference,
  renderPage,
  renderSidebar,
} = require('./cliGen')

const TOOLING_SHA = '1'.repeat(40)
const GENERATED_AT = '2026-12-04T00:00:00.000Z'

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function baseCommand(overrides = {}) {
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
    summary: 'This operation creates a backup for a cluster.',
    description: 'Creates a backup.\n\n<Admonition type="info" title="Notes">\n\nDedicated clusters only.\n\n</Admonition>',
    synopsis: 'zilliz backup create\n--cluster-id <value>',
    options: [
      {kind: 'option', flag: '--cluster-id', aliases: [], type: 'string', required: true, requiredUnless: null, description: '    Indicates the cluster ID.'},
      {kind: 'option', flag: '--output', aliases: ['-o'], type: 'string', required: false, requiredUnless: null, description: '    Indicates the output format.'},
      {kind: 'argument', flag: 'ARG', aliases: [], type: 'string', required: false, requiredUnless: null, description: '    A positional argument.'},
    ],
    examples: 'zilliz backup create --cluster-id in01-xxxxxxxxxxxx',
    'x-i18n': {
      'zh-CN': {
        summary: '此操作会为集群创建备份。',
        description: '创建备份。\n\n<Admonition type="info" title="Notes">\n\n仅适用于 **Dedicated** 集群。\n\n</Admonition>',
        options: {'--cluster-id': '    指示集群 ID。', '--output': '    指示输出格式。', ARG: '    位置参数。'},
      },
      'ja-JP': {
        summary: 'この操作はクラスターのバックアップを作成します。',
        description: 'バックアップを作成します。',
        options: {'--cluster-id': '    クラスター ID を指定します。', '--output': '    出力形式を指定します。', ARG: '    位置引数。'},
      },
    },
    ...overrides,
  }
}

test('English page renders the published section order and frontmatter', () => {
  const page = renderPage(baseCommand(), 'en')
  assert.match(page, /^---\ntitle: "create \| Cloud"\nslug: \/cli\/cli\/Backup-create\nsidebar_label: "create"\n/)
  assert.match(page, /\nbeta: false\nadded_since: v0\.1\.x\nlast_modified: false\ndeprecate_since: false\n/)
  assert.match(page, /description: "This operation creates a backup for a cluster\. \| Cloud"/)
  assert.match(page, /sidebar_position: 1\ndisplayed_sidebar: cliSidebar\n---\n/)
  assert.ok(page.includes("import Admonition from '@theme/Admonition';"))
  const order = ['# create', '## Description\\{#description}', '## Synopsis\\{#synopsis}', '## Options\\{#options}', '## Example\\{#example}']
  let cursor = -1
  for (const marker of order) {
    const found = page.indexOf(marker)
    assert.ok(found > cursor, `${marker} must appear after the previous section`)
    cursor = found
  }
})

test('required options render the localized marker and arguments render without aliases', () => {
  const en = renderPage(baseCommand(), 'en')
  assert.ok(en.includes('- **--cluster-id** (*string*) -\n\n    **[REQUIRED]**\n\n    Indicates the cluster ID.'))
  assert.ok(en.includes('- **--output, -o** (*string*) -\n\n    Indicates the output format.'))
  assert.ok(en.includes('- **ARG** (*string*) -\n\n    A positional argument.'))

  const zh = renderPage(baseCommand(), 'zh-CN')
  assert.ok(zh.includes('**[必需]**'))
  assert.ok(zh.includes('## 说明\\{#description}'))
  assert.ok(zh.includes('## 概要\\{#synopsis}'))
  assert.ok(zh.includes('## 选项\\{#options}'))
  assert.ok(zh.includes('## 示例\\{#example}'))

  const ja = renderPage(baseCommand(), 'ja-JP')
  assert.ok(ja.includes('**[必須]**'))
  assert.equal(SECTION_LABELS['ja-JP'].description, 'Description')
})

test('locale overrides localize title, sidebar label, and h1 only when present', () => {
  const command = baseCommand()
  command['x-i18n']['zh-CN'].title = '创建 | Cloud'
  command['x-i18n']['zh-CN'].sidebarLabel = '创建'
  command['x-i18n']['zh-CN'].h1 = '创建'
  const zh = renderPage(command, 'zh-CN')
  assert.ok(zh.includes('title: "创建 | Cloud"'))
  assert.ok(zh.includes('sidebar_label: "创建"'))
  assert.ok(zh.includes('# 创建'))
  const en = renderPage(command, 'en')
  assert.ok(en.includes('title: "create | Cloud"'))
  assert.ok(en.includes('# create'))
})

test('options absent omits the section; empty options renders the no-options sentence', () => {
  const withoutOptions = baseCommand()
  delete withoutOptions.options
  delete withoutOptions['x-i18n']['zh-CN'].options
  delete withoutOptions['x-i18n']['ja-JP'].options
  const en = renderPage(withoutOptions, 'en')
  assert.ok(!en.includes('\\{#options}'))

  const empty = baseCommand({options: []})
  delete empty['x-i18n']['zh-CN'].options
  delete empty['x-i18n']['ja-JP'].options
  for (const locale of ['en', 'zh-CN', 'ja-JP']) {
    const page = renderPage(empty, locale)
    assert.ok(page.includes(NO_OPTIONS_TEXT[locale]), `${locale} no-options sentence`)
  }
})

test('rendering is deterministic', () => {
  const command = baseCommand()
  assert.equal(renderPage(command, 'zh-CN'), renderPage(command, 'zh-CN'))
})

test('sidebar groups every group of a category under one top-level node', () => {
  const categories = {
    schemaVersion: '1.0',
    landing: {documentId: 'cli/cli/Overview', labels: {en: 'Overview', 'zh-CN': '概述'}},
    categories: [
      {label: 'Cloud Management', dir: 'CloudManagement', groups: [
        {label: 'Backup', dir: 'CloudManagement-Backup'},
        {label: 'Cluster', dir: 'CloudManagement-Cluster'},
        {label: 'Completion', dir: 'CloudManagement-Completion'},
      ]},
    ],
  }
  const groups = [
    {file: 'CloudManagement-Backup.json', category: 'CloudManagement', group: 'Backup', commands: [
      baseCommand(),
      baseCommand({command: 'zilliz backup delete', baseName: 'Backup-delete', slug: '/cli/cli/Backup-delete', sidebarLabel: 'delete', order: 2}),
    ]},
    {file: 'CloudManagement-Cluster.json', category: 'CloudManagement', group: 'Cluster', commands: [
      baseCommand({command: 'zilliz cluster create', dir: 'CloudManagement/CloudManagement-Cluster', baseName: 'Cluster-create', slug: '/cli/cli/Cluster-create', sidebarLabel: 'create'}),
    ]},
  ]
  const source = renderSidebar(categories, groups, 'en')
  const items = JSON.parse(source.replace(/^module\.exports = /, '').replace(/\n$/, ''))
  assert.equal(items.length, 2)
  assert.equal(items[1].label, 'Cloud Management')
  assert.equal(items[1].key, 'category:cli/cli/cloudmanagement')
  assert.deepEqual(items[1].items.map(group => group.label), ['Backup', 'Cluster', 'Completion'])
  assert.equal(items[1].items[0].items[0].id, 'cli/cli/CloudManagement/CloudManagement-Backup/Backup-create')
  assert.equal(items[1].items[0].items[0].key, 'doc:cli/cli/CloudManagement/CloudManagement-Backup/backup-create')
  assert.equal(items[1].items[0].items[1].label, 'delete')
  assert.deepEqual(items[1].items[2].items, [])
})

test('generateReference writes three locales, two sidebars, and three manifests', () => {
  const root = tempDir('cli-gen-')
  const fragmentRoot = path.join(root, 'fragments')
  const outputRoot = path.join(root, 'out')
  fs.mkdirSync(fragmentRoot, {recursive: true})
  fs.writeFileSync(path.join(fragmentRoot, 'CloudManagement-Backup.json'), `${JSON.stringify({
    schemaVersion: '1.0', category: 'CloudManagement', group: 'Backup', commands: [baseCommand()],
  }, null, 2)}\n`)
  fs.writeFileSync(path.join(root, 'categories.json'), `${JSON.stringify({
    schemaVersion: '1.0',
    landing: {documentId: 'cli/cli/Overview', labels: {en: 'Overview', 'zh-CN': '概述'}},
    categories: [{label: 'Cloud Management', dir: 'CloudManagement', groups: [{label: 'Backup', dir: 'CloudManagement-Backup'}]}],
  }, null, 2)}\n`)

  const result = generateReference({
    outputRoot,
    fragmentRoot,
    categoriesPath: path.join(root, 'categories.json'),
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
  })
  assert.equal(result.files.length, 3)
  for (const locale of ['en', 'zh-CN', 'ja-JP']) {
    const page = path.join(outputRoot, {
      en: 'content/en/reference/cli/cli',
      'zh-CN': 'content/zh-CN/reference/cli/cli',
      'ja-JP': 'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli',
    }[locale], 'CloudManagement/CloudManagement-Backup/Backup-create.md')
    assert.ok(fs.existsSync(page), `${locale} page written`)
    const manifest = JSON.parse(fs.readFileSync(path.join(outputRoot, 'generated', locale, 'manifests', 'cli-derivation.json'), 'utf8'))
    assert.equal(manifest.locale, locale)
    assert.equal(manifest.toolingSha, TOOLING_SHA)
    assert.deepEqual(Object.keys(manifest.fragmentHashes), ['CloudManagement-Backup.json'])
  }
  assert.ok(fs.existsSync(path.join(outputRoot, 'generated/en/sidebars/cli.sidebar.js')))
  assert.ok(fs.existsSync(path.join(outputRoot, 'generated/zh-CN/sidebars/cli.sidebar.js')))
  assert.ok(!fs.existsSync(path.join(outputRoot, 'generated/ja-JP/sidebars/cli.sidebar.js')))
})

test('generateReference fails closed on a fragment group missing from categories', () => {
  const root = tempDir('cli-gen-orphan-')
  const fragmentRoot = path.join(root, 'fragments')
  fs.mkdirSync(fragmentRoot, {recursive: true})
  fs.writeFileSync(path.join(fragmentRoot, 'CloudManagement-Backup.json'), `${JSON.stringify({
    schemaVersion: '1.0', category: 'CloudManagement', group: 'Backup', commands: [baseCommand()],
  }, null, 2)}\n`)
  fs.writeFileSync(path.join(root, 'categories.json'), `${JSON.stringify({
    schemaVersion: '1.0',
    landing: {documentId: 'cli/cli/Overview', labels: {en: 'Overview', 'zh-CN': '概述'}},
    categories: [],
  }, null, 2)}\n`)
  assert.throws(() => generateReference({
    outputRoot: path.join(root, 'out'),
    fragmentRoot,
    categoriesPath: path.join(root, 'categories.json'),
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
  }), /CLI_GEN_CATEGORIES_INVALID|CLI_GEN_FRAGMENT_GROUP_ORPHANED/)
})
test('the meta description uses only the summary first paragraph', () => {
  const command = baseCommand()
  command.summary = 'First paragraph.\n\nSecond paragraph with more detail.'
  const page = renderPage(command, 'en')
  assert.ok(page.includes('description: "First paragraph. | Cloud"'), page.split('\n').slice(1, 12).join('\n'))
})

test('loadCategories fails closed on a categories file missing groups', () => {
  const root = tempDir('cli-gen-categories-')
  const fragmentRoot = path.join(root, 'fragments')
  fs.mkdirSync(fragmentRoot, {recursive: true})
  fs.writeFileSync(path.join(fragmentRoot, 'CloudManagement-Backup.json'), `${JSON.stringify({
    schemaVersion: '1.0', category: 'CloudManagement', group: 'Backup', commands: [baseCommand()],
  }, null, 2)}\n`)
  fs.writeFileSync(path.join(root, 'categories.json'), `${JSON.stringify({
    schemaVersion: '1.0',
    landing: {documentId: 'cli/cli/Overview', labels: {en: 'Overview', 'zh-CN': '概述'}},
    categories: [{label: 'Cloud Management', dir: 'CloudManagement'}],
  }, null, 2)}\n`)
  assert.throws(() => generateReference({
    outputRoot: path.join(root, 'out'),
    fragmentRoot,
    categoriesPath: path.join(root, 'categories.json'),
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
  }), /CLI_GEN_CATEGORIES_INVALID/)
})
