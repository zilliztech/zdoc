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
  canSkipSharedGeneration,
  isCloudTocAppend,
  verifyCloudPageIndex,
  publishPureGitGuides,
  refineInheritedPublishPlan,
  seedWorktreeFromBaseline,
  stripLarkCredentials,
} = require('./pure-git-guides-publish')
const cloudSources = require('./guides-cloud-sources')
const { createFirstRenderReplay } = require('./guides-shared-sources-replay')
const { validateRegenerationEvidence } = require('./guides-shared-regeneration')
const { hashSnapshot } = require('../../packages/docs-tooling/src/lark/sourceCompleteness')
const { resolvePublishedSourceUnit } = require('./build-manual-translation-handoff')

const { serializeSourcePublicationManifest } = loadTypeScript(
  path.join(repoRoot, 'packages/docs-tooling/src/workflows/run.ts'),
)

const timeout = 120000

const REAL_SHARED_GUIDES_FILES = [
  '.gitignore',
  'config/guides/en/Variables.json',
  'config/guides/en/product-names.yaml',
  'config/guides/zh-CN/Variables.json',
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

function createIsolatedPureGitFixture(t, { sharedImage = false, historicalAlias = false } = {}) {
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
      ...(sharedImage ? ['![Diagram](assets/diagram.png)', ''] : []),
    ].join('\n'),
    ...(sharedImage ? { 'site/en/userGuide/assets/diagram.png': Buffer.from([137, 80, 78, 71, 1, 2, 3]) } : {}),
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
  if (historicalAlias) {
    const { tocRecordId } = loadTypeScript(path.join(repoRoot, 'packages/docs-tooling/src/toc/adapters/control-plane-blobs.ts'))
    const snapshot = 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
    const legacy = { record_id: tocRecordId('en', 'shared-intro'), slug: 'shared-intro',
      doc_token: 'legacy-doc', node_token: 'legacy-node' }
    writeRel(devRoot, snapshot, JSON.stringify({
      schema_version: 3, manual: 'guides', build_env: 'uat', records: [legacy],
    }) + '\n')
  }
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

function syncFixtureMaster(fx) {
  git(fx.devRoot, 'fetch', '--no-tags', 'replay', 'master')
  git(fx.devRoot, 'merge', '--allow-unrelated-histories', '--no-ff', '-m', 'sync master', 'FETCH_HEAD')
  git(fx.devRoot, 'push', 'replay', 'dev')
  return git(fx.devRoot, 'rev-parse', 'HEAD')
}

function productionOptions(fx) {
  const validate = [
    'test "$GUIDES_TOC_SOURCE" = git',
    'test -z "${AWS_SECRET_ACCESS_KEY:-}${GH_TOKEN:-}${GITHUB_TOKEN:-}"',
    `git ls-files --error-unmatch ${PUBLISH_STATE_PATH}`,
    'git rev-parse HEAD > "$FIXTURE_ROOT/validated-$ZDOC_SITE"',
  ]
  return {
    production: true,
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    masterSha: fx.initialMasterSha,
    runnerTemp: fx.runnerTemp,
    prepareMilvusRepo: () => fx.upstream.workDir,
    siteValidationCommands: { en: validate, 'zh-CN': validate },
    environment: cleanLarkEnv({
      FIXTURE_ROOT: fx.root,
      AWS_SECRET_ACCESS_KEY: 'never-sent-to-validation',
      GH_TOKEN: 'never-sent-to-validation',
      GITHUB_TOKEN: 'never-sent-to-validation',
    }),
    dependencies: { assertToolIdentity: () => {} },
  }
}

test('[WP4b-5] Seed mirrors dev retirements and missing roots while retaining exact master exceptions', t => {
  const root = makeTempDir(t, 'pure-git-baseline-')
  const build = path.join(root, 'build')
  const baseline = path.join(root, 'dev')
  const home = 'content/en/guides/tutorials/home.md'
  const current = 'content/zh-CN/guides/tutorials/current.md'
  const schema = 'packages/docs-tooling/src/lark/meta/schema/meta.json'
  const retired = [
    'content/zh-CN/guides/tutorials/retired.md',
    'content/zh-CN/byoc/tutorials/retired.md',
    'generated/zh-CN/sidebars/retired.js',
    'packages/docs-tooling/src/lark/meta/reports/retired.json',
  ]
  for (const file of retired) writeRel(build, file, 'stale')
  writeRel(build, current, 'stale')
  writeRel(build, home, 'master home')
  writeRel(build, schema, 'master schema')
  writeRel(baseline, home, 'stale dev home')
  writeRel(baseline, current, 'published')
  seedWorktreeFromBaseline(build, baseline, [home])
  for (const file of [...retired, 'generated', 'content/zh-CN/byoc', 'packages/docs-tooling/src/lark/meta/reports']) {
    assert.equal(fs.existsSync(path.join(build, file)), false, file)
  }
  assert.equal(fs.readFileSync(path.join(build, home), 'utf8'), 'master home')
  assert.equal(fs.readFileSync(path.join(build, schema), 'utf8'), 'master schema')
  assert.equal(fs.readFileSync(path.join(build, current), 'utf8'), 'published')
  assert.equal(fs.readFileSync(path.join(baseline, home), 'utf8'), 'stale dev home')
})

test('[WP4b-1] Production requires synced master, a trustworthy dev watermark and validation of all affected sites', { timeout }, async t => {
  const fx = createIsolatedPureGitFixture(t)
  const options = productionOptions(fx)
  options.prepareMilvusRepo = () => assert.fail('must reject before preparing upstream')
  const unsynced = await publishPureGitGuides(options)
  assert.equal(unsynced.failure.code, 'GUIDES_PLAN_FAILED')
  assert.match(unsynced.failure.message, /synchronized into dev/)
  const baseline = syncFixtureMaster(fx)
  const drift = await publishPureGitGuides({ ...options, expectedDevSha: fx.initialDevSha })
  assert.equal(drift.failure.code, 'TARGET_DRIFT')
  const bypass = await publishPureGitGuides({ ...options, changedPaths: [] })
  assert.equal(bypass.failure.code, 'GUIDES_PLAN_FAILED')
  const missing = await publishPureGitGuides({ ...options, siteValidationCommands: { en: ['true'] } })
  assert.equal(missing.failure.code, 'VALIDATION_FAILED')
  assert.match(missing.failure.message, /zh-CN/)
  assert.equal(git(fx.remoteGit, 'rev-parse', 'refs/heads/dev'), baseline)

  const badState = { schema_version: 1, dev_baseline_sha: baseline, last_published_master_sha: fx.initialDevSha }
  const truncatedState = { ...badState, last_published_master_sha: fx.initialMasterSha }
  for (const payload of ['{', '{}', JSON.stringify(badState), JSON.stringify(truncatedState)]) {
    writeRel(fx.devRoot, PUBLISH_STATE_PATH, payload)
    const tip = commitAll(fx.devRoot, 'seed invalid publication watermark')
    git(fx.devRoot, 'push', 'replay', 'dev')
    const rejected = await publishPureGitGuides(options)
    assert.equal(rejected.failure.code, 'GUIDES_PLAN_FAILED')
    assert.match(rejected.failure.message, /Guides publish state/)
    assert.equal(git(fx.remoteGit, 'rev-parse', 'refs/heads/dev'), tip)
  }
})

test('[WP4b-2] Bootstrap validates both sites at the exact dev candidate, dry-run performs no writes and replay is idempotent', { timeout }, async t => {
  const fx = createIsolatedPureGitFixture(t)
  const baseline = syncFixtureMaster(fx)
  const events = []
  const options = { ...productionOptions(fx), expectedDevSha: baseline, onTiming: e => events.push(e) }
  let preparations = 0
  options.prepareMilvusRepo = () => {
    preparations++
    return fx.upstream.workDir
  }
  const dry = await publishPureGitGuides({
    ...options,
    dryRun: true,
    dependencies: offlineDeps({ pushCandidate: () => assert.fail('dry-run attempted a push') }),
  })
  assert.equal(dry.status, 'dry_run', JSON.stringify(dry.failure))
  assert.equal(dry.diffBaseSource, 'bootstrap')
  assert.equal(dry.commitShas.length, 2)
  assert.equal(dry.resultSha, dry.zhCommitSha)
  assert.equal(dry.sites.en.sharedImages.mode, 'skip')
  assert.deepEqual(events.map(e => e.stage).filter(s => /^en[.]/.test(s)),
    ['en.prepare', 'en.shared-plan', 'en.shared-generate', 'en.cloud-generate', 'en.assembly'])
  assert.ok(events.every(e => e.attempt === 1 && e.outcome === 'completed' &&
    Number.isInteger(e.elapsedMs) && e.elapsedMs >= 0))
  assert.equal(events.some(e => e.stage === 'push'), false)
  for (const site of ['en', 'zh-CN']) {
    const stages = events.filter(e => e.stage.startsWith(`validation.${site}.`)).map(e => e.stage)
    assert.equal(stages[0], `validation.${site}.setup`)
  }
  assert.equal(events.filter(e => e.stage.startsWith('validation.en.check-')).length, 4)
  assert.equal(events.filter(e => e.stage.startsWith('validation.zh-CN.check-')).length, 4)
  assert.doesNotMatch(JSON.stringify(events), /FIXTURE_ROOT|GH_TOKEN|never-sent|test -z/)
  for (const site of ['en', 'zh-CN']) {
    assert.equal(fs.readFileSync(path.join(fx.root, 'validated-' + site), 'utf8').trim(), dry.resultSha)
  }
  assert.equal(preparations, 1)
  assert.equal(git(fx.remoteGit, 'rev-parse', 'refs/heads/dev'), baseline)

  const published = await publishPureGitGuides(options)
  assert.equal(published.status, 'published', JSON.stringify(published.failure))
  assert.equal(git(fx.remoteGit, 'rev-parse', 'refs/heads/dev'), published.resultSha)
  const replay = await publishPureGitGuides({ ...options, expectedDevSha: published.resultSha })
  assert.equal(replay.status, 'no_changes', JSON.stringify(replay.failure))
  assert.equal(replay.diffBaseSource, 'publish_state')
  git(fx.devRoot, 'pull', '--ff-only', 'replay', 'dev')
  const toolingSha = commitMasterChange(fx, { 'README.md': 'tooling only' }, 'tooling change')
  const skipped = await publishPureGitGuides({ ...options, expectedDevSha: syncFixtureMaster(fx), masterSha: toolingSha })
  assert.equal(skipped.status, 'skipped', JSON.stringify(skipped.failure))
  assert.equal(preparations, 2)
})

async function publishInheritedBaseline(fx) {
  const masterSha = commitMasterChange(fx, {
    'localized-docs/zh-CN/guides/pages/quick-start/page.yaml':
      'schema_version: 1\nmode: incremental\nen_source:\n  cloud_page: cloud-guide\n',
  }, 'inherit cloud-guide under a different Chinese page ID')
  const initial = await publishPureGitGuides({ ...productionOptions(fx), masterSha, expectedDevSha: syncFixtureMaster(fx) })
  assert.equal(initial.status, 'published', JSON.stringify(initial.failure))
  assert.equal(initial.plan.zh.affected, true)
  git(fx.devRoot, 'pull', '--ff-only', 'replay', 'dev')
  assert.ok(fs.existsSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/get-started/cloud-guide.md')))
  return initial
}

test('[WP4b] English metadata edits validate the exact English candidate without rebuilding inherited Chinese paths', { timeout }, async t => {
  const fx = createIsolatedPureGitFixture(t)
  const options = productionOptions(fx)
  const initial = await publishInheritedBaseline(fx)
  const cloud = 'cloud-docs/guides/pages/cloud-guide/page.yaml'
  const shared = 'shared-docs/guides/pages/shared-intro/page.yaml'
  const read = file => fs.readFileSync(path.join(fx.masterRoot, file), 'utf8')
  const masterSha = commitMasterChange(fx, {
    [cloud]: read(cloud) + 'metadata:\n  beta: PUBLIC\n',
    [shared]: read(shared) + 'metadata:\n  description: "Updated EN 介绍"\n',
    'README.md': 'Independent tooling changes can accumulate since the last publish.\n',
  }, 'update English metadata')
  const expectedDevSha = syncFixtureMaster(fx)
  const events = []
  const dry = await publishPureGitGuides({
    ...options, masterSha, expectedDevSha, dryRun: true, onTiming: e => events.push(e),
  })
  assert.equal(dry.status, 'dry_run', JSON.stringify(dry.failure))
  assert.equal(dry.diffBaseSource, 'publish_state')
  assert.equal(dry.plan.en.affected, true)
  assert.equal(dry.plan.zh.affected, false)
  assert.deepEqual(dry.plan.zh.reasons, [])
  assert.equal(events.some(e => e.stage.includes('zh-CN')), false)
  assert.equal(fs.readFileSync(path.join(fx.root, 'validated-en'), 'utf8').trim(), dry.resultSha)
  assert.equal(fs.readFileSync(path.join(fx.root, 'validated-zh-CN'), 'utf8').trim(), initial.resultSha)
  assert.equal(git(fx.masterRoot, 'diff', '--name-only', expectedDevSha, dry.resultSha, '--',
    'content/zh-CN', 'generated/zh-CN'), '')
  assert.equal(git(fx.remoteGit, 'rev-parse', 'refs/heads/dev'), expectedDevSha)
})

test('[WP4b] Cloud additions with no Chinese consumers validate only the English candidate', { timeout }, async t => {
  const fx = createIsolatedPureGitFixture(t)
  const initial = await publishInheritedBaseline(fx)
  const toc = 'toc/en/guides/get-started.yaml'
  const changes = { [toc]: fs.readFileSync(path.join(fx.masterRoot, toc), 'utf8') + '  - new-one\n  - new-two\n' }
  for (const id of ['new-one', 'new-two']) {
    const root = 'cloud-docs/guides/pages/' + id
    changes[root + '/page.yaml'] = 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/' + id + '\n'
    changes[root + '/source.md'] = '---\ntitle: ' + id + '\nsummary: Added.\n---\n\n# ' + id + '\n\nAdded.\n'
  }
  const masterSha = commitMasterChange(fx, changes, 'add Cloud guides')
  const expectedDevSha = syncFixtureMaster(fx)
  const events = []
  const dry = await publishPureGitGuides({
    ...productionOptions(fx), masterSha, expectedDevSha, dryRun: true, onTiming: e => events.push(e),
  })
  assert.equal(dry.status, 'dry_run', JSON.stringify(dry.failure))
  assert.equal(dry.plan.zh.affected, false)
  assert.equal(events.some(e => e.stage.includes('zh-CN')), false)
  assert.equal(fs.readFileSync(path.join(fx.root, 'validated-en'), 'utf8').trim(), dry.resultSha)
  assert.equal(fs.readFileSync(path.join(fx.root, 'validated-zh-CN'), 'utf8').trim(), initial.resultSha)
  assert.equal(git(fx.masterRoot, 'diff', '--name-only', expectedDevSha, dry.resultSha, '--',
    'content/zh-CN', 'generated/zh-CN'), '')
  assert.equal(git(fx.remoteGit, 'rev-parse', 'refs/heads/dev'), expectedDevSha)
})

test('[WP4b] Cloud additions keep Chinese checks for differently named consumers or incomplete inputs', t => {
  const fx = createIsolatedPureGitFixture(t)
  const zh = 'localized-docs/zh-CN/guides/pages/quick-start/page.yaml'
  const page = 'cloud-docs/guides/pages/new-one/page.yaml'
  const source = 'cloud-docs/guides/pages/new-one/source.md'
  const toc = 'toc/en/guides/get-started.yaml'
  const yaml = 'schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/new-one\n'
  const { planGuidesIncrementalPublish } = loadTypeScript(path.join(repoRoot, 'packages/docs-tooling/src/toc/core/incremental-plan.ts'))
  for (const [why, config, newPage] of [
    ['consumer', 'schema_version: 1\nmode: incremental\nen_source:\n  cloud_page: new-one\n', yaml],
    ['unreadable', 'invalid: [', yaml],
    ['missing', null, yaml],
    ['invalid addition', 'schema_version: 1\nmode: zh_only\n', 'publish: ['],
  ]) {
    const base = commitMasterChange(fx, { [zh]: config, [page]: null, [source]: null }, why)
    const files = { [page]: newPage, [source]: 'New guide', [toc]: 'pages: [new-one]\n# ' + why }
    const head = commitMasterChange(fx, files, 'add Cloud page')
    const changedPaths = Object.keys(files).sort()
    const plan = planGuidesIncrementalPublish({ changedPaths })
    assert.equal(refineInheritedPublishPlan(fx.masterRoot, base, head, changedPaths, plan), plan, why)
  }
})

test('[WP4b] Incomplete or ambiguous English path evidence always requires Chinese validation', { timeout }, async t => {
  const fx = createIsolatedPureGitFixture(t)
  const options = productionOptions(fx)
  await publishInheritedBaseline(fx)
  const page = 'cloud-docs/guides/pages/cloud-guide/page.yaml'
  const other = 'shared-docs/guides/pages/shared-intro/page.yaml'
  const added = 'cloud-docs/guides/pages/added/page.yaml'
  const zh = 'localized-docs/zh-CN/guides/pages/quick-start/source.md'
  const read = file => fs.readFileSync(path.join(fx.masterRoot, file), 'utf8')
  const original = { [page]: read(page), [other]: read(other), [zh]: read(zh), [added]: null }
  const metadata = original[page] + 'metadata:\n  beta: PUBLIC\n'
  for (const [reason, edits] of [
    ['new page', { [added]: original[page] }],
    ['deleted page', { [other]: null }],
    ['malformed page', { [page]: 'publish: [invalid\n' }],
    ['double byte order mark', { [page]: '\ufeff\ufeff' + metadata }],
    ['duplicate manual', { [page]: original[page] + '  - {manual: guides, path: tutorials/duplicate}\n' }],
    ['invalid metadata', { [page]: original[page] + 'metadata: {unsupported: 1}\n' }],
    ['one moved path', { [other]: original[other].replace('get-started', 'moved') }],
    ['inherited path under a different ID', { [page]: original[page].replace('get-started', 'moved') }],
    ['BYOC path change', { [page]: original[page].replace(/guides-byoc\n    path: tutorials/u, 'guides-byoc\n    path: moved') }],
    ['Chinese edit', { [zh]: original[zh] + '\n中文内容。\n' }],
  ]) {
    const masterSha = commitMasterChange(fx, { ...original, [page]: metadata, ...edits }, reason)
    const expectedDevSha = syncFixtureMaster(fx)
    const dry = await publishPureGitGuides({
      ...options, masterSha, expectedDevSha, dryRun: true, siteValidationCommands: { en: ['true'] },
    })
    assert.equal(dry.plan.zh.affected, true, reason)
    assert.match(dry.failure.message, /Missing production site validation commands for zh-CN/, reason)
    assert.equal(git(fx.remoteGit, 'rev-parse', 'refs/heads/dev'), expectedDevSha)
  }
})

test('[WP4b] Ambiguous English paths in both trees cannot prove safe reuse', t => {
  const fx = createIsolatedPureGitFixture(t)
  const file = 'shared-docs/guides/pages/shared-intro/page.yaml'
  const ambiguous = fs.readFileSync(path.join(fx.masterRoot, file), 'utf8') +
    '  - {manual: guides-byoc, path: tutorials/duplicate}\n'
  const base = commitMasterChange(fx, { [file]: ambiguous }, 'historical duplicate BYOC manual')
  const head = commitMasterChange(fx, { [file]: ambiguous + 'metadata: {beta: PUBLIC}\n' }, 'update metadata only')
  const { planGuidesIncrementalPublish } = loadTypeScript(
    path.join(repoRoot, 'packages/docs-tooling/src/toc/core/incremental-plan.ts'),
  )
  const plan = planGuidesIncrementalPublish({ changedPaths: [file] })
  assert.equal(refineInheritedPublishPlan(fx.masterRoot, base, head, [file], plan), plan)
})

test('[WP4b-3] Shared images are authenticated offline for dry-run, and missing upload credentials block publication', { timeout }, async t => {
  const fx = createIsolatedPureGitFixture(t, { sharedImage: true })
  const baseline = syncFixtureMaster(fx)
  const options = productionOptions(fx)
  const dry = await publishPureGitGuides({
    ...options,
    dryRun: true,
    get imageUploadEnvironment() { assert.fail('dry-run consulted image credentials') },
  })
  assert.equal(dry.status, 'dry_run', JSON.stringify(dry.failure))
  assert.deepEqual(dry.sites.en.sharedImages, { mode: 'skip', count: 1 })
  const failure = await publishPureGitGuides(options)
  assert.equal(failure.failure.code, 'PUBLISH_IMAGE_UPLOAD_FAILED')
  assert.match(failure.failure.message, /explicit AWS credentials/)
  assert.equal(git(fx.remoteGit, 'rev-parse', 'refs/heads/dev'), baseline)
})

test('[WP4b-4] Production stops on drift before writing, never retries a rejected push and retains unknown candidate identity', { timeout }, async t => {
  const fx = createIsolatedPureGitFixture(t)
  syncFixtureMaster(fx)
  let pushes = 0
  const options = {
    ...productionOptions(fx),
    maxAttempts: 3,
    maxProbeAttempts: 1,
    dependencies: offlineDeps({
      pushCandidate() {
        pushes++
        throw new Error('simulated push failure')
      },
      probeRemoteCandidate: () => ({ remoteSha: fx.initialDevSha, containsCandidate: false }),
    }),
  }
  const drift = await publishPureGitGuides({
    ...options,
    prepareMilvusRepo() {
      writeRel(fx.devRoot, 'simulated-writer.txt', 'drift')
      commitAll(fx.devRoot, 'concurrent dev writer')
      git(fx.devRoot, 'push', 'replay', 'dev')
      return fx.upstream.workDir
    },
  })
  assert.equal(drift.failure.code, 'TARGET_DRIFT', JSON.stringify(drift.failure))
  assert.equal(pushes, 0)
  const rejected = await publishPureGitGuides(options)
  assert.equal(rejected.failure.code, 'TARGET_DRIFT_EXHAUSTED')
  assert.equal(pushes, 1)
  const events = []
  options.onTiming = event => {
    events.push(event)
    if (event.stage === 'push') throw new Error('observer failed')
    return Promise.reject(new Error('observer rejected'))
  }
  options.dependencies.probeRemoteCandidate = async () => { throw new Error('unreachable') }
  const unknown = await publishPureGitGuides(options)
  assert.equal(unknown.failure.code, 'REMOTE_STATE_UNKNOWN')
  assert.deepEqual(events.filter(e => e.outcome === 'failed').map(e => e.stage), ['push', 'push_probe'])
  assert.equal(unknown.remoteState, 'unknown')
  assert.equal(unknown.resultSha, null)
  assert.equal(unknown.commitShas.length, 2)
  assert.equal(unknown.commitShas.at(-1), unknown.zhCommitSha)
  assert.equal(pushes, 2)
})

async function bootstrapBaseline(fx, runId = '100', dependencies = offlineDeps()) {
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
    dependencies,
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
    dependencies,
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

test('A filtered checkout authenticates the previous snapshot before reusing shared pages for a Cloud edit', { timeout }, async t => {
  const fx = createIsolatedPureGitFixture(t)
  syncFixtureMaster(fx)
  await bootstrapBaseline(fx)
  const page = 'cloud-docs/guides/pages/cloud-guide/source.md'
  const masterSha = commitMasterChange(fx, {
    [page]: fs.readFileSync(path.join(fx.masterRoot, page), 'utf8') + '\nAn isolated Cloud edit.\n',
  }, 'docs: change the Cloud page')
  const expectedDevSha = syncFixtureMaster(fx)
  const manifest = 'generated/en/manifests/shared-pages/guides/_publication.json'
  const snapshot = 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'
  const authority = JSON.parse(git(fx.devRoot, 'show', 'HEAD:' + manifest))
  assert.ok(authority.baseline_snapshot)
  const previous = git(fx.devRoot, 'rev-parse', `${authority.dev_commit}:${snapshot}`)
  assert.notEqual(previous, git(fx.devRoot, 'rev-parse', 'HEAD:' + snapshot))

  // A file:// remote exercises Git's promisor protocol without external access.
  const original = process.env.GIT_NO_LAZY_FETCH
  const protocol = process.env.GIT_ALLOW_PROTOCOL
  t.after(() => {
    if (original === undefined) delete process.env.GIT_NO_LAZY_FETCH
    else process.env.GIT_NO_LAZY_FETCH = original
    if (protocol === undefined) delete process.env.GIT_ALLOW_PROTOCOL
    else process.env.GIT_ALLOW_PROTOCOL = protocol
  })
  process.env.GIT_ALLOW_PROTOCOL = 'file'
  delete process.env.GIT_NO_LAZY_FETCH
  git(fx.remoteGit, 'config', 'uploadpack.allowFilter', 'true')
  const repo = path.join(fx.root, 'filtered')
  git(fx.root, 'clone', '--quiet', '--filter=blob:none', '--origin', 'replay', '--branch', 'master',
    pathToFileURL(fx.remoteGit).href, repo)
  git(repo, 'switch', '--detach', expectedDevSha)
  git(repo, 'switch', '--detach', masterSha)
  const hasPrevious = () => spawnSync('git', ['--no-lazy-fetch', 'cat-file', '-e', previous],
    { cwd: repo, env: cleanLarkEnv() }).status === 0
  assert.equal(hasPrevious(), false)

  const options = {
    ...productionOptions(fx), repositoryRoot: repo, masterSha, expectedDevSha, dryRun: true,
    dependencies: offlineDeps(),
  }

  // Fall back to normal verified generation when lazy fetching is prohibited.
  process.env.GIT_NO_LAZY_FETCH = '1'
  const restricted = await publishPureGitGuides(options)
  assert.equal(restricted.status, 'dry_run', JSON.stringify(restricted.failure))
  assert.equal(restricted.sites.en.sharedSkipped, false)
  assert.match(restricted.sites.en.sharedSkipReason, /^baseline-evidence-check-failed:/)
  assert.equal(hasPrevious(), false)
  delete process.env.GIT_NO_LAZY_FETCH

  const result = await publishPureGitGuides(options)
  assert.equal(result.status, 'dry_run', JSON.stringify(result.failure))
  assert.equal(result.sites.en.sharedSkipped, true, result.sites.en.sharedSkipReason)
  assert.equal(hasPrevious(), true)
  assert.equal(git(repo, 'diff', '--name-only', restricted.resultSha, result.resultSha, '--', 'content', 'generated/en/sidebars'), '')
  assert.equal(git(fx.remoteGit, 'rev-parse', 'dev'), expectedDevSha)

  // A present object cannot bless a mismatched copy in the retained evidence.
  writeRel(fx.devRoot, manifest, JSON.stringify({ ...authority, baseline_snapshot: authority.baseline_snapshot + ' ' }))
  const damaged = commitAll(fx.devRoot, 'fixture: change the embedded snapshot only')
  git(fx.devRoot, 'push', 'replay', 'dev')
  const mismatch = await publishPureGitGuides({ ...options, expectedDevSha: damaged })
  assert.equal(mismatch.status, 'dry_run', JSON.stringify(mismatch.failure))
  assert.equal(mismatch.sites.en.sharedSkipped, false)
  assert.match(mismatch.sites.en.sharedSkipReason, /activation baseline snapshot mismatch/)
  assert.equal(git(fx.remoteGit, 'rev-parse', 'dev'), damaged)

  // Even a byte-identical snapshot must come from the dev baseline's ancestry.
  const unrelated = git(fx.devRoot, 'commit-tree', authority.dev_commit + '^{tree}', '-m', 'unrelated history')
  git(repo, 'fetch', '--quiet', '--no-tags', fx.devRoot, unrelated)
  assert.equal(git(repo, 'rev-parse', unrelated + ':' + snapshot), previous)
  writeRel(fx.devRoot, manifest, JSON.stringify({
    ...authority, dev_commit: unrelated,
    alias_evidence: { dev_commit: unrelated, snapshots: [], caches: [], gaps: [] },
  }))
  // The original publication checks alone accept these bytes and bindings.
  const { publishedEvidence } = require('../../packages/docs-tooling/src/lark/sharedPagePublication')
  publishedEvidence(fx.devRoot, JSON.parse(git(fx.devRoot, 'show', 'HEAD:' + snapshot)))
  const detached = commitAll(fx.devRoot, 'fixture: reference a disconnected snapshot')
  git(fx.devRoot, 'push', 'replay', 'dev')
  const disconnected = await publishPureGitGuides({ ...options, expectedDevSha: detached })
  assert.equal(disconnected.status, 'dry_run', JSON.stringify(disconnected.failure))
  assert.equal(disconnected.sites.en.sharedSkipped, false)
  assert.match(disconnected.sites.en.sharedSkipReason, /^baseline-evidence-check-failed:/)
  assert.equal(git(fx.remoteGit, 'rev-parse', 'dev'), detached)
})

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
    prepareMilvusRepo: () => assert.fail('a cloud-only change must reuse authenticated shared pages'),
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
  // P0-1: compiler-kernel rebuildAll MUST bypass baseline cloud reuse for every cloud page
  assert.deepEqual(mixedRes.sites.en.cloudOutcomes, { success: 3 })
  assert.equal(mixedRes.sites.en.cloudOutcomes.reused, undefined)
  const devAfterMixed = syncDevCheckout(fx)
  assert.equal(devAfterMixed, mixedRes.resultSha)

  // 4d. Zero-output Guides diff (unlisted draft cloud-docs page not mounted in TOC) -> advances state ONLY without emitting docs(guides): publish fetched content!
  const zeroDiffSha = commitMasterChange(
    fx,
    { 'cloud-docs/guides/pages/wip-draft/source.md': '# Unlisted WIP Draft\n' },
    'docs: add unlisted wip-draft cloud page not yet mounted in TOC',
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
  const planningEvents = []
  const forbiddenRes = await publishPureGitGuides({
    onTiming: event => planningEvents.push(event),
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
  assert.equal(planningEvents.at(-1).stage, 'plan')
  assert.equal(planningEvents.at(-1).outcome, 'failed')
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

test('[WP4a-6] P0-1 & P1-2: rebuildAll bypasses baseline cache reuse for ZH config/kernel and EN mdx kernel', { timeout }, async t => {
  const { fx } = await cloneConvergedFixture(t)

  // 6a. ZH config/guides/zh-CN/Variables.json edit -> zh.rebuildAll === true -> ALL 3 ZH pages rebuilt (zero reused)
  const currentZhVars = JSON.parse(
    fs.readFileSync(path.join(fx.masterRoot, 'config/guides/zh-CN/Variables.json'), 'utf8'),
  )
  const zhConfigSha = commitMasterChange(
    fx,
    {
      'config/guides/zh-CN/Variables.json': `${JSON.stringify({ ...currentZhVars, _rebuildMarker: 'p0-1' }, null, 2)}\n`,
    },
    'docs(zh-CN): update zh-CN Variables.json config',
  )
  const zhRebuildRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: zhConfigSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '601',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(zhRebuildRes.status, 'published', `ZH rebuildAll failed: ${JSON.stringify(zhRebuildRes.failure)}`)
  assert.equal(zhRebuildRes.route, 'guides-only')
  assert.equal(zhRebuildRes.plan.en.affected, false)
  assert.equal(zhRebuildRes.plan.zh.affected, true)
  assert.equal(zhRebuildRes.plan.zh.rebuildAll, true)
  assert.deepEqual(zhRebuildRes.sites['zh-CN'].localizedOutcomes, { success: 3 })
  assert.equal(zhRebuildRes.sites['zh-CN'].localizedOutcomes.reused, undefined)
  syncDevCheckout(fx)

  // 6b. P1-2: EN packages/docs-tooling/src/mdx/ kernel change -> mixed, EN rebuildAll + needsUpstreamMilvusRepo, ALL shared & cloud pages rebuilt (zero reused)
  const mdxKernelSha = commitMasterChange(
    fx,
    { 'packages/docs-tooling/src/mdx/validate.cjs': "'use strict'\nmodule.exports = { marker: 1 }\n" },
    'feat(mdx): update mdx compiler kernel',
  )
  const mdxRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: mdxKernelSha,
    milvusRepo: fx.upstream.workDir,
    runnerTemp: fx.runnerTemp,
    runId: '602',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(mdxRes.status, 'published', `MDX kernel rebuildAll failed: ${JSON.stringify(mdxRes.failure)}`)
  assert.equal(mdxRes.route, 'mixed')
  assert.equal(mdxRes.plan.needsToolingSync, true)
  assert.equal(mdxRes.plan.en.rebuildAll, true)
  assert.equal(mdxRes.plan.en.needsUpstreamMilvusRepo, true)
  assert.equal(mdxRes.sites.en.sharedSkipped, false)
  assert.deepEqual(mdxRes.sites.en.sharedOutcomes, { success: 1 })
  assert.equal(mdxRes.sites.en.sharedOutcomes.reused, undefined)
  assert.deepEqual(mdxRes.sites.en.cloudOutcomes, { success: 3 })
  assert.equal(mdxRes.sites.en.cloudOutcomes.reused, undefined)
})

test('[WP4a-7] P0-2: Adding a cloud-docs page + TOC update followed by cloud-docs-only edits with milvusRepo: null never fails with MISSING_MILVUS_REPO', { timeout }, async t => {
  const { fx } = await cloneConvergedFixture(t)

  // PR #1: Add a brand-new cloud-docs page AND add it to toc/en/guides/get-started.yaml
  const addCloudSha = commitMasterChange(
    fx,
    {
      'toc/en/guides/get-started.yaml': [
        'pages:',
        '  - shared-intro',
        '  - cloud-guide',
        '  - second-cloud',
        '  - third-cloud',
        '',
      ].join('\n'),
      'cloud-docs/guides/pages/third-cloud/page.yaml': [
        'schema_version: 1',
        'publish:',
        '  - manual: guides',
        '    path: tutorials/get-started/third-cloud',
        '',
      ].join('\n'),
      'cloud-docs/guides/pages/third-cloud/source.md': [
        '---',
        'title: Third Cloud Guide',
        'summary: Third pure Git cloud guide.',
        '---',
        '',
        '# Third Cloud Guide',
        '',
        'Third cloud guide initial content.',
        '',
      ].join('\n'),
    },
    'docs: add third-cloud page and update EN TOC',
  )

  const addRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: addCloudSha,
    milvusRepo: fx.upstream.workDir,
    runnerTemp: fx.runnerTemp,
    runId: '701',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(addRes.status, 'published', `PR #1 add cloud page failed: ${JSON.stringify(addRes.failure)}`)
  assert.equal(addRes.plan.en.tocChanged, true)
  assert.equal(addRes.plan.en.needsUpstreamMilvusRepo, true)
  syncDevCheckout(fx)
  assert.ok(fs.existsSync(path.join(fx.devRoot, 'content/en/guides/tutorials/get-started/third-cloud.md')))

  // PR #2: Pure cloud-docs in-place edit (dev_page_index now has third-cloud.md!) with milvusRepo: null
  const edit1Sha = commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/cloud-guide/source.md': [
        '---',
        'title: Cloud Guide',
        'summary: Post-add cloud edit 1.',
        '---',
        '',
        '# Cloud Guide',
        '',
        'Post-add cloud-guide edit with zero milvusRepo.',
        '',
      ].join('\n'),
    },
    'docs: edit cloud-guide after third-cloud addition',
  )
  const edit1Res = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: edit1Sha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '702',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(edit1Res.status, 'published', `PR #2 post-add cloud edit failed: ${JSON.stringify(edit1Res.failure)}`)
  assert.equal(edit1Res.plan.en.needsUpstreamMilvusRepo, false)
  assert.equal(edit1Res.sites.en.sharedSkipped, true)
  assert.equal(edit1Res.sites.en.sharedSkipReason, 'baseline-match-dev-page-index-only-drift')
  assert.deepEqual(edit1Res.sites.en.cloudOutcomes, { success: 1, reused: 3 })
  syncDevCheckout(fx)

  // PR #3: Second consecutive cloud-docs-only edit with milvusRepo: null MUST also succeed cleanly
  const edit2Sha = commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/second-cloud/source.md': [
        '---',
        'title: Second Cloud Guide',
        'summary: Post-add cloud edit 2.',
        '---',
        '',
        '# Second Cloud Guide',
        '',
        'Second consecutive cloud edit with zero milvusRepo.',
        '',
      ].join('\n'),
    },
    'docs: edit second-cloud after third-cloud addition',
  )
  const edit2Res = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: edit2Sha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '703',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(edit2Res.status, 'published', `PR #3 consecutive cloud edit failed: ${JSON.stringify(edit2Res.failure)}`)
  assert.equal(edit2Res.sites.en.sharedSkipped, true)
  assert.deepEqual(edit2Res.sites.en.cloudOutcomes, { success: 1, reused: 3 })
  syncDevCheckout(fx)

  // PR #4: Editing a shared-docs entry in toc/en/guides/get-started.yaml sets needsUpstreamMilvusRepo: true and succeeds cleanly
  const tocSharedSha = commitMasterChange(
    fx,
    {
      'toc/en/guides/get-started.yaml': [
        'pages:',
        '  - { page: shared-intro, label: Shared Intro Updated }',
        '  - cloud-guide',
        '  - second-cloud',
        '  - third-cloud',
        '',
      ].join('\n'),
    },
    'docs: relabel shared-intro in EN TOC',
  )
  const tocSharedRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: tocSharedSha,
    milvusRepo: fx.upstream.workDir,
    runnerTemp: fx.runnerTemp,
    runId: '704',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(tocSharedRes.status, 'published', `PR #4 TOC shared edit failed: ${JSON.stringify(tocSharedRes.failure)}`)
  assert.equal(tocSharedRes.plan.en.needsUpstreamMilvusRepo, true)
  assert.equal(tocSharedRes.sites.en.sharedSkipped, false)
})

