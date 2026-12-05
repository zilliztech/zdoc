'use strict'

// Upstream side of the CLI reference pipeline (design/13 §3.1): resolve the
// signed-off release pin, materialize exactly that commit with a sparse
// checkout, run the vendored Click reflection extractor, and validate the
// resulting skeleton against the contract.
//
// Nothing here writes to the repository: callers decide where the skeleton
// lands. The extractor is the only process that imports upstream code, and it
// runs with `-I` so it cannot pick up modules from the working directory.

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {spawnSync} = require('node:child_process')
const Ajv2020 = require('ajv/dist/2020')

const CONTRACTS_DIR = path.join(__dirname, '..', 'contracts')
const PYTHON_DIR = path.join(__dirname, 'python')
const EXTRACTOR = path.join(PYTHON_DIR, 'extract_cli_skeleton.py')

const lockSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cli-upstream-lock.schema.json'), 'utf8'))
const skeletonSchema = JSON.parse(fs.readFileSync(path.join(CONTRACTS_DIR, 'cli-upstream-skeleton.schema.json'), 'utf8'))
const validateLock = new Ajv2020({allErrors: true, strict: false}).compile(lockSchema)
function isFile(filePath) {
    try {
        return fs.statSync(filePath).isFile()
    } catch {
        return false
    }
}

const validateSkeletonSchema = new Ajv2020({allErrors: true, strict: false}).compile(skeletonSchema)

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function formatAjvErrors(validate) {
    return validate.errors.map(error => `${error.instancePath || '/'} ${error.message}`).join('; ')
}

function loadCliUpstreamLock(lockPath) {
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'))
    if (!validateLock(lock)) fail('CLI_UPSTREAM_LOCK_SCHEMA_INVALID', `${lockPath}: ${formatAjvErrors(validateLock)}`)
    // The schema already pins sources to one item; this keeps the invariant
    // explicit at the call site that reads `sources[0]`.
    if (lock.sources.length !== 1) fail('CLI_UPSTREAM_LOCK_SCHEMA_INVALID', `${lockPath}: expected exactly one source`)
    return {lock, source: lock.sources[0]}
}

// The CLI package root is the single pinned path; the importable package lives
// under <root>/src, which is the layout the release build (hatchling) and the
// console entrypoint both use. 2.0.5 imports `zilliz-sdk` from PyPI, so one path
// is the whole truth; if a future pin moves to a release that vendors the SDK
// directory in the monorepo, the extractor must check out both paths at the
// same commit instead of silently importing an installed SDK.
function cliSourceDir(source) {
    if (source.artifact.paths.length !== 1) {
        fail('CLI_UPSTREAM_LAYOUT_UNSUPPORTED', `source ${source.id}: expected exactly one artifact path, got ${source.artifact.paths.join(', ')}`)
    }
    return `${source.artifact.paths[0].replace(/\/+$/, '')}/src`
}

// The remote URL never carries the token: authentication rides an
// http.extraHeader injected through the environment, so the token is absent
// from argv (`ps`), from .git/config, and from git's own URL-echoing errors.
function checkoutUrl(repository) {
    return `https://github.com/${repository}.git`
}

function basicAuthHeader(token) {
    return `Authorization: Basic ${Buffer.from(`x-access-token:${token}`, 'utf8').toString('base64')}`
}

function redactSecrets(text, token) {
    if (!token || !text) return text
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const header = basicAuthHeader(token)
    return text
        .replace(new RegExp(`x-access-token:${escaped}@`, 'g'), 'x-access-token:***@')
        .split(header).join('Authorization: Basic ***')
        .replace(new RegExp(escaped, 'g'), '***')
}

