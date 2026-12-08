'use strict'

const PLACEMENTS = new Set(['canonical', 'section', 'link', 'ref'])
const PUBLISHABLE_PROGRESS = new Set(['draft', 'reviewed', 'published', 'approved', 'publish'])
const RELEASE_CHANNELS = new Set(['current', 'next', 'retire-in-next'])

function plain(value) {
  if (value == null) return null
  if (Array.isArray(value)) return plain(value[0])
  if (typeof value === 'object') {
    for (const key of ['text', 'name', 'value', 'link']) {
      if (value[key] != null) return plain(value[key])
    }
    return null
  }
  return String(value)
}

function fields(record) {
  return record?.fields || record || {}
}

function docsLink(record) {
  const value = fields(record).Docs
  if (value && typeof value === 'object' && !Array.isArray(value)) return plain(value.link)
  const text = plain(value)
  return text?.match(/https?:\/\/[^\s)]+/)?.[0] || null
}

function isFeishuDocumentLink(link) {
  return require('./sharedPageRouting').classifySourceRoute(link).kind === 'feishu'
}

function guidesPlacementType(record, { guidesMode = false } = {}) {
  const source = record || {}
  const explicit = plain(source.base_placement_type ?? source.placement_type ?? fields(source)['Placement Type'])?.trim().toLowerCase()
  if (PLACEMENTS.has(explicit)) return explicit
  if (!guidesMode) return null
  return isFeishuDocumentLink(docsLink(source)) ? 'canonical' : 'section'
}

function guidesRecordCreatesPage(record, options) {
  return guidesPlacementType(record, options) === 'canonical'
}

function guidesRecordCreatesNavigation(record, options) {
  return PLACEMENTS.has(guidesPlacementType(record, options))
}

function guidesRecordPublishTargets(record) {
  if (record?.source_kind === 'cloud-page' && Array.isArray(record?.cloud_page?.publish) && record.cloud_page.publish.length > 0) {
    return [...new Set(record.cloud_page.publish.map(item => (item.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas')))]
  }
  if (record?.source_kind === 'localized-page' && Array.isArray(record?.localized_page?.publish) && record.localized_page.publish.length > 0) {
    return [...new Set(record.localized_page.publish.map(item => (item.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas')))]
  }
  const value = record?.base_targets ?? record?.targets ?? fields(record).Targets ?? fields(record)['Publish Targets']
  const values = Array.isArray(value) ? value : value == null ? [] : [value]
  return values.map(item => plain(item)?.trim().toLowerCase()).filter(Boolean)
}

function guidesCanonicalIsPublishable(record) {
  if (guidesPlacementType(record, { guidesMode: true }) !== 'canonical') return false
  const progress = plain(record?.base_status ?? record?.progress ?? fields(record).Progress ?? fields(record).Status)?.trim().toLowerCase()
  return PUBLISHABLE_PROGRESS.has(progress || '')
}

function guidesRecordChannel(record) {
  const value = plain(
    record?.base_channel
      ?? fields(record)['Release Channel']
      ?? fields(record)['release channel'],
  )?.trim().toLowerCase()
  // The Base field is a single-select with CURRENT/NEXT/RETIRE-IN-NEXT
  // options, so a missing or unrecognized value means a pre-backfill or
  // legacy record: treat it as CURRENT so both promotion to NEXT and staged
  // retirement stay explicit editorial acts. RETIRE-IN-NEXT keeps the page
  // live on CURRENT deployments while hiding it on NEXT ones (the mirror of
  // NEXT), staging a split or restructure for the release that removes it.
  return RELEASE_CHANNELS.has(value) ? value : 'current'
}

function guidesRecordRefTarget(record) {
  const value = record?.base_ref_target_doc ?? fields(record)['Ref Target Doc']
  if (Array.isArray(value)) return guidesRecordRefTarget({base_ref_target_doc: value[0]})
  if (value && typeof value === 'object') {
    return plain(value.link ?? value.url ?? value.text ?? value.name ?? value.value)
  }
  return plain(value)
}

function guidesRecordChapter(record) {
  const value = plain(
    record?.base_chapter
      ?? record?.chapter
      ?? fields(record).Chapter
      ?? fields(record).chapter,
  )?.trim()
  return value || null
}

module.exports = {
  guidesPlacementType,
  guidesRecordCreatesNavigation,
  guidesRecordCreatesPage,
  guidesCanonicalIsPublishable,
  guidesRecordPublishTargets,
  guidesRecordChannel,
  guidesRecordRefTarget,
  guidesRecordChapter,
  isFeishuDocumentLink,
}
