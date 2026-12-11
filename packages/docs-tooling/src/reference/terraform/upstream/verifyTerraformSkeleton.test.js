'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const {pathToFileURL} = require('node:url')

const {
    CONFIG_MAIN_TF,
    extractProviderBinary,
    parseChecksums,
    renderVerifyMarkdown,
    sha256Hex,
    terraformRcText,
    verifyDigest,
    verifySkeleton,
} = require('./verifyTerraformSkeleton')
const {parseProviderTag} = require('./terraformUpstreamRelease')

// The projection lives in an ESM module; every test that derives a skeleton
// from a schema goes through the same dynamic import the adapter uses.
const projectionUrl = pathToFileURL(path.join(__dirname, '..', 'scripts', 'schema-projection.mjs')).href

function fixtureSchema() {
    return {
        format_version: '1.0',
        terraform_version: '1.15.8',
        provider_schemas: {
            'registry.terraform.io/zilliztech/zillizcloud': {
                provider: {block: {attributes: {api_key: {type: 'string', optional: true, sensitive: true, description: 'key'}}}},
                resource_schemas: {
                    zillizcloud_cluster: {
                        block: {
                            attributes: {
                                name: {type: 'string', required: true, description: 'name'},
                                id: {type: 'string', computed: true, description: 'id'},
                            },
                        },
                    },
                },
                data_source_schemas: {
                    zillizcloud_clusters: {block: {attributes: {ids: {type: ['list', 'string'], computed: true, description: 'ids'}}}},
                },
            },
        },
    }
}

// A self-consistent fixture set: the committed skeleton is derived from the
// fixture schema, the lock pins digests of the fixture bytes, and the stub
// fetch serves the release JSON, the SUMS text and the zip bytes.
async function fixtureEnvironment({breakSkeleton = false} = {}) {
    const schema = fixtureSchema()
    const projection = await import(projectionUrl)
    const skeleton = projection.skeletonFromProjection(projection.projectSchema(schema))
    if (breakSkeleton) {
        skeleton.resources.zillizcloud_cluster.attributes.push({name: 'extra', type: 'string', required: false, optional: true, computed: false, sensitive: false, deprecated: false})
    }

    const version = '0.6.47'
    const sumsName = `terraform-provider-zillizcloud_${version}_SHA256SUMS`
    const zipName = `terraform-provider-zillizcloud_${version}_linux_amd64.zip`
    const zipBytes = Buffer.from('fake-zip-bytes')
    const sumsText = [
        `${sha256Hex(Buffer.from('other'))}  terraform-provider-zillizcloud_${version}_darwin_arm64.zip`,
        `${sha256Hex(zipBytes)}  ${zipName}`,
        '',
    ].join('\n')
    const sumsDigest = sha256Hex(Buffer.from(sumsText))

    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-verify-fixture-'))
    const meta = path.join(root, 'meta', 'upstream')
    fs.mkdirSync(meta, {recursive: true})
    const lockPath = path.join(meta, 'terraform-upstream-lock.json')
    fs.writeFileSync(lockPath, JSON.stringify({
        schemaVersion: '1.0',
        source: {
            id: 'zillizcloud-provider',
            repository: 'zilliztech/terraform-provider-zillizcloud',
            provider: 'zillizcloud',
            release: {version, tag: `v${version}`, asset: {name: sumsName, sha256: sumsDigest}},
            pin: {commit: '9'.repeat(40)},
            trackedRef: `v${version}`,
            provenance: {kind: 'release-tag', ref: `zilliztech/terraform-provider-zillizcloud/releases/tag/v${version}`},
        },
    }, null, 2))
    fs.writeFileSync(path.join(meta, 'terraform-upstream-skeleton.json'), JSON.stringify(skeleton, null, 2))

    const outDir = path.join(root, 'out')
    const tag = parseProviderTag(`v${version}`)
    const releaseJson = {
        tag_name: `v${version}`,
        assets: [
            {name: sumsName, browser_download_url: `https://example/${sumsName}`},
            {name: zipName, browser_download_url: `https://example/${zipName}`},
        ],
    }
    const fetchImpl = async url => {
        const respond = (body, status = 200) => {
            const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body)
            return {
                ok: status < 400,
                status,
                arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
            }
        }
        if (String(url).startsWith('https://api.github.com/repos/')) return {ok: true, status: 200, json: async () => releaseJson}
        if (String(url) === `https://example/${sumsName}`) return respond(sumsText)
        if (String(url) === `https://example/${zipName}`) return respond(zipBytes)
        return respond('nope', 404)
    }

    // The exec stub stands in for `unzip` and `terraform` (D9): unzip drops a
    // provider binary into the extract dir; terraform returns the fixture
    // schema on stdout and captures the rc/main.tf bytes at invocation time —
    // verifySkeleton removes its workdir before returning, so reading those
    // files afterwards would race the cleanup.
    const invocations = []
    const exec = async (file, args, options) => {
        const captured = {file, args, options}
        if (file === 'unzip') {
            const destIndex = args.indexOf('-d')
            fs.writeFileSync(path.join(args[destIndex + 1], `terraform-provider-zillizcloud_v${version}`), 'MACHO')
            captured.stdout = ''
        } else if (file === 'terraform') {
            captured.rc = fs.readFileSync(options.env.TF_CLI_CONFIG_FILE, 'utf8')
            captured.mainTf = fs.readFileSync(path.join(options.cwd, 'main.tf'), 'utf8')
            captured.stdout = JSON.stringify(schema)
        } else {
            throw new Error(`unexpected exec: ${file}`)
        }
        invocations.push(captured)
        return {stdout: captured.stdout}
    }

    const cleanup = () => fs.rmSync(root, {recursive: true, force: true})
    return {lockPath, outDir, fetchImpl, exec, invocations, cleanup, sumsName, zipName, sumsDigest, zipDigest: sha256Hex(zipBytes), tag}
}

