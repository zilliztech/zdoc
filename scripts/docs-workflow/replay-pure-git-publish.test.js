'use strict'

const assert = require('node:assert/strict')
const { execFileSync, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const test = require('node:test')

const repoRoot = path.resolve(__dirname, '../..')
const { loadTypeScript } = require('../lib/load-typescript')
const {
  EN_COMMIT_SUBJECT,
  PUBLISH_STATE_PATH,
  STATE_ONLY_COMMIT_SUBJECT,
  ZH_COMMIT_SUBJECT,
  publishPureGitGuides,
  stripLarkCredentials,
} = require('./pure-git-guides-publish')
const { resolvePublishedSourceUnit } = require('./build-manual-translation-handoff')

const { serializeSourcePublicationManifest } = loadTypeScript(
  path.join(repoRoot, 'packages/docs-tooling/src/workflows/run.ts'),
)

const timeout = 120000

const REAL_SHARED_GUIDES_FILES = [
  'config/guides/en/Variables.json',
  'config/guides/en/product-names.yaml',
  'config/guides/zh-CN/Variables.json',
  'config/guides/zh-CN/product-names.yaml',
  'deploy/contracts/master-tooling-sync.json',
]

function makeTempDir(t, prefix) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)))
  if (t && typeof t.after === 'function') {
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  }
  return dir
}

function writeRel(root, relPath, contents) {
  const abs = path.join(root, relPath)
  fs.mkdirSync(path.dirname(abs), { recursive: true })
  fs.writeFileSync(abs, contents, 'utf8')
  return abs
}

function cleanLarkEnv(extra = {}) {
  return stripLarkCredentials(process.env, {
    GIT_AUTHOR_NAME: 'Pure Git Replay Bot',
    GIT_AUTHOR_EMAIL: 'pure-git-replay@example.com',
    GIT_COMMITTER_NAME: 'Pure Git Replay Bot',
    GIT_COMMITTER_EMAIL: 'pure-git-replay@example.com',
    GIT_TERMINAL_PROMPT: '0',
    ...extra,
  })
}

function git(cwd, ...args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: cleanLarkEnv(),
    maxBuffer: 32 * 1024 * 1024,
  }).trim()
}

function commitAll(cwd, message) {
  git(cwd, 'add', '-A')
  git(cwd, 'commit', '--allow-empty', '-m', message)
  return git(cwd, 'rev-parse', 'HEAD')
}

