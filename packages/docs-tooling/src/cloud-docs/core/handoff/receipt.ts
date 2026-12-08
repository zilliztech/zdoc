import { devOutputPathForTarget, cloudReceiptPath, validateCloudPageReceipt } from '../receipt'
import type { CloudManual, CloudPageReceipt, CloudPageReceiptOutput } from '../types'
import { CLOUD_ACTIVE_SCHEMA_VERSION, CLOUD_GROUP, CLOUD_LOCALE, normalizeCloudSlugPath } from './source-state'

export { cloudReceiptPath, devOutputPathForTarget, validateCloudPageReceipt }

export const CLOUD_GUIDES_MANIFEST_DIR = 'generated/en/manifests/cloud-pages/guides' as const
export const CLOUD_GUIDES_BUNDLE_ROOT = 'tmp/docs-tooling/en/cloud-pages/guides' as const

export function cloudActiveStatePath(locale = CLOUD_LOCALE, group = CLOUD_GROUP): string {
  return `generated/${locale}/manifests/cloud-pages/${group}/active.json`
}

export function cloudPublicationPath(locale = CLOUD_LOCALE, group = CLOUD_GROUP): string {
  return `generated/${locale}/manifests/cloud-pages/${group}/_publication.json`
}

const TARGET_BY_MANUAL: Record<CloudManual, 'zilliz.saas' | 'zilliz.paas'> = {
  guides: 'zilliz.saas',
  'guides-byoc': 'zilliz.paas',
}

const MANUAL_BY_TARGET: Record<string, CloudManual> = {
  'zilliz.saas': 'guides',
  saas: 'guides',
  'zilliz.paas': 'guides-byoc',
  paas: 'guides-byoc',
  byoc: 'guides-byoc',
  'zilliz.byoc': 'guides-byoc',
}

export function targetForCloudManual(manual: CloudManual): 'zilliz.saas' | 'zilliz.paas' {
  return TARGET_BY_MANUAL[manual]
}

export function manualForCloudTarget(targetName: string): CloudManual | null {
  return MANUAL_BY_TARGET[String(targetName || '').toLowerCase()] ?? null
}

const RESERVED_CLOUD_FILES = new Set([
  'content/en/guides/home.md',
  'content/en/guides/index.md',
  'content/en/guides/guides.md',
  'content/en/byoc/home.md',
  'content/en/byoc/index.md',
  'content/en/byoc/guides.md',
])

export function isAllowedCloudGuidesOutputPath(filePath: unknown): boolean {
  if (typeof filePath !== 'string' || !filePath) return false
  if (
    filePath.startsWith('/') ||
    filePath.includes('\\') ||
    filePath.includes('%') ||
    filePath.includes('..') ||
    filePath.includes('//')
  ) {
    return false
  }
  if (!filePath.endsWith('.md')) return false
  if (RESERVED_CLOUD_FILES.has(filePath)) return false
  if (
    filePath.startsWith('content/en/guides/reference/') ||
    filePath.startsWith('content/en/byoc/reference/') ||
    filePath.startsWith('content/zh-CN/') ||
    filePath.startsWith('i18n/')
  ) {
    return false
  }
  return filePath.startsWith('content/en/guides/') || filePath.startsWith('content/en/byoc/')
}

export function assertAllowedCloudGuidesOutputPath(filePath: unknown, label = 'cloud output path'): string {
  if (!isAllowedCloudGuidesOutputPath(filePath)) {
    throw new Error(`Invalid or forbidden ${label}: "${String(filePath)}"`)
  }
  return filePath as string
}

