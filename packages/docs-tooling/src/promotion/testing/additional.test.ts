// @vitest-environment node
import { expect, it } from 'vitest'
import { collect, type SourceResult } from '../additional.ts'
import { buildInventory, renderMarkdown } from '../report.ts'

const make = (input: SourceResult[]) => buildInventory('a'.repeat(40), 'b'.repeat(40),
  { pagesScanned: 36, sources: [], issues: [] }, () => [], input)
const rest: SourceResult = { source: 'REST', scanned: 1, candidates: [], issues: [] }

it('keeps failed, not yet supported and empty scans separate', () => {
  const missing = collect('中文指南', () => { throw new Error('/work/secret') })
  const report = make([rest, missing])
  expect(report.coverage.unsupported).not.toContain('REST')
  expect(report.coverage.unsupported).not.toContain('中文指南')
  expect(report.coverage.unsupported).toContain('Terraform')
  expect(report.sources).toMatchObject([
    { source: 'REST', scanned: 1, comparable: 0, issues: [] },
    { source: '中文指南', scanned: 0, issues: [{ reason: expect.any(String) }] },
  ])
  const text = renderMarkdown(report)
  expect(text).toContain('暂无待提升内容')
  expect(text).toContain('扫描未完成')
  expect(text).not.toContain('secret')
})

it('counts a gate once, provides compact views and distinguishes reconstructed downloads from deployed pages', () => {
  const report = make([{ ...rest, candidates: [{
    id: 'rest/demo', label: 'GET /demo</summary>\n<img>', file: 'demo.json', evidence: ['</code>'],
    views: [
      { product: 'REST 页面', language: 'en-US', status: 'verified', path: 'demo.mdx', current: '', next: 'New' },
      { product: 'REST 页面', language: 'zh-CN', status: 'unverified', reason: '缺少页面' },
    ],
    downloads: [{ operation: 'GET /demo', asset: 'en/openapi/zilliz-v2.json', language: 'en-US', status: 'absent' }],
  }] }])
  expect(report.sources[0].comparable).toBe(0)
  expect(report.sources[0].candidates[0].views).toMatchObject([{ status: 'changed' }, { status: 'unverified' }])
  const text = renderMarkdown(report)
  expect(text).toContain('en-US')
  expect(text).toContain('zh-CN')
  expect(text).toContain('+New')
  expect(text).toContain('缺少页面')
  expect(text).toContain('本地重建')
  expect(text).toContain('未包含')
  expect(text).not.toContain('<img>')
  expect(text).not.toContain('/undefined')
  expect(JSON.stringify(report)).not.toContain('"next":"New"')
})

it('keeps lock-only pages visible outside the pending count and reports missing SDKs individually', () => {
  const page = { id: 'en/sdk/go/list', label: 'List', file: 'lock.yaml', evidence: ['仅版本不同'] }
  const report = make([{ source: 'Go SDK', scanned: 3, issues: [], candidates: [
    { ...page, views: [{ product: 'Go SDK', language: 'en', status: 'verified', current: 'Old', next: 'Old' }] },
    { ...page, id: 'en/sdk/go/get', views: [{ product: 'Go SDK', language: 'en', status: 'verified', current: 'A', next: 'B' }] },
    { ...page, id: 'en/sdk/go/put', views: [{ product: 'Go SDK', language: 'en', status: 'unverified', reason: '缺少文件' }] },
  ] }])
  expect(report.coverage.unsupported).not.toContain('Go SDK')
  expect(report.coverage.unsupported).toContain('C++ SDK')
  expect(report.sources[0]).toMatchObject({ comparable: 2, changed: 1, unchanged: 1, incomplete: 1 })
  expect(renderMarkdown(report)).toContain('无可见变化 · 1 项')
})
