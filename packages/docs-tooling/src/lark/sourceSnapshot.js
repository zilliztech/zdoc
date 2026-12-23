const crypto = require('node:crypto')
const {routeForRecord, validateSharedSnapshotRecord, sourceFieldsForRecord} = require('./sharedPageRouting')
const {validateLocalizedSnapshotRecord, recordPageUrl, resolveLocalizedOutputPath} = require('./localizedPageRouting')
const fs = require('node:fs')
const path = require('node:path')
const {loadTypeScript} = require('../../../../scripts/lib/load-typescript')
const cloudSourceState = loadTypeScript(path.resolve(__dirname, '../cloud-docs/core/handoff/source-state.ts'))
const cloudReceipt = loadTypeScript(path.resolve(__dirname, '../cloud-docs/core/handoff/receipt.ts'))
const validateCloudSnapshotRecord = cloudSourceState.validateCloudSnapshotRecord
const devOutputPathForCloudTarget = cloudReceipt.devOutputPathForTarget
const {
  extractContentLinks,
  canonicalRecordsFrom,
  sourceOwnedRecordsFrom,
  sourceTokenAliases,
  plainValue,
  docField,
  docLink,
  docTitle,
  contentLinkTarget,
} = require('./canonicalLinkAuditor')
const {
  guidesPlacementType,
  guidesRecordPublishTargets,
  guidesRecordChannel,
  guidesRecordRefTarget,
  guidesRecordChapter,
} = require('./guidesBaseRecordSemantics')

function hashText(text) {
  return crypto.createHash('sha256').update(text).digest('hex')
}

function readJsonIfExists(file) {
  if (!file || !fs.existsSync(file)) return null
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function readSnapshot(file) {
  return readJsonIfExists(file)
}

function writeSnapshot(file, snapshot) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(snapshot, null, 2))
}

function isSafeRelativePath(value) {
  return typeof value === 'string'
    && value !== ''
    && !path.isAbsolute(value)
    && !value.split('/').some(part => part === '' || part === '.' || part === '..')
}

