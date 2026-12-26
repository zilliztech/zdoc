'use strict'

// cloud-sdk source-extraction and reproducibility-gate tests. git, python and
// the network are all injected: nothing here runs the real toolchain.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {spawnSync} = require('node:child_process')

const {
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
} = require('./cloudSdkSkeleton')

const EXTRACTOR = path.join(__dirname, '..', 'python', 'extract_sdk_skeleton.py')

const SOURCE = Object.freeze({
    id: 'zilliz-sdk',
    repository: 'zilliztech/zilliz-cloud',
    path: 'vdc/zilliz-cloud-sdk',
    package: 'zilliz-sdk',
    release: {version: '0.1.2', tag: 'zilliz-sdk-v0.1.2'},
    pin: {commit: 'e'.repeat(40)},
})

test('the checkout URL never carries the token; authentication rides the env', () => {
    assert.equal(checkoutUrl(SOURCE.repository), 'https://github.com/zilliztech/zilliz-cloud.git')
    const env = gitEnv('sekret')
    assert.equal(env.GIT_CONFIG_KEY_0, 'http.extraHeader')
    assert.equal(env.GIT_CONFIG_VALUE_0, basicAuthHeader('sekret'))
    assert.equal(JSON.stringify(env).includes('sekret'), false, 'raw token must not appear in the env values')
    assert.equal(env.GIT_TERMINAL_PROMPT, '0')
    assert.equal(env.GIT_CONFIG_NOSYSTEM, '1')
    assert.equal(gitEnv(null).GIT_CONFIG_COUNT, undefined)
})

test('redactSecrets removes both the raw token and the basic-auth header', () => {
    const token = 'abc123'
    const header = basicAuthHeader(token)
    assert.equal(redactSecrets(`fatal: ${header}`, token), 'fatal: Authorization: Basic ***')
    assert.equal(redactSecrets('https://x-access-token:abc123@github.com/o/r', token), 'https://x-access-token:***@github.com/o/r')
    assert.equal(redactSecrets('token abc123 here', token), 'token *** here')
    assert.equal(redactSecrets('nothing', null), 'nothing')
})

test('extractorEnv forwards only interpreter plumbing (no tokens)', () => {
    const env = extractorEnv({PATH: '/usr/bin', HOME: '/h', GITHUB_TOKEN: 'x', CLOUD_SDK_UPSTREAM_GITHUB_TOKEN: 'y'})
    assert.deepEqual(Object.keys(env).sort(), ['HOME', 'PATH', 'PYTHONDONTWRITEBYTECODE'])
    assert.equal(JSON.stringify(env).includes('CLOUD_SDK'), false)
})

test('materializeUpstreamSource refuses a non-empty or symlinked root', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-materialize-'))
    fs.writeFileSync(path.join(root, 'junk'), 'x')
    assert.throws(() => materializeUpstreamSource({source: SOURCE, root}), /CLOUD_SDK_UPSTREAM_ROOT_NOT_EMPTY/)
    assert.throws(() => materializeUpstreamSource({source: SOURCE, root: 'relative/path'}), /CLOUD_SDK_UPSTREAM_ROOT_INVALID/)
})

// A fake git that records argv and simulates the parts of a sparse checkout the
// adapter inspects: `rev-parse HEAD` echoes the pin, everything else succeeds.
// The layout directory is created by the checkout simulation so the adapter's
// filesystem assertions see a real tree.
function fakeGit(root, {head = SOURCE.pin.commit, createLayout = true} = {}) {
    const log = path.join(root, 'git-argv.log')
    const script = path.join(root, 'fake-git.sh')
    fs.writeFileSync(script, [
        '#!/bin/sh',
        `printf '%s\\n' "$*" >> ${JSON.stringify(log)}`,
        'if [ "$1" = "rev-parse" ]; then',
        `  printf '%s\\n' ${JSON.stringify(head)}`,
        '  exit 0',
        'fi',
        'if [ "$1" = "checkout" ] && [ ' + JSON.stringify(createLayout ? '1' : '0') + ' = "1" ]; then',
        `  mkdir -p ${JSON.stringify(path.join(root, 'checkout', SOURCE.path))}`,
        'fi',
        'exit 0',
        '',
    ].join('\n'))
    fs.chmodSync(script, 0o755)
    return {script, calls: () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) : [])}
}

