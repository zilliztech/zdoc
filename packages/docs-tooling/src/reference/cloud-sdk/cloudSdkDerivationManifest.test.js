'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  buildCloudSdkDerivationManifest,
  fragmentHashes,
  parseCloudSdkDerivationManifest,
  validateCloudSdkDerivationManifest,
  writeCloudSdkDerivationManifest,
} = require('./cloudSdkDerivationManifest')

const META_DIR = path.join(__dirname, 'meta')
const TOOLING_SHA = 'a'.repeat(40)
const GENERATED_AT = '2026-12-16T00:00:00.000Z'

test('fragment hashes cover landing, services, shared markdown fragments and i18n overlays only', () => {
  const hashes = fragmentHashes(META_DIR)
  const files = Object.keys(hashes)
  const {pages} = require('./cloudSdkFragments').loadPages(META_DIR)
  const hub = pages.find(page => page.kind === 'service')
  const method = pages.find(page => page.kind === 'method')
  assert.ok(files.includes('landing.json'))
  assert.ok(files.includes(`services/${hub.mount.replace(/\./gu, '/')}.json`), 'hub fragments are hashed')
  assert.ok(
    files.includes(`services/${method.mount.replace(/\./gu, '/')}/${method.name}.json`),
    'method-page fragments are hashed at their nested path',
  )
  assert.ok(files.includes('fragments/transport-parameters.md'), 'shared markdown fragments are derivation inputs')
  for (const file of files) {
    assert.ok(
      file === 'landing.json' ||
      /^services\//.test(file) ||
      /^fragments\//.test(file) ||
      /^i18n\//.test(file),
      `unexpected derivation input: ${file}`,
    )
  }
  // The pinned skeleton and lock are parity inputs, not page inputs.
  assert.ok(!files.includes('upstream/cloud-sdk-upstream-skeleton.json'))
  assert.ok(!files.includes('categories.json'))
})

test('build rejects invalid locale, tooling sha and timestamp', () => {
  assert.throws(() => buildCloudSdkDerivationManifest({fragmentRoot: META_DIR, locale: 'fr-FR', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT}), /CLOUD_SDK_DERIVATION_LOCALE_INVALID/)
  assert.doesNotThrow(() => buildCloudSdkDerivationManifest({fragmentRoot: META_DIR, locale: 'ja-JP', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT}))
  assert.throws(() => buildCloudSdkDerivationManifest({fragmentRoot: META_DIR, locale: 'en', toolingSha: 'short', generatedAt: GENERATED_AT}), /CLOUD_SDK_DERIVATION_TOOLING_SHA_INVALID/)
  assert.throws(() => buildCloudSdkDerivationManifest({fragmentRoot: META_DIR, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: '2026-12-16'}), /CLOUD_SDK_DERIVATION_GENERATED_AT_INVALID/)
})

test('parse round-trips the written manifest', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-manifest-'))
  const target = path.join(root, 'cloud-sdk-derivation.json')
  writeCloudSdkDerivationManifest({fragmentRoot: META_DIR, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, outputPath: target})
  const parsed = parseCloudSdkDerivationManifest(JSON.parse(fs.readFileSync(target, 'utf8')), 'en')
  assert.equal(parsed.toolingSha, TOOLING_SHA)
  assert.equal(parsed.locale, 'en')
  assert.deepEqual(Object.keys(parsed).sort(), ['fragmentHashes', 'generatedAt', 'locale', 'schemaVersion', 'toolingSha'])
})

test('parse rejects unknown keys, bad locale and empty hashes', () => {
  assert.throws(() => parseCloudSdkDerivationManifest({schemaVersion: 1, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, fragmentHashes: {}, extra: 1}, 'en'), /CLOUD_SDK_DERIVATION_MANIFEST_KEYS_INVALID/)
  assert.throws(() => parseCloudSdkDerivationManifest({schemaVersion: 2, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, fragmentHashes: {a: 'b'.repeat(64)}}, 'en'), /CLOUD_SDK_DERIVATION_SCHEMA_UNSUPPORTED/)
  assert.throws(() => parseCloudSdkDerivationManifest({schemaVersion: 1, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, fragmentHashes: {}}, 'en'), /CLOUD_SDK_DERIVATION_FRAGMENT_HASHES_EMPTY/)
})

test('validate fails closed on fragment drift', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-manifest-'))
  const target = path.join(root, 'cloud-sdk-derivation.json')
  writeCloudSdkDerivationManifest({fragmentRoot: META_DIR, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, outputPath: target})
  assert.equal(validateCloudSdkDerivationManifest({fragmentRoot: META_DIR, manifestPath: target, locale: 'en'}).locale, 'en')
  const drifted = path.join(root, 'meta-copy')
  fs.cpSync(META_DIR, drifted, {recursive: true})
  const {pages} = require('./cloudSdkFragments').loadPages(META_DIR)
  const hub = pages.find(page => page.kind === 'service')
  const fragmentPath = path.join(drifted, `services/${hub.mount.replace(/\./gu, '/')}.json`)
  const fragment = JSON.parse(fs.readFileSync(fragmentPath, 'utf8'))
  fragment.drift = true
  fs.writeFileSync(fragmentPath, `${JSON.stringify(fragment, null, 2)}\n`)
  assert.throws(
    () => validateCloudSdkDerivationManifest({fragmentRoot: drifted, manifestPath: target, locale: 'en'}),
    /CLOUD_SDK_DERIVATION_FRAGMENT_DRIFT/,
  )
})

