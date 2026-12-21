'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const {chatCompletionsUrl, createGatewayClient} = require('./gateway-client')

test('chatCompletionsUrl normalizes base URLs with or without /v1', () => {
  assert.equal(chatCompletionsUrl('https://gateway.invalid'), 'https://gateway.invalid/v1/chat/completions')
  assert.equal(chatCompletionsUrl('https://gateway.invalid/v1'), 'https://gateway.invalid/v1/chat/completions')
  assert.equal(chatCompletionsUrl('https://gateway.invalid/v1/'), 'https://gateway.invalid/v1/chat/completions')
  assert.throws(() => chatCompletionsUrl(''), /AGENT_GATEWAY_BASE_URL_REQUIRED/)
})

test('createGatewayClient posts the shared runtime prompt and returns content without leaking the key', async () => {
  const requests = []
  const client = createGatewayClient({
    model: 'translate-model',
    baseUrl: 'https://gateway.invalid/v1',
    apiKey: 'secret-key',
    fetchImpl: async (url, init) => {
      requests.push({url, headers: init.headers, body: JSON.parse(init.body)})
      return {ok: true, status: 200, json: async () => ({choices: [{message: {content: '{"translations":[]}'}}]})}
    },
  })
  assert.equal(client.model, 'translate-model')
  const content = await client.decide({system: 'system', user: 'user'})
  assert.equal(content, '{"translations":[]}')
  assert.equal(requests.length, 1)
  assert.equal(requests[0].url, 'https://gateway.invalid/v1/chat/completions')
  assert.equal(requests[0].headers.authorization, 'Bearer secret-key')
  assert.equal(requests[0].body.messages[0].content, 'system')
  assert.equal(requests[0].body.messages[1].content, 'user')
  assert.equal(JSON.stringify(requests[0].body).includes('secret-key'), false)
})

test('createGatewayClient fails closed on missing wiring and HTTP errors', async () => {
  assert.throws(() => createGatewayClient({model: 'm'}), /AGENT_GATEWAY_WIRING_INVALID/)
  const client = createGatewayClient({
    model: 'm',
    baseUrl: 'https://gateway.invalid',
    apiKey: 'k',
    fetchImpl: async () => ({ok: false, status: 503, text: async () => 'down'}),
  })
  await assert.rejects(() => client.decide({system: 's', user: 'u'}), /HTTP 503: down/)
})