test('Cloud TOC reuse rejects a move, a changed target, a duplicate record and a mixed shared edit', () => {
  const plan = { tocChanged: true, rebuildAll: false, cloudPages: ['new'], sharedPages: [], reasons: ['toc-en-guides', 'cloud-page:new'] }
  const cloud = slug => ({
    record_id: 'record-' + slug, slug, placement_type: 'canonical', source_kind: 'cloud-page',
    cloud_page: { page: slug, channel: 'current' }, targets: ['zilliz.saas'],
  })
  const current = { navigation_records: [cloud('current')] }
  const check = (rows, overrides = {}) => isCloudTocAppend({ ...plan, ...overrides }, current, { navigation_records: rows })
  const rows = [cloud('current'), cloud('new')]
  assert.equal(check(rows), true)
  assert.equal(check(rows, { rebuildAll: true }), false)
  assert.equal(check(rows, { sharedPages: ['shared'] }), false)
  assert.equal(check(rows, { reasons: [...plan.reasons, 'unknown'] }), false)
  assert.equal(check([rows[1]]), false)
  assert.equal(isCloudTocAppend(plan, { navigation_records: [rows[0], cloud('later')] },
    { navigation_records: [cloud('later'), ...rows] }), false)
  assert.equal(check([cloud('renamed'), rows[1]]), false)
  assert.equal(check([{ ...rows[0], targets: ['zilliz.byoc'] }, rows[1]]), false)
  assert.equal(check([rows[0], { ...rows[1], record_id: rows[0].record_id }]), false)
  assert.equal(check([rows[0], { ...rows[1], source_kind: 'shared-page' }]), false)
})

