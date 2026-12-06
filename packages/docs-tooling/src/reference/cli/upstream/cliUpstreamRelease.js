'use strict'

// Release-side GitHub helpers shared by the CLI upstream lane (design/13 §3.1,
// §6 P3): the watchdog and the refresh lane must agree on what the newest
// published release is, so the release lookup lives here once instead of
// drifting between two callers. The GitHub access and pagination it reads
// through are the shared upstream reader (design/13 §2.5).

const {GITHUB_API, githubJson: sharedGithubJson, githubList: sharedGithubList} = require('../../common/upstream/github')
const {compareVersions, parseVersion: parseSemver} = require('../../common/upstream/semver')

// Only the CLI's own release tags count. The mirror also carries installers
// and other artifacts; a tag that does not parse as zilliz-v<semver> is not a
// docs pin candidate.
const RELEASE_TAG = /^zilliz-v(\d+)\.(\d+)\.(\d+)$/

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

// Every GitHub failure in this lane carries the lane's own code. The lane
// sends no X-GitHub-Api-Version, so the error prefix is all it adds to the
// shared reader.
const GITHUB = Object.freeze({errorPrefix: 'CLI_UPSTREAM_GITHUB_API_FAILED'})

const githubJson = (fetchImpl, url, token) => sharedGithubJson(fetchImpl, url, token, GITHUB)

// Paginated list read. Tag order is not a documented semver order, so callers
// must not assume the newest release is on page 1; the Link header is followed
// for a bounded number of pages instead.
async function githubList(fetchImpl, url, token, {maxPages = 5} = {}) {
    return sharedGithubList(fetchImpl, url, token, {maxPages, ...GITHUB})
}

// The CLI's versions are strict major.minor.patch. A pre-release is neither a
// pin candidate here (RELEASE_TAG would not match it) nor a version to the
// shared parser.
function parseVersion(version) {
    return parseSemver(version, {errorPrefix: 'CLI_UPSTREAM_VERSION_INVALID'})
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