test('materializeUpstreamSource runs the sparse checkout and enforces the pin', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-materialize-'))
    const {script, calls} = fakeGit(root)
    const result = materializeUpstreamSource({source: SOURCE, root: path.join(root, 'checkout'), gitBin: script, token: 'tok'})
    assert.equal(result.commit, SOURCE.pin.commit)
    assert.ok(fs.existsSync(result.sdkRoot))
    const argv = calls()
    assert.equal(argv[0], 'init --quiet')
    assert.ok(argv.includes(`sparse-checkout set ${SOURCE.path}`))
    assert.ok(argv.includes(`fetch --quiet --depth 1 origin ${SOURCE.pin.commit}`))
    assert.ok(argv.includes('checkout --quiet --detach FETCH_HEAD'))
})

test('materializeUpstreamSource refuses a moved tag', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-materialize-'))
    const {script} = fakeGit(root, {head: 'f'.repeat(40)})
    assert.throws(
        () => materializeUpstreamSource({source: SOURCE, root: path.join(root, 'checkout'), gitBin: script}),
        /CLOUD_SDK_UPSTREAM_PIN_MISMATCH/,
    )
})

test('materializeUpstreamSource fails when the pinned tree lacks the sdk directory', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-materialize-'))
    const {script} = fakeGit(root, {createLayout: false})
    assert.throws(
        () => materializeUpstreamSource({source: SOURCE, root: path.join(root, 'checkout'), gitBin: script}),
        /CLOUD_SDK_UPSTREAM_LAYOUT_UNSUPPORTED/,
    )
})

test('firstDifference reports the first divergent path', () => {
    assert.equal(firstDifference({a: 1}, {a: 1}), null)
    assert.match(firstDifference({a: {b: 1}}, {a: {b: 2}}), /^a\.b:/)
    assert.match(firstDifference([1, 2], [1, 2, 3]), /\[2\]/)
    assert.match(firstDifference({a: 1}, {a: 1, b: 2}), /^b:/)
})

test('runExtractor builds the documented argument list', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-extract-'))
    const out = path.join(root, 'skeleton.json')
    let captured = null
    // Inject via PYTHONPATH-free approach: temporarily point pythonBin at a
    // script that records argv and writes a skeleton.
    const pythonBin = path.join(root, 'fake-python.sh')
    fs.writeFileSync(pythonBin, `#!/bin/sh\nprintf '%s\\n' "$@" > ${JSON.stringify(path.join(root, 'argv.txt'))}\nprintf '{}' > ${JSON.stringify(out)}\n`)
    fs.chmodSync(pythonBin, 0o755)
    runExtractor({pythonBin, sdkRoot: root, source: SOURCE, outFile: out, expectMounts: 'acl,volumes'})
    captured = fs.readFileSync(path.join(root, 'argv.txt'), 'utf8').trim().split('\n')
    assert.deepEqual(captured.slice(0, 2), ['-B', '-I'])
    assert.ok(captured.includes('--source'))
    assert.ok(captured.includes(SOURCE.path === captured[captured.indexOf('--source') + 1] ? SOURCE.path : root))
    assert.equal(captured[captured.indexOf('--tag') + 1], SOURCE.release.tag)
    assert.equal(captured[captured.indexOf('--commit') + 1], SOURCE.pin.commit)
    assert.equal(captured[captured.indexOf('--expect-mounts') + 1], 'acl,volumes')
})

test('runExtractor fails closed when the extractor writes nothing', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-extract-'))
    const pythonBin = path.join(root, 'fake-python.sh')
    fs.writeFileSync(pythonBin, '#!/bin/sh\nexit 0\n')
    fs.chmodSync(pythonBin, 0o755)
    assert.throws(
        () => runExtractor({pythonBin, sdkRoot: root, source: SOURCE, outFile: path.join(root, 'missing.json')}),
        /CLOUD_SDK_UPSTREAM_EXTRACT_FAILED/,
    )
})

