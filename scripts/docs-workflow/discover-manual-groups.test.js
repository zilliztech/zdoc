'use strict'

// Unit and CLI contract tests for scripts/docs-workflow/discover-manual-groups.js:
// registry-backed discovery, deterministic sorting, --group passthrough, --out file
// delivery, and fail-closed rejection of unregistered, non-shared, mismatched,
// symlinked, or malformed manual.yaml inputs.

const test = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { mkdir, mkdtemp, readFile, rm, symlink, writeFile } = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')

const { discoverManualGroups } = require('./discover-manual-groups')

const SCRIPT_PATH = path.resolve(__dirname, 'discover-manual-groups.js')
const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')

async function tempDir(prefix) {
  const root = await mkdtemp(path.join(os.tmpdir(), prefix))
  return { root, cleanup: () => rm(root, { recursive: true, force: true }) }
}

function manualYaml(manualId, sourceDir = `API_Reference/${manualId}`) {
  return [
    'schema_version: 1',
    'source:',
    `  dir: ${sourceDir}`,
    'publish:',
    `  manual: ${manualId}`,
    '',
  ].join('\n')
}

function sharedRegistryEntry(id, sourceDir = `shared-docs/${id}`) {
  return {
    id,
    sources: {
      [id]: { sourceType: 'shared', lifecycle: 'active', sourceDir },
    },
    publications: {
      en: { enabled: true, source: id },
    },
  }
}

async function writeManualGroup(sharedDocsRoot, group, content = manualYaml(group), variablesJson) {
  const dir = path.join(sharedDocsRoot, group)
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, 'manual.yaml'), content, 'utf8')
  if (variablesJson !== undefined) {
    await writeFile(path.join(dir, 'Variables.json'), variablesJson, 'utf8')
  }
}

test('discovers every registered manual-layout group in the live repository and skips page-layout guides', () => {
  const groups = discoverManualGroups()
  assert.deepEqual(groups, ['cpp', 'go', 'java', 'node', 'python', 'rust'])
})

test('CLI discovers live repository groups to stdout and supports --out file output', async () => {
  const { root, cleanup } = await tempDir('discover-cli-')
  try {
    const stdoutRun = spawnSync(process.execPath, [SCRIPT_PATH], {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
    })
    assert.equal(stdoutRun.status, 0, stdoutRun.stderr)
    assert.equal(stdoutRun.stdout, '["cpp","go","java","node","python","rust"]\n')

    const outFile = path.join(root, 'nested', 'groups.json')
    const outRun = spawnSync(process.execPath, [SCRIPT_PATH, '--out', outFile], {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
    })
    assert.equal(outRun.status, 0, outRun.stderr)
    assert.equal(outRun.stdout, '')
    assert.equal(await readFile(outFile, 'utf8'), '["cpp","go","java","node","python","rust"]\n')
  } finally {
    await cleanup()
  }
})

test('discovers groups in deterministic ASCII sort order and ignores page-layout directories', async () => {
  const { root, cleanup } = await tempDir('discover-sort-')
  try {
    const sharedDocsRoot = path.join(root, 'shared-docs')
    await mkdir(path.join(sharedDocsRoot, 'guides', 'pages', 'example'), { recursive: true })
    await writeFile(path.join(sharedDocsRoot, 'guides', 'pages', 'example', 'page.yaml'), 'schema_version: 1\n')
    await writeFile(path.join(sharedDocsRoot, 'README.md'), '# ignore ordinary files\n')

    const creationOrder = ['zeta', 'rust', 'beta-2', 'alpha', 'beta-1', 'node']
    for (const group of creationOrder) {
      await writeManualGroup(sharedDocsRoot, group)
    }

    const registry = creationOrder.map(group => sharedRegistryEntry(group))
    const discovered = discoverManualGroups({ sharedDocsRoot, registry })
    assert.deepEqual(discovered, ['alpha', 'beta-1', 'beta-2', 'node', 'rust', 'zeta'])
  } finally {
    await cleanup()
  }
})

