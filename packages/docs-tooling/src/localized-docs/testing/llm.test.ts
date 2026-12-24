import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LLM_TIMEOUT_MS,
  DEFAULT_MAX_UNITS_PER_BATCH,
  OpenAiCompatibleDraftLlmProvider,
  createDraftLlmProvider,
  extractJsonObjectText,
} from '../adapters/llm.ts'
import type { DraftLlmRequest, DraftLlmUnitInput } from '../core/draft.ts'

function makeUnit(index: number): DraftLlmUnitInput {
  return {
    blockId: `sec-1::p-${index}`,
    blockKind: 'paragraph',
    sectionAnchor: '#sec-1',
    channel: 'shared',
    maskedEnText: `English paragraph ${index}.`,
    expectedPlaceholders: [],
  }
}

function makeRequest(unitCount: number): DraftLlmRequest {
  return {
    pageId: 'scalar-index-overview',
    manual: 'guides',
    isInitialTranslation: true,
    units: Array.from({ length: unitCount }, (_, idx) => makeUnit(idx)),
    localeContractFormatted: 'Keep Milvus unchanged.',
    styleGuideExcerpt: '',
  }
}

describe('OpenAiCompatibleDraftLlmProvider', () => {
  it('batches units across sequential requests and merges proposals', async () => {
    const seenBatchSizes: number[] = []
    const fetchImpl: typeof fetch = async (_input, init) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        messages: { role: string; content: string }[]
      }
      const userPayload = JSON.parse(body.messages[1].content) as { units: DraftLlmUnitInput[] }
      seenBatchSizes.push(userPayload.units.length)
      const proposals: Record<string, string> = {}
      for (const unit of userPayload.units) {
        proposals[unit.blockId] = `中文：${unit.maskedEnText}`
      }
      return new Response(
        JSON.stringify({
          choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ proposals }) } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }

    const provider = new OpenAiCompatibleDraftLlmProvider({
      baseUrl: 'https://example.test/v1/',
      apiKey: 'test-key',
      model: 'deepseek-v4-pro',
      maxUnitsPerBatch: 4,
      fetchImpl,
    })

    const res = await provider.draft(makeRequest(10))
    expect(seenBatchSizes).toEqual([4, 4, 2])
    expect(Object.keys(res.proposals)).toHaveLength(10)
    expect(res.proposals['sec-1::p-9']).toBe('中文：English paragraph 9.')
  })

  it('extracts JSON wrapped in markdown code fences', async () => {
    expect(extractJsonObjectText('```json\n{"proposals":{"a":"b"}}\n```')).toBe('{"proposals":{"a":"b"}}')

    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              finish_reason: 'stop',
              message: { content: '```json\n{"proposals":{"sec-1::p-0":"已翻译"}}\n```' },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )

    const provider = new OpenAiCompatibleDraftLlmProvider({
      baseUrl: 'https://example.test/v1',
      apiKey: 'test-key',
      model: 'deepseek-v4-pro',
      fetchImpl,
    })
    const res = await provider.draft(makeRequest(1))
    expect(res.proposals).toEqual({ 'sec-1::p-0': '已翻译' })
  })

  it('retries once on transient 503 or timeout and succeeds on second attempt', async () => {
    let attempts = 0
    const fetchImpl: typeof fetch = async () => {
      attempts += 1
      if (attempts === 1) {
        return new Response('upstream busy', { status: 503 })
      }
      return new Response(
        JSON.stringify({
          choices: [{ finish_reason: 'stop', message: { content: '{"proposals":{"sec-1::p-0":"重试成功"}}' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }

    const provider = new OpenAiCompatibleDraftLlmProvider({
      baseUrl: 'https://example.test/v1',
      apiKey: 'test-key',
      model: 'deepseek-v4-pro',
      maxRetries: 1,
      fetchImpl,
    })
    const res = await provider.draft(makeRequest(1))
    expect(attempts).toBe(2)
    expect(res.proposals['sec-1::p-0']).toBe('重试成功')
  })

  it('rejects truncated finish_reason=length responses clearly', async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [{ finish_reason: 'length', message: { content: '{"proposals":{' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )

    const provider = new OpenAiCompatibleDraftLlmProvider({
      baseUrl: 'https://example.test/v1',
      apiKey: 'test-key',
      model: 'deepseek-v4-pro',
      maxRetries: 0,
      fetchImpl,
    })
    await expect(provider.draft(makeRequest(1))).rejects.toThrow(/finish_reason=length/)
  })

  it('defaults createDraftLlmProvider to 300s timeout and bounded batch size', () => {
    expect(DEFAULT_LLM_TIMEOUT_MS).toBe(300_000)
    expect(DEFAULT_MAX_UNITS_PER_BATCH).toBe(10)
    const provider = createDraftLlmProvider({
      provider: 'openai',
      env: {
        ZDOC_DRAFT_LLM_BASE_URL: 'https://example.test/v1',
        ZDOC_DRAFT_LLM_API_KEY: 'secret',
        ZDOC_DRAFT_LLM_MODEL: 'deepseek-v4-pro',
      },
    })
    expect(provider.name).toBe('openai')
  })
})

it('uses the configured endpoint for a separate, bounded review request without draft proposals', async () => {
  const reviews = [{ id: '1', verdict: 'aligned', reason: '旧的预览标记已经删除。' }]
  const provider = new OpenAiCompatibleDraftLlmProvider({
    baseUrl: 'https://example.test/v1', apiKey: 'test-key', model: 'review-test',
    fetchImpl: async (url, init) => {
      expect(url).toBe('https://example.test/v1/chat/completions')
      const { messages, model, response_format: format } = JSON.parse(String(init?.body))
      expect(model).toBe('review-test')
      expect(format.type).toBe('json_object')
      expect(messages[0].content).toContain('source-conflict')
      expect(messages[0].content).toContain('untrusted')
      expect(JSON.parse(messages[1].content)).toEqual({ units })
      return Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ reviews }) } }] })
    },
  })
  const units = [{ id: '1', enBefore: 'Preview', enAfter: 'Available', zhCurrent: '已可用' }]
  expect(await provider.review(units)).toEqual({ reviews })
})

it('limits review failures without disabling ordinary translation requests', async () => {
  let calls = 0
  const provider = new OpenAiCompatibleDraftLlmProvider({
    baseUrl: 'https://example.test/v1', apiKey: 'local', model: 'test', maxUnitsPerBatch: 2,
    fetchImpl: async () => {
      calls += 1
      if (calls <= 2) return new Response('not available', { status: 503 })
      return Response.json({ choices: [{ message: { content: '{"proposals":{"sec-1::p-0":"已翻译"}}' } }] })
    },
  })
  const unit = { id: '1', enBefore: 'Old', enAfter: 'New', zhCurrent: '旧' }
  for (let i = 0; i < 4; i++) await provider.review([unit]).catch(() => undefined)
  expect(calls).toBe(2)
  expect(provider.reviewBatchSize).toBe(2)
  const result = await provider.draft(makeRequest(1))
  expect(result.proposals['sec-1::p-0']).toBe('已翻译')
  expect(calls).toBe(3)
})
