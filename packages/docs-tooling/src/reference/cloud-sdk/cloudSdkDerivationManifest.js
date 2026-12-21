'use strict'

// Derivation manifest for the cloud-sdk reference. It mirrors the Terraform
// manifest (which mirrors the CLI manifest): the complete page-fragment set
// is bound by SHA-256 to the exact generator tooling commit, so a build that
// sees a fragment hash mismatch fails closed (CLOUD_SDK_DERIVATION_FRAGMENT_DRIFT)
// instead of publishing pages that do not match their source. The manifests
// are dev-owned publication state; the sync candidate regenerates them
// deterministically.

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const FULL_SHA = /^[a-f0-9]{40}$/
const SHA256 = /^[a-f0-9]{64}$/
const LOCALES = new Set(['en', 'zh-CN', 'ja-JP'])

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function isCanonicalTimestamp(value) {
  if (typeof value !== 'string') return false
  const date = new Date(value)
  return !Number.isNaN(date.getTime()) && date.toISOString() === value
}

function canonicalJson(value) {
  if (Array.isArray(value)) return value.map(canonicalJson)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalJson(value[key])]))
  }
  return value
}

function walkFiles(root, relative = '') {
  const directory = path.join(root, relative)
  const files = []
  for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
    const entryRelative = relative ? `${relative}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      files.push(...walkFiles(root, entryRelative))
    } else if (entry.isFile()) {
      files.push(entryRelative)
    } else {
      throw new Error(`CLOUD_SDK_DERIVATION_FRAGMENT_SET_INVALID: ${entryRelative}`)
    }
  }
  return files
}

function isDerivationInput(relative) {
  if (relative === 'landing.json') return true
  // Client hub pages (services/acl.json) and method pages
  // (services/acl/create_role.json) — every fragment under services/, any
  // depth.
  if (/^services\/[a-z][a-z0-9_]*(?:\/[a-z][a-z0-9_]*)*\.json$/u.test(relative)) return true
  if (/^fragments\/[a-z0-9][a-z0-9._-]*\.md$/u.test(relative)) return true
  // Locale overlays: the reviewed curated English prose overlay
  // (meta/i18n/en.json), localized overlays (zh-CN/ja-JP) and their
  // provenance sidecars are derivation inputs whenever present, so an overlay
  // edit, source binding change or stale file moves the manifest hash.
  if (relative === 'i18n/en.json') return true
  if (/^i18n\/[a-z]{2}(?:-[A-Z]{2})?\.json$/u.test(relative)) return true
  if (/^i18n\/[a-z]{2}(?:-[A-Z]{2})?\.provenance\.json$/u.test(relative)) return true
  return false
}

function fragmentHashes(fragmentRoot) {
  const root = fs.realpathSync(fragmentRoot)
  const files = walkFiles(root).filter(isDerivationInput).sort()
  if (files.length === 0) throw new Error('CLOUD_SDK_DERIVATION_FRAGMENT_HASHES_EMPTY')
  return Object.fromEntries(files.map(file => [file, sha256(fs.readFileSync(path.join(root, file)))]))
}

function buildCloudSdkDerivationManifest({fragmentRoot, locale, toolingSha, generatedAt}) {
  if (!LOCALES.has(locale)) throw new Error(`CLOUD_SDK_DERIVATION_LOCALE_INVALID: ${locale}`)
  if (!FULL_SHA.test(toolingSha || '')) throw new Error('CLOUD_SDK_DERIVATION_TOOLING_SHA_INVALID')
  if (!isCanonicalTimestamp(generatedAt)) throw new Error('CLOUD_SDK_DERIVATION_GENERATED_AT_INVALID')
  return {
    schemaVersion: 1,
    locale,
    fragmentHashes: fragmentHashes(fragmentRoot),
    toolingSha,
    generatedAt,
  }
}

function parseCloudSdkDerivationManifest(value, expectedLocale) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('CLOUD_SDK_DERIVATION_MANIFEST_INVALID')
  const keys = Object.keys(value).sort()
  const expectedKeys = ['fragmentHashes', 'generatedAt', 'locale', 'schemaVersion', 'toolingSha']
  if (keys.length !== expectedKeys.length || keys.some((key, index) => key !== expectedKeys[index])) {
    throw new Error('CLOUD_SDK_DERIVATION_MANIFEST_KEYS_INVALID')
  }
  if (value.schemaVersion !== 1) throw new Error('CLOUD_SDK_DERIVATION_SCHEMA_UNSUPPORTED')
  if (!LOCALES.has(value.locale)) throw new Error(`CLOUD_SDK_DERIVATION_LOCALE_INVALID: ${value.locale}`)
  if (!FULL_SHA.test(value.toolingSha || '')) throw new Error('CLOUD_SDK_DERIVATION_TOOLING_SHA_INVALID')
  if (!isCanonicalTimestamp(value.generatedAt)) throw new Error('CLOUD_SDK_DERIVATION_GENERATED_AT_INVALID')
  if (value.locale !== expectedLocale) throw new Error(`CLOUD_SDK_DERIVATION_LOCALE_MISMATCH: ${value.locale} != ${expectedLocale}`)
  if (!value.fragmentHashes || typeof value.fragmentHashes !== 'object' || Array.isArray(value.fragmentHashes)) {
    throw new Error('CLOUD_SDK_DERIVATION_FRAGMENT_HASHES_INVALID')
  }
  for (const [file, hash] of Object.entries(value.fragmentHashes)) {
    if (path.basename(file) !== file && !file.includes('/')) {
      throw new Error(`CLOUD_SDK_DERIVATION_FRAGMENT_RECORD_INVALID: ${file}`)
    }
    if (file.includes('..') || file.startsWith('/') || !SHA256.test(hash || '')) {
      throw new Error(`CLOUD_SDK_DERIVATION_FRAGMENT_RECORD_INVALID: ${file}`)
    }
  }
  if (Object.keys(value.fragmentHashes).length === 0) throw new Error('CLOUD_SDK_DERIVATION_FRAGMENT_HASHES_EMPTY')
  return value
}

function writeCloudSdkDerivationManifest(options) {
  const manifest = buildCloudSdkDerivationManifest(options)
  fs.mkdirSync(path.dirname(options.outputPath), {recursive: true})
  fs.writeFileSync(options.outputPath, `${JSON.stringify(canonicalJson(manifest), null, 2)}\n`)
  return manifest
}

function validateCloudSdkDerivationManifest({fragmentRoot, manifestPath, locale}) {
  const manifest = parseCloudSdkDerivationManifest(JSON.parse(fs.readFileSync(manifestPath, 'utf8')), locale)
  const actual = fragmentHashes(fragmentRoot)
  if (JSON.stringify(manifest.fragmentHashes) !== JSON.stringify(actual)) {
    throw new Error(`CLOUD_SDK_DERIVATION_FRAGMENT_DRIFT: ${locale}`)
  }
  return manifest
}

module.exports = {
  buildCloudSdkDerivationManifest,
  fragmentHashes,
  parseCloudSdkDerivationManifest,
  validateCloudSdkDerivationManifest,
  writeCloudSdkDerivationManifest,
}
