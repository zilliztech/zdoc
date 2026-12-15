'use strict'

const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const { execFileSync, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const repoRoot = path.resolve(__dirname, '../..')
const { loadTypeScript } = require('../lib/load-typescript')
const controlPlane = require('./guides-toc-control-plane')
const { generateGuidesSidebars } = require('./generate-guides-sidebars')
const { generateSharedSources } = require('./guides-shared-sources')
const { stageSharedOutputs } = require('./guides-shared-publication')
const sharedPub = require('./guides-shared-publication')
const cloudSources = require('./guides-cloud-sources')
const localizedSources = require('./guides-localized-sources')
const { buildGuidesTableMatrix } = require('./guides-tables')
const { validateGuidesRenderReadiness } = require('./guides-render-readiness')
const {
  assemblyDecisionSha256,
  decideAssembly,
  generatorFingerprint,
  writeCommittedDescriptor,
} = require('./guides-assembly-identity')
const { validateGuidesSourceSite, sourceContractConfig } = require('../validate-guides-source-contract')
const { validateGuidesSite } = require('../validate-guides-coverage')
const { validateGeneratedSidebarsForSite } = require('../validate-generated-sidebars')
const { buildPluginTranslations } = require('./generate-ja-sidebar-labels')
const { parseNginxLocations, findNginxGateCollisions } = require('../../deploy/contracts/nginx-gate-guards')

const { buildEnglishGuidesSidebars } = loadTypeScript(
  path.join(repoRoot, 'packages/site-config/src/sidebars/en/guides-layout.ts'),
)
const { buildChineseGuidesSidebars } = loadTypeScript(
  path.join(repoRoot, 'packages/site-config/src/sidebars/zh-CN/guides-layout.ts'),
)
const { toDocusaurusSidebar } = loadTypeScript(
  path.join(repoRoot, 'packages/site-config/src/sidebars/runtime.ts'),
)
const { executePublicationGroup, serializeSourcePublicationManifest } = loadTypeScript(
  path.join(repoRoot, 'packages/docs-tooling/src/workflows/run.ts'),
)

const timeout = 120000

const REAL_SHARED_GUIDES_FILES = [
  'config/guides/en/Variables.json',
  'config/guides/en/product-names.yaml',
  'config/guides/zh-CN/Variables.json',
  'config/guides/zh-CN/product-names.yaml',
]

function makeTempDir(t, prefix) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

function writeRel(root, relPath, contents) {
  const abs = path.join(root, relPath)
  fs.mkdirSync(path.dirname(abs), { recursive: true })
  fs.writeFileSync(abs, contents, 'utf8')
  return abs
}

function cleanLarkEnv(extra = {}) {
  const env = { ...process.env, ...extra }
  delete env.APP_ID
  delete env.APP_SECRET
  delete env.SPACE_ID
  delete env.FEISHU_HOST
  delete env.FEISHU_WEB_HOST
  delete env.FIGMA_API_KEY
  delete env.MODEL_API_KEY
  return env
}

function git(cwd, ...args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: cleanLarkEnv({
      GIT_AUTHOR_NAME: 'Replay Bot',
      GIT_AUTHOR_EMAIL: 'replay@example.com',
      GIT_COMMITTER_NAME: 'Replay Bot',
      GIT_COMMITTER_EMAIL: 'replay@example.com',
      GIT_TERMINAL_PROMPT: '0',
    }),
  }).trim()
}

function commitAll(cwd, message) {
  git(cwd, 'add', '-A')
  git(cwd, 'commit', '--allow-empty', '-m', message)
  return git(cwd, 'rev-parse', 'HEAD')
}

function seedLocalMilvusUpstream(t, baseDir, files) {
  const workDir = path.join(baseDir, 'milvus-upstream-work')
  const bareDir = path.join(baseDir, 'milvus-upstream.git')
  const checkoutDir = path.join(baseDir, 'milvus-upstream-checkout')
  fs.mkdirSync(workDir, { recursive: true })
  git(workDir, 'init', '-b', 'v3.0.x')
  for (const [rel, content] of Object.entries(files)) {
    writeRel(workDir, rel, content)
  }
  const commit = commitAll(workDir, 'seed milvus upstream docs')
  git(baseDir, 'clone', '--bare', workDir, bareDir)
  git(baseDir, 'clone', '--branch', 'v3.0.x', bareDir, checkoutDir)
  return { bareDir, workDir: checkoutDir, commit }
}

function copyRealConfigAssets(targetRoot) {
  for (const rel of REAL_SHARED_GUIDES_FILES) {
    const src = path.join(repoRoot, rel)
    if (fs.existsSync(src)) {
      const dst = path.join(targetRoot, rel)
      fs.mkdirSync(path.dirname(dst), { recursive: true })
      fs.copyFileSync(src, dst)
    }
  }
  // Copy generator fingerprint allowlist files so guides-assembly-identity can hash real workspace files
  const identitySrc = fs.readFileSync(path.join(repoRoot, 'scripts/docs-workflow/guides-assembly-identity.js'), 'utf8')
  const relPaths = [...identitySrc.matchAll(/'((?:config|packages|scripts|sidebar-overrides)\/[^']+)'/g)].map(m => m[1])
  for (const rel of new Set(relPaths)) {
    const src = path.join(repoRoot, rel)
    if (!fs.existsSync(src) || !fs.statSync(src).isFile()) continue
    const dst = path.join(targetRoot, rel)
    fs.mkdirSync(path.dirname(dst), { recursive: true })
    fs.copyFileSync(src, dst)
  }
}

