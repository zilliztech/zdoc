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
//   # with the agent describe + triage stage (plan 2026-12-19; opt-in via
//   # CLOUD_SDK_UPSTREAM_AGENT_MODE or --agent-mode, same gateway chain as
//   # the REST refresh):
//   node scripts/cloud-sdk-upstream/refresh.js --apply --agent-mode proposals
//
//   # re-validate a recorded agent-decisions.jsonl at zero cost
//   node scripts/cloud-sdk-upstream/refresh.js --apply --agent-mode apply \
//     --agent-decisions tmp/cloud-sdk-upstream-refresh/agent-decisions.jsonl
//
// Exit codes: 0 current or applied; 1 a refresh is available but was not
// applied; 2 resolution/extraction/contract failure.

const fs = require('node:fs')
const path = require('node:path')

const DEFAULT_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk')
const DEFAULT_LOCK = path.join(DEFAULT_ROOT, 'meta', 'upstream', 'cloud-sdk-upstream-lock.json')

const {
    renderRefreshReportMarkdown,
    runRefresh,
} = require(path.join(DEFAULT_ROOT, 'upstream', 'cloudSdkUpstreamRefresh'))
const {createGatewayAgentClient, resolveAgentWiring} = require('./agent-gateway')

const AGENT_MODES = new Set(['off', 'proposals', 'apply'])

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
        'agent-mode': undefined,
        'agent-model': undefined,
        'agent-base-url': undefined,
        'api-key-env': 'AGENTIC_PROVIDER_API_KEY',
        'agent-decisions': undefined,
        'agent-max-items': undefined,
        'agent-timeout-ms': undefined,
        'agent-retries': undefined,
        'agent-deadline-ms': undefined,
        'agent-min-confidence': undefined,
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
            case '--agent-mode': args['agent-mode'] = next(); break
            case '--agent-model': args['agent-model'] = next(); break
            case '--agent-base-url': args['agent-base-url'] = next(); break
            case '--api-key-env': args['api-key-env'] = next(); break
            case '--agent-decisions': args['agent-decisions'] = next(); break
            case '--agent-max-items': args['agent-max-items'] = next(); break
            case '--agent-timeout-ms': args['agent-timeout-ms'] = next(); break
            case '--agent-retries': args['agent-retries'] = next(); break
            case '--agent-deadline-ms': args['agent-deadline-ms'] = next(); break
            case '--agent-min-confidence': args['agent-min-confidence'] = next(); break
            case '--help': args.help = true; break
            default: throw new Error(`unknown argument: ${arg}`)
        }
    }
    return args
}

function fail(code, message) {
    throw new Error(`${code}: ${message}`)
}

function resolveAgentMode(explicit) {
    // Flag wins, then the repo var the workflow resolves the mode into
    // (plan §7.2), then the rollout default `off`. Anything else is a wiring
    // error: an unknown mode must never silently disable or enable the stage.
    const mode = explicit ?? process.env.CLOUD_SDK_UPSTREAM_AGENT_MODE ?? 'off'
    if (!AGENT_MODES.has(mode)) {
        fail('CLOUD_SDK_AGENT_MODE_INVALID', `agent mode must be one of ${[...AGENT_MODES].join(', ')}; got ${JSON.stringify(mode).slice(0, 60)}`)
    }
    return mode
}

// The agent stage options for this run. A gateway that is not configured is a
// degrade, not an error (plan §5.3): the stage reports gateway-not-configured
// with zero calls and the deterministic seeders stay the floor. Everything
// else here is wiring and fails the run.
function resolveAgentStage(args, agentMode) {
    if (agentMode === 'off') return {agentClient: null, replayContent: null, limits: {}}
    if (!args.apply) fail('CLOUD_SDK_AGENT_WIRING', '--agent-mode needs --apply: the stage runs on the staged tree only')
    const replayPath = args['agent-decisions']
    if (replayPath) {
        let content
        try {
            content = fs.readFileSync(replayPath, 'utf8')
        } catch (error) {
            fail('CLOUD_SDK_AGENT_WIRING', `--agent-decisions ${replayPath} is not readable: ${error.message}`)
        }
        return {agentClient: null, replayContent: content, limits: agentLimitsFrom(args)}
    }
    const wiring = resolveAgentWiring({model: args['agent-model'], baseUrl: args['agent-base-url'], apiKeyEnv: args['api-key-env']})
    if (!wiring.configured) {
        process.stderr.write(`::warning::the agent describe + triage stage degrades to the seeder defaults: ${wiring.reason}\n`)
        return {agentClient: null, replayContent: null, limits: agentLimitsFrom(args)}
    }
    return {
        agentClient: createGatewayAgentClient({model: wiring.model, baseUrl: wiring.baseUrl, apiKey: wiring.apiKey}),
        replayContent: null,
        limits: agentLimitsFrom(args),
    }
}

function agentLimitsFrom(args) {
    const numeric = [['agent-max-items', 'maxItems'], ['agent-timeout-ms', 'timeoutMs'], ['agent-retries', 'attempts'], ['agent-deadline-ms', 'deadlineMs'], ['agent-min-confidence', 'minConfidence']]
    const limits = {}
    for (const [flag, key] of numeric) {
        if (args[flag] === undefined) continue
        const value = Number(args[flag])
        if (!Number.isFinite(value) || value < 0) {
            fail('CLOUD_SDK_AGENT_WIRING', `--${flag} must be a non-negative number; got ${JSON.stringify(args[flag]).slice(0, 40)}`)
        }
        limits[key] = value
    }
    return limits
}

async function main(argv) {
    const args = parseArgs(argv)
    if (args.help) {
        process.stdout.write('Usage: refresh.js [--release X.Y.Z] [--apply] [--out DIR] [--lock PATH] [--meta DIR] [--skeleton PATH] [--rest-meta DIR] [--python-bin BIN] [--git-bin BIN] [--token-env NAME] [--agent-mode off|proposals|apply] [--agent-model ID] [--agent-base-url URL] [--api-key-env NAME] [--agent-decisions PATH] [--agent-max-items N] [--agent-timeout-ms MS] [--agent-retries N] [--agent-deadline-ms MS] [--agent-min-confidence F]\n')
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
    const agentMode = resolveAgentMode(args['agent-mode'])
    const stage = resolveAgentStage(args, agentMode)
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
        agentMode,
        ...(stage.agentClient ? {agentClient: stage.agentClient} : {}),
        ...(Object.keys(stage.limits).length > 0 ? {agentLimits: stage.limits} : {}),
        ...(stage.replayContent ? {agentReplayContent: stage.replayContent} : {}),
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

module.exports = {DEFAULT_LOCK, DEFAULT_ROOT, main, parseArgs, resolveAgentMode, resolveAgentStage}
