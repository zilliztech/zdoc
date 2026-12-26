'use strict'

// cloud-sdk source-extraction adapter and reproducibility gate
// (design/13 §5.4, design/15 §6 P1).
//
// The pin is a monorepo commit reachable only from the private repository, so
// the gate is a sparse checkout rather than a release-asset download. Two facts
// make it exact: the annotated `zilliz-sdk-v<X.Y.Z>` tag is applied on PyPI
// publish (CD1), and the lock records both the tag and its peeled commit. The
// checkout therefore fetches the pinned commit directly and fails if the
// resulting HEAD differs from the lock — a moved tag is caught immediately
// rather than silently absorbed.
//
// Nothing here writes the lock, the fragments or the committed skeleton: the
// reproducibility gate is read-only, and the pin moves only through
// cloudSdkUpstreamRefresh.js, which shares the extraction path below. git,
// python and the fetch implementation are injectable so the suite never
// touches the network, git or a Python install.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {spawnSync} = require('node:child_process')

const {loadCloudSdkUpstreamLock} = require('./cloudSdkUpstreamRelease')

const EXTRACTOR = path.join(__dirname, '..', 'python', 'extract_sdk_skeleton.py')

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

// ---------------------------------------------------------------------------
// Secret hygiene (CLI lane pattern): the remote URL never carries the token;
// authentication rides http.extraHeader through the environment so the token
// stays out of argv, .git/config and git's URL-echoing errors.

function checkoutUrl(repository) {
    return `https://github.com/${repository}.git`
}

function basicAuthHeader(token) {
    return `Authorization: Basic ${Buffer.from(`x-access-token:${token}`, 'utf8').toString('base64')}`
}

function redactSecrets(text, token) {
    if (!token || !text) return text
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return String(text)
        .replace(new RegExp(`x-access-token:${escaped}@`, 'g'), 'x-access-token:***@')
        .split(basicAuthHeader(token)).join('Authorization: Basic ***')
        .replace(new RegExp(escaped, 'g'), '***')
}

const GIT_ENV_KEYS = Object.freeze(['PATH', 'HOME', 'TMPDIR', 'TEMP', 'TMP', 'LANG', 'LC_ALL', 'SYSTEMROOT'])

function gitEnv(token = null, env = process.env) {
    const out = {
        GIT_TERMINAL_PROMPT: '0',
        GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
        GIT_CONFIG_NOSYSTEM: '1',
    }
    for (const key of GIT_ENV_KEYS) {
        if (env[key] !== undefined) out[key] = env[key]
    }
    if (token) {
        out.GIT_CONFIG_COUNT = '1'
        out.GIT_CONFIG_KEY_0 = 'http.extraHeader'
        out.GIT_CONFIG_VALUE_0 = basicAuthHeader(token)
    }
    return out
}

function git(gitBin, args, {cwd, env, label, token = null}) {
    const result = spawnSync(gitBin, args, {cwd, env, encoding: 'utf8'})
    if (result.error) fail('CLOUD_SDK_UPSTREAM_CHECKOUT_FAILED', `${label}: ${redactSecrets(result.error.message, token)}`)
    if (result.status !== 0) {
        const detail = redactSecrets((result.stderr || result.stdout || 'no output').trim().slice(0, 600), token)
        fail('CLOUD_SDK_UPSTREAM_CHECKOUT_FAILED', `${label}: git ${args[0]} exited ${result.status}: ${detail}`)
    }
    return result.stdout.trim()
}

function assertEmptyRoot(root) {
    if (!path.isAbsolute(root)) fail('CLOUD_SDK_UPSTREAM_ROOT_INVALID', `checkout root must be absolute: ${root}`)
    if (!fs.existsSync(root)) {
        fs.mkdirSync(root, {recursive: true})
        return
    }
    const stat = fs.lstatSync(root)
    if (stat.isSymbolicLink()) fail('CLOUD_SDK_UPSTREAM_ROOT_INVALID', `checkout root must not be a symlink: ${root}`)
    if (!stat.isDirectory()) fail('CLOUD_SDK_UPSTREAM_ROOT_INVALID', `checkout root is not a directory: ${root}`)
    if (fs.readdirSync(root).length > 0) fail('CLOUD_SDK_UPSTREAM_ROOT_NOT_EMPTY', `checkout root must be empty: ${root}`)
}