function git(gitBin, args, {cwd, env, label, token = null}) {
    const result = spawnSync(gitBin, args, {cwd, env, encoding: 'utf8'})
    if (result.error) fail('CLI_UPSTREAM_CHECKOUT_FAILED', `${label}: ${redactSecrets(result.error.message, token)}`)
    if (result.status !== 0) {
        const detail = redactSecrets((result.stderr || result.stdout || 'no output').trim().slice(0, 600), token)
        fail('CLI_UPSTREAM_CHECKOUT_FAILED', `${label}: git ${args[0]} exited ${result.status}: ${detail}`)
    }
    return result.stdout.trim()
}

// A checkout must not inherit git redirection from the caller's environment:
// GIT_DIR / GIT_WORK_TREE would point git at another repository, GIT_CONFIG_*
// could inject config, and GIT_ASKPASS/GIT_SSH_COMMAND could run arbitrary
// programs. Only the plumbing git needs is forwarded.
const GIT_ENV_KEYS = Object.freeze(['PATH', 'HOME', 'TMPDIR', 'TEMP', 'TMP', 'LANG', 'LC_ALL', 'SYSTEMROOT'])

function gitEnv(token = null, env = process.env) {
    // A user (or a compromised runner) global config could rewrite the remote
    // through insteadOf or install credentials; the checkout runs with no
    // global or system config at all.
    const out = {GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null', GIT_CONFIG_NOSYSTEM: '1'}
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

function assertEmptyRoot(root) {
    if (!path.isAbsolute(root)) fail('CLI_UPSTREAM_ROOT_INVALID', `checkout root must be absolute: ${root}`)
    if (!fs.existsSync(root)) {
        fs.mkdirSync(root, {recursive: true})
        return
    }
    // lstat, not stat: a symlink to an empty directory would otherwise pass and
    // the checkout would write through it into a caller-chosen location.
    const stat = fs.lstatSync(root)
    if (stat.isSymbolicLink()) fail('CLI_UPSTREAM_ROOT_INVALID', `checkout root must not be a symlink: ${root}`)
    if (!stat.isDirectory()) fail('CLI_UPSTREAM_ROOT_INVALID', `checkout root is not a directory: ${root}`)
    if (fs.readdirSync(root).length > 0) fail('CLI_UPSTREAM_ROOT_NOT_EMPTY', `checkout root must be empty: ${root}`)
}

function removeTree(root) {
    try {
        fs.rmSync(root, {recursive: true, force: true})
    } catch {
        // Best-effort cleanup: the checkout is a temp directory by contract.
    }
}

// Sparse checkout of exactly the pinned commit. The result is a detached
// worktree containing only the source paths the lock declares, so the
// extractor never sees (or accidentally imports) unrelated monorepo code.
function materializeUpstreamSource({source, root, gitBin = 'git', token = null, env = process.env}) {
    assertEmptyRoot(root)
    const url = checkoutUrl(source.repository)
    const checkoutProcessEnv = gitEnv(token, env)
    try {
        git(gitBin, ['init', '--quiet'], {cwd: root, env: checkoutProcessEnv, label: 'git init'})
        git(gitBin, ['remote', 'add', 'origin', url], {cwd: root, env: checkoutProcessEnv, label: 'git remote add'})
        git(gitBin, ['sparse-checkout', 'init', '--cone'], {cwd: root, env: checkoutProcessEnv, label: 'git sparse-checkout init'})
        git(gitBin, ['sparse-checkout', 'set', ...source.artifact.paths], {cwd: root, env: checkoutProcessEnv, label: 'git sparse-checkout set'})
        git(gitBin, ['fetch', '--quiet', '--depth', '1', 'origin', source.pin.commit], {cwd: root, env: checkoutProcessEnv, label: 'git fetch pin', token})
        git(gitBin, ['checkout', '--quiet', '--detach', 'FETCH_HEAD'], {cwd: root, env: checkoutProcessEnv, label: 'git checkout pin'})
        const head = git(gitBin, ['rev-parse', 'HEAD'], {cwd: root, env: checkoutProcessEnv, label: 'git rev-parse'})
        if (head !== source.pin.commit) {
            fail('CLI_UPSTREAM_PIN_MISMATCH', `checked out ${head} but the lock pins ${source.pin.commit}`)
        }
        const cliSrc = path.join(root, cliSourceDir(source))
        if (!fs.existsSync(cliSrc)) {
            fail('CLI_UPSTREAM_LAYOUT_UNSUPPORTED', `pinned commit ${source.pin.commit} has no ${path.relative(root, cliSrc)} directory`)
        }
        const cliSrcStat = fs.lstatSync(cliSrc)
        if (cliSrcStat.isSymbolicLink() || !cliSrcStat.isDirectory()) {
            fail('CLI_UPSTREAM_LAYOUT_UNSUPPORTED', `pinned commit ${source.pin.commit} has a non-directory ${path.relative(root, cliSrc)}`)
        }
        return {root, cliSrc, commit: head}
    } catch (error) {
        removeTree(root)
        throw error
    }
}

// The extractor imports upstream code, so it gets a minimal environment: no
// repository token, no refresh PAT, no credentials of any kind. Only what the
// interpreter needs to find its stdlib and its dependencies is forwarded.
const EXTRACTOR_ENV_KEYS = Object.freeze(['PATH', 'HOME', 'TMPDIR', 'TEMP', 'TMP', 'LANG', 'LC_ALL', 'SYSTEMROOT', 'PYTHONIOENCODING'])

function extractorEnv(env = process.env) {
    const out = {PYTHONDONTWRITEBYTECODE: '1'}
    for (const key of EXTRACTOR_ENV_KEYS) {
        if (env[key] !== undefined) out[key] = env[key]
    }
    return out
}

function runExtractor({pythonBin = 'python3', cliSrc, source, outFile, entryName = null, env = process.env}) {
    if (!isFile(EXTRACTOR)) fail('CLI_UPSTREAM_EXTRACT_FAILED', `vendored extractor is missing: ${EXTRACTOR}`)
    const args = [
        '-I',
        EXTRACTOR,
        '--cli-src', cliSrc,
        '--release', source.release.version,
        '--repository', source.repository,
        '--commit', source.pin.commit,
        '--paths', ...source.artifact.paths,
        '--out', outFile,
    ]
    if (entryName) args.push('--name', entryName)
    const result = spawnSync(pythonBin, args, {encoding: 'utf8', env: extractorEnv(env)})
    if (result.error) {
        fail('CLI_UPSTREAM_EXTRACT_FAILED', `cannot run ${pythonBin}: ${result.error.message}; install upstream/python/requirements.txt`)
    }
    if (result.status !== 0) {
        const detail = (result.stderr || result.stdout || 'no output').trim().slice(0, 900)
        fail('CLI_UPSTREAM_EXTRACT_FAILED', `extractor exited ${result.status}: ${detail}`)
    }
    if (!isFile(outFile)) fail('CLI_UPSTREAM_EXTRACT_FAILED', `extractor exited 0 but wrote no skeleton at ${outFile}`)
    return outFile
}

function walkSkeleton(skeleton) {
    const nodes = []
    const visit = node => {
        nodes.push(node)
        for (const child of node.subcommands) visit(child)
    }
    for (const root of skeleton.cli.commands) visit(root)
    return nodes
}

function assertSkeletonSemantics(skeleton, source, label) {
    if (skeleton.source.repository !== source.repository) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: source.repository does not match the lock`)
    if (skeleton.source.commit !== source.pin.commit) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: source.commit does not match the lock pin`)
    if (skeleton.source.release !== source.release.version) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: source.release does not match the lock release`)
    if (skeleton.source.paths.join(',') !== source.artifact.paths.join(',')) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: source.paths do not match the lock artifact`)
    if (skeleton.cli.commands.length !== 1) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: expected exactly one root command`)
    const root = skeleton.cli.commands[0]
    if (root.name !== skeleton.cli.name) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: root command name ${root.name} != cli.name ${skeleton.cli.name}`)
    if (root.path.length !== 1 || root.path[0] !== skeleton.cli.name) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: root path must be [${skeleton.cli.name}]`)

    const seen = new Set()
    for (const node of walkSkeleton(skeleton)) {
        const key = node.path.join(' ')
        if (seen.has(key)) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: duplicate command path ${key}`)
        seen.add(key)
        if (node.path[node.path.length - 1] !== node.name) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: node ${key} has a path that does not end in its name`)
        const paramNames = new Set()
        for (const param of node.params) {
            const paramKey = param.kind === 'option' ? (param.opts || []).join('/') : param.name
            if (paramNames.has(paramKey)) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: ${key} declares ${paramKey} twice`)
            paramNames.add(paramKey)
            if (param.kind === 'option') {
                // `--body-file` and `-b/--body-file` are the same option name to
                // a reader; two params sharing it would collapse in the diff.
                const opts = param.opts || []
                const canonical = opts.find(opt => opt.startsWith('--')) || opts[0]
                const canonicalKey = `canonical:${canonical}`
                if (paramNames.has(canonicalKey)) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: ${key} declares ${canonical} twice`)
                paramNames.add(canonicalKey)
            }
            if (param.kind === 'option' && (!Array.isArray(param.opts) || param.opts.length === 0)) {
                fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: ${key} option ${param.name} has no opts`)
            }
        }
    }
}

