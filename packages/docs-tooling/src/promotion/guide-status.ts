import { isDeepStrictEqual, parseArgs } from 'node:util'
import * as z from 'zod'
import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import { isValidTocPageId } from '../toc/core/schema.ts'
import type { TocCompiledPageBinding } from '../toc/core/types.ts'
import { checkCloudInputs } from './guide-status-inputs.ts'
import { pinned, readGit } from './git-reader.ts'
import { readAuthority, readGuideOutputs } from './outputs.ts'
import { scanSharedGuides } from './shared-guides.ts'
import { guideSnapshot, productRoutes } from './sources.ts'

const uat = 'https://docs.cloud-uat3.zilliz.com'
const provenance = z.object({
  schemaVersion: z.literal(1), site: z.literal('en'), repository: z.literal('zdoc'),
  workingTree: z.enum(['clean', 'external-snapshot']), commit: z.string().regex(pinned), artifactHash: z.string().regex(/^(?!0{64}$)[a-f0-9]{64}$/),
  routeInventories: z.object({ en: z.array(z.string().startsWith('/')).min(1) }),
})
type Build = z.infer<typeof provenance>
type Snapshot = ReturnType<typeof guideSnapshot>
type Output = { status: 'verified'; current: string; next: string } | { status: 'waiting-sync' } | { status: 'unverified' }
type Observation = { status: 'observed'; build: Build } | { status: 'not-checked' | 'missing' | 'dirty' | 'unbound' | 'invalid' | 'failed' }

function options(args: string[]) {
  try {
    const { values, tokens } = parseArgs({ args, tokens: true, options: {
      master: { type: 'string' }, dev: { type: 'string' }, 'check-uat': { type: 'boolean' },
      target: { type: 'string', multiple: true }, format: { type: 'string' },
    } })
    const { master, dev, target = [], format = 'json' } = values
    if (!master || !pinned.test(master) || !dev || !pinned.test(dev) || !target.length ||
        !['json', 'markdown'].includes(format) || new Set(target).size !== target.length ||
        tokens.length !== 2 + target.length + Number(!!values.format) + Number(!!values['check-uat'])) throw new Error()
    const targets = target.map(id => {
      const [site, kind, page, ...extra] = id.split('/')
      if (site !== 'en' || (kind !== 'cloud' && kind !== 'shared') ||
          extra.length || !page || !isValidTocPageId(page)) throw new Error()
      return { id, page, shared: kind === 'shared' }
    })
    return { master, dev, targets, format, check: values['check-uat'] }
  } catch {
    throw new Error('Usage: promotion guide-status --master <commit> --dev <commit> --target en/{cloud|shared}/<page>... [--check-uat] [--format json|markdown]')
  }
}

// This is a public site observation, never the authenticated deployment record
// used by feature-release. Do not send target IDs, credentials or local paths.
async function observe(request: typeof fetch): Promise<Observation> {
  try {
    const response = await request(uat + '/build-provenance.json', {
      redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(15_000),
    })
    if (response.status !== 200 || !response.body) {
      await response.body?.cancel()
      return { status: response.status === 404 ? 'missing' : 'failed' }
    }
    const chunks: Uint8Array[] = []
    let size = 0
    const reader = response.body.getReader()
    while (true) {
      const { done, value: chunk } = await reader.read()
      if (done) break
      size += chunk.length
      if (size > 4_500_000) {
        await reader.cancel()
        return { status: 'invalid' }
      }
      chunks.push(chunk)
    }
    try {
      const raw = parseStrictJson(Buffer.concat(chunks))
      if (raw && typeof raw === 'object') {
        if ('workingTree' in raw && raw.workingTree === 'dirty') return { status: 'dirty' }
        if (!('workingTree' in raw) || (raw.workingTree !== 'clean' && raw.workingTree !== 'external-snapshot')) {
          return { status: 'unbound' }
        }
      }
      const build = provenance.parse(raw)
      const routes = build.routeInventories.en
      if (new Set(routes).size !== routes.length) return { status: 'invalid' }
      return { status: 'observed', build }
    } catch { return { status: 'invalid' } }
  } catch { return { status: 'failed' } }
}