function validateCandidateSnapshot(candidate, expected = {}) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) throw new Error('Candidate snapshot must be an object')
  if (typeof candidate.manual !== 'string' || !candidate.manual) throw new Error('Candidate snapshot manual is required')
  if (expected.manual && candidate.manual !== expected.manual) throw new Error('Candidate snapshot manual mismatch')
  const expectedSchemaVersion = candidate.manual === 'guides' ? 3 : 2
  if (candidate.schema_version !== expectedSchemaVersion) throw new Error(`Candidate snapshot schema version must be ${expectedSchemaVersion}`)
  if (typeof candidate.build_env !== 'string' || !candidate.build_env) throw new Error('Candidate snapshot build environment is required')
  if (expected.buildEnv && candidate.build_env !== expected.buildEnv) throw new Error('Candidate snapshot build environment mismatch')
  if (typeof candidate.source_dir !== 'string' || !candidate.source_dir) throw new Error('Candidate snapshot source directory is required')
  if (expected.sourceDir && path.resolve(candidate.source_dir) !== path.resolve(expected.sourceDir)) throw new Error('Candidate snapshot source directory mismatch')
  if (typeof candidate.base_app_token !== 'string' || !candidate.base_app_token) throw new Error('Candidate snapshot Base application token is required')
  if (expected.baseAppToken && candidate.base_app_token !== expected.baseAppToken) throw new Error('Candidate snapshot Base application token mismatch')
  if (!Number.isFinite(Date.parse(candidate.generated_at))) throw new Error('Candidate snapshot generated timestamp is invalid')
  if (!Array.isArray(candidate.records) || (candidate.records.length === 0 && !expected.allowEmptySharedEffective)) throw new Error('Candidate snapshot records must be a non-empty array')
  const recordIds = new Set(), docTokens = new Set()
  for (const record of candidate.records) {
    if (!record || typeof record !== 'object' || typeof record.record_id !== 'string' || !record.record_id) throw new Error('Candidate snapshot record ID is required')
    if (record.source_kind === undefined && (record.shared_page !== undefined || record.localized_page !== undefined || record.cloud_page !== undefined)) throw new Error('Shared identity requires its snapshot discriminant')
    if (record.source_kind !== undefined && record.source_kind !== 'shared-page' && record.source_kind !== 'localized-page' && record.source_kind !== 'cloud-page') throw new Error('Unknown snapshot source kind')
    if (record.source_kind === 'shared-page') {
      const sharedCapable = candidate.manual === 'guides' ? candidate.schema_version === 3
        : require('./sharedGroups').sharedGroupConfig(candidate.manual).group === candidate.manual && candidate.schema_version === 2
      if (!sharedCapable) throw new Error(`Shared records require a shared-docs snapshot for ${candidate.manual} (Guides schema 3, others schema 2)`)
      validateSharedSnapshotRecord(record)
      if (record.shared_page.group !== candidate.manual) throw new Error('Shared snapshot group does not match manual')
    }
    if (record.source_kind === 'localized-page') {
      if (candidate.manual !== 'guides' || candidate.schema_version !== 3) {
        throw new Error(`Localized records require a Guides schema 3 snapshot for ${candidate.manual}`)
      }
      validateLocalizedSnapshotRecord(record)
    }
    if (record.source_kind === 'cloud-page') {
      if (candidate.manual !== 'guides' || candidate.schema_version !== 3) {
        throw new Error(`Cloud records require a Guides schema 3 snapshot for ${candidate.manual}`)
      }
      validateCloudSnapshotRecord(record)
    }
    const isGitSourced = record.source_kind === 'shared-page' || record.source_kind === 'localized-page' || record.source_kind === 'cloud-page'
    if (!isGitSourced && (typeof record.doc_token !== 'string' || !record.doc_token)) throw new Error('Candidate snapshot document token is required')
    if (recordIds.has(record.record_id) || (record.doc_token && docTokens.has(record.doc_token))) throw new Error('Candidate snapshot contains duplicate records')
    recordIds.add(record.record_id); if (record.doc_token) docTokens.add(record.doc_token)
    if (!isGitSourced && (typeof record.source_file !== 'string' || !record.source_file)) throw new Error(`Candidate snapshot source file is required for ${record.doc_token}`)
    if (!isGitSourced && !/^[0-9a-f]{64}$/.test(record.source_hash || '')) throw new Error(`Candidate snapshot source hash is invalid for ${record.doc_token}`)
    if (!Array.isArray(record.outgoing_tokens)) throw new Error(`Candidate snapshot outgoing tokens are invalid for ${record.doc_token}`)
    if (record.output_paths !== undefined && !Array.isArray(record.output_paths)) throw new Error(`Candidate snapshot output paths are invalid for ${record.doc_token}`)
    for (const outputPath of record.output_paths || []) {
      if (!isSafeRelativePath(outputPath)) throw new Error(`Candidate snapshot output path is invalid for ${record.doc_token}: ${outputPath}`)
    }
    if (record.publish_targets !== undefined && !Array.isArray(record.publish_targets)) throw new Error(`Candidate snapshot publish targets are invalid for ${record.doc_token}`)
    for (const publishTarget of record.publish_targets || []) {
      if (typeof publishTarget !== 'string' || !publishTarget.trim()) throw new Error(`Candidate snapshot publish target is invalid for ${record.doc_token}`)
    }
    if (record.publish_status !== undefined && record.publish_status !== null && typeof record.publish_status !== 'string') {
      throw new Error(`Candidate snapshot publish status is invalid for ${record.doc_token}`)
    }
    if (record.release_channel !== undefined && !['current', 'next', 'retire-in-next'].includes(record.release_channel)) {
      throw new Error(`Candidate snapshot release channel is invalid for ${record.doc_token}: ${record.release_channel}`)
    }
  }
  if (candidate.manual === 'guides') {
    if (!Array.isArray(candidate.navigation_records)) throw new Error('Candidate snapshot navigation records are required for Guides')
    if (!candidate.table_digests || typeof candidate.table_digests !== 'object' || Array.isArray(candidate.table_digests)) throw new Error('Candidate snapshot table digests are required for Guides')
    const navigationRecordIds = new Set()
    for (const record of candidate.navigation_records) {
      if (!record || typeof record.record_id !== 'string' || !record.record_id) throw new Error('Candidate snapshot navigation record ID is required')
      if (navigationRecordIds.has(record.record_id)) throw new Error('Candidate snapshot contains duplicate navigation records')
      navigationRecordIds.add(record.record_id)
      if (typeof record.table_id !== 'string' || !record.table_id) throw new Error(`Candidate snapshot navigation table ID is required for ${record.record_id}`)
      if (!['canonical', 'section', 'link', 'ref'].includes(record.placement_type)) throw new Error(`Candidate snapshot navigation placement is invalid for ${record.record_id}`)
    }
    for (const [tableId, digest] of Object.entries(candidate.table_digests)) {
      if (!tableId || !/^[0-9a-f]{64}$/.test(digest || '')) throw new Error(`Candidate snapshot table digest is invalid for ${tableId || 'unknown table'}`)
    }
  }
  return candidate
}

