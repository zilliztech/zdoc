#!/usr/bin/env node
'use strict'

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const slugify = require('slugify')
const yaml = require('js-yaml')
const { guidesCanonicalIsPublishable, guidesRecordPublishTargets } = require('../packages/docs-tooling/src/lark/guidesBaseRecordSemantics')
const { guidesTableSlug } = require('../packages/docs-tooling/src/lark/guidesTableSlugs')
const { canonicalizeInternalDocLink } = require('../packages/docs-tooling/src/lark/internalDocLink')
const { assertSourceCompleteness } = require('../packages/docs-tooling/src/lark/sourceCompleteness')
const { assertMediaCoverage, collectMediaReferences, sourceFilesForSnapshot, validateEntries } = require('./docs-workflow/guides-media-prefetch')

function targetMatches(record, target) {
  const targets = guidesRecordPublishTargets(record)
  return targets.length === 0 || targets.includes(String(target).toLowerCase())
}

function resolveRefCanonical(record, canonicalByToken, canonicalRecords, target) {
  const targetToken = record.ref_target_token || sourceToken(record.ref_target)
  const direct = canonicalByToken.get(targetToken)
  if (direct && targetMatches(direct, target) && guidesCanonicalIsPublishable(direct)) return direct

  // A Guides Base can hold target-specific canonical documents with the same
  // title. A ref may retain the document token from the other target, while
  // both target sidebars intentionally share the same navigation entry. In
  // that case the target-qualified title is the stable navigation identity.
  const candidates = canonicalRecords.filter(candidate =>
    candidate.title === record.title &&
    targetMatches(candidate, target) &&
    guidesCanonicalIsPublishable(candidate),
  )
  if (candidates.length === 1) return candidates[0]
  return null
}

function collectSidebarEntries(sidebar) {
  const entries = []
  function visit(items) {
    for (const item of items || []) {
      entries.push(item)
      if (Array.isArray(item.items)) visit(item.items)
    }
  }
  visit(sidebar)
  return entries
}

function sourceToken(value) {
  if (!value) return null
  try { return new URL(value).pathname.split('/').filter(Boolean).pop() || null } catch (_) { return String(value) }
}

// A Base Docs cell may hold the docx URL of a wiki-hosted document. The scraper
// resolves that to the wiki node and the writer stamps the node token into the
// frontmatter, so a record is identified by any of its token aliases.
function recordTokenAliases(...entries) {
  const aliases = entries.flatMap(entry => [entry?.doc_token, entry?.node_token, entry?.origin_node_token, entry?.obj_token])
  return [...new Set(aliases.filter(Boolean))]
}

function collectGeneratedDocsByToken(outputDir, idPrefix) {
  const docsByToken = new Map()
  function scan(rootDir, prefix, onlyCloudTokens = false) {
    function visit(relative = '') {
      const directory = path.join(rootDir, relative)
      if (!fs.existsSync(directory)) return
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const child = path.posix.join(relative.replaceAll(path.sep, '/'), entry.name)
        if (entry.isDirectory()) {
          visit(child)
          continue
        }
        if (!entry.isFile() || !/\.mdx?$/.test(entry.name)) continue
        const contents = fs.readFileSync(path.join(rootDir, child), 'utf8')
        const frontmatter = contents.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
        if (!frontmatter) continue
        const parsed = yaml.load(frontmatter[1]) || {}
        const tokens = [parsed.token, parsed.next_token].filter(Boolean)
        if (tokens.length === 0) continue
        const id = prefix ? path.posix.join(prefix, child.replace(/\.mdx?$/, '')) : child.replace(/\.mdx?$/, '')
        for (const token of tokens) {
          const key = String(token)
          if (onlyCloudTokens && !key.startsWith('cloud-') && !key.startsWith('zh-')) continue
          if (!docsByToken.has(key)) docsByToken.set(key, [])
          if (!docsByToken.get(key).includes(id)) docsByToken.get(key).push(id)
        }
      }
    }
    visit()
  }
  scan(outputDir, idPrefix, false)
  if (idPrefix && path.basename(outputDir) === idPrefix) {
    scan(path.dirname(outputDir), '', true)
  }
  return docsByToken
}

