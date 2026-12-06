'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')

const {GITHUB_API, GITHUB_API_VERSION, githubFetch, githubJson, githubList, githubPages, nextLinkOf} = require('./github')
const {fetchStub, jsonResponse, jsonWithNext, recordingFetch} = require('./testing')

const RESOURCE = `${GITHUB_API}/repos/o/r/thing`
const ACCEPT = 'application/vnd.github+json'
const PINNED = '2022-11-28'

test('githubJson sends Accept and the bearer token only, and drops the Authorization header without a token', async () => {
  const requests = []
  const fetchImpl = recordingFetch(fetchStub([['/thing', jsonResponse({sha: 'a'})]]), requests)
  assert.deepEqual(await githubJson(fetchImpl, RESOURCE, 'secret'), {sha: 'a'})
  await githubJson(fetchImpl, RESOURCE)
  assert.deepEqual(requests, [
    {url: RESOURCE, headers: {Accept: ACCEPT, Authorization: 'Bearer secret'}},
    {url: RESOURCE, headers: {Accept: ACCEPT}},
  ])
})

test('apiVersionHeader pins the api version the REST dispatch helpers call with', async () => {
  const requests = []
  await githubJson(recordingFetch(fetchStub([['/thing', jsonResponse({})]]), requests), RESOURCE, 'secret', {apiVersionHeader: true})
  assert.equal(GITHUB_API_VERSION, PINNED)
  assert.deepEqual(requests[0].headers, {Accept: ACCEPT, 'X-GitHub-Api-Version': PINNED, Authorization: 'Bearer secret'})
})

test('a response that is not ok throws naming the URL and status, under the lane\'s error prefix', async () => {
  const failing = () => fetchStub([['/thing', jsonResponse({message: 'nope'}, {status: 403})]])
  await assert.rejects(githubJson(failing(), RESOURCE, 'secret'), {message: `GITHUB_API_FAILED: ${RESOURCE} -> 403`})
  await assert.rejects(
    githubJson(failing(), RESOURCE, 'secret', {errorPrefix: 'CLI_UPSTREAM_GITHUB_API_FAILED'}),
    {message: `CLI_UPSTREAM_GITHUB_API_FAILED: ${RESOURCE} -> 403`},
  )
})

test('githubFetch returns the response unchecked so a caller can read a status as data', async () => {
  const response = await githubFetch(fetchStub([['/thing', jsonResponse({message: 'Not Found'}, {status: 404})]]), RESOURCE, 'secret')
  assert.equal(response.status, 404)
  assert.equal(response.ok, false)
})

test('nextLinkOf reads the rel="next" target out of a Link header and returns null without one', () => {
  assert.equal(nextLinkOf(jsonWithNext([], 'https://x/y?page=2')), 'https://x/y?page=2')
  assert.equal(nextLinkOf(jsonResponse([], {headers: {
    link: '<https://x/y?page=1>; rel="prev", <https://x/y?page=3>; rel="last", <https://x/y?page=2>; rel="next"',
  }})), 'https://x/y?page=2')
  assert.equal(nextLinkOf(jsonResponse([])), null)
  assert.equal(nextLinkOf(jsonResponse([], {headers: {link: '<https://x/y?page=1>; rel="prev"'}})), null)
  // A response without header access is a list with no next page.
  assert.equal(nextLinkOf({}), null)
})

test('link pagination follows rel="next" for at most five pages by default', async () => {
  const requested = []
  // Every page points at the next one, so only the page bound ends the walk.
  const chain = url => {
    requested.push(url)
    return jsonWithNext([requested.length], `${GITHUB_API}/tags?page=${requested.length + 1}`)
  }
  assert.deepEqual(await githubList(chain, `${GITHUB_API}/tags`), [1, 2, 3, 4, 5])
  assert.deepEqual(requested, [`${GITHUB_API}/tags`, ...[2, 3, 4, 5].map(page => `${GITHUB_API}/tags?page=${page}`)])
})

test('link pagination stops at a page without a next link and accepts a larger page bound', async () => {
  const requested = []
  const onePage = recordingFetch(fetchStub([['/tags?', jsonResponse([1])]]), requested)
  assert.deepEqual(await githubList(onePage, `${GITHUB_API}/tags?per_page=100`), [1])
  assert.deepEqual(requested.map(request => request.url), [`${GITHUB_API}/tags?per_page=100`])

  // The CLI lane reads up to ten pages of commit history.
  requested.length = 0
  const chain = recordingFetch(fetchStub([['/commits', () => jsonWithNext([1], `${GITHUB_API}/commits?page=${requested.length + 1}`)]]), requested)
  assert.deepEqual(await githubList(chain, `${GITHUB_API}/commits`, null, {maxPages: 10}), Array.from({length: 10}, () => 1))
  assert.equal(requested.length, 10)
})

