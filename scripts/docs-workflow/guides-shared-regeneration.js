'use strict'

// Source-stage replay I/O. Checkpoint consumers only validate its bounded proof.
const fs = require('node:fs')
const path = require('node:path')
const yaml = require('js-yaml')
const {loadTypeScript} = require('../lib/load-typescript')
const {digest, git, gitBlobs, gitInventory, regularBytes} = require('../../packages/docs-tooling/src/lark/sharedPageFetch')
const {safeHandoffPath, sharedReceiptPath, validateSharedReceipt} = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
const {validateImageBaseUrl} = require('../../packages/docs-tooling/src/lark/sharedImageUploader')
const renderIdentity = require('../../packages/docs-tooling/src/lark/sharedPageRenderIdentity')
const {runBuild} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/commands/build.ts'))
const {collectReferences} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/core/links/references.ts'))
const {parseVariants, variantFileName, variantSidecarName, variantReceiptEntries} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/core/variants.ts'))
const {auditRecoveryInputs, createRecoverInputMissingError} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/core/handoff/recovery.ts'))
const {HttpImageFetcher} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/adapters/images.ts'))
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const outputKey = row => `${row.manual}:${row.path}`
const sorted = rows => [...rows].sort((a, b) => outputKey(a).localeCompare(outputKey(b)))
const projected = rows => sorted(rows).map(({manual, path, sha256}) => ({manual, path, sha256}))
const {sharedGroupConfig} = require('../../packages/docs-tooling/src/lark/sharedGroups')
const {detectGuidesLegacyDriftInTree} = require('../../packages/docs-tooling/src/shared-docs/adapters/guides-config-paths.cjs')
// Dev verification roots per group: the group's manual trees plus the group-owned
// snapshot and receipt roots. For guides this reproduces the historical literal list.
const devRootsFor = group => [...groupDevRoots(group), sharedGroupConfig(group).snapshotPath, `generated/en/manifests/shared-pages/${group}`]
const groupDevRoots = group => [...new Set([...sharedGroupConfig(group).byManual.values()].map(entry => entry.treeRoot))].sort()
function mismatch(page, file, expected, actual, manual = null, message = 'Receipt regeneration differs') {
  const detail = [{page, manual, file, expected, actual, configuration: `shared-docs/pages/${page}/page.yaml`}]
  return Object.assign(new Error(`[PUBLISH_REGEN_MISMATCH] ${page}: ${message}: ${file}; expected ${expected}; actual ${actual}`), {code: 'PUBLISH_REGEN_MISMATCH', detail})
}
function requireEqual(a, b, receipt, file, message) { if (!equal(a, b)) throw mismatch(receipt.page, file, digest(JSON.stringify(a)), digest(JSON.stringify(b)), null, message) }
function draftInputs(receipt) {
  const inputs = structuredClone(receipt.inputs)
  if (typeof inputs.fetch.navigation !== 'string') inputs.fetch.navigation = digest(JSON.stringify(inputs.fetch.navigation))
  return inputs
}
function rewriteImageDestinations(markdown, images, base) {
  validateImageBaseUrl(base)
  const objects = new Set(images.map(image => image.object)), edits = new Map()
  for (const reference of collectReferences(markdown).images) if (objects.has(reference.url)) edits.set(reference.start, {...reference, value: `${base}/${reference.url}`})
  for (const edit of [...edits.values()].sort((a, b) => b.start - a.start)) markdown = markdown.slice(0, edit.start) + edit.value + markdown.slice(edit.end)
  return markdown
}
function installedMd2md() {
  let root = path.dirname(require.resolve('@zilliz/mdtomd/blocks.js', {paths: [path.resolve(__dirname, '../../packages/docs-tooling')]}))
  while (!fs.existsSync(path.join(root, 'package.json'))) root = path.dirname(root)
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json')))
  if (pkg.name !== '@zilliz/mdtomd') throw Error('Unexpected md2md package identity')
  return pkg.version
}
// The root override isolates synthetic tooling fixtures; production uses this executing checkout.
function assertToolIdentity(tools, {root = path.resolve(__dirname, '../..')} = {}) {
  if (git(root, ['rev-parse', 'HEAD']).toString().trim() !== tools.zdoc || installedMd2md() !== tools.md2md) throw Error('Executing tooling identity does not match receipt')
  // Generated dev state is deliberately excluded; executable source/config may not drift.
  // src/markdown is pinned because the shared-docs build repair depends on
  // accidentalMathSpans.js: its bytes are part of the reproduced output identity.
  const roots = ['scripts', 'packages/docs-tooling/src/shared-docs', 'packages/docs-tooling/src/markdown', 'packages/docs-tooling/src/manuals',
    'packages/docs-ui/src/shared/utils/docHeadingTags.ts', 'packages/docs-tooling/package.json', 'package.json', 'pnpm-lock.yaml']
  const inventory = gitInventory(root, tools.zdoc, roots)
  for (const file of inventory) if (digest(regularBytes(root, file.path)) !== file.sha256) throw Error(`Executing tooling drift: ${file.path}`)
  // Loaded lark modules are re-checked against Git every call: the working tree is
  // live and must be allowed to drift between two calls of identical inputs.
  const modules = Object.keys(require.cache)
    .filter(file => file.startsWith(`${root}/packages/docs-tooling/src/lark/`) && !file.includes('/meta/'))
    .map(file => path.relative(root, file)).sort()
  const committed = gitBlobs(root, tools.zdoc, modules)
  for (const [index, relative] of modules.entries()) if (!committed[index].equals(fs.readFileSync(path.join(root, relative)))) throw Error(`Executing tooling drift: ${relative}`)
}
function verifyInventory(repository, commit, roots, expected, receipt) {
  const actual = gitInventory(repository, commit, roots).map(({path, sha256}) => ({path, sha256}))
  const map = new Map(actual.map(row => [row.path, row.sha256]))
  for (const file of expected) if (map.get(file.path) !== file.sha256) throw mismatch(receipt.page, file.path, file.sha256, map.get(file.path) || null, null, 'Pinned Git input differs')
  const ordered = files => [...files].sort((a, b) => a.path.localeCompare(b.path))
  requireEqual(ordered(actual), ordered(expected), receipt, roots.join(','), 'Pinned input inventory is incomplete')
}
/** Materialize the pinned tree through one batched Git read instead of one process
 *  spawn per file; per-file fail-closed digest checks against the receipt inventory
 *  remain, and outputs stay write-exclusive. */