function promoteCandidateSnapshot(candidate, options) {
  validateCandidateSnapshot(candidate, options)
  if (!Array.isArray(options.targetsBuilt) || options.targetsBuilt.length === 0 || options.targetsBuilt.some(value => typeof value !== 'string' || !value)) throw new Error('targetsBuilt must be a non-empty string array')
  for (const name of ['sourceBranch', 'publishUrl', 'linkCheckRemote']) if (typeof options[name] !== 'string' || !options[name]) throw new Error(`${name} is required`)
  return {
    ...JSON.parse(JSON.stringify(candidate)),
    targets_built: [...options.targetsBuilt],
    source_branch: options.sourceBranch,
    publish_url: options.publishUrl,
    link_check_remote: options.linkCheckRemote,
  }
}

function sourceFilesByToken(docSourceDir) {
  const byToken = new Map()
  if (!fs.existsSync(docSourceDir)) return byToken
  for (const file of fs.readdirSync(docSourceDir).filter(item => item.endsWith('.json'))) {
    const filePath = path.join(docSourceDir, file)
    const raw = fs.readFileSync(filePath, 'utf8')
    const source = JSON.parse(raw)
    source.__source_file = file
    source.__source_hash = hashText(raw)
    for (const token of sourceTokenAliases(source)) {
      byToken.set(token, source)
    }
  }
  return byToken
}

function outputPathsByTokenFromDirs({ outputDirs, cwd = process.cwd() }) {
  const root = path.resolve(cwd)
  const byToken = new Map()
  for (const outputDir of outputDirs || []) {
    if (!isSafeRelativePath(outputDir)) throw new Error(`Invalid output directory: ${outputDir}`)
    const absoluteOutputDir = path.resolve(root, ...outputDir.split('/'))
    if (!absoluteOutputDir.startsWith(`${root}${path.sep}`) || !fs.existsSync(absoluteOutputDir)) continue
    const stack = [absoluteOutputDir]
    while (stack.length > 0) {
      const directory = stack.pop()
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const entryPath = path.join(directory, entry.name)
        if (entry.isDirectory()) {
          stack.push(entryPath)
          continue
        }
        if (!entry.isFile() || !/\.mdx?$/.test(entry.name)) continue
        const content = fs.readFileSync(entryPath, 'utf8')
        const match = content.match(/^token:\s*['"]?([^'"\r\n]+)['"]?\s*$/m)
        const token = match?.[1]?.trim()
        if (!token) continue
        const relativePath = path.relative(root, entryPath).split(path.sep).join('/')
        if (!byToken.has(token)) byToken.set(token, [])
        byToken.get(token).push(relativePath)
      }
    }
  }
  for (const [token, outputPaths] of byToken) {
    byToken.set(token, [...new Set(outputPaths)].sort())
  }
  return byToken
}

