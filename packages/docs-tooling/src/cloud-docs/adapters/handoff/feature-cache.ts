import { createHash } from 'node:crypto'
import { featureImpact } from '../../../features/impact.ts'
import { projectFeatures } from '../../../features/project.ts'
import { validateSourceShell } from '../../../localized-docs/core/assemble.ts'
import { parseCloudPageConfig } from '../../core/config.ts'
import { validateCloudHandoffReceipt } from '../../core/handoff/receipt.ts'
import { normalizeCloudPageUrl } from '../../core/handoff/routing.ts'
import { buildCloudPageReceipt } from '../../core/receipt.ts'
import type { CloudPageReceipt, ZdocSiteIndex } from '../../core/types.ts'
import {
  buildCloudFetchPage, collectHeadingAnchors, loadDefaultBetaValues,
  type CloudFetchBuildInput, type CloudFetchBuildResult,
} from './fetch-build.ts'

export type Success = Extract<CloudFetchBuildResult, { ok: true }>
type Builder = typeof buildCloudFetchPage
type WarmBundle = {
  master_sha: string
  dev_baseline_commit: string
  cache_eligible: boolean
  outcomes: { page: string; status: string; receipt?: { sha256: string } }[]
}

const hash = (bytes: string) => createHash('sha256').update(bytes).digest('hex')
export const receiptDigest = (receipt: CloudPageReceipt) => hash(JSON.stringify(receipt, null, 2) + '\n')

// Index objects contain mutable Maps and Sets. Recheck their contents even
// when a caller passes the same object to consecutive compiler calls.
function indexHash(index: ZdocSiteIndex) {
  return hash(JSON.stringify({
    routes: Array.from(index.routes, ([key, route]) =>
      [key, route.route, route.anchors ? [...route.anchors] : null]),
    redirects: [...(index.redirects ?? [])],
  }))
}

export function pageIdentity(input: CloudFetchBuildInput) {
  const { configTexts: config, pinnedInput: page, pageId, siteIndex } = input
  if (!siteIndex || !config.features || page.page !== pageId) return null
  const betaValues = input.betaValues ?? loadDefaultBetaValues(input.repositoryRoot)
  const parsed = parseCloudPageConfig(pageId, page.pageYamlText, { betaValues })
  const shell = validateSourceShell(page.sourceMdText, { page: pageId })
  if ('errors' in parsed || 'errors' in shell) return null
  const { featureIds } = projectFeatures(shell.bodyText, config.features, 'en')
  const ids = new Set(featureIds)
  // projectFeatures validates the site of direct references. Prerequisites
  // can belong to another site and still invalidate this page.
  const catalog = config.features
  for (const id of ids) {
    const declaration = catalog.get(id)
    if (!declaration) return null
    for (const dependency of declaration.depends_on) ids.add(dependency)
  }
  // pinnedInput.inputsSha256 and sharedConfigSha256 include the entire
  // catalog. Keep those publication identities out of the compiler key.
  const key = hash(JSON.stringify({
    pageId, pageUrl: input.pageUrl, channel: input.channel, navigation: input.navigation,
    yaml: page.pageYamlText, source: page.sourceMdText, files: page.treeFiles,
    publish: page.publish, betaValues, index: indexHash(siteIndex),
    variables: config.variablesJsonText, products: config.productNamesYamlText,
    tabs: config.tabsRulesYamlText, fragments: [...config.fragments],
    declarations: [...ids].sort().map(id => catalog.get(id)),
  }))
  return { key, config: parsed.config, featureIds }
}

export function reissue(input: CloudFetchBuildInput, identity: NonNullable<ReturnType<typeof pageIdentity>>, old: Pick<Success, 'outputs' | 'receipt'>): Success {
  const { pageId, pinnedInput, configTexts, channel } = input
  const outputs = structuredClone(old.outputs)
  const ids = identity.featureIds
  const receipt = buildCloudPageReceipt({
    pageId, config: identity.config, masterSha: input.masterSha, devCommit: input.devCommit,
    channel: channel === 'next' || channel === 'retire-in-next' ? channel : null,
    sourceSha256: hash(pinnedInput.sourceMdText),
    sharedConfigSha256: configTexts.sharedConfigSha256,
    activeFeatures: ids.length ? {
      current: ids.filter(id => configTexts.features!.get(id)?.stage === 'current'), next: ids,
    } : undefined,
    outputs: outputs.map(out => {
      const original = old.receipt.outputs.find(item => item.manual === out.manual)
      if (!original || original.path !== out.devOutputPath || original.sha256 !== out.sha256 ||
          hash(out.mdx) !== original.sha256) throw new Error('Invalid cached Cloud output for ' + pageId)
      return original
    }),
  })
  return {
    ok: true, pageId, pageUrl: normalizeCloudPageUrl(input.pageUrl), outputs,
    receipt: validateCloudHandoffReceipt(receipt, pageId, pinnedInput.publish),
    anchors: collectHeadingAnchors(outputs.map(out => out.mdx)),
  }
}

