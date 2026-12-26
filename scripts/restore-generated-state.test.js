'use strict'

const assert = require('node:assert/strict')
const { execFileSync, spawnSync } = require('node:child_process')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const { createCheckpointArtifact } = require('./docs-workflow/create-checkpoint-artifact')
const { loadTypeScript } = require('./lib/load-typescript')

// The managed per-manual sidebar paths derive from the manual registry
// (group order, matching the fetch publish order), so a new manual needs no
// test edit — only the shell list must match this.
const { referenceSidebars } = loadTypeScript('../../packages/docs-tooling/src/manuals/derive/workflowUnits.ts')

const scriptPath = path.resolve('scripts/restore-generated-state.sh')
const revisionInventoryRoot = 'generated/en/manifests/lark-revisions'
const localizationInputInventory = 'deploy/contracts/localization-inputs.inventory.json'
const referenceSourceManifest = 'generated/en/manifests/reference.json'
const restorePaths = [
  'docs',
  'docs-byoc',
  'reference',
  'i18n',
  'content/en',
  'content/zh-CN',
  localizationInputInventory,
  '.translation-cache',
  'config/generated',
  'generated/en/sidebars/guides.sidebar.js',
  'generated/en/sidebars/guides-byoc.sidebar.js',
  'generated/en/sidebars/releases.sidebar.js',
  ...referenceSidebars().map((sidebar) => `generated/en/sidebars/${sidebar}.sidebar.js`),
  referenceSourceManifest,
  revisionInventoryRoot,
  'generated/en/manifests/cli-derivation.json',
  'generated/en/manifests/rest-derivation.json',
  'generated/en/manifests/terraform-derivation.json',
  'generated/en/manifests/cloud-sdk-derivation.json',
  'generated/ja-JP/manifests/cli-derivation.json',
  'generated/ja-JP/manifests/rest-derivation.json',
  'generated/ja-JP/manifests/terraform-derivation.json',
  'generated/ja-JP/manifests/cloud-sdk-derivation.json',
  'generated/zh-CN',
  'packages/docs-tooling/src/lark/meta/snapshots',
  'packages/docs-tooling/src/lark/meta/assembly',
  'packages/docs-tooling/src/lark/meta/reports',
]

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
}

function lines(value) {
  return value ? value.split('\n') : []
}

function indexInventory(cwd, relativePath) {
  return lines(git(cwd, 'ls-files', '-s', '--', relativePath))
    .map(entry => entry.replace(/ 0\t/, '\t'))
}

function treeInventory(cwd, commit, relativePath) {
  return lines(git(cwd, 'ls-tree', '-r', commit, '--', relativePath))
    .map(entry => entry.replace(' blob ', ' '))
}

function write(root, relativePath, contents) {
  const target = path.join(root, relativePath)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, contents)
}

function createFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'restore-generated-state-'))
  const origin = path.join(root, 'origin.git')
  const source = path.join(root, 'source')
  const work = path.join(root, 'work')

  git(root, 'init', '--bare', origin)
  git(root, 'init', '-b', 'dev', source)
  git(source, 'config', 'user.name', 'Test User')
  git(source, 'config', 'user.email', 'test@example.com')
  git(source, 'config', 'gc.auto', '0')
  git(source, 'remote', 'add', 'origin', origin)

  for (const restorePath of restorePaths) {
    const fixturePath = /\.(?:js|json)$/u.test(restorePath) ? restorePath : path.join(restorePath, 'state.txt')
    write(source, fixturePath, `old:${restorePath}\n`)
  }
  git(source, 'add', '.')
  git(source, 'commit', '-m', 'old generated state')
  const oldSha = git(source, 'rev-parse', 'HEAD')
  git(source, 'push', '-u', 'origin', 'dev')

  git(root, 'clone', '--branch', 'dev', origin, work)
  git(work, 'config', 'user.name', 'Test User')
  git(work, 'config', 'user.email', 'test@example.com')
  git(work, 'config', 'gc.auto', '0')

  return { root, origin, source, work, oldSha }
}

function run(work, args = []) {
  return spawnSync('bash', [scriptPath, ...args], {
    cwd: work,
    encoding: 'utf8',
  })
}

