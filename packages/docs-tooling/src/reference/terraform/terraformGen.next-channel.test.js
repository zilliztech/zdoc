'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {generateReference, resolveNextChannel, NEXT_CHANNEL_VOCABULARY} = require('./terraformGen')
const {readTerraformLandingGate} = require('./terraformFragments')

const META_DIR = path.join(__dirname, 'meta')
const TOOLING_SHA = '0'.repeat(40)
const GENERATED_AT = '2026-12-10T00:00:00.000Z'

function tempRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'terraform-next-channel-'))
}

function minimalFragment(overrides = {}) {
  return {
    schemaVersion: '1.0',
    kind: 'provider',
    name: 'zillizcloud',
    title: 'zillizcloud Provider',
    slug: '/terraform',
    file: 'index.md',
    order: 0,
    summary: 'Provider summary.',
    lifecycle: {beta: false, addedSince: false},
    attributes: [{
      name: 'api_key',
      type: 'string',
      required: true,
      optional: false,
      computed: false,
      sensitive: true,
      deprecated: false,
      description: 'Zilliz Cloud API Key',
    }],
    ...overrides,
  }
}

function minimalResourceFragment(overrides = {}) {
  return {
    ...minimalFragment(),
    kind: 'resource',
    name: 'zillizcloud_test',
    title: 'zillizcloud_test (Resource)',
    slug: '/terraform/resources/zillizcloud_test',
    file: 'resources/zillizcloud_test.md',
    order: 0,
    summary: 'Test resource summary.',
    ...overrides,
  }
}

/** Writes a minimal valid fragment root: provider (landing) + one resource,
 * plus the categories file the generator requires. Each fragment carries the
 * given gate value so gated/ungated rendering can be asserted in isolation. */
function writeFragmentRoot(root, nextChannel) {
  fs.mkdirSync(path.join(root, 'resources'), {recursive: true})
  const gate = nextChannel === undefined ? {} : {nextChannel}
  fs.writeFileSync(path.join(root, 'provider.json'), `${JSON.stringify(minimalFragment(gate), null, 2)}\n`)
  fs.writeFileSync(path.join(root, 'resources', 'zillizcloud_test.json'), `${JSON.stringify(minimalResourceFragment(gate), null, 2)}\n`)
  fs.writeFileSync(path.join(root, 'categories.json'), `${JSON.stringify({
    schemaVersion: '1.0',
    landing: {documentId: 'terraform/index', labels: {en: 'zillizcloud Provider', 'zh-CN': 'zillizcloud Provider'}},
    categories: [{dir: 'resources', labels: {en: 'Resources', 'zh-CN': '资源'}}],
  }, null, 2)}\n`)
  return root
}

test('vocabulary maps include to the NEXT channel', () => {
  assert.deepEqual(NEXT_CHANNEL_VOCABULARY, {include: 'next'})
  assert.equal(resolveNextChannel({name: 'x', nextChannel: 'include'}), 'next')
  assert.equal(resolveNextChannel({name: 'x'}), null)
})

test('unknown gate values fail closed', () => {
  assert.throws(
    () => resolveNextChannel({name: 'zillizcloud_cluster', nextChannel: 'next'}),
    /TERRAFORM_NEXT_CHANNEL_INVALID: zillizcloud_cluster: nextChannel "next"; vocabulary is include/u,
  )
  assert.throws(
    () => resolveNextChannel({name: 'zillizcloud_cluster', nextChannel: 'exclude'}),
    /TERRAFORM_NEXT_CHANNEL_INVALID/u,
  )
})

test('gated pages carry channel front matter and sidebar custom props', () => {
  const root = writeFragmentRoot(tempRoot(), 'include')
  const result = generateReference({
    outputRoot: root,
    fragmentRoot: root,
    categoriesPath: path.join(root, 'categories.json'),
    locales: ['en'],
    sidebarLocales: ['en'],
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
    writeManifests: false,
  })
  const page = fs.readFileSync(result.files[0], 'utf8')
  const frontMatter = page.split('---')[1]
  assert.match(frontMatter, /^channel: next$/m)
  assert.match(frontMatter, /^sidebar_custom_props:\n  channel: next$/m)
  const sidebar = fs.readFileSync(result.sidebars.en, 'utf8')
  assert.match(sidebar, /"customProps": \{\n\s+"channel": "next"\n\s+\}/)
})

test('ungated pages emit no channel markers at all', () => {
  const root = writeFragmentRoot(tempRoot(), undefined)
  const result = generateReference({
    outputRoot: root,
    fragmentRoot: root,
    categoriesPath: path.join(root, 'categories.json'),
    locales: ['en'],
    sidebarLocales: ['en'],
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
    writeManifests: false,
  })
  const page = fs.readFileSync(result.files[0], 'utf8')
  const frontMatter = page.split('---')[1]
  assert.doesNotMatch(frontMatter, /^channel:/m)
  assert.doesNotMatch(frontMatter, /sidebar_custom_props/m)
  const sidebar = fs.readFileSync(result.sidebars.en, 'utf8')
  assert.doesNotMatch(sidebar, /customProps/)
})

test('every committed fragment is gated: every page and the whole sidebar stage as NEXT', () => {
  const root = tempRoot()
  const result = generateReference({
    outputRoot: root,
    locales: ['en'],
    sidebarLocales: ['en'],
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
    writeManifests: false,
  })
  const pageCount = result.files.length
  assert.ok(pageCount > 0)
  for (const file of result.files) {
    const page = fs.readFileSync(file, 'utf8')
    const frontMatter = page.split('---')[1]
    assert.match(frontMatter, /^channel: next$/m, file)
    assert.match(frontMatter, /^sidebar_custom_props:\n  channel: next$/m, file)
  }
  const sandbox = {exports: {}}
  new Function('module', fs.readFileSync(result.sidebars.en, 'utf8'))(sandbox)
  const items = [sandbox.exports[0], ...sandbox.exports[1].items, ...sandbox.exports[2].items]
  assert.equal(items.length, pageCount)
  for (const item of items) {
    assert.deepEqual(item.customProps, {channel: 'next'}, item.key)
  }
})

test('the landing gate reads the provider fragment through the shared vocabulary', () => {
  assert.equal(readTerraformLandingGate(META_DIR), 'next')
  const root = writeFragmentRoot(tempRoot(), undefined)
  assert.equal(readTerraformLandingGate(root), null)
  // The fragment schema is the first fail-closed layer: an out-of-vocabulary
  // gate value is rejected at load time, before the resolver ever sees it.
  const invalid = writeFragmentRoot(tempRoot(), 'current')
  assert.throws(() => readTerraformLandingGate(invalid), /TERRAFORM_FRAGMENT_SCHEMA_INVALID[\s\S]*nextChannel/u)
})
