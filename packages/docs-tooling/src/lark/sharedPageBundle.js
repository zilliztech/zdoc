'use strict'
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const yaml = require('js-yaml')
const {safeHandoffPath, validateSharedReceipt, validateActiveState} = require('./sharedPageRouting')
const renderIdentity = require('./sharedPageRenderIdentity')
const {loadTypeScript} = require('../../../../scripts/lib/load-typescript')
const {finalizeFetchFrontMatter} = loadTypeScript(path.resolve(__dirname, '../shared-docs/core/site/front-matter.ts'))
const {sharedGroupConfig, outputPathPattern} = require('./sharedGroups')
const ROOT = sharedGroupConfig('guides').bundleRoot
const rootFor = group => sharedGroupConfig(group).bundleRoot
// Production bundles carry per-page evidence that scales with Base rows; 26 shared
// pages reached 33.97 MB on 2026-10-30 (about 0.7 MB per page), so keep headroom.
const LIMIT = 256 * 1024 * 1024, FILE_LIMIT = 64 * 1024 * 1024
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex')
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const fail = message => {throw new Error(`Invalid shared source bundle: ${message}`)}
function freeze(value) { if (value && typeof value === 'object') {Object.values(value).forEach(freeze); Object.freeze(value)} return value }
function checkFileLimits(file, size, count, total) {
  const name = JSON.stringify(file)
  if (!safeHandoffPath(file)) fail(`unsafe path: ${name}`)
  if (size > FILE_LIMIT) fail(`file size limit exceeded: ${name} has ${size} bytes; limit ${FILE_LIMIT}`)
  if (count > 8192) fail(`file count limit exceeded at ${name}: ${count} files; limit 8192`)
  if (total > LIMIT) fail(`payload size limit exceeded at ${name}: ${total} bytes; limit ${LIMIT}`)
}
function validateBundle(files, expected = {}) {
  const group = expected.group ?? 'guides', groupConfig = sharedGroupConfig(group)
  if (!files.size) return null
  let count = 0, total = 0
  for (const [file, bytes] of files) checkFileLimits(file, bytes.length, ++count, total += bytes.length)
  if (files.has('continuation.json')) return require('./sharedPagePublication').validateContinuation(files, expected)
  const used = new Set()
  function read(file, hash) {
    if (!safeHandoffPath(file) || used.has(file) || !files.has(file)) fail(`missing, duplicate or unsafe file ${file}`)
    used.add(file); const bytes = files.get(file)
    if (hash && digest(bytes) !== hash) fail(`digest mismatch ${file}`)
    return bytes
  }
  const bundle = JSON.parse(read('bundle.json'))
  if (bundle.schema_version !== 1 || !/^[a-f0-9]{40}$/.test(bundle.master_commit) || !/^[a-f0-9]{40}$/.test(bundle.dev_commit)) fail('identity')
  if (expected.masterSha && expected.masterSha !== bundle.master_commit || expected.devBaselineSha && expected.devBaselineSha !== bundle.dev_commit) fail('commit binding')
  const prep = bundle.preparation
  if (!prep || prep.master_commit !== bundle.master_commit || prep.dev_commit !== bundle.dev_commit || !equal(prep.navigation, bundle.navigation)
    || !equal(prep.active, bundle.baseline_active) || !Array.isArray(prep.records) || !Array.isArray(prep.errors) || !Array.isArray(prep.dev_files)) fail('preparation evidence')
  validateActiveState(bundle.baseline_active); validateActiveState(bundle.effective_active)
  const aliases = require('./sharedPageAliases')
  aliases.authenticate({devCommit: bundle.dev_commit, evidence: prep.alias_evidence, group})
  const recovered = aliases.recover({active: bundle.baseline_active, previousSnapshot: prep.previous_snapshot, evidence: prep.alias_evidence, recordIds: Object.keys(prep.inputs), group})
  const records = new Set()
  for (const record of prep.records) {if (!record.record_id || records.has(record.record_id)) fail('duplicate Base record'); records.add(record.record_id)}
  const inventory = new Map()
  for (const item of prep.dev_files) {
    if (!safeHandoffPath(item.path) || inventory.has(item.path) || !/^[a-f0-9]{64}$/.test(item.sha256) || !Number.isSafeInteger(item.size) || item.size < 0) fail('baseline inventory')
    inventory.set(item.path, item)
  }
  const baseline = (file, original, hash) => {
    const entry = inventory.get(original), bytes = read(file, hash)
    if (!entry || entry.sha256 !== digest(bytes) || entry.size !== bytes.length) fail(`baseline byte binding ${original}`)
    return bytes
  }
  if (prep.previous_snapshot) {
    if (bundle.previous_snapshot_file !== 'baseline/snapshot.json') fail('snapshot file path')
    if (!equal(JSON.parse(baseline(bundle.previous_snapshot_file, groupConfig.snapshotPath)), prep.previous_snapshot)) fail('prior snapshot')
  } else if (bundle.previous_snapshot_file) fail('unexpected prior snapshot')
  if (bundle.baseline_active.pages.length) {
    if (bundle.baseline_active_file?.file !== 'baseline/active.json') fail('active file path')
    if (!equal(JSON.parse(baseline(bundle.baseline_active_file?.file, `${groupConfig.manifestDir}/active.json`, bundle.baseline_active_file?.sha256)), bundle.baseline_active)) fail('baseline active')
  } else if (bundle.baseline_active_file) fail('unexpected active file')
  const {publicationPath, baselineOutputPaths, selectedFetchManuals} = require('./sharedPageFetch')
  const previousPublication = files.has('baseline/publication.json')
    ? JSON.parse(baseline('baseline/publication.json', groupConfig.publicationPath)) : null
  // Reconstruct every inspected link and active ID, never alias-only state.
  const routing = require('./sharedPageFetch').restoreRouting(prep, group)
  const retiredEntries = Array.isArray(prep.retired) ? prep.retired : []
  const retiredByRecordId = new Map(retiredEntries.map(item => [item.record_id, item]))
  const expectedRecords = new Set([...Object.keys(prep.inputs), ...prep.errors.map(error => error.record_id), ...retiredByRecordId.keys()])
  const seen = new Set(), outputs = new Set(), activations = structuredClone(bundle.baseline_active)
  const hasExactManuals = (rows, manuals) => Array.isArray(rows) && rows.length === manuals.length
    && equal(rows.map(row => row.manual).sort(), manuals)
  if (!Array.isArray(bundle.outcomes) || bundle.outcomes.length > 2048) fail('outcomes')
  for (const outcome of bundle.outcomes) {
    if (!expectedRecords.has(outcome.record_id) || seen.has(outcome.record_id)) fail('duplicate or unselected outcome')
    seen.add(outcome.record_id)
    let descriptors
    if (outcome.status === 'success') {
      const input = prep.inputs[outcome.record_id]
      if (!input || !equal(input.identity, outcome.identity) || outcome.page !== input.identity.page || routing.routesByRecordId.get(outcome.record_id)?.page !== outcome.page) fail('route identity')
      // Bundles generated before the schema dedup carry per-input dev_files/navigation
      // copies and full input_context mirrors; accept both shapes and reconstruct the
      // run-global pieces so evidence checks keep one source of truth.
      const evidence = {master_commit: input.evidence.master_commit, dev_commit: input.evidence.dev_commit, files: input.evidence.files,
        dev_files: input.evidence.dev_files ?? prep.dev_files, navigation: input.evidence.navigation ?? prep.navigation}
      if ((input.evidence.dev_files && !equal(input.evidence.dev_files, prep.dev_files)) || (input.evidence.navigation && !equal(input.evidence.navigation, prep.navigation))
        || evidence.master_commit !== bundle.master_commit || evidence.dev_commit !== bundle.dev_commit) fail('input evidence')
      // `{upstream: undefined}` stringifies like `{}`, so the compact equality alone
      // would accept a context whose upstream pin was dropped or never computed.
      if (!outcome.input_context || typeof outcome.input_context.upstream !== 'object' || outcome.input_context.upstream === null) fail('input context')
      if (!equal(outcome.input_context, {...evidence, upstream: outcome.input_context.upstream})
        && !equal(outcome.input_context, {upstream: outcome.input_context.upstream})) fail('input context')
      if (outcome.receipt !== `pages/${outcome.page}/receipt-draft.json`) fail('receipt file path')
      const receipt = JSON.parse(read(outcome.receipt))
      validateSharedReceipt(receipt, {...outcome.identity, upstreamRepository: groupConfig.upstreamRepository, renderManuals: [...groupConfig.byManual].map(([manual, entry]) => ({manual, contentRoot: entry.contentRoot}))})
      if (receipt.inputs.zdoc.commit !== bundle.master_commit || receipt.inputs.dev.commit !== bundle.dev_commit
        || receipt.inputs.fetch.image_base_url !== outcome.image_base_url || receipt.inputs.fetch.navigation !== digest(JSON.stringify(bundle.navigation))) fail('receipt binding')
      // Bundle receipts store the navigation digest as a string, so the render
      // recipe recomputes receipt-local; pre-renderIdentity receipts keep their
      // legacy whole-input digest until the transition round rewrites them.
      const expectedDigest = Object.hasOwn(receipt.inputs.fetch, 'active')
        ? renderIdentity.renderIdentity(renderIdentity.receiptProjection(receipt.inputs, outcome.page, group)).inputs_sha256
        : renderIdentity.legacyReceiptInputsDigest(receipt)
      if (outcome.identity.inputs_sha256 !== expectedDigest) fail('input digest')
      descriptors = outcome.outputs
      const manuals = selectedFetchManuals(prep.records.find(record => record.record_id === outcome.record_id), group)
      if (!hasExactManuals(descriptors, manuals) || !hasExactManuals(outcome.targets, manuals) || !hasExactManuals(receipt.outputs, manuals)) fail('incomplete selected output')
      for (const output of descriptors) {
        if (!safeHandoffPath(output.file)) fail('unsafe output file')
        const target = outcome.targets.find(target => target.manual === output.manual)
        const root = groupConfig.byManual.get(output.manual).treeRoot
        if (!target || output.file !== `pages/${outcome.page}/${output.manual}${target.extension}` || output.path !== `${root}/${target.path}${target.extension}` || !['.md', '.mdx'].includes(target.extension)
          || !receipt.outputs.some(row => row.manual === output.manual && row.path === output.path && row.sha256 === output.sha256)) fail('publish path')
      }
      if (!Array.isArray(outcome.images) || !equal(receipt.inputs.images, outcome.images.map(image => ({source: image.original, sha256: image.sha256, object: image.address})))) fail('image manifest')
      for (const image of outcome.images) if (!new RegExp(`^shared/${image.sha256}\\.[a-z0-9]+$`).test(image.address) || !/^[a-f0-9]{64}$/.test(image.sha256)) fail('image address')
      const entry = outcome.activation.entry, old = activations.pages.find(row => row.record === outcome.record_id)
      if (old) {
        if (outcome.activation.firstActivation) fail('existing activation marked new')
        aliases.verifyEnrichment(old, entry, recovered.aliases[outcome.record_id] || [])
        activations.pages[activations.pages.indexOf(old)] = entry
      } else {
        if (!outcome.activation.firstActivation || entry.record !== outcome.record_id || entry.page !== outcome.page) fail('activation identity')
        const previous = prep.previous_snapshot?.records?.find(row => row.record_id === outcome.record_id)
        if (entry.feishu_token !== (previous?.doc_token || previous?.node_token || null)
          || !equal(entry.feishu_aliases, recovered.aliases[outcome.record_id] || [])) fail('activation aliases')
        activations.pages.push(entry)
      }
    } else if (outcome.status === 'reused') {
      const input = prep.inputs[outcome.record_id]
      if (!input || !equal(input.identity, outcome.identity) || outcome.page !== input.identity.page || routing.routesByRecordId.get(outcome.record_id)?.page !== outcome.page) fail('route identity')
      if (!outcome.input_context || typeof outcome.input_context.upstream !== 'object' || outcome.input_context.upstream === null) fail('input context')
      if (!equal(outcome.input_context, {upstream: outcome.input_context.upstream})) fail('input context')
      const active = bundle.baseline_active.pages.find(entry => entry.record === outcome.record_id) || null
      if (!active || active.page !== outcome.page) fail('reused activation')
      // Receipt and content bytes come from the pinned baseline inventory, the
      // same channel fallback uses; the receipt authenticates by its own recipe
      // digest, never by this run's commits or navigation (identity excludes both).
      if (!outcome.receipt || outcome.receipt.file !== `reused/${outcome.record_id}/receipt.json`
        || outcome.receipt.path !== `${groupConfig.manifestDir}/${active.page}.json`) fail('reused receipt path')
      const receipt = JSON.parse(baseline(outcome.receipt.file, outcome.receipt.path, outcome.receipt.sha256))
      validateSharedReceipt(receipt, {...outcome.identity, upstreamRepository: groupConfig.upstreamRepository, renderManuals: [...groupConfig.byManual].map(([manual, entry]) => ({manual, contentRoot: entry.contentRoot}))})
      const expectedDigest = Object.hasOwn(receipt.inputs.fetch, 'active')
        ? renderIdentity.renderIdentity(renderIdentity.receiptProjection(receipt.inputs, outcome.page, group)).inputs_sha256
        : renderIdentity.legacyReceiptInputsDigest(receipt)
      if (outcome.identity.inputs_sha256 !== expectedDigest) fail('reused input digest')
      descriptors = outcome.outputs
      const manuals = selectedFetchManuals(prep.records.find(record => record.record_id === outcome.record_id), group)
      if (!hasExactManuals(descriptors, manuals) || !hasExactManuals(outcome.targets, manuals) || !hasExactManuals(receipt.outputs, manuals)) fail('incomplete reused output')
      if ((receipt.inputs.fetch.render_targets || outcome.regeneration) && !outcome.regeneration) fail(`missing reused regeneration evidence: ${outcome.record_id}`)
      for (const output of descriptors) {
        if (!safeHandoffPath(output.file) || output.file !== `reused/${outcome.record_id}/${output.path}`) fail('reused file path')
        const target = outcome.targets.find(target => target.manual === output.manual)
        const root = groupConfig.byManual.get(output.manual).treeRoot
        if (!target || output.path !== `${root}/${target.path}${target.extension}` || !['.md', '.mdx'].includes(target.extension)
          || !receipt.outputs.some(row => row.manual === output.manual && row.path === output.path && row.sha256 === output.sha256)) fail('reused publish path')
      }
    } else if (outcome.status === 'fallback') {
      const prior = prep.previous_snapshot?.records?.find(row => row.record_id === outcome.record_id)
      if (prior && prior.source_kind !== 'shared-page' && !prior.output_paths?.length && inventory.has(publicationPath) && !previousPublication) fail('missing baseline publication')
      const expectedPaths = baselineOutputPaths(prep.previous_snapshot, outcome.record_id, [...inventory.values()], previousPublication)
      descriptors = outcome.baseline.outputs
      if (!Array.isArray(descriptors) || !equal([...descriptors.map(o => o.path)].sort(), expectedPaths)) fail(`incomplete baseline outputs for ${outcome.record_id}: expected ${JSON.stringify(expectedPaths)}, received ${JSON.stringify(Array.isArray(descriptors) ? descriptors.map(o => o.path) : descriptors)}`)
      const active = bundle.baseline_active.pages.find(entry => entry.record === outcome.record_id) || null
      if (!equal(active, outcome.baseline.active)) fail('fallback activation')
      const receipt = outcome.baseline.receipt
      if (Boolean(receipt) !== Boolean(active)) fail('fallback receipt')
      if (receipt) {
        if (receipt.file !== `fallback/${outcome.record_id}/receipt.json` || receipt.path !== `${groupConfig.manifestDir}/${active.page}.json`) fail('baseline receipt path')
        validateSharedReceipt(JSON.parse(baseline(receipt.file, receipt.path, receipt.sha256)), {group, page: active.page, upstreamRepository: groupConfig.upstreamRepository, renderManuals: [...groupConfig.byManual].map(([manual, entry]) => ({manual, contentRoot: entry.contentRoot}))})
      }
    } else if (outcome.status === 'retired') {
      const retiredEntry = retiredByRecordId.get(outcome.record_id)
      if (!retiredEntry || retiredEntry.page !== outcome.page) fail('retired identity mismatch')
      if (prep.records.some(row => row.record_id === outcome.record_id)) fail('retired record still present in Base')
      const activeIndex = activations.pages.findIndex(row => row.record === outcome.record_id && row.page === outcome.page)
      if (activeIndex < 0) fail('retired record not active in baseline')
      const prior = prep.previous_snapshot?.records?.find(row => row.record_id === outcome.record_id)
      if (!prior || prior.release_channel !== 'retire-in-next') fail('retired record missing or not previously RETIRE-IN-NEXT')
      const expectedReceipt = `${groupConfig.manifestDir}/${outcome.page}.json`
      if (typeof outcome.removed_receipt !== 'string' || !safeHandoffPath(outcome.removed_receipt) || outcome.removed_receipt !== expectedReceipt) {
        fail('invalid retired receipt path')
      }
      const expectedRemovedOutputs = Array.isArray(prior.output_paths) ? [...prior.output_paths].sort() : []
      if (!expectedRemovedOutputs.length || !Array.isArray(outcome.removed_outputs) || !outcome.removed_outputs.length
        || outcome.removed_outputs.some(filePath => typeof filePath !== 'string' || !safeHandoffPath(filePath) || !outputPathPattern(group).test(filePath))
        || new Set(outcome.removed_outputs).size !== outcome.removed_outputs.length
        || !equal([...outcome.removed_outputs].sort(), expectedRemovedOutputs)) {
        fail('invalid retired outputs')
      }
      activations.pages.splice(activeIndex, 1)
      descriptors = []
    } else fail('unknown outcome')
    for (const output of descriptors) {
      if (!safeHandoffPath(output.path) || !outputPathPattern(group).test(output.path) || outputs.has(output.path) || !/^[a-f0-9]{64}$/.test(output.sha256)) fail('duplicate or unsafe output')
      outputs.add(output.path)
      if (outcome.status === 'fallback') {
        if (output.file !== `fallback/${outcome.record_id}/${output.path}`) fail('fallback file path')
        baseline(output.file, output.path, output.sha256)
      }
      else if (outcome.status === 'reused') baseline(output.file, output.path, output.sha256)
      else read(output.file, output.sha256)
    }
    if (outcome.status === 'success' || outcome.status === 'reused') {
      const receipt = JSON.parse(files.get(outcome.status === 'success' ? outcome.receipt : outcome.receipt.file))
      if (receipt.inputs.fetch.render_targets || outcome.regeneration) {
        if (!equal(receipt.inputs.fetch.render_targets?.targets, outcome.targets)) fail('frozen render targets mismatch')
        require('../../../../scripts/docs-workflow/guides-shared-regeneration').validateRegenerationEvidence(outcome.regeneration, receipt, descriptors.map(output => ({...output, bytes: files.get(output.file)})))
      }
    }
  }
  if (seen.size !== expectedRecords.size || used.size !== files.size || !equal(activations, bundle.effective_active)) fail('incomplete or extra bundle evidence')
  // Validation has no mutation of the authenticated source candidate or identity.
  return {group, bundle: freeze(bundle), files, routing: require('./sharedPageFetch').restoreRouting({...prep, active: bundle.effective_active, effective_routing: true}, group)}
}
function fromPayload(payload, expected = {}) {
  const group = expected.group ?? 'guides', bundleRoot = rootFor(group)
  const files = new Map([...payload].filter(([file]) => file.startsWith(`${bundleRoot}/`)).map(([file, bytes]) => [file.slice(bundleRoot.length + 1), bytes]))
  const candidateBytes = payload.get(`packages/docs-tooling/src/lark/meta/reports/${group}-source-snapshot-candidate.json`)
  if (!files.size && candidateBytes && JSON.parse(candidateBytes).records?.some(record => record.source_kind === 'shared-page')) fail('shared snapshot requires bundle')
  const handoff = validateBundle(files, {...expected, group})
  if (handoff && candidateBytes) {
    if (handoff.continuation) {if (require('./sourceCompleteness').hashSnapshot(JSON.parse(candidateBytes)) !== handoff.continuation.candidate_sha256) fail('requested continuation candidate mismatch')}
    else require('./sharedPageFetch').pendingSourceSnapshot(JSON.parse(candidateBytes), handoff.routing)
  }
  return handoff
}
// Stat the complete directory before reading payloads. The producer uses the same
// bounds so an unusable handoff fails generation rather than the next audit step.
function checkBundleLimits(root) {
  if (fs.realpathSync(root) !== path.resolve(root)) fail('symlink root ancestor')
  const files = []; let total = 0
  const visit = (directory, relative = '') => {
    if (fs.lstatSync(directory).isSymbolicLink()) fail('symlink directory')
    for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = relative ? `${relative}/${entry.name}` : entry.name, full = path.join(directory, entry.name)
      if (entry.isSymbolicLink()) fail('symlink file')
      if (entry.isDirectory()) visit(full, file)
      else {
        if (!entry.isFile()) fail(`non-regular file: ${JSON.stringify(file)}`)
        const size = fs.statSync(full).size
        checkFileLimits(file, size, files.length + 1, total += size)
        files.push({file, full})
      }
    }
  }
  visit(root); return files
}
function loadBundle(root, expected) {
  const files = new Map(checkBundleLimits(root).map(({file, full}) => [file, fs.readFileSync(full)]))
  return validateBundle(files, expected)
}
function emitPrebuilt(writer, request) {
  const handoff = writer.sharedBundle
  if (!handoff) return false
  const groupConfig = sharedGroupConfig(handoff.group ?? 'guides')
  const source = writer.__fetch_base_source_meta(request.page_title, request.page_slug, request.page_token)
  const outcome = handoff.bundle.outcomes.find(outcome => outcome.record_id === source?.base_record_id)
  if (!outcome) return false
  if (outcome.status === 'inherited') fail('requested render touched an inherited shared owner')
  if (outcome.status === 'fallback' || outcome.status === 'retired') return true // Table completion restores exact prior paths, or skips retired pages.
  const manual = groupConfig.manuals.find(manual => String(writer.targets).includes(groupConfig.byManual.get(manual).generatorTarget))
  const output = outcome.outputs.find(output => output.manual === manual), target = outcome.targets.find(target => target.manual === manual)
  const configPath = `${groupConfig.overlayRoot}/pages/${outcome.page}/page.yaml`
  const configBytes = require('./sharedPageFetch').regularBytes(writer.sharedWorkspace, configPath)
  const configInput = handoff.bundle.preparation.inputs?.[outcome.record_id]?.evidence.files.find(file => file.path === configPath)
  if (!configInput || configInput.sha256 !== digest(configBytes) || configInput.size !== configBytes.length) fail('pinned publish configuration drift')
  const publish = yaml.load(configBytes.toString('utf8')).publish
  if (!Array.isArray(publish) || publish.filter(entry => entry.manual === manual && entry.path === target.path).length !== 1) fail('configured publish path mismatch')
  const contentRoot = groupConfig.byManual.get(manual).contentRoot
  const {resolveManualPublication} = loadTypeScript(path.resolve(__dirname, '../manuals/registry.ts'))
  const calculation = Object.create(writer)
  calculation.sidebarOutputDir = resolveManualPublication(manual, 'en').publication.outputDir
  const relative = calculation.__doc_id_for_token(request.page_token, contentRoot)
  if (`${contentRoot}/${relative}${target.extension}` !== output.path || request.page_slug !== outcome.page) fail('writer path changed after source decision')
  const destination = path.resolve(request.path, `${request.page_slug}${target.extension}`)
  const expectedDestination = path.resolve(writer.sharedWorkspace, `tmp/docs-tooling/en/${manual}/${output.path}`)
  if (destination !== expectedDestination) fail('writer destination mismatch')
  const original = handoff.files.get(output.file).toString('utf8')
  const frontLines = original.split('\n'), frontEnd = frontLines.indexOf('---', 1)
  if (frontLines[0] !== '---' || frontEnd < 0) fail('shared output requires complete front matter')
  const front = yaml.load(frontLines.slice(1, frontEnd).join('\n'))
  const finalized = finalizeFetchFrontMatter(original, {pageId: outcome.page, customEditUrl: front.custom_edit_url,
    navigation: {sidebar_label: request.sidebar_label || request.page_title, sidebar_position: request.sidebar_position}, releaseChannel: request.page_channel})
  // Source and table use exactly the same navigation finalizer and frozen inputs.
  if (digest(Buffer.from(finalized)) !== output.sha256) fail('writer navigation changed after source decision')
  fs.mkdirSync(path.dirname(destination), {recursive: true}); fs.writeFileSync(destination, finalized)
  return true
}
function restoreTableFallbacks(handoff, workspace, ownedPath) {
  if (!handoff) return []
  const emitted = []
  for (const outcome of handoff.bundle.outcomes) if (outcome.status === 'fallback') for (const output of outcome.baseline.outputs) {
    const manual = output.path.startsWith('content/en/guides/') ? 'guides' : 'guides-byoc'
    const relative = `tmp/docs-tooling/en/${manual}/${output.path}`
    if (!relative.startsWith(`${ownedPath}/`)) continue
    const destination = path.join(workspace, relative)
    fs.mkdirSync(path.dirname(destination), {recursive: true}); fs.writeFileSync(destination, handoff.files.get(output.file)); emitted.push(relative)
  }
  return emitted
}
module.exports = {ROOT, rootFor, LIMIT, FILE_LIMIT, validateBundle, fromPayload, checkBundleLimits, loadBundle, emitPrebuilt, restoreTableFallbacks}