function removeTree(root) {
    try {
        fs.rmSync(root, {recursive: true, force: true})
    } catch {
        // Best-effort cleanup: the checkout is a temp directory by contract.
    }
}

/** Sparse checkout of exactly the pinned commit, one directory (vdc/zilliz-cloud-sdk). */
function materializeUpstreamSource({source, root, gitBin = 'git', token = null, env = process.env}) {
    assertEmptyRoot(root)
    const gitProcessEnv = gitEnv(token, env)
    try {
        git(gitBin, ['init', '--quiet'], {cwd: root, env: gitProcessEnv, label: 'git init'})
        git(gitBin, ['remote', 'add', 'origin', checkoutUrl(source.repository)], {cwd: root, env: gitProcessEnv, label: 'git remote add'})
        git(gitBin, ['sparse-checkout', 'init', '--cone'], {cwd: root, env: gitProcessEnv, label: 'git sparse-checkout init'})
        git(gitBin, ['sparse-checkout', 'set', source.path], {cwd: root, env: gitProcessEnv, label: 'git sparse-checkout set'})
        git(gitBin, ['fetch', '--quiet', '--depth', '1', 'origin', source.pin.commit], {cwd: root, env: gitProcessEnv, label: 'git fetch pin', token})
        git(gitBin, ['checkout', '--quiet', '--detach', 'FETCH_HEAD'], {cwd: root, env: gitProcessEnv, label: 'git checkout pin'})
        const head = git(gitBin, ['rev-parse', 'HEAD'], {cwd: root, env: gitProcessEnv, label: 'git rev-parse'})
        if (head !== source.pin.commit) {
            // CD1's whole value is this equality: a re-pointed or re-pushed tag
            // must fail closed, never silently absorb a different tree.
            fail('CLOUD_SDK_UPSTREAM_PIN_MISMATCH', `checked out ${head} but the lock pins ${source.pin.commit}`)
        }
        const sdkRoot = path.join(root, source.path)
        if (!fs.existsSync(sdkRoot)) {
            fail('CLOUD_SDK_UPSTREAM_LAYOUT_UNSUPPORTED', `pinned commit ${source.pin.commit} has no ${source.path} directory`)
        }
        const sdkStat = fs.lstatSync(sdkRoot)
        if (sdkStat.isSymbolicLink() || !sdkStat.isDirectory()) {
            fail('CLOUD_SDK_UPSTREAM_LAYOUT_UNSUPPORTED', `pinned commit ${source.pin.commit} has a non-directory ${source.path}`)
        }
        return {root, sdkRoot, commit: head}
    } catch (error) {
        removeTree(root)
        throw error
    }
}

// The extractor imports upstream code; it gets a minimal environment (no
// repository token, no refresh PAT — the CLI lane invariant).
const EXTRACTOR_ENV_KEYS = Object.freeze(['PATH', 'HOME', 'TMPDIR', 'TEMP', 'TMP', 'LANG', 'LC_ALL', 'SYSTEMROOT', 'PYTHONIOENCODING'])

function extractorEnv(env = process.env) {
    // `-I` ignores this variable; runExtractor also passes `-B`.
    const out = {PYTHONDONTWRITEBYTECODE: '1'}
    for (const key of EXTRACTOR_ENV_KEYS) {
        if (env[key] !== undefined) out[key] = env[key]
    }
    return out
}

/** Run the vendored extractor against a materialized checkout. `-I` isolates
 * the interpreter from the caller's site-packages and cwd. Isolated mode also
 * ignores PYTHON* environment variables, so `-B` is required to keep the
 * extractor from writing `__pycache__` beside the vendored script. */
function runExtractor({pythonBin = 'python3', sdkRoot, source, outFile, expectMounts = null, env = process.env}) {
    if (!fs.existsSync(EXTRACTOR)) fail('CLOUD_SDK_UPSTREAM_EXTRACT_FAILED', `vendored extractor is missing: ${EXTRACTOR}`)
    const args = [
        '-B',
        '-I',
        EXTRACTOR,
        '--source', sdkRoot,
        '--tag', source.release.tag,
        '--commit', source.pin.commit,
        '--out', outFile,
    ]
    if (expectMounts) args.push('--expect-mounts', expectMounts)
    const result = spawnSync(pythonBin, args, {encoding: 'utf8', env: extractorEnv(env)})
    if (result.error) {
        fail('CLOUD_SDK_UPSTREAM_EXTRACT_FAILED', `cannot run ${pythonBin}: ${result.error.message}; install cloud-sdk/python/requirements.txt`)
    }
    if (result.status !== 0) {
        const detail = (result.stderr || result.stdout || 'no output').trim().slice(0, 900)
        fail('CLOUD_SDK_UPSTREAM_EXTRACT_FAILED', `extractor exited ${result.status}: ${detail}`)
    }
    if (!fs.existsSync(outFile)) fail('CLOUD_SDK_UPSTREAM_EXTRACT_FAILED', `extractor exited 0 but wrote no skeleton at ${outFile}`)
    return outFile
}

