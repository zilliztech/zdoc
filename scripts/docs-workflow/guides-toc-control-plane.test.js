'use strict'

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const { execFileSync, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const repoRoot = path.resolve(__dirname, '../..')
const controlPlaneScript = path.join(repoRoot, 'scripts/docs-workflow/guides-toc-control-plane.js')
const { generateGuidesSidebars } = require('./generate-guides-sidebars')
const { generatorFingerprint } = require('./guides-assembly-identity')
const { stageSharedOutputs } = require('./guides-shared-publication')

function makeTempDir(prefix) {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)))
}

function writeTree(root, files) {
  for (const [relativePath, contents] of Object.entries(files)) {
    const abs = path.join(root, relativePath)
    fs.mkdirSync(path.dirname(abs), { recursive: true })
    fs.writeFileSync(abs, contents, 'utf8')
  }
}

function commitGit(root, message = 'init') {
  const git = args => execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    },
  }).trim()
  if (!fs.existsSync(path.join(root, '.git'))) {
    git(['init', '-b', 'master'])
  }
  git(['add', '-A'])
  git(['commit', '-m', message])
  return git(['rev-parse', 'HEAD'])
}

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex')
}

function cleanLarkEnv(extra = {}) {
  const env = { ...process.env, ...extra }
  delete env.APP_ID
  delete env.APP_SECRET
  delete env.SPACE_ID
  delete env.FEISHU_HOST
  return env
}

test('guides-toc-control-plane CLI resolves GUIDES_TOC_SOURCE with feishu default and rejects invalid values', () => {
  const envDefault = cleanLarkEnv()
  delete envDefault.GUIDES_TOC_SOURCE
  const resDefault = spawnSync(process.execPath, [controlPlaneScript, '--operation', 'resolve-source'], {
    cwd: repoRoot,
    env: envDefault,
    encoding: 'utf8',
  })
  assert.equal(resDefault.status, 0, resDefault.stderr)
  assert.equal(resDefault.stdout.trim(), 'feishu')

  const resGit = spawnSync(process.execPath, [controlPlaneScript, '--operation', 'resolve-source'], {
    cwd: repoRoot,
    env: cleanLarkEnv({ GUIDES_TOC_SOURCE: 'git' }),
    encoding: 'utf8',
  })
  assert.equal(resGit.status, 0, resGit.stderr)
  assert.equal(resGit.stdout.trim(), 'git')

  const resInvalid = spawnSync(process.execPath, [controlPlaneScript, '--operation', 'resolve-source'], {
    cwd: repoRoot,
    env: cleanLarkEnv({ GUIDES_TOC_SOURCE: 'bogus' }),
    encoding: 'utf8',
  })
  assert.notEqual(resInvalid.status, 0)
  assert.match(resInvalid.stderr, /Invalid GUIDES_TOC_SOURCE/)
})

