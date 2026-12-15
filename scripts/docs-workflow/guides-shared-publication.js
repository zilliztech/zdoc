#!/usr/bin/env node
'use strict'
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const {ROOT, loadBundle} = require('../../packages/docs-tooling/src/lark/sharedPageBundle')
const publication = require('../../packages/docs-tooling/src/lark/sharedPagePublication')
const {outputPathPattern} = require('../../packages/docs-tooling/src/lark/sharedGroups')
const {safeHandoffPath} = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
const {hashSnapshot} = require('../../packages/docs-tooling/src/lark/sourceCompleteness')
const {promoteCandidateSnapshot, writeSnapshot} = require('../../packages/docs-tooling/src/lark/sourceSnapshot')

const GUIDES_OUTPUT_PATTERN = outputPathPattern('guides')
const SHA40_RE = /^[0-9a-f]{40}$/u
const SHA256_RE = /^[0-9a-f]{64}$/u

function requireSha40(value, flagName) {
  if (typeof value !== 'string' || !SHA40_RE.test(value)) {
    throw new Error(`${flagName} must be a 40-character lowercase hexadecimal Git SHA`)
  }
  return value
}

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function assertSafePathUnderRoot(rootDir, relativePath, label) {
  if (typeof relativePath !== 'string' || !safeHandoffPath(relativePath)) {
    throw new Error(`Unsafe ${label} path: ${String(relativePath)}`)
  }
  const canonicalRoot = fs.realpathSync(path.resolve(rootDir))
  const resolved = path.resolve(canonicalRoot, ...relativePath.split('/'))
  if (!resolved.startsWith(`${canonicalRoot}${path.sep}`)) {
    throw new Error(`${label} escapes workspace: ${relativePath}`)
  }
  let current = canonicalRoot
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment)
    let stat = null
    try { stat = fs.lstatSync(current) } catch (error) { if (error.code !== 'ENOENT') throw error }
    if (stat && stat.isSymbolicLink()) {
      throw new Error(`${label} must not traverse symlinks: ${relativePath}`)
    }
  }
  return resolved
}

function stagedPathForSharedOutput(outputPath) {
  if (typeof outputPath !== 'string' || !safeHandoffPath(outputPath) || !GUIDES_OUTPUT_PATTERN.test(outputPath)) {
    throw new Error(`Unauthorized shared Guides output path: ${String(outputPath)}`)
  }
  if (outputPath.startsWith('content/en/guides/')) {
    return path.posix.join('tmp/docs-tooling/en/guides', outputPath)
  }
  if (outputPath.startsWith('content/en/byoc/')) {
    return path.posix.join('tmp/docs-tooling/en/guides-byoc', outputPath)
  }
  throw new Error(`Shared Guides output path must target content/en/guides or content/en/byoc: ${outputPath}`)
}