test('a page that is not a list, or a failed page, fails closed under the lane\'s error prefix', async () => {
  const options = {errorPrefix: 'CLI_UPSTREAM_GITHUB_API_FAILED'}
  await assert.rejects(
    githubList(fetchStub([['/tags', jsonResponse({message: 'boom'})]]), `${GITHUB_API}/tags`, null, options),
    {message: `CLI_UPSTREAM_GITHUB_API_FAILED: ${GITHUB_API}/tags is not a list`},
  )
  await assert.rejects(
    githubList(fetchStub([['/tags', jsonResponse({message: 'rate limited'}, {status: 403})]]), `${GITHUB_API}/tags`, null, options),
    {message: `CLI_UPSTREAM_GITHUB_API_FAILED: ${GITHUB_API}/tags -> 403`},
  )
  // A later page names its own URL.
  await assert.rejects(
    githubList(fetchStub([
      [url => url.endsWith('/tags'), jsonResponse([{name: 'a'}], {headers: {link: `<${GITHUB_API}/tags?page=2>; rel="next"`}})],
      [url => url.endsWith('page=2'), jsonResponse({documentation_url: 'https://x'})],
    ]), `${GITHUB_API}/tags`, null, options),
    {message: `CLI_UPSTREAM_GITHUB_API_FAILED: ${GITHUB_API}/tags?page=2 is not a list`},
  )
})

test('page pagination walks ?page=1..maxPages and leaves the stop decision to the caller', async () => {
  const requested = []
  // A short page is the caller's signal to stop, one page before the bound.
  const pages = [100, 100, 7].map((length, index) => [
    url => url.endsWith(`page=${index + 1}`),
    jsonResponse(Array.from({length}, (_, item) => item)),
  ])
  const headRefs = []
  for await (const listing of githubPages(recordingFetch(fetchStub(pages), requested), `${GITHUB_API}/pulls?state=open&per_page=100`, 'secret', {pagination: 'page'})) {
    headRefs.push(...listing)
    if (listing.length < 100) break
  }
  assert.equal(headRefs.length, 207)
  assert.deepEqual(requested.map(request => request.url), [1, 2, 3].map(page => `${GITHUB_API}/pulls?state=open&per_page=100&page=${page}`))
  assert.deepEqual(requested[0].headers, {Accept: ACCEPT, Authorization: 'Bearer secret'})
})

test('page pagination without a query string runs to the default bound', async () => {
  const requested = []
  let count = 0
  const fetchImpl = recordingFetch(fetchStub([['/pulls', jsonResponse([1])]]), requested)
  for await (const listing of githubPages(fetchImpl, `${GITHUB_API}/pulls`, null, {pagination: 'page'})) {
    count += listing.length
  }
  assert.equal(count, 5)
  assert.deepEqual(requested.map(request => request.url), [1, 2, 3, 4, 5].map(page => `${GITHUB_API}/pulls?page=${page}`))
})

test('page pagination yields whatever JSON came back and reports a failed page under the given options', async () => {
  // A non-list page is the caller's to reject: the REST listing names it GITHUB_API_UNEXPECTED.
  const oddPage = fetchStub([['/pulls', jsonResponse({message: 'boom'})]])
  for await (const listing of githubPages(oddPage, `${GITHUB_API}/pulls`, 'secret', {pagination: 'page'})) {
    assert.deepEqual(listing, {message: 'boom'})
    break
  }
  const requests = []
  const failing = recordingFetch(fetchStub([['/pulls', jsonResponse({message: 'nope'}, {status: 500})]]), requests)
  await assert.rejects(async () => {
    for await (const listing of githubPages(failing, `${GITHUB_API}/pulls`, 'secret', {pagination: 'page', apiVersionHeader: true})) {
      assert.fail(listing)
    }
  }, {message: `GITHUB_API_FAILED: ${GITHUB_API}/pulls?page=1 -> 500`})
  assert.deepEqual(requests[0].headers, {Accept: ACCEPT, 'X-GitHub-Api-Version': PINNED, Authorization: 'Bearer secret'})
})

test('an unknown pagination style fails before any request', async () => {
  await assert.rejects(async () => {
    for await (const page of githubPages(() => assert.fail('no request expected'), RESOURCE, null, {pagination: 'cursor'})) {
      assert.fail(page)
    }
  }, {message: 'UPSTREAM_GITHUB_PAGINATION: unknown pagination "cursor"'})
})