function validateGuidesSourceContract({ snapshot, site = 'en', target, outputDir, idPrefix = 'tutorials', sidebar, activeState = null, cloudActiveState = null }) {
  if (!snapshot || snapshot.manual !== 'guides' || snapshot.schema_version !== 3 || !Array.isArray(snapshot.navigation_records)) throw new Error('Guides source contract requires a schema v3 snapshot')
  const isGitToc = snapshot.control_plane_source === 'git-toc'
  const sourceByRecordId = new Map((snapshot.records || []).map(record => [record.record_id, record]))
  const records = snapshot.navigation_records.map(row => {
    const source = sourceByRecordId.get(row.record_id)
    if (source?.source_kind === 'shared-page') return {...row, source_kind: 'shared-page', shared_page: source.shared_page, doc_token: `shared-${source.shared_page.page}`}
    if (source?.source_kind === 'localized-page') return {...row, source_kind: 'localized-page', localized_page: source.localized_page, doc_token: `zh-${source.localized_page.page}`}
    if (source?.source_kind === 'cloud-page') return {...row, source_kind: 'cloud-page', cloud_page: source.cloud_page, doc_token: `cloud-${source.cloud_page.page}`}
    return row
  })
  const byId = new Map(records.map(record => [record.record_id, record]))
  const children = new Map()
  for (const record of records) {
    for (const parentId of record.parent_record_ids || []) {
      if (!children.has(parentId)) children.set(parentId, [])
      children.get(parentId).push(record.record_id)
    }
  }
  const recordSegment = record => record.slug || slugify(record.title || record.record_id, { lower: true, strict: true })
  const relativeDir = (record, seen = new Set()) => {
    if (seen.has(record.record_id)) throw new Error(`Guides navigation cycle at ${record.record_id}`)
    const tableSlug = guidesTableSlug(site, record.table_name || record.table_id)
    const parentId = (record.parent_record_ids || []).find(id => byId.has(id))
    if (!parentId) return tableSlug
    seen.add(record.record_id)
    const parent = byId.get(parentId)
    return path.posix.join(relativeDir(parent, seen), recordSegment(parent))
  }
  const entries = collectSidebarEntries(sidebar)
  const canonicalRecords = records.filter(record => record.placement_type === 'canonical' && record.doc_token)
  const tokenAliases = record => {
    const source = sourceByRecordId.get(record.record_id)
    return source?.source_kind === 'shared-page' || source?.source_kind === 'localized-page' || source?.source_kind === 'cloud-page'
      ? [record.doc_token]
      : recordTokenAliases(record, source)
  }
  const canonicalByToken = new Map()
  for (const record of canonicalRecords) {
    canonicalByToken.set(record.doc_token, record)
    for (const alias of tokenAliases(record)) if (!canonicalByToken.has(alias)) canonicalByToken.set(alias, record)
  }
  const derivedLocalizedUrls = activeState?.locale === 'zh-CN'
    ? require('../packages/docs-tooling/src/lark/localizedPageRouting').deriveLocalizedPageUrls(snapshot.records || [], {
        navigationRecords: snapshot.navigation_records || null,
      })
    : null
  const localizedUrlForRecord = record => {
    const source = sourceByRecordId.get(record.record_id)
    return source?.localized_page?.page_url || record.localized_page?.page_url || derivedLocalizedUrls?.get(record.record_id) || null
  }
  const derivedCloudUrls = cloudActiveState?.pages?.length
    ? require('../packages/docs-tooling/src/lark/sharedPageRouting').deriveEnPageUrls((snapshot.records?.length ? snapshot.records : snapshot.navigation_records) || [])
    : null
  const cloudUrlForRecord = record => {
    const source = sourceByRecordId.get(record.record_id)
    return source?.cloud_page?.page_url || record.cloud_page?.page_url || derivedCloudUrls?.get(record.record_id) || null
  }
  for (const entry of activeState?.pages || []) {
    const canonical = activeState.locale === 'zh-CN'
      ? canonicalRecords.find(record => localizedUrlForRecord(record) === entry.page_url)
      : canonicalRecords.find(record => record.record_id === entry.record)
    if (canonical) for (const token of require('../packages/docs-tooling/src/lark/sharedPageAliases').activeTokens(entry)) canonicalByToken.set(token, canonical)
  }
  for (const entry of cloudActiveState?.pages || []) {
    const canonical = canonicalRecords.find(record => record.source_kind === 'cloud-page' && cloudUrlForRecord(record) === entry.page_url)
    if (canonical) for (const token of require('../packages/docs-tooling/src/lark/sharedPageAliases').activeTokens(entry)) canonicalByToken.set(token, canonical)
  }
  const generatedDocsByToken = collectGeneratedDocsByToken(outputDir, idPrefix)
  const generatedIdsForRecord = record => [...new Set(tokenAliases(record).flatMap(alias => generatedDocsByToken.get(alias) || []))]
  const errors = []
  let checkedRecords = 0

  for (const record of records) {
    if (!targetMatches(record, target)) continue
    if (record.placement_type === 'canonical' && !guidesCanonicalIsPublishable(record)) continue
    checkedRecords += 1
    const segment = recordSegment(record)
    const navPath = path.posix.join(idPrefix, relativeDir(record), segment)
    if (record.placement_type === 'canonical') {
      const ids = generatedIdsForRecord(record)
      if (!isGitToc && record.slug === 'faqs') {
        const categoryKey = `category:${navPath}`
        const category = entries.find(item => item.type === 'category' && item.key === categoryKey)
        if (!category) errors.push(`canonical ${record.record_id} missing FAQ category: ${categoryKey}`)
        else if (category.link) errors.push(`canonical ${record.record_id} FAQ category must not have a landing page link`)
        if (ids.length === 0) errors.push(`canonical ${record.record_id} missing expanded FAQ pages for token: ${record.doc_token || '(missing)'}`)
        if (ids.some(id => id.endsWith('/faqs/faqs'))) errors.push(`canonical ${record.record_id} generated forbidden FAQ landing page`)
        const faqEntries = collectSidebarEntries(category?.items || [])
        const missingFaqs = ids.filter(id => !faqEntries.some(item => item.type === 'doc' && item.id === id))
        if (missingFaqs.length) errors.push(`canonical ${record.record_id} expanded FAQ pages missing navigation: ${missingFaqs.join(', ')}`)
        continue
      }
      if (ids.length === 0) {
        errors.push(`canonical ${record.record_id} missing file for token: ${record.doc_token || '(missing)'}`)
        continue
      }
      if (ids.length > 1) errors.push(`canonical ${record.record_id} generated duplicate files: ${ids.join(', ')}`)
      const id = ids[0]
      // A same-slug NEXT rewrite merges into its RETIRE-IN-NEXT partner's .md
      // file (indexed via frontmatter next_token) and emits a NEXT-gated link
      // entry keyed at its own navPath.
      const pairedNextLink = entries.find(item => item.type === 'link' && item.key === `doc:${navPath}`)
      if (pairedNextLink) {
        const routeBase = target === 'zilliz.paas' ? '/docs/byoc' : '/docs'
        const expectedHref = `${routeBase}/${String(record.slug || segment).replace(/^\/+/, '')}`
        if (pairedNextLink.href !== expectedHref) {
          errors.push(`canonical ${record.record_id} paired NEXT link href mismatch: expected ${expectedHref}, found ${pairedNextLink.href}`)
        }
        continue
      }
      const matches = entries.filter(item =>
        (item.type === 'doc' && item.id === id && !String(item.key || '').startsWith('ref:')) ||
        (item.type === 'category' && item.link?.type === 'doc' && item.link.id === id)
      )
      const isPairedCategoryChannelSwap =
        isGitToc &&
        matches.length === 2 &&
        matches.every(item => item.type === 'category' && item.customProps?.navOnly === true) &&
        new Set(matches.map(item => item.customProps?.channel)).size === 2 &&
        matches.some(item => item.customProps?.channel === 'retire-in-next') &&
        matches.some(item => item.customProps?.channel === 'next')
      if (matches.length !== 1 && !isPairedCategoryChannelSwap) {
        errors.push(`canonical ${record.record_id} missing navigation or duplicated: ${id}`)
      }
      continue
    }
    const key = `${record.placement_type === 'section' ? 'category' : record.placement_type}:${navPath}`
    if (record.placement_type === 'section') {
      const item = entries.find(entry => entry.type === 'category' && entry.key === key)
      if (!item) errors.push(`section ${record.record_id} missing category: ${key}`)
      const ids = record.doc_token ? generatedIdsForRecord(record) : []
      if (record.doc_token) {
        if (ids.length !== 1) errors.push(`section ${record.record_id} must generate exactly one index file for token: ${record.doc_token}`)
        else if (!item?.link || item.link.type !== 'doc' || item.link.id !== ids[0]) errors.push(`section ${record.record_id} landing page target mismatch: ${ids[0]}`)
      } else if (item?.link) errors.push(`section ${record.record_id} generated forbidden landing page link`)
      continue
    }
    if (record.placement_type === 'link') {
      const expectedHref = canonicalizeInternalDocLink(record.ref_target || record.doc_link)
      const item = entries.find(entry => entry.type === 'link' && entry.key === key)
      if (!item || item.href !== expectedHref) errors.push(`link ${record.record_id} href mismatch: expected ${expectedHref || '(missing)'}`)
      continue
    }
    if (record.placement_type === 'ref') {
      const targetToken = record.ref_target_token || sourceToken(record.ref_target)
      const canonical = resolveRefCanonical(record, canonicalByToken, canonicalRecords, target)
      const refSegment = record.slug || canonical?.slug || recordSegment(record)
      const refKey = `ref:${path.posix.join(idPrefix, relativeDir(record), refSegment)}`
      const targetPublishes = !!canonical
      const item = entries.find(entry => entry.type === 'link' && entry.key === refKey)
      if (!targetPublishes) {
        if (item) errors.push(`ref ${record.record_id} target is not publishable for ${target}: ${targetToken || '(missing)'}`)
        continue
      }
      const routeBase = target === 'zilliz.paas' ? '/docs/byoc' : '/docs'
      const expectedHref = canonical ? `${routeBase}/${String(canonical.slug || '').replace(/^\/+/, '')}` : null
      const active = canonical?.source_kind === 'cloud-page'
        ? cloudActiveState?.pages.find(entry =>
            cloudUrlForRecord(canonical) === entry.page_url
            && require('../packages/docs-tooling/src/lark/sharedPageAliases').matches(entry, targetToken),
          )
        : activeState?.pages.find(entry => (
            activeState.locale === 'zh-CN'
              ? localizedUrlForRecord(canonical) === entry.page_url
              : entry.record === canonical.record_id
          ) && require('../packages/docs-tooling/src/lark/sharedPageAliases').matches(entry, targetToken))
      const mappedAnchor = record.ref_target_anchor && active && Object.hasOwn(active.anchors, record.ref_target_anchor)
        ? active.anchors[record.ref_target_anchor] : null
      const hrefMatches = active ? item?.href === `${expectedHref}${mappedAnchor ? `#${mappedAnchor}` : ''}` : record.ref_target_anchor
        ? item?.href?.startsWith(`${expectedHref}#`) && item.href.length > expectedHref.length + 1
        : item?.href === expectedHref
      if (!hrefMatches) {
        const expectedHrefWithAnchor = `${expectedHref}${mappedAnchor ? `#${mappedAnchor}` : ''}`
        const found = item ? `${item.href} at ${item.key}` : `no link entry at ${refKey}`
        errors.push(`ref ${record.record_id} target mismatch (${record.title || 'untitled ref row'}) for ${targetToken || '(missing)'}: expected ${expectedHrefWithAnchor} via ${refKey}, found ${found}`)
      }
    }
  }

  if (errors.length) throw new Error(`Guides source contract failed:\n- ${errors.join('\n- ')}`)
  return { checkedRecords, errors }
}

