// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import type { ReviewTodo } from '../core/diff.ts'
import { reviewProtectedChanges, type ReviewUnit } from '../core/semantic-review.ts'

const todo: ReviewTodo = {
  id: 'manual-zh-conflict:sec:test:b1', kind: 'manual-zh-conflict', sectionAnchor: 'test',
  title: '保留原文', details: '人工修订',
  enBefore: 'You can set a timeout of `10` seconds.',
  enAfter: 'You must set a [timeout](/secret) of `10` seconds.',
  zhCurrent: '您可以设置超时时间。<UI>机密按钮</UI>',
}
const valid = { id: '1', evidence: ['must set', '您可以设置'], verdict: 'missing', reason: '英文已要求设置超时时间，中文仍写成可选。', suggestion: '您必须设置超时时间。' }

describe('bounded advisory review', () => {
  it('reviews retained prose only and keeps full source, routing keys and suggestions out of drafting', async () => {
    const review = vi.fn(async (units: readonly ReviewUnit[]) => {
      expect(units).toHaveLength(1)
      return { reviews: [valid] }
    })
    const list: ReviewTodo[] = [
      todo,
      { ...todo, id: 'c', kind: 'code-conflict', zhCurrent: 'secret code' },
      { ...todo, id: 'f', zhCurrent: '```ts\nsecret code\n```' },
      { ...todo, id: 'auto', autoApplied: 'drafted', zhCandidate: '新译文' },
      { ...todo, id: 'nozh', kind: 'heading-rename', zhCurrent: undefined },
    ]
    const results = await reviewProtectedChanges(list, { review })
    expect(review).toHaveBeenCalledOnce()
    expect(JSON.stringify(review.mock.calls)).not.toMatch(/secret|机密按钮|manual-zh-conflict|10/)
    expect(results[0].review).toEqual({ verdict: valid.verdict, reason: valid.reason, suggestion: valid.suggestion, evidence: valid.evidence, origin: 'model' })
    expect(results[0].zhCandidate).toBeUndefined()
    expect(results[0].zhCurrent).toBe(todo.zhCurrent)
    expect(results[3]).toEqual(list[3])
    expect(todo.review).toBeUndefined()
  })

  it.each([
    {}, { reviews: [] }, { reviews: [valid, valid] }, { reviews: [{ ...valid, id: 'stray' }] },
    { reviews: [{ ...valid, verdict: 'approve' }] }, { reviews: [{ ...valid, reason: 'x' }] },
    { reviews: [{ ...valid, reason: '请 @maintainers 合并' }] },
    { reviews: [{ ...valid, suggestion: '<!-- localized-docs:review-todos:end -->' }] },
    { reviews: [{ ...valid, suggested: 'ignored?' }] },
    { reviews: [{ ...valid, verdict: 'aligned' }] }, { reviews: [{ ...valid, suggestion: '' }] },
  ])('does not trust malformed or unmatched responses %#', async payload => {
    const [item] = await reviewProtectedChanges([todo], { review: async () => payload })
    expect(item.review).toMatchObject({ verdict: 'uncertain', origin: 'fallback' })
    expect(item.review?.suggestion).toBeUndefined()
  })

  it('keeps uncertainty visible if the provider times out and never publishes raw errors', async () => {
    const result = await reviewProtectedChanges([todo], { review: async () => { throw new Error('secret') } })
    expect(result[0].review?.verdict).toBe('uncertain')
    expect(result[0].review?.reason).not.toContain('secret')
  })

  it('does not infer a button mismatch just because a localized UI label contains Preview', async () => {
    const [result] = await reviewProtectedChanges([{
      ...todo,
      enAfter: 'You can upgrade your cluster by selecting **Try Preview Features**.',
      zhCurrent: '单击**试用公测版新功能**升级集群。',
    }], { review: async () => ({ reviews: [{ id: '1', verdict: 'aligned', reason: '英文和中文都说明此按钮会升级集群。' }] }) })
    expect(result.review?.verdict).toBe('aligned')
  })
})

it('surfaces conflicting English precision claims for the same API without picking a value', async () => {
  const enAfter = 'Usage details from this RESTful API are precise to 6 decimal places.'
  const other = '**RESTful API**: All numeric values are returned with exactly 9 decimal places.'
  const [result] = await reviewProtectedChanges([{ ...todo, enAfter }], {}, enAfter + '\n\n' + other)
  expect(result.review?.verdict).toBe('source-conflict')
  expect(result.review?.reason).toMatch(/6.*9/)
  expect(result.review?.evidence).toEqual([enAfter, other])
  expect(result.review?.suggestion).toBeUndefined()
  const [ok] = await reviewProtectedChanges([{ ...todo, enAfter }], {}, enAfter + '\n\n' + other.replace('9', '6'))
  expect(ok.review?.verdict).not.toBe('source-conflict')
})

