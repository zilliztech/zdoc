import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { DEFAULT_CLOUD_BETA_VALUES } from '../fs-reader'
import { createCloudPreprocessAdapter } from '../md2md'
import { createCloudCompileAdapters } from '../code-variant-filter'
import { buildZdocSiteIndex } from '../zdoc-site-index'
import { cloudAnchor, headingText } from '../../../shared-docs/core/links/anchors'
import { compileCloudPage, customEditUrlForPage } from '../../core/compile'
import { findForbiddenImageFiles } from '../../core/images'
import { parseMdxHeadingTokens } from '../../core/links'
import {
  assertAllowedCloudGuidesOutputPath,
  finalizeCloudFetchFrontMatter,
  validateCloudHandoffReceipt,
} from '../../core/handoff/receipt'
import { normalizeCloudPageUrl } from '../../core/handoff/routing'
import type { CloudDocsError, CloudPageReceipt, CloudReleaseChannel, ZdocSiteIndex } from '../../core/types'
import type { CloudFetchChannel } from '../../core/handoff/source-state'
import type { PinnedCloudConfigTexts, PinnedCloudPageInput } from './routing'

export interface CloudFetchBuildInput {
  repositoryRoot: string
  devRoot?: string
  pageId: string
  pageUrl: string
  pinnedInput: PinnedCloudPageInput
  configTexts: PinnedCloudConfigTexts
  masterSha: string
  devCommit?: string
  channel?: CloudFetchChannel
  navigation?: {
    sidebar_label?: string
    sidebar_position?: number
  }
  siteIndex?: ZdocSiteIndex
  betaValues?: readonly string[]
}

export interface CloudFetchBuildOutput {
  manual: 'guides' | 'guides-byoc'
  publishPath: string
  devOutputPath: string
  mdx: string
  sha256: string
}

export type CloudFetchBuildResult =
  | {
      ok: true
      pageId: string
      pageUrl: string
      outputs: CloudFetchBuildOutput[]
      receipt: CloudPageReceipt
      anchors: Record<string, string>
    }
  | {
      ok: false
      pageId: string
      pageUrl: string
      errors: CloudDocsError[]
      message: string
    }

function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

export function collectHeadingAnchors(mdxList: string[]): Record<string, string> {
  const anchors: Record<string, string> = {}
  for (const mdx of mdxList) {
    const tokens = parseMdxHeadingTokens(mdx, {})
    const used = new Set<string>()
    for (let index = 0; index < tokens.length; index += 1) {
      const token = tokens[index]
      if (token.type !== 'heading_open') continue
      const rawContent = tokens[index + 1]?.content ?? ''
      const level = Number(token.tag.slice(1))
      const explicit = /\s*\\?\{#([a-z0-9_.:-]+)\}\s*$/i.exec(rawContent)
      const rawHeading = explicit ? rawContent.slice(0, explicit.index).trim() : rawContent.trim()
      const text = headingText(rawHeading)
      const baseSlug = explicit ? explicit[1].toLowerCase() : cloudAnchor(text)
      if (!baseSlug) continue
      let targetSlug = baseSlug
      if (level !== 1) {
        for (let suffix = 1; used.has(targetSlug); suffix += 1) {
          targetSlug = `${baseSlug}-${suffix}`
        }
        used.add(targetSlug)
      }
      if (text && !Object.hasOwn(anchors, text)) anchors[text] = targetSlug
      anchors[targetSlug] = targetSlug
    }
  }
  return anchors
}

function materializePinnedConfigTempDir(configTexts: PinnedCloudConfigTexts): {
  tempRoot: string
  sharedConfigRoot: string
  hasFragmentsDir: boolean
} {
  const tempRoot = mkdtempSync(join(tmpdir(), 'zdoc-cloud-fetch-'))
  const sharedConfigRoot = join(tempRoot, 'config', 'guides', 'en')
  mkdirSync(sharedConfigRoot, { recursive: true })
  writeFileSync(join(sharedConfigRoot, 'Variables.json'), configTexts.variablesJsonText, 'utf8')
  if (configTexts.productNamesYamlText !== undefined) {
    writeFileSync(join(sharedConfigRoot, 'product-names.yaml'), configTexts.productNamesYamlText, 'utf8')
  }
  const hasFragmentsDir = configTexts.fragments.size > 0
  if (hasFragmentsDir) {
    const fragmentsDir = join(sharedConfigRoot, 'fragments')
    for (const [relPath, text] of configTexts.fragments.entries()) {
      const target = join(fragmentsDir, relPath)
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, text, 'utf8')
    }
  }
  return { tempRoot, sharedConfigRoot, hasFragmentsDir }
}