function sourceContractConfig(site) {
  if (!['en', 'zh-CN'].includes(site)) throw new Error(`Unsupported Guides site: ${site}`)
  const chinese = site === 'zh-CN'
  return {
    site,
    rootToken: chinese ? 'XyeFwdx6kiK9A6kq3yIcLNdEnDd' : 'Tg6mwbRGDitPQ3kLUQzc44I7nth',
    sourceDir: `packages/docs-tooling/src/lark/meta/sources/guides${chinese ? '-zh-CN' : ''}`,
    snapshotPath: `packages/docs-tooling/src/lark/meta/snapshots/guides${chinese ? '-zh-CN' : ''}-uat-last-success.json`,
    mediaManifestPath: `packages/docs-tooling/src/lark/meta/media-cache/guides${chinese ? '-zh-CN' : ''}.json`,
    targets: [
      {
        target: 'zilliz.saas',
        outputDir: `content/${site}/guides/tutorials`,
        sidebarPath: `generated/${site}/sidebars/guides.sidebar.js`,
        optionalSidebarPaths: [`generated/${site}/sidebars/releases.sidebar.js`],
      },
      { target: 'zilliz.paas', outputDir: `content/${site}/byoc/tutorials`, sidebarPath: `generated/${site}/sidebars/guides-byoc.sidebar.js` },
    ],
  }
}