export function validateCloudHandoffReceipt(
  value: unknown,
  expectedPageId?: string,
  expectedPublish?: ReadonlyArray<{ manual: CloudManual; path: string }>,
): CloudPageReceipt {
  const receipt = validateCloudPageReceipt(value, expectedPageId)
  const expectedByManual = expectedPublish
    ? new Map(expectedPublish.map(entry => [entry.manual, devOutputPathForTarget(entry.manual, normalizeCloudSlugPath(entry.path, 'publish.path'))]))
    : null
  if (expectedByManual && receipt.outputs.length !== expectedByManual.size) {
    throw new Error(
      `Cloud receipt ${receipt.page_id} outputs count (${receipt.outputs.length}) does not match publish count (${expectedByManual.size})`,
    )
  }
  for (const output of receipt.outputs) {
    assertAllowedCloudGuidesOutputPath(output.path, `receipt(${receipt.page_id}).output.path`)
    if (expectedByManual) {
      const expectedPath = expectedByManual.get(output.manual)
      if (!expectedPath || expectedPath !== output.path) {
        throw new Error(
          `Cloud receipt ${receipt.page_id} output path "${output.path}" does not match expected publish path "${expectedPath ?? 'none'}"`,
        )
      }
    }
  }
  return receipt
}

export interface CloudPublicationPageOutput {
  manual: CloudManual
  path: string
  sha256: string
}

export interface CloudPublicationPageEntry {
  page_url: string
  page: string
  status: 'published' | 'fallback'
  record: string
  outputs: CloudPublicationPageOutput[]
  inputs_sha256?: string
  reason?: string
}

export interface CloudPublicationAuthority {
  schema_version: 1
  locale: 'en'
  group: 'guides'
  master_commit: string
  dev_baseline_commit: string | null
  cache_eligible: boolean
  pages: CloudPublicationPageEntry[]
}

const GIT_SHA_RE = /^[0-9a-f]{40}$/
const SHA256_RE = /^[0-9a-f]{64}$/