export function loadDefaultBetaValues(repositoryRoot: string): readonly string[] {
  const path = join(repositoryRoot, 'packages', 'docs-tooling', 'src', 'lark', 'meta', 'schema', 'meta.json')
  try {
    const meta = JSON.parse(readFileSync(path, 'utf8'))
    if (Array.isArray(meta?.beta) && meta.beta.every((v: unknown) => typeof v === 'string')) {
      return meta.beta
    }
  } catch {
    // Fallback to built-in default beta list when schema/meta.json is absent in minimal fixtures
  }
  return DEFAULT_CLOUD_BETA_VALUES
}

export async function buildCloudFetchPage(input: CloudFetchBuildInput): Promise<CloudFetchBuildResult> {
  const pageUrl = normalizeCloudPageUrl(input.pageUrl)
  const forbiddenImages = findForbiddenImageFiles(
    input.pinnedInput.treeFiles.map(rel => `cloud-docs/guides/pages/${input.pageId}/${rel}`),
    { file: `cloud-docs/guides/pages/${input.pageId}`, page: input.pageId },
  )
  if (forbiddenImages.length > 0) {
    return {
      ok: false,
      pageId: input.pageId,
      pageUrl,
      errors: forbiddenImages,
      message: forbiddenImages.map(e => `${e.code}: ${e.message}`).join('; '),
    }
  }

  const { tempRoot, sharedConfigRoot, hasFragmentsDir } = materializePinnedConfigTempDir(input.configTexts)
  try {
    const preprocessAdapter = createCloudPreprocessAdapter({
      sharedConfigRoot,
      hasFragmentsDir,
    })
    const adapters = createCloudCompileAdapters(preprocessAdapter)
    const siteIndex =
      input.siteIndex ??
      await buildZdocSiteIndex({
        repositoryRoot: input.repositoryRoot,
        devRoot: input.devRoot || input.repositoryRoot,
        includeSharedDocs: true,
      })

    const receiptChannel: CloudReleaseChannel =
      input.channel === 'next' || input.channel === 'retire-in-next' ? input.channel : null

    const compiled = await compileCloudPage({
      pageId: input.pageId,
      pageYamlText: input.pinnedInput.pageYamlText,
      sourceMdText: input.pinnedInput.sourceMdText,
      features: input.configTexts.features,
      variablesJsonText: input.configTexts.variablesJsonText,
      productNamesYamlText: input.configTexts.productNamesYamlText,
      tabsRulesYamlText: input.configTexts.tabsRulesYamlText,
      betaValues: input.betaValues ?? loadDefaultBetaValues(input.repositoryRoot),
      siteIndex,
      masterSha: input.masterSha,
      devCommit: input.devCommit,
      channel: receiptChannel,
      sharedConfigSha256: input.configTexts.sharedConfigSha256,
      adapters,
    })

    if ('errors' in compiled) {
      return {
        ok: false,
        pageId: input.pageId,
        pageUrl,
        errors: compiled.errors,
        message: compiled.errors.map(e => `${e.code}: ${e.message}`).join('; '),
      }
    }

    const allowedManuals = new Set(input.pinnedInput.publish.map(entry => entry.manual))
    const selectedOutputs = compiled.outputs.filter(out => allowedManuals.has(out.manual))
    if (selectedOutputs.length === 0) {
      return {
        ok: false,
        pageId: input.pageId,
        pageUrl,
        errors: [],
        message: `Cloud page "${input.pageId}" has no compiled outputs matching selected manuals (${[...allowedManuals].join(', ') || 'none'})`,
      }
    }

    const customEditUrl = customEditUrlForPage(input.pageId)
    const outputs: CloudFetchBuildOutput[] = []
    const receiptOutputs = []
    for (const out of selectedOutputs) {
      assertAllowedCloudGuidesOutputPath(out.devOutputPath, `cloud page ${input.pageId}`)
      const finalizedMdx = finalizeCloudFetchFrontMatter(out.mdx, {
        pageId: input.pageId,
        customEditUrl,
        navigation: input.navigation,
        releaseChannel: input.channel || 'current',
      })
      const finalSha = sha256Hex(finalizedMdx)
      outputs.push({
        manual: out.manual,
        publishPath: out.publishPath,
        devOutputPath: out.devOutputPath,
        mdx: finalizedMdx,
        sha256: finalSha,
      })
      const existingReceiptOut = compiled.receipt.outputs.find(item => item.manual === out.manual)
      receiptOutputs.push({
        manual: out.manual,
        path: out.devOutputPath,
        sha256: finalSha,
        ...(existingReceiptOut?.channels ? { channels: existingReceiptOut.channels } : {}),
      })
    }

    const receipt: CloudPageReceipt = validateCloudHandoffReceipt(
      {
        ...compiled.receipt,
        outputs: receiptOutputs,
      },
      input.pageId,
      input.pinnedInput.publish,
    )

    return {
      ok: true,
      pageId: input.pageId,
      pageUrl,
      outputs,
      receipt,
      anchors: collectHeadingAnchors(outputs.map(o => o.mdx)),
    }
  } finally {
    rmSync(tempRoot, { recursive: true, force: true })
  }
}
