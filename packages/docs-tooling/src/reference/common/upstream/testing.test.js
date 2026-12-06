'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')

const {fetchStub, jsonResponse, jsonWithNext, recordingFetch} = require('./testing')

test('jsonResponse follows the status and exposes headers as a Map', async () => {
  const ok = jsonResponse({sha: 'a'})
  assert.equal(ok.ok, true)
  assert.equal(ok.status, 200)
  assert.deepEqual(await ok.json(), {sha: 'a'})
  assert.equal(jsonResponse({}, {status: 204}).ok, true)
  assert.equal(jsonResponse({message: 'Moved'}, {status: 301}).ok, false)
  assert.equal(jsonResponse({message: 'Not Found'}, {status: 404}).ok, false)
  assert.equal(jsonResponse([], {headers: {link: 'x'}}).headers.get('link'), 'x')
  assert.equal(jsonWithNext([], 'https://x/y?page=2').headers.get('link'), '<https://x/y?page=2>; rel="next"')
})

test('fetchStub answers from the first route whose string or function pattern matches', async () => {
  const fetchImpl = fetchStub([
    ['/tags?', jsonResponse([1])],
    ['/tags?per_page=100', jsonResponse([2])],
    [url => new URL(url).pathname.endsWith('/commits/master'), jsonResponse({sha: 'a'})],
  ])
  assert.deepEqual(await (await fetchImpl('https://x/repos/o/r/tags?per_page=100')).json(), [1])
  assert.deepEqual(await (await fetchImpl('https://x/repos/o/r/commits/master')).json(), {sha: 'a'})
})

test('fetchStub calls a function response with the URL and init', async () => {
  const seen = []
  await fetchStub([['/tags?', (url, init) => {
    seen.push({url, init})
    return jsonResponse([])
  }]])('https://x/tags?page=2', {headers: {Accept: 'a'}})
  assert.deepEqual(seen, [{url: 'https://x/tags?page=2', init: {headers: {Accept: 'a'}}}])
})

test('fetchStub throws on a URL no route announces', async () => {
  await assert.rejects(fetchStub([['/tags?', jsonResponse([])]])('https://x/rate_limit'), {message: 'unexpected fetch: https://x/rate_limit'})
})

test('recordingFetch records each request before forwarding it', async () => {
  const requests = []
  const fetchImpl = recordingFetch(fetchStub([['/tags?', jsonResponse([1])]]), requests)
  assert.deepEqual(await (await fetchImpl('https://x/tags?page=1', {headers: {Accept: 'a'}})).json(), [1])
  assert.deepEqual(requests, [{url: 'https://x/tags?page=1', headers: {Accept: 'a'}}])
})
