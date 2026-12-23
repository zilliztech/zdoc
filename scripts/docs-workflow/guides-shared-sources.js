#!/usr/bin/env node
'use strict'

// The image bed base is a caller-supplied publication input. Capture it
// before any require: the lark dependency chain loads dotenv at module
// scope (today via sharedPageFetch's transitive requires), which would
// otherwise silently re-supply a base the caller deliberately withheld —
// guides-shared-sources.test.js pins the reject-on-missing contract, and
// that pin is unenforceable on any machine holding a repo-root .env
// unless the read happens before the side effect.
const imageBaseUrlFromEnv = process.env.IMAGE_BED_URL
const guidesTocSource = process.env.GUIDES_TOC_SOURCE

const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {loadTypeScript} = require('../lib/load-typescript')
const fetch = require('../../packages/docs-tooling/src/lark/sharedPageFetch')
const aliases = require('../../packages/docs-tooling/src/lark/sharedPageAliases')
const {validateSharedReceipt, readSharedReceipt, readActiveState, safeHandoffPath} = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
const {runBuild, readSharedDocs} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/commands/build.ts'))
const {parseLock} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/core/lock.ts'))
const {parseSourceConfig} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/core/config.ts'))
const {variantReceiptEntries} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/core/variants.ts'))
const {resolveManualPublication} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/manuals/registry.ts'))
const {createGuidesNavigationState} = require('../../packages/docs-tooling/src/lark/sourceSnapshot')
const {validateImageBaseUrl} = require('../../packages/docs-tooling/src/lark/sharedImageUploader')
const renderIdentity = require('../../packages/docs-tooling/src/lark/sharedPageRenderIdentity')
const {HttpImageFetcher} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/adapters/images.ts'))
const regeneration = require('./guides-shared-regeneration')
const {sharedGroupConfig} = require('../../packages/docs-tooling/src/lark/sharedGroups')
const SourceIndex = require('../../packages/docs-tooling/src/lark/larkSourceIndex')
const sharedRoot = 'shared-docs/guides'
const groupConfig = group => sharedGroupConfig(group)
function write(root, relative, bytes) {
  if (!safeHandoffPath(relative)) throw new Error('Unsafe source output path')
  const file = path.join(root, relative)
  fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, bytes, {flag: 'wx'})
}
function emptyDirectory(root) {
  const absolute = path.resolve(root)
  for (let current = absolute; ; current = path.dirname(current)) {
    if (fs.existsSync(current) && (fs.lstatSync(current).isSymbolicLink() || !fs.statSync(current).isDirectory())) throw new Error('Unsafe source output directory')
    if (path.dirname(current) === current) break
  }
  if (fs.existsSync(root) && fs.readdirSync(root).length) throw new Error('Source output directory must be empty')
}
/** Only Git's explicit no-matching-ref status is recoverable; transport/auth/I/O errors propagate. */
function prepareUpstream({repository, track, out, statusFile}) {
  const run = args => execFileSync('git', ['-c', 'credential.helper=', ...args], {
    encoding: 'utf8', timeout: 180000, maxBuffer: 16 * 1024 * 1024,
    env: {...process.env, GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1'},
  })
  run(['check-ref-format', `refs/heads/${track}`])
  emptyDirectory(out)
  const missing = () => {
    const status = {schema_version: 1, status: 'unavailable', code: 'SHARED_UPSTREAM_REF_MISSING', repository, track,
      message: `Configured upstream tracking branch is absent: ${track}`}
    write(path.dirname(statusFile), path.basename(statusFile), JSON.stringify(status, null, 2) + '\n')
    return status
  }
  try { run(['ls-remote', '--exit-code', '--heads', '--', repository, `refs/heads/${track}`]) }
  catch (error) { if (error.status === 2) return missing(); throw error }
  // This is a full-history clone of every branch, without storing a credential.
  run(['clone', '--no-checkout', '--no-tags', '--origin', 'origin', '--', repository, out])
  try { run(['-C', out, 'show-ref', '--verify', '--quiet', `refs/remotes/origin/${track}`]) }
  catch (error) { if (error.status === 1) return missing(); throw error }
  run(['-C', out, 'checkout', '--detach', `refs/remotes/origin/${track}`])
  run(['-C', out, 'branch', '--force', track, `refs/remotes/origin/${track}`])
  const status = {schema_version: 1, status: 'ready', repository, track}
  write(path.dirname(statusFile), path.basename(statusFile), JSON.stringify(status, null, 2) + '\n')
  return status
}
function lockedInventory(repo, commit, upstreamRoot = 'site/en') {
  try {
    try { fs.lstatSync(repo) }
    catch (error) {
      if (error.code === 'ENOENT') throw Object.assign(new Error('Selected upstream checkout was not prepared'), {code: 'SHARED_UPSTREAM_NOT_PREPARED'})
      throw error
    }
    // Batch-check reports a missing object as data (exit 0); failures of Git itself stay fatal.
    const result = fetch.git(repo, ['cat-file', '--batch-check'], {input: `${commit}^{commit}\n`}).toString().trim()
    if (result === `${commit}^{commit} missing`) throw Object.assign(new Error(`Locked upstream commit is unavailable: ${commit}`), {code: 'SHARED_UPSTREAM_LOCK_MISSING'})
    if (!/^[a-f0-9]{40} commit \d+$/.test(result)) throw Object.assign(new Error('Invalid upstream commit probe'), {hardStop: true})
    return fetch.gitInventory(repo, commit, [upstreamRoot])
  } catch (error) {
    if (error.status !== undefined || ['ENOENT', 'EACCES', 'ETIMEDOUT'].includes(error.code)) error.hardStop = true
    throw error
  }
}
function readCurrentSources(sourceDir, candidate) {
  return [...new Set(candidate.records.map(record => record.source_file).filter(Boolean))].sort().map(file => JSON.parse(fetch.regularBytes(sourceDir, file)))
}
function baselineFallback(data, recordId, baselineRoot, out, group = 'guides') {
  const active = data.active.pages.find(entry => entry.record === recordId) || null
  const outputs = []
  const record = data.previous_snapshot?.records?.find(row => row.record_id === recordId)
  let publication = null
  const groupPaths = groupConfig(group)
  if (record && record.source_kind !== 'shared-page' && !record.output_paths?.length && data.dev_files.some(row => row.path === groupPaths.publicationPath)) {
    const bytes = fetch.regularBytes(baselineRoot, groupPaths.publicationPath)
    publication = JSON.parse(bytes)
  }
  const paths = fetch.baselineOutputPaths(data.previous_snapshot, recordId, data.dev_files, publication)
  for (const file of paths) {
    if (!safeHandoffPath(file)) throw new Error('Unsafe baseline fallback path')
    const bytes = fetch.regularBytes(baselineRoot, file)
    const destination = `fallback/${recordId}/${file}`
    write(out, destination, bytes)
    outputs.push({path: file, file: destination, sha256: fetch.digest(bytes)})
  }
  let receipt = null
  if (active) {
    const file = `${groupPaths.manifestDir}/${active.page}.json`
    const bytes = fetch.regularBytes(baselineRoot, file)
    validateSharedReceipt(JSON.parse(bytes), {group, page: active.page})
    const destination = `fallback/${recordId}/receipt.json`
    write(out, destination, bytes); receipt = {path: file, file: destination, sha256: fetch.digest(bytes)}
  }
  return {outputs, receipt, active}
}
function receiptDraft({page, input, upstream, lock, outputs, images, channel, imageBaseUrl, renderTargets, variants, active = null, engineSha256, notes = [], repository = 'milvus-io/milvus-docs', overlayRoot = 'shared-docs/guides'}) {
  const byPath = new Map()
  for (const version of ['current', 'next']) for (const file of upstream[version]) {
    if (!byPath.has(file.path)) byPath.set(file.path, {path: file.path, current: null, next: null})
    byPath.get(file.path)[version] = file.sha256
  }
  let packageRoot = path.dirname(require.resolve('@zilliz/mdtomd/blocks.js', {paths: [path.resolve(__dirname, '../../packages/docs-tooling')]}))
  while (!fs.existsSync(path.join(packageRoot, 'package.json'))) {
    const parent = path.dirname(packageRoot)
    if (parent === packageRoot) throw new Error('Cannot identify installed md2md version')
    packageRoot = parent
  }
  const md2mdPackage = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'))
  if (md2mdPackage.name !== '@zilliz/mdtomd') throw new Error('Unexpected md2md package identity')
  const inputs = {
    milvus_docs: {repository, current: lock.current, next: lock.next, files: [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path))},
    zdoc: {repository: 'zilliztech/zdoc', commit: input.evidence.master_commit, files: input.evidence.files.map(({path, sha256}) => ({path, sha256}))},
    dev: {commit: input.evidence.dev_commit, files: input.evidence.dev_files.map(({path, sha256}) => ({path, sha256}))},
    fetch: {navigation: fetch.digest(JSON.stringify(input.evidence.navigation)), image_base_url: imageBaseUrl, render_targets: {schema_version: 1, targets: renderTargets}, active: active || null},
    tools: {zdoc: input.evidence.master_commit, md2md: md2mdPackage.version, engine_sha256: engineSha256},
    images: images.map(image => ({source: image.original, sha256: image.sha256, object: image.address})),
  }
  const adopted = variantReceiptEntries(variants, page, value => fetch.digest(value), overlayRoot)
  if (adopted.length) inputs.variants = adopted
  return {schema_version: 1, page, token: `shared-${page}`, inputs, outputs, channel: channel === 'current' ? null : channel, notes}
}
function receiptNotes(built) {
  const groups = new Map()
  for (const output of built) for (const note of output.notes) {
    const text = `${note.code}: ${note.message}; fields: ${[...note.fields].sort().join(', ')}`
    if (!groups.has(text)) groups.set(text, new Set())
    groups.get(text).add(output.manual)
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([text, manuals]) => manuals.size === built.length ? text : `${[...manuals].sort().join(', ')}: ${text}`)
}