/** Sparse checkout of exactly the release and commit `source` carries, then
 * the vendored extractor against it. The reproducibility gate (committed pin)
 * and the refresh lane (target release) share this one path, so the two cannot
 * drift apart. The checkout is a temp directory by contract and is removed
 * either way; the extracted skeleton is returned parsed. `onCheckout` receives
 * the checked-out commit as soon as the pin equality held, so a caller writing
 * failure evidence can still name it when the extraction fails afterwards. */
function extractSourceSkeleton({
    source,
    root,
    outFile,
    pythonBin = 'python3',
    gitBin = 'git',
    token = null,
    env = process.env,
    expectMounts = null,
    onCheckout = null,
} = {}) {
    const materialized = materializeUpstreamSource({source, root, gitBin, token, env})
    if (onCheckout) onCheckout(materialized.commit)
    try {
        fs.mkdirSync(path.dirname(outFile), {recursive: true})
        runExtractor({pythonBin, sdkRoot: materialized.sdkRoot, source, outFile, expectMounts, env})
    } finally {
        removeTree(root)
    }
    return {commit: materialized.commit, skeleton: JSON.parse(fs.readFileSync(outFile, 'utf8'))}
}

/** First differing path between two JSON values, for actionable staleness
 * evidence (terraform's projection firstDifference precedent, kept local to
 * avoid coupling the lane to the terraform script). */
function firstDifference(expected, actual, pointer = '') {
    if (JSON.stringify(expected) === JSON.stringify(actual)) return null
    if (Array.isArray(expected) && Array.isArray(actual)) {
        const length = Math.max(expected.length, actual.length)
        for (let index = 0; index < length; index += 1) {
            const difference = firstDifference(expected[index], actual[index], `${pointer}[${index}]`)
            if (difference) return difference
        }
        return `${pointer || 'root'} (array lengths differ)`
    }
    if (expected && actual && typeof expected === 'object' && typeof actual === 'object') {
        const keys = [...new Set([...Object.keys(expected), ...Object.keys(actual)])].sort()
        for (const key of keys) {
            const difference = firstDifference(expected[key], actual[key], pointer ? `${pointer}.${key}` : key)
            if (difference) return difference
        }
        return `${pointer || 'root'} (objects differ)`
    }
    return `${pointer || 'root'}: ${JSON.stringify(expected)} != ${JSON.stringify(actual)}`
}

/** Re-extract the pinned source and require the committed skeleton to match
 * exactly. Writes evidence before throwing so the artifact carries the reason
 * (terraform verifySkeleton precedent). */
async function verifySkeleton({
    lockPath,
    outDir,
    pythonBin = 'python3',
    gitBin = 'git',
    token = null,
    checkoutRootFactory = () => fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-skeleton-')),
    now = new Date(),
} = {}) {
    if (!lockPath) throw new Error('CLOUD_SDK_UPSTREAM_LOCK_PATH_REQUIRED: pass lockPath')
    if (!outDir) throw new Error('CLOUD_SDK_UPSTREAM_OUT_DIR_REQUIRED: pass outDir')
    const {source} = loadCloudSdkUpstreamLock(lockPath)
    const checkoutRoot = checkoutRootFactory()
    const extractedRoot = path.join(outDir, 'extracted-skeleton.json')
    const base = {
        generatedOn: now.toISOString(),
        source: {id: source.id, repository: source.repository, path: source.path},
        release: {version: source.release.version, tag: source.release.tag},
    }
    let extracted
    let commit = null
    try {
        fs.mkdirSync(outDir, {recursive: true})
        extracted = extractSourceSkeleton({
            source,
            root: checkoutRoot,
            outFile: extractedRoot,
            pythonBin,
            gitBin,
            token,
            onCheckout: value => {
                commit = value
            },
        }).skeleton
    } catch (error) {
        // A pin mismatch, a failed checkout or a failed extraction is exactly
        // what the artifact must explain: write the evidence before rethrowing,
        // the same as the stale path below.
        writeVerifyEvidence(outDir, {
            ...base,
            pin: {commit: source.pin.commit, checkedOut: commit, verified: commit === source.pin.commit},
            status: 'error',
            error: String(error?.message ?? error).slice(0, 1200),
        })
        throw error
    }

    const committedPath = path.join(path.dirname(lockPath), 'cloud-sdk-upstream-skeleton.json')
    const committed = JSON.parse(fs.readFileSync(committedPath, 'utf8'))
    const difference = firstDifference(committed, extracted)

    const fact = {
        ...base,
        pin: {commit: source.pin.commit, checkedOut: commit, verified: commit === source.pin.commit},
        extractedSkeleton: path.relative(process.cwd(), extractedRoot).split(path.sep).join('/'),
        status: difference ? 'stale' : 'verified',
        ...(difference ? {difference} : {}),
    }
    writeVerifyEvidence(outDir, fact)
    if (difference) {
        fail('CLOUD_SDK_SKELETON_STALE', `the committed skeleton differs from the pinned source at ${difference}`)
    }
    return fact
}

