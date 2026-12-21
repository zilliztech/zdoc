'use strict'

// Source-job adapters only. The core handoff model remains free of Git/Feishu I/O.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const {execFileSync} = require('node:child_process')
const {loadTypeScript} = require('../../../../scripts/lib/load-typescript')
const routing = require('./sharedPageRouting')
const {createGuidesNavigationState} = require('./sourceSnapshot')
const {extractContentLinks} = require('./canonicalLinkAuditor')
const {guidesCanonicalIsPublishable, guidesRecordPublishTargets, guidesRecordChannel} = require('./guidesBaseRecordSemantics')
const Writer = require('./larkDocWriter')
const aliases = require('./sharedPageAliases')
const SourceIndex = require('./larkSourceIndex')
const {resolveManualPublication} = loadTypeScript(path.resolve(__dirname, '../manuals/registry.ts'))
const {analysisMarkdown} = loadTypeScript(path.resolve(__dirname, '../shared-docs/core/links/anchors.ts'))
const {parseLock} = loadTypeScript(path.resolve(__dirname, '../shared-docs/core/lock.ts'))
const renderIdentity = require('./sharedPageRenderIdentity')
const {detectGuidesLegacyDriftInTree} = require('../shared-docs/adapters/guides-config-paths.cjs')
const {sharedGroupConfig} = require('./sharedGroups')
const publicationPath = 'generated/en/manifests/shared-pages/guides/_publication.json'
const snapshotPath = 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex')
function git(root, args, options = {}) {
  return execFileSync('git', ['--no-replace-objects', '-C', root, ...args], {maxBuffer: 256 * 1024 * 1024,
    env: {...process.env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0'}, ...options})
}
function pinnedCommit(root, commit) {
  if (typeof commit !== 'string' || !/^[a-f0-9]{40}$/.test(commit)) throw new Error('A full pinned commit is required')
  if (git(root, ['rev-parse', '--verify', 'HEAD^{commit}']).toString().trim() !== commit) throw new Error('Pinned checkout HEAD mismatch')
}
// Pinned Git trees are immutable per (root, commit, paths). One run re-asks the
// same keys once per page (regeneration proofs, locked inventories), so successful
// reads are memoized for the process lifetime; failures are never cached.
const gitInventoryCache = new Map()
/** Hash the actual immutable blob bytes in one bounded Git batch, not filenames or synthetic digests. */
function gitInventory(root, commit, paths) {
  const key = `${root}\0${commit}\0${paths.join('\0')}`
  const cached = gitInventoryCache.get(key)
  if (cached) return cached
  const entries = git(root, ['ls-tree', '-r', '-z', commit, '--', ...paths]).toString().split('\0').filter(Boolean).map(line => {
    const match = /^(\d+) blob ([a-f0-9]{40})\t(.+)$/.exec(line)
    if (!match || !['100644', '100755'].includes(match[1]) || !routing.safeHandoffPath(match[3])) throw new Error('Unsafe pinned inventory entry')
    return {path: match[3], oid: match[2]}
  })
  if (entries.length > 20000) throw new Error('Pinned inventory exceeds file limit')
  if (!entries.length) return []
  const data = git(root, ['cat-file', '--batch'], {input: entries.map(entry => entry.oid).join('\n') + '\n'})
  let offset = 0
  const inventory = entries.map(entry => {
    const end = data.indexOf(10, offset), header = data.subarray(offset, end).toString().split(' '), size = Number(header[2])
    if (header[0] !== entry.oid || header[1] !== 'blob' || !Number.isSafeInteger(size) || size < 0 || size > 32 * 1024 * 1024) throw new Error('Invalid pinned blob')
    const bytes = data.subarray(end + 1, end + 1 + size)
    if (bytes.length !== size) throw new Error('Truncated pinned blob')
    offset = end + 1 + size + 1
    return {path: entry.path, sha256: digest(bytes), size}
  })
  gitInventoryCache.set(key, inventory)
  return inventory
}
const gitBlobsCache = new Map()
/** Read pinned blobs in one bounded Git batch (responses in request order), not one
 *  process spawn per file. Immutable Git objects permit the same memoization as
 *  gitInventory; buffers are shared and must not be mutated by callers. */
function gitBlobs(root, commit, paths) {
  const key = `${root}\0${commit}\0${paths.join('\0')}`
  const cached = gitBlobsCache.get(key)
  if (cached) return cached
  if (!paths.length) return []
  const data = git(root, ['cat-file', '--batch'], {input: paths.map(file => `${commit}:${file}`).join('\n') + '\n'})
  let offset = 0
  const blobs = paths.map(file => {
    const end = data.indexOf(10, offset), header = data.subarray(offset, end).toString().split(' '), size = Number(header[2])
    if (header[1] !== 'blob' || !Number.isSafeInteger(size) || size < 0 || size > 32 * 1024 * 1024) throw new Error(`Invalid pinned blob: ${file}`)
    const bytes = data.subarray(end + 1, end + 1 + size)
    if (bytes.length !== size) throw new Error(`Truncated pinned blob: ${file}`)
    offset = end + 1 + size + 1
    return bytes
  })
  gitBlobsCache.set(key, blobs)
  return blobs
}
function regularBytes(root, relative) {
  if (!routing.safeHandoffPath(relative)) throw new Error('Unsafe input path')
  let current = root
  for (const part of relative.split('/')) {
    current = path.join(current, part)
    if (fs.lstatSync(current).isSymbolicLink()) throw new Error(`Symlink input: ${relative}`)
  }
  if (!fs.statSync(current).isFile()) throw new Error(`Not a regular input: ${relative}`)
  return fs.readFileSync(current)
}
function assertInventory(root, inventory) {
  for (const file of inventory) if (digest(regularBytes(root, file.path)) !== file.sha256) throw new Error(`Pinned input drift: ${file.path}`)
}
/** Resolve retained outputs from pinned evidence, never the current Base/source cache.
 * Shared receipts and older explicit inventories remain exact. Legacy Feishu
 * snapshots have empty output_paths; their historical navigation supplies the
 * document id and the pinned Git inventory supplies its extension/target set.
 */
function baselineOutputPaths(snapshot, recordId, fileInventory, publication = null) {
  const record = snapshot?.records?.find(row => row.record_id === recordId)
  if (!record) return []
  if (record.output_paths?.length || record.source_kind === 'shared-page') return [...(record.output_paths || [])].sort()
  const inventory = new Map(fileInventory.map(file => typeof file === 'string' ? [file, null] : [file.path, file.sha256]))
  // A previous fallback already authenticated its historical paths. Ancestors in
  // the effective snapshot may since have moved or disappeared; do not derive
  // those paths again from the mixed current/historical navigation projection.
  if (publication) {
    if (publication.schema_version !== 1 || publication.effective_sha256 !== require('./sourceCompleteness').hashSnapshot(snapshot)
      || !Array.isArray(publication.fallbacks)) throw new Error(`Invalid baseline publication: ${recordId}`)
    const retained = publication.fallbacks.filter(row => row.record?.record_id === recordId)
    if (retained.length > 1) throw new Error(`Duplicate baseline publication fallback: ${recordId}`)
    if (retained.length) {
      const fallback = retained[0]
      if (JSON.stringify(fallback.record) !== JSON.stringify(record) || !Array.isArray(fallback.outputs)
        || fallback.outputs.some(output => !routing.safeHandoffPath(output.path)
          || !/^content\/en\/(guides|byoc)\/tutorials\/[^/]+\/.+\.mdx?$/.test(output.path)
          || !/^[a-f0-9]{64}$/.test(output.sha256) || inventory.get(output.path) !== output.sha256)
        || new Set(fallback.outputs.map(output => output.path)).size !== fallback.outputs.length) {
        throw new Error(`Invalid baseline publication outputs: ${recordId}`)
      }
      return fallback.outputs.map(output => output.path).sort()
    }
  }
  const rows = snapshot.navigation_records || [], byId = new Map(rows.map(row => [row.record_id, row]))
  const leaf = byId.get(recordId)
  if (!leaf) throw new Error(`Missing baseline navigation: ${recordId}`)
  const segments = [], seen = new Set()
  let row = leaf
  while (row) {
    if (seen.has(row.record_id)) throw new Error(`Cyclic baseline navigation: ${recordId}`)
    seen.add(row.record_id)
    const slug = row.slug || require('slugify')(row.title || '', {lower: true, strict: true})
    if (!slug || !routing.safeHandoffPath(slug)) throw new Error(`Unsafe baseline slug: ${recordId}`)
    segments.unshift(slug)
    const parents = row.parent_record_ids || []
    if (parents.length > 1 || parents.some(id => !byId.has(id))) throw new Error(`Invalid baseline parents: ${recordId}`)
    row = byId.get(parents[0])
  }
  const table = require('./guidesTableSlugs').guidesTableSlug('en', leaf.table_name || leaf.table_id)
  const relative = ['tutorials', table, ...segments].join('/')
  const outputs = [], targets = guidesRecordPublishTargets(leaf)
  for (const [target, physical] of [['zilliz.saas', 'guides'], ['zilliz.paas', 'byoc']]) {
    if (targets.length && !targets.includes(target)) continue
    // Canonical category landings repeat their slug. Check both shapes in the
    // pinned inventory, but refuse ambiguity rather than choosing a new path.
    const ids = [relative]
    if (rows.some(child => (child.parent_record_ids || []).includes(recordId))) ids.push(`${relative}/${segments.at(-1)}`)
    const matches = ids.flatMap(id => ['.mdx', '.md'].map(extension => `content/en/${physical}/${id}${extension}`)).filter(file => inventory.has(file))
    if (matches.length > 1) throw new Error(`Ambiguous baseline outputs: ${recordId} (${physical})`)
    outputs.push(...matches)
  }
  return outputs.sort()
}
function prepareSharedSources({records, repositoryRoot, baselineRoot, masterCommit, devCommit, sourceDir, rootToken, site = 'en', group = 'guides'}) {
  if (site !== 'en') return null
  const groupConfig = sharedGroupConfig(group), devTrees = [...groupConfig.byManual.values()].map(entry => entry.treeRoot)
  pinnedCommit(repositoryRoot, masterCommit); pinnedCommit(baselineRoot, devCommit)
  const active = routing.readActiveState(baselineRoot, group) || {schema_version: 1, pages: []}
  const previousSnapshot = fs.existsSync(path.join(baselineRoot, groupConfig.snapshotPath)) ? JSON.parse(regularBytes(baselineRoot, groupConfig.snapshotPath)) : null
  const previousPublication = fs.existsSync(path.join(baselineRoot, groupConfig.publicationPath)) ? JSON.parse(regularBytes(baselineRoot, groupConfig.publicationPath)) : null
  const links = records.map(routing.recordLink)
  const availablePages = routing.pinnedSharedPages(repositoryRoot, masterCommit, links)
  const pinnedPagesList = routing.listPinnedSharedPages(repositoryRoot, masterCommit, group)
  const recordIds = records.filter(record => guidesCanonicalIsPublishable(record) && routing.classifySourceRoute(routing.recordLink(record), {availablePages}).kind === 'shared-page').map(record => record.record_id)
  const aliasEvidence = recordIds.length ? aliases.collect({baselineRoot, devCommit, active, previousSnapshot, sourceDir, repositoryRoot, rootToken, recordIds, git, regularBytes, group}) : undefined
  const recovered = recordIds.length ? aliases.recover({active, previousSnapshot, evidence: aliasEvidence, recordIds, group}) : {active, aliases: {}}
  const context = routing.createRoutingContext({
    site,
    records,
    availablePages,
    active: recovered.active,
    previousSnapshot,
    repositoryRoot,
    baselineRoot,
    masterCommit,
  })
  aliases.index(context, recovered.aliases)
  // Removing an active row that was previously published with RETIRE-IN-NEXT is an
  // authorized retirement (10-2); removing an unretired row, an empty Base scan,
  // or demoting an active row from publishable canonical fails closed with OWNERSHIP_REVERTED (9-3).
  if (active.pages.length > 0 && records.length === 0) {
    const first = active.pages[0]
    throw Object.assign(
      new Error(`OWNERSHIP_REVERTED: empty Base scan cannot retire or remove activated record ${first.record} (page ${first.page}) (${active.pages.length} active shared page(s))`),
      {code: 'OWNERSHIP_REVERTED', record_id: first.record},
    )
  }
  const retired = []
  for (const entry of active.pages) {
    const record = records.find(row => row.record_id === entry.record)
    if (!record) {
      const previousRecord = previousSnapshot?.records?.find(row => row.record_id === entry.record)
      const receiptRel = routing.sharedReceiptPath(group, entry.page)
      const receiptAbs = path.join(baselineRoot, receiptRel)
      let receiptAgrees = true
      if (fs.existsSync(receiptAbs)) {
        let parsedReceipt
        try {
          parsedReceipt = JSON.parse(regularBytes(baselineRoot, receiptRel))
        } catch {
          parsedReceipt = null
        }
        receiptAgrees = parsedReceipt?.channel === 'retire-in-next'
      }
      if (previousRecord?.release_channel === 'retire-in-next' && receiptAgrees
        && Array.isArray(previousRecord.output_paths) && previousRecord.output_paths.length > 0) {
        retired.push({
          record_id: entry.record,
          page: entry.page,
          feishu_token: entry.feishu_token,
          output_paths: [...previousRecord.output_paths].sort(),
          receipt_path: receiptRel,
          table_id: previousRecord?.table_id || null,
          ...(pinnedPagesList.includes(entry.page) ? {leftover_directory: `${groupConfig.overlayRoot}/pages/${entry.page}`} : {}),
        })
        continue
      }
      throw Object.assign(new Error(`OWNERSHIP_REVERTED: activated record ${entry.record} (page ${entry.page}) was removed from Base without consistent prior RETIRE-IN-NEXT authority`),
        {code: 'OWNERSHIP_REVERTED', record_id: entry.record})
    }
    if (!guidesCanonicalIsPublishable(record)) {
      throw Object.assign(new Error(`OWNERSHIP_REVERTED: activated record ${entry.record} (page ${entry.page}) is no longer a publishable canonical row`),
        {code: 'OWNERSHIP_REVERTED', record_id: entry.record})
    }
  }
  const selected = records.filter(record => guidesCanonicalIsPublishable(record) && context.routesByRecordId.get(record.record_id)?.kind === 'shared-page')
  const selectedPageSet = new Set(selected.map(row => context.routesByRecordId.get(row.record_id)?.page).filter(Boolean))
  const remainingActivePageSet = new Set(active.pages.filter(entry => !retired.some(item => item.record_id === entry.record)).map(entry => entry.page))
  const retiredPageNames = [...new Set([
    ...(previousSnapshot?.retired_shared_pages || []),
    ...(previousPublication?.retired_shared_pages || []),
    ...((previousPublication?.retired_pages || []).map(item => item.page)),
    ...retired.map(item => item.page),
  ])].filter(page => page && !selectedPageSet.has(page) && !remainingActivePageSet.has(page)).sort()
  const leftoverDirectories = retiredPageNames
    .filter(page => pinnedPagesList.includes(page))
    .map(page => ({
      page,
      directory: `${groupConfig.overlayRoot}/pages/${page}`,
      code: 'RETIRE_DIR_LEFTOVER',
      message: `Base record for retired page "${page}" was deleted; delete leftover directory ${groupConfig.overlayRoot}/pages/${page}/`,
    }))
  const selectedCloud = records.filter(record => guidesCanonicalIsPublishable(record) && context.routesByRecordId.get(record.record_id)?.kind === 'cloud-page')
  // No config parser, output file or changed legacy payload for an unselected group.
  if (!selected.length && !selectedCloud.length && !context.errors.length && !(context.cloudActive?.pages?.length) && !retired.length && !leftoverDirectories.length) return null
  const navigation = createGuidesNavigationState(records, {routingContext: context})
  routing.assertNoDuplicatePathOwnership(routing.buildCanonicalPathClaims(navigation.navigationRecords))
  const devRoots = [...devTrees, groupConfig.snapshotPath, groupConfig.manifestDir]
  const devFiles = gitInventory(baselineRoot, devCommit, devRoots)
  assertInventory(baselineRoot, devFiles)
  if (git(baselineRoot, ['status', '--porcelain=v1', '--untracked-files=all', '--', ...devRoots]).length) throw new Error('Immutable dev inventory is dirty')
  const inputs = {}
  // Engine identity derives from the same pinned tree the build executes; the
  // worktree must match the pin exactly like the overlay evidence above.
  const engineFiles = gitInventory(repositoryRoot, masterCommit, renderIdentity.ENGINE_PATHS)
  assertInventory(repositoryRoot, engineFiles)
  const engine = {inventory_sha256: renderIdentity.engineDigest(engineFiles), md2md: renderIdentity.resolveMd2mdVersion()}
  const devPagePaths = renderIdentity.devMdPaths(devFiles)
  const files = selected.length
    ? gitInventory(repositoryRoot, masterCommit, group === 'guides' ? [groupConfig.overlayRoot, 'config/guides/en'] : [groupConfig.overlayRoot])
    : []
  if (group === 'guides' && files.length) {
    const drift = detectGuidesLegacyDriftInTree('en', files.map(entry => entry.path))
    if (drift.drift) throw Object.assign(new Error(drift.message), {code: 'SHARED_CONFIG_LEGACY_DRIFT'})
  }
  if (selected.length) assertInventory(repositoryRoot, files)
  // The inventory above already bounds and authenticates the pinned tree.
  // Read the selected locks in one Git process, preserving missing-lock handling.
  const filePathSet = new Set(files.map(entry => entry.path))
  const lockPath = page => `${groupConfig.overlayRoot}/pages/${page}/lock.yaml`
  const lockPaths = [...new Set(selected.map(record => lockPath(context.routesByRecordId.get(record.record_id).page))
    .filter(file => filePathSet.has(file)))]
  const lockBytes = gitBlobs(repositoryRoot, masterCommit, lockPaths)
  const locks = new Map(lockPaths.map((file, i) => [file, lockBytes[i]]))
  let sharedSourceIndex = null
  if (selected.length && sourceDir) {
    try { sharedSourceIndex = SourceIndex.load(sourceDir) } catch { sharedSourceIndex = null }
  }
  const previousSharedRecordByKey = new Map()
  for (const row of previousSnapshot?.records || []) {
    const prevPage = row?.shared_page?.page
    if (!prevPage) continue
    const key = `${row.record_id}\0${prevPage}`
    if (!previousSharedRecordByKey.has(key)) previousSharedRecordByKey.set(key, row)
  }
  const activeByKey = new Map(active.pages.map(entry => [`${entry.record}\0${entry.page}`, entry]))
  for (const record of selected) {
    const route = context.routesByRecordId.get(record.record_id)
    const evidence = {master_commit: masterCommit, dev_commit: devCommit, files, dev_files: devFiles, navigation}
    // Lock pins are committed content addresses for the upstream inventories.
    const lock = locks.get(lockPath(route.page))
    let pins = null
    if (lock) {
      const parsed = parseLock(lock.toString(), {page: route.page, channel: 'both'})
      if (!('errors' in parsed)) pins = {current: parsed.lock.current, next: parsed.lock.next}
    }
    // Planning-side render targets are best-effort: a page whose shared source is
    // not in the source cache yet (first onboarding) has none, and null only
    // over-approximates re-rendering. The build path re-derives and reports the
    // real error when one exists.
    let renderTargets = null
    if (sharedSourceIndex) {
      try { renderTargets = planFetchTargets({record, sourceDir, baselineRoot, rootToken, page: route.page, navigation, previousSnapshot, group, sourceIndex: sharedSourceIndex}) } catch { renderTargets = null }
    }
    let images = null
    const previousRecord = previousSharedRecordByKey.get(`${record.record_id}\0${route.page}`)
    if (previousRecord?.shared_page?.record) {
      try { images = renderIdentity.receiptImages(JSON.parse(regularBytes(baselineRoot, previousRecord.shared_page.record)).inputs.images) } catch { images = null }
    }
    const identity = renderIdentity.renderIdentity({
      group, page: route.page, pins, overlay: renderIdentity.overlayInventory(files, route.page, group), engine, devPagePaths,
      renderTargets, images,
      active: activeByKey.get(`${record.record_id}\0${route.page}`) || null,
    })
    context.sharedInputsByRecordId.set(record.record_id, identity)
    inputs[record.record_id] = {identity, evidence}
  }
  return {context, data: {schema_version: 1, master_commit: masterCommit, dev_commit: devCommit, records, active, alias_evidence: aliasEvidence, previous_snapshot: previousSnapshot,
    available_pages: availablePages, navigation, dev_files: devFiles, inputs, errors: context.errors,
    ...(context.cloudActive ? {cloud_active: context.cloudActive} : {}),
    ...(context.cloudPinned ? {
      available_cloud_pages: [...context.cloudPinned.availablePages].sort(),
      publish_by_page_id: Object.fromEntries([...context.cloudPinned.byPageId.entries()].map(([id, entry]) => [id, entry.publish])),
    } : {}),
    ...(context.cloudInputsByPageUrl?.size ? {cloud_inputs_by_page_url: Object.fromEntries(context.cloudInputsByPageUrl.entries())} : {}),
    ...(context.claimedCloudOutputPaths?.size ? {claimed_cloud_output_paths: Object.fromEntries(context.claimedCloudOutputPaths.entries())} : {}),
    ...(retired.length ? {retired} : {}),
    ...(leftoverDirectories.length ? {leftover_directories: leftoverDirectories} : {})}}
}
function pendingSourceSnapshot(candidate, context) {
  const {loadTypeScript} = require('../../../../scripts/lib/load-typescript')
  const {validateCloudSnapshotRecord} = loadTypeScript(path.resolve(__dirname, '../cloud-docs/core/handoff/source-state.ts'))
  const records = candidate.records.filter(record => {
    if (record.source_kind === 'cloud-page') {
      validateCloudSnapshotRecord(record)
      if (context?.cloudRouting) {
        const cloudEntry = context.cloudRouting.recordsById?.get(record.record_id)
        if (!cloudEntry || cloudEntry.route?.kind !== 'cloud-page') {
          throw new Error('Unauthenticated pending cloud source')
        }
      }
      return false
    }
    if (record.source_kind !== 'shared-page') return true
    routing.validateSharedSnapshotRecord(record)
    const identity = context?.sharedInputsByRecordId.get(record.record_id)
    const route = context?.routesByRecordId.get(record.record_id)
    if (!identity || route?.kind !== 'shared-page' || JSON.stringify(identity) !== JSON.stringify(record.shared_page)) {
      throw new Error('Unauthenticated pending shared source')
    }
    return false
  })
  return {...candidate, records}
}
function restoreRouting(data, group = 'guides') {
  const recovered = data.effective_routing ? {active: data.active, aliases: {}} : aliases.recover({active: data.active, previousSnapshot: data.previous_snapshot, evidence: data.alias_evidence, recordIds: Object.keys(data.inputs), group})
  const context = routing.createRoutingContext({
    site: 'en',
    records: data.records,
    active: recovered.active,
    previousSnapshot: data.previous_snapshot,
    availablePages: data.available_pages,
    sharedInputsByRecordId: new Map(Object.entries(data.inputs).map(([id, input]) => [id, input.identity])),
    ...(data.cloud_active ? {cloudActive: data.cloud_active} : {}),
    ...(data.available_cloud_pages ? {availableCloudPages: data.available_cloud_pages} : {}),
    ...(data.publish_by_page_id ? {publishByPageId: new Map(Object.entries(data.publish_by_page_id))} : {}),
    ...(data.cloud_inputs_by_page_url ? {cloudInputsByPageUrl: new Map(Object.entries(data.cloud_inputs_by_page_url))} : {}),
    ...(data.claimed_cloud_output_paths ? {claimedCloudOutputPaths: new Map(Object.entries(data.claimed_cloud_output_paths))} : {}),
  })
  aliases.index(context, recovered.aliases)
  return context
}
async function initializeSharedScraper(scraper, options) {
  if (options.site !== 'en') return null
  if (options.requireCompleteScan || !scraper.records) {
    await scraper.__base({progressLabel: '[shared-routes] Base scan', requireComplete: options.requireCompleteScan === true})
  }
  const prepared = prepareSharedSources({...options, group: options.group ?? 'guides', rootToken: options.rootToken || scraper.root, records: scraper.records})
  if (!prepared) {
    if (options.output && fs.existsSync(options.output)) {
      if (!fs.lstatSync(options.output).isFile() || fs.lstatSync(options.output).isSymbolicLink()) throw new Error('Unsafe stale preparation file')
      fs.unlinkSync(options.output)
    }
    return null
  }
  scraper.routingContext = prepared.context
  if (options.output) {
    fs.mkdirSync(path.dirname(options.output), {recursive: true})
    fs.writeFileSync(options.output, JSON.stringify(prepared.data, null, 2) + '\n')
  }
  return prepared
}
function writerAdapter(sourceDir, rootToken, manual, sourceIndex = null) {
  // These read-only methods do not need downloader clients, tokens or filesystem writes.
  const writer = Object.create(Writer.prototype)
  Object.assign(writer, {docSourceDir: sourceDir, root_token: rootToken, sidebarOutputDir: resolveManualPublication(manual, 'en').publication.outputDir,
    targets: [resolveManualPublication(manual, 'en').publication.generatorTarget], sourceIndex: sourceIndex || SourceIndex.load(sourceDir),
    block_types: Writer.prototype.__block_types(), linkReplacementShim: null, page_blocks: [], blocks: []})
  return writer
}
function selectedFetchManuals(record, group = 'guides') {
  const selectedTargets = guidesRecordPublishTargets(record)
  const manuals = sharedGroupConfig(group).manuals.filter(manual => selectedTargets.includes(resolveManualPublication(manual, 'en').publication.generatorTarget))
  if (!manuals.length || manuals.length !== selectedTargets.length) throw new Error('CONFIG_PATH_UNKNOWN: current Base requires a nonempty supported target set')
  return manuals
}
function planFetchTargets({record, sourceDir, baselineRoot, rootToken, page, navigation, previousSnapshot, group = 'guides', sourceIndex = null}) {
  const index = sourceIndex || SourceIndex.load(sourceDir)
  // During first activation the record's legacy docx source stays cached beside
  // the new shared source while the old Feishu document must remain readable;
  // the record-id lookup resolves to the shared projection of the record.
  const source = index.find('base_record_id', record.record_id, {where: source => source.source_kind === 'shared-page'})
  if (!source || source.slug !== page) throw new Error(`CONFIG_PATH_UNKNOWN: Base slug does not match ${page}`)
  const parent = index.find('node_token', source.parent_node_token)
  const position = (parent.children || []).filter(child => child && child.obj_type !== 'bitable').findIndex(child => child.node_token === source.node_token) + 1
  if (!position) throw new Error('CONFIG_PATH_UNKNOWN: current Base sibling position is absent')
  const nav = navigation.navigationRecords.find(row => row.record_id === record.record_id)
  return selectedFetchManuals(record, group).map(manual => {
    const writer = writerAdapter(sourceDir, rootToken, manual, index)
    const relative = writer.__doc_id_for_token(source.node_token, resolveManualPublication(manual, 'en').publication.contentRoot)
    if (!routing.safeHandoffPath(relative)) throw new Error('CONFIG_PATH_UNKNOWN: unsafe writer output')
    const root = sharedGroupConfig(group).byManual.get(manual).treeRoot
    const existing = ['.md', '.mdx'].filter(extension => fs.existsSync(path.join(baselineRoot, root, relative + extension)))
    if (existing.length > 1) throw new Error('CONFIG_PATH_UNKNOWN: ambiguous physical extension')
    const retained = (previousSnapshot?.records?.find(entry => entry.record_id === record.record_id)?.output_paths || [])
      .filter(file => typeof file === 'string' && file.startsWith(`${root}/`) && /\.mdx?$/.test(file))
    if (retained.length > 1) throw new Error('CONFIG_PATH_UNKNOWN: ambiguous retained output')
    const extension = retained.length ? path.extname(retained[0]) : existing[0] || '.mdx'
    return {manual, path: relative, extension, navigation: {sidebar_label: nav.labels || nav.title, sidebar_position: position}, channel: guidesRecordChannel(record)}
  })
}
async function fetchActivationHeadings(scraper, token, oldLink = null) {
  const node = await scraper.fetch_wiki_node(token, scraper.__wiki_obj_type_from_link(oldLink))
  if (node.obj_type !== 'docx') throw new Error('Old document is not docx')
  const document = await scraper.fetch_docx_metadata(node.obj_token)
  const result = {}
  // Reuse revision-pinned, paginated reads, without body materialization or sheet/media hydration.
  await scraper.__fetch_block_pages(result, node.obj_token, document.revision_id)
  return {blocks: {items: result.blocks.items.filter(block => /^heading\d+$/.test(scraperHeadingType(block)))}}
}
function scraperHeadingType(block) { return Writer.prototype.__block_types()[block.block_type - 1] }
// The block content an active page was fetched with this run. The fetch lane
// forbids re-reading an active document from Feishu, and the page was just
// built from freshly scraped sources, so the local projection is both the
// newest and the only permitted source of block truth here.
function localSharedSource(sourceDir, token) {
  if (!sourceDir || !token || !fs.existsSync(sourceDir)) return null
  for (const file of fs.readdirSync(sourceDir)) {
    if (!file.endsWith('.json')) continue
    let source
    try {
      source = JSON.parse(fs.readFileSync(path.join(sourceDir, file), 'utf8'))
    } catch {
      continue
    }
    if (['node_token', 'origin_node_token', 'obj_token', 'token'].some(key => source?.[key] === token)) return source
  }
  return null
}
// Derive the anchor a heading block renders as, and prove it against this run's
// built outputs in every manual: the computed slug must appear among the
// headings the build actually emitted, and both manuals must agree. The writer
// repairs trailing standalone anchors and strips heading emphasis, mutating
// text runs during repair, so each manual gets isolated evidence.
async function verifiedAnchor({block, type, pages, sourceDir, rootToken}) {
  let matched
  for (const output of pages) {
    const writer = writerAdapter(sourceDir, rootToken, output.manual)
    const heading = await writer.__heading(structuredClone(block[type]), Number(type.slice('heading'.length)))
    const anchor = writer.__heading_slug(heading.replace(/^#{1,9}\s+/, ''))
    const emitted = [...analysisMarkdown(output.mdx).matchAll(/^#{1,6}\s+(.+)$/gm)].map(match => writer.__heading_slug(writer.__clean_headings(match[1])))
    if (!anchor || !emitted.includes(anchor)) throw new Error(`Missing Git anchor ${anchor} in ${output.manual}`)
    if (matched && matched !== anchor) throw new Error('Manual heading anchors disagree')
    matched = anchor
  }
  return matched
}
async function activationDraft({record, page, active, previousSnapshot, currentSources, navigation, pages, sourceDir, rootToken, fetchOld, runId, recoveredAliases}) {
  const existing = active.pages.find(entry => entry.record === record.record_id)
  const old = previousSnapshot?.records?.find(entry => entry.record_id === record.record_id)
  const token = existing?.feishu_token ?? (old?.doc_token || old?.node_token || null)
  const allAliases = [...new Set([...(recoveredAliases || aliases.tokens(old?.source_kind === 'shared-page' ? null : old)), ...aliases.activeTokens(existing), ...(token ? [token] : [])])].sort()
  const references = allAliases.length ? [
    ...currentSources.flatMap(extractContentLinks).filter(link => allAliases.includes(link.token)),
    ...(navigation?.navigationRecords || []).filter(row => row.placement_type === 'ref' && allAliases.includes(row.ref_target_token))
      .map(row => ({token: row.ref_target_token, anchor: row.ref_target_anchor, source_record_id: row.record_id, source_table_id: row.table_id,
        source_slug: row.slug, url: row.ref_target, location: 'Ref Target Doc'})),
  ] : []
  if (existing) {
    // First activation snapshots anchor mappings once, so a later heading edit,
    // an explicit {#anchor}, or a slug-algorithm fix (e.g. stripping "| PUBLIC"
    // visibility suffixes) leaves the recorded value stale while inbound block
    // links keep resolving through it. Recompute every referenced anchor from
    // this run's own scraped source of the page, verified against the built
    // outputs. A reference whose block is absent locally, or that cannot be
    // re-verified, keeps its recorded value instead of failing the run.
    if (token && references.some(reference => reference.anchor)) {
      const blocks = localSharedSource(sourceDir, token)?.blocks?.items
      const anchors = {...existing.anchors}
      for (const reference of references) {
        if (!reference.anchor) continue
        const block = blocks?.find(block => block.block_id === reference.anchor)
        const type = block && scraperHeadingType(block)
        if (!type || !/^heading\d+$/.test(type)) {
          console.warn(`[shared-activation] ${page}: keeping anchor ${existing.anchors[reference.anchor]} for missing heading block ${reference.anchor}`)
          continue
        }
        try {
          anchors[reference.anchor] = await verifiedAnchor({block, type, pages, sourceDir, rootToken})
        } catch (error) {
          console.warn(`[shared-activation] ${page}: keeping anchor ${existing.anchors[reference.anchor]} for block ${reference.anchor}: ${error.message}`)
        }
      }
      return {entry: {...existing, feishu_aliases: allAliases, anchors}, firstActivation: false, references}
    }
    return {entry: {...existing, feishu_aliases: allAliases}, firstActivation: false, references}
  }
  try {
    const headings = token && references.some(reference => reference.anchor) ? await fetchOld(token) : null
    const anchors = {}
    for (const reference of references) {
      if (!reference.anchor) continue
      const block = headings?.blocks?.items?.find(block => block.block_id === reference.anchor)
      const type = block && scraperHeadingType(block)
      if (!type || !/^heading\d+$/.test(type)) throw new Error(`Missing current heading block ${reference.anchor}`)
      anchors[reference.anchor] = await verifiedAnchor({block, type, pages, sourceDir, rootToken})
    }
    return {entry: {page, record: record.record_id, feishu_token: token, feishu_aliases: allAliases, anchors, activated_in: String(runId)}, firstActivation: true, references}
  } catch (error) {
    throw Object.assign(new Error(`ACTIVATE_CHECK_FAILED: ${error.message}`), {code: 'ACTIVATE_CHECK_FAILED', detail: {old_token: token, links: references, reason: error.message}})
  }
}
module.exports = {baselineOutputPaths, digest, gitBlobs, gitInventory, regularBytes, assertInventory, pinnedCommit, prepareSharedSources, restoreRouting, initializeSharedScraper, writerAdapter,
  selectedFetchManuals, planFetchTargets, activationDraft, fetchActivationHeadings, snapshotPath, publicationPath, git, pendingSourceSnapshot}