function seedLocalMilvusUpstream(baseDir, files) {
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
  const realTabs = path.join(repoRoot, 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml')
  if (fs.existsSync(realTabs)) {
    writeRel(targetRoot, 'shared-docs/guides/presentation/cloud-sdk-tabs.yaml', fs.readFileSync(realTabs, 'utf8'))
  }
}

function createIsolatedPureGitFixture(t) {
  const root = makeTempDir(t, 'replay-pure-git-publish-')
  const remoteGit = path.join(root, 'remote.git')
  const masterRoot = path.join(root, 'master')
  const devRoot = path.join(root, 'dev')
  const runnerTemp = path.join(root, 'runner-temp')
  fs.mkdirSync(runnerTemp, { recursive: true })

  const upstream = seedLocalMilvusUpstream(root, {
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
  })

  fs.mkdirSync(remoteGit, { recursive: true })
  git(remoteGit, 'init', '--bare')

  fs.mkdirSync(masterRoot, { recursive: true })
  git(masterRoot, 'init', '-b', 'master')
  git(masterRoot, 'remote', 'add', 'replay', remoteGit)
  copyRealConfigAssets(masterRoot)

  writeRel(
    masterRoot,
    'shared-docs/guides/source.yaml',
    [
      'schema_version: 1',
      'repository: https://github.com/milvus-io/milvus-docs',
      'track: v3.0.x',
      '',
    ].join('\n'),
  )
  writeRel(masterRoot, 'shared-docs/guides/links.yaml', '{}\n')

  const masterFiles = {
    // EN TOC
    'toc/en/guides/index.yaml': [
      'sections:',
      '  - { group: Get Started, file: get-started.yaml, key: category:tutorials/get-started }',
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
      '  - second-cloud',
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
      `current: ${upstream.commit}`,
      `next: ${upstream.commit}`,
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
    'cloud-docs/guides/pages/cloud-guide/source.md': [
      '---',
      'title: Cloud Guide',
      'summary: Pure Git cloud guide.',
      '---',
      '',
      '# Cloud Guide',
      '',
      'Initial pure-Git cloud content.',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/second-cloud/page.yaml': [
      'schema_version: 1',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/get-started/second-cloud',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/second-cloud/source.md': [
      '---',
      'title: Second Cloud Guide',
      'summary: Second pure Git cloud guide.',
      '---',
      '',
      '# Second Cloud Guide',
      '',
      'Second cloud guide baseline content.',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/release-notes-2604/page.yaml': [
      'schema_version: 1',
      'publish:',
      '  - manual: guides',
      '    path: tutorials/get-started/release-notes/release-notes-2604',
      '',
    ].join('\n'),
    'cloud-docs/guides/pages/release-notes-2604/source.md': [
      '---',
      'title: April 2026',
      'summary: April 2026 release notes.',
      '---',
      '',
      '# April 2026',
      '',
      'Release notes body.',
      '',
    ].join('\n'),
    // zh-CN TOC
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
    'localized-docs/zh-CN/guides/pages/quick-start/source.md': [
      '---',
      'title: 快速开始',
      'summary: 中文快速开始。',
      '---',
      '',
      '# 快速开始',
      '',
      '中文基线正文。',
      '',
    ].join('\n'),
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
    'localized-docs/zh-CN/guides/pages/terraform-provider/source.md': [
      '---',
      'title: Terraform Provider',
      'summary: 工具页面。',
      '---',
      '',
      '# Terraform Provider',
      '',
      '中文工具基线正文。',
      '',
    ].join('\n'),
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
    'localized-docs/zh-CN/guides/pages/release-notes-2604/source.md': [
      '---',
      'title: 2026年4月',
      'summary: 版本说明书。',
      '---',
      '',
      '# 2026年4月',
      '',
      '中文版本说明正文。',
      '',
    ].join('\n'),
    // Non-guides tooling baseline files for routing separation scenarios
    'deploy/en/nginx.conf': 'location = /docs/old { return 301 /docs/new; }\n',
    'packages/docs-tooling/src/cloud-docs/core/compile.ts': 'export const placeholder = 1\n',
  }

  for (const [rel, content] of Object.entries(masterFiles)) {
    writeRel(masterRoot, rel, content)
  }
  const initialMasterSha = commitAll(masterRoot, 'seed master pure-git fixture')
  git(masterRoot, 'push', 'replay', 'master')

  fs.mkdirSync(devRoot, { recursive: true })
  git(devRoot, 'init', '-b', 'dev')
  git(devRoot, 'remote', 'add', 'replay', remoteGit)
  writeRel(devRoot, 'content/en/guides/tutorials/home.md', '---\ntitle: Home\n---\n# Home\n')
  writeRel(devRoot, 'content/en/byoc/tutorials/.gitkeep', '')
  writeRel(devRoot, 'content/zh-CN/guides/tutorials/home.md', '---\ntitle: 首页\n---\n# 首页\n')
  writeRel(devRoot, 'content/zh-CN/byoc/tutorials/.gitkeep', '')
  writeRel(devRoot, '.translation-cache/ja-JP.json', '{}\n')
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
  writeRel(
    devRoot,
    'deploy/contracts/localization-inputs.inventory.json',
    `${JSON.stringify({
      schemaVersion: 1,
      paths: [
        '.translation-cache/ja-JP.json',
        'generated/en/sidebars/guides-byoc.sidebar.js',
        'generated/en/sidebars/guides.sidebar.js',
        'generated/zh-CN/sidebars/tools.sidebar.js',
      ],
    }, null, 2)}\n`,
  )
  const initialDevSha = commitAll(devRoot, 'seed dev baseline fixture')
  git(devRoot, 'push', 'replay', 'dev')

  return {
    root,
    remoteGit,
    masterRoot,
    devRoot,
    runnerTemp,
    upstream,
    initialMasterSha,
    initialDevSha,
  }
}

function syncDevCheckout(fx) {
  git(fx.devRoot, 'fetch', '--no-tags', 'replay', '+refs/heads/dev:refs/remotes/replay/dev')
  git(fx.devRoot, 'reset', '--hard', 'refs/remotes/replay/dev')
  return git(fx.devRoot, 'rev-parse', 'HEAD')
}

function commitMasterChange(fx, files, message) {
  for (const [rel, content] of Object.entries(files)) {
    if (content === null) {
      fs.rmSync(path.join(fx.masterRoot, rel), { force: true })
    } else {
      writeRel(fx.masterRoot, rel, content)
    }
  }
  const sha = commitAll(fx.masterRoot, message)
  git(fx.masterRoot, 'push', 'replay', 'master')
  return sha
}

function commitFiles(repoDir, sha) {
  return git(repoDir, 'diff-tree', '--no-commit-id', '--name-only', '-r', sha)
    .split('\n')
    .filter(Boolean)
    .sort()
}

function commitSubject(repoDir, sha) {
  return git(repoDir, 'show', '-s', '--format=%s', sha)
}

function offlineDeps(extra = {}) {
  return {
    assertToolIdentity: () => {},
    aliyunOssValidator: { validatePublication: async () => undefined },
    ...extra,
  }
}

async function bootstrapBaseline(fx, runId = '100') {
  // Round 1: initial activation of shared-intro, cloud pages, and localized pages.
  const first = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: fx.initialMasterSha,
    milvusRepo: fx.upstream.workDir,
    runnerTemp: fx.runnerTemp,
    runId,
    forceBootstrap: true,
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(first.status, 'published', `Bootstrap activation failed: ${JSON.stringify(first.failure)}`)
  assert.equal(first.commitShas.length, 2)
  assert.equal(commitSubject(fx.masterRoot, first.enCommitSha), EN_COMMIT_SUBJECT)
  assert.equal(commitSubject(fx.masterRoot, first.zhCommitSha), ZH_COMMIT_SUBJECT)

  // Round 2: converge shared-page receipt with its active entry & dev_page_index
  // (mirrors steady-state production dev where active shared pages are already converged).
  const converged = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: fx.initialMasterSha,
    milvusRepo: fx.upstream.workDir,
    runnerTemp: fx.runnerTemp,
    runId: String(Number(runId) + 1),
    forceBootstrap: true,
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(converged.status, 'published', `Bootstrap convergence failed: ${JSON.stringify(converged.failure)}`)
  const devTip = syncDevCheckout(fx)
  assert.equal(devTip, converged.resultSha)
  return { result: converged, devTip }
}

async function expectedInventoryJson(checkoutDir) {
  const mod = await import(pathToFileURL(path.join(repoRoot, 'scripts/build/write-provenance.mjs')).href)
  const paths = mod.localizationInputInventoryPaths(checkoutDir)
  return `${JSON.stringify({ schemaVersion: 1, paths }, null, 2)}\n`
}

function runSourceChangesCli({ repository, sourceBaselineSha, sourceCheckpointSha, output }) {
  const res = spawnSync(
    process.execPath,
    [
      path.join(repoRoot, 'scripts/translation/sourceChanges.js'),
      '--repository', repository,
      '--source-baseline-sha', sourceBaselineSha,
      '--source-checkpoint-sha', sourceCheckpointSha,
      '--target', 'ja-JP',
      '--group', 'guides',
      '--output', output,
    ],
    { cwd: repoRoot, encoding: 'utf8', env: cleanLarkEnv() },
  )
  assert.equal(res.status, 0, `sourceChanges.js failed: ${res.stderr}\n${res.stdout}`)
  return JSON.parse(fs.readFileSync(output, 'utf8'))
}

let convergedTemplatePromise = null
let convergedTemplateRoot = null

async function getConvergedTemplate() {
  if (!convergedTemplatePromise) {
    convergedTemplatePromise = (async () => {
      const fx = createIsolatedPureGitFixture(null)
      convergedTemplateRoot = fx.root
      const { devTip } = await bootstrapBaseline(fx, '100')
      return { fx, devTip }
    })()
  }
  return convergedTemplatePromise
}

test.after(() => {
  if (convergedTemplateRoot) {
    fs.rmSync(convergedTemplateRoot, { recursive: true, force: true })
    convergedTemplateRoot = null
  }
})

async function cloneConvergedFixture(t) {
  const { fx: tpl, devTip } = await getConvergedTemplate()
  const root = makeTempDir(t, 'replay-pure-git-case-')
  const remoteGit = path.join(root, 'remote.git')
  const masterRoot = path.join(root, 'master')
  const devRoot = path.join(root, 'dev')
  const runnerTemp = path.join(root, 'runner-temp')
  fs.mkdirSync(runnerTemp, { recursive: true })
  fs.cpSync(tpl.remoteGit, remoteGit, { recursive: true })
  fs.cpSync(tpl.masterRoot, masterRoot, { recursive: true })
  fs.cpSync(tpl.devRoot, devRoot, { recursive: true })
  git(masterRoot, 'remote', 'set-url', 'replay', remoteGit)
  git(devRoot, 'remote', 'set-url', 'replay', remoteGit)
  return {
    fx: {
      root,
      remoteGit,
      masterRoot,
      devRoot,
      runnerTemp,
      upstream: tpl.upstream,
      initialMasterSha: tpl.initialMasterSha,
      initialDevSha: tpl.initialDevSha,
    },
    devTip,
  }
}

test('[WP4a-1] Single-page EN cloud-docs edit performs incremental compile with zero milvus-docs rebuild, refreshes inventory, and preserves ja-JP checkpoint & sourceChanges', { timeout }, async t => {
  const { fx, devTip: prevDevTip } = await cloneConvergedFixture(t)

  // Verify bootstrap refreshed localization-inputs.inventory.json including releases.sidebar.js
  const bootstrapInventory = fs.readFileSync(
    path.join(fx.devRoot, 'deploy/contracts/localization-inputs.inventory.json'),
    'utf8',
  )
  assert.equal(bootstrapInventory, await expectedInventoryJson(fx.devRoot))
  assert.match(bootstrapInventory, /generated\/en\/sidebars\/releases\.sidebar\.js/u)

  // PR #1: edit ONLY one EN cloud-docs page
  const masterSha1 = commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/cloud-guide/source.md': [
        '---',
        'title: Cloud Guide',
        'summary: Pure Git cloud guide updated.',
        '---',
        '',
        '# Cloud Guide',
        '',
        'Updated pure-Git cloud content for incremental test.',
        '',
      ].join('\n'),
    },
    'docs: update cloud-guide copy',
  )

  // Publish with milvusRepo: null AND zero Lark credentials -> MUST skip shared-docs cleanly!
  const result = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: masterSha1,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '102',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })

  assert.equal(result.status, 'published', `Incremental publish failed: ${JSON.stringify(result.failure)}`)
  assert.equal(result.route, 'guides-only')
  assert.equal(result.baseMasterSha, fx.initialMasterSha)
  assert.equal(result.diffBaseSource, 'publish_state')
  assert.equal(result.sites.en.sharedSkipped, true)
  assert.equal(result.sites['zh-CN'], null)
  assert.deepEqual(result.sites.en.cloudOutcomes, { success: 1, reused: 2 })

  const cloudOutcomes = result.sites.en.cloudResult.bundle.outcomes
  assert.equal(cloudOutcomes.find(o => o.page === 'cloud-guide')?.status, 'success')
  assert.equal(cloudOutcomes.find(o => o.page === 'second-cloud')?.status, 'reused')
  assert.equal(cloudOutcomes.find(o => o.page === 'release-notes-2604')?.status, 'reused')

  assert.equal(result.commitShas.length, 1)
  assert.equal(result.enCommitSha, result.resultSha)
  assert.equal(result.zhCommitSha, null)

  const newDevTip = syncDevCheckout(fx)
  assert.equal(newDevTip, result.resultSha)
  assert.equal(commitSubject(fx.devRoot, newDevTip), EN_COMMIT_SUBJECT)

  // Verify localization-inputs.inventory.json parity in the committed dev tip
  const inventoryOnDev = fs.readFileSync(
    path.join(fx.devRoot, 'deploy/contracts/localization-inputs.inventory.json'),
    'utf8',
  )
  assert.equal(inventoryOnDev, await expectedInventoryJson(fx.devRoot))

  // Verify publish state advanced to masterSha1
  const stateOnDev = JSON.parse(fs.readFileSync(path.join(fx.devRoot, PUBLISH_STATE_PATH), 'utf8'))
  assert.equal(stateOnDev.schema_version, 1)
  assert.equal(stateOnDev.last_published_master_sha, masterSha1)
  assert.equal(stateOnDev.dev_baseline_sha, prevDevTip)

  // Verify preserved home.md was untouched
  assert.equal(
    fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/home.md'), 'utf8'),
    '---\ntitle: Home\n---\n# Home\n',
  )

  // Verify ja-JP handoff checkpoint resolution hits the exact new EN commit
  const publishedUnit = resolvePublishedSourceUnit(fx.devRoot, 'guides', newDevTip)
  assert.deepEqual(publishedUnit, {
    sourceCheckpointSha: newDevTip,
    sourceBaselineSha: prevDevTip,
  })

  // Verify scripts/translation/sourceChanges.js sees ONLY the changed EN cloud-guide outputs!
  const sourceChangesOut = path.join(fx.root, 'source-changes-wp4a-1.json')
  const sourceChanges = runSourceChangesCli({
    repository: fx.devRoot,
    sourceBaselineSha: publishedUnit.sourceBaselineSha,
    sourceCheckpointSha: publishedUnit.sourceCheckpointSha,
    output: sourceChangesOut,
  })
  assert.deepEqual(sourceChanges.changedEnglish, [
    'content/en/byoc/tutorials/get-started/cloud-guide.md',
    'content/en/guides/tutorials/get-started/cloud-guide.md',
  ])
})

