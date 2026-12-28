import { isDeepStrictEqual } from 'node:util'
import {
  cloudPublicationPath, cloudReceiptPath, devOutputPathForTarget, isAllowedCloudGuidesOutputPath,
  validateCloudPageReceipt, validateCloudPublicationAuthority, type CloudPublicationAuthority,
} from '../cloud-docs/core/handoff/receipt.ts'
import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { sha256Hex, type CloudManual, type CloudPageReceipt, type CloudReleaseChannel } from '../cloud-docs/core/types.ts'
import { decode, pinned, readGit } from './git-reader.ts'
import { validateChannelTags } from '../localized-docs/core/assemble.ts'
import { stripEnShell } from '../localized-docs/core/strip-en.ts'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { parseYaml } from '../shared-docs/core/yaml.ts'
import { isValidTocPageId } from '../toc/core/schema.ts'
import type { GuideOutput, GuideSource, ScanIssue } from './types.ts'

function readBlob(root: string, dev: string, path: string) {
  const entry = decode(readGit(root, ['--literal-pathspecs', 'ls-tree', '-z', dev, '--', path]))
  const match = /^100644 blob ([0-9a-f]{40})\t/.exec(entry)
  if (!match || entry !== match[0] + path + '\0') throw new Error('Expected a regular file')
  return readGit(root, ['cat-file', 'blob', match[1]])
}

export function readAuthority(root: string, dev: string, issues?: ScanIssue[]): CloudPublicationAuthority | undefined {
  try {
    if (!pinned.test(dev) || readGit(root, ['cat-file', '-t', dev]).toString().trim() !== 'commit') return
    const doc = parseStrictJson(readBlob(root, dev, cloudPublicationPath()))
    if (!doc || typeof doc !== 'object' || !('pages' in doc) || !Array.isArray(doc.pages)) return
    // Preserve global validation, including duplicate URLs, when possible.
    try {
      return validateCloudPublicationAuthority(doc)
    } catch {
      const header = validateCloudPublicationAuthority({ ...doc, pages: [] })
      issues?.push({ file: cloudPublicationPath(), reason: '发布清单中部分记录无效，仅核对可独立验证的产品' })
      const urls = new Set<string>()
      const duplicates = new Set<string>()
      const invalidPages = new Set<string>()
      for (const row of doc.pages) {
        if (!row || typeof row.page !== 'string' || !Array.isArray(row.outputs)) {
          invalidPages.add(row?.page)
          continue
        }
        // Validate all claims for a manual together. Never keep the valid
        // half of a contradictory pair or manufacture a missing claim.
        const valid = (['guides', 'guides-byoc'] as const).flatMap(manual => {
          const outputs = row.outputs.filter((o: { manual?: unknown } | null) => o?.manual === manual)
          if (!outputs.length) return []
          try {
            return validateCloudPublicationAuthority({ ...doc, pages: [{ ...row, outputs }] }).pages
          } catch {
            return []
          }
        })
        if (!valid.length) {
          invalidPages.add(row.page)
          continue
        }
        const url = valid[0].page_url
        if (urls.has(url)) duplicates.add(url)
        urls.add(url)
        header.pages.push({ ...valid[0], outputs: valid.flatMap(page => page.outputs) })
      }
      header.pages = header.pages.filter(row => !duplicates.has(row.page_url) && !invalidPages.has(row.page))
      return header
    }
  } catch {
    return undefined
  }
}

// A fallback keeps the prior page receipt, even when the batch SHA advances.
export function fallbackRevision(root: string, dev: string, page: string) {
  if (!isValidTocPageId(page) || !pinned.test(dev)) return
  try {
    const receipt = parseStrictJson(readBlob(root, dev, cloudReceiptPath(page)))
    for (const manual of ['guides', 'guides-byoc'] as const) {
      try {
        // master_sha is shared. A malformed sibling claim does not invalidate
        // the provenance of another product whose receipt still verifies.
        return productReceipt(receipt, page, manual).master_sha
      } catch {
        continue
      }
    }
  } catch {
    return undefined
  }
}

function outputChannel(mdx: string): CloudReleaseChannel | undefined {
  const front = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(mdx)
  if (!front) return
  const parsed = parseYaml(front[1], 'CONFIG_SYNTAX_INVALID', {})
  if ('errors' in parsed) return
  const meta = parsed.document.value
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return
  if (!('channel' in meta) || meta.channel === 'current') return null
  if (meta.channel === 'next' || meta.channel === 'retire-in-next') return meta.channel
}