function mounts(snapshot: Snapshot | undefined, page: string) {
  // Paired navigation moves can mount the same page twice in one manual.
  const bindings: TocCompiledPageBinding[] = snapshot?.view?.compiled.pageBindings.filter(b => b.pageId === page && !b.hidden) ?? []
  return [...new Map(bindings.map(b => [b.manual, b] as const)).values()]
}

// A successful sync run or a matching branch tip alone proves nothing about
// an individual output. Reuse the same receipts as the promotion inventory.
function outputs(root: string, input: ReturnType<typeof options>, commit: string,
  at: (sha: string) => Snapshot | undefined, checkInputs: ReturnType<typeof checkCloudInputs>) {
  const { master, targets } = input
  const shared = new Set(targets.filter(t => t.shared).map(t => t.page))
  const results = new Map<string, Output>()
  if (shared.size) {
    try {
      for (const item of scanSharedGuides(root, master, commit, shared).candidates) {
        for (const view of item.views) {
          const manual = view.product === 'SaaS' ? 'guides' : 'guides-byoc'
          results.set(item.id + '/' + manual, view)
        }
      }
    } catch { /* Missing shared inputs must not hide the Cloud results. */ }
  }
  if (targets.every(t => t.shared)) return results
  const authority = readAuthority(root, commit)
  if (!authority) return results
  const published = at(authority.master_commit)
  for (const { id, page } of targets.filter(t => !t.shared)) {
    const source = at(master)?.scan.sources.find(s => s.page === page)
    if (!source) continue
    const previous = published?.scan.sources.find(s => s.page === page)
    for (const view of readGuideOutputs(root, commit, source, authority)) {
      const prior = previous?.publish.find(m => m.manual === view.manual)
      const current = source.publish.find(m => m.manual === view.manual)
      if (view.status === 'verified' && !prior) continue
      const state = view.status !== 'verified' ? view.status
        : current?.routeChannel !== prior?.routeChannel ? 'waiting-sync' : checkInputs(commit, source, view.manual)
      results.set(id + '/' + view.manual, state === 'verified' ? view : { status: state })
    }
  }
  return results
}

function preview(observation: Observation | { status: 'changed' }, deployed: Snapshot | undefined,
  mount: TocCompiledPageBinding, dev?: Output, site?: Output) {
  if (observation.status !== 'observed') return { status: observation.status }
  const { route, manual, pageId, target } = mount
  if (!observation.build.routeInventories.en.includes(route)) return { status: 'route-missing' }
  if (!deployed?.view) return { status: 'unbound' }
  if (!mounts(deployed, pageId).some(b => b.manual === manual && b.route === route)) {
    return { status: 'unverified' }
  }
  if (productRoutes(deployed.view.compiled).get(pageId)?.[target] === 'retire-in-next') return { status: 'hidden-in-next' }
  if (!site || site.status === 'unverified') return { status: 'unverified' }
  const url = uat + route
  if (site.status === 'waiting-sync') return { status: 'inputs-differ', url }
  if (dev?.status !== 'verified' || !dev.next.trim()) return { status: 'unverified' }
  return { status: dev.next === site.next ? 'matches' : 'different-text', url }
}