function validateSkeleton(skeleton, {source, label = 'cli-upstream-skeleton.json'} = {}) {
    if (!validateSkeletonSchema(skeleton)) fail('CLI_UPSTREAM_SKELETON_INVALID', `${label}: ${formatAjvErrors(validateSkeletonSchema)}`)
    if (source) assertSkeletonSemantics(skeleton, source, label)
    return skeleton
}

function readSkeletonFile(filePath, options = {}) {
    return validateSkeleton(JSON.parse(fs.readFileSync(filePath, 'utf8')), {...options, label: filePath})
}

function writeSkeletonFile(skeleton, filePath) {
    fs.writeFileSync(filePath, `${JSON.stringify(skeleton, null, 2)}\n`)
}

// One call = one release pin: materialize, extract, validate, and optionally
// keep the checkout for inspection. Both the checkout and the staging file are
// temp-only: the checkout is removed on success unless `keepCheckout` is set,
// and everything is removed on failure.
function extractUpstreamSkeleton({lockPath, source, workRoot = null, pythonBin = 'python3', gitBin = 'git', token = null, keepCheckout = false}) {
    const resolved = source || loadCliUpstreamLock(lockPath).source
    const root = workRoot || fs.mkdtempSync(path.join(os.tmpdir(), 'cli-upstream-'))
    const stagingRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-upstream-skeleton-'))
    const skeletonPath = path.join(stagingRoot, 'skeleton.json')
    try {
        const checkout = materializeUpstreamSource({source: resolved, root, gitBin, token})
        runExtractor({pythonBin, cliSrc: checkout.cliSrc, source: resolved, outFile: skeletonPath})
        const skeleton = readSkeletonFile(skeletonPath, {source: resolved})
        if (!keepCheckout) removeTree(root)
        removeTree(stagingRoot)
        return skeleton
    } catch (error) {
        removeTree(root)
        removeTree(stagingRoot)
        throw error
    }
}

module.exports = {
    EXTRACTOR,
    PYTHON_DIR,
    basicAuthHeader,
    cliSourceDir,
    checkoutUrl,
    extractorEnv,
    gitEnv,
    redactSecrets,
    extractUpstreamSkeleton,
    loadCliUpstreamLock,
    materializeUpstreamSource,
    readSkeletonFile,
    runExtractor,
    validateSkeleton,
    walkSkeleton,
    writeSkeletonFile,
}