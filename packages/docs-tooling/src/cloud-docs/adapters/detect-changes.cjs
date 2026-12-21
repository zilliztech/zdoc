'use strict'

// Runs before dependency installation in cloud-docs-validate.yml so the
// workflow can be enforced as a required status check on master without
// hanging unrelated pull requests on top-level path filters.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const CLOUD_DOCS_WATCHED_PATHS = [
  'cloud-docs/guides/',
  'releases/features/',
  'packages/docs-tooling/src/features/',
  'config/guides/en/',
]

const IMAGE_FILE_RE = /\.(?:png|jpe?g|gif|webp|svg|avif|bmp|ico)$/iu

function stripFencesAndInlineCode(markdown) {
  const lines = String(markdown || '').replace(/\r\n|\r/g, '\n').split('\n')
  const kept = []
  let fenceChar = null
  let fenceLen = 0
  for (const line of lines) {
    const match = /^[ \t]{0,3}(`{3,}|~{3,})/.exec(line)
    if (!fenceChar) {
      if (match) {
        fenceChar = match[1][0]
        fenceLen = match[1].length
        continue
      }
      // Strip inline code spans and HTML comments on non-fence lines.
      const withoutInline = line
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/`+[^`]*`+/g, ' ')
      kept.push(withoutInline)
    } else if (match && match[1][0] === fenceChar && match[1].length >= fenceLen) {
      fenceChar = null
      fenceLen = 0
    }
  }
  return kept.join('\n')
}

function isLocalImageDestination(raw) {
  const value = String(raw || '').trim()
  if (!value) return false
  if (/\{\{[^}]+\}\}/.test(value)) return false
  if (/^https?:\/\//i.test(value)) return false
  return true
}

function hasLocalImageRefsInMarkdown(markdown) {
  const text = stripFencesAndInlineCode(markdown)
  // Markdown images: ![alt](<dest> ...) or ![alt](dest ...)
  for (const match of text.matchAll(/!\[(?:[^\]\\]|\\.)*\]\(\s*(?:<([^>\r\n]+)>|([^\s)\r\n]+))/gu)) {
    const dest = match[1] ?? match[2] ?? ''
    if (isLocalImageDestination(dest)) return true
  }
  // HTML / JSX <img src="..."> or <img src={'...'} />
  for (const match of text.matchAll(/<img\b[^>]*\bsrc\s*=\s*(?:\{\s*(?:"([^"]*)"|'([^']*)')\s*\}|"([^"]*)"|'([^']*)'|([^\s>]+))/giu)) {
    const dest = match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5] ?? ''
    if (isLocalImageDestination(dest)) return true
  }
  return false
}

function detectCloudDocsChanges(env = process.env, cwd = process.cwd()) {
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
    ...CLOUD_DOCS_WATCHED_PATHS,
  ])
  const changedPaths = changedPathsBuffer.toString('utf8').split('\0').filter(Boolean)

  const existingChangedBuffer = git([
    'diff',
    '--no-renames',
    '--diff-filter=d',
    '--name-only',
    '-z',
    comparisonBase,
    SOURCE_SHA,
    '--',
    ...CLOUD_DOCS_WATCHED_PATHS,
  ])
  const existingChangedPaths = existingChangedBuffer.toString('utf8').split('\0').filter(Boolean)

  let hasLocalImages = false
  for (const relPath of existingChangedPaths) {
    if (IMAGE_FILE_RE.test(relPath)) {
      hasLocalImages = true
      break
    }
    if (/\.md$/i.test(relPath)) {
      const absPath = path.join(cwd, relPath)
      if (fs.existsSync(absPath) && !fs.lstatSync(absPath).isSymbolicLink()) {
        const content = fs.readFileSync(absPath, 'utf8')
        if (hasLocalImageRefsInMarkdown(content)) {
          hasLocalImages = true
          break
        }
      }
    }
  }

  if (RUNNER_TEMP) {
    fs.writeFileSync(
      path.join(RUNNER_TEMP, 'cloud-docs-changed-paths'),
      changedPaths.map(item => `${item}\n`).join(''),
    )
  }
  if (GITHUB_OUTPUT) {
    fs.appendFileSync(
      GITHUB_OUTPUT,
      `changed=${changedPaths.length > 0}\nchanged_count=${changedPaths.length}\nhas_local_images=${hasLocalImages}\n`,
    )
  }

  return {
    changed: changedPaths.length > 0,
    changedCount: changedPaths.length,
    changedPaths,
    hasLocalImages,
  }
}

if (require.main === module) {
  try {
    detectCloudDocsChanges()
  } catch (error) {
    console.error(error.message)
    process.exitCode = Number.isInteger(error.status) && error.status > 0 ? error.status : 1
  }
}

module.exports = {
  CLOUD_DOCS_WATCHED_PATHS,
  detectCloudDocsChanges,
  hasLocalImageRefsInMarkdown,
}
