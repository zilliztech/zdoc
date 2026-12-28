// @vitest-environment node
import { expect, it } from 'vitest'
import { buildInventory, renderMarkdown } from '../report.ts'
import type { GuideOutput, GuideSource } from '../types.ts'

const master = 'a'.repeat(40)
const dev = 'b'.repeat(40)
const file = 'cloud-docs/guides/pages/sample/source.md'
const source: GuideSource = {
  file, page: 'sample', channel: null, sourceSha256: 'f'.repeat(64),
  publish: [{ manual: 'guides', path: 'sample' }],
  activeFeatures: { current: [], next: ['alpha'] },
  bindings: [{ file, line: 5, kind: 'feature', feature: 'alpha' }],
}
const view: GuideOutput = {
  manual: 'guides', path: 'content/en/guides/sample.md', status: 'verified',
  current: '# Title\n\n## Chapter\n\nExisting', next: '# Title\n\n## Chapter\n\nNew text',
}
const second = { ...source, page: 'another', file: 'cloud-docs/guides/pages/another/source.md' }
const scan = (sources: GuideSource[], outputs: GuideOutput[]) => buildInventory(master, dev,
  { pagesScanned: 4, sources, issues: [] }, () => outputs)

it('counts pages once, preserves shared switches, and compares products independently', () => {
  const byoc = { ...view, manual: 'guides-byoc' as const, path: 'content/en/byoc/sample.md', next: view.current }
  const report = scan([source, second], [view, byoc])
  expect(report).toEqual(scan([second, source], [byoc, view]))
  expect(report.features).toEqual([{ id: 'alpha', plannedVersion: null, targets: ['en/cloud/another', 'en/cloud/sample'] }])
  expect(report.targets).toHaveLength(2)
  expect(report.targets[0].views).toMatchObject([
    { product: 'SaaS', status: 'changed', diff: { unifiedDiff: expect.stringContaining('+New text') } },
    { product: 'BYOC', status: 'unchanged' },
  ])
  const text = renderMarkdown(report)
  expect(text).toContain('未排期')
  expect(text).toContain('无可见变化')
  expect(text).toContain(master + '/' + file + '#L5')
  expect(text).toContain(dev + '/content/en/guides/sample.md')
  expect(text).toContain('Chapter')
})

it('shows the distinction between unit dependencies and unclaimed parent switches', () => {
  const report = scan([source], [view])
  report.releaseUnits[0].dependsOn.push('alpha/parent')
  report.releaseUnits[0].unresolvedSwitches.push('rest/unused')
  const text = renderMarkdown(report)
  expect(text).toContain('依赖单元')
  expect(text).toContain('alpha/parent')
  expect(text).toContain('上层开关尚未归组')
  expect(text).toContain('rest/unused')
})

it('shows a feature once despite repeated bindings and shows every feature on a page', () => {
  const report = scan([{ ...source, bindings: [
    ...source.bindings, { ...source.bindings[0], line: 15 }, { ...source.bindings[0], feature: 'beta' },
  ] }], [view])
  expect(report.features.map(row => row.id)).toEqual(['alpha', 'beta'])
  expect(report.features[0].targets).toHaveLength(1)
  expect(report.targets[0].bindings).toHaveLength(3)
})

it('keeps unassigned whole pages distinct from sources with no scanner or no results', () => {
  const page = { ...source, channel: 'next' as const, bindings: [{ kind: 'channel' as const, file: 'toc/en/guides/demo.yaml' }] }
  const report = scan([page], [{ ...view, current: '' }])
  expect(report.unassigned).toEqual(['en/cloud/sample'])
  expect(report.features).toEqual([])
  expect(report.targets[0].views[0]).toMatchObject({ status: 'changed', change: 'added' })
  expect(renderMarkdown(report)).toContain('未归组')
  expect(renderMarkdown(scan([], []))).toContain('尚未接入')
})

it('distinguishes incomplete evidence from equality without swallowing unaffected views', () => {
  for (const status of ['waiting-sync', 'unverified'] as const) {
    const report = scan([source], [view, { path: 'other.md', manual: 'guides-byoc', status, reason: 'missing output' }])
    expect(report.targets[0].views[0].status).toBe('changed')
    expect(report.targets[0].views[1]).toMatchObject({ status, reason: 'missing output' })
    expect(renderMarkdown(report)).toContain('missing output')
  }
})

it('keeps untrusted MDX inside code fences, escapes headings and bounds long diffs', () => {
  const next = '## </summary><img src=x>\n\n````\n</details>\n````\n' + 'long\n'.repeat(220)
  const report = scan([source], [{ ...view, next }])
  const text = renderMarkdown(report)
  expect(text).toContain('`````diff')
  expect(text).toContain('已省略')
  expect(text).not.toMatch(/<summary>[^\n]*<img/)
})
