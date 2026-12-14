'use strict'

const {
  guidesCanonicalIsPublishable,
  guidesPlacementType,
  guidesRecordPublishTargets,
} = require('./guidesBaseRecordSemantics')
const {createGuidesNavigationState} = require('./sourceSnapshot')
const {guidesTableSlug, validateGuidesTableNames} = require('./guidesTableSlugs')
const slugify = require('slugify')

const {createRoutingContext, assertNoDuplicatePathOwnership, buildCanonicalPathClaims} = require('./sharedPageRouting')
const {createLocalizedRoutingContext, isLocalizedRoutingContext, recordPageUrl} = require('./localizedPageRouting')

const TARGETS = new Set(['zilliz.paas', 'zilliz.saas'])

function plain(value) {
  if (value == null) return ''
  if (Array.isArray(value)) return plain(value[0])
  if (typeof value === 'object') return plain(value.text ?? value.name ?? value.value ?? value.link ?? value.url)
  return String(value).trim()
}

function recordContext(site, record) {
  const fields = record?.fields || {}
  return {
    site,
    table: record?.base_table_name || record?.base_table_id || '(missing)',
    record: record?.record_id || '(missing)',
    title: plain(fields.Labels ?? fields.Docs) || record?.record_id || '(missing)',
  }
}

function preflightError(site, record, {problem, field, value, fix}) {
  const context = recordContext(site, record)
  throw new Error([
    `[Guides Base preflight] ${problem}`,
    `Site: ${context.site}`,
    `Table: ${context.table}`,
    `Record: ${context.record}`,
    `Title: ${context.title}`,
    `Field: ${field}`,
    `Current value: ${value || '(empty)'}`,
    `How to fix: ${fix}`,
  ].join('\n'))
}

function normalizeTarget(target) {
  const value = String(target || '').trim().toLowerCase()
  if (value === 'saas') return 'zilliz.saas'
  if (value === 'paas' || value === 'byoc' || value === 'zilliz.byoc') return 'zilliz.paas'
  return value
}