// Keep observation outside generation. A forced publication must never
// depend on an optional baseline proof or a diagnostic result.
function createPagePlanner(options, data, imageBaseUrl) {
  const {repositoryRoot, baselineRoot, repo, sourceDir, candidate, rootToken, group = 'guides'} = options
  const groupPaths = groupConfig(group)
  // Zero-drift replay: a page whose planning identity equals the published
  // identity and whose canonical records are unchanged republishes the pinned
  // baseline receipt and bytes verbatim instead of rebuilding. Every doubt
  // returns a reason and the page takes the full build path below, so reuse can
  // never weaken the guarantees the build path authenticates.
  const rowsEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  let baselinePublication = null
  const upstreamLagMemo = new Map()
  const stripIdentity = row => {const copy = structuredClone(row); delete copy.shared_page; delete copy.output_paths; return copy}
  const stripNavIdentity = row => {const copy = structuredClone(row); if (copy.shared_page) copy.shared_page = {group: copy.shared_page.group, page: copy.shared_page.page}; return copy}
  const upstreamLagCounts = (repo, lock, track) => {
    const count = version => {
      const key = `${version}:${lock[version]}:${track}`
      if (!upstreamLagMemo.has(key)) {
        try { upstreamLagMemo.set(key, Number(fetch.git(repo, ['rev-list', '--count', `${lock[version]}..origin/${track}`]).toString().trim()) || 0) }
        catch { upstreamLagMemo.set(key, null) }
      }
      return upstreamLagMemo.get(key)
    }
    return {current: count('current'), next: count('next')}
  }
  const planReuse = (record, input, targets, activeEntry, previousReceipt, previousSnapshot) => {
    if (!activeEntry || !previousReceipt || !previousSnapshot) return {reason: 'no-baseline'}
    const previous = previousSnapshot.records?.find(row => row.record_id === record.record_id)
    const candidateRecord = candidate.records.find(row => row.record_id === record.record_id)
    const candidateNav = candidate.navigation_records?.find(row => row.record_id === record.record_id)
    const previousNav = previousSnapshot.navigation_records?.find(row => row.record_id === record.record_id)
    if (!previous || !candidateRecord || !candidateNav || !previousNav) return {reason: 'record-missing'}
    if (!rowsEqual(input.identity, previous.shared_page)) return {reason: 'identity'}
    if (!rowsEqual(stripIdentity(candidateRecord), stripIdentity(previous))) return {reason: 'record'}
    if (!rowsEqual(stripNavIdentity(candidateNav), stripNavIdentity(previousNav))) return {reason: 'navigation'}
    if (!Array.isArray(previousReceipt.inputs.fetch.render_targets?.targets)) return {reason: 'targets-missing'}
    if (previousReceipt.inputs.images?.length > 0 && previousReceipt.inputs.fetch.image_base_url !== imageBaseUrl) return {reason: 'image-base'}
    if (!rowsEqual(targets, previousReceipt.inputs.fetch.render_targets.targets)) return {reason: 'targets'}
    if (!data.dev_files.some(row => row.path === groupPaths.publicationPath)) return {reason: 'authority'}
    // One memoized read of the pinned authority: it embeds the entire previous
    // snapshot, so per-page re-parses would dominate the replay round.
    if (!baselinePublication) {
      baselinePublication = JSON.parse(fetch.regularBytes(baselineRoot, groupPaths.publicationPath))
    }
    const proof = baselinePublication.regeneration?.[record.record_id] || null
    if (!proof) return {reason: 'proof'}
    const outputs = []
    for (const output of previousReceipt.outputs) {
      const bytes = fetch.regularBytes(baselineRoot, output.path)
      if (fetch.digest(bytes) !== output.sha256) return {reason: 'output'}
      outputs.push({manual: output.manual, path: output.path, file: `reused/${record.record_id}/${output.path}`, sha256: output.sha256})
    }
    const receiptBytes = fetch.regularBytes(baselineRoot, previous.shared_page.record)
    const receipt = {path: previous.shared_page.record, file: `reused/${record.record_id}/receipt.json`, sha256: fetch.digest(receiptBytes)}
    return {reason: 'eligible', reuse: {outputs, receiptBytes, receipt, proof}}
  }
  // Cache immutable read-only checks/indexes within this run while preserving per-record
  // fallback isolation if any record carries distinct evidence or invalid state.
  const verifiedInventories = new Set()
  const assertInventoryOnce = (root, inventory) => {
    if (!Array.isArray(inventory)) return fetch.assertInventory(root, inventory)
    const key = `${root}\0${fetch.digest(JSON.stringify(inventory))}`
    if (verifiedInventories.has(key)) return
    fetch.assertInventory(root, inventory)
    verifiedInventories.add(key)
  }
  let sharedSourceIndex = null
  if (sourceDir) {
    try { sharedSourceIndex = SourceIndex.load(sourceDir) } catch { sharedSourceIndex = null }
  }
  let baselineActiveCache = {loaded: false, value: null}
  const getBaselineActiveState = () => {
    if (!baselineActiveCache.loaded) baselineActiveCache = {loaded: true, value: readActiveState(baselineRoot, group)}
    return baselineActiveCache.value
  }
  let baselineSnapshotCache = {loaded: false, value: null}
  const getBaselineSnapshot = () => {
    if (!baselineSnapshotCache.loaded) baselineSnapshotCache = {loaded: true, value: JSON.parse(fetch.regularBytes(baselineRoot, groupPaths.snapshotPath))}
    return baselineSnapshotCache.value
  }
  return async function prepare(record, {checkReuse, inspect = false}) {
    const input = data.inputs[record.record_id], page = input.identity.page
    if (options.upstreamStatus?.status === 'unavailable') {
      if (options.upstreamStatus.code !== 'SHARED_UPSTREAM_REF_MISSING') throw Object.assign(new Error('Invalid upstream setup status'), {hardStop: true})
      throw Object.assign(new Error(options.upstreamStatus.message), {code: options.upstreamStatus.code})
    }
    assertInventoryOnce(repositoryRoot, input.evidence.files); assertInventoryOnce(baselineRoot, input.evidence.dev_files)
    const expectedOverlayPaths = ['source.yaml', 'links.yaml', 'presentation/cloud-sdk-tabs.yaml', `pages/${page}/page.yaml`, `pages/${page}/lock.yaml`]
    for (const file of expectedOverlayPaths) if (!input.evidence.files.some(entry => entry.path === `${groupPaths.overlayRoot}/${file}`)) {
      throw Object.assign(new Error(`Missing pinned input: ${file}`), file === `pages/${page}/page.yaml` ? {code: 'OWNERSHIP_CONFIG_MISSING'} : {})
    }
    const expectedSharedConfigPaths = group === 'guides'
      ? ['config/guides/en/Variables.json', 'config/guides/en/product-names.yaml']
      : [`${groupPaths.overlayRoot}/Variables.json`, `${groupPaths.overlayRoot}/product-names.yaml`]
    for (const filePath of expectedSharedConfigPaths) if (!input.evidence.files.some(entry => entry.path === filePath)) {
      throw new Error(`Missing pinned input: ${filePath}`)
    }
    const shared = await readSharedDocs(path.join(repositoryRoot, groupPaths.overlayRoot), repositoryRoot, [page])
    if ('errors' in shared) throw Object.assign(new Error('Shared config validation failed'), {detail: shared.errors})
    const source = parseSourceConfig(shared.sourceYaml, {page, channel: 'both'})
    if ('errors' in source) throw new Error(JSON.stringify(source.errors))
    const lockText = shared.pages.get(page)?.lockYaml
    if (!lockText) throw new Error('Fetch requires a committed lock.yaml; branch HEAD cannot replace a lock')
    const parsedLock = parseLock(lockText, {page, channel: 'both'})
    if ('errors' in parsedLock) throw new Error(JSON.stringify(parsedLock.errors))
    const lock = parsedLock.lock
    // source.yaml stores the clone URL; receipts pin the owner/repo identity.
    const upstreamRepository = String(source.config.repository ?? '').replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '')
    if (upstreamRepository !== groupPaths.upstreamRepository) throw Object.assign(new Error(`Overlay upstream ${source.config.repository} does not match the ${group} lane`), {code: 'SHARED_UPSTREAM_MISMATCH'})
    const upstreamLayout = source.config.source_dir ?? 'site/en'
    const upstream = Object.fromEntries(['current', 'next'].map(version => [version, lockedInventory(repo, lock[version], upstreamLayout)]))
    // Observability only: how far each pin trails its upstream tracking branch.
    // Never gates the lane and never triggers a re-pin (that is the repin bot's
    // separate change entry).
    const upstreamLag = inspect ? null : upstreamLagCounts(repo, lock, source.config.track)
    const targets = fetch.planFetchTargets({record, sourceDir, baselineRoot, rootToken, page, navigation: data.navigation, previousSnapshot: data.previous_snapshot, group, sourceIndex: sharedSourceIndex})
    const active = getBaselineActiveState()?.pages.find(entry => entry.record === record.record_id && entry.page === page)
    let previousReceipt = null
    let previousSnapshot = null
    if (active) {
      previousSnapshot = getBaselineSnapshot()
      const previous = previousSnapshot.records?.find(row => row.record_id === active.record && row.shared_page?.page === page)
      if (!previous) throw new Error('Active shared page has no corresponding baseline snapshot record')
      previousReceipt = readSharedReceipt(baselineRoot, previous.shared_page)
      require('../../packages/docs-tooling/src/lark/sharedPagePublication').validatePublishedReceipt(previousReceipt, previous,
        {workspace: baselineRoot, snapshot: previousSnapshot})
      const previousManuals = previousReceipt.outputs.map(output => output.manual).sort()
      if (JSON.stringify(previousManuals) !== JSON.stringify(targets.map(target => target.manual).sort())) {
        throw Object.assign(new Error('Changing an active shared page target set requires an explicit migration'), {code: 'OWNERSHIP_PATH_MISMATCH'})
      }
    }
    const inspectReuse = () => planReuse(record, input, targets, active, previousReceipt, previousSnapshot)
    const decision = checkReuse ? inspectReuse() : {reason: 'forced'}
    return {shared, upstream, upstreamLag, targets, previousReceipt, lock, upstreamRepository, decision, inspectReuse}
  }
}