test('guides-toc-control-plane CLI executes synthesize-fetch and write-sidebars offline for zh-CN without Lark credentials', () => {
  const workspace = makeTempDir('toc-cli-zh-ws-')
  const baseline = makeTempDir('toc-cli-zh-base-')
  try {
    writeTree(workspace, {
      'toc/zh-CN/guides/index.yaml': [
        'sections:',
        '  - { group: 从这里开始, file: get-started.yaml, key: category:tutorials/get-started }',
        '  - { group: 工具, file: tools.yaml, key: category:tutorials/tools }',
        'extra_sidebars:',
        '  releasesSidebar:',
        '    file: releases.yaml',
        '    key: category:tutorials/get-started/release-notes',
        '    label: 版本说明书',
        '    targets: [saas]',
        '',
      ].join('\n'),
      'toc/zh-CN/guides/get-started.yaml': [
        'pages:',
        '  - quick-start',
        '  - { label: 版本说明书, link: /docs/changelogs, key: link:tutorials/get-started/release-notes }',
        '',
      ].join('\n'),
      'toc/zh-CN/guides/tools.yaml': [
        'pages:',
        '  - terraform-provider',
        '',
      ].join('\n'),
      'toc/zh-CN/guides/releases.yaml': [
        'pages:',
        '  - release-notes-2604',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/quick-start/page.yaml': [
        'schema_version: 1',
        'mode: incremental',
        'en_source:',
        '  manual: guides',
        '  cloud_page: quick-start',
        'sync_policy: independent',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/quick-start',
        '  - manual: guides-byoc',
        '    path: tutorials/get-started/quick-start',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/quick-start/source.md': '---\ntitle: 快速开始\n---\n# 快速开始\n',
      'localized-docs/zh-CN/guides/pages/terraform-provider/page.yaml': [
        'schema_version: 1',
        'mode: incremental',
        'en_source:',
        '  manual: guides',
        '  cloud_page: terraform-provider',
        'sync_policy: independent',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/tools/terraform-provider',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/terraform-provider/source.md': '---\ntitle: Terraform\n---\n# Terraform\n',
      'localized-docs/zh-CN/guides/pages/release-notes-2604/page.yaml': [
        'schema_version: 1',
        'mode: incremental',
        'en_source:',
        '  manual: guides',
        '  cloud_page: release-notes-2604',
        'sync_policy: independent',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/release-notes/release-notes-2604',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/release-notes-2604/source.md': '---\ntitle: 2026年4月\ndisplayed_sidebar: releasesSidebar\n---\n# 2026年4月\n',
      'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json': JSON.stringify({ schemaVersion: 1, entries: [] }),
    })
    const masterSha = commitGit(workspace, 'zh-CN toc')
    writeTree(baseline, { 'README.md': 'baseline\n' })
    const devSha = commitGit(baseline, 'baseline')

    const synth = spawnSync(
      process.execPath,
      [
        controlPlaneScript,
        '--operation', 'synthesize-fetch',
        '--site', 'zh-CN',
        '--workspace', workspace,
        '--baseline', baseline,
        '--source-dir', 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN',
        '--root-token', 'XyeFwdx6kiK9A6kq3yIcLNdEnDd',
        '--snapshot', 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json',
        '--plan', 'packages/docs-tooling/src/lark/meta/reports/guides-zh-CN-incremental-fetch-plan.json',
        '--master-sha', masterSha,
        '--dev-baseline-sha', devSha,
      ],
      { cwd: repoRoot, env: cleanLarkEnv({ GUIDES_TOC_SOURCE: 'git' }), encoding: 'utf8' },
    )
    assert.equal(synth.status, 0, synth.stderr)
    const synthSummary = JSON.parse(synth.stdout.trim())
    assert.equal(synthSummary.site, 'zh-CN')
    assert.equal(synthSummary.controlPlaneSource, 'git-toc')
    assert.equal(synthSummary.localizedPageCount, 3)

    const snapshot = JSON.parse(
      fs.readFileSync(path.join(workspace, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json'), 'utf8'),
    )
    assert.equal(snapshot.control_plane_source, 'git-toc')
    assert.equal(snapshot.records.length, 3)
    assert.ok(snapshot.records.every(r => r.source_kind === 'localized-page' && r.doc_token === null && r.source_file === null))
    assert.equal(snapshot.records.find(r => r.slug === 'release-notes-2604').table_name, '从这里开始')

    // Now test generateGuidesSidebars under GUIDES_TOC_SOURCE=git for zh-CN (extracts tools.sidebar.js too!)
    generateGuidesSidebars({
      workspace,
      mediaManifest: 'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json',
      env: cleanLarkEnv({ ZDOC_SITE: 'zh-CN', GUIDES_TOC_SOURCE: 'git' }),
    })

    const saasPath = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/generated/zh-CN/sidebars/guides.sidebar.js')
    const byocPath = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/generated/zh-CN/sidebars/guides-byoc.sidebar.js')
    const releasesPath = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/generated/zh-CN/sidebars/releases.sidebar.js')
    const toolsPath = path.join(workspace, 'tmp/docs-tooling/zh-CN/guides/generated/zh-CN/sidebars/tools.sidebar.js')

    assert.ok(fs.existsSync(saasPath))
    assert.ok(fs.existsSync(byocPath))
    assert.ok(fs.existsSync(releasesPath))
    assert.ok(fs.existsSync(toolsPath))

    delete require.cache[require.resolve(toolsPath)]
    const toolsSidebar = require(toolsPath)
    assert.equal(toolsSidebar[0].key, 'category:tutorials/tools')
    delete require.cache[require.resolve(releasesPath)]
    const releasesSidebar = require(releasesPath)
    assert.equal(releasesSidebar[0].id, 'tutorials/get-started/release-notes/release-notes-2604')
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
    fs.rmSync(baseline, { recursive: true, force: true })
  }
})

test('guides-shared-publication --operation stage stages success/reused/fallback outputs and deletes retired outputs', () => {
  const workspace = makeTempDir('toc-shared-stage-')
  try {
    const masterSha = 'a'.repeat(40)
    const devBaselineSha = 'b'.repeat(40)
    const successBody = '---\ntoken: shared-active-page\n---\n# Active\n'
    const fallbackBody = '---\ntoken: shared-fallback-page\n---\n# Fallback\n'
    const retiredRel = 'content/en/guides/tutorials/get-started/retired-shared.md'

    writeTree(workspace, {
      [`tmp/docs-tooling/en/guides/${retiredRel}`]: '# Old Retired\n',
      'tmp/docs-tooling/en/shared-pages/guides/.placeholder': 'bundle\n',
    })

    const fakeHandoff = {
      bundle: {
        schema_version: 1,
        master_commit: masterSha,
        dev_commit: devBaselineSha,
        outcomes: [
          {
            record_id: 'recSuccess1',
            page: 'active-page',
            status: 'success',
            outputs: [
              {
                path: 'content/en/guides/tutorials/get-started/active-page.md',
                file: 'pages/recSuccess1/guides.md',
                sha256: sha256(successBody),
              },
              {
                path: 'content/en/byoc/tutorials/get-started/active-page.md',
                file: 'pages/recSuccess1/byoc.md',
                sha256: sha256(successBody),
              },
            ],
          },
          {
            record_id: 'recFallback1',
            page: 'fallback-page',
            status: 'fallback',
            baseline: {
              outputs: [
                {
                  path: 'content/en/guides/tutorials/get-started/fallback-page.md',
                  file: 'fallback/recFallback1/fallback-page.md',
                  sha256: sha256(fallbackBody),
                },
              ],
            },
          },
          {
            record_id: 'recRetired1',
            page: 'retired-shared',
            status: 'retired',
            removed_outputs: [retiredRel],
          },
        ],
      },
      files: new Map([
        ['pages/recSuccess1/guides.md', Buffer.from(successBody)],
        ['pages/recSuccess1/byoc.md', Buffer.from(successBody)],
        ['fallback/recFallback1/fallback-page.md', Buffer.from(fallbackBody)],
      ]),
    }

    const staged = stageSharedOutputs({
      workspace,
      masterSha,
      devBaselineSha,
      loadBundleImpl: () => fakeHandoff,
    })

    assert.equal(staged.staged.length, 3)
    assert.deepEqual(staged.removed, [`tmp/docs-tooling/en/guides/${retiredRel}`])
    assert.equal(
      fs.readFileSync(path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/get-started/active-page.md'), 'utf8'),
      successBody,
    )
    assert.equal(
      fs.readFileSync(path.join(workspace, 'tmp/docs-tooling/en/guides-byoc/content/en/byoc/tutorials/get-started/active-page.md'), 'utf8'),
      successBody,
    )
    assert.equal(
      fs.readFileSync(path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides/tutorials/get-started/fallback-page.md'), 'utf8'),
      fallbackBody,
    )
    assert.equal(
      fs.existsSync(path.join(workspace, `tmp/docs-tooling/en/guides/${retiredRel}`)),
      false,
    )

    // Digest mismatch must fail closed
    assert.throws(
      () => stageSharedOutputs({
        workspace,
        masterSha,
        devBaselineSha,
        loadBundleImpl: () => ({
          ...fakeHandoff,
          files: new Map([
            ['pages/recSuccess1/guides.md', Buffer.from('# Tampered\n')],
            ['pages/recSuccess1/byoc.md', Buffer.from(successBody)],
            ['fallback/recFallback1/fallback-page.md', Buffer.from(fallbackBody)],
          ]),
        }),
      }),
      /digest mismatch/i,
    )
    // Missing or invalid output.sha256 must fail closed (P2-3)
    assert.throws(
      () => stageSharedOutputs({
        workspace,
        masterSha,
        devBaselineSha,
        loadBundleImpl: () => ({
          ...fakeHandoff,
          bundle: {
            ...fakeHandoff.bundle,
            outcomes: [{
              record_id: 'recNoSha',
              page: 'active-page',
              status: 'success',
              outputs: [{ path: 'content/en/guides/tutorials/get-started/active-page.md', file: 'pages/recSuccess1/guides.md' }],
            }],
          },
        }),
      }),
      /missing or invalid.*sha256/i,
    )

    // CLI --operation stage must require valid 40-hex --master-sha and --dev-baseline-sha (P1-9)
    const stageScript = path.join(repoRoot, 'scripts/docs-workflow/guides-shared-publication.js')
    const missingSha = spawnSync(
      process.execPath,
      [stageScript, '--operation', 'stage', '--workspace', workspace],
      { cwd: repoRoot, encoding: 'utf8' },
    )
    assert.notEqual(missingSha.status, 0)
    assert.match(missingSha.stderr, /--master-sha must be a 40-character/)

    const invalidDevSha = spawnSync(
      process.execPath,
      [stageScript, '--operation', 'stage', '--workspace', workspace, '--master-sha', masterSha, '--dev-baseline-sha', 'not-a-sha'],
      { cwd: repoRoot, encoding: 'utf8' },
    )
    assert.notEqual(invalidDevSha.status, 0)
    assert.match(invalidDevSha.stderr, /--dev-baseline-sha must be a 40-character/)
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('guides-assembly-identity folds toc YAML and source mode under git while keeping feishu fingerprint unchanged', () => {
  const masterSha = 'c'.repeat(40)
  const fpFeishu = generatorFingerprint({ repositoryRoot: repoRoot, masterSha, guidesTocSource: 'feishu', site: 'en' })
  const fpFeishuDefault = generatorFingerprint({ repositoryRoot: repoRoot, masterSha })
  assert.equal(fpFeishu, fpFeishuDefault)

  const fpGitEn = generatorFingerprint({ repositoryRoot: repoRoot, masterSha, guidesTocSource: 'git', site: 'en' })
  const fpGitZh = generatorFingerprint({ repositoryRoot: repoRoot, masterSha, guidesTocSource: 'git', site: 'zh-CN' })
  assert.notEqual(fpGitEn, fpFeishu)
  assert.notEqual(fpGitEn, fpGitZh)

  // Editing any toc/<site>/guides/*.yaml file invalidates the git-mode generator fingerprint
  const copyRoot = makeTempDir('toc-fp-copy-')
  try {
    for (const site of ['en', 'zh-CN']) {
      const toc = `toc/${site}/guides`
      fs.cpSync(path.join(repoRoot, toc), path.join(copyRoot, toc), { recursive: true })
    }
    const identitySrc = fs.readFileSync(path.join(repoRoot, 'scripts/docs-workflow/guides-assembly-identity.js'), 'utf8')
    const relPaths = [...identitySrc.matchAll(/'((?:config|packages|scripts|sidebar-overrides)\/[^']+)'/g)].map(m => m[1])
    for (const rel of new Set(relPaths)) {
      const src = path.join(repoRoot, rel)
      if (!fs.existsSync(src) || !fs.statSync(src).isFile()) continue
      const dst = path.join(copyRoot, rel)
      fs.mkdirSync(path.dirname(dst), { recursive: true })
      fs.copyFileSync(src, dst)
    }
    const fpBefore = generatorFingerprint({ repositoryRoot: copyRoot, masterSha, guidesTocSource: 'git', site: 'en' })
    const fpFeishuBefore = generatorFingerprint({ repositoryRoot: copyRoot, masterSha, guidesTocSource: 'feishu', site: 'en' })
    const indexPath = path.join(copyRoot, 'toc/en/guides/index.yaml')
    fs.appendFileSync(indexPath, '\n# cache invalidation comment\n')
    const fpAfter = generatorFingerprint({ repositoryRoot: copyRoot, masterSha, guidesTocSource: 'git', site: 'en' })
    const fpFeishuAfter = generatorFingerprint({ repositoryRoot: copyRoot, masterSha, guidesTocSource: 'feishu', site: 'en' })

    assert.notEqual(fpBefore, fpAfter)
    assert.equal(fpFeishuBefore, fpFeishuAfter)

    // Editing any newly covered TOC runtime module (P1-8) invalidates git fingerprint without touching feishu
    for (const relModule of [
      'packages/docs-tooling/src/toc/core/schema.ts',
      'packages/docs-tooling/src/toc/adapters/control-plane-blobs.ts',
      'packages/docs-tooling/src/toc/adapters/git-blobs.ts',
      'packages/docs-tooling/src/toc/adapters/page-inventory.ts',
      'scripts/docs-workflow/guides-toc-control-plane.js',
    ]) {
      const fpModBefore = generatorFingerprint({ repositoryRoot: copyRoot, masterSha, guidesTocSource: 'git', site: 'en' })
      const fpFeishuModBefore = generatorFingerprint({ repositoryRoot: copyRoot, masterSha, guidesTocSource: 'feishu', site: 'en' })
      fs.appendFileSync(path.join(copyRoot, relModule), '\n// cache-invalidation-check\n')
      const fpModAfter = generatorFingerprint({ repositoryRoot: copyRoot, masterSha, guidesTocSource: 'git', site: 'en' })
      const fpFeishuModAfter = generatorFingerprint({ repositoryRoot: copyRoot, masterSha, guidesTocSource: 'feishu', site: 'en' })
      assert.notEqual(fpModBefore, fpModAfter, `Editing ${relModule} must invalidate git generator fingerprint`)
      assert.equal(fpFeishuModBefore, fpFeishuModAfter, `Editing ${relModule} must not affect feishu fingerprint`)
    }

    const fingerprint = (site, guidesTocSource) => generatorFingerprint({ repositoryRoot: copyRoot, masterSha, site, guidesTocSource })
    for (const module of [
      'packages/docs-tooling/src/localized-docs/core/config.ts',
      'packages/docs-tooling/src/localized-docs/core/publish.ts',
      'packages/docs-tooling/src/localized-docs/core/legacy-publish.ts',
      'packages/docs-tooling/src/localized-docs/adapters/handoff/fetch-build.ts',
      'packages/docs-tooling/src/localized-docs/adapters/handoff/routing.ts',
    ]) {
      const gitZh = fingerprint('zh-CN', 'git')
      const feishuZh = fingerprint('zh-CN', 'feishu')
      const gitEn = fingerprint('en', 'git')
      fs.appendFileSync(path.join(copyRoot, module), '\n// changed localized targets\n')
      assert.notEqual(fingerprint('zh-CN', 'git'), gitZh, module)
      assert.notEqual(fingerprint('zh-CN', 'feishu'), feishuZh, module)
      assert.equal(fingerprint('en', 'git'), gitEn, module)
    }

    const gitZh = fingerprint('zh-CN', 'git')
    const feishuZh = fingerprint('zh-CN', 'feishu')
    fs.appendFileSync(path.join(copyRoot, 'packages/docs-tooling/src/toc/adapters/git-blobs.ts'), '\n// batch decoder\n')
    assert.notEqual(fingerprint('zh-CN', 'git'), gitZh)
    assert.notEqual(fingerprint('zh-CN', 'feishu'), feishuZh)
  } finally {
    fs.rmSync(copyRoot, { recursive: true, force: true })
  }
})

test('generate-guides-sidebars CLI resolves staged MDX titles for shared-docs omitting metadata.title (P0-2)', () => {
  const workspace = makeTempDir('toc-sidebar-cli-ws-')
  const baseline = makeTempDir('toc-sidebar-cli-base-')
  try {
    writeTree(workspace, {
      'toc/en/guides/index.yaml': 'sections:\n  - { group: Development, file: development.yaml, key: category:tutorials/development }\n',
      'toc/en/guides/development.yaml': 'pages:\n  - bm25-function\n',
      'shared-docs/guides/pages/bm25-function/page.yaml': [
        'schema_version: 1',
        'source: { file: site/en/userGuide/bm25.md }',
        'publish:',
        '  - { manual: guides, path: tutorials/development/bm25-function }',
        '  - { manual: guides-byoc, path: tutorials/development/bm25-function }',
        '',
      ].join('\n'),
      'tmp/docs-tooling/en/guides/content/en/guides/tutorials/development/bm25-function.mdx': [
        '---',
        'title: "BM25 Full-Text Search | Zilliz Cloud"',
        'slug: /bm25-function',
        '---',
        '# BM25 Full-Text Search',
        '',
      ].join('\n'),
      'packages/docs-tooling/src/lark/meta/media-cache/guides.json': '{}\n',
    })

    const cliScript = path.join(repoRoot, 'scripts/docs-workflow/generate-guides-sidebars.js')
    const run = spawnSync(
      process.execPath,
      [
        cliScript,
        '--media-manifest', 'packages/docs-tooling/src/lark/meta/media-cache/guides.json',
      ],
      {
        cwd: workspace,
        env: cleanLarkEnv({
          ZDOC_SITE: 'en',
          GUIDES_TOC_SOURCE: 'git',
          DOCS_TOOLING_BASELINE_ROOT: baseline,
          DOCS_TOOLING_STAGED_ROOT: path.join(workspace, 'tmp/docs-tooling'),
        }),
        encoding: 'utf8',
      },
    )
    assert.equal(run.status, 0, run.stderr)
    const saasPath = path.join(workspace, 'tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js')
    delete require.cache[require.resolve(saasPath)]
    const saasSidebar = require(saasPath)
    assert.equal(saasSidebar[0].items[0].label, 'BM25 Full-Text Search')
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
    fs.rmSync(baseline, { recursive: true, force: true })
  }
})
