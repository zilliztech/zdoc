// @vitest-environment node
import { expect, it } from 'vitest'
import { buildInventory } from '../report.ts'
import { overview } from '../overview.ts'
import type { GuideSource } from '../types.ts'

const master = 'a'.repeat(40)
const dev = 'b'.repeat(40)
const context = { repository: 'sample/zdoc', runId: 42, attempt: 1 }
const source: GuideSource = {
  page: 'sample', file: 'cloud-docs/guides/pages/sample/source.md', channel: null, sourceSha256: 'f'.repeat(64),
  activeFeatures: { current: [], next: ['alpha'] }, publish: [{ manual: 'guides', path: 'sample' }],
  bindings: [{ kind: 'feature', feature: 'alpha', file: 'sample.md' }],
}
function example() {
  const report = buildInventory(master, dev, { pagesScanned: 1, sources: [source], issues: [] }, () => [{
    manual: 'guides', path: 'content/en/guides/sample.md', status: 'verified',
    current: 'before', next: 'RESTRICTED_PREVIEW @admin </details>',
  }], [{
    source: 'REST', scanned: 3, issues: [], candidates: [{
      id: 'rest/id', label: 'PRIVATE_TITLE', file: 'api.json', evidence: ['PRIVATE_COMMENT'],
      views: [{ product: 'REST 页面', language: 'en-US', status: 'waiting-sync', reason: 'PRIVATE_REASON' }],
    }],
  }])
  report.coverage.unsupported = []
  return report
}

it('links the run and pinned outputs without copying preview data, labels, explanations or Markdown', () => {
  const report = example()
  const result = overview(report, context)
  expect(result.complete).toBe(true)
  expect(result.body).toContain('待同步')
  expect(result.body).toContain('未排期')
  expect(result.body).toContain('未归组')
  expect(result.body).toContain('actions/runs/42/attempts/1')
  expect(result.summary).toContain('alpha')
  expect(result.summary).toContain('/blob/' + dev + '/content/en/guides/sample.md')
  expect(result.parts).toEqual([])
  expect(JSON.stringify(result)).not.toMatch(/RESTRICTED|PRIVATE_|@admin/)
  expect(result).toEqual(overview(report, context))
})

it('refuses to clear pending items on an incomplete scan', () => {
  const report = example()
  report.coverage.unsupported.push('共享指南')
  expect(overview(report, context).complete).toBe(false)
  report.coverage.unsupported = []
  report.sources[0].issues.push({ file: 'private', reason: 'SECRET' })
  expect(overview(report, context).complete).toBe(false)
  report.sources[0].issues = []
  report.sources[0].candidates[0].views[0].status = 'unverified'
  expect(overview(report, context).complete).toBe(false)
  expect(() => overview(report, { ...context, repository: 'bad/../repo' })).toThrow()
})

it('packs large reports into bounded parts at item boundaries and links each covered group', () => {
  const report = example()
  report.sources[0].candidates = Array.from({ length: 8000 }, (_, i) =>
    ({ ...report.sources[0].candidates[0], id: 'rest/' + i, file: 'reference/api-' + i + '.json' }))
  const result = overview(report, context)
  expect(result.parts.length).toBeGreaterThan(1)
  expect(Buffer.byteLength(result.body)).toBeLessThan(56_000)
  expect(Buffer.byteLength(result.summary)).toBeLessThan(1_000_000)
  expect(result.parts.every(text => Buffer.byteLength(text) <= 900 * 1024)).toBe(true)
  expect(result.parts.join('').match(/reference\/api-\d+\.json/g)).toHaveLength(8000)
  expect(result.parts.join('')).not.toContain('PRIVATE')
  report.sources[0].issues.push({ file: 'api', reason: 'PRIVATE' })
  const incomplete = overview(report, context)
  expect(incomplete.complete).toBe(false)
  expect(incomplete.summary).toContain('未上传分片')
  expect(incomplete.summary).not.toContain('固定链接')
})

it('escapes path punctuation and excludes notifications from identifiers', () => {
  const report = example()
  report.targets[0].page = '@team'
  report.targets[0].file = 'docs/a)b(@team.md'
  const result = overview(report, context)
  expect(result.summary).toContain('docs/a%29b%28%40team.md')
  expect(JSON.stringify(result)).not.toContain('@')
  report.targets[0].file = '../preview'
  expect(() => overview(report, context)).toThrow()
})

it('uses separate summaries for groups that fit individually and preserves qualified SDK names', () => {
  const r = example()
  r.sources = ['Python SDK', 'Go SDK'].map((source, n) => ({
    ...r.sources[0], source, candidates: Array.from({ length: 2500 }, (_, i) => ({
      ...r.sources[0].candidates[0], id: 'en/sdk/class-' + n + '-' + i + '/__call__.md',
      file: 'shared-docs/sdk/' + 'x'.repeat(90) + '/lock.yaml',
    })),
  }))
  const { pages, parts } = overview(r, context)
  expect(parts).toHaveLength(0)
  expect(pages.every(page => Buffer.byteLength(page) < 1024 * 1024)).toBe(true)
  expect(pages.join('')).toContain('class-0-2499/__call__.md')
  expect(pages.join('')).toContain('class-1-2499/__call__.md')
})

it('identifies a REST parameter by name and includes distinct parent fields without showing sample values', () => {
  const r = example()
  r.sources[0].candidates[0].rest = {
    kind: 'property', file: 'api.json', pointer: '/api', channel: 'include',
    uses: [
      ...['job', 'worker'].map(key => ({
        path: '/lookup', method: 'get', languages: ['en-US'], location: ['responses', '200', key, 'state'],
      })),
      { path: '/lookup', method: 'get', languages: ['en-US'], location: ['parameters', '0'],
        parameter: { in: 'query', name: 'pageSize' } },
    ],
  }
  const result = overview(r, context)
  for (const key of ['job', 'worker', 'pageSize', 'query']) expect(result.body).toContain(key)
  expect(result.body).not.toContain('PRIVATE')
})

it('groups by the original plan and feature, independently of display escaping', () => {
  const report = example()
  const unit = report.releaseUnits[0]
  report.releaseUnits = ['2027/01', '2027/02'].map(plannedVersion => ({ ...unit, plannedVersion }))
  const result = overview(report, context)
  expect(result.body).toContain('2027/01')
  expect(result.body).toContain('2027/02')
  expect(result.body.match(/alpha/g)).toHaveLength(2)
})
