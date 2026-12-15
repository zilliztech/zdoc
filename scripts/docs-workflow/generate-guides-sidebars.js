#!/usr/bin/env node
'use strict'

const fs = require('node:fs')
const crypto = require('node:crypto')
const path = require('node:path')
const { spawnSync: defaultSpawnSync } = require('node:child_process')
const { loadTypeScript } = require('../lib/load-typescript')
const { resolveBootstrapSite } = loadTypeScript(path.resolve(__dirname, '../../packages/site-config/src/resolve.ts'))
const { resolveGuidesTocSource } = require('./guides-toc-control-plane')

function sidebarOutputs(site = resolveBootstrapSite(undefined), { guidesTocSource = 'feishu' } = {}) {
  site = resolveBootstrapSite(site)
  return Object.freeze([
    `tmp/docs-tooling/${site}/guides/generated/${site}/sidebars/guides.sidebar.js`,
    `tmp/docs-tooling/${site}/guides-byoc/generated/${site}/sidebars/guides-byoc.sidebar.js`,
    ...(site === 'zh-CN'
      ? [`tmp/docs-tooling/${site}/guides/generated/${site}/sidebars/tools.sidebar.js`]
      : []),
    ...(guidesTocSource === 'git'
      ? [`tmp/docs-tooling/${site}/guides/generated/${site}/sidebars/releases.sidebar.js`]
      : []),
  ])
}

const SIDEBAR_OUTPUTS = sidebarOutputs('en')

function extractSidebarCategory(sidebar, key) {
  const matches = []
  function visit(items) {
    for (const item of items || []) {
      if (item?.type === 'category' && item.key === key) matches.push(item)
      if (Array.isArray(item?.items)) visit(item.items)
    }
  }
  visit(sidebar)
  if (matches.length !== 1) {
    throw new Error(`Expected exactly one sidebar category ${key}; found ${matches.length}`)
  }
  return [matches[0]]
}

function writeChineseToolsSidebar(workspace, guidesSidebarPath, toolsSidebarPath, fsImpl = fs) {
  const guidesFile = requireRepoRelativeRegularFile(workspace, guidesSidebarPath, 'Fresh generated Chinese Guides sidebar', fsImpl)
  const toolsFile = ensureSafeOutputPath(workspace, toolsSidebarPath, fsImpl)
  delete require.cache[require.resolve(guidesFile)]
  const loaded = require(guidesFile)
  const sidebar = loaded?.default ?? loaded
  if (!Array.isArray(sidebar)) throw new Error('Chinese Guides sidebar must export an array')
  const toolsSidebar = extractSidebarCategory(sidebar, 'category:tutorials/tools')
  fsImpl.writeFileSync(toolsFile, `'use strict'\n\nmodule.exports = ${JSON.stringify(toolsSidebar, null, 2)}\n`, { flag: 'wx' })
}

function parseArgs(argv) {
  if (!Array.isArray(argv) || argv.length === 0 || argv.length % 2 !== 0) {
    throw new Error('Exactly one --media-manifest argument is required')
  }
  const allowed = new Map([
    ['--media-manifest', 'mediaManifest'],
    ['--baseline', 'baselineRoot'],
    ['--dev-root', 'devRoot'],
    ['--staged-root', 'stagedRoot'],
    ['--toc-root', 'tocRoot'],
  ])
  const parsed = {}
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index]
    const value = argv[index + 1]
    const key = allowed.get(flag)
    if (!key) throw new Error(`Unknown argument: ${flag}`)
    if (!value || value.startsWith('--')) throw new Error(`${flag} requires a path`)
    if (Object.hasOwn(parsed, key)) throw new Error(`Duplicate argument: ${flag}`)
    parsed[key] = value
  }
  if (!parsed.mediaManifest) throw new Error('Exactly one --media-manifest argument is required')
  return parsed
}

