'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  basicAuthHeader,
  cliSourceDir,
  checkoutUrl,
  extractorEnv,
  gitEnv,
  loadCliUpstreamLock,
  redactSecrets,
  materializeUpstreamSource,
  readSkeletonFile,
  validateSkeleton,
  walkSkeleton,
  writeSkeletonFile,
} = require('./cliUpstream')

const REPO_ROOT = path.join(__dirname, '..', '..', '..', '..', '..', '..')
const LOCK = path.join(__dirname, '..', 'meta', 'upstream', 'cli-upstream-lock.json')
const SKELETON = path.join(__dirname, '..', 'meta', 'upstream', 'cli-upstream-skeleton.json')

const PIN = 'a'.repeat(40)

function lockSource(overrides = {}) {
  return {
    id: 'zilliz-cli',
    repository: 'zilliztech/zilliz-cloud',
    artifact: {kind: 'source-tree', paths: ['vdc/zilliz-cli']},
    release: {version: '2.0.5', tag: 'zilliz-v2.0.5', tagRepository: 'zilliztech/zilliz-cli'},
    pin: {commit: PIN},
    trackedRef: 'master',
    lastVerifiedAt: '2026-12-04T10:15:06Z',
    ...overrides,
  }
}

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

// A fake `git` that records its argv and materializes the sparse checkout the
// driver expects, so the checkout orchestration is tested without the network.
function fakeGit(dir, {failOn = null, head = PIN, createCliSrc = true} = {}) {
    const script = path.join(dir, 'fake-git.sh')
    fs.writeFileSync(
        script,
        `#!/bin/sh
echo "$@" >> "${dir}/git-args.log"
case "$1" in
  ${failOn ? `${failOn}) echo "boom" >&2; exit 128;;` : ''}
esac
if [ "$1" = "checkout" ] && [ "${createCliSrc}" = "true" ]; then
  mkdir -p vdc/zilliz-cli/src
fi
if [ "$1" = "rev-parse" ]; then echo "${head}"; fi
`,
        {mode: 0o755},
    )
    return script
}

test('the committed lock pins one source whose fields the watchdog and extractor share', () => {
    const {lock, source} = loadCliUpstreamLock(LOCK)
    assert.equal(lock.sources.length, 1)
    assert.equal(source.id, 'zilliz-cli')
    assert.equal(source.repository, 'zilliztech/zilliz-cloud')
    const skeleton = JSON.parse(fs.readFileSync(SKELETON, 'utf8'))
    assert.equal(source.release.version, skeleton.source.release)
    assert.equal(source.release.tag, `zilliz-v${skeleton.source.release}`)
    assert.match(source.pin.commit, /^[a-f0-9]{40}$/)
    assert.equal(source.pin.commit, skeleton.source.commit)
    assert.equal(cliSourceDir(source), 'vdc/zilliz-cli/src')
})

test('a lock with more than one source is rejected: CLI and SDK never share a lock', () => {
    const dir = tempDir('cli-upstream-lock-')
    const file = path.join(dir, 'lock.json')
    fs.writeFileSync(file, JSON.stringify({schemaVersion: '1.0', sources: [lockSource(), lockSource({id: 'zilliz-sdk'})]}))
    assert.throws(() => loadCliUpstreamLock(file), /CLI_UPSTREAM_LOCK_SCHEMA_INVALID/)
})

test('multi-path artifacts fail closed instead of extracting a subset', () => {
    assert.throws(() => cliSourceDir(lockSource({artifact: {kind: 'source-tree', paths: ['a', 'b']}})), /CLI_UPSTREAM_LAYOUT_UNSUPPORTED/)
})

test('the remote URL never carries the token', () => {
    assert.equal(checkoutUrl('zilliztech/zilliz-cloud'), 'https://github.com/zilliztech/zilliz-cloud.git')
    assert.equal(checkoutUrl('zilliztech/zilliz-cloud').includes('@'), false)
})

