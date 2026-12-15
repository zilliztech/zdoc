#!/usr/bin/env node
'use strict'

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { loadTypeScript } = require('../lib/load-typescript')
const cloudBundle = require('../../packages/docs-tooling/src/lark/cloudPageBundle')
const sharedRouting = require('../../packages/docs-tooling/src/lark/sharedPageRouting')
const { hashSnapshot } = require('../../packages/docs-tooling/src/lark/sourceCompleteness')
const { guidesCanonicalIsPublishable, guidesRecordChannel } = require('../../packages/docs-tooling/src/lark/guidesBaseRecordSemantics')

const cloudSourceState = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/core/handoff/source-state.ts'))
const cloudRoutingCore = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/core/handoff/routing.ts'))
const cloudReceipt = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/core/handoff/receipt.ts'))
const cloudRoutingAdapter = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/adapters/handoff/routing.ts'))
const cloudFetchBuild = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/adapters/handoff/fetch-build.ts'))
const { buildZdocSiteIndex } = loadTypeScript(path.resolve(__dirname, '../../packages/docs-tooling/src/cloud-docs/adapters/zdoc-site-index.ts'))

const CLOUD_BUNDLE_ROOT = cloudBundle.ROOT
const EFFECTIVE_SNAPSHOT_PATH = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-effective.json'
const SHARED_PUBLICATION_AUTHORITY_PATH = 'generated/en/manifests/shared-pages/guides/_publication.json'
const PUBLICATION_VOLATILE_KEYS = ['generated_at', 'targets_built', 'source_branch', 'publish_url', 'link_check_remote']
const SHA256_RE = /^[0-9a-f]{64}$/
const SHA40_RE = /^[0-9a-f]{40}$/

function stripPublicationVolatile(snapshot) {
  const copy = structuredClone(snapshot)
  for (const key of PUBLICATION_VOLATILE_KEYS) delete copy[key]
  return copy
}