function hydrate(repository, commit, inventory, destination, receipt) {
  fs.mkdirSync(destination, {recursive: true})
  const blobs = gitBlobs(repository, commit, inventory.map(file => file.path))
  for (const [index, file] of inventory.entries()) {
    const sha = digest(blobs[index])
    if (sha !== file.sha256) throw mismatch(receipt.page, file.path, file.sha256, sha)
    const target = path.join(destination, file.path)
    fs.mkdirSync(path.dirname(target), {recursive: true}); fs.writeFileSync(target, blobs[index], {flag: 'wx'})
  }
}
function compareOutputs(receipt, candidate, rebuilt) {
  const expected = new Map(receipt.outputs.map(row => [outputKey(row), row]))
  const before = new Map(candidate.map(row => [outputKey(row), row])), after = new Map(rebuilt.map(row => [outputKey(row), row]))
  const errors = []
  for (const key of new Set([...expected.keys(), ...before.keys(), ...after.keys()])) {
    const target = expected.get(key), first = before.get(key), second = after.get(key), row = target || first || second
    const actual = second ? digest(second.bytes) : null, firstHash = first ? digest(first.bytes) : null
    if (!target || !first || !second || actual !== target.sha256 || firstHash !== target.sha256 || !Buffer.from(first.bytes).equals(Buffer.from(second.bytes))) {
      errors.push({...mismatch(receipt.page, row.path, target?.sha256 || null, actual, row.manual).detail[0], candidate: firstHash})
    }
  }
  if (before.size !== candidate.length || after.size !== rebuilt.length) errors.push(mismatch(receipt.page, 'outputs', 'unique outputs', 'duplicates').detail[0])
  if (errors.length) throw Object.assign(new Error(`[PUBLISH_REGEN_MISMATCH] ${receipt.page}: ${errors.map(row => `${row.manual}:${row.file} expected=${row.expected} actual=${row.actual} candidate=${row.candidate}`).join('; ')}`), {code: 'PUBLISH_REGEN_MISMATCH', detail: errors})
}
function validateRegenerationEvidence(proof, receipt, outputs) {
  const expected = {schema_version: 1, page: receipt.page, inputs_sha256: digest(JSON.stringify(draftInputs(receipt))),
    channel: receipt.channel, tools: receipt.inputs.tools, outputs: projected(receipt.outputs)}
  if (!receipt.inputs.fetch.render_targets || !equal(proof, expected)) throw mismatch(receipt.page, 'regeneration.json', digest(JSON.stringify(expected)), proof ? digest(JSON.stringify(proof)) : null, null, 'Unbound replay evidence')
  if (outputs) compareOutputs(receipt, outputs, outputs)
  return proof
}
function commitExists(repository, commit) {
  if (!repository || !fs.existsSync(repository)) return false
  try {
    const result = git(repository, ['cat-file', '--batch-check'], {input: `${commit}^{commit}\n`}).toString().trim()
    return /^[a-f0-9]{40} commit \d+$/.test(result)
  } catch {
    return false
  }
}
function gitPathsAtCommit(repository, commit, roots) {
  const entries = git(repository, ['ls-tree', '-r', '-z', commit, '--', ...roots]).toString().split('\0').filter(Boolean)
  const paths = new Set()
  for (const line of entries) {
    const match = /^(\d+) blob ([a-f0-9]{40})\t(.+)$/.exec(line)
    if (match && ['100644', '100755'].includes(match[1]) && safeHandoffPath(match[3])) paths.add(match[3])
  }
  return paths
}
async function buildPinnedReceiptOutputs({receipt, navigation, repositoryRoot, baselineRoot, repo, scratch, group, accepted, assertToolIdentity: checkTools}) {
  const inputs = receipt.inputs, base = validateImageBaseUrl(inputs.fetch.image_base_url)
  const overlayRoot = `shared-docs/${group}`
  const groupConfig = sharedGroupConfig(group)
  requireEqual(draftInputs(receipt).fetch.navigation, digest(JSON.stringify(navigation)), receipt, 'navigation', 'Navigation digest mismatch')
  await (checkTools || assertToolIdentity)(inputs.tools)
  const zdocRoots = group === 'guides' ? [overlayRoot, 'config/guides/en'] : [overlayRoot]
  verifyInventory(repositoryRoot, inputs.zdoc.commit, zdocRoots, inputs.zdoc.files, receipt)
  if (group === 'guides') {
    const drift = detectGuidesLegacyDriftInTree('en', inputs.zdoc.files.map(file => file.path))
    if (drift.drift) throw Object.assign(new Error(drift.message), {code: 'SHARED_CONFIG_LEGACY_DRIFT'})
  }
  verifyInventory(baselineRoot, inputs.dev.commit, devRootsFor(group), inputs.dev.files, receipt)
  for (const version of ['current', 'next']) verifyInventory(repo, inputs.milvus_docs[version], ['site/en'],
    inputs.milvus_docs.files.filter(file => file[version]).map(file => ({path: file.path, sha256: file[version]})), receipt)
  let fresh
  try {
    fs.mkdirSync(scratch, {recursive: true}); fresh = fs.mkdtempSync(path.join(fs.realpathSync(scratch), 'receipt-replay-'))
    const master = path.join(fresh, 'master'), dev = path.join(fresh, 'dev'), upstream = path.join(fresh, 'upstream')
    hydrate(repositoryRoot, inputs.zdoc.commit, inputs.zdoc.files, master, receipt)
    hydrate(baselineRoot, inputs.dev.commit, inputs.dev.files, dev, receipt)
    for (const root of groupDevRoots(group)) fs.mkdirSync(path.join(dev, root), {recursive: true})
    // A local object-only clone supplies ancestry without reading a mutable checkout or branch head.
    git(fresh, ['clone', '--quiet', '--shared', '--no-checkout', '--', path.resolve(repo), upstream])
    const source = yaml.load(fs.readFileSync(path.join(master, `${overlayRoot}/source.yaml`), 'utf8'))
    git(upstream, ['update-ref', `refs/heads/${source.track}`, inputs.milvus_docs.next])
    const configFile = `${overlayRoot}/pages/${receipt.page}/page.yaml`
    const config = yaml.load(fs.readFileSync(path.join(master, configFile), 'utf8'))
    const lock = yaml.load(fs.readFileSync(path.join(master, `${overlayRoot}/pages/${receipt.page}/lock.yaml`), 'utf8'))
    for (const version of ['current', 'next']) requireEqual(inputs.milvus_docs[version], lock[version], receipt, configFile, 'Lock identity differs')
    // Adopted variant claims must match the hydrated pinned tree: same files, same digests,
    // same provenance. Either side drifting is a receipt integrity failure.
    const readVariantFile = name => {
      try { return fs.readFileSync(path.join(master, overlayRoot, 'pages', receipt.page, name), 'utf8') }
      catch (error) { if (error.code === 'ENOENT') return undefined; throw error }
    }
    const rawVariants = {}
    for (const channel of ['current', 'next']) {
      const text = readVariantFile(variantFileName(channel))
      const provenanceText = readVariantFile(variantSidecarName(channel))
      if (text === undefined && provenanceText !== undefined) throw Error(`${variantSidecarName(channel)} requires ${variantFileName(channel)}`)
      if (text !== undefined) rawVariants[channel] = {text, provenanceText}
    }
    const parsedVariants = parseVariants(rawVariants, {})
    if ('errors' in parsedVariants) throw Error(JSON.stringify(parsedVariants.errors))
    requireEqual(inputs.variants ?? [], variantReceiptEntries(parsedVariants.variants, receipt.page, value => digest(value)),
      receipt, configFile, 'Variant identity differs')
    const targets = structuredClone(inputs.fetch.render_targets.targets)
    const row = navigation.navigationRecords.filter(row => row.source_kind === 'shared-page' && row.shared_page?.page === receipt.page)
    if (row.length !== 1) throw Error('Missing unique authenticated render record')
    const groupSnapshot = groupConfig.snapshotPath
    const previous = inputs.dev.files.some(file => file.path === groupSnapshot) ? JSON.parse(fs.readFileSync(path.join(dev, groupSnapshot))).records.find(record => record.record_id === row[0].record_id) : null
    for (const target of targets) {
      if (!config.publish.some(item => item.manual === target.manual && item.path === target.path)) throw mismatch(receipt.page, configFile, 'configured target', JSON.stringify(target), target.manual)
      const root = groupConfig.byManual.get(target.manual).contentRoot
      const old = (previous?.output_paths || []).filter(file => file.startsWith(`${root}/`) && /\.mdx?$/.test(file))
      const existing = ['.md', '.mdx'].filter(ext => fs.existsSync(path.join(dev, root, target.path + ext)))
      const extension = old.length ? path.extname(old[0]) : existing[0] || '.mdx'
      requireEqual(target.extension, extension, receipt, configFile, 'Retained extension differs')
      requireEqual(target.navigation.sidebar_label, row[0].labels || row[0].title, receipt, configFile, 'Frozen label differs')
    }
    const fetchContext = {page: receipt.page, targets, recordedImages: new Map(inputs.images.map(image => [image.source, image.sha256])),
      records: navigation.navigationRecords.map(row => ({record_id: row.record_id, slug: row.slug, placement_type: row.placement_type, publish_targets: row.targets, output_paths: {}}))}
    let built, log = ''
    const code = await runBuild({sharedDocs: path.join(master, overlayRoot), repo: upstream, dev, out: path.join(fresh, 'built'), page: receipt.page},
      text => {log += text}, {repositoryRoot: master, fetchContext, fetcher: {async fetch(source) {if (!accepted.has(source)) throw Error(`Unrecorded image: ${source}`); return Uint8Array.from(accepted.get(source))}},
        readAcceptedImage: async source => {if (!accepted.has(source)) throw Error(`Missing accepted image: ${source}`); return Uint8Array.from(accepted.get(source))}, onBuilt: pages => {built = pages}})
    if (code || !built) throw Error(`Independent build failed: ${log}`)
    const replayImages = new Map()
    for (const output of built) for (const image of output.images) replayImages.set(image.original, {source: image.original, sha256: image.sha256, object: image.address})
    requireEqual([...replayImages.values()].sort((a, b) => a.source.localeCompare(b.source)), [...inputs.images].sort((a, b) => a.source.localeCompare(b.source)), receipt, 'images', 'Image manifest differs')
    return built.map(output => ({manual: output.manual, path: `${groupConfig.byManual.get(output.manual).contentRoot}/${output.path}${output.extension}`,
      bytes: Buffer.from(rewriteImageDestinations(output.mdx, inputs.images, base))}))
  } finally { if (fresh) fs.rmSync(fresh, {recursive: true, force: true}) }
}
async function regenerateReceipt(options, dependencies = {}) {
  const {receipt, navigation, repositoryRoot, baselineRoot, repo, scratch, outputs, readAcceptedImage} = options
  const group = options.group ?? receipt.shared_page?.group ?? 'guides'
  const overlayRoot = `shared-docs/${group}`
  try {
    validateSharedReceipt(receipt, {group, page: receipt.page})
    if (!receipt.inputs.fetch.render_targets) throw Error('Legacy receipt is upgrade-comparison-only; no live replay proof')
    const accepted = new Map()
    for (const image of receipt.inputs.images) {
      const bytes = Buffer.from(await readAcceptedImage(image.source, image.sha256))
      if (digest(bytes) !== image.sha256) throw mismatch(receipt.page, image.object, image.sha256, digest(bytes))
      accepted.set(image.source, bytes)
    }
    const rebuilt = await buildPinnedReceiptOutputs({receipt, navigation, repositoryRoot, baselineRoot, repo, scratch, group, accepted,
      assertToolIdentity: dependencies.assertToolIdentity})
    compareOutputs(receipt, outputs, rebuilt)
    return validateRegenerationEvidence({schema_version: 1, page: receipt.page, inputs_sha256: digest(JSON.stringify(draftInputs(receipt))),
      channel: receipt.channel, tools: structuredClone(receipt.inputs.tools), outputs: projected(receipt.outputs)}, receipt, rebuilt)
  } catch (error) {
    if (error.code === 'PUBLISH_REGEN_MISMATCH') throw error
    throw mismatch(receipt.page, `${overlayRoot}/pages/${receipt.page}/page.yaml`, 'verified receipt replay', error.message)
  }
}
function lstatOrNull(target) {
  try { return fs.lstatSync(target) }
  catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}
