#!/usr/bin/env node
'use strict'

const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const localized = require('../../packages/docs-tooling/src/lark/localizedPageRouting')
const localizedBundle = require('../../packages/docs-tooling/src/lark/localizedPageBundle')
const { guidesRecordChannel } = require('../../packages/docs-tooling/src/lark/guidesBaseRecordSemantics')
const { hashSnapshot } = require('../../packages/docs-tooling/src/lark/sourceCompleteness')
const { promoteCandidateSnapshot, writeSnapshot } = require('../../packages/docs-tooling/src/lark/sourceSnapshot')

const LOCALIZED_BUNDLE_ROOT = localized.LOCALIZED_GUIDES_BUNDLE_ROOT
const LOCALIZED_MANIFEST_DIR = localized.LOCALIZED_GUIDES_MANIFEST_DIR
const LOCALIZED_ACTIVE_PATH = localized.localizedActiveStatePath('zh-CN', 'guides')
const LOCALIZED_EFFECTIVE_SNAPSHOT = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-effective.json'
const LOCALIZED_PUBLICATION_AUTHORITY = `${LOCALIZED_MANIFEST_DIR}/_publication.json`
const ZH_CN_GUIDES_PUBLICATION_MANIFEST = 'generated/zh-CN/manifests/guides-source-publication.json'

const BUNDLE_FILE_LIMIT = 16 * 1024 * 1024
const BUNDLE_TOTAL_LIMIT = 128 * 1024 * 1024

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

function plain(value) {
  if (value == null) return ''
  if (Array.isArray(value)) return plain(value[0])
  if (typeof value === 'object') return plain(value.text ?? value.name ?? value.value ?? value.link ?? value.url)
  return String(value).trim()
}

