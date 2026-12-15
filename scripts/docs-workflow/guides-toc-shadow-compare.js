#!/usr/bin/env node
'use strict'

const path = require('node:path')
const { loadTypeScript } = require('../lib/load-typescript')

const SHADOW_COMPARE_MODULE_PATH = path.resolve(
  __dirname,
  '../../packages/docs-tooling/src/toc/commands/shadow-compare.ts',
)

let cachedCommandModule = null

function loadShadowCompareCommand() {
  if (!cachedCommandModule) {
    cachedCommandModule = loadTypeScript(SHADOW_COMPARE_MODULE_PATH)
  }
  return cachedCommandModule
}

async function runGuidesTocShadowCompare(
  argv = process.argv.slice(2),
  io = {
    write: text => process.stdout.write(text),
    writeError: text => process.stderr.write(text),
  },
) {
  const { parseTocShadowCompareArgs, runTocShadowCompare } = loadShadowCompareCommand()
  let options
  try {
    options = parseTocShadowCompareArgs(argv)
  } catch (error) {
    io.writeError(`${error instanceof Error ? error.message : String(error)}\n`)
    return 2
  }
  return runTocShadowCompare(options, io.write, io.writeError)
}

if (require.main === module) {
  runGuidesTocShadowCompare(process.argv.slice(2))
    .then(code => {
      process.exitCode = code
    })
    .catch(error => {
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
      process.exitCode = 1
    })
}

module.exports = {
  SHADOW_COMPARE_MODULE_PATH,
  loadShadowCompareCommand,
  runGuidesTocShadowCompare,
}
