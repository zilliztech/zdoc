'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
    latestOf,
    latestPreRelease,
    latestStableRelease,
    listProviderTags,
    loadTerraformUpstreamLock,
    parseProviderTag,
    releaseState,
} = require('./terraformUpstreamRelease')

const REPO_LOCK = path.resolve(__dirname, '..', 'meta', 'upstream', 'terraform-upstream-lock.json')

const jsonResponse = body => async () => ({ok: true, status: 200, headers: new Map(), json: async () => body})

function tagResponse(tags) {
    return jsonResponse(tags.map(([name, sha]) => ({name, commit: {sha}})))
}

test('parseProviderTag classifies stable, pre-release and non-version tags', () => {
    assert.deepEqual(parseProviderTag('v0.6.47'), {tag: 'v0.6.47', version: '0.6.47', triple: [0, 6, 47], preRelease: null})
    const pre = parseProviderTag('v0.6.48-rc1')
    assert.equal(pre.preRelease, 'rc1')
    assert.deepEqual(pre.triple, [0, 6, 48])
    assert.equal(parseProviderTag('v0.6'), null)
    assert.equal(parseProviderTag('docs'), null)
    assert.equal(parseProviderTag('terraform-provider-zillizcloud_v0.1.0'), null)
})

test('loadTerraformUpstreamLock reads the committed pin', () => {
    const {lock, source} = loadTerraformUpstreamLock(REPO_LOCK)
    assert.equal(lock.schemaVersion, '1.0')
    assert.equal(source.id, 'zillizcloud-provider')
    assert.equal(source.repository, 'zilliztech/terraform-provider-zillizcloud')
    assert.equal(source.provider, 'zillizcloud')
    // The pin moves through reviewed refresh PRs, so this asserts the *shape*
    // of the committed pin, not one frozen version: a bumped lock is
    // legitimate data, never a test failure.
    assert.match(source.release.version, /^\d+\.\d+\.\d+$/)
    assert.equal(source.release.tag, `v${source.release.version}`)
    assert.equal(source.trackedRef, source.release.tag)
    assert.ok(source.release.asset.name.includes(source.release.version))
    assert.match(source.release.asset.name, /_SHA256SUMS$/)
    assert.match(source.release.asset.sha256, /^[a-f0-9]{64}$/)
    assert.match(source.pin.commit, /^[a-f0-9]{40}$/)
})

test('loadTerraformUpstreamLock fails closed on a broken file', () => {
    const temp = path.join(os.tmpdir(), `tf-lock-invalid-${process.pid}`)
    fs.mkdirSync(temp, {recursive: true})
    const broken = path.join(temp, 'lock.json')
    fs.writeFileSync(broken, '{"schemaVersion":"1.0"}')
    assert.throws(() => loadTerraformUpstreamLock(broken), /TERRAFORM_UPSTREAM_LOCK_INVALID/)
    const garbage = path.join(temp, 'garbage.json')
    fs.writeFileSync(garbage, 'not json')
    assert.throws(() => loadTerraformUpstreamLock(garbage), /TERRAFORM_UPSTREAM_LOCK_INVALID/)
    fs.rmSync(temp, {recursive: true, force: true})
})

test('listProviderTags keeps provider version tags and carries commits', async () => {
    const fetchImpl = tagResponse([
        ['v0.6.47', 'a'.repeat(40)],
        ['v0.6.48-rc1', 'b'.repeat(40)],
        ['docs', 'c'.repeat(40)],
        ['v1.0.0', 'd'.repeat(40)],
    ])
    const tags = await listProviderTags(fetchImpl, {repository: 'zilliztech/terraform-provider-zillizcloud'})
    assert.deepEqual(tags.map(tag => tag.tag), ['v0.6.47', 'v0.6.48-rc1', 'v1.0.0'])
    assert.equal(tags[0].commit, 'a'.repeat(40))
})

test('latestStableRelease ignores pre-releases (D10); latestPreRelease picks the newest rc', () => {
    const tags = [
        {...parseProviderTag('v0.6.47'), commit: null},
        {...parseProviderTag('v0.6.48-rc2'), commit: null},
        {...parseProviderTag('v0.6.48-rc1'), commit: null},
        {...parseProviderTag('v0.7.0'), commit: null},
    ]
    assert.equal(latestStableRelease(tags).tag, 'v0.7.0')
    assert.equal(latestPreRelease(tags).tag, 'v0.6.48-rc2')
    assert.equal(latestStableRelease(tags.filter(tag => tag.tag === 'v0.6.48-rc2')), null)
})

test('latestOf returns nothing when no candidate exists', () => {
    const tags = [{...parseProviderTag('v0.6.47'), commit: null}]
    assert.equal(latestOf(tags, {preRelease: true}), null)
    assert.equal(latestOf([], {preRelease: false}), null)
})

test('releaseState compares the pin against the latest stable', () => {
    const pin = parseProviderTag('v0.6.47')
    assert.equal(releaseState({pinned: pin, latestStable: parseProviderTag('v0.6.48')}), 'ahead')
    assert.equal(releaseState({pinned: pin, latestStable: parseProviderTag('v0.6.47')}), 'current')
    assert.equal(releaseState({pinned: pin, latestStable: null}), 'current')
    // A release candidate never moves the state (D10): v0.6.48-rc1 is not
    // passed here in practice, but the comparison itself is stable-only.
    assert.equal(releaseState({pinned: pin, latestStable: parseProviderTag('v0.6.46')}), 'current')
})

test('listProviderTags surfaces GitHub failures under the lane code', async () => {
    const fetchImpl = async () => ({ok: false, status: 502, headers: new Map()})
    await assert.rejects(
        () => listProviderTags(fetchImpl, {repository: 'zilliztech/terraform-provider-zillizcloud'}),
        /TERRAFORM_UPSTREAM_GITHUB_API_FAILED.*502/,
    )
})