// The reproducibility gate (committed pin) and the refresh lane (target
// release) share one extraction path: sparse checkout of whatever release and
// commit `source` carries, extractor, parsed skeleton, checkout removed.
test('extractSourceSkeleton is the shared extraction path and always removes the checkout', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-extract-shared-'))
    const {script: gitBin, calls} = fakeGit(root)
    const pythonBin = path.join(root, 'fake-python.sh')
    fs.writeFileSync(pythonBin, `#!/bin/sh\nout=""\nwhile [ $# -gt 0 ]; do case "$1" in --out) shift; out="$1";; esac; shift; done\nprintf '{"source":{"commit":"${SOURCE.pin.commit}"},"services":[]}' > "$out"\n`)
    fs.chmodSync(pythonBin, 0o755)
    const checkoutRoot = path.join(root, 'checkout')
    const seen = []
    const result = extractSourceSkeleton({
        source: SOURCE,
        root: checkoutRoot,
        outFile: path.join(root, 'out', 'extracted-skeleton.json'),
        pythonBin,
        gitBin,
        token: 'tok',
        onCheckout: commit => seen.push(commit),
    })
    assert.deepEqual(seen, [SOURCE.pin.commit], 'the checked-out commit is reported before the extraction runs')
    assert.equal(result.commit, SOURCE.pin.commit)
    assert.deepEqual(result.skeleton, {source: {commit: SOURCE.pin.commit}, services: []})
    assert.equal(fs.existsSync(checkoutRoot), false, 'the checkout is removed on success')
    assert.ok(calls().includes(`fetch --quiet --depth 1 origin ${SOURCE.pin.commit}`))

    // A failing extraction still removes the checkout and surfaces the error.
    // The fake git only knows how to create the one layout directory, so the
    // second pass reuses the same checkout path (removed by the first pass).
    fs.writeFileSync(pythonBin, '#!/bin/sh\nexit 3\n')
    assert.throws(
        () => extractSourceSkeleton({source: SOURCE, root: checkoutRoot, outFile: path.join(root, 'out2', 's.json'), pythonBin, gitBin}),
        /CLOUD_SDK_UPSTREAM_EXTRACT_FAILED/,
    )
    assert.equal(fs.existsSync(checkoutRoot), false, 'the checkout is removed on failure')
})

test('verifySkeleton fails closed on a stale skeleton and writes evidence first', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-verify-'))
    const lockPath = path.join(root, 'cloud-sdk-upstream-lock.json')
    const skeletonPath = path.join(root, 'cloud-sdk-upstream-skeleton.json')
    fs.writeFileSync(lockPath, JSON.stringify({
        schemaVersion: '1.0',
        source: {...SOURCE, trackedRef: SOURCE.release.tag, lastVerifiedAt: '2026-12-16T00:00:00Z', provenance: {kind: 'release-tag'}},
    }))
    fs.writeFileSync(skeletonPath, JSON.stringify({source: {commit: SOURCE.pin.commit}, services: []}))
    const outDir = path.join(root, 'out')

    // Fake checkout: create the declared directory and a fake git that echoes HEAD.
    const {script: gitBin} = fakeGit(root)
    const checkoutRootFactory = () => path.join(root, 'checkout')
    const pythonBin = path.join(root, 'fake-python.sh')
    // Emit a skeleton that differs from the committed one (a new service).
    fs.writeFileSync(pythonBin, `#!/bin/sh\nout=""\nwhile [ $# -gt 0 ]; do case "$1" in --out) shift; out="$1";; esac; shift; done\nprintf '{"source":{"commit":"${SOURCE.pin.commit}"},"services":[{"mount":"new_client"}]}' > "$out"\n`)
    fs.chmodSync(pythonBin, 0o755)

    await assert.rejects(
        () => verifySkeleton({lockPath, outDir, pythonBin, gitBin, checkoutRootFactory}),
        /CLOUD_SDK_SKELETON_STALE/,
    )
    const fact = JSON.parse(fs.readFileSync(path.join(outDir, 'skeleton-verify.json'), 'utf8'))
    assert.equal(fact.status, 'stale')
    assert.equal(fact.pin.verified, true)
    assert.match(fact.difference, /services/)
    assert.match(fs.readFileSync(path.join(outDir, 'skeleton-verify.md'), 'utf8'), /STALE/)

    // A matching skeleton verifies.
    fs.writeFileSync(pythonBin, `#!/bin/sh\nout=""\nwhile [ $# -gt 0 ]; do case "$1" in --out) shift; out="$1";; esac; shift; done\ncp ${JSON.stringify(skeletonPath)} "$out"\n`)
    const verified = await verifySkeleton({lockPath, outDir: path.join(root, 'out2'), pythonBin, gitBin, checkoutRootFactory})
    assert.equal(verified.status, 'verified')
    assert.equal(verified.pin.verified, true)
    const written = JSON.parse(fs.readFileSync(path.join(root, 'out2', 'skeleton-verify.json'), 'utf8'))
    assert.equal(written.status, 'verified')
})

