'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  buildCliDerivationManifest,
  fragmentHashes,
  parseCliDerivationManifest,
  validateCliDerivationManifest,
  writeCliDerivationManifest,
} = require('./cliDerivationManifest')

const TOOLING_SHA = '2'.repeat(40)
const GENERATED_AT = '2026-12-04T00:00:00.000Z'

function fragmentRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-manifest-'))
  fs.writeFileSync(path.join(root, 'CloudManagement-Backup.json'), '{"schemaVersion":"1.0"}\n')
  fs.writeFileSync(path.join(root, 'Configuration-Auth.json'), '{"schemaVersion":"1.0"}\n')
  return root
}

test('manifest binds every fragment by SHA-256 in canonical form', () => {
  const root = fragmentRoot()
  const manifest = buildCliDerivationManifest({
    fragmentRoot: root,
    locale: 'zh-CN',
    toolingSha: TOOLING_SHA,
    generatedAt: GENERATED_AT,
  })
  assert.deepEqual(Object.keys(manifest).sort(), ['fragmentHashes', 'generatedAt', 'locale', 'schemaVersion', 'toolingSha'])
  assert.deepEqual(Object.keys(manifest.fragmentHashes), ['CloudManagement-Backup.json', 'Configuration-Auth.json'])
  assert.deepEqual(manifest.fragmentHashes, fragmentHashes(root))
})

test('write/validate round-trips and detects fragment drift', () => {
  const root = fragmentRoot()
  const manifestPath = path.join(root, '..', `${path.basename(root)}-manifest.json`)
  writeCliDerivationManifest({fragmentRoot: root, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT, outputPath: manifestPath})
  const validated = validateCliDerivationManifest({fragmentRoot: root, manifestPath, locale: 'en'})
  assert.equal(validated.locale, 'en')

  fs.writeFileSync(path.join(root, 'CloudManagement-Backup.json'), '{"schemaVersion":"1.0","changed":true}\n')
  assert.throws(
    () => validateCliDerivationManifest({fragmentRoot: root, manifestPath, locale: 'en'}),
    /CLI_DERIVATION_FRAGMENT_DRIFT/,
  )
})

test('parse rejects wrong locales, tooling SHAs, timestamps, and key sets', () => {
  const root = fragmentRoot()
  const valid = buildCliDerivationManifest({fragmentRoot: root, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT})
  assert.throws(() => parseCliDerivationManifest({...valid, locale: 'fr'}, 'fr'), /CLI_DERIVATION_LOCALE_INVALID/)
  assert.deepEqual(parseCliDerivationManifest(valid, 'en'), valid)
  assert.throws(() => parseCliDerivationManifest({...valid, extra: true}, 'en'), /CLI_DERIVATION_MANIFEST_KEYS_INVALID/)
  assert.throws(() => parseCliDerivationManifest({...valid, toolingSha: 'abc'}, 'en'), /CLI_DERIVATION_TOOLING_SHA_INVALID/)
  assert.throws(() => parseCliDerivationManifest({...valid, generatedAt: '2026-12-04'}, 'en'), /CLI_DERIVATION_GENERATED_AT_INVALID/)
  const {fragmentHashes: _drop, ...missing} = valid
  assert.throws(() => parseCliDerivationManifest(missing, 'en'), /CLI_DERIVATION_MANIFEST_KEYS_INVALID/)
  assert.throws(() => parseCliDerivationManifest({...valid, locale: 'zh-CN'}, 'en'), /CLI_DERIVATION_LOCALE_MISMATCH/)
})

test('build rejects malformed inputs', () => {
  const root = fragmentRoot()
  assert.throws(() => buildCliDerivationManifest({fragmentRoot: root, locale: 'en', toolingSha: 'nope', generatedAt: GENERATED_AT}), /CLI_DERIVATION_TOOLING_SHA_INVALID/)
  assert.throws(() => buildCliDerivationManifest({fragmentRoot: root, locale: 'ja-JP', toolingSha: TOOLING_SHA, generatedAt: 'not-a-date'}), /CLI_DERIVATION_GENERATED_AT_INVALID/)
  fs.mkdirSync(path.join(root, 'nested'), {recursive: true})
  assert.throws(() => buildCliDerivationManifest({fragmentRoot: root, locale: 'en', toolingSha: TOOLING_SHA, generatedAt: GENERATED_AT}), /CLI_DERIVATION_FRAGMENT_SET_INVALID/)
})