import { isDeepStrictEqual } from 'node:util'
import { isAllowedCloudGuidesOutputPath } from '../cloud-docs/core/handoff/receipt.ts'
import { projectCurrentNext } from '../cloud-docs/core/project-channel.ts'
import { cloudReceiptPath, devOutputPathForTarget, validateCloudPageReceipt } from '../cloud-docs/core/receipt.ts'
import { sha256Hex, type CloudManual, type CloudPageReceipt } from '../cloud-docs/core/types.ts'
import { decode, pinned, readGit } from '../features/adapters/pilot.ts'
import { validateChannelTags } from '../localized-docs/core/assemble.ts'
import { stripEnShell } from '../localized-docs/core/strip-en.ts'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { parseChannelFrontmatter } from '../toc/adapters/shadow-inputs.ts'
import type { GuideOutput, GuideSource } from './types.ts'

function readBlob(root: string, dev: string, path: string) {
  const entry = decode(readGit(root, ['--literal-pathspecs', 'ls-tree', '-z', dev, '--', path]))
  const match = /^100644 blob ([0-9a-f]{40})\t/.exec(entry)
  if (!match || entry !== match[0] + path + '\0') throw new Error('Expected a regular file')
  return readGit(root, ['cat-file', 'blob', match[1]])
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

export function readGuideOutputs(root: string, dev: string, source: GuideSource): GuideOutput[] {
  const targets = source.publish.map(({ manual, path }) => ({ manual, path: devOutputPathForTarget(manual, path) }))
  let raw: unknown
  try {
    if (!pinned.test(dev) || readGit(root, ['cat-file', '-t', dev]).toString().trim() !== 'commit') {
      throw new Error('Expected a pinned commit')
    }
    raw = parseStrictJson(readBlob(root, dev, cloudReceiptPath(source.page)))
  } catch {
    return targets.map(target => ({ ...target, status: 'unverified', reason: '发布回执缺失或无法读取' }))
  }

  return targets.map((target): GuideOutput => {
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
    try {
      const bytes = readBlob(root, dev, target.path)
      if (sha256Hex(bytes) !== output.sha256) return unverified('发布文件摘要与回执不符')
      const mdx = decode(bytes)
      if ((parseChannelFrontmatter(mdx).channel ?? 'current') !== (receipt.channel ?? 'current')) {
        return unverified('发布文件的整页通道与回执不符')
      }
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
      return { ...target, status: 'verified',
        current: receipt.channel === 'next' ? '' : currentMarkdown,
        next: receipt.channel === 'retire-in-next' ? '' : nextMarkdown }
    } catch {
      return unverified('发布文件缺失或无法读取')
    }
  })
}