test('rejects a group whose publish.manual is unregistered or registered as non-shared', async () => {
  const { root, cleanup } = await tempDir('discover-unregistered-')
  try {
    const unknownRoot = path.join(root, 'unknown')
    await writeManualGroup(unknownRoot, 'node')
    await writeManualGroup(unknownRoot, 'unregistered')
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot: unknownRoot, registry: [sharedRegistryEntry('node')] }),
      /not registered as an active shared-source manual/i,
    )

    // `csharp` is planned but not yet registered as an active shared-source manual
    // (python registered as shared with its 2026-12-20 whole-manual migration).
    const nonSharedRoot = path.join(root, 'non-shared')
    await writeManualGroup(nonSharedRoot, 'csharp')
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot: nonSharedRoot }),
      /not registered as an active shared-source manual/i,
    )

    // CLI fails closed with a nonzero exit code and clear stderr message.
    const cliRun = spawnSync(process.execPath, [SCRIPT_PATH, '--shared-docs-root', nonSharedRoot], {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
    })
    assert.notEqual(cliRun.status, 0)
    assert.match(cliRun.stderr, /not registered as an active shared-source manual/i)
  } finally {
    await cleanup()
  }
})

test('rejects a group directory whose publish.manual points to a different registered sourceDir', async () => {
  const { root, cleanup } = await tempDir('discover-mismatch-')
  try {
    const sharedDocsRoot = path.join(root, 'shared-docs')
    await writeManualGroup(sharedDocsRoot, 'node-alias', manualYaml('node'))
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot, registry: [sharedRegistryEntry('node')] }),
      /registered with sourceDir "shared-docs\/node", expected "shared-docs\/node-alias"/,
    )
  } finally {
    await cleanup()
  }
})

test('fails closed on malformed manual.yaml or invalid Variables.json', async () => {
  const { root, cleanup } = await tempDir('discover-malformed-')
  try {
    const nodeOnlyRegistry = [sharedRegistryEntry('node')]

    const badYamlRoot = path.join(root, 'bad-yaml')
    await writeManualGroup(badYamlRoot, 'node', 'schema_version: 1\npublish: [unclosed\n')
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot: badYamlRoot, registry: nodeOnlyRegistry }),
      /Failed to parse shared-docs\/node\/manual\.yaml.*CONFIG_SYNTAX_INVALID/,
    )

    const missingPublishRoot = path.join(root, 'missing-publish')
    await writeManualGroup(missingPublishRoot, 'node', 'schema_version: 1\nsource:\n  dir: API_Reference/node\n')
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot: missingPublishRoot, registry: nodeOnlyRegistry }),
      /Failed to parse shared-docs\/node\/manual\.yaml.*CONFIG_FIELD_MISSING/,
    )

    const badVarsRoot = path.join(root, 'bad-vars')
    await writeManualGroup(badVarsRoot, 'node', manualYaml('node'), '{not valid json')
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot: badVarsRoot, registry: nodeOnlyRegistry }),
      /Failed to parse shared-docs\/node\/Variables\.json/,
    )

    const cliRun = spawnSync(process.execPath, [SCRIPT_PATH, '--shared-docs-root', badYamlRoot], {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
    })
    assert.notEqual(cliRun.status, 0)
    assert.match(cliRun.stderr, /Failed to parse shared-docs\/node\/manual\.yaml/)
  } finally {
    await cleanup()
  }
})

