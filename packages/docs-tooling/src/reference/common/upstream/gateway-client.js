'use strict'

// Shared OpenAI-compatible chat-completions client factory for the common
// agent/translation runtime (US-08C). The pure shared runtime stays
// network-free; lane workflows inject this factory as `createClient`. It uses
// only the D6 shared provider wiring resolved by the runtime (base URL, model,
// API key) and never logs or persists the key.

const DEFAULT_TIMEOUT_MS = 120000

function chatCompletionsUrl(baseUrl) {
  const normalized = String(baseUrl ?? '').trim().replace(/\/+$/, '')
  if (!normalized) throw new Error('AGENT_GATEWAY_BASE_URL_REQUIRED: baseUrl is required')
  const root = normalized.endsWith('/v1') ? normalized : `${normalized}/v1`
  return `${root}/chat/completions`
}

/** Create a stage client (`{model, decide({system, user}) -> content}`). */
function createGatewayClient({
  model,
  baseUrl,
  apiKey,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = globalThis.fetch,
  temperature = 0,
  responseFormat = {type: 'json_object'},
} = {}) {
  if (!model || !baseUrl || !apiKey) {
    throw new Error('AGENT_GATEWAY_WIRING_INVALID: createGatewayClient needs model, baseUrl and apiKey')
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('AGENT_GATEWAY_FETCH_INVALID: fetchImpl must be a function')
  }
  return {
    model,
    async decide({system, user, timeoutMs: callTimeoutMs} = {}) {
      const controller = new AbortController()
      const effectiveTimeout = Number.isInteger(callTimeoutMs) && callTimeoutMs > 0 ? callTimeoutMs : timeoutMs
      const timer = setTimeout(() => controller.abort(), effectiveTimeout)
      try {
        const response = await fetchImpl(chatCompletionsUrl(baseUrl), {
          method: 'POST',
          headers: {'content-type': 'application/json', authorization: `Bearer ${apiKey}`},
          body: JSON.stringify({
            model,
            temperature,
            ...(responseFormat ? {response_format: responseFormat} : {}),
            messages: [
              {role: 'system', content: String(system ?? '')},
              {role: 'user', content: String(user ?? '')},
            ],
          }),
          signal: controller.signal,
        })
        if (!response.ok) {
          const text = typeof response.text === 'function' ? await response.text() : ''
          throw new Error(`HTTP ${response.status}: ${String(text).slice(0, 300)}`)
        }
        const body = await response.json()
        const content = body?.choices?.[0]?.message?.content
        if (typeof content !== 'string') {
          throw new Error('AGENT_GATEWAY_RESPONSE_INVALID: chat completion carried no string content')
        }
        return content
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

module.exports = {
  DEFAULT_TIMEOUT_MS,
  chatCompletionsUrl,
  createGatewayClient,
}
