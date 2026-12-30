#!/usr/bin/env node
'use strict'

const crypto = require('node:crypto')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { isDeepStrictEqual } = require('node:util')
const yaml = require('js-yaml')

const { loadTypeScript } = require('../lib/load-typescript')
const { PUBLISH_STATE_PATH, requireSha40, createGuidesStateReader } = require('./master-tooling-sync-guides-state')
const {
  readBaseline, requireProductionOwnership, readPublishStateFromCommit, resolveDiffBase, loadOwnershipContractFromCommit,
} = createGuidesStateReader(git)
const controlPlane = require('./guides-toc-control-plane')
const { generateGuidesSidebars } = require('./generate-guides-sidebars')
const { generateSharedSources } = require('./guides-shared-sources')
const { uploadSharedImages } = require('./guides-shared-images')
const { SharedImageUploader } = require('../../packages/docs-tooling/src/lark/sharedImageUploader')
const sharedPub = require('./guides-shared-publication')
const cloudSources = require('./guides-cloud-sources')
const localizedSources = require('./guides-localized-sources')
const { validateGuidesRenderReadiness } = require('./guides-render-readiness')
const { probeRemoteCandidate } = require('./checkpoint-publication')
const { linkWorkspaceDependencies } = require('./link-workspace-dependencies')
const { validateGuidesSourceSite, sourceContractConfig } = require('../validate-guides-source-contract')
const { validateGuidesSite } = require('../validate-guides-coverage')
const { validateGeneratedSidebarsForSite } = require('../validate-generated-sidebars')
const sharedPagePublication = require('../../packages/docs-tooling/src/lark/sharedPagePublication')
const sharedPageRouting = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
const renderIdentity = require('../../packages/docs-tooling/src/lark/sharedPageRenderIdentity')
const cloudPageBundle = require('../../packages/docs-tooling/src/lark/cloudPageBundle')
const { assertSourceCompleteness, hashSnapshot } = require('../../packages/docs-tooling/src/lark/sourceCompleteness')
const { promoteCandidateSnapshot, writeSnapshot } = require('../../packages/docs-tooling/src/lark/sourceSnapshot')

const {
  DEFAULT_DEV_OWNED_PATHS,
  DEFAULT_MASTER_AUTHORITATIVE_PATHS,
  planGuidesIncrementalPublish,
} = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/toc/core/incremental-plan.ts'),
)
const { resolvePublicationGroupWorkflow } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/workflows/groups.ts'),
)
const { executePublicationGroup } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/workflows/run.ts'),
)
const { decodeGitBlobs } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/toc/adapters/git-blobs.ts'),
)
const { parsePageConfig } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/core/config.ts'),
)
const { parseCloudPageConfig } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/core/config.ts'),
)
const { parseLocalizedPageConfig } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/core/config.ts'),
)
const { englishGuidesPublish } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/core/publish.ts'),
)
const { DOC_HEADING_TAGS } = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-ui/src/shared/utils/docHeadingTags.ts'),
)

const GIT_MAX_BUFFER = 64 * 1024 * 1024

const EN_COMMIT_SUBJECT = 'docs(guides): publish fetched content'
const ZH_COMMIT_SUBJECT = 'docs(guides-zh-CN): publish pure-git guides'
const STATE_ONLY_COMMIT_SUBJECT = 'chore(guides): advance pure-git publish state'

const EN_ROOT_TOKEN = 'Tg6mwbRGDitPQ3kLUQzc44I7nth'
const ZH_ROOT_TOKEN = 'XyeFwdx6kiK9A6kq3yIcLNdEnDd'

const EN_SNAPSHOT_PATH = 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
const ZH_SNAPSHOT_PATH = 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json'
const EN_EFFECTIVE_SNAPSHOT_PATH = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-effective.json'
const SHARED_PUBLICATION_AUTHORITY_PATH = 'generated/en/manifests/shared-pages/guides/_publication.json'
const CLOUD_PUBLICATION_AUTHORITY_PATH = 'generated/en/manifests/cloud-pages/guides/_publication.json'
const LOCALIZED_PUBLICATION_AUTHORITY_PATH = 'generated/zh-CN/manifests/localized-pages/guides/_publication.json'

const SEED_DEV_OWNED_DIRS = Object.freeze([
  'content',
  'generated',
  'packages/docs-tooling/src/lark/meta/assembly',
  'packages/docs-tooling/src/lark/meta/reports',
  'packages/docs-tooling/src/lark/meta/snapshots',
])

const NON_GUIDES_CHECKPOINT_PASSTHROUGHS = new Set([
  'content/en/reference/content-manifest.json',
  'generated/en/manifests/lark-revisions/guides.json',
])

const PUBLICATION_VOLATILE_KEYS = [
  'generated_at',
  'targets_built',
  'source_branch',
  'publish_url',
  'link_check_remote',
]

const LARK_ENV_KEYS = Object.freeze([
  'APP_ID',
  'APP_SECRET',
  'SPACE_ID',
  'FEISHU_HOST',
  'FEISHU_WEB_HOST',
  'FIGMA_API_KEY',
  'MODEL_API_KEY',
])

const STORAGE_CREDENTIAL_KEYS = [
  'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_SESSION_TOKEN',
  'OSS_ACCESS_KEY_ID', 'OSS_ACCESS_KEY_SECRET', 'OSS_SESSION_TOKEN',
]

const activeCleanups = new Set()
let writeProvenancePromise = null

function loadWriteProvenance() {
  if (!writeProvenancePromise) {
    const moduleUrl = pathToFileURL(path.resolve(__dirname, '../build/write-provenance.mjs')).href
    writeProvenancePromise = import(moduleUrl)
  }
  return writeProvenancePromise
}

function stripLarkCredentials(env = process.env, extra = {}) {
  const clean = { ...env }
  for (const key of LARK_ENV_KEYS) delete clean[key]
  for (const key of STORAGE_CREDENTIAL_KEYS) delete clean[key]
  for (const [key, value] of Object.entries(extra)) {
    if (value === undefined || value === null) delete clean[key]
    else clean[key] = String(value)
  }
  return clean
}

function sha256Hex(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function compareCodePoints(left, right) {
  return left < right ? -1 : left > right ? 1 : 0
}

function bounded(value) {
  const text = String(value?.stderr || value?.message || value || 'Unknown pure-Git Guides publish failure')
    .replace(/[\u0000-\u001f\u007f]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  if (text.length <= 5000) return text
  const omitted = text.length - 5000
  return `${text.slice(0, 1000)} ...[truncated ${omitted} chars]... ${text.slice(-4000)}`
}

function makeFailure(code, phase, error, retryable = false) {
  return Object.freeze({
    code,
    phase,
    message: bounded(error),
    retryable,
  })
}

function positiveInteger(value, label, maximum = Number.MAX_SAFE_INTEGER) {
  const number = Number(value)
  if (!Number.isSafeInteger(number) || number < 1 || number > maximum) {
    throw new Error(`${label} must be an integer from 1 to ${maximum}`)
  }
  return number
}

function singleLine(value, label) {
  if (typeof value !== 'string' || !value || value !== value.trim() || /[\0\r\n]/u.test(value)) {
    throw new Error(`${label} must be a non-empty single-line string`)
  }
  return value
}

function realDirectory(value, label) {
  if (typeof value !== 'string' || !value || /[\0\r\n]/u.test(value)) {
    throw new Error(`${label} is required`)
  }
  const canonical = fs.realpathSync(path.resolve(value))
  if (!fs.statSync(canonical).isDirectory()) {
    throw new Error(`${label} must resolve to a directory`)
  }
  return canonical
}

function runCommand(cwd, executable, args, options = {}) {
  const result = spawnSync(executable, args, {
    cwd,
    input: options.input,
    encoding: options.encoding ?? 'utf8',
    env: options.environment || stripLarkCredentials(process.env, { GIT_TERMINAL_PROMPT: '0' }),
    maxBuffer: GIT_MAX_BUFFER,
  })
  if (result.error) throw result.error
  if (!options.allowFailure && result.status !== 0) {
    const stderr = Buffer.isBuffer(result.stderr) ? result.stderr.toString('utf8') : String(result.stderr || '')
    const stdout = Buffer.isBuffer(result.stdout) ? result.stdout.toString('utf8') : String(result.stdout || '')
    const error = new Error(stderr.trim() || stdout.trim() || `${executable} exited ${result.status}`)
    error.status = result.status
    error.stderr = stderr
    error.stdout = stdout
    throw error
  }
  return result
}

function git(cwd, args, options = {}) {
  return runCommand(cwd, 'git', args, options)
}

function defaultPushCandidate({ worktree, remote, branch }) {
  // Never force-push or use --force-with-lease; fast-forward pushes only.
  git(worktree, ['push', remote, `HEAD:refs/heads/${branch}`])
}

function createTemporaryWorktree(repositoryRoot, runnerTemp, prefix, sha) {
  const destination = fs.mkdtempSync(path.join(runnerTemp, prefix))
  fs.rmdirSync(destination)
  git(repositoryRoot, ['worktree', 'add', '--detach', destination, sha])
  return fs.realpathSync(destination)
}

function removeTemporaryWorktree(repositoryRoot, worktree) {
  if (!worktree) return
  git(repositoryRoot, ['worktree', 'remove', '--force', worktree], { allowFailure: true })
  fs.rmSync(worktree, { recursive: true, force: true })
}

function installSignalCleanup() {
  if (installSignalCleanup.installed) return
  installSignalCleanup.installed = true
  for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
    process.on(signal, () => {
      for (const cleanup of [...activeCleanups]) {
        try { cleanup() } catch { /* Best-effort cleanup on termination. */ }
      }
      process.exit(code)
    })
  }
}

function writeAtomicBytes(filePath, bytes) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const nonce = crypto.randomBytes(8).toString('hex')
  const temp = `${filePath}.${process.pid}.${Date.now()}.${nonce}.tmp`
  fs.writeFileSync(temp, bytes, { flag: 'wx' })
  try {
    fs.renameSync(temp, filePath)
  } catch (error) {
    fs.rmSync(temp, { force: true })
    throw error
  }
}

