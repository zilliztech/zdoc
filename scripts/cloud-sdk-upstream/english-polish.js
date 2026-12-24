#!/usr/bin/env node
'use strict'

// Operator/CLI entry for the cloud-sdk English prose polish stage (plan PR-2).
// Default mode is `off` (resolved from lane.yaml, then
// CLOUD_SDK_ENGLISH_POLISH_MODE; an explicit --mode wins). The command always
// copies the committed meta tree into an isolated staging directory under
// `--out` and runs the stage there; it never writes the source meta tree.
// `proposals` mode writes only run artifacts + `english-curation.md`;
// `apply` mode writes the non-reviewed `meta/i18n/en.proposals.json` and the
// staged canonical `upstream/decisions.jsonl` inside the staged tree for the
// workflow to deliver as a Draft PR. `--promote` is the explicit human
// promotion step that moves reviewed proposals into `meta/i18n/en.json`; it is
// never called by the curation workflow.
//
// The gateway is optional: with no client/replay, missing gateway wiring
// degrades through the shared runtime (missing-provider-key pending); tests
// inject fake clients only and never touch the network.

const fs = require('node:fs')
const path = require('node:path')

const REPO_ROOT = path.resolve(__dirname, '..', '..')
const CLOUD_SDK_ROOT = path.join(REPO_ROOT, 'packages', 'docs-tooling', 'src', 'reference', 'cloud-sdk')
const DEFAULT_META = path.join(CLOUD_SDK_ROOT, 'meta')
const DEFAULT_OUT = 'tmp/cloud-sdk-english-curation'

const {
  normalizeEnglishPolishMode,
  renderEnglishPolishReportMarkdown,
  resolveEnglishPolishSettings,
  runEnglishPolishStage,
} = require(path.join(CLOUD_SDK_ROOT, 'upstream', 'cloudSdkEnglishPolishAgent'))
const {promoteEnglishProposals} = require(path.join(CLOUD_SDK_ROOT, 'upstream', 'cloudSdkEnglishProposals'))
const {createGatewayAgentClient, resolveAgentWiring} = require('./agent-gateway')

function usage() {
  return 'Usage: node scripts/cloud-sdk-upstream/english-polish.js [--mode off|proposals|apply] [--candidate-set new-or-changed|backfill] [--paths slug,mount,...] [--max-items N] [--agent-decisions PATH] [--agent-model ID] [--agent-base-url URL] [--api-key-env NAME] [--meta DIR] [--out DIR] | --promote [--meta DIR]'
}

function parseArgs(argv) {
  const args = {
    meta: DEFAULT_META,
    out: DEFAULT_OUT,
    mode: undefined,
    'candidate-set': undefined,
    paths: undefined,
    'max-items': undefined,
    'agent-decisions': undefined,
    'agent-model': undefined,
    'agent-base-url': undefined,
    'api-key-env': 'AGENTIC_PROVIDER_API_KEY',
    promote: false,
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
      case '--meta': args.meta = next(); break
      case '--out': args.out = next(); break
      case '--mode': args.mode = next(); break
      case '--candidate-set': args['candidate-set'] = next(); break
      case '--paths': args.paths = next(); break
      case '--max-items': args['max-items'] = next(); break
      case '--agent-decisions': args['agent-decisions'] = next(); break
      case '--agent-model': args['agent-model'] = next(); break
      case '--agent-base-url': args['agent-base-url'] = next(); break
      case '--api-key-env': args['api-key-env'] = next(); break
      case '--promote': args.promote = true; break
      case '--help': args.help = true; break
      default: throw new Error(`unknown argument: ${arg}`)
    }
  }
  return args
}

function limitsFromArgs(args) {
  const raw = args['max-items']
  if (raw === undefined || raw === null || raw === '') return {}
  const value = String(raw)
  if (!/^[0-9]+$/u.test(value) || Number(value) <= 0) {
    throw new Error(`CLOUD_SDK_ENGLISH_POLISH_WIRING: --max-items must be a positive integer; got ${JSON.stringify(value).slice(0, 40)}`)
  }
  // Byte limits can split even small batches. Allow at most one batch per
  // requested item without relaxing the deadline, budget or item cap.
  return {maxItems: Number(value), maxBatches: Number(value)}
}

/** Resolve the stage settings + client/replay wiring for one CLI invocation.
 * Returns `{settings, client, replayContent, replayPath, limits}`; off makes no
 * client and writes nothing. */
