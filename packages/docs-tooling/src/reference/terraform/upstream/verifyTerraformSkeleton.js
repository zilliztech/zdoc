'use strict'

// Terraform provider schema-extraction adapter (design/13 §4.1 P1, D9/D10).
//
// The reproducibility gate for the Terraform reference: download the *pinned*
// release, verify both checksum anchors (the lock pins the SHA256SUMS asset
// digest; the SUMS file pins the platform zip), extract the provider binary,
// and re-derive `providers schema -json` offline through a dev_overrides
// config — the same registry-502-proof path the P0 bootstrap used. The
// derived skeleton must equal the committed
// meta/upstream/terraform-upstream-skeleton.json exactly; a mismatch means the
// committed baseline is stale or hand-edited and the reference no longer
// matches its pin (fail-closed: refresh work must not build on it).
//
// Read-only: nothing here writes the lock, the fragments or the skeleton.
// The terraform CLI is a lane toolchain (D9) — the workflow installs it; it is
// never part of the build chain. `terraformBin`, `fetchImpl` and `execFileImpl`
// are injectable so the test suite never touches the network or the CLI.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {execFile: execFileCallback} = require('node:child_process')
const {promisify} = require('node:util')
const {createHash} = require('node:crypto')
const {pathToFileURL} = require('node:url')

const {githubFetch, githubJson} = require('../../common/upstream/github')
const {loadTerraformUpstreamLock, parseProviderTag} = require('./terraformUpstreamRelease')

const execFileImpl = promisify(execFileCallback)
const CHECKSUM_LINE = /^([a-f0-9]{64})\s+\*?(.+)$/
const PROVIDER_BINARY_PREFIX = 'terraform-provider-'

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function sha256Hex(buffer) {
    return createHash('sha256').update(buffer).digest('hex')
}

// The first checksum line for each asset name; extra lines (a signature lives
// in its own `.sig` asset) are ignored.
function parseChecksums(text) {
    const checksums = new Map()
    for (const line of String(text).split('\n')) {
        const match = CHECKSUM_LINE.exec(line.trim())
        if (match) checksums.set(match[2], match[1])
    }
    if (checksums.size === 0) fail('TERRAFORM_UPSTREAM_CHECKSUMS_INVALID', 'no checksum lines found')
    return checksums
}

function verifyDigest(buffer, expected, label) {
    const actual = sha256Hex(buffer)
    if (actual !== expected) {
        fail('TERRAFORM_UPSTREAM_DIGEST_MISMATCH', `${label}: sha256 ${actual} != pinned ${expected}`)
    }
}

function assetOf(release, name) {
    const asset = (release?.assets ?? []).find(entry => entry?.name === name)
    if (!asset || typeof asset.browser_download_url !== 'string') {
        fail('TERRAFORM_UPSTREAM_ASSET_MISSING', `${name} is not attached to the pinned release`)
    }
    return asset.browser_download_url
}

async function downloadBuffer(fetchImpl, url, token, label) {
    const response = await githubFetch(fetchImpl, url, token)
    if (!response.ok) fail('TERRAFORM_UPSTREAM_DOWNLOAD_FAILED', `${label}: ${url} -> ${response.status}`)
    return Buffer.from(await response.arrayBuffer())
}

function terraformRcText(binaryDir) {
    // dev_overrides makes `terraform providers schema -json` resolve the
    // provider from the extracted binary without `terraform init`, so the
    // extraction never touches the public registry (the P0 workaround, now
    // the standing reproducibility path).
    return [
        'provider_installation {',
        '  dev_overrides {',
        '    "registry.terraform.io/zilliztech/zillizcloud" = ' + JSON.stringify(binaryDir),
        '  }',
        '  direct {}',
        '}',
        '',
    ].join('\n')
}

const CONFIG_MAIN_TF = [
    'terraform {',
    '  required_providers {',
    '    zillizcloud = {',
    '      source = "zilliztech/zillizcloud"',
    '    }',
    '  }',
    '}',
    '',
].join('\n')

function extractProviderBinary(zipPath, extractDir, exec) {
    fs.mkdirSync(extractDir, {recursive: true})
    return exec('unzip', ['-o', zipPath, '-d', extractDir]).then(() => {
        const binaries = fs.readdirSync(extractDir).filter(name => name.startsWith(PROVIDER_BINARY_PREFIX))
        if (binaries.length === 0) {
            fail('TERRAFORM_UPSTREAM_BINARY_MISSING', `${zipPath} contains no ${PROVIDER_BINARY_PREFIX}* binary`)
        }
        const binaryPath = path.join(extractDir, binaries[0])
        fs.chmodSync(binaryPath, 0o755)
        return extractDir
    })
}