function writeAtomicJson(filePath, value) {
  writeAtomicBytes(filePath, Buffer.from(`${JSON.stringify(value, null, 2)}\n`, 'utf8'))
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null
  const stat = fs.lstatSync(filePath)
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error(`Expected regular non-symlink JSON file: ${filePath}`)
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function stripPublicationVolatile(snapshot) {
  const copy = structuredClone(snapshot)
  for (const key of PUBLICATION_VOLATILE_KEYS) delete copy[key]
  return copy
}

function assertRemoteBaseline(repositoryRoot, remote, branch, expected) {
  const ref = `refs/heads/${branch}`
  const actual = git(repositoryRoot, ['ls-remote', '--refs', '--exit-code', remote, ref]).stdout.trim()
  if (actual !== `${expected}\t${ref}`) {
    throw Object.assign(new Error(`Remote ${branch} changed after validation was planned`), { code: 'TARGET_DRIFT' })
  }
}

function diffChangedPaths(repositoryRoot, baseSha, headSha) {
  if (!baseSha || baseSha === headSha) return []
  const output = git(repositoryRoot, ['diff', '--name-only', '-z', '--no-renames', `${baseSha}..${headSha}`]).stdout
  return output.split('\0').filter(Boolean).sort(compareCodePoints)
}

// A newly added Cloud page can supply a previously missing English target.
// Check every localized source binding, including those under a different ID.
// Missing or malformed entries cannot establish the absence of a dependency.
function independentCloudAdditions(root, head, added, decoder) {
  const prefix = 'localized-docs/zh-CN/guides/pages/'
  const tree = git(root, ['ls-tree', '-r', '-z', head, '--', prefix]).stdout.split('\0')
  if (tree.pop() !== '' || !tree.length) return false
  const pages = new Set()
  const objects = []
  for (const row of tree) {
    const match = /^100644 blob ([0-9a-f]{40})\t(.+)$/u.exec(row)
    if (!match || !match[2].startsWith(prefix)) return false
    const [id, name, extra] = match[2].slice(prefix.length).split('/')
    if (!id || !name || extra !== undefined || added.has(id)) return false
    pages.add(id)
    if (name === 'page.yaml') objects.push({ path: match[2], oid: match[1], id })
  }
  if (objects.length !== pages.size) return false
  const batch = git(root, ['cat-file', '--batch'], {
    input: Buffer.from(objects.map(object => object.oid + '\n').join('')), encoding: 'buffer',
  })
  const blobs = decodeGitBlobs(batch.stdout, objects)
  return objects.every(({ id }, index) => {
    const { config } = parseLocalizedPageConfig(id, decoder.decode(blobs[index].bytes))
    return config && !added.has(config.en_source?.cloud_page)
  })
}

// The path-only planner must assume any English page.yaml could move a
// translation, including one with an unrelated ID. Only the publisher has
// both immutable trees and a verified last-published master watermark.
function refineInheritedPublishPlan(repositoryRoot, baseSha, headSha, changedPaths, plan) {
  if (plan.forceBootstrap || plan.compilerKernelPaths.length || !plan.en.affected ||
      !isDeepStrictEqual(plan.zh.reasons, ['inherited-english-publish']) ||
      !isDeepStrictEqual(plan.changedPaths, changedPaths)) return plan

  const files = plan.guidesPaths.filter(file => /^(?:shared|cloud)-docs\/guides\/pages\/[^/]+\/page\.yaml$/u.test(file))
  if (!files.length) return plan
  try {
    // Reject removals, type changes and incomplete reads. Resolve all
    // blob IDs together so a batch edit costs a constant number of Git calls.
    const raw = git(repositoryRoot, [
      '--literal-pathspecs', 'diff', '--raw', '--no-abbrev', '--no-renames', '-z', baseSha, headSha, '--', ...files,
    ]).stdout.split('\0')
    if (raw.length !== 2 * files.length + 1 || raw.at(-1) !== '') return plan
    const objects = []
    const added = new Set()
    for (const [index, file] of files.entries()) {
      if (raw[index * 2 + 1] !== file) return plan
      const addition = /^:000000 100644 0{40} ([a-f0-9]{40}) A$/u.exec(raw[index * 2])
      if (addition) {
        if (!file.startsWith('cloud-docs/') || !plan.en.tocChanged || plan.en.rebuildAll ||
            plan.en.sharedPages.length || !plan.guidesPaths.includes(file.replace(/page\.yaml$/u, 'source.md'))) return plan
        added.add(file.split('/')[3])
        objects.push({ path: file, oid: addition[1] })
        continue
      }
      const change = /^:100644 100644 ([a-f0-9]{40}) ([a-f0-9]{40}) M$/u.exec(raw[index * 2])
      if (!change || added.size) return plan
      objects.push({ path: file, oid: change[1] }, { path: file, oid: change[2] })
    }
    if (added.size && added.size !== files.length) return plan
    const batch = git(repositoryRoot, ['cat-file', '--batch'], {
      input: Buffer.from(objects.map(object => object.oid + '\n').join('')), encoding: 'buffer',
    })
    const blobs = decodeGitBlobs(batch.stdout, objects)
    const context = { manuals: ['guides', 'guides-byoc'], betaValues: DOC_HEADING_TAGS.filter(tag => tag !== 'BYOC') }
    // Keep the BOM for the YAML parser, just like the publication readers.
    const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
    for (const [index, file] of files.entries()) {
      const parse = file.startsWith('shared-docs/') ? parsePageConfig : parseCloudPageConfig
      const page = file.split('/')[3]
      if (added.size) {
        const config = parse(page, decoder.decode(blobs[index].bytes), context).config
        if (!config || config.publish.length !== 1 || englishGuidesPublish(config).length !== 1) return plan
        continue
      }
      const before = parse(page, decoder.decode(blobs[index * 2].bytes), context).config
      const after = parse(page, decoder.decode(blobs[index * 2 + 1].bytes), context).config
      if (!before || !after || englishGuidesPublish(before).length !== 1 ||
          new Set(before.publish.map(target => target.manual)).size !== before.publish.length ||
          !isDeepStrictEqual({ ...before, metadata: null }, { ...after, metadata: null })) return plan
    }
    if (added.size && !independentCloudAdditions(repositoryRoot, headSha, added, decoder)) return plan
  } catch {
    // A missing object, oversized diff or unreadable config cannot prove reuse.
    return plan
  }
  return Object.freeze({
    ...plan,
    zh: Object.freeze({ ...plan.zh, affected: false, reasons: Object.freeze([]) }),
  })
}

function mirrorDevTreeRespectingMasterAuthoritative({ sourceRoot, targetRoot, relativeRoot, preservedPaths }) {
  const excluded = new Set(preservedPaths || [])
  const srcFiles = collectRegularFiles(sourceRoot, relativeRoot, new Set())
  const resolvedTarget = fs.realpathSync(path.resolve(targetRoot))

  // A missing baseline root is an empty inventory. Overlaying dev without
  // deletions revives retired pages still present in the master checkout.
  const dstFiles = collectRegularFiles(targetRoot, relativeRoot, excluded)
  for (const relPath of dstFiles.keys()) {
    if (srcFiles.has(relPath) || excluded.has(relPath)) continue
    const absTarget = path.resolve(resolvedTarget, relPath)
    if (!absTarget.startsWith(`${resolvedTarget}${path.sep}`)) {
      throw new Error(`Deletion target escapes worktree: ${relPath}`)
    }
    fs.rmSync(absTarget, { force: true })
    pruneEmptyDirsUpTo(path.dirname(absTarget), resolvedTarget)
  }

  for (const [relPath, srcBytes] of srcFiles.entries()) {
    const absTarget = path.resolve(resolvedTarget, relPath)
    if (!absTarget.startsWith(`${resolvedTarget}${path.sep}`)) {
      throw new Error(`Copy target escapes worktree: ${relPath}`)
    }
    if (excluded.has(relPath) && fs.existsSync(absTarget)) continue
    writeAtomicBytes(absTarget, srcBytes)
  }
}

function seedWorktreeFromBaseline(buildWorktree, baselineWorktree, masterAuthoritativePaths = DEFAULT_MASTER_AUTHORITATIVE_PATHS) {
  for (const dir of SEED_DEV_OWNED_DIRS) {
    mirrorDevTreeRespectingMasterAuthoritative({
      sourceRoot: baselineWorktree,
      targetRoot: buildWorktree,
      relativeRoot: dir,
      preservedPaths: masterAuthoritativePaths,
    })
  }
  // Remove any pre-existing effective snapshot copied from baseline reports so
  // cloud-only finalization always starts from the fresh candidate snapshot.
  const staleEffectiveAbs = path.join(buildWorktree, EN_EFFECTIVE_SNAPSHOT_PATH)
  if (fs.existsSync(staleEffectiveAbs)) {
    const stat = fs.lstatSync(staleEffectiveAbs)
    if (stat.isSymbolicLink() || !stat.isFile()) {
      throw new Error(`Refusing to remove non-regular effective snapshot path: ${EN_EFFECTIVE_SNAPSHOT_PATH}`)
    }
    fs.rmSync(staleEffectiveAbs, { force: true })
  }
}

function recomputeTableDigests(snapshot) {
  const recordsByTable = new Map()
  for (const row of snapshot.navigation_records || []) {
    if (!recordsByTable.has(row.table_id)) recordsByTable.set(row.table_id, [])
    recordsByTable.get(row.table_id).push(row)
  }
  snapshot.table_digests = Object.fromEntries(
    [...recordsByTable.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([tableId, tableRecords]) => [tableId, sha256Hex(JSON.stringify(tableRecords))]),
  )
}

function countStatuses(outcomes) {
  const counts = {}
  for (const outcome of outcomes || []) {
    const status = String(outcome?.status || 'unknown')
    counts[status] = (counts[status] || 0) + 1
  }
  return counts
}

function findFallbackOutcomes(outcomes) {
  return (outcomes || []).filter(outcome => outcome?.status === 'fallback')
}

function formatFallbackSummary(kind, fallbacks) {
  return fallbacks
    .map(item => `${kind}:${item.page || item.page_url || item.record_id || 'unknown'} (${item.code || 'FALLBACK'}: ${item.message || item.reason || 'build failed'})`)
    .join('; ')
}

function readSharedSourceConfig(workspace) {
  const filePath = path.join(workspace, 'shared-docs/guides/source.yaml')
  if (!fs.existsSync(filePath)) {
    return { repository: 'https://github.com/milvus-io/milvus-docs.git', track: 'v3.0.x' }
  }
  const parsed = yaml.load(fs.readFileSync(filePath, 'utf8')) || {}
  return {
    repository: String(parsed.repository || 'https://github.com/milvus-io/milvus-docs.git'),
    track: String(parsed.track || 'v3.0.x'),
  }
}

/**
 * Determines whether EN `shared-docs` generation can be safely skipped without
 * requiring an upstream `milvus-docs` checkout. Fail-closed: any mismatch or
 * doubt returns `{ skip: false }` so `generateSharedSources` runs normally.
 */
function canSkipSharedGeneration({
  preparation,
  candidateSnapshot,
  baselineRoot,
  imageBaseUrl = 'https://assets.zilliz.com',
  allowDevPageIndexDrift = false,
  prefetchBaselineSnapshot = false,
}) {
  function verifyBaseline(snapshot, authority) {
    // A blob:none checkout can have today's files but lack the snapshot used
    // to activate them. The evidence reader intentionally forbids lazy fetch.
    // Let Git materialize just that historical path before the normal checks.
    if (prefetchBaselineSnapshot && authority.baseline_snapshot) {
      const prior = requireSha40(authority.dev_commit, 'shared authority dev_commit')
      git(baselineRoot, ['--no-replace-objects', '--no-lazy-fetch', 'merge-base', '--is-ancestor', prior, 'HEAD'])
      git(baselineRoot, ['--no-replace-objects', 'cat-file', '-e', `${prior}:${EN_SNAPSHOT_PATH}`])
    }
    sharedPagePublication.publishedEvidence(baselineRoot, snapshot)
  }

  const inputIds = Object.keys(preparation?.inputs || {}).sort(compareCodePoints)
  const hasErrors = Array.isArray(preparation?.errors) && preparation.errors.length > 0
  const hasRetired = Array.isArray(preparation?.retired) && preparation.retired.length > 0
  const hasLeftovers = Array.isArray(preparation?.leftover_directories) && preparation.leftover_directories.length > 0

  if (!preparation || (inputIds.length === 0 && !hasErrors && !hasRetired && !hasLeftovers)) {
    const authorityPath = path.join(baselineRoot, SHARED_PUBLICATION_AUTHORITY_PATH)
    if (!fs.existsSync(authorityPath)) {
      return {
        skip: true,
        noSharedPages: true,
        reason: preparation ? 'zero-shared-pages' : 'no-shared-preparation',
        outputsByRecordId: new Map(),
        receiptsByRecordId: new Map(),
        preservedSharedPageByRecordId: new Map(),
        previousSnapshot: null,
        baselineAuthority: null,
      }
    }
    const previousSnapshotPath = path.join(baselineRoot, EN_SNAPSHOT_PATH)
    const previousSnapshot = readJsonIfExists(previousSnapshotPath)
    const baselineAuthority = readJsonIfExists(authorityPath)
    if (!previousSnapshot || !baselineAuthority) {
      return { skip: false, noSharedPages: false, reason: 'missing-baseline-snapshot-or-authority' }
    }
    if (
      baselineAuthority.schema_version !== 1 ||
      baselineAuthority.effective_sha256 !== hashSnapshot(previousSnapshot)
    ) {
      return { skip: false, noSharedPages: false, reason: 'baseline-authority-hash-mismatch' }
    }
    if (!Array.isArray(baselineAuthority.active?.pages) || baselineAuthority.active.pages.length > 0) {
      return { skip: false, noSharedPages: false, reason: 'retained-authority-still-has-active-shared-pages' }
    }
    if ((previousSnapshot.records || []).some(row => row.source_kind === 'shared-page')) {
      return { skip: false, noSharedPages: false, reason: 'previous-snapshot-still-has-shared-records' }
    }
    if ((candidateSnapshot?.records || []).some(row => row.source_kind === 'shared-page')) {
      return { skip: false, noSharedPages: false, reason: 'candidate-snapshot-has-shared-records' }
    }
    try {
      verifyBaseline(previousSnapshot, baselineAuthority)
    } catch (error) {
      return { skip: false, noSharedPages: false, reason: `retained-authority-evidence-failed:${error.message}` }
    }
    return {
      skip: true,
      noSharedPages: true,
      reason: 'zero-shared-pages-with-retained-authority',
      outputsByRecordId: new Map(),
      receiptsByRecordId: new Map(),
      preservedSharedPageByRecordId: new Map(),
      previousSnapshot,
      baselineAuthority,
    }
  }
  if (hasErrors || hasRetired || hasLeftovers) {
    return { skip: false, noSharedPages: false, reason: 'shared-errors-or-retirements-present' }
  }

  let baselineActive = null
  try {
    baselineActive = sharedPageRouting.readActiveState(baselineRoot, 'guides')
  } catch {
    return { skip: false, noSharedPages: false, reason: 'unreadable-baseline-active' }
  }
  if (!baselineActive || !Array.isArray(baselineActive.pages)) {
    return { skip: false, noSharedPages: false, reason: 'missing-baseline-active' }
  }

  const activeIds = baselineActive.pages.map(entry => entry.record).sort(compareCodePoints)
  if (JSON.stringify(activeIds) !== JSON.stringify(inputIds)) {
    return { skip: false, noSharedPages: false, reason: 'active-shared-page-set-changed' }
  }

  const previousSnapshotPath = path.join(baselineRoot, EN_SNAPSHOT_PATH)
  const authorityPath = path.join(baselineRoot, SHARED_PUBLICATION_AUTHORITY_PATH)
  const previousSnapshot = readJsonIfExists(previousSnapshotPath)
  const baselineAuthority = readJsonIfExists(authorityPath)
  if (!previousSnapshot || !baselineAuthority) {
    return { skip: false, noSharedPages: false, reason: 'missing-baseline-snapshot-or-authority' }
  }
  if (
    baselineAuthority.schema_version !== 1 ||
    baselineAuthority.effective_sha256 !== hashSnapshot(previousSnapshot)
  ) {
    return { skip: false, noSharedPages: false, reason: 'baseline-authority-hash-mismatch' }
  }

  const stripIdentity = row => {
    const copy = structuredClone(row)
    delete copy.shared_page
    delete copy.output_paths
    return copy
  }
  const stripNavIdentity = row => {
    const copy = structuredClone(row)
    if (copy.shared_page) copy.shared_page = { group: copy.shared_page.group, page: copy.shared_page.page }
    return copy
  }

  const outputsByRecordId = new Map()
  const receiptsByRecordId = new Map()
  const preservedSharedPageByRecordId = new Map()
  const candidateClone = structuredClone(candidateSnapshot)
  let matchedViaDevPageIndexDrift = false

  for (const recordId of inputIds) {
    const input = preparation.inputs[recordId]
    const page = input?.identity?.page
    const activeEntry = baselineActive.pages.find(entry => entry.record === recordId && entry.page === page)
    if (!activeEntry) {
      return { skip: false, noSharedPages: false, reason: `active-entry-mismatch:${recordId}` }
    }
    const previousRecord = (previousSnapshot.records || []).find(row => row.record_id === recordId)
    const candidateRecord = (candidateClone.records || []).find(row => row.record_id === recordId)
    const previousNav = (previousSnapshot.navigation_records || []).find(row => row.record_id === recordId)
    const candidateNav = (candidateClone.navigation_records || []).find(row => row.record_id === recordId)
    if (!previousRecord || !candidateRecord || !previousNav || !candidateNav) {
      return { skip: false, noSharedPages: false, reason: `snapshot-record-missing:${recordId}` }
    }
    if (previousRecord.source_kind !== 'shared-page' || candidateRecord.source_kind !== 'shared-page') {
      return { skip: false, noSharedPages: false, reason: `source-kind-changed:${recordId}` }
    }
    if (JSON.stringify(stripIdentity(candidateRecord)) !== JSON.stringify(stripIdentity(previousRecord))) {
      return { skip: false, noSharedPages: false, reason: `shared-record-metadata-changed:${recordId}` }
    }
    if (JSON.stringify(stripNavIdentity(candidateNav)) !== JSON.stringify(stripNavIdentity(previousNav))) {
      return { skip: false, noSharedPages: false, reason: `shared-navigation-changed:${recordId}` }
    }
    if (!baselineAuthority.regeneration || !baselineAuthority.regeneration[recordId]) {
      return { skip: false, noSharedPages: false, reason: `missing-regeneration-proof:${recordId}` }
    }

    let receipt
    try {
      receipt = sharedPageRouting.readSharedReceipt(baselineRoot, previousRecord.shared_page)
    } catch {
      return { skip: false, noSharedPages: false, reason: `unreadable-baseline-receipt:${recordId}` }
    }
    if (
      Array.isArray(receipt.inputs?.images) &&
      receipt.inputs.images.length > 0 &&
      receipt.inputs?.fetch?.image_base_url !== imageBaseUrl
    ) {
      return { skip: false, noSharedPages: false, reason: `image-base-url-changed:${recordId}` }
    }

    if (JSON.stringify(input.identity) !== JSON.stringify(previousRecord.shared_page)) {
      let onlyDevPageIndexChanged = false
      if (
        allowDevPageIndexDrift &&
        Array.isArray(preparation.dev_files) &&
        Object.hasOwn(receipt.inputs?.fetch || {}, 'active')
      ) {
        const prevProj = renderIdentity.receiptProjection(receipt.inputs, page, 'guides')
        const expectedWithCurrentDev = renderIdentity.renderIdentity({
          ...prevProj,
          devPagePaths: renderIdentity.devMdPaths(preparation.dev_files, 'guides'),
        })
        onlyDevPageIndexChanged = JSON.stringify(input.identity) === JSON.stringify(expectedWithCurrentDev)
      }
      if (!onlyDevPageIndexChanged) {
        return { skip: false, noSharedPages: false, reason: `shared-identity-changed:${recordId}` }
      }
      matchedViaDevPageIndexDrift = true
      preservedSharedPageByRecordId.set(recordId, structuredClone(previousRecord.shared_page))
      candidateRecord.shared_page = structuredClone(previousRecord.shared_page)
      if (candidateNav.shared_page) {
        candidateNav.shared_page = structuredClone(previousRecord.shared_page)
      }
    }

    const outputPaths = []
    for (const output of receipt.outputs || []) {
      const absOutput = path.resolve(baselineRoot, output.path)
      if (!absOutput.startsWith(`${path.resolve(baselineRoot)}${path.sep}`)) {
        return { skip: false, noSharedPages: false, reason: `unsafe-output-path:${recordId}` }
      }
      let stat
      try {
        stat = fs.lstatSync(absOutput)
      } catch {
        return { skip: false, noSharedPages: false, reason: `missing-baseline-output:${output.path}` }
      }
      if (stat.isSymbolicLink() || !stat.isFile()) {
        return { skip: false, noSharedPages: false, reason: `invalid-baseline-output:${output.path}` }
      }
      if (sha256Hex(fs.readFileSync(absOutput)) !== output.sha256) {
        return { skip: false, noSharedPages: false, reason: `baseline-output-digest-mismatch:${output.path}` }
      }
      outputPaths.push(output.path)
    }
    outputPaths.sort(compareCodePoints)
    candidateRecord.output_paths = outputPaths
    outputsByRecordId.set(recordId, outputPaths)
    receiptsByRecordId.set(recordId, receipt)
  }

  if (preservedSharedPageByRecordId.size > 0) {
    recomputeTableDigests(candidateClone)
  }

  // Authenticate baseline publication evidence and every receipt against the candidate projection.
  try {
    verifyBaseline(previousSnapshot, baselineAuthority)
    for (const recordId of inputIds) {
      const candidateRecord = candidateClone.records.find(row => row.record_id === recordId)
      sharedPagePublication.validatePublishedReceipt(receiptsByRecordId.get(recordId), candidateRecord, {
        workspace: baselineRoot,
        snapshot: candidateClone,
      })
    }
  } catch (error) {
    return { skip: false, noSharedPages: false, reason: `baseline-evidence-check-failed:${error.message}` }
  }

  return {
    skip: true,
    noSharedPages: false,
    reason: matchedViaDevPageIndexDrift ? 'baseline-match-dev-page-index-only-drift' : 'baseline-verbatim-match',
    outputsByRecordId,
    receiptsByRecordId,
    preservedSharedPageByRecordId,
    previousSnapshot,
    baselineAuthority,
  }
}

function runSidebarGeneration({ workspace, site, mediaManifestRel, baselineWorktree, masterSha, devBaselineSha, environment }) {
  const sidebarEnv = stripLarkCredentials(environment, {
    ZDOC_SITE: site,
    GUIDES_TOC_SOURCE: 'git',
    DOCS_TOOLING_BASELINE_ROOT: baselineWorktree,
    DOCS_TOOLING_STAGED_ROOT: 'tmp/docs-tooling',
    DOCS_TOOLING_SHARED_MASTER_SHA: masterSha,
    DOCS_TOOLING_SHARED_DEV_SHA: devBaselineSha,
  })
  return generateGuidesSidebars({
    workspace,
    site,
    mediaManifest: mediaManifestRel,
    guidesTocSource: 'git',
    baselineRoot: baselineWorktree,
    stagedRoot: 'tmp/docs-tooling',
    env: sidebarEnv,
    spawnSync(executable, args, spawnOptions) {
      const res = spawnSync(executable, args, {
        ...spawnOptions,
        stdio: ['ignore', 'pipe', 'pipe'],
        encoding: 'utf8',
        maxBuffer: GIT_MAX_BUFFER,
      })
      if (res.status !== 0 && (res.stderr || res.stdout)) {
        const detail = [res.stderr, res.stdout].filter(Boolean).join('\n').trim()
        if (detail) console.error(`[pure-git-guides-sidebars:${site}] ${detail}`)
      }
      return res
    },
  })
}

function freshLoadSidebar(filePath) {
  const resolved = path.resolve(filePath)
  delete require.cache[resolved]
  return require(resolved)
}

// Durations are disjoint within an attempt. Only fixed labels cross this
// boundary. A broken diagnostic sink must not turn a push into a retry.
function attemptTimer(attempt, observe) {
  if (!observe) return () => {}
  let stage, started
  return (next, outcome = 'completed') => {
    if (stage) {
      const elapsedMs = Math.round(performance.now() - started)
      try {
        Promise.resolve(observe({attempt, stage, elapsedMs, outcome})).catch(() => {})
      } catch { /* Publication remains authoritative. */ }
    }
    stage = next
    started = performance.now()
  }
}

function runCallerValidationCommands({ commands, worktree, dependencyRoot, site, environment, timing }) {
  if (!Array.isArray(commands) || commands.length === 0) return
  timing(`validation.${site}.setup`)
  if (dependencyRoot && fs.existsSync(path.join(dependencyRoot, 'node_modules'))) {
    linkWorkspaceDependencies(dependencyRoot, worktree)
  }
  const cleanEnv = stripLarkCredentials(environment, { ZDOC_SITE: site, GH_TOKEN: null, GITHUB_TOKEN: null })
  for (const [index, validationCommand] of commands.entries()) {
    const label = validationCommand.includes(`pnpm build:${site} `) ? 'build'
      : validationCommand.includes('pnpm docs-tooling check-broken-links ') ? 'links' : `check-${index + 1}`
    timing(`validation.${site}.${label}`)
    runCommand(worktree, 'bash', ['-o', 'errexit', '-o', 'nounset', '-o', 'pipefail', '-c', validationCommand], {
      environment: cleanEnv,
    })
  }
}

function stabilizeJsonTimestampIfUnchanged(currentPath, baselinePath, volatileKeys = ['generated_at']) {
  const current = readJsonIfExists(currentPath)
  const baseline = readJsonIfExists(baselinePath)
  if (!current || !baseline) return false
  const strip = obj => {
    const copy = structuredClone(obj)
    for (const key of volatileKeys) delete copy[key]
    return copy
  }
  if (JSON.stringify(strip(current)) !== JSON.stringify(strip(baseline))) return false
  let modified = false
  for (const key of volatileKeys) {
    if (baseline[key] !== undefined && current[key] !== baseline[key]) {
      current[key] = baseline[key]
      modified = true
    }
  }
  if (modified) {
    writeAtomicJson(currentPath, current)
  }
  return modified
}

function preserveUnchangedCloudPublicationAuthority({ buildWorktree, baselineWorktree, cloudResult }) {
  if (!cloudResult || cloudResult.skipped) return false
  const outcomes = cloudResult.bundle?.outcomes || []
  if (outcomes.length === 0 || !outcomes.every(outcome => outcome.status === 'reused')) return false
  const baselinePath = path.join(baselineWorktree, CLOUD_PUBLICATION_AUTHORITY_PATH)
  const currentPath = path.join(buildWorktree, CLOUD_PUBLICATION_AUTHORITY_PATH)
  const baselineAuthority = readJsonIfExists(baselinePath)
  const currentAuthority = readJsonIfExists(currentPath)
  if (!baselineAuthority || !currentAuthority) return false
  if (
    baselineAuthority.cache_eligible === currentAuthority.cache_eligible &&
    JSON.stringify(baselineAuthority.pages) === JSON.stringify(currentAuthority.pages)
  ) {
    writeAtomicBytes(currentPath, fs.readFileSync(baselinePath))
    return true
  }
  return false
}

// The planner still reserves upstream generation for TOC changes. Only an
// append of new Cloud pages can borrow the existing no-upstream path. Check
// the synthesized navigation too: an edit can move or relabel unrelated rows.
function isCloudTocAppend(plan, previous, candidate) {
  if (!plan.tocChanged || plan.rebuildAll || plan.sharedPages.length || !plan.cloudPages.length ||
      !plan.reasons.every(reason => reason === 'toc-en-guides' || reason.startsWith('cloud-page:'))) return false
  const pending = new Set(plan.cloudPages)
  if (pending.size !== plan.cloudPages.length) return false
  const seen = new Set()
  const occupied = new Set(previous.navigation_records.map(row => row.slug))
  let retained = 0
  const comparable = row => {
    const copy = structuredClone(row)
    // These digests include the path index or inputs to the Cloud compiler.
    // Shared identities are checked separately against the pinned receipts.
    if (copy.cloud_page) delete copy.cloud_page.inputs_sha256
    if (copy.shared_page) copy.shared_page = { group: copy.shared_page.group, page: copy.shared_page.page }
    return copy
  }
  for (const row of candidate.navigation_records) {
    if (!row.record_id || seen.has(row.record_id)) return false
    seen.add(row.record_id)
    const old = previous.navigation_records[retained]
    if (old?.record_id === row.record_id) {
      if (!isDeepStrictEqual(comparable(old), comparable(row))) return false
      retained++
    } else if (row.source_kind !== 'cloud-page' || row.placement_type !== 'canonical' ||
        row.cloud_page?.page !== row.slug || occupied.has(row.slug) || !pending.delete(row.slug)) return false
  }
  return retained === previous.navigation_records.length && pending.size === 0
}

// rewrite.ts only consults Cloud slugs after shared and explicit mappings.
// For an already successful render, a strict superset cannot change a link:
// an absent slug would have failed resolution. Prove the old files are still
// byte-identical, and use the renderer's own reader to reject slug collisions.
async function verifyCloudPageIndex({
  baselineRoot, devFiles, previousSnapshot, receiptsByRecordId, baselineAuthority, cloudPages,
}) {
  if (baselineAuthority.cache_eligible !== true || baselineAuthority.fallbacks.length) return false
  const current = new Map(devFiles.map(file => [file.path, file.sha256]))
  const paths = renderIdentity.devMdPaths(devFiles)
  const added = new Set()
  for (const { inputs } of receiptsByRecordId.values()) {
    if (!Object.hasOwn(inputs.fetch, 'active')) return false
    const previous = new Map(inputs.dev.files.map(file => [file.path, file.sha256]))
    const original = renderIdentity.devMdPaths(inputs.dev.files)
    if (!original.length || original.some(file => !previous.get(file) || previous.get(file) !== current.get(file))) return false
    for (const file of paths) if (!previous.has(file)) added.add(file)
  }
  // The Cloud validator checks each listed receipt. Also require coverage of
  // the old snapshot so an omitted page cannot supply an unverified path.
  const published = new Map(cloudPages.map(page => [page.page_url, page]))
  if (published.size !== cloudPages.length) return false
  const owners = new Map()
  for (const row of previousSnapshot.records) {
    if (row.source_kind !== 'cloud-page' || row.placement_type !== 'canonical') continue
    const identity = row.cloud_page
    const page = published.get(identity.page_url)
    if (page?.status !== 'published' || page.page !== identity.page || page.record !== identity.record ||
        !page.inputs_sha256 || page.inputs_sha256 !== identity.inputs_sha256 ||
        !isDeepStrictEqual(page.outputs.map(out => out.path).sort(), [...row.output_paths].sort())) return false
    published.delete(identity.page_url)
    for (const output of page.outputs) {
      if (owners.has(output.path) || current.get(output.path) !== output.sha256) return false
      owners.set(output.path, row.slug)
    }
  }
  if (published.size) return false
  if (!added.size) return true
  const { sharedGroupConfig } = require('../../packages/docs-tooling/src/lark/sharedGroups')
  const { createZdocContentReader } = loadTypeScript(
    path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/adapters/zdoc-content.ts'),
  )
  for (const { contentRoot } of sharedGroupConfig('guides').byManual.values()) {
    if (![...added].some(file => file.startsWith(contentRoot + '/'))) continue
    const reader = createZdocContentReader({ checkout: baselineRoot, manualDirectory: contentRoot })
    for (const page of await reader.listPages()) {
      const file = contentRoot + '/' + page.path
      if (added.has(file) && owners.get(file) === page.slug) added.delete(file)
    }
  }
  return added.size === 0
}

async function checkSharedReuse(options, sitePlan, hasPreparationWork) {
  if (!hasPreparationWork || !sitePlan.needsUpstreamMilvusRepo) {
    return canSkipSharedGeneration({ ...options, allowDevPageIndexDrift: !sitePlan.needsUpstreamMilvusRepo })
  }
  const miss = { skip: false, noSharedPages: false, reason: sitePlan.rebuildAll ? 'rebuild-all' : 'needs-upstream-milvus-repo' }
  try {
    if (!isCloudTocAppend(sitePlan, options.preparation.previous_snapshot, options.candidateSnapshot)) return miss
    const match = canSkipSharedGeneration({ ...options, allowDevPageIndexDrift: true })
    if (!match.skip) return match
    if (!isDeepStrictEqual(match.previousSnapshot, options.preparation.previous_snapshot)) return miss
    const cloud = cloudSources.validateCloudPublication({
      workspace: options.baselineRoot,
      snapshotPath: path.join(options.baselineRoot, EN_SNAPSHOT_PATH),
    })
    if (!cloud.cache_eligible) return miss
    const publication = readJsonIfExists(path.join(options.baselineRoot, CLOUD_PUBLICATION_AUTHORITY_PATH))
    if (await verifyCloudPageIndex({
      ...match, baselineRoot: options.baselineRoot, devFiles: options.preparation.dev_files, cloudPages: publication.pages,
    })) return match
  } catch {
    // This proof is optional. The ordinary generator owns errors and recovery.
  }
  return { ...miss, reason: 'cloud-page-index-unverified' }
}

async function buildAndValidateEnglishSite({
  timing,
  production,
  buildWorktree,
  baselineWorktree,
  masterSha,
  devBaselineSha,
  targetBranch,
  sitePlan,
  milvusRepo,
  prepareMilvusRepo,
  runId,
  imageTimeout,
  enImageBaseUrl,
  environment,
  dependencies,
}) {
  const sourceDirRel = 'packages/docs-tooling/src/lark/meta/sources/guides'
  const snapshotRel = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json'
  const planRel = 'packages/docs-tooling/src/lark/meta/reports/guides-en-incremental-fetch-plan.json'
  const mediaManifestRel = 'packages/docs-tooling/src/lark/meta/media-cache/guides.json'
  const prepPath = path.join(buildWorktree, 'tmp/guides-shared-preparation.json')

  const synth = await controlPlane.synthesizeFetchInputs({
    site: 'en',
    workspace: buildWorktree,
    baselineRoot: baselineWorktree,
    masterSha,
    devBaselineSha,
    sourceDir: sourceDirRel,
    rootToken: EN_ROOT_TOKEN,
    snapshotCandidatePath: snapshotRel,
    incrementalPlanPath: planRel,
    sharedPreparationPath: prepPath,
  })

  const snapshotPath = path.join(buildWorktree, snapshotRel)
  const planPath = path.join(buildWorktree, planRel)
  const candidateSnapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'))
  const fetchPlan = JSON.parse(fs.readFileSync(planPath, 'utf8'))

  timing('en.shared-plan')
  const forceCloudRebuild = Boolean(sitePlan.rebuildAll)
  const forceSharedRebuild = Boolean(sitePlan.rebuildAll && sitePlan.needsUpstreamMilvusRepo)
  const preparation = fs.existsSync(prepPath) ? JSON.parse(fs.readFileSync(prepPath, 'utf8')) : null
  const hasPreparationWork = Boolean(
    preparation &&
      (Object.keys(preparation.inputs || {}).length > 0 ||
        (preparation.errors || []).length > 0 ||
        (preparation.retired || []).length > 0 ||
        (preparation.leftover_directories || []).length > 0),
  )

  const skipCheck = await checkSharedReuse({
    preparation,
    candidateSnapshot,
    baselineRoot: baselineWorktree,
    imageBaseUrl: enImageBaseUrl,
    prefetchBaselineSnapshot: production,
  }, sitePlan, hasPreparationWork)

  let sharedBundle = null
  let sharedSkipped = false
  let sharedRebindContext = null

  if (skipCheck.skip) {
    sharedSkipped = true
    if (!skipCheck.noSharedPages) {
      for (const record of candidateSnapshot.records || []) {
        if (record.source_kind === 'shared-page' && skipCheck.outputsByRecordId.has(record.record_id)) {
          record.output_paths = skipCheck.outputsByRecordId.get(record.record_id)
        }
        if (record.source_kind === 'shared-page' && skipCheck.preservedSharedPageByRecordId?.has(record.record_id)) {
          record.shared_page = structuredClone(skipCheck.preservedSharedPageByRecordId.get(record.record_id))
        }
      }
      if (skipCheck.preservedSharedPageByRecordId?.size > 0) {
        for (const navRow of candidateSnapshot.navigation_records || []) {
          if (navRow.shared_page && skipCheck.preservedSharedPageByRecordId.has(navRow.record_id)) {
            navRow.shared_page = structuredClone(skipCheck.preservedSharedPageByRecordId.get(navRow.record_id))
          }
        }
        recomputeTableDigests(candidateSnapshot)
      }
      writeAtomicJson(snapshotPath, candidateSnapshot)
    }
    if (skipCheck.baselineAuthority) {
      sharedRebindContext = {
        previousSnapshot: skipCheck.previousSnapshot,
        baselineAuthority: skipCheck.baselineAuthority,
        receiptsByRecordId: skipCheck.receiptsByRecordId || new Map(),
      }
    }
  } else if (hasPreparationWork) {
    if (!milvusRepo && prepareMilvusRepo) {
      milvusRepo = realDirectory(prepareMilvusRepo(), 'prepared milvusRepo')
    }
    if (!milvusRepo) {
      const error = new Error(
        `Upstream milvus-docs repository (--milvus-repo) is required for EN shared-docs build (reason: ${skipCheck.reason})`,
      )
      error.code = 'MISSING_MILVUS_REPO'
      throw error
    }
    const sourceConfig = readSharedSourceConfig(buildWorktree)
    const scratch = path.join(buildWorktree, 'tmp/shared-scratch')
    fs.mkdirSync(scratch, { recursive: true })
    timing('en.shared-generate')
    sharedBundle = await generateSharedSources(
      {
        preparation,
        upstreamStatus: dependencies.upstreamStatus || {
          schema_version: 1,
          status: 'ready',
          repository: sourceConfig.repository,
          track: sourceConfig.track,
        },
        repositoryRoot: buildWorktree,
        baselineRoot: baselineWorktree,
        repo: milvusRepo,
        sourceDir: path.join(buildWorktree, sourceDirRel),
        candidate: candidateSnapshot,
        plan: fetchPlan,
        rootToken: EN_ROOT_TOKEN,
        out: path.join(buildWorktree, 'tmp/docs-tooling/en/shared-pages/guides'),
        scratch,
        runId: String(runId),
        imageTimeout,
        imageBaseUrl: enImageBaseUrl,
        group: 'guides',
        forceRebuild: forceSharedRebuild,
      },
      {
        ...(dependencies.assertToolIdentity ? { assertToolIdentity: dependencies.assertToolIdentity } : {}),
        ...(dependencies.sharedDependencies || {}),
      },
    )
    const sharedFallbacks = findFallbackOutcomes(sharedBundle?.outcomes)
    if (sharedFallbacks.length > 0) {
      const error = new Error(
        `Pure-Git EN publish aborted fail-closed due to shared-docs fallback: ${formatFallbackSummary('shared', sharedFallbacks)}`,
      )
      error.code = 'GUIDES_FALLBACK_ABORT'
      throw error
    }
    writeAtomicJson(snapshotPath, candidateSnapshot)
    writeAtomicJson(planPath, fetchPlan)
  } else {
    throw new Error(
      `Retained shared publication authority could not be authenticated with zero active shared pages (reason: ${skipCheck.reason})`,
    )
  }

  const previousEnSnapshotPath = path.join(baselineWorktree, EN_SNAPSHOT_PATH)
  timing('en.cloud-generate')
  const cloudResult = await cloudSources.generateCloudSources({
    workspace: buildWorktree,
    baselineRoot: baselineWorktree,
    masterSha,
    devBaselineSha,
    snapshotPath,
    previousSnapshotPath: fs.existsSync(previousEnSnapshotPath) ? previousEnSnapshotPath : null,
    outDir: path.join(buildWorktree, 'tmp/docs-tooling/en/cloud-pages/guides'),
    runId: String(runId),
    forceRebuild: forceCloudRebuild,
    ...(dependencies.buildCloudPageFn ? { buildPageFn: dependencies.buildCloudPageFn } : {}),
  })
  const cloudFallbacks = findFallbackOutcomes(cloudResult?.bundle?.outcomes)
  if (cloudFallbacks.length > 0) {
    const error = new Error(
      `Pure-Git EN publish aborted fail-closed due to cloud-docs fallback: ${formatFallbackSummary('cloud', cloudFallbacks)}`,
    )
    error.code = 'GUIDES_FALLBACK_ABORT'
    throw error
  }

  timing('en.assembly')
  // Write empty valid media manifest (pure-Git mode has 0 Feishu media refs)
  writeAtomicJson(path.join(buildWorktree, mediaManifestRel), { schemaVersion: 1, entries: [] })

  if (sharedRebindContext && sharedRebindContext.receiptsByRecordId.size > 0) {
    let completenessSnapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'))
    let cloudReceiptsByPageUrl
    const authenticatedFallbackIds = new Set()
    const cloudBundlePath = path.join(buildWorktree, cloudPageBundle.ROOT)
    if (fs.existsSync(cloudBundlePath)) {
      const cloudHandoff = cloudPageBundle.loadBundle(cloudBundlePath)
      const cloudCompleteness = cloudPageBundle.completenessInputsForSnapshot(cloudHandoff, completenessSnapshot)
      completenessSnapshot = cloudCompleteness.snapshot
      cloudReceiptsByPageUrl = cloudCompleteness.cloudReceiptsByPageUrl
      for (const id of cloudCompleteness.authenticatedFallbackIds) authenticatedFallbackIds.add(id)
    }
    const completeness = assertSourceCompleteness({
      manual: 'guides',
      buildEnv: 'uat',
      rootToken: EN_ROOT_TOKEN,
      sourceDir: path.join(buildWorktree, sourceDirRel),
      snapshot: completenessSnapshot,
      sharedReceiptsByRecordId: sharedRebindContext.receiptsByRecordId,
      cloudReceiptsByPageUrl,
      authenticatedFallbackIds,
    })
    if (!completeness.complete) {
      throw new Error('EN Guides render readiness check failed (baseline shared reuse)')
    }
  } else {
    const readiness = validateGuidesRenderReadiness({
      workspace: buildWorktree,
      site: 'en',
      snapshotPath,
    })
    if (!readiness.complete) {
      throw new Error('EN Guides render readiness check failed')
    }
  }

  const prevCwd = process.cwd()
  process.chdir(buildWorktree)
  try {
    // 1. Seed baseline publication stage
    await executePublicationGroup(
      { site: 'en', group: 'guides', stage: 'fetch' },
      {
        repositoryRoot: buildWorktree,
        environment: stripLarkCredentials(environment, {
          ZDOC_SITE: 'en',
          DOCS_TOOLING_GUIDES_STAGE: 'baseline',
          DOCS_TOOLING_BASELINE_ROOT: baselineWorktree,
        }),
      },
    )

    // 2. Stage shared and cloud outputs BEFORE sidebar generation
    if (!sharedSkipped && sharedBundle) {
      sharedPub.stageSharedOutputs({
        workspace: buildWorktree,
        masterSha,
        devBaselineSha,
      })
    }
    if (!cloudResult.skipped) {
      cloudSources.stageCloudOutputs({
        workspace: buildWorktree,
        masterSha,
        devBaselineSha,
      })
    }

    // 3. Generate Guides sidebars purely from Git TOC
    runSidebarGeneration({
      workspace: buildWorktree,
      site: 'en',
      mediaManifestRel,
      baselineWorktree,
      masterSha,
      devBaselineSha,
      environment,
    })

    // 4. Validate and publish assembled stage
    await executePublicationGroup(
      { site: 'en', group: 'guides', stage: 'validate' },
      {
        repositoryRoot: buildWorktree,
        environment: stripLarkCredentials(environment, {
          ZDOC_SITE: 'en',
          DOCS_TOOLING_GUIDES_STAGE: 'assembled',
        }),
      },
    )
    await executePublicationGroup(
      { site: 'en', group: 'guides', stage: 'publish' },
      {
        repositoryRoot: buildWorktree,
        environment: stripLarkCredentials(environment, {
          ZDOC_SITE: 'en',
          DOCS_TOOLING_GUIDES_STAGE: 'assembled',
        }),
      },
    )

    // 5. Finalize receipts, active registries, and promoted snapshot
    const hasSharedBundleDir = !sharedSkipped && sharedBundle && fs.existsSync(path.join(buildWorktree, 'tmp/docs-tooling/en/shared-pages/guides'))
    if (hasSharedBundleDir) {
      await sharedPub.main([
        '--operation', 'finalize',
        '--workspace', buildWorktree,
        '--candidate', snapshotRel,
        '--master-sha', masterSha,
        '--dev-baseline-sha', devBaselineSha,
      ])
    }
    if (!cloudResult.skipped) {
      cloudSources.finalizeCloudPublication({
        workspace: buildWorktree,
        candidatePath: snapshotPath,
        masterSha,
        devBaselineSha,
      })
      if (!forceCloudRebuild) {
        preserveUnchangedCloudPublicationAuthority({
          buildWorktree,
          baselineWorktree,
          cloudResult,
        })
      }
    }

    const promotedSnapshotAbs = path.join(buildWorktree, EN_SNAPSHOT_PATH)
    if (hasSharedBundleDir) {
      await sharedPub.main([
        '--operation', 'promote',
        '--workspace', buildWorktree,
        '--source-dir', sourceDirRel,
        '--source-branch', targetBranch,
        '--output', EN_SNAPSHOT_PATH,
      ])
    } else {
      const effectivePath = path.join(buildWorktree, EN_EFFECTIVE_SNAPSHOT_PATH)
      const baseSnapshotPath = fs.existsSync(effectivePath) ? effectivePath : snapshotPath
      const effective = JSON.parse(fs.readFileSync(baseSnapshotPath, 'utf8'))
      const promoted = promoteCandidateSnapshot(effective, {
        manual: 'guides',
        buildEnv: 'uat',
        allowEmptySharedEffective: true,
        sourceDir: sourceDirRel,
        targetsBuilt: ['zilliz.saas', 'zilliz.paas'],
        sourceBranch: targetBranch,
        publishUrl: 'https://docs.cloud-uat3.zilliz.com',
        linkCheckRemote: 'https://docs.zilliz.com',
      })
      const previousPromoted = readJsonIfExists(previousEnSnapshotPath)
      if (
        typeof previousPromoted?.generated_at === 'string' &&
        hashSnapshot(stripPublicationVolatile(promoted)) === hashSnapshot(stripPublicationVolatile(previousPromoted))
      ) {
        promoted.generated_at = previousPromoted.generated_at
      }
      writeSnapshot(promotedSnapshotAbs, promoted)
      if (sharedRebindContext) {
        const authorityAbs = path.join(buildWorktree, SHARED_PUBLICATION_AUTHORITY_PATH)
        const authority = JSON.parse(fs.readFileSync(authorityAbs, 'utf8'))
        const expectedPrevHash = hashSnapshot(sharedRebindContext.previousSnapshot)
        if (authority.schema_version !== 1 || authority.effective_sha256 !== expectedPrevHash) {
          throw new Error('Shared publication authority mismatch prior to promoted snapshot rebind')
        }
        const nextHash = hashSnapshot(promoted)
        if (authority.effective_sha256 !== nextHash) {
          authority.effective_sha256 = nextHash
          writeAtomicJson(authorityAbs, authority)
        }
      }
    }

    // Stabilize plan timestamp when nothing in the plan changed so zero-output rounds compose cleanly.
    stabilizeJsonTimestampIfUnchanged(planPath, path.join(baselineWorktree, planRel), ['generated_at'])

    // 6. Validate source contract, coverage, generated sidebars, and publication authorities
    const promotedSnapshot = JSON.parse(fs.readFileSync(promotedSnapshotAbs, 'utf8'))
    if (sharedRebindContext || hasSharedBundleDir) {
      sharedPagePublication.publishedEvidence(buildWorktree, promotedSnapshot)
    }
    cloudSources.validateCloudPublication({
      workspace: buildWorktree,
      snapshotPath: promotedSnapshotAbs,
    })

    const contractConfig = {
      ...sourceContractConfig('en'),
      snapshotPath: promotedSnapshotAbs,
    }
    validateGuidesSourceSite({
      site: 'en',
      config: contractConfig,
      loadSidebar: freshLoadSidebar,
    })
    validateGuidesSite({
      site: 'en',
      loadSidebar: freshLoadSidebar,
    })
    validateGeneratedSidebarsForSite({ site: 'en', cwd: buildWorktree })

    return {
      site: 'en',
      tocTreeSha256: synth.tocTreeSha256,
      sharedSkipped,
      sharedSkipReason: skipCheck.reason,
      sharedOutcomes: countStatuses(sharedBundle?.outcomes),
      cloudOutcomes: countStatuses(cloudResult?.bundle?.outcomes),
      sharedBundle,
      cloudResult,
    }
  } finally {
    process.chdir(prevCwd)
  }
}

async function buildAndValidateChineseSite({
  buildWorktree,
  baselineWorktree,
  masterSha,
  devBaselineSha,
  targetBranch,
  sitePlan,
  runId,
  zhImageBaseUrl,
  environment,
  dependencies,
}) {
  const sourceDirRel = 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN'
  const snapshotRel = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json'
  const planRel = 'packages/docs-tooling/src/lark/meta/reports/guides-zh-CN-incremental-fetch-plan.json'
  const mediaManifestRel = 'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json'
  const localizedOutRel = 'tmp/docs-tooling/zh-CN/localized-pages/guides'

  const synth = await controlPlane.synthesizeFetchInputs({
    site: 'zh-CN',
    workspace: buildWorktree,
    baselineRoot: baselineWorktree,
    masterSha,
    devBaselineSha,
    sourceDir: sourceDirRel,
    rootToken: ZH_ROOT_TOKEN,
    snapshotCandidatePath: snapshotRel,
    incrementalPlanPath: planRel,
    sharedPreparationPath: null,
  })

  const snapshotPath = path.join(buildWorktree, snapshotRel)
  const localizedOutAbs = path.join(buildWorktree, localizedOutRel)
  const previousZhSnapshotPath = path.join(baselineWorktree, ZH_SNAPSHOT_PATH)

  const localizedArgs = [
    '--operation', 'generate',
    '--workspace', buildWorktree,
    '--baseline', baselineWorktree,
    '--master-sha', masterSha,
    '--dev-baseline-sha', devBaselineSha,
    '--snapshot', snapshotPath,
    '--out', localizedOutAbs,
    '--run-id', String(runId),
    '--image-base-url', zhImageBaseUrl,
  ]
  if (fs.existsSync(previousZhSnapshotPath)) {
    localizedArgs.push('--previous-snapshot', ZH_SNAPSHOT_PATH)
  }
  if (sitePlan?.rebuildAll) {
    localizedArgs.push('--force-rebuild')
  }
  await localizedSources.main(localizedArgs)

  let localizedBundle = null
  if (fs.existsSync(localizedOutAbs)) {
    localizedBundle = localizedSources.loadLocalizedBundle(localizedOutAbs, {
      masterSha,
      devBaselineSha,
    })
    const localizedFallbacks = findFallbackOutcomes(localizedBundle?.bundle?.outcomes)
    if (localizedFallbacks.length > 0) {
      const error = new Error(
        `Pure-Git zh-CN publish aborted fail-closed due to localized-docs fallback: ${formatFallbackSummary('localized', localizedFallbacks)}`,
      )
      error.code = 'GUIDES_FALLBACK_ABORT'
      throw error
    }
    if (Array.isArray(localizedBundle?.bundle?.errors) && localizedBundle.bundle.errors.length > 0) {
      const error = new Error(
        `Pure-Git zh-CN publish aborted fail-closed due to localized-docs routing errors: ${localizedBundle.bundle.errors.map(e => `${e.code}:${e.message}`).join('; ')}`,
      )
      error.code = 'GUIDES_FALLBACK_ABORT'
      throw error
    }
  }

  writeAtomicJson(path.join(buildWorktree, mediaManifestRel), { schemaVersion: 1, entries: [] })

  const readiness = validateGuidesRenderReadiness({
    workspace: buildWorktree,
    site: 'zh-CN',
    snapshotPath,
  })
  if (!readiness.complete) {
    throw new Error('zh-CN Guides render readiness check failed')
  }

  const zhValidatorDep = {
    aliyunOssValidator: dependencies.aliyunOssValidator ??
      (await import('../../packages/docs-tooling/providers/aliyun-oss-validator.mjs'))
        .createAliyunOssValidator({ environment: { IMAGE_BED_URL: zhImageBaseUrl } }),
  }

  const prevCwd = process.cwd()
  process.chdir(buildWorktree)
  try {
    // 1. Seed baseline publication stage
    await executePublicationGroup(
      { site: 'zh-CN', group: 'guides', stage: 'fetch' },
      {
        repositoryRoot: buildWorktree,
        environment: stripLarkCredentials(environment, {
          ZDOC_SITE: 'zh-CN',
          DOCS_TOOLING_GUIDES_STAGE: 'baseline',
          DOCS_TOOLING_BASELINE_ROOT: baselineWorktree,
        }),
      },
    )

    // 2. Stage localized outputs BEFORE sidebar generation
    if (localizedBundle) {
      localizedSources.stageLocalizedOutputs({
        workspace: buildWorktree,
        masterSha,
        devBaselineSha,
      })
    }

    // 3. Generate sidebars (guides, guides-byoc, tools, releases) purely from Git TOC
    runSidebarGeneration({
      workspace: buildWorktree,
      site: 'zh-CN',
      mediaManifestRel,
      baselineWorktree,
      masterSha,
      devBaselineSha,
      environment,
    })

    // Match _assemble-guides.yml before validation seals the staged manifest.
    const { backfillCodeRules } = loadTypeScript(
      path.resolve(__dirname, '../../packages/docs-tooling/src/localized-docs/commands/backfill-code-rules.ts'),
    )
    for (const [group, manual] of [['guides', 'guides'], ['guides-byoc', 'byoc']]) {
      const root = path.join(buildWorktree, 'tmp/docs-tooling/zh-CN', group, 'content/zh-CN')
      if (!fs.statSync(path.join(root, manual)).isDirectory()) throw new Error(`Missing Chinese stage: ${manual}`)
      await backfillCodeRules(root, [manual], true)
    }

    // 4. Validate and publish assembled stage
    await executePublicationGroup(
      { site: 'zh-CN', group: 'guides', stage: 'validate' },
      {
        repositoryRoot: buildWorktree,
        ...zhValidatorDep,
        environment: stripLarkCredentials(environment, {
          ZDOC_SITE: 'zh-CN',
          DOCS_TOOLING_GUIDES_STAGE: 'assembled',
        }),
      },
    )
    await executePublicationGroup(
      { site: 'zh-CN', group: 'guides', stage: 'publish' },
      {
        repositoryRoot: buildWorktree,
        ...zhValidatorDep,
        environment: stripLarkCredentials(environment, {
          ZDOC_SITE: 'zh-CN',
          DOCS_TOOLING_GUIDES_STAGE: 'assembled',
        }),
      },
    )

    // 5. Finalize receipts, active registry, publication manifest, and promote snapshot
    const promotedSnapshotAbs = path.join(buildWorktree, ZH_SNAPSHOT_PATH)
    if (localizedBundle) {
      await localizedSources.main([
        '--operation', 'finalize',
        '--workspace', buildWorktree,
        '--candidate', snapshotPath,
        '--master-sha', masterSha,
        '--dev-baseline-sha', devBaselineSha,
      ])
      localizedSources.promoteLocalizedSnapshot({
        workspace: buildWorktree,
        outputPath: ZH_SNAPSHOT_PATH,
        sourceDir: sourceDirRel,
        sourceBranch: targetBranch,
      })
      const previousPromoted = readJsonIfExists(previousZhSnapshotPath)
      const currentPromoted = readJsonIfExists(promotedSnapshotAbs)
      if (
        currentPromoted &&
        typeof previousPromoted?.generated_at === 'string' &&
        hashSnapshot(stripPublicationVolatile(currentPromoted)) === hashSnapshot(stripPublicationVolatile(previousPromoted))
      ) {
        currentPromoted.generated_at = previousPromoted.generated_at
        writeSnapshot(promotedSnapshotAbs, currentPromoted)
        const authorityAbs = path.join(buildWorktree, LOCALIZED_PUBLICATION_AUTHORITY_PATH)
        const authority = readJsonIfExists(authorityAbs)
        if (authority) {
          authority.effective_sha256 = hashSnapshot(currentPromoted)
          writeAtomicJson(authorityAbs, authority)
        }
      }
      localizedSources.validateLocalizedPublication({
        workspace: buildWorktree,
        snapshotPath: promotedSnapshotAbs,
      })
    } else {
      const candidate = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'))
      const promoted = promoteCandidateSnapshot(candidate, {
        manual: 'guides',
        buildEnv: 'uat',
        allowEmptySharedEffective: true,
        sourceDir: sourceDirRel,
        targetsBuilt: ['zilliz.saas', 'zilliz.paas'],
        sourceBranch: targetBranch,
        publishUrl: 'https://docs.cloud-uat3.zilliz.com.cn',
        linkCheckRemote: 'https://docs.zilliz.com.cn',
      })
      writeSnapshot(promotedSnapshotAbs, promoted)
    }

    // 6. Validate source contract, coverage, and generated sidebars
    const contractConfig = {
      ...sourceContractConfig('zh-CN'),
      snapshotPath: promotedSnapshotAbs,
    }
    validateGuidesSourceSite({
      site: 'zh-CN',
      config: contractConfig,
      loadSidebar: freshLoadSidebar,
    })
    validateGuidesSite({
      site: 'zh-CN',
      loadSidebar: freshLoadSidebar,
    })
    validateGeneratedSidebarsForSite({ site: 'zh-CN', cwd: buildWorktree })

    return {
      site: 'zh-CN',
      tocTreeSha256: synth.tocTreeSha256,
      localizedOutcomes: countStatuses(localizedBundle?.bundle?.outcomes),
      localizedBundle,
    }
  } finally {
    process.chdir(prevCwd)
  }
}

function resolveSiteManagedCheckpointConfig(site) {
  const workflow = resolvePublicationGroupWorkflow(site, 'guides')
  const excluded = new Set([...workflow.preservedPaths, ...workflow.externallyOwnedPaths])
  const managedPaths = workflow.checkpointPaths.filter(
    entry => !excluded.has(entry) && !NON_GUIDES_CHECKPOINT_PASSTHROUGHS.has(entry),
  )
  return { workflow, excluded, managedPaths }
}

function pathMatchesRoot(filePath, root) {
  return filePath === root || filePath.startsWith(`${root}/`)
}

function collectRegularFiles(rootDir, relativeRoot, excluded) {
  const result = new Map()
  const resolvedRoot = fs.realpathSync(path.resolve(rootDir))
  const startAbs = path.resolve(resolvedRoot, relativeRoot)
  if (!startAbs.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Path escapes worktree root: ${relativeRoot}`)
  }
  if (!fs.existsSync(startAbs)) return result
  const stat = fs.lstatSync(startAbs)
  if (stat.isSymbolicLink()) {
    throw new Error(`Symbolic link forbidden in publication tree: ${relativeRoot}`)
  }
  if (stat.isFile()) {
    if (!excluded.has(relativeRoot)) {
      result.set(relativeRoot, fs.readFileSync(startAbs))
    }
    return result
  }
  if (!stat.isDirectory()) return result

  const visit = (absDir, relDir) => {
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true }).sort((a, b) => compareCodePoints(a.name, b.name))) {
      const relChild = `${relDir}/${entry.name}`
      if (excluded.has(relChild)) continue
      const absChild = path.join(absDir, entry.name)
      const childStat = fs.lstatSync(absChild)
      if (childStat.isSymbolicLink()) {
        throw new Error(`Symbolic link forbidden in publication tree: ${relChild}`)
      }
      if (childStat.isDirectory()) {
        visit(absChild, relChild)
      } else if (childStat.isFile()) {
        result.set(relChild, fs.readFileSync(absChild))
      }
    }
  }
  visit(startAbs, relativeRoot)
  return result
}

function siteHasOutputDelta({ site, sourceRoot, baselineRoot }) {
  const { excluded, managedPaths } = resolveSiteManagedCheckpointConfig(site)
  for (const managedPath of managedPaths) {
    const srcFiles = collectRegularFiles(sourceRoot, managedPath, excluded)
    const dstFiles = collectRegularFiles(baselineRoot, managedPath, excluded)
    if (srcFiles.size !== dstFiles.size) return true
    for (const [relPath, srcBytes] of srcFiles.entries()) {
      const dstBytes = dstFiles.get(relPath)
      if (!dstBytes || !srcBytes.equals(dstBytes)) return true
    }
  }
  return false
}

function pruneEmptyDirsUpTo(dirPath, stopDir) {
  let cursor = path.resolve(dirPath)
  const stop = path.resolve(stopDir)
  while (cursor !== stop && cursor.startsWith(`${stop}${path.sep}`)) {
    if (!fs.existsSync(cursor)) break
    if (fs.readdirSync(cursor).length > 0) break
    fs.rmdirSync(cursor)
    cursor = path.dirname(cursor)
  }
}

function mirrorAndStageSiteOutputs({ site, sourceRoot, publicationWorktree }) {
  const { excluded, managedPaths } = resolveSiteManagedCheckpointConfig(site)
  const resolvedTarget = fs.realpathSync(path.resolve(publicationWorktree))

  for (const managedPath of managedPaths) {
    const srcFiles = collectRegularFiles(sourceRoot, managedPath, excluded)
    const dstFiles = collectRegularFiles(publicationWorktree, managedPath, excluded)

    // Remove deleted files in targetRoot (never removing excluded paths)
    for (const relPath of dstFiles.keys()) {
      if (srcFiles.has(relPath) || excluded.has(relPath)) continue
      const absTarget = path.resolve(resolvedTarget, relPath)
      if (!absTarget.startsWith(`${resolvedTarget}${path.sep}`)) {
        throw new Error(`Deletion target escapes publication worktree: ${relPath}`)
      }
      fs.rmSync(absTarget, { force: true })
      pruneEmptyDirsUpTo(path.dirname(absTarget), resolvedTarget)
    }

    // Write added/updated files in targetRoot (never overwriting excluded paths)
    for (const [relPath, srcBytes] of srcFiles.entries()) {
      if (excluded.has(relPath)) continue
      const dstBytes = dstFiles.get(relPath)
      if (dstBytes && srcBytes.equals(dstBytes)) continue
      const absTarget = path.resolve(resolvedTarget, relPath)
      if (!absTarget.startsWith(`${resolvedTarget}${path.sep}`)) {
        throw new Error(`Write target escapes publication worktree: ${relPath}`)
      }
      writeAtomicBytes(absTarget, srcBytes)
    }
  }

  // Stage ONLY managed paths that exist on disk or in the git index
  const positivePathspecs = []
  for (const managedPath of managedPaths) {
    const absTarget = path.join(resolvedTarget, managedPath)
    const existsOnDisk = fs.existsSync(absTarget)
    const trackedInGit = git(publicationWorktree, ['ls-files', '--', managedPath]).stdout.trim().length > 0
    if (existsOnDisk || trackedInGit) {
      positivePathspecs.push(managedPath)
    }
  }

  if (positivePathspecs.length > 0) {
    const stagePathspecs = [...positivePathspecs, ...[...excluded].map(excludedPath => `:!${excludedPath}`)]
    git(publicationWorktree, ['add', '-A', '--', ...stagePathspecs])
  }

  const staged = git(publicationWorktree, ['diff', '--cached', '--name-only', '-z']).stdout
    .split('\0')
    .filter(Boolean)
    .sort(compareCodePoints)

  // Fail-closed verification that staging respected ownership boundaries
  for (const stagedPath of staged) {
    if (excluded.has(stagedPath)) {
      throw new Error(`Refusing to stage preserved/externally-owned path in ${site} Guides commit: ${stagedPath}`)
    }
    const allowed = managedPaths.some(root => pathMatchesRoot(stagedPath, root))
    if (!allowed) {
      throw new Error(`Refusing to stage out-of-scope path in ${site} Guides commit: ${stagedPath}`)
    }
  }

  return {
    stagedFiles: staged,
    hasDelta: staged.length > 0,
  }
}

async function refreshLocalizationInputInventory(publicationWorktree) {
  const { localizationInputInventoryFile, localizationInputInventoryPaths } = await loadWriteProvenance()
  const paths = localizationInputInventoryPaths(publicationWorktree)
  const expectedBytes = `${JSON.stringify({ schemaVersion: 1, paths }, null, 2)}\n`
  const outputPath = path.join(publicationWorktree, localizationInputInventoryFile)
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  const previousBytes = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf8') : null
  if (previousBytes !== expectedBytes) {
    writeAtomicBytes(outputPath, Buffer.from(expectedBytes, 'utf8'))
  }
  git(publicationWorktree, ['add', '--', localizationInputInventoryFile])

  // Verify exact parity after staging (matches `pnpm check:localization-input-inventory`)
  const verifiedPaths = localizationInputInventoryPaths(publicationWorktree)
  const verifiedBytes = `${JSON.stringify({ schemaVersion: 1, paths: verifiedPaths }, null, 2)}\n`
  const actualBytes = fs.readFileSync(outputPath, 'utf8')
  if (actualBytes !== verifiedBytes) {
    throw new Error('Localization input inventory verification failed after staging')
  }
  return {
    path: localizationInputInventoryFile,
    changed: previousBytes !== expectedBytes,
    count: verifiedPaths.length,
  }
}

async function hydrateValidationWorktree({
  validationWorktree,
  publicationWorktree,
  devOwnedPaths,
  masterAuthoritativePaths,
  authorName,
  authorEmail,
}) {
  const { localizationInputInventoryFile } = await loadWriteProvenance()
  const resolvedValidation = fs.realpathSync(path.resolve(validationWorktree))
  const resolvedPublication = fs.realpathSync(path.resolve(publicationWorktree))
  const preservedSet = new Set(masterAuthoritativePaths || DEFAULT_MASTER_AUTHORITATIVE_PATHS)
  const devRoots = Array.isArray(devOwnedPaths) && devOwnedPaths.length > 0 ? devOwnedPaths : DEFAULT_DEV_OWNED_PATHS

  for (const devPath of devRoots) {
    const srcAbs = path.join(resolvedPublication, devPath)
    const dstAbs = path.join(resolvedValidation, devPath)
    if (!fs.existsSync(srcAbs) && !fs.existsSync(dstAbs)) continue
    mirrorDevTreeRespectingMasterAuthoritative({
      sourceRoot: resolvedPublication,
      targetRoot: resolvedValidation,
      relativeRoot: devPath,
      preservedPaths: preservedSet,
    })
  }

  const invSrcAbs = path.join(resolvedPublication, localizationInputInventoryFile)
  if (fs.existsSync(invSrcAbs)) {
    const invStat = fs.lstatSync(invSrcAbs)
    if (invStat.isSymbolicLink() || !invStat.isFile()) {
      throw new Error(`Localization input inventory must be a regular file: ${localizationInputInventoryFile}`)
    }
    writeAtomicBytes(path.join(resolvedValidation, localizationInputInventoryFile), fs.readFileSync(invSrcAbs))
  }

  const positivePathspecs = []
  for (const candidatePath of [...devRoots, localizationInputInventoryFile]) {
    const existsOnDisk = fs.existsSync(path.join(resolvedValidation, candidatePath))
    const trackedInGit = git(validationWorktree, ['ls-files', '--', candidatePath]).stdout.trim().length > 0
    if (existsOnDisk || trackedInGit) {
      positivePathspecs.push(candidatePath)
    }
  }
  if (positivePathspecs.length > 0) {
    const stagePathspecs = [...positivePathspecs, ...[...preservedSet].map(excludedPath => `:!${excludedPath}`)]
    git(validationWorktree, ['add', '-A', '--', ...stagePathspecs])
  }
  const hasStaged = git(validationWorktree, ['diff', '--cached', '--quiet'], { allowFailure: true }).status !== 0
  if (hasStaged) {
    git(validationWorktree, [
      '-c', `user.name=${authorName}`, '-c', `user.email=${authorEmail}`,
      'commit', '-m', 'chore(validation): hydrate pure-git validation worktree',
    ])
  }
}

function buildPublishState({ masterSha, devBaselineSha, plan, enSummary, zhSummary, enCommitted, zhCommitted, now }) {
  return {
    schema_version: 1,
    last_published_master_sha: masterSha,
    dev_baseline_sha: devBaselineSha,
    route: plan.route,
    sites: {
      en: {
        affected: plan.en.affected,
        published: enCommitted,
        rebuild_all: plan.en.rebuildAll,
        toc_changed: plan.en.tocChanged,
        needs_upstream_milvus_repo: plan.en.needsUpstreamMilvusRepo,
        shared_pages: [...plan.en.sharedPages],
        cloud_pages: [...plan.en.cloudPages],
        ...(enSummary
          ? {
              toc_tree_sha256: enSummary.tocTreeSha256,
              shared_skipped: enSummary.sharedSkipped,
              shared_outcomes: enSummary.sharedOutcomes,
              cloud_outcomes: enSummary.cloudOutcomes,
            }
          : {}),
      },
      'zh-CN': {
        affected: plan.zh.affected,
        published: zhCommitted,
        rebuild_all: plan.zh.rebuildAll,
        toc_changed: plan.zh.tocChanged,
        localized_pages: [...plan.zh.localizedPages],
        ...(zhSummary
          ? {
              toc_tree_sha256: zhSummary.tocTreeSha256,
              localized_outcomes: zhSummary.localizedOutcomes,
            }
          : {}),
      },
    },
    updated_at: now().toISOString(),
  }
}

function buildCommitBody({ site, plan, masterSha, devBaselineSha, environment }) {
  const lines = [
    'group: guides',
    ...(site ? [`site: ${site}`] : []),
    'mode: pure-git-incremental',
    `route: ${plan.route}`,
    `masterSha: ${masterSha}`,
    `devBaselineSha: ${devBaselineSha}`,
  ]
  if (environment?.GITHUB_RUN_ID) {
    lines.push(`GITHUB_RUN_ID: ${environment.GITHUB_RUN_ID}`)
  }
  if (environment?.GITHUB_SERVER_URL && environment?.GITHUB_REPOSITORY && environment?.GITHUB_RUN_ID) {
    lines.push(
      `GITHUB_RUN_URL: ${environment.GITHUB_SERVER_URL}/${environment.GITHUB_REPOSITORY}/actions/runs/${environment.GITHUB_RUN_ID}`,
    )
  }
  return lines.join('\n')
}

function writeAndStagePublishState(publicationWorktree, state) {
  const stateAbs = path.join(publicationWorktree, PUBLISH_STATE_PATH)
  writeAtomicJson(stateAbs, state)
  git(publicationWorktree, ['add', '--', PUBLISH_STATE_PATH])
}

async function publishSharedImages({ buildRoot, bundle, enImageBaseUrl, dryRun, uploadEnvironment }) {
  const bundleRoot = path.join(buildRoot, 'tmp/docs-tooling/en/shared-pages/guides')
  const scratch = path.join(buildRoot, 'tmp/shared-scratch')
  if (!fs.existsSync(bundleRoot)) throw new Error('Missing accepted shared Guides image bundle')
  const hasImages = bundle.outcomes.some(outcome => outcome.status === 'success' && outcome.images.length)
  const mode = dryRun || !hasImages ? 'skip' : 'upload'
  // Never use the ambient SDK provider chain or share storage credentials with build commands.
  const config = { mode, baseUrl: enImageBaseUrl }
  if (mode === 'upload') {
    const { AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_SESSION_TOKEN, AWS_REGION, AWS_BUCKET } = uploadEnvironment || {}
    if (!AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY || !AWS_REGION || !AWS_BUCKET) {
      throw new Error('Shared Guides image upload requires explicit AWS credentials, region and bucket')
    }
    const { S3Client } = require('@aws-sdk/client-s3')
    const { NodeHttpHandler } = require('@smithy/node-http-handler')
    const { awsImageBedCredentials } = require('../../packages/docs-tooling/src/lark/sharedImageUploader')
    config.bucket = AWS_BUCKET
    config.client = new S3Client({
      region: AWS_REGION,
      credentials: awsImageBedCredentials({ AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_SESSION_TOKEN }),
      requestHandler: new NodeHttpHandler({ connectionTimeout: 15000, socketTimeout: 60000 }),
    })
  }
  const { images } = await uploadSharedImages({ bundleRoot, scratch, uploader: new SharedImageUploader(config) })
  if (Boolean(images) !== hasImages) throw new Error('Shared Guides image bundle changed during validation')
  return { mode, count: images }
}

function makeResult(values, now) {
  return Object.freeze({
    status: values.status,
    route: values.route ?? null,
    plan: values.plan ?? null,
    baseMasterSha: values.baseMasterSha ?? null,
    diffBaseSource: values.diffBaseSource ?? null,
    masterSha: values.masterSha ?? null,
    baseSha: values.baseSha ?? null,
    resultSha: values.resultSha ?? null,
    commitShas: Object.freeze([...(values.commitShas || [])]),
    enCommitSha: values.enCommitSha ?? null,
    zhCommitSha: values.zhCommitSha ?? null,
    stateCommitSha: values.stateCommitSha ?? null,
    sites: values.sites ?? null,
    attempts: values.attempts ?? 0,
    remoteState: values.remoteState || 'known',
    failure: values.failure ?? null,
    completedAt: now().toISOString(),
  })
}

async function publishPureGitGuides(options = {}) {
  const production = options.production === true
  const repositoryRoot = realDirectory(options.repositoryRoot || process.cwd(), 'repositoryRoot')
  const dependencyRoot = options.dependencyRoot
    ? realDirectory(options.dependencyRoot, 'dependencyRoot')
    : repositoryRoot
  const remote = singleLine(options.remote || 'origin', 'remote')
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/u.test(remote)) {
    throw new Error('remote must be a simple configured Git remote name')
  }
  const targetBranch = singleLine(options.targetBranch || 'dev', 'targetBranch')
  const runnerTemp = realDirectory(options.runnerTemp || process.env.RUNNER_TEMP || os.tmpdir(), 'runnerTemp')
  const maxAttempts = production ? 1 : positiveInteger(options.maxAttempts ?? 3, 'maxAttempts', 10)
  const maxProbeAttempts = positiveInteger(options.maxProbeAttempts ?? 3, 'maxProbeAttempts', 10)
  const authorName = singleLine(options.authorName || 'docs-publish-bot', 'authorName')
  const authorEmail = singleLine(options.authorEmail || 'docs-publish-bot@users.noreply.github.com', 'authorEmail')
  const runId = String(options.runId ?? process.env.GITHUB_RUN_ID ?? '1')
  const imageTimeout = options.imageTimeout ?? 30
  const enImageBaseUrl = options.enImageBaseUrl || 'https://assets.zilliz.com'
  const zhImageBaseUrl = options.zhImageBaseUrl || 'https://zdoc-images.zilliz.com.cn'
  const dryRun = Boolean(options.dryRun)
  const milvusRepo = options.milvusRepo ? realDirectory(options.milvusRepo, 'milvusRepo') : null
  const environment = stripLarkCredentials(options.environment || process.env, { GUIDES_TOC_SOURCE: 'git' })
  const now = typeof options.now === 'function' ? options.now : () => new Date()
  const siteValidationCommands = options.siteValidationCommands || {}
  const deps = {
    probeRemoteCandidate,
    pushCandidate: defaultPushCandidate,
    ...(options.dependencies || {}),
  }

  git(repositoryRoot, ['rev-parse', '--show-toplevel'])
  git(repositoryRoot, ['check-ref-format', '--branch', targetBranch])
  git(repositoryRoot, ['config', '--get', `remote.${remote}.url`])

  // Replay dependencies have no CLI switch. Keep both ends of a comparison
  // on one local bare repository, including any separately configured push URL.
  if (deps.buildCloudPageFn || deps.sharedDependencies?.replayFirstRender) {
    const message = 'Feature replay requires an isolated local bare remote'
    if (production || remote === 'origin') throw new Error(message)
    const url = git(repositoryRoot, ['remote', 'get-url', '--all', remote]).stdout.trimEnd()
    const push = git(repositoryRoot, ['remote', 'get-url', '--push', '--all', remote]).stdout.trimEnd()
    if (!path.isAbsolute(url) || url.includes('\n') || url !== push ||
        git(url, ['rev-parse', '--is-bare-repository']).stdout.trim() !== 'true') throw new Error(message)
  }

  let masterSha = options.masterSha || null
  if (!masterSha && options.masterRef) {
    masterSha = git(repositoryRoot, ['rev-parse', '--verify', `${options.masterRef}^{commit}`]).stdout.trim()
  }
  masterSha = requireSha40(masterSha, 'masterSha')
  git(repositoryRoot, ['cat-file', '-e', `${masterSha}^{commit}`])

  installSignalCleanup()

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let baselineWorktree = null
    let enBuildWorktree = null
    let zhBuildWorktree = null
    let publicationWorktree = null
    let validationWorktree = null
    let devBaselineSha = null
    let plan = null
    let diffBaseInfo = null
    const timing = attemptTimer(attempt, options.onTiming)
    let phase = 'fetch_baseline'
    timing('fetch_baseline')

    const cleanup = () => {
      removeTemporaryWorktree(repositoryRoot, baselineWorktree)
      baselineWorktree = null
      removeTemporaryWorktree(repositoryRoot, enBuildWorktree)
      enBuildWorktree = null
      removeTemporaryWorktree(repositoryRoot, zhBuildWorktree)
      zhBuildWorktree = null
      removeTemporaryWorktree(repositoryRoot, publicationWorktree)
      publicationWorktree = null
      removeTemporaryWorktree(repositoryRoot, validationWorktree)
      validationWorktree = null
    }
    activeCleanups.add(cleanup)

    try {
      git(repositoryRoot, [
        'fetch',
        '--no-tags',
        remote,
        `+refs/heads/${targetBranch}:refs/remotes/${remote}/${targetBranch}`,
      ])
      devBaselineSha = requireSha40(
        git(repositoryRoot, ['rev-parse', `refs/remotes/${remote}/${targetBranch}`]).stdout.trim(),
        'devBaselineSha',
      )

      phase = 'plan'
      timing('plan')
      if (production) {
        if (targetBranch !== 'dev' || options.baseMasterSha != null || options.changedPaths != null) {
          throw new Error('Production Guides require dev and the persisted publication watermark')
        }
        if (options.expectedDevSha != null && requireSha40(options.expectedDevSha, 'expectedDevSha') !== devBaselineSha) {
          throw Object.assign(new Error('The synchronized dev baseline has moved'), { code: 'TARGET_DRIFT' })
        }
      }
      const { previousState, diffBase } = readBaseline({
        repositoryRoot, masterSha, devBaselineSha, production, explicitBaseMasterSha: options.baseMasterSha || null,
      })
      diffBaseInfo = diffBase
      const effectiveForceBootstrap = Boolean(options.forceBootstrap) || diffBaseInfo.forceBootstrap
      const ownership = production
        ? requireProductionOwnership(repositoryRoot, masterSha)
        : loadOwnershipContractFromCommit(repositoryRoot, masterSha)
      const effectiveDevOwnedPaths = ownership?.devOwnedPaths || DEFAULT_DEV_OWNED_PATHS
      const effectiveMasterAuthoritativePaths =
        ownership?.masterAuthoritativePaths || DEFAULT_MASTER_AUTHORITATIVE_PATHS
      const changedPaths = Array.isArray(options.changedPaths)
        ? options.changedPaths
        : diffChangedPaths(repositoryRoot, diffBaseInfo.baseMasterSha, masterSha)

      plan = planGuidesIncrementalPublish({
        changedPaths,
        devOwnedPaths: effectiveDevOwnedPaths,
        masterAuthoritativePaths: effectiveMasterAuthoritativePaths,
        forceBootstrap: effectiveForceBootstrap,
      })

      if (plan.forbiddenDevOwned.length > 0) {
        timing(null, 'failed')
        return makeResult(
          {
            status: 'publish_failed',
            route: plan.route,
            plan,
            baseMasterSha: diffBaseInfo.baseMasterSha,
            diffBaseSource: diffBaseInfo.source,
            masterSha,
            baseSha: devBaselineSha,
            resultSha: null,
            commitShas: [],
            attempts: attempt,
            remoteState: 'known',
            failure: makeFailure(
              'FORBIDDEN_DEV_OWNED_PATH',
              'plan',
              `Master commit touches dev-owned path(s) outside masterAuthoritativePaths: ${plan.forbiddenDevOwned.join(', ')}`,
            ),
          },
          now,
        )
      }

      if (
        previousState &&
        previousState.last_published_master_sha === masterSha &&
        !effectiveForceBootstrap &&
        !options.baseMasterSha
      ) {
        return makeResult(
          {
            status: 'no_changes',
            route: plan.route,
            plan,
            baseMasterSha: diffBaseInfo.baseMasterSha,
            diffBaseSource: diffBaseInfo.source,
            masterSha,
            baseSha: devBaselineSha,
            resultSha: devBaselineSha,
            commitShas: [],
            attempts: attempt,
            remoteState: 'known',
          },
          now,
        )
      }

      if (!plan.needsGuidesPublish) {
        return makeResult(
          {
            status: 'skipped',
            route: plan.route,
            plan,
            baseMasterSha: diffBaseInfo.baseMasterSha,
            diffBaseSource: diffBaseInfo.source,
            masterSha,
            baseSha: devBaselineSha,
            resultSha: devBaselineSha,
            commitShas: [],
            attempts: attempt,
            remoteState: 'known',
          },
          now,
        )
      }

      if (production) {
        if (diffBaseInfo.source === 'publish_state') {
          plan = refineInheritedPublishPlan(repositoryRoot, diffBaseInfo.baseMasterSha, masterSha, changedPaths, plan)
        }
        phase = 'validation'
        timing('validation.preflight')
        for (const [site, affected] of [['en', plan.en.affected], ['zh-CN', plan.zh.affected]]) {
          if (!affected) continue
          const commands = siteValidationCommands[site]
          if (!Array.isArray(commands) || !commands.length ||
              commands.some(command => typeof command !== 'string' || !command.trim())) {
            throw new Error(`Missing production site validation commands for ${site}`)
          }
        }
      }

      // Create immutable baseline worktree + per-site isolated build worktrees BEFORE touching publicationWorktree
      phase = 'build_setup'
      timing('build_setup')
      baselineWorktree = createTemporaryWorktree(repositoryRoot, runnerTemp, 'pure-git-baseline.', devBaselineSha)

      let enSummary = null
      let zhSummary = null

      if (plan.en.affected) {
        phase = 'build_en'
        timing('en.prepare')
        enBuildWorktree = createTemporaryWorktree(repositoryRoot, runnerTemp, 'pure-git-en.', masterSha)
        seedWorktreeFromBaseline(enBuildWorktree, baselineWorktree, effectiveMasterAuthoritativePaths)
        enSummary = await buildAndValidateEnglishSite({
          timing,
          production,
          buildWorktree: enBuildWorktree,
          baselineWorktree,
          masterSha,
          devBaselineSha,
          targetBranch,
          sitePlan: plan.en,
          milvusRepo,
          prepareMilvusRepo: options.prepareMilvusRepo,
          runId,
          imageTimeout,
          enImageBaseUrl,
          environment,
          dependencies: deps,
        })
      }

      if (plan.zh.affected) {
        phase = 'build_zh'
        timing('zh-CN.prepare-and-build')
        zhBuildWorktree = createTemporaryWorktree(repositoryRoot, runnerTemp, 'pure-git-zh.', masterSha)
        seedWorktreeFromBaseline(zhBuildWorktree, baselineWorktree, effectiveMasterAuthoritativePaths)
        zhSummary = await buildAndValidateChineseSite({
          buildWorktree: zhBuildWorktree,
          baselineWorktree,
          masterSha,
          devBaselineSha,
          targetBranch,
          sitePlan: plan.zh,
          runId,
          zhImageBaseUrl,
          environment,
          dependencies: deps,
        })
      }

      // Determine expected deltas BEFORE composing commits so split commit state placement is exact
      phase = 'composition'
      timing('composition')
      const enExpectedDelta = enBuildWorktree
        ? siteHasOutputDelta({ site: 'en', sourceRoot: enBuildWorktree, baselineRoot: baselineWorktree })
        : false
      const zhExpectedDelta = zhBuildWorktree
        ? siteHasOutputDelta({ site: 'zh-CN', sourceRoot: zhBuildWorktree, baselineRoot: baselineWorktree })
        : false

      publicationWorktree = createTemporaryWorktree(repositoryRoot, runnerTemp, 'pure-git-publish.', devBaselineSha)
      // Detached worktrees share configuration with the calling checkout.
      const commit = ['-c', `user.name=${authorName}`, '-c', `user.email=${authorEmail}`, 'commit']

      const commitShas = []
      let enCommitSha = null
      let zhCommitSha = null
      let stateCommitSha = null
      let stateCommitted = false

      const publishState = buildPublishState({
        masterSha,
        devBaselineSha,
        plan,
        enSummary,
        zhSummary,
        enCommitted: enExpectedDelta,
        zhCommitted: zhExpectedDelta,
        now,
      })

      // 1. EN Guides commit (ONLY when EN Guides produced file deltas)
      if (enBuildWorktree && enExpectedDelta) {
        const enStaged = mirrorAndStageSiteOutputs({
          site: 'en',
          sourceRoot: enBuildWorktree,
          publicationWorktree,
        })
        if (enStaged.hasDelta) {
          await refreshLocalizationInputInventory(publicationWorktree)
          if (!zhExpectedDelta) {
            writeAndStagePublishState(publicationWorktree, publishState)
            stateCommitted = true
          }
          git(publicationWorktree, [
            ...commit,
            '-m',
            EN_COMMIT_SUBJECT,
            '-m',
            buildCommitBody({ site: 'en', plan, masterSha, devBaselineSha, environment }),
          ])
          enCommitSha = git(publicationWorktree, ['rev-parse', 'HEAD']).stdout.trim()
          commitShas.push(enCommitSha)
        }
      }

      // 2. ZH Guides commit (ONLY when ZH Guides produced file deltas)
      if (zhBuildWorktree && zhExpectedDelta) {
        const zhStaged = mirrorAndStageSiteOutputs({
          site: 'zh-CN',
          sourceRoot: zhBuildWorktree,
          publicationWorktree,
        })
        if (zhStaged.hasDelta) {
          await refreshLocalizationInputInventory(publicationWorktree)
          writeAndStagePublishState(publicationWorktree, publishState)
          stateCommitted = true
          git(publicationWorktree, [
            ...commit,
            '-m',
            ZH_COMMIT_SUBJECT,
            '-m',
            buildCommitBody({ site: 'zh-CN', plan, masterSha, devBaselineSha, environment }),
          ])
          zhCommitSha = git(publicationWorktree, ['rev-parse', 'HEAD']).stdout.trim()
          commitShas.push(zhCommitSha)
        }
      }

      // 3. Zero-output Guides diff: advance publish state without emitting docs(guides): publish fetched content
      if (!stateCommitted) {
        if (previousState && previousState.last_published_master_sha === masterSha) {
          return makeResult(
            {
              status: 'no_changes',
              route: plan.route,
              plan,
              baseMasterSha: diffBaseInfo.baseMasterSha,
              diffBaseSource: diffBaseInfo.source,
              masterSha,
              baseSha: devBaselineSha,
              resultSha: devBaselineSha,
              commitShas: [],
              sites: { en: enSummary, 'zh-CN': zhSummary },
              attempts: attempt,
              remoteState: 'known',
            },
            now,
          )
        }
        const finalState = buildPublishState({
          masterSha,
          devBaselineSha,
          plan,
          enSummary,
          zhSummary,
          enCommitted: Boolean(enCommitSha),
          zhCommitted: Boolean(zhCommitSha),
          now,
        })
        writeAndStagePublishState(publicationWorktree, finalState)
        git(publicationWorktree, [
          ...commit,
          '-m',
          STATE_ONLY_COMMIT_SUBJECT,
          '-m',
          buildCommitBody({ site: null, plan, masterSha, devBaselineSha, environment }),
        ])
        stateCommitSha = git(publicationWorktree, ['rev-parse', 'HEAD']).stdout.trim()
        commitShas.push(stateCommitSha)
      }

      const candidateSha = commitShas[commitShas.length - 1]
      const enValidationCommands =
        enBuildWorktree && Array.isArray(siteValidationCommands.en) ? siteValidationCommands.en : []
      const zhValidationCommands =
        zhBuildWorktree && Array.isArray(siteValidationCommands['zh-CN']) ? siteValidationCommands['zh-CN'] : []
      if (enValidationCommands.length > 0 || zhValidationCommands.length > 0) {
        phase = 'validation'
        timing('validation.setup')
        // In production the synced dev history already carries the tooling.
        // Validate the exact split-commit tip (both sites), never a synthetic tree.
        validationWorktree = createTemporaryWorktree(
          repositoryRoot, runnerTemp, 'pure-git-validate.', production ? candidateSha : masterSha,
        )
        if (!production) {
          await hydrateValidationWorktree({
            validationWorktree,
            publicationWorktree,
            devOwnedPaths: effectiveDevOwnedPaths,
            masterAuthoritativePaths: effectiveMasterAuthoritativePaths,
            authorName,
            authorEmail,
          })
        }
        if (enValidationCommands.length > 0) {
          runCallerValidationCommands({
            timing,
            commands: enValidationCommands,
            worktree: validationWorktree,
            dependencyRoot,
            site: 'en',
            environment,
          })
        }
        if (zhValidationCommands.length > 0) {
          runCallerValidationCommands({
            timing,
            commands: zhValidationCommands,
            worktree: validationWorktree,
            dependencyRoot,
            site: 'zh-CN',
            environment,
          })
        }
      }

      if (production && enSummary?.sharedBundle) {
        phase = 'shared_images'
        timing('shared_images')
        if (!dryRun) assertRemoteBaseline(repositoryRoot, remote, targetBranch, devBaselineSha)
        // Use the same authenticated image bundle and content-addressed upload as
        // the Fetch lane. Skip mode validates scratch bytes without an S3 client.
        enSummary.sharedImages = await publishSharedImages({
          buildRoot: enBuildWorktree,
          bundle: enSummary.sharedBundle,
          enImageBaseUrl,
          dryRun,
          uploadEnvironment: dryRun ? null : options.imageUploadEnvironment,
        })
      }
      if (dryRun) {
        return makeResult(
          {
            status: 'dry_run',
            route: plan.route,
            plan,
            baseMasterSha: diffBaseInfo.baseMasterSha,
            diffBaseSource: diffBaseInfo.source,
            masterSha,
            baseSha: devBaselineSha,
            resultSha: candidateSha,
            commitShas,
            enCommitSha,
            zhCommitSha,
            stateCommitSha,
            sites: { en: enSummary, 'zh-CN': zhSummary },
            attempts: attempt,
            remoteState: 'known',
          },
          now,
        )
      }

      // 4. Single atomic push with REMOTE_STATE_UNKNOWN safe stop and drift retry
      if (production) {
        phase = 'verify_baseline'
        timing('verify_baseline')
        assertRemoteBaseline(repositoryRoot, remote, targetBranch, devBaselineSha)
      }
      phase = 'push'
      timing('push')
      try {
        await deps.pushCandidate({
          repositoryRoot,
          worktree: publicationWorktree,
          remote,
          branch: targetBranch,
          baseSha: devBaselineSha,
          candidateSha,
          commitShas,
        })
        return makeResult(
          {
            status: 'published',
            route: plan.route,
            plan,
            baseMasterSha: diffBaseInfo.baseMasterSha,
            diffBaseSource: diffBaseInfo.source,
            masterSha,
            baseSha: devBaselineSha,
            resultSha: candidateSha,
            commitShas,
            enCommitSha,
            zhCommitSha,
            stateCommitSha,
            sites: { en: enSummary, 'zh-CN': zhSummary },
            attempts: attempt,
            remoteState: 'known',
          },
          now,
        )
      } catch (pushError) {
        timing(null, 'failed')
        let probe = null
        let probeError = null
        for (let probeAttempt = 1; probeAttempt <= maxProbeAttempts; probeAttempt += 1) {
          try {
            timing('push_probe')
            probe = await deps.probeRemoteCandidate({
              repositoryRoot,
              remote,
              branch: targetBranch,
              baseSha: devBaselineSha,
              candidateSha,
              probeAttempt,
            })
            probeError = null
            break
          } catch (error) {
            timing(null, 'failed')
            probeError = error
          }
        }
        if (!probe) {
          return makeResult(
            {
              status: 'publish_failed',
              route: plan.route,
              plan,
              baseMasterSha: diffBaseInfo.baseMasterSha,
              diffBaseSource: diffBaseInfo.source,
              masterSha,
              baseSha: devBaselineSha,
              resultSha: null,
              commitShas,
              enCommitSha,
              zhCommitSha,
              stateCommitSha,
              sites: { en: enSummary, 'zh-CN': zhSummary },
              attempts: attempt,
              remoteState: 'unknown',
              failure: makeFailure('REMOTE_STATE_UNKNOWN', 'push_probe', probeError || pushError),
            },
            now,
          )
        }
        if (probe.containsCandidate) {
          return makeResult(
            {
              status: 'published',
              route: plan.route,
              plan,
              baseMasterSha: diffBaseInfo.baseMasterSha,
              diffBaseSource: diffBaseInfo.source,
              masterSha,
              baseSha: devBaselineSha,
              resultSha: candidateSha,
              commitShas,
              enCommitSha,
              zhCommitSha,
              stateCommitSha,
              sites: { en: enSummary, 'zh-CN': zhSummary },
              attempts: attempt,
              remoteState: 'known',
            },
            now,
          )
        }
        if (probe.remoteSha !== devBaselineSha) {
          if (attempt < maxAttempts) continue
          return makeResult(
            {
              status: 'publish_failed',
              route: plan.route,
              plan,
              baseMasterSha: diffBaseInfo.baseMasterSha,
              diffBaseSource: diffBaseInfo.source,
              masterSha,
              baseSha: devBaselineSha,
              resultSha: null,
              commitShas: [],
              sites: { en: enSummary, 'zh-CN': zhSummary },
              attempts: attempt,
              remoteState: 'known',
              failure: makeFailure('TARGET_DRIFT_EXHAUSTED', 'push', pushError),
            },
            now,
          )
        }
        return makeResult(
          {
            status: 'publish_failed',
            route: plan.route,
            plan,
            baseMasterSha: diffBaseInfo.baseMasterSha,
            diffBaseSource: diffBaseInfo.source,
            masterSha,
            baseSha: devBaselineSha,
            resultSha: null,
            commitShas: [],
            sites: { en: enSummary, 'zh-CN': zhSummary },
            attempts: attempt,
            remoteState: 'known',
            failure: makeFailure('PUSH_FAILED', 'push', pushError),
          },
          now,
        )
      }
    } catch (error) {
      timing(null, 'failed')
      const phaseCodes = {
        plan: 'GUIDES_PLAN_FAILED',
        validation: 'VALIDATION_FAILED',
        composition: 'COMPOSITION_FAILED',
        shared_images: 'PUBLISH_IMAGE_UPLOAD_FAILED',
        verify_baseline: 'BASELINE_VERIFICATION_FAILED',
      }
      const code = ['GUIDES_FALLBACK_ABORT', 'MISSING_MILVUS_REPO', 'TARGET_DRIFT'].includes(error?.code)
        ? error.code
        : phaseCodes[phase] || 'GUIDES_BUILD_FAILED'
      return makeResult(
        {
          status: 'publish_failed',
          route: plan?.route ?? null,
          plan,
          baseMasterSha: diffBaseInfo?.baseMasterSha ?? null,
          diffBaseSource: diffBaseInfo?.source ?? null,
          masterSha,
          baseSha: devBaselineSha,
          resultSha: null,
          commitShas: [],
          attempts: attempt,
          remoteState: 'known',
          failure: makeFailure(code, phase, error),
        },
        now,
      )
    } finally {
      timing(null)
      cleanup()
      activeCleanups.delete(cleanup)
    }
  }

  throw new Error('Pure-Git Guides publication attempt loop exhausted unexpectedly')
}

const VALUE_FLAGS = new Set([
  'repository',
  'dependency-root',
  'remote',
  'target-branch',
  'master-sha',
  'master-ref',
  'base-master-sha',
  'milvus-repo',
  'runner-temp',
  'run-id',
  'author-name',
  'author-email',
  'en-image-base-url',
  'zh-image-base-url',
  'max-attempts',
  'max-probe-attempts',
  'output',
])

const BOOLEAN_FLAGS = new Set(['force-bootstrap', 'dry-run'])

function parseArgs(argv) {
  const args = {}
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]
    if (!token || !token.startsWith('--')) {
      throw new Error(`Invalid CLI argument: "${String(token || '')}"`)
    }
    const key = token.slice(2)
    if (BOOLEAN_FLAGS.has(key)) {
      if (Object.hasOwn(args, key)) throw new Error(`Duplicate CLI argument: ${token}`)
      args[key] = true
      continue
    }
    if (!VALUE_FLAGS.has(key)) {
      throw new Error(`Unknown CLI argument: ${token}`)
    }
    const value = argv[index + 1]
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`CLI argument ${token} requires a value`)
    }
    if (Object.hasOwn(args, key)) throw new Error(`Duplicate CLI argument: ${token}`)
    args[key] = value
    index += 1
  }
  return args
}

async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv)
  const result = await publishPureGitGuides({
    repositoryRoot: args.repository || process.cwd(),
    ...(args['dependency-root'] ? { dependencyRoot: args['dependency-root'] } : {}),
    ...(args.remote ? { remote: args.remote } : {}),
    ...(args['target-branch'] ? { targetBranch: args['target-branch'] } : {}),
    ...(args['master-sha'] ? { masterSha: args['master-sha'] } : {}),
    ...(args['master-ref'] ? { masterRef: args['master-ref'] } : {}),
    ...(args['base-master-sha'] ? { baseMasterSha: args['base-master-sha'] } : {}),
    ...(args['milvus-repo'] ? { milvusRepo: args['milvus-repo'] } : {}),
    ...(args['runner-temp'] ? { runnerTemp: args['runner-temp'] } : {}),
    ...(args['run-id'] ? { runId: args['run-id'] } : {}),
    ...(args['author-name'] ? { authorName: args['author-name'] } : {}),
    ...(args['author-email'] ? { authorEmail: args['author-email'] } : {}),
    ...(args['en-image-base-url'] ? { enImageBaseUrl: args['en-image-base-url'] } : {}),
    ...(args['zh-image-base-url'] ? { zhImageBaseUrl: args['zh-image-base-url'] } : {}),
    ...(args['max-attempts'] ? { maxAttempts: Number(args['max-attempts']) } : {}),
    ...(args['max-probe-attempts'] ? { maxProbeAttempts: Number(args['max-probe-attempts']) } : {}),
    forceBootstrap: Boolean(args['force-bootstrap']),
    dryRun: Boolean(args['dry-run']),
  })

  const serialized = `${JSON.stringify(result, null, 2)}\n`
  if (args.output) {
    writeAtomicBytes(path.resolve(args.output), Buffer.from(serialized, 'utf8'))
  }
  process.stdout.write(serialized)
  if (result.status === 'publish_failed') {
    process.exitCode = 1
  }
  return result
}

if (require.main === module) {
  main().catch(error => {
    console.error(error?.stack || error?.message || String(error))
    process.exitCode = 1
  })
}

module.exports = {
  PUBLISH_STATE_PATH,
  EN_COMMIT_SUBJECT,
  ZH_COMMIT_SUBJECT,
  STATE_ONLY_COMMIT_SUBJECT,
  LARK_ENV_KEYS,
  stripLarkCredentials,
  readPublishStateFromCommit,
  resolveDiffBase,
  loadOwnershipContractFromCommit,
  seedWorktreeFromBaseline,
  canSkipSharedGeneration,
  isCloudTocAppend,
  verifyCloudPageIndex,
  refineInheritedPublishPlan,
  siteHasOutputDelta,
  mirrorAndStageSiteOutputs,
  refreshLocalizationInputInventory,
  publishPureGitGuides,
  parseArgs,
  main,
}