test('parseChecksums reads name -> digest pairs and refuses an empty file', () => {
    const digestA = 'a'.repeat(64)
    const digestB = 'b'.repeat(64)
    const checksums = parseChecksums(`${digestA}  terraform-provider-zillizcloud_0.6.47_linux_amd64.zip\n${digestB} *terraform-provider-zillizcloud_0.6.47_SHA256SUMS\n`)
    assert.equal(checksums.get('terraform-provider-zillizcloud_0.6.47_linux_amd64.zip'), digestA)
    assert.equal(checksums.get('terraform-provider-zillizcloud_0.6.47_SHA256SUMS'), digestB)
    assert.throws(() => parseChecksums('not-a-checksum-file\n'), /TERRAFORM_UPSTREAM_CHECKSUMS_INVALID/)
})

test('verifyDigest accepts the pinned digest and names both sides on mismatch', () => {
    const buffer = Buffer.from('payload')
    verifyDigest(buffer, sha256Hex(buffer), 'zip')
    assert.throws(() => verifyDigest(buffer, 'f'.repeat(64), 'zip'), /TERRAFORM_UPSTREAM_DIGEST_MISMATCH.*zip/)
})

test('extractProviderBinary finds the provider binary and marks it executable', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-extract-'))
    const extractDir = path.join(root, 'binary')
    const exec = async () => {
        fs.writeFileSync(path.join(extractDir, 'terraform-provider-zillizcloud_v0.6.47'), 'MACHO')
        return {stdout: ''}
    }
    const dir = await extractProviderBinary(path.join(root, 'x.zip'), extractDir, exec)
    assert.equal(dir, extractDir)
    assert.equal(fs.statSync(path.join(extractDir, 'terraform-provider-zillizcloud_v0.6.47')).mode & 0o755, 0o755)
    fs.rmSync(root, {recursive: true, force: true})
})

test('extractProviderBinary fails closed when the zip has no provider binary', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-extract-empty-'))
    const exec = async () => ({stdout: ''})
    await assert.rejects(() => extractProviderBinary(path.join(root, 'x.zip'), path.join(root, 'binary'), exec), /TERRAFORM_UPSTREAM_BINARY_MISSING/)
    fs.rmSync(root, {recursive: true, force: true})
})

test('terraformRcText resolves the provider offline through dev_overrides', () => {
    const rc = terraformRcText('/opt/provider')
    assert.match(rc, /dev_overrides/)
    assert.match(rc, /"registry\.terraform\.io\/zilliztech\/zillizcloud" = "\/opt\/provider"/)
    assert.match(CONFIG_MAIN_TF, /source = "zilliztech\/zillizcloud"/)
})

