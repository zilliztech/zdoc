'use strict'

const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const { runGuidesTocShadowCompare } = require('./guides-toc-shadow-compare')

const REPOSITORY_ROOT = path.resolve(__dirname, '../..')
const SCRIPT_PATH = path.join(__dirname, 'guides-toc-shadow-compare.js')

function makeTempDir(prefix) {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)))
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, content, 'utf8')
}

function buildSyntheticWorkspace(root, { driftLabel = false } = {}) {
  const repoRoot = path.join(root, 'repo')
  const devRoot = path.join(root, 'dev')
  const outRoot = path.join(root, 'out')
  fs.mkdirSync(outRoot, { recursive: true })

  writeFile(
    path.join(repoRoot, 'cloud-docs/guides/pages/quick-start/page.yaml'),
    'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/quick-start\n  - manual: guides-byoc\n    path: tutorials/get-started/quick-start\n',
  )
  writeFile(
    path.join(repoRoot, 'cloud-docs/guides/pages/quick-start/source.md'),
    '---\ntitle: "Quickstart"\n---\n\n# Quickstart\n\n## Overview\n',
  )
  writeFile(
    path.join(repoRoot, 'config/translation/ja-JP-sidebar-labels.json'),
    JSON.stringify({
      schemaVersion: 1,
      labels: {
        'category:tutorials/get-started': 'はじめに',
        'ref:tutorials/get-started/quick-start-overview': '概要',
      },
    }),
  )
  writeFile(
    path.join(repoRoot, 'toc/en/guides/index.yaml'),
    'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n',
  )
  writeFile(
    path.join(repoRoot, 'toc/en/guides/get-started.yaml'),
    [
      'pages:',
      driftLabel
        ? '  - { page: quick-start, label: Drifted Quickstart }'
        : '  - quick-start',
      '  - { label: Overview Link, link: quick-start#overview, key: ref:tutorials/get-started/quick-start-overview }',
      '',
    ].join('\n'),
  )

  writeFile(
    path.join(devRoot, 'generated/en/sidebars/guides.sidebar.js'),
    `module.exports = ${JSON.stringify([
      {
        type: 'category',
        label: 'Get Started',
        key: 'category:tutorials/get-started',
        items: [
          {
            type: 'doc',
            id: 'tutorials/get-started/quick-start',
            label: 'Quickstart',
            key: 'doc:tutorials/get-started/quick-start',
          },
          {
            type: 'link',
            href: '/docs/quick-start#overview',
            label: 'Overview Link',
            key: 'ref:tutorials/get-started/quick-start-overview',
          },
        ],
      },
    ])};\n`,
  )
  writeFile(
    path.join(devRoot, 'generated/en/sidebars/guides-byoc.sidebar.js'),
    `module.exports = ${JSON.stringify([
      {
        type: 'category',
        label: 'Get Started',
        key: 'category:tutorials/get-started',
        items: [
          {
            type: 'doc',
            id: 'tutorials/get-started/quick-start',
            label: 'Quickstart',
            key: 'doc:tutorials/get-started/quick-start',
          },
          {
            type: 'link',
            href: '/docs/byoc/quick-start#overview',
            label: 'Overview Link',
            key: 'ref:tutorials/get-started/quick-start-overview',
          },
        ],
      },
    ])};\n`,
  )
  writeFile(
    path.join(devRoot, 'content/en/guides/tutorials/get-started/quick-start.md'),
    '---\ntitle: "Quickstart"\nslug: /quick-start\n---\n\n# Quickstart\n\n## Overview\n',
  )
  writeFile(
    path.join(devRoot, 'content/en/byoc/tutorials/get-started/quick-start.md'),
    '---\ntitle: "Quickstart"\nslug: /quick-start\n---\n\n# Quickstart\n\n## Overview\n',
  )
  writeFile(
    path.join(devRoot, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'),
    JSON.stringify({
      records: [
        {
          slug: 'quick-start',
          placement_type: 'canonical',
          source_kind: 'cloud-page',
          doc_link: 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/quick-start',
        },
      ],
    }),
  )

  return { repoRoot, devRoot, outRoot }
}

test('guides-toc-shadow-compare.js loads cleanly without Node native TypeScript stripping', () => {
  const result = spawnSync(
    process.execPath,
    ['--no-experimental-strip-types', '-e', 'require(process.argv[1])', SCRIPT_PATH],
    { cwd: REPOSITORY_ROOT, encoding: 'utf8' },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
})

test('writes clean 0-diff JSON report and Markdown summary strictly outside workspace', async () => {
  const root = makeTempDir('guides-toc-shadow-pass-')
  try {
    const { repoRoot, devRoot, outRoot } = buildSyntheticWorkspace(root)
    const reportOut = path.join(outRoot, 'toc-shadow-diff-en.json')
    const summaryOut = path.join(outRoot, 'toc-shadow-summary-en.md')

    let stdout = ''
    let stderr = ''
    const code = await runGuidesTocShadowCompare(
      [
        '--site', 'en',
        '--toc-root', 'toc',
        '--repository-root', repoRoot,
        '--dev-root', devRoot,
        '--master-sha', '1111111111111111111111111111111111111111',
        '--dev-sha', '2222222222222222222222222222222222222222',
        '--report-out', reportOut,
        '--summary-out', summaryOut,
        '--fail-on-diff',
      ],
      {
        write: text => { stdout += text },
        writeError: text => { stderr += text },
      },
    )

    assert.equal(code, 0, stderr)
    assert.match(stdout, /\[toc shadow-compare\] site=en status=ok diffs=0/)
    assert.equal(stderr, '')

    const report = JSON.parse(fs.readFileSync(reportOut, 'utf8'))
    assert.equal(report.schema_version, 1)
    assert.equal(report.ok, true)
    assert.equal(report.total_diffs, 0)
    assert.equal(report.diagnostic_code, null)
    assert.equal(report.master_sha, '1111111111111111111111111111111111111111')
    assert.equal(report.dev_baseline_sha, '2222222222222222222222222222222222222222')

    const summary = fs.readFileSync(summaryOut, 'utf8')
    assert.match(summary, /PASS \(0 diffs\)/)
    assert.match(summary, /`ja_sidebar_labels` \| PASS/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('exits 0 under --report-only and exits 1 under --fail-on-diff when diffs exist', async () => {
  const root = makeTempDir('guides-toc-shadow-drift-')
  try {
    const { repoRoot, devRoot, outRoot } = buildSyntheticWorkspace(root, { driftLabel: true })
    const reportOut = path.join(outRoot, 'toc-shadow-diff-en.json')
    const summaryOut = path.join(outRoot, 'toc-shadow-summary-en.md')

    let reportOnlyErr = ''
    const reportOnlyCode = await runGuidesTocShadowCompare(
      [
        '--site', 'en',
        '--toc-root', 'toc',
        '--repository-root', repoRoot,
        '--dev-root', devRoot,
        '--report-out', reportOut,
        '--summary-out', summaryOut,
        '--report-only',
      ],
      {
        write: () => {},
        writeError: text => { reportOnlyErr += text },
      },
    )
    assert.equal(reportOnlyCode, 0)
    assert.match(reportOnlyErr, /TOC_SHADOW_DIFF_NONZERO/)

    const report = JSON.parse(fs.readFileSync(reportOut, 'utf8'))
    assert.equal(report.ok, false)
    assert.equal(report.diagnostic_code, 'TOC_SHADOW_DIFF_NONZERO')
    assert.ok(report.total_diffs > 0)
    assert.match(fs.readFileSync(summaryOut, 'utf8'), /TOC_SHADOW_DIFF_NONZERO/)

    const failCode = await runGuidesTocShadowCompare(
      [
        '--site', 'en',
        '--toc-root', 'toc',
        '--repository-root', repoRoot,
        '--dev-root', devRoot,
        '--fail-on-diff',
      ],
      {
        write: () => {},
        writeError: () => {},
      },
    )
    assert.equal(failCode, 1)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('refuses to write shadow reports inside protected generated/ or content/ paths', async () => {
  const root = makeTempDir('guides-toc-shadow-guard-')
  try {
    const { repoRoot, devRoot } = buildSyntheticWorkspace(root)
    let err = ''
    const code = await runGuidesTocShadowCompare(
      [
        '--site', 'en',
        '--toc-root', 'toc',
        '--repository-root', repoRoot,
        '--dev-root', devRoot,
        '--report-out', path.join(devRoot, 'generated/en/toc-shadow-diff.json'),
        '--report-only',
      ],
      {
        write: () => {},
        writeError: text => { err += text },
      },
    )
    assert.equal(code, 1)
    assert.match(err, /must not write into protected/)
    assert.equal(fs.existsSync(path.join(devRoot, 'generated/en/toc-shadow-diff.json')), false)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