async function runProviderSchema({workDir, terraformBin, exec}) {
    const configDir = path.join(workDir, 'config')
    const binaryDir = path.join(workDir, 'binary')
    fs.mkdirSync(configDir, {recursive: true})
    fs.writeFileSync(path.join(configDir, 'main.tf'), CONFIG_MAIN_TF)
    const rcPath = path.join(workDir, 'terraform.rc')
    fs.writeFileSync(rcPath, terraformRcText(binaryDir))
    const result = await exec(terraformBin, ['providers', 'schema', '-json'], {
        cwd: configDir,
        env: {...process.env, TF_CLI_CONFIG_FILE: rcPath},
        maxBuffer: 256 * 1024 * 1024,
    })
    try {
        return JSON.parse(result.stdout)
    } catch (error) {
        fail('TERRAFORM_UPSTREAM_SCHEMA_INVALID', `providers schema -json output is not JSON (${error.message})`)
    }
}

let projectionPromise = null

function loadProjection() {
    if (!projectionPromise) {
        projectionPromise = import(pathToFileURL(path.join(__dirname, '..', 'scripts', 'schema-projection.mjs')).href)
    }
    return projectionPromise
}

function defaultPlatform() {
    return `${process.platform === 'darwin' ? 'darwin' : 'linux'}_${process.arch === 'arm64' ? 'arm64' : 'amd64'}`
}

// Download a stable provider release, verify its checksums, extract the binary,
// and run `terraform providers schema -json` offline via dev_overrides.
// When `expectedSumsSha256` is provided (verifySkeleton), the SHA256SUMS asset
// itself is anchored against the lock before any zip is fetched. When omitted
// (refresh), the computed SHA256SUMS digest is returned so the new lock pins it.
async function extractReleaseSkeleton({
    repository,
    tag,
    version,
    sumsName = `terraform-provider-zillizcloud_${version}_SHA256SUMS`,
    expectedSumsSha256 = null,
    platform = defaultPlatform(),
    terraformBin = 'terraform',
    fetchImpl = globalThis.fetch,
    exec = execFileImpl,
    token = null,
}) {
    const parsedTag = parseProviderTag(tag)
    if (!parsedTag || parsedTag.preRelease !== null) {
        fail('TERRAFORM_UPSTREAM_PIN_TAG_INVALID', `${tag} is not a stable provider tag (D10)`)
    }
    const zipName = `terraform-provider-zillizcloud_${version}_${platform}.zip`
    const release = await githubJson(fetchImpl, `https://api.github.com/repos/${repository}/releases/tags/${tag}`, token, {
        errorPrefix: 'TERRAFORM_UPSTREAM_GITHUB_API_FAILED',
    })

    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'terraform-skeleton-'))
    try {
        const sumsBuffer = await downloadBuffer(fetchImpl, assetOf(release, sumsName), token, sumsName)
        const sumsSha256 = sha256Hex(sumsBuffer)
        if (expectedSumsSha256) verifyDigest(sumsBuffer, expectedSumsSha256, sumsName)
        const checksums = parseChecksums(sumsBuffer.toString('utf8'))
        const zipDigest = checksums.get(zipName)
        if (!zipDigest) fail('TERRAFORM_UPSTREAM_CHECKSUMS_INVALID', `${sumsName} has no checksum for ${zipName}`)
        const zipPath = path.join(workDir, zipName)
        fs.writeFileSync(zipPath, await downloadBuffer(fetchImpl, assetOf(release, zipName), token, zipName))
        verifyDigest(fs.readFileSync(zipPath), zipDigest, zipName)

        await extractProviderBinary(zipPath, path.join(workDir, 'binary'), exec)
        const schema = await runProviderSchema({workDir, terraformBin, exec})
        const projection = await loadProjection()
        const skeleton = projection.skeletonFromProjection(projection.projectSchema(schema))
        return {
            platform,
            sumsName,
            sumsSha256,
            zipName,
            zipSha256: zipDigest,
            schema,
            skeleton,
        }
    } finally {
        fs.rmSync(workDir, {recursive: true, force: true})
    }
}