test('[WP4a-2] Split EN+ZH atomic publish emits isolated EN and ZH commits so resolvePublishedSourceUnit skips ZH tip and hits EN checkpoint', { timeout }, async t => {
  const { fx, devTip: prevDevTip } = await cloneConvergedFixture(t)

  const masterSha1 = commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/second-cloud/source.md': [
        '---',
        'title: Second Cloud Guide',
        'summary: Updated second cloud guide.',
        '---',
        '',
        '# Second Cloud Guide',
        '',
        'Updated second cloud body in EN+ZH split publish.',
        '',
      ].join('\n'),
      'localized-docs/zh-CN/guides/pages/quick-start/source.md': [
        '---',
        'title: 快速开始',
        'summary: 中文快速开始已更新。',
        '---',
        '',
        '# 快速开始',
        '',
        '拆分提交测试的中文正文更新。',
        '',
      ].join('\n'),
    },
    'docs: update EN second-cloud and ZH quick-start',
  )

  const result = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: masterSha1,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '202',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })

  assert.equal(result.status, 'published', `Split publish failed: ${JSON.stringify(result.failure)}`)
  assert.equal(result.commitShas.length, 2)
  assert.equal(result.enCommitSha, result.commitShas[0])
  assert.equal(result.zhCommitSha, result.commitShas[1])
  assert.equal(result.resultSha, result.zhCommitSha)

  const newDevTip = syncDevCheckout(fx)
  assert.equal(newDevTip, result.zhCommitSha)

  // Verify exact commit subjects and parent chain
  assert.equal(commitSubject(fx.devRoot, result.enCommitSha), EN_COMMIT_SUBJECT)
  assert.equal(commitSubject(fx.devRoot, result.zhCommitSha), ZH_COMMIT_SUBJECT)
  assert.equal(git(fx.devRoot, 'rev-parse', `${result.enCommitSha}^`), prevDevTip)
  assert.equal(git(fx.devRoot, 'rev-parse', `${result.zhCommitSha}^`), result.enCommitSha)

  // Verify strict path isolation between EN and ZH commits
  const enTouched = commitFiles(fx.devRoot, result.enCommitSha)
  const zhTouched = commitFiles(fx.devRoot, result.zhCommitSha)

  assert.ok(enTouched.includes('content/en/guides/tutorials/get-started/second-cloud.md'))
  assert.equal(enTouched.some(p => p.startsWith('content/zh-CN/') || p.startsWith('generated/zh-CN/')), false)
  assert.equal(enTouched.includes(PUBLISH_STATE_PATH), false)
  assert.equal(enTouched.includes('content/en/guides/tutorials/home.md'), false)

  assert.ok(zhTouched.includes('content/zh-CN/guides/tutorials/get-started/quick-start.md'))
  assert.ok(zhTouched.includes(PUBLISH_STATE_PATH))
  assert.equal(zhTouched.some(p => p.startsWith('content/en/') || p.startsWith('generated/en/')), false)
  assert.equal(zhTouched.includes('content/zh-CN/guides/tutorials/home.md'), false)

  // Verify resolvePublishedSourceUnit skips the ZH tip and hits the EN checkpoint verbatim!
  const publishedUnit = resolvePublishedSourceUnit(fx.devRoot, 'guides', newDevTip)
  assert.deepEqual(publishedUnit, {
    sourceCheckpointSha: result.enCommitSha,
    sourceBaselineSha: prevDevTip,
  })

  const sourceChanges = runSourceChangesCli({
    repository: fx.devRoot,
    sourceBaselineSha: publishedUnit.sourceBaselineSha,
    sourceCheckpointSha: publishedUnit.sourceCheckpointSha,
    output: path.join(fx.root, 'source-changes-wp4a-2.json'),
  })
  assert.deepEqual(sourceChanges.changedEnglish, [
    'content/en/guides/tutorials/get-started/second-cloud.md',
  ])
})