function createIsolatedReplayFixture(t, { upstreamFiles, masterFiles, devFiles = {} }) {
  const root = makeTempDir(t, 'replay-git-toc-')
  const remoteGit = path.join(root, 'remote.git')
  const masterRoot = path.join(root, 'master')
  const devRoot = path.join(root, 'dev')
  const upstream = seedLocalMilvusUpstream(t, root, upstreamFiles)

  fs.mkdirSync(remoteGit, { recursive: true })
  git(remoteGit, 'init', '--bare')

  fs.mkdirSync(masterRoot, { recursive: true })
  git(masterRoot, 'init', '-b', 'master')
  git(masterRoot, 'remote', 'add', 'replay', remoteGit)
  copyRealConfigAssets(masterRoot)

  writeRel(masterRoot, 'shared-docs/guides/source.yaml', [
    'schema_version: 1',
    'repository: https://github.com/milvus-io/milvus-docs',
    'track: v3.0.x',
    '',
  ].join('\n'))
  writeRel(masterRoot, 'shared-docs/guides/links.yaml', '{}\n')
  const realTabs = path.join(repoRoot, 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml')
  if (fs.existsSync(realTabs)) {
    writeRel(masterRoot, 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml', fs.readFileSync(realTabs, 'utf8'))
  }

  for (const [rel, content] of Object.entries(masterFiles)) {
    writeRel(masterRoot, rel, content.replaceAll('__UPSTREAM_SHA__', upstream.commit))
  }
  const masterCommit = commitAll(masterRoot, 'seed master git-toc fixture')
  git(masterRoot, 'push', 'replay', 'master')

  fs.mkdirSync(devRoot, { recursive: true })
  git(devRoot, 'init', '-b', 'dev')
  git(devRoot, 'remote', 'add', 'replay', remoteGit)
  writeRel(devRoot, 'content/en/guides/tutorials/home.md', '---\ntitle: Home\n---\n# Home\n')
  writeRel(devRoot, 'content/en/byoc/tutorials/.gitkeep', '')
  writeRel(devRoot, 'content/zh-CN/guides/tutorials/home.md', '---\ntitle: 首页\n---\n# 首页\n')
  writeRel(devRoot, 'content/zh-CN/byoc/tutorials/.gitkeep', '')
  writeRel(devRoot, 'generated/en/sidebars/guides.sidebar.js', 'module.exports = []\n')
  writeRel(devRoot, 'generated/en/sidebars/guides-byoc.sidebar.js', 'module.exports = []\n')
  writeRel(devRoot, 'generated/zh-CN/sidebars/guides.sidebar.js', 'module.exports = []\n')
  writeRel(devRoot, 'generated/zh-CN/sidebars/guides-byoc.sidebar.js', 'module.exports = []\n')
  writeRel(devRoot, 'generated/zh-CN/sidebars/tools.sidebar.js', 'module.exports = []\n')
  writeRel(
    devRoot,
    'generated/zh-CN/manifests/guides-source-publication.json',
    serializeSourcePublicationManifest(
      [
        'generated/zh-CN/sidebars/guides.sidebar.js',
        'generated/zh-CN/sidebars/guides-byoc.sidebar.js',
        'generated/zh-CN/sidebars/tools.sidebar.js',
      ],
      { repositoryRoot: devRoot },
    ),
  )
  for (const [rel, content] of Object.entries(devFiles)) {
    writeRel(devRoot, rel, content.replaceAll('__UPSTREAM_SHA__', upstream.commit))
  }
  const devCommit = commitAll(devRoot, 'seed dev baseline fixture')
  git(devRoot, 'push', 'replay', 'dev')

  return {
    root,
    remoteGit,
    masterRoot,
    devRoot,
    upstream,
    masterCommit,
    devCommit,
  }
}

function createWorkspaceClone(root, name, fx) {
  const ws = path.join(root, name)
  fs.rmSync(ws, { recursive: true, force: true })
  git(root, 'clone', '--branch', 'master', fx.remoteGit, ws)
  git(ws, 'checkout', '--detach', fx.masterCommit)
  // Seed baseline dev files into workspace (mirroring restore-generated-state.sh)
  for (const dir of ['content', 'generated', 'packages/docs-tooling/src/lark/meta']) {
    const src = path.join(fx.devRoot, dir)
    if (fs.existsSync(src)) {
      const dst = path.join(ws, dir)
      fs.mkdirSync(path.dirname(dst), { recursive: true })
      fs.cpSync(src, dst, { recursive: true })
    }
  }
  return ws
}

async function runFullPureGitSiteRound({ fx, site, runId, workspaceName }) {
  const workspace = createWorkspaceClone(fx.root, workspaceName, fx)
  const isZh = site === 'zh-CN'
  const rootToken = isZh ? 'XyeFwdx6kiK9A6kq3yIcLNdEnDd' : 'Tg6mwbRGDitPQ3kLUQzc44I7nth'
  const sourceDirRel = isZh
    ? 'packages/docs-tooling/src/lark/meta/sources/guides-zh-CN'
    : 'packages/docs-tooling/src/lark/meta/sources/guides'
  const snapshotRel = 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json'
  const planRel = `packages/docs-tooling/src/lark/meta/reports/guides-${site}-incremental-fetch-plan.json`
  const mediaManifestRel = isZh
    ? 'packages/docs-tooling/src/lark/meta/media-cache/guides-zh-CN.json'
    : 'packages/docs-tooling/src/lark/meta/media-cache/guides.json'
  const prepPath = path.join(workspace, 'tmp/guides-shared-preparation.json')

  // 1. Synthesize fetch inputs purely from Git TOC (0 Lark API calls, no Lark env vars)
  const synth = await controlPlane.synthesizeFetchInputs({
    site,
    workspace,
    baselineRoot: fx.devRoot,
    masterSha: fx.masterCommit,
    devBaselineSha: fx.devCommit,
    sourceDir: sourceDirRel,
    rootToken,
    snapshotCandidatePath: snapshotRel,
    incrementalPlanPath: planRel,
    sharedPreparationPath: isZh ? null : prepPath,
  })
  const snapshotPath = path.join(workspace, snapshotRel)
  const planPath = path.join(workspace, planRel)
  const candidateSnapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'))
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'))

  // Assert table_count === 0 even if forceFull were requested
  const tableMatrix = buildGuidesTableMatrix({ site, plan, snapshot: candidateSnapshot, forceFull: true })
  assert.deepEqual(tableMatrix, [])

  // 2. Generate shared / cloud / localized page bundles purely from Git
  let sharedBundle = null
  let cloudBundle = null
  let localizedBundle = null

  if (site === 'en') {
    if (fs.existsSync(prepPath)) {
      const preparation = JSON.parse(fs.readFileSync(prepPath, 'utf8'))
      const scratch = path.join(workspace, 'tmp/shared-scratch')
      fs.mkdirSync(scratch, { recursive: true })
      sharedBundle = await generateSharedSources({
        preparation,
        upstreamStatus: {
          schema_version: 1,
          status: 'ready',
          repository: 'https://github.com/milvus-io/milvus-docs.git',
          track: 'v3.0.x',
        },
        repositoryRoot: workspace,
        baselineRoot: fx.devRoot,
        repo: fx.upstream.workDir,
        sourceDir: path.join(workspace, sourceDirRel),
        candidate: candidateSnapshot,
        plan,
        rootToken,
        out: path.join(workspace, 'tmp/docs-tooling/en/shared-pages/guides'),
        scratch,
        runId,
        imageTimeout: 30,
        imageBaseUrl: 'https://assets.zilliz.com',
        group: 'guides',
      }, { assertToolIdentity: () => {} })
      fs.writeFileSync(snapshotPath, `${JSON.stringify(candidateSnapshot, null, 2)}\n`)
      fs.writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`)
    }
    cloudBundle = await cloudSources.generateCloudSources({
      workspace,
      baselineRoot: fx.devRoot,
      masterSha: fx.masterCommit,
      devBaselineSha: fx.devCommit,
      snapshotPath,
      outDir: path.join(workspace, 'tmp/docs-tooling/en/cloud-pages/guides'),
      runId,
    })
  } else {
    const prevImageBed = process.env.IMAGE_BED_URL
    process.env.IMAGE_BED_URL = 'https://zdoc-images.zilliz.com.cn'
    try {
      await localizedSources.main([
        '--operation', 'generate',
        '--workspace', workspace,
        '--baseline', fx.devRoot,
        '--master-sha', fx.masterCommit,
        '--dev-baseline-sha', fx.devCommit,
        '--snapshot', snapshotPath,
        '--out', path.join(workspace, 'tmp/docs-tooling/zh-CN/localized-pages/guides'),
        '--run-id', runId,
      ])
    } finally {
      if (prevImageBed === undefined) delete process.env.IMAGE_BED_URL
      else process.env.IMAGE_BED_URL = prevImageBed
    }
    localizedBundle = localizedSources.loadLocalizedBundle(
      path.join(workspace, 'tmp/docs-tooling/zh-CN/localized-pages/guides'),
      { masterSha: fx.masterCommit, devBaselineSha: fx.devCommit },
    )
  }

  // Write empty valid media manifest (0 Feishu records -> 0 media refs)
  writeRel(workspace, mediaManifestRel, `${JSON.stringify({ schemaVersion: 1, entries: [] }, null, 2)}\n`)

  // 3. Render readiness check (validates assertSourceCompleteness against virtual root stub + handoff bundles)
  const readiness = validateGuidesRenderReadiness({
    workspace,
    site,
    snapshotPath,
  })
  assert.equal(readiness.complete, true)

  // 4. Seed canonical publication stages from immutable baseline
  const prevCwd = process.cwd()
  process.chdir(workspace)
  try {
    await executePublicationGroup(
      { site, group: 'guides', stage: 'fetch' },
      {
        repositoryRoot: workspace,
        environment: cleanLarkEnv({
          ZDOC_SITE: site,
          DOCS_TOOLING_GUIDES_STAGE: 'baseline',
          DOCS_TOOLING_BASELINE_ROOT: fx.devRoot,
        }),
      },
    )

    // 5. Stage shared, cloud, and localized outputs BEFORE sidebar generation (matches _assemble-guides.yml P0-2 order)
    let sharedStaged = null
    let cloudStaged = null
    let localizedStaged = null
    if (site === 'en') {
      sharedStaged = stageSharedOutputs({
        workspace,
        masterSha: fx.masterCommit,
        devBaselineSha: fx.devCommit,
      })
      cloudStaged = cloudSources.stageCloudOutputs({
        workspace,
        masterSha: fx.masterCommit,
        devBaselineSha: fx.devCommit,
      })
    } else {
      localizedStaged = localizedSources.stageLocalizedOutputs({
        workspace,
        masterSha: fx.masterCommit,
        devBaselineSha: fx.devCommit,
      })
    }

    // 6. Generate combined sidebars offline via the ACTUAL generate-guides-sidebars.js CLI entrypoint (P0-2)
    const sidebarCli = spawnSync(
      process.execPath,
      [
        path.join(repoRoot, 'scripts/docs-workflow/generate-guides-sidebars.js'),
        '--media-manifest', mediaManifestRel,
      ],
      {
        cwd: workspace,
        env: cleanLarkEnv({
          ZDOC_SITE: site,
          GUIDES_TOC_SOURCE: 'git',
          DOCS_TOOLING_BASELINE_ROOT: fx.devRoot,
          DOCS_TOOLING_STAGED_ROOT: 'tmp/docs-tooling',
          DOCS_TOOLING_SHARED_MASTER_SHA: fx.masterCommit,
          DOCS_TOOLING_SHARED_DEV_SHA: fx.devCommit,
        }),
        encoding: 'utf8',
      },
    )
    assert.equal(sidebarCli.status, 0, `generate-guides-sidebars CLI failed: ${sidebarCli.stderr}\n${sidebarCli.stdout}`)

    // 7. Validate and publish assembled stage through docs-tooling
    const zhValidatorDep = site === 'zh-CN'
      ? { aliyunOssValidator: { validatePublication: async () => undefined } }
      : {}
    await executePublicationGroup(
      { site, group: 'guides', stage: 'validate' },
      {
        repositoryRoot: workspace,
        ...zhValidatorDep,
        environment: cleanLarkEnv({
          ZDOC_SITE: site,
          DOCS_TOOLING_GUIDES_STAGE: 'assembled',
        }),
      },
    )
    await executePublicationGroup(
      { site, group: 'guides', stage: 'publish' },
      {
        repositoryRoot: workspace,
        ...zhValidatorDep,
        environment: cleanLarkEnv({
          ZDOC_SITE: site,
          DOCS_TOOLING_GUIDES_STAGE: 'assembled',
        }),
      },
    )

    // 8. Finalize receipts, active registries, and effective snapshot
    const finalizeSnapshotRel = snapshotRel
    if (site === 'en') {
      if (fs.existsSync(path.join(workspace, 'tmp/docs-tooling/en/shared-pages/guides'))) {
        await sharedPub.main([
          '--operation', 'finalize',
          '--workspace', workspace,
          '--candidate', snapshotRel,
          '--master-sha', fx.masterCommit,
          '--dev-baseline-sha', fx.devCommit,
        ])
      }
      cloudSources.finalizeCloudPublication({
        workspace,
        candidatePath: snapshotPath,
        masterSha: fx.masterCommit,
        devBaselineSha: fx.devCommit,
      })
    } else {
      await localizedSources.main([
        '--operation', 'finalize',
        '--workspace', workspace,
        '--candidate', snapshotPath,
        '--master-sha', fx.masterCommit,
        '--dev-baseline-sha', fx.devCommit,
      ])
    }

    // 9. Validate source contract, coverage, and generated sidebars
    const effectivePath = path.join(workspace, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-effective.json')
    const validationSnapshotPath = fs.existsSync(effectivePath) ? effectivePath : snapshotPath
    const contractConfig = {
      ...sourceContractConfig(site),
      snapshotPath: validationSnapshotPath,
    }
    const contractResults = validateGuidesSourceSite({
      site,
      config: contractConfig,
      loadSidebar(file) {
        const resolved = path.resolve(file)
        delete require.cache[resolved]
        return require(resolved)
      },
    })
    const coverageResults = validateGuidesSite({
      site,
      loadSidebar(file) {
        const resolved = path.resolve(file)
        delete require.cache[resolved]
        return require(resolved)
      },
    })
    const sidebarValidation = validateGeneratedSidebarsForSite({ site, cwd: workspace })

    return {
      workspace,
      synth,
      sharedBundle,
      cloudBundle,
      localizedBundle,
      sharedStaged,
      cloudStaged,
      localizedStaged,
      snapshotPath,
      validationSnapshotPath,
      planPath,
      contractResults,
      coverageResults,
      sidebarValidation,
      finalizeSnapshotRel,
    }
  } finally {
    process.chdir(prevCwd)
  }
}

test('[TOC-WP3a-1] Full EN and zh-CN pure-Git TOC assembly runs end-to-end with zero Lark calls, valid sidebars, site-config, and JA labels', { timeout }, async t => {
  const fx = createIsolatedReplayFixture(t, {
    upstreamFiles: {
      'site/en/userGuide/shared-intro.md': [
        '---',
        'id: shared-intro.md',
        'title: Shared Intro',
        'summary: Introduction shared from upstream docs.',
        '---',
        '',
        '# Shared Intro',
        '',
        'Vector database introduction for shared pages.',
        '',
      ].join('\n'),
    },
    masterFiles: {
      // EN TOC
      'toc/en/guides/index.yaml': [
        'sections:',
        '  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }',
        '  - { group: Manage, file: management.yaml, key: category:tutorials/management }',
        'extra_sidebars:',
        '  releasesSidebar:',
        '    file: releases.yaml',
        '    key: category:tutorials/get-started/release-notes',
        '    label: Release notes',
        '    targets: [saas]',
        '',
      ].join('\n'),
      'toc/en/guides/get-started.yaml': [
        'pages:',
        '  - shared-intro',
        '  - cloud-guide',
        '  - { page: narrowed-cloud, targets: [saas] }',
        '  - { label: Release notes, link: /docs/changelogs, key: link:tutorials/get-started/release-notes }',
        '',
      ].join('\n'),
      'toc/en/guides/management.yaml': [
        'pages:',
        '  - page: byoc-only-cloud',
        '    targets: [paas]',
        '',
      ].join('\n'),
      'toc/en/guides/releases.yaml': [
        'pages:',
        '  - release-notes-2604',
        '',
      ].join('\n'),
      // EN shared-docs
      'shared-docs/guides/pages/shared-intro/page.yaml': [
        'schema_version: 1',
        'source:',
        '  file: site/en/userGuide/shared-intro.md',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/shared-intro',
        '  - manual: guides-byoc',
        '    path: tutorials/get-started/shared-intro',
        '',
      ].join('\n'),
      'shared-docs/guides/pages/shared-intro/lock.yaml': [
        'schema_version: 1',
        'current: __UPSTREAM_SHA__',
        'next: __UPSTREAM_SHA__',
        '',
      ].join('\n'),
      // EN cloud-docs
      'cloud-docs/guides/pages/cloud-guide/page.yaml': [
        'schema_version: 1',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/cloud-guide',
        '  - manual: guides-byoc',
        '    path: tutorials/get-started/cloud-guide',
        '',
      ].join('\n'),
      'cloud-docs/guides/pages/cloud-guide/source.md': '---\ntitle: Cloud Guide\nsummary: Pure Git cloud guide.\n---\n# Cloud Guide\n\nPure Git authored cloud content.\n',
      // Dual-manual cloud-docs page narrowed by TOC targets: [saas] (P1-6)
      'cloud-docs/guides/pages/narrowed-cloud/page.yaml': [
        'schema_version: 1',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/narrowed-cloud',
        '  - manual: guides-byoc',
        '    path: tutorials/get-started/narrowed-cloud',
        '',
      ].join('\n'),
      'cloud-docs/guides/pages/narrowed-cloud/source.md': '---\ntitle: Narrowed Cloud\nsummary: Narrowed by TOC to SaaS only.\n---\n# Narrowed Cloud\n\nSaaS only via TOC.\n',
      'cloud-docs/guides/pages/byoc-only-cloud/page.yaml': [
        'schema_version: 1',
        'publish:',
        '  - manual: guides-byoc',
        '    path: tutorials/management/byoc-only-cloud',
        '',
      ].join('\n'),
      'cloud-docs/guides/pages/byoc-only-cloud/source.md': '---\ntitle: BYOC Only Cloud\nsummary: BYOC only.\n---\n# BYOC Only Cloud\n\nBYOC specific guide.\n',
      'cloud-docs/guides/pages/release-notes-2604/page.yaml': [
        'schema_version: 1',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/release-notes/release-notes-2604',
        '',
      ].join('\n'),
      'cloud-docs/guides/pages/release-notes-2604/source.md': '---\ntitle: April 2026\nsummary: April 2026 release notes.\n---\n# April 2026\n\nRelease notes body.\n',
      // zh-CN TOC (place Tools at author-declared index 1 to prove runtime preserves YAML order!)
      'toc/zh-CN/guides/index.yaml': [
        'sections:',
        '  - { group: 从这里开始, file: get-started.yaml, key: category:tutorials/get-started }',
        '  - { group: 工具, file: tools.yaml, key: category:tutorials/tools }',
        '  - { group: 运维指南, file: management.yaml, key: category:tutorials/management }',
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
        '  - zh-single-output',
        '  - { label: 版本说明书, link: /docs/changelogs, key: link:tutorials/get-started/release-notes }',
        '',
      ].join('\n'),
      'toc/zh-CN/guides/tools.yaml': [
        'pages:',
        '  - terraform-provider',
        '',
      ].join('\n'),
      'toc/zh-CN/guides/management.yaml': [
        'pages:',
        '  - page: byoc-zh-only',
        '    targets: [paas]',
        '',
      ].join('\n'),
      'toc/zh-CN/guides/releases.yaml': [
        'pages:',
        '  - release-notes-2604',
        '',
      ].join('\n'),
      // zh-CN localized-docs
      'localized-docs/zh-CN/guides/pages/quick-start/page.yaml': [
        'schema_version: 1',
        'mode: incremental',
        'en_source:',
        '  manual: guides',
        '  cloud_page: cloud-guide',
        'sync_policy: independent',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/quick-start',
        '  - manual: guides-byoc',
        '    path: tutorials/get-started/quick-start',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/quick-start/source.md': '---\ntitle: 快速开始\nsummary: 中文快速开始。\n---\n# 快速开始\n\n中文内容。\n',
      // Single-output zh-CN localized-docs page omitting explicit `publish:` (P0-3)
      'localized-docs/zh-CN/guides/pages/zh-single-output/page.yaml': [
        'schema_version: 1',
        'mode: zh_only',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/zh-single-output/source.md': '---\ntitle: 单输出中文页\nsummary: 无显式 publish 数组。\n---\n# 单输出中文页\n\n单输出页面正文。\n',
      'localized-docs/zh-CN/guides/pages/terraform-provider/page.yaml': [
        'schema_version: 1',
        'mode: incremental',
        'en_source:',
        '  manual: guides',
        '  cloud_page: cloud-guide',
        'sync_policy: independent',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/tools/terraform-provider',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/terraform-provider/source.md': '---\ntitle: Terraform Provider\nsummary: 工具页面。\n---\n# Terraform Provider\n\n中文工具页面。\n',
      'localized-docs/zh-CN/guides/pages/byoc-zh-only/page.yaml': [
        'schema_version: 1',
        'mode: incremental',
        'en_source:',
        '  manual: guides-byoc',
        '  cloud_page: byoc-only-cloud',
        'sync_policy: independent',
        'publish:',
        '  - manual: guides-byoc',
        '    path: tutorials/management/byoc-zh-only',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/byoc-zh-only/source.md': '---\ntitle: BYOC 专属指南\nsummary: 仅 BYOC。\n---\n# BYOC 专属指南\n\n仅 BYOC 中文内容。\n',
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
      'localized-docs/zh-CN/guides/pages/release-notes-2604/source.md': '---\ntitle: 2026年4月\nsummary: 版本说明书。\n---\n# 2026年4月\n\n版本说明正文。\n',
    },
  })

  // --- EN pure-Git assembly ---
  const en = await runFullPureGitSiteRound({ fx, site: 'en', runId: '1001', workspaceName: 'ws-en' })
  assert.equal(en.sharedBundle.outcomes.find(o => o.page === 'shared-intro')?.status, 'success')
  assert.equal(en.cloudBundle.bundle.outcomes.length, 4)
  assert.ok(fs.existsSync(path.join(en.workspace, 'content/en/guides/tutorials/get-started/shared-intro.mdx')))
  assert.ok(fs.existsSync(path.join(en.workspace, 'content/en/byoc/tutorials/get-started/shared-intro.mdx')))
  assert.ok(fs.existsSync(path.join(en.workspace, 'content/en/guides/tutorials/get-started/cloud-guide.md')))
  // P1-6: narrowed-cloud declared both manuals in page.yaml, but TOC narrowed it to [saas] -> no unreferenced BYOC file!
  assert.ok(fs.existsSync(path.join(en.workspace, 'content/en/guides/tutorials/get-started/narrowed-cloud.md')))
  assert.equal(fs.existsSync(path.join(en.workspace, 'content/en/byoc/tutorials/get-started/narrowed-cloud.md')), false)
  assert.ok(fs.existsSync(path.join(en.workspace, 'content/en/byoc/tutorials/management/byoc-only-cloud.md')))
  assert.ok(fs.existsSync(path.join(en.workspace, 'content/en/guides/tutorials/get-started/release-notes/release-notes-2604.md')))
  assert.ok(fs.existsSync(path.join(en.workspace, 'generated/en/sidebars/guides.sidebar.js')))
  assert.ok(fs.existsSync(path.join(en.workspace, 'generated/en/sidebars/guides-byoc.sidebar.js')))
  assert.ok(fs.existsSync(path.join(en.workspace, 'generated/en/sidebars/releases.sidebar.js')))

  // Verify EN runtime site-config & JA sidebar label generation parity
  const enGuidesRaw = require(path.join(en.workspace, 'generated/en/sidebars/guides.sidebar.js'))
  const enByocRaw = require(path.join(en.workspace, 'generated/en/sidebars/guides-byoc.sidebar.js'))
  const enReleasesRaw = require(path.join(en.workspace, 'generated/en/sidebars/releases.sidebar.js'))
  // P0-2: shared-intro omitted metadata.title and had no source.md -> CLI sidebar must resolve rendered MDX title, NOT slug!
  const sharedSidebarEntry = enGuidesRaw[0].items.find(item => item.id === 'tutorials/get-started/shared-intro')
  assert.equal(sharedSidebarEntry?.label, 'Shared Intro')
  const enRuntime = buildEnglishGuidesSidebars(enGuidesRaw, enReleasesRaw)
  assert.equal(enRuntime.releasesSidebar.length, 1)
  assert.equal(enRuntime.releasesSidebar[0].id, 'tutorials/get-started/release-notes/release-notes-2604')
  const enByocRuntime = toDocusaurusSidebar(enByocRaw)
  assert.equal(enByocRuntime.length, 2)

  // Test generate-ja-sidebar-labels dictionary mapping against emitted EN categories & links
  const jaLabels = {
    'category:tutorials/get-started': 'スタートガイド',
    'category:tutorials/management': '管理',
    'link:tutorials/get-started/release-notes': 'リリースノート',
  }
  const jaGuides = buildPluginTranslations(enRuntime, jaLabels, 'guides')
  const jaByoc = buildPluginTranslations({ default: enByocRuntime }, jaLabels, 'guides-byoc')
  assert.deepEqual(jaGuides.missing, [])
  assert.deepEqual(jaByoc.missing, [])
  assert.equal(jaGuides.entries['sidebar.default.category.category:tutorials/get-started'].message, 'スタートガイド')
  assert.equal(jaGuides.entries['sidebar.default.link.link:tutorials/get-started/release-notes'].message, 'リリースノート')

  // --- zh-CN pure-Git assembly ---
  const zh = await runFullPureGitSiteRound({ fx, site: 'zh-CN', runId: '1002', workspaceName: 'ws-zh' })
  assert.equal(zh.localizedBundle.bundle.outcomes.length, 5)
  assert.ok(fs.existsSync(path.join(zh.workspace, 'content/zh-CN/guides/tutorials/get-started/quick-start.md')))
  // P0-3: single-output zh-CN localized-docs page (no explicit `publish:`) was staged & published cleanly!
  assert.ok(
    zh.localizedStaged.staged.includes('tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/zh-single-output.md'),
    `Expected single-output zh-CN page in staged list: ${JSON.stringify(zh.localizedStaged.staged)}`,
  )
  assert.ok(fs.existsSync(path.join(zh.workspace, 'content/zh-CN/guides/tutorials/zh-single-output.md')))
  assert.ok(fs.existsSync(path.join(zh.workspace, 'content/zh-CN/guides/tutorials/tools/terraform-provider.md')))
  assert.ok(fs.existsSync(path.join(zh.workspace, 'content/zh-CN/byoc/tutorials/management/byoc-zh-only.md')))
  assert.ok(fs.existsSync(path.join(zh.workspace, 'generated/zh-CN/sidebars/guides.sidebar.js')))
  assert.ok(fs.existsSync(path.join(zh.workspace, 'generated/zh-CN/sidebars/guides-byoc.sidebar.js')))
  assert.ok(fs.existsSync(path.join(zh.workspace, 'generated/zh-CN/sidebars/releases.sidebar.js')))
  assert.ok(fs.existsSync(path.join(zh.workspace, 'generated/zh-CN/sidebars/tools.sidebar.js')))

  // P2-2: navigation_records localized_page identity stays in sync with records
  const zhEffective = JSON.parse(fs.readFileSync(zh.validationSnapshotPath, 'utf8'))
  const zhQuickRec = zhEffective.records.find(r => r.slug === 'quick-start')
  const zhQuickNav = zhEffective.navigation_records.find(r => r.slug === 'quick-start')
  assert.ok(zhQuickRec?.localized_page?.inputs_sha256)
  assert.equal(zhQuickNav?.localized_page?.inputs_sha256, zhQuickRec.localized_page.inputs_sha256)

  // Verify zh-CN runtime preserves YAML-declared Tools position (index 1, NOT hardcoded index 4!)
  const zhGuidesRaw = require(path.join(zh.workspace, 'generated/zh-CN/sidebars/guides.sidebar.js'))
  const zhToolsRaw = require(path.join(zh.workspace, 'generated/zh-CN/sidebars/tools.sidebar.js'))
  const zhReleasesRaw = require(path.join(zh.workspace, 'generated/zh-CN/sidebars/releases.sidebar.js'))
  const zhRuntime = buildChineseGuidesSidebars(zhGuidesRaw, zhToolsRaw, zhReleasesRaw)
  assert.deepEqual(zhRuntime.default.map(item => item.label), ['从这里开始', '工具'])
  assert.equal(zhRuntime.releasesSidebar[0].id, 'tutorials/get-started/release-notes/release-notes-2604')

  // Verify isolated local bare remote push never touches real origin
  assert.equal(git(fx.devRoot, 'remote', 'get-url', 'replay'), fx.remoteGit)
})

test('[TOC-WP3a-2] Channel lifecycle (current, next, retire-in-next, nav_only) matches expectedChannelRoutes and Nginx gate guards', { timeout }, async t => {
  const fx = createIsolatedReplayFixture(t, {
    upstreamFiles: { 'site/en/userGuide/placeholder.md': '# Placeholder\n' },
    masterFiles: {
      'toc/en/guides/index.yaml': [
        'sections:',
        '  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }',
        '',
      ].join('\n'),
      'toc/en/guides/get-started.yaml': [
        'pages:',
        '  - live-current',
        '  - { page: next-only-page, channel: next }',
        '  - { page: retired-page, channel: retire-in-next }',
        '  - { page: nav-only-keep, channel: retire-in-next, nav_only: true }',
        '',
      ].join('\n'),
      'cloud-docs/guides/pages/live-current/page.yaml': 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/live-current\n',
      'cloud-docs/guides/pages/live-current/source.md': '---\ntitle: Live Current\nsummary: Live.\n---\n# Live Current\n',
      'cloud-docs/guides/pages/next-only-page/page.yaml': 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/next-only-page\n',
      'cloud-docs/guides/pages/next-only-page/source.md': '---\ntitle: Next Only\nsummary: Next.\n---\n# Next Only\n',
      'cloud-docs/guides/pages/retired-page/page.yaml': 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/retired-page\n',
      'cloud-docs/guides/pages/retired-page/source.md': '---\ntitle: Retired Page\nsummary: Retired.\n---\n# Retired Page\n',
      'cloud-docs/guides/pages/nav-only-keep/page.yaml': 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/nav-only-keep\n',
      'cloud-docs/guides/pages/nav-only-keep/source.md': '---\ntitle: Nav Only Keep\nsummary: Keep live.\n---\n# Nav Only Keep\n',
    },
  })

  const en = await runFullPureGitSiteRound({ fx, site: 'en', runId: '2001', workspaceName: 'ws-channels' })

  // Check emitted MDX channel frontmatter
  const nextMdx = fs.readFileSync(path.join(en.workspace, 'content/en/guides/tutorials/get-started/next-only-page.md'), 'utf8')
  const retiredMdx = fs.readFileSync(path.join(en.workspace, 'content/en/guides/tutorials/get-started/retired-page.md'), 'utf8')
  const navOnlyMdx = fs.readFileSync(path.join(en.workspace, 'content/en/guides/tutorials/get-started/nav-only-keep.md'), 'utf8')
  const liveMdx = fs.readFileSync(path.join(en.workspace, 'content/en/guides/tutorials/get-started/live-current.md'), 'utf8')

  assert.match(nextMdx, /^channel:\s*['"]?next['"]?$/m)
  assert.match(retiredMdx, /^channel:\s*['"]?retire-in-next['"]?$/m)
  assert.doesNotMatch(navOnlyMdx, /^channel:\s*['"]?(?:next|retire-in-next)['"]?$/m)
  assert.doesNotMatch(liveMdx, /^channel:\s*['"]?(?:next|retire-in-next)['"]?$/m)

  // Check emitted sidebar customProps.channel & navOnly
  const saasSidebar = require(path.join(en.workspace, 'generated/en/sidebars/guides.sidebar.js'))
  const children = saasSidebar[0].items
  assert.deepEqual(children.find(i => i.id.endsWith('/next-only-page')).customProps, { channel: 'next' })
  assert.deepEqual(children.find(i => i.id.endsWith('/retired-page')).customProps, { channel: 'retire-in-next' })
  assert.deepEqual(children.find(i => i.id.endsWith('/nav-only-keep')).customProps, { channel: 'retire-in-next', navOnly: true })
  assert.equal(children.find(i => i.id.endsWith('/live-current')).customProps, undefined)

  // Check exact parity with expectedChannelRoutes
  assert.deepEqual(en.synth.expectedChannelRoutes.nextRoutes, ['/docs/next-only-page'])
  assert.deepEqual(en.synth.expectedChannelRoutes.retiredRoutes, ['/docs/retired-page'])

  // Nginx gate collision check rejects a conflicting exact redirect and accepts clean nginx.conf
  const cleanNginx = parseNginxLocations('server { location = /docs/unrelated { return 301 /docs/other; } }')
  assert.deepEqual(findNginxGateCollisions(en.synth.expectedChannelRoutes.nextRoutes, cleanNginx.exact), [])
  assert.deepEqual(findNginxGateCollisions(en.synth.expectedChannelRoutes.retiredRoutes, cleanNginx.exact), [])

  const collidingNginx = parseNginxLocations('server { location = /docs/next-only-page { return 301 /docs/live-current; } location = /docs/retired-page/ { return 301 /docs/live-current; } }')
  assert.deepEqual(
    findNginxGateCollisions(en.synth.expectedChannelRoutes.nextRoutes, collidingNginx.exact),
    ['/docs/next-only-page'],
  )
  assert.deepEqual(
    findNginxGateCollisions(en.synth.expectedChannelRoutes.retiredRoutes, collidingNginx.exact),
    ['/docs/retired-page/'],
  )
})

test('[TOC-WP3a-3] Cache identity invalidation on YAML edit & source flip, fail-closed on dev-fallback, and feishu default preserved', { timeout }, async t => {
  const fx = createIsolatedReplayFixture(t, {
    upstreamFiles: { 'site/en/userGuide/placeholder.md': '# Placeholder\n' },
    masterFiles: {
      'toc/en/guides/index.yaml': 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n',
      'toc/en/guides/get-started.yaml': 'pages:\n  - cloud-guide\n',
      'cloud-docs/guides/pages/cloud-guide/page.yaml': 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/cloud-guide\n',
      'cloud-docs/guides/pages/cloud-guide/source.md': '---\ntitle: Cloud Guide\nsummary: Cloud.\n---\n# Cloud Guide\n',
    },
  })

  // Default GUIDES_TOC_SOURCE when unset MUST remain 'feishu'
  const envUnset = cleanLarkEnv()
  delete envUnset.GUIDES_TOC_SOURCE
  assert.equal(controlPlane.resolveGuidesTocSource(envUnset), 'feishu')

  // Run Round 1 and commit generated sidebars + assembly descriptor into dev baseline
  const round1 = await runFullPureGitSiteRound({ fx, site: 'en', runId: '3001', workspaceName: 'ws-cache-1' })
  const descriptorRel = 'packages/docs-tooling/src/lark/meta/assembly/guides.json'
  const candidateSnapshotObj = JSON.parse(fs.readFileSync(round1.snapshotPath, 'utf8'))
  const incrementalPlanObj = JSON.parse(fs.readFileSync(round1.planPath, 'utf8'))
  const decision1 = decideAssembly({
    repositoryRoot: round1.workspace,
    baselineRoot: fx.devRoot,
    candidateSnapshot: candidateSnapshotObj,
    incrementalPlan: incrementalPlanObj,
    baselineDescriptorPath: descriptorRel,
    baselineSaasSidebarPath: 'generated/en/sidebars/guides.sidebar.js',
    baselineByocSidebarPath: 'generated/en/sidebars/guides-byoc.sidebar.js',
    masterSha: fx.masterCommit,
    devBaselineSha: fx.devCommit,
    baselineSourceSha: fx.devCommit,
    tableCount: 0,
    guidesTocSource: 'git',
    site: 'en',
  })
  assert.equal(decision1.mode, 'regenerate')

  const saasSidebarSha256 = crypto.createHash('sha256').update(
    fs.readFileSync(path.join(round1.workspace, 'generated/en/sidebars/guides.sidebar.js')),
  ).digest('hex')
  const byocSidebarSha256 = crypto.createHash('sha256').update(
    fs.readFileSync(path.join(round1.workspace, 'generated/en/sidebars/guides-byoc.sidebar.js')),
  ).digest('hex')
  const releasesSidebarSha256 = crypto.createHash('sha256').update(
    fs.readFileSync(path.join(round1.workspace, 'generated/en/sidebars/releases.sidebar.js')),
  ).digest('hex')
  const descriptor = {
    schemaVersion: 1,
    semanticSourceGraphSha256: decision1.semanticSourceGraphSha256,
    navigationOwnershipSha256: decision1.navigationOwnershipSha256,
    generatorFingerprintSha256: decision1.generatorFingerprintSha256,
    saasSidebarSha256,
    byocSidebarSha256,
    releasesSidebarSha256,
  }
  writeCommittedDescriptor({
    repositoryRoot: round1.workspace,
    decision: decision1,
    descriptor,
    expectedMasterSha: fx.masterCommit,
    expectedDevBaselineSha: fx.devCommit,
    expectedDecisionSha256: assemblyDecisionSha256(decision1),
    outputPath: descriptorRel,
  })

  // Promote generated sidebars + descriptor into devRoot to form exact warm baseline
  for (const rel of [
    'generated/en/sidebars/guides.sidebar.js',
    'generated/en/sidebars/guides-byoc.sidebar.js',
    'generated/en/sidebars/releases.sidebar.js',
    descriptorRel,
  ]) {
    writeRel(fx.devRoot, rel, fs.readFileSync(path.join(round1.workspace, rel), 'utf8'))
  }
  fx.devCommit = commitAll(fx.devRoot, 'commit git-toc sidebars and descriptor')

  // Remove Round 1's old-baseline cloud bundle and evaluate Round 2 against the exact promoted effective snapshot
  fs.rmSync(path.join(round1.workspace, 'tmp/docs-tooling/en/cloud-pages/guides'), { recursive: true, force: true })
  const effectiveSnapshotObj = JSON.parse(fs.readFileSync(round1.validationSnapshotPath, 'utf8'))

  // Warm identical git run resolves reuse
  const decisionWarm = decideAssembly({
    repositoryRoot: round1.workspace,
    baselineRoot: fx.devRoot,
    candidateSnapshot: effectiveSnapshotObj,
    incrementalPlan: incrementalPlanObj,
    baselineDescriptorPath: descriptorRel,
    baselineSaasSidebarPath: 'generated/en/sidebars/guides.sidebar.js',
    baselineByocSidebarPath: 'generated/en/sidebars/guides-byoc.sidebar.js',
    masterSha: fx.masterCommit,
    devBaselineSha: fx.devCommit,
    baselineSourceSha: fx.devCommit,
    tableCount: 0,
    guidesTocSource: 'git',
    site: 'en',
  })
  assert.equal(decisionWarm.mode, 'reuse')

  // P2-1: mutating baseline releases.sidebar.js invalidates git reuse
  const origReleases = fs.readFileSync(path.join(fx.devRoot, 'generated/en/sidebars/releases.sidebar.js'), 'utf8')
  fs.writeFileSync(path.join(fx.devRoot, 'generated/en/sidebars/releases.sidebar.js'), `${origReleases}// drift\n`)
  const decisionReleasesDrift = decideAssembly({
    repositoryRoot: round1.workspace,
    baselineRoot: fx.devRoot,
    candidateSnapshot: effectiveSnapshotObj,
    incrementalPlan: incrementalPlanObj,
    baselineDescriptorPath: descriptorRel,
    baselineSaasSidebarPath: 'generated/en/sidebars/guides.sidebar.js',
    baselineByocSidebarPath: 'generated/en/sidebars/guides-byoc.sidebar.js',
    masterSha: fx.masterCommit,
    devBaselineSha: fx.devCommit,
    baselineSourceSha: fx.devCommit,
    tableCount: 0,
    guidesTocSource: 'git',
    site: 'en',
  })
  assert.equal(decisionReleasesDrift.mode, 'regenerate')
  assert.ok(decisionReleasesDrift.reasons.includes('releases-sidebar-hash-mismatch'))
  fs.writeFileSync(path.join(fx.devRoot, 'generated/en/sidebars/releases.sidebar.js'), origReleases)

  // Switching git -> feishu invalidates reuse via generatorFingerprintSha256
  const fpGit = generatorFingerprint({ repositoryRoot: round1.workspace, masterSha: fx.masterCommit, guidesTocSource: 'git', site: 'en' })
  const fpFeishu = generatorFingerprint({ repositoryRoot: round1.workspace, masterSha: fx.masterCommit, guidesTocSource: 'feishu', site: 'en' })
  assert.notEqual(fpGit, fpFeishu)
  const decisionFeishuFlip = decideAssembly({
    repositoryRoot: round1.workspace,
    baselineRoot: fx.devRoot,
    candidateSnapshot: effectiveSnapshotObj,
    incrementalPlan: incrementalPlanObj,
    baselineDescriptorPath: descriptorRel,
    baselineSaasSidebarPath: 'generated/en/sidebars/guides.sidebar.js',
    baselineByocSidebarPath: 'generated/en/sidebars/guides-byoc.sidebar.js',
    masterSha: fx.masterCommit,
    devBaselineSha: fx.devCommit,
    baselineSourceSha: fx.devCommit,
    tableCount: 0,
    guidesTocSource: 'feishu',
    site: 'en',
  })
  assert.equal(decisionFeishuFlip.mode, 'regenerate')

  // Editing toc/en/guides/get-started.yaml invalidates git reuse
  fs.appendFileSync(path.join(round1.workspace, 'toc/en/guides/get-started.yaml'), '# yaml edit\n')
  const decisionYamlEdit = decideAssembly({
    repositoryRoot: round1.workspace,
    baselineRoot: fx.devRoot,
    candidateSnapshot: effectiveSnapshotObj,
    incrementalPlan: incrementalPlanObj,
    baselineDescriptorPath: descriptorRel,
    baselineSaasSidebarPath: 'generated/en/sidebars/guides.sidebar.js',
    baselineByocSidebarPath: 'generated/en/sidebars/guides-byoc.sidebar.js',
    masterSha: fx.masterCommit,
    devBaselineSha: fx.devCommit,
    baselineSourceSha: fx.devCommit,
    tableCount: 0,
    guidesTocSource: 'git',
    site: 'en',
  })
  assert.equal(decisionYamlEdit.mode, 'regenerate')

  // Fail-closed when a mounted non-hidden page is an unmigrated dev-fallback page
  writeRel(fx.devRoot, 'content/en/guides/tutorials/get-started/legacy-feishu-page.md', '---\ntitle: Legacy Feishu\nslug: /legacy-feishu-page\ntoken: docLegacyOnly1\n---\n# Legacy\n')
  fx.devCommit = commitAll(fx.devRoot, 'add dev-fallback page')
  writeRel(fx.masterRoot, 'toc/en/guides/get-started.yaml', 'pages:\n  - cloud-guide\n  - legacy-feishu-page\n')
  fx.masterCommit = commitAll(fx.masterRoot, 'mount unmigrated dev-fallback page')
  git(fx.masterRoot, 'push', 'replay', 'master')

  await assert.rejects(
    () => controlPlane.synthesizeFetchInputs({
      site: 'en',
      workspace: fx.masterRoot,
      baselineRoot: fx.devRoot,
      masterSha: fx.masterCommit,
      devBaselineSha: fx.devCommit,
    }),
    /TOC_UNMIGRATED_PAGES.*legacy-feishu-page/,
  )
})

test('[TOC-WP3a-4] Active shared-page legacy record_id continuity prevents OWNERSHIP_REVERTED and cleans up retired pages via stage+finalize', { timeout }, async t => {
  const fx = createIsolatedReplayFixture(t, {
    upstreamFiles: {
      'site/en/userGuide/shared-keep.md': '---\nid: shared-keep.md\ntitle: Shared Keep\nsummary: Keep.\n---\n# Shared Keep\n\nKept page.\n',
      'site/en/userGuide/shared-retire.md': '---\nid: shared-retire.md\ntitle: Shared Retire\nsummary: Retire.\n---\n# Shared Retire\n\nRetiring page.\n',
    },
    masterFiles: {
      'toc/en/guides/index.yaml': 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n',
      'toc/en/guides/get-started.yaml': [
        'pages:',
        '  - shared-keep',
        '  - { page: shared-retire, channel: retire-in-next }',
        '',
      ].join('\n'),
      'shared-docs/guides/pages/shared-keep/page.yaml': [
        'schema_version: 1',
        'source:',
        '  file: site/en/userGuide/shared-keep.md',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/shared-keep',
        '',
      ].join('\n'),
      'shared-docs/guides/pages/shared-keep/lock.yaml': 'schema_version: 1\ncurrent: __UPSTREAM_SHA__\nnext: __UPSTREAM_SHA__\n',
      'shared-docs/guides/pages/shared-retire/page.yaml': [
        'schema_version: 1',
        'source:',
        '  file: site/en/userGuide/shared-retire.md',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/shared-retire',
        '',
      ].join('\n'),
      'shared-docs/guides/pages/shared-retire/lock.yaml': 'schema_version: 1\ncurrent: __UPSTREAM_SHA__\nnext: __UPSTREAM_SHA__\n',
    },
    devFiles: {},
  })

  // Round 1: Activate shared-keep and shared-retire (with channel: retire-in-next) to produce authentic baseline receipts & snapshot
  const r1 = await runFullPureGitSiteRound({ fx, site: 'en', runId: '4001', workspaceName: 'ws-retire-r1' })
  assert.equal(r1.sharedBundle.outcomes.find(o => o.page === 'shared-keep')?.status, 'success')
  assert.equal(r1.sharedBundle.outcomes.find(o => o.page === 'shared-retire')?.status, 'success')
  assert.ok(fs.existsSync(path.join(r1.workspace, 'content/en/guides/tutorials/get-started/shared-retire.mdx')))

  // Promote Round 1 outputs + manifests + snapshot into devRoot, simulating pre-existing legacy Feishu record IDs
  // on dev (different from tocRecordId) to verify synthesizeFetchInputs preserves active.json record IDs and prevents OWNERSHIP_REVERTED.
  for (const dir of ['content/en', 'generated/en']) {
    const src = path.join(r1.workspace, dir)
    if (fs.existsSync(src)) {
      fs.cpSync(src, path.join(fx.devRoot, dir), { recursive: true })
    }
  }
  const origKeepRecordId = r1.sharedBundle.outcomes.find(o => o.page === 'shared-keep').record_id
  const origRetireRecordId = r1.sharedBundle.outcomes.find(o => o.page === 'shared-retire').record_id
  const legacyKeepRecordId = 'recLegacyFeishuKeep111'
  const legacyRetireRecordId = 'recLegacyFeishuRetire222'
  assert.notEqual(origKeepRecordId, legacyKeepRecordId)

  const rewriteLegacyRecordIds = text => text
    .replaceAll(origKeepRecordId, legacyKeepRecordId)
    .replaceAll(origRetireRecordId, legacyRetireRecordId)

  for (const rel of [
    'generated/en/manifests/shared-pages/guides/active.json',
    'generated/en/manifests/shared-pages/guides/shared-keep.json',
    'generated/en/manifests/shared-pages/guides/shared-retire.json',
    'generated/en/manifests/shared-pages/guides/_publication.json',
  ]) {
    const abs = path.join(fx.devRoot, rel)
    if (fs.existsSync(abs)) {
      fs.writeFileSync(abs, rewriteLegacyRecordIds(fs.readFileSync(abs, 'utf8')), 'utf8')
    }
  }
  writeRel(
    fx.devRoot,
    'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json',
    rewriteLegacyRecordIds(fs.readFileSync(r1.validationSnapshotPath, 'utf8')),
  )
  fx.devCommit = commitAll(fx.devRoot, 'promote round 1 with legacy Feishu record IDs and shared-retire as retire-in-next')
  git(fx.devRoot, 'push', 'replay', 'dev')

  // Round 2: Remove shared-retire from TOC and shared-docs/guides/pages/
  writeRel(fx.masterRoot, 'toc/en/guides/get-started.yaml', 'pages:\n  - shared-keep\n')
  fs.rmSync(path.join(fx.masterRoot, 'shared-docs/guides/pages/shared-retire'), { recursive: true, force: true })
  fx.masterCommit = commitAll(fx.masterRoot, 'retire shared-retire from toc and shared-docs')
  git(fx.masterRoot, 'push', 'replay', 'master')

  const r2 = await runFullPureGitSiteRound({ fx, site: 'en', runId: '4002', workspaceName: 'ws-retire-r2' })
  const keptOutcome = r2.sharedBundle.outcomes.find(o => o.page === 'shared-keep')
  assert.equal(keptOutcome?.record_id, legacyKeepRecordId)
  assert.ok(keptOutcome?.status === 'success' || keptOutcome?.status === 'reused')

  const retiredOutcome = r2.sharedBundle.outcomes.find(o => o.page === 'shared-retire')
  assert.equal(retiredOutcome?.status, 'retired')
  assert.equal(retiredOutcome?.record_id, legacyRetireRecordId)
  assert.ok(r2.sharedStaged.removed.includes('tmp/docs-tooling/en/guides/content/en/guides/tutorials/get-started/shared-retire.mdx'))

  // Retired MDX and per-page receipt are gone; kept page remains active with preserved legacy record ID
  assert.equal(fs.existsSync(path.join(r2.workspace, 'content/en/guides/tutorials/get-started/shared-retire.mdx')), false)
  assert.equal(fs.existsSync(path.join(r2.workspace, 'generated/en/manifests/shared-pages/guides/shared-retire.json')), false)
  assert.equal(fs.existsSync(path.join(r2.workspace, 'content/en/guides/tutorials/get-started/shared-keep.mdx')), true)
  const finalActive = JSON.parse(
    fs.readFileSync(path.join(r2.workspace, 'generated/en/manifests/shared-pages/guides/active.json'), 'utf8'),
  )
  assert.deepEqual(finalActive.pages.map(p => [p.page, p.record]), [['shared-keep', legacyKeepRecordId]])
})

test('[TOC-WP3a-5] Path moves and manual drops prune superseded cloud-docs and localized-docs outputs under table_count=0 (P1-11 + P1-6)', { timeout }, async t => {
  const fx = createIsolatedReplayFixture(t, {
    upstreamFiles: { 'site/en/userGuide/placeholder.md': '# Placeholder\n' },
    masterFiles: {
      'toc/en/guides/index.yaml': 'sections:\n  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }\n',
      'toc/en/guides/get-started.yaml': 'pages:\n  - movable-cloud\n',
      'cloud-docs/guides/pages/movable-cloud/page.yaml': [
        'schema_version: 1',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/old-dir/movable-cloud',
        '  - manual: guides-byoc',
        '    path: tutorials/get-started/old-dir/movable-cloud',
        '',
      ].join('\n'),
      'cloud-docs/guides/pages/movable-cloud/source.md': '---\ntitle: Movable Cloud\nsummary: Movable.\n---\n# Movable Cloud\n\nBody.\n',
      'toc/zh-CN/guides/index.yaml': [
        'sections:',
        '  - { group: 从这里开始, file: get-started.yaml, key: category:tutorials/get-started }',
        '  - { group: 工具, file: tools.yaml, key: category:tutorials/tools }',
        '',
      ].join('\n'),
      'toc/zh-CN/guides/get-started.yaml': 'pages:\n  - movable-zh\n',
      'toc/zh-CN/guides/tools.yaml': 'pages:\n  - zh-tool\n',
      'localized-docs/zh-CN/guides/pages/movable-zh/page.yaml': [
        'schema_version: 1',
        'mode: incremental',
        'en_source: { manual: guides, cloud_page: movable-cloud }',
        'sync_policy: independent',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/old-dir/movable-zh',
        '  - manual: guides-byoc',
        '    path: tutorials/get-started/old-dir/movable-zh',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/movable-zh/source.md': '---\ntitle: 可移动中文页\nsummary: 可移动。\n---\n# 可移动中文页\n\n正文。\n',
      'localized-docs/zh-CN/guides/pages/zh-tool/page.yaml': [
        'schema_version: 1',
        'mode: incremental',
        'en_source: { manual: guides, cloud_page: movable-cloud }',
        'sync_policy: independent',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/tools/zh-tool',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/zh-tool/source.md': '---\ntitle: 工具页\nsummary: 工具。\n---\n# 工具页\n\n工具正文。\n',
    },
  })

  // Round 1: publish initial dual-manual EN + zh-CN outputs into devRoot
  const enR1 = await runFullPureGitSiteRound({ fx, site: 'en', runId: '5001', workspaceName: 'ws-move-en-r1' })
  const zhR1 = await runFullPureGitSiteRound({ fx, site: 'zh-CN', runId: '5002', workspaceName: 'ws-move-zh-r1' })
  assert.ok(fs.existsSync(path.join(enR1.workspace, 'content/en/guides/tutorials/get-started/old-dir/movable-cloud.md')))
  assert.ok(fs.existsSync(path.join(enR1.workspace, 'content/en/byoc/tutorials/get-started/old-dir/movable-cloud.md')))
  assert.ok(fs.existsSync(path.join(zhR1.workspace, 'content/zh-CN/guides/tutorials/get-started/old-dir/movable-zh.md')))
  assert.ok(fs.existsSync(path.join(zhR1.workspace, 'content/zh-CN/byoc/tutorials/get-started/old-dir/movable-zh.md')))

  for (const [ws, dirs] of [[enR1.workspace, ['content/en', 'generated/en']], [zhR1.workspace, ['content/zh-CN', 'generated/zh-CN']]]) {
    for (const dir of dirs) {
      fs.cpSync(path.join(ws, dir), path.join(fx.devRoot, dir), { recursive: true })
    }
  }
  fx.devCommit = commitAll(fx.devRoot, 'promote round 1 outputs before move + drop')
  git(fx.devRoot, 'push', 'replay', 'dev')

  // Round 2: move SaaS publish.path to new-dir/ AND drop guides-byoc via TOC targets: [saas]
  writeRel(fx.masterRoot, 'toc/en/guides/get-started.yaml', 'pages:\n  - { page: movable-cloud, targets: [saas] }\n')
  writeRel(fx.masterRoot, 'cloud-docs/guides/pages/movable-cloud/page.yaml', [
    'schema_version: 1',
    'publish:',
    '  - manual: guides',
    '    path: tutorials/get-started/new-dir/movable-cloud',
    '  - manual: guides-byoc',
    '    path: tutorials/get-started/new-dir/movable-cloud',
    '',
  ].join('\n'))
  writeRel(fx.masterRoot, 'toc/zh-CN/guides/get-started.yaml', 'pages:\n  - { page: movable-zh, targets: [saas] }\n')
  writeRel(fx.masterRoot, 'localized-docs/zh-CN/guides/pages/movable-zh/page.yaml', [
    'schema_version: 1',
    'mode: incremental',
    'en_source: { manual: guides, cloud_page: movable-cloud }',
    'sync_policy: independent',
    'publish:',
    '  - manual: guides',
    '    path: tutorials/get-started/new-dir/movable-zh',
    '  - manual: guides-byoc',
    '    path: tutorials/get-started/new-dir/movable-zh',
    '',
  ].join('\n'))
  fx.masterCommit = commitAll(fx.masterRoot, 'move cloud/localized paths and narrow targets to saas')
  git(fx.masterRoot, 'push', 'replay', 'master')

  const enR2 = await runFullPureGitSiteRound({ fx, site: 'en', runId: '5003', workspaceName: 'ws-move-en-r2' })
  assert.ok(fs.existsSync(path.join(enR2.workspace, 'content/en/guides/tutorials/get-started/new-dir/movable-cloud.md')))
  assert.equal(fs.existsSync(path.join(enR2.workspace, 'content/en/guides/tutorials/get-started/old-dir/movable-cloud.md')), false)
  assert.equal(fs.existsSync(path.join(enR2.workspace, 'content/en/byoc/tutorials/get-started/old-dir/movable-cloud.md')), false)
  assert.equal(fs.existsSync(path.join(enR2.workspace, 'content/en/byoc/tutorials/get-started/new-dir/movable-cloud.md')), false)
  assert.ok(enR2.cloudStaged.removed.includes('tmp/docs-tooling/en/guides/content/en/guides/tutorials/get-started/old-dir/movable-cloud.md'))
  assert.ok(enR2.cloudStaged.removed.includes('tmp/docs-tooling/en/guides-byoc/content/en/byoc/tutorials/get-started/old-dir/movable-cloud.md'))

  const zhR2 = await runFullPureGitSiteRound({ fx, site: 'zh-CN', runId: '5004', workspaceName: 'ws-move-zh-r2' })
  assert.ok(fs.existsSync(path.join(zhR2.workspace, 'content/zh-CN/guides/tutorials/get-started/new-dir/movable-zh.md')))
  assert.equal(fs.existsSync(path.join(zhR2.workspace, 'content/zh-CN/guides/tutorials/get-started/old-dir/movable-zh.md')), false)
  assert.equal(fs.existsSync(path.join(zhR2.workspace, 'content/zh-CN/byoc/tutorials/get-started/old-dir/movable-zh.md')), false)
  assert.equal(fs.existsSync(path.join(zhR2.workspace, 'content/zh-CN/byoc/tutorials/get-started/new-dir/movable-zh.md')), false)
  assert.ok(zhR2.localizedStaged.removed.includes('tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/get-started/old-dir/movable-zh.md'))
  assert.ok(zhR2.localizedStaged.removed.includes('tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/get-started/old-dir/movable-zh.md'))
})