function recordToken(record, routingContext = null) {
  const route = routeForRecord(record, routingContext)
  return route.kind === 'feishu' ? route.token : null
}

function parentRecordIds(record) {
  const values = Array.isArray(record.fields?.Parent) ? record.fields.Parent : record.fields?.Parent == null ? [] : [record.fields.Parent]
  return values.flatMap(value => {
    if (typeof value === 'string') return [value]
    if (Array.isArray(value?.record_ids)) return value.record_ids
    return [value?.record_id || value?.id].filter(Boolean)
  }).sort()
}

function navigationOrder(record) {
  const explicit = plainValue(record.fields?.['Sidebar Order'] ?? record.fields?.['Nav Order'] ?? record.fields?.Order)
  return explicit != null && explicit !== '' && Number.isFinite(Number(explicit)) ? Number(explicit) : Number(record.base_record_index || 0)
}

function refTargetToken(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const target = value.trim()
  const contentTarget = contentLinkTarget(target)
  if (contentTarget?.token) return contentTarget.token
  try {
    return new URL(target).pathname.split('/').filter(Boolean).pop() || null
  } catch (_) {
    return target.startsWith('http://') || target.startsWith('https://') ? null : target
  }
}

function refTargetAnchor(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const target = value.trim()
  try {
    const url = new URL(target)
    return url.hash ? decodeURIComponent(url.hash.slice(1)) : null
  } catch (_) {
    const index = target.indexOf('#')
    return index >= 0 && target.slice(index + 1) ? target.slice(index + 1) : null
  }
}

function createGuidesNavigationState(records, {routingContext = null} = {}) {
  const navigationRecords = (records || []).map(record => {
    const fields = record.fields || {}
    const placementType = guidesPlacementType(record, { guidesMode: true })
    const doc = docField(fields)
    const link = docLink(doc)
    const sectionOwnsDocs = placementType !== 'section' || !!contentLinkTarget(link)
    const refTarget = guidesRecordRefTarget(record)
    const refLink = typeof refTarget === 'string' ? refTarget : null
    const chapter = guidesRecordChapter(record)
    const sourceFields = placementType === 'canonical' ? sourceFieldsForRecord(record, routingContext) : {}
    return {
      record_id: record.record_id,
      table_id: record.base_table_id,
      table_name: record.base_table_name || null,
      placement_type: placementType,
      parent_record_ids: parentRecordIds(record),
      order: navigationOrder(record),
      title: docTitle(doc) || plainValue(fields.Labels) || record.record_id,
      labels: plainValue(fields.Labels) || '',
      slug: plainValue(fields.Slug) || '',
      targets: guidesRecordPublishTargets({ ...record, ...sourceFields }).sort(),
      progress: plainValue(fields.Progress ?? fields.Status) || '',
      doc_token: sectionOwnsDocs ? recordToken(record, routingContext) : null,
      doc_link: sectionOwnsDocs ? (link || '') : '',
      ref_target: refTarget || null,
      ref_target_token: refTargetToken(refLink),
      ref_target_anchor: refTargetAnchor(refLink),
      ...(chapter ? { chapter } : {}),
      ...sourceFields,
    }
  }).filter(record => record.record_id && record.table_id && record.placement_type)
    .sort((a, b) => a.table_id.localeCompare(b.table_id) || a.order - b.order || a.record_id.localeCompare(b.record_id))

  const recordsByTable = new Map()
  for (const record of navigationRecords) {
    if (!recordsByTable.has(record.table_id)) recordsByTable.set(record.table_id, [])
    recordsByTable.get(record.table_id).push(record)
  }
  const tableDigests = Object.fromEntries([...recordsByTable.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([tableId, tableRecords]) => [tableId, hashText(JSON.stringify(tableRecords))]))
  return { navigationRecords, tableDigests }
}