test('[WP4a-3] 3-PR concurrent batching fails atomically on mid-batch broken PR and self-heals completely on fix PR #4', { timeout }, async t => {
  const { fx, devTip: dev0 } = await cloneConvergedFixture(t)

  // PR #1 (valid EN)
  commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/cloud-guide/source.md': [
        '---',
        'title: Cloud Guide',
        'summary: PR1 valid update.',
        '---',
        '',
        '# Cloud Guide',
        '',
        'PR1_VALID_MARKER content.',
        '',
      ].join('\n'),
    },
    'PR #1: valid cloud-guide edit',
  )

  // PR #2 (broken EN -> invalid unclosed <NextChannel> directive causes real build fallback!)
  commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/second-cloud/source.md': [
        '---',
        'title: Second Cloud Guide',
        'summary: PR2 broken syntax.',
        '---',
        '',
        '# Second Cloud Guide',
        '',
        '<NextChannel>',
        'Unclosed next channel block that must fail compilation.',
        '',
      ].join('\n'),
    },
    'PR #2: broken second-cloud edit',
  )

  // PR #3 (valid ZH)
  const master3 = commitMasterChange(
    fx,
    {
      'localized-docs/zh-CN/guides/pages/quick-start/source.md': [
        '---',
        'title: 快速开始',
        'summary: PR3 中文有效更新。',
        '---',
        '',
        '# 快速开始',
        '',
        'PR3_ZH_VALID_MARKER 正文。',
        '',
      ].join('\n'),
    },
    'PR #3: valid zh quick-start edit',
  )

  // Batched publish over PR #1..#3 MUST fail atomically leaving dev and publish-state untouched!
  const failed = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: master3,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '302',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })

  assert.equal(failed.status, 'publish_failed')
  assert.equal(failed.remoteState, 'known')
  assert.equal(failed.failure.code, 'GUIDES_FALLBACK_ABORT')
  assert.match(failed.failure.message, /second-cloud/u)

  // Verify dev tip and last_published_master_sha did NOT advance
  const devAfterFailure = syncDevCheckout(fx)
  assert.equal(devAfterFailure, dev0)
  const stateAfterFailure = JSON.parse(fs.readFileSync(path.join(fx.devRoot, PUBLISH_STATE_PATH), 'utf8'))
  assert.equal(stateAfterFailure.last_published_master_sha, fx.initialMasterSha)

  // PR #4 fixes PR #2
  const master4 = commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/second-cloud/source.md': [
        '---',
        'title: Second Cloud Guide',
        'summary: PR4 fix.',
        '---',
        '',
        '# Second Cloud Guide',
        '',
        'PR4_FIX_MARKER valid content.',
        '',
      ].join('\n'),
    },
    'PR #4: fix second-cloud',
  )

  // Single re-run self-heals by covering #1..#4 automatically from unchanged last_published_master_sha!
  const healed = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: master4,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '303',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })

  assert.equal(healed.status, 'published', `Self-heal publish failed: ${JSON.stringify(healed.failure)}`)
  assert.equal(healed.baseMasterSha, fx.initialMasterSha)
  assert.equal(healed.commitShas.length, 2)

  const devAfterHeal = syncDevCheckout(fx)
  assert.equal(devAfterHeal, healed.resultSha)

  // Confirm all 3 updates (#1, #4, #3) landed on dev and state advanced to master4
  assert.match(
    fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/get-started/cloud-guide.md'), 'utf8'),
    /PR1_VALID_MARKER/u,
  )
  assert.match(
    fs.readFileSync(path.join(fx.devRoot, 'content/en/guides/tutorials/get-started/second-cloud.md'), 'utf8'),
    /PR4_FIX_MARKER/u,
  )
  assert.match(
    fs.readFileSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/get-started/quick-start.md'), 'utf8'),
    /PR3_ZH_VALID_MARKER/u,
  )
  const stateAfterHeal = JSON.parse(fs.readFileSync(path.join(fx.devRoot, PUBLISH_STATE_PATH), 'utf8'))
  assert.equal(stateAfterHeal.last_published_master_sha, master4)
})

