'use strict'

// Published authority is derived only after authenticated table restore. Drafts never enter this API as receipts.
const fs = require('node:fs')
const path = require('node:path')
const yaml = require('js-yaml')
const {digest, regularBytes, pendingSourceSnapshot, git, snapshotPath, publicationPath, gitInventory, baselineOutputPaths} = require('./sharedPageFetch')
const {validateSharedReceipt, validateSharedSnapshotRecord, validateActiveState, safeHandoffPath} = require('./sharedPageRouting')
const hashSnapshot = snapshot => require('./sourceCompleteness').hashSnapshot(snapshot)
const MANIFEST = 'generated/en/manifests/shared-pages/guides'
const EFFECTIVE = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-effective.json'
const {sharedGroupConfig, outputPathPattern} = require('./sharedGroups')
const {loadTypeScript} = require('../../../../scripts/lib/load-typescript')
const {resolveManualPublication} = loadTypeScript(path.resolve(__dirname, '../manuals/registry.ts'))
const sidebarPathFor = manual => resolveManualPublication(manual, 'en').publication.sidebarPath
const manifestFor = group => sharedGroupConfig(group).manifestDir
const effectiveFor = group => `packages/docs-tooling/src/lark/meta/reports/${group}-source-snapshot-effective.json`
// Shared records carry their own group; snapshots handled by these lanes always
// belong to exactly one group.
const groupOf = snapshot => snapshot?.records?.find(row => row.source_kind === 'shared-page')?.shared_page?.group ?? 'guides'
const aliases = require('./sharedPageAliases')
const renderIdentity = require('./sharedPageRenderIdentity')
const {validateRegenerationEvidence} = require('../../../../scripts/docs-workflow/guides-shared-regeneration')
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function check(condition, message) { if (!condition) throw new Error(`Shared publication: ${message}`) }
// Promote recomputes these publication parameters onto the dev snapshot, so
// they are not part of the composed snapshot state; the run timestamp is the
// other volatile field, preserved for replayed (unchanged) state below.
const PUBLICATION_PARAMETERS = ['targets_built', 'source_branch', 'publish_url', 'link_check_remote']
function stripPublicationVolatile(value) {
  const copy = structuredClone(value)
  delete copy.generated_at
  for (const key of PUBLICATION_PARAMETERS) delete copy[key]
  return copy
}
function json(root, file) { return JSON.parse(regularBytes(root, file)) }
function put(root, file, value) {
  const destination = path.join(root, file)
  fs.mkdirSync(path.dirname(destination), {recursive: true})
  fs.writeFileSync(destination, JSON.stringify(value, null, 2) + '\n')
}
function verifyOutput(root, output, token, read = regularBytes, group = 'guides') {
  check(outputPathPattern(group).test(output.path), 'invalid output path')
  const bytes = read(root, output.path)
  check(digest(bytes) === output.sha256, `output digest mismatch: ${output.path}`)
  const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(bytes.toString())
  check(front && String(yaml.load(front[1])?.token) === token, `output token mismatch: ${output.path}`)
}
function validatePublishedReceipt(receipt, record, {workspace, snapshot, read = regularBytes} = {}) {
  validateSharedSnapshotRecord(record)
  const group = record.shared_page.group, groupConfig = sharedGroupConfig(group)
  validateSharedReceipt(receipt, {...record.shared_page, upstreamRepository: groupConfig.upstreamRepository,
    renderManuals: [...groupConfig.byManual].map(([manual, entry]) => ({manual, contentRoot: entry.contentRoot}))})
  const navigation = receipt.inputs.fetch.navigation
  check(navigation && typeof navigation === 'object' && Array.isArray(navigation.navigationRecords), 'draft navigation is not publication authority')
  // Identity recomputes the shared render recipe over the receipt projection.
  // Pre-renderIdentity receipts (no fetch.active) authenticate through their
  // legacy whole-input digest until the transition round rewrites them, and
  // receipts predating the shared-config consolidation authenticate through the
  // superseded projection until their page re-renders.
  const label = `${record.record_id} (${record.shared_page.page})`
  if (Object.hasOwn(receipt.inputs.fetch, 'active')) {
    const {current, legacy} = renderIdentity.retainedReceiptIdentity(receipt.inputs, record.shared_page.page, group)
    check(current === record.shared_page.inputs_sha256 || legacy === record.shared_page.inputs_sha256, `receipt input identity mismatch: ${label}`)
  } else {
    check(renderIdentity.legacyReceiptInputsDigest(receipt) === record.shared_page.inputs_sha256, `receipt input identity mismatch: ${label}`)
  }
  const nav = navigation.navigationRecords.filter(row => row.record_id === record.record_id)
  check(nav.length === 1 && nav[0].source_kind === 'shared-page' && nav[0].shared_page?.page === record.shared_page.page
    && nav[0].doc_link === record.doc_link && nav[0].slug === record.slug, 'receipt canonical record/navigation mismatch')
  check(equal(receipt.outputs.map(o => o.path).sort(), [...record.output_paths].sort()), 'receipt output set mismatch')
  if (snapshot) {
    const current = snapshot.navigation_records.find(row => row.record_id === record.record_id)
    // The stored immutable projection predates injection of the final input identity.
    const withoutIdentity = row => {const result = structuredClone(row); if (result.shared_page) result.shared_page = {group: result.shared_page.group, page: result.shared_page.page}; return result}
    check(current && equal(withoutIdentity(current), withoutIdentity(nav[0])), 'receipt navigation differs from effective snapshot')
  }
  if (workspace) for (const output of receipt.outputs) verifyOutput(workspace, output, receipt.token, read, group)
  return receipt
}
function effectiveSnapshot(candidate, handoff) {
  if (!handoff || handoff.continuation) return structuredClone(candidate)
  pendingSourceSnapshot(candidate, handoff.routing)
  const snapshot = structuredClone(candidate), previous = handoff.bundle.preparation.previous_snapshot
  for (const outcome of handoff.bundle.outcomes) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      const record = snapshot.records.find(row => row.record_id === outcome.record_id)
      check(record && equal(record.shared_page, outcome.identity), 'observed successful identity mismatch')
      record.output_paths = outcome.outputs.map(o => o.path).sort()
    } else if (outcome.status === 'retired') {
      snapshot.records = snapshot.records.filter(row => row.record_id !== outcome.record_id)
      snapshot.navigation_records = snapshot.navigation_records.filter(row => row.record_id !== outcome.record_id)
    } else {
      snapshot.records = snapshot.records.filter(row => row.record_id !== outcome.record_id)
      snapshot.navigation_records = snapshot.navigation_records.filter(row => row.record_id !== outcome.record_id)
      const old = previous?.records?.find(row => row.record_id === outcome.record_id)
      if (old) {
        snapshot.records.push(structuredClone(old))
        const nav = previous.navigation_records?.find(row => row.record_id === outcome.record_id)
        check(nav, `missing baseline navigation: ${outcome.record_id}`)
        snapshot.navigation_records.push(structuredClone(nav))
      }
    }
  }
  const liveSharedPages = new Set(snapshot.records.filter(row => row.source_kind === 'shared-page').map(row => row.shared_page.page))
  const retiredSharedPages = [...new Set([
    ...(previous?.retired_shared_pages || []),
    ...handoff.bundle.outcomes.filter(row => row.status === 'retired').map(row => row.page),
  ])].filter(page => page && !liveSharedPages.has(page)).sort()
  if (retiredSharedPages.length) snapshot.retired_shared_pages = retiredSharedPages
  else delete snapshot.retired_shared_pages
  snapshot.records.sort((a, b) => a.record_id.localeCompare(b.record_id))
  snapshot.navigation_records.sort((a, b) => a.table_id.localeCompare(b.table_id) || a.order - b.order || a.record_id.localeCompare(b.record_id))
  snapshot.table_digests = Object.fromEntries([...new Set(snapshot.navigation_records.map(row => row.table_id))].sort().map(id =>
    [id, digest(JSON.stringify(snapshot.navigation_records.filter(row => row.table_id === id)))]))
  // The published snapshot stamp advances only when the composition changes
  // state. A replayed round republishes the previous state, and keeping its
  // stamp is what lets a zero-drift checkpoint compose byte-identically —
  // without this, the fresh scan timestamp alone would rewrite the snapshot
  // (and its hashes) every run and starve the publication no-op short circuit.
  if (typeof previous?.generated_at === 'string'
    && equal(stripPublicationVolatile(snapshot), stripPublicationVolatile(previous))) snapshot.generated_at = previous.generated_at
  return snapshot
}
function assertSafeWorkspaceRelativePath(workspace, relative) {
  check(typeof relative === 'string' && safeHandoffPath(relative), `unsafe workspace path: ${String(relative)}`)
  const root = path.resolve(workspace)
  let current = root
  for (const part of relative.split('/')) {
    current = path.join(current, part)
    let stat = null
    try { stat = fs.lstatSync(current) } catch { stat = null }
    if (stat) check(!stat.isSymbolicLink(), `symlink path forbidden: ${relative}`)
  }
  const resolved = path.resolve(root, ...relative.split('/'))
  check(resolved.startsWith(`${root}${path.sep}`), `workspace path escape: ${relative}`)
  return resolved
}
function finalizePublication({workspace, handoff, candidate}) {
  if (!handoff) return null
  if (handoff.continuation) return finalizeContinuation({workspace, handoff, candidate})
  const groupConfig = sharedGroupConfig(handoff.group ?? 'guides'), manifestDir = groupConfig.manifestDir
  const {bundle, files} = handoff, snapshot = effectiveSnapshot(candidate, handoff)
  const fallbacks = []
  const retiredPages = []
  const retiredReceiptRemovals = []
  // Read and verify every byte before writing any new authority.
  const receipts = [], baselineReceipts = [], regeneration = {}
  for (const outcome of bundle.outcomes) {
    if (outcome.status === 'success') {
      const receipt = JSON.parse(files.get(outcome.receipt))
      receipt.inputs.fetch.navigation = structuredClone(bundle.navigation)
      const record = snapshot.records.find(row => row.record_id === outcome.record_id)
      validatePublishedReceipt(receipt, record, {workspace, snapshot})
      if (receipt.inputs.fetch.render_targets || outcome.regeneration) {
        validateRegenerationEvidence(outcome.regeneration, receipt, receipt.outputs.map(output => ({...output, bytes: regularBytes(workspace, output.path)})))
        regeneration[outcome.record_id] = outcome.regeneration
      }
      receipts.push([record.shared_page.record, receipt])
    } else if (outcome.status === 'reused') {
      // A reused page republishes the pinned baseline receipt with its pinned
      // navigation kept verbatim: the inherited regeneration proof binds the
      // receipt inputs digest of the round that built the page, and that digest
      // covers fetch.navigation — refreshing the navigation here would detach
      // the proof whenever any unrelated record drifts the run-global
      // navigation. Record-scoped validators only need this record's own row,
      // which the generate-side reuse guard already proved unchanged.
      const record = snapshot.records.find(row => row.record_id === outcome.record_id)
      const bytes = files.get(outcome.receipt.file)
      check(bytes && digest(bytes) === outcome.receipt.sha256, `reused receipt changed: ${outcome.record_id}`)
      const receipt = JSON.parse(bytes)
      validatePublishedReceipt(receipt, record, {workspace, snapshot})
      if (receipt.inputs.fetch.render_targets || outcome.regeneration) {
        validateRegenerationEvidence(outcome.regeneration, receipt, receipt.outputs.map(output => ({...output, bytes: regularBytes(workspace, output.path)})))
        regeneration[outcome.record_id] = outcome.regeneration
      }
      receipts.push([record.shared_page.record, receipt])
    } else if (outcome.status === 'retired') {
      const prior = bundle.preparation.previous_snapshot?.records?.find(row => row.record_id === outcome.record_id)
      check(prior && prior.release_channel === 'retire-in-next', `retired record missing or not previously RETIRE-IN-NEXT: ${outcome.record_id}`)
      const expectedReceipt = `${manifestDir}/${outcome.page}.json`
      check(typeof outcome.removed_receipt === 'string' && outcome.removed_receipt === expectedReceipt, `invalid retired receipt path: ${outcome.removed_receipt}`)
      assertSafeWorkspaceRelativePath(workspace, expectedReceipt)
      if (git(workspace, ['ls-tree', bundle.dev_commit, '--', expectedReceipt]).length) {
        let baselineReceipt = null
        try { baselineReceipt = JSON.parse(git(workspace, ['show', `${bundle.dev_commit}:${expectedReceipt}`]).toString('utf8')) }
        catch { baselineReceipt = null }
        check(baselineReceipt?.channel === 'retire-in-next', `baseline receipt disagrees with RETIRE-IN-NEXT for ${outcome.record_id}`)
      }
      const expectedRemovedOutputs = Array.isArray(prior.output_paths) ? [...prior.output_paths].sort() : []
      check(
        expectedRemovedOutputs.length > 0 && Array.isArray(outcome.removed_outputs)
          && outcome.removed_outputs.length === expectedRemovedOutputs.length
          && outcome.removed_outputs.every(filePath => typeof filePath === 'string' && outputPathPattern(groupConfig.group).test(filePath))
          && equal([...outcome.removed_outputs].sort(), expectedRemovedOutputs),
        `retired output set mismatch for ${outcome.record_id}`,
      )
      for (const removedOutput of expectedRemovedOutputs) {
        const resolvedOutput = assertSafeWorkspaceRelativePath(workspace, removedOutput)
        check(!fs.existsSync(resolvedOutput), `retired output still present in workspace: ${removedOutput}`)
      }
      retiredReceiptRemovals.push(expectedReceipt)
      retiredPages.push({
        page: outcome.page,
        record: outcome.record_id,
        removed_outputs: expectedRemovedOutputs,
        removed_receipt: expectedReceipt,
      })
    } else {
      const record = bundle.preparation.previous_snapshot?.records?.find(row => row.record_id === outcome.record_id)
      for (const output of outcome.baseline.outputs) {
        check(digest(regularBytes(workspace, output.path)) === output.sha256, `fallback bytes changed: ${output.path}`)
      }
      if (outcome.baseline.receipt) {
        const receipt = outcome.baseline.receipt, bytes = files.get(receipt.file)
        check(bytes && digest(bytes) === receipt.sha256, 'fallback receipt changed')
        baselineReceipts.push([receipt.path, bytes])
        const retainedReceipt = JSON.parse(bytes)
        if (retainedReceipt.inputs.fetch.render_targets) {
          const authority = JSON.parse(git(workspace, ['show', `${bundle.dev_commit}:${manifestDir}/_publication.json`]))
          const proof = authority.regeneration?.[outcome.record_id]
          validateRegenerationEvidence(proof, retainedReceipt, retainedReceipt.outputs.map(output => ({...output, bytes: regularBytes(workspace, output.path)})))
          regeneration[outcome.record_id] = proof
        }
      }
      if (record) fallbacks.push({record, outputs: outcome.baseline.outputs.map(({path, sha256}) => ({path, sha256}))})
    }
  }
  validateActiveState(bundle.effective_active)
  aliases.authenticate({workspace, devCommit: bundle.dev_commit, evidence: bundle.preparation.alias_evidence, git})
  // A pure replay retains the pinned publication evidence. The effective
  // snapshot is validated before promotion restores the publication parameters.
  const replayAuthority = bundle.outcomes.length && bundle.outcomes.every(row => row.status === 'reused')
    && files.has('baseline/publication.json')
    && typeof bundle.preparation.previous_snapshot?.generated_at === 'string'
    && equal(stripPublicationVolatile(snapshot), stripPublicationVolatile(bundle.preparation.previous_snapshot))
    && equal(bundle.effective_active, bundle.baseline_active)
    ? files.get('baseline/publication.json') : null
  const replayPublication = replayAuthority && JSON.parse(replayAuthority)
  if (replayAuthority) check(replayPublication?.schema_version === 1
    && replayPublication.effective_sha256 === hashSnapshot(bundle.preparation.previous_snapshot), 'reused baseline authority mismatch')
  let previousPublication = null
  if (files.has('baseline/publication.json')) {
    previousPublication = JSON.parse(files.get('baseline/publication.json').toString('utf8'))
  } else {
    let hasDevCommit = false
    try {
      git(workspace, ['cat-file', '-e', `${bundle.dev_commit}^{tree}`])
      hasDevCommit = true
    } catch {
      hasDevCommit = false
    }
    if (hasDevCommit && git(workspace, ['ls-tree', bundle.dev_commit, '--', `${manifestDir}/_publication.json`]).length) {
      previousPublication = JSON.parse(git(workspace, ['show', `${bundle.dev_commit}:${manifestDir}/_publication.json`]).toString('utf8'))
    }
  }
  const liveSharedPages = new Set(snapshot.records.filter(row => row.source_kind === 'shared-page').map(row => row.shared_page.page))
  const cumulativeRetiredSharedPages = [...new Set([
    ...(bundle.preparation.previous_snapshot?.retired_shared_pages || []),
    ...(Array.isArray(previousPublication?.retired_shared_pages) ? previousPublication.retired_shared_pages : []),
    ...((Array.isArray(previousPublication?.retired_pages) ? previousPublication.retired_pages : []).map(item => item?.page)),
    ...retiredPages.map(item => item.page),
  ])].filter(page => typeof page === 'string' && page.length > 0 && !liveSharedPages.has(page)).sort()
  const publication = {schema_version: 1, dev_commit: bundle.dev_commit, observed_sha256: hashSnapshot(candidate),
    effective_sha256: hashSnapshot(snapshot), active: bundle.effective_active, cache_eligible: bundle.outcomes.every(row => ['success', 'reused', 'retired'].includes(row.status)),
    baseline_snapshot: bundle.previous_snapshot_file ? files.get(bundle.previous_snapshot_file).toString('utf8') : null,
    fallbacks, ...(retiredPages.length ? {retired_pages: retiredPages} : {}), ...(cumulativeRetiredSharedPages.length ? {retired_shared_pages: cumulativeRetiredSharedPages} : {}), alias_evidence: bundle.preparation.alias_evidence, regeneration}
  // A clean assembly checkout has no dev-owned receipt directory. The bundle
  // binds these exact bytes to the pinned baseline; never reserialize old receipts.
  for (const [file, bytes] of baselineReceipts) {
    const destination = path.join(workspace, file)
    fs.mkdirSync(path.dirname(destination), {recursive: true}); fs.writeFileSync(destination, bytes)
  }
  for (const [file, receipt] of receipts) put(workspace, file, receipt)
  for (const receiptRel of retiredReceiptRemovals) {
    fs.rmSync(assertSafeWorkspaceRelativePath(workspace, receiptRel), {force: true})
  }
  if (bundle.effective_active.pages.length) put(workspace, `${manifestDir}/active.json`, bundle.effective_active)
  else fs.rmSync(assertSafeWorkspaceRelativePath(workspace, `${manifestDir}/active.json`), {force: true})
  if (replayAuthority && replayPublication.effective_sha256 === publication.effective_sha256) {
    const destination = path.join(workspace, `${manifestDir}/_publication.json`)
    fs.mkdirSync(path.dirname(destination), {recursive: true}); fs.writeFileSync(destination, replayAuthority)
  } else {
    // Only the snapshot binding changes between finalize and promote.
    const effectiveAuthority = replayPublication
      ? {...replayPublication, effective_sha256: publication.effective_sha256}
      : publication
    put(workspace, `${manifestDir}/_publication.json`, effectiveAuthority)
  }
  put(workspace, effectiveFor(groupConfig.group), snapshot)
  put(workspace, `packages/docs-tooling/src/lark/meta/reports/${groupConfig.group}-shared-publication.json`, {schema_version: 1, generated_at: new Date().toISOString(), failures: bundle.outcomes.filter(row => row.status === 'fallback').map(({record_id, code, message, detail}) => ({record_id, code, message, detail})), notices: bundle.notices || [], information: bundle.information || [],
    // Observability only: how far each published page's pins trail upstream. No
    // consumer gates on this and no re-pin is triggered here.
    upstream_lag: Object.fromEntries(bundle.outcomes.filter(row => row.upstream_lag).map(row => [row.record_id, {page: row.page, ...row.upstream_lag}]))})
  return {snapshot, publication}
}
function publishedEvidence(workspace, snapshot, {verifyFiles = true, files = null, group = null} = {}) {
  const groupConfig = sharedGroupConfig(group ?? groupOf(snapshot)), manifestDir = groupConfig.manifestDir
  const read = (root, file) => files ? (check(files.has(file), `missing retained file: ${file}`), files.get(file)) : regularBytes(root, file)
  const readJson = (root, file) => JSON.parse(read(root, file))
  const existsFile = file => files ? files.has(file) : fs.existsSync(path.join(workspace, file))
  const receipts = new Map(), fallbackIds = new Set()
  let active = null
  for (const record of snapshot.records || []) if (record.source_kind === 'shared-page') {
    receipts.set(record.record_id, validatePublishedReceipt(readJson(workspace, record.shared_page.record), record, {workspace: verifyFiles ? workspace : undefined, snapshot, read}))
  }
  const file = `${manifestDir}/_publication.json`
  if (receipts.size || existsFile(`${manifestDir}/active.json`)) check(existsFile(file), 'missing final publication authority')
  if (existsFile(file)) {
    const authority = readJson(workspace, file)
    check(authority.schema_version === 1 && authority.effective_sha256 === hashSnapshot(snapshot), 'effective snapshot binding mismatch')
    check(/^[a-f0-9]{40}$/.test(authority.dev_commit) && /^[a-f0-9]{64}$/.test(authority.observed_sha256)
      && typeof authority.cache_eligible === 'boolean' && Array.isArray(authority.fallbacks), 'invalid publication authority')
    const proofs = authority.regeneration || {}
    check(proofs && typeof proofs === 'object' && !Array.isArray(proofs), 'invalid regeneration evidence')
    for (const [id, receipt] of receipts) if (receipt.inputs.fetch.render_targets || Object.hasOwn(proofs, id)) {
      validateRegenerationEvidence(proofs[id], receipt, verifyFiles ? receipt.outputs.map(output => ({...output, bytes: read(workspace, output.path)})) : undefined)
    }
    check(Object.keys(proofs).every(id => receipts.has(id)), 'extra regeneration evidence')
    active = validateActiveState(authority.active)
    if (authority.active.pages.length) check(equal(readJson(workspace, `${manifestDir}/active.json`), authority.active), 'active state mismatch')
    else check(!existsFile(`${manifestDir}/active.json`), 'active state file must not exist when all shared pages are retired')
    const oldSnapshot = authority.baseline_snapshot ? JSON.parse(authority.baseline_snapshot) : null
    if (authority.baseline_snapshot) check(git(workspace, ['show', `${authority.dev_commit}:${groupConfig.snapshotPath}`]).toString('utf8') === authority.baseline_snapshot, 'activation baseline snapshot mismatch')
    let oldActive = {schema_version: 1, pages: []}
    const oldActivePath = `${manifestDir}/active.json`
    const exists = git(workspace, ['ls-tree', authority.dev_commit, '--', oldActivePath]).length
    if (exists) oldActive = validateActiveState(JSON.parse(git(workspace, ['show', `${authority.dev_commit}:${oldActivePath}`])))
    aliases.authenticate({workspace, devCommit: authority.dev_commit, evidence: authority.alias_evidence, git, group: groupConfig.group})
    const recovered = aliases.recover({active: oldActive, previousSnapshot: oldSnapshot, evidence: authority.alias_evidence, recordIds: authority.active.pages.map(entry => entry.record), group: groupConfig.group})
    const retiredList = Array.isArray(authority.retired_pages) ? authority.retired_pages : []
    const retiredByRecord = new Map()
    for (const retired of retiredList) {
      check(retired && typeof retired.record === 'string' && typeof retired.page === 'string' && !retiredByRecord.has(retired.record), 'invalid retired page entry')
      const wasActive = oldActive.pages.find(old => old.record === retired.record && old.page === retired.page)
      check(wasActive, `retired page was not active in baseline: ${retired.record}`)
      check(!authority.active.pages.some(entry => entry.record === retired.record), `retired page still present in active.json: ${retired.record}`)
      check(!snapshot.records.some(row => row.record_id === retired.record), `retired page still present in snapshot: ${retired.record}`)
      const oldRecord = oldSnapshot?.records?.find(row => row.record_id === retired.record)
      check(oldRecord && oldRecord.release_channel === 'retire-in-next', `retired page was not previously RETIRE-IN-NEXT: ${retired.record}`)
      const oldReceiptPath = `${manifestDir}/${retired.page}.json`
      check(retired.removed_receipt === oldReceiptPath, `retired receipt path mismatch: ${retired.record}`)
      const expectedOldOutputs = Array.isArray(oldRecord.output_paths) ? [...oldRecord.output_paths].sort() : []
      check(expectedOldOutputs.length > 0 && Array.isArray(retired.removed_outputs) && equal([...retired.removed_outputs].sort(), expectedOldOutputs),
        `retired outputs mismatch: ${retired.record}`)
      if (git(workspace, ['ls-tree', authority.dev_commit, '--', oldReceiptPath]).length) {
        let oldReceiptParsed = null
        try {
          oldReceiptParsed = JSON.parse(git(workspace, ['show', `${authority.dev_commit}:${oldReceiptPath}`]).toString('utf8'))
        } catch {
          oldReceiptParsed = null
        }
        check(oldReceiptParsed?.channel === 'retire-in-next', `retired receipt was not previously RETIRE-IN-NEXT: ${retired.record}`)
      }
      if (verifyFiles) {
        check(!existsFile(oldReceiptPath), `retired receipt still exists: ${oldReceiptPath}`)
        for (const oldOutput of expectedOldOutputs) {
          check(!existsFile(oldOutput), `retired output still exists: ${oldOutput}`)
        }
      }
      retiredByRecord.set(retired.record, retired)
    }
    if (authority.retired_shared_pages !== undefined) {
      check(Array.isArray(authority.retired_shared_pages) && authority.retired_shared_pages.every(page => typeof page === 'string' && page.length > 0), 'invalid cumulative retired shared pages')
      const sortedUnique = [...new Set(authority.retired_shared_pages)].sort()
      check(equal(authority.retired_shared_pages, sortedUnique), 'cumulative retired shared pages must be sorted and unique')
      const liveShared = new Set((snapshot.records || []).filter(row => row.source_kind === 'shared-page').map(row => row.shared_page.page))
      for (const page of authority.retired_shared_pages) {
        check(!liveShared.has(page), `cumulative retired page is live in snapshot: ${page}`)
      }
      for (const retired of retiredList) {
        check(authority.retired_shared_pages.includes(retired.page), `retired page missing from cumulative retired_shared_pages: ${retired.page}`)
      }
    }
    for (const old of oldActive.pages) {
      if (retiredByRecord.has(old.record)) continue
      aliases.verifyEnrichment(old, authority.active.pages.find(entry => entry.record === old.record), recovered.aliases[old.record] || [])
    }
    for (const entry of authority.active.pages) if (!oldActive.pages.some(old => old.record === entry.record)) {
      const record = snapshot.records.find(row => row.record_id === entry.record)
      const previous = oldSnapshot?.records.find(row => row.record_id === entry.record)
      check(record?.source_kind === 'shared-page' && record.shared_page.page === entry.page && entry.feishu_token === (previous?.doc_token || previous?.node_token || null), 'activation provenance mismatch')
      if (entry.feishu_aliases) check(equal(entry.feishu_aliases, recovered.aliases[entry.record] || []), 'activation alias provenance mismatch')
    }
    if (authority.fallbacks.length) {
      check(/^[a-f0-9]{40}$/.test(authority.dev_commit), 'invalid fallback baseline')
      const pinned = git(workspace, ['show', `${authority.dev_commit}:${groupConfig.snapshotPath}`]).toString('utf8')
      check(pinned === authority.baseline_snapshot, 'fallback snapshot is not pinned baseline')
      const previous = JSON.parse(pinned)
      const baselineFiles = gitInventory(workspace, authority.dev_commit, [...new Set([...groupConfig.byManual.values()].map(entry => entry.treeRoot))])
      const previousPublication = git(workspace, ['ls-tree', authority.dev_commit, '--', groupConfig.publicationPath]).length
        ? JSON.parse(git(workspace, ['show', `${authority.dev_commit}:${groupConfig.publicationPath}`])) : null
      for (const fallback of authority.fallbacks) {
        const old = previous.records.find(row => row.record_id === fallback.record.record_id)
        check(old && equal(old, fallback.record) && equal(old, snapshot.records.find(row => row.record_id === old.record_id)), 'fallback canonical record mismatch')
        check(equal(baselineOutputPaths(previous, old.record_id, baselineFiles, previousPublication), fallback.outputs.map(o => o.path).sort()), `fallback output set mismatch: ${old.record_id}`)
        for (const output of fallback.outputs) {
          check(digest(git(workspace, ['show', `${authority.dev_commit}:${output.path}`])) === output.sha256, 'fallback is not pinned baseline bytes')
          if (verifyFiles) check(digest(read(workspace, output.path)) === output.sha256, 'published fallback bytes mismatch')
        }
        fallbackIds.add(old.record_id)
      }
    }
  }
  return {receipts, fallbackIds, active}
}
function baselineRefHref(handoff, ref, canonicalSlug, manual, workspace) {
  const rows = handoff.bundle.preparation.previous_snapshot?.navigation_records || []
  const old = rows.find(row => row.record_id === ref.base_record_id)
  if (!old || old.placement_type !== 'ref' || old.ref_target_token !== ref.base_nav_ref_target_token
    || old.ref_target_anchor !== ref.base_nav_ref_target_anchor) return null
  const byId = new Map(rows.map(row => [row.record_id, row])), parts = [], seen = new Set()
  let current = old
  while ((current.parent_record_ids || []).some(id => byId.has(id))) {
    check(!seen.has(current.record_id), 'baseline ref navigation cycle'); seen.add(current.record_id)
    current = byId.get(current.parent_record_ids.find(id => byId.has(id)))
    parts.unshift(current.slug || require('slugify')(current.title, {lower: true, strict: true}))
  }
  const key = `ref:tutorials/${[require('./guidesTableSlugs').guidesTableSlug('en', old.table_name || old.table_id), ...parts, old.slug || canonicalSlug].join('/')}`
  const sidebarPath = sidebarPathFor(manual)
  const bytes = git(workspace, ['show', `${handoff.bundle.dev_commit}:${sidebarPath}`])
  const sandbox = {module: {exports: {}}}
  require('node:vm').runInNewContext(bytes.toString('utf8'), sandbox, {timeout: 1000})
  const matches = []
  const visit = items => {for (const item of items || []) {if (item.type === 'link' && item.key === key) matches.push(item.href); if (item.items) visit(item.items)}}
  visit(sandbox.module.exports.default || sandbox.module.exports)
  check(matches.length === 1 && typeof matches[0] === 'string', 'missing authenticated baseline ref href')
  return matches[0]
}
function fallbackChannel(handoff, recordId) {
  const nav = handoff.bundle.preparation.previous_snapshot?.navigation_records?.find(row => row.record_id === recordId)
  check(nav, 'missing fallback canonical navigation')
  const record = handoff.bundle.preparation.previous_snapshot.records?.find(row => row.record_id === recordId)
  return ['next', 'retire-in-next'].includes(record?.release_channel) ? record.release_channel : null
}
function projectFallbackSidebar(items, handoff, manual, workspace = null) {
  if (!handoff) return items
  const result = structuredClone(items), previous = handoff.bundle.preparation.previous_snapshot
  // Prefer exact sidebar metadata from the pinned baseline. Older fixtures or
  // retained baselines without a sidebar are reconstructed from authenticated navigation.
  let historical = null
  if (workspace) {
    const file = sidebarPathFor(manual)
    if (git(workspace, ['ls-tree', handoff.bundle.dev_commit, '--', file]).length) {
      const sandbox = {module: {exports: {}}}
      require('node:vm').runInNewContext(git(workspace, ['show', `${handoff.bundle.dev_commit}:${file}`]).toString(), sandbox, {timeout: 1000})
      historical = JSON.parse(JSON.stringify(sandbox.module.exports.default || sandbox.module.exports))
    }
  }
  const isChapterHat = row => row?.type === 'html' && row.className === 'sidebar-chapter-hat'
  const escapeChapterHat = value => String(value ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const chapterHatItem = label => ({
    type: 'html',
    value: `<span class="sidebar-chapter-hat">${escapeChapterHat(label)}</span>`,
    defaultStyle: false,
    className: 'sidebar-chapter-hat',
  })
  const sidebarKey = row => row.key || `${row.type}:${row.id || row.label || row.value}`
  const precedingChapterHat = (siblings, position) => {
    for (let i = position - 1; i >= 0; i -= 1) {
      if (isChapterHat(siblings[i])) return {hat: siblings[i], index: i}
    }
    return null
  }
  const rows = previous?.navigation_records || [], byId = new Map(rows.map(row => [row.record_id, row]))
  const slug = row => row.slug || require('slugify')(row.title, {lower: true, strict: true})
  const channel = row => {const retained = fallbackChannel(handoff, row.record_id); return retained ? {customProps: {channel: retained}} : {}}
  const ancestors = row => {
    const parents = [], seen = new Set([row.record_id])
    while ((row.parent_record_ids || []).some(id => byId.has(id))) {
      row = byId.get(row.parent_record_ids.find(id => byId.has(id)))
      check(!seen.has(row.record_id), 'fallback navigation cycle'); seen.add(row.record_id); parents.unshift(row)
    }
    return parents
  }
  const tablePath = row => `tutorials/${require('./guidesTableSlugs').guidesTableSlug('en', row.table_name || row.table_id)}`
  const rowPath = row => [tablePath(row), ...ancestors(row).map(slug), slug(row)].join('/')
  const orders = new Map()
  for (const row of rows) {
    const relative = rowPath(row)
    orders.set(`category:${relative}`, row.order); orders.set(`doc:${relative}`, row.order)
    orders.set(`ref:${relative}`, row.order); orders.set(`link:${relative}`, row.order)
  }
  const chapterRankByTable = new Map()
  for (const row of [...rows].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
    if (!row.chapter || (row.parent_record_ids || []).some(id => byId.has(id))) continue
    if (!chapterRankByTable.has(row.table_id)) chapterRankByTable.set(row.table_id, new Map())
    const tableRanks = chapterRankByTable.get(row.table_id)
    const hatKey = sidebarKey(chapterHatItem(row.chapter))
    if (!tableRanks.has(hatKey)) tableRanks.set(hatKey, tableRanks.size)
  }
  const insert = (siblings, item, order) => {
    const index = siblings.findIndex(other => Number.isFinite(orders.get(other.key)) && orders.get(other.key) > order)
    siblings.splice(index < 0 ? siblings.length : index, 0, item)
  }
  const insertInTable = (tableItems, item, order, chapter, tableId) => {
    if (!chapter) {
      const firstHat = tableItems.findIndex(isChapterHat)
      const end = firstHat < 0 ? tableItems.length : firstHat
      let index = end
      for (let i = 0; i < end; i += 1) {
        if (Number.isFinite(orders.get(tableItems[i].key)) && orders.get(tableItems[i].key) > order) {index = i; break}
      }
      tableItems.splice(index, 0, item)
      return
    }
    const hat = chapterHatItem(chapter), hatKey = sidebarKey(hat)
    let hatIndex = tableItems.findIndex(row => sidebarKey(row) === hatKey)
    if (hatIndex < 0) {
      const tableRanks = chapterRankByTable.get(tableId)
      const rank = tableRanks?.get(hatKey)
      let insertAt = tableItems.length
      if (Number.isFinite(rank)) {
        for (let i = 0; i < tableItems.length; i += 1) {
          if (!isChapterHat(tableItems[i])) continue
          const existingRank = tableRanks.get(sidebarKey(tableItems[i]))
          if (Number.isFinite(existingRank) && existingRank > rank) {insertAt = i; break}
        }
      }
      hatIndex = insertAt
      tableItems.splice(hatIndex, 0, hat)
    }
    let sliceEnd = tableItems.length
    for (let i = hatIndex + 1; i < tableItems.length; i += 1) {
      if (isChapterHat(tableItems[i])) {sliceEnd = i; break}
    }
    let index = sliceEnd
    for (let i = hatIndex + 1; i < sliceEnd; i += 1) {
      if (Number.isFinite(orders.get(tableItems[i].key)) && orders.get(tableItems[i].key) > order) {index = i; break}
    }
    tableItems.splice(index, 0, item)
  }
  const restoreHistorical = (id, nav) => {
    if (!historical) return false
    const locate = (siblings, chain = []) => {
      for (const item of siblings) {
        const next = [...chain, {item, siblings}]
        if (item.type === 'doc' && item.id === id || item.type === 'category' && item.link?.id === id) return next
        if (item.items) {const found = locate(item.items, next); if (found) return found}
      }
      return null
    }
    const chain = locate(historical)
    if (!chain) return false
    const historicalIndexFor = row => {
      const direct = historical.findIndex(old => sidebarKey(old) === sidebarKey(row))
      if (direct >= 0) return direct
      if (row.type === 'category' && row.label) {
        const hatKey = sidebarKey(chapterHatItem(row.label))
        return historical.findIndex(old => isChapterHat(old) && sidebarKey(old) === hatKey)
      }
      return -1
    }
    const indexIn = (siblings, row) => siblings === historical
      ? historicalIndexFor(row)
      : siblings.findIndex(old => sidebarKey(old) === sidebarKey(row))
    let current = result
    // Transition safety: if the pinned baseline came from PR #1511's flattened
    // top-level Development/Management HTML hat layout, restore into the
    // table's Level-1 category instead of splicing onto Level 1.
    if (nav && chain[0].siblings === historical) {
      const tableSlugPath = tablePath(nav)
      const tableKey = `category:${tableSlugPath}`
      const firstKey = chain[0].item.key
      const isFlattenedTableChild = typeof firstKey === 'string'
        && /^(?:doc|category|link|ref):/.test(firstKey)
        && firstKey.slice(firstKey.indexOf(':') + 1).startsWith(`${tableSlugPath}/`)
      if (firstKey !== tableKey && isFlattenedTableChild) {
        const topHat = precedingChapterHat(historical, historical.indexOf(chain[0].item))
        const expectedHatKey = sidebarKey(chapterHatItem(nav.table_name || nav.table_id))
        if (topHat && sidebarKey(topHat.hat) === expectedHatKey) {
          let tableContainer = result.find(row => row.type === 'category' && row.key === tableKey)
          if (!tableContainer) {
            tableContainer = {type: 'category', label: nav.table_name || nav.table_id, key: tableKey, items: []}
            const next = result.findIndex(row => historicalIndexFor(row) > topHat.index)
            result.splice(next < 0 ? result.length : next, 0, tableContainer)
          }
          current = tableContainer.items
        }
      }
    }
    for (const [index, {item, siblings}] of chain.entries()) {
      let retained = current.find(row => sidebarKey(row) === sidebarKey(item))
      if (index === chain.length - 1 && item.type === 'doc') check(!retained, 'duplicate fallback sidebar output')
      if (retained && item.type === 'category') Object.assign(retained, structuredClone({...item, items: retained.items}))
      if (!retained) {
        retained = structuredClone(item)
        if (item.type === 'category') retained.items = []
        const position = siblings.indexOf(item)
        // Chapter hats only belong inside a table's secondary sidebar, never on Level 1.
        if (siblings !== historical) {
          const hatMatch = precedingChapterHat(siblings, position)
          let sliceStart = 0
          let sliceEnd = current.length
          if (hatMatch) {
            const hatKey = sidebarKey(hatMatch.hat)
            let hatIndex = current.findIndex(row => sidebarKey(row) === hatKey)
            if (hatIndex < 0) {
              const hatNext = current.findIndex(row => indexIn(siblings, row) > hatMatch.index)
              hatIndex = hatNext < 0 ? current.length : hatNext
              current.splice(hatIndex, 0, structuredClone(hatMatch.hat))
            }
            sliceStart = hatIndex + 1
            sliceEnd = current.length
            for (let i = sliceStart; i < current.length; i += 1) {
              if (isChapterHat(current[i])) {sliceEnd = i; break}
            }
          } else {
            const firstHat = current.findIndex(isChapterHat)
            if (firstHat >= 0) sliceEnd = firstHat
          }
          let insertAt = sliceEnd
          for (let i = sliceStart; i < sliceEnd; i += 1) {
            if (indexIn(siblings, current[i]) > position) {insertAt = i; break}
          }
          current.splice(insertAt, 0, retained)
        } else {
          const next = current.findIndex(row => indexIn(siblings, row) > position)
          current.splice(next < 0 ? current.length : next, 0, retained)
        }
      }
      current = retained.items
    }
    return true
  }
  for (const outcome of handoff.bundle.outcomes) if (outcome.status === 'fallback') {
    const nav = byId.get(outcome.record_id)
    for (const output of outcome.baseline.outputs) {
      const prefix = `${resolveManualPublication(manual, 'en').publication.contentRoot}/`
      if (!output.path.startsWith(prefix)) continue
      check(nav, 'missing fallback sidebar navigation')
      const id = output.path.slice(prefix.length).replace(/\.mdx?$/, '')
      if (restoreHistorical(id, nav)) continue
      const parentRows = ancestors(nav)
      const rootChapter = (parentRows[0] || nav).chapter || null
      const containers = [{key: `category:${tablePath(nav)}`, label: nav.table_name || nav.table_id, order: nav.order},
        ...parentRows.map(row => ({key: `category:${rowPath(row)}`, label: row.labels || row.title, order: row.order, ...channel(row)}))]
      let siblings = result
      for (const [containerIndex, descriptor] of containers.entries()) {
        let container = siblings.find(row => row.type === 'category' && row.key === descriptor.key)
        if (!container) {
          const {order, ...metadata} = descriptor
          container = {type: 'category', ...metadata, items: []}
          if (containerIndex === 1) insertInTable(siblings, container, order, rootChapter, nav.table_id)
          else insert(siblings, container, order)
        }
        siblings = container.items
      }
      // A baseline category landing (id === rowPath(nav)/slug(nav)) mounts on
      // the category shell the writer emits for that fallback parent's
      // Base-record children, not beside it as a parallel doc node.
      const landingCategory = siblings.find(row => row.type === 'category' && row.key === `category:${rowPath(nav)}` && !row.link)
      if (id === `${rowPath(nav)}/${slug(nav)}` && landingCategory) {
        landingCategory.link = {type: 'doc', id}
        if (!landingCategory.label) landingCategory.label = nav.labels || nav.title
        Object.assign(landingCategory, channel(nav))
        continue
      }
      const leaf = {type: 'doc', id, label: nav.labels || nav.title, key: `doc:${id}`, ...channel(nav)}
      check(!siblings.some(row => row.key === leaf.key), 'duplicate fallback sidebar output')
      if (parentRows.length === 0) insertInTable(siblings, leaf, nav.order, rootChapter, nav.table_id)
      else insert(siblings, leaf, nav.order)
    }
  }
  return result
}

// Requested Fetch inherits only publication state proven by the pinned dev tree.
// The source artifact carries those exact bytes so fresh workers need no source generation.
function requestedBaseline(workspace, devCommit, snapshot) {
  if (!snapshot?.records?.some(row => row.source_kind === 'shared-page')) return null
  const group = groupOf(snapshot), groupConfig = sharedGroupConfig(group)
  check(/^[a-f0-9]{40}$/.test(devCommit), 'requested inheritance requires pinned baseline')
  const baselineBytes = git(workspace, ['show', `${devCommit}:${groupConfig.snapshotPath}`])
  check(hashSnapshot(JSON.parse(baselineBytes)) === hashSnapshot(snapshot), 'requested baseline snapshot differs from pinned dev')
  const paths = new Set([groupConfig.snapshotPath, `${groupConfig.manifestDir}/_publication.json`, `${groupConfig.manifestDir}/active.json`])
  for (const record of snapshot.records) if (record.source_kind === 'shared-page') {
    paths.add(record.shared_page.record); record.output_paths.forEach(file => paths.add(file))
  }
  const authority = JSON.parse(git(workspace, ['show', `${devCommit}:${groupConfig.manifestDir}/_publication.json`]))
  for (const fallback of authority.fallbacks || []) fallback.outputs.forEach(output => paths.add(output.path))
  const files = new Map([...paths].sort().map(file => [file, git(workspace, ['show', `${devCommit}:${file}`])]))
  return {files, snapshot, evidence: publishedEvidence(workspace, snapshot, {files}), devCommit, group}
}
function continuationRouting(records, previous, active) {
  const shared = previous.records.filter(row => row.source_kind === 'shared-page')
  return require('./sharedPageRouting').createRoutingContext({records, previousSnapshot: previous, active,
    availablePages: shared.map(row => `${row.shared_page.group}/${row.shared_page.page}`),
    sharedInputsByRecordId: new Map(shared.map(row => [row.record_id, row.shared_page]))})
}
function validateContinuation(files, expected = {}) {
  const group = expected.group ?? 'guides', groupConfig = sharedGroupConfig(group)
  const descriptor = JSON.parse(files.get('continuation.json'))
  check(descriptor.schema_version === 1 && /^[a-f0-9]{40}$/.test(descriptor.master_commit)
    && /^[a-f0-9]{40}$/.test(descriptor.dev_commit) && /^[a-f0-9]{64}$/.test(descriptor.candidate_sha256), 'invalid requested continuation identity')
  check(!expected.masterSha || descriptor.master_commit === expected.masterSha, 'requested continuation master mismatch')
  check(!expected.devBaselineSha || descriptor.dev_commit === expected.devBaselineSha, 'requested continuation baseline mismatch')
  check(Array.isArray(descriptor.inventory) && Array.isArray(descriptor.records), 'invalid requested continuation inventory')
  const retained = new Map()
  for (const entry of descriptor.inventory) {
    check(require('./sharedPageRouting').safeHandoffPath(entry.path) && !retained.has(entry.path), 'unsafe requested continuation path')
    const bytes = files.get(`retained/${entry.path}`)
    check(bytes && digest(bytes) === entry.sha256, 'requested continuation digest mismatch')
    retained.set(entry.path, bytes)
  }
  check(files.size === retained.size + 1, 'extra requested continuation files')
  const previous = JSON.parse(retained.get(groupConfig.snapshotPath)), authority = JSON.parse(retained.get(`${groupConfig.manifestDir}/_publication.json`))
  const allowed = new Set([groupConfig.snapshotPath, `${groupConfig.manifestDir}/_publication.json`, `${groupConfig.manifestDir}/active.json`])
  const receipts = new Map()
  for (const record of previous.records) if (record.source_kind === 'shared-page') {
    allowed.add(record.shared_page.record); record.output_paths.forEach(file => allowed.add(file))
    receipts.set(record.record_id, validatePublishedReceipt(JSON.parse(retained.get(record.shared_page.record)), record,
      {workspace: '.', snapshot: previous, read: (_, file) => retained.get(file)}))
  }
  for (const fallback of authority.fallbacks || []) fallback.outputs.forEach(output => allowed.add(output.path))
  check(receipts.size && allowed.size === retained.size && [...allowed].every(file => retained.has(file)), 'requested continuation output set mismatch')
  check(authority.effective_sha256 === hashSnapshot(previous), 'requested continuation authority mismatch')
  validateActiveState(authority.active)
  check(equal(JSON.parse(retained.get(`${groupConfig.manifestDir}/active.json`)), authority.active), 'requested continuation active mismatch')
  return {group, continuation: descriptor, retained, receipts, files,
    bundle: {master_commit: descriptor.master_commit, dev_commit: descriptor.dev_commit, effective_active: authority.active,
      navigation: {navigationRecords: previous.navigation_records, tableDigests: previous.table_digests},
      preparation: {records: descriptor.records, previous_snapshot: previous},
      outcomes: previous.records.filter(row => row.source_kind === 'shared-page').map(row => ({record_id: row.record_id, status: 'inherited'}))},
    routing: continuationRouting(descriptor.records, previous, authority.active)}
}
function authenticateContinuation(workspace, handoff, candidate) {
  const {continuation, retained, bundle} = handoff
  check(hashSnapshot(candidate) === continuation.candidate_sha256, 'requested continuation candidate mismatch')
  for (const [file, bytes] of retained) check(git(workspace, ['show', `${continuation.dev_commit}:${file}`]).equals(bytes), `requested continuation is not pinned baseline: ${file}`)
  const previous = bundle.preparation.previous_snapshot
  const navigation = require('./sourceSnapshot').createGuidesNavigationState(bundle.preparation.records, {routingContext: handoff.routing})
  check(equal(navigation.navigationRecords, candidate.navigation_records) && equal(navigation.tableDigests, candidate.table_digests), 'requested continuation raw navigation mismatch')
  const evidence = publishedEvidence(workspace, previous, {files: retained})
  const ids = new Set([...evidence.receipts.keys(), ...evidence.fallbackIds])
  check(candidate.records.filter(row => row.source_kind === 'shared-page').length === evidence.receipts.size, 'requested continuation shared set changed')
  for (const id of ids) {
    check(equal(previous.records.find(row => row.record_id === id), candidate.records.find(row => row.record_id === id)), 'requested continuation changed retained record')
    check(equal(previous.navigation_records.find(row => row.record_id === id), candidate.navigation_records.find(row => row.record_id === id)), 'requested continuation changed retained navigation')
  }
  return evidence
}
function writeContinuation({workspace, baseline, records, candidate, masterCommit}) {
  if (!baseline) return null
  const group = baseline.group ?? groupOf(baseline.snapshot)
  const root = path.join(workspace, sharedGroupConfig(group).bundleRoot)
  check(!fs.existsSync(root), 'requested continuation destination already exists')
  const descriptor = {schema_version: 1, master_commit: masterCommit, dev_commit: baseline.devCommit,
    candidate_sha256: hashSnapshot(candidate), records,
    inventory: [...baseline.files].map(([path, bytes]) => ({path, sha256: digest(bytes)}))}
  const files = new Map([['continuation.json', Buffer.from(JSON.stringify(descriptor))], ...[...baseline.files].map(([file, bytes]) => [`retained/${file}`, bytes])])
  const handoff = validateContinuation(files, {group})
  authenticateContinuation(workspace, handoff, candidate)
  for (const [file, bytes] of files) {const target = path.join(root, file); fs.mkdirSync(path.dirname(target), {recursive: true}); fs.writeFileSync(target, bytes)}
  return handoff
}
function finalizeContinuation({workspace, handoff, candidate}) {
  authenticateContinuation(workspace, handoff, candidate)
  // No generated/shared bytes may change in an unrelated requested checkpoint.
  for (const record of candidate.records) if (record.source_kind === 'shared-page') for (const file of record.output_paths) {
    check(regularBytes(workspace, file).equals(handoff.retained.get(file)), 'requested shared output changed')
  }
  const manifestDir = sharedGroupConfig(handoff.group ?? 'guides').manifestDir
  for (const [file, bytes] of handoff.retained) if (file.startsWith(`${manifestDir}/`)) {
    const target = path.join(workspace, file); fs.mkdirSync(path.dirname(target), {recursive: true}); fs.writeFileSync(target, bytes)
  }
  const authority = JSON.parse(handoff.retained.get(`${manifestDir}/_publication.json`))
  authority.effective_sha256 = hashSnapshot(candidate); authority.observed_sha256 = hashSnapshot(candidate)
  put(workspace, `${manifestDir}/_publication.json`, authority); put(workspace, effectiveFor(handoff.group ?? 'guides'), candidate)
  publishedEvidence(workspace, candidate)
  return {snapshot: candidate, publication: authority}
}

module.exports = {requestedBaseline, continuationRouting, validateContinuation, authenticateContinuation, writeContinuation, MANIFEST, EFFECTIVE, validatePublishedReceipt, effectiveSnapshot, finalizePublication, publishedEvidence, projectFallbackSidebar, baselineRefHref, fallbackChannel}