function assertSafeRecoveryOutput(out) {
  if (typeof out !== 'string' || !out || /[\0\r\n]/.test(out)) {
    throw new Error('Recovery output path must be a non-empty safe string')
  }
  const targetRoot = path.resolve(out)
  if (path.dirname(targetRoot) === targetRoot) {
    throw new Error(`Recovery output directory must not be filesystem root: ${targetRoot}`)
  }
  // Walk every existing ancestor from root down to parent and reject any symlink or non-directory.
  const ancestors = []
  for (let current = path.dirname(targetRoot); ; current = path.dirname(current)) {
    ancestors.push(current)
    if (path.dirname(current) === current) break
  }
  for (const ancestor of ancestors.reverse()) {
    const stat = lstatOrNull(ancestor)
    if (!stat) break
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error(`Recovery output ancestor must be a regular non-symlink directory: ${ancestor}`)
    }
  }
  // Inspect targetRoot via lstat so dangling symlinks are caught and rejected cleanly.
  const targetStat = lstatOrNull(targetRoot)
  if (targetStat) {
    if (targetStat.isSymbolicLink() || !targetStat.isDirectory() || fs.readdirSync(targetRoot).length) {
      throw new Error(`Recovery output directory must be empty or absent: ${targetRoot}`)
    }
  }
  return targetRoot
}
function writeRecoveredOutputs(out, receipt, rebuilt, group) {
  const targetRoot = assertSafeRecoveryOutput(out)
  const receiptPath = sharedReceiptPath(group, receipt.page)
  if (!safeHandoffPath(receiptPath)) throw new Error(`Unsafe recovered receipt path: ${receiptPath}`)
  fs.mkdirSync(path.dirname(targetRoot), {recursive: true})
  assertSafeRecoveryOutput(targetRoot)
  const stage = fs.mkdtempSync(path.join(path.dirname(targetRoot), '.shared-recovery-'))
  try {
    for (const output of rebuilt) {
      if (!safeHandoffPath(output.path)) throw new Error(`Unsafe recovered output path: ${output.path}`)
      const file = path.join(stage, output.path)
      fs.mkdirSync(path.dirname(file), {recursive: true})
      fs.writeFileSync(file, output.bytes, {flag: 'wx'})
    }
    const receiptFile = path.join(stage, receiptPath)
    fs.mkdirSync(path.dirname(receiptFile), {recursive: true})
    fs.writeFileSync(receiptFile, `${JSON.stringify(receipt, null, 2)}\n`, {flag: 'wx'})
    assertSafeRecoveryOutput(targetRoot)
    if (lstatOrNull(targetRoot)) fs.rmdirSync(targetRoot)
    fs.renameSync(stage, targetRoot)
  } catch (error) {
    fs.rmSync(stage, {recursive: true, force: true})
    throw error
  }
}
/** Recover and rebuild a shared page solely from its committed receipt, pinned Git
 *  repositories, and accepted image assets — without any temporary Fetch artifacts.
 *  Missing commits, sources, configs, or images fail closed with RECOVER_INPUT_MISSING
 *  before any output is materialized. */