function requireRepoRelativeRegularFile(workspace, relativePath, label, fsImpl = fs) {
  if (!relativePath || path.isAbsolute(relativePath) || relativePath.includes('\\')) {
    throw new Error(`${label} must be a safe repository-relative path`)
  }
  const normalized = path.normalize(relativePath)
  if (normalized === '.' || normalized === '..' || normalized.startsWith(`..${path.sep}`)) {
    throw new Error(`${label} must be a safe repository-relative path`)
  }
  let root
  try {
    root = fsImpl.realpathSync(workspace)
  } catch (_) {
    throw new Error('workspace must exist')
  }
  const target = path.resolve(root, normalized)
  if (!target.startsWith(`${root}${path.sep}`)) throw new Error(`${label} escapes the repository workspace`)

  let stat
  try {
    stat = fsImpl.lstatSync(target)
  } catch (error) {
    throw new Error(`${label} does not exist: ${relativePath}`)
  }
  if (stat.isSymbolicLink()) throw new Error(`${label} must not be a symlink: ${relativePath}`)
  if (!stat.isFile()) throw new Error(`${label} must be a regular file: ${relativePath}`)
  const realTarget = fsImpl.realpathSync(target)
  if (realTarget !== target || !realTarget.startsWith(`${root}${path.sep}`)) {
    throw new Error(`${label} must not traverse symlinks: ${relativePath}`)
  }
  return target
}

function ensureSafeOutputPath(workspace, relativePath, fsImpl = fs) {
  if (!relativePath || path.isAbsolute(relativePath) || relativePath.includes('\\')) {
    throw new Error(`Unsafe sidebar output path: ${relativePath}`)
  }
  const normalized = path.normalize(relativePath)
  if (normalized === '..' || normalized.startsWith(`..${path.sep}`)) throw new Error(`Unsafe sidebar output path: ${relativePath}`)
  const root = fsImpl.realpathSync(workspace)
  const target = path.resolve(root, normalized)
  if (!target.startsWith(`${root}${path.sep}`)) throw new Error(`Sidebar output escapes workspace: ${relativePath}`)
  let current = root
  for (const segment of path.relative(root, path.dirname(target)).split(path.sep).filter(Boolean)) {
    current = path.join(current, segment)
    let stat
    try {
      stat = fsImpl.lstatSync(current)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      fsImpl.mkdirSync(current)
      stat = fsImpl.lstatSync(current)
    }
    if (stat.isSymbolicLink()) throw new Error(`Sidebar output ancestor must not be a symlink: ${current}`)
    if (!stat.isDirectory()) throw new Error(`Sidebar output ancestor must be a directory: ${current}`)
  }
  return target
}

function uniqueBackupPath(finalPath, fsImpl = fs) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const candidate = `${finalPath}.backup-${process.pid}-${Date.now()}-${attempt}`
    try {
      fsImpl.lstatSync(candidate)
    } catch (error) {
      if (error.code === 'ENOENT') return candidate
      throw error
    }
  }
  throw new Error(`Cannot allocate sidebar backup path for ${finalPath}`)
}