test('Cloud page index growth must preserve the old files and add only unique published slugs', async t => {
  const root = makeTempDir(t, 'cloud-index-')
  const file = name => ({ path: `content/en/guides/${name}.md`, sha256: 'a'.repeat(64) })
  const existing = file('old')
  const added = file('new')
  const receipts = [{ inputs: { dev: { files: [existing] }, fetch: { active: {} } } }]
  const cloud_page = { page: 'new', page_url: 'chapter/new', inputs_sha256: 'c'.repeat(64), record: 'new.json' }
  const owner = { source_kind: 'cloud-page', placement_type: 'canonical', output_paths: [added.path], slug: 'new', cloud_page }
  const page = { ...cloud_page, status: 'published', outputs: [{ path: added.path, sha256: added.sha256 }] }
  const shared = { cache_eligible: true, fallbacks: [] }
  const check = (files, records = [owner], pages = [page], authority = shared) =>
    verifyCloudPageIndex({
      baselineRoot: root, devFiles: files, previousSnapshot: { records },
      receiptsByRecordId: receipts, baselineAuthority: authority, cloudPages: pages,
    })
  writeRel(root, existing.path, '---\nslug: old\n---\n')
  writeRel(root, added.path, '---\nslug: new\n---\n')
  assert.equal(await check([existing, added]), true)
  assert.equal(await check([existing, added], []), false)
  assert.equal(await check([existing, added], [owner], []), false)
  assert.equal(await check([existing, added], [owner], [{ ...page, outputs: [] }]), false)
  assert.equal(await check([existing, added], [owner], [{ ...page, inputs_sha256: 'd'.repeat(64) }]), false)
  assert.equal(await check([existing, added], [owner], [{ ...page, status: 'fallback' }]), false)
  assert.equal(await check([existing, added], [owner], [page], { ...shared, cache_eligible: false }), false)
  assert.equal(await check([existing, added], [owner], [page], { ...shared, fallbacks: [{}] }), false)
  assert.equal(await check([existing, added], [{ ...owner, slug: 'other' }]), false)
  assert.equal(await check([added]), false)
  assert.equal(await check([{ ...existing, sha256: 'b'.repeat(64) }, added]), false)
  writeRel(root, added.path, '---\nslug: old\n---\n')
  await assert.rejects(check([existing, added]), /Duplicate Cloud slug/)
})