// Full pinned-release verification. Returns the verify facts and writes
// `skeleton-verify.json` / `skeleton-verify.md` / `provider-schema.json` into
// `outDir` (evidence the artifact upload carries even on failure — the write
// happens before the stale check throws).
async function verifySkeleton({
    lockPath,
    outDir,
    platform = defaultPlatform(),
    terraformBin = 'terraform',
    fetchImpl = globalThis.fetch,
    exec = execFileImpl,
    token = null,
    now = new Date(),
} = {}) {
    if (!lockPath) throw new Error('TERRAFORM_UPSTREAM_LOCK_PATH_REQUIRED: pass lockPath')
    if (!outDir) throw new Error('TERRAFORM_UPSTREAM_OUT_DIR_REQUIRED: pass outDir')
    const {source} = loadTerraformUpstreamLock(lockPath)
    const extracted = await extractReleaseSkeleton({
        repository: source.repository,
        tag: source.release.tag,
        version: source.release.version,
        sumsName: source.release.asset.name,
        expectedSumsSha256: source.release.asset.sha256,
        platform,
        terraformBin,
        fetchImpl,
        exec,
        token,
    })

    const committedPath = path.join(path.dirname(lockPath), 'terraform-upstream-skeleton.json')
    const committed = JSON.parse(fs.readFileSync(committedPath, 'utf8'))
    const {firstDifference} = await loadProjection()
    const difference = firstDifference(committed, extracted.skeleton)

    const fact = {
        generatedOn: now.toISOString(),
        source: {id: source.id, repository: source.repository},
        release: {version: source.release.version, tag: source.release.tag},
        platform: extracted.platform,
        checksumAnchor: {asset: extracted.sumsName, sha256: extracted.sumsSha256, verified: true},
        zip: {name: extracted.zipName, sha256: extracted.zipSha256, verified: true},
        status: difference ? 'stale' : 'verified',
        ...(difference ? {difference} : {}),
    }
    fs.mkdirSync(outDir, {recursive: true})
    fs.writeFileSync(path.join(outDir, 'skeleton-verify.json'), `${JSON.stringify(fact, null, 2)}\n`)
    fs.writeFileSync(path.join(outDir, 'skeleton-verify.md'), renderVerifyMarkdown(fact))
    fs.writeFileSync(path.join(outDir, 'provider-schema.json'), JSON.stringify(extracted.schema))
    if (difference) {
        fail('TERRAFORM_SKELETON_STALE', `the committed skeleton differs from the pinned release at ${difference}`)
    }
    return fact
}

function renderVerifyMarkdown(fact) {
    const lines = [
        `## Terraform pinned-schema reproducibility — ${fact.generatedOn}`,
        '',
        `- release: \`${fact.release.tag}\` @ \`${fact.source.repository}\` (platform \`${fact.platform}\`)`,
        `- checksum anchors: SHA256SUMS + platform zip both verified against the lock`,
    ]
    if (fact.status === 'verified') {
        lines.push('- result: **verified** — the committed skeleton equals the pinned release schema')
    } else {
        lines.push(`- result: **STALE** — the committed skeleton differs at \`${fact.difference}\`; refresh work is fail-closed until the baseline is re-derived`)
    }
    return `${lines.join('\n')}\n`
}

module.exports = {
    CONFIG_MAIN_TF,
    defaultPlatform,
    downloadBuffer,
    extractProviderBinary,
    extractReleaseSkeleton,
    loadProjection,
    parseChecksums,
    renderVerifyMarkdown,
    runProviderSchema,
    sha256Hex,
    terraformRcText,
    verifyDigest,
    verifySkeleton,
}

if (require.main === module) {
    const argv = process.argv.slice(2)
    const args = {lock: null, out: null, platform: undefined, 'terraform-bin': 'terraform'}
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index]
        const next = () => {
            index += 1
            if (index >= argv.length) throw new Error(`missing value for ${arg}`)
            return argv[index]
        }
        if (arg === '--lock') args.lock = next()
        else if (arg === '--out') args.out = next()
        else if (arg === '--platform') args.platform = next()
        else if (arg === '--terraform-bin') args['terraform-bin'] = next()
        else if (arg === '--help') {
            process.stdout.write('Usage: verifyTerraformSkeleton.js --lock PATH --out DIR [--platform os_arch] [--terraform-bin BIN]\n')
            process.exit(0)
        } else {
            throw new Error(`unknown argument: ${arg}`)
        }
    }
    verifySkeleton({
        lockPath: args.lock,
        outDir: args.out,
        platform: args.platform,
        terraformBin: args['terraform-bin'],
        token: process.env.TERRAFORM_UPSTREAM_GITHUB_TOKEN || process.env.GITHUB_TOKEN || null,
    })
        .then(fact => {
            process.stdout.write(`${renderVerifyMarkdown(fact)}\n`)
            process.exitCode = 0
        })
        .catch(error => {
            process.stderr.write(`${error.message}\n`)
            if (error?.stderr) process.stderr.write(`${String(error.stderr).trimEnd()}\n`)
            process.exitCode = 1
        })
}