function removeIfPresent(target, fsImpl = fs) {
  try {
    const stat = fsImpl.lstatSync(target)
    fsImpl.rmSync(target, { recursive: stat.isDirectory(), force: true })
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

function operationError(operation, target, error) {
  return new Error(`${operation} (${target}): ${error.message}`, { cause: error })
}

function aggregateFailure(label, primaryError, recoveryErrors) {
  if (recoveryErrors.length === 0) return primaryError
  const errors = [primaryError, ...recoveryErrors]
  return new AggregateError(errors, `${label}: ${errors.map(error => error.message).join('; ')}`, { cause: primaryError })
}

function attempt(errors, operation, target, callback) {
  try {
    callback()
    return true
  } catch (error) {
    errors.push(operationError(operation, target, error))
    return false
  }
}

function recordOutputDirectoryIdentity(workspace, finalPath, fsImpl = fs) {
  const root = fsImpl.realpathSync(workspace)
  const directory = path.dirname(finalPath)
  const stat = fsImpl.lstatSync(directory)
  const realDirectory = fsImpl.realpathSync(directory)
  if (stat.isSymbolicLink() || !stat.isDirectory() || realDirectory !== directory
    || (realDirectory !== root && !realDirectory.startsWith(`${root}${path.sep}`))) {
    throw new Error(`Sidebar output parent must be a real workspace directory: ${directory}`)
  }
  return Object.freeze({ directory, realDirectory, device: stat.dev, inode: stat.ino })
}

function verifyOutputDirectoryIdentity(identity, fsImpl = fs) {
  let stat
  let realDirectory
  try {
    stat = fsImpl.lstatSync(identity.directory)
    realDirectory = fsImpl.realpathSync(identity.directory)
  } catch (error) {
    throw new Error(`Sidebar output directory identity unavailable for ${identity.directory}: ${error.message}`, { cause: error })
  }
  if (stat.isSymbolicLink() || !stat.isDirectory() || stat.dev !== identity.device
    || stat.ino !== identity.inode || realDirectory !== identity.realDirectory) {
    throw new Error(`Sidebar output directory identity changed: ${identity.directory}`)
  }
}

function removeEntryPathIfPresent(entry, target, fsImpl) {
  verifyOutputDirectoryIdentity(entry.directoryIdentity, fsImpl)
  removeIfPresent(target, fsImpl)
  verifyOutputDirectoryIdentity(entry.directoryIdentity, fsImpl)
}

function quarantineSidebarOutputs(workspace, fsImpl = fs, outputs = SIDEBAR_OUTPUTS) {
  const entries = []
  try {
    for (const relativePath of outputs) {
      const finalPath = ensureSafeOutputPath(workspace, relativePath, fsImpl)
      const directoryIdentity = recordOutputDirectoryIdentity(workspace, finalPath, fsImpl)
      const entry = { relativePath, finalPath, backupPath: null, backupMade: false, hadOriginal: false, directoryIdentity }
      let stat
      try {
        stat = fsImpl.lstatSync(finalPath)
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
      if (!stat) {
        entries.push(entry)
        continue
      }
      if (stat.isSymbolicLink()) throw new Error(`Sidebar output must not be a symlink: ${relativePath}`)
      if (!stat.isFile()) throw new Error(`Sidebar output must be a regular file: ${relativePath}`)
      entry.hadOriginal = true
      entry.backupPath = uniqueBackupPath(finalPath, fsImpl)
      entries.push(entry)
      verifyOutputDirectoryIdentity(directoryIdentity, fsImpl)
      fsImpl.renameSync(finalPath, entry.backupPath)
      entry.backupMade = true
      verifyOutputDirectoryIdentity(directoryIdentity, fsImpl)
    }
    return entries
  } catch (primaryError) {
    const recoveryErrors = restoreQuarantinedOutputs(entries.reverse(), fsImpl)
    throw aggregateFailure('Sidebar quarantine and recovery failed', primaryError, recoveryErrors)
  }
}

function restoreQuarantinedOutputs(entries, fsImpl = fs) {
  const recoveryErrors = []
  for (const entry of entries) {
    if (entry.hadOriginal && !entry.backupMade) continue
    const removed = attempt(recoveryErrors, 'remove fresh sidebar during recovery', entry.finalPath, () => {
      removeEntryPathIfPresent(entry, entry.finalPath, fsImpl)
    })
    if (removed && entry.backupMade) {
      const restored = attempt(recoveryErrors, 'restore quarantined sidebar', `${entry.backupPath} -> ${entry.finalPath}`, () => {
        verifyOutputDirectoryIdentity(entry.directoryIdentity, fsImpl)
        fsImpl.renameSync(entry.backupPath, entry.finalPath)
        entry.backupMade = false
        verifyOutputDirectoryIdentity(entry.directoryIdentity, fsImpl)
      })
      if (restored) entry.backupPath = null
    }
  }
  return recoveryErrors
}

function openManifestIdentity(workspace, mediaManifest, fsImpl = fs) {
  const target = requireRepoRelativeRegularFile(workspace, mediaManifest, 'Guides media manifest', fsImpl)
  for (const flag of ['O_NOFOLLOW', 'O_NONBLOCK']) {
    if (typeof fsImpl.constants[flag] !== 'number') throw new Error(`Secure media manifest reads require ${flag}`)
  }
  const descriptor = fsImpl.openSync(target, fsImpl.constants.O_RDONLY | fsImpl.constants.O_NOFOLLOW | fsImpl.constants.O_NONBLOCK)
  try {
    const stat = fsImpl.fstatSync(descriptor)
    if (!stat.isFile()) throw new Error('Guides media manifest must be a regular file')
    const bytes = fsImpl.readFileSync(descriptor)
    return {
      descriptor,
      target,
      device: stat.dev,
      inode: stat.ino,
      hash: crypto.createHash('sha256').update(bytes).digest('hex'),
    }
  } catch (primaryError) {
    try {
      fsImpl.closeSync(descriptor)
    } catch (closeError) {
      throw aggregateFailure('Guides media manifest read and close failed', primaryError, [
        operationError('close Guides media manifest descriptor', target, closeError),
      ])
    }
    throw primaryError
  }
}

function verifyManifestIdentity(identity, workspace, mediaManifest, fsImpl = fs) {
  const current = openManifestIdentity(workspace, mediaManifest, fsImpl)
  let primaryError = null
  try {
    if (current.device !== identity.device || current.inode !== identity.inode || current.hash !== identity.hash) {
      throw new Error('Guides media manifest identity or hash changed during sidebar generation')
    }
  } catch (error) {
    primaryError = error
  } finally {
    try {
      fsImpl.closeSync(current.descriptor)
    } catch (closeError) {
      const wrapped = operationError('close verified Guides media manifest descriptor', current.target, closeError)
      primaryError = primaryError
        ? aggregateFailure('Guides media manifest verification and close failed', primaryError, [wrapped])
        : wrapped
    }
  }
  if (primaryError) throw primaryError
}

function generateGuidesSidebars({
  workspace,
  mediaManifest,
  site = undefined,
  spawnSync = defaultSpawnSync,
  fsImpl = fs,
  env = process.env,
  guidesTocSource = undefined,
  tocRoot = undefined,
  devRoot = undefined,
  stagedRoot = undefined,
  baselineRoot = undefined,
}) {
  if (!workspace) throw new Error('workspace is required')
  site = resolveBootstrapSite(site !== undefined ? site : env?.ZDOC_SITE)
  const resolvedSource = guidesTocSource !== undefined
    ? resolveGuidesTocSource({ GUIDES_TOC_SOURCE: guidesTocSource })
    : resolveGuidesTocSource(env)
  const effectiveTocRoot = tocRoot ?? (env?.DOCS_TOOLING_TOC_ROOT || undefined)
  const effectiveDevRoot = devRoot ?? (env?.DOCS_TOOLING_DEV_ROOT || undefined)
  const effectiveStagedRoot = stagedRoot ?? (env?.DOCS_TOOLING_STAGED_ROOT || undefined)
  const effectiveBaselineRoot = baselineRoot ?? (env?.DOCS_TOOLING_BASELINE_ROOT || undefined)
  let identity
  let quarantined = []
  let primaryError = null
  let committed = false
  const outputs = sidebarOutputs(site, { guidesTocSource: resolvedSource })
  try {
    identity = openManifestIdentity(workspace, mediaManifest, fsImpl)
    quarantined = quarantineSidebarOutputs(workspace, fsImpl, outputs)
    let args
    if (resolvedSource === 'git') {
      args = [
        path.join(__dirname, 'guides-toc-control-plane.js'),
        '--operation', 'write-sidebars',
        '--site', site,
        '--workspace', workspace,
      ]
      if (effectiveTocRoot) args.push('--toc-root', effectiveTocRoot)
      if (effectiveDevRoot) args.push('--dev-root', effectiveDevRoot)
      if (effectiveStagedRoot) args.push('--staged-root', effectiveStagedRoot)
      if (effectiveBaselineRoot) args.push('--baseline', effectiveBaselineRoot)
    } else {
      args = [
        path.join(workspace, 'packages/docs-tooling/src/lark/standalone-cli.js'),
        'fetch-lark-docs',
        '--manual', 'guides',
        '--sidebarOnly',
        '--skipSourceDown',
        '--offline',
        '--sidebarTargets', 'zilliz.saas,zilliz.paas',
        '--mediaManifest', mediaManifest,
      ]
      const bundle = require('../../packages/docs-tooling/src/lark/sharedPageBundle')
      if (site === 'en' && fsImpl.existsSync(path.join(workspace, bundle.ROOT))) args.push('--sharedBundle', bundle.ROOT)
      const cloudBundle = require('../../packages/docs-tooling/src/lark/cloudPageBundle')
      if (site === 'en' && fsImpl.existsSync(path.join(workspace, cloudBundle.ROOT))) args.push('--cloudBundle', cloudBundle.ROOT)
      const localizedBundle = require('../../packages/docs-tooling/src/lark/localizedPageBundle')
      if (site === 'zh-CN' && fsImpl.existsSync(path.join(workspace, localizedBundle.ROOT))) args.push('--localizedBundle', localizedBundle.ROOT)
    }
    const result = spawnSync(process.execPath, args, { cwd: workspace, stdio: 'inherit', env })
    if (result.error) throw new Error(`Guides sidebar generation could not spawn: ${result.error.message}`)
    if (result.signal) throw new Error(`Guides sidebar generation failed with signal ${result.signal}`)
    if (result.status !== 0) throw new Error(`Guides sidebar generation failed with status ${result.status}`)
    verifyManifestIdentity(identity, workspace, mediaManifest, fsImpl)
    if (site === 'zh-CN') {
      writeChineseToolsSidebar(workspace, outputs[0], outputs[2], fsImpl)
    }
    for (const entry of quarantined) {
      verifyOutputDirectoryIdentity(entry.directoryIdentity, fsImpl)
      requireRepoRelativeRegularFile(workspace, entry.relativePath, `Fresh generated sidebar ${entry.relativePath}`, fsImpl)
      verifyOutputDirectoryIdentity(entry.directoryIdentity, fsImpl)
    }
    committed = true
    const cleanupErrors = []
    for (const entry of quarantined) {
      if (!entry.backupMade) continue
      const removed = attempt(cleanupErrors, 'remove committed quarantine backup residue', entry.backupPath, () => {
        removeEntryPathIfPresent(entry, entry.backupPath, fsImpl)
      })
      if (removed) {
        entry.backupMade = false
        entry.backupPath = null
      }
    }
    if (cleanupErrors.length > 0) {
      throw new AggregateError(cleanupErrors, `Guides sidebars committed but backup cleanup failed: ${cleanupErrors.map(error => error.message).join('; ')}`)
    }
  } catch (error) {
    primaryError = error
    if (!committed) {
      primaryError = aggregateFailure(
        'Guides sidebar generation and recovery failed',
        primaryError,
        restoreQuarantinedOutputs(quarantined, fsImpl),
      )
    }
  } finally {
    if (identity) {
      try {
        fsImpl.closeSync(identity.descriptor)
      } catch (error) {
        const wrapped = operationError('close original Guides media manifest descriptor', identity.target, error)
        primaryError = primaryError
          ? aggregateFailure('Guides sidebar transaction and manifest close failed', primaryError, [wrapped])
          : wrapped
      }
    }
  }
  if (primaryError) throw primaryError
  return { outputs: [...outputs] }
}

if (require.main === module) {
  try {
    const { mediaManifest, baselineRoot, devRoot, stagedRoot, tocRoot } = parseArgs(process.argv.slice(2))
    generateGuidesSidebars({
      workspace: process.cwd(),
      mediaManifest,
      ...(baselineRoot ? { baselineRoot } : {}),
      ...(devRoot ? { devRoot } : {}),
      ...(stagedRoot ? { stagedRoot } : {}),
      ...(tocRoot ? { tocRoot } : {}),
    })
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}

module.exports = {
  generateGuidesSidebars,
  extractSidebarCategory,
  parseArgs,
  requireRepoRelativeRegularFile,
  SIDEBAR_OUTPUTS,
  sidebarOutputs,
  openManifestIdentity,
  quarantineSidebarOutputs,
}
