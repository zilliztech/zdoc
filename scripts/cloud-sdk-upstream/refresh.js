#!/usr/bin/env node
'use strict'

// CLI entrypoint for the cloud-sdk upstream refresh lane (design/15 §6 P2).
//
//   # report whether a newer stable release needs a pin bump (read-only)
//   node scripts/cloud-sdk-upstream/refresh.js --out tmp/cloud-sdk-upstream-refresh
//
//   # move the lock, skeleton and fragments to the newest stable release
//   node scripts/cloud-sdk-upstream/refresh.js --apply --out tmp/cloud-sdk-upstream-refresh
//
//   # pin an exact stable release (e.g. replaying a dispatch input)
//   node scripts/cloud-sdk-upstream/refresh.js --release 0.1.3 --apply
//
// Exit codes: 0 current or applied; 1 a refresh is available but was not
// applied; 2 resolution/extraction/contract failure.

const path = require('node:path')

const DEFAULT_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk')
const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'meta', 'upstream', 'cloud-sdk-upstream-lock.json')

const {
    renderRefreshReportMarkdown,
    runRefresh,
} = require(path.join(DEFAULT_ROOT, 'upstream', 'cloudSdkUpstreamRefresh'))

function parseArgs(argv) {
    const args = {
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
    }
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index]
        const next = () => {
            index += 1
            if (index >= argv.length) throw new Error(`missing value for ${arg}`)
            return argv[index]
        }
        switch (arg) {
            case '--lock': args.lock = next(); break
            case '--meta': args.meta = next(); break
            case '--skeleton': args.skeleton = next(); break
            case '--rest-meta': args['rest-meta'] = next(); break
            case '--out': args.out = next(); break
            case '--release': args.release = next(); break
            case '--python-bin': args['python-bin'] = next(); break
            case '--git-bin': args['git-bin'] = next(); break
            case '--token-env': args['token-env'] = next(); break
            case '--apply': args.apply = true; break
            case '--help': args.help = true; break
            default: throw new Error(`unknown argument: ${arg}`)
        }
    }
    return args
}

async function main(argv) {
    const args = parseArgs(argv)
    if (args.help) {
        process.stdout.write('Usage: refresh.js [--release X.Y.Z] [--apply] [--out DIR] [--lock PATH] [--meta DIR] [--skeleton PATH] [--rest-meta DIR] [--python-bin BIN] [--git-bin BIN] [--token-env NAME]\n')
        return 0
    }
    // The private-repo fallback chain (design/14 §3.5, the CLI lane reuse):
    // the dedicated var wins, then the REST/PRODUCT_DOC_LINKS contents:read
    // tokens. The same token rides the tag listing and the sparse checkout.
    const token = process.env[args['token-env']]
        || process.env.CLOUD_SDK_UPSTREAM_GITHUB_TOKEN
        || process.env.REST_UPSTREAM_GITHUB_TOKEN
        || process.env.PRODUCT_DOC_LINKS_GITHUB_TOKEN
        || process.env.GITHUB_TOKEN
        || null
    const report = await runRefresh({
        lockPath: args.lock,
        ...(args.meta ? {metaDir: args.meta} : {}),
        ...(args.skeleton ? {skeletonPath: args.skeleton} : {}),
        ...(args['rest-meta'] ? {restMetaDir: args['rest-meta']} : {}),
        targetVersion: args.release,
        apply: args.apply,
        outDir: args.out,
        pythonBin: args['python-bin'],
        gitBin: args['git-bin'],
        token,
    })
    process.stdout.write(`${renderRefreshReportMarkdown(report)}\n`)
    if (report.status === 'refresh-available') return 1
    return 0
}

if (require.main === module) {
    main(process.argv.slice(2))
        .then(code => {
            process.exitCode = code
        })
        .catch(error => {
            process.stderr.write(`${error.message}\n`)
            if (error?.stderr) process.stderr.write(`${String(error.stderr).trimEnd()}\n`)
            process.exitCode = 2
        })
}

module.exports = {DEFAULT_LOCK, DEFAULT_ROOT, main, parseArgs}
