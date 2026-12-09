import type {
  DraftLlmProvider,
  DraftLlmRequest,
  DraftLlmResponse,
  DraftLlmUnitInput,
} from '../core/draft.ts'

export interface FakeDraftLlmOptions {
  responder?: (unit: DraftLlmUnitInput, request: DraftLlmRequest) => string
  overrides?: Readonly<Record<string, string>>
  modelName?: string
}

export const DEFAULT_LLM_TIMEOUT_MS = 300_000
export const DEFAULT_MAX_UNITS_PER_BATCH = 10
export const DEFAULT_MAX_RETRIES = 1

const RETRYABLE_HTTP_STATUSES = new Set([408, 429, 500, 502, 503, 504])

export interface OpenAiCompatibleProviderConfig {
  baseUrl: string
  apiKey: string
  model: string
  timeoutMs?: number
  maxTokens?: number
  maxUnitsPerBatch?: number
  maxRetries?: number
  fetchImpl?: typeof fetch
}

function defaultFakeSynthesis(unit: DraftLlmUnitInput): string {
  const tokens = unit.expectedPlaceholders
  const tokenStr = tokens.join(' ')

  if (unit.blockKind === 'heading') {
    const hashMatch = /^(#{1,6})\s+/.exec(unit.maskedEnText)
    const hashes = hashMatch ? hashMatch[1] : '##'
    const anchorToken = tokens.find(t => t.startsWith('[[ZDOC-PROTECTED:'))
    const restTokens = tokens.filter(t => t !== anchorToken)
    const cleanText = unit.maskedEnText
      .replace(/^#{1,6}\s+/, '')
      .replace(/\[\[ZDOC-(?:UI|PROTECTED):[^\]]+\]\]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    const baseHeading = unit.curZhText
      ? unit.curZhText.replace(/^#{1,6}\s+/, '').replace(/\s*(?:\\)?\{#[^}]+\}\s*$/, '').trim()
      : `${cleanText || '小节标题'}（中文）`
    const suffixParts = [...restTokens, ...(anchorToken ? [anchorToken] : [])]
    return `${hashes} ${baseHeading}${suffixParts.length ? ` ${suffixParts.join(' ')}` : ''}`.trim()
  }

  const strippedEnglish = unit.maskedEnText
    .replace(/\[\[ZDOC-(?:UI|PROTECTED):[^\]]+\]\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  // Keep mandatory terms like Collection / Entity / Schema / Milvus / Zilliz Cloud intact
  const preservedTerms: string[] = []
  for (const term of ['Zilliz Cloud', 'Milvus', 'Collection', 'Entity', 'Schema']) {
    if (strippedEnglish.includes(term)) {
      preservedTerms.push(term)
    }
  }
  const termHint = preservedTerms.length > 0 ? `（涉及 ${preservedTerms.join('、')}）` : ''

  if (unit.curZhText) {
    const cleanZh = unit.curZhText
      .replace(/<\/?UI>/g, '')
      .replace(/<\/?NextChannel[^>]*>/gi, '')
      .replace(/[`~]{3,}/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (tokens.length === 0) {
      return `${cleanZh}（已根据最新英文更新${termHint}）。`
    }
    return `已按最新英文更新${termHint}：${tokenStr}（参考原译：${cleanZh.slice(0, 60)}）。`
  }

  if (tokens.length === 0) {
    return `已按英文起草中文说明${termHint}：${strippedEnglish.slice(0, 80)}。`
  }
  return `已按英文起草中文说明${termHint}：${tokenStr}。`
}

export class FakeDraftLlmProvider implements DraftLlmProvider {
  readonly name = 'fake'
  private readonly options: FakeDraftLlmOptions

  constructor(options: FakeDraftLlmOptions = {}) {
    this.options = options
  }

  async draft(request: DraftLlmRequest): Promise<DraftLlmResponse> {
    const proposals: Record<string, string> = {}
    for (const unit of request.units) {
      if (this.options.overrides && Object.hasOwn(this.options.overrides, unit.blockId)) {
        proposals[unit.blockId] = this.options.overrides[unit.blockId]
      } else if (this.options.responder) {
        proposals[unit.blockId] = this.options.responder(unit, request)
      } else {
        proposals[unit.blockId] = defaultFakeSynthesis(unit)
      }
    }
    return {
      proposals,
      providerName: this.name,
      model: this.options.modelName ?? 'fake-deterministic-v1',
    }
  }
}

function parsePositiveInt(raw: string | undefined): number | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!/^[1-9][0-9]*$/.test(trimmed)) return undefined
  const value = Number.parseInt(trimmed, 10)
  return Number.isSafeInteger(value) && value > 0 ? value : undefined
}

export function extractJsonObjectText(raw: string): string {
  const trimmed = raw.trim()
  const fenced = /^```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```\s*$/i.exec(trimmed)
  if (fenced) return fenced[1].trim()
  return trimmed
}

function isRetryableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const err = error as { name?: string; message?: string; status?: number }
  if (typeof err.status === 'number' && RETRYABLE_HTTP_STATUSES.has(err.status)) return true
  if (err.name === 'AbortError' || err.name === 'TimeoutError') return true
  const message = String(err.message ?? '')
  return /timed?\s*out|aborted|fetch failed|econnreset|etimedout|eai_again|socket hang up/i.test(message)
}

export class OpenAiCompatibleDraftLlmProvider implements DraftLlmProvider {
  readonly name = 'openai'
  private readonly config: OpenAiCompatibleProviderConfig

  constructor(config: OpenAiCompatibleProviderConfig) {
    this.config = config
  }

  private async requestBatch(
    request: DraftLlmRequest,
    units: readonly DraftLlmUnitInput[],
    systemPrompt: string,
  ): Promise<Record<string, string>> {
    const baseUrl = this.config.baseUrl.replace(/\/+$/, '')
    const timeoutMs = this.config.timeoutMs ?? DEFAULT_LLM_TIMEOUT_MS
    const maxRetries = this.config.maxRetries ?? DEFAULT_MAX_RETRIES
    const fetchFn = this.config.fetchImpl ?? fetch

    const userPrompt = JSON.stringify({
      pageId: request.pageId,
      manual: request.manual,
      isInitialTranslation: request.isInitialTranslation,
      units,
    })

    let lastError: unknown
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const response = await fetchFn(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.config.apiKey}`,
          },
          body: JSON.stringify({
            model: this.config.model,
            temperature: 0,
            ...(this.config.maxTokens !== undefined ? { max_tokens: this.config.maxTokens } : {}),
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          }),
          signal: AbortSignal.timeout(timeoutMs),
        })

        if (!response.ok) {
          const errText = await response.text().catch(() => '')
          const httpError = new Error(
            `OpenAI-compatible draft request failed (${response.status}): ${errText.slice(0, 300)}`,
          ) as Error & { status?: number }
          httpError.status = response.status
          throw httpError
        }

        const payload = (await response.json()) as {
          choices?: { finish_reason?: string; message?: { content?: string; reasoning_content?: string } }[]
        }
        const choice = payload.choices?.[0]
        if (choice?.finish_reason === 'length') {
          throw new Error('OpenAI-compatible draft response truncated (finish_reason=length)')
        }
        const rawContent = choice?.message?.content
        if (typeof rawContent !== 'string' || !rawContent.trim()) {
          throw new Error('OpenAI-compatible draft response missing message content')
        }

        const parsed = JSON.parse(extractJsonObjectText(rawContent)) as { proposals?: unknown }
        if (
          !parsed ||
          typeof parsed.proposals !== 'object' ||
          parsed.proposals === null ||
          Array.isArray(parsed.proposals)
        ) {
          throw new Error('OpenAI-compatible draft response must contain a "proposals" object')
        }

        const proposals: Record<string, string> = {}
        for (const [k, v] of Object.entries(parsed.proposals as Record<string, unknown>)) {
          if (typeof v !== 'string') {
            throw new Error(`OpenAI-compatible proposal for "${k}" must be a string`)
          }
          proposals[k] = v
        }
        return proposals
      } catch (error) {
        lastError = error
        if (attempt >= maxRetries || !isRetryableError(error)) {
          throw error
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error(String(lastError))
  }

  async draft(request: DraftLlmRequest): Promise<DraftLlmResponse> {
    if (request.units.length === 0) {
      return {
        proposals: {},
        providerName: this.name,
        model: this.config.model,
      }
    }

    const systemPrompt = [
      'You are a bounded Chinese (zh-CN) technical documentation translator for Zilliz Cloud Guides.',
      'Rules:',
      '1. Return ONLY a JSON object of shape { "proposals": { "<blockId>": "<translated Chinese markdown>" } }.',
      '2. Only return keys for the exact blockIds in `units`.',
      '3. NEVER alter, remove, duplicate, or fabricate [[ZDOC-UI:...]] or [[ZDOC-PROTECTED:...]] placeholders.',
      '4. NEVER emit fenced code blocks (``` or ~~~) or <NextChannel> / </NextChannel> tags.',
      '5. Translate ONLY the block in maskedEnText; when baseEnText and curZhText are provided (including when EN merged or split paragraphs), preserve existing Chinese terminology and phrasing where still applicable.',
      '',
      'Locale Contract:',
      request.localeContractFormatted,
      '',
      request.styleGuideExcerpt ? `Style Guide (Ch. 0-1):\n${request.styleGuideExcerpt}` : '',
    ]
      .filter(Boolean)
      .join('\n')

    const batchSize = Math.max(1, this.config.maxUnitsPerBatch ?? DEFAULT_MAX_UNITS_PER_BATCH)
    const mergedProposals: Record<string, string> = {}
    for (let offset = 0; offset < request.units.length; offset += batchSize) {
      const batchUnits = request.units.slice(offset, offset + batchSize)
      const batchProposals = await this.requestBatch(request, batchUnits, systemPrompt)
      Object.assign(mergedProposals, batchProposals)
    }

    return {
      proposals: mergedProposals,
      providerName: this.name,
      model: this.config.model,
    }
  }
}

export function createDraftLlmProvider(options: {
  provider: string
  fakeOptions?: FakeDraftLlmOptions
  env?: NodeJS.ProcessEnv
}): DraftLlmProvider {
  if (options.provider === 'fake') {
    return new FakeDraftLlmProvider(options.fakeOptions)
  }
  if (options.provider === 'openai') {
    const env = options.env ?? process.env
    const baseUrl = env.ZDOC_DRAFT_LLM_BASE_URL
    const apiKey = env.ZDOC_DRAFT_LLM_API_KEY
    const model = env.ZDOC_DRAFT_LLM_MODEL
    if (!baseUrl || !apiKey || !model) {
      throw new Error(
        'OpenAI-compatible draft provider requires ZDOC_DRAFT_LLM_BASE_URL, ZDOC_DRAFT_LLM_API_KEY, and ZDOC_DRAFT_LLM_MODEL',
      )
    }
    const timeoutMs =
      parsePositiveInt(env.ZDOC_DRAFT_LLM_TIMEOUT_MS) ??
      parsePositiveInt(env.TRANSLATION_AGENT_TIMEOUT_MS) ??
      DEFAULT_LLM_TIMEOUT_MS
    const maxUnitsPerBatch =
      parsePositiveInt(env.ZDOC_DRAFT_LLM_BATCH_SIZE) ?? DEFAULT_MAX_UNITS_PER_BATCH
    return new OpenAiCompatibleDraftLlmProvider({
      baseUrl,
      apiKey,
      model,
      timeoutMs,
      maxUnitsPerBatch,
    })
  }
  throw new Error(`Unsupported draft LLM provider "${options.provider}"; expected "fake" or "openai"`)
}
