'use strict'

// Runs before dependency installation in localized-docs-validate.yml so the
// workflow can be enforced as a required status check on master without
// hanging unrelated pull requests on top-level path filters.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const LOCALIZED_DOCS_WATCHED_PATHS = [
  'localized-docs/zh-CN/guides/',
  'config/guides/zh-CN/',
  'config/translation/zh-CN-common.json',
  'config/translation/zh-CN-guides.json',
]

function detectLocalizedDocsChanges() {
  const { SOURCE_SHA, BASE_SHA, RUNNER_TEMP, GITHUB_OUTPUT } = process.env
  if (![SOURCE_SHA, BASE_SHA].every(value => /^[0-9a-f]{40}$/.test(value || ''))) {
    throw new Error('Source and base identities must be complete lowercase SHA-1 values')
  }
  const git = args =>
    execFileSync('git', args, {
      stdio: ['ignore', 'pipe', 'inherit'],
      maxBuffer: 64 * 1024 * 1024,
    })
  if (git(['rev-parse', 'HEAD']).toString('utf8').trim() !== SOURCE_SHA) {
    throw new Error('Checked-out HEAD must equal the immutable source SHA')
  }
  git(['fetch', '--no-tags', 'origin', BASE_SHA])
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
    ...LOCALIZED_DOCS_WATCHED_PATHS,
  ])
  const changedPaths = changedPathsBuffer.toString('utf8').split('\0').filter(Boolean)
  if (RUNNER_TEMP) {
    fs.writeFileSync(
      path.join(RUNNER_TEMP, 'localized-docs-changed-paths'),
      changedPaths.map(item => `${item}\n`).join(''),
    )
  }
  if (GITHUB_OUTPUT) {
    fs.appendFileSync(
      GITHUB_OUTPUT,
      `changed=${changedPaths.length > 0}\nchanged_count=${changedPaths.length}\n`,
    )
  }
}

try {
  detectLocalizedDocsChanges()
} catch (error) {
  console.error(error.message)
  process.exitCode = Number.isInteger(error.status) && error.status > 0 ? error.status : 1
}