test('source supports branch and immutable ref modes with one resolved ref', () => {
  const script = fs.readFileSync(scriptPath, 'utf8')

  assert.match(script, /--ref/)
  assert.match(script, /git fetch --depth=1 origin -- "\$\{?target_ref\}?"/)
  assert.match(script, /resolved_ref=["']?origin\/\$\{?target_branch\}?/)
  assert.match(script, /resolved_ref=["']?FETCH_HEAD/)
  assert.match(script, /git ls-tree --name-only "\$\{?resolved_ref\}?" -- "\$\{?restore_path\}?"/)
  assert.match(script, /git checkout "\$\{?resolved_ref\}?" -- "\$\{?restore_path\}?"/)
  assert.match(script, /git restore --source="\$\{?resolved_ref\}?" --staged --worktree -- "\$\{?restore_path\}?"/)
  assert.doesNotMatch(script, /\beval\b/)
})

test('source preserves the fixed restore path list exactly', () => {
  const script = fs.readFileSync(scriptPath, 'utf8')
  const match = script.match(/paths=\(\n([\s\S]*?)\n\)/)
  assert.ok(match)
  const actualPaths = [...match[1].matchAll(/^\s*"([^"]+)"\s*$/gm)].map((entry) => entry[1])
  assert.deepEqual(actualPaths, restorePaths)
})

test('restore inputs cover every path required by Reference validation on a sync candidate', () => {
  const { candidateDerivedPaths } = require('../deploy/contracts/master-tooling-sync.json')
  const missing = candidateDerivedPaths.filter(entry =>
    !restorePaths.some(root => entry === root || entry.startsWith(`${root}/`)),
  )
  assert.deepEqual(missing, [])
})

test('exact restore supplies the missing Japanese Terraform manifest to a tooling checkout', () => {
  const fixture = createFixture()
  const manifest = 'generated/ja-JP/manifests/terraform-derivation.json'
  try {
    git(fixture.work, 'rm', '--', manifest)
    const result = run(fixture.work, ['--exact', '--ref', fixture.oldSha])
    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, manifest), 'utf8'), `old:${manifest}\n`)
    assert.deepEqual(indexInventory(fixture.work, manifest), treeInventory(fixture.work, fixture.oldSha, manifest))
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('restore list covers every REST derivation manifest consumed by build provenance', () => {
  const {restDerivationManifestTargets} = loadTypeScript('../../packages/docs-tooling/src/publication/diagnostics.ts')
  const publications = {
    en: {
      contentRoot: 'content/en/reference',
      outputDir: 'content/en/reference/api/restful/restful',
      sidebarPath: 'generated/en/sidebars/restful.sidebar.js',
    },
    'zh-CN': {
      contentRoot: 'content/zh-CN/reference',
      outputDir: 'content/zh-CN/reference/api/restful/restful',
      sidebarPath: 'generated/zh-CN/sidebars/restful.sidebar.js',
    },
  }
  const targets = [
    ...restDerivationManifestTargets('en', publications.en),
    ...restDerivationManifestTargets('zh-CN', publications['zh-CN']),
  ]
  assert.ok(targets.length >= 3, 'expected the en, ja-JP, and zh-CN derivation manifests')
  for (const target of targets) {
    const covered = restorePaths.some(
      (restorePath) => restorePath === target.manifestPath || target.manifestPath.startsWith(`${restorePath}/`),
    )
    assert.ok(covered, `restore list must cover ${target.manifestPath}; otherwise restored workspaces fail build provenance`)
  }
})

test('restore list covers every CLI derivation manifest consumed by build provenance', () => {
  const {cliDerivationManifestTargets} = loadTypeScript('../../packages/docs-tooling/src/publication/diagnostics.ts')
  const publications = {
    en: {
      contentRoot: 'content/en/reference',
      outputDir: 'content/en/reference/cli/cli',
      sidebarPath: 'generated/en/sidebars/cli.sidebar.js',
    },
    'zh-CN': {
      contentRoot: 'content/zh-CN/reference',
      outputDir: 'content/zh-CN/reference/cli/cli',
      sidebarPath: 'generated/zh-CN/sidebars/cli.sidebar.js',
    },
  }
  const targets = [
    ...cliDerivationManifestTargets('en', publications.en),
    ...cliDerivationManifestTargets('zh-CN', publications['zh-CN']),
  ]
  assert.ok(targets.length >= 3, 'expected the en, ja-JP, and zh-CN derivation manifests')
  for (const target of targets) {
    const covered = restorePaths.some(
      (restorePath) => restorePath === target.manifestPath || target.manifestPath.startsWith(`${restorePath}/`),
    )
    assert.ok(covered, `restore list must cover ${target.manifestPath}; otherwise restored workspaces fail build provenance`)
  }
})

test('exact immutable ref restores the REST derivation manifests from the target commit', () => {
  const fixture = createFixture()
  try {
    write(fixture.source, 'generated/en/manifests/rest-derivation.json', '{"locale":"en","source":"final-dev"}\n')
    write(fixture.source, 'generated/ja-JP/manifests/rest-derivation.json', '{"locale":"ja-JP","source":"final-dev"}\n')
    git(fixture.source, 'add', 'generated/en/manifests/rest-derivation.json', 'generated/ja-JP/manifests/rest-derivation.json')
    git(fixture.source, 'commit', '-m', 'publish REST derivation manifests')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    write(fixture.work, 'generated/en/manifests/rest-derivation.json', '{"locale":"en","source":"stale-tooling"}\n')
    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(
      fs.readFileSync(path.join(fixture.work, 'generated/en/manifests/rest-derivation.json'), 'utf8'),
      '{"locale":"en","source":"final-dev"}\n',
    )
    assert.equal(
      fs.readFileSync(path.join(fixture.work, 'generated/ja-JP/manifests/rest-derivation.json'), 'utf8'),
      '{"locale":"ja-JP","source":"final-dev"}\n',
    )
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('default branch mode restores generated state from dev and skips missing paths', () => {
  const fixture = createFixture()
  try {
    write(fixture.source, 'docs/state.txt', 'new:docs\n')
    fs.rmSync(path.join(fixture.source, 'docs-byoc'), { recursive: true })
    git(fixture.source, 'add', '-A')
    git(fixture.source, 'commit', '-m', 'advance dev')
    git(fixture.source, 'push', 'origin', 'dev')

    write(fixture.work, 'docs/state.txt', 'local\n')
    const result = run(fixture.work)

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, 'docs/state.txt'), 'utf8'), 'new:docs\n')
    assert.equal(fs.readFileSync(path.join(fixture.work, 'docs-byoc/state.txt'), 'utf8'), 'old:docs-byoc\n')
    assert.match(result.stdout, /docs-byoc not found on origin\/dev; skipping/)
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact immutable ref mode removes managed paths absent from the source commit', () => {
  const fixture = createFixture()
  try {
    fs.rmSync(path.join(fixture.source, 'config/generated'), { recursive: true })
    git(fixture.source, 'add', '-A')
    git(fixture.source, 'commit', '-m', 'remove generated config')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    assert.equal(fs.existsSync(path.join(fixture.work, 'config/generated/state.txt')), true)
    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.existsSync(path.join(fixture.work, 'config/generated')), false)
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact immutable ref mode removes a large tracked root absent from the source commit', () => {
  const fixture = createFixture()
  try {
    for (let index = 0; index < 15000; index += 1) {
      write(fixture.work, `docs/generated-${String(index).padStart(5, '0')}.md`, `${index}\n`)
    }
    git(fixture.work, 'add', 'docs')

    fs.rmSync(path.join(fixture.source, 'docs'), { recursive: true })
    git(fixture.source, 'add', '-A', 'docs')
    git(fixture.source, 'commit', '-m', 'remove generated docs root')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.existsSync(path.join(fixture.work, 'docs')), false)
    assert.equal(lines(git(fixture.work, 'ls-files', '--', 'docs')).length, 0)
    assert.equal(lines(git(fixture.work, 'ls-tree', '-r', '--name-only', sourceSha, '--', 'docs')).length, 0)
  } finally {
    // The large fixture creates thousands of Git index/object entries. On a
    // busy CI runner teardown can transiently report ENOTEMPTY while those
    // entries are being released. Keep retries bounded to a short cleanup
    // window instead of making the production restore path flaky.
    fs.rmSync(fixture.root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }
})

test('exact immutable ref mode makes the index equal a source tree that deletes files', () => {
  const fixture = createFixture()
  try {
    write(fixture.source, 'docs/keep.md', 'kept from source\n')
    fs.rmSync(path.join(fixture.source, 'docs/state.txt'))
    git(fixture.source, 'add', '-A', 'docs')
    git(fixture.source, 'commit', '-m', 'replace generated docs inventory')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.existsSync(path.join(fixture.work, 'docs/state.txt')), false)
    assert.equal(fs.readFileSync(path.join(fixture.work, 'docs/keep.md'), 'utf8'), 'kept from source\n')
    assert.deepEqual(
      indexInventory(fixture.work, 'docs'),
      treeInventory(fixture.work, sourceSha, 'docs'),
    )
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact immutable ref restores revision inventories from the target commit', () => {
  const fixture = createFixture()
  const inventory = 'generated/en/manifests/lark-revisions/python.json'
  try {
    write(fixture.source, inventory, '{"source":"final-dev"}\n')
    git(fixture.source, 'add', inventory)
    git(fixture.source, 'commit', '-m', 'advance revision inventory')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    write(fixture.work, inventory, '{"source":"master-tooling"}\n')
    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, inventory), 'utf8'), '{"source":"final-dev"}\n')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact immutable ref restores the English Reference source manifest from the target commit', () => {
  const fixture = createFixture()
  try {
    write(fixture.source, referenceSourceManifest, '{"sourceCommit":"final-dev"}\n')
    git(fixture.source, 'add', referenceSourceManifest)
    git(fixture.source, 'commit', '-m', 'reconcile Reference source manifest')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    write(fixture.work, referenceSourceManifest, '{"sourceCommit":"master-tooling"}\n')
    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, referenceSourceManifest), 'utf8'), '{"sourceCommit":"final-dev"}\n')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact immutable ref restores the localization input inventory from the target commit', () => {
  const fixture = createFixture()
  try {
    write(fixture.source, localizationInputInventory, '{"source":"final-dev"}\n')
    git(fixture.source, 'add', localizationInputInventory)
    git(fixture.source, 'commit', '-m', 'reconcile localization inventory')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    write(fixture.work, localizationInputInventory, '{"source":"master-tooling"}\n')
    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, localizationInputInventory), 'utf8'), '{"source":"final-dev"}\n')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact immutable ref restores unified Guides source authority from the target commit', () => {
  const fixture = createFixture()
  const guides = 'content/en/guides/tutorials/source.md'
  const byoc = 'content/en/byoc/tutorials/source.md'
  const sidebar = 'generated/en/sidebars/guides.sidebar.js'
  try {
    for (const [relative, contents] of [[guides, 'published guides\n'], [byoc, 'published byoc\n'], [sidebar, 'module.exports = ["published"]\n']]) {
      write(fixture.source, relative, contents)
    }
    git(fixture.source, 'add', 'content/en', 'generated/en/sidebars')
    git(fixture.source, 'commit', '-m', 'publish unified Guides authority')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    write(fixture.work, guides, 'stale tooling guides\n')
    write(fixture.work, byoc, 'stale tooling byoc\n')
    write(fixture.work, sidebar, 'module.exports = ["stale"]\n')
    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, guides), 'utf8'), 'published guides\n')
    assert.equal(fs.readFileSync(path.join(fixture.work, byoc), 'utf8'), 'published byoc\n')
    assert.equal(fs.readFileSync(path.join(fixture.work, sidebar), 'utf8'), 'module.exports = ["published"]\n')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact immutable ref restores the complete Chinese publication state', () => {
  const fixture = createFixture()
  const guide = 'content/zh-CN/guides/tutorials/source.md'
  const sidebar = 'generated/zh-CN/sidebars/guides.sidebar.js'
  try {
    write(fixture.source, guide, 'published Chinese guide\n')
    write(fixture.source, sidebar, 'module.exports = ["published-zh"]\n')
    git(fixture.source, 'add', 'content/zh-CN', 'generated/zh-CN')
    git(fixture.source, 'commit', '-m', 'publish Chinese state')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    write(fixture.work, guide, 'stale Chinese guide\n')
    write(fixture.work, sidebar, 'module.exports = ["stale-zh"]\n')
    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, guide), 'utf8'), 'published Chinese guide\n')
    assert.equal(fs.readFileSync(path.join(fixture.work, sidebar), 'utf8'), 'module.exports = ["published-zh"]\n')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact immutable ref removes absent revision inventories without claiming tooling-owned sidebar helpers', () => {
  const fixture = createFixture()
  const inventoryRoot = 'generated/en/manifests/lark-revisions'
  const toolingSidebarHelper = 'generated/en/sidebars/unmanaged.txt'
  try {
    fs.rmSync(path.join(fixture.source, `${inventoryRoot}/state.txt`))
    write(fixture.source, `${inventoryRoot}/keep.json`, '{"keep":true}\n')
    git(fixture.source, 'add', '-A', inventoryRoot)
    git(fixture.source, 'commit', '-m', 'remove stale revision inventory')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    write(fixture.work, `${inventoryRoot}/state.txt`, 'stale workspace inventory\n')
    write(fixture.work, toolingSidebarHelper, 'tooling-owned sidebar helper\n')
    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.existsSync(path.join(fixture.work, inventoryRoot, 'state.txt')), false)
    assert.equal(fs.readFileSync(path.join(fixture.work, inventoryRoot, 'keep.json'), 'utf8'), '{"keep":true}\n')
    assert.equal(fs.readFileSync(path.join(fixture.work, toolingSidebarHelper), 'utf8'), 'tooling-owned sidebar helper\n')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact restore carries the unchanged Guides descriptor without checkpoint payload churn', async () => {
  const fixture = createFixture()
  const descriptor = 'packages/docs-tooling/src/lark/meta/assembly/guides.json'
  try {
    write(fixture.source, descriptor, '{"schemaVersion":1}\n')
    git(fixture.source, 'add', descriptor)
    git(fixture.source, 'commit', '-m', 'add guides assembly descriptor')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    const restored = run(fixture.work, ['--exact', '--ref', sourceSha])
    assert.equal(restored.status, 0, restored.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, descriptor), 'utf8'), '{"schemaVersion":1}\n')

    const baselineDir = path.join(fixture.root, 'checkpoint-baseline')
    const workspace = path.join(fixture.root, 'checkpoint-workspace')
    const output = path.join(fixture.root, 'checkpoint-artifact')
    const restoredDescriptor = fs.readFileSync(path.join(fixture.work, descriptor))
    for (const root of [baselineDir, workspace]) {
      write(root, descriptor, restoredDescriptor)
      write(root, '.translation-cache/ja-JP.json', '{"files":{}}')
    }
    const manifest = await createCheckpointArtifact({
      group: 'guides', masterSha: 'a'.repeat(40), devBaselineSha: sourceSha,
      baselineDir, workspace, output, includeTranslationCache: true,
    })
    assert.equal(manifest.files.some((file) => file.path === descriptor), false)
    assert.equal(manifest.deletions.includes(descriptor), false)
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('exact restore carries Guides report payloads used by translation checkpoints', async () => {
  const fixture = createFixture()
  const report = 'packages/docs-tooling/src/lark/meta/reports/guides-incremental-fetch-plan.json'
  try {
    write(fixture.source, report, '{"generated_at":"source"}\n')
    git(fixture.source, 'add', report)
    git(fixture.source, 'commit', '-m', 'advance guides report')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    write(fixture.work, report, '{"generated_at":"tooling"}\n')
    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, report), 'utf8'), '{"generated_at":"source"}\n')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('immutable ref restore preserves existing commit ancestry', () => {
  const fixture = createFixture()
  try {
    write(fixture.source, 'docs/state.txt', 'new:docs\n')
    git(fixture.source, 'add', 'docs/state.txt')
    git(fixture.source, 'commit', '-m', 'advance generated state')
    const sourceSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')
    git(fixture.work, 'fetch', 'origin', 'dev')

    assert.equal(git(fixture.work, 'rev-parse', `${sourceSha}^`), fixture.oldSha)

    const result = run(fixture.work, ['--exact', '--ref', sourceSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(git(fixture.work, 'rev-parse', `${sourceSha}^`), fixture.oldSha)
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('positional dev branch remains supported', () => {
  const fixture = createFixture()
  try {
    write(fixture.work, 'reference/state.txt', 'local\n')
    const result = run(fixture.work, ['dev'])
    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, 'reference/state.txt'), 'utf8'), 'old:reference\n')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('positional non-dev branch restores its content and populates the remote-tracking ref', () => {
  const fixture = createFixture()
  try {
    git(fixture.source, 'switch', '-c', 'generated-snapshot')
    write(fixture.source, 'reference/state.txt', 'snapshot:reference\n')
    git(fixture.source, 'add', 'reference/state.txt')
    git(fixture.source, 'commit', '-m', 'snapshot generated state')
    const snapshotSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'generated-snapshot')

    write(fixture.work, 'reference/state.txt', 'local\n')
    const result = run(fixture.work, ['generated-snapshot'])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, 'reference/state.txt'), 'utf8'), 'snapshot:reference\n')
    assert.equal(git(fixture.work, 'rev-parse', 'origin/generated-snapshot'), snapshotSha)
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('immutable commit SHA restores old content after dev advances', () => {
  const fixture = createFixture()
  try {
    write(fixture.source, 'docs/state.txt', 'new:docs\n')
    git(fixture.source, 'add', 'docs/state.txt')
    git(fixture.source, 'commit', '-m', 'advance dev')
    git(fixture.source, 'push', 'origin', 'dev')
    write(fixture.work, 'docs/state.txt', 'local\n')

    const result = run(fixture.work, ['--ref', fixture.oldSha])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, 'docs/state.txt'), 'utf8'), 'old:docs\n')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('invalid argument forms fail with usage', () => {
  const fixture = createFixture()
  try {
    for (const args of [['--ref'], ['--exact'], ['dev', 'extra'], ['--ref', 'dev', 'extra'], ['--ref', ''], ['--exact', '--exact', 'dev']]) {
      const result = run(fixture.work, args)
      assert.notEqual(result.status, 0, `expected failure for ${JSON.stringify(args)}`)
      assert.match(result.stderr, /Usage:/)
    }
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('ref values containing newlines fail before invoking git', () => {
  const fixture = createFixture()
  try {
    const result = run(fixture.work, ['--ref', 'bad\nref'])
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /must not contain/)
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('dash-prefixed ref values are passed after the git option separator', () => {
  const fixture = createFixture()
  try {
    const result = run(fixture.work, ['--ref', '--not-a-ref'])
    assert.notEqual(result.status, 0)
    assert.doesNotMatch(result.stderr, /unknown option|ambiguous option/)
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

test('dash-prefixed positional branches are rejected before git fetch', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'restore-generated-state-no-repo-'))
  try {
    const result = run(root, ['--upload-pack=/definitely/missing'])
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /Usage:/)
    assert.doesNotMatch(result.stderr, /not a git repository|definitely\/missing/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('refspec-like positional branches are rejected before fetch can create a local ref', () => {
  const fixture = createFixture()
  try {
    const result = run(fixture.work, ['dev:refs/heads/injected'])
    const injectedRef = spawnSync('git', ['show-ref', '--verify', '--quiet', 'refs/heads/injected'], {
      cwd: fixture.work,
      encoding: 'utf8',
    })

    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /Usage:/)
    assert.equal(injectedRef.status, 1, 'fetch must not create refs/heads/injected')
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true })
  }
})

function sha256(contents) {
  return crypto.createHash('sha256').update(contents).digest('hex')
}

function translatedTargetMismatches(root) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'generated/zh-CN/manifests/reference-translations.json'), 'utf8'))
  return manifest.records
    .filter(record => record.status === 'translated' || record.status === 'unchanged')
    .filter(record => {
      const target = path.join(root, record.targetPath)
      return !fs.existsSync(target) || sha256(fs.readFileSync(target)) !== record.targetHash
    })
    .map(record => record.targetPath)
}

// Reproduces the production shape of the 2026-09-16 zh python incidents. The
// producer workspace is a tooling checkout whose target tree predates both the
// python source checkpoint and the go translation published between the
// checkpoint and the target baseline, so the fixture's base commit models the
// tooling tree (no go target, no Chinese manifest) and dev advances past it.
function createInterleavedPublicationFixture() {
  const fixture = createFixture()
  const englishGuide = 'content/en/reference/api/go/guide.md'
  const targetGuide = 'content/zh-CN/reference/api/go/guide.md'
  const manifestPath = 'generated/zh-CN/manifests/reference-translations.json'
  try {
    write(fixture.source, englishGuide, 'english source\n')
    const publishGo = (translation) => {
      write(fixture.source, targetGuide, `${translation}\n`)
      write(fixture.source, manifestPath, `${JSON.stringify({
        schemaVersion: 1,
        records: [{
          manual: 'go',
          sourceCommit: git(fixture.source, 'rev-parse', 'HEAD'),
          sourceHash: sha256(Buffer.from('english source\n')),
          sourcePath: englishGuide,
          status: 'translated',
          targetHash: sha256(Buffer.from(`${translation}\n`)),
          targetPath: targetGuide,
        }],
      }, null, 2)}\n`)
      git(fixture.source, 'add', '-A')
    }
    publishGo('checkpoint go translation')
    git(fixture.source, 'commit', '-m', 'docs(python): publish SDK reference')
    const checkpointSha = git(fixture.source, 'rev-parse', 'HEAD')
    publishGo('published go translation')
    git(fixture.source, 'commit', '-m', 'i18n(zh-CN-reference): publish go translations')
    const baselineSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    const baselineDir = path.join(fixture.root, 'baseline-checkout')
    git(fixture.root, 'clone', '--branch', 'dev', fixture.origin, baselineDir)
    git(baselineDir, 'config', 'user.name', 'Test User')
    git(baselineDir, 'config', 'user.email', 'test@example.com')
    git(baselineDir, 'config', 'gc.auto', '0')
    // fixture.work stays on the tooling-era tree (the base commit).
    return {...fixture, checkpointSha, baselineSha, baselineDir, targetGuide, manifestPath}
  } catch (error) {
    fs.rmSync(fixture.root, {recursive: true, force: true})
    throw error
  }
}

function groupScopedManifestOverlay(fixture) {
  // What the pre-parity-roots materialize did for target state: copy only the
  // group-owned manifest from the baseline, leaving every other target path on
  // whatever the workspace already held.
  const destination = path.join(fixture.work, fixture.manifestPath)
  fs.mkdirSync(path.dirname(destination), {recursive: true})
  fs.copyFileSync(path.join(fixture.baselineDir, fixture.manifestPath), destination)
}

test('checkpoint restore without --except mixes checkpoint targets with baseline manifest records', () => {
  const fixture = createInterleavedPublicationFixture()
  try {
    const restored = run(fixture.work, ['--exact', '--ref', fixture.checkpointSha])
    assert.equal(restored.status, 0, restored.stderr)
    groupScopedManifestOverlay(fixture)
    assert.deepEqual(translatedTargetMismatches(fixture.work), [fixture.targetGuide])
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true})
  }
})

test('tooling checkout with --except but a group-scoped manifest overlay still mismatches', () => {
  // PR #651's gap: the workspace checkout is the tooling SHA, not the target
  // baseline, so excepted roots keep tooling-era bytes (the published go
  // translation is absent) while the baseline manifest record expects it.
  const fixture = createInterleavedPublicationFixture()
  try {
    const restored = run(fixture.work, ['--exact', '--ref', fixture.checkpointSha, '--except', 'content/zh-CN,generated/zh-CN'])
    assert.equal(restored.status, 0, restored.stderr)
    assert.equal(fs.existsSync(path.join(fixture.work, fixture.targetGuide)), false)
    groupScopedManifestOverlay(fixture)
    assert.deepEqual(translatedTargetMismatches(fixture.work), [fixture.targetGuide])
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true})
  }
})

test('tooling checkout with --except and full-root materialize keeps the target side on the baseline', () => {
  const fixture = createInterleavedPublicationFixture()
  try {
    const restored = run(fixture.work, ['--exact', '--ref', fixture.checkpointSha, '--except', 'content/zh-CN,generated/zh-CN'])
    assert.equal(restored.status, 0, restored.stderr)
    const materialized = spawnSync(process.execPath, [
      path.resolve('scripts/translation/materialize-translation-baseline.js'),
      '--repository', fixture.work,
      '--baseline', fixture.baselineDir,
      '--target', 'zh-CN-reference',
      '--group', 'python',
    ], {encoding: 'utf8'})
    assert.equal(materialized.status, 0, materialized.stderr)
    assert.equal(
      fs.readFileSync(path.join(fixture.work, fixture.targetGuide), 'utf8'),
      'published go translation\n',
      'the full target-side root must come from the baseline',
    )
    assert.deepEqual(translatedTargetMismatches(fixture.work), [])
    for (const parityRoot of ['content/zh-CN', 'generated/zh-CN']) {
      const parity = spawnSync('diff', ['-r', path.join(fixture.work, parityRoot), path.join(fixture.baselineDir, parityRoot)])
      assert.equal(parity.status, 0, `${parityRoot} must be byte-identical to the target baseline`)
    }
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true})
  }
})

