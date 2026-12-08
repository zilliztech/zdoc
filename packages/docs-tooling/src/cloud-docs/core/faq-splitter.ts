import { parseYaml } from '../../shared-docs/core/yaml.ts'
import { validateCloudPageId } from './config.ts'
import type { FeishuLinkIndex } from './feishu-link-rewriter.ts'
import {
  importSingleFeishuPage,
  type ImportPageManualInput,
  type ImportedCloudPage,
} from './import-feishu.ts'
import type { SaasByocVariablePair } from './saas-byoc-diff.ts'
import type { CloudDocsError, CloudManual, Variables } from './types.ts'
import { cloudError } from './types.ts'

export interface FaqRawSubpageFile {
  manual: CloudManual
  relativePath: string
  rawMdx: string
}

export interface FaqsContainerRecordInput {
  record_id: string
  doc_token: string
  title: string
  slug: string
  table_name?: string
  publish_targets?: readonly string[]
}

export interface FaqsCutoverChildRecord {
  order: number
  pageId: string
  title: string
  slug: string
  placementType: 'canonical'
  parentRecordId: string
  docsUrl: string
  targets: ('Zilliz.SaaS' | 'Zilliz.PaaS')[]
}

export interface FaqsCutoverManifest {
  schemaVersion: 1
  containerRecordId: string
  containerDocToken: string
  containerTitle: string
  targetPlacementType: 'section'
  docsLinkAction: 'clear'
  childCount: number
  childRecords: FaqsCutoverChildRecord[]
  instructions: string[]
}

export interface SplitFaqsResult {
  pages: ImportedCloudPage[]
  cutoverManifest: FaqsCutoverManifest
  excludedContainerFiles: string[]
}