function rebindSharedPublicationAuthority(workspace, previousSnapshot, nextSnapshot) {
  const authorityPath = path.join(workspace, SHARED_PUBLICATION_AUTHORITY_PATH)
  if (!fs.existsSync(authorityPath)) return false
  const prevHash = hashSnapshot(previousSnapshot)
  const nextHash = hashSnapshot(nextSnapshot)
  if (prevHash === nextHash) return false
  const authority = readJson(authorityPath)
  if (authority?.schema_version !== 1 || authority.effective_sha256 !== prevHash) return false
  authority.effective_sha256 = nextHash
  writeAtomic(authorityPath, `${JSON.stringify(authority, null, 2)}\n`)
  return true
}

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function writeAtomic(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const temp = `${filePath}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(temp, content)
  fs.renameSync(temp, filePath)
}

function computeSiblingPositions(navigationRecords = []) {
  const byParent = new Map()
  for (const row of navigationRecords) {
    if (!row?.record_id) continue
    const parentKey = (Array.isArray(row.parent_record_ids) && row.parent_record_ids[0])
      ? `${row.table_id || ''}:${row.parent_record_ids[0]}`
      : `${row.table_id || ''}:root`
    if (!byParent.has(parentKey)) byParent.set(parentKey, [])
    byParent.get(parentKey).push(row)
  }
  const positions = new Map()
  for (const siblings of byParent.values()) {
    const ordered = [...siblings].sort((a, b) =>
      Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.record_id).localeCompare(String(b.record_id)),
    )
    ordered.forEach((row, index) => {
      positions.set(row.record_id, index + 1)
    })
  }
  return positions
}

function buildNavigationMap({ records, navigationRecords, pageUrlByRecordId }) {
  const positions = computeSiblingPositions(navigationRecords)
  const navById = new Map((navigationRecords || []).map(row => [row.record_id, row]))
  const map = new Map()
  for (const record of records || []) {
    if (record.source_kind !== 'cloud-page') continue
    const nav = navById.get(record.record_id) || record
    const pageUrl = record.cloud_page?.page_url || record.page_url || pageUrlByRecordId.get(record.record_id)
    if (!pageUrl) continue
    const parentId = Array.isArray(nav.parent_record_ids) ? nav.parent_record_ids[0] : null
    const parentPageUrl = parentId ? (pageUrlByRecordId.get(parentId) || null) : null
    map.set(pageUrl, {
      record_id: record.record_id,
      title: nav.title || record.title || null,
      slug: nav.slug || record.slug || null,
      sidebar_label: nav.labels || record.labels || nav.title || record.title || null,
      sidebar_position: positions.get(record.record_id) ?? 1,
      channel: record.release_channel || guidesRecordChannel(nav),
      parent_page_url: parentPageUrl,
    })
  }
  return map
}

function tryReuseBaselinePage({ baselineRoot, baselineActiveEntry, previousRecord, pageId, pageUrl, publish, inputsSha256 }) {
  if (!baselineRoot || !baselineActiveEntry || !previousRecord) return null
  if (previousRecord.cloud_page?.inputs_sha256 !== inputsSha256) return null
  let receipt
  try {
    receipt = cloudRoutingAdapter.readCloudReceipt(baselineRoot, pageId, publish)
  } catch {
    return null
  }
  const outputs = []
  for (const out of receipt.outputs || []) {
    const abs = path.resolve(baselineRoot, out.path)
    let stat
    try {
      stat = fs.lstatSync(abs)
    } catch {
      return null
    }
    if (!stat.isFile() || stat.isSymbolicLink()) return null
    const bytes = fs.readFileSync(abs)
    if (sha256(bytes) !== out.sha256) return null
    outputs.push({ manual: out.manual, path: out.path, bytes, sha256: out.sha256 })
  }
  return {
    receipt,
    receiptBytes: fs.readFileSync(path.resolve(baselineRoot, cloudReceipt.cloudReceiptPath(pageId))),
    outputs,
    anchors: baselineActiveEntry.anchors || {},
  }
}

function tryLoadBaselineFallback({ baselineRoot, baselineActiveEntry, pageId }) {
  if (!baselineRoot || !baselineActiveEntry) return null
  let receipt
  try {
    receipt = cloudRoutingAdapter.readCloudReceipt(baselineRoot, baselineActiveEntry.page || pageId)
  } catch {
    return null
  }
  const outputs = []
  for (const out of receipt.outputs || []) {
    const abs = path.resolve(baselineRoot, out.path)
    let stat
    try {
      stat = fs.lstatSync(abs)
    } catch {
      return null
    }
    if (!stat.isFile() || stat.isSymbolicLink()) return null
    const bytes = fs.readFileSync(abs)
    if (sha256(bytes) !== out.sha256) return null
    outputs.push({ manual: out.manual, path: out.path, bytes, sha256: out.sha256 })
  }
  if (outputs.length === 0) return null
  return {
    receipt,
    receiptBytes: fs.readFileSync(path.resolve(baselineRoot, cloudReceipt.cloudReceiptPath(receipt.page_id))),
    outputs,
    active: baselineActiveEntry,
  }
}

async function generateCloudSources({
  workspace,
  baselineRoot,
  masterSha,
  devBaselineSha = null,
  snapshotPath,
  previousSnapshotPath = null,
  outDir = path.join(workspace, CLOUD_BUNDLE_ROOT),
  runId = 'local',
  buildPageFn = cloudFetchBuild.buildCloudFetchPage,
  siteIndex = null,
  forceRebuild = false,
}) {
  if (!SHA40_RE.test(String(masterSha || ''))) {
    throw new Error(`guides-cloud-sources requires full 40-char masterSha: ${String(masterSha)}`)
  }
  const candidate = readJson(snapshotPath)
  const previousSnapshot = previousSnapshotPath && fs.existsSync(previousSnapshotPath)
    ? readJson(previousSnapshotPath)
    : null
  const baselineActive = cloudRoutingAdapter.readCloudActiveState(baselineRoot) || {
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    pages: [],
  }
  const baselineActiveByUrl = new Map(baselineActive.pages.map(page => [page.page_url, page]))
  const derivedUrls = sharedRouting.deriveEnPageUrls([
    ...(candidate.navigation_records || []),
    ...(candidate.records || []),
  ])
  const cloudRecords = (candidate.records || []).filter(record => record.source_kind === 'cloud-page')
  if (cloudRecords.length === 0 && baselineActive.pages.length === 0) {
    fs.rmSync(outDir, { recursive: true, force: true })
    return { skipped: true, outcomes: [], outDir }
  }

  const navMap = buildNavigationMap({
    records: cloudRecords,
    navigationRecords: candidate.navigation_records || [],
    pageUrlByRecordId: derivedUrls,
  })
  const pages = [...new Set(cloudRecords.map(record => record.cloud_page?.page).filter(Boolean))]
  const pinned = cloudRoutingAdapter.computePinnedCloudInputs({
    repositoryRoot: workspace,
    masterCommit: masterSha,
    pages,
  })

  const prevByUrl = new Map()
  for (const prev of previousSnapshot?.records || []) {
    if (prev.source_kind !== 'cloud-page') continue
    const prevUrl = prev.cloud_page?.page_url || prev.page_url
    if (prevUrl) prevByUrl.set(prevUrl, prev)
  }

  const effectiveSiteIndex = cloudRecords.length === 0
    ? null
    : (siteIndex || await buildZdocSiteIndex({
        repositoryRoot: workspace,
        devRoot: baselineRoot || workspace,
        includeSharedDocs: true,
      }))

  fs.rmSync(outDir, { recursive: true, force: true })
  fs.mkdirSync(outDir, { recursive: true })

  const outcomes = []
  const activeEntries = []
  const stageFile = (relBundlePath, bytes) => {
    cloudBundle.safeWriteUnderRoot(outDir, relBundlePath, bytes, 'staged bundle file')
    return { file: relBundlePath, sha256: sha256(bytes) }
  }

  for (const record of cloudRecords) {
    const pageId = record.cloud_page.page
    const pageUrl = record.cloud_page.page_url || derivedUrls.get(record.record_id)
    if (!pageUrl) {
      throw new Error(`Cloud page "${pageId}" (${record.record_id}) is missing normalized page_url`)
    }
    const nav = navMap.get(pageUrl) || {}
    const pinnedInput = pinned.byPageId.get(pageId)
    const baselineEntry = baselineActiveByUrl.get(pageUrl) || null
    const previousRecord = prevByUrl.get(pageUrl) || null

    if (!pinnedInput) {
      const fallback = tryLoadBaselineFallback({ baselineRoot, baselineActiveEntry: baselineEntry, pageId })
      const reason = `OWNERSHIP_CONFIG_MISSING: cloud-docs/guides/pages/${pageId} missing from ${masterSha}`
      if (fallback) {
        const outputs = fallback.outputs.map(out => {
          const staged = stageFile(`files/${out.path}`, out.bytes)
          return { manual: out.manual, path: out.path, file: staged.file, sha256: staged.sha256 }
        })
        const receiptRef = stageFile(`files/${cloudReceipt.cloudReceiptPath(fallback.receipt.page_id)}`, fallback.receiptBytes)
        outcomes.push({
          status: 'fallback',
          page_url: pageUrl,
          page: pageId,
          record_id: record.record_id,
          reason,
          baseline: { active: fallback.active, outputs, receipt: receiptRef },
        })
        activeEntries.push({
          page_url: pageUrl,
          page: fallback.active.page,
          record_id: record.record_id,
          legacy_feishu_doc_token: fallback.active.feishu_doc_token,
          extra_aliases: fallback.active.feishu_aliases,
          anchors: fallback.active.anchors,
          publish: fallback.outputs.map(o => ({
            manual: o.manual,
            path: o.path.replace(/^content\/en\/(?:guides|byoc)\//, '').replace(/\.mdx?$/i, ''),
          })),
        })
      } else {
        outcomes.push({
          status: 'fallback',
          page_url: pageUrl,
          page: pageId,
          record_id: record.record_id,
          reason,
          baseline: { outputs: [] },
        })
      }
      continue
    }

    const isGitTocCandidate = candidate.control_plane_source === 'git-toc'
    let effectivePublish = pinnedInput.publish
    if (isGitTocCandidate) {
      const recordTargets = Array.isArray(record.publish_targets) && record.publish_targets.length > 0
        ? record.publish_targets
        : Array.isArray(record.targets) ? record.targets : []
      const allowedManuals = new Set(
        recordTargets
          .map(target => (target === 'zilliz.paas' ? 'guides-byoc' : target === 'zilliz.saas' ? 'guides' : null))
          .filter(Boolean),
      )
      if (allowedManuals.size > 0) {
        effectivePublish = pinnedInput.publish.filter(entry => allowedManuals.has(entry.manual))
        if (effectivePublish.length === 0) {
          throw new Error(
            `Cloud page "${pageId}" (${record.record_id}) targets (${recordTargets.join(', ')}) do not match any page.yaml publish manual`,
          )
        }
      }
    }
    const effectivePinnedInput = effectivePublish === pinnedInput.publish
      ? pinnedInput
      : { ...pinnedInput, publish: effectivePublish }

    const { inputsSha256 } = cloudRoutingAdapter.computeCloudCacheIdentity({
      page: pageId,
      pageUrl,
      pinnedInput: effectivePinnedInput,
      navigation: {
        title: nav.title,
        slug: nav.slug,
        sidebar_label: nav.sidebar_label,
        sidebar_position: nav.sidebar_position,
        channel: nav.channel,
        parent_page_url: nav.parent_page_url,
      },
    })

    const reused = forceRebuild
      ? null
      : tryReuseBaselinePage({
          baselineRoot,
          baselineActiveEntry: baselineEntry,
          previousRecord,
          pageId,
          pageUrl,
          publish: effectivePublish,
          inputsSha256,
        })

    if (reused) {
      const outputs = reused.outputs.map(out => {
        const staged = stageFile(`files/${out.path}`, out.bytes)
        return { manual: out.manual, path: out.path, file: staged.file, sha256: staged.sha256 }
      })
      const receiptRef = stageFile(`files/${cloudReceipt.cloudReceiptPath(pageId)}`, reused.receiptBytes)
      outcomes.push({
        status: 'reused',
        page_url: pageUrl,
        page: pageId,
        record_id: record.record_id,
        publish: effectivePublish,
        inputs_sha256: inputsSha256,
        outputs,
        receipt: receiptRef,
        anchors: reused.anchors,
      })
      activeEntries.push({
        page_url: pageUrl,
        page: pageId,
        record_id: record.record_id,
        legacy_feishu_doc_token: reused.receipt.legacy_feishu_doc_token || effectivePinnedInput.legacyFeishuDocToken || null,
        anchors: reused.anchors,
        publish: effectivePublish,
      })
      continue
    }

    let buildResult
    try {
      buildResult = await buildPageFn({
        repositoryRoot: workspace,
        devRoot: baselineRoot || workspace,
        pageId,
        pageUrl,
        pinnedInput: effectivePinnedInput,
        configTexts: pinned.configTexts,
        masterSha,
        devCommit: devBaselineSha || undefined,
        channel: nav.channel || 'current',
        navigation: {
          ...(nav.sidebar_label ? { sidebar_label: nav.sidebar_label } : {}),
          ...(nav.sidebar_position !== undefined ? { sidebar_position: nav.sidebar_position } : {}),
        },
        siteIndex: effectiveSiteIndex,
      })
    } catch (error) {
      buildResult = { ok: false, pageId, pageUrl, errors: [], message: error.message }
    }

    if (buildResult.ok) {
      const outputs = buildResult.outputs.map(out => {
        const staged = stageFile(`files/${out.devOutputPath}`, Buffer.from(out.mdx, 'utf8'))
        return { manual: out.manual, path: out.devOutputPath, file: staged.file, sha256: staged.sha256 }
      })
      const receiptBytes = Buffer.from(`${JSON.stringify(buildResult.receipt, null, 2)}\n`, 'utf8')
      const receiptRef = stageFile(`files/${cloudReceipt.cloudReceiptPath(pageId)}`, receiptBytes)
      outcomes.push({
        status: 'success',
        page_url: pageUrl,
        page: pageId,
        record_id: record.record_id,
        publish: effectivePublish,
        inputs_sha256: inputsSha256,
        outputs,
        receipt: receiptRef,
        anchors: buildResult.anchors || {},
      })
      activeEntries.push({
        page_url: pageUrl,
        page: pageId,
        record_id: record.record_id,
        legacy_feishu_doc_token: buildResult.receipt.legacy_feishu_doc_token || effectivePinnedInput.legacyFeishuDocToken || null,
        anchors: buildResult.anchors || {},
        publish: effectivePublish,
      })
    } else {
      const fallback = tryLoadBaselineFallback({ baselineRoot, baselineActiveEntry: baselineEntry, pageId })
      if (fallback) {
        const outputs = fallback.outputs.map(out => {
          const staged = stageFile(`files/${out.path}`, out.bytes)
          return { manual: out.manual, path: out.path, file: staged.file, sha256: staged.sha256 }
        })
        const receiptRef = stageFile(`files/${cloudReceipt.cloudReceiptPath(fallback.receipt.page_id)}`, fallback.receiptBytes)
        outcomes.push({
          status: 'fallback',
          page_url: pageUrl,
          page: pageId,
          record_id: record.record_id,
          reason: buildResult.message || 'Cloud page build failed',
          baseline: { active: fallback.active, outputs, receipt: receiptRef },
        })
        activeEntries.push({
          page_url: pageUrl,
          page: fallback.active.page,
          record_id: record.record_id,
          legacy_feishu_doc_token: fallback.active.feishu_doc_token,
          extra_aliases: fallback.active.feishu_aliases,
          anchors: fallback.active.anchors,
          publish: fallback.outputs.map(o => ({
            manual: o.manual,
            path: o.path.replace(/^content\/en\/(?:guides|byoc)\//, '').replace(/\.mdx?$/i, ''),
          })),
        })
      } else {
        outcomes.push({
          status: 'fallback',
          page_url: pageUrl,
          page: pageId,
          record_id: record.record_id,
          reason: buildResult.message || 'Cloud page build failed',
          baseline: { outputs: [] },
        })
      }
    }
  }

  const effectiveActive = cloudRoutingCore.computeNextCloudActiveRegistry({
    previousActive: baselineActive,
    previousRecords: previousSnapshot?.records || [],
    entries: activeEntries,
  })

  const bundle = {
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    run_id: String(runId),
    master_sha: masterSha,
    dev_baseline_commit: devBaselineSha || null,
    cache_eligible: outcomes.every(outcome => outcome.status !== 'fallback'),
    baseline_active: baselineActive,
    effective_active: effectiveActive,
    preparation: {
      previous_snapshot: previousSnapshot,
    },
    outcomes,
  }
  writeAtomic(path.join(outDir, 'bundle.json'), `${JSON.stringify(bundle, null, 2)}\n`)
  return { skipped: false, bundle, outDir }
}

function loadCloudBundle(bundleRoot, expected = {}) {
  return cloudBundle.loadBundle(bundleRoot, expected)
}

function validateCloudPayload(payloadBytes, { masterSha, devBaselineSha } = {}) {
  const prefix = `${CLOUD_BUNDLE_ROOT}/`
  const bundleKey = `${prefix}bundle.json`
  if (!payloadBytes.has(bundleKey)) return null
  const bundle = JSON.parse(payloadBytes.get(bundleKey).toString('utf8'))
  if (bundle.schema_version !== 1 || bundle.locale !== 'en' || bundle.group !== 'guides') {
    throw new Error('Invalid cloud stage bundle identity')
  }
  if (masterSha && bundle.master_sha !== masterSha) {
    throw new Error(`Cloud stage bundle master SHA mismatch: expected ${masterSha}, got ${bundle.master_sha}`)
  }
  if (devBaselineSha && bundle.dev_baseline_commit !== devBaselineSha) {
    throw new Error(`Cloud stage bundle dev baseline SHA mismatch: expected ${devBaselineSha}, got ${bundle.dev_baseline_commit}`)
  }
  const verifyRef = (ref, label) => {
    const fullKey = `${prefix}${ref.file}`
    const bytes = payloadBytes.get(fullKey)
    if (!bytes) throw new Error(`Cloud stage payload missing ${label}: ${fullKey}`)
    if (sha256(bytes) !== ref.sha256) throw new Error(`Cloud stage payload digest mismatch: ${fullKey}`)
    return bytes
  }
  for (const outcome of bundle.outcomes || []) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      for (const out of outcome.outputs || []) {
        cloudBundle.assertAllowedCloudOutputPath(out.path, 'stage output')
        verifyRef(out, 'output')
      }
      const receiptBytes = verifyRef(outcome.receipt, 'receipt')
      cloudReceipt.validateCloudHandoffReceipt(JSON.parse(receiptBytes.toString('utf8')), outcome.page, outcome.publish)
    } else if (outcome.status === 'fallback') {
      for (const out of outcome.baseline?.outputs || []) {
        cloudBundle.assertAllowedCloudOutputPath(out.path, 'stage fallback output')
        verifyRef(out, 'fallback output')
      }
      if (outcome.baseline?.receipt) {
        const receiptBytes = verifyRef(outcome.baseline.receipt, 'fallback receipt')
        cloudReceipt.validateCloudHandoffReceipt(JSON.parse(receiptBytes.toString('utf8')))
      }
    } else {
      throw new Error(`Unknown cloud stage outcome status: ${String(outcome.status)}`)
    }
  }
  return bundle
}

function effectiveCloudSnapshot(candidate, handoff) {
  if (!handoff) return structuredClone(candidate)
  const snapshot = structuredClone(candidate)
  const previous = handoff.bundle?.preparation?.previous_snapshot || null
  const derivedCandidateUrls = sharedRouting.deriveEnPageUrls([
    ...(snapshot.navigation_records || []),
    ...(snapshot.records || []),
  ])
  const derivedPrevUrls = previous
    ? sharedRouting.deriveEnPageUrls([...(previous.navigation_records || []), ...(previous.records || [])])
    : new Map()

  const recordUrl = (row, fallbackMap) =>
    row?.cloud_page?.page_url || row?.page_url || (row?.record_id && fallbackMap.get(row.record_id)) || null

  let navChanged = false
  for (const outcome of handoff.bundle?.outcomes || []) {
    const matchIndex = (snapshot.records || []).findIndex(
      row => row.source_kind === 'cloud-page' && (recordUrl(row, derivedCandidateUrls) === outcome.page_url || row.record_id === outcome.record_id),
    )
    if (outcome.status === 'success' || outcome.status === 'reused') {
      if (matchIndex >= 0) {
        const rec = snapshot.records[matchIndex]
        rec.output_paths = outcome.outputs.map(out => out.path).sort()
        rec.publish_targets = [...new Set(outcome.outputs.map(out => (out.manual === 'guides-byoc' ? 'zilliz.paas' : 'zilliz.saas')))].sort()
        if (snapshot.control_plane_source === 'git-toc') {
          rec.targets = [...rec.publish_targets]
        }
        if (rec.cloud_page) {
          if (outcome.inputs_sha256) rec.cloud_page.inputs_sha256 = outcome.inputs_sha256
          if (Array.isArray(outcome.publish) && outcome.publish.length > 0) {
            rec.cloud_page.publish = outcome.publish.map(entry => ({ manual: entry.manual, path: entry.path }))
          }
        }
        if (Array.isArray(snapshot.navigation_records)) {
          for (const navRow of snapshot.navigation_records) {
            if (navRow?.source_kind !== 'cloud-page' && !navRow?.cloud_page && navRow?.record_id !== outcome.record_id) continue
            if (recordUrl(navRow, derivedCandidateUrls) === outcome.page_url || navRow.record_id === outcome.record_id) {
              if (snapshot.control_plane_source === 'git-toc') {
                navRow.targets = [...rec.publish_targets]
              }
              if (navRow.cloud_page) {
                if (outcome.inputs_sha256) navRow.cloud_page.inputs_sha256 = outcome.inputs_sha256
                if (Array.isArray(outcome.publish) && outcome.publish.length > 0) {
                  navRow.cloud_page.publish = outcome.publish.map(entry => ({ manual: entry.manual, path: entry.path }))
                }
              }
            }
          }
        }
      }
      continue
    }
    if (outcome.status === 'fallback') {
      if (matchIndex >= 0) {
        snapshot.records.splice(matchIndex, 1)
      }
      const navIdx = (snapshot.navigation_records || []).findIndex(
        row => row.record_id === outcome.record_id || recordUrl(row, derivedCandidateUrls) === outcome.page_url,
      )
      if (navIdx >= 0) {
        snapshot.navigation_records.splice(navIdx, 1)
        navChanged = true
      }

      if (outcome.baseline?.outputs?.length > 0 && previous) {
        const oldRec = (previous.records || []).find(
          row => recordUrl(row, derivedPrevUrls) === outcome.page_url || row.record_id === outcome.record_id,
        )
        const oldNav = (previous.navigation_records || []).find(
          row => recordUrl(row, derivedPrevUrls) === outcome.page_url || row.record_id === outcome.record_id,
        )
        if (oldRec) snapshot.records.push(structuredClone(oldRec))
        if (oldNav) {
          snapshot.navigation_records.push(structuredClone(oldNav))
          navChanged = true
        }
      }
    }
  }
  if (navChanged) {
    if (Array.isArray(snapshot.records)) {
      snapshot.records.sort((a, b) => String(a.record_id).localeCompare(String(b.record_id)))
    }
    if (Array.isArray(snapshot.navigation_records)) {
      snapshot.navigation_records.sort((a, b) =>
        String(a.table_id).localeCompare(String(b.table_id))
        || Number(a.order ?? 0) - Number(b.order ?? 0)
        || String(a.record_id).localeCompare(String(b.record_id)),
      )
      if (snapshot.table_digests && typeof snapshot.table_digests === 'object') {
        snapshot.table_digests = Object.fromEntries(
          [...new Set(snapshot.navigation_records.map(row => row.table_id))]
            .sort()
            .map(id => [id, sha256(JSON.stringify(snapshot.navigation_records.filter(row => row.table_id === id)))]),
        )
      }
    }
  }
  if (
    typeof previous?.generated_at === 'string' &&
    hashSnapshot(stripPublicationVolatile(snapshot)) === hashSnapshot(stripPublicationVolatile(previous))
  ) {
    snapshot.generated_at = previous.generated_at
  }
  return snapshot
}

function stageCloudOutputs({ workspace, bundleDir = path.join(workspace, CLOUD_BUNDLE_ROOT), masterSha, devBaselineSha }) {
  if (!fs.existsSync(bundleDir)) return { staged: [], removed: [] }
  const handoff = loadCloudBundle(bundleDir, { masterSha, devBaselineSha })
  const staged = []
  const removed = []
  const activeOutputs = new Set()
  const canonicalWorkspace = fs.realpathSync(path.resolve(workspace))
  const stageIntoManualTree = (out, bytes, label) => {
    cloudBundle.assertAllowedCloudOutputPath(out.path, label)
    const manualStage = out.manual === 'guides-byoc' ? 'guides-byoc' : 'guides'
    const stagedPath = path.posix.join('tmp/docs-tooling/en', manualStage, out.path)
    cloudBundle.safeWriteUnderRoot(workspace, stagedPath, bytes, label)
    activeOutputs.add(out.path)
    staged.push(stagedPath)
  }
  for (const outcome of handoff.bundle.outcomes || []) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      for (const out of outcome.outputs || []) {
        stageIntoManualTree(out, handoff.files.get(out.file), 'staged cloud output')
      }
      continue
    }
    if (outcome.status === 'fallback' && outcome.baseline?.outputs?.length > 0) {
      for (const out of outcome.baseline.outputs) {
        stageIntoManualTree(out, handoff.files.get(out.file), 'staged cloud fallback output')
      }
    }
  }
  // Prune superseded/moved/dropped baseline outputs from the stage so stale files
  // cannot leak into publication or fail coverage validation when table_count == 0.
  for (const prev of handoff.bundle.baseline_active?.pages || []) {
    for (const out of prev.outputs || []) {
      const diskPath = cloudReceipt.devOutputPathForTarget(out.manual, out.path)
      if (activeOutputs.has(diskPath)) continue
      cloudBundle.assertAllowedCloudOutputPath(diskPath, 'superseded cloud stage output')
      const manualStage = out.manual === 'guides-byoc' ? 'guides-byoc' : 'guides'
      const stagedPath = path.posix.join('tmp/docs-tooling/en', manualStage, diskPath)
      const targetAbs = path.resolve(canonicalWorkspace, stagedPath)
      if (!targetAbs.startsWith(`${canonicalWorkspace}${path.sep}`)) {
        throw new Error(`Superseded cloud stage path escapes workspace: ${stagedPath}`)
      }
      if (fs.existsSync(targetAbs)) {
        const stat = fs.lstatSync(targetAbs)
        if (stat.isSymbolicLink() || !stat.isFile()) {
          throw new Error(`Superseded cloud stage path must be a regular file: ${stagedPath}`)
        }
        fs.rmSync(targetAbs, { force: true })
        removed.push(stagedPath)
      }
    }
  }
  return { staged: [...new Set(staged)].sort(), removed: [...new Set(removed)].sort() }
}

function stageCloudFallbacks(options) {
  return stageCloudOutputs(options)
}

function finalizeCloudPublication({ workspace, bundleDir = path.join(workspace, CLOUD_BUNDLE_ROOT), candidatePath = null, masterSha, devBaselineSha }) {
  if (!fs.existsSync(bundleDir)) return { written: [], removed: [] }
  const handoff = loadCloudBundle(bundleDir, { masterSha, devBaselineSha })
  const baselineActive = handoff.bundle.baseline_active || { schema_version: 1, locale: 'en', group: 'guides', pages: [] }
  const effectiveActive = handoff.bundle.effective_active || { schema_version: 1, locale: 'en', group: 'guides', pages: [] }

  const activeOutputs = new Set()
  const activePages = new Set()
  const publicationPages = []
  const written = []

  for (const outcome of handoff.bundle.outcomes || []) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      for (const out of outcome.outputs) {
        cloudBundle.assertAllowedCloudOutputPath(out.path, 'final output')
        cloudBundle.safeWriteUnderRoot(workspace, out.path, handoff.files.get(out.file), 'cloud final output')
        activeOutputs.add(out.path)
        written.push(out.path)
      }
      const receiptPath = cloudReceipt.cloudReceiptPath(outcome.page)
      cloudBundle.safeWriteUnderRoot(workspace, receiptPath, handoff.files.get(outcome.receipt.file), 'cloud final receipt')
      activePages.add(outcome.page)
      publicationPages.push({
        page_url: outcome.page_url,
        page: outcome.page,
        status: 'published',
        record: receiptPath,
        outputs: outcome.outputs.map(o => ({ manual: o.manual, path: o.path, sha256: o.sha256 })),
        ...(outcome.inputs_sha256 ? { inputs_sha256: outcome.inputs_sha256 } : {}),
      })
    } else if (outcome.status === 'fallback' && outcome.baseline?.outputs?.length > 0) {
      const page = outcome.baseline.active?.page || outcome.page
      for (const out of outcome.baseline.outputs) {
        cloudBundle.assertAllowedCloudOutputPath(out.path, 'final fallback output')
        cloudBundle.safeWriteUnderRoot(workspace, out.path, handoff.files.get(out.file), 'cloud fallback output')
        activeOutputs.add(out.path)
        written.push(out.path)
      }
      const receiptPath = cloudReceipt.cloudReceiptPath(page)
      if (outcome.baseline.receipt) {
        cloudBundle.safeWriteUnderRoot(workspace, receiptPath, handoff.files.get(outcome.baseline.receipt.file), 'cloud fallback receipt')
      }
      activePages.add(page)
      publicationPages.push({
        page_url: outcome.page_url,
        page,
        status: 'fallback',
        record: receiptPath,
        outputs: outcome.baseline.outputs.map(o => ({ manual: o.manual, path: o.path, sha256: o.sha256 })),
        ...(outcome.reason ? { reason: outcome.reason } : {}),
      })
    }
  }

  // Clean up outputs or receipts from pages that moved or were deactivated.
  const removed = []
  for (const prev of baselineActive.pages || []) {
    for (const out of prev.outputs || []) {
      const diskPath = cloudReceipt.devOutputPathForTarget(out.manual, out.path)
      if (!activeOutputs.has(diskPath)) {
        const abs = path.resolve(workspace, diskPath)
        if (fs.existsSync(abs) && !fs.lstatSync(abs).isSymbolicLink()) {
          fs.rmSync(abs, { force: true })
          removed.push(diskPath)
        }
      }
    }
    if (!activePages.has(prev.page)) {
      const receiptAbs = path.resolve(workspace, cloudReceipt.cloudReceiptPath(prev.page))
      if (fs.existsSync(receiptAbs) && !fs.lstatSync(receiptAbs).isSymbolicLink()) {
        fs.rmSync(receiptAbs, { force: true })
        removed.push(cloudReceipt.cloudReceiptPath(prev.page))
      }
    }
  }

  cloudBundle.safeWriteUnderRoot(
    workspace,
    cloudReceipt.cloudActiveStatePath(),
    Buffer.from(`${JSON.stringify(cloudSourceState.validateActiveCloudRegistry(effectiveActive), null, 2)}\n`, 'utf8'),
    'cloud active registry',
  )
  const publication = cloudReceipt.validateCloudPublicationAuthority({
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    master_commit: masterSha || handoff.bundle.master_sha,
    dev_baseline_commit: devBaselineSha || handoff.bundle.dev_baseline_commit || null,
    cache_eligible: Boolean(handoff.bundle.cache_eligible),
    pages: publicationPages,
  })
  cloudBundle.safeWriteUnderRoot(
    workspace,
    cloudReceipt.cloudPublicationPath(),
    Buffer.from(`${JSON.stringify(publication, null, 2)}\n`, 'utf8'),
    'cloud publication authority',
  )

  const effectivePath = path.join(workspace, EFFECTIVE_SNAPSHOT_PATH)
  const basePath = fs.existsSync(effectivePath)
    ? effectivePath
    : (candidatePath && fs.existsSync(candidatePath) ? candidatePath : null)
  let effectiveSnapshot = null
  if (basePath) {
    const base = readJson(basePath)
    effectiveSnapshot = effectiveCloudSnapshot(base, handoff)
    writeAtomic(effectivePath, `${JSON.stringify(effectiveSnapshot, null, 2)}\n`)
    rebindSharedPublicationAuthority(workspace, base, effectiveSnapshot)
  }

  return { written, removed, publication, active: effectiveActive, effectiveSnapshot }
}

function promoteCloudSnapshot({
  workspace,
  bundleDir = path.join(workspace, CLOUD_BUNDLE_ROOT),
  candidatePath,
  outputPath,
  sourceBranch = null,
  masterSha = null,
  devBaselineSha = null,
}) {
  const handoff = loadCloudBundle(bundleDir, { masterSha, devBaselineSha })
  const effectivePath = path.join(workspace, EFFECTIVE_SNAPSHOT_PATH)
  const basePath = outputPath && fs.existsSync(outputPath)
    ? outputPath
    : (fs.existsSync(effectivePath) ? effectivePath : candidatePath)
  const base = readJson(basePath)
  const effective = effectiveCloudSnapshot(base, handoff)
  effective.targets_built = ['zilliz.saas', 'zilliz.paas']
  if (sourceBranch) effective.source_branch = sourceBranch
  writeAtomic(outputPath, `${JSON.stringify(effective, null, 2)}\n`)
  rebindSharedPublicationAuthority(workspace, base, effective)
  return effective
}

function validateCloudPublication({ workspace, snapshotPath }) {
  const snapshot = readJson(snapshotPath)
  const cloudRecords = (snapshot.records || []).filter(record => record.source_kind === 'cloud-page')
  const authority = cloudRoutingAdapter.readCloudPublicationAuthority(workspace)
  if (!authority && cloudRecords.length === 0) return { pages: 0, cache_eligible: true }
  if (!authority) throw new Error('Missing cloud publication authority: generated/en/manifests/cloud-pages/guides/_publication.json')
  const active = cloudRoutingAdapter.readCloudActiveState(workspace)
  const activeByUrl = new Map((active?.pages || []).map(p => [p.page_url, p]))
  for (const page of authority.pages || []) {
    if (!activeByUrl.has(page.page_url)) {
      throw new Error(`Cloud publication page "${page.page_url}" missing from active.json`)
    }
    const receipt = cloudRoutingAdapter.readCloudReceipt(workspace, page.page)
    for (const out of page.outputs || []) {
      cloudReceipt.assertAllowedCloudGuidesOutputPath(out.path, 'cloud publication output')
      const abs = path.resolve(workspace, out.path)
      const stat = fs.lstatSync(abs)
      if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`Cloud output must be a regular file: ${out.path}`)
      if (sha256(fs.readFileSync(abs)) !== out.sha256) throw new Error(`Cloud output digest mismatch: ${out.path}`)
      const recOut = receipt.outputs.find(r => r.manual === out.manual && r.path === out.path)
      if (!recOut || recOut.sha256 !== out.sha256) throw new Error(`Cloud receipt digest mismatch for ${out.path}`)
    }
  }
  return { pages: authority.pages.length, cache_eligible: authority.cache_eligible }
}

function parseArgs(argv) {
  const args = {}
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index]
    if (!flag?.startsWith('--')) throw new Error(`Invalid arguments near ${flag || ''}`)
    const key = flag.slice(2)
    if (Object.hasOwn(args, key)) throw new Error(`Duplicate argument: ${flag}`)
    const next = argv[index + 1]
    if (key === 'force-rebuild' && (next === undefined || next.startsWith('--'))) {
      args[key] = 'true'
      continue
    }
    if (next === undefined) throw new Error(`Invalid arguments near ${flag || ''}`)
    args[key] = next
    index += 1
  }
  return args
}

async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv)
  const operation = args.operation
  const workspace = path.resolve(args.workspace || process.cwd())
  if (operation === 'generate') {
    const result = await generateCloudSources({
      workspace,
      baselineRoot: path.resolve(args.baseline || workspace),
      masterSha: args['master-sha'],
      devBaselineSha: args['dev-baseline-sha'] || null,
      snapshotPath: path.resolve(workspace, args.snapshot),
      previousSnapshotPath: args['previous-snapshot'] ? path.resolve(workspace, args['previous-snapshot']) : null,
      outDir: path.resolve(workspace, args.out || CLOUD_BUNDLE_ROOT),
      runId: args['run-id'] || 'local',
      forceRebuild: args['force-rebuild'] === 'true' || args['force-rebuild'] === true,
    })
    process.stdout.write(`${JSON.stringify({ skipped: result.skipped, outcomes: (result.bundle?.outcomes || []).length })}\n`)
    return result
  }
  if (operation === 'stage') {
    const result = stageCloudOutputs({
      workspace,
      bundleDir: path.resolve(workspace, args.bundle || CLOUD_BUNDLE_ROOT),
      masterSha: args['master-sha'],
      devBaselineSha: args['dev-baseline-sha'] || null,
    })
    process.stdout.write(`${JSON.stringify(result)}\n`)
    return result
  }
  if (operation === 'finalize') {
    const result = finalizeCloudPublication({
      workspace,
      bundleDir: path.resolve(workspace, args.bundle || CLOUD_BUNDLE_ROOT),
      candidatePath: args.candidate ? path.resolve(workspace, args.candidate) : null,
      masterSha: args['master-sha'],
      devBaselineSha: args['dev-baseline-sha'] || null,
    })
    process.stdout.write(`${JSON.stringify({ written: result.written.length, removed: result.removed.length, cache_eligible: result.publication?.cache_eligible ?? true })}\n`)
    return result
  }
  if (operation === 'promote') {
    const result = promoteCloudSnapshot({
      workspace,
      bundleDir: path.resolve(workspace, args.bundle || CLOUD_BUNDLE_ROOT),
      candidatePath: args.candidate ? path.resolve(workspace, args.candidate) : null,
      outputPath: path.resolve(workspace, args.output),
      sourceBranch: args['source-branch'] || null,
      masterSha: args['master-sha'] || null,
      devBaselineSha: args['dev-baseline-sha'] || null,
    })
    process.stdout.write(`${JSON.stringify({ records: result.records.length })}\n`)
    return result
  }
  if (operation === 'validate') {
    const result = validateCloudPublication({
      workspace,
      snapshotPath: path.resolve(workspace, args.snapshot),
    })
    process.stdout.write(`${JSON.stringify(result)}\n`)
    return result
  }
  throw new Error(`Unknown guides-cloud-sources operation: ${String(operation)}`)
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}

module.exports = {
  CLOUD_BUNDLE_ROOT,
  generateCloudSources,
  loadCloudBundle,
  validateCloudPayload,
  effectiveCloudSnapshot,
  stageCloudOutputs,
  stageCloudFallbacks,
  finalizeCloudPublication,
  promoteCloudSnapshot,
  validateCloudPublication,
  buildNavigationMap,
}