function createSourceSnapshot({
  manualName,
  targetsBuilt = [],
  buildEnv = null,
  sourceBranch = null,
  publishUrl = null,
  linkCheckRemote = 'https://docs.zilliz.com',
  docSourceDir,
  baseAppToken = null,
  records,
  nodeMetadataByToken = new Map(),
  outputPathsByToken = new Map(),
  outputPathsByRecordId = new Map(),
  outputPathsByPageUrl = new Map(),
  routingContext = null,
}) {
  const sourceByToken = sourceFilesByToken(docSourceDir)
  const baseRecordById = new Map((records || []).map(record => [record.record_id, record]))
  const canonicalRecords = manualName === 'guides'
    ? sourceOwnedRecordsFrom(records, {guidesPublishableOnly: true, routingContext})
    : canonicalRecordsFrom(records)
  const guidesNavigation = manualName === 'guides' ? createGuidesNavigationState(records, {routingContext}) : null
  const snapshot = {
    schema_version: manualName === 'guides' ? 3 : 2,
    manual: manualName,
    targets_built: targetsBuilt,
    build_env: buildEnv,
    source_branch: sourceBranch,
    publish_url: publishUrl,
    link_check_remote: linkCheckRemote,
    generated_at: new Date().toISOString(),
    source_dir: docSourceDir,
    base_app_token: baseAppToken,
    records: canonicalRecords.map(record => {
      const shared = record.source_kind === 'shared-page'
      const localized = record.source_kind === 'localized-page'
      const cloud = record.source_kind === 'cloud-page'
      const source = record.doc_token ? sourceByToken.get(record.doc_token) : null
      const baseRecord = baseRecordById.get(record.record_id)
      const targetField = baseRecord?.fields?.Targets ?? baseRecord?.fields?.['Publish Targets'] ?? []
      const publishTargets = (Array.isArray(targetField) ? targetField : [targetField])
        .map(value => plainValue(value)?.trim())
        .filter(Boolean)
      const outgoingTokens = source ? extractContentLinks(source).map(link => link.token) : []
      const nodeMetadata = nodeMetadataByToken.get(record.doc_token) || null
      if (record.routing_error) throw Object.assign(new Error(`${record.routing_error.code}: ${record.record_id}`), record.routing_error)
      if (shared) {
        const navigation = guidesNavigation.navigationRecords.find(entry => entry.record_id === record.record_id)
        const result = {
          ...record, source_file: null, source_hash: null, node_metadata: null,
          labels: navigation.labels, parent_record_ids: navigation.parent_record_ids, order: navigation.order,
          publish_targets: [...new Set(publishTargets)].sort(),
          publish_status: plainValue(baseRecord?.fields?.Status ?? baseRecord?.fields?.Progress) || null,
          release_channel: guidesRecordChannel(baseRecord), outgoing_tokens: [],
          output_paths: [...new Set(outputPathsByRecordId.get(record.record_id) || [])].sort(),
        }
        validateSharedSnapshotRecord(result)
        return result
      }
      if (cloud) {
        const navigation = guidesNavigation.navigationRecords.find(entry => entry.record_id === record.record_id)
        const pageUrl = record.cloud_page?.page_url || record.page_url || navigation?.page_url || routingContext?.pageUrlByRecordId?.get(record.record_id) || ''
        const cloudPublishTargets = Array.isArray(record.cloud_page?.publish) && record.cloud_page.publish.length > 0
          ? record.cloud_page.publish.map(item => (item.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas'))
          : publishTargets
        const derivedOutputs = Array.isArray(record.cloud_page?.publish)
          ? record.cloud_page.publish.map(item => devOutputPathForCloudTarget(item.manual, item.path))
          : []
        const result = {
          ...record, source_file: null, source_hash: null, node_metadata: null,
          page_url: pageUrl,
          labels: navigation?.labels ?? '', parent_record_ids: navigation?.parent_record_ids ?? [], order: navigation?.order ?? 0,
          publish_targets: [...new Set(cloudPublishTargets)].sort(),
          publish_status: plainValue(baseRecord?.fields?.Status ?? baseRecord?.fields?.Progress) || null,
          release_channel: guidesRecordChannel(baseRecord), outgoing_tokens: [],
          output_paths: [...new Set([
            ...derivedOutputs,
            ...(outputPathsByPageUrl.get(pageUrl) || []),
            ...(outputPathsByRecordId.get(record.record_id) || []),
          ])].sort(),
        }
        validateCloudSnapshotRecord(result)
        return result
      }
      if (localized) {
        const navigation = guidesNavigation.navigationRecords.find(entry => entry.record_id === record.record_id)
        const pageUrl = record.localized_page?.page_url || recordPageUrl(baseRecord || record)
        const localizedPublishTargets = Array.isArray(record.localized_page?.publish) && record.localized_page.publish.length > 0
          ? record.localized_page.publish.map(item => (item.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas'))
          : publishTargets
        const derivedOutputs = Array.isArray(record.localized_page?.publish)
          ? record.localized_page.publish.map(item => resolveLocalizedOutputPath(item.manual, item.path))
          : []
        const result = {
          ...record, source_file: null, source_hash: null, node_metadata: null,
          page_url: pageUrl,
          labels: navigation?.labels ?? '', parent_record_ids: navigation?.parent_record_ids ?? [], order: navigation?.order ?? 0,
          publish_targets: [...new Set(localizedPublishTargets)].sort(),
          publish_status: plainValue(baseRecord?.fields?.Status ?? baseRecord?.fields?.Progress) || null,
          release_channel: guidesRecordChannel(baseRecord), outgoing_tokens: [],
          output_paths: [...new Set([
            ...derivedOutputs,
            ...(outputPathsByPageUrl.get(pageUrl) || []),
            ...(outputPathsByRecordId.get(record.record_id) || []),
          ])].sort(),
        }
        validateLocalizedSnapshotRecord(result)
        return result
      }
      const nodeToken = nodeMetadata?.node_token || source?.node_token || null
      const originNodeToken = nodeMetadata?.origin_node_token || source?.origin_node_token || null
      const objToken = nodeMetadata?.obj_token || source?.obj_token || null
      return {
        record_id: record.record_id,
        table_id: record.table_id,
        table_name: record.table_name,
        placement_type: record.placement_type || 'canonical',
        title: record.title,
        slug: record.slug,
        doc_token: record.doc_token,
        doc_link: record.doc_link,
        source_file: source?.__source_file || null,
        source_hash: source?.__source_hash || null,
        node_metadata: nodeMetadata,
        node_token: nodeToken,
        origin_node_token: originNodeToken,
        obj_token: objToken,
        obj_type: nodeMetadata?.obj_type || source?.obj_type || null,
        obj_edit_time: nodeMetadata?.obj_edit_time || source?.obj_edit_time || null,
        revision_id: nodeMetadata?.revision_id || source?.revision_id || null,
        publish_targets: [...new Set(publishTargets)].sort(),
        publish_status: plainValue(baseRecord?.fields?.Status ?? baseRecord?.fields?.Progress) || null,
        release_channel: guidesRecordChannel(baseRecord),
        outgoing_tokens: [...new Set(outgoingTokens)].sort(),
        // Generated frontmatter carries the wiki node token, which differs from
        // doc_token when the Base links the docx URL of a wiki-hosted page.
        output_paths: [...new Set([record.doc_token, nodeToken, originNodeToken, objToken].filter(Boolean)
          .flatMap(token => outputPathsByToken.get(token) || []))].sort(),
      }
    }),
  }
  if (guidesNavigation) {
    snapshot.navigation_records = guidesNavigation.navigationRecords
    snapshot.table_digests = guidesNavigation.tableDigests
  }
  return snapshot
}

module.exports = {
  createSourceSnapshot,
  promoteCandidateSnapshot,
  readSnapshot,
  validateCandidateSnapshot,
  writeSnapshot,
  sourceFilesByToken,
  outputPathsByTokenFromDirs,
  createGuidesNavigationState,
  hashText,
}
