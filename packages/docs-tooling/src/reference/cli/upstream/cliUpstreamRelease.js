'use strict'

// Release-side GitHub helpers shared by the CLI upstream lane (design/13 §3.1,
// §6 P3): the watchdog and the refresh lane must agree on what the newest
// published release is, so tag pagination and semantic comparison live here
// once instead of drifting between two callers.

const GITHUB_API = 'https://api.github.com'
// Only the CLI's own release tags count. The mirror also carries installers
// and other artifacts; a tag that does not parse as zilliz-v<semver> is not a
// docs pin candidate.
const RELEASE_TAG = /^zilliz-v(\d+)\.(\d+)\.(\d+)$/

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function authHeaders(token) {
    const headers = {Accept: 'application/vnd.github+json'}
    if (token) headers.Authorization = `Bearer ${token}`
    return headers
}

async function githubJson(fetchImpl, url, token) {
    const response = await fetchImpl(url, {headers: authHeaders(token)})
    if (!response.ok) fail('CLI_UPSTREAM_GITHUB_API_FAILED', `${url} -> ${response.status}`)
    return response.json()
}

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

// Paginated list read. Tag order is not a documented semver order, so callers
// must not assume the newest release is on page 1; the Link header is followed
// for a bounded number of pages instead.
async function githubList(fetchImpl, url, token, {maxPages = 5} = {}) {
    const items = []
    let next = url
    for (let page = 0; next && page < maxPages; page += 1) {
        const response = await fetchImpl(next, {headers: authHeaders(token)})
        if (!response.ok) fail('CLI_UPSTREAM_GITHUB_API_FAILED', `${next} -> ${response.status}`)
        const body = await response.json()
        if (!Array.isArray(body)) fail('CLI_UPSTREAM_GITHUB_API_FAILED', `${next} is not a list`)
        items.push(...body)
        next = nextLinkOf(response)
    }
    return items
}

function compareVersions(left, right) {
    for (let index = 0; index < 3; index += 1) {
        if (left[index] !== right[index]) return left[index] - right[index]
    }
    return 0
}

function parseVersion(version) {
    const parts = String(version).split('.').map(Number)
    if (parts.length !== 3 || parts.some(part => !Number.isInteger(part) || part < 0)) {
        fail('CLI_UPSTREAM_VERSION_INVALID', `not a semantic version: ${version}`)
    }
    return parts
}

// Newest published release on the public mirror. Tags are ordered newest-first
// by creation time, but the semantic maximum is what the pin compares against,
// so parse instead of trusting order.
function latestPublishedRelease(tags) {
    let best = null
    for (const tag of tags) {
        const match = RELEASE_TAG.exec(tag.name)
        if (!match) continue
        const version = [Number(match[1]), Number(match[2]), Number(match[3])]
        if (!best || compareVersions(version, best.version) > 0) {
            best = {version, versionText: `${match[1]}.${match[2]}.${match[3]}`, tag: tag.name, commit: tag.commit?.sha || null}
        }
    }
    if (!best) fail('CLI_UPSTREAM_NO_RELEASES', 'the mirror has no zilliz-v<semver> tags')
    return best
}

async function listReleaseTags(fetchImpl, {repository, token}) {
    return githubList(fetchImpl, `${GITHUB_API}/repos/${repository}/tags?per_page=100`, token)
}

/** Exact release lookup for a dispatch input. An unknown version fails closed
 * instead of silently pinning the newest release. */
function findReleaseTag(tags, version) {
    parseVersion(version)
    const tag = `zilliz-v${version}`
    const match = tags.find(candidate => candidate.name === tag)
    if (!match) fail('CLI_UPSTREAM_RELEASE_TAG_NOT_FOUND', `${tag} is not on the mirror`)
    return {version, versionText: version, tag, commit: match.commit?.sha || null}
}

module.exports = {
    GITHUB_API,
    RELEASE_TAG,
    compareVersions,
    findReleaseTag,
    githubJson,
    githubList,
    latestPublishedRelease,
    listReleaseTags,
    parseVersion,
}