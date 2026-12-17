'use strict'

// cloud-sdk pin-resolution adapter (design/13 §5.4, design/15 §5, design/14 §2.3).
//
// The pin is a released zilliz-sdk version, never a branch. Unlike the public
// Terraform provider, the SDK source and its release tags live in the *private*
// monorepo `zilliztech/zilliz-cloud` (CD1: annotated `zilliz-sdk-v<X.Y.Z>` tags
// are applied automatically on PyPI publish, so the release→commit mapping is
// exact). The public PyPI page tells us which versions exist; the monorepo tag
// list tells us which of them are tagged and at which commit.
//
// Nothing here writes the lock: pins move only through reviewed refresh work
// (P2). Downloading and re-extracting the pinned source lives in
// cloudSdkSkeleton.js, and the shared loop entry point is
// scripts/cloud-sdk-upstream/drift-watchdog.js.

const {GITHUB_API, githubPages} = require('../../common/upstream/github')
const {compareVersions, parseVersion} = require('../../common/upstream/semver')

const PINNED_TAG = /^zilliz-sdk-v(\d+\.\d+\.\d+)$/

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

// The committed pin. Shape follows the lane's own lock contract
// (contracts/cloud-sdk-upstream-lock.schema.json): a single source with the
// monorepo directory, the release tag and its peeled commit.
function loadCloudSdkUpstreamLock(lockPath) {
    const fs = require('node:fs')
    let lock
    try {
        lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'))
    } catch (error) {
        fail('CLOUD_SDK_UPSTREAM_LOCK_INVALID', `${lockPath} is not readable JSON (${error.message})`)
    }
    const source = lock?.source
    if (lock?.schemaVersion !== '1.0' || typeof source?.id !== 'string' || typeof source?.repository !== 'string') {
        fail('CLOUD_SDK_UPSTREAM_LOCK_INVALID', `${lockPath} carries no source identity`)
    }
    if (typeof source.path !== 'string' || typeof source.package !== 'string') {
        fail('CLOUD_SDK_UPSTREAM_LOCK_INVALID', `${lockPath} carries no monorepo path or package name`)
    }
    if (typeof source.release?.version !== 'string' || typeof source.release?.tag !== 'string') {
        fail('CLOUD_SDK_UPSTREAM_LOCK_INVALID', `${lockPath} carries no release pin`)
    }
    if (typeof source.pin?.commit !== 'string' || !/^[a-f0-9]{40}$/.test(source.pin.commit)) {
        fail('CLOUD_SDK_UPSTREAM_LOCK_INVALID', `${lockPath} carries no pinned commit`)
    }
    return {lock, source}
}

// `zilliz-sdk-v0.1.2` is the only tag shape this lane pins. Anything else on
// the monorepo (other products' tags, release branches) is not a candidate and
// is ignored; a semver-suffixed pre-release is reported but never tracked.
function parseSdkTag(tag) {
    const stable = PINNED_TAG.exec(tag)
    if (stable) {
        return {
            tag,
            version: stable[1],
            triple: parseVersion(stable[1], {errorPrefix: 'CLOUD_SDK_UPSTREAM_TAG_INVALID'}),
            preRelease: null,
        }
    }
    const pre = /^zilliz-sdk-v(\d+\.\d+\.\d+)-([0-9A-Za-z.-]+)$/.exec(tag)
    if (pre) {
        return {
            tag,
            version: `${pre[1]}-${pre[2]}`,
            triple: parseVersion(pre[1], {errorPrefix: 'CLOUD_SDK_UPSTREAM_TAG_INVALID'}),
            preRelease: pre[2],
        }
    }
    return null
}

const TAGS_PAGE_SIZE = 100

/** Scan the private monorepo's tag list. The listener paginates through the
 * Link header; a page-limit hit is surfaced as `truncated` so the report can
 * carry it (the terraform P1 review lesson: never truncate silently). */
async function scanSdkTags(fetchImpl, {repository, token, maxPages = 10}) {
    const pages = githubPages(fetchImpl, `${GITHUB_API}/repos/${repository}/tags?per_page=${TAGS_PAGE_SIZE}`, token, {
        pagination: 'link',
        maxPages,
        errorPrefix: 'CLOUD_SDK_UPSTREAM_GITHUB_API_FAILED',
    })
    const tags = []
    let pageCount = 0
    let lastPageLength = 0
    for await (const page of pages) {
        pageCount += 1
        lastPageLength = Array.isArray(page) ? page.length : 0
        for (const entry of page) {
            const parsed = parseSdkTag(entry?.name)
            if (parsed) tags.push({...parsed, commit: typeof entry.commit?.sha === 'string' ? entry.commit.sha : null})
        }
    }
    const truncated = pageCount >= maxPages && lastPageLength >= TAGS_PAGE_SIZE
    return {tags, truncated}
}

async function listSdkTags(fetchImpl, options) {
    const {tags} = await scanSdkTags(fetchImpl, options)
    return tags
}

function latestOf(tags, {preRelease = false}) {
    const candidates = tags.filter(tag => (tag.preRelease !== null) === preRelease)
    let latest = null
    for (const tag of candidates) {
        if (!latest || compareVersions(tag.triple, latest.triple) > 0) latest = tag
    }
    return latest
}

const latestStableRelease = tags => latestOf(tags, {preRelease: false})
const latestPreRelease = tags => latestOf(tags, {preRelease: true})

function releaseState({pinned, latestStable}) {
    if (!latestStable) return 'current'
    return compareVersions(latestStable.triple, pinned.triple) > 0 ? 'ahead' : 'current'
}

/** Exact tag lookup for a dispatch input. An unknown version fails closed
 * instead of silently pinning the newest release (CLI lane precedent). */
function findSdkReleaseTag(tags, version) {
    parseVersion(version, {errorPrefix: 'CLOUD_SDK_UPSTREAM_VERSION_INVALID'})
    const tag = `zilliz-sdk-v${version}`
    const match = tags.find(candidate => candidate.tag === tag)
    if (!match) fail('CLOUD_SDK_UPSTREAM_RELEASE_TAG_NOT_FOUND', `${tag} is not on ${'the monorepo'}`)
    return match
}

module.exports = {
    GITHUB_API,
    PINNED_TAG,
    findSdkReleaseTag,
    latestOf,
    latestPreRelease,
    latestStableRelease,
    listSdkTags,
    loadCloudSdkUpstreamLock,
    parseSdkTag,
    releaseState,
    scanSdkTags,
}
