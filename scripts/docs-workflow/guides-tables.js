#!/usr/bin/env node
'use strict'

const fs = require('node:fs')
const { guidesCanonicalIsPublishable, guidesRecordPublishTargets } = require('../../packages/docs-tooling/src/lark/guidesBaseRecordSemantics')
const { guidesTableSlug } = require('../../packages/docs-tooling/src/lark/guidesTableSlugs')

const TARGETS = ['zilliz.paas', 'zilliz.saas']
const SITES = new Set(['en', 'zh-CN'])

function normalizeTarget(target) {
  const value = String(target || '').trim().toLowerCase()
  if (value === 'saas') return 'zilliz.saas'
  if (value === 'paas' || value === 'byoc' || value === 'zilliz.byoc') return 'zilliz.paas'
  return value
}

function targetName(target) {
  return target === 'zilliz.paas' ? 'byoc' : 'saas'
}

function currentOwnership(snapshot) {
  const targets = new Map()
  const names = new Map()
  const sourceByRecordId = new Map((snapshot.records || []).map(row => [row.record_id, row]))
  for (const navRecord of snapshot.navigation_records || []) {
    const source = sourceByRecordId.get(navRecord.record_id)
    const record = source ? { ...navRecord, ...source } : navRecord
    if (record.table_id && record.table_name) names.set(record.table_id, record.table_name)
    if (!record.table_id || !guidesCanonicalIsPublishable(record)) continue
    const configured = (
      record.source_kind === 'cloud-page' && Array.isArray(record.cloud_page?.publish) && record.cloud_page.publish.length > 0
        ? record.cloud_page.publish.map(item => (item.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas'))
        : record.source_kind === 'localized-page' && Array.isArray(record.localized_page?.publish) && record.localized_page.publish.length > 0
          ? record.localized_page.publish.map(item => (item.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas'))
          : guidesRecordPublishTargets(record)
    ).map(normalizeTarget).filter(target => TARGETS.includes(target))
    const effective = configured.length > 0 ? configured : TARGETS
    if (!targets.has(record.table_id)) targets.set(record.table_id, new Set())
    effective.forEach(target => targets.get(record.table_id).add(target))
  }
  return { targets, names }
}

function buildGuidesTableMatrix({ site, plan, snapshot, forceFull = false }) {
  if (!SITES.has(site)) throw new Error('Guides table matrix site must be en or zh-CN')
  if (!plan || !['full', 'incremental'].includes(plan.mode)) throw new Error('Guides fetch plan mode must be full or incremental')
  if (!snapshot || snapshot.manual !== 'guides' || snapshot.schema_version !== 3 || !Array.isArray(snapshot.navigation_records)) throw new Error('Guides snapshot schema v3 navigation records are required')
  if (snapshot.control_plane_source === 'git-toc' || plan.control_plane_source === 'git-toc') return []
  const current = currentOwnership(snapshot)
  if (typeof forceFull !== 'boolean') throw new Error('Guides table matrix forceFull must be boolean')
  if (plan.selection_mode === 'requested') {
    if (plan.schema_version !== 1) throw new Error('Requested Guides plans must use schema version 1')
    if (plan.mode !== 'incremental') throw new Error('Requested Guides plans must stay incremental')
    if (forceFull) throw new Error('Requested Guides plans must not expand into a full table matrix')
    if (!Array.isArray(plan.table_rebuilds) || plan.table_rebuilds.length === 0) throw new Error('Requested Guides plans require table rebuild entries')
  }
  const affected = new Set(plan.mode === 'full' || forceFull
    ? [...current.targets.keys(), ...Object.keys(plan.previous_table_targets || {})]
    : (plan.affected_tables || []))
  if (plan.selection_mode === 'requested') {
    const rebuildIds = [...new Set(plan.table_rebuilds.map(rebuild => rebuild.table_id))].sort()
    const affectedIds = [...affected].sort()
    if (JSON.stringify(rebuildIds) !== JSON.stringify(affectedIds)) {
      throw new Error('Requested Guides table rebuild entries must match the affected table closure exactly')
    }
  }
  const entries = []

  for (const tableId of affected) {
    const currentTargets = current.targets.get(tableId) || new Set()
    const previousTargets = new Set(plan.previous_table_targets?.[tableId] || [])
    const tableTargets = new Set([...currentTargets, ...previousTargets])
    if (tableTargets.size === 0) continue
    const tableName = current.names.get(tableId) || plan.current_table_names?.[tableId] || plan.previous_table_names?.[tableId]
    if (!tableName) throw new Error(`Missing Guides table name for ${tableId}`)
    const tableSlug = guidesTableSlug(site, tableName)
    for (const target of tableTargets) {
      const normalizedTarget = normalizeTarget(target)
      if (!TARGETS.includes(normalizedTarget)) continue
      entries.push({
        site,
        table_id: tableId,
        table_name: tableName,
        table_slug: tableSlug,
        target: normalizedTarget,
        target_name: targetName(normalizedTarget),
        cleanup: !currentTargets.has(normalizedTarget),
      })
    }
  }

  return entries.sort((a, b) => a.table_name.localeCompare(b.table_name) || a.target.localeCompare(b.target))
}

function argValue(args, name) {
  const index = args.indexOf(name)
  return index === -1 ? null : args[index + 1]
}

function main(argv) {
  const [command, ...args] = argv
  if (command !== 'matrix') throw new Error('Usage: guides-tables.js matrix --site <en|zh-CN> --plan <plan.json> --snapshot <snapshot.json> [--force-full <true|false>]')
  const site = argValue(args, '--site')
  const planFile = argValue(args, '--plan')
  const snapshotFile = argValue(args, '--snapshot')
  const forceFullValue = argValue(args, '--force-full')
  if (!site || !planFile || !snapshotFile) throw new Error('--site, --plan, and --snapshot are required')
  if (forceFullValue !== null && !['true', 'false'].includes(forceFullValue)) throw new Error('--force-full must be true or false')
  const matrix = buildGuidesTableMatrix({
    site,
    plan: JSON.parse(fs.readFileSync(planFile, 'utf8')),
    snapshot: JSON.parse(fs.readFileSync(snapshotFile, 'utf8')),
    forceFull: forceFullValue === 'true',
  })
  process.stdout.write(JSON.stringify(matrix))
}

if (require.main === module) {
  try { main(process.argv.slice(2)) } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}

module.exports = { buildGuidesTableMatrix, normalizeTarget }
