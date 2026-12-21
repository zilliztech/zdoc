import { FEATURE_ID } from '../../features/schema.ts'
import { validateCloudPageId } from './config.ts'
import type {
  CloudManual,
  CloudPageConfig,
  CloudPageReceipt,
  CloudPageReceiptOutput,
  CloudReleaseChannel,
} from './types.ts'

const SHA_RE = /^[a-f0-9]{64}$/
const COMMIT_RE = /^[a-f0-9]{40}$/

export function cloudReceiptPath(pageId: string): string {
  const idCheck = validateCloudPageId(pageId)
  if ('errors' in idCheck) {
    throw new Error(idCheck.errors[0].message)
  }
  return `generated/en/manifests/cloud-pages/guides/${pageId}.json`
}

export function devOutputPathForTarget(manual: CloudManual, publishPath: string): string {
  const root = manual === 'guides-byoc' ? 'content/en/byoc' : 'content/en/guides'
  return `${root}/${publishPath}.md`
}

export function buildCloudPageReceipt(input: {
  pageId: string
  config: CloudPageConfig
  masterSha?: string | null
  devCommit?: string | null
  channel?: CloudReleaseChannel
  sourceSha256: string
  sharedConfigSha256: string
  activeFeatures?: CloudPageReceipt['active_features']
  outputs: readonly CloudPageReceiptOutput[]
}): CloudPageReceipt {
  const receipt: CloudPageReceipt = {
    schema_version: 1,
    page_id: input.pageId,
    master_sha: input.masterSha ?? null,
    dev_commit: input.devCommit ?? null,
    channel: input.channel ?? null,
    source_sha256: input.sourceSha256,
    shared_config_sha256: input.sharedConfigSha256,
    ...(input.activeFeatures ? { active_features: input.activeFeatures } : {}),
    outputs: input.outputs.map(output => ({
      manual: output.manual,
      path: output.path,
      sha256: output.sha256,
      channels: {
        current_sha256: output.channels.current_sha256,
        next_sha256: output.channels.next_sha256,
      },
    })),
    ...(input.config.legacy_feishu?.doc_token
      ? { legacy_feishu_doc_token: input.config.legacy_feishu.doc_token }
      : {}),
  }
  return receipt
}

export function validateCloudPageReceipt(value: unknown, expectedPageId?: string): CloudPageReceipt {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Cloud page receipt must be an object')
  }
  const receipt = value as Record<string, unknown>
  const allowedKeys = [
    'schema_version',
    'page_id',
    'master_sha',
    'dev_commit',
    'channel',
    'source_sha256',
    'shared_config_sha256',
    'active_features',
    'outputs',
    'legacy_feishu_doc_token',
  ]
  for (const key of Object.keys(receipt)) {
    if (!allowedKeys.includes(key)) {
      throw new Error(`Cloud page receipt has unknown field: ${key}`)
    }
  }
  for (const required of [
    'schema_version',
    'page_id',
    'master_sha',
    'dev_commit',
    'channel',
    'source_sha256',
    'shared_config_sha256',
    'outputs',
  ]) {
    if (!Object.hasOwn(receipt, required)) {
      throw new Error(`Cloud page receipt missing required field: ${required}`)
    }
  }
  if (receipt.schema_version !== 1) {
    throw new Error('Cloud page receipt schema_version must be 1')
  }
  if (typeof receipt.page_id !== 'string' || 'errors' in validateCloudPageId(receipt.page_id)) {
    throw new Error('Cloud page receipt has invalid page_id')
  }
  if (expectedPageId !== undefined && receipt.page_id !== expectedPageId) {
    throw new Error(`Cloud page receipt page_id mismatch: expected ${expectedPageId}, got ${receipt.page_id}`)
  }
  for (const commitKey of ['master_sha', 'dev_commit'] as const) {
    const val = receipt[commitKey]
    if (val !== null && (typeof val !== 'string' || !COMMIT_RE.test(val))) {
      throw new Error(`Cloud page receipt ${commitKey} must be a 40-char lowercase SHA or null`)
    }
  }
  if (receipt.channel !== null && receipt.channel !== 'next' && receipt.channel !== 'retire-in-next') {
    throw new Error('Cloud page receipt channel must be null, "next", or "retire-in-next"')
  }
  for (const shaKey of ['source_sha256', 'shared_config_sha256'] as const) {
    if (typeof receipt[shaKey] !== 'string' || !SHA_RE.test(receipt[shaKey] as string)) {
      throw new Error(`Cloud page receipt ${shaKey} must be a sha256 hex digest`)
    }
  }
  if (
    Object.hasOwn(receipt, 'legacy_feishu_doc_token') &&
    (typeof receipt.legacy_feishu_doc_token !== 'string' || !receipt.legacy_feishu_doc_token.trim())
  ) {
    throw new Error('Cloud page receipt legacy_feishu_doc_token must be a nonempty string')
  }
  if (Object.hasOwn(receipt, 'active_features')) {
    const active = receipt.active_features as Record<string, unknown> | null
    const validIds = (ids: unknown): ids is string[] =>
      Array.isArray(ids) && ids.every(id => typeof id === 'string' && FEATURE_ID.test(id)) &&
      new Set(ids).size === ids.length
    const current = active?.current
    const next = active?.next
    if (!active || Object.keys(active).length !== 2 || !validIds(current) || !validIds(next) ||
        !next.length || current.some(id => !next.includes(id))) {
      throw new Error('Cloud page receipt has invalid active_features')
    }
  }
  if (!Array.isArray(receipt.outputs) || receipt.outputs.length === 0) {
    throw new Error('Cloud page receipt outputs must be a nonempty array')
  }
  const seenManuals = new Set<string>()
  for (const item of receipt.outputs) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Cloud page receipt output entry must be an object')
    }
    const output = item as Record<string, unknown>
    for (const key of Object.keys(output)) {
      if (!['manual', 'path', 'sha256', 'channels'].includes(key)) {
        throw new Error(`Cloud page receipt output has unknown field: ${key}`)
      }
    }
    if (output.manual !== 'guides' && output.manual !== 'guides-byoc') {
      throw new Error(`Cloud page receipt output has invalid manual: ${String(output.manual)}`)
    }
    if (seenManuals.has(output.manual)) {
      throw new Error(`Cloud page receipt has duplicate output manual: ${output.manual}`)
    }
    seenManuals.add(output.manual)
    const expectedPrefix = output.manual === 'guides-byoc' ? 'content/en/byoc/' : 'content/en/guides/'
    if (typeof output.path !== 'string' || !output.path.startsWith(expectedPrefix) || !output.path.endsWith('.md')) {
      throw new Error(`Cloud page receipt output path must start with ${expectedPrefix} and end with .md`)
    }
    if (typeof output.sha256 !== 'string' || !SHA_RE.test(output.sha256)) {
      throw new Error('Cloud page receipt output sha256 must be a sha256 hex digest')
    }
    if (!output.channels || typeof output.channels !== 'object' || Array.isArray(output.channels)) {
      throw new Error('Cloud page receipt output channels must be an object')
    }
    const channels = output.channels as Record<string, unknown>
    if (
      typeof channels.current_sha256 !== 'string' ||
      !SHA_RE.test(channels.current_sha256) ||
      typeof channels.next_sha256 !== 'string' ||
      !SHA_RE.test(channels.next_sha256)
    ) {
      throw new Error('Cloud page receipt output channels digests must be sha256 hex digests')
    }
  }
  return receipt as unknown as CloudPageReceipt
}