test('--except keeps managed roots untouched while the remaining list still restores', () => {
  const fixture = createFixture()
  const targetGuide = 'content/zh-CN/reference/api/python/guide.md'
  try {
    write(fixture.source, 'docs/state.txt', 'checkpoint docs\n')
    write(fixture.source, targetGuide, 'checkpoint translation\n')
    fs.rmSync(path.join(fixture.source, 'config/generated'), {recursive: true})
    git(fixture.source, 'add', '-A')
    git(fixture.source, 'commit', '-m', 'advance checkpoint state')
    const checkpointSha = git(fixture.source, 'rev-parse', 'HEAD')

    write(fixture.source, 'docs/state.txt', 'baseline docs\n')
    write(fixture.source, targetGuide, 'baseline translation\n')
    write(fixture.source, 'config/generated/state.txt', 'baseline config\n')
    git(fixture.source, 'add', '-A')
    git(fixture.source, 'commit', '-m', 'advance baseline state')
    const baselineSha = git(fixture.source, 'rev-parse', 'HEAD')
    git(fixture.source, 'push', 'origin', 'dev')

    git(fixture.work, 'fetch', 'origin', 'dev')
    git(fixture.work, 'checkout', '--detach', baselineSha)
    const result = run(fixture.work, ['--exact', '--ref', checkpointSha, '--except', 'content/zh-CN,config/generated'])

    assert.equal(result.status, 0, result.stderr)
    assert.equal(fs.readFileSync(path.join(fixture.work, targetGuide), 'utf8'), 'baseline translation\n')
    assert.equal(fs.readFileSync(path.join(fixture.work, 'config/generated/state.txt'), 'utf8'), 'baseline config\n')
    assert.equal(fs.readFileSync(path.join(fixture.work, 'docs/state.txt'), 'utf8'), 'checkpoint docs\n')
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true})
  }
})

test('--except must name managed paths and cannot cover the whole list', () => {
  const fixture = createFixture()
  try {
    for (const args of [
      ['--exact', '--ref', fixture.oldSha, '--except'],
      ['--exact', '--ref', fixture.oldSha, '--except', ''],
      ['--exact', '--ref', fixture.oldSha, '--except', 'docs', '--except', 'docs'],
      ['--exact', '--ref', fixture.oldSha, '--except', 'docs,'],
    ]) {
      const result = run(fixture.work, args)
      assert.notEqual(result.status, 0, `expected failure for ${JSON.stringify(args)}`)
      assert.match(result.stderr, /Usage:/)
    }
    const unmanaged = run(fixture.work, ['--exact', '--ref', fixture.oldSha, '--except', 'content/zh-CN/reference/api'])
    assert.notEqual(unmanaged.status, 0)
    assert.match(unmanaged.stderr, /--except path is not managed: content\/zh-CN\/reference\/api/)
  } finally {
    fs.rmSync(fixture.root, {recursive: true, force: true})
  }
})