test('--group passthrough validates and emits a single-element array and rejects invalid groups', async () => {
  const { root, cleanup } = await tempDir('discover-passthrough-')
  try {
    assert.deepEqual(discoverManualGroups({ group: 'node' }), ['node'])
    assert.deepEqual(discoverManualGroups({ group: 'rust' }), ['rust'])

    const cliOk = spawnSync(process.execPath, [SCRIPT_PATH, '--group', 'rust'], {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
    })
    assert.equal(cliOk.status, 0, cliOk.stderr)
    assert.equal(cliOk.stdout, '["rust"]\n')

    // Page-layout group without manual.yaml is rejected.
    const cliGuides = spawnSync(process.execPath, [SCRIPT_PATH, '--group', 'guides'], {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
    })
    assert.notEqual(cliGuides.status, 0)
    assert.match(cliGuides.stderr, /missing shared-docs\/guides\/manual\.yaml/)

    // Path traversal or uppercase slug is rejected before touching disk.
    for (const badGroup of ['', '../node', 'Node', 'node/rust']) {
      assert.throws(
        () => discoverManualGroups({ group: badGroup }),
        /Invalid shared-docs group name/,
      )
    }

    // Missing directory is rejected.
    assert.throws(
      () => discoverManualGroups({ group: 'nonexistent' }),
      /Shared-docs group directory not found: shared-docs\/nonexistent/,
    )

    // Unregistered manual in --group passthrough is rejected even if manual.yaml exists.
    const sharedDocsRoot = path.join(root, 'shared-docs')
    await writeManualGroup(sharedDocsRoot, 'csharp')
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot, group: 'csharp' }),
      /not registered as an active shared-source manual/i,
    )
  } finally {
    await cleanup()
  }
})

test('fails closed when a registered active shared manual is missing its directory or manual.yaml', async () => {
  const { root, cleanup } = await tempDir('discover-missing-registered-')
  try {
    const registry = [sharedRegistryEntry('node'), sharedRegistryEntry('rust')]

    // Missing directory for registered manual `rust`.
    const missingDirRoot = path.join(root, 'missing-dir')
    await writeManualGroup(missingDirRoot, 'node')
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot: missingDirRoot, registry }),
      /Registered active shared manual\(s\) not discovered.*rust.*missing shared-docs\/rust\/manual\.yaml/,
    )

    // Directory exists for `rust`, but `manual.yaml` was deleted or omitted.
    const missingYamlRoot = path.join(root, 'missing-yaml')
    await writeManualGroup(missingYamlRoot, 'node')
    await mkdir(path.join(missingYamlRoot, 'rust'), { recursive: true })
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot: missingYamlRoot, registry }),
      /Registered active shared manual\(s\) not discovered.*rust.*missing shared-docs\/rust\/manual\.yaml/,
    )

    // CLI fails closed against the live repo registry when a registered group is missing on disk.
    const cliRun = spawnSync(process.execPath, [SCRIPT_PATH, '--shared-docs-root', missingYamlRoot], {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
    })
    assert.notEqual(cliRun.status, 0)
    assert.match(cliRun.stderr, /Registered active shared manual\(s\) not discovered.*rust/)
  } finally {
    await cleanup()
  }
})

test('fails closed when no manual-layout groups exist or when symlinks are present', async () => {
  const { root, cleanup } = await tempDir('discover-empty-symlink-')
  try {
    const emptyRoot = path.join(root, 'empty')
    await mkdir(path.join(emptyRoot, 'guides', 'pages'), { recursive: true })
    assert.throws(
      () => discoverManualGroups({ sharedDocsRoot: emptyRoot, registry: [] }),
      /No manual-layout shared-docs groups found/,
    )

    const symlinkRoot = path.join(root, 'symlink-dir')
    await writeManualGroup(symlinkRoot, 'node')
    await symlink(path.join(symlinkRoot, 'node'), path.join(symlinkRoot, 'rust'))
    assert.throws(
      () => discoverManualGroups({
        sharedDocsRoot: symlinkRoot,
        registry: [sharedRegistryEntry('node'), sharedRegistryEntry('rust')],
      }),
      /Symbolic link is not allowed under shared-docs\/: rust/,
    )
  } finally {
    await cleanup()
  }
})

test('CLI fails closed on unknown flags or missing values', () => {
  for (const args of [['--unknown', 'x'], ['--group'], ['--out']]) {
    const result = spawnSync(process.execPath, [SCRIPT_PATH, ...args], {
      cwd: REPOSITORY_ROOT,
      encoding: 'utf8',
    })
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /Usage: node scripts\/docs-workflow\/discover-manual-groups\.js/)
  }
})
