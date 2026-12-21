'use strict'

// Runs before dependency installation in toc-validate.yml so the workflow can
// remain a stable required status check on master without hanging unrelated
// pull requests on top-level path filters.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const TOC_WATCHED_PATHS = [
  'toc/',
  'releases/features/',
  'packages/docs-tooling/src/features/',
  // Page targets and inherited paths affect navigation without editing toc/.
  ':(glob)localized-docs/zh-CN/guides/pages/*/page.yaml',
  ':(glob)shared-docs/guides/pages/*/page.yaml',
  ':(glob)cloud-docs/guides/pages/*/page.yaml',
  'packages/docs-tooling/src/localized-docs/core/config.ts',
  'packages/docs-tooling/src/localized-docs/core/legacy-publish.ts',
  'packages/docs-tooling/src/localized-docs/core/publish.ts',
  'packages/docs-tooling/src/toc/',
  'config/translation/ja-JP-sidebar-labels.json',
]

function detectTocChanges(env = process.env, cwd = process.cwd()) {
  const { SOURCE_SHA, BASE_SHA, RUNNER_TEMP, GITHUB_OUTPUT } = env
  if (![SOURCE_SHA, BASE_SHA].every(value => /^[0-9a-f]{40}$/.test(value || ''))) {
    throw new Error('Source and base identities must be complete lowercase SHA-1 values')
  }
  const git = (args, ignoreError = false) => {
    try {
      return execFileSync('git', args, {
        cwd,
        stdio: ['ignore', 'pipe', ignoreError ? 'ignore' : 'inherit'],
        maxBuffer: 64 * 1024 * 1024,
      })
    } catch (error) {
      if (ignoreError) return null
      throw error
    }
  }

  if (git(['rev-parse', 'HEAD']).toString('utf8').trim() !== SOURCE_SHA) {
    throw new Error('Checked-out HEAD must equal the immutable source SHA')
  }

  if (!git(['cat-file', '-e', `${BASE_SHA}^{commit}`], true)) {
    git(['fetch', '--no-tags', 'origin', BASE_SHA])
  }

  const comparisonBase = git(['merge-base', BASE_SHA, SOURCE_SHA]).toString('utf8').trim()
  if (!/^[0-9a-f]{40}$/.test(comparisonBase)) {
    throw new Error('Merge base must be a complete lowercase SHA-1 value')
  }

  const changedPathsBuffer = git([
    'diff',
    '--no-renames',
    '--name-only',
    '-z',
    comparisonBase,
    SOURCE_SHA,
    '--',
    ...TOC_WATCHED_PATHS,
  ])
  const changedPaths = changedPathsBuffer.toString('utf8').split('\0').filter(Boolean)

  if (RUNNER_TEMP) {
    fs.writeFileSync(
      path.join(RUNNER_TEMP, 'toc-changed-paths'),
      changedPaths.map(item => `${item}\n`).join(''),
    )
  }
  if (GITHUB_OUTPUT) {
    fs.appendFileSync(
      GITHUB_OUTPUT,
      `changed=${changedPaths.length > 0}\nchanged_count=${changedPaths.length}\ncomparison_base=${comparisonBase}\n`,
    )
  }

  return {
    changed: changedPaths.length > 0,
    changedCount: changedPaths.length,
    changedPaths,
    comparisonBase,
  }
}

if (require.main === module) {
  try {
    detectTocChanges()
  } catch (error) {
    console.error(error.message)
    process.exitCode = Number.isInteger(error.status) && error.status > 0 ? error.status : 1
  }
}

module.exports = {
  TOC_WATCHED_PATHS,
  detectTocChanges,
}
