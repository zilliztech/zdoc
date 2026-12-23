#!/usr/bin/env node
'use strict'

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const {
  validateRequestedPlanForArtifact,
  verifyRequestedStateMergeReceipt,
} = require('../../packages/docs-tooling/src/lark/requestedGuidesFetchPlanner')

const {sharedSourceProjection, cloudSourceProjection} = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
const {localizedSourceProjection} = require('../../packages/docs-tooling/src/lark/localizedPageRouting')

const SHA40 = /^[0-9a-f]{40}$/
const SHA256 = /^[0-9a-f]{64}$/
const DESCRIPTOR_KEYS = Object.freeze([
  'schemaVersion', 'semanticSourceGraphSha256', 'navigationOwnershipSha256',
  'generatorFingerprintSha256', 'saasSidebarSha256', 'byocSidebarSha256',
])
const OPTIONAL_DESCRIPTOR_KEYS = Object.freeze([
  'releasesSidebarSha256',
])
const DECISION_KEYS = Object.freeze([
  'schemaVersion', 'generated_at', 'masterSha', 'devBaselineSha', 'baselineSourceSha', 'mode', 'reasons', 'tableCount',
  'semanticSourceGraphSha256', 'navigationOwnershipSha256', 'generatorFingerprintSha256',
  'baselineDescriptorPresent', 'baselineDescriptorValid', 'baselineDescriptorSha256',
  'baselineSaasSidebarPresent', 'baselineSaasSidebarValid', 'baselineSaasSidebarSha256',
  'baselineByocSidebarPresent', 'baselineByocSidebarValid', 'baselineByocSidebarSha256',
])
const RESULT_KEYS = Object.freeze([
  'schemaVersion', 'generated_at', 'mode', 'decisionSha256', 'reasons', 'elapsedMilliseconds', 'byteComparison',
])
const BYTE_COMPARISON_KEYS = Object.freeze(['required', 'saasEqual', 'byocEqual', 'descriptorVerified'])
const REASONS = Object.freeze([
  'baseline-source-sha-mismatch', 'unsupported-snapshot-schema', 'source-delta', 'table-render-required',
  'baseline-descriptor-missing', 'baseline-descriptor-invalid',
  'baseline-saas-sidebar-missing', 'baseline-saas-sidebar-invalid',
  'baseline-byoc-sidebar-missing', 'baseline-byoc-sidebar-invalid',
  'semantic-source-mismatch', 'navigation-ownership-mismatch', 'generator-fingerprint-mismatch',
  'saas-sidebar-hash-mismatch', 'byoc-sidebar-hash-mismatch',
  'baseline-releases-sidebar-missing', 'baseline-releases-sidebar-invalid', 'releases-sidebar-hash-mismatch',
])
const FINGERPRINT_FILES = Object.freeze([
  'packages/docs-tooling/src/lark/index.js',
  'packages/docs-tooling/src/lark/larkDocWriter.js',
  'packages/docs-tooling/src/lark/larkSourceIndex.js',
  'packages/docs-tooling/src/lark/sharedPagePublication.js',
  'packages/docs-tooling/src/lark/sharedPageFetch.js',
  'packages/docs-tooling/src/lark/sharedPageBundle.js',
  'packages/docs-tooling/src/lark/sharedPageAliases.js',
  'packages/docs-tooling/src/lark/localizedPageRouting.js',
  'packages/docs-tooling/src/lark/localizedPageBundle.js',
  'packages/docs-tooling/src/lark/cloudPageBundle.js',
  'scripts/docs-workflow/guides-localized-sources.js',
  'scripts/docs-workflow/guides-cloud-sources.js',
  'scripts/docs-workflow/guides-shared-regeneration.js',
  'packages/docs-tooling/src/shared-docs/core/handoff/source-state.ts',
  'packages/docs-tooling/src/shared-docs/core/site/front-matter.ts',
  'packages/docs-tooling/src/shared-docs/adapters/build-page.ts',
  'packages/docs-tooling/src/shared-docs/adapters/mdx.ts',
  'packages/docs-tooling/src/shared-docs/commands/build.ts',
  'packages/docs-tooling/src/cloud-docs/core/handoff/source-state.ts',
  'packages/docs-tooling/src/cloud-docs/core/handoff/routing.ts',
  'packages/docs-tooling/src/cloud-docs/core/handoff/receipt.ts',
  'packages/docs-tooling/src/features/adapters/catalog.ts',
  'packages/docs-tooling/src/features/schema.ts',
  'packages/docs-tooling/src/features/parser.ts',
  'packages/docs-tooling/src/features/project.ts',
  'packages/docs-tooling/src/cloud-docs/core/compile.ts',
  'packages/docs-tooling/src/cloud-docs/adapters/handoff/fetch-build.ts',
  'scripts/docs-workflow/guides-shared-sources.js',
  'scripts/docs-workflow/guides-shared-publication.js',
  'scripts/docs-workflow/guides-render-readiness.js',
  'scripts/docs-workflow/guides-source-cache.js',
  'packages/docs-tooling/src/lark/guidesBaseRecordSemantics.js',
  'scripts/docs-workflow/guides-assembly-identity.js',
  'scripts/docs-workflow/generate-guides-sidebars.js',
  'config/lark-docs.config.ts',
  'sidebar-overrides/en/guides.json',
  'sidebar-overrides/en/guides-byoc.json',
])
// Both Git TOC and Feishu Fetch resolve Chinese publication targets.
const LOCALIZED_PUBLISH_FILES = Object.freeze([
  'packages/docs-tooling/src/localized-docs/core/config.ts',
  'packages/docs-tooling/src/localized-docs/core/legacy-publish.ts',
  'packages/docs-tooling/src/localized-docs/core/publish.ts',
  'packages/docs-tooling/src/localized-docs/adapters/handoff/fetch-build.ts',
  'packages/docs-tooling/src/localized-docs/adapters/handoff/routing.ts',
])
const GIT_BLOB_DECODER = 'packages/docs-tooling/src/toc/adapters/git-blobs.ts'
const GIT_TOC_COMPILER_FILES = Object.freeze([
  'packages/docs-tooling/src/toc/adapters/control-plane-blobs.ts',
  GIT_BLOB_DECODER,
  'packages/docs-tooling/src/toc/adapters/control-plane.ts',
  'packages/docs-tooling/src/toc/adapters/dev-sidebar-reader.ts',
  'packages/docs-tooling/src/toc/adapters/fs-reader.ts',
  'packages/docs-tooling/src/toc/adapters/page-inventory.ts',
  'packages/docs-tooling/src/toc/core/channel-routes.ts',
  'packages/docs-tooling/src/toc/core/compile.ts',
  'packages/docs-tooling/src/toc/core/control-plane.ts',
  'packages/docs-tooling/src/toc/core/schema.ts',
  'packages/docs-tooling/src/toc/core/types.ts',
  'packages/docs-tooling/src/toc/core/validate.ts',
  'scripts/docs-workflow/guides-toc-control-plane.js',
])
const SEMANTIC_FIELDS = Object.freeze([
  'record_id', 'placement_type', 'source_file', 'source_hash', 'doc_token',
  'node_token', 'origin_node_token', 'obj_token', 'obj_type',
])
const NAVIGATION_FIELDS = Object.freeze([
  'record_id', 'table_id', 'table_name', 'placement_type', 'order', 'title', 'labels', 'slug',
  'progress', 'doc_token', 'doc_link', 'ref_target', 'ref_target_token',
])

function compareCodePoints(left, right) { return left < right ? -1 : left > right ? 1 : 0 }
function hashBytes(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex') }
function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort(compareCodePoints).map(key => [key, canonicalize(value[key])]))
  }
  return value
}
function canonicalJson(value) { return JSON.stringify(canonicalize(value)) }
function hashCanonical(value) { return hashBytes(canonicalJson(value)) }
function unsupportedSemanticMarkerHash() { return hashCanonical({ projectionVersion: 1, unavailable: 'semantic-source', snapshotSchemaVersion: 2 }) }
function unsupportedNavigationMarkerHash() { return hashCanonical({ projectionVersion: 1, unavailable: 'navigation-ownership', snapshotSchemaVersion: 2 }) }