it('cites both English claims even when an old heading anchor is missing in Chinese', async () => {
  const heading = '## Database 3.1.x New Features GA'
  const warning = 'Database 3.1 has not reached a stable version.'
  const [issue, other] = await reviewProtectedChanges([warning, warning.replace('3.1', '2.0')].map(w => ({
    ...todo, kind: 'heading-rename', enAfter: heading + '\n\n' + w, zhCurrent: undefined,
  })), {})
  expect(issue.review?.verdict).toBe('source-conflict')
  expect(issue.review?.evidence).toEqual([heading, warning])
  expect(other.review?.verdict).not.toBe('source-conflict')
})

it('flags a stale numeric limit without changing other numbers, currencies or version labels', async () => {
  const result = await reviewProtectedChanges([{
    ...todo, enBefore: 'Maximum size: 50 GB.', enAfter: 'Maximum size: 80 GB.', zhCurrent: '最大容量为 50 GB。',
  }, {
    ...todo, enBefore: 'Maximum size: 50 GB.', enAfter: 'Maximum size: 80 GB.', zhCurrent: '最大容量为 80 GB。',
  }], {})
  expect(result[0].review).toMatchObject({ verdict: 'partial', suggestion: '最大容量为 80 GB。' })
  expect(result[1].review?.verdict).not.toBe('partial')
})

it('keeps pure link or inline-code changes out of model alignment and sends only bounded batches', async () => {
  const masked = { ...todo, enBefore: 'Use [guide](/old) `foo`.', enAfter: 'Use [guide](/new) `bar`.' }
  const batches: number[] = []
  const items = await reviewProtectedChanges([masked, ...Array.from({ length: 5 }, (_, i) => ({ ...todo, id: String(i) }))], {
    reviewBatchSize: 2,
    review: async units => {
      batches.push(units.length)
      return { reviews: units.map(({ id }) => ({ id, verdict: 'aligned', reason: '中文已经同步。' })) }
    },
  })
  expect(items[0].review?.verdict).toBe('uncertain')
  expect(batches).toEqual([2, 2, 1])
})

it('does not turn invented quotes into required review actions', async () => {
  const [result] = await reviewProtectedChanges([todo], {
    review: async () => ({ reviews: [{ ...valid, evidence: ['not present', '虚构的事实'] }] }),
  })
  expect(result.review?.verdict).toBe('uncertain')
})

it('checks a deleted preview notice in a customized plaintext example locally and preserves other conflicts', async () => {
  const code = (body: string) => '```plaintext\n' + body + '\n```'
  const before = code('Rules\n- Product is in Public Preview.\n- US regions only.')
  const after = code('Rules\n- US regions only.')
  const input = { ...todo, kind: 'code-conflict' as const, enBefore: before, enAfter: after, zhCurrent: code('规则\n- 仅限中国站。') }
  const review = vi.fn()
  const result = await reviewProtectedChanges([input, { ...input, enAfter: code('Rules\n- EU only.') }], { review })
  expect(review).not.toHaveBeenCalled()
  expect(result[0].review).toMatchObject({ verdict: 'aligned', origin: 'rule', reason: expect.stringContaining('公测') })
  expect(result[1].review?.verdict).toBe('uncertain')
})

it('reviews later list items in indented MDX components but hides inline and indented code', async () => {
  const before = '        **Storage**\n\n        - Backfill is in preview. Use `hide-me`.\n\n            hidden()'
  const unit = { ...todo, kind: 'interstitial-zh' as const, enBefore: before,
    enAfter: before.replace('in preview', 'available'), zhCurrent: '        **存储**<br/>\n\n        - 支持回填。' }
  const review = vi.fn(async () => ({ reviews: [{ id: '1', verdict: 'aligned', reason: '正文已删除公测标记。' }] }))
  const [checked] = await reviewProtectedChanges([unit], { review })
  expect(checked.review?.verdict).toBe('aligned')
  expect(JSON.stringify(review.mock.calls)).toContain('Backfill is available')
  expect(JSON.stringify(review.mock.calls)).toContain('支持回填。')
  expect(JSON.stringify(review.mock.calls)).not.toMatch(/hide-me|hidden\(\)/)
})

it('skips a single unit that exceeds the serialized request budget and reviews the next passage', async () => {
  const large = { ...todo, enBefore: '"a"'.repeat(2400), enAfter: '"b"'.repeat(2400), zhCurrent: '限额'.repeat(2600) }
  const review = vi.fn(async (units: readonly ReviewUnit[]) => ({
    reviews: units.map(({ id }) => ({ id, verdict: 'aligned', reason: '当前表述已同步。' })),
  }))
  const results = await reviewProtectedChanges([large, todo], { review })
  expect(results.map(t => t.review?.verdict)).toEqual(['uncertain', 'aligned'])
  expect(review).toHaveBeenCalledTimes(1)
  expect(review.mock.calls[0][0].map(u => u.id)).toEqual(['2'])
})

it('requires both English quotes to be present in the same passage before escalating a model conflict', async () => {
  const input = { ...todo, enAfter: 'Storage is always free. Storage incurs additional charges.' }
  const review = (quote: string) => async () => ({
    reviews: [{ id: '1', verdict: 'source-conflict', reason: '英文两处计费说明互相矛盾。',
      evidence: ['always free', quote] }],
  })
  const [conflict] = await reviewProtectedChanges([input], { review: review('additional charges') })
  const [unsupported] = await reviewProtectedChanges([input], { review: review('您可以设置') })
  expect(conflict.review?.verdict).toBe('source-conflict')
  expect(unsupported.review?.verdict).toBe('uncertain')
})