// Keep all entries for the requested manual so duplicate claims still fail
// validation without invalidating the other product.
function productReceipt(value: unknown, page: string, manual: CloudManual) {
  if (!value || typeof value !== 'object' || !('outputs' in value) || !Array.isArray(value.outputs)) {
    throw new Error('Missing receipt outputs')
  }
  const outputs = value.outputs.filter(output => output?.manual === manual)
  return validateCloudPageReceipt({ ...value, outputs }, page)
}

export function readGuideOutputs(
  root: string, dev: string, source: GuideSource, authority = readAuthority(root, dev),
): GuideOutput[] {
  const targets = source.publish.map(({ manual, path }) => ({ manual, path: devOutputPathForTarget(manual, path) }))
  const unavailable = (reason: string): GuideOutput[] =>
    targets.map(target => ({ ...target, status: 'unverified', reason }))
  if (!authority || !pinned.test(dev)) return unavailable('发布清单缺失或无效')
  const rows = authority.pages.filter(row => row.page === source.page)
  if (rows.length !== 1) return unavailable('发布清单中的页面记录缺失或重复')
  const [row] = rows
  // A fallback can retain both the previous output and its valid receipt.
  if (row.status !== 'published') return unavailable('本次发布回退到旧版本')
  let raw: unknown
  try {
    const record = cloudReceiptPath(source.page)
    if (row.record !== record) return unavailable('发布清单中的回执路径不符')
    raw = parseStrictJson(readBlob(root, dev, record))
  } catch {
    return unavailable('发布回执缺失或无法读取')
  }

  return targets.map((target, index): GuideOutput => {
    const unverified = (reason: string): GuideOutput => ({ ...target, status: 'unverified', reason })
    let receipt: CloudPageReceipt
    try {
      receipt = productReceipt(raw, source.page, target.manual)
    } catch {
      return unverified('产品回执缺失、重复或格式无效')
    }
    const [output] = receipt.outputs
    if (output.path !== target.path || !isAllowedCloudGuidesOutputPath(target.path)) {
      return unverified('回执中的产品路径与发布配置不符')
    }
    const claims = row.outputs.filter(item => item.manual === target.manual)
    if (claims.length !== 1) return unverified('发布清单中的产品记录缺失或重复')
    if (claims[0].path !== target.path || claims[0].sha256 !== output.sha256) {
      return unverified('发布清单中的产品路径或摘要与回执不符')
    }
    try {
      const bytes = readBlob(root, dev, target.path)
      if (sha256Hex(bytes) !== output.sha256) return unverified('发布文件摘要与回执不符')
      const mdx = decode(bytes)
      const channel = outputChannel(mdx)
      if (channel === undefined) return unverified('发布文件的页头或通道无效')
      if (channel !== receipt.channel) return unverified('发布文件的整页通道与回执不符')
      const shell = stripEnShell(mdx)
      if ('errors' in shell || !shell.body.trim() || mdx.includes('\0') || validateChannelTags(shell.body).length) {
        return unverified('发布文件正文或通道标记无效')
      }
      // Incremental publication can retain an older master_sha for unchanged inputs.
      if (receipt.source_sha256 !== source.sourceSha256) {
        return { ...target, status: 'waiting-sync', reason: '回执中的源文件摘要与所选版本不同' }
      }
      if (source.activeFeatures.next.length && !receipt.active_features) return unverified('回执缺少正文特性记录')
      const active = receipt.active_features ?? { current: [], next: [] }
      if (!isDeepStrictEqual(active, source.activeFeatures)) {
        return { ...target, status: 'waiting-sync', reason: '回执中的正文特性状态与所选版本不同' }
      }
      if (receipt.channel !== source.channel) {
        return { ...target, status: 'waiting-sync', reason: '回执中的整页通道与所选版本不同' }
      }
      // Channel digests cover intermediate builds, before merging the product MDX.
      const { currentMarkdown, nextMarkdown } = projectCurrentNext(shell.body)
      // The publisher writes a shared channel to the MDX. Each product route
      // can further differ, including an explicit null for a live route.
      const { routeChannel = channel } = source.publish[index]
      return { ...target, status: 'verified',
        current: routeChannel === 'next' ? '' : currentMarkdown,
        next: routeChannel === 'retire-in-next' ? '' : nextMarkdown }
    } catch {
      return unverified('发布文件缺失或无法读取')
    }
  })
}