function resolveEnglishPolishRun({args, env = process.env, laneConfig = null, explicitClient = undefined} = {}) {
  const settings = resolveEnglishPolishSettings({
    laneConfig,
    env,
    explicitMode: args.mode ?? null,
    explicitLimits: limitsFromArgs(args),
    candidateSet: args['candidate-set'] ?? null,
    paths: args.paths ?? null,
  })
  if (settings.mode === 'off') {
    return {settings, client: null, replayContent: null, replayPath: null, limits: {}}
  }
  if (args['agent-decisions']) {
    const replayPath = path.resolve(args['agent-decisions'])
    let replayContent
    try {
      replayContent = fs.readFileSync(replayPath, 'utf8')
    } catch (error) {
      throw new Error(`CLOUD_SDK_ENGLISH_POLISH_WIRING: --agent-decisions ${replayPath} is not readable: ${error.message}`)
    }
    return {settings, client: null, replayContent, replayPath, limits: limitsFromArgs(args)}
  }
  if (explicitClient !== undefined && explicitClient !== null) {
    return {settings, client: explicitClient, replayContent: null, replayPath: null, limits: limitsFromArgs(args)}
  }
  const wiring = resolveAgentWiring({
    model: args['agent-model'],
    baseUrl: args['agent-base-url'],
    apiKeyEnv: args['api-key-env'],
    env,
  })
  if (!wiring.configured) {
    return {settings, client: null, replayContent: null, replayPath: null, limits: limitsFromArgs(args), wiring}
  }
  return {
    settings,
    client: createGatewayAgentClient({model: wiring.model, baseUrl: wiring.baseUrl, apiKey: wiring.apiKey}),
    replayContent: null,
    replayPath: null,
    limits: limitsFromArgs(args),
    wiring,
  }
}

async function runEnglishPolishCli({
  argv = process.argv.slice(2),
  env = process.env,
  laneConfig = null,
  client = undefined,
  generatedAt = null,
} = {}) {
  const args = parseArgs(argv)
  if (args.help) return {code: 0, help: usage()}
  if (args.promote) {
    const metaDir = path.resolve(args.meta)
    const promotion = promoteEnglishProposals({metaDir})
    return {code: 0, promotion, metaDir}
  }
  const run = resolveEnglishPolishRun({args, env, laneConfig, explicitClient: client})
  if (run.settings.mode === 'off') {
    return {
      code: 0,
      mode: 'off',
      notice: 'cloud-sdk English polish stage is off; no model calls and no writes',
      settings: run.settings,
    }
  }
  const metaDir = path.resolve(args.meta)
  const outDir = path.resolve(args.out ?? DEFAULT_OUT)
  const stagedMeta = path.join(outDir, 'stage', 'meta')
  fs.rmSync(path.join(outDir, 'stage'), {recursive: true, force: true})
  fs.mkdirSync(outDir, {recursive: true})
  fs.cpSync(metaDir, stagedMeta, {recursive: true})
  const result = await runEnglishPolishStage({
    stagedMeta,
    committedMeta: metaDir,
    laneConfig,
    env,
    mode: run.settings.mode,
    limits: run.limits,
    missingKey: run.settings.missingKey,
    candidateSet: args['candidate-set'] ?? run.settings.candidateSet,
    paths: args.paths ?? run.settings.paths,
    client: run.client,
    replayContent: run.replayContent,
    replayDecisionsPath: run.replayPath,
    artifactDir: outDir,
    generatedAt,
  })
  const markdown = renderEnglishPolishReportMarkdown({
    report: result.report,
    decisionStore: result.decisionStore,
    proposalOverlayPath: result.proposalOverlayPath,
    generatedAt,
  })
  fs.writeFileSync(path.join(outDir, 'english-curation.md'), markdown)
  const deliveryFiles = result.proposalOverlayPath
    ? [
        path.join(stagedMeta, 'i18n', 'en.proposals.json'),
        path.join(stagedMeta, 'upstream', 'decisions.jsonl'),
      ].filter(file => fs.existsSync(file))
    : []
  return {
    code: 0,
    mode: result.mode,
    settings: result.settings,
    metaDir,
    outDir,
    stagedMeta,
    result,
    markdown,
    proposalOverlayPath: result.proposalOverlayPath,
    deliveryFiles,
  }
}

async function main(argv = process.argv.slice(2)) {
  try {
    const outcome = await runEnglishPolishCli({argv})
    if (outcome.help) {
      process.stdout.write(`${outcome.help}\n`)
      return 0
    }
    if (outcome.promotion) {
      process.stdout.write(`promoted ${outcome.promotion.promoted.length} proposal(s); ${outcome.promotion.remaining} remaining in the proposal channel\n`)
      return 0
    }
    if (outcome.mode === 'off') {
      process.stdout.write(`::notice::${outcome.notice}\n`)
      return 0
    }
    const {report, decisionStore} = outcome.result
    const counts = report?.counts ?? {}
    process.stdout.write(
      `english polish: ${outcome.mode} · status ${report?.status ?? 'unknown'} · calls ${counts.calls ?? 0} · accepted ${counts.accepted ?? 0} · applied ${counts.applied ?? 0} · proposals ${counts.proposals ?? 0} · rejected ${counts.rejected ?? 0} · pending ${counts.pending ?? 0}`
        + `${outcome.proposalOverlayPath ? ` · staged proposal overlay meta/${outcome.proposalOverlayPath}` : ''}`
        + `${decisionStore ? ` · decisions appended ${decisionStore.appended ?? 0}` : ''}`
        + ` -> ${outcome.outDir}\n`,
    )
    return 0
  } catch (error) {
    process.stderr.write(`${error.message}\n`)
    return 2
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).then(code => {
    process.exitCode = code
  })
}

module.exports = {
  DEFAULT_META,
  DEFAULT_OUT,
  limitsFromArgs,
  main,
  parseArgs,
  resolveEnglishPolishRun,
  runEnglishPolishCli,
  usage,
}