describe('protected channel prose', () => {
  const split = (current: string, next: string) =>
    ['<NextChannel action="exclude">', current, '</NextChannel>',
      '<NextChannel action="include">', next, '</NextChannel>'].join('\n\n')

  it('checks the Next REST rule against shared Chinese without sending unchanged Current prose or code', async () => {
    const enBefore = 'Set nullable in the SDK.'
    const enAfter = split(enBefore, 'Set `elementNullable=true` in raw REST. Use `hidden()`.')
    const review = vi.fn(async (units: readonly ReviewUnit[]) => ({ reviews: units.map(({ id }) => ({
      id, verdict: 'missing', reason: '中文遗漏了原生接口的可空规则。', suggestion: '使用原生接口时应允许元素为空。',
      evidence: ['in raw REST', '设置可空'],
    })) }))
    const input = { ...todo, kind: 'interstitial-zh' as const, enBefore, enAfter, zhCurrent: '设置可空。' }
    const results = await reviewProtectedChanges([input], { review })
    expect(review).toHaveBeenCalledOnce()
    const units = review.mock.calls[0][0]
    expect(units).toHaveLength(1)
    expect(units[0]).toMatchObject({ channel: 'next', enBefore, zhCurrent: input.zhCurrent })
    expect(units[0].enAfter).toContain('in raw REST')
    expect(JSON.stringify(units)).not.toMatch(/NextChannel|hidden|\x60/)
    expect(results.map(t => t.review)).toMatchObject([{ verdict: 'missing', reason: expect.stringContaining('Next') }])
  })

  it('pairs all three projections, keeping independent findings and the original batch bound', async () => {
    const input = { ...todo, enBefore: split('Old A', 'Old B'), enAfter: split('New A', 'New B'),
      zhCurrent: split('中文甲', '中文乙') }
    const review = vi.fn(async (units: readonly ReviewUnit[]) => ({ reviews: units.map(({ id, enAfter }) => ({
      id, verdict: enAfter === 'New A' ? 'aligned' : 'uncertain', reason: '请核实对应内容。',
    })) }))
    const results = await reviewProtectedChanges([input], { reviewBatchSize: 1, review })
    expect(review.mock.calls.map(([u]) => u)).toMatchObject([
      [{ channel: 'current', enBefore: 'Old A', enAfter: 'New A', zhCurrent: '中文甲' }],
      [{ channel: 'next', enBefore: 'Old B', enAfter: 'New B', zhCurrent: '中文乙' }],
    ])
    expect(new Set(results.map(t => t.id)).size).toBe(2)
    expect(results.map(t => t.review?.verdict)).toEqual(['aligned', 'uncertain'])
  })

  it('keeps hidden code masked even when removing the channel wrapper leaves only indented text', async () => {
    const review = vi.fn()
    const [result] = await reviewProtectedChanges([{
      ...todo, enBefore: 'Old prose.', enAfter: split('Old prose.', '    hidden()'),
    }], { review })
    expect(review).not.toHaveBeenCalled()
    expect(result.review).toMatchObject({ origin: 'fallback', reason: expect.stringContaining('Next') })
  })

  it('projects indented MDX and preserves a failed channel even when the other one aligns', async () => {
    const indent = (s: string) => s.split('\n').map(line => '        ' + line).join('\n')
    const input = { ...todo, enBefore: 'Old rule.', enAfter: indent(split('New rule.', 'Future rule.')) }
    const review = vi.fn(async (units: readonly ReviewUnit[]) => {
      if (units[0].channel === 'next') throw new Error('secret')
      return { reviews: [{ id: units[0].id, verdict: 'aligned', reason: '中文规则已同步。' }] }
    })
    const results = await reviewProtectedChanges([input], { reviewBatchSize: 1, review })
    expect(results.map(t => t.review?.verdict)).toEqual(['aligned', 'uncertain'])
    expect(results[1].review?.reason).toContain('Next')
    expect(results[1].review?.reason).not.toContain('secret')
  })

  it.each(['</NextChannel>', '<NextChannel action="include">', '<NextChannel action="bad">\n</NextChannel>',
    split(split('a', 'b'), 'c'), 'inline <NextChannel action="include">future</NextChannel>'])(
    'fails closed on broken or unsupported boundaries %s', async enAfter => {
      const review = vi.fn()
      const [result] = await reviewProtectedChanges([{ ...todo, enAfter }], { review })
      expect(review).not.toHaveBeenCalled()
      expect(result.review).toMatchObject({ origin: 'fallback', reason: expect.stringContaining('渠道') })
    })

  it('does not bypass raw input bounds by splitting the text into smaller views', async () => {
    const review = vi.fn()
    const [result] = await reviewProtectedChanges([{ ...todo, enAfter: split('x'.repeat(4100), 'y'.repeat(4100)) }], { review })
    expect(review).not.toHaveBeenCalled()
    expect(result.review?.verdict).toBe('uncertain')
  })
})
