#!/usr/bin/env node
'use strict'

// Zero-write operator rehearsal for the cloud-sdk agent describe + triage
// stage (plan 2026-12-19 §9). It treats the COMMITTED tree as "new" — every
// hub and method becomes a candidate — and runs the stage in proposals mode
// against the committed meta directory, which the stage never writes to in
// proposals mode. Only the evidence files under --out are produced:
// candidates, the (optional, paid) decisions recording, and the report.
//
//   node scripts/cloud-sdk-upstream/describe-triage.js --rehearse \
//     --out tmp/cloud-sdk-agent-rehearsal [--max-items 60] [--model ID]
//
// This is a PAID action when the gateway is configured (plan §9: report the
// missing evidence and its impact first, start on an explicit go-ahead).
// Without the gateway wiring it degrades after building the candidate table,
// which is the free, still-useful half of the rehearsal.

const fs = require('node:fs')
const path = require('node:path')

const DEFAULT_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk')
const REPO_ROOT = path.resolve(DEFAULT_ROOT, '..', '..', '..', '..', '..')

const {assertCandidateIsolation, buildAgentCandidates, runAgentStage} = require(path.join(DEFAULT_ROOT, 'upstream', 'cloudSdkNarrativeAgent'))
const {createAgentProposalsArtifact} = require(path.join(DEFAULT_ROOT, '..', 'common', 'upstream', 'production-schemas'))
const {createGatewayAgentClient, resolveAgentWiring} = require('./agent-gateway')

function usage() {
    return 'Usage: node scripts/cloud-sdk-upstream/describe-triage.js --rehearse --out DIR [--max-items N] [--model ID] [--base-url URL] [--api-key-env NAME] [--timeout-ms MS] [--rest-meta DIR]'
}

function parseArgs(argv) {
    const args = {rehearse: false, out: null, 'max-items': 60, model: undefined, 'base-url': undefined, 'api-key-env': 'AGENTIC_PROVIDER_API_KEY', 'timeout-ms': undefined, 'rest-meta': undefined, help: false}
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index]
        const next = () => {
            index += 1
            if (index >= argv.length) throw new Error(`missing value for ${arg}`)
            return argv[index]
        }
        switch (arg) {
            case '--rehearse': args.rehearse = true; break
            case '--out': args.out = next(); break
            case '--max-items': args['max-items'] = next(); break
            case '--model': args.model = next(); break
            case '--base-url': args['base-url'] = next(); break
            case '--api-key-env': args['api-key-env'] = next(); break
            case '--timeout-ms': args['timeout-ms'] = next(); break
            case '--rest-meta': args['rest-meta'] = next(); break
            case '--help': args.help = true; break
            default: throw new Error(`unknown argument: ${arg}`)
        }
    }
    return args
}

async function main(argv) {
    const args = parseArgs(argv)
    if (args.help || !args.rehearse || !args.out) {
        process.stderr.write(`${usage()}\n`)
        return args.help ? 0 : 2
    }
    const metaDir = DEFAULT_ROOT_META()
    const restMetaDir = args['rest-meta'] ?? path.join(REPO_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'rest', 'meta', 'openapi')
    const skeleton = JSON.parse(fs.readFileSync(path.join(metaDir, 'upstream', 'cloud-sdk-upstream-skeleton.json'), 'utf8'))
    // The committed tree plays both sides: there is no previous→next pair in
    // history yet (the lane landed with a single pin), so the rehearsal's
    // candidate table treats every hub and method as seeded this run and
    // every committed summary as preserved-over-a-rewording.
    const narrative = {
        seededPages: skeleton.services.map(service => service.mount),
        seededMethods: skeleton.services.flatMap(service => service.methods.map(method => `${service.mount}#${method.name}`)),
        preservedDocstringChanged: {pages: [], methods: []},
    }
    const candidates = buildAgentCandidates({
        previous: skeleton,
        next: skeleton,
        narrative,
        stagedMeta: metaDir,
        committedMeta: metaDir,
        restMetaDir,
        repositoryRoot: REPO_ROOT,
        limits: {maxItems: Number(args['max-items'])},
    })
    assertCandidateIsolation(candidates.records, REPO_ROOT)
    fs.mkdirSync(args.out, {recursive: true})
    fs.writeFileSync(path.join(args.out, 'agent-candidates.json'), `${JSON.stringify(candidates.records, null, 2)}\n`)

    const wiring = resolveAgentWiring({model: args.model, baseUrl: args['base-url'], apiKeyEnv: args['api-key-env']})
    const client = wiring.configured ? createGatewayAgentClient({model: wiring.model, baseUrl: wiring.baseUrl, apiKey: wiring.apiKey, ...(args['timeout-ms'] ? {timeoutMs: Number(args['timeout-ms'])} : {})}) : null
    if (!wiring.configured) process.stderr.write(`::warning::no gateway wiring (${wiring.reason}); the rehearsal records the candidate table only\n`)
    const report = await runAgentStage({
        candidates,
        // Proposals mode against the committed tree: the stage cannot write
        // here even if its degrade semantics regressed, and proposals mode
        // writes nothing by contract anyway.
        stagedMeta: metaDir,
        client,
        mode: 'proposals',
        limits: {maxItems: Number(args['max-items'])},
    })
    fs.writeFileSync(path.join(args.out, 'agent-report.json'), `${JSON.stringify(report, null, 2)}\n`)
    fs.writeFileSync(
        path.join(args.out, 'describe-triage.proposals.json'),
        `${JSON.stringify(createAgentProposalsArtifact({lane: 'cloud-sdk', stage: 'describe-triage', proposals: report.proposals ?? []}), null, 2)}\n`,
    )
    const recorded = (report.transcript ?? []).map(entry => entry.content).join('\n')
    if (recorded) fs.writeFileSync(path.join(args.out, 'agent-decisions.jsonl'), recorded.endsWith('\n') ? recorded : `${recorded}\n`)
    process.stdout.write(`rehearsal: ${report.status} · ${candidates.records.length} candidate(s) · calls ${report.calls ?? 0} · adopted ${report.adopted?.length ?? 0} (never applied) · needs human ${report.needsHuman?.length ?? 0} · degraded ${report.degraded?.length ?? 0} -> ${args.out}\n`)
    return 0
}

function DEFAULT_ROOT_META() {
    const meta = path.join(DEFAULT_ROOT, 'meta')
    if (!fs.existsSync(path.join(meta, 'upstream', 'cloud-sdk-upstream-skeleton.json'))) {
        throw new Error(`CLOUD_SDK_AGENT_REHEARSAL_NO_META: ${meta} carries no committed skeleton`)
    }
    return meta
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

module.exports = {main, parseArgs, usage}