export async function guideStatus(root: string, args: string[], request: typeof fetch = globalThis.fetch) {
  const input = options(args)
  const { master, dev, targets } = input
  for (const sha of [master, dev]) {
    try {
      if (readGit(root, ['cat-file', '-t', sha]).toString().trim() === 'commit') continue
    } catch { /* No command details or local paths in the report. */ }
    throw new Error('Expected available master and dev commits')
  }
  const cache = new Map<string, Snapshot | undefined>()
  function at(sha: string) {
    if (!cache.has(sha)) {
      try { cache.set(sha, guideSnapshot(root, sha)) }
      catch { cache.set(sha, undefined) }
    }
    return cache.get(sha)
  }
  const source = at(master)
  const checkInputs = checkCloudInputs(root, master, source)
  const generated = outputs(root, input, dev, at, checkInputs)
  let observation: Observation | { status: 'changed' } = { status: 'not-checked' }
  let deployed: Snapshot | undefined
  let actual: Map<string, Output> | undefined
  if (input.check) {
    observation = await observe(request)
    if (observation.status === 'observed') {
      const sha = observation.build.commit
      deployed = at(sha)
      actual = sha === dev ? generated : outputs(root, input, sha, at, checkInputs)
      const last = await observe(request)
      if (last.status !== 'observed') observation = last
      else if (!isDeepStrictEqual(observation.build, last.build)) observation = { status: 'changed' }
    }
  }
  const pages = targets.map(({ id, page, shared }) => {
    const bindings = mounts(source, page)
    const cloud = source?.scan.sources.find(row => row.page === page)
    const owner = source?.view?.pagesById.get(page)?.owner
    const found = bindings.length > 0 && (shared ? owner === 'shared-docs' && bindings.some(b => generated.has(id + '/' + b.manual))
      : owner === 'cloud-docs' && !!cloud)
    const products = (found ? bindings : []).map(mount => {
      const key = id + '/' + mount.manual
      const output = generated.get(key)
      return {
        manual: mount.manual, route: mount.route, generated: output?.status ?? 'unverified',
        nextVsCurrent: output?.status !== 'verified' ? 'unknown'
          : output.current === output.next ? 'same' : !output.next ? 'removed' : !output.current ? 'added' : 'modified',
        uat: preview(observation, deployed, mount, output, actual?.get(key)),
      }
    })
    return { id, source: found ? 'present' : 'unverified', products }
  })
  const site = observation.status === 'observed'
    ? { status: observation.status, workingTree: observation.build.workingTree, commit: observation.build.commit, artifactHash: observation.build.artifactHash }
    : { status: observation.status }
  const checkedAt = new Date().toISOString()
  if (input.format === 'json') return JSON.stringify({ master, dev, checkedAt, site, pages }, null, 2) + '\n'
  const labels: Record<string, string> = {
    present: 'Present', unverified: 'Unverified', verified: 'Verified', 'waiting-sync': 'Waiting for sync',
    observed: 'Observed', 'not-checked': 'Not checked', missing: 'No build record', invalid: 'Invalid build record',
    dirty: 'Dirty build tree', unbound: 'Cannot bind build to Git', failed: 'Could not read build', changed: 'Build changed during check', 'route-missing': 'Route missing',
    'hidden-in-next': 'Hidden in Next', matches: 'Matches dev', 'inputs-differ': 'Inputs differ', 'different-text': 'Text differs',
    unknown: '—', same: 'Same text', removed: 'Removed', added: 'Added', modified: 'Modified',
  }
  const lines = ['# English guide progress', '', 'Checked ' + checkedAt,
    '', '| Guide | Product | Source at master | Generated on dev | Next vs Current | UAT Next |', '| --- | --- | --- | --- | --- | --- |']
  for (const { id, source, products } of pages) {
    if (!products.length) lines.push(`| ${id} | — | ${labels[source]} | — | — | — |`)
    for (const product of products) {
      const label = product.manual === 'guides' ? 'Cloud' : 'BYOC'
      const status = labels[product.uat.status]
      const link = product.uat.url ? `[${status}](${product.uat.url})` : status
      lines.push(`| ${id} | ${label} | ${labels[source]} | ${labels[product.generated]} | ${labels[product.nextVsCurrent]} | ${link} |`)
    }
  }
  return [...lines, '', 'This compares pinned source and generated text with the observed UAT build. It does not check rendered visibility, approval or production.',
    '', 'Master `' + master + '` · dev `' + dev + '`' + (site.commit ? ' · UAT `' + site.commit + '`' : ''), ''].join('\n')
}
