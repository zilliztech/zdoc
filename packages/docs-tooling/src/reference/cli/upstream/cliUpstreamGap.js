#!/usr/bin/env node
'use strict'

// CLI entrypoint for the upstream gap list (design/13 §3.3 step 2).
//
//   # diff the committed skeleton (no Python, no network)
//   node .../cliUpstreamGap.js --out tmp/cli-upstream-gap
//
//   # re-extract the pinned commit first (needs python3 + upstream/python/requirements.txt)
//   node .../cliUpstreamGap.js --refresh-skeleton --out tmp/cli-upstream-gap
//
//   # write a new skeleton baseline after a reviewed pin bump
//   node .../cliUpstreamGap.js --refresh-skeleton --write-skeleton
//
// Exit codes: 0 report written; 1 --check found drift; 2 extraction/contract failure.

const fs = require('node:fs')
const path = require('node:path')

const {extractUpstreamSkeleton, loadCliUpstreamLock, readSkeletonFile, writeSkeletonFile} = require('./cliUpstream')
const {buildUpstreamGapReport, hasDrift, renderGapReportMarkdown} = require('./cliUpstreamDiff')

const DEFAULT_ROOT = path.join(__dirname, '..')
const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'meta', 'upstream', 'cli-upstream-lock.json')
const DEFAULT_SKELETON = path.join(DEFAULT_ROOT, 'meta', 'upstream', 'cli-upstream-skeleton.json')
const DEFAULT_FRAGMENTS = path.join(DEFAULT_ROOT, 'meta', 'commands')
const DEFAULT_LEDGER = path.join(DEFAULT_ROOT, 'meta', 'upstream', 'ledger.json')

function parseArgs(argv) {
    const args = {
        lock: DEFAULT_LOCK,
        skeleton: DEFAULT_SKELETON,
        fragments: DEFAULT_FRAGMENTS,
        ledger: DEFAULT_LEDGER,
        out: null,
        refreshSkeleton: false,
        writeSkeleton: false,
        check: false,
        python: process.env.CLI_UPSTREAM_PYTHON || 'python3',
        git: 'git',
        tokenEnv: 'CLI_UPSTREAM_GITHUB_TOKEN',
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
            case '--skeleton': args.skeleton = next(); break
            case '--fragments': args.fragments = next(); break
            case '--ledger': args.ledger = next(); break
            case '--out': args.out = next(); break
            case '--python': args.python = next(); break
            case '--git': args.git = next(); break
            case '--token-env': args.tokenEnv = next(); break
            case '--refresh-skeleton': args.refreshSkeleton = true; break
            case '--verify-skeleton': args.verifySkeleton = true; args.refreshSkeleton = true; break
            case '--write-skeleton': args.writeSkeleton = true; break
            case '--check': args.check = true; break
            case '--help': args.help = true; break
            default: throw new Error(`unknown argument: ${arg}`)
        }
    }
    return args
}

function loadFragments(root) {
    const {loadFragmentGroups} = require(path.join(DEFAULT_ROOT, 'cliFragments'))
    return loadFragmentGroups(root)
}

// The ledger is optional for ad-hoc runs (fixtures, a fragment checkout without
// meta/upstream); when it is present, rejected commands leave the backlog.
function loadLedger(filePath) {
    if (!filePath || !fs.existsSync(filePath)) return null
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function main(argv) {
    const args = parseArgs(argv)
    if (args.help) {
        process.stdout.write('Usage: cliUpstreamGap.js [--out DIR] [--ledger PATH] [--refresh-skeleton] [--verify-skeleton] [--write-skeleton] [--check]\n')
        return 0
    }
    if (args.verifySkeleton && args.writeSkeleton) {
        throw new Error('--verify-skeleton and --write-skeleton are mutually exclusive')
    }
    const {source} = loadCliUpstreamLock(args.lock)
    let skeleton
    if (args.refreshSkeleton) {
        const token = process.env[args.tokenEnv] || process.env.REST_UPSTREAM_GITHUB_TOKEN || process.env.PRODUCT_DOC_LINKS_GITHUB_TOKEN || null
        skeleton = extractUpstreamSkeleton({source, pythonBin: args.python, gitBin: args.git, token})
        if (args.writeSkeleton) writeSkeletonFile(skeleton, args.skeleton)
    } else {
        skeleton = readSkeletonFile(args.skeleton, {source})
    }

    if (args.verifySkeleton) {
        // Reproducibility gate: the committed skeleton must be exactly what the
        // pinned commit reflects to, otherwise the gap list (and any prose work
        // seeded from it) is derived from a stale or hand-edited baseline.
        const committed = readSkeletonFile(args.skeleton, {source})
        if (JSON.stringify(committed) !== JSON.stringify(skeleton)) {
            process.stderr.write(`CLI_UPSTREAM_SKELETON_DRIFT: ${args.skeleton} does not match a fresh extraction of ${source.pin.commit}\n`)
            return 1
        }
    }

    const report = buildUpstreamGapReport({skeleton, fragments: loadFragments(args.fragments), ledger: loadLedger(args.ledger)})
    const markdown = renderGapReportMarkdown(report)
    if (args.out) {
        fs.mkdirSync(args.out, {recursive: true})
        fs.writeFileSync(path.join(args.out, 'gap-report.json'), `${JSON.stringify(report, null, 2)}\n`)
        fs.writeFileSync(path.join(args.out, 'gap-report.md'), `${markdown}\n`)
    }
    process.stdout.write(`${markdown}\n`)
    if (args.check && hasDrift(report)) return 1
    return 0
}

if (require.main === module) {
    try {
        process.exitCode = main(process.argv.slice(2))
    } catch (error) {
        process.stderr.write(`${error.message}\n`)
        process.exitCode = 2
    }
}

module.exports = {main, parseArgs}