function exactKeys(value, keys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label} must be an object`)
  const actual = Object.keys(value).sort(compareCodePoints)
  const expected = [...keys].sort(compareCodePoints)
  if (actual.length !== expected.length || actual.some((key, index) => key !== expected[index])) {
    throw new Error(`${label} has invalid or extra keys`)
  }
}

function requireSha(value, pattern, label) {
  if (typeof value !== 'string' || !pattern.test(value)) throw new Error(`${label} must be a lowercase hexadecimal SHA`)
  return value
}

function nullableString(value, label, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new Error(`${label} is required`)
    return null
  }
  if (typeof value !== 'string' || (required && value.length === 0)) throw new Error(`${label} must be ${required ? 'a non-empty string' : 'a string or null'}`)
  return value
}

function explicitNullableString(value, key, label, { nonempty = false } = {}) {
  if (!Object.hasOwn(value, key)) throw new Error(`${label} ${key} must be explicitly present`)
  const result = nullableString(value[key], `${label} ${key}`)
  if (nonempty && result === '') throw new Error(`${label} ${key} must be null or a non-empty string`)
  return result
}

function plainString(value, key, label) {
  if (!Object.hasOwn(value, key) || typeof value[key] !== 'string') throw new Error(`${label} ${key} must be a string`)
  return value[key]
}

function safeRelativeFile(value, label) {
  if (typeof value !== 'string' || !value || path.isAbsolute(value) || value.includes('\\') || value.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error(`${label} must be a safe relative file path`)
  }
  return value
}

function sortedUniqueStrings(value, label) {
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || !item)) throw new Error(`${label} must be an array of non-empty strings`)
  if (new Set(value).size !== value.length) throw new Error(`${label} must not contain duplicates`)
  return [...value].sort(compareCodePoints)
}

function validateGuidesSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) throw new Error('Guides candidate snapshot must be an object')
  if (snapshot.schema_version !== 3) throw new Error('Guides candidate snapshot schema must be 3')
  if (snapshot.manual !== 'guides') throw new Error('Guides candidate snapshot manual must be guides')
  nullableString(snapshot.build_env, 'Guides build_env', { required: true })
  nullableString(snapshot.base_app_token, 'Guides base_app_token', { required: true })
  if (!Array.isArray(snapshot.records)) throw new Error('Guides candidate records must be an array')
  if (!Array.isArray(snapshot.navigation_records)) throw new Error('Guides candidate navigation_records must be an array')
  if (!snapshot.table_digests || typeof snapshot.table_digests !== 'object' || Array.isArray(snapshot.table_digests)) throw new Error('Guides candidate table_digests must be an object')
  return snapshot
}

function semanticSourceProjection(snapshot) {
  validateGuidesSnapshot(snapshot)
  const ids = new Set()
  const docTokens = new Set()
  const records = snapshot.records.map(record => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Guides semantic record must be an object')
    const recordId = nullableString(record.record_id, 'Guides semantic record_id', { required: true })
    if (ids.has(recordId)) throw new Error(`Duplicate Guides semantic record_id: ${recordId}`)
    ids.add(recordId)
    if (record.source_kind !== undefined && record.source_kind !== 'shared-page' && record.source_kind !== 'localized-page' && record.source_kind !== 'cloud-page') throw new Error('Unknown Guides semantic source kind')
    if (record.source_kind === 'shared-page') return canonicalize({
      ...Object.fromEntries(SEMANTIC_FIELDS.map(field => [field, record[field] ?? null])),
      ...sharedSourceProjection(record), outgoing_tokens: [],
    })
    if (record.source_kind === 'localized-page') return canonicalize({
      ...Object.fromEntries(SEMANTIC_FIELDS.map(field => [field, record[field] ?? null])),
      ...localizedSourceProjection(record), outgoing_tokens: [],
    })
    if (record.source_kind === 'cloud-page') return canonicalize({
      ...Object.fromEntries(SEMANTIC_FIELDS.map(field => [field, record[field] ?? null])),
      ...cloudSourceProjection(record), outgoing_tokens: [],
    })
    const projected = {}
    for (const field of SEMANTIC_FIELDS) projected[field] = ['node_token', 'origin_node_token', 'obj_token', 'obj_type'].includes(field)
      ? explicitNullableString(record, field, 'Guides semantic', { nonempty: true })
      : nullableString(record[field], `Guides semantic ${field}`, { required: true })
    if (projected.placement_type !== 'canonical') throw new Error(`Guides semantic placement_type must be canonical for ${recordId}`)
    safeRelativeFile(projected.source_file, 'Guides semantic source_file')
    requireSha(projected.source_hash, SHA256, 'Guides semantic source_hash')
    if (docTokens.has(projected.doc_token)) throw new Error(`Duplicate Guides semantic doc_token: ${projected.doc_token}`)
    docTokens.add(projected.doc_token)
    projected.outgoing_tokens = sortedUniqueStrings(record.outgoing_tokens, `Guides semantic ${recordId} outgoing_tokens`)
    return canonicalize(projected)
  }).sort((left, right) => compareCodePoints(left.record_id, right.record_id))
  return canonicalize({
    projectionVersion: 1,
    schema_version: snapshot.schema_version,
    manual: snapshot.manual,
    build_env: snapshot.build_env,
    base_app_token: snapshot.base_app_token,
    records,
  })
}

function navigationOwnershipProjection(snapshot) {
  validateGuidesSnapshot(snapshot)
  const ids = new Set()
  const navigationRecords = snapshot.navigation_records.map(record => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Guides navigation record must be an object')
    const recordId = nullableString(record.record_id, 'Guides navigation record_id', { required: true })
    if (ids.has(recordId)) throw new Error(`Duplicate Guides navigation record_id: ${recordId}`)
    ids.add(recordId)
    const projected = {}
    for (const field of NAVIGATION_FIELDS) {
      if (field === 'order') {
        if (typeof record.order !== 'number' || !Number.isFinite(record.order) || Object.is(record.order, -0)) throw new Error(`Guides navigation order must be a finite number for ${recordId}`)
        projected.order = record.order
      } else {
        if (['table_name', 'doc_token', 'ref_target', 'ref_target_token'].includes(field)) projected[field] = explicitNullableString(record, field, 'Guides navigation')
        else if (['title', 'labels', 'slug', 'progress', 'doc_link'].includes(field)) projected[field] = plainString(record, field, 'Guides navigation')
        else projected[field] = nullableString(record[field], `Guides navigation ${field}`, { required: true })
      }
    }
    if (!['canonical', 'section', 'link', 'ref'].includes(projected.placement_type)) throw new Error(`Guides navigation placement_type is invalid for ${recordId}`)
    projected.parent_record_ids = sortedUniqueStrings(record.parent_record_ids, `Guides navigation ${recordId} parent_record_ids`)
    projected.targets = sortedUniqueStrings(record.targets, `Guides navigation ${recordId} targets`)
    return canonicalize(projected)
  }).sort((left, right) => compareCodePoints(left.table_id, right.table_id) || left.order - right.order || compareCodePoints(left.record_id, right.record_id))
  const tableDigests = Object.keys(snapshot.table_digests).sort(compareCodePoints).map(tableId => {
    if (!tableId) throw new Error('Guides table digest ID must be non-empty')
    const digest = requireSha(snapshot.table_digests[tableId], SHA256, `Guides table digest ${tableId}`)
    return canonicalize({ tableId, digest })
  })
  const navigationTableIds = [...new Set(navigationRecords.map(record => record.table_id))].sort(compareCodePoints)
  if (navigationTableIds.length !== tableDigests.length || navigationTableIds.some((tableId, index) => tableId !== tableDigests[index].tableId)) {
    throw new Error('Guides table digest table IDs must exactly match navigation tables')
  }
  return canonicalize({ projectionVersion: 1, navigation_records: navigationRecords, table_digests: tableDigests })
}

function safeRepositoryPath(repositoryRoot, relativePath, label, fsImpl = fs, rootIdentity = null) {
  if (typeof relativePath !== 'string' || !relativePath || path.isAbsolute(relativePath) || relativePath.includes('\\') || relativePath.includes('\0')) {
    throw new Error(`${label} must be a safe repository-relative path`)
  }
  const normalized = path.normalize(relativePath)
  if (normalized === '.' || normalized === '..' || normalized.startsWith(`..${path.sep}`)) throw new Error(`${label} escapes the repository`)
  const identity = rootIdentity || recordDirectoryIdentity(repositoryRoot, fsImpl)
  verifyDirectoryIdentity(identity, fsImpl)
  const root = identity.directory
  const target = path.resolve(root, normalized)
  if (!target.startsWith(`${root}${path.sep}`)) throw new Error(`${label} escapes the repository`)
  const ancestors = [identity]
  let current = root
  let ancestorMissing = false
  for (const segment of path.relative(root, path.dirname(target)).split(path.sep).filter(Boolean)) {
    current = path.join(current, segment)
    if (ancestorMissing) continue
    let stat
    try { stat = fsImpl.lstatSync(current) } catch (error) {
      if (error.code === 'ENOENT') {
        ancestorMissing = true
        continue
      }
      throw error
    }
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error(`${label} parent must be a real directory: ${current}`)
    const realDirectory = fsImpl.realpathSync(current)
    if (realDirectory !== current) throw new Error(`${label} parent must not traverse symlinks: ${current}`)
    ancestors.push(Object.freeze({ directory: current, device: stat.dev, inode: stat.ino }))
  }
  return { root, target, ancestors, ancestorMissing }
}

function recordDirectoryIdentity(directory, fsImpl = fs) {
  const realDirectory = fsImpl.realpathSync(directory)
  const stat = fsImpl.lstatSync(realDirectory)
  if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error(`Directory must be a real directory: ${directory}`)
  return Object.freeze({ directory: realDirectory, device: stat.dev, inode: stat.ino })
}

function verifyDirectoryIdentity(identity, fsImpl = fs) {
  const stat = fsImpl.lstatSync(identity.directory)
  if (stat.isSymbolicLink() || !stat.isDirectory() || stat.dev !== identity.device || stat.ino !== identity.inode || fsImpl.realpathSync(identity.directory) !== identity.directory) {
    throw new Error(`Directory identity changed: ${identity.directory}`)
  }
}

function verifyAncestorChain(ancestors, fsImpl = fs) {
  for (const identity of ancestors) verifyDirectoryIdentity(identity, fsImpl)
}

function readRegularFileFact(repositoryRoot, relativePath, label, fsImpl = fs, rootIdentity = null) {
  const identity = rootIdentity || recordDirectoryIdentity(repositoryRoot, fsImpl)
  verifyDirectoryIdentity(identity, fsImpl)
  const { target, ancestors, ancestorMissing } = safeRepositoryPath(identity.directory, relativePath, label, fsImpl, identity)
  if (ancestorMissing) return { present: false, valid: false, bytes: null, sha256: null, target }
  let stat
  try {
    verifyAncestorChain(ancestors, fsImpl)
    stat = fsImpl.lstatSync(target)
    verifyAncestorChain(ancestors, fsImpl)
  } catch (error) {
    if (error.code === 'ENOENT') return { present: false, valid: false, bytes: null, sha256: null, target }
    return { present: true, valid: false, bytes: null, sha256: null, target }
  }
  if (stat.isSymbolicLink() || !stat.isFile()) return { present: true, valid: false, bytes: null, sha256: null, target }
  let descriptor
  try {
    const noFollow = fsImpl.constants.O_NOFOLLOW
    const nonblock = fsImpl.constants.O_NONBLOCK
    if (typeof noFollow !== 'number' || typeof nonblock !== 'number') throw new Error('Secure file reads require O_NOFOLLOW and O_NONBLOCK')
    verifyAncestorChain(ancestors, fsImpl)
    descriptor = fsImpl.openSync(target, fsImpl.constants.O_RDONLY | noFollow | nonblock)
    const before = fsImpl.fstatSync(descriptor)
    if (!before.isFile() || before.dev !== stat.dev || before.ino !== stat.ino || before.size !== stat.size) throw new Error(`${label} changed before read`)
    const bytes = fsImpl.readFileSync(descriptor)
    const after = fsImpl.fstatSync(descriptor)
    if (!after.isFile() || after.dev !== before.dev || after.ino !== before.ino || after.size !== before.size || bytes.length !== before.size) throw new Error(`${label} changed during read`)
    fsImpl.closeSync(descriptor)
    descriptor = undefined
    verifyAncestorChain(ancestors, fsImpl)
    return { present: true, valid: true, bytes, sha256: hashBytes(bytes), target }
  } catch (_) {
    return { present: true, valid: false, bytes: null, sha256: null, target }
  } finally {
    if (descriptor !== undefined) try { fsImpl.closeSync(descriptor) } catch (_) {}
  }
}

function resolveAssemblyTocSource({ guidesTocSource, candidateSnapshot, env = process.env } = {}) {
  const raw = guidesTocSource !== undefined && guidesTocSource !== null
    ? String(guidesTocSource).trim()
    : (env?.GUIDES_TOC_SOURCE !== undefined && String(env.GUIDES_TOC_SOURCE).trim() !== ''
      ? String(env.GUIDES_TOC_SOURCE).trim()
      : (candidateSnapshot?.control_plane_source === 'git-toc' ? 'git' : 'feishu'))
  if (raw === '' || raw === 'feishu') return 'feishu'
  if (raw === 'git') return 'git'
  throw new Error(`Invalid GUIDES_TOC_SOURCE value "${raw}"; expected "feishu" or "git"`)
}

function resolveAssemblySite({ site, baselineSaasSidebarPath } = {}) {
  if (site === 'en' || site === 'zh-CN') return site
  if (typeof baselineSaasSidebarPath === 'string' && baselineSaasSidebarPath.includes('/zh-CN/')) return 'zh-CN'
  return 'en'
}

function collectTocYamlPaths(repositoryRoot, site, fsImpl, identity) {
  const tocPrefix = `toc/${site}/guides`
  const { target: tocDir, ancestors, ancestorMissing } = safeRepositoryPath(
    identity.directory,
    `${tocPrefix}/index.yaml`,
    `TOC directory ${tocPrefix}`,
    fsImpl,
    identity,
  )
  const dirPath = path.dirname(tocDir)
  if (ancestorMissing) {
    throw new Error(`TOC directory must exist when GUIDES_TOC_SOURCE=git: ${tocPrefix}`)
  }
  verifyAncestorChain(ancestors, fsImpl)
  const stat = fsImpl.lstatSync(dirPath)
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    throw new Error(`TOC directory must be a real directory: ${tocPrefix}`)
  }
  const found = []
  function visit(currentAbs, currentRel) {
    const entries = fsImpl.readdirSync(currentAbs).sort(compareCodePoints)
    for (const name of entries) {
      const childRel = `${currentRel}/${name}`
      const childAbs = path.join(currentAbs, name)
      const childStat = fsImpl.lstatSync(childAbs)
      if (childStat.isSymbolicLink()) {
        throw new Error(`TOC file must not be a symlink: ${childRel}`)
      }
      if (childStat.isDirectory()) {
        visit(childAbs, childRel)
        continue
      }
      if (childStat.isFile() && /\.ya?ml$/i.test(name)) {
        found.push(childRel)
      }
    }
  }
  visit(dirPath, tocPrefix)
  found.sort(compareCodePoints)
  if (found.length === 0) {
    throw new Error(`TOC directory contains no YAML files: ${tocPrefix}`)
  }
  return found
}

function collectFeaturePaths(identity, fsImpl) {
  const prefix = 'releases/features'
  const { target, ancestors, ancestorMissing } = safeRepositoryPath(
    identity.directory, `${prefix}/entry.yaml`, 'Feature declarations', fsImpl, identity,
  )
  if (ancestorMissing) return []
  verifyAncestorChain(ancestors, fsImpl)
  return fsImpl.readdirSync(path.dirname(target)).sort(compareCodePoints).map(name => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\.yaml$/.test(name)) throw new Error(`Invalid feature declaration: ${name}`)
    return `${prefix}/${name}`
  })
}

function generatorFingerprint({
  repositoryRoot,
  masterSha,
  fsImpl = fs,
  rootIdentity = null,
  guidesTocSource = 'feishu',
  site = 'en',
}) {
  requireSha(masterSha, SHA40, 'masterSha')
  const source = resolveAssemblyTocSource({ guidesTocSource, env: {} })
  const identity = rootIdentity || recordDirectoryIdentity(repositoryRoot, fsImpl)
  verifyDirectoryIdentity(identity, fsImpl)
  const resolvedSite = resolveAssemblySite({ site })
  const inputs = [...FINGERPRINT_FILES]
  if (resolvedSite === 'zh-CN') {
    inputs.push(...LOCALIZED_PUBLISH_FILES)
    // Git TOC includes the decoder in tocFiles. Feishu also batches pinned Chinese inputs.
    if (source !== 'git') inputs.push(GIT_BLOB_DECODER)
  }
  const files = [...inputs, ...collectFeaturePaths(identity, fsImpl)].map(relativePath => {
    const fact = readRegularFileFact(repositoryRoot, relativePath, `Generator fingerprint file ${relativePath}`, fsImpl, identity)
    if (!fact.present || !fact.valid) throw new Error(`Generator fingerprint file must be a regular non-symlink file: ${relativePath}`)
    return { path: relativePath, bytesBase64: fact.bytes.toString('base64') }
  })
  if (source !== 'git') {
    return hashCanonical({ fingerprintSchemaVersion: 1, masterSha, files })
  }
  const tocYamlPaths = collectTocYamlPaths(repositoryRoot, resolvedSite, fsImpl, identity)
  const tocFiles = [...GIT_TOC_COMPILER_FILES, ...tocYamlPaths].map(relativePath => {
    const fact = readRegularFileFact(repositoryRoot, relativePath, `Git TOC fingerprint file ${relativePath}`, fsImpl, identity)
    if (!fact.present || !fact.valid) throw new Error(`Git TOC fingerprint file must be a regular non-symlink file: ${relativePath}`)
    return { path: relativePath, bytesBase64: fact.bytes.toString('base64') }
  })
  return hashCanonical({
    fingerprintSchemaVersion: 1,
    masterSha,
    files,
    guidesTocSource: 'git',
    site: resolvedSite,
    tocFiles,
  })
}

function validateCommittedDescriptor(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Guides committed descriptor must be an object')
  const allowedKeys = new Set([...DESCRIPTOR_KEYS, ...OPTIONAL_DESCRIPTOR_KEYS])
  const actualKeys = Object.keys(value)
  for (const required of DESCRIPTOR_KEYS) {
    if (!Object.hasOwn(value, required)) throw new Error('Guides committed descriptor has invalid or extra keys')
  }
  for (const key of actualKeys) {
    if (!allowedKeys.has(key)) throw new Error('Guides committed descriptor has invalid or extra keys')
  }
  if (value.schemaVersion !== 1) throw new Error('Unsupported Guides committed descriptor schemaVersion')
  for (const key of DESCRIPTOR_KEYS.filter(key => key.endsWith('Sha256'))) requireSha(value[key], SHA256, `Guides committed descriptor ${key}`)
  if (Object.hasOwn(value, 'releasesSidebarSha256')) {
    requireSha(value.releasesSidebarSha256, SHA256, 'Guides committed descriptor releasesSidebarSha256')
  }
  return value
}

function incrementalPlanHasDelta(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.mode !== 'incremental') return true
  for (const key of ['changed_tokens', 'removed_tokens', 'changed_records', 'removed_records', 'expanded_tokens']) {
    if (!Array.isArray(value[key]) || value[key].length !== 0) return true
  }
  if (value.added_tokens !== undefined && (!Array.isArray(value.added_tokens) || value.added_tokens.length !== 0)) return true
  return false
}

function descriptorFact(repositoryRoot, relativePath, fsImpl = fs, rootIdentity = null) {
  const fact = readRegularFileFact(repositoryRoot, relativePath, 'Baseline descriptor', fsImpl, rootIdentity)
  if (!fact.valid) return { ...fact, descriptor: null }
  try {
    const descriptor = validateCommittedDescriptor(JSON.parse(fact.bytes.toString('utf8')))
    return { ...fact, descriptor }
  } catch (_) {
    return { ...fact, valid: false, sha256: null, descriptor: null }
  }
}


function validateRequestedAssemblyInputs({ plan, receipt, candidateSnapshot }) {
  validateRequestedPlanForArtifact(plan)
  verifyRequestedStateMergeReceipt({ receipt, plan, candidateSnapshot, baselineSnapshot: null })
  if (!candidateSnapshot || candidateSnapshot.manual !== 'guides' || candidateSnapshot.schema_version !== 3) {
    throw new Error('Requested assembly requires a Guides schema v3 candidate snapshot')
  }
  return {
    plan_sha256: plan.plan_sha256,
    receipt_sha256: receipt.receipt_sha256,
    selection_mode: plan.selection_mode,
    mode: plan.mode,
    affected_tables: [...(plan.affected_tables || [])],
  }
}

function decideAssembly(options) {
  const {
    candidateSnapshot, incrementalPlan, tableCount,
    baselineDescriptorPath, baselineSaasSidebarPath, baselineByocSidebarPath, baselineReleasesSidebarPath,
    repositoryRoot, baselineRoot, masterSha, devBaselineSha, baselineSourceSha,
    generatedAt = new Date().toISOString(), fsImpl = fs,
    guidesTocSource, site, env = process.env,
  } = options || {}
  if (typeof repositoryRoot !== 'string' || !repositoryRoot) throw new Error('repositoryRoot is required')
  if (typeof baselineRoot !== 'string' || !baselineRoot) throw new Error('baselineRoot is required')
  requireSha(masterSha, SHA40, 'masterSha')
  requireSha(devBaselineSha, SHA40, 'devBaselineSha')
  requireSha(baselineSourceSha, SHA40, 'baselineSourceSha')
  if (!Number.isSafeInteger(tableCount) || tableCount < 0) throw new Error('tableCount must be a nonnegative safe integer')
  if (typeof generatedAt !== 'string' || !Number.isFinite(Date.parse(generatedAt))) throw new Error('generatedAt must be an ISO timestamp')
  const sourceDelta = incrementalPlanHasDelta(incrementalPlan)
  if (!candidateSnapshot || typeof candidateSnapshot !== 'object' || Array.isArray(candidateSnapshot)) throw new Error('Guides candidate snapshot must be an object')
  if (candidateSnapshot.manual !== 'guides') throw new Error('Guides candidate snapshot manual must be guides')
  let effective = candidateSnapshot
  const bundlePath = path.join(repositoryRoot, 'tmp/docs-tooling/en/shared-pages/guides')
  if (fsImpl.existsSync(bundlePath)) {
    const handoff = require('../../packages/docs-tooling/src/lark/sharedPageBundle').loadBundle(bundlePath, {masterSha, devBaselineSha})
    effective = require('../../packages/docs-tooling/src/lark/sharedPagePublication').effectiveSnapshot(candidateSnapshot, handoff)
  }
  const cloudBundlePath = path.join(repositoryRoot, 'tmp/docs-tooling/en/cloud-pages/guides')
  if (fsImpl.existsSync(cloudBundlePath)) {
    const cloudSources = require('./guides-cloud-sources')
    const cloudHandoff = cloudSources.loadCloudBundle(cloudBundlePath, {masterSha, devBaselineSha})
    effective = cloudSources.effectiveCloudSnapshot(effective, cloudHandoff)
  }
  const localizedBundlePath = path.join(repositoryRoot, 'tmp/docs-tooling/zh-CN/localized-pages/guides')
  if (fsImpl.existsSync(localizedBundlePath)) {
    const localizedSources = require('./guides-localized-sources')
    const handoff = localizedSources.loadLocalizedBundle(localizedBundlePath, {masterSha, devBaselineSha})
    effective = localizedSources.effectiveLocalizedSnapshot(effective, handoff)
  }
  const unsupportedSnapshotSchema = effective.schema_version === 2
  let semanticSourceGraphSha256
  let navigationOwnershipSha256
  if (unsupportedSnapshotSchema) {
    semanticSourceGraphSha256 = unsupportedSemanticMarkerHash()
    navigationOwnershipSha256 = unsupportedNavigationMarkerHash()
  } else {
    semanticSourceGraphSha256 = hashCanonical(semanticSourceProjection(effective))
    navigationOwnershipSha256 = hashCanonical(navigationOwnershipProjection(effective))
  }
  const resolvedTocSource = resolveAssemblyTocSource({ guidesTocSource, candidateSnapshot: effective, env })
  const resolvedSite = resolveAssemblySite({ site, baselineSaasSidebarPath })
  const masterRootIdentity = recordDirectoryIdentity(repositoryRoot, fsImpl)
  const generatorFingerprintSha256 = generatorFingerprint({
    repositoryRoot,
    masterSha,
    fsImpl,
    rootIdentity: masterRootIdentity,
    guidesTocSource: resolvedTocSource,
    site: resolvedSite,
  })
  const baselineRootIdentity = recordDirectoryIdentity(baselineRoot, fsImpl)
  const descriptor = descriptorFact(baselineRoot, baselineDescriptorPath, fsImpl, baselineRootIdentity)
  const saas = readRegularFileFact(baselineRoot, baselineSaasSidebarPath, 'Baseline SaaS sidebar', fsImpl, baselineRootIdentity)
  const byoc = readRegularFileFact(baselineRoot, baselineByocSidebarPath, 'Baseline BYOC sidebar', fsImpl, baselineRootIdentity)
  const reasons = []
  if (baselineSourceSha !== devBaselineSha) reasons.push('baseline-source-sha-mismatch')
  if (unsupportedSnapshotSchema) reasons.push('unsupported-snapshot-schema')
  if (sourceDelta) reasons.push('source-delta')
  if (tableCount !== 0) reasons.push('table-render-required')
  if (!descriptor.present) reasons.push('baseline-descriptor-missing')
  else if (!descriptor.valid) reasons.push('baseline-descriptor-invalid')
  if (!saas.present) reasons.push('baseline-saas-sidebar-missing')
  else if (!saas.valid) reasons.push('baseline-saas-sidebar-invalid')
  if (!byoc.present) reasons.push('baseline-byoc-sidebar-missing')
  else if (!byoc.valid) reasons.push('baseline-byoc-sidebar-invalid')
  if (descriptor.valid) {
    if (!unsupportedSnapshotSchema && semanticSourceGraphSha256 !== descriptor.descriptor.semanticSourceGraphSha256) reasons.push('semantic-source-mismatch')
    if (!unsupportedSnapshotSchema && navigationOwnershipSha256 !== descriptor.descriptor.navigationOwnershipSha256) reasons.push('navigation-ownership-mismatch')
    if (generatorFingerprintSha256 !== descriptor.descriptor.generatorFingerprintSha256) reasons.push('generator-fingerprint-mismatch')
    if (saas.valid && saas.sha256 !== descriptor.descriptor.saasSidebarSha256) reasons.push('saas-sidebar-hash-mismatch')
    if (byoc.valid && byoc.sha256 !== descriptor.descriptor.byocSidebarSha256) reasons.push('byoc-sidebar-hash-mismatch')
    const checkReleasesSidebar = resolvedTocSource === 'git' || Object.hasOwn(descriptor.descriptor, 'releasesSidebarSha256')
    if (checkReleasesSidebar) {
      const releasesPath = baselineReleasesSidebarPath
        || (typeof baselineSaasSidebarPath === 'string'
          ? baselineSaasSidebarPath.replace(/guides\.sidebar\.js$/, 'releases.sidebar.js')
          : `generated/${resolvedSite}/sidebars/releases.sidebar.js`)
      const releases = readRegularFileFact(baselineRoot, releasesPath, 'Baseline releases sidebar', fsImpl, baselineRootIdentity)
      if (!releases.present) reasons.push('baseline-releases-sidebar-missing')
      else if (!releases.valid) reasons.push('baseline-releases-sidebar-invalid')
      else if (releases.sha256 !== descriptor.descriptor.releasesSidebarSha256) reasons.push('releases-sidebar-hash-mismatch')
    }
  }
  const decision = {
    schemaVersion: 1,
    generated_at: new Date(generatedAt).toISOString(),
    masterSha,
    devBaselineSha,
    baselineSourceSha,
    mode: reasons.length === 0 ? 'reuse' : 'regenerate',
    reasons,
    tableCount,
    semanticSourceGraphSha256,
    navigationOwnershipSha256,
    generatorFingerprintSha256,
    baselineDescriptorPresent: descriptor.present,
    baselineDescriptorValid: descriptor.valid,
    baselineDescriptorSha256: descriptor.valid ? descriptor.sha256 : null,
    baselineSaasSidebarPresent: saas.present,
    baselineSaasSidebarValid: saas.valid,
    baselineSaasSidebarSha256: saas.valid ? saas.sha256 : null,
    baselineByocSidebarPresent: byoc.present,
    baselineByocSidebarValid: byoc.valid,
    baselineByocSidebarSha256: byoc.valid ? byoc.sha256 : null,
  }
  return validateAssemblyDecision(decision)
}

function nullableSha256(value, label) {
  if (value === null) return null
  return requireSha(value, SHA256, label)
}

function validateReasons(value, label) {
  if (!Array.isArray(value) || value.length > REASONS.length || value.some(reason => typeof reason !== 'string' || reason.length > 64 || !REASONS.includes(reason))) throw new Error(`${label} reasons are invalid`)
  if (new Set(value).size !== value.length || value.some((reason, index) => REASONS.indexOf(reason) <= (index ? REASONS.indexOf(value[index - 1]) : -1))) throw new Error(`${label} reasons must be unique and deterministically ordered`)
  return value
}

function validateAssemblyDecision(value, expected = {}) {
  exactKeys(value, DECISION_KEYS, 'Guides assembly decision')
  if (value.schemaVersion !== 1) throw new Error('Unsupported Guides assembly decision schemaVersion')
  if (typeof value.generated_at !== 'string' || !Number.isFinite(Date.parse(value.generated_at)) || new Date(value.generated_at).toISOString() !== value.generated_at) throw new Error('Guides assembly generated_at must be an ISO string')
  for (const key of ['masterSha', 'devBaselineSha', 'baselineSourceSha']) requireSha(value[key], SHA40, `Guides assembly ${key}`)
  for (const key of ['semanticSourceGraphSha256', 'navigationOwnershipSha256', 'generatorFingerprintSha256']) requireSha(value[key], SHA256, `Guides assembly ${key}`)
  for (const key of DECISION_KEYS.filter(key => key.endsWith('Present') || key.endsWith('Valid'))) if (typeof value[key] !== 'boolean') throw new Error(`Guides assembly ${key} must be boolean`)
  for (const key of ['baselineDescriptorSha256', 'baselineSaasSidebarSha256', 'baselineByocSidebarSha256']) nullableSha256(value[key], `Guides assembly ${key}`)
  if (!Number.isSafeInteger(value.tableCount) || value.tableCount < 0) throw new Error('Guides assembly tableCount must be a nonnegative safe integer')
  if (!['reuse', 'regenerate'].includes(value.mode)) throw new Error('Guides assembly mode is invalid')
  validateReasons(value.reasons, 'Guides assembly')
  if ((value.mode === 'reuse') !== (value.reasons.length === 0)) throw new Error('Guides assembly mode and reasons disagree')
  if (value.mode === 'reuse') {
    if (value.baselineSourceSha !== value.devBaselineSha) throw new Error('Guides assembly reuse requires exact baseline provenance')
    if (value.tableCount !== 0) throw new Error('Guides assembly reuse requires zero table renders')
    if (!value.baselineDescriptorPresent || !value.baselineDescriptorValid || !value.baselineSaasSidebarPresent || !value.baselineSaasSidebarValid || !value.baselineByocSidebarPresent || !value.baselineByocSidebarValid) {
      throw new Error('Guides assembly reuse requires valid baseline descriptor and sidebars')
    }
  }
  for (const [prefix, presentKey, validKey, shaKey] of [
    ['descriptor', 'baselineDescriptorPresent', 'baselineDescriptorValid', 'baselineDescriptorSha256'],
    ['SaaS sidebar', 'baselineSaasSidebarPresent', 'baselineSaasSidebarValid', 'baselineSaasSidebarSha256'],
    ['BYOC sidebar', 'baselineByocSidebarPresent', 'baselineByocSidebarValid', 'baselineByocSidebarSha256'],
  ]) {
    if (value[validKey] && !value[presentKey]) throw new Error(`Guides assembly ${prefix} cannot be valid when missing`)
    if ((value[shaKey] !== null) !== value[validKey]) throw new Error(`Guides assembly ${prefix} SHA validity mismatch`)
  }
  if (expected.masterSha !== undefined) {
    requireSha(expected.masterSha, SHA40, 'Expected masterSha')
    if (value.masterSha !== expected.masterSha) throw new Error('Guides assembly master SHA mismatch')
  }
  if (expected.devBaselineSha !== undefined) {
    requireSha(expected.devBaselineSha, SHA40, 'Expected devBaselineSha')
    if (value.devBaselineSha !== expected.devBaselineSha) throw new Error('Guides assembly dev baseline SHA mismatch')
  }
  return value
}

function assemblyDecisionSha256(decision) {
  return hashCanonical(validateAssemblyDecision(decision))
}

function validateAssemblyResult(value, decision = null) {
  exactKeys(value, RESULT_KEYS, 'Guides assembly result')
  if (value.schemaVersion !== 1) throw new Error('Unsupported Guides assembly result schemaVersion')
  if (typeof value.generated_at !== 'string' || !Number.isFinite(Date.parse(value.generated_at)) || new Date(value.generated_at).toISOString() !== value.generated_at) throw new Error('Guides assembly result generated_at must be an ISO string')
  if (!['reuse_observed', 'regenerated'].includes(value.mode)) throw new Error('Guides assembly result mode is invalid')
  requireSha(value.decisionSha256, SHA256, 'Guides assembly result decisionSha256')
  validateReasons(value.reasons, 'Guides assembly result')
  if (!Number.isSafeInteger(value.elapsedMilliseconds) || value.elapsedMilliseconds < 0) throw new Error('Guides assembly result elapsedMilliseconds must be a nonnegative safe integer')
  exactKeys(value.byteComparison, BYTE_COMPARISON_KEYS, 'Guides assembly result byteComparison')
  const comparison = value.byteComparison
  if (typeof comparison.required !== 'boolean' || typeof comparison.descriptorVerified !== 'boolean') throw new Error('Guides assembly result byte comparison booleans are invalid')
  for (const key of ['saasEqual', 'byocEqual']) if (comparison[key] !== null && typeof comparison[key] !== 'boolean') throw new Error(`Guides assembly result ${key} must be boolean or null`)
  if (!comparison.descriptorVerified) throw new Error('Guides assembly result requires a verified descriptor')
  if (value.mode === 'reuse_observed') {
    if (value.reasons.length !== 0 || !comparison.required || comparison.saasEqual !== true || comparison.byocEqual !== true) throw new Error('Guides assembly reuse observation requires exact baseline byte equality')
  } else if (comparison.required || comparison.saasEqual !== null || comparison.byocEqual !== null) {
    throw new Error('Regenerated Guides assembly result must not claim baseline byte comparison')
  }
  if (decision) {
    validateAssemblyDecision(decision)
    if (value.decisionSha256 !== assemblyDecisionSha256(decision)) throw new Error('Guides assembly result decision SHA mismatch')
    if (value.mode !== (decision.mode === 'reuse' ? 'reuse_observed' : 'regenerated')) throw new Error('Guides assembly result mode disagrees with decision')
    if (JSON.stringify(value.reasons) !== JSON.stringify(decision.reasons)) throw new Error('Guides assembly result reasons disagree with decision')
  }
  return value
}

function writeAssemblyResult({ repositoryRoot, outputPath, decision, expectedMasterSha, expectedDevBaselineSha, expectedDecisionSha256, elapsedMilliseconds, saasEqual, byocEqual, descriptorVerified, generatedAt = new Date().toISOString(), fsImpl = fs }) {
  requireSha(expectedMasterSha, SHA40, 'Expected masterSha')
  requireSha(expectedDevBaselineSha, SHA40, 'Expected devBaselineSha')
  requireSha(expectedDecisionSha256, SHA256, 'Expected decision SHA-256')
  validateAssemblyDecision(decision, { masterSha: expectedMasterSha, devBaselineSha: expectedDevBaselineSha })
  if (assemblyDecisionSha256(decision) !== expectedDecisionSha256) throw new Error('Assembly decision SHA-256 mismatch')
  const result = {
    schemaVersion: 1,
    generated_at: new Date(generatedAt).toISOString(),
    mode: decision.mode === 'reuse' ? 'reuse_observed' : 'regenerated',
    decisionSha256: expectedDecisionSha256,
    reasons: [...decision.reasons],
    elapsedMilliseconds,
    byteComparison: {
      required: decision.mode === 'reuse',
      saasEqual,
      byocEqual,
      descriptorVerified,
    },
  }
  validateAssemblyResult(result, decision)
  return atomicWriteJson(repositoryRoot, outputPath, result, fsImpl)
}

function ensureOutputParent(repositoryRoot, relativePath, fsImpl = fs) {
  if (typeof relativePath !== 'string' || !relativePath || path.isAbsolute(relativePath) || relativePath.includes('\\') || relativePath.includes('\0')) throw new Error('Output path must be repository-relative')
  const normalized = path.normalize(relativePath)
  if (normalized === '..' || normalized.startsWith(`..${path.sep}`)) throw new Error('Output path escapes repository')
  const rootIdentity = recordDirectoryIdentity(repositoryRoot, fsImpl)
  verifyDirectoryIdentity(rootIdentity, fsImpl)
  const root = rootIdentity.directory
  const target = path.resolve(root, normalized)
  if (!target.startsWith(`${root}${path.sep}`)) throw new Error('Output path escapes repository')
  const ancestors = [rootIdentity]
  let current = root
  for (const segment of path.relative(root, path.dirname(target)).split(path.sep).filter(Boolean)) {
    current = path.join(current, segment)
    try {
      const stat = fsImpl.lstatSync(current)
      if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error(`Output parent must be a real directory: ${current}`)
      const realDirectory = fsImpl.realpathSync(current)
      if (realDirectory !== current || !realDirectory.startsWith(`${root}${path.sep}`)) throw new Error(`Output parent escapes repository: ${current}`)
      ancestors.push(Object.freeze({ directory: current, device: stat.dev, inode: stat.ino }))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      fsImpl.mkdirSync(current)
      const stat = fsImpl.lstatSync(current)
      const realDirectory = fsImpl.realpathSync(current)
      if (stat.isSymbolicLink() || !stat.isDirectory() || realDirectory !== current || !realDirectory.startsWith(`${root}${path.sep}`)) {
        throw new Error(`Created output parent must be a real repository directory: ${current}`)
      }
      ancestors.push(Object.freeze({ directory: current, device: stat.dev, inode: stat.ino }))
    }
  }
  try {
    const stat = fsImpl.lstatSync(target)
    if (stat.isSymbolicLink() || !stat.isFile()) throw new Error(`Output must be a regular non-symlink file: ${target}`)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  verifyAncestorChain(ancestors, fsImpl)
  return { target, ancestors }
}

function atomicWriteJson(repositoryRoot, outputPath, value, fsImpl = fs) {
  const { target, ancestors } = ensureOutputParent(repositoryRoot, outputPath, fsImpl)
  const temporary = `${target}.tmp-${process.pid}-${Date.now()}`
  let descriptor
  let primaryError = null
  try {
    verifyAncestorChain(ancestors, fsImpl)
    if (typeof fsImpl.constants.O_NOFOLLOW !== 'number') throw new Error('Secure descriptor writes require O_NOFOLLOW')
    const flags = fsImpl.constants.O_WRONLY | fsImpl.constants.O_CREAT | fsImpl.constants.O_EXCL | fsImpl.constants.O_NOFOLLOW
    descriptor = fsImpl.openSync(temporary, flags, 0o644)
    verifyAncestorChain(ancestors, fsImpl)
    verifyAncestorChain(ancestors, fsImpl)
    fsImpl.writeFileSync(descriptor, `${JSON.stringify(value, null, 2)}\n`)
    verifyAncestorChain(ancestors, fsImpl)
    verifyAncestorChain(ancestors, fsImpl)
    fsImpl.fsyncSync(descriptor)
    verifyAncestorChain(ancestors, fsImpl)
    verifyAncestorChain(ancestors, fsImpl)
    fsImpl.closeSync(descriptor)
    descriptor = undefined
    verifyAncestorChain(ancestors, fsImpl)
    verifyAncestorChain(ancestors, fsImpl)
    fsImpl.renameSync(temporary, target)
    verifyAncestorChain(ancestors, fsImpl)
  } catch (error) {
    primaryError = error
  }
  const recoveryErrors = []
  if (descriptor !== undefined) {
    try { fsImpl.closeSync(descriptor) } catch (error) { recoveryErrors.push(new Error(`Close descriptor temporary ${temporary}: ${error.message}`, { cause: error })) }
  }
  try {
    verifyAncestorChain(ancestors, fsImpl)
    fsImpl.rmSync(temporary, { force: true })
    verifyAncestorChain(ancestors, fsImpl)
  } catch (error) {
    recoveryErrors.push(new Error(`Remove descriptor temporary ${temporary}: ${error.message}`, { cause: error }))
  }
  if (primaryError) {
    if (recoveryErrors.length) throw new AggregateError([primaryError, ...recoveryErrors], `Descriptor write and cleanup failed: ${[primaryError, ...recoveryErrors].map(error => error.message).join('; ')}`, { cause: primaryError })
    throw primaryError
  }
  if (recoveryErrors.length) throw new AggregateError(recoveryErrors, `Descriptor cleanup failed: ${recoveryErrors.map(error => error.message).join('; ')}`)
  return value
}

function writeCommittedDescriptor({ repositoryRoot, outputPath, descriptor, decision, expectedMasterSha, expectedDevBaselineSha, expectedDecisionSha256, fsImpl = fs }) {
  if (!decision) throw new Error('Guides assembly decision is required for descriptor promotion')
  requireSha(expectedMasterSha, SHA40, 'Expected masterSha')
  requireSha(expectedDevBaselineSha, SHA40, 'Expected devBaselineSha')
  requireSha(expectedDecisionSha256, SHA256, 'Expected decision SHA-256')
  validateAssemblyDecision(decision, { masterSha: expectedMasterSha, devBaselineSha: expectedDevBaselineSha })
  if (assemblyDecisionSha256(decision) !== expectedDecisionSha256) throw new Error('Assembly decision SHA-256 mismatch')
  validateCommittedDescriptor(descriptor)
  const markerPair = value => value.semanticSourceGraphSha256 === unsupportedSemanticMarkerHash()
    && value.navigationOwnershipSha256 === unsupportedNavigationMarkerHash()
  if (markerPair(decision) || markerPair(descriptor)) throw new Error('Cannot commit a descriptor containing unsupported snapshot schema marker hashes')
  if (decision.reasons.includes('unsupported-snapshot-schema')) throw new Error('Cannot commit a descriptor from an unsupported snapshot schema decision')
  for (const key of ['semanticSourceGraphSha256', 'navigationOwnershipSha256', 'generatorFingerprintSha256']) {
    if (descriptor[key] !== decision[key]) throw new Error(`Descriptor ${key} identity mismatch with assembly decision`)
  }
  if (decision.mode === 'reuse' && (descriptor.saasSidebarSha256 !== decision.baselineSaasSidebarSha256 || descriptor.byocSidebarSha256 !== decision.baselineByocSidebarSha256)) {
    throw new Error('Reuse descriptor sidebar hashes must match the exact baseline decision')
  }
  return atomicWriteJson(repositoryRoot, outputPath, descriptor, fsImpl)
}

function readJsonPath(repositoryRoot, relativePath, label) {
  const fact = readRegularFileFact(repositoryRoot, relativePath, label)
  if (!fact.present || !fact.valid) throw new Error(`${label} must be a regular non-symlink file`)
  try { return JSON.parse(fact.bytes.toString('utf8')) } catch (error) { throw new Error(`${label} must contain valid JSON: ${error.message}`) }
}

function parseFlags(values, required, optional = []) {
  const allowed = new Set([...required, ...optional])
  const parsed = {}
  if (values.length % 2 !== 0) throw new Error('CLI flags require values; positional arguments are forbidden')
  for (let index = 0; index < values.length; index += 2) {
    const flag = values[index], value = values[index + 1]
    if (!flag?.startsWith('--') || !value || /[\0\r\n]/.test(value)) throw new Error(`Invalid CLI argument: ${flag || ''}`)
    const key = flag.slice(2)
    if (!allowed.has(key)) throw new Error(`Unknown CLI flag: ${flag}`)
    if (Object.hasOwn(parsed, key)) throw new Error(`Duplicate CLI flag: ${flag}`)
    parsed[key] = value
  }
  for (const key of required) if (!Object.hasOwn(parsed, key)) throw new Error(`Missing required CLI flag: --${key}`)
  return parsed
}

function main(argv = process.argv.slice(2)) {
  const [operation, ...values] = argv
  if (operation === 'decide') {
    const args = parseFlags(
      values,
      ['repository-root', 'baseline-root', 'candidate-snapshot', 'incremental-plan', 'baseline-descriptor', 'baseline-saas-sidebar', 'baseline-byoc-sidebar', 'master-sha', 'dev-baseline-sha', 'baseline-source-sha', 'table-count', 'output'],
      ['baseline-releases-sidebar'],
    )
    if (!/^(0|[1-9][0-9]*)$/.test(args['table-count'])) throw new Error('--table-count must be a nonnegative decimal integer')
    const decision = decideAssembly({
      repositoryRoot: args['repository-root'],
      baselineRoot: args['baseline-root'],
      candidateSnapshot: readJsonPath(args['repository-root'], args['candidate-snapshot'], 'Candidate snapshot'),
      incrementalPlan: readJsonPath(args['repository-root'], args['incremental-plan'], 'Incremental plan'),
      baselineDescriptorPath: args['baseline-descriptor'],
      baselineSaasSidebarPath: args['baseline-saas-sidebar'],
      baselineByocSidebarPath: args['baseline-byoc-sidebar'],
      ...(args['baseline-releases-sidebar'] ? { baselineReleasesSidebarPath: args['baseline-releases-sidebar'] } : {}),
      masterSha: args['master-sha'], devBaselineSha: args['dev-baseline-sha'], baselineSourceSha: args['baseline-source-sha'],
      tableCount: Number(args['table-count']),
    })
    atomicWriteJson(args['repository-root'], args.output, decision)
    return decision
  }
  if (operation === 'validate-requested') {
    const args = parseFlags(values, ['repository-root', 'requested-plan', 'state-merge-receipt', 'candidate-snapshot'])
    const result = validateRequestedAssemblyInputs({
      plan: readJsonPath(args['repository-root'], args['requested-plan'], 'Requested plan'),
      receipt: readJsonPath(args['repository-root'], args['state-merge-receipt'], 'Requested state-merge receipt'),
      candidateSnapshot: readJsonPath(args['repository-root'], args['candidate-snapshot'], 'Merged candidate snapshot'),
    })
    process.stdout.write(`${JSON.stringify(result)}\n`)
    return result
  }
  if (operation === 'validate-decision') {
    const args = parseFlags(values, ['repository-root', 'input', 'expected-master-sha', 'expected-dev-baseline-sha'])
    return validateAssemblyDecision(readJsonPath(args['repository-root'], args.input, 'Guides assembly decision'), {
      masterSha: args['expected-master-sha'], devBaselineSha: args['expected-dev-baseline-sha'],
    })
  }
  if (operation === 'decision-sha') {
    const args = parseFlags(values, ['repository-root', 'input', 'expected-master-sha', 'expected-dev-baseline-sha'])
    const decision = validateAssemblyDecision(readJsonPath(args['repository-root'], args.input, 'Guides assembly decision'), {
      masterSha: args['expected-master-sha'], devBaselineSha: args['expected-dev-baseline-sha'],
    })
    const sha256 = assemblyDecisionSha256(decision)
    process.stdout.write(`${sha256}\n`)
    return sha256
  }
  if (operation === 'write-descriptor') {
    const args = parseFlags(
      values,
      ['repository-root', 'decision', 'expected-master-sha', 'expected-dev-baseline-sha', 'expected-decision-sha256', 'saas-sidebar', 'byoc-sidebar', 'output'],
      ['releases-sidebar'],
    )
    const decision = validateAssemblyDecision(readJsonPath(args['repository-root'], args.decision, 'Guides assembly decision'), {
      masterSha: args['expected-master-sha'], devBaselineSha: args['expected-dev-baseline-sha'],
    })
    const saas = readRegularFileFact(args['repository-root'], args['saas-sidebar'], 'SaaS sidebar')
    const byoc = readRegularFileFact(args['repository-root'], args['byoc-sidebar'], 'BYOC sidebar')
    if (!saas.valid || !byoc.valid) throw new Error('Descriptor sidebars must be regular non-symlink files')
    let releasesSha256
    if (args['releases-sidebar']) {
      const releases = readRegularFileFact(args['repository-root'], args['releases-sidebar'], 'Releases sidebar')
      if (releases.present) {
        if (!releases.valid) throw new Error('Descriptor releases sidebar must be a regular non-symlink file')
        releasesSha256 = releases.sha256
      }
    }
    return writeCommittedDescriptor({
      repositoryRoot: args['repository-root'], outputPath: args.output, decision,
      expectedMasterSha: args['expected-master-sha'], expectedDevBaselineSha: args['expected-dev-baseline-sha'],
      expectedDecisionSha256: args['expected-decision-sha256'],
      descriptor: {
        schemaVersion: 1,
        semanticSourceGraphSha256: decision.semanticSourceGraphSha256,
        navigationOwnershipSha256: decision.navigationOwnershipSha256,
        generatorFingerprintSha256: decision.generatorFingerprintSha256,
        saasSidebarSha256: saas.sha256,
        byocSidebarSha256: byoc.sha256,
        ...(releasesSha256 ? { releasesSidebarSha256: releasesSha256 } : {}),
      },
    })
  }
  if (operation === 'verify-descriptor') {
    const args = parseFlags(
      values,
      ['repository-root', 'descriptor', 'saas-sidebar', 'byoc-sidebar'],
      ['releases-sidebar'],
    )
    const descriptor = validateCommittedDescriptor(readJsonPath(args['repository-root'], args.descriptor, 'Guides committed descriptor'))
    const saas = readRegularFileFact(args['repository-root'], args['saas-sidebar'], 'SaaS sidebar')
    const byoc = readRegularFileFact(args['repository-root'], args['byoc-sidebar'], 'BYOC sidebar')
    if (!saas.valid || saas.sha256 !== descriptor.saasSidebarSha256) throw new Error('SaaS sidebar hash mismatch')
    if (!byoc.valid || byoc.sha256 !== descriptor.byocSidebarSha256) throw new Error('BYOC sidebar hash mismatch')
    if (Object.hasOwn(descriptor, 'releasesSidebarSha256')) {
      const releasesPath = args['releases-sidebar'] || args['saas-sidebar'].replace(/guides\.sidebar\.js$/, 'releases.sidebar.js')
      const releases = readRegularFileFact(args['repository-root'], releasesPath, 'Releases sidebar')
      if (!releases.valid || releases.sha256 !== descriptor.releasesSidebarSha256) {
        throw new Error('Releases sidebar hash mismatch')
      }
    }
    return descriptor
  }
  if (operation === 'write-result') {
    const args = parseFlags(values, ['repository-root', 'decision', 'expected-master-sha', 'expected-dev-baseline-sha', 'expected-decision-sha256', 'elapsed-milliseconds', 'saas-equal', 'byoc-equal', 'descriptor-verified', 'output'])
    if (!/^(0|[1-9][0-9]*)$/.test(args['elapsed-milliseconds'])) throw new Error('--elapsed-milliseconds must be a nonnegative decimal integer')
    const parseComparison = (value, label) => {
      if (value === 'true') return true
      if (value === 'false') return false
      if (value === 'null') return null
      throw new Error(`${label} must be true, false, or null`)
    }
    const decision = validateAssemblyDecision(readJsonPath(args['repository-root'], args.decision, 'Guides assembly decision'), {
      masterSha: args['expected-master-sha'], devBaselineSha: args['expected-dev-baseline-sha'],
    })
    return writeAssemblyResult({
      repositoryRoot: args['repository-root'], outputPath: args.output, decision,
      expectedMasterSha: args['expected-master-sha'], expectedDevBaselineSha: args['expected-dev-baseline-sha'],
      expectedDecisionSha256: args['expected-decision-sha256'], elapsedMilliseconds: Number(args['elapsed-milliseconds']),
      saasEqual: parseComparison(args['saas-equal'], '--saas-equal'),
      byocEqual: parseComparison(args['byoc-equal'], '--byoc-equal'),
      descriptorVerified: parseComparison(args['descriptor-verified'], '--descriptor-verified'),
    })
  }
  throw new Error('Unknown operation; expected decide, validate-requested, validate-decision, decision-sha, write-descriptor, verify-descriptor, or write-result')
}

if (require.main === module) {
  try { main() } catch (error) { console.error(error.message); process.exitCode = 1 }
}

module.exports = {
  assemblyDecisionSha256,
  validateRequestedAssemblyInputs,
  decideAssembly,
  generatorFingerprint,
  navigationOwnershipProjection,
  semanticSourceProjection,
  validateAssemblyDecision,
  validateAssemblyResult,
  validateCommittedDescriptor,
  writeAssemblyResult,
  writeCommittedDescriptor,
}