function readNonSymlinkRegularFile(workspace, relativePath, label) {
  const resolvedRoot = path.resolve(workspace)
  const rootStat = fs.lstatSync(resolvedRoot)
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new Error(`${label} workspace root must be a non-symlink directory: ${resolvedRoot}`)
  }
  const target = path.resolve(resolvedRoot, relativePath)
  if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`${label} escapes workspace: ${relativePath}`)
  }
  let current = resolvedRoot
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment)
    const stat = fs.lstatSync(current)
    if (stat.isSymbolicLink()) {
      throw new Error(`${label} must not traverse symlinks: ${relativePath}`)
    }
  }
  const stat = fs.lstatSync(target)
  if (!stat.isFile()) {
    throw new Error(`${label} must be a regular file: ${relativePath}`)
  }
  return fs.readFileSync(target)
}

function localizedPublishedEvidence(workspace, snapshot) {
  const localized = require('../packages/docs-tooling/src/lark/localizedPageRouting')
  const localizedRecords = (snapshot?.records || []).filter(record => record.source_kind === 'localized-page')
  const active = localized.readLocalizedActiveState(workspace)
  const receipts = new Map()
  for (const record of localizedRecords) {
    localized.validateLocalizedSnapshotRecord(record)
    const pageUrl = record.localized_page.page_url
    const receipt = localized.readLocalizedReceipt(workspace, {
      locale: 'zh-CN',
      group: 'guides',
      page: record.localized_page.page,
      page_url: pageUrl,
    })
    for (const out of receipt.outputs || []) {
      const bytes = readNonSymlinkRegularFile(workspace, out.path, 'Localized receipt output')
      if (crypto.createHash('sha256').update(bytes).digest('hex') !== out.sha256) {
        throw new Error(`Localized receipt output digest mismatch: ${out.path}`)
      }
    }
    receipts.set(pageUrl, receipt)
  }
  const fallbackIds = new Set()
  const authorityRelPath = `${localized.LOCALIZED_GUIDES_MANIFEST_DIR}/_publication.json`
  const authorityAbsPath = path.join(workspace, authorityRelPath)
  let authorityExists = false
  try {
    fs.lstatSync(authorityAbsPath)
    authorityExists = true
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  if (authorityExists) {
    const authority = localized.readLocalizedHandoffJson(workspace, authorityRelPath)
    const fallbackUrls = new Set()
    for (const fallback of authority.fallbacks || []) {
      if (
        typeof fallback?.output_path !== 'string'
        || !localized.safeHandoffPath(fallback.output_path)
        || !localized.isAllowedLocalizedGuidesOutputPath(fallback.output_path)
      ) {
        throw new Error(`Invalid localized fallback output path in publication authority: ${String(fallback?.output_path)}`)
      }
      const bytes = readNonSymlinkRegularFile(workspace, fallback.output_path, 'Localized fallback output')
      const digest = crypto.createHash('sha256').update(bytes).digest('hex')
      if (digest !== fallback.output_sha256) {
        throw new Error(`Localized fallback output digest mismatch: ${fallback.output_path}`)
      }
      if (fallback.record_id) fallbackIds.add(fallback.record_id)
      if (fallback.page_url) fallbackUrls.add(fallback.page_url)
    }
    if (fallbackUrls.size > 0 && snapshot) {
      const derivedById = localized.deriveLocalizedPageUrls(snapshot.records || [], {
        navigationRecords: snapshot.navigation_records || null,
      })
      for (const row of snapshot.records || []) {
        const rowUrl = row.localized_page?.page_url || row.page_url || (row.record_id && derivedById.get(row.record_id)) || localized.recordPageUrl(row)
        if (rowUrl && fallbackUrls.has(rowUrl) && row.record_id) fallbackIds.add(row.record_id)
      }
      for (const nav of snapshot.navigation_records || []) {
        const navUrl = nav.localized_page?.page_url || (nav.record_id && derivedById.get(nav.record_id)) || localized.recordPageUrl(nav)
        if (navUrl && fallbackUrls.has(navUrl) && nav.record_id) fallbackIds.add(nav.record_id)
      }
    }
  }
  return { receipts, active, fallbackIds }
}

function cloudPublishedEvidence(workspace, snapshot) {
  const { loadTypeScript } = require('./lib/load-typescript')
  const cloudAdapter = loadTypeScript(path.resolve(__dirname, '../packages/docs-tooling/src/cloud-docs/adapters/handoff/routing.ts'))
  const cloudReceipt = loadTypeScript(path.resolve(__dirname, '../packages/docs-tooling/src/cloud-docs/core/handoff/receipt.ts'))
  const { validateCloudSnapshotRecord } = loadTypeScript(path.resolve(__dirname, '../packages/docs-tooling/src/cloud-docs/core/handoff/source-state.ts'))
  const active = cloudAdapter.readCloudActiveState(workspace)
  const receipts = new Map()
  const fallbackIds = new Set()
  const records = (snapshot?.records || []).filter(record => record.source_kind === 'cloud-page')
  for (const record of records) {
    validateCloudSnapshotRecord(record)
    const pageUrl = record.cloud_page.page_url
    const receipt = cloudAdapter.readCloudReceipt(workspace, record.cloud_page.page, record.cloud_page.publish)
    receipts.set(pageUrl, receipt)
  }
  const authority = cloudAdapter.readCloudPublicationAuthority(workspace)
  if (authority) {
    const fallbackUrls = new Set()
    for (const page of authority.pages || []) {
      if (page.status !== 'fallback') continue
      for (const out of page.outputs || []) {
        cloudReceipt.assertAllowedCloudGuidesOutputPath(out.path, 'cloud publication fallback')
        const bytes = readNonSymlinkRegularFile(workspace, out.path, 'Cloud fallback output')
        if (crypto.createHash('sha256').update(bytes).digest('hex') !== out.sha256) {
          throw new Error(`Cloud fallback output digest mismatch: ${out.path}`)
        }
      }
      if (page.page_url) fallbackUrls.add(page.page_url)
    }
    if (fallbackUrls.size > 0 && snapshot) {
      const derivedById = require('../packages/docs-tooling/src/lark/sharedPageRouting').deriveEnPageUrls((snapshot.records?.length ? snapshot.records : snapshot.navigation_records) || [])
      for (const row of snapshot.records || []) {
        const rowUrl = row.cloud_page?.page_url || row.page_url || (row.record_id && derivedById.get(row.record_id))
        if (rowUrl && fallbackUrls.has(rowUrl) && row.record_id) fallbackIds.add(row.record_id)
      }
    }
  }
  return { receipts, active, fallbackIds }
}

function loadOptionalContractSidebar(sidebarPath, loadSidebar, checkDiskExistence) {
  if (checkDiskExistence && !fs.existsSync(path.resolve(sidebarPath))) return []
  try {
    const loaded = loadSidebar(sidebarPath)
    return Array.isArray(loaded) ? loaded : []
  } catch (error) {
    if (error?.code === 'MODULE_NOT_FOUND' || error?.code === 'ENOENT') return []
    throw error
  }
}

function validateGuidesSourceSite({ site, config = sourceContractConfig(site), loadJson = file => JSON.parse(fs.readFileSync(file, 'utf8')), loadSidebar }) {
  const useDefaultSidebarLoader = typeof loadSidebar !== 'function'
  const effectiveLoadSidebar = useDefaultSidebarLoader
    ? file => require(path.resolve(file))
    : loadSidebar
  const snapshot = loadJson(config.snapshotPath)
  const isGitToc = snapshot?.control_plane_source === 'git-toc' || process.env.GUIDES_TOC_SOURCE === 'git'
  const evidence = site === 'en' ? require('../packages/docs-tooling/src/lark/sharedPagePublication').publishedEvidence(process.cwd(), snapshot) : {receipts: new Map(), fallbackIds: new Set()}
  const cloudEvidence = site === 'en' ? cloudPublishedEvidence(process.cwd(), snapshot) : {receipts: new Map(), active: null, fallbackIds: new Set()}
  const localizedEvidence = site === 'zh-CN' ? localizedPublishedEvidence(process.cwd(), snapshot) : {receipts: new Map(), active: null, fallbackIds: new Set()}
  const fallbackIds = site === 'zh-CN'
    ? localizedEvidence.fallbackIds
    : new Set([...evidence.fallbackIds, ...cloudEvidence.fallbackIds])
  assertSourceCompleteness({
    sharedReceiptsByRecordId: evidence.receipts,
    cloudReceiptsByPageUrl: cloudEvidence.receipts,
    localizedReceiptsByPageUrl: localizedEvidence.receipts,
    authenticatedFallbackIds: fallbackIds,
    manual: 'guides', buildEnv: 'uat', rootToken: config.rootToken,
    sourceDir: config.sourceDir, snapshot,
  })
  let mediaManifest = null
  if (isGitToc) {
    try {
      mediaManifest = loadJson(config.mediaManifestPath)
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  } else {
    mediaManifest = loadJson(config.mediaManifestPath)
  }
  if (mediaManifest !== null) {
    if (mediaManifest.schemaVersion !== 1) throw new Error('Invalid guides media manifest schema')
    validateEntries(mediaManifest.entries)
    assertMediaCoverage(
      mediaManifest.entries,
      collectMediaReferences(config.sourceDir, sourceFilesForSnapshot(config.sourceDir, {...snapshot, records: snapshot.records.filter(record => !fallbackIds.has(record.record_id))})),
    )
  }
  return config.targets.map(target => {
    const baseSidebar = effectiveLoadSidebar(target.sidebarPath)
    const extraItems = isGitToc && Array.isArray(target.optionalSidebarPaths)
      ? target.optionalSidebarPaths.flatMap(extraPath => loadOptionalContractSidebar(extraPath, effectiveLoadSidebar, useDefaultSidebarLoader))
      : []
    const sidebar = extraItems.length > 0 ? [...baseSidebar, ...extraItems] : baseSidebar
    return validateGuidesSourceContract({
      snapshot,
      site,
      target: target.target,
      outputDir: target.outputDir,
      activeState: site === 'zh-CN' ? localizedEvidence.active : evidence.active,
      cloudActiveState: site === 'en' ? cloudEvidence.active : null,
      sidebar,
    })
  })
}

if (require.main === module) {
  try {
    const argv = process.argv.slice(2)
    if ((argv.length !== 2 && argv.length !== 4) || argv[0] !== '--site' || (argv.length === 4 && argv[2] !== '--snapshot')) {
      throw new Error('Usage: validate-guides-source-contract.js --site <en|zh-CN> [--snapshot <path>]')
    }
    const config = sourceContractConfig(argv[1])
    if (argv.length === 4) config.snapshotPath = argv[3]
    const results = validateGuidesSourceSite({
      site: argv[1],
      config,
      loadSidebar(file) {
        delete require.cache[require.resolve(path.resolve(file))]
        return require(path.resolve(file))
      },
    })
    console.log(`[guides-source-contract] ${argv[1]}: ${results.reduce((sum, result) => sum + result.checkedRecords, 0)} records checked`)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}

module.exports = { collectGeneratedDocsByToken, collectSidebarEntries, sourceContractConfig, validateGuidesSourceContract, validateGuidesSourceSite }