test('Consecutive Cloud additions keep authenticated shared outputs without fetching Milvus', { timeout }, async t => {
  const { fx } = await cloneConvergedFixture(t)
  // First activation also updates shared MDX. Publish the steady tree once
  // more so the retained dev inputs include the activated files.
  const stable = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot, remote: 'replay', targetBranch: 'dev', masterSha: fx.initialMasterSha,
    milvusRepo: fx.upstream.workDir, runnerTemp: fx.runnerTemp, runId: '700', forceBootstrap: true,
    environment: cleanLarkEnv(), dependencies: offlineDeps(),
  })
  assert.equal(stable.status, 'published', JSON.stringify(stable.failure))
  const devTip = syncDevCheckout(fx)
  const toc = 'toc/en/guides/get-started.yaml'
  const shared = 'generated/en/manifests/shared-pages/guides/shared-intro.json'
  const receipt = git(fx.devRoot, 'rev-parse', `${devTip}:${shared}`)
  const add = async (page, runId) => {
    const dir = `cloud-docs/guides/pages/${page}`
    const masterSha = commitMasterChange(fx, {
      [toc]: fs.readFileSync(path.join(fx.masterRoot, toc), 'utf8') + `  - ${page}\n`,
      [`${dir}/page.yaml`]: `schema_version: 1\npublish:\n  - manual: guides\n    path: tutorials/get-started/${page}\n`,
      [`${dir}/source.md`]: `---\ntitle: ${page}\nsummary: Additional Cloud guide.\n---\n\n# ${page}\n\nNew page.\n`,
    }, `docs: add ${page} to Guides`)
    const result = await publishPureGitGuides({
      repositoryRoot: fx.masterRoot, remote: 'replay', targetBranch: 'dev', masterSha,
      runnerTemp: fx.runnerTemp, runId, environment: cleanLarkEnv(), dependencies: offlineDeps(),
    })
    assert.equal(result.status, 'published', JSON.stringify(result.failure))
    assert.equal(result.plan.en.needsUpstreamMilvusRepo, true)
    assert.equal(result.sites.en.sharedSkipped, true)
    const tip = syncDevCheckout(fx)
    assert.equal(git(fx.devRoot, 'rev-parse', `${tip}:${shared}`), receipt)
    assert.match(git(fx.devRoot, 'show', `${tip}:content/en/guides/tutorials/get-started/${page}.md`), /New page\./)
    return result.sites.en.sharedSkipReason
  }
  assert.equal(await add('studio-gallery', '705'), 'baseline-verbatim-match')
  assert.equal(await add('create-notebooks', '706'), 'baseline-match-dev-page-index-only-drift')
})

test('[WP4a-8] P0-3: Retiring the last shared-docs page rebinds retained _publication.json without deadlocking subsequent cloud-docs and TOC publishes', { timeout }, async t => {
  const { fx } = await cloneConvergedFixture(t)

  // Step 1: Mark the sole shared-docs page as channel: retire-in-next
  const markRetireSha = commitMasterChange(
    fx,
    {
      'toc/en/guides/get-started.yaml': [
        'pages:',
        '  - { page: shared-intro, channel: retire-in-next }',
        '  - cloud-guide',
        '  - second-cloud',
        '',
      ].join('\n'),
    },
    'docs: mark shared-intro as retire-in-next',
  )
  const markRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: markRetireSha,
    milvusRepo: fx.upstream.workDir,
    runnerTemp: fx.runnerTemp,
    runId: '801',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(markRes.status, 'published', `Step 1 retire-in-next failed: ${JSON.stringify(markRes.failure)}`)
  syncDevCheckout(fx)

  // Step 2: Remove shared-intro from TOC and delete shared-docs/guides/pages/shared-intro/
  const retireSha = commitMasterChange(
    fx,
    {
      'toc/en/guides/get-started.yaml': [
        'pages:',
        '  - cloud-guide',
        '  - second-cloud',
        '',
      ].join('\n'),
      'shared-docs/guides/pages/shared-intro/page.yaml': null,
      'shared-docs/guides/pages/shared-intro/lock.yaml': null,
    },
    'docs: retire last shared-docs page shared-intro',
  )
  const retireRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: retireSha,
    milvusRepo: fx.upstream.workDir,
    runnerTemp: fx.runnerTemp,
    runId: '802',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(retireRes.status, 'published', `Step 2 retire last shared page failed: ${JSON.stringify(retireRes.failure)}`)
  syncDevCheckout(fx)
  assert.equal(fs.existsSync(path.join(fx.devRoot, 'generated/en/manifests/shared-pages/guides/active.json')), false)
  assert.equal(fs.existsSync(path.join(fx.devRoot, 'generated/en/manifests/shared-pages/guides/shared-intro.json')), false)
  assert.equal(fs.existsSync(path.join(fx.devRoot, 'content/en/guides/tutorials/get-started/shared-intro.md')), false)
  assert.equal(fs.existsSync(path.join(fx.devRoot, 'generated/en/manifests/shared-pages/guides/_publication.json')), true)

  // Step 3: Subsequent cloud-docs-only PR with milvusRepo: null MUST rebind _publication.json and succeed!
  const cloudAfterRetireSha = commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/cloud-guide/source.md': [
        '---',
        'title: Cloud Guide',
        'summary: Cloud update after retiring last shared page.',
        '---',
        '',
        '# Cloud Guide',
        '',
        'Post-retirement cloud-guide content.',
        '',
      ].join('\n'),
    },
    'docs: update cloud-guide after retiring last shared page',
  )
  const cloudAfterRetireRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: cloudAfterRetireSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '803',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(
    cloudAfterRetireRes.status,
    'published',
    `Step 3 cloud publish after last shared retirement failed: ${JSON.stringify(cloudAfterRetireRes.failure)}`,
  )
  assert.equal(cloudAfterRetireRes.sites.en.sharedSkipped, true)
  assert.equal(cloudAfterRetireRes.sites.en.sharedSkipReason, 'zero-shared-pages-with-retained-authority')
  syncDevCheckout(fx)
  const devAuthority = JSON.parse(
    fs.readFileSync(path.join(fx.devRoot, 'generated/en/manifests/shared-pages/guides/_publication.json'), 'utf8'),
  )
  const devSnapshot = JSON.parse(
    fs.readFileSync(path.join(fx.devRoot, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'), 'utf8'),
  )
  assert.equal(devAuthority.effective_sha256, hashSnapshot(devSnapshot))

  // Step 4: Subsequent TOC reorder (needsUpstreamMilvusRepo: true, zero shared pages) with milvusRepo: null MUST also rebind cleanly!
  const tocAfterRetireSha = commitMasterChange(
    fx,
    {
      'toc/en/guides/get-started.yaml': [
        'pages:',
        '  - second-cloud',
        '  - cloud-guide',
        '',
      ].join('\n'),
    },
    'docs: reorder cloud pages in TOC after zero shared pages',
  )
  const tocAfterRetireRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: tocAfterRetireSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '804',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(
    tocAfterRetireRes.status,
    'published',
    `Step 4 TOC reorder after zero shared pages failed: ${JSON.stringify(tocAfterRetireRes.failure)}`,
  )
  assert.equal(tocAfterRetireRes.sites.en.sharedSkipReason, 'zero-shared-pages-with-retained-authority')
})

test('[WP4a-9] P0-4: Preserves master-owned lark/meta/schema/meta.json & home.md and runs siteValidationCommands on a hydrated validation worktree BEFORE push', { timeout }, async t => {
  const { fx } = await cloneConvergedFixture(t)
  git(fx.masterRoot, 'config', 'user.name', 'Fixture owner')

  // Seed stale dev copies of lark/meta/schema/meta.json, home.md, AND dev-only ja-JP localization inputs
  writeRel(fx.devRoot, 'packages/docs-tooling/src/lark/meta/schema/meta.json', '{"owner":"stale-dev-schema"}\n')
  writeRel(fx.devRoot, 'content/en/guides/tutorials/home.md', '---\ntitle: Stale Dev Home\n---\n# Stale Dev Home\n')
  writeRel(
    fx.devRoot,
    'i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/get-started/cloud-guide.md',
    '---\ntitle: クラウドガイド\n---\n# クラウドガイド\n',
  )
  // Also seed a stale guides-source-snapshot-effective.json on dev to prove P1-5 cleans it before build
  writeRel(
    fx.devRoot,
    'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-effective.json',
    '{"stale":true}\n',
  )
  git(fx.devRoot, 'add', '-A')
  writeRel(fx.devRoot, 'deploy/contracts/localization-inputs.inventory.json', await expectedInventoryJson(fx.devRoot))
  commitAll(fx.devRoot, 'chore: seed stale dev schema, ja-JP input, and stale effective report')
  git(fx.devRoot, 'push', 'replay', 'dev')

  // Master owns authoritative lark/meta/schema/meta.json and home.md, plus edits cloud-guide
  const masterSha1 = commitMasterChange(
    fx,
    {
      'packages/docs-tooling/src/lark/meta/schema/meta.json': '{"owner":"master-authoritative-schema"}\n',
      'content/en/guides/tutorials/home.md': '---\ntitle: Master Home\n---\n# Master Home\n',
      'cloud-docs/guides/pages/cloud-guide/source.md': [
        '---',
        'title: Cloud Guide',
        'summary: Hydrated validation test.',
        '---',
        '',
        '# Cloud Guide',
        '',
        'HYDRATED_VALIDATION_MARKER body.',
        '',
      ].join('\n'),
    },
    'docs: update cloud-guide alongside authoritative master schema and home',
  )

  const checkScript = path.join(fx.root, 'verify-hydrated-validation.mjs')
  const provenanceUrl = pathToFileURL(path.join(repoRoot, 'scripts/build/write-provenance.mjs')).href
  fs.writeFileSync(
    checkScript,
    [
      "import assert from 'node:assert/strict'",
      "import { execFileSync } from 'node:child_process'",
      "import fs from 'node:fs'",
      "import path from 'node:path'",
      `import { localizationInputInventoryFile, localizationInputInventoryPaths } from ${JSON.stringify(provenanceUrl)}`,
      'const cwd = process.cwd()',
      'const schema = JSON.parse(fs.readFileSync(path.join(cwd, "packages/docs-tooling/src/lark/meta/schema/meta.json"), "utf8"))',
      'assert.equal(schema.owner, "master-authoritative-schema")',
      'const home = fs.readFileSync(path.join(cwd, "content/en/guides/tutorials/home.md"), "utf8")',
      'assert.match(home, /Master Home/u)',
      'assert.equal(fs.existsSync(path.join(cwd, "i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/get-started/cloud-guide.md")), true)',
      'assert.equal(fs.existsSync(path.join(cwd, ".translation-cache/ja-JP.json")), true)',
      'const updatedDoc = fs.readFileSync(path.join(cwd, "content/en/guides/tutorials/get-started/cloud-guide.md"), "utf8")',
      'assert.match(updatedDoc, /HYDRATED_VALIDATION_MARKER/u)',
      'const actualInventory = fs.readFileSync(path.join(cwd, localizationInputInventoryFile), "utf8")',
      'const expectedPaths = localizationInputInventoryPaths(cwd)',
      'const expectedInventory = `${JSON.stringify({ schemaVersion: 1, paths: expectedPaths }, null, 2)}\\n`',
      'assert.equal(actualInventory, expectedInventory)',
      'assert.equal(expectedPaths.includes("i18n/ja-JP/docusaurus-plugin-content-docs/current/tutorials/get-started/cloud-guide.md"), true)',
      'const status = execFileSync("git", ["status", "--porcelain"], { cwd, encoding: "utf8" }).trim()',
      'assert.equal(status, "")',
    ].join('\n'),
    'utf8',
  )

  const okRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    dependencyRoot: repoRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: masterSha1,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '901',
    siteValidationCommands: {
      en: [`${JSON.stringify(process.execPath)} ${JSON.stringify(checkScript)}`],
    },
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(okRes.status, 'published', `Hydrated validation publish failed: ${JSON.stringify(okRes.failure)}`)
  assert.equal(git(fx.masterRoot, 'config', '--local', 'user.name'), 'Fixture owner')
  const devAfterOk = syncDevCheckout(fx)
  assert.equal(devAfterOk, okRes.resultSha)

  // 9b. Failing siteValidationCommands aborts with VALIDATION_FAILED BEFORE pushing dev, and cleans up validationWorktree
  const masterSha2 = commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/cloud-guide/source.md': [
        '---',
        'title: Cloud Guide',
        'summary: Should be blocked by validation.',
        '---',
        '',
        '# Cloud Guide',
        '',
        'BLOCKED_BY_VALIDATION body.',
        '',
      ].join('\n'),
    },
    'docs: edit cloud-guide blocked by validation',
  )
  const failRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    dependencyRoot: repoRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: masterSha2,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '902',
    siteValidationCommands: {
      en: ['exit 17'],
    },
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(failRes.status, 'publish_failed')
  assert.equal(failRes.failure.code, 'VALIDATION_FAILED')
  assert.equal(failRes.failure.phase, 'validation')
  assert.equal(syncDevCheckout(fx), devAfterOk)
  assert.deepEqual(
    fs.readdirSync(fx.runnerTemp).filter(name => name.startsWith('pure-git-')),
    [],
  )
})