function writeVerifyEvidence(outDir, fact) {
    fs.mkdirSync(outDir, {recursive: true})
    fs.writeFileSync(path.join(outDir, 'skeleton-verify.json'), `${JSON.stringify(fact, null, 2)}\n`)
    fs.writeFileSync(path.join(outDir, 'skeleton-verify.md'), renderVerifyMarkdown(fact))
}

function renderVerifyMarkdown(fact) {
    const lines = [
        `## cloud-sdk pinned-source reproducibility — ${fact.generatedOn}`,
        '',
        `- release: \`${fact.release.tag}\` @ \`${fact.source.repository}/${fact.source.path}\``,
        `- pin: \`${fact.pin.commit.slice(0, 7)}\` (checked out ${fact.pin.checkedOut ? `\`${fact.pin.checkedOut.slice(0, 7)}\`` : 'nothing'}, ${fact.pin.verified ? 'verified' : 'MISMATCH'})`,
    ]
    if (fact.status === 'error') {
        lines.push(`- result: **ERROR** — the pinned source could not be reproduced: ${fact.error}`)
    } else if (fact.status === 'verified') {
        lines.push('- result: **verified** — the committed skeleton equals the pinned source extraction')
    } else {
        lines.push(`- result: **STALE** — the committed skeleton differs at \`${fact.difference}\`; refresh work is fail-closed until the baseline is re-derived`)
    }
    return `${lines.join('\n')}\n`
}

module.exports = {
    EXTRACTOR,
    assertEmptyRoot,
    basicAuthHeader,
    checkoutUrl,
    extractorEnv,
    extractSourceSkeleton,
    firstDifference,
    gitEnv,
    materializeUpstreamSource,
    redactSecrets,
    renderVerifyMarkdown,
    runExtractor,
    verifySkeleton,
}

if (require.main === module) {
    const argv = process.argv.slice(2)
    const args = {lock: null, out: null, 'python-bin': 'python3', 'token-env': 'CLOUD_SDK_UPSTREAM_GITHUB_TOKEN'}
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index]
        const next = () => {
            index += 1
            if (index >= argv.length) throw new Error(`missing value for ${arg}`)
            return argv[index]
        }
        if (arg === '--lock') args.lock = next()
        else if (arg === '--out') args.out = next()
        else if (arg === '--python-bin') args['python-bin'] = next()
        else if (arg === '--token-env') args['token-env'] = next()
        else if (arg === '--help') {
            process.stdout.write('Usage: cloudSdkSkeleton.js --lock PATH --out DIR [--python-bin BIN] [--token-env NAME]\n')
            process.exit(0)
        } else {
            throw new Error(`unknown argument: ${arg}`)
        }
    }
    const token = process.env[args['token-env']]
        || process.env.CLOUD_SDK_UPSTREAM_GITHUB_TOKEN
        || process.env.REST_UPSTREAM_GITHUB_TOKEN
        || process.env.PRODUCT_DOC_LINKS_GITHUB_TOKEN
        || process.env.GITHUB_TOKEN
        || null
    verifySkeleton({lockPath: args.lock, outDir: args.out, pythonBin: args['python-bin'], token})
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
