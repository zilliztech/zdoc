'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {DEFAULT_LOCK, main, parseArgs} = require('./refresh')

test('the committed lock is the default target and the defaults match the lane toolchain', () => {
    assert.equal(fs.existsSync(DEFAULT_LOCK), true)
    assert.equal(DEFAULT_LOCK, path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk', 'meta', 'upstream', 'cloud-sdk-upstream-lock.json'))
    const args = parseArgs([])
    assert.deepEqual(args, {
        lock: DEFAULT_LOCK,
        meta: undefined,
        skeleton: undefined,
        'rest-meta': undefined,
        out: null,
        release: null,
        'python-bin': 'python3',
        'git-bin': 'git',
        'token-env': 'CLOUD_SDK_UPSTREAM_GITHUB_TOKEN',
        apply: false,
        help: false,
    })
    assert.equal(parseArgs(['--apply']).apply, true, 'the lane is read-only unless --apply is passed')
    assert.throws(() => parseArgs(['--release']), /missing value for --release/)
    assert.throws(() => parseArgs(['--force']), /unknown argument: --force/)
})

test('parseArgs accepts the refresh workflow invocation', () => {
    const args = parseArgs(['--apply', '--out', 'tmp/cloud-sdk-upstream-refresh', '--release', '0.1.3'])
    assert.equal(args.apply, true)
    assert.equal(args.out, 'tmp/cloud-sdk-upstream-refresh')
    assert.equal(args.release, '0.1.3')
})

test('--help prints the usage and exits 0', async () => {
    const original = process.stdout.write.bind(process.stdout)
    let printed = ''
    process.stdout.write = chunk => {
        printed += chunk
        return true
    }
    try {
        assert.equal(await main(['--help']), 0)
    } finally {
        process.stdout.write = original
    }
    assert.match(printed, /^Usage: refresh\.js \[--release X\.Y\.Z\] \[--apply\]/)
})

test('a lock that cannot be read is a resolution failure, not a refresh', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sdk-refresh-cli-'))
    try {
        await assert.rejects(
            () => main(['--lock', path.join(dir, 'missing-lock.json'), '--out', path.join(dir, 'out')]),
            /CLOUD_SDK_UPSTREAM_LOCK_INVALID/,
        )
        assert.equal(fs.existsSync(path.join(dir, 'out')), false, 'no plan is written for a lock that never loaded')
    } finally {
        fs.rmSync(dir, {recursive: true, force: true})
    }
})
