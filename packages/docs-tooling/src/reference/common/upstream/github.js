'use strict'

// Shared GitHub REST plumbing for the upstream lanes (design/13 §2.5, D14).
//
// REST and CLI each grew the same `githubJson` — Accept plus a bearer token
// and an ok check — with two small differences. Both ride on options, so a
// caller switching to this module changes nothing on the wire:
//
//   apiVersionHeader  the REST dispatch helpers pin X-GitHub-Api-Version;
//                     the REST watchdog and the CLI lane send no such header
//   errorPrefix       the code a failed request throws under:
//                     GITHUB_API_FAILED (REST) or CLI_UPSTREAM_GITHUB_API_FAILED
//
// Pagination differs the same way and is an option of githubPages():
//   'link' follows the Link header (rel="next"), as the CLI tag listing does
//   'page' walks ?page=N, as the REST single-flight pulls listing does
//
// Deliberately not here: drift report schemas, dispatch judgment and PR
// delivery. Their shapes are the lanes' own (design/13 §2.5).

const GITHUB_API = 'https://api.github.com'
const GITHUB_API_VERSION = '2022-11-28'

function githubHeaders(token, {apiVersionHeader = false} = {}) {
  const headers = {Accept: 'application/vnd.github+json'}
  if (apiVersionHeader) headers['X-GitHub-Api-Version'] = GITHUB_API_VERSION
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

// One request, unchecked. Callers that read a status as data start here: a
// 404 is how the CLI watchdog learns that a pinned commit is gone.
async function githubFetch(fetchImpl, url, token, {apiVersionHeader = false} = {}) {
  return fetchImpl(url, {headers: githubHeaders(token, {apiVersionHeader})})
}

// One request whose body must be JSON. A response that is not ok throws,
// naming the URL and status.
async function githubJson(fetchImpl, url, token, {errorPrefix = 'GITHUB_API_FAILED', ...request} = {}) {
  const response = await githubFetch(fetchImpl, url, token, request)
  if (!response.ok) throw new Error(`${errorPrefix}: ${url} -> ${response.status}`)
  return response.json()
}

// The `Link: <url>; rel="next"` target, or null when the list has no next page.
function nextLinkOf(response) {
  const header = typeof response.headers?.get === 'function' ? response.headers.get('link') : ''
  if (!header) return null
  for (const part of header.split(',')) {
    if (!/rel="next"/.test(part)) continue
    const match = /<([^>]+)>/.exec(part.trim())
    if (match) return match[1]
  }
  return null
}

// `url` must not already carry a page parameter: the caller names the base
// list and this appends the page.
function withPage(url, page) {
  return `${url}${url.includes('?') ? '&' : '?'}page=${page}`
}

// Each page of a list as the JSON the API returned, read lazily: a caller's
// per-page validation runs before the next page is requested, and leaving the
// loop early (a return or a throw) ends the walk. `maxPages` bounds both
// styles; what a full `maxPages` means — a refusal, or simply the end — is
// the caller's decision, which is why this yields pages instead of items.
async function* githubPages(fetchImpl, url, token, {pagination = 'link', maxPages = 5, errorPrefix = 'GITHUB_API_FAILED', ...request} = {}) {
  if (pagination !== 'link' && pagination !== 'page') {
    throw new Error(`UPSTREAM_GITHUB_PAGINATION: unknown pagination "${pagination}"`)
  }
  if (pagination === 'page') {
    for (let page = 1; page <= maxPages; page += 1) {
      yield await githubJson(fetchImpl, withPage(url, page), token, {errorPrefix, ...request})
    }
    return
  }
  let next = url
  for (let page = 0; next && page < maxPages; page += 1) {
    const response = await githubFetch(fetchImpl, next, token, request)
    if (!response.ok) throw new Error(`${errorPrefix}: ${next} -> ${response.status}`)
    const body = await response.json()
    // A JSON error body must never merge into a caller's items.
    if (!Array.isArray(body)) throw new Error(`${errorPrefix}: ${next} is not a list`)
    yield body
    next = nextLinkOf(response)
  }
}

// Every item of a list, all pages concatenated.
async function githubList(fetchImpl, url, token, options) {
  const items = []
  for await (const page of githubPages(fetchImpl, url, token, options)) items.push(...page)
  return items
}

module.exports = {GITHUB_API, GITHUB_API_VERSION, githubFetch, githubHeaders, githubJson, githubList, githubPages, nextLinkOf}