test('materialize runs sparse checkout of exactly the pinned commit and verifies HEAD', () => {
    const dir = tempDir('cli-upstream-checkout-')
    const root = path.join(dir, 'tree')
    const gitBin = fakeGit(dir)
    const result = materializeUpstreamSource({source: lockSource(), root, gitBin})
    assert.equal(result.commit, PIN)
    assert.equal(result.cliSrc, path.join(root, 'vdc/zilliz-cli/src'))

    const argv = fs.readFileSync(path.join(dir, 'git-args.log'), 'utf8').trim().split('\n')
    assert.deepEqual(argv[0], 'init --quiet')
    assert.equal(argv[1], 'remote add origin https://github.com/zilliztech/zilliz-cloud.git')
    assert.equal(argv[2], 'sparse-checkout init --cone')
    assert.equal(argv[3], 'sparse-checkout set vdc/zilliz-cli')
    assert.equal(argv[4], `fetch --quiet --depth 1 origin ${PIN}`)
    assert.equal(argv[5], 'checkout --quiet --detach FETCH_HEAD')
    assert.equal(argv[6], 'rev-parse HEAD')
})

test('materialize refuses a non-absolute or non-empty root', () => {
    const dir = tempDir('cli-upstream-root-')
    assert.throws(() => materializeUpstreamSource({source: lockSource(), root: 'relative/tree', gitBin: fakeGit(dir)}), /CLI_UPSTREAM_ROOT_INVALID/)

    const dirty = path.join(dir, 'dirty')
    fs.mkdirSync(dirty)
    fs.writeFileSync(path.join(dirty, 'keep.txt'), 'user data')
    assert.throws(() => materializeUpstreamSource({source: lockSource(), root: dirty, gitBin: fakeGit(dir)}), /CLI_UPSTREAM_ROOT_NOT_EMPTY/)
    assert.equal(fs.readFileSync(path.join(dirty, 'keep.txt'), 'utf8'), 'user data')
})

test('a failed fetch removes the partial checkout and reports the git error', () => {
    const dir = tempDir('cli-upstream-fail-')
    const root = path.join(dir, 'tree')
    const gitBin = fakeGit(dir, {failOn: 'fetch'})
    assert.throws(() => materializeUpstreamSource({source: lockSource(), root, gitBin}), /CLI_UPSTREAM_CHECKOUT_FAILED: git fetch pin/)
    assert.equal(fs.existsSync(root), false)
})

test('a checkout that does not land on the pin fails closed', () => {
    const dir = tempDir('cli-upstream-mismatch-')
    const root = path.join(dir, 'tree')
    const gitBin = fakeGit(dir, {head: 'b'.repeat(40)})
    assert.throws(() => materializeUpstreamSource({source: lockSource(), root, gitBin}), /CLI_UPSTREAM_PIN_MISMATCH/)
    assert.equal(fs.existsSync(root), false)
})

test('a checkout without the source directory fails closed', () => {
    const dir = tempDir('cli-upstream-layout-')
    const root = path.join(dir, 'tree')
    const gitBin = fakeGit(dir, {createCliSrc: false})
    assert.throws(() => materializeUpstreamSource({source: lockSource(), root, gitBin}), /CLI_UPSTREAM_LAYOUT_UNSUPPORTED/)
})

test('the committed skeleton satisfies the contract and matches the lock', () => {
    const {source} = loadCliUpstreamLock(LOCK)
    const skeleton = readSkeletonFile(SKELETON, {source})
    assert.equal(skeleton.cli.name, 'zilliz')
    const nodes = walkSkeleton(skeleton)
    assert.ok(nodes.length > 100, `expected a full command tree, got ${nodes.length} nodes`)
    const leaves = nodes.filter(node => node.subcommands.length === 0)
    assert.ok(leaves.length > 100, `expected leaf commands, got ${leaves.length}`)
})

test('skeleton validation rejects a stale commit, duplicate paths, and optionless options', () => {
    const {source} = loadCliUpstreamLock(LOCK)
    const skeleton = JSON.parse(fs.readFileSync(SKELETON, 'utf8'))

    const stale = JSON.parse(JSON.stringify(skeleton))
    stale.source.commit = 'b'.repeat(40)
    assert.throws(() => validateSkeleton(stale, {source}), /CLI_UPSTREAM_SKELETON_INVALID: .*source\.commit/)

    const duplicate = JSON.parse(JSON.stringify(skeleton))
    duplicate.cli.commands[0].subcommands.push(JSON.parse(JSON.stringify(duplicate.cli.commands[0].subcommands[0])))
    assert.throws(() => validateSkeleton(duplicate, {source}), /duplicate command path/)

    const optionless = JSON.parse(JSON.stringify(skeleton))
    optionless.cli.commands[0].params = [{name: 'x', required: false, kind: 'option', type: 'string'}]
    assert.throws(() => validateSkeleton(optionless, {source}), /has no opts/)
})

