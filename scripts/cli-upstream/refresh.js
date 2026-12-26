#!/usr/bin/env node
'use strict'

// CLI entrypoint for the upstream refresh lane (design/13 §6 P3).
//
//   # report whether a newer published release needs a pin bump (read-only)
//   node scripts/cli-upstream/refresh.js --out tmp/cli-upstream-refresh
//
//   # reconcile fragments and write inventory + skeleton, lock last (refresh PR)
//   node scripts/cli-upstream/refresh.js --apply --out tmp/cli-upstream-refresh
//
//   # pin an exact published release (e.g. replaying a dispatch input)
//   node scripts/cli-upstream/refresh.js --release 2.0.5 --apply
//
// Exit codes: 0 current or applied; 1 a refresh is available but was not
// applied; 2 resolution/extraction/contract failure.

const fs = require('node:fs')
const path = require('node:path')

const {
    renderRefreshReportMarkdown,
    runRefresh,
} = require('../../packages/docs-tooling/src/reference/cli/upstream/cliUpstreamRefresh')
const {extractUpstreamSkeleton} = require('../../packages/docs-tooling/src/reference/cli/upstream/cliUpstream')
const {createGatewayClient} = require('../../packages/docs-tooling/src/reference/common/upstream/gateway-client')

const DEFAULT_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cli')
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
        release: null,
        mode: null,
        apply: false,
        python: process.env.CLI_UPSTREAM_PYTHON || 'python3',
        git: 'git',
        tokenEnv: 'CLI_UPSTREAM_GITHUB_TOKEN',
        agentMode: null,
        agentMaxItems: null,
        agentDeadlineMs: null,
        agentDecisions: null,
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
            case '--skeleton': args.skeleton = next(); break
            case '--fragments': args.fragments = next(); break
            case '--ledger': args.ledger = next(); break
            case '--out': args.out = next(); break
            case '--release': args.release = next(); break
            case '--mode': args.mode = next(); break
            case '--python': args.python = next(); break
            case '--git': args.git = next(); break
            case '--token-env': args.tokenEnv = next(); break
            case '--agent-mode': args.agentMode = next(); break
            case '--agent-max-items': args.agentMaxItems = next(); break
            case '--agent-deadline-ms': args.agentDeadlineMs = next(); break
            case '--agent-decisions': args.agentDecisions = next(); break
            case '--apply': args.apply = true; break
            case '--help': args.help = true; break
            default: throw new Error(`unknown argument: ${arg}`)
        }
    }
    return args
}

function parsePositiveIntegerArg(value, flag) {
    if (value === null || value === undefined) return undefined
    if (!/^[0-9]+$/u.test(String(value))) {
        throw new Error(`CLI_UPSTREAM_AGENT_LIMITS_INVALID: ${flag} must be a positive integer; got ${JSON.stringify(String(value)).slice(0, 40)}`)
    }
    const parsed = Number(value)
    if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error(`CLI_UPSTREAM_AGENT_LIMITS_INVALID: ${flag} must be a positive integer; got ${JSON.stringify(String(value)).slice(0, 40)}`)
    }
    return parsed
}

async function main(argv) {
    const args = parseArgs(argv)
    if (args.help) {
        process.stdout.write('Usage: refresh.js [--release X.Y.Z] [--mode report|stage|apply|publish] [--apply] [--out DIR] [--lock PATH] [--skeleton PATH] [--fragments DIR] [--python BIN] [--git BIN] [--token-env NAME] [--agent-mode off|proposals|apply] [--agent-max-items N] [--agent-deadline-ms MS] [--agent-decisions PATH]\n')
        return 0
    }
    const privateToken = process.env[args.tokenEnv] || process.env.REST_UPSTREAM_GITHUB_TOKEN || process.env.PRODUCT_DOC_LINKS_GITHUB_TOKEN || null
    const ledger = fs.existsSync(args.ledger) ? JSON.parse(fs.readFileSync(args.ledger, 'utf8')) : null
    const mode = args.mode || (args.apply ? 'apply' : undefined)
    const maxItems = parsePositiveIntegerArg(args.agentMaxItems, '--agent-max-items')
    const deadlineMs = parsePositiveIntegerArg(args.agentDeadlineMs, '--agent-deadline-ms')
    const report = await runRefresh({
        lockPath: args.lock,
        skeletonPath: args.skeleton,
        fragmentsRoot: args.fragments,
        ledger,
        tokens: {private: privateToken, public: process.env.GITHUB_TOKEN || null},
        targetVersion: args.release,
        apply: args.apply,
        ...(mode ? {mode} : {}),
        translation: {
            env: process.env,
            createClient: wiring => createGatewayClient({...wiring, fetchImpl: globalThis.fetch}),
        },
        agent: {
            ...(args.agentMode ? {mode: args.agentMode} : {}),
            ...(maxItems !== undefined ? {limits: {maxItems}} : {}),
            ...(deadlineMs !== undefined ? {limits: {...(maxItems !== undefined ? {maxItems} : {}), deadlineMs}} : {}),
            ...(args.agentDecisions ? {replayDecisionsPath: args.agentDecisions} : {}),
            env: process.env,
            createClient: wiring => createGatewayClient({...wiring, fetchImpl: globalThis.fetch}),
        },
        extract: ({source}) => extractUpstreamSkeleton({source, pythonBin: args.python, gitBin: args.git, token: privateToken}),
        outDir: args.out,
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
            process.exitCode = 2
        })
}

module.exports = {main, parseArgs}