test('[WP4a-4] Routing separation skips tooling-only (Nginx 301 & SDK shared-docs/node), handles mixed compiler kernel + doc, advances state-only on zero-output diff, and fails closed on forbidden devOwnedPaths', { timeout }, async t => {
  const { fx, devTip: dev0 } = await cloneConvergedFixture(t)

  // 4a. Pure Nginx 301 PR -> tooling-only (skipped, zero dev commits)
  const nginxSha = commitMasterChange(
    fx,
    { 'deploy/en/nginx.conf': 'location = /docs/old { return 301 /docs/newer; }\n' },
    'chore(nginx): add 301 redirect',
  )
  const nginxRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: nginxSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '402',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(nginxRes.status, 'skipped')
  assert.equal(nginxRes.route, 'tooling-only')
  assert.equal(nginxRes.plan.needsToolingSync, true)
  assert.equal(nginxRes.plan.needsGuidesPublish, false)
  assert.equal(syncDevCheckout(fx), dev0)

  // 4b. SDK shared-docs/node/ PR -> tooling-only (skipped, zero dev commits)
  const sdkSha = commitMasterChange(
    fx,
    { 'shared-docs/node/pages/search/page.yaml': 'schema_version: 1\n' },
    'docs(node): add shared-docs node overlay',
  )
  const sdkRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: sdkSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '403',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(sdkRes.status, 'skipped')
  assert.equal(sdkRes.route, 'tooling-only')
  assert.equal(sdkRes.plan.needsToolingSync, true)
  assert.equal(sdkRes.plan.needsGuidesPublish, false)
  assert.equal(syncDevCheckout(fx), dev0)

  // 4c. Mixed PR (cloud-docs compiler kernel + cloud-docs page) -> mixed with EN rebuildAll: true
  const mixedSha = commitMasterChange(
    fx,
    {
      'packages/docs-tooling/src/cloud-docs/core/compile.ts': 'export const placeholder = 2\n',
      'cloud-docs/guides/pages/cloud-guide/source.md': [
        '---',
        'title: Cloud Guide',
        'summary: Mixed PR update.',
        '---',
        '',
        '# Cloud Guide',
        '',
        'Mixed PR body.',
        '',
      ].join('\n'),
    },
    'feat(cloud-docs): compiler tweak + doc update',
  )
  const mixedRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: mixedSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '404',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(mixedRes.status, 'published', `Mixed publish failed: ${JSON.stringify(mixedRes.failure)}`)
  assert.equal(mixedRes.route, 'mixed')
  assert.equal(mixedRes.plan.needsToolingSync, true)
  assert.equal(mixedRes.plan.needsGuidesPublish, true)
  assert.equal(mixedRes.plan.en.rebuildAll, true)
  assert.equal(mixedRes.plan.en.needsUpstreamMilvusRepo, false)
  assert.equal(mixedRes.sites.en.sharedSkipped, true)
  const devAfterMixed = syncDevCheckout(fx)
  assert.equal(devAfterMixed, mixedRes.resultSha)

  // 4d. Zero-output Guides diff (non-rendered README under cloud-docs/guides/) -> advances state ONLY without emitting docs(guides): publish fetched content!
  const zeroDiffSha = commitMasterChange(
    fx,
    { 'cloud-docs/guides/README.md': '# Cloud Guides Notes\n' },
    'docs: add cloud-docs README note',
  )
  const zeroDiffRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: zeroDiffSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '405',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(zeroDiffRes.status, 'published', `Zero-output diff failed: ${JSON.stringify(zeroDiffRes.failure)}`)
  assert.equal(zeroDiffRes.enCommitSha, null)
  assert.equal(zeroDiffRes.zhCommitSha, null)
  assert.ok(zeroDiffRes.stateCommitSha)
  const devAfterZero = syncDevCheckout(fx)
  assert.equal(commitSubject(fx.devRoot, devAfterZero), STATE_ONLY_COMMIT_SUBJECT)
  assert.deepEqual(commitFiles(fx.devRoot, devAfterZero), [PUBLISH_STATE_PATH])

  // Re-running on same masterSha returns no_changes cleanly
  const noopRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: zeroDiffSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '406',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(noopRes.status, 'no_changes')
  assert.equal(noopRes.commitShas.length, 0)

  // 4e. Forbidden devOwnedPaths change on master fails closed before any build or push
  const forbiddenSha = commitMasterChange(
    fx,
    { 'generated/en/sidebars/guides.sidebar.js': 'module.exports = []\n' },
    'bad: touch dev-owned sidebar on master',
  )
  const forbiddenRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: forbiddenSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '407',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(forbiddenRes.status, 'publish_failed')
  assert.equal(forbiddenRes.failure.code, 'FORBIDDEN_DEV_OWNED_PATH')
  assert.equal(syncDevCheckout(fx), devAfterZero)
})