function validateGuidesBasePreflight({site, tables, records, routingContext = null}) {
  routingContext ||= site === 'zh-CN'
    ? createLocalizedRoutingContext({site: 'zh-CN', records})
    : createRoutingContext({records})
  const mappedTables = validateGuidesTableNames(site, tables)
  const tableIds = new Set()
  const tableSlugs = new Map()
  for (const table of mappedTables) {
    if (!table.table_id || tableIds.has(table.table_id)) throw new Error(`Guides Base preflight found a missing or duplicate table ID: ${table.table_id || '(missing)'}`)
    tableIds.add(table.table_id)
    const owner = tableSlugs.get(table.table_slug)
    if (owner && owner !== table.table_id) throw new Error(`Guides Base preflight found duplicate English table slug ${table.table_slug}`)
    tableSlugs.set(table.table_slug, table.table_id)
  }

  for (const record of records || []) {
    const explicitPlacement = guidesPlacementType(record)
    if (!explicitPlacement) {
      preflightError(site, record, {
        problem: 'Placement Type is missing or unsupported',
        field: 'Placement Type',
        value: plain(record?.fields?.['Placement Type']),
        fix: 'Set Placement Type to exactly canonical, section, ref, or link.',
      })
    }
    const rawChannel = plain(record?.fields?.['Release Channel'])
    if (rawChannel && !['CURRENT', 'NEXT', 'RETIRE-IN-NEXT'].includes(rawChannel.toUpperCase())) {
      preflightError(site, record, {
        problem: 'Release Channel is not a supported option',
        field: 'Release Channel',
        value: rawChannel,
        fix: 'Set Release Channel to exactly CURRENT, NEXT, or RETIRE-IN-NEXT, or clear the field to fall back to CURRENT.',
      })
    }
  }

  const navigation = createGuidesNavigationState(records, {routingContext}).navigationRecords
  const recordIds = new Set(navigation.map(record => record.record_id))
  const canonicalByToken = new Map()
  const sharedOwners = new Map()
  for (const record of navigation.filter(entry => entry.placement_type === 'canonical' && entry.source_kind === 'shared-page')) {
    const key = `${record.shared_page.group}/${record.shared_page.page}`
    if (sharedOwners.has(key)) throw new Error(`Guides Base preflight: multiple canonical records own shared page ${key}`)
    sharedOwners.set(key, record.record_id)
  }
  const localizedOwners = new Map()
  for (const record of navigation.filter(entry => entry.placement_type === 'canonical' && entry.source_kind === 'localized-page')) {
    const key = `${record.localized_page.group}/${record.localized_page.page}`
    if (localizedOwners.has(key)) throw new Error(`Guides Base preflight: multiple canonical records own localized page ${key}`)
    localizedOwners.set(key, record.localized_page.page_url || record.record_id)
  }
  const cloudOwners = new Map()
  for (const record of navigation.filter(entry => entry.placement_type === 'canonical' && entry.source_kind === 'cloud-page')) {
    const key = `${record.cloud_page.group}/${record.cloud_page.page}`
    if (cloudOwners.has(key)) {
      const firstId = cloudOwners.get(key)
      throw Object.assign(
        new Error(`CLOUD_FEISHU_DUPLICATE: multiple canonical records own cloud page ${key} (${firstId}, ${record.record_id})`),
        {code: 'CLOUD_FEISHU_DUPLICATE', page: record.cloud_page.page, record_id: record.record_id, conflicting_record_id: firstId},
      )
    }
    cloudOwners.set(key, record.record_id)
  }
  const cloudError = (routingContext.errors || []).find(error => error.code === 'CLOUD_FEISHU_DUPLICATE')
  if (cloudError) {
    const {message, ...rest} = cloudError
    throw Object.assign(new Error(`${cloudError.code}: ${message}`), rest)
  }
  const pendingAliasConflict = (routingContext.errors || []).find(error => error.code === 'CLOUD_PENDING_ALIAS_CONFLICT')
  if (pendingAliasConflict) {
    const {message, ...rest} = pendingAliasConflict
    throw Object.assign(
      new Error(`${pendingAliasConflict.code}: ${message}`),
      {code: pendingAliasConflict.code, ...rest},
    )
  }
  for (const record of navigation) {
    if (record.placement_type !== 'canonical' || !record.doc_token) continue
    if (!canonicalByToken.has(record.doc_token)) canonicalByToken.set(record.doc_token, [])
    canonicalByToken.get(record.doc_token).push(record)
  }
  const isLocalized = isLocalizedRoutingContext(routingContext)
  if (!isLocalized && site === 'en') {
    assertNoDuplicatePathOwnership(buildCanonicalPathClaims(navigation))
  }
  if (isLocalized || site === 'zh-CN') {
    const publishClaims = new Map()
    for (const row of navigation) {
      if (row.placement_type !== 'canonical' || row.routing_error) continue
      if (!guidesCanonicalIsPublishable(row)) continue
      if (row.source_kind !== 'localized-page') continue
      const publish = row.localized_page?.publish
      if (!Array.isArray(publish) || publish.length === 0) continue
      for (const entry of publish) {
        const target = entry.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas'
        const physical = entry.manual === 'guides-byoc' ? 'byoc' : 'guides'
        const stem = String(entry.path || '').replace(/\.mdx?$/i, '')
        const outputPath = `content/zh-CN/${physical}/${stem}`
        const key = `${target}\0${outputPath}`
        const prior = publishClaims.get(key)
        if (prior && prior.record_id !== row.record_id) {
          throw Object.assign(
            new Error(`OWNERSHIP_DUPLICATE_PATH: Output path "${outputPath}" (${target}) is claimed by multiple localized pages (${prior.record_id}, ${row.record_id})`),
            { code: 'OWNERSHIP_DUPLICATE_PATH', path: outputPath, record_id: row.record_id, conflicting_record_id: prior.record_id },
          )
        }
        if (!prior) publishClaims.set(key, { record_id: row.record_id, output_path: outputPath })
      }
    }
    if (publishClaims.size > 0) {
      const byId = new Map(navigation.map(row => [row.record_id, row]))
      const segmentFor = row => String(row.slug || '').trim() || slugify(row.title || row.record_id || '', {lower: true, strict: true})
      for (const row of navigation) {
        if (row.placement_type !== 'canonical' || row.routing_error) continue
        if (!guidesCanonicalIsPublishable(row)) continue
        if (row.source_kind === 'localized-page') continue
        const segments = []
        const seen = new Set()
        let cursor = row
        while (cursor && !seen.has(cursor.record_id)) {
          seen.add(cursor.record_id)
          segments.unshift(segmentFor(cursor))
          const parentId = (cursor.parent_record_ids || []).find(id => byId.has(id))
          cursor = parentId ? byId.get(parentId) : null
        }
        const tableSlug = guidesTableSlug('zh-CN', row.table_name || row.table_id)
        const configuredTargets = guidesRecordPublishTargets(row).map(normalizeTarget).filter(t => TARGETS.has(t))
        const rowTargets = configuredTargets.length > 0 ? [...new Set(configuredTargets)] : ['zilliz.saas', 'zilliz.paas']
        for (const target of rowTargets) {
          const physical = target === 'zilliz.paas' ? 'byoc' : 'guides'
          const feishuPath = `content/zh-CN/${physical}/tutorials/${tableSlug}/${segments.join('/')}`
          const prior = publishClaims.get(`${target}\0${feishuPath}`)
          if (prior) {
            throw Object.assign(
              new Error(`OWNERSHIP_DUPLICATE_PATH: Output path "${feishuPath}" (${target}) is claimed by both Feishu (${row.record_id}) and Git localized-page (${prior.record_id})`),
              { code: 'OWNERSHIP_DUPLICATE_PATH', path: feishuPath, record_id: row.record_id, conflicting_record_id: prior.record_id },
            )
          }
        }
      }
    }
  }
  for (const [token, ownerKey] of routingContext.aliasesByToken) {
    const record = isLocalized
      ? navigation.find(entry => entry.placement_type === 'canonical' && recordPageUrl(entry, routingContext) === ownerKey)
      : navigation.find(entry =>
          entry.placement_type === 'canonical'
          && (
            entry.record_id === ownerKey
            || (entry.source_kind === 'cloud-page'
              && (entry.cloud_page?.page_url === ownerKey || routingContext.pageUrlByRecordId?.get(entry.record_id) === ownerKey))
          ))
    if (!record) continue
    if (!canonicalByToken.has(token)) canonicalByToken.set(token, [])
    canonicalByToken.get(token).push(record)
  }
  for (const [token, owners] of canonicalByToken) {
    if (owners.length <= 1) continue
    const owner = owners[1]
    preflightError(site, {
      record_id: owner.record_id,
      base_table_id: owner.table_id,
      base_table_name: owner.table_name,
      fields: {Labels: owner.labels || owner.title},
    }, {
      problem: `multiple canonical records own Feishu document ${token}`,
      field: 'Docs',
      value: token,
      fix: `Keep exactly one canonical owner for ${token}; change every other navigation occurrence to ref targeting that canonical.`,
    })
  }
  for (const record of navigation) {
    if (!tableIds.has(record.table_id)) throw new Error(`Guides Base record references an unknown table: ${record.table_id}`)
    for (const parentId of record.parent_record_ids) {
      if (!recordIds.has(parentId)) throw new Error(`Guides Base record ${record.record_id} references missing parent ${parentId}`)
    }
    const configuredTargets = guidesRecordPublishTargets(record).map(normalizeTarget)
    const unsupportedTarget = configuredTargets.find(target => !TARGETS.has(target))
    if (unsupportedTarget) throw new Error(`Guides Base record ${record.record_id} has unsupported publish target ${unsupportedTarget}`)
    if (record.placement_type === 'section' && !String(record.slug || '').trim()) {
      preflightError(site, {
        record_id: record.record_id,
        base_table_id: record.table_id,
        base_table_name: record.table_name,
        fields: {Labels: record.labels || record.title, Slug: record.slug},
      }, {
        problem: 'section is missing Slug',
        field: 'Slug',
        value: record.slug,
        fix: 'Set a stable English kebab-case Slug matching the corresponding English section.',
      })
    }
    if (record.placement_type === 'ref') {
      const targetToken = record.ref_target_token
      const canonicalTargets = targetToken ? (canonicalByToken.get(targetToken) || []) : []
      if (canonicalTargets.length !== 1) {
        preflightError(site, {
          record_id: record.record_id,
          base_table_id: record.table_id,
          base_table_name: record.table_name,
          fields: {Labels: record.labels || record.title, 'Ref Target Doc': targetToken},
        }, {
          problem: 'ref must resolve to exactly one canonical record',
          field: 'Ref Target Doc',
          value: targetToken,
          fix: 'Set Ref Target Doc to a Feishu document owned by exactly one canonical record in this Base. Ref records cannot target sections, links, or other refs.',
        })
      }
    }
    if (!guidesCanonicalIsPublishable(record)) continue
    if (!record.slug) throw new Error(`Publishable Guides record ${record.record_id} is missing Slug`)
    // Invalid ownership is reported per page; structural Base errors still fail preflight.
    if (record.routing_error) continue
    if (record.source_kind !== 'shared-page' && record.source_kind !== 'localized-page' && record.source_kind !== 'cloud-page' && (!record.doc_token || !record.doc_link)) throw new Error(`Publishable Guides record ${record.record_id} is missing a Feishu document link`)
  }

  return {tables: mappedTables.length, records: navigation.length, ...(routingContext.errors.length ? {routing_errors: routingContext.errors} : {})}
}

module.exports = {validateGuidesBasePreflight}