async function recoverSharedPage(options, dependencies = {}) {
  const {receipt, repositoryRoot, baselineRoot, repo, scratch, out} = options
  const group = options.group ?? 'guides'
  const groupConfig = sharedGroupConfig(group)
  const overlayRoot = groupConfig.overlayRoot
  validateSharedReceipt(receipt, {group, page: receipt?.page, upstreamRepository: groupConfig.upstreamRepository,
    renderManuals: [...groupConfig.byManual].map(([manual, entry]) => ({manual, contentRoot: entry.contentRoot}))})
  if (out !== undefined) assertSafeRecoveryOutput(out)
  if (!receipt.inputs.fetch.render_targets) {
    throw createRecoverInputMissingError(receipt.page, [{kind: 'config', page: receipt.page, path: `${groupConfig.manifestDir}/${receipt.page}.json`,
      reason: 'Receipt does not carry pinned render_targets required for artifact-free recovery'}])
  }
  const navigation = options.navigation ?? (typeof receipt.inputs.fetch.navigation === 'object' ? receipt.inputs.fetch.navigation : null)
  if (!navigation) {
    throw createRecoverInputMissingError(receipt.page, [{kind: 'config', page: receipt.page, path: `${groupConfig.manifestDir}/${receipt.page}.json`,
      reason: 'Permanent navigation metadata is missing from receipt'}])
  }
  const inputs = receipt.inputs
  const zdocCommitPresent = commitExists(repositoryRoot, inputs.zdoc.commit)
  const devCommitPresent = commitExists(baselineRoot, inputs.dev.commit)
  const upstreamCommitsPresent = {
    current: commitExists(repo, inputs.milvus_docs.current),
    next: commitExists(repo, inputs.milvus_docs.next),
  }
  const presentZdocPaths = zdocCommitPresent ? gitPathsAtCommit(repositoryRoot, inputs.zdoc.commit, group === 'guides' ? [overlayRoot, 'config/guides/en'] : [overlayRoot]) : new Set()
  const presentDevPaths = devCommitPresent ? gitPathsAtCommit(baselineRoot, inputs.dev.commit, devRootsFor(group)) : new Set()
  const presentUpstreamPaths = {
    current: upstreamCommitsPresent.current ? gitPathsAtCommit(repo, inputs.milvus_docs.current, ['site/en']) : new Set(),
    next: upstreamCommitsPresent.next ? gitPathsAtCommit(repo, inputs.milvus_docs.next, ['site/en']) : new Set(),
  }
  const acceptedFetcher = new HttpImageFetcher(Math.ceil((options.imageTimeout ?? 120) * 1000))
  const imageBaseUrl = validateImageBaseUrl(inputs.fetch.image_base_url)
  const readImage = options.readAcceptedImage || (async (_source, _sha256, object) => acceptedFetcher.fetch(`${imageBaseUrl}/${object}`))
  const accepted = new Map()
  const missingImages = []
  for (const image of inputs.images) {
    try {
      const raw = await readImage(image.source, image.sha256, image.object)
      if (!raw || raw.byteLength === undefined) {
        missingImages.push({source: image.source, sha256: image.sha256, object: image.object, reason: `Accepted image unavailable: ${image.object}`})
        continue
      }
      accepted.set(image.source, Buffer.from(raw))
    } catch (error) {
      missingImages.push({source: image.source, sha256: image.sha256, object: image.object, reason: error?.message || `Accepted image unavailable: ${image.object}`})
    }
  }
  const missing = auditRecoveryInputs(receipt, {
    zdocCommitPresent, devCommitPresent, upstreamCommitsPresent,
    presentZdocPaths, presentDevPaths, presentUpstreamPaths, missingImages,
  }, {overlayRoot})
  if (missing.length) throw createRecoverInputMissingError(receipt.page, missing)
  // Every required input exists; verify image integrity before building so corrupt
  // bytes fail closed with PUBLISH_REGEN_MISMATCH rather than RECOVER_INPUT_MISSING.
  for (const image of inputs.images) {
    const bytes = accepted.get(image.source)
    if (digest(bytes) !== image.sha256) throw mismatch(receipt.page, image.object, image.sha256, digest(bytes))
  }
  let rebuilt
  try {
    rebuilt = await buildPinnedReceiptOutputs({receipt, navigation, repositoryRoot, baselineRoot, repo, scratch, group, accepted,
      assertToolIdentity: dependencies.assertToolIdentity})
    compareOutputs(receipt, rebuilt, rebuilt)
  } catch (error) {
    if (error.code === 'PUBLISH_REGEN_MISMATCH' || error.code === 'RECOVER_INPUT_MISSING') throw error
    throw mismatch(receipt.page, `${overlayRoot}/pages/${receipt.page}/page.yaml`, 'verified receipt recovery', error.message)
  }
  const proof = validateRegenerationEvidence({schema_version: 1, page: receipt.page, inputs_sha256: digest(JSON.stringify(draftInputs(receipt))),
    channel: receipt.channel, tools: structuredClone(inputs.tools), outputs: projected(receipt.outputs)}, receipt, rebuilt)
  const identity = renderIdentity.renderIdentity(renderIdentity.receiptProjection(inputs, receipt.page, group))
  if (out) writeRecoveredOutputs(out, receipt, rebuilt, group)
  return {page: receipt.page, receipt, outputs: rebuilt.map(output => ({...output, sha256: digest(output.bytes)})), proof, identity}
}
module.exports = {regenerateReceipt, recoverSharedPage, validateRegenerationEvidence, rewriteImageDestinations, assertToolIdentity, hydrate}
