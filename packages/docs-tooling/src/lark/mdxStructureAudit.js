'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { findMalformedProceduresBlocks } = require('../mdx/validate.cjs')

const PROCEDURES_RULE = 'procedures-ordered-list'
const MDX_EXTENSIONS = new Set(['.md', '.mdx'])

function toPosix(value) {
  return value.split(path.sep).join('/')
}

function displayPath(file, workspace) {
  const relative = path.relative(workspace, file)
  return relative.startsWith('..') || path.isAbsolute(relative) ? toPosix(file) : toPosix(relative)
}

function slugForFile(file, root) {
  return toPosix(path.relative(root, file)).replace(/\.(?:md|mdx)$/i, '')
}

function listMdxFiles(root) {
  const files = []
  const visit = directory => {
    const entries = fs.readdirSync(directory, { withFileTypes: true }).sort((left, right) => left.name.localeCompare(right.name))
    for (const entry of entries) {
      const full = path.join(directory, entry.name)
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) {
        visit(full)
        continue
      }
      if (entry.isFile() && MDX_EXTENSIONS.has(path.extname(entry.name))) files.push(full)
    }
  }
  visit(root)
  return files
}

function auditMdxStructure({ roots, workspace = process.cwd() }) {
  const rootInputs = Array.isArray(roots) ? roots : [roots]
  if (rootInputs.length === 0 || rootInputs.some(root => typeof root !== 'string' || root.trim() === '')) {
    throw new Error('MDX structure audit requires at least one root directory')
  }

  const findings = []
  const auditedRoots = []
  let scannedFiles = 0
  for (const rootInput of rootInputs) {
    const root = path.resolve(workspace, rootInput)
    if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
      throw new Error(`MDX structure audit root does not exist: ${rootInput}`)
    }
    auditedRoots.push(displayPath(root, workspace))
    for (const file of listMdxFiles(root)) {
      const content = fs.readFileSync(file, 'utf8')
      scannedFiles += 1
      if (!content.includes('<Procedures')) continue
      for (const block of findMalformedProceduresBlocks(content)) {
        findings.push({
          rule: PROCEDURES_RULE,
          file: displayPath(file, workspace),
          slug: slugForFile(file, root),
          snippet: block.snippet,
          reason: block.reason,
        })
      }
    }
  }

  return {
    schema_version: 1,
    generated_at: new Date().toISOString(),
    roots: auditedRoots,
    rules: [PROCEDURES_RULE],
    summary: {
      scanned_files: scannedFiles,
      findings: findings.length,
    },
    findings,
  }
}

function compactSnippet(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 120)
}

function formatFindingLine(finding) {
  return `slug=${finding.slug} file=${finding.file} rule=${finding.rule} snippet=${compactSnippet(finding.snippet)}`
}

function renderMarkdown(report) {
  const lines = [
    '# MDX structure audit',
    '',
    `Generated: ${report.generated_at}`,
    `Roots: ${(report.roots || []).join(', ')}`,
    '',
    '## Summary',
    '',
    `- Scanned files: ${report.summary.scanned_files}`,
    `- Findings: ${report.summary.findings}`,
  ]
  if (report.findings.length > 0) {
    lines.push('', '## Findings', '')
    for (const finding of report.findings) lines.push(`- ${formatFindingLine(finding)}`)
  }
  return `${lines.join('\n')}\n`
}

function writeMdxStructureReports(report, outputPrefix) {
  fs.mkdirSync(path.dirname(outputPrefix), { recursive: true })
  const jsonPath = `${outputPrefix}.json`
  const markdownPath = `${outputPrefix}.md`
  fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`)
  fs.writeFileSync(markdownPath, renderMarkdown(report))
  return { jsonPath, markdownPath }
}

function runMdxStructureAudit({ roots, workspace = process.cwd(), reportPrefix = null, failOnMalformed = false } = {}) {
  const report = auditMdxStructure({ roots, workspace })
  for (const finding of report.findings) {
    console.log(`[mdx-structure] ${formatFindingLine(finding)}`)
  }
  console.log(`[mdx-structure] scanned=${report.summary.scanned_files} findings=${report.summary.findings}`)
  const paths = reportPrefix ? writeMdxStructureReports(report, reportPrefix) : null
  if (paths) console.log(`[mdx-structure] Report written to ${paths.markdownPath}`)
  if (failOnMalformed && report.summary.findings > 0) {
    throw new Error(`[mdx-structure] ${report.summary.findings} malformed MDX structure finding(s)${paths ? `; see ${paths.markdownPath}` : ''}`)
  }
  return { report, paths }
}

module.exports = {
  PROCEDURES_RULE,
  auditMdxStructure,
  formatFindingLine,
  renderMarkdown,
  runMdxStructureAudit,
  writeMdxStructureReports,
}