test('verifySkeleton rejects a moved tag (checked-out commit != pin)', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-verify-'))
    const lockPath = path.join(root, 'cloud-sdk-upstream-lock.json')
    fs.writeFileSync(lockPath, JSON.stringify({
        schemaVersion: '1.0',
        source: {...SOURCE, trackedRef: SOURCE.release.tag, lastVerifiedAt: '2026-12-16T00:00:00Z', provenance: {kind: 'release-tag'}},
    }))
    fs.writeFileSync(path.join(root, 'cloud-sdk-upstream-skeleton.json'), JSON.stringify({services: []}))
    const {script: gitBin} = fakeGit(root, {head: 'f'.repeat(40)})
    await assert.rejects(
        () => verifySkeleton({
            lockPath,
            outDir: path.join(root, 'out'),
            pythonBin: 'python3',
            gitBin,
            checkoutRootFactory: () => path.join(root, 'checkout'),
        }),
        /CLOUD_SDK_UPSTREAM_PIN_MISMATCH/,
    )
    // The artifact must say why: the failure writes its own evidence.
    const fact = JSON.parse(fs.readFileSync(path.join(root, 'out', 'skeleton-verify.json'), 'utf8'))
    assert.equal(fact.status, 'error')
    assert.equal(fact.pin.verified, false)
    assert.match(fact.error, /CLOUD_SDK_UPSTREAM_PIN_MISMATCH/)
    const markdown = fs.readFileSync(path.join(root, 'out', 'skeleton-verify.md'), 'utf8')
    assert.match(markdown, /ERROR/)
    assert.match(markdown, /MISMATCH/)
})

test('renderVerifyMarkdown states the pin equality and the stale reason', () => {
    const verified = renderVerifyMarkdown({
        generatedOn: '2026-12-16T00:00:00.000Z',
        source: {id: 'zilliz-sdk', repository: 'zilliztech/zilliz-cloud', path: 'vdc/zilliz-cloud-sdk'},
        release: {version: '0.1.2', tag: 'zilliz-sdk-v0.1.2'},
        pin: {commit: 'e'.repeat(40), checkedOut: 'e'.repeat(40), verified: true},
        status: 'verified',
    })
    assert.match(verified, /verified/)
    const stale = renderVerifyMarkdown({
        generatedOn: '2026-12-16T00:00:00.000Z',
        source: {id: 'zilliz-sdk', repository: 'zilliztech/zilliz-cloud', path: 'vdc/zilliz-cloud-sdk'},
        release: {version: '0.1.2', tag: 'zilliz-sdk-v0.1.2'},
        pin: {commit: 'e'.repeat(40), checkedOut: 'e'.repeat(40), verified: true},
        status: 'stale',
        difference: 'services[0].mount',
    })
    assert.match(stale, /STALE/)
    assert.match(stale, /services\[0\]\.mount/)
})