const CONTENTS_SECTION_RE = /^##[ \t]+Contents\b/m
const CONTENTS_ANCHOR_LINK_RE = /\[[^\]]+\]\(#([A-Za-z0-9_.:-]+)\)/g
const H3_EXPLICIT_ANCHOR_RE = /^###[ \t]+.+?\\?\{#([A-Za-z0-9_.:-]+)\}[ \t]*$/gm

function extractBasenameNoExt(relativePath: string): string {
  const base = relativePath.split('/').at(-1) ?? relativePath
  return base.replace(/\.mdx?$/i, '')
}

function extractSidebarPositionAndTitle(rawMdx: string): { sidebarPosition: number; title?: string } {
  const normalized = rawMdx.replace(/^\uFEFF/, '').replace(/\r\n|\r/g, '\n')
  const match = /^---[ \t]*\n([\s\S]*?)\n(?:---|\.\.\.)[ \t]*(?:\n|$)/.exec(normalized)
  if (!match) return { sidebarPosition: Number.MAX_SAFE_INTEGER }
  const parsed = parseYaml(match[1], 'IMPORT_DEV_MDX_INVALID', {})
  if ('errors' in parsed) return { sidebarPosition: Number.MAX_SAFE_INTEGER }
  const fm = parsed.document.value
  if (!fm || typeof fm !== 'object' || Array.isArray(fm)) {
    return { sidebarPosition: Number.MAX_SAFE_INTEGER }
  }
  const rec = fm as Record<string, unknown>
  const pos =
    typeof rec.sidebar_position === 'number' && Number.isFinite(rec.sidebar_position)
      ? rec.sidebar_position
      : Number.MAX_SAFE_INTEGER
  const title =
    typeof rec.title === 'string'
      ? rec.title.replace(/ \| (?:Cloud|BYOC|PRIVATE)$/i, '').trim()
      : undefined
  return { sidebarPosition: pos, ...(title ? { title } : {}) }
}

function validateFaqContentsSelfLinks(
  pageId: string,
  sourceMdText: string,
  filePath: string,
): CloudDocsError[] {
  const errors: CloudDocsError[] = []
  const normalized = sourceMdText.replace(/\r\n|\r/g, '\n')
  const contentsMatch = CONTENTS_SECTION_RE.exec(normalized)
  if (!contentsMatch) {
    return errors
  }

  const afterContents = normalized.slice(contentsMatch.index + contentsMatch[0].length)
  const nextH2 = /\n##[ \t]+/m.exec(afterContents)
  const contentsBlock = nextH2 ? afterContents.slice(0, nextH2.index) : afterContents
  const faqsBody = nextH2 ? afterContents.slice(nextH2.index) : normalized

  const headingAnchors = new Set<string>()
  for (const h3 of faqsBody.matchAll(H3_EXPLICIT_ANCHOR_RE)) {
    headingAnchors.add(h3[1])
  }

  for (const link of contentsBlock.matchAll(CONTENTS_ANCHOR_LINK_RE)) {
    const anchor = link[1]
    if (!headingAnchors.has(anchor)) {
      errors.push(
        cloudError(
          'IMPORT_FAQ_ANCHOR_MISMATCH',
          `FAQ "## Contents" link "#${anchor}" does not match any explicit ### Q{#${anchor}} heading`,
          { file: filePath, page: pageId },
          undefined,
          { anchor, availableAnchors: [...headingAnchors].sort() },
        ),
      )
    }
  }

  return errors
}

export function splitFaqSubpages(input: {
  containerRecord: FaqsContainerRecordInput
  subpageFiles: readonly FaqRawSubpageFile[]
  migratedFromDevSha?: string
  variables?: Variables
  variablePairs?: readonly SaasByocVariablePair[]
  linkIndex?: FeishuLinkIndex
  betaValues: readonly string[]
}): SplitFaqsResult | { errors: CloudDocsError[] } {
  const excludedContainerFiles: string[] = []
  const grouped = new Map<
    string,
    {
      manuals: ImportPageManualInput[]
      sidebarPosition: number
      title?: string
    }
  >()

  for (const file of input.subpageFiles) {
    const pageId = extractBasenameNoExt(file.relativePath)
    if (pageId === 'faqs') {
      excludedContainerFiles.push(file.relativePath)
      continue
    }

    const idCheck = validateCloudPageId(pageId, { file: file.relativePath, page: pageId })
    if ('errors' in idCheck) {
      return { errors: idCheck.errors }
    }

    const meta = extractSidebarPositionAndTitle(file.rawMdx)
    let entry = grouped.get(pageId)
    if (!entry) {
      entry = { manuals: [], sidebarPosition: meta.sidebarPosition, title: meta.title }
      grouped.set(pageId, entry)
    } else {
      if (meta.sidebarPosition < entry.sidebarPosition) {
        entry.sidebarPosition = meta.sidebarPosition
      }
      if (!entry.title && meta.title) {
        entry.title = meta.title
      }
    }

    if (!entry.manuals.some(m => m.manual === file.manual)) {
      entry.manuals.push({
        manual: file.manual,
        path: file.relativePath.replace(/\.mdx?$/i, ''),
        rawMdx: file.rawMdx,
      })
    }
  }

  if (grouped.size === 0) {
    return {
      errors: [
        cloudError(
          'IMPORT_FAQ_EMPTY',
          `No FAQ child pages found for "faqs" container record "${input.containerRecord.record_id}"`,
          { page: 'faqs' },
        ),
      ],
    }
  }

  const orderedEntries = [...grouped.entries()].sort(
    ([idA, metaA], [idB, metaB]) =>
      metaA.sidebarPosition - metaB.sidebarPosition || idA.localeCompare(idB, 'en'),
  )

  const pages: ImportedCloudPage[] = []
  const childRecords: FaqsCutoverChildRecord[] = []
  const errors: CloudDocsError[] = []

  for (let idx = 0; idx < orderedEntries.length; idx += 1) {
    const [pageId, entry] = orderedEntries[idx]
    const imported = importSingleFeishuPage({
      pageId,
      docToken: input.containerRecord.doc_token,
      migratedFromDevSha: input.migratedFromDevSha,
      manuals: entry.manuals,
      variables: input.variables,
      variablePairs: input.variablePairs,
      linkIndex: input.linkIndex,
      betaValues: input.betaValues,
      preserveAllExplicitAnchors: true,
    })

    if ('errors' in imported) {
      errors.push(...imported.errors)
      continue
    }

    const selfLinkErrors = validateFaqContentsSelfLinks(
      pageId,
      imported.sourceMdText,
      `cloud-docs/guides/pages/${pageId}/source.md`,
    )
    if (selfLinkErrors.length > 0) {
      errors.push(...selfLinkErrors)
      continue
    }

    pages.push(imported)

    const targets: ('Zilliz.SaaS' | 'Zilliz.PaaS')[] = []
    if (imported.config.publish.some(p => p.manual === 'guides')) targets.push('Zilliz.SaaS')
    if (imported.config.publish.some(p => p.manual === 'guides-byoc')) targets.push('Zilliz.PaaS')

    childRecords.push({
      order: idx + 1,
      pageId,
      title: entry.title ?? pageId,
      slug: pageId,
      placementType: 'canonical',
      parentRecordId: input.containerRecord.record_id,
      docsUrl: `https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/${pageId}`,
      targets,
    })
  }

  if (errors.length > 0) {
    return { errors }
  }

  const cutoverManifest: FaqsCutoverManifest = {
    schemaVersion: 1,
    containerRecordId: input.containerRecord.record_id,
    containerDocToken: input.containerRecord.doc_token,
    containerTitle: input.containerRecord.title,
    targetPlacementType: 'section',
    docsLinkAction: 'clear',
    childCount: childRecords.length,
    childRecords,
    instructions: [
      `1. In Feishu Base, locate the "faqs" container record (${input.containerRecord.record_id}, doc_token=${input.containerRecord.doc_token}).`,
      `2. Change its "Placement Type" to "section" and clear its "Docs" cell (no landing page).`,
      `3. Attach ${childRecords.length} canonical child records under Parent=${input.containerRecord.record_id} pointing to cloud-docs/guides/pages/<faq-page-id> in the listed order.`,
    ],
  }

  return {
    pages,
    cutoverManifest,
    excludedContainerFiles,
  }
}
