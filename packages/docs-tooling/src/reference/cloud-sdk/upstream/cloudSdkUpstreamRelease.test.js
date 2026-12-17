'use strict'

// cloud-sdk release adapter tests. All network access is stubbed through the
// injectable fetch: no test here touches GitHub.

const assert = require('node:assert/strict')
const path = require('node:path')
const test = require('node:test')

const {
    findSdkReleaseTag,
    latestPreRelease,
    latestStableRelease,
    loadCloudSdkUpstreamLock,
    parseSdkTag,
    releaseState,
    scanSdkTags,
} = require('./cloudSdkUpstreamRelease')

const LOCK = path.join(__dirname, '..', 'meta', 'upstream', 'cloud-sdk-upstream-lock.json')

// The shared reader follows the Link header, not a page counter: the stub
// rewrites the query so the first request (no page param) still yields a
// followable next link.
function stubFetch(pages) {
    const calls = []
    const fetchImpl = async url => {
        calls.push(url)
        const target = new URL(url)
        const page = Number(target.searchParams.get('page') ?? '1')
        const body = pages[page - 1] ?? []
        const headers = new Headers({})
        if (page < pages.length) {
            target.searchParams.set('page', String(page + 1))
            headers.set('link', `<${target.toString()}>; rel="next"`)
        }
        return {ok: true, status: 200, headers, json: async () => body}
    }
    return {fetchImpl, calls}
}

const tag = (name, sha = 'a'.repeat(40)) => ({name, commit: {sha}})

test('parseSdkTag accepts only zilliz-sdk-v<semver> and flags pre-releases', () => {
    assert.deepEqual(parseSdkTag('zilliz-sdk-v0.1.2'), {
        tag: 'zilliz-sdk-v0.1.2',
        version: '0.1.2',
        triple: [0, 1, 2],
        preRelease: null,
    })
    const pre = parseSdkTag('zilliz-sdk-v0.2.0-rc1')
    assert.equal(pre.preRelease, 'rc1')
    assert.equal(pre.version, '0.2.0-rc1')
    assert.equal(parseSdkTag('zilliz-v2.0.5'), null)
    assert.equal(parseSdkTag('v0.1.2'), null)
    assert.equal(parseSdkTag('zilliz-sdk-0.1.2'), null)
})

test('the committed lock parses and carries the CD1 pin shape', () => {
    const {source} = loadCloudSdkUpstreamLock(LOCK)
    assert.equal(source.id, 'zilliz-sdk')
    assert.equal(source.repository, 'zilliztech/zilliz-cloud')
    assert.equal(source.path, 'vdc/zilliz-cloud-sdk')
    assert.equal(source.package, 'zilliz-sdk')
    assert.match(source.release.tag, /^zilliz-sdk-v\d+\.\d+\.\d+$/)
    assert.match(source.pin.commit, /^[a-f0-9]{40}$/)
})

test('a malformed lock fails closed', () => {
    const fs = require('node:fs')
    const os = require('node:os')
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-lock-'))
    const bad = path.join(root, 'lock.json')
    fs.writeFileSync(bad, JSON.stringify({schemaVersion: '1.0', source: {id: 'zilliz-sdk'}}))
    assert.throws(() => loadCloudSdkUpstreamLock(bad), /CLOUD_SDK_UPSTREAM_LOCK_INVALID/)
    fs.writeFileSync(bad, 'not json')
    assert.throws(() => loadCloudSdkUpstreamLock(bad), /CLOUD_SDK_UPSTREAM_LOCK_INVALID/)
})

test('scanSdkTags paginates, keeps only sdk tags, and reports truncation', async () => {
    const {fetchImpl, calls} = stubFetch([
        [tag('zilliz-sdk-v0.1.2', 'c'.repeat(40)), tag('zilliz-v2.0.5', 'd'.repeat(40))],
        [tag('zilliz-sdk-v0.1.1', 'b'.repeat(40)), tag('other-product-v1.0.0')],
        [tag('zilliz-sdk-v0.1.0', 'a'.repeat(40))],
    ])
    const {tags, truncated} = await scanSdkTags(fetchImpl, {repository: 'zilliztech/zilliz-cloud', token: 'x'})
    assert.deepEqual(tags.map(entry => entry.tag), ['zilliz-sdk-v0.1.2', 'zilliz-sdk-v0.1.1', 'zilliz-sdk-v0.1.0'])
    assert.equal(tags[0].commit, 'c'.repeat(40))
    assert.equal(truncated, false)
    assert.equal(calls.length, 3)
})

test('scanSdkTags surfaces a page-limit truncation instead of hiding it', async () => {
    // The listener stops at maxPages without following the link; a full final
    // page means "there may be more", which must surface as truncated.
    const pages = Array.from({length: 3}, (_, index) => Array.from(
        {length: 100},
        (_, entry) => tag(`zilliz-sdk-v0.${index}.${entry}`),
    ))
    const {fetchImpl} = stubFetch(pages)
    const {truncated} = await scanSdkTags(fetchImpl, {repository: 'zilliztech/zilliz-cloud', maxPages: 3})
    assert.equal(truncated, true)
})

test('latest stable ignores pre-releases; releaseState walks ahead/current', () => {
    const tags = [
        parseTag('zilliz-sdk-v0.1.1', 'b'.repeat(40)),
        parseTag('zilliz-sdk-v0.1.2', 'c'.repeat(40)),
        parseTag('zilliz-sdk-v0.2.0-rc1', 'd'.repeat(40)),
    ]
    assert.equal(latestStableRelease(tags).version, '0.1.2')
    assert.equal(latestPreRelease(tags).version, '0.2.0-rc1')
    assert.equal(releaseState({pinned: parseSdkTag('zilliz-sdk-v0.1.2').triple && {triple: parseSdkTag('zilliz-sdk-v0.1.2').triple}, latestStable: latestStableRelease(tags)}), 'current')
    assert.equal(releaseState({pinned: {triple: parseSdkTag('zilliz-sdk-v0.1.1').triple}, latestStable: latestStableRelease(tags)}), 'ahead')
    assert.equal(releaseState({pinned: {triple: parseSdkTag('zilliz-sdk-v0.1.2').triple}, latestStable: null}), 'current')
})

function parseTag(name, sha) {
    return {...parseSdkTag(name), commit: sha}
}

test('findSdkReleaseTag fails closed for an unknown release', () => {
    const tags = [parseTag('zilliz-sdk-v0.1.2', 'c'.repeat(40))]
    assert.equal(findSdkReleaseTag(tags, '0.1.2').tag, 'zilliz-sdk-v0.1.2')
    assert.throws(() => findSdkReleaseTag(tags, '0.9.9'), /CLOUD_SDK_UPSTREAM_RELEASE_TAG_NOT_FOUND/)
    assert.throws(() => findSdkReleaseTag(tags, 'latest'), /CLOUD_SDK_UPSTREAM_VERSION_INVALID/)
})
