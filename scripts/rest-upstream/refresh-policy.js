#!/usr/bin/env node
'use strict'

// Resolve the REST refresh mode/kill-switch/source policy for workflow steps.
// Writes key=value lines to GITHUB_OUTPUT when set (and JSON to --out when
// requested). Fails closed on an unknown mode/source.

const fs = require('node:fs')
const path = require('node:path')

const TOOLING_ROOT = path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'rest')
const {parseArgs} = require('./decide-batches')
const {resolveRefreshPolicy} = require(path.join(TOOLING_ROOT, 'upstreamDiff', 'refreshPolicy'))

function fail(message) {
  throw new Error(message)
}

function usage() {
  return 'Usage: node scripts/rest-upstream/refresh-policy.js --mode <report|stage|apply> --source <id> [--kill-switch <value>] [--out <file>] [--github-output]'
}

function policyToOutputs(policy) {
  const lines = [
    `mode=${policy.mode}`,
    `deliver=${policy.deliver ? 'true' : 'false'}`,
    `reason=${policy.reason}`,
    `kill_switch_blocked=${policy.killSwitchBlocked ? 'true' : 'false'}`,
    `control_plane=${policy.controlPlane ? 'true' : 'false'}`,
    `data_plane=${policy.dataPlane ? 'true' : 'false'}`,
    `api_surface=${policy.source.apiSurface ?? ''}`,
    `agents=${policy.source.agents.join(',')}`,
  ]
  for (const [stageId, enabled] of Object.entries(policy.stages)) {
    lines.push(`${stageId.replace(/-/g, '_')}=${enabled ? 'true' : 'false'}`)
  }
  return `${lines.join('\n')}\n`
}

function main(argv = process.argv.slice(2), {env = process.env} = {}) {
  const args = parseArgs(argv)
  const mode = args.get('mode') ?? 'apply'
  const source = args.get('source')
  if (!source) fail(usage())
  const killSwitch = args.has('kill-switch')
    ? args.get('kill-switch')
    : (env.REST_UPSTREAM_AUTO_REFRESH_DISABLED ?? '')
  const policy = resolveRefreshPolicy({mode, killSwitch, source})
  if (policy.reason === 'kill-switch') {
    console.log('::notice::REST_UPSTREAM_AUTO_REFRESH_DISABLED is set; delivery is blocked (evidence only, no branch or PR push).')
  } else if (policy.reason === 'report-mode') {
    console.log('::notice::mode=report; the run is read-only and no branch or PR will be delivered.')
  } else if (policy.reason === 'stage-mode') {
    console.log('::notice::mode=stage; work stays in the isolated staging tree and no branch or PR will be delivered.')
  }
  if (args.get('out')) {
    fs.mkdirSync(path.dirname(path.resolve(args.get('out'))), {recursive: true})
    fs.writeFileSync(args.get('out'), `${JSON.stringify(policy, null, 2)}\n`)
  }
  if (args.has('github-output') || env.GITHUB_OUTPUT) {
    const target = args.get('github-output') && args.get('github-output') !== 'true'
      ? args.get('github-output')
      : env.GITHUB_OUTPUT
    if (target) fs.appendFileSync(target, policyToOutputs(policy))
  }
  process.stdout.write(`${JSON.stringify(policy, null, 2)}\n`)
  return policy
}

if (require.main === module) {
  try {
    main()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}

module.exports = {main, policyToOutputs, usage}