function writeSdkModule(root, relative, source) {
    const file = path.join(root, relative)
    fs.mkdirSync(path.dirname(file), {recursive: true})
    fs.writeFileSync(file, source)
    return file
}

function extractHttp(moduleFile, className) {
    const script = [
        'import importlib.util, json, sys',
        'from pathlib import Path',
        `spec = importlib.util.spec_from_file_location("extract_sdk_skeleton", ${JSON.stringify(EXTRACTOR)})`,
        'mod = importlib.util.module_from_spec(spec)',
        'spec.loader.exec_module(mod)',
        `endpoints = mod.http_endpoints_of(Path(${JSON.stringify(moduleFile)}), ${JSON.stringify(className)})`,
        'print(json.dumps(endpoints, sort_keys=True))',
    ].join('\n')
    return spawnSync('python3', ['-B', '-c', script], {encoding: 'utf8'})
}

test('the extractor resolves imported and local string constants in _call triples', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-extract-constants-'))
    try {
        writeSdkModule(root, 'zilliz_sdk/_core/studio.py', [
            'ACCESS_PATH = "/v2/projects/{projectId}/studio/access"',
            'REQUEST_PATH: str = "/v2/projects/{projectId}/studio/compute-access-requests"',
            '',
        ].join('\n'))
        const studio = writeSdkModule(root, 'zilliz_sdk/control/studio.py', [
            'from zilliz_sdk._core.studio import ACCESS_PATH, REQUEST_PATH as REQUEST',
            '',
            'class StudioClient:',
            '    def access(self):',
            '        return self._call("global", "GET", ACCESS_PATH)',
            '    def request_access(self):',
            '        return self._call("global", "POST", REQUEST)',
            '',
        ].join('\n'))
        const local = writeSdkModule(root, 'zilliz_sdk/control/local.py', [
            'PLANE = "region"',
            'PATH = "/v2/local"',
            '',
            'class LocalClient:',
            '    def ping(self):',
            '        return self._call(PLANE, "GET", PATH)',
            '    def raw(self):',
            '        return self._call_region_raw("GET", PATH)',
            '',
        ].join('\n'))
        const imported = extractHttp(studio, 'StudioClient')
        assert.equal(imported.status, 0, imported.stderr)
        assert.deepEqual(JSON.parse(imported.stdout), {
            access: {plane: 'global', method: 'GET', path: '/v2/projects/{projectId}/studio/access'},
            request_access: {plane: 'global', method: 'POST', path: '/v2/projects/{projectId}/studio/compute-access-requests'},
        })
        const locals = extractHttp(local, 'LocalClient')
        assert.equal(locals.status, 0, locals.stderr)
        assert.deepEqual(JSON.parse(locals.stdout), {
            ping: {plane: 'region', method: 'GET', path: '/v2/local'},
            raw: {plane: 'region', method: 'GET', path: '/v2/local'},
        })
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})

test('the extractor still fails closed on runtime or formatted _call arguments', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-extract-nonconst-'))
    try {
        const runtime = writeSdkModule(root, 'zilliz_sdk/control/runtime.py', [
            'class RuntimeClient:',
            '    def access(self, path):',
            '        return self._call("global", "GET", path)',
            '',
        ].join('\n'))
        const formatted = writeSdkModule(root, 'zilliz_sdk/control/formatted.py', [
            'PREFIX = "/v2"',
            'class FormattedClient:',
            '    def access(self):',
            '        return self._call("global", "GET", f"{PREFIX}/studio")',
            '',
        ].join('\n'))
        const runtimeResult = extractHttp(runtime, 'RuntimeClient')
        assert.notEqual(runtimeResult.status, 0)
        assert.match(runtimeResult.stderr, /RuntimeClient.access calls _call\(\.\.\.\) with non-constant/)
        const formattedResult = extractHttp(formatted, 'FormattedClient')
        assert.notEqual(formattedResult.status, 0)
        assert.match(formattedResult.stderr, /FormattedClient.access calls _call\(\.\.\.\) with non-constant/)
    } finally {
        fs.rmSync(root, {recursive: true, force: true})
    }
})