test('verifySkeleton verifies a matching pinned release end to end', async () => {
    const env = await fixtureEnvironment()
    try {
        const fact = await verifySkeleton({lockPath: env.lockPath, outDir: env.outDir, platform: 'linux_amd64', fetchImpl: env.fetchImpl, exec: env.exec, now: new Date('2026-12-11T00:00:00Z')})
        assert.equal(fact.status, 'verified')
        assert.equal(fact.release.tag, 'v0.6.47')
        assert.equal(fact.platform, 'linux_amd64')
        assert.equal(fact.zip.sha256, env.zipDigest)
        assert.equal(fact.checksumAnchor.sha256, env.sumsDigest)

        const terraformCall = env.invocations.find(call => call.file === 'terraform')
        assert.equal(terraformCall.args.slice(0, 3).join(' '), 'providers schema -json')
        assert.equal(terraformCall.options.env.TF_CLI_CONFIG_FILE.endsWith('terraform.rc'), true)
        assert.match(terraformCall.rc, /dev_overrides/)
        assert.match(terraformCall.mainTf, /zilliztech\/zillizcloud/)

        const written = JSON.parse(fs.readFileSync(path.join(env.outDir, 'skeleton-verify.json'), 'utf8'))
        assert.equal(written.status, 'verified')
        assert.ok(fs.existsSync(path.join(env.outDir, 'provider-schema.json')))
        assert.match(renderVerifyMarkdown(written), /committed skeleton equals/)
    } finally {
        env.cleanup()
    }
})

test('verifySkeleton fails closed on a stale committed skeleton but still writes evidence', async () => {
    const env = await fixtureEnvironment({breakSkeleton: true})
    try {
        await assert.rejects(
            () => verifySkeleton({lockPath: env.lockPath, outDir: env.outDir, platform: 'linux_amd64', fetchImpl: env.fetchImpl, exec: env.exec, now: new Date('2026-12-11T00:00:00Z')}),
            /TERRAFORM_SKELETON_STALE.*extra/,
        )
        const written = JSON.parse(fs.readFileSync(path.join(env.outDir, 'skeleton-verify.json'), 'utf8'))
        assert.equal(written.status, 'stale')
        assert.match(written.difference, /extra/)
        assert.match(renderVerifyMarkdown(written), /STALE/)
    } finally {
        env.cleanup()
    }
})

test('verifySkeleton rejects a swapped checksum file before touching the zip', async () => {
    const env = await fixtureEnvironment()
    const tampered = JSON.parse(fs.readFileSync(env.lockPath, 'utf8'))
    tampered.source.release.asset.sha256 = 'e'.repeat(64)
    fs.writeFileSync(env.lockPath, JSON.stringify(tampered))
    try {
        await assert.rejects(
            () => verifySkeleton({lockPath: env.lockPath, outDir: env.outDir, platform: 'linux_amd64', fetchImpl: env.fetchImpl, exec: env.exec}),
            /TERRAFORM_UPSTREAM_DIGEST_MISMATCH.*_SHA256SUMS/,
        )
        assert.equal(env.invocations.some(call => call.file === 'terraform'), false)
    } finally {
        env.cleanup()
    }
})

test('verifySkeleton refuses a zip missing from the checksum file', async () => {
    const env = await fixtureEnvironment()
    // The stub zip URL now serves bytes whose digest the SUMS file omits:
    // break it by renaming the platform in the request path — the simplest
    // deterministic way is a SUMS file without the linux_amd64 line, served
    // under the same digest anchor.
    const version = '0.6.47'
    const sumsName = `terraform-provider-zillizcloud_${version}_SHA256SUMS`
    const sumsText = `${'a'.repeat(64)}  terraform-provider-zillizcloud_${version}_darwin_arm64.zip\n`
    const sumsDigest = sha256Hex(Buffer.from(sumsText))
    const lock = JSON.parse(fs.readFileSync(env.lockPath, 'utf8'))
    lock.source.release.asset = {name: sumsName, sha256: sumsDigest}
    fs.writeFileSync(env.lockPath, JSON.stringify(lock))
    const originalFetch = env.fetchImpl
    const fetchImpl = async url => (String(url) === `https://example/${sumsName}`
        ? {ok: true, status: 200, arrayBuffer: async () => Buffer.from(sumsText)}
        : originalFetch(url))
    try {
        await assert.rejects(
            () => verifySkeleton({lockPath: env.lockPath, outDir: env.outDir, platform: 'linux_amd64', fetchImpl, exec: env.exec}),
            /TERRAFORM_UPSTREAM_CHECKSUMS_INVALID.*linux_amd64/,
        )
    } finally {
        env.cleanup()
    }
})

test('verifySkeleton refuses a pre-release pin (D10)', async () => {
    const env = await fixtureEnvironment()
    const lock = JSON.parse(fs.readFileSync(env.lockPath, 'utf8'))
    lock.source.release.version = '0.6.48'
    lock.source.release.tag = 'v0.6.48-rc1'
    fs.writeFileSync(env.lockPath, JSON.stringify(lock))
    try {
        await assert.rejects(
            () => verifySkeleton({lockPath: env.lockPath, outDir: env.outDir, fetchImpl: env.fetchImpl, exec: env.exec}),
            /TERRAFORM_UPSTREAM_PIN_TAG_INVALID/,
        )
    } finally {
        env.cleanup()
    }
})
