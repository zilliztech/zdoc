import { parseStrictJson } from '../shared-docs/core/updates/canonical.ts'
import type { TocChannel } from '../toc/core/types.ts'
import { readFiles } from './git.ts'
import type { productRoutes } from './sources.ts'

type Routes = ReturnType<typeof productRoutes>
type Gap = { status: 'unverified' | 'waiting-sync'; reason: string }
export type Scope = { channel: TocChannel; issue?: Gap }
type Row = { page?: string; receipt?: string; output_sha256?: string }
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

function publication(root: string, dev: string, site: 'en' | 'zh-CN') {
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
    const fallbacks = new Set(data.fallbacks?.map(item => item.page))
    return (page: string) => {
      if (fallbacks.has(page)) return '本次发布回退到旧版本'
      const claims = rows.filter(row => row?.page === page)
      if (claims.length !== 1) return '发布清单中的页面缺失或重复'
      if (site === 'zh-CN' && claims[0].receipt !== dir + page + '.json') return '中文发布清单中的回执路径不符'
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
    const reason = problem(page)
    return (manual: string): Scope => {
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