test('[WP4a-5] REMOTE_STATE_UNKNOWN fault injection stops safely with zero force-push and clean worktree cleanup, and drift retry recovers cleanly', { timeout }, async t => {
  const { fx, devTip: dev0 } = await cloneConvergedFixture(t)

  const masterSha1 = commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/cloud-guide/source.md': [
        '---',
        'title: Cloud Guide',
        'summary: Fault injection test.',
        '---',
        '',
        '# Cloud Guide',
        '',
        'Fault injection update.',
        '',
      ].join('\n'),
    },
    'docs: update cloud-guide for fault injection',
  )

  // 5a. Push fails + probe fails -> immediate REMOTE_STATE_UNKNOWN safe stop, zero force-push, clean worktrees
  let pushCalls = 0
  let probeCalls = 0
  const unknownRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: masterSha1,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '502',
    maxAttempts: 3,
    maxProbeAttempts: 2,
    environment: cleanLarkEnv(),
    dependencies: offlineDeps({
      async pushCandidate() {
        pushCalls += 1
        throw new Error('simulated transport timeout during git push')
      },
      async probeRemoteCandidate() {
        probeCalls += 1
        throw new Error('simulated remote unreachable during ls-remote probe')
      },
    }),
  })

  assert.equal(unknownRes.status, 'publish_failed')
  assert.equal(unknownRes.remoteState, 'unknown')
  assert.equal(unknownRes.failure.code, 'REMOTE_STATE_UNKNOWN')
  assert.equal(unknownRes.attempts, 1, 'REMOTE_STATE_UNKNOWN must stop immediately without retrying')
  assert.equal(pushCalls, 1)
  assert.equal(probeCalls, 2)
  assert.equal(syncDevCheckout(fx), dev0)

  // Assert zero leftover worktrees in git worktree list and runnerTemp
  const worktrees = git(fx.masterRoot, 'worktree', 'list', '--porcelain')
  const worktreeEntries = worktrees.split('\n').filter(line => line.startsWith('worktree '))
  assert.deepEqual(worktreeEntries, [`worktree ${fx.masterRoot}`])
  const leftoverTempEntries = fs.readdirSync(fx.runnerTemp).filter(name => name.startsWith('pure-git-'))
  assert.deepEqual(leftoverTempEntries, [])

  // Assert source implementation never passes --force, -f, or --force-with-lease to git push
  const publisherSource = fs.readFileSync(path.join(repoRoot, 'scripts/docs-workflow/pure-git-guides-publish.js'), 'utf8')
  assert.doesNotMatch(publisherSource, /\['push'[^\]]*(?:--force(?:-with-lease)?|'-f'|"-f")/u)

  // 5b. Concurrent remote drift on attempt 1 -> retries cleanly from fresh remote tip on attempt 2!
  let driftPushCalls = 0
  const driftRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: masterSha1,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '503',
    maxAttempts: 3,
    environment: cleanLarkEnv(),
    dependencies: offlineDeps({
      async pushCandidate({ worktree, remote, branch }) {
        driftPushCalls += 1
        if (driftPushCalls === 1) {
          // Simulate another writer advancing remote dev between fetch and push
          writeRel(fx.devRoot, 'README-concurrent-drift.txt', 'concurrent writer\n')
          commitAll(fx.devRoot, 'chore: simulated concurrent dev writer')
          git(fx.devRoot, 'push', 'replay', 'dev')
        }
        git(worktree, 'push', remote, `HEAD:refs/heads/${branch}`)
      },
    }),
  })

  assert.equal(driftRes.status, 'published', `Drift retry failed: ${JSON.stringify(driftRes.failure)}`)
  assert.equal(driftRes.attempts, 2)
  assert.equal(driftPushCalls, 2)
  const finalDevTip = syncDevCheckout(fx)
  assert.equal(finalDevTip, driftRes.resultSha)
  assert.ok(fs.existsSync(path.join(fx.devRoot, 'README-concurrent-drift.txt')))
  assert.deepEqual(
    fs.readdirSync(fx.runnerTemp).filter(name => name.startsWith('pure-git-')),
    [],
  )
})