test('curated English overlay is a derivation input when present and drift fails closed', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-manifest-en-'))
  const meta = path.join(root, 'meta-copy')
  try {
    fs.cpSync(META_DIR, meta, {recursive: true})
    // The committed meta tree now carries the reviewed en.json (first English
    // curation landing); this absence precondition is rebuilt on the copy so
    // the "hashed when present" behavior stays observable.
    fs.rmSync(path.join(meta, 'i18n', 'en.json'), {force: true})
    assert.equal(Object.hasOwn(fragmentHashes(meta), 'i18n/en.json'), false)
    const overlayPath = path.join(meta, 'i18n', 'en.json')
    const overlay = JSON.stringify({schemaVersion: '1.0', locale: 'en', summaries: {}, docstrings: {}, paramDescriptions: {}}, null, 2)
    fs.writeFileSync(overlayPath, `${overlay}\n`)
    const hashes = fragmentHashes(meta)
    assert.ok(hashes['i18n/en.json'], 'en.json is hashed when present')
    assert.equal(hashes['i18n/en.json'].length, 64)
    const target = path.join(root, 'cloud-sdk-derivation.json')
    writeCloudSdkDerivationManifest({fragmentRoot: meta, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, outputPath: target})
    assert.equal(validateCloudSdkDerivationManifest({fragmentRoot: meta, manifestPath: target, locale: 'en'}).locale, 'en')
    fs.writeFileSync(overlayPath, `${JSON.stringify({...JSON.parse(overlay), docstrings: {}}, null, 2)}\nDrifted overlay bytes.\n`)
    assert.throws(
      () => validateCloudSdkDerivationManifest({fragmentRoot: meta, manifestPath: target, locale: 'en'}),
      /CLOUD_SDK_DERIVATION_FRAGMENT_DRIFT/,
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('validate fails closed on shared markdown fragment drift', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-manifest-fragment-'))
  const target = path.join(root, 'cloud-sdk-derivation.json')
  writeCloudSdkDerivationManifest({fragmentRoot: META_DIR, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, outputPath: target})
  const drifted = path.join(root, 'meta-copy')
  fs.cpSync(META_DIR, drifted, {recursive: true})
  const fragmentPath = path.join(drifted, 'fragments', 'transport-parameters.md')
  fs.writeFileSync(fragmentPath, `${fs.readFileSync(fragmentPath, 'utf8')}\nDrifted sentence.\n`)
  assert.throws(
    () => validateCloudSdkDerivationManifest({fragmentRoot: drifted, manifestPath: target, locale: 'en'}),
    /CLOUD_SDK_DERIVATION_FRAGMENT_DRIFT/,
  )
})

test('ja-JP overlays and per-locale provenance sidecars are derivation inputs and drift fails closed', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-manifest-p3b-'))
  const meta = path.join(root, 'meta-copy')
  try {
    fs.cpSync(META_DIR, meta, {recursive: true})
    const jaPath = path.join(meta, 'i18n', 'ja-JP.json')
    const provenancePath = path.join(meta, 'i18n', 'ja-JP.provenance.json')
    const enProvenancePath = path.join(meta, 'i18n', 'en.provenance.json')
    fs.writeFileSync(jaPath, `${JSON.stringify({locale: 'ja-JP', summaries: {'/cloud-sdk': '日本語概要'}}, null, 2)}\n`)
    fs.writeFileSync(provenancePath, `${JSON.stringify({
      schemaVersion: '1.0',
      locale: 'ja-JP',
      entries: {
        'summary:/cloud-sdk': {
          sourceHash: 'a'.repeat(64),
          provenance: 'translated',
          sourceKind: 'reviewed_english',
          section: 'summaries',
          key: '/cloud-sdk',
        },
      },
    }, null, 2)}\n`)
    fs.writeFileSync(enProvenancePath, `${JSON.stringify({schemaVersion: '1.0', locale: 'en', entries: {}}, null, 2)}\n`)
    const hashes = fragmentHashes(meta)
    assert.ok(hashes['i18n/ja-JP.json'], 'ja-JP overlay is a derivation input')
    assert.ok(hashes['i18n/ja-JP.provenance.json'], 'ja-JP provenance sidecar is a derivation input')
    assert.ok(hashes['i18n/en.provenance.json'], 'English provenance sidecar is a derivation input')
    const target = path.join(root, 'cloud-sdk-derivation-ja.json')
    writeCloudSdkDerivationManifest({fragmentRoot: meta, locale: 'ja-JP', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, outputPath: target})
    assert.equal(validateCloudSdkDerivationManifest({fragmentRoot: meta, manifestPath: target, locale: 'ja-JP'}).locale, 'ja-JP')
    fs.writeFileSync(provenancePath, `${JSON.stringify(JSON.parse(fs.readFileSync(provenancePath, 'utf8')), null, 2)}\nDrifted provenance.\n`)
    assert.throws(
      () => validateCloudSdkDerivationManifest({fragmentRoot: meta, manifestPath: target, locale: 'ja-JP'}),
      /CLOUD_SDK_DERIVATION_FRAGMENT_DRIFT/,
    )
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})
