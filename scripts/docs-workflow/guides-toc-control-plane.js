#!/usr/bin/env node
'use strict'

const path = require('node:path')
const { loadTypeScript } = require('../lib/load-typescript')

const controlPlane = loadTypeScript(
  path.resolve(__dirname, '../../packages/docs-tooling/src/toc/adapters/control-plane.ts'),
)

const ALLOWED_FLAGS = new Set([
  'operation',
  'site',
  'workspace',
  'baseline',
  'dev-root',
  'staged-root',
  'master-sha',
  'dev-baseline-sha',
  'toc-root',
  'source-dir',
  'snapshot',
  'plan',
  'shared-preparation',
  'root-token',
])

function parseArgs(argv) {
  const args = {}
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index]
    const value = argv[index + 1]
    if (!flag || !flag.startsWith('--') || value === undefined || value.startsWith('--')) {
      throw new Error(`Invalid argument near "${flag || ''}"`)
    }
    const key = flag.slice(2)
    if (!ALLOWED_FLAGS.has(key)) {
      throw new Error(`Unknown CLI argument: ${flag}`)
    }
    if (Object.hasOwn(args, key)) {
      throw new Error(`Duplicate CLI argument: ${flag}`)
    }
    args[key] = value
  }
  return args
}

function requireSite(value) {
  if (value !== 'en' && value !== 'zh-CN') {
    throw new Error(`--site must be "en" or "zh-CN"; received "${String(value || '')}"`)
  }
  return value
}

async function main(argv = process.argv.slice(2), env = process.env) {
  const args = parseArgs(argv)
  const operation = args.operation
  if (operation === 'resolve-source') {
    const source = controlPlane.resolveGuidesTocSource(env)
    process.stdout.write(`${source}\n`)
    return { source }
  }

  const site = requireSite(args.site)
  const workspace = path.resolve(args.workspace || process.cwd())

  if (operation === 'write-sidebars') {
    const result = await controlPlane.writeStagedSidebars({
      site,
      workspace,
      ...(args['toc-root'] ? { tocRoot: path.resolve(args['toc-root']) } : {}),
      ...(args['dev-root'] ? { devRoot: path.resolve(args['dev-root']) } : {}),
      ...(args['staged-root'] ? { stagedRoot: path.resolve(args['staged-root']) } : {}),
      ...(args.baseline ? { baselineRoot: path.resolve(args.baseline) } : {}),
    })
    const summary = {
      site: result.site,
      outputs: result.outputs,
      tocTreeSha256: result.tocTreeSha256,
      nextRoutes: result.expectedChannelRoutes.nextRoutes.length,
      retiredRoutes: result.expectedChannelRoutes.retiredRoutes.length,
    }
    process.stdout.write(`${JSON.stringify(summary)}\n`)
    return result
  }

  if (operation === 'synthesize-fetch') {
    if (!args.baseline) throw new Error('--baseline is required for --operation synthesize-fetch')
    if (!args['master-sha']) throw new Error('--master-sha is required for --operation synthesize-fetch')
    if (!args['dev-baseline-sha']) throw new Error('--dev-baseline-sha is required for --operation synthesize-fetch')
    const sharedPrep = args['shared-preparation'] !== undefined
      ? args['shared-preparation']
      : (site === 'en' ? (env.DOCS_TOOLING_SHARED_PREPARATION || null) : null)
    const result = await controlPlane.synthesizeFetchInputs({
      site,
      workspace,
      baselineRoot: path.resolve(args.baseline),
      masterSha: args['master-sha'],
      devBaselineSha: args['dev-baseline-sha'],
      ...(args['toc-root'] ? { tocRoot: path.resolve(args['toc-root']) } : {}),
      ...(args['source-dir'] ? { sourceDir: args['source-dir'] } : {}),
      ...(args.snapshot ? { snapshotCandidatePath: args.snapshot } : {}),
      ...(args.plan ? { incrementalPlanPath: args.plan } : {}),
      sharedPreparationPath: sharedPrep,
      ...(args['root-token'] ? { rootToken: args['root-token'] } : {}),
    })
    const summary = {
      site: result.site,
      controlPlaneSource: result.controlPlaneSource,
      tocTreeSha256: result.tocTreeSha256,
      recordCount: result.recordCount,
      sharedPageCount: result.sharedPageCount,
      cloudPageCount: result.cloudPageCount,
      localizedPageCount: result.localizedPageCount,
      sharedPreparationWritten: Boolean(result.sharedPreparationPath),
    }
    process.stdout.write(`${JSON.stringify(summary)}\n`)
    return result
  }

  throw new Error(
    `Unknown --operation "${String(operation || '')}"; expected "synthesize-fetch", "write-sidebars", or "resolve-source"`,
  )
}

if (require.main === module) {
  main().catch(error => {
    console.error(error?.stack || error?.message || String(error))
    process.exitCode = 1
  })
}

module.exports = {
  main,
  parseArgs,
  resolveGuidesTocSource: controlPlane.resolveGuidesTocSource,
  resolveGuidesControlPlaneSource: controlPlane.resolveGuidesControlPlaneSource,
  tocRecordId: controlPlane.tocRecordId,
  tocTableId: controlPlane.tocTableId,
  tocBaseAppToken: controlPlane.tocBaseAppToken,
  tocRootToken: controlPlane.tocRootToken,
  loadTocGuidesControlPlane: controlPlane.loadTocGuidesControlPlane,
  loadTocGuidesControlPlaneFromGit: controlPlane.loadTocGuidesControlPlaneFromGit,
  assertZeroUnmigratedPages: controlPlane.assertZeroUnmigratedPages,
  writeStagedSidebars: controlPlane.writeStagedSidebars,
  synthesizeFetchInputs: controlPlane.synthesizeFetchInputs,
}