// For isolated replay of a trusted, freshly synthesized candidate only.
// This never selects an execution path or authenticates an external artifact.
async function inspectSharedReuse(options) {
  try {
    return await inspectPreparedPages(options)
  } catch {
    // The preparation and its errors may include internal paths or tokens.
    throw new Error('Unable to verify Shared reuse inputs')
  }
}

async function inspectPreparedPages(options) {
  const {repositoryRoot, baselineRoot, preparation: data} = options
  fetch.pinnedCommit(repositoryRoot, data.master_commit)
  fetch.pinnedCommit(baselineRoot, data.dev_commit)
  if (data.errors.length || data.retired?.length || data.leftover_directories?.length) {
    throw new Error('Shared inspection requires a complete preparation')
  }
  const engine = fetch.gitInventory(repositoryRoot, data.master_commit, renderIdentity.ENGINE_PATHS)
  fetch.assertInventory(repositoryRoot, engine)
  const engineSha = renderIdentity.engineDigest(engine)
  const prepare = createPagePlanner(options, data, validateImageBaseUrl(options.imageBaseUrl))
  const results = []
  for (const record of data.records) {
    const input = data.inputs[record.record_id]
    if (!input) continue
    const {decision, previousReceipt} = await prepare(record, {checkReuse: true, inspect: true})
    const engineMatches = previousReceipt ? previousReceipt.inputs.tools.engine_sha256 === engineSha : null
    const result = {page: input.identity.page, reason: decision.reason, engineMatches}
    if (decision.reuse) {
      regeneration.validateRegenerationEvidence(decision.reuse.proof, previousReceipt)
      if (!engineMatches) result.reason = 'engine'
      else {
        const outputs = previousReceipt.outputs.map(({manual, path, sha256}) => [manual, path, sha256])
        outputs.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
        result.outputCount = outputs.length
        result.outputDigest = fetch.digest(JSON.stringify(outputs))
      }
    }
    results.push(result)
  }
  if (new Set(results.map(row => row.page)).size !== Object.keys(data.inputs).length ||
      results.length !== Object.keys(data.inputs).length) throw new Error('Incomplete Shared inspection')
  return {forced: Boolean(options.forceRebuild), results}
}

