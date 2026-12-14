'use strict'

// Terraform provider pin-resolution adapter (design/13 §4.1, design/14 §2.3).
//
// The pin is a released provider version, never a branch (D10: stable only —
// a release candidate is report data, never a drift signal). The drift signal
// is a newer *stable* release on the public repository
// `zilliztech/terraform-provider-zillizcloud`; there is no private-repo probe
// because the provider source and its releases are public.
//
// Nothing here writes the lock: pins move only through reviewed refresh work
// (P2). This module is pure resolution — downloading and re-extracting the
// pinned schema lives in verifyTerraformSkeleton.js, and the shared loop entry
// point is scripts/terraform-upstream/drift-watchdog.js.

const {GITHUB_API, githubPages} = require('../../common/upstream/github')
const {compareVersions, parseVersion} = require('../../common/upstream/semver')

const STABLE_TAG = /^v(\d+\.\d+\.\d+)$/
const PRE_RELEASE_TAG = /^v(\d+\.\d+\.\d+)-([0-9A-Za-z.-]+)$/

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

// The committed pin: source facts (repository, provider name, release tag,
// SHA256SUMS asset anchor) plus the pinned tag commit.
function loadTerraformUpstreamLock(lockPath) {
    const fs = require('node:fs')
    let lock
    try {
        lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'))
    } catch (error) {
        fail('TERRAFORM_UPSTREAM_LOCK_INVALID', `${lockPath} is not readable JSON (${error.message})`)
    }
    const source = lock?.source
    if (lock?.schemaVersion !== '1.0' || typeof source?.id !== 'string' || typeof source?.repository !== 'string') {
        fail('TERRAFORM_UPSTREAM_LOCK_INVALID', `${lockPath} carries no source identity`)
    }
    if (typeof source.provider !== 'string' || typeof source.release?.version !== 'string' || typeof source.release?.tag !== 'string') {
        fail('TERRAFORM_UPSTREAM_LOCK_INVALID', `${lockPath} carries no release pin`)
    }
    if (typeof source.release.asset?.name !== 'string' || typeof source.release.asset.sha256 !== 'string') {
        fail('TERRAFORM_UPSTREAM_LOCK_INVALID', `${lockPath} carries no checksum anchor`)
    }
    if (typeof source.pin?.commit !== 'string') {
        fail('TERRAFORM_UPSTREAM_LOCK_INVALID', `${lockPath} carries no pinned commit`)
    }
    return {lock, source}
}

// `v0.6.47` is stable; `v0.6.48-rc1` is a pre-release (D10: reported, never
// tracked); anything else is not a provider version tag and is ignored.
function parseProviderTag(tag) {
    const stable = STABLE_TAG.exec(tag)
    if (stable) {
        return {tag, version: stable[1], triple: parseVersion(stable[1], {errorPrefix: 'TERRAFORM_UPSTREAM_TAG_INVALID'}), preRelease: null}
    }
    const pre = PRE_RELEASE_TAG.exec(tag)
    if (pre) {
        return {tag, version: `${pre[1]}-${pre[2]}`, triple: parseVersion(pre[1], {errorPrefix: 'TERRAFORM_UPSTREAM_TAG_INVALID'}), preRelease: pre[2]}
    }
    return null
}

const TAGS_PAGE_SIZE = 100

async function scanProviderTags(fetchImpl, {repository, token, maxPages = 10}) {
    const pages = githubPages(fetchImpl, `${GITHUB_API}/repos/${repository}/tags?per_page=${TAGS_PAGE_SIZE}`, token, {
        pagination: 'link',
        maxPages,
        errorPrefix: 'TERRAFORM_UPSTREAM_GITHUB_API_FAILED',
    })
    const tags = []
    let pageCount = 0
    let lastPageLength = 0
    for await (const page of pages) {
        pageCount += 1
        lastPageLength = Array.isArray(page) ? page.length : 0
        for (const entry of page) {
            const parsed = parseProviderTag(entry?.name)
            if (parsed) tags.push({...parsed, commit: typeof entry.commit?.sha === 'string' ? entry.commit.sha : null})
        }
    }
    const truncated = pageCount >= maxPages && lastPageLength >= TAGS_PAGE_SIZE
    return {tags, truncated}
}

async function listProviderTags(fetchImpl, options) {
    const {tags} = await scanProviderTags(fetchImpl, options)
    return tags
}

// The highest entry of a kind. Stable versions ignore pre-releases entirely
// (D10), so `latestStableRelease` never returns an `-rc` tag.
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

module.exports = {
    GITHUB_API,
    latestOf,
    latestPreRelease,
    latestStableRelease,
    listProviderTags,
    loadTerraformUpstreamLock,
    parseProviderTag,
    releaseState,
    scanProviderTags,
}