test('write/read round-trips the skeleton byte-for-byte', () => {
    const {source} = loadCliUpstreamLock(LOCK)
    const skeleton = readSkeletonFile(SKELETON, {source})
    const dir = tempDir('cli-upstream-write-')
    const target = path.join(dir, 'skeleton.json')
    writeSkeletonFile(skeleton, target)
    assert.equal(fs.readFileSync(target, 'utf8'), fs.readFileSync(SKELETON, 'utf8'))
    assert.deepEqual(readSkeletonFile(target, {source}), skeleton)
})

test('the extractor is vendored next to its requirements', () => {
    const upstreamDir = path.join(__dirname)
    assert.equal(fs.existsSync(path.join(upstreamDir, 'python', 'extract_cli_skeleton.py')), true)
    assert.equal(fs.existsSync(path.join(upstreamDir, 'python', 'requirements.txt')), true)
    assert.equal(fs.existsSync(REPO_ROOT), true)
})
test('authentication rides the environment, never argv or the remote URL', () => {
    const dir = tempDir('cli-upstream-auth-')
    const root = path.join(dir, 'tree')
    const envFile = path.join(dir, 'git-env.log')
    const script = path.join(dir, 'env-git.sh')
    fs.writeFileSync(
        script,
        `#!/bin/sh
echo "$@" >> "${dir}/git-args.log"
echo "header=\${GIT_CONFIG_VALUE_0:-} dir=\${GIT_DIR:-} askpass=\${GIT_ASKPASS:-}" >> "${envFile}"
if [ "$1" = "checkout" ]; then mkdir -p vdc/zilliz-cli/src; fi
if [ "$1" = "rev-parse" ]; then echo "${PIN}"; fi
exit 0
`,
        {mode: 0o755},
    )
    materializeUpstreamSource({
        source: lockSource(),
        root,
        gitBin: script,
        token: 's3cret-token-value',
        env: {PATH: process.env.PATH, HOME: process.env.HOME, GIT_DIR: '/evil', GIT_ASKPASS: '/evil'},
    })
    const argv = fs.readFileSync(path.join(dir, 'git-args.log'), 'utf8')
    assert.equal(argv.includes('s3cret-token-value'), false, 'argv must not carry the token')
    assert.equal(argv.includes('@github.com'), false, 'the remote URL must stay credential-free')
    const env = fs.readFileSync(envFile, 'utf8')
    assert.ok(env.includes(basicAuthHeader('s3cret-token-value')), 'the auth header must reach git through the environment')
    assert.ok(env.includes('dir= askpass='), 'caller git redirection must not be inherited')
})

test('checkout failures never leak the token into the error message', () => {
    const dir = tempDir('cli-upstream-token-')
    const root = path.join(dir, 'tree')
    const script = path.join(dir, 'leaky-git.sh')
    fs.writeFileSync(
        script,
        `#!/bin/sh
if [ "$1" = "fetch" ]; then echo "fatal: auth failed for ${'${GIT_CONFIG_VALUE_0}'}" >&2; exit 128; fi
exit 0
`,
        {mode: 0o755},
    )
    const token = 's3cret-token-value'
    assert.throws(
        () => materializeUpstreamSource({source: lockSource(), root, gitBin: script, token}),
        error => {
            assert.match(error.message, /CLI_UPSTREAM_CHECKOUT_FAILED/)
            assert.match(error.message, /Authorization: Basic \*\*\*/)
            assert.equal(error.message.includes(token), false)
            assert.equal(error.message.includes(Buffer.from(`x-access-token:${token}`).toString('base64')), false)
            return true
        },
    )
    assert.equal(fs.existsSync(root), false)
})

