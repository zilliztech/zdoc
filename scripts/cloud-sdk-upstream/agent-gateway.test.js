'use strict'

// Gateway adapter tests: every request lands on an injected fake fetchImpl
// against https://gateway.invalid — nothing here touches the network, a real
// model, or a real credential.

const assert = require('node:assert/strict')
const test = require('node:test')

const {
    MODEL_ID_PATTERN,
    createGatewayAgentClient,
    resolveAgentWiring,
} = require('./agent-gateway')

const WIRING = {model: 'gateway-model', baseUrl: 'https://gateway.invalid/v1', apiKey: 'test-key'}

function okFetch(content = '{"id":"hub:x","verdict":"skip","reason":"ok"}') {
    return async (url, init) => {
        return {
            ok: true,
            status: 200,
            json: async () => ({choices: [{message: {content}}]}),
            // Exposed for the request-shape assertions below.
            __url: url,
            __init: init,
        }
    }
}

test('resolveAgentWiring rides the exact chain: lane override, then the REST names', () => {
    const unwired = resolveAgentWiring({env: {}})
    assert.equal(unwired.configured, false)
    assert.match(unwired.reason, /AGENTIC_PROVIDER_API_KEY is not set/)
    const keyOnly = resolveAgentWiring({env: {AGENTIC_PROVIDER_API_KEY: 'k'}})
    assert.match(keyOnly.reason, /gateway model is not set/)
    assert.match(keyOnly.reason, /CLOUD_SDK_AGENT_MODEL -> REST_UPSTREAM_AGENT_MODEL -> AGENTIC_TRANSLATION_MODEL/)
    const modelOnly = resolveAgentWiring({env: {AGENTIC_PROVIDER_API_KEY: 'k', REST_UPSTREAM_AGENT_MODEL: 'm'}})
    assert.match(modelOnly.reason, /gateway base URL is not set/)
    const wired = resolveAgentWiring({
        env: {AGENTIC_PROVIDER_API_KEY: 'k', CLOUD_SDK_AGENT_MODEL: 'lane-model', REST_UPSTREAM_AGENT_BASE_URL: 'https://rest.invalid/v1'},
    })
    assert.deepEqual(wired, {configured: true, model: 'lane-model', baseUrl: 'https://rest.invalid/v1', apiKey: 'k'}, 'the lane-local override wins over the REST chain')
    const explicit = resolveAgentWiring({model: 'm', baseUrl: 'https://x.invalid', apiKeyEnv: 'MY_KEY', env: {MY_KEY: 'k'}})
    assert.equal(explicit.configured, true)
    assert.equal(explicit.model, 'm')
    const badModel = resolveAgentWiring({model: 'bad model; rm -rf', baseUrl: 'https://x.invalid', apiKeyEnv: 'MY_KEY', env: {MY_KEY: 'k'}})
    assert.equal(badModel.configured, false, 'the model id must be a plain id (the dispatch-gate lesson)')
    assert.match(badModel.reason, /plain id/)
    const badUrl = resolveAgentWiring({model: 'm', baseUrl: 'gateway.invalid', apiKeyEnv: 'MY_KEY', env: {MY_KEY: 'k'}})
    assert.equal(badUrl.configured, false)
    assert.match(badUrl.reason, /http\(s\) URL/)
    assert.equal(MODEL_ID_PATTERN.test('provider/model-v2:latest'), true)
    assert.equal(MODEL_ID_PATTERN.test('two words'), false)
    assert.equal(MODEL_ID_PATTERN.test('-leading-dash'), false)
})

test('createGatewayAgentClient posts the house request shape to the chat-completions URL', async () => {
    let captured = null
    const fetchImpl = async (url, init) => {
        captured = {url, init}
        return {ok: true, status: 200, json: async () => ({choices: [{message: {content: '{"id":"hub:x"}\n{"id":"method:x#y"}'}}]})}
    }
    const client = createGatewayAgentClient({...WIRING, fetchImpl})
    assert.equal(client.model, 'gateway-model')
    const content = await client.decide({system: 'SYSTEM PROMPT', user: '<candidates>\n{}\n</candidates>'})
    assert.match(content, /hub:x/)
    assert.equal(captured.url, 'https://gateway.invalid/v1/chat/completions')
    const body = JSON.parse(captured.init.body)
    assert.equal(body.model, 'gateway-model')
    assert.equal(body.temperature, 0)
    assert.deepEqual(body.response_format, {type: 'json_object'})
    assert.deepEqual(body.messages.map(message => message.role), ['system', 'user'])
    assert.equal(body.messages[0].content, 'SYSTEM PROMPT')
    assert.match(body.messages[1].content, /<candidates>/)
    assert.equal(captured.init.headers.authorization, 'Bearer test-key')
})

test('a gateway failure surfaces as a thrown transport error for the stage to degrade', async () => {
    const fetchImpl = async () => ({ok: false, status: 503, json: async () => ({}), text: async () => 'unavailable'})
    const client = createGatewayAgentClient({...WIRING, fetchImpl})
    await assert.rejects(() => client.decide({system: 's', user: 'u'}), /HTTP 503/)
    // createGatewayAgentClient refuses incomplete wiring instead of building
    // a client that fails on first call.
    assert.throws(() => createGatewayAgentClient({model: 'm'}), /CLOUD_SDK_AGENT_GATEWAY_WIRING/)
})

test('the injected fetchImpl is the only transport: globalThis.fetch is never captured', async () => {
    // A regression guard for the REST suites' stub pattern: the adapter must
    // call the injected implementation, not the ambient fetch.
    let globalCalls = 0
    const originalFetch = globalThis.fetch
    globalThis.fetch = async () => {
        globalCalls += 1
        return originalFetch
    }
    try {
        const client = createGatewayAgentClient({...WIRING, fetchImpl: okFetch()})
        await client.decide({system: 's', user: 'u'})
        assert.equal(globalCalls, 0)
    } finally {
        globalThis.fetch = originalFetch
    }
})
