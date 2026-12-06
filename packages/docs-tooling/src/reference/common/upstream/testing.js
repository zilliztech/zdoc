'use strict'

// Hermetic fetch doubles for the upstream lanes' tests (design/13 §2.5).
// Nothing here touches the network: a double answers from a route table and
// throws on any URL it was not told about, so a stray request fails the test
// instead of quietly returning undefined.

// A JSON response. `ok` follows the status. `headers` is a plain object that
// becomes a Map: real fetch exposes a case-insensitive Headers, this one is
// case-sensitive, so name headers the way the lanes read them (`link`).
// `arrayBuffer` is absent on purpose: a raw-bytes reader keeps its own double
// (the REST watchdog's spec-bytes routes do), so a route wired through this
// fixture fails loudly instead of reading JSON as bytes.
function jsonResponse(body, {status = 200, headers = {}} = {}) {
  return {ok: status >= 200 && status < 300, status, headers: new Map(Object.entries(headers)), json: async () => body}
}

// The same response with a `Link: <next>; rel="next"` header, the shape the
// Link-pagination reader follows.
function jsonWithNext(body, next, {status = 200} = {}) {
  return jsonResponse(body, {status, headers: {link: `<${next}>; rel="next"`}})
}

// A fetch double answering from `routes`. The first route whose pattern
// matches the URL responds: a string pattern matches with url.includes(), a
// function is called with (url, init). A response is returned as is, or
// called with (url, init) when it is a function. No match throws.
function fetchStub(routes) {
  return async (url, init) => {
    const route = routes.find(([pattern]) => (typeof pattern === 'function' ? pattern(url, init) : url.includes(pattern)))
    if (!route) throw new Error(`unexpected fetch: ${url}`)
    const [, response] = route
    return typeof response === 'function' ? response(url, init) : response
  }
}

// Wrap any fetch double so a test can assert on the exact URL and headers a
// lane sent. Each call is recorded before it is forwarded.
function recordingFetch(inner, requests) {
  return async (url, init) => {
    requests.push({url, headers: init?.headers})
    return inner(url, init)
  }
}

module.exports = {fetchStub, jsonResponse, jsonWithNext, recordingFetch}