test('the git child refuses caller git redirection and unrelated credentials', () => {
    const env = {
        PATH: '/usr/bin',
        HOME: '/home/user',
        GIT_DIR: '/somewhere/else',
        GIT_WORK_TREE: '/tmp',
        GIT_ASKPASS: '/tmp/askpass',
        GIT_SSH_COMMAND: 'ssh -o ProxyCommand=evil',
        GIT_CONFIG_COUNT: '1',
        GIT_CONFIG_KEY_0: 'http.proxy',
        GIT_CONFIG_VALUE_0: 'http://evil',
        AWS_SECRET_ACCESS_KEY: 'aws_secret',
        CLI_UPSTREAM_GITHUB_TOKEN: 'ghp_secret',
    }
    const plain = gitEnv(null, env)
    for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_ASKPASS', 'GIT_SSH_COMMAND', 'GIT_CONFIG_COUNT', 'AWS_SECRET_ACCESS_KEY', 'CLI_UPSTREAM_GITHUB_TOKEN']) {
        assert.equal(Object.hasOwn(plain, key), false, `${key} must not reach git`)
    }
    const authed = gitEnv('tok', env)
    assert.equal(authed.GIT_CONFIG_COUNT, '1')
    assert.equal(authed.GIT_CONFIG_KEY_0, 'http.extraHeader')
    assert.equal(authed.GIT_CONFIG_VALUE_0, basicAuthHeader('tok'))
})

test('redaction removes both the raw token and the token-bearing URL form', () => {
    assert.equal(redactSecrets('fatal: https://x-access-token:abc123@github.com/o/r.git', 'abc123'), 'fatal: https://x-access-token:***@github.com/o/r.git')
    assert.equal(redactSecrets('Bearer abc123 rejected', 'abc123'), 'Bearer *** rejected')
    assert.equal(redactSecrets('nothing to redact', 'abc123'), 'nothing to redact')
    assert.equal(redactSecrets(null, 'abc123'), null)
    assert.equal(redactSecrets('plain', null), 'plain')
})

test('the extractor child never receives repository credentials', () => {
    const env = {
        PATH: '/usr/bin',
        HOME: '/home/user',
        LANG: 'en_US.UTF-8',
        CLI_UPSTREAM_GITHUB_TOKEN: 'ghp_secret',
        GITHUB_TOKEN: 'ghs_secret',
        REST_UPSTREAM_REFRESH_PAT: 'pat_secret',
        AWS_SECRET_ACCESS_KEY: 'aws_secret',
        NODE_OPTIONS: '--require /tmp/evil.js',
    }
    const child = extractorEnv(env)
    assert.equal(child.PATH, '/usr/bin')
    assert.equal(child.LANG, 'en_US.UTF-8')
    assert.equal(child.PYTHONDONTWRITEBYTECODE, '1')
    for (const secret of ['CLI_UPSTREAM_GITHUB_TOKEN', 'GITHUB_TOKEN', 'REST_UPSTREAM_REFRESH_PAT', 'AWS_SECRET_ACCESS_KEY', 'NODE_OPTIONS']) {
        assert.equal(Object.hasOwn(child, secret), false, `${secret} must not reach the extractor`)
    }
})

test('a symlinked checkout root is rejected instead of written through', () => {
    const dir = tempDir('cli-upstream-symlink-')
    const target = path.join(dir, 'target')
    fs.mkdirSync(target)
    const link = path.join(dir, 'root-link')
    fs.symlinkSync(target, link)
    assert.throws(
        () => materializeUpstreamSource({source: lockSource(), root: link, gitBin: fakeGit(dir)}),
        /CLI_UPSTREAM_ROOT_INVALID: checkout root must not be a symlink/,
    )
    assert.deepEqual(fs.readdirSync(target), [], 'nothing may be written through the link')
})

test('two options sharing a canonical long flag fail skeleton validation', () => {
    const {source} = loadCliUpstreamLock(LOCK)
    const skeleton = JSON.parse(fs.readFileSync(SKELETON, 'utf8'))
    skeleton.cli.commands[0].params = [
        {name: 'body_file', required: false, kind: 'option', type: 'string', opts: ['--body-file']},
        {name: 'body_file_alias', required: false, kind: 'option', type: 'string', opts: ['-b', '--body-file']},
    ]
    assert.throws(() => validateSkeleton(skeleton, {source}), /declares --body-file twice/)
})

test('the checkout runs without a user or system git config', () => {
    const env = gitEnv(null, {PATH: '/usr/bin', GIT_CONFIG_GLOBAL: '/home/user/.gitconfig', GIT_CONFIG_NOSYSTEM: '0'})
    assert.equal(env.GIT_CONFIG_GLOBAL, process.platform === 'win32' ? 'NUL' : '/dev/null')
    assert.equal(env.GIT_CONFIG_NOSYSTEM, '1')
})
