const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { test } = require('node:test')
const {
  auditMdxStructure,
  formatFindingLine,
  renderMarkdown,
  runMdxStructureAudit,
  writeMdxStructureReports,
} = require('./mdxStructureAudit')

const REPOSITORY_ROOT = path.resolve(__dirname, '../../../..')

function temporaryRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'mdx-structure-audit-'))
}

function writePage(root, relativePath, content) {
  const file = path.join(root, relativePath)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
}

const validPage = ['# Pay as you go', '', '<Procedures>', '', '1. Create a project.', '', '2. Create a cluster.', '', '</Procedures>', ''].join('\n')
const malformedPage = ['# Malformed', '', '<Procedures>', '', 'Create a project first.', '', '1. Create a cluster.', '', '</Procedures>', ''].join('\n')

test('auditMdxStructure reports malformed Procedures pages with slug and repository path', () => {
  const workspace = temporaryRoot()
  writePage(workspace, 'content/en/byoc/create-pay-as-you-go-cluster.md', malformedPage)
  writePage(workspace, 'content/en/byoc/valid-cluster.md', validPage)
  writePage(workspace, 'content/en/guides/nested/deeper/setup.md', malformedPage)
  writePage(workspace, 'content/en/guides/notes.txt', malformedPage)

  const report = auditMdxStructure({ roots: ['content/en'], workspace })

  assert.equal(report.schema_version, 1)
  assert.deepEqual(report.roots, ['content/en'])
  assert.equal(report.summary.scanned_files, 3)
  assert.equal(report.summary.findings, 2)
  assert.deepEqual(report.findings.map(finding => finding.slug).sort(), [
    'byoc/create-pay-as-you-go-cluster',
    'guides/nested/deeper/setup',
  ])
  const finding = report.findings.find(entry => entry.slug === 'byoc/create-pay-as-you-go-cluster')
  assert.equal(finding.file, 'content/en/byoc/create-pay-as-you-go-cluster.md')
  assert.equal(finding.rule, 'procedures-ordered-list')
  assert.match(finding.reason, /missing-leading-ordered-list/)
  assert.match(finding.snippet, /Create a project first/)
})

test('auditMdxStructure accepts multiple roots and fails on a missing root', () => {
  const workspace = temporaryRoot()
  writePage(workspace, 'content/en/page.md', validPage)
  writePage(workspace, 'content/zh-CN/page.md', malformedPage)

  const report = auditMdxStructure({ roots: ['content/en', 'content/zh-CN'], workspace })
  assert.deepEqual(report.roots, ['content/en', 'content/zh-CN'])
  assert.equal(report.summary.scanned_files, 2)
  assert.equal(report.summary.findings, 1)
  assert.equal(report.findings[0].slug, 'page')

  assert.throws(
    () => auditMdxStructure({ roots: ['content/missing'], workspace }),
    /MDX structure audit root does not exist: content\/missing/,
  )
  assert.throws(() => auditMdxStructure({ roots: [], workspace }), /at least one root directory/)
})

test('auditMdxStructure classifies the same Procedures shapes as the shared helper', () => {
  // Mirrors the helper table in packages/docs-tooling/src/mdx/validate.test.cjs so
  // the fetch-time audit and the translation-time guard cannot drift apart.
  const shapes = [
    { name: 'valid-multiline', malformed: false, content: ['<Procedures>', '', '1. Do the thing.', '', '</Procedures>', ''].join('\n') },
    { name: 'valid-tight', malformed: false, content: ['<Procedures>', '1. Do the thing.', '2. Do the next thing.', '</Procedures>', ''].join('\n') },
    { name: 'prose', malformed: true, content: ['<Procedures>', '', 'Intro text.', '', '1. Do the thing.', '', '</Procedures>', ''].join('\n') },
    { name: 'single-line', malformed: true, content: '<Procedures>1. Do the thing.</Procedures>\n' },
    { name: 'closing-glued', malformed: true, content: ['<Procedures>', '1. Do the thing.</Procedures>', ''].join('\n') },
    { name: 'opening-glued', malformed: true, content: ['<Procedures>1. Do the thing.', '</Procedures>', ''].join('\n') },
    { name: 'empty', malformed: true, content: '<Procedures></Procedures>\n' },
    { name: 'self-closing', malformed: true, content: '<Procedures />\n' },
    { name: 'trailing-prose', malformed: true, content: ['<Procedures>', '', '1. Do the thing.', '', 'Trailing note.', '', '</Procedures>', ''].join('\n') },
    { name: 'glued-heading', malformed: true, content: ['<Procedures>', '', '1. Do the thing.', '# Heading', '', '</Procedures>', ''].join('\n') },
    { name: 'glued-thematic-break', malformed: true, content: ['<Procedures>', '', '1. Do the thing.', '---', '', '</Procedures>', ''].join('\n') },
    { name: 'lazy-continuation', malformed: false, content: ['<Procedures>', '', '1. Do the thing.', 'continued text', '', '</Procedures>', ''].join('\n') },
    { name: 'indented-fence-step', malformed: false, content: ['<Procedures>', '', '1. Install:', '', '   ```bash', '   npm install', '   ```', '', '2. Run it.', '', '</Procedures>', ''].join('\n') },
    { name: 'fenced-example', malformed: false, content: ['```mdx', '<Procedures>', '1. Do the thing.</Procedures>', '```', ''].join('\n') },
  ]
  const workspace = temporaryRoot()
  for (const shape of shapes) writePage(workspace, `content/en/shapes/${shape.name}.md`, shape.content)

  const report = auditMdxStructure({ roots: ['content/en'], workspace })
  const malformedSlugs = report.findings.map(finding => finding.slug).sort()
  assert.deepEqual(malformedSlugs, shapes.filter(shape => shape.malformed).map(shape => `shapes/${shape.name}`).sort())
})