export function evidence(receipt: CloudPageReceipt) {
  return { master: receipt.master_sha, dev: receipt.dev_commit, receipt: receiptDigest(receipt) }
}

// Both the same-process comparison and the retained run must invalidate a
// changed source even when its projected compiler identity happens to match.
export function reuseDecision(page: string, affected: ReadonlySet<string>, key: string | undefined,
  entry: { key?: string } | undefined, miss: string) {
  if (!entry) return miss
  if (affected.has('cloud-docs/guides/pages/' + page + '/source.md')) return 'affected'
  return key && entry.key === key ? 'hit' : 'inputs-changed'
}

type Evidence = ReturnType<typeof evidence>
type Decision = { page: string; key?: string; reason: string; compiled?: Evidence; published?: Evidence }

// One offline comparison, one compiler instance. No external cache inputs.
// The caller runs a forced baseline generation and injects the returned
// builder into a second forced generation without narrowing the site plan.
export async function prepareFeatureCache(
  plan: { repositoryRoot: string; base: string; head: string; dev: string },
  warm: (build: Builder) => Promise<WarmBundle>,
) {
  const { repositoryRoot, base, head, dev } = plan
  if (!/^[a-f0-9]{40}$/.test(dev)) throw new Error('Expected a pinned dev commit')
  const impact = featureImpact(repositoryRoot, base, head)
  const affected = new Set(impact.bodies)
  const entries = new Map<string, { key?: string; result: Success }>()
  const audit: Decision[] = []
  function check(input: CloudFetchBuildInput, expected: string) {
    if (input.masterSha !== expected || input.devCommit !== dev) throw new Error('Feature cache revision mismatch')
  }
  if (impact.experiment === 'english-body-only') {
    const started = new Set<string>()
    let sealed = false
    const bundle = await warm(async input => {
      check(input, base)
      if (sealed || started.has(input.pageId)) throw new Error('Unexpected Cloud warm-up entry')
      started.add(input.pageId)
      const key = pageIdentity(input)?.key
      const result = await buildCloudFetchPage(input)
      if (!sealed && result.ok) entries.set(input.pageId, { key, result: structuredClone(result) })
      return result
    })
    sealed = true
    const pages = new Set(bundle.outcomes.map(out => out.page))
    if (bundle.master_sha !== base || bundle.dev_baseline_commit !== dev || !bundle.cache_eligible ||
        !pages.size || pages.size !== started.size || pages.size !== entries.size || pages.size !== bundle.outcomes.length ||
        bundle.outcomes.some(out => {
          const entry = entries.get(out.page)
          return out.status !== 'success' || !entry || out.receipt?.sha256 !== receiptDigest(entry.result.receipt)
        })) throw new Error('Incomplete or inconsistent Cloud cache warm-up')
  }

  const buildPageFn: Builder = async input => {
    check(input, head)
    const page = input.pageId
    const entry = entries.get(page)
    const identity = entry && pageIdentity(input)
    const key = identity?.key
    const reason = reuseDecision(page, affected, key, entry, impact.experiment === 'full' ? 'full' : 'cold')
    if (identity && entry && reason === 'hit') {
      const result = reissue(input, identity, entry.result)
      audit.push({ page, key, reason: 'hit', compiled: evidence(entry.result.receipt), published: evidence(result.receipt) })
      return result
    }
    const result = await buildCloudFetchPage(input)
    const origin = result.ok ? evidence(result.receipt) : undefined
    audit.push({ page, key, reason, compiled: origin, published: origin })
    return result
  }
  return { buildPageFn, audit, impact }
}
