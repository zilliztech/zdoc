#!/usr/bin/env node
'use strict'

// HTTP adapter for the cloud-sdk refresh agent describe + triage stage (plan
// 2026-12-19 §5.1, §7). The pure stage module (upstream/cloudSdkNarrativeAgent.js)
// stays network-free: this adapter injects itself as its `client`
// (`{model, decide({system, user}) -> content}`). The gateway call reuses the
// REST decide stage's URL/parsing helpers (`chatCompletionsUrl`,
// `parseModelContent`) and the same provisioned variable chain the REST
// refresh and the shared-docs advisory lane already use — the policy
// validator pins that chain, so this file adds no new secret or variable.

const {chatCompletionsUrl, parseModelContent} = require('../rest-upstream/decide-batches')

const DEFAULT_TIMEOUT_MS = 120000

// Variable chains (plan §7.1): lane-local overrides first, then the exact
// REST refresh chain. `CLOUD_SDK_AGENT_*` are workflow-internal names set by
// the refresh workflow's env (dispatch input > repo vars); outside a workflow
// the REST names resolve directly.
const MODEL_CHAIN = Object.freeze(['CLOUD_SDK_AGENT_MODEL', 'REST_UPSTREAM_AGENT_MODEL', 'AGENTIC_TRANSLATION_MODEL'])
const BASE_URL_CHAIN = Object.freeze(['CLOUD_SDK_AGENT_BASE_URL', 'REST_UPSTREAM_AGENT_BASE_URL', 'AGENTIC_BASE_URL', 'DEEPSEEK_BASE_URL'])
const MODEL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/u

function firstEnv(chain, env = process.env) {
    for (const name of chain) {
        if (env[name]) return {name, value: env[name]}
    }
    return null
}

/** Resolve the gateway wiring for the agent stage. Returns
 * `{configured: true, model, baseUrl, apiKey}` or
 * `{configured: false, reason}` naming the first missing piece. The API key
 * is read by NAME from the environment (`--api-key-env`, default
 * `AGENTIC_PROVIDER_API_KEY`): the value is never a command-line argument,
 * mirroring the REST refresh preflight. */
function resolveAgentWiring({model, baseUrl, apiKeyEnv = 'AGENTIC_PROVIDER_API_KEY', apiKey, env = process.env} = {}) {
    const resolvedModel = model || firstEnv(MODEL_CHAIN, env)?.value
    const resolvedBaseUrl = baseUrl || firstEnv(BASE_URL_CHAIN, env)?.value
    const resolvedKey = apiKey ?? env[apiKeyEnv]
    if (!resolvedKey) return {configured: false, reason: `gateway key ${apiKeyEnv} is not set`}
    if (!resolvedModel) return {configured: false, reason: `gateway model is not set (${MODEL_CHAIN.join(' -> ')})`}
    if (!MODEL_ID_PATTERN.test(resolvedModel)) return {configured: false, reason: `gateway model id is not a plain id: ${JSON.stringify(resolvedModel).slice(0, 60)}`}
    if (!resolvedBaseUrl) return {configured: false, reason: `gateway base URL is not set (${BASE_URL_CHAIN.join(' -> ')})`}
    if (!/^https?:\/\//u.test(resolvedBaseUrl)) return {configured: false, reason: 'gateway base URL must be an http(s) URL'}
    return {configured: true, model: resolvedModel, baseUrl: resolvedBaseUrl, apiKey: resolvedKey}
}

/** The stage client over the OpenAI-compatible chat-completions gateway.
 * One call per batch: temperature 0, `response_format: json_object`, the
 * stage's system prompt, and the `<candidates>` payload as the user content.
 * Transport failures throw — the stage owns retries and degrade semantics. */
function createGatewayAgentClient({model, baseUrl, apiKey, timeoutMs = DEFAULT_TIMEOUT_MS, fetchImpl = globalThis.fetch} = {}) {
    if (!model || !baseUrl || !apiKey) {
        throw new Error('CLOUD_SDK_AGENT_GATEWAY_WIRING: createGatewayAgentClient needs model, baseUrl and apiKey')
    }
    return {
        model,
        async decide({system, user}) {
            const controller = new AbortController()
            const timer = setTimeout(() => controller.abort(), timeoutMs)
            try {
                const response = await fetchImpl(chatCompletionsUrl(baseUrl), {
                    method: 'POST',
                    headers: {'content-type': 'application/json', authorization: `Bearer ${apiKey}`},
                    body: JSON.stringify({
                        model,
                        temperature: 0,
                        response_format: {type: 'json_object'},
                        messages: [
                            {role: 'system', content: system},
                            {role: 'user', content: user},
                        ],
                    }),
                    signal: controller.signal,
                })
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`)
                }
                const body = await response.json()
                const content = body.choices?.[0]?.message?.content
                // parseModelContent is the tolerant first-balanced-object
                // reader the REST decide stage uses; the stage's JSONL parser
                // runs on the returned text.
                return typeof content === 'string' ? content : parseModelContent(content)
            } finally {
                clearTimeout(timer)
            }
        },
    }
}

module.exports = {
    BASE_URL_CHAIN,
    DEFAULT_TIMEOUT_MS,
    MODEL_CHAIN,
    MODEL_ID_PATTERN,
    createGatewayAgentClient,
    resolveAgentWiring,
}