export function validateCloudPublicationAuthority(value: unknown): CloudPublicationAuthority {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Cloud publication authority must be an object')
  }
  const doc = value as Record<string, unknown>
  if (doc.schema_version !== CLOUD_ACTIVE_SCHEMA_VERSION) {
    throw new Error(`Unsupported cloud publication schema_version: ${String(doc.schema_version)}`)
  }
  if (doc.locale !== CLOUD_LOCALE || doc.group !== CLOUD_GROUP) {
    throw new Error('Cloud publication authority must target locale "en" and group "guides"')
  }
  if (typeof doc.master_commit !== 'string' || !GIT_SHA_RE.test(doc.master_commit)) {
    throw new Error('Cloud publication authority requires a 40-char master_commit')
  }
  if (
    doc.dev_baseline_commit !== null &&
    doc.dev_baseline_commit !== undefined &&
    (typeof doc.dev_baseline_commit !== 'string' || !GIT_SHA_RE.test(doc.dev_baseline_commit))
  ) {
    throw new Error('Cloud publication authority dev_baseline_commit must be null or a 40-char SHA')
  }
  if (typeof doc.cache_eligible !== 'boolean') {
    throw new Error('Cloud publication authority cache_eligible must be a boolean')
  }
  if (!Array.isArray(doc.pages)) {
    throw new Error('Cloud publication authority pages must be an array')
  }
  const seenUrls = new Set<string>()
  const pages: CloudPublicationPageEntry[] = doc.pages.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Cloud publication page[${index}] must be an object`)
    }
    const pageEntry = item as Record<string, unknown>
    const pageUrl = normalizeCloudSlugPath(pageEntry.page_url, `publication.pages[${index}].page_url`)
    if (seenUrls.has(pageUrl)) {
      throw new Error(`Duplicate page_url in cloud publication authority: ${pageUrl}`)
    }
    seenUrls.add(pageUrl)
    if (typeof pageEntry.page !== 'string' || !pageEntry.page) {
      throw new Error(`Cloud publication page[${index}].page is required`)
    }
    if (pageEntry.status !== 'published' && pageEntry.status !== 'fallback') {
      throw new Error(`Cloud publication page[${index}].status must be "published" or "fallback"`)
    }
    const expectedRecord = cloudReceiptPath(pageEntry.page)
    if (pageEntry.record !== expectedRecord) {
      throw new Error(`Cloud publication page[${index}].record must be "${expectedRecord}"`)
    }
    if (!Array.isArray(pageEntry.outputs) || pageEntry.outputs.length === 0) {
      throw new Error(`Cloud publication page[${index}].outputs must be a non-empty array`)
    }
    const outputs: CloudPublicationPageOutput[] = pageEntry.outputs.map(out => {
      if (!out || typeof out !== 'object' || Array.isArray(out)) {
        throw new Error(`Cloud publication page[${index}] output must be an object`)
      }
      const o = out as Record<string, unknown>
      if (o.manual !== 'guides' && o.manual !== 'guides-byoc') {
        throw new Error(`Cloud publication page[${index}] output has invalid manual "${String(o.manual)}"`)
      }
      assertAllowedCloudGuidesOutputPath(o.path, `publication.pages[${index}].outputs.path`)
      if (typeof o.sha256 !== 'string' || !SHA256_RE.test(o.sha256)) {
        throw new Error(`Cloud publication page[${index}] output requires 64-char sha256`)
      }
      return { manual: o.manual, path: o.path as string, sha256: o.sha256 }
    })
    if (
      pageEntry.inputs_sha256 !== undefined &&
      (typeof pageEntry.inputs_sha256 !== 'string' || !SHA256_RE.test(pageEntry.inputs_sha256))
    ) {
      throw new Error(`Cloud publication page[${index}].inputs_sha256 is invalid`)
    }
    return {
      page_url: pageUrl,
      page: pageEntry.page,
      status: pageEntry.status,
      record: expectedRecord,
      outputs,
      ...(pageEntry.inputs_sha256 ? { inputs_sha256: pageEntry.inputs_sha256 as string } : {}),
      ...(typeof pageEntry.reason === 'string' && pageEntry.reason ? { reason: pageEntry.reason } : {}),
    }
  })
  pages.sort((a, b) => a.page_url.localeCompare(b.page_url))
  return {
    schema_version: 1,
    locale: 'en',
    group: 'guides',
    master_commit: doc.master_commit,
    dev_baseline_commit: typeof doc.dev_baseline_commit === 'string' ? doc.dev_baseline_commit : null,
    cache_eligible: doc.cache_eligible,
    pages,
  }
}

export function finalizeCloudFetchFrontMatter(
  markdown: string,
  input: {
    pageId: string
    customEditUrl?: string
    navigation?: {
      sidebar_label?: string
      sidebar_position?: number
    }
    releaseChannel?: 'current' | 'next' | 'retire-in-next'
  },
): string {
  const lines = markdown.split('\n')
  const end = lines.indexOf('---', 1)
  if (lines[0] !== '---' || end < 0) {
    throw new Error(`Cloud page ${input.pageId} compiled output requires front matter`)
  }
  const owned = new Set(['token', 'custom_edit_url', 'channel', 'sidebar_custom_props'])
  if (input.navigation?.sidebar_label !== undefined) owned.add('sidebar_label')
  if (input.navigation?.sidebar_position !== undefined) owned.add('sidebar_position')

  const front: string[] = []
  let dropping = false
  for (const line of lines.slice(1, end)) {
    const key = /^([a-z_]+):/.exec(line)?.[1]
    if (key) dropping = owned.has(key)
    else if (line && !/^\s/.test(line)) dropping = false
    if (!dropping) front.push(line)
  }
  while (front.at(-1) === '') front.pop()

  const quote = (value: string) => JSON.stringify(value.replace(/\r?\n/g, '|'))
  const fields = [
    `token: cloud-${input.pageId}`,
    ...(input.navigation?.sidebar_label === undefined
      ? []
      : [`sidebar_label: ${quote(input.navigation.sidebar_label)}`]),
    ...(input.navigation?.sidebar_position === undefined
      ? []
      : [`sidebar_position: ${input.navigation.sidebar_position}`]),
    ...(input.customEditUrl === undefined ? [] : [`custom_edit_url: ${quote(input.customEditUrl)}`]),
    ...(!input.releaseChannel || input.releaseChannel === 'current'
      ? []
      : ['channel: ' + input.releaseChannel, 'sidebar_custom_props:', `  channel: ${input.releaseChannel}`]),
  ]
  return ['---', ...front, ...fields, '', ...lines.slice(end)].join('\n')
}

