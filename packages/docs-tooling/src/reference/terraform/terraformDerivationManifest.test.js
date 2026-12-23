'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  buildTerraformDerivationManifest,
  fragmentHashes,
  parseTerraformDerivationManifest,
  validateTerraformDerivationManifest,
  writeTerraformDerivationManifest,
} = require('./terraformDerivationManifest')

const META_DIR = path.join(__dirname, 'meta')
const TOOLING_SHA = 'a'.repeat(40)
const GENERATED_AT = '2026-12-10T00:00:00.000Z'

function copyMeta() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'terraform-manifest-'))
  fs.cpSync(META_DIR, root, {recursive: true})
  return root
}

test('hashes the complete derivation input set and nothing else', () => {
  const hashes = fragmentHashes(META_DIR)
  const files = Object.keys(hashes).sort()
  assert.ok(files.includes('provider.json'))
  assert.ok(files.includes('resources/zillizcloud_cluster.json'))
  assert.ok(files.includes('data-sources/zillizcloud_clusters.json'))
  assert.ok(files.includes('examples/resources/zillizcloud_cluster.tf'))
  assert.ok(files.includes('examples/provider/provider.tf'))
  assert.ok(!files.includes('fragment-inventory.json'))
  assert.ok(!files.includes('categories.json'))
  assert.ok(!files.includes('summary-overrides.json'))
  assert.ok(!files.some(file => file.startsWith('upstream/')))
  // The zh overlay is a derivation input since P3: zh generation reads it, so
  // a translation edit must register as derivation drift. The reviewed ja
  // seed (`i18n/ja-JP.json`, PR for the ja backfill) joins the same rule per
  // PR-11's `i18n/<locale>.json` input rule. Nothing else under i18n/ may
  // join the hash set.
  assert.ok(files.includes('i18n/zh-CN.json'))
  assert.ok(files.includes('i18n/ja-JP.json'))
  assert.ok(files.every(file => file === 'i18n/zh-CN.json' || file === 'i18n/ja-JP.json' || !file.startsWith('i18n/')))
  for (const value of Object.values(hashes)) assert.match(value, /^[a-f0-9]{64}$/)
})

test('writes a canonical manifest that validates against the same fragments', () => {
  const root = copyMeta()
  const manifestPath = path.join(root, 'manifest.json')
  const manifest = writeTerraformDerivationManifest({fragmentRoot: root, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, outputPath: manifestPath})
  const text = fs.readFileSync(manifestPath, 'utf8')
  assert.ok(text.endsWith('\n'))
  assert.deepEqual(Object.keys(JSON.parse(text)), ['fragmentHashes', 'generatedAt', 'locale', 'schemaVersion', 'toolingSha'])
  assert.deepEqual(validateTerraformDerivationManifest({fragmentRoot: root, manifestPath, locale: 'en'}), manifest)
})

test('detects a fragment edit as derivation drift', () => {
  const root = copyMeta()
  const manifestPath = path.join(root, 'manifest.json')
  writeTerraformDerivationManifest({fragmentRoot: root, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, outputPath: manifestPath})
  const fragmentPath = path.join(root, 'resources/zillizcloud_cluster.json')
  fs.appendFileSync(fragmentPath, '\n')
  assert.throws(
    () => validateTerraformDerivationManifest({fragmentRoot: root, manifestPath, locale: 'en'}),
    /TERRAFORM_DERIVATION_FRAGMENT_DRIFT: en/,
  )
})

test('detects an example edit as derivation drift', () => {
  const root = copyMeta()
  const manifestPath = path.join(root, 'manifest.json')
  writeTerraformDerivationManifest({fragmentRoot: root, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, outputPath: manifestPath})
  fs.appendFileSync(path.join(root, 'examples/resources/zillizcloud_cluster.tf'), '\n# edit\n')
  assert.throws(
    () => validateTerraformDerivationManifest({fragmentRoot: root, manifestPath, locale: 'en'}),
    /TERRAFORM_DERIVATION_FRAGMENT_DRIFT: en/,
  )
})

test('rejects an invalid tooling sha or timestamp', () => {
  assert.throws(() => buildTerraformDerivationManifest({fragmentRoot: META_DIR, locale: 'en', toolingSha: 'nope', generatedAt: GENERATED_AT}), /TERRAFORM_DERIVATION_TOOLING_SHA_INVALID/)
  assert.throws(() => buildTerraformDerivationManifest({fragmentRoot: META_DIR, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: '2026-12-10'}), /TERRAFORM_DERIVATION_GENERATED_AT_INVALID/)
  // PR-11 (H14) added ja-JP as a valid manifest locale; anything outside the
  // en/zh-CN/ja-JP family still fails closed.
  assert.throws(() => buildTerraformDerivationManifest({fragmentRoot: META_DIR, locale: 'fr-FR', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT}), /TERRAFORM_DERIVATION_LOCALE_INVALID/)
  const ja = buildTerraformDerivationManifest({fragmentRoot: META_DIR, locale: 'ja-JP', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT})
  assert.equal(ja.locale, 'ja-JP')
})

test('rejects a manifest with unexpected keys or a locale mismatch', () => {
  const manifest = buildTerraformDerivationManifest({fragmentRoot: META_DIR, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT})
  assert.throws(() => parseTerraformDerivationManifest({...manifest, extra: true}, 'en'), /TERRAFORM_DERIVATION_MANIFEST_KEYS_INVALID/)
  assert.throws(() => parseTerraformDerivationManifest(manifest, 'zh-CN'), /TERRAFORM_DERIVATION_LOCALE_MISMATCH/)
  assert.throws(() => parseTerraformDerivationManifest({...manifest, fragmentHashes: {}}, 'en'), /TERRAFORM_DERIVATION_FRAGMENT_HASHES_EMPTY/)
  assert.throws(
    () => parseTerraformDerivationManifest({...manifest, fragmentHashes: {'../escape.json': 'a'.repeat(64)}}, 'en'),
    /TERRAFORM_DERIVATION_FRAGMENT_RECORD_INVALID/,
  )
})