/** One success/fallback transaction per record. Only scratch holds image bodies; this does not upload or publish. */
async function generateSharedSources(options, dependencies = {}) {
  const {preparation: preparation, repositoryRoot, baselineRoot, repo, sourceDir, candidate, rootToken, out, scratch, runId} = options
  const group = options.group ?? 'guides', groupPaths = groupConfig(group)
  const hasRetired = Array.isArray(preparation?.retired) && preparation.retired.length > 0
  const hasLeftovers = Array.isArray(preparation?.leftover_directories) && preparation.leftover_directories.length > 0
  if (!preparation || (!Object.keys(preparation.inputs).length && !preparation.errors.length && !hasRetired && !hasLeftovers)) return null
  const data = {...preparation, alias_evidence: aliases.collect({baselineRoot, devCommit: preparation.dev_commit, active: preparation.active,
    previousSnapshot: preparation.previous_snapshot, sourceDir, retainedEvidence: preparation.alias_evidence, recordIds: Object.keys(preparation.inputs), git: dependencies.aliasGit || fetch.git, regularBytes: fetch.regularBytes, group})}
  const recovered = aliases.recover({active: data.active, previousSnapshot: data.previous_snapshot, evidence: data.alias_evidence, recordIds: Object.keys(data.inputs), group})
  const imageBaseUrl = validateImageBaseUrl(options.imageBaseUrl)
  if (!/^\d+$/.test(String(runId))) throw new Error('A numeric Fetch run ID is required')
  fetch.pinnedCommit(repositoryRoot, data.master_commit); fetch.pinnedCommit(baselineRoot, data.dev_commit)
  // The build executes this engine inventory from the worktree, so the worktree
  // must match the pinned bytes exactly — same contract as the overlay evidence.
  const engineFiles = fetch.gitInventory(repositoryRoot, data.master_commit, renderIdentity.ENGINE_PATHS)
  fetch.assertInventory(repositoryRoot, engineFiles)
  const engineSha256 = renderIdentity.engineDigest(engineFiles)
  emptyDirectory(out); emptyDirectory(scratch)
  const context = fetch.restoreRouting(data)
  const effectiveActive = structuredClone(data.active), outcomes = [], referringTables = new Set(), imageNotices = new Map()
  const currentSources = readCurrentSources(sourceDir, candidate)
  const isGitTocControlPlane = candidate?.control_plane_source === 'git-toc' || options.plan?.control_plane_source === 'git-toc'
  const oldReads = new Map()
  const fetchOld = token => {
    if (isGitTocControlPlane || options.guidesTocSource === 'git') {
      throw new Error('Git TOC cannot fetch historical Feishu headings')
    }
    if (!oldReads.has(token)) oldReads.set(token, Promise.resolve().then(() => dependencies.fetchOld(token)))
    return oldReads.get(token)
  }
  const selected = data.records.filter(record => data.inputs[record.record_id])
  const scratchRoot = path.resolve(scratch)
  fs.mkdirSync(scratchRoot, {recursive: true})
  const prepare = createPagePlanner(options, data, imageBaseUrl)
  for (const record of selected) {
    const input = data.inputs[record.record_id], page = input.identity.page
    const buildOut = path.join(scratchRoot, `build-${page}`)
    const recordStart = performance.now()
    let stage = 'setup'
    try {
      const {shared, upstream, upstreamLag, targets, previousReceipt, lock, upstreamRepository,
        decision: {reuse}, inspectReuse} = await prepare(record, {checkReuse: !options.forceRebuild})
      if (reuse) {
        for (const output of reuse.outputs) write(out, output.file, fetch.regularBytes(baselineRoot, output.path))
        write(out, reuse.receipt.file, reuse.receiptBytes)
        console.info(`[shared-reuse] ${JSON.stringify({record_id: record.record_id, page, outputs: reuse.outputs.length})}`)
        outcomes.push({record_id: record.record_id, page, status: 'reused', identity: input.identity,
          outputs: reuse.outputs, receipt: reuse.receipt, regeneration: reuse.proof, targets, upstream_lag: upstreamLag,
          input_context: {...input.evidence, upstream}})
        continue
      }
      const recordedImages = new Map((previousReceipt?.inputs.images || []).map(image => [image.source, image.sha256]))
      const acceptedFetcher = new HttpImageFetcher(Math.ceil((options.imageTimeout ?? 120) * 1000))
      const readAcceptedImage = async (source, sha256) => {
        const image = previousReceipt?.inputs.images.find(image => image.source === source && image.sha256 === sha256)
        if (!image) throw new Error(`Missing accepted image object: ${source}`)
        const base = validateImageBaseUrl(previousReceipt.inputs.fetch.image_base_url)
        return (dependencies.readAcceptedImage || (url => acceptedFetcher.fetch(url)))(`${base}/${image.object}`)
      }
      const renderTargets = structuredClone(targets)
      const fetchContext = {page, targets, recordedImages, records: data.navigation.navigationRecords.map(row => ({record_id: row.record_id, slug: row.slug,
        placement_type: row.placement_type, publish_targets: row.targets, output_paths: {}}))}
      let built, log = ''
      const buildErrors = []
      stage = 'build'
      const buildStart = performance.now()
      // The isolated comparison can supply only the first render. Activation,
      // fresh receipt construction and independent regeneration still run below.
      if (group === 'guides' && options.forceRebuild && dependencies.replayFirstRender) {
        built = dependencies.replayFirstRender({page, inspectReuse, previousReceipt, targets, baselineRoot, engineSha256})
      }
      const code = built ? 0 : await runBuild({sharedDocs: path.join(repositoryRoot, groupPaths.overlayRoot), repo, dev: baselineRoot, out: buildOut, page,
        imageTimeout: options.imageTimeout ?? 120}, text => { log += text }, {repositoryRoot, fetchContext, fetcher: dependencies.fetcher, readAcceptedImage, onErrors: errors => buildErrors.push(...errors), onBuilt: pages => { built = pages }})
      if (code || !built || built.length !== targets.length
        || new Set(built.map(output => output.manual)).size !== targets.length
        || built.some(output => !targets.some(target => target.manual === output.manual))) throw Object.assign(new Error(`Selected shared build failed: ${log}`), {
        code: buildErrors.some(error => error.code === 'OWNERSHIP_PATH_MISMATCH') ? 'OWNERSHIP_PATH_MISMATCH' : 'SHARED_BUILD_FAILED',
        detail: buildErrors.length ? buildErrors : null,
      })
      const buildSeconds = (performance.now() - buildStart) / 1000
      const adoptedVariants = shared.pages.get(page)?.variants ?? {}
      if (Object.keys(adoptedVariants).length) {
        const summary = Object.entries(adoptedVariants).map(([name, variant]) =>
          `${name}=pull/${variant.provenance.pull}@${variant.provenance.head_sha.slice(0, 12)}`).join(' ')
        console.info(`[shared-variant] page=${page} ${summary}`)
      }
      for (const output of built) for (const address of new Set(output.images.map(image => image.address))) output.mdx = output.mdx.split(address).join(`${imageBaseUrl}/${address}`)
      stage = 'activation'
      const activationStart = performance.now()
      const activation = await fetch.activationDraft({record, page, active: data.active, previousSnapshot: data.previous_snapshot, currentSources,
        navigation: data.navigation, pages: built, sourceDir, rootToken, fetchOld, runId, recoveredAliases: recovered.aliases[record.record_id]})
      const activationSeconds = (performance.now() - activationStart) / 1000
      const imageMap = new Map(), imageBytes = new Map()
      for (const output of built) {
        for (const image of output.images) {
          const existing = imageMap.get(image.original)
          if (existing && existing.sha256 !== image.sha256) throw new Error('Inconsistent accepted image')
          imageMap.set(image.original, image)
        }
        for (const image of output.imageContents || []) {
          if (image.bytes.byteLength > 32 * 1024 * 1024 || fetch.digest(image.bytes) !== image.sha256) throw new Error('Invalid accepted image body')
          imageBytes.set(image.sha256, image.bytes)
        }
      }
      if ([...imageBytes.values()].reduce((sum, bytes) => sum + bytes.byteLength, 0) > 256 * 1024 * 1024) throw new Error('Image scratch limit exceeded')
      const images = [...imageMap.values()].sort((a, b) => a.original.localeCompare(b.original))
      const outputs = built.map(output => ({manual: output.manual,
        path: `${resolveManualPublication(output.manual, 'en').publication.contentRoot}/${output.path}${output.extension}`,
        sha256: fetch.digest(Buffer.from(output.mdx))}))
      const receipt = receiptDraft({page, input, upstream, lock, outputs, images, channel: targets[0].channel,
        imageBaseUrl, renderTargets, variants: adoptedVariants,
        active: data.active.pages.find(entry => entry.record === record.record_id && entry.page === page) || null,
        engineSha256, notes: receiptNotes(built), repository: upstreamRepository, overlayRoot: groupPaths.overlayRoot})
      validateSharedReceipt(receipt, {...input.identity, upstreamRepository: groupPaths.upstreamRepository,
        renderManuals: [...groupPaths.byManual].map(([manual, entry]) => ({manual, contentRoot: entry.contentRoot}))})
      for (const [sha, bytes] of imageBytes) if (!fs.existsSync(path.join(scratchRoot, 'images', sha))) write(scratchRoot, `images/${sha}`, bytes)
      stage = 'regeneration'
      const regenStart = performance.now()
      const proof = await regeneration.regenerateReceipt({receipt, navigation: data.navigation, repositoryRoot, baselineRoot, repo, scratch: scratchRoot, group,
        outputs: built.map((output, index) => ({...outputs[index], bytes: Buffer.from(output.mdx)})),
        readAcceptedImage: async (source, sha) => {
          if (!receipt.inputs.images.some(image => image.source === source && image.sha256 === sha)) throw new Error(`Missing accepted scratch image: ${source}`)
          return fetch.regularBytes(scratchRoot, `images/${sha}`)
        }}, {assertToolIdentity: dependencies.assertToolIdentity})
      console.info(`[shared-regen] page=${page} build=${buildSeconds.toFixed(1)}s activation=${activationSeconds.toFixed(1)}s regen=${((performance.now() - regenStart) / 1000).toFixed(1)}s`)
      // Publication identity recomputes the same recipe as planning over the receipt
      // projection; equality with the planning identity is what retires the
      // perpetual re-render loop on zero-drift rounds.
      const identity = renderIdentity.renderIdentity(renderIdentity.receiptProjection(receipt.inputs, page, group))
      const files = []
      for (const [index, output] of built.entries()) {
        const file = `pages/${page}/${output.manual}${output.extension}`
        write(out, file, output.mdx); files.push({...outputs[index], file})
      }
      write(out, `pages/${page}/receipt-draft.json`, JSON.stringify(receipt, null, 2) + '\n')
      const previousActive = effectiveActive.pages.findIndex(entry => entry.record === record.record_id)
      if (previousActive >= 0) effectiveActive.pages[previousActive] = activation.entry
      else effectiveActive.pages.push(activation.entry)
      if (activation.firstActivation || JSON.stringify(data.active.pages[previousActive]) !== JSON.stringify(activation.entry)) {
        for (const link of activation.references) {
          if (link.source_table_id) referringTables.add(link.source_table_id)
          const linking = link.source_token && candidate.records.find(row => [row.doc_token, row.node_token, row.obj_token].includes(link.source_token))
          if (linking?.table_id) referringTables.add(linking.table_id)
        }
      }
      for (const output of built) for (const notice of output.notices) {
        const row = {code: notice.code, page, source_page: page, url: notice.detail.original,
          recorded: notice.detail.recorded, observed: notice.detail.observed}
        imageNotices.set(JSON.stringify(row), row)
      }
      outcomes.push({record_id: record.record_id, page, status: 'success', identity, outputs: files, images,
        receipt: `pages/${page}/receipt-draft.json`, regeneration: proof, activation, targets, image_base_url: imageBaseUrl, upstream_lag: upstreamLag, input_context: {...input.evidence, upstream}})
    } catch (error) {
      if (error.hardStop) throw error
      const baseline = baselineFallback(data, record.record_id, baselineRoot, out, group)
      console.info(`[shared-regen] page=${page} status=fallback stage=${stage} elapsed=${((performance.now() - recordStart) / 1000).toFixed(1)}s`)
      outcomes.push({record_id: record.record_id, page, status: 'fallback', code: error.code || 'SHARED_BUILD_FAILED', message: error.message,
        detail: error.detail || null, baseline})
    } finally { fs.rmSync(buildOut, {recursive: true, force: true}) }
  }
  for (const error of data.errors) if (!selected.some(record => record.record_id === error.record_id)) {
    outcomes.push({...error, status: 'fallback', baseline: baselineFallback(data, error.record_id, baselineRoot, out, group)})
  }
  const retiredTables = new Set()
  for (const item of data.retired || []) {
    effectiveActive.pages = effectiveActive.pages.filter(entry => entry.record !== item.record_id)
    if (item.table_id) retiredTables.add(item.table_id)
    console.info(`[shared-retire] ${JSON.stringify({record_id: item.record_id, page: item.page, removed_outputs: item.output_paths.length, leftover_directory: item.leftover_directory || null})}`)
    outcomes.push({
      record_id: item.record_id,
      page: item.page,
      status: 'retired',
      removed_outputs: item.output_paths,
      removed_receipt: item.receipt_path,
      ...(item.leftover_directory ? {leftover_directory: item.leftover_directory} : {}),
    })
  }
  for (const outcome of outcomes) if (outcome.status === 'fallback') {
    console.warn(`[shared-fallback] ${JSON.stringify({record_id: outcome.record_id, page: outcome.page || null,
      code: outcome.code, message: String(outcome.message || '').slice(0,2000), paths: outcome.baseline.outputs.map(output => output.path)})}`)
  }
  let baselineActiveFile = null
  if (data.active.pages.length) {
    const relative = 'generated/en/manifests/shared-pages/guides/active.json'
    const bytes = fetch.regularBytes(baselineRoot, relative)
    write(out, 'baseline/active.json', bytes)
    baselineActiveFile = {file: 'baseline/active.json', sha256: fetch.digest(bytes)}
  }
  const previousSnapshotFile = data.previous_snapshot ? 'baseline/snapshot.json' : null
  if (previousSnapshotFile) write(out, previousSnapshotFile, fetch.regularBytes(baselineRoot, groupPaths.snapshotPath))
  // Publication authority is run-global evidence, shared by every fallback page.
  // A pure replay round carries it too: republishing the pinned authority bytes
  // verbatim is what lets the publication converge instead of rebinding the
  // authority to each tip it just created.
  if ((outcomes.some(row => row.status === 'fallback') || (outcomes.length && outcomes.every(row => row.status === 'reused')))
    && data.dev_files.some(row => row.path === groupPaths.publicationPath)) {
    write(out, 'baseline/publication.json', fetch.regularBytes(baselineRoot, groupPaths.publicationPath))
  }
  const bundle = {preparation: structuredClone(data), previous_snapshot_file: previousSnapshotFile, baseline_active_file: baselineActiveFile, schema_version: 1, master_commit: data.master_commit, dev_commit: data.dev_commit, navigation: data.navigation,
    baseline_active: data.active, effective_active: effectiveActive, outcomes, referring_tables: [...referringTables].sort()}
  // Refresh the observed source projection before the artifact step freezes it.
  // Effective-success snapshot promotion and cache policy remain the later handoff stage.
  for (const outcome of outcomes) if (outcome.status === 'success' || outcome.status === 'reused') {
    context.sharedInputsByRecordId.set(outcome.record_id, outcome.identity)
    bundle.preparation.inputs[outcome.record_id].identity = outcome.identity
    const observed = candidate.records.find(record => record.record_id === outcome.record_id)
    if (!observed) throw new Error(`Missing observed shared candidate: ${outcome.record_id}`)
    observed.shared_page = outcome.identity
    for (const changed of options.plan?.changed_records || []) if (changed.record_id === outcome.record_id) changed.shared_page = outcome.identity
  }
  context.aliasesByToken = fetch.restoreRouting({...data, active: effectiveActive, effective_routing: true}).aliasesByToken
  const finalNavigation = createGuidesNavigationState(data.records, {routingContext: context})
  candidate.navigation_records = finalNavigation.navigationRecords; candidate.table_digests = finalNavigation.tableDigests
  if (options.plan && !isGitTocControlPlane) options.plan.affected_tables = [...new Set([...(options.plan.affected_tables || []), ...bundle.referring_tables,
    ...retiredTables, ...selected.map(record => record.base_table_id)])].filter(Boolean).sort()
  const notices = [...imageNotices.values()]
  const leftoverSeen = new Set()
  for (const item of data.leftover_directories || []) {
    if (leftoverSeen.has(item.page)) continue
    leftoverSeen.add(item.page)
    notices.push({code: 'RETIRE_DIR_LEFTOVER', page: item.page, directory: item.directory, message: item.message})
    console.warn(`[shared-retire] RETIRE_DIR_LEFTOVER: ${item.message}`)
  }
  for (const source of currentSources) for (const link of require('../../packages/docs-tooling/src/lark/canonicalLinkAuditor').extractContentLinks(source)) {
    const active = effectiveActive.pages.find(entry => aliases.matches(entry, link.token))
    if (active && link.anchor && !Object.hasOwn(active.anchors, link.anchor)) notices.push({code: 'SHARED_ANCHOR_UNKNOWN', ...link, page: active.page})
  }
  for (const row of data.navigation.navigationRecords) if (row.placement_type === 'ref' && row.ref_target_anchor) {
    const active = effectiveActive.pages.find(entry => aliases.matches(entry, row.ref_target_token))
    if (active && !Object.hasOwn(active.anchors, row.ref_target_anchor)) notices.push({code: 'SHARED_ANCHOR_UNKNOWN',
      source_record_id: row.record_id, source_table_id: row.table_id, source_slug: row.slug, source_page: row.slug || row.record_id, url: row.ref_target,
      token: row.ref_target_token, anchor: row.ref_target_anchor, page: active.page})
  }
  bundle.notices = notices
  bundle.information = (data.alias_evidence.gaps || []).map(gap => `Alias evidence incomplete for ${gap.record_id}: ${gap.message}`)
  for (const line of bundle.information) console.info(`[shared-aliases] ${line}`)
  // Run-global evidence (dev inventory, navigation) is already carried once at the
  // preparation level, and success contexts only add the per-page upstream pin, so
  // emitting per-record copies made the handoff grow with every onboarded page.
  for (const input of Object.values(bundle.preparation.inputs)) {
    delete input.evidence.dev_files
    delete input.evidence.navigation
  }
  for (const outcome of bundle.outcomes) if (outcome.input_context) outcome.input_context = {upstream: outcome.input_context.upstream}
  // This is a machine handoff: indentation of repeated input evidence can push
  // otherwise valid bundles past the reader's limit. Embedded proof bytes stay exact.
  write(out, 'bundle.json', JSON.stringify(bundle) + '\n')
  require('../../packages/docs-tooling/src/lark/sharedPageBundle').checkBundleLimits(out)
  return bundle
}
async function main(argv, dependencies = {}) {
  const options = Object.fromEntries(argv.reduce((pairs, arg, index) => arg.startsWith('--') ? [...pairs, [arg.slice(2), argv[index + 1]]] : pairs, []))
  const preparationFile = options.preparation
  if (!preparationFile || !fs.existsSync(preparationFile)) return
  const preparation = JSON.parse(fs.readFileSync(preparationFile, 'utf8'))
  if (options.operation === 'prepare-upstream') {
    if (!Object.keys(preparation.inputs).length) return
    prepareUpstream({repository: options.upstream, track: options.track, out: options.repo, statusFile: options['upstream-status']})
    return
  }
  if (options.operation === 'tracking') {
    if (!Object.keys(preparation.inputs).length) return
    const {parseSourceConfig} = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/shared-docs/core/config.ts'))
    const source = parseSourceConfig(fetch.regularBytes(options.workspace, `${groupConfig(options.group ?? 'guides').overlayRoot}/source.yaml`).toString(), {channel: 'both'})
    if ('errors' in source) return
    process.stdout.write(source.config.track); return
  }
  let scraper
  const fetchOld = token => {
    if (!scraper) {
      const Scraper = require('../../packages/docs-tooling/src/lark/larkDocScraper')
      scraper = new Scraper(options['root-token'], 'headings:*', 'wiki', options['source-dir'])
    }
    const old = preparation.previous_snapshot?.records?.find(record => record.doc_token === token)
    return fetch.fetchActivationHeadings(scraper, token, old?.doc_link)
  }
  const candidate = JSON.parse(fs.readFileSync(options.snapshot, 'utf8'))
  const plan = options.plan ? JSON.parse(fs.readFileSync(options.plan, 'utf8')) : null
  const upstreamStatus = options['upstream-status'] && fs.existsSync(options['upstream-status']) ? JSON.parse(fs.readFileSync(options['upstream-status'], 'utf8')) : null
  const bundle = await generateSharedSources({preparation, upstreamStatus, guidesTocSource, repositoryRoot: options.workspace, baselineRoot: options.baseline,
    repo: options.repo, sourceDir: options['source-dir'], candidate, plan, rootToken: options['root-token'],
    out: options.out, scratch: options.scratch, runId: options['run-id'], imageTimeout: Number(options['image-timeout'] || 120), imageBaseUrl: imageBaseUrlFromEnv, group: options.group ?? 'guides'},
  {fetchOld, ...dependencies})
  if (bundle) {
    fs.writeFileSync(options.snapshot, JSON.stringify(candidate, null, 2) + '\n')
    if (options.plan) fs.writeFileSync(options.plan, JSON.stringify(plan, null, 2) + '\n')
  }
}
if (require.main === module) main(process.argv.slice(2)).catch(error => { console.error(error.stack); process.exitCode = 1 })
module.exports = {inspectSharedReuse, prepareUpstream, lockedInventory, generateSharedSources, readCurrentSources, receiptDraft, receiptNotes, baselineFallback, main}