test('writeMdxStructureReports emits the per-finding line and summary', () => {
  const workspace = temporaryRoot()
  writePage(workspace, 'content/zh-CN/byoc/create-pay-as-you-go-cluster.md', malformedPage)
  const report = auditMdxStructure({ roots: ['content/zh-CN'], workspace })
  const prefix = path.join(workspace, 'reports', 'guides-zh-CN-mdx-structure-audit')

  const paths = writeMdxStructureReports(report, prefix)
  const written = JSON.parse(fs.readFileSync(paths.jsonPath, 'utf8'))
  assert.equal(written.summary.findings, 1)
  const markdown = fs.readFileSync(paths.markdownPath, 'utf8')
  assert.match(markdown, /- Scanned files: 1/)
  assert.match(markdown, /- Findings: 1/)
  assert.ok(markdown.includes(`- ${formatFindingLine(report.findings[0])}`))

  const line = formatFindingLine(report.findings[0])
  assert.match(line, /^slug=byoc\/create-pay-as-you-go-cluster /)
  assert.match(line, / file=content\/zh-CN\/byoc\/create-pay-as-you-go-cluster\.md /)
  assert.match(line, / rule=procedures-ordered-list /)
  assert.match(line, /snippet=Create a project first\./)
  assert.ok(!line.includes('\n'))

  assert.equal(renderMarkdown(report).includes('## Findings'), true)
})

test('runMdxStructureAudit reports findings without failing unless failOnMalformed is set', () => {
  const workspace = temporaryRoot()
  writePage(workspace, 'content/en/page.md', malformedPage)
  const prefix = path.join(workspace, 'reports', 'audit')

  const { report, paths } = runMdxStructureAudit({ roots: ['content/en'], workspace, reportPrefix: prefix })
  assert.equal(report.summary.findings, 1)
  assert.ok(fs.existsSync(paths.jsonPath))

  assert.throws(
    () => runMdxStructureAudit({ roots: ['content/en'], workspace, failOnMalformed: true }),
    /1 malformed MDX structure finding/,
  )
})

test('repository content baseline has no malformed Procedures blocks', () => {
  const report = auditMdxStructure({ roots: ['content/en', 'content/zh-CN'], workspace: REPOSITORY_ROOT })
  assert.ok(report.summary.scanned_files > 3000, `scanned ${report.summary.scanned_files} files`)
  assert.deepEqual(report.findings, [])
})

test('fetch-lark-docs --auditMdxStructure reports with slug/file and exits zero, then fails on request', () => {
  const workspace = temporaryRoot()
  writePage(workspace, 'content/en/byoc/create-pay-as-you-go-cluster.md', malformedPage)
  const cli = path.join(__dirname, 'standalone-cli.js')
  const reportPrefix = path.join(workspace, 'reports', 'guides-en-mdx-structure-audit')
  const args = ['fetch-lark-docs', '--manual', 'guides', '--auditMdxStructure', '--mdxStructureRoot', 'content/en', '--mdxStructureReportPrefix', reportPrefix]

  const reportOnly = spawnSync(process.execPath, [cli, ...args], { cwd: workspace, encoding: 'utf8', env: { ...process.env, ZDOC_SITE: 'en' } })
  assert.equal(reportOnly.status, 0, reportOnly.stderr)
  assert.match(reportOnly.stdout, /\[mdx-structure\] slug=byoc\/create-pay-as-you-go-cluster file=content\/en\/byoc\/create-pay-as-you-go-cluster\.md rule=procedures-ordered-list/)
  assert.match(reportOnly.stdout, /\[mdx-structure\] scanned=1 findings=1/)
  assert.match(reportOnly.stdout, /\[mdx-structure\] Report written to /)
  assert.ok(fs.existsSync(`${reportPrefix}.json`))

  const failing = spawnSync(process.execPath, [cli, ...args, '--failOnMalformedMdxStructure'], { cwd: workspace, encoding: 'utf8', env: { ...process.env, ZDOC_SITE: 'en' } })
  assert.notEqual(failing.status, 0)
  assert.match(failing.stderr, /1 malformed MDX structure finding/)
})

test('fetch-lark-docs rejects combining the MDX structure audit with other audit or render modes', () => {
  const cli = path.join(__dirname, 'standalone-cli.js')
  const conflicting = [
    ['--pubTarget', 'zilliz.saas'],
    ['--requestedBaselineSha', 'a'.repeat(40)],
    ['--auditCanonicalLinks'],
    ['--failOnBrokenCanonicalLinks'],
  ]
  for (const flags of conflicting) {
    const result = spawnSync(process.execPath, [cli, 'fetch-lark-docs', '--manual', 'guides', '--auditMdxStructure', ...flags], {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
      env: { ...process.env, ZDOC_SITE: 'en' },
    })
    assert.notEqual(result.status, 0, flags.join(' '))
    assert.match(result.stderr, /MDX structure audit is a standalone post-render scan/, flags.join(' '))
  }
})