test('[WP4a-10] P1-3 baseMasterSha precedence, P1-4 image_base_url check, and P1-5 ZH page deletion + last EN cloud page retirement', { timeout }, async t => {
  const { fx } = await cloneConvergedFixture(t)

  // 10a. P1-3: Explicit baseMasterSha takes precedence over publishState.last_published_master_sha
  const masterSha1 = commitMasterChange(
    fx,
    {
      'cloud-docs/guides/pages/cloud-guide/source.md': [
        '---',
        'title: Cloud Guide',
        'summary: Explicit base test.',
        '---',
        '',
        '# Cloud Guide',
        '',
        'Explicit baseMasterSha test content.',
        '',
      ].join('\n'),
    },
    'docs: update cloud-guide for explicit base test',
  )
  const firstPub = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: masterSha1,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '1001',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(firstPub.status, 'published', `Initial publish failed: ${JSON.stringify(firstPub.failure)}`)
  syncDevCheckout(fx)

  // Now last_published_master_sha === masterSha1; supplying explicit baseMasterSha: initialMasterSha MUST be honored!
  const explicitDryRun = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: masterSha1,
    baseMasterSha: fx.initialMasterSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '1002',
    dryRun: true,
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(explicitDryRun.diffBaseSource, 'explicit')
  assert.equal(explicitDryRun.baseMasterSha, fx.initialMasterSha)
  assert.equal(explicitDryRun.route, 'guides-only')

  // 10b. P1-4: canSkipSharedGeneration rejects when baseline receipt has images with a mismatched image_base_url
  const baselineCopy = makeTempDir(t, 'replay-p1-4-baseline-')
  fs.cpSync(fx.devRoot, baselineCopy, { recursive: true })
  const receiptPath = path.join(baselineCopy, 'generated/en/manifests/shared-pages/guides/shared-intro.json')
  const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'))
  const imgDigest = 'a'.repeat(64)
  receipt.inputs.images = [{ source: 'diagram.png', sha256: imgDigest, object: `shared/${imgDigest}.png` }]
  receipt.inputs.fetch.image_base_url = 'https://old-cdn.example.com'
  fs.writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8')
  const snap = JSON.parse(
    fs.readFileSync(path.join(baselineCopy, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'), 'utf8'),
  )
  const sharedRec = snap.records.find(r => r.source_kind === 'shared-page')
  const imgSkipCheck = canSkipSharedGeneration({
    preparation: {
      inputs: { [sharedRec.record_id]: { identity: sharedRec.shared_page } },
      errors: [],
    },
    candidateSnapshot: snap,
    baselineRoot: baselineCopy,
    imageBaseUrl: 'https://assets.zilliz.com',
  })
  assert.equal(imgSkipCheck.skip, false)
  assert.equal(imgSkipCheck.reason, `image-base-url-changed:${sharedRec.record_id}`)

  // 10c. P1-5: Removing a ZH localized-docs page in pure-Git mode cleanly deletes its .md, receipt, active entry, and manifest entry
  const removeZhSha = commitMasterChange(
    fx,
    {
      'toc/zh-CN/guides/index.yaml': [
        'sections:',
        '  - { group: 从这里开始, file: get-started.yaml, key: category:tutorials/get-started }',
        '  - { group: 工具, file: tools.yaml, key: category:tutorials/tools }',
        '',
      ].join('\n'),
      'toc/zh-CN/guides/releases.yaml': null,
      'localized-docs/zh-CN/guides/pages/release-notes-2604/page.yaml': null,
      'localized-docs/zh-CN/guides/pages/release-notes-2604/source.md': null,
    },
    'docs(zh-CN): remove release-notes-2604 page in pure-Git TOC',
  )
  const removeZhRes = await publishPureGitGuides({
    repositoryRoot: fx.masterRoot,
    remote: 'replay',
    targetBranch: 'dev',
    masterSha: removeZhSha,
    milvusRepo: null,
    runnerTemp: fx.runnerTemp,
    runId: '1003',
    environment: cleanLarkEnv(),
    dependencies: offlineDeps(),
  })
  assert.equal(removeZhRes.status, 'published', `ZH page removal failed: ${JSON.stringify(removeZhRes.failure)}`)
  syncDevCheckout(fx)
  assert.equal(
    fs.existsSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/get-started/release-notes/release-notes-2604.md')),
    false,
  )
  assert.equal(
    fs.existsSync(path.join(fx.devRoot, 'generated/zh-CN/manifests/localized-pages/guides/release-notes-2604.json')),
    false,
  )
  const zhActive = JSON.parse(
    fs.readFileSync(path.join(fx.devRoot, 'generated/zh-CN/manifests/localized-pages/guides/active.json'), 'utf8'),
  )
  assert.equal(zhActive.pages.some(p => p.page === 'release-notes-2604'), false)

  // 10d. P1-5: Retiring the last EN cloud-docs page cleans up orphaned .md, receipt, and active.json instead of skipping
  const cloudRetireWs = makeTempDir(t, 'replay-p1-5-cloud-retire-')
  fs.cpSync(fx.masterRoot, cloudRetireWs, { recursive: true })
  for (const dir of ['content', 'generated', 'packages/docs-tooling/src/lark/meta/snapshots']) {
    fs.cpSync(path.join(fx.devRoot, dir), path.join(cloudRetireWs, dir), { recursive: true, force: true })
  }
  const snapNoCloudPath = path.join(cloudRetireWs, 'tmp-candidate-no-cloud.json')
  const prevSnap = JSON.parse(
    fs.readFileSync(path.join(fx.devRoot, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'), 'utf8'),
  )
  const noCloudSnap = {
    ...prevSnap,
    records: prevSnap.records.filter(r => r.source_kind !== 'cloud-page'),
    navigation_records: prevSnap.navigation_records.filter(r => r.source_kind !== 'cloud-page'),
  }
  fs.writeFileSync(snapNoCloudPath, `${JSON.stringify(noCloudSnap, null, 2)}\n`, 'utf8')
  const cloudRetireBundleDir = path.join(cloudRetireWs, 'tmp/docs-tooling/en/cloud-pages/guides')
  const retireCloudGen = await cloudSources.generateCloudSources({
    workspace: cloudRetireWs,
    baselineRoot: fx.devRoot,
    masterSha: removeZhSha,
    devBaselineSha: git(fx.devRoot, 'rev-parse', 'HEAD'),
    snapshotPath: snapNoCloudPath,
    previousSnapshotPath: path.join(fx.devRoot, 'packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json'),
    outDir: cloudRetireBundleDir,
    runId: '1004',
  })
  assert.equal(retireCloudGen.skipped, false)
  assert.deepEqual(retireCloudGen.bundle.effective_active.pages, [])
  const finalized = cloudSources.finalizeCloudPublication({
    workspace: cloudRetireWs,
    bundleDir: cloudRetireBundleDir,
    candidatePath: snapNoCloudPath,
    masterSha: removeZhSha,
    devBaselineSha: git(fx.devRoot, 'rev-parse', 'HEAD'),
  })
  assert.ok(finalized.removed.includes('content/en/guides/tutorials/get-started/cloud-guide.md'))
  assert.ok(finalized.removed.includes('generated/en/manifests/cloud-pages/guides/cloud-guide.json'))
  assert.equal(fs.existsSync(path.join(cloudRetireWs, 'content/en/guides/tutorials/get-started/cloud-guide.md')), false)
  assert.equal(fs.existsSync(path.join(cloudRetireWs, 'generated/en/manifests/cloud-pages/guides/cloud-guide.json')), false)
  const emptyCloudActive = JSON.parse(
    fs.readFileSync(path.join(cloudRetireWs, 'generated/en/manifests/cloud-pages/guides/active.json'), 'utf8'),
  )
  assert.deepEqual(emptyCloudActive.pages, [])
})

test('[WP4a-11] Activate a minimal translation and revert a Chinese original to its default path', { timeout }, async t => {
  const { fx } = await cloneConvergedFixture(t)
  const pages = 'localized-docs/zh-CN/guides/pages'
  const toc = 'toc/zh-CN/guides/get-started.yaml'
  const section = [
    'pages:',
    '  - quick-start',
    '  - group: 更多指南',
    '    pages:',
    '      - shared-intro',
    '      - local-note',
  ].join('\n')
  async function publish(runId, files, message) {
    const result = await publishPureGitGuides({
      repositoryRoot: fx.masterRoot,
      remote: 'replay',
      targetBranch: 'dev',
      masterSha: commitMasterChange(fx, files, message),
      runnerTemp: fx.runnerTemp,
      runId,
      environment: cleanLarkEnv(),
      dependencies: offlineDeps(),
    })
    assert.equal(result.status, 'published', JSON.stringify(result.failure))
    syncDevCheckout(fx)
    return new Map(result.sites['zh-CN'].localizedBundle.bundle.outcomes.map(item => [item.page, item.status]))
  }

  // Both English sources publish to two manuals. Leave the cloud translation hidden until its source arrives.
  const initial = await publish('1101', {
    [toc]: `${section}\n      - { page: cloud-guide, status: hidden }\n`,
    [`${pages}/cloud-guide/page.yaml`]: 'schema_version: 1\nmode: incremental\nen_source:\n  cloud_page: cloud-guide\n',
    [`${pages}/shared-intro/page.yaml`]: 'schema_version: 1\nmode: incremental\nen_source:\n  shared_page: shared-intro\n',
    [`${pages}/shared-intro/source.md`]: '# 共享介绍\n\n共享页面正文。\n',
    [`${pages}/local-note/page.yaml`]: 'schema_version: 1\nmode: zh_only\npublish:\n  - { manual: guides, path: tutorials/custom/local-note }\n',
    [`${pages}/local-note/source.md`]: '# 本地说明\n\n中文原创内容。\n',
  }, 'register a pending translation and publish two Chinese pages')
  assert.equal(initial.has('cloud-guide'), false)
  assert.equal(initial.get('shared-intro'), 'success')
  assert.equal(initial.get('local-note'), 'success')
  const receipts = path.join(fx.devRoot, 'generated/zh-CN/manifests/localized-pages/guides')
  assert.equal(fs.existsSync(path.join(receipts, 'cloud-guide.json')), false)

  const customFile = path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/custom/local-note.md')
  assert.equal(fs.existsSync(customFile), true)
  const activated = await publish('1102', {
    [toc]: `${section}\n      - cloud-guide\n`,
    [`${pages}/local-note/page.yaml`]: 'schema_version: 1\nmode: zh_only\n',
    [`${pages}/cloud-guide/source.md`]: '# 云服务指南\n\n翻译后的内容。\n',
  }, 'activate the translated cloud page')
  assert.equal(activated.get('cloud-guide'), 'success')
  assert.equal(activated.get('shared-intro'), 'reused')
  assert.equal(activated.get('local-note'), 'success')
  assert.equal(fs.existsSync(customFile), false)

  for (const docId of ['tutorials/get-started/shared-intro', 'tutorials/get-started/cloud-guide', 'tutorials/local-note']) {
    const page = path.basename(docId)
    const receipt = JSON.parse(fs.readFileSync(path.join(receipts, `${page}.json`), 'utf8'))
    const output = `content/zh-CN/guides/${docId}.md`
    assert.equal(receipt.page_url, page === 'local-note' ? 'tutorials/custom/local-note' : docId)
    assert.deepEqual((receipt.outputs ?? [receipt.output]).map(item => item.path), [output])
    assert.ok(fs.readFileSync(path.join(fx.devRoot, output), 'utf8').includes(`slug: /${page}\n`))
    assert.equal(fs.existsSync(path.join(fx.devRoot, `content/zh-CN/byoc/${docId}.md`)), false)
  }
  assert.ok(fs.existsSync(path.join(fx.devRoot, 'content/zh-CN/byoc/tutorials/get-started/quick-start.md')))

  // Only the English configuration changes. Recheck inherited paths without
  // rebuilding other localized pages or changing the translation's ownership.
  const english = 'cloud-docs/guides/pages/cloud-guide/page.yaml'
  const moved = await publish('1103', {
    [english]: fs.readFileSync(path.join(fx.masterRoot, english), 'utf8')
      .replace('tutorials/get-started/cloud-guide', 'tutorials/moved/cloud-guide'),
  }, 'move the English SaaS path')
  assert.equal(moved.get('cloud-guide'), 'success')
  assert.equal(moved.get('shared-intro'), 'reused')
  assert.equal(moved.get('local-note'), 'reused')
  const receipt = JSON.parse(fs.readFileSync(path.join(receipts, 'cloud-guide.json'), 'utf8'))
  assert.equal(receipt.page_url, 'tutorials/get-started/cloud-guide')
  assert.deepEqual(receipt.outputs.map(output => output.path), ['content/zh-CN/guides/tutorials/moved/cloud-guide.md'])
  assert.ok(fs.existsSync(path.join(fx.devRoot, receipt.outputs[0].path)))
  assert.equal(fs.existsSync(path.join(fx.devRoot, 'content/zh-CN/guides/tutorials/get-started/cloud-guide.md')), false)
})

function featureReplayOptions(fx, masterSha, runId) {
  return {
    repositoryRoot: fx.masterRoot, remote: 'replay', targetBranch: 'dev',
    masterSha, milvusRepo: fx.upstream.workDir, runnerTemp: fx.runnerTemp,
    runId, environment: cleanLarkEnv(), dependencies: offlineDeps(),
  }
}

async function checkFeatureRoutes(fx, promoted) {
  const plugin = require('../../apps/docs/plugins/release-channel-routes')
  const folder = path.join(fx.devRoot, 'content/en/guides')
  const outDir = fs.mkdtempSync(path.join(fx.runnerTemp, 'routes-'))
  const routesPaths = []
  for (const id of ['second-cloud', 'new-cloud']) {
    const file = path.join(folder, 'tutorials/get-started', id + '.md')
    if (id === 'second-cloud' && promoted) {
      assert.equal(fs.existsSync(file), false, 'retired route must leave the generated site')
      continue
    }
    const slug = fs.readFileSync(file, 'utf8').match(/^slug:\s*(\S+)/m)?.[1]
    assert.equal(slug, '/' + id)
    routesPaths.push('/docs' + slug)
  }
  await plugin({}, { sources: [{ id: 'guides', folder, route: 'docs' }] })
    .postBuild({ outDir, routesPaths, baseUrl: '/' })
  const read = name => fs.readFileSync(path.join(outDir, name), 'utf8').trim()
  assert.equal(read('release-channel-routes.txt'), promoted ? '' : '/docs/new-cloud')
  assert.equal(read('release-channel-retired-routes.txt'), promoted ? '' : '/docs/second-cloud')
}

test('Guides feature release promotes and withdraws A across pages and routes while B stays pending', { timeout }, async t => {
  const { fx } = await cloneConvergedFixture(t)
  const { projectCurrentNext } = loadTypeScript(path.join(repoRoot, 'packages/docs-tooling/src/cloud-docs/core/project-channel.ts'))
  const { collectHeadings, withoutFrontMatter } = loadTypeScript(path.join(repoRoot, 'packages/docs-tooling/src/shared-docs/core/links/anchors.ts'))
  const { releaseReport } = loadTypeScript(path.join(repoRoot, 'packages/docs-tooling/src/features/report.ts'))
  const declaration = 'releases/features/account.yaml'
  const pending = 'id: account\nstage: next\nsummary: Accounts\nsites: [en]\n'
  const publish = async (files, runId) => {
    const masterSha = commitMasterChange(fx, files, 'docs: update feature state')
    const result = await publishPureGitGuides(featureReplayOptions(fx, masterSha, runId))
    assert.equal(result.status, 'published', JSON.stringify(result.failure))
    assert.equal(syncDevCheckout(fx), result.resultSha)
    t.diagnostic(JSON.stringify({ runId, masterSha, resultSha: result.resultSha }))
    return result
  }
  const read = file => fs.readFileSync(path.join(fx.devRoot, file), 'utf8')
  const shared = read('content/en/guides/tutorials/get-started/shared-intro.mdx')
  // A promoted first paragraph can also populate the SEO description.
  // Count occurrences in the page body and check metadata separately.
  const check = async promoted => {
    const views = []
    for (const manual of ['guides', 'byoc']) {
      const saas = manual === 'guides'
      const content = read('content/en/' + manual + '/tutorials/get-started/cloud-guide.md')
      assert.doesNotMatch(content, /<Feature/)
      const { currentMarkdown, nextMarkdown } = projectCurrentNext(content)
      for (const [markdown, preview] of [[currentMarkdown, false], [nextMarkdown, true]]) {
        assert.match(markdown, /Public correction/)
        const count = text => markdown.split(text).length - 1
        assert.equal(count('Account instructions'), Number(promoted || preview))
        assert.equal(count('Old instructions'), Number(!promoted && !preview))
        assert.equal(count('Backup preview'), Number(preview))
        assert.equal(count('SaaS note'), Number(saas && (promoted || preview)))
        assert.deepEqual(collectHeadings(markdown).filter(h => h.level === 2).map(h => h.cloud), ['account-settings'])
        views.push(markdown)
      }
      const sidebarFile = path.join(fx.devRoot, 'generated/en/sidebars', (saas ? 'guides' : 'guides-byoc') + '.sidebar.js')
      delete require.cache[require.resolve(sidebarFile)]
      const items = require(sidebarFile)[0].items
      const find = id => items.find(item => item.id === 'tutorials/get-started/' + id)
      assert.equal(find('cloud-guide')?.label, 'Cloud Guide')
      assert.equal(Boolean(find('new-cloud')), saas)
      assert.equal(Boolean(find('second-cloud')), saas && !promoted)
      if (!saas) {
        for (const page of ['new-cloud', 'second-cloud']) {
          assert.equal(fs.existsSync(path.join(fx.devRoot, 'content/en/byoc/tutorials/get-started', page + '.md')), false)
        }
      } else {
        assert.equal(find('new-cloud').customProps?.channel, promoted ? undefined : 'next')
        if (!promoted) assert.equal(find('second-cloud').customProps.channel, 'retire-in-next')
      }
    }
    const releaseNotes = read('content/en/guides/tutorials/get-started/release-notes/release-notes-2604.md')
    if (!promoted) assert.doesNotMatch(releaseNotes, /^description:.*Account launch/m)
    const notes = projectCurrentNext(withoutFrontMatter(releaseNotes))
    assert.equal(notes.currentMarkdown.split('Account launch').length - 1, Number(promoted))
    assert.equal(notes.nextMarkdown.split('Account launch').length - 1, 1)
    views.push(notes.currentMarkdown, notes.nextMarkdown)
    assert.equal(read('content/en/guides/tutorials/get-started/shared-intro.mdx'), shared)
    const legacy = projectCurrentNext(read('content/en/guides/tutorials/get-started/legacy-cloud.md'))
    assert.doesNotMatch(legacy.currentMarkdown, /Legacy preview/)
    assert.match(legacy.nextMarkdown, /Legacy preview/)
    await checkFeatureRoutes(fx, promoted)
    return views
  }

  await publish({
    [declaration]: pending,
    'releases/features/backup.yaml': 'id: backup\nstage: next\nsummary: Backups\nsites: [en]\n',
    'cloud-docs/guides/pages/cloud-guide/source.md': [
      '# Cloud Guide', 'Public correction.', '## Account settings',
      '<Feature id="account"><Current>Old instructions.</Current><Next>Account instructions.</Next></Feature>',
      '<Feature id="account">\n\n<include target="saas">\n\nSaaS note.\n\n</include>\n\n</Feature>',
      '<Feature id="backup">Backup preview.</Feature>',
    ].join('\n\n'),
    'cloud-docs/guides/pages/release-notes-2604/source.md': '# April 2026\n\n<Feature id="account">Account launch.</Feature>\n',
    'cloud-docs/guides/pages/legacy-cloud/page.yaml': 'schema_version: 1\npublish: [{manual: guides, path: tutorials/get-started/legacy-cloud}]\n',
    'cloud-docs/guides/pages/legacy-cloud/source.md': '# Legacy Guide\n\nStable.\n\n<NextChannel action="include">Legacy preview.</NextChannel>\n',
    'cloud-docs/guides/pages/new-cloud/page.yaml': 'schema_version: 1\npublish: [{manual: guides, path: tutorials/get-started/new-cloud}]\n',
    'cloud-docs/guides/pages/new-cloud/source.md': '# New Cloud Guide\n\nNew instructions.\n',
    'toc/en/guides/get-started.yaml': 'pages: [shared-intro, cloud-guide, {page: second-cloud, retired_by: account}, {page: new-cloud, feature: account}, legacy-cloud]\n',
  }, '4801')
  const before = await check(false)
  const report = releaseReport(fx.masterRoot, 'account')
  assert.deepEqual(report.changedCurrentBodies, ['cloud-guide', 'release-notes-2604'].map(id => 'cloud-docs/guides/pages/' + id + '/source.md'))
  assert.deepEqual(report.features.find(f => f.id === 'account').navigation.map(n => [n.page, n.binding]),
    [['second-cloud', 'retired_by'], ['new-cloud', 'feature']])
  const promoted = await publish({ [declaration]: pending.replace('stage: next', 'stage: current') }, '4802')
  assert.equal(promoted.plan.en.tocChanged, true)
  assert.equal(promoted.plan.zh.tocChanged, true)
  await check(true)
  await publish({ [declaration]: pending }, '4803')
  assert.deepEqual(await check(false), before)
})

test('Guides feature impact compares a body-only stage edit against the full publication', { timeout }, async t => {
  const { fx } = await cloneConvergedFixture(t)
  const { featureImpact } = loadTypeScript(path.join(repoRoot, 'packages/docs-tooling/src/features/impact.ts'))
  const declaration = 'releases/features/account.yaml'
  const pending = 'id: account\nstage: next\nsummary: Accounts\nsites: [en]\n'
  const source = 'cloud-docs/guides/pages/cloud-guide/source.md'
  const base = commitMasterChange(fx, {
    [declaration]: pending,
    [source]: '# Cloud Guide\n\nStable.\n\n<Feature id="account">Accounts.</Feature>\n',
  }, 'docs: preview accounts')
  const initial = await publishPureGitGuides(featureReplayOptions(fx, base, '4901'))
  assert.equal(initial.status, 'published', JSON.stringify(initial.failure))
  const head = commitMasterChange(fx, { [declaration]: pending.replace('stage: next', 'stage: current') }, 'docs: release accounts')
  const impact = featureImpact(fx.masterRoot, base, head)
  assert.equal(impact.experiment, 'english-body-only')
  assert.deepEqual(impact.bodies, [source])

  // Fork the local bare remote before either run. Only the offline replay
  // accepts a changedPaths override. Production always uses the actual diff.
  const shadow = path.join(fx.root, 'comparison.git')
  git(fx.root, 'clone', '--bare', fx.remoteGit, shadow)
  git(fx.masterRoot, 'remote', 'add', 'comparison', shadow)
  async function run(remote, changedPaths) {
    const start = performance.now()
    const result = await publishPureGitGuides({
      ...featureReplayOptions(fx, head, '4902'), remote, changedPaths,
    })
    assert.equal(result.status, 'published', JSON.stringify(result.failure))
    assert.equal(result.baseMasterSha, base)
    const state = JSON.parse(git(fx.masterRoot, 'show', result.resultSha + ':' + PUBLISH_STATE_PATH))
    assert.equal(state.last_published_master_sha, head)
    assert.equal(state.dev_baseline_sha, initial.resultSha)
    t.diagnostic(JSON.stringify({ remote, elapsedMs: Math.round(performance.now() - start), sites: state.sites }))
    return result
  }
  const full = await run('replay')
  const candidate = await run('comparison', impact.bodies)
  assert.equal(full.plan.en.rebuildAll, true)
  assert.equal(full.plan.zh.rebuildAll, true)
  assert.equal(candidate.plan.en.rebuildAll, false)
  assert.equal(candidate.sites.en.sharedSkipped, true)
  assert.equal(candidate.sites['zh-CN'], null)
  const diff = git(fx.masterRoot, 'diff', '--name-only', full.resultSha, candidate.resultSha)
  // The same global catalog digest still invalidates all three Cloud pages.
  assert.deepEqual(candidate.sites.en.cloudOutcomes, full.sites.en.cloudOutcomes)
  assert.deepEqual(full.sites.en.cloudOutcomes, { success: 3 })
  const metadata = 'packages/docs-tooling/src/lark/meta'
  const zhSnapshot = metadata + '/snapshots/guides-zh-CN-uat-last-success.json'
  const sharedReceipt = 'generated/en/manifests/shared-pages/guides/shared-intro.json'
  const readAt = (sha, file) => JSON.parse(git(fx.masterRoot, 'show', sha + ':' + file))
  const fingerprint = sha => readAt(sha, zhSnapshot).toc_tree_sha256
  assert.equal(fingerprint(initial.resultSha), impact.tocFingerprints.base['zh-CN'])
  assert.equal(fingerprint(full.resultSha), impact.tocFingerprints.head['zh-CN'])
  assert.equal(fingerprint(candidate.resultSha), fingerprint(initial.resultSha))
  assert.notEqual(fingerprint(full.resultSha), fingerprint(candidate.resultSha))
  assert.equal(readAt(full.resultSha, sharedReceipt).inputs.zdoc.commit, head)
  assert.equal(readAt(candidate.resultSha, sharedReceipt).inputs.zdoc.commit, base)
  // Require byte parity everywhere else, including bodies, sidebars, Cloud
  // receipts, translation caches and localization inventory. Keep the observed
  // evidence mismatch visible as a blocker, never a production allowlist.
  const differences = diff.split('\n')
  t.diagnostic(JSON.stringify({ decision: 'retain-full', differences }))
  assert.deepEqual(differences, [
    'generated/en/manifests/shared-pages/guides/_publication.json',
    sharedReceipt,
    PUBLISH_STATE_PATH,
    ...['_publication', 'quick-start', 'release-notes-2604', 'terraform-provider']
      .map(id => 'generated/zh-CN/manifests/localized-pages/guides/' + id + '.json'),
    metadata + '/reports/guides-en-incremental-fetch-plan.json',
    metadata + '/snapshots/guides-uat-last-success.json',
    zhSnapshot,
  ])
})

// Linux runners expose accumulated CPU time for reaped children, including
// Git, in clock ticks. A missing counter must not be reported as zero.
function replayMeter() {
  let ticks
  if (process.platform === 'linux') {
    const result = spawnSync('getconf', ['CLK_TCK'], { encoding: 'utf8' })
    if (result.status === 0) ticks = Number(result.stdout)
  }
  function childrenMs() {
    if (!Number.isSafeInteger(ticks) || ticks < 1) return null
    try {
      const stat = fs.readFileSync('/proc/self/stat', 'utf8')
      // Field 3 follows the final parenthesis. cutime and cstime are 16 and 17.
      const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
      const value = Number(fields[13]) + Number(fields[14])
      return Number.isSafeInteger(value) ? value * 1000 / ticks : null
    } catch {
      return null
    }
  }
  return () => {
    const children = childrenMs()
    const cpu = process.cpuUsage()
    const start = performance.now()
    return () => {
      const ms = Math.round(performance.now() - start)
      const used = process.cpuUsage(cpu)
      const end = childrenMs()
      return { ms, nodeCpuMs: Math.round((used.user + used.system) / 1000),
        childCpuMs: children === null || end === null ? null : Math.round(end - children) }
    }
  }
}

function checkSharedCandidate(fx, sha, head, dev) {
  const root = 'generated/en/manifests/shared-pages/guides/'
  const read = file => execFileSync('git', ['show', sha + ':' + file], { cwd: fx.masterRoot })
  const authority = JSON.parse(read(root + '_publication.json'))
  const receipt = JSON.parse(read(root + 'shared-intro.json'))
  assert.equal(authority.dev_commit, dev)
  assert.equal(receipt.inputs.zdoc.commit, head)
  assert.equal(receipt.inputs.tools.zdoc, head)
  assert.deepEqual(authority.active, JSON.parse(read(root + 'active.json')))
  assert.deepEqual(authority.active, JSON.parse(git(fx.masterRoot, 'show', dev + ':' + root + 'active.json')))
  assert.ok(authority.alias_evidence)
  const record = authority.active.pages.find(entry => entry.page === receipt.page).record
  assert.deepEqual(receipt.outputs.map(row => row.manual).sort(), ['guides', 'guides-byoc'])
  validateRegenerationEvidence(authority.regeneration[record], receipt,
    receipt.outputs.map(row => ({ ...row, bytes: read(row.path) })))
  return receipt
}

test('Guides feature replay rejects production and non-isolated push targets before a write', async t => {
  const fx = createIsolatedPureGitFixture(t)
  const dependencies = offlineDeps({ sharedDependencies: { replayFirstRender: createFirstRenderReplay([]) } })
  const options = { ...featureReplayOptions(fx, fx.initialMasterSha, '4949'), dependencies }
  const error = /isolated local bare remote/
  await assert.rejects(publishPureGitGuides({ ...options, production: true }), error)
  git(fx.masterRoot, 'remote', 'add', 'origin', fx.remoteGit)
  await assert.rejects(publishPureGitGuides({ ...options, remote: 'origin' }), error)
  git(fx.masterRoot, 'remote', 'set-url', '--push', 'replay', fx.devRoot)
  await assert.rejects(publishPureGitGuides(options), error)
  assert.equal(git(fx.remoteGit, 'rev-parse', 'dev'), fx.initialDevSha)
})

function forkReplayRemote(fx, remote) {
  const fork = path.join(fx.root, remote + '.git')
  git(fx.root, 'clone', '--bare', fx.remoteGit, fork)
  git(fx.masterRoot, 'remote', 'add', remote, fork)
}

test('Guides feature replay retains accepted image bytes on a full-render miss', { timeout: 2 * timeout }, async t => {
  const fx = createIsolatedPureGitFixture(t, { sharedImage: true, historicalAlias: true })
  const declaration = 'releases/features/account.yaml'
  const pending = 'id: account\nstage: next\nsummary: Accounts\nsites: [en]\n'
  const image = Buffer.from([137, 80, 78, 71, 1, 2, 3])
  const sharedDependencies = { readAcceptedImage: async () => image }
  const initialMasterSha = commitMasterChange(fx, {
    [declaration]: pending,
    'cloud-docs/guides/pages/cloud-guide/source.md': '# Cloud Guide\n\n<Feature id="account">Accounts.</Feature>\n',
  }, 'docs: preview while retaining a shared image')
  const { devTip } = await bootstrapBaseline({ ...fx, initialMasterSha }, '4930', offlineDeps({ sharedDependencies }))
  const head = commitMasterChange(fx, { [declaration]: pending.replace('stage: next', 'stage: current') }, 'docs: current')
  forkReplayRemote(fx, 'image-control')
  const audit = []
  const run = async (remote, replayFirstRender) => {
    const result = await publishPureGitGuides({ ...featureReplayOptions(fx, head, '4932'), remote,
      dependencies: offlineDeps({ sharedDependencies: { ...sharedDependencies, replayFirstRender } }) })
    assert.equal(result.status, 'published', JSON.stringify(result.failure))
    return result.resultSha
  }
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-21T00:00:00.000Z') })
  const full = await run('image-control')
  const shadow = await run('replay', createFirstRenderReplay(audit))
  assert.deepEqual(audit, [{ page: 'shared-intro', reason: 'images' }])
  assert.equal(git(fx.masterRoot, 'diff', '--name-only', full, shadow), '')
  const receipt = checkSharedCandidate(fx, shadow, head, devTip)
  const shared = 'generated/en/manifests/shared-pages/guides/'
  const active = JSON.parse(git(fx.masterRoot, 'show', shadow + ':' + shared + 'active.json'))
  assert.deepEqual(active.pages[0].feishu_aliases, ['legacy-doc', 'legacy-node'])
  assert.deepEqual(receipt.inputs.images.map(row => row.sha256),
    [require('node:crypto').createHash('sha256').update(image).digest('hex')])
})

test('Guides feature page cache preserves both sites on promotion and withdrawal', { timeout: 2 * timeout }, async t => {
  const { fx, devTip } = await cloneConvergedFixture(t)
  const { createHash, generateKeyPairSync, sign } = require('node:crypto')
  const { retainArtifact, readArtifact } = require('./replay-pure-git-publish-artifact')
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const { createFeatureRun } = loadTypeScript(
    path.join(repoRoot, 'packages/docs-tooling/src/cloud-docs/adapters/handoff/feature-artifact.ts'),
  )
  const producer = (master, dev, run) => ({
    repository: 'zilliztech/zdoc', workflow: '.github/workflows/sync-master-tooling-to-dev.yml',
    ref: 'refs/heads/master', master, dev, run, attempt: 1,
  })
  function retain(cache, expected, published, previous) {
    const read = file => execFileSync('git', ['show', published + ':' + file], { cwd: fx.masterRoot })
    const authority = JSON.parse(read('generated/en/manifests/cloud-pages/guides/_publication.json'))
    assert.equal(authority.master_commit, expected.master)
    assert.equal(authority.dev_baseline_commit, expected.dev)
    const receipts = new Map(authority.pages.map(row =>
      [row.page, createHash('sha256').update(read(row.record)).digest('hex')]))
    const compiled = new Map(cache.audit.map(row =>
      [row.page, row.reason === 'hit' ? previous.compiled.get(row.page) : receipts.get(row.page)]))
    const bytes = cache.finish(receipts, published)
    const dir = retainArtifact(fx.root, bytes, sign(null, bytes, privateKey))
    return { publicKey, expected, published, receipts, compiled, conclusion: 'success', read: limit => readArtifact(dir, limit) }
  }
  const declaration = 'releases/features/account.yaml'
  const pending = 'id: account\nstage: next\nsummary: Accounts\nsites: [en]\n'
  let base = commitMasterChange(fx, {
    [declaration]: pending,
    'cloud-docs/guides/pages/cloud-guide/source.md': '# Cloud Guide\n\nStable.\n\n<Feature id="account">Accounts.</Feature>\n',
  }, 'docs: preview accounts')
  const seed = producer(base, devTip, '4950')
  const cold = createFeatureRun({ repositoryRoot: fx.masterRoot, producer: seed })
  const initial = await publishPureGitGuides({
    ...featureReplayOptions(fx, base, seed.run), dependencies: offlineDeps({ buildCloudPageFn: cold.buildPageFn }),
  })
  assert.equal(initial.status, 'published', JSON.stringify(initial.failure))
  let dev = initial.resultSha
  let prior = retain(cold, seed, dev)
  const startMeter = replayMeter()
  for (const [stage, runId] of [['current', '4951'], ['next', '4952']]) {
    const head = commitMasterChange(fx, { [declaration]: pending.replace('stage: next', 'stage: ' + stage) }, 'docs: ' + stage)
    const remote = 'cache-' + stage
    forkReplayRemote(fx, remote)
    if (stage === 'current') {
      forkReplayRemote(fx, 'invalid-cache')
      forkReplayRemote(fx, 'invalid-render')
    }
    const endRestore = startMeter()
    const current = producer(head, dev, runId)
    const cache = createFeatureRun({ repositoryRoot: fx.masterRoot, base, producer: current, prior })
    assert.equal(cache.status, 'verified')
    const restore = endRestore()
    // The TOC snapshot includes wall time in the authenticated Shared and
    // localized digests. Pin Date in the test only. Keep performance.now real.
    t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-21T00:00:00.000Z') })
    async function run(options) {
      const events = []
      const checks = [
        'node "$REPLAY_TOOLING/scripts/validate-generated-sidebars.js" --site "$ZDOC_SITE"',
        `node --input-type=module -e '
          import assert from "node:assert/strict"
          import { readFileSync } from "node:fs"
          import { pathToFileURL } from "node:url"
          const module = pathToFileURL(process.env.REPLAY_TOOLING + "/scripts/build/write-provenance.mjs")
          const { localizationInputInventoryFile, localizationInputInventoryPaths } = await import(module)
          const inventory = JSON.parse(readFileSync(localizationInputInventoryFile))
          assert.deepEqual(inventory, { schemaVersion: 1, paths: localizationInputInventoryPaths(process.cwd()) })
        '`,
      ]
      const endPublish = startMeter()
      const result = await publishPureGitGuides({
        ...featureReplayOptions(fx, head, runId), ...options,
        environment: cleanLarkEnv({ REPLAY_TOOLING: repoRoot }),
        siteValidationCommands: { en: checks, 'zh-CN': checks },
        onTiming: event => events.push(event),
      })
      assert.equal(result.status, 'published', JSON.stringify(result.failure))
      const sha = result.resultSha
      const state = JSON.parse(git(fx.masterRoot, 'show', sha + ':' + PUBLISH_STATE_PATH))
      assert.equal(state.last_published_master_sha, head)
      assert.equal(state.dev_baseline_sha, dev)
      for (const site of ['en', 'zh-CN']) {
        assert.equal(state.sites[site].toc_tree_sha256, cache.impact.tocFingerprints.head[site])
        assert.equal(state.sites[site].published, true)
      }
      assert.equal(state.sites.en.shared_skipped, false)
      assert.deepEqual(state.sites.en.cloud_outcomes, { success: 3 })
      const usage = endPublish()
      for (const site of ['en', 'zh-CN']) {
        assert.ok(events.some(e => e.stage === 'validation.' + site + '.check-2' && e.outcome === 'completed'))
      }
      const validationMs = events.filter(e => e.stage.startsWith('validation.')).reduce((sum, e) => sum + e.elapsedMs, 0)
      return { sha, en: result.enCommitSha, ...usage, validationMs }
    }
    const shared = []
    const full = await run({ remote })
    const incremental = await run({ dependencies: offlineDeps({
      buildCloudPageFn: cache.buildPageFn,
      sharedDependencies: { replayFirstRender: createFirstRenderReplay(shared) },
    }) })
    if (stage === 'current') {
      let pushes = 0
      const verified = createFirstRenderReplay([])
      const stopped = await publishPureGitGuides({
        ...featureReplayOptions(fx, head, runId), remote: 'invalid-render',
        dependencies: offlineDeps({
          pushCandidate() { pushes++ },
          sharedDependencies: { replayFirstRender(input) {
            const pages = verified(input)
            pages[0].mdx += 'unverified change'
            return pages
          } },
        }),
      })
      assert.equal(stopped.failure?.code, 'GUIDES_FALLBACK_ABORT')
      assert.match(stopped.failure.message, /PUBLISH_REGEN_MISMATCH/)
      assert.equal(pushes, 0)
      assert.equal(git(path.join(fx.root, 'invalid-render.git'), 'rev-parse', 'dev'), dev)
      const rejected = createFeatureRun({ repositoryRoot: fx.masterRoot, base, producer: current,
        prior: { ...prior, read: limit => ({ ...prior.read(limit), signature: Buffer.alloc(64) }) } })
      assert.equal(rejected.status, 'rejected')
      const fallback = []
      const firstRender = createFirstRenderReplay(fallback)
      const rebuilt = await run({ remote: 'invalid-cache', dependencies: offlineDeps({
        buildCloudPageFn: rejected.buildPageFn,
        sharedDependencies: { replayFirstRender: input => firstRender({
          ...input, inspectReuse: () => {
            const { reuse } = input.inspectReuse()
            return { reuse: { ...reuse, proof: null } }
          },
        }) },
      }) })
      assert.deepEqual(rejected.audit.map(row => row.reason), ['rejected', 'rejected', 'rejected'])
      assert.deepEqual(fallback, [{ page: 'shared-intro', reason: 'unverified' }])
      assert.equal(git(fx.masterRoot, 'rev-parse', full.sha + '^{tree}'),
        git(fx.masterRoot, 'rev-parse', rebuilt.sha + '^{tree}'))
    }
    t.mock.timers.reset()
    assert.deepEqual(shared, [{ page: 'shared-intro', reason: 'candidate', outputs: 2 }])
    checkSharedCandidate(fx, incremental.sha, head, dev)
    assert.equal(git(fx.masterRoot, 'rev-parse', full.en + '^{tree}'),
      git(fx.masterRoot, 'rev-parse', incremental.en + '^{tree}'))
    assert.equal(git(fx.masterRoot, 'diff', '--name-only', full.sha, incremental.sha), '')
    assert.equal(git(fx.masterRoot, 'rev-parse', full.sha + '^{tree}'),
      git(fx.masterRoot, 'rev-parse', incremental.sha + '^{tree}'))
    assert.equal(cache.audit.length, 3)
    assert.deepEqual(cache.audit.filter(row => row.reason !== 'hit').map(row => row.page), ['cloud-guide'])
    for (const row of cache.audit) {
      assert.equal(row.compiled.master, row.page === 'cloud-guide' ? head : seed.master)
      assert.equal(row.published.master, head)
      assert.equal(row.published.dev, dev)
      const file = 'generated/en/manifests/cloud-pages/guides/' + row.page + '.json'
      assert.equal(git(fx.masterRoot, 'rev-parse', full.sha + ':' + file),
        git(fx.masterRoot, 'rev-parse', incremental.sha + ':' + file))
    }
    const endExport = startMeter()
    prior = retain(cache, current, incremental.sha, prior)
    const retained = endExport()
    t.diagnostic('[feature-replay] ' + JSON.stringify({ stage, restore, retained, full, incremental, shared,
      cloud: cache.audit.map(({ page, reason }) => ({ page, reason })) }))
    base = head
    dev = incremental.sha
  }
})

test('Guides feature file transport bounds reads and never follows a downloaded symlink', t => {
  const { retainArtifact, readArtifact } = require('./replay-pure-git-publish-artifact')
  const root = makeTempDir(t, 'feature-artifact-test-')
  const dir = retainArtifact(root, Buffer.from('first'), Buffer.alloc(64))
  const other = retainArtifact(root, Buffer.from('second'), Buffer.alloc(64))
  assert.notEqual(dir, other)
  assert.equal(readArtifact(dir, 5).bytes.toString(), 'first')
  assert.throws(() => readArtifact(dir, 4), /Invalid feature artifact file/)
  fs.renameSync(path.join(dir, 'payload.json'), path.join(dir, 'original'))
  fs.symlinkSync(path.join(other, 'payload.json'), path.join(dir, 'payload.json'))
  assert.throws(() => readArtifact(dir, 100), { code: 'ELOOP' })
})

// Exercise the private Git repositories and failure paths in the PR replay.
// The post-merge writer only needs the existing controller tests and workflow contract.
test.describe('Chinese Guides candidate rendering', () => {
  const {fixture, steps, watermark} = require('./master-tooling-sync-guides-fixture')

  // Use separate merge parents, as GitHub does even when both trees are equal.
  function renderFixture(t) {
    const {git, cwd, env} = fixture(t)
    const files = {
      state: watermark,
      snapshot: 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json',
      publication: 'generated/zh-CN/manifests/localized-pages/guides/_publication.json',
      receipt: 'generated/zh-CN/manifests/localized-pages/guides/demo.json',
      body: 'content/zh-CN/guides/tutorials/demo.md',
    }
    const commit = (tree, ...parents) => git('commit-tree', tree, ...parents.flatMap(p => ['-p', p]), '-m', 'test')
    const tree = git('rev-parse', 'HEAD^{tree}')
    const master = env.TOOLING_SHA
    const original = env.DEV_SHA
    const candidate = commit(tree, original, master)
    const merged = commit(tree, original, candidate)
    function tip(base, change = () => {}) {
      const date = new Date(base === candidate ? 10 : 20).toISOString()
      const snapshot = {schema_version: 3, generated_at: date, records: [{text: 'demo'}]}
      const data = {
        state: {
          schema_version: 1, last_published_master_sha: master, dev_baseline_sha: base, updated_at: date,
          sites: {en: {affected: false}, 'zh-CN': {
            affected: true, published: true, rebuild_all: false, toc_changed: false, localized_pages: ['demo'],
          }},
        },
        snapshot,
        publication: {schema_version: 1, effective_sha256: hashSnapshot(snapshot)},
        receipt: {schema_version: 1, page: 'demo', inputs: {master_commit: master, dev_commit: base}, outputs: ['demo']},
        body: 'same',
      }
      change(data)
      for (const [name, file] of Object.entries(files)) {
        const target = path.join(cwd, file)
        fs.mkdirSync(path.dirname(target), {recursive: true})
        fs.writeFileSync(target, JSON.stringify(data[name]))
      }
      git('add', '.')
      return commit(git('write-tree'), base)
    }
    const early = tip(candidate)
    return {cwd, git, env, master, original, candidate, merged, early, tip, files}
  }

  test('early rendering requires the original parents, merge tree, and exact publication except for verified bindings', t => {
    const {assertEquivalent} = require('./master-tooling-sync-guides-prebuild')
    const {cwd, git, master, original, candidate, merged, early, tip, files} = renderFixture(t)
    const final = tip(merged)
    const proof = {master, original, candidate, merged, early, final}
    assert.doesNotThrow(() => assertEquivalent(cwd, proof))
    for (const change of [
      d => { d.body = 'drift' },
      d => { d.state.updated_at = 'invalid' },
      d => { d.state.last_published_master_sha = original },
      d => { d.state.dev_baseline_sha = candidate },
      d => { d.state.sites['zh-CN'].localized_pages = ['other'] },
      d => { d.receipt.inputs.dev_commit = candidate },
      d => { d.receipt.outputs = ['changed'] },
      d => { d.publication.effective_sha256 = 'a'.repeat(64) },
      d => { d.snapshot.records = [] },
    ]) assert.throws(() => assertEquivalent(cwd, {...proof, final: tip(merged, change)}), String(change))
    assert.throws(() => assertEquivalent(cwd, {...proof, original: master}))
    assert.throws(() => assertEquivalent(cwd, {...proof, early: final}))
    const other = git('commit-tree', git('rev-parse', final + '^{tree}'), '-p', original, '-p', candidate, '-m', 'other')
    assert.throws(() => assertEquivalent(cwd, {...proof, merged: other, final: tip(other)}))
    tip(merged)
    git('update-index', '--chmod=+x', files.receipt)
    const mode = git('commit-tree', git('write-tree'), '-p', merged, '-m', 'changed mode')
    assert.throws(() => assertEquivalent(cwd, {...proof, final: mode}))
  })

  test('early rendering uses local Git, is bound to this run and is consumed once by a clean final commit', async t => {
    const {makeSandbox, seal, restore} = require('./master-tooling-sync-guides-prebuild')
    const {cwd, git, env, candidate, merged, early, tip, files} = renderFixture(t)
    const final = tip(merged)
    git('switch', '--detach', final)
    git('update-ref', 'refs/remotes/origin/dev', merged)
    Object.assign(env, {CANDIDATE_SHA: candidate, VALIDATION_RUN_ID: '12345'})
    env.RUNNER_TEMP = fs.realpathSync(env.RUNNER_TEMP)
    const cache = path.join(env.RUNNER_TEMP, 'guides-prebuild')
    fs.mkdirSync(cache)
    const repo = makeSandbox(cwd, cache, candidate)
    const local = (...args) => execFileSync('git', args, {cwd: repo, encoding: 'utf8', env}).trim()
    assert.equal(local('remote'), 'offline')
    assert.equal(local('remote', 'get-url', '--push', 'offline'), 'disabled://prebuild')
    assert.equal(local('ls-remote', 'offline', 'refs/heads/dev'), candidate + '\trefs/heads/dev')
    assert.equal(git('rev-parse', 'origin/dev'), merged)
    const render = path.join(cache, 'render')
    fs.mkdirSync(render)
    fs.writeFileSync(path.join(render, 'index.html'), 'demo')
    fs.writeFileSync(path.join(render, 'build-provenance.json'), JSON.stringify({site: 'zh-CN', workingTree: 'clean', commit: early}))
    fs.writeFileSync(path.join(cache, 'render.log'), 'original link report\n')
    const digest = seal(cache, env, early)
    const output = path.join(cwd, 'build', 'zh-CN')
    let log = ''
    const reuse = (changes = {}) => restore({root: fs.realpathSync(cwd), cache, env: {...env, GUIDES_RENDER_DIGEST: digest, ...changes}, log: text => {log += text}})
    for (const change of [
      {GUIDES_RENDER_DIGEST: ''}, {GUIDES_RENDER_DIGEST: 'f'.repeat(64)}, {GITHUB_RUN_ID: '34'},
      {GUIDES_PUBLISH_MODE: 'shadow'}, {GITHUB_EVENT_NAME: 'workflow_dispatch'}, {GITHUB_RUN_ATTEMPT: '2'},
      {GITHUB_REF_PROTECTED: 'false'}, {VALIDATION_RUN_ID: '54321'}, {TOOLING_SHA: merged}, {DEV_SHA: merged},
      {CANDIDATE_SHA: merged}, {ZH_CN_IMAGE_BED_URL: 'https://changed.example.org'}, {INKEEP_API_KEY: 'different'},
    ]) assert.equal(reuse(change), false, JSON.stringify(change))
    git('update-ref', 'refs/remotes/origin/dev', candidate)
    assert.equal(reuse(), false)
    git('update-ref', 'refs/remotes/origin/dev', merged)
    fs.appendFileSync(path.join(cwd, files.body), 'dirty')
    assert.equal(reuse(), false)
    fs.writeFileSync(path.join(cwd, files.body), JSON.stringify('same'))
    for (const name of ['.env', 'untracked.md']) {
      const localInput = path.join(cwd, name)
      fs.writeFileSync(localInput, 'untracked')
      assert.equal(reuse(), false)
      fs.unlinkSync(localInput)
    }
    for (const file of ['render.log', 'render/index.html', 'proof.json']) {
      const target = path.join(cache, file)
      const original = fs.readFileSync(target)
      fs.appendFileSync(target, 'drift')
      assert.equal(reuse(), false, file)
      fs.writeFileSync(target, original)
    }
    const extra = path.join(render, 'extra')
    fs.symlinkSync(path.join(render, 'index.html'), extra)
    assert.equal(reuse(), false)
    fs.unlinkSync(extra)
    assert.equal(fs.existsSync(output), false)
    assert.equal(log, '')
    const {runBuildWithPublicationReadFence} = await import('../build/run-with-publication-read-fence.mjs')
    const build = {
      root: fs.realpathSync(cwd), cwd: path.join(fs.realpathSync(cwd), 'apps/docs'), site: 'zh-CN',
      command: 'docusaurus', args: ['build', '--out-dir', '../../build/zh-CN'],
      env: {...env, GUIDES_RENDER_DIGEST: digest},
      spawnProcess() { throw new Error('normal build started') },
    }
    await assert.rejects(runBuildWithPublicationReadFence({...build, site: 'en'}), /normal build started/)
    await assert.rejects(runBuildWithPublicationReadFence({...build, args: ['start']}), /normal build started/)
    await assert.rejects(runBuildWithPublicationReadFence({...build, env}), /normal build started/)
    await runBuildWithPublicationReadFence(build)
    assert.match(fs.readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8'), /Chinese Guides.*reused.*same run/)
    assert.equal(fs.readFileSync(path.join(output, 'index.html'), 'utf8'), 'demo')
    assert.equal(fs.existsSync(path.join(output, 'build-provenance.json')), false)
    assert.equal(reuse(), false)
    assert.equal(git('rev-parse', 'HEAD'), final)
  })

  test('early rendering never requests an English, manual, shadow or unpinned publication', async t => {
    const {prebuild} = require('./master-tooling-sync-guides-prebuild')
    const {git, cwd, env} = fixture(t)
    const run = async (overrides = {}, publish = () => assert.fail('unexpected dry run')) =>
      prebuild({...env, ...overrides}, cwd, publish)
    env.VALIDATION_RUN_ID = '98'
    const commit = name => {
      git('add', '.')
      git('commit', '-m', name)
      return git('rev-parse', 'HEAD')
    }
    fs.mkdirSync(path.join(cwd, 'generated'))
    fs.writeFileSync(path.join(cwd, watermark), JSON.stringify({last_published_master_sha: env.GITHUB_SHA}))
    env.CANDIDATE_SHA = commit('candidate')
    git('switch', '--detach', env.CANDIDATE_SHA)
    for (const overrides of [{GUIDES_PUBLISH_MODE: 'shadow'}, {GITHUB_EVENT_NAME: 'workflow_dispatch'},
      {CANDIDATE_SHA: env.TOOLING_SHA}, {DEV_SHA: '0'.repeat(40)}, {VALIDATION_RUN_ID: ''}]) {
      await assert.rejects(run(overrides))
    }
    assert.equal(await run(), false)
    const page = path.join(cwd, 'localized-docs/zh-CN/guides/pages/demo')
    fs.mkdirSync(page, {recursive: true})
    fs.writeFileSync(path.join(page, 'source.md'), 'demo')
    env.TOOLING_SHA = commit('localized source')
    git('commit', '--allow-empty', '-m', 'exact candidate')
    env.CANDIDATE_SHA = git('rev-parse', 'HEAD')
    let invoked = false
    assert.equal(await run({}, options => {
      invoked = true
      assert.equal(options.dryRun, true)
      assert.equal(options.production, true)
      assert.equal(options.expectedDevSha, env.CANDIDATE_SHA)
      assert.equal(options.remote, 'offline')
      // Keep the same relative path to linked workspace modules as the writer.
      // Only the private Git state and validation outputs belong under the cache.
      const runner = fs.realpathSync(env.RUNNER_TEMP)
      const cache = path.join(runner, 'guides-prebuild')
      assert.equal(options.runnerTemp, runner)
      assert.equal(options.environment.RUNNER_TEMP, cache)
      assert.equal(options.repositoryRoot, path.join(cache, 'repo'))
      assert.equal(options.dependencyRoot, cwd)
      assert.equal(fs.existsSync(path.join(runner, 'guides-checks')), false)
      assert.equal(options.environment.GITHUB_OUTPUT, undefined)
      assert.equal(options.environment.DOCUSAURUS_NO_PERSISTENT_CACHE, '1')
      assert.equal(options.imageUploadEnvironment, undefined)
      assert.deepEqual(Object.keys(options.siteValidationCommands), ['zh-CN'])
      assert.match(options.siteValidationCommands['zh-CN'].join(' '), /build:zh-CN.*check-broken-links.*render/)
      return {status: 'publish_failed', failure: {code: 'VALIDATION_FAILED'}}
    }), false)
    assert.ok(invoked)
    assert.equal(fs.existsSync(path.join(env.RUNNER_TEMP, 'guides-prebuild/proof.json')), false)
    assert.equal(fs.existsSync(path.join(env.RUNNER_TEMP, 'publication.json')), false)
  })

  test('validation failure blocks a ready render and prebuild failure leaves the site gate usable', t => {
    const {env, cwd} = fixture(t)
    const step = steps.find(step => step.id === 'validation')
    const bin = path.join(cwd, 'bin')
    fs.mkdirSync(bin)
    function shim(name, body) {
      fs.writeFileSync(path.join(bin, name), '#!/bin/bash\nset -eu\n' + body, {mode: 0o755})
    }
    shim('gh', `case "$1 $2" in
      "workflow run") exit 0 ;;
      "run list") echo 1234 ;;
      "run view")
        if [[ -n "$WAIT_FOR" ]]; then
          for _ in $(seq 1 100); do
            [[ -f "$RUNNER_TEMP/$WAIT_FOR" ]] && break
            /bin/sleep 0.05
          done
          [[ -f "$RUNNER_TEMP/$WAIT_FOR" ]] || { echo 'completed timed_out'; exit 0; }
        fi
        echo "completed $CONCLUSION" ;;
      *) exit 1 ;;
    esac`)
    shim('timeout', 'shift 2; exec "$@"')
    shim('sleep', '/bin/sleep 0.05')
    shim('sha256sum', 'shasum -a 256 "$1"')
    const script = path.join(cwd, 'scripts/docs-workflow/master-tooling-sync-guides-prebuild.js')
    fs.mkdirSync(path.dirname(script), {recursive: true})
    const run = (conclusion, success, enabled = 'true', slow = false) => {
      const temp = fs.mkdtempSync(path.join(env.RUNNER_TEMP, 'dispatch-'))
      const output = path.join(temp, 'output')
      fs.writeFileSync(script, `
        const fs = require('node:fs')
        if (process.env.GH_TOKEN || process.env.AWS_SECRET_ACCESS_KEY || process.env.GITHUB_OUTPUT) process.exit(2)
        if (!${success}) process.exit(1)
        const cache = process.env.RUNNER_TEMP + '/guides-prebuild'
        fs.mkdirSync(cache)
        if (${slow}) {
          process.on('SIGTERM', () => {
            fs.writeFileSync(cache + '/stopped', '')
            process.exit(1)
          })
          fs.writeFileSync(cache + '/started', '')
          setInterval(() => {}, 1000)
        } else {
          fs.writeFileSync(cache + '/proof.json', 'proof')
        }
      `)
      const result = spawnSync('bash', ['-c', step.run], {cwd, encoding: 'utf8', timeout: 12000, env: {
        ...env, TMPDIR: temp, RUNNER_TEMP: temp, GITHUB_OUTPUT: output, PATH: bin + ':' + env.PATH,
        GH_TOKEN: 'test', AWS_SECRET_ACCESS_KEY: 'test', CONCLUSION: conclusion, AUTO_GUIDES: enabled,
        WAIT_FOR: slow ? 'guides-prebuild/started' : conclusion === 'failure' ? 'guides-prebuild/proof.json' : '',
        CANDIDATE_SHA: 'a'.repeat(40), VALIDATION_WORKFLOW: 'site.yml', SYNC_BRANCH: 'test',
      }})
      assert.equal(result.status, conclusion === 'success' ? 0 : 1, result.stderr)
      if (conclusion === 'failure') assert.ok(fs.existsSync(path.join(temp, 'guides-prebuild/proof.json')))
      if (slow) assert.ok(fs.existsSync(path.join(temp, 'guides-prebuild/stopped')))
      return fs.readFileSync(output, 'utf8')
    }
    assert.match(run('success', true), /^run_id=1234\nrender_digest=[a-f0-9]{64}\n$/)
    assert.equal(run('success', false), 'run_id=1234\n')
    assert.equal(run('success', true, 'false'), 'run_id=1234\n')
    assert.equal(run('failure', true), 'run_id=1234\n')
    assert.equal(run('success', true, 'true', true), 'run_id=1234\n')
  })
})