function safeWriteExclusive(root, relativePath, bytes) {
  if (!localized.safeHandoffPath(relativePath)) {
    throw new Error(`Unsafe localized handoff write path: ${relativePath}`)
  }
  const resolvedRoot = path.resolve(root)
  const target = path.resolve(resolvedRoot, relativePath)
  if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Localized write escapes root: ${relativePath}`)
  }
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, bytes, { flag: 'wx' })
}

function safeWriteAtomic(root, relativePath, bytes) {
  if (!localized.safeHandoffPath(relativePath)) {
    throw new Error(`Unsafe localized workspace path: ${relativePath}`)
  }
  const resolvedRoot = path.resolve(root)
  if (fs.lstatSync(resolvedRoot).isSymbolicLink()) {
    throw new Error(`Localized workspace root must not be a symlink: ${resolvedRoot}`)
  }
  const target = path.resolve(resolvedRoot, relativePath)
  if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Localized write escapes workspace: ${relativePath}`)
  }
  let current = resolvedRoot
  for (const segment of path.posix.dirname(relativePath).split('/').filter(segment => segment && segment !== '.')) {
    current = path.join(current, segment)
    let stat = null
    try { stat = fs.lstatSync(current) } catch (error) { if (error.code !== 'ENOENT') throw error }
    if (stat) {
      if (stat.isSymbolicLink() || !stat.isDirectory()) {
        throw new Error(`Localized write parent must be a real directory: ${current}`)
      }
    } else {
      fs.mkdirSync(current)
    }
  }
  let targetStat = null
  try { targetStat = fs.lstatSync(target) } catch (error) { if (error.code !== 'ENOENT') throw error }
  if (targetStat && (targetStat.isSymbolicLink() || !targetStat.isFile())) {
    throw new Error(`Localized write destination must not be a symlink: ${relativePath}`)
  }
  const temp = `${target}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
  fs.writeFileSync(temp, bytes, { flag: 'wx' })
  fs.renameSync(temp, target)
}

function readRegularBytes(root, relativePath) {
  if (!localized.safeHandoffPath(relativePath)) {
    throw new Error(`Unsafe localized read path: ${relativePath}`)
  }
  const resolvedRoot = path.resolve(root)
  if (fs.lstatSync(resolvedRoot).isSymbolicLink()) {
    throw new Error(`Localized root must not be a symlink: ${resolvedRoot}`)
  }
  const target = path.resolve(resolvedRoot, relativePath)
  if (!target.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error(`Localized read escapes root: ${relativePath}`)
  }
  let current = resolvedRoot
  for (const segment of relativePath.split('/')) {
    current = path.join(current, segment)
    const stat = fs.lstatSync(current)
    if (stat.isSymbolicLink()) {
      throw new Error(`Localized path must not traverse symlinks: ${relativePath}`)
    }
  }
  const stat = fs.lstatSync(target)
  if (!stat.isFile()) {
    throw new Error(`Localized path must be a regular file: ${relativePath}`)
  }
  return fs.readFileSync(target)
}

function ensureEmptyOutputDir(dir) {
  const resolved = path.resolve(dir)
  for (let current = resolved; ; current = path.dirname(current)) {
    if (fs.existsSync(current)) {
      const stat = fs.lstatSync(current)
      if (stat.isSymbolicLink() || !stat.isDirectory()) {
        throw new Error(`Unsafe localized bundle output directory: ${dir}`)
      }
    }
    if (path.dirname(current) === current) break
  }
  if (fs.existsSync(resolved) && fs.readdirSync(resolved).length > 0) {
    throw new Error(`Localized bundle output directory must be empty: ${dir}`)
  }
}

function safeSlugKey(pageUrl) {
  return sha256(pageUrl).slice(0, 16)
}

function extractNavigationFromRecord(record, pageUrl) {
  return localized.extractNavigationFromRecord(record, pageUrl)
}

function resolvePromoteForPage(options, pageUrl, page) {
  const byUrl = options.promoteByPageUrl
  if (byUrl instanceof Map && byUrl.has(pageUrl)) return byUrl.get(pageUrl)
  if (byUrl && typeof byUrl === 'object' && Object.hasOwn(byUrl, pageUrl)) return byUrl[pageUrl]
  const byPage = options.promoteByPage
  if (byPage instanceof Map && byPage.has(page)) return byPage.get(page)
  if (byPage && typeof byPage === 'object' && Object.hasOwn(byPage, page)) return byPage[page]
  return null
}

/**
 * Resolves exact baseline fallback artifacts by `page_url` (NEVER by `record_id`).
 * Preserves last verified `dev` MDX output and receipt verbatim.
 */
function stageBaselineFallbackByPageUrl({ pageUrl, baselineRoot, baselineActive, previousSnapshot, out }) {
  const activeEntry = baselineActive?.pages?.find(entry => entry.page_url === pageUrl) || null
  const key = safeSlugKey(pageUrl)
  let output = null
  let receipt = null

  if (activeEntry) {
    const receiptRel = localized.localizedReceiptPath('zh-CN', 'guides', activeEntry.page)
    const receiptBytes = readRegularBytes(baselineRoot, receiptRel)
    const parsedReceipt = localized.validateLocalizedReceipt(JSON.parse(receiptBytes.toString('utf8')), {
      locale: 'zh-CN',
      group: 'guides',
      page: activeEntry.page,
      page_url: pageUrl,
    })
    const stagedReceiptFile = `fallback/${key}/receipt.json`
    safeWriteExclusive(out, stagedReceiptFile, receiptBytes)
    receipt = { path: receiptRel, file: stagedReceiptFile, sha256: sha256(receiptBytes) }

    if (Array.isArray(parsedReceipt.outputs) && parsedReceipt.outputs.length > 0) {
      const stagedOutputs = []
      for (const entry of parsedReceipt.outputs) {
        const outputBytes = readRegularBytes(baselineRoot, entry.path)
        if (sha256(outputBytes) !== entry.sha256) {
          throw new Error(`Baseline fallback output digest mismatch for "${pageUrl}" (${entry.path})`)
        }
        const stagedOutputFile = `fallback/${key}/${entry.manual}${path.posix.extname(entry.path) || '.md'}`
        safeWriteExclusive(out, stagedOutputFile, outputBytes)
        stagedOutputs.push({
          manual: entry.manual,
          path: entry.path,
          file: stagedOutputFile,
          sha256: entry.sha256,
        })
      }
      output = stagedOutputs.find(item => item.manual === 'guides') ?? stagedOutputs[0]
      return { output, outputs: stagedOutputs, receipt, active: activeEntry }
    }

    const outputRel = parsedReceipt.output.path
    const outputBytes = readRegularBytes(baselineRoot, outputRel)
    if (sha256(outputBytes) !== parsedReceipt.output.sha256) {
      throw new Error(`Baseline fallback output digest mismatch for "${pageUrl}" (${outputRel})`)
    }
    const stagedOutputFile = `fallback/${key}/output${path.posix.extname(outputRel) || '.md'}`
    safeWriteExclusive(out, stagedOutputFile, outputBytes)
    output = { path: outputRel, file: stagedOutputFile, sha256: parsedReceipt.output.sha256 }
    return { output, receipt, active: activeEntry }
  }

  // Pre-activation fallback: if a previous Feishu snapshot record existed for this page_url,
  // retain its output path from baseline if safely inside content/zh-CN/guides/.
  // Real origin/dev snapshots often carry output_paths: []; derive the canonical .md/.mdx
  // path from pageUrl when explicit output_paths are absent.
  const normalizedPrev = localized.normalizePreviousSnapshot(previousSnapshot)
  const prevRecord = (normalizedPrev?.records || []).find(row => {
    const rowUrl = row.localized_page?.page_url || row.page_url || localized.recordPageUrl(row)
    return rowUrl === pageUrl
  })
  const candidatePaths = [
    ...(prevRecord?.output_paths || []).filter(p => localized.isAllowedLocalizedGuidesOutputPath(p)),
    localized.resolveLocalizedGuidesOutputPath(pageUrl, '.md'),
    localized.resolveLocalizedGuidesOutputPath(pageUrl, '.mdx'),
  ]
  const seenCandidates = new Set()
  for (const candidatePath of candidatePaths) {
    if (!candidatePath || seenCandidates.has(candidatePath)) continue
    seenCandidates.add(candidatePath)
    if (!localized.safeHandoffPath(candidatePath) || !localized.isAllowedLocalizedGuidesOutputPath(candidatePath)) continue
    if (!fs.existsSync(path.join(baselineRoot, candidatePath))) continue
    const outputBytes = readRegularBytes(baselineRoot, candidatePath)
    const stagedOutputFile = `fallback/${key}/output${path.posix.extname(candidatePath) || '.md'}`
    safeWriteExclusive(out, stagedOutputFile, outputBytes)
    output = { path: candidatePath, file: stagedOutputFile, sha256: sha256(outputBytes) }
    break
  }
  const previousRecord = prevRecord
    ? {
        record_id: prevRecord.record_id ?? null,
        doc_token: prevRecord.doc_token ?? null,
        node_token: prevRecord.node_token ?? null,
        origin_node_token: prevRecord.origin_node_token ?? null,
        obj_token: prevRecord.obj_token ?? null,
        obj_type: prevRecord.obj_type ?? null,
        source_file: prevRecord.source_file ?? null,
        source_hash: prevRecord.source_hash ?? null,
      }
    : null
  return { output, receipt, active: null, ...(previousRecord ? { previous_record: previousRecord } : {}) }
}

function sourceFilesEqual(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false
  const a = [...left].sort((x, y) => (x.path < y.path ? -1 : x.path > y.path ? 1 : 0))
  const b = [...right].sort((x, y) => (x.path < y.path ? -1 : x.path > y.path ? 1 : 0))
  return a.every((item, idx) => item.path === b[idx].path && item.sha256 === b[idx].sha256)
}

/**
 * Generates localized Chinese Guides sources strictly from pinned `masterCommit` + `devCommit`.
 * Cleanly exits with `null` (emitting no bundle directory) when there are zero localized pages
 * and zero active localized pages.
 */
async function generateLocalizedSources(options) {
  const {
    records = [],
    repositoryRoot,
    baselineRoot,
    masterCommit,
    devCommit,
    candidate = null,
    previousSnapshot = null,
    out,
    runId,
    imageBaseUrl = localized.DEFAULT_ZH_CN_IMAGE_BASE_URL,
    outputExtension = '.md',
    forceRebuild = false,
  } = options

  localized.assertPinnedCommitExists(repositoryRoot, masterCommit, 'master_commit')
  localized.assertPinnedCommitExists(baselineRoot, devCommit, 'dev_commit')
  if (typeof runId !== 'string' || !runId.trim() || /[\s\x00-\x1f\x7f]/.test(runId)) {
    throw new Error('A non-empty Fetch runId without whitespace is required')
  }

  const baselineActive = localized.readLocalizedActiveState(baselineRoot)
  const links = records.map(record => localized.recordLink(record)).filter(Boolean)
  const availablePages = localized.pinnedLocalizedPages(repositoryRoot, masterCommit, links)

  const routingContext = localized.createLocalizedRoutingContext({
    site: 'zh-CN',
    records,
    availablePages,
    active: baselineActive,
    previousSnapshot,
  })

  const localizedUrls = [...routingContext.routesByPageUrl.entries()]
    .filter(([, route]) => route.kind === 'localized-page')
    .map(([pageUrl]) => pageUrl)
    .sort((a, b) => a.localeCompare(b))

  const activeEntries = baselineActive?.pages || []
  const missingActiveEntries = activeEntries.filter(entry => !routingContext.recordsByPageUrl.has(entry.page_url))

  const relevantErrors = routingContext.errors.filter(error => {
    const docLink = routingContext.inspectedDocsByPageUrl.get(error.page_url) || ''
    return (
      localized.isLocalizedDocsUrl(docLink) ||
      localized.isSharedDocsUrl(docLink) ||
      routingContext.activePageUrls.has(error.page_url)
    )
  })

  // Clean no-op when no localized-page records, no active localized pages, and no localized errors exist.
  if (localizedUrls.length === 0 && activeEntries.length === 0 && relevantErrors.length === 0) {
    return null
  }

  ensureEmptyOutputDir(out)
  fs.mkdirSync(path.resolve(out), { recursive: true })

  const rawRecordsByPageUrl = new Map()
  for (const record of records) {
    const url = localized.recordPageUrl(record, routingContext)
    if (url && !rawRecordsByPageUrl.has(url)) {
      rawRecordsByPageUrl.set(url, record)
    }
  }

  const nextActiveByUrl = new Map()
  for (const entry of activeEntries) {
    nextActiveByUrl.set(entry.page_url, structuredClone(entry))
  }

  const outcomes = []
  const updatedIdentitiesByPageUrl = new Map()

  const isGitTocCandidate = candidate?.control_plane_source === 'git-toc'
  const baselineOutputPaths = new Set()
  for (const entry of activeEntries) {
    try {
      const prevReceipt = localized.readLocalizedReceipt(baselineRoot, {
        locale: 'zh-CN',
        group: 'guides',
        page: entry.page,
        page_url: entry.page_url,
      })
      if (Array.isArray(prevReceipt.outputs) && prevReceipt.outputs.length > 0) {
        for (const item of prevReceipt.outputs) {
          if (item?.path) baselineOutputPaths.add(item.path)
        }
      } else if (prevReceipt.output?.path) {
        baselineOutputPaths.add(prevReceipt.output.path)
      }
    } catch {
      // Ignore unreadable baseline receipts here; individual outcomes handle fallbacks.
    }
  }

  for (const pageUrl of localizedUrls) {
    const route = routingContext.routesByPageUrl.get(pageUrl)
    const rawRecord = rawRecordsByPageUrl.get(pageUrl) || {}
    const recordId = rawRecord.record_id ?? null
    const page = route.page
    const channel = guidesRecordChannel(rawRecord)
    const receiptChannel = channel === 'current' ? null : channel
    const navigation = extractNavigationFromRecord(rawRecord, pageUrl)
    const navigationDigest = localized.computeLocalizedNavigationDigest({ pageUrl, channel, navigation })
    const promote = resolvePromoteForPage(options, pageUrl, page)
    const activeEntry = routingContext.activeByPageUrl.get(pageUrl) || null
    let allowedManuals
    if (isGitTocCandidate) {
      const recordTargets = Array.isArray(rawRecord.publish_targets) && rawRecord.publish_targets.length > 0
        ? rawRecord.publish_targets
        : Array.isArray(rawRecord.targets) && rawRecord.targets.length > 0
          ? rawRecord.targets
          : Array.isArray(rawRecord.fields?.Targets) ? rawRecord.fields.Targets : []
      const manuals = [...new Set(
        recordTargets
          .map(target => {
            const normalized = String(target).trim().toLowerCase()
            if (normalized === 'zilliz.paas' || normalized === 'paas') return 'guides-byoc'
            if (normalized === 'zilliz.saas' || normalized === 'saas') return 'guides'
            return null
          })
          .filter(Boolean),
      )].sort()
      if (manuals.length > 0) allowedManuals = manuals
    }

    try {
      const pinnedDigests = localized.computePinnedLocalizedInputDigests(repositoryRoot, masterCommit, page)
      const cacheIdentity = localized.computeLocalizedCacheIdentity({
        page,
        pageUrl,
        sourceFiles: pinnedDigests.source_files,
        navigationDigest,
        channel: receiptChannel,
        imageBaseUrl,
        promoteExpectedEnNextSha: promote?.expectedEnNextSha ?? null,
      })
      const pinnedPageConfig = localized.readPinnedLocalizedPageConfig(repositoryRoot, masterCommit, page)
      const filteredPublish = pinnedPageConfig?.publish?.length
        ? (allowedManuals
            ? pinnedPageConfig.publish.filter(entry => allowedManuals.includes(entry.manual))
            : pinnedPageConfig.publish)
        : null
      if (pinnedPageConfig?.publish?.length && allowedManuals && filteredPublish.length === 0) {
        throw Object.assign(
          new Error(`Localized page "${page}" targets (${allowedManuals.join(', ')}) do not match any page.yaml publish manual`),
          { code: 'OWNERSHIP_TARGET_EMPTY' },
        )
      }
      const effectivePageConfig = filteredPublish
        ? { ...pinnedPageConfig, publish: filteredPublish }
        : pinnedPageConfig
      const outcomeIdentity = filteredPublish?.length
        ? {
            ...cacheIdentity,
            publish: filteredPublish.map(entry => ({ manual: entry.manual, path: entry.path })),
          }
        : cacheIdentity

      // Check zero-drift reuse by `page_url` (immune to Feishu `record_id` changes!).
      let reused = null
      if (!forceRebuild && activeEntry && activeEntry.page === page && !promote) {
        try {
          const prevReceipt = localized.readLocalizedReceipt(baselineRoot, {
            locale: 'zh-CN',
            group: 'guides',
            page,
            page_url: pageUrl,
          })
          const expectedMultiOutputs = localized.resolveExpectedLocalizedOutputs(
            effectivePageConfig,
            pageUrl,
            outputExtension,
          )
          const singleManual = allowedManuals && allowedManuals.length === 1
            ? allowedManuals[0]
            : (effectivePageConfig?.en_source?.manual ?? 'guides')
          const expectedOutputPath = localized.resolveLocalizedOutputPath(singleManual, pageUrl, outputExtension)
          const commonMatch =
            prevReceipt.channel === receiptChannel &&
            prevReceipt.inputs.navigation_digest === navigationDigest &&
            prevReceipt.inputs.image_base_url === imageBaseUrl &&
            sourceFilesEqual(prevReceipt.inputs.source_files, pinnedDigests.source_files)

          if (commonMatch && expectedMultiOutputs) {
            const prevMulti = Array.isArray(prevReceipt.outputs) ? prevReceipt.outputs : []
            const multiShapeMatch =
              prevMulti.length === expectedMultiOutputs.length &&
              expectedMultiOutputs.every(expected =>
                prevMulti.some(entry => entry.manual === expected.manual && entry.path === expected.path),
              )
            if (multiShapeMatch) {
              const receiptRel = localized.localizedReceiptPath('zh-CN', 'guides', page)
              const receiptBytes = readRegularBytes(baselineRoot, receiptRel)
              const stagedReceiptFile = `reused/${page}/receipt.json`
              const reusedOutputs = []
              for (const entry of prevMulti) {
                const outputBytes = readRegularBytes(baselineRoot, entry.path)
                if (sha256(outputBytes) !== entry.sha256) {
                  throw new Error(`Digest mismatch during localized multi-output reuse for ${entry.path}`)
                }
                const stagedOutputFile = `reused/${page}/${entry.manual}${path.posix.extname(entry.path) || '.md'}`
                safeWriteExclusive(out, stagedOutputFile, outputBytes)
                reusedOutputs.push({
                  manual: entry.manual,
                  path: entry.path,
                  file: stagedOutputFile,
                  sha256: entry.sha256,
                })
              }
              safeWriteExclusive(out, stagedReceiptFile, receiptBytes)
              const primaryReused = reusedOutputs.find(item => item.manual === 'guides') ?? reusedOutputs[0]
              reused = {
                output: primaryReused,
                outputs: reusedOutputs,
                receipt: { path: receiptRel, file: stagedReceiptFile, sha256: sha256(receiptBytes) },
                receiptObject: prevReceipt,
              }
            }
          } else if (
            commonMatch &&
            !expectedMultiOutputs &&
            !Array.isArray(prevReceipt.outputs) &&
            prevReceipt.output.path === expectedOutputPath
          ) {
            const outputBytes = readRegularBytes(baselineRoot, prevReceipt.output.path)
            if (sha256(outputBytes) === prevReceipt.output.sha256) {
              const receiptRel = localized.localizedReceiptPath('zh-CN', 'guides', page)
              const receiptBytes = readRegularBytes(baselineRoot, receiptRel)
              const stagedOutputFile = `reused/${page}/output${path.posix.extname(prevReceipt.output.path) || '.md'}`
              const stagedReceiptFile = `reused/${page}/receipt.json`
              safeWriteExclusive(out, stagedOutputFile, outputBytes)
              safeWriteExclusive(out, stagedReceiptFile, receiptBytes)
              reused = {
                output: { path: prevReceipt.output.path, file: stagedOutputFile, sha256: prevReceipt.output.sha256 },
                receipt: { path: receiptRel, file: stagedReceiptFile, sha256: sha256(receiptBytes) },
                receiptObject: prevReceipt,
              }
            }
          }
        } catch {
          // Any doubt falls through cleanly to a fresh pinned build.
          reused = null
        }
      }

      if (reused) {
        const nextEntry = {
          ...activeEntry,
          ...(recordId !== null ? { last_seen_record_id: recordId } : {}),
        }
        nextActiveByUrl.set(pageUrl, nextEntry)
        updatedIdentitiesByPageUrl.set(pageUrl, outcomeIdentity)
        outcomes.push({
          status: 'reused',
          page,
          page_url: pageUrl,
          record_id: recordId,
          identity: outcomeIdentity,
          output: reused.output,
          ...(reused.outputs ? { outputs: reused.outputs } : {}),
          receipt: reused.receipt,
          promoted: null,
        })
        continue
      }

      const buildResult = await localized.buildLocalizedFetchPage({
        repositoryRoot,
        masterCommit,
        devCommit,
        page,
        pageUrl,
        fetchRunId: String(runId),
        channel,
        navigation,
        imageBaseUrl,
        referenceRecordId: recordId,
        outputExtension,
        ...(allowedManuals ? { allowedManuals } : {}),
        promote,
      })

      if (!buildResult.ok) {
        throw Object.assign(new Error(buildResult.message), {
          code: buildResult.code,
          detail: buildResult.errors,
        })
      }

      const receiptBytes = Buffer.from(`${JSON.stringify(buildResult.receipt, null, 2)}\n`, 'utf8')
      const receiptRel = localized.localizedReceiptPath('zh-CN', 'guides', page)
      const stagedReceiptFile = `pages/${page}/receipt-draft.json`
      safeWriteExclusive(out, stagedReceiptFile, receiptBytes)

      let outcomeOutput
      let outcomeOutputs
      if (Array.isArray(buildResult.outputs) && buildResult.outputs.length > 0) {
        outcomeOutputs = []
        for (const item of buildResult.outputs) {
          const itemBytes = Buffer.from(item.mdx, 'utf8')
          const stagedFile = `pages/${page}/${item.manual}${path.posix.extname(item.outputPath) || '.md'}`
          safeWriteExclusive(out, stagedFile, itemBytes)
          outcomeOutputs.push({
            manual: item.manual,
            path: item.outputPath,
            file: stagedFile,
            sha256: item.sha256,
          })
        }
        outcomeOutput = outcomeOutputs.find(item => item.manual === 'guides') ?? outcomeOutputs[0]
      } else {
        const outputBytes = Buffer.from(buildResult.mdx, 'utf8')
        const stagedOutputFile = `pages/${page}/output${path.posix.extname(buildResult.outputPath) || '.md'}`
        safeWriteExclusive(out, stagedOutputFile, outputBytes)
        outcomeOutput = { path: buildResult.outputPath, file: stagedOutputFile, sha256: buildResult.outputSha256 }
      }

      const fallbackBase = routingContext.getFallbackBaseline(pageUrl)
      const existingToken = activeEntry?.feishu_token
      const primaryToken =
        existingToken !== undefined
          ? existingToken
          : fallbackBase?.doc_token || fallbackBase?.node_token || fallbackBase?.origin_node_token || fallbackBase?.obj_token || null
      const aliasSet = new Set(
        [
          primaryToken,
          ...(activeEntry?.feishu_aliases || []),
          fallbackBase?.doc_token,
          fallbackBase?.node_token,
          fallbackBase?.origin_node_token,
          fallbackBase?.obj_token,
        ].filter(Boolean),
      )

      const nextEntry = localized.validateActiveLocalizedPage({
        page,
        page_url: pageUrl,
        feishu_token: primaryToken,
        ...(aliasSet.size > 0 || activeEntry?.feishu_aliases !== undefined ? { feishu_aliases: [...aliasSet] } : {}),
        anchors: { ...(activeEntry?.anchors || {}) },
        activated_in: activeEntry?.activated_in ?? String(runId),
        ...(recordId !== null ? { last_seen_record_id: recordId } : activeEntry?.last_seen_record_id ? { last_seen_record_id: activeEntry.last_seen_record_id } : {}),
      })
      nextActiveByUrl.set(pageUrl, nextEntry)
      updatedIdentitiesByPageUrl.set(pageUrl, outcomeIdentity)

      outcomes.push({
        status: 'success',
        page,
        page_url: pageUrl,
        record_id: recordId,
        identity: outcomeIdentity,
        output: outcomeOutput,
        ...(outcomeOutputs ? { outputs: outcomeOutputs } : {}),
        receipt: { path: receiptRel, file: stagedReceiptFile, sha256: sha256(receiptBytes) },
        promoted: buildResult.promoted,
      })
    } catch (error) {
      const baseline = stageBaselineFallbackByPageUrl({
        pageUrl,
        baselineRoot,
        baselineActive,
        previousSnapshot,
        out,
      })
      if (baseline.active) {
        nextActiveByUrl.set(pageUrl, baseline.active)
      }
      outcomes.push({
        status: 'fallback',
        page,
        page_url: pageUrl,
        record_id: recordId,
        code: error.code || 'LOCALIZED_BUILD_FAILED',
        message: error.message,
        detail: error.detail || null,
        baseline,
      })
    }
  }

  // Handle routing errors (rename, missing pinned page dir, duplicate owner, shared-docs on zh-CN)
  for (const error of relevantErrors) {
    const normalizedUrl = localized.tryNormalizeLocalizedPageUrl(error.page_url) || error.page_url
    if (outcomes.some(item => item.page_url === normalizedUrl)) continue
    const baseline = normalizedUrl
      ? stageBaselineFallbackByPageUrl({
          pageUrl: normalizedUrl,
          baselineRoot,
          baselineActive,
          previousSnapshot,
          out,
        })
      : { output: null, receipt: null, active: null }
    if (baseline.active) {
      nextActiveByUrl.set(normalizedUrl, baseline.active)
    }
    outcomes.push({
      status: 'fallback',
      page: baseline.active?.page ?? null,
      page_url: normalizedUrl,
      record_id: error.record_id ?? null,
      code: error.code,
      message: error.message,
      detail: null,
      baseline,
    })
  }

  // Deletion protection: in Feishu mode, active localized pages omitted from current Base records
  // are preserved via baseline fallback rather than silently dropped. In pure-Git TOC mode
  // (`control_plane_source === 'git-toc'`), `toc/zh-CN/guides/` is the reviewed source of truth,
  // so removing a page retires its active entry, outputs, and receipt cleanly.
  for (const missingActive of missingActiveEntries) {
    const pageUrl = missingActive.page_url
    if (outcomes.some(item => item.page_url === pageUrl)) continue
    if (isGitTocCandidate) {
      nextActiveByUrl.delete(pageUrl)
      continue
    }
    const baseline = stageBaselineFallbackByPageUrl({
      pageUrl,
      baselineRoot,
      baselineActive,
      previousSnapshot,
      out,
    })
    nextActiveByUrl.set(pageUrl, missingActive)
    outcomes.push({
      status: 'fallback',
      page: missingActive.page,
      page_url: pageUrl,
      record_id: missingActive.last_seen_record_id ?? null,
      code: 'OWNERSHIP_DELETION_PROTECTED',
      message: `Active localized page "${missingActive.page}" (${pageUrl}) is missing from Base records; preserving last verified dev output`,
      detail: null,
      baseline,
    })
  }

  const effectiveActive = localized.validateActiveLocalizedRegistry({
    schema_version: 1,
    locale: 'zh-CN',
    group: 'guides',
    pages: [...nextActiveByUrl.values()].sort((a, b) => a.page.localeCompare(b.page)),
  })

  const hasFallback = outcomes.some(item => item.status === 'fallback')

  // Refresh candidate snapshot records with updated localized page identities
  if (candidate && Array.isArray(candidate.records)) {
    const derivedCandidateUrls = localized.deriveLocalizedPageUrls(candidate.records, {
      navigationRecords: candidate.navigation_records || null,
    })
    for (const outcome of outcomes) {
      if (outcome.status !== 'success' && outcome.status !== 'reused') continue
      const match = candidate.records.find(row => {
        const rowUrl =
          row.localized_page?.page_url ||
          row.page_url ||
          (row.record_id && derivedCandidateUrls.get(row.record_id)) ||
          localized.recordPageUrl(row)
        return rowUrl === outcome.page_url
      })
      if (match) {
        match.source_kind = 'localized-page'
        match.doc_token = null
        match.source_file = null
        match.source_hash = null
        match.node_metadata = null
        match.outgoing_tokens = []
        match.page_url = outcome.page_url
        match.localized_page = outcome.identity
        match.output_paths = Array.isArray(outcome.outputs) && outcome.outputs.length > 0
          ? outcome.outputs.map(item => item.path)
          : [outcome.output.path]
      }
      if (Array.isArray(candidate.navigation_records)) {
        for (const navRow of candidate.navigation_records) {
          if (navRow?.placement_type !== 'canonical') continue
          const navUrl =
            navRow.localized_page?.page_url ||
            navRow.page_url ||
            (navRow.record_id && derivedCandidateUrls.get(navRow.record_id)) ||
            localized.recordPageUrl(navRow)
          if (navUrl !== outcome.page_url) continue
          if (navRow.localized_page || navRow.source_kind === 'localized-page') {
            navRow.localized_page = outcome.identity
          }
        }
      }
    }
  }

  const activeOutputPaths = new Set()
  for (const outcome of outcomes) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      const list = Array.isArray(outcome.outputs) && outcome.outputs.length > 0
        ? outcome.outputs
        : (outcome.output ? [outcome.output] : [])
      for (const item of list) {
        if (item?.path) activeOutputPaths.add(item.path)
      }
    } else if (outcome.status === 'fallback') {
      const list = Array.isArray(outcome.baseline?.outputs) && outcome.baseline.outputs.length > 0
        ? outcome.baseline.outputs
        : (outcome.baseline?.output ? [outcome.baseline.output] : [])
      for (const item of list) {
        if (item?.path) activeOutputPaths.add(item.path)
      }
    }
  }
  const supersededOutputs = [...baselineOutputPaths]
    .filter(outputPath => !activeOutputPaths.has(outputPath))
    .sort((left, right) => left.localeCompare(right, 'en'))

  const bundle = {
    schema_version: 1,
    locale: 'zh-CN',
    group: 'guides',
    master_commit: masterCommit,
    dev_commit: devCommit,
    run_id: String(runId),
    cache_eligible: !hasFallback,
    baseline_active: baselineActive,
    effective_active: effectiveActive,
    ...(supersededOutputs.length > 0 ? { superseded_outputs: supersededOutputs } : {}),
    outcomes,
    errors: relevantErrors,
  }

  safeWriteExclusive(out, 'bundle.json', `${JSON.stringify(bundle, null, 2)}\n`)
  return bundle
}

/**
 * Loads and authenticates a localized handoff bundle from disk (or payload map),
 * enforcing SHA binding, checksum integrity, and size/symlink bounds.
 */
function loadLocalizedBundle(bundleRoot, expected = {}) {
  const resolvedRoot = path.resolve(bundleRoot)
  if (fs.lstatSync(resolvedRoot).isSymbolicLink()) {
    throw new Error(`Localized bundle root must not be a symlink: ${resolvedRoot}`)
  }
  const bundleBytes = readRegularBytes(resolvedRoot, 'bundle.json')
  if (bundleBytes.length > BUNDLE_FILE_LIMIT) {
    throw new Error('Localized bundle.json exceeds size limit')
  }
  const bundle = JSON.parse(bundleBytes.toString('utf8'))
  if (bundle.schema_version !== 1 || bundle.locale !== 'zh-CN' || bundle.group !== 'guides') {
    throw new Error('Invalid localized bundle identity')
  }
  if (expected.masterSha && bundle.master_commit !== expected.masterSha) {
    throw new Error(`Localized bundle master SHA mismatch: expected ${expected.masterSha}, got ${bundle.master_commit}`)
  }
  if (expected.devBaselineSha && bundle.dev_commit !== expected.devBaselineSha) {
    throw new Error(`Localized bundle dev baseline SHA mismatch: expected ${expected.devBaselineSha}, got ${bundle.dev_commit}`)
  }
  localized.validateActiveLocalizedRegistry(bundle.effective_active)
  if (bundle.baseline_active !== null) {
    localized.validateActiveLocalizedRegistry(bundle.baseline_active)
  }
  if (bundle.superseded_outputs !== undefined) {
    if (!Array.isArray(bundle.superseded_outputs)) {
      throw new Error('Localized bundle superseded_outputs must be an array')
    }
    for (const removedPath of bundle.superseded_outputs) {
      localizedBundle.assertAllowedLocalizedOutputPath(removedPath, 'superseded output')
    }
  }

  const files = new Map()
  const receiptsByPageUrl = new Map()
  let totalBytes = bundleBytes.length

  const loadRef = (ref, label) => {
    if (!ref) return null
    const bytes = readRegularBytes(resolvedRoot, ref.file)
    if (bytes.length > BUNDLE_FILE_LIMIT || (totalBytes += bytes.length) > BUNDLE_TOTAL_LIMIT) {
      throw new Error(`Localized bundle ${label} exceeds size limit`)
    }
    if (sha256(bytes) !== ref.sha256) {
      throw new Error(`Localized bundle ${label} digest mismatch: ${ref.file}`)
    }
    files.set(ref.file, bytes)
    return bytes
  }

  const validateMultiOutputs = (parsedReceipt, multiOutputs, pageLabel, label) => {
    if (multiOutputs === undefined) return
    if (!Array.isArray(multiOutputs) || multiOutputs.length === 0) {
      throw new Error(`Localized bundle ${label}s for "${pageLabel}" must be a non-empty array`)
    }
    if (!Array.isArray(parsedReceipt.outputs) || parsedReceipt.outputs.length !== multiOutputs.length) {
      throw new Error(`Localized bundle receipt/outputs count mismatch for "${pageLabel}"`)
    }
    for (const ref of multiOutputs) {
      if (ref.manual !== 'guides' && ref.manual !== 'guides-byoc') {
        throw new Error(`Localized bundle ${label} has invalid manual "${String(ref.manual)}" for "${pageLabel}"`)
      }
      localizedBundle.assertAllowedLocalizedOutputPath(ref.path, label)
      loadRef(ref, label)
      const receiptEntry = parsedReceipt.outputs.find(item => item.manual === ref.manual)
      if (!receiptEntry || receiptEntry.path !== ref.path || receiptEntry.sha256 !== ref.sha256) {
        throw new Error(`Localized bundle receipt/${label} mismatch for "${pageLabel}" (${ref.manual})`)
      }
    }
  }

  for (const outcome of bundle.outcomes || []) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      if (!outcome.output || !outcome.receipt) {
        throw new Error(`Localized bundle outcome "${outcome.page}" is missing output or receipt`)
      }
      localizedBundle.assertAllowedLocalizedOutputPath(outcome.output.path, 'output')
      loadRef(outcome.output, 'output')
      const receiptBytes = loadRef(outcome.receipt, 'receipt')
      const parsedReceipt = localized.validateLocalizedReceipt(JSON.parse(receiptBytes.toString('utf8')), {
        locale: 'zh-CN',
        group: 'guides',
        page: outcome.page,
        page_url: outcome.page_url,
      })
      if (parsedReceipt.output.path !== outcome.output.path || parsedReceipt.output.sha256 !== outcome.output.sha256) {
        throw new Error(`Localized bundle receipt/output mismatch for "${outcome.page}"`)
      }
      validateMultiOutputs(parsedReceipt, outcome.outputs, outcome.page, 'output')
      receiptsByPageUrl.set(outcome.page_url, parsedReceipt)
    } else if (outcome.status === 'fallback') {
      const hasOutputs = Array.isArray(outcome.baseline?.outputs) && outcome.baseline.outputs.length > 0
      if (outcome.baseline?.output) {
        localizedBundle.assertAllowedLocalizedOutputPath(outcome.baseline.output.path, 'fallback output')
        loadRef(outcome.baseline.output, 'fallback output')
      }
      if (outcome.baseline?.receipt) {
        const receiptBytes = loadRef(outcome.baseline.receipt, 'fallback receipt')
        const parsedReceipt = localized.validateLocalizedReceipt(JSON.parse(receiptBytes.toString('utf8')), {
          locale: 'zh-CN',
          group: 'guides',
          page: outcome.baseline.active?.page ?? outcome.page,
          page_url: outcome.page_url,
        })
        if (
          outcome.baseline?.output
          && (parsedReceipt.output.path !== outcome.baseline.output.path || parsedReceipt.output.sha256 !== outcome.baseline.output.sha256)
        ) {
          throw new Error(`Localized bundle fallback receipt/output mismatch for "${outcome.page}"`)
        }
        if (hasOutputs) {
          validateMultiOutputs(parsedReceipt, outcome.baseline.outputs, outcome.page, 'fallback output')
        }
        receiptsByPageUrl.set(outcome.page_url, parsedReceipt)
      } else if (hasOutputs) {
        for (const ref of outcome.baseline.outputs) {
          localizedBundle.assertAllowedLocalizedOutputPath(ref.path, 'fallback output')
          loadRef(ref, 'fallback output')
        }
      }
    } else {
      throw new Error(`Unknown localized bundle outcome status: ${String(outcome.status)}`)
    }
  }

  return { bundle, files, receiptsByPageUrl }
}

/**
 * Validates a localized bundle stored inside a `guides-stage-artifact` payload map.
 */
function validateLocalizedPayload(payloadMap, expected = {}) {
  const bundleKey = `${LOCALIZED_BUNDLE_ROOT}/bundle.json`
  if (!payloadMap.has(bundleKey)) return null
  const bundle = JSON.parse(payloadMap.get(bundleKey).toString('utf8'))
  if (bundle.schema_version !== 1 || bundle.locale !== 'zh-CN' || bundle.group !== 'guides') {
    throw new Error('Invalid localized payload bundle identity')
  }
  if (expected.masterSha && bundle.master_commit !== expected.masterSha) {
    throw new Error('Localized payload master SHA mismatch')
  }
  if (expected.devBaselineSha && bundle.dev_commit !== expected.devBaselineSha) {
    throw new Error('Localized payload dev baseline SHA mismatch')
  }
  localized.validateActiveLocalizedRegistry(bundle.effective_active)

  const checkPayloadRef = (ref, label) => {
    if (!ref) return
    if (typeof ref.file !== 'string' || !localized.safeHandoffPath(ref.file)) {
      throw new Error(`Unsafe localized payload ${label} file path: ${String(ref.file)}`)
    }
    const key = `${LOCALIZED_BUNDLE_ROOT}/${ref.file}`
    const bytes = payloadMap.get(key)
    if (!bytes) throw new Error(`Missing localized payload ${label}: ${key}`)
    if (sha256(bytes) !== ref.sha256) throw new Error(`Localized payload ${label} digest mismatch: ${key}`)
  }

  for (const outcome of bundle.outcomes || []) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      if (!outcome.output || !outcome.receipt) {
        throw new Error(`Localized payload outcome "${outcome.page}" is missing output or receipt`)
      }
      localizedBundle.assertAllowedLocalizedOutputPath(outcome.output.path, 'output')
      checkPayloadRef(outcome.output, 'output')
      if (Array.isArray(outcome.outputs)) {
        for (const ref of outcome.outputs) {
          localizedBundle.assertAllowedLocalizedOutputPath(ref.path, 'output')
          checkPayloadRef(ref, 'output')
        }
      }
      checkPayloadRef(outcome.receipt, 'receipt')
    } else if (outcome.status === 'fallback') {
      if (outcome.baseline?.output) {
        localizedBundle.assertAllowedLocalizedOutputPath(outcome.baseline.output.path, 'fallback output')
      }
      checkPayloadRef(outcome.baseline?.output, 'fallback output')
      if (Array.isArray(outcome.baseline?.outputs)) {
        for (const ref of outcome.baseline.outputs) {
          localizedBundle.assertAllowedLocalizedOutputPath(ref.path, 'fallback output')
          checkPayloadRef(ref, 'fallback output')
        }
      }
      checkPayloadRef(outcome.baseline?.receipt, 'fallback receipt')
    } else {
      throw new Error(`Unknown localized payload outcome status: ${String(outcome.status)}`)
    }
  }
  if (bundle.superseded_outputs !== undefined) {
    if (!Array.isArray(bundle.superseded_outputs)) {
      throw new Error('Localized payload superseded_outputs must be an array')
    }
    for (const removedPath of bundle.superseded_outputs) {
      localizedBundle.assertAllowedLocalizedOutputPath(removedPath, 'superseded payload output')
    }
  }
  return bundle
}

function reconcileGuidesSourcePublicationManifest(resolvedWorkspace, finalizedOutputs, supersededOutputs = []) {
  const manifestPath = path.join(resolvedWorkspace, ZH_CN_GUIDES_PUBLICATION_MANIFEST)
  if (!fs.existsSync(manifestPath)) return false
  const manifest = JSON.parse(readRegularBytes(resolvedWorkspace, ZH_CN_GUIDES_PUBLICATION_MANIFEST).toString('utf8'))
  if (manifest.schemaVersion !== 1 || manifest.site !== 'zh-CN' || manifest.group !== 'guides' || !Array.isArray(manifest.files) || !Array.isArray(manifest.records)) {
    throw new Error(`Invalid Chinese Guides source publication manifest: ${ZH_CN_GUIDES_PUBLICATION_MANIFEST}`)
  }
  const recordsByPath = new Map(manifest.records.map(record => [record.path, { ...record }]))
  for (const removedPath of supersededOutputs) {
    recordsByPath.delete(removedPath)
  }
  for (const item of finalizedOutputs) {
    const existing = recordsByPath.get(item.path)
    recordsByPath.set(item.path, {
      path: item.path,
      sha256: item.sha256,
      docToken: existing?.docToken ?? item.docToken ?? null,
      revisionId: existing?.revisionId ?? null,
    })
  }
  const sortedPaths = [...recordsByPath.keys()].sort((left, right) => left.localeCompare(right, 'en'))
  const updated = {
    schemaVersion: 1,
    site: 'zh-CN',
    group: 'guides',
    files: sortedPaths,
    records: sortedPaths.map(filePath => recordsByPath.get(filePath)),
  }
  safeWriteAtomic(
    resolvedWorkspace,
    ZH_CN_GUIDES_PUBLICATION_MANIFEST,
    Buffer.from(`${JSON.stringify(updated, null, 2)}\n`, 'utf8'),
  )
  return true
}

/**
 * Stages fallback and deletion-protected localized outputs into the assembled
 * `tmp/docs-tooling/zh-CN/guides/` (and matching BYOC) stage roots BEFORE
 * `publish-group --stage validate / publish` so Aliyun OSS validation and
 * atomic `guides-source-publication.json` publication include every retained page.
 */
function stageLocalizedFallbacksForAssembly({ workspace, bundleRoot, masterSha = null, devBaselineSha = null }) {
  const resolvedWorkspace = path.resolve(workspace)
  const resolvedBundleRoot = path.resolve(bundleRoot || path.join(resolvedWorkspace, LOCALIZED_BUNDLE_ROOT))
  if (!fs.existsSync(resolvedBundleRoot)) return { staged: [], removed: [] }

  const loaded = loadLocalizedBundle(resolvedBundleRoot, { masterSha, devBaselineSha })
  const { bundle, files } = loaded
  const staged = []
  const removed = []
  const canonicalWorkspace = fs.realpathSync(resolvedWorkspace)
  const byocStageRoot = path.join(resolvedWorkspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials')
  const hasByocStage = fs.existsSync(byocStageRoot)

  const stageManualOutput = (out, bytes, label) => {
    localizedBundle.assertAllowedLocalizedOutputPath(out.path, label)
    if (
      out.path === 'content/zh-CN/guides/tutorials/home.md' ||
      out.path === 'content/zh-CN/guides/tutorials/home.mdx' ||
      out.path === 'content/zh-CN/byoc/tutorials/home.md' ||
      out.path === 'content/zh-CN/byoc/tutorials/home.mdx'
    ) {
      throw new Error(`Refusing to overwrite externally owned Chinese Guides home: ${out.path}`)
    }
    const manualStage = (out.manual === 'guides-byoc' || out.path.startsWith('content/zh-CN/byoc/')) ? 'guides-byoc' : 'guides'
    const stagedPath = `tmp/docs-tooling/zh-CN/${manualStage}/${out.path}`
    localizedBundle.safeWriteUnderRoot(resolvedWorkspace, stagedPath, bytes, label)
    staged.push(stagedPath)
  }

  for (const outcome of bundle.outcomes) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      const outputsToStage = Array.isArray(outcome.outputs) && outcome.outputs.length > 0
        ? outcome.outputs
        : (outcome.output ? [outcome.output] : [])
      for (const out of outputsToStage) {
        const outputBytes = files.get(out.file)
        if (!outputBytes) continue
        stageManualOutput(out, outputBytes, 'staged localized publish output')
      }
      continue
    }
    if (outcome.status !== 'fallback') continue
    const baselineOutputs = outcome.baseline?.outputs
    if (Array.isArray(baselineOutputs) && baselineOutputs.length > 0) {
      for (const output of baselineOutputs) {
        const outputBytes = files.get(output.file)
        if (!outputBytes) continue
        stageManualOutput(output, outputBytes, output.manual === 'guides-byoc' ? 'staged BYOC fallback output' : 'staged fallback output')
      }
      continue
    }
    if (!outcome.baseline?.output) continue
    const output = outcome.baseline.output
    localizedBundle.assertAllowedLocalizedOutputPath(output.path, 'fallback output')
    if (
      output.path === 'content/zh-CN/guides/tutorials/home.md' ||
      output.path === 'content/zh-CN/guides/tutorials/home.mdx'
    ) {
      throw new Error(`Refusing to overwrite externally owned Chinese Guides home: ${output.path}`)
    }
    const outputBytes = files.get(output.file)
    const stagedSaas = `tmp/docs-tooling/zh-CN/guides/${output.path}`
    localizedBundle.safeWriteUnderRoot(resolvedWorkspace, stagedSaas, outputBytes, 'staged fallback output')
    staged.push(stagedSaas)

    if (hasByocStage) {
      const relInsideGuides = output.path.slice('content/zh-CN/guides/'.length)
      const baselineByocPath = `content/zh-CN/byoc/${relInsideGuides}`
      const stagedByoc = `tmp/docs-tooling/zh-CN/guides-byoc/${baselineByocPath}`
      if (!fs.existsSync(path.join(resolvedWorkspace, stagedByoc)) && fs.existsSync(path.join(resolvedWorkspace, baselineByocPath))) {
        const byocPayload = Buffer.from(localizedBundle.adaptFrontMatterSuffixForByoc(outputBytes.toString('utf8')), 'utf8')
        localizedBundle.safeWriteUnderRoot(resolvedWorkspace, stagedByoc, byocPayload, 'staged BYOC fallback output')
        staged.push(stagedByoc)
      }
    }
  }
  for (const removedPath of bundle.superseded_outputs || []) {
    localizedBundle.assertAllowedLocalizedOutputPath(removedPath, 'superseded localized stage output')
    const manualStage = removedPath.startsWith('content/zh-CN/byoc/') ? 'guides-byoc' : 'guides'
    const stagedPath = `tmp/docs-tooling/zh-CN/${manualStage}/${removedPath}`
    const targetAbs = path.resolve(canonicalWorkspace, stagedPath)
    if (!targetAbs.startsWith(`${canonicalWorkspace}${path.sep}`)) {
      throw new Error(`Superseded localized stage path escapes workspace: ${stagedPath}`)
    }
    if (fs.existsSync(targetAbs)) {
      const stat = fs.lstatSync(targetAbs)
      if (stat.isSymbolicLink() || !stat.isFile()) {
        throw new Error(`Superseded localized stage path must be a regular file: ${stagedPath}`)
      }
      fs.rmSync(targetAbs, { force: true })
      removed.push(stagedPath)
    }
  }
  return { staged: [...new Set(staged)].sort(), removed: [...new Set(removed)].sort() }
}

/**
 * Finalizes localized publication inside `workspace`:
 * - Writes succeeded/reused/fallback MDX strictly under `content/zh-CN/guides/...`
 * - Writes validated `<page>.json`, `active.json`, and `_publication.json` under
 *   `generated/zh-CN/manifests/localized-pages/guides/`
 * - Reconciles `generated/zh-CN/manifests/guides-source-publication.json` when present
 * - Computes and writes `guides-source-snapshot-effective.json` when candidate is given.
 */
function finalizeLocalizedPublication({ workspace, bundleRoot, candidate = null, masterSha = null, devBaselineSha = null }) {
  const resolvedWorkspace = path.resolve(workspace)
  const resolvedBundleRoot = path.resolve(bundleRoot || path.join(resolvedWorkspace, LOCALIZED_BUNDLE_ROOT))
  if (!fs.existsSync(resolvedBundleRoot)) return null

  const loaded = loadLocalizedBundle(resolvedBundleRoot, { masterSha, devBaselineSha })
  const { bundle, files } = loaded

  const outputPaths = []
  const receiptPaths = []
  const finalizedOutputs = []
  const fallbacks = []

  const assertIsolatedOutputPath = targetPath => {
    if (!localized.isAllowedLocalizedGuidesOutputPath(targetPath)) {
      throw new Error(`Refusing to write localized output outside content/zh-CN/{guides,byoc}/: ${targetPath}`)
    }
    if (
      targetPath === 'content/zh-CN/guides/tutorials/home.md' ||
      targetPath === 'content/zh-CN/guides/tutorials/home.mdx' ||
      targetPath === 'content/zh-CN/byoc/tutorials/home.md' ||
      targetPath === 'content/zh-CN/byoc/tutorials/home.mdx'
    ) {
      throw new Error(`Refusing to overwrite externally owned Chinese Guides home: ${targetPath}`)
    }
  }

  for (const outcome of bundle.outcomes) {
    if (outcome.status === 'success' || outcome.status === 'reused') {
      const outputsToWrite = Array.isArray(outcome.outputs) && outcome.outputs.length > 0
        ? outcome.outputs
        : [outcome.output]
      for (const ref of outputsToWrite) {
        assertIsolatedOutputPath(ref.path)
        const outputBytes = files.get(ref.file)
        safeWriteAtomic(resolvedWorkspace, ref.path, outputBytes)
        outputPaths.push(ref.path)
        finalizedOutputs.push({
          path: ref.path,
          sha256: ref.sha256,
          docToken: `zh-${outcome.page}`,
        })
      }
      const receiptBytes = files.get(outcome.receipt.file)
      safeWriteAtomic(resolvedWorkspace, outcome.receipt.path, receiptBytes)
      receiptPaths.push(outcome.receipt.path)
    } else if (outcome.status === 'fallback') {
      const fallbackOutputs = Array.isArray(outcome.baseline?.outputs) && outcome.baseline.outputs.length > 0
        ? outcome.baseline.outputs
        : outcome.baseline?.output
          ? [outcome.baseline.output]
          : []
      for (const ref of fallbackOutputs) {
        assertIsolatedOutputPath(ref.path)
        const outputBytes = files.get(ref.file)
        safeWriteAtomic(resolvedWorkspace, ref.path, outputBytes)
        outputPaths.push(ref.path)
        finalizedOutputs.push({
          path: ref.path,
          sha256: ref.sha256,
          docToken: outcome.baseline.active
            ? `zh-${outcome.baseline.active.page}`
            : outcome.baseline.previous_record?.doc_token ?? null,
        })
      }
      if (outcome.baseline?.output) {
        fallbacks.push({
          page: outcome.page,
          page_url: outcome.page_url,
          record_id: outcome.record_id ?? null,
          output_path: outcome.baseline.output.path,
          output_sha256: outcome.baseline.output.sha256,
        })
      }
      if (outcome.baseline?.receipt) {
        const receiptBytes = files.get(outcome.baseline.receipt.file)
        safeWriteAtomic(resolvedWorkspace, outcome.baseline.receipt.path, receiptBytes)
        receiptPaths.push(outcome.baseline.receipt.path)
      }
    }
  }

  const supersededOutputs = Array.isArray(bundle.superseded_outputs) ? bundle.superseded_outputs : []
  const canonicalWorkspace = fs.realpathSync(resolvedWorkspace)
  const removedPaths = []
  for (const removedPath of supersededOutputs) {
    assertIsolatedOutputPath(removedPath)
    const targetAbs = path.resolve(canonicalWorkspace, removedPath)
    if (!targetAbs.startsWith(`${canonicalWorkspace}${path.sep}`)) {
      throw new Error(`Superseded localized output escapes workspace: ${removedPath}`)
    }
    if (fs.existsSync(targetAbs)) {
      const stat = fs.lstatSync(targetAbs)
      if (stat.isSymbolicLink() || !stat.isFile()) {
        throw new Error(`Superseded localized output must be a regular file: ${removedPath}`)
      }
      fs.rmSync(targetAbs, { force: true })
      removedPaths.push(removedPath)
    }
  }

  reconcileGuidesSourcePublicationManifest(resolvedWorkspace, finalizedOutputs, supersededOutputs)

  const activePageIds = new Set((bundle.effective_active?.pages || []).map(entry => entry.page))
  for (const prevEntry of bundle.baseline_active?.pages || []) {
    if (activePageIds.has(prevEntry.page)) continue
    const staleReceiptRel = localized.localizedReceiptPath('zh-CN', 'guides', prevEntry.page)
    const staleReceiptAbs = path.resolve(canonicalWorkspace, staleReceiptRel)
    if (!staleReceiptAbs.startsWith(`${canonicalWorkspace}${path.sep}`)) {
      throw new Error(`Retired localized receipt escapes workspace: ${staleReceiptRel}`)
    }
    if (fs.existsSync(staleReceiptAbs)) {
      const stat = fs.lstatSync(staleReceiptAbs)
      if (stat.isSymbolicLink() || !stat.isFile()) {
        throw new Error(`Retired localized receipt must be a regular file: ${staleReceiptRel}`)
      }
      fs.rmSync(staleReceiptAbs, { force: true })
      removedPaths.push(staleReceiptRel)
    }
  }

  const activeBytes = Buffer.from(`${JSON.stringify(bundle.effective_active, null, 2)}\n`, 'utf8')
  safeWriteAtomic(resolvedWorkspace, LOCALIZED_ACTIVE_PATH, activeBytes)

  let effectiveSnapshot = null
  if (candidate) {
    effectiveSnapshot = effectiveLocalizedSnapshot(candidate, loaded)
    safeWriteAtomic(
      resolvedWorkspace,
      LOCALIZED_EFFECTIVE_SNAPSHOT,
      Buffer.from(`${JSON.stringify(effectiveSnapshot, null, 2)}\n`, 'utf8'),
    )
  }

  const authority = {
    schema_version: 1,
    locale: 'zh-CN',
    group: 'guides',
    cache_eligible: bundle.cache_eligible,
    effective_sha256: effectiveSnapshot ? hashSnapshot(effectiveSnapshot) : null,
    pages: bundle.effective_active.pages.map(entry => ({
      page: entry.page,
      page_url: entry.page_url,
      receipt: localized.localizedReceiptPath('zh-CN', 'guides', entry.page),
      output_sha256: loaded.receiptsByPageUrl.get(entry.page_url)?.output?.sha256 ?? null,
    })),
    ...(fallbacks.length > 0 ? { fallbacks } : {}),
  }
  safeWriteAtomic(
    resolvedWorkspace,
    LOCALIZED_PUBLICATION_AUTHORITY,
    Buffer.from(`${JSON.stringify(authority, null, 2)}\n`, 'utf8'),
  )

  return {
    workspace: resolvedWorkspace,
    activePath: LOCALIZED_ACTIVE_PATH,
    receiptPaths: [...new Set(receiptPaths)].sort(),
    outputPaths: [...new Set(outputPaths)].sort(),
    removedPaths: [...new Set(removedPaths)].sort(),
    effectiveSnapshot,
    cacheEligible: bundle.cache_eligible,
    authority,
  }
}

/**
 * Authenticates finalized `active.json`, all `<page>.json` receipts, and written MDX
 * digests in `workspace` (optionally cross-checking against the effective/promoted snapshot).
 */
function validateLocalizedPublication({ workspace, snapshotPath = null }) {
  const resolvedWorkspace = path.resolve(workspace)
  const manifestDir = path.join(resolvedWorkspace, LOCALIZED_MANIFEST_DIR)
  let snapshot = null
  if (snapshotPath) {
    const resolvedSnapshot = path.isAbsolute(snapshotPath)
      ? snapshotPath
      : path.join(resolvedWorkspace, snapshotPath)
    if (fs.existsSync(resolvedSnapshot)) {
      snapshot = JSON.parse(fs.readFileSync(resolvedSnapshot, 'utf8'))
    }
  }
  const hasLocalizedSnapshotRecords = Boolean(
    snapshot?.records?.some(row => row.source_kind === 'localized-page'),
  )
  if (!fs.existsSync(manifestDir) && !hasLocalizedSnapshotRecords) {
    return { valid: true, activeCount: 0, receiptCount: 0 }
  }

  const active = localized.readLocalizedActiveState(resolvedWorkspace)
  if (!active) {
    throw new Error(`Missing localized active state: ${LOCALIZED_ACTIVE_PATH}`)
  }

  const receiptsByPageUrl = new Map()
  for (const entry of active.pages) {
    const receipt = localized.readLocalizedReceipt(resolvedWorkspace, {
      locale: 'zh-CN',
      group: 'guides',
      page: entry.page,
      page_url: entry.page_url,
    })
    const expectedOutputs = Array.isArray(receipt.outputs) && receipt.outputs.length > 0
      ? receipt.outputs
      : [receipt.output]
    for (const expectedOutput of expectedOutputs) {
      const outputBytes = readRegularBytes(resolvedWorkspace, expectedOutput.path)
      if (sha256(outputBytes) !== expectedOutput.sha256) {
        throw new Error(
          `Localized output digest mismatch for "${entry.page}" (${expectedOutput.path}): expected ${expectedOutput.sha256}`,
        )
      }
    }
    receiptsByPageUrl.set(entry.page_url, receipt)
  }

  if (snapshot && Array.isArray(snapshot.records)) {
    for (const row of snapshot.records) {
      if (row.source_kind !== 'localized-page') continue
      localized.validateLocalizedSnapshotRecord(row)
      const receipt = receiptsByPageUrl.get(row.localized_page.page_url)
      if (!receipt) {
        throw new Error(`Snapshot localized page "${row.localized_page.page_url}" is missing finalized receipt`)
      }
      if (receipt.page !== row.localized_page.page) {
        throw new Error(`Snapshot localized page ID mismatch for "${row.localized_page.page_url}"`)
      }
    }
  }

  return {
    valid: true,
    activeCount: active.pages.length,
    receiptCount: receiptsByPageUrl.size,
  }
}

/**
 * Validates finalized localized evidence and promotes the effective snapshot cleanly.
 */
function promoteLocalizedSnapshot({ workspace, outputPath, sourceDir, sourceBranch }) {
  const resolvedWorkspace = path.resolve(workspace)
  const effectivePath = path.join(resolvedWorkspace, LOCALIZED_EFFECTIVE_SNAPSHOT)
  if (!fs.existsSync(effectivePath)) return null

  const effective = JSON.parse(fs.readFileSync(effectivePath, 'utf8'))
  const promoted = promoteCandidateSnapshot(effective, {
    manual: 'guides',
    buildEnv: 'uat',
    allowEmptySharedEffective: true,
    sourceDir,
    targetsBuilt: ['zilliz.saas', 'zilliz.paas'],
    sourceBranch,
    publishUrl: 'https://docs.cloud-uat3.zilliz.com.cn',
    linkCheckRemote: 'https://docs.zilliz.com.cn',
  })

  validateLocalizedPublication({ workspace: resolvedWorkspace, snapshotPath: effectivePath })

  const destination = path.isAbsolute(outputPath)
    ? outputPath
    : path.join(resolvedWorkspace, outputPath)
  writeSnapshot(destination, promoted)

  const authorityPath = path.join(resolvedWorkspace, LOCALIZED_PUBLICATION_AUTHORITY)
  if (fs.existsSync(authorityPath)) {
    const authority = JSON.parse(fs.readFileSync(authorityPath, 'utf8'))
    authority.effective_sha256 = hashSnapshot(promoted)
    safeWriteAtomic(
      resolvedWorkspace,
      LOCALIZED_PUBLICATION_AUTHORITY,
      Buffer.from(`${JSON.stringify(authority, null, 2)}\n`, 'utf8'),
    )
  }

  return promoted
}

function parseCliArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i]
    if (!flag?.startsWith('--')) {
      throw new Error(`Invalid CLI argument near "${String(flag)}"`)
    }
    const key = flag.slice(2)
    const next = argv[i + 1]
    if (key === 'force-rebuild' && (next === undefined || next.startsWith('--'))) {
      args[key] = 'true'
      continue
    }
    if (next === undefined) {
      throw new Error(`Invalid CLI argument near "${String(flag)}"`)
    }
    args[key] = next
    i += 1
  }
  return args
}

async function main(argv = process.argv.slice(2)) {
  const args = parseCliArgs(argv)
  const operation = args.operation || 'generate'
  const workspace = path.resolve(args.workspace || '.')

  if (operation === 'validate') {
    validateLocalizedPublication({
      workspace,
      snapshotPath: args.snapshot || null,
    })
    return
  }

  if (operation === 'stage') {
    const bundleRoot = args.bundle ? path.resolve(args.bundle) : path.join(workspace, LOCALIZED_BUNDLE_ROOT)
    if (!fs.existsSync(bundleRoot)) return
    stageLocalizedFallbacksForAssembly({
      workspace,
      bundleRoot,
      masterSha: args['master-sha'] || null,
      devBaselineSha: args['dev-baseline-sha'] || null,
    })
    return
  }

  if (operation === 'finalize') {
    const bundleRoot = args.bundle ? path.resolve(args.bundle) : path.join(workspace, LOCALIZED_BUNDLE_ROOT)
    if (!fs.existsSync(bundleRoot)) return
    const candidate = args.candidate && fs.existsSync(path.resolve(workspace, args.candidate))
      ? JSON.parse(fs.readFileSync(path.resolve(workspace, args.candidate), 'utf8'))
      : null
    finalizeLocalizedPublication({
      workspace,
      bundleRoot,
      candidate,
      masterSha: args['master-sha'] || null,
      devBaselineSha: args['dev-baseline-sha'] || null,
    })
    return
  }

  if (operation === 'promote') {
    promoteLocalizedSnapshot({
      workspace,
      outputPath: args.output,
      sourceDir: args['source-dir'],
      sourceBranch: args['source-branch'],
    })
    return
  }

  if (operation === 'generate') {
    const baselineRoot = path.resolve(args.baseline)
    const masterCommit = args['master-sha'] || process.env.DOCS_TOOLING_SHARED_MASTER_SHA
    const devCommit = args['dev-baseline-sha'] || process.env.DOCS_TOOLING_SHARED_DEV_SHA
    const snapshotFile = args.snapshot ? path.resolve(workspace, args.snapshot) : null
    const candidate = snapshotFile && fs.existsSync(snapshotFile)
      ? JSON.parse(fs.readFileSync(snapshotFile, 'utf8'))
      : null

    let records = []
    if (args.records && fs.existsSync(path.resolve(workspace, args.records))) {
      records = JSON.parse(fs.readFileSync(path.resolve(workspace, args.records), 'utf8'))
    } else if (candidate?.navigation_records) {
      const snapshotByRecordId = new Map(
        (candidate.records || []).filter(row => row?.record_id).map(row => [row.record_id, row]),
      )
      const derivedPageUrls = localized.deriveLocalizedPageUrls(candidate.navigation_records)
      records = candidate.navigation_records.map(nav => {
        const snap = snapshotByRecordId.get(nav.record_id)
        const releaseChannel = snap?.release_channel
        return {
          record_id: nav.record_id,
          base_table_id: nav.table_id,
          base_table_name: nav.table_name,
          order: nav.order,
          base_record_index: nav.order,
          placement_type: nav.placement_type,
          ...(releaseChannel ? { base_channel: releaseChannel } : {}),
          page_url: nav.localized_page?.page_url || snap?.page_url || derivedPageUrls.get(nav.record_id) || nav.slug,
          doc_link: nav.doc_link || '',
          fields: {
            'Placement Type': nav.placement_type,
            Labels: nav.labels,
            Slug: nav.slug,
            Progress: nav.progress,
            Targets: nav.targets,
            ...(releaseChannel ? { 'Release Channel': releaseChannel } : {}),
            Docs: nav.doc_link ? { link: nav.doc_link, text: nav.title || nav.labels } : undefined,
          },
        }
      })
    }

    const previousSnapshotPath = args['previous-snapshot']
      ? path.resolve(baselineRoot, args['previous-snapshot'])
      : null
    const previousSnapshot =
      previousSnapshotPath && fs.existsSync(previousSnapshotPath)
        ? JSON.parse(fs.readFileSync(previousSnapshotPath, 'utf8'))
        : null

    const out = args.out ? path.resolve(workspace, args.out) : path.join(workspace, LOCALIZED_BUNDLE_ROOT)
    const bundle = await generateLocalizedSources({
      records,
      repositoryRoot: workspace,
      baselineRoot,
      masterCommit,
      devCommit,
      candidate,
      previousSnapshot,
      out,
      runId: String(args['run-id'] || process.env.GITHUB_RUN_ID || 'local'),
      imageBaseUrl: args['image-base-url'] || process.env.IMAGE_BED_URL || localized.DEFAULT_ZH_CN_IMAGE_BASE_URL,
      forceRebuild: args['force-rebuild'] === 'true' || args['force-rebuild'] === true,
    })

    if (bundle && snapshotFile && candidate) {
      fs.writeFileSync(snapshotFile, `${JSON.stringify(candidate, null, 2)}\n`)
    }
    return bundle
  }

  throw new Error(`Unknown localized sources operation: ${operation}`)
}

if (require.main === module) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.stack || error.message)
    process.exitCode = 1
  })
}

function effectiveLocalizedSnapshot(candidate, loaded) {
  const { bundle } = loaded
  const effectiveSnapshot = structuredClone(candidate)
  const fallbackByUrl = new Map(
    (bundle.outcomes || [])
      .filter(item => item.status === 'fallback')
      .map(item => [item.page_url, item]),
  )
  const derivedById = localized.deriveLocalizedPageUrls(effectiveSnapshot.records || [], {
    navigationRecords: effectiveSnapshot.navigation_records || null,
  })
  const droppedRecordIds = new Set()
  const restoredTokenByRecordId = new Map()

  if (Array.isArray(effectiveSnapshot.records)) {
    const nextRecords = []
    for (const row of effectiveSnapshot.records) {
      const rowUrl =
        row.localized_page?.page_url ||
        row.page_url ||
        (row.record_id && derivedById.get(row.record_id)) ||
        localized.recordPageUrl(row)
      const fallback = rowUrl ? fallbackByUrl.get(rowUrl) : null
      if (!fallback) {
        nextRecords.push(row)
        continue
      }
      // Post-activation fallback: keep active localized record (backed by baseline receipt).
      if (bundle.effective_active.pages.some(entry => entry.page_url === rowUrl)) {
        nextRecords.push(row)
        continue
      }
      // Pre-activation fallback: restore baseline Feishu record projection when baseline output & metadata exist.
      const prev = fallback.baseline?.previous_record
      if (
        fallback.baseline?.output
        && prev?.doc_token
        && prev?.source_file
        && /^[0-9a-f]{64}$/.test(prev?.source_hash || '')
      ) {
        const restored = { ...row }
        delete restored.source_kind
        delete restored.localized_page
        restored.doc_token = prev.doc_token
        restored.node_token = prev.node_token ?? prev.doc_token
        restored.origin_node_token = prev.origin_node_token ?? prev.node_token ?? prev.doc_token
        restored.obj_token = prev.obj_token ?? null
        restored.obj_type = prev.obj_type ?? null
        restored.source_file = prev.source_file
        restored.source_hash = prev.source_hash
        restored.outgoing_tokens = []
        restored.output_paths = Array.isArray(fallback.baseline?.outputs) && fallback.baseline.outputs.length > 0
          ? fallback.baseline.outputs.map(item => item.path)
          : [fallback.baseline.output.path]
        nextRecords.push(restored)
        if (row.record_id) restoredTokenByRecordId.set(row.record_id, prev.doc_token)
        continue
      }
      // Brand-new page failure without a restorable baseline: drop from effective records and navigation.
      if (row.record_id) droppedRecordIds.add(row.record_id)
    }
    effectiveSnapshot.records = nextRecords
  }

  if (Array.isArray(effectiveSnapshot.navigation_records) && (droppedRecordIds.size > 0 || restoredTokenByRecordId.size > 0)) {
    effectiveSnapshot.navigation_records = effectiveSnapshot.navigation_records
      .filter(nav => !droppedRecordIds.has(nav.record_id))
      .map(nav => {
        if (!restoredTokenByRecordId.has(nav.record_id)) return nav
        const updated = { ...nav, doc_token: restoredTokenByRecordId.get(nav.record_id) }
        delete updated.source_kind
        delete updated.localized_page
        return updated
      })
    if (effectiveSnapshot.table_digests && typeof effectiveSnapshot.table_digests === 'object') {
      effectiveSnapshot.table_digests = Object.fromEntries(
        [...new Set(effectiveSnapshot.navigation_records.map(nav => nav.table_id))]
          .sort()
          .map(tableId => [
            tableId,
            sha256(JSON.stringify(effectiveSnapshot.navigation_records.filter(nav => nav.table_id === tableId))),
          ]),
      )
    }
  }

  return effectiveSnapshot
}

module.exports = {
  LOCALIZED_BUNDLE_ROOT,
  LOCALIZED_MANIFEST_DIR,
  LOCALIZED_ACTIVE_PATH,
  LOCALIZED_EFFECTIVE_SNAPSHOT,
  LOCALIZED_PUBLICATION_AUTHORITY,
  generateLocalizedSources,
  loadLocalizedBundle,
  validateLocalizedPayload,
  effectiveLocalizedSnapshot,
  stageLocalizedFallbacksForAssembly,
  stageLocalizedOutputs: stageLocalizedFallbacksForAssembly,
  reconcileGuidesSourcePublicationManifest,
  finalizeLocalizedPublication,
  validateLocalizedPublication,
  promoteLocalizedSnapshot,
  main,
}
