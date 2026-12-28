import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import type { TocChannel } from '../toc/core/types.ts'
import { readFiles } from './git.ts'
import type { productRoutes } from './sources.ts'

type Routes = ReturnType<typeof productRoutes>
type Gap = { status: 'unverified' | 'waiting-sync'; reason: string }
export type Scope = { channel: TocChannel; issue?: Gap }
type Row = { page?: string; record?: string | { record_id?: string }; receipt?: string; output_sha256?: string }
type Publication = { schema_version?: number; active?: { pages: Row[] }; pages?: Row[]; fallbacks?: Row[] }

// A single malformed blob must not hide other products in a Git batch.
export function publishedFiles(root: string, dev: string, paths: string[]): Map<string, string> {
  try {
    return readFiles(root, dev, paths)
  } catch {
    if (paths.length <= 1) return new Map()
    const mid = Math.floor(paths.length / 2)
    return new Map([...publishedFiles(root, dev, paths.slice(0, mid)), ...publishedFiles(root, dev, paths.slice(mid))])
  }
}

export function publication(root: string, dev: string, site: 'en' | 'zh-CN'): (page: string, manual?: string) => string | undefined {
  const group = site === 'en' ? 'shared-pages' : 'localized-pages'
  const dir = 'generated/' + site + '/manifests/' + group + '/guides/'
  const file = dir + '_publication.json'
  try {
    const text = readFiles(root, dev, [file]).get(file)
    // Older snapshots only have individual receipts. A claim in a batch
    // record, when present, must agree with the page-level evidence.
    if (text === undefined) return () => undefined
    const data = parseStrictJson(Buffer.from(text)) as Publication
    const rows = site === 'en' ? data.active?.pages : data.pages
    if (data.schema_version !== 1 || !Array.isArray(rows) || !Array.isArray(data.fallbacks ?? [])) throw new Error()
    const fallbacks = new Set(data.fallbacks?.map(item => {
      const record = typeof item.record === 'string' ? item.record : item.record?.record_id
      const key = site === 'en' ? record : item.page
      if (!key) throw new Error()
      return key
    }))
    const receipts = site === 'zh-CN'
      ? publishedFiles(root, dev, rows.flatMap(r => r?.page && /^[a-z0-9_-]+$/i.test(r.page) ? [dir + r.page + '.json'] : []))
      : new Map<string, string>()
    return (page: string, manual?: string) => {
      const claims = rows.filter(row => row?.page === page)
      if (claims.length !== 1) return '发布清单中的页面缺失或重复'
      const claim = claims[0]
      const id = site === 'en' ? claim.record : page
      if (typeof id !== 'string') return '发布清单缺少页面标识'
      if (fallbacks.has(id)) return '本次发布回退到旧版本'
      if (site !== 'zh-CN') return
      if (claim.receipt !== dir + page + '.json') return '中文发布清单中的回执路径不符'
      // The localized authority pins the primary output only.
      try {
        const raw = parseStrictJson(Buffer.from(receipts.get(claim.receipt) ?? '')) as {
          output?: { sha256?: string; path?: string }
        }
        // A BYOC-only page uses its BYOC file as the primary output too.
        const primary = raw.output?.path?.startsWith('content/zh-CN/byoc/') ? 'guides-byoc' : 'guides'
        if (manual === primary && (!claim.output_sha256 || claim.output_sha256 !== raw.output?.sha256)) {
          return '中文发布清单与主产品回执摘要不符'
        }
      } catch {
        return '无法核对中文主产品回执'
      }
    }
  } catch {
    return () => '发布清单无效'
  }
}

// One receipt channel can cover different SaaS and BYOC routes. Compare
// their effective mounts, keeping each product's decision independent.
export function guideScopes(root: string, dev: string, site: 'en' | 'zh-CN', current: Routes | undefined,
  previous: () => Routes) {
  const problem = publication(root, dev, site)
  let prior: Routes | undefined
  try { prior = previous() } catch { /* An unavailable route must not be treated as current. */ }
  return (page: string, channel: TocChannel, evidence: string[]) => {
    return (manual: string): Scope => {
      const reason = problem(page, manual)
      const target = manual === 'guides' ? 'saas' : 'paas'
      const route = current?.get(page)?.[target]
      const before = prior?.get(page)?.[target]
      const effective = route === undefined ? channel : route ?? 'current'
      if (effective !== channel) evidence.push('目录 · ' + (target === 'saas' ? 'SaaS' : 'BYOC') + ' · ' + effective)
      if (reason) return { channel: effective, issue: { status: 'unverified', reason } }
      if (before !== undefined && before !== route) {
        return { channel: effective, issue: { status: 'waiting-sync', reason: '该产品的目录通道尚未同步' } }
      }
      if (before === undefined && effective !== channel) {
        return { channel: effective, issue: { status: 'unverified', reason: '无法核实已发布的产品目录通道' } }
      }
      return { channel: effective }
    }
  }
}