function writeStagedFile(workspace, stagedRelPath, bytes, label) {
  const target = assertSafePathUnderRoot(workspace, stagedRelPath, label)
  fs.mkdirSync(path.dirname(target), {recursive: true})
  assertSafePathUnderRoot(workspace, path.posix.dirname(stagedRelPath), `${label} parent`)
  const tmp = `${target}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
  fs.writeFileSync(tmp, bytes, {flag: 'wx'})
  try {
    fs.renameSync(tmp, target)
  } catch (error) {
    fs.rmSync(tmp, {force: true})
    throw error
  }
}

function stageSharedOutputs({workspace, bundleRoot = path.join(workspace, ROOT), masterSha = null, devBaselineSha = null, loadBundleImpl = loadBundle}) {
  const verifiedMasterSha = requireSha40(masterSha, '--master-sha')
  const verifiedDevBaselineSha = requireSha40(devBaselineSha, '--dev-baseline-sha')
  if (!fs.existsSync(bundleRoot)) return {staged: [], removed: []}
  const handoff = loadBundleImpl(bundleRoot, {
    masterSha: verifiedMasterSha,
    devBaselineSha: verifiedDevBaselineSha,
  })
  const staged = []
  const removed = []

  const stageEntry = (output, label) => {
    const stagedRel = stagedPathForSharedOutput(output.path)
    const bytes = handoff.files.get(output.file)
    if (!bytes) throw new Error(`Missing bundled ${label} file: ${output.file}`)
    if (typeof output.sha256 !== 'string' || !SHA256_RE.test(output.sha256)) {
      throw new Error(`Missing or invalid bundled ${label} sha256 digest: ${output.path}`)
    }
    if (sha256(bytes) !== output.sha256) {
      throw new Error(`Bundled ${label} digest mismatch: ${output.path}`)
    }
    writeStagedFile(workspace, stagedRel, bytes, label)
    staged.push(stagedRel)
  }

  for (const outcome of handoff.bundle.outcomes || []) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      for (const output of outcome.outputs || []) {
        stageEntry(output, 'shared output')
      }
      continue
    }
    if (outcome.status === 'fallback') {
      for (const output of outcome.baseline?.outputs || []) {
        stageEntry(output, 'shared fallback output')
      }
      continue
    }
    if (outcome.status === 'retired') {
      for (const removedOutput of outcome.removed_outputs || []) {
        const stagedRel = stagedPathForSharedOutput(removedOutput)
        const target = assertSafePathUnderRoot(workspace, stagedRel, 'retired shared output')
        if (fs.existsSync(target)) {
          const stat = fs.lstatSync(target)
          if (stat.isSymbolicLink() || !stat.isFile()) {
            throw new Error(`Retired shared stage target must be a regular file: ${stagedRel}`)
          }
          fs.rmSync(target, {force: true})
          removed.push(stagedRel)
        }
      }
      continue
    }
    throw new Error(`Unknown shared outcome status: ${String(outcome.status)}`)
  }

  return {
    staged: [...new Set(staged)].sort(),
    removed: [...new Set(removed)].sort(),
  }
}

function main(argv) {
  const args = Object.fromEntries(argv.reduce((pairs, value, index) => value.startsWith('--') ? [...pairs, [value.slice(2), argv[index + 1]]] : pairs, []))
  const workspace = path.resolve(args.workspace || '.')
  const bundleRoot = path.join(workspace, ROOT)
  const operation = args.operation === undefined ? 'finalize' : args.operation
  if (operation === 'validate') {
    // Legacy retained checkpoints have no shared authority and retain their validation behavior.
    if (!fs.existsSync(path.join(workspace, publication.MANIFEST)) && !fs.existsSync(path.join(workspace, args.snapshot))) return
    const snapshot = JSON.parse(fs.readFileSync(path.join(workspace, args.snapshot), 'utf8'))
    if (!fs.existsSync(path.join(workspace, publication.MANIFEST)) && !snapshot.records?.some(row => row.source_kind === 'shared-page')) return
    publication.publishedEvidence(workspace, snapshot)
    return
  }
  if (operation === 'stage') {
    const verifiedMasterSha = requireSha40(args['master-sha'], '--master-sha')
    const verifiedDevBaselineSha = requireSha40(args['dev-baseline-sha'], '--dev-baseline-sha')
    return stageSharedOutputs({
      workspace,
      bundleRoot,
      masterSha: verifiedMasterSha,
      devBaselineSha: verifiedDevBaselineSha,
    })
  }
  if (!fs.existsSync(bundleRoot)) return
  const handoff = loadBundle(bundleRoot, {masterSha: args['master-sha'], devBaselineSha: args['dev-baseline-sha']})
  if (operation === 'finalize') {
    const candidate = JSON.parse(fs.readFileSync(path.join(workspace, args.candidate), 'utf8'))
    publication.finalizePublication({workspace, handoff, candidate})
  } else if (operation === 'promote') {
    const effective = JSON.parse(fs.readFileSync(path.join(workspace, publication.EFFECTIVE), 'utf8'))
    const promoted = promoteCandidateSnapshot(effective, {manual: 'guides', buildEnv: 'uat', allowEmptySharedEffective: true, sourceDir: args['source-dir'],
      targetsBuilt: ['zilliz.saas', 'zilliz.paas'], sourceBranch: args['source-branch'], publishUrl: 'https://docs.cloud-uat3.zilliz.com', linkCheckRemote: 'https://docs.zilliz.com'})
    // A fresh finalize binds the authority to the effective composition; a
    // replayed round republishes the pinned authority verbatim, which binds the
    // promoted snapshot it was last persisted with. Validate against that bound
    // form — row evidence is identical either way, only the hash regime differs.
    const authorityFile = path.join(workspace, publication.MANIFEST, '_publication.json')
    const authoritySha = fs.existsSync(authorityFile)
      ? JSON.parse(fs.readFileSync(authorityFile)).effective_sha256 : hashSnapshot(effective)
    const bindsPromoted = authoritySha === hashSnapshot(promoted)
    const bindsEffective = authoritySha === hashSnapshot(effective)
    if (!bindsPromoted && !bindsEffective) {
      throw new Error('Shared publication: the replayed authority binds neither this round\'s effective composition nor its promoted snapshot; promote arguments (source branch, publish URL) likely changed since the last published round')
    }
    publication.publishedEvidence(workspace, bindsPromoted ? promoted : effective)
    writeSnapshot(path.join(workspace, args.output), promoted)
    const authority = JSON.parse(fs.readFileSync(authorityFile))
    authority.effective_sha256 = hashSnapshot(promoted)
    fs.writeFileSync(authorityFile, JSON.stringify(authority, null, 2) + '\n')
  } else throw new Error('Unknown shared publication operation')
}
if (require.main === module) {try {main(process.argv.slice(2))} catch (error) {console.error(error); process.exitCode = 1}}
module.exports = {main, stageSharedOutputs}
