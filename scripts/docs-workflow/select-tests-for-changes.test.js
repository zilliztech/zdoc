'use strict'

const assert = require('node:assert/strict')
const {execFileSync, spawnSync} = require('node:child_process')
const fs = require('node:fs')
const {tmpdir} = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {branchPolicy, changedFilesBetween, headTreeFiles, loadMatrix, loadOwnershipContract, matchesPattern, normalizeRepositoryPath, resolveCommit, selectTests} = require('./select-tests-for-changes')

const repositoryRoot = path.resolve(__dirname, '../..')

test('cached Guides renders stay inside the tested site read fence', () => {
  const result = selectTests(['scripts/build/run-with-publication-read-fence.mjs'])
  assert.ok(result.commands.some(command => command.includes('buildFence.integration.test.ts')))
  assert.ok(result.commands.some(command => command.includes('master-tooling-sync-guides.test.js')))
  assert.ok(result.commands.includes('pnpm test:replay:pure-git-publish'))
  assert.ok(result.commands.includes('pnpm test:workflow-policy'))
})

function patternHasMatch(pattern) {
  if (pattern.endsWith('/**')) return fs.existsSync(path.join(repositoryRoot, pattern.slice(0, -3)))
  if (!pattern.endsWith('*')) return fs.existsSync(path.join(repositoryRoot, pattern))
  const prefix = pattern.slice(0, -1)
  const directory = path.dirname(prefix)
  const basename = path.basename(prefix)
  const absoluteDirectory = path.join(repositoryRoot, directory)
  return fs.existsSync(absoluteDirectory) && fs.readdirSync(absoluteDirectory).some(entry => entry.startsWith(basename))
}

test('matrix entries have unique identities, existing path roots, and nonempty reasons', () => {
  const matrix = loadMatrix()
  const ownership = loadOwnershipContract()
  const packageScripts = JSON.parse(fs.readFileSync(path.join(repositoryRoot, 'package.json'), 'utf8')).scripts
  assert.equal(new Set(matrix.entries.map(entry => entry.id)).size, matrix.entries.length)
  for (const entry of matrix.entries) {
    assert.match(entry.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
    assert.equal(typeof entry.reason === 'string' && entry.reason.length > 0, true, entry.id)
    assert.equal(Array.isArray(entry.paths) && entry.paths.length > 0, true, entry.id)
    for (const pattern of entry.paths) {
      const declaredRoot = pattern.replace(/(?:\/\*\*|\*)$/u, '')
      const declaredByOwnership = ownership.devOwnedPaths.includes(declaredRoot) || ownership.masterAuthoritativePaths.includes(declaredRoot)
      // These runtime input trees are created by the first onboarding PR, not by tooling installation.
      const prospectiveSharedDocsInputs = entry.id === 'shared-docs' && pattern === 'shared-docs/**'
      const prospectiveLocalizedDocsInputs = entry.id === 'localized-docs-content' && pattern === 'localized-docs/zh-CN/guides/**'
      const prospectiveFeatureInputs = entry.id === 'guides-feature-release' && pattern === 'releases/features/**'
      assert.equal(patternHasMatch(pattern) || declaredByOwnership || prospectiveSharedDocsInputs || prospectiveLocalizedDocsInputs || prospectiveFeatureInputs, true, `${entry.id}: ${pattern}`)
    }
    for (const key of ['focusedTests', 'harnesses', 'gates']) assert.equal(Array.isArray(entry[key]), true, `${entry.id}: ${key}`)
    for (const command of [...entry.focusedTests, ...entry.harnesses, ...entry.gates]) {
      const packageScript = /^pnpm (?:run )?(test:[A-Za-z0-9:-]+)$/u.exec(command)?.[1]
      if (packageScript) assert.equal(typeof packageScripts[packageScript], 'string', `${entry.id}: ${packageScript}`)
      for (const match of command.matchAll(/[A-Za-z0-9_./-]+\.test\.(?:js|mjs)/gu)) {
        assert.equal(fs.existsSync(path.join(repositoryRoot, match[0])), true, `${entry.id}: ${match[0]}`)
      }
    }
  }
})

test('path matching supports exact, prefix-star, and recursive directory entries', () => {
  assert.equal(matchesPattern('.github/workflows/fetch-docs.yml', '.github/workflows/**'), true)
  assert.equal(matchesPattern('scripts/docs-workflow/publication-contracts.test.js', 'scripts/docs-workflow/publication-contracts*'), true)
  assert.equal(matchesPattern('scripts/docs-workflow/publication-scheduler.js', 'scripts/docs-workflow/publication-contracts*'), false)
  assert.equal(matchesPattern('README.md', 'README.md'), true)
})

test('grouped Vitest support maps every new path to its contract and both complete gates', () => {
  for (const input of ['package.json', 'scripts/testing/run-vitest-groups.mjs', 'scripts/testing/vitest-stop-reporter.mjs', 'scripts/testing/run-vitest-groups.test.mjs']) {
    const selected = selectTests([input])
    for (const command of ['pnpm test:vitest-groups', 'pnpm test:shared-docs', 'pnpm test:frontend', 'pnpm test:workflow-matrix', 'git diff --check']) {
      assert.equal(selected.commands.includes(command), true, `${input}: ${command}`)
    }
    assert.equal(branchPolicy(input).targetBranch, 'master')
  }
  const scripts = JSON.parse(fs.readFileSync(path.join(repositoryRoot, 'package.json'), 'utf8')).scripts
  assert.equal(scripts['test:shared-docs'], 'node scripts/testing/run-vitest-groups.mjs --scope shared-docs')
  // The local full-scope gate reports every failing phase in one run; the
  // fail-fast form stays available as test:frontend:phase for a single result.
  assert.equal(scripts['test:frontend'], 'node scripts/testing/run-vitest-groups.mjs --scope all --continue-on-failure')
  assert.equal(scripts['test:frontend:phase'], 'node scripts/testing/run-vitest-groups.mjs --scope all')
})

// Real representative paths for a matrix/path-filter pattern: exact patterns
// resolve to themselves, dir/** patterns to the first real file under the
// directory, and trailing-* patterns to every real prefixed sibling. A pattern
// with no real representative is itself a drift (a dead pattern can never
// trigger the gate it declares).
function representativePaths(pattern) {
  const stripGlob = pattern.replace(/(?:\/\*\*|\*)$/u, '')
  if (!pattern.endsWith('/**') && !pattern.endsWith('*')) {
    assert.equal(fs.existsSync(path.join(repositoryRoot, pattern)), true, `pattern must match a real file: ${pattern}`)
    return [pattern]
  }
  if (pattern.endsWith('/**')) {
    const absolute = path.join(repositoryRoot, stripGlob)
    assert.equal(fs.existsSync(absolute), true, `pattern directory must exist: ${pattern}`)
    const found = fs.readdirSync(absolute, {recursive: true})
      .map(relative => `${stripGlob}/${relative}`.replace(/\/+/ug, '/'))
      .find(candidate => fs.statSync(path.join(repositoryRoot, candidate)).isFile())
    assert.ok(found, `pattern directory must contain a real file: ${pattern}`)
    return [found]
  }
  const directory = path.join(repositoryRoot, path.dirname(stripGlob))
  const basename = path.basename(stripGlob)
  assert.equal(fs.existsSync(directory), true, `pattern directory must exist: ${pattern}`)
  const matches = fs.readdirSync(directory, {withFileTypes: true})
    .filter(entry => entry.isFile() && entry.name.startsWith(basename))
    .map(entry => `${path.dirname(stripGlob)}/${entry.name}`.replace(/\/+/ug, '/'))
  assert.ok(matches.length, `trailing-* pattern must match real files: ${pattern}`)
  return matches
}

test('sharedDocsGate rules and the test:shared-docs matrix selection stay bidirectionally in sync', async () => {
  const {matchingPathFilterRules} = await import(
    require('node:url').pathToFileURL(path.join(repositoryRoot, 'deploy/contracts/verify-image.mjs')).href)
  const filters = JSON.parse(fs.readFileSync(path.join(repositoryRoot, 'deploy/contracts/path-filters.json'), 'utf8'))
  const matrix = loadMatrix()

  // Forward: every sharedDocsGate include family must reach the selector's
  // test:shared-docs selection through at least one real file, so the CI gate
  // cannot silently stop running for a declared trigger surface.
  const gate = filters.rules.sharedDocsGate
  assert.ok(gate, 'path-filters must declare the sharedDocsGate rule')
  for (const pattern of gate.include) {
    for (const representative of representativePaths(pattern)) {
      const selected = selectTests([representative])
      assert.equal(selected.commands.includes('pnpm test:shared-docs'), true,
        `sharedDocsGate include ${pattern} (via ${representative}) must select test:shared-docs`)
    }
  }

  // Reverse: every matrix path pattern that selects test:shared-docs must be
  // classified as sharedDocsGate so the CI gate cannot silently skip it. The
  // one structural exception is the root package.json, which intentionally
  // stays on the shared rule: a workspace manifest can shift every workflow
  // runtime, and this pin proves it keeps triggering both site builds.
  const gateAreas = matrix.entries.filter(entry =>
    [...entry.focusedTests, ...entry.harnesses, ...entry.gates].includes('pnpm test:shared-docs'))
  assert.ok(gateAreas.length >= 4, 'the shared-docs matrix areas must stay mapped')
  for (const entry of gateAreas) {
    for (const pattern of entry.paths) {
      if (pattern === 'package.json') {
        assert.deepEqual(matchingPathFilterRules('package.json', filters), ['shared'],
          `${entry.id}: package.json stays on shared (dual site builds) by design`)
        continue
      }
      for (const representative of representativePaths(pattern)) {
        assert.deepEqual(matchingPathFilterRules(representative, filters), ['sharedDocsGate'],
          `${entry.id}: ${pattern} (via ${representative}) must be classified as sharedDocsGate`)
      }
    }
  }
})

test('atomic replacement and its crash workers require transaction and group-level safety checks', () => {
  for (const name of ['atomicReplace', 'atomicReplace.test', 'atomicReplace.crash-worker', 'atomicReplace.reentrant-worker']) {
    const file = `packages/docs-tooling/src/publication/${name}.ts`
    const { commands } = selectTests([file])
    assert.equal(branchPolicy(file).targetBranch, 'master')
    assert.ok(commands.includes('pnpm exec vitest run packages/docs-tooling/src/publication/atomicReplace.test.ts packages/docs-tooling/src/publication/buildFence.integration.test.ts packages/docs-tooling/src/workflows/run.test.ts --pool=forks --isolate --maxWorkers=1'))
    for (const command of ['pnpm test:replay:all', 'pnpm test:workflow-policy', 'pnpm typecheck']) {
      assert.ok(commands.includes(command), `${file}: ${command}`)
    }
  }
})

test('publication stage control maps product, contracts and concurrent worker to the complete safety union', () => {
  const paths = ['packages/docs-tooling/src/publication/stageControl.ts', 'packages/docs-tooling/src/publication/stageControl.test.ts', 'packages/docs-tooling/src/publication/stageControl.bootstrap-worker.ts']
  for (const input of paths) {
    const selected = selectTests([input])
    for (const command of ['pnpm exec vitest run packages/docs-tooling/src/publication/stageControl.test.ts packages/docs-tooling/src/publication/diagnostics.test.ts packages/docs-tooling/src/workflows/run.test.ts packages/docs-tooling/src/cli-main.integration.test.ts --pool=forks --isolate --maxWorkers=1', 'pnpm test:replay:all', 'pnpm test:workflow-matrix', 'pnpm test:typescript-runtime-boundary', 'pnpm typecheck', 'pnpm test:workflow-policy', 'git diff --check']) {
      assert.equal(selected.commands.includes(command), true, `${input}: ${command}`)
    }
    assert.equal(branchPolicy(input).targetBranch, 'master')
  }
})

test('Git tree and diff path lists larger than 1 MiB are returned in full', t => {
  const cwd = fs.mkdtempSync(path.join(tmpdir(), 'selector-paths-'))
  t.after(() => fs.rmSync(cwd, {recursive: true, force: true}))
  const git = (args, input = '') => execFileSync('git', [
    '-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args,
  ], {cwd, input, encoding: 'utf8'}).trim()
  git(['init', '--quiet', '--bare'])
  const base = git(['commit-tree', git(['mktree']), '-m', 'empty tree'])
  const blob = git(['hash-object', '-w', '--stdin'])
  // Reuse one blob so the fixture never needs to check out thousands of files.
  const names = Array.from({length: 5000}, (_, i) => `guide-${String(i).padStart(4, '0')}-${'x'.repeat(210)}.md`)
  const tree = git(['mktree'], names.map(name => `100644 blob ${blob}\t${name}\n`).join(''))
  const head = git(['commit-tree', tree, '-p', base, '-m', 'add guides'])

  assert.ok(Buffer.byteLength(names.join('\0')) > 1024 * 1024)
  assert.deepEqual(headTreeFiles(head, cwd), new Set(names))
  assert.deepEqual(changedFilesBetween(base, head, cwd), names)
})

test('diff-mode selector input drops paths deleted on the head side', () => {
  const tree = headTreeFiles('HEAD')
  assert.equal(tree.has('package.json'), true)
  assert.equal(tree.has('scripts/docs-workflow/retired-from-the-tree.js'), false)
  assert.deepEqual(['package.json', 'scripts/docs-workflow/retired-from-the-tree.js'].filter(file => tree.has(file)), ['package.json'])
  assert.throws(() => selectTests(['scripts/docs-workflow/retired-from-the-tree.js']), /no entry/u)
})

test('diff-mode selector wiring skips an empty or fully deleted diff without the gap error', () => {
  const empty = spawnSync('node', [path.join(repositoryRoot, 'scripts/docs-workflow/select-tests-for-changes.js'), '--base', 'HEAD', '--head', 'HEAD'], {cwd: repositoryRoot, encoding: 'utf8'})
  assert.equal(empty.status, 0, empty.stderr)
  assert.match(empty.stdout, /nothing left to test/u)
  const json = spawnSync('node', [path.join(repositoryRoot, 'scripts/docs-workflow/select-tests-for-changes.js'), '--json', '--base', 'HEAD', '--head', 'HEAD'], {cwd: repositoryRoot, encoding: 'utf8'})
  assert.equal(json.status, 0, json.stderr)
  assert.deepEqual(JSON.parse(json.stdout).commands, ['git diff --check'])
})

test('branch policy derives master, dev, preserved exceptions, and candidate-derived ownership from the sync contract', () => {
  const contract = loadOwnershipContract()
  assert.deepEqual(branchPolicy('scripts/docs-workflow/publication-contracts.js', contract), {
    file: 'scripts/docs-workflow/publication-contracts.js', owner: 'master-tooling', targetBranch: 'master',
    rule: 'Modify through a reviewed master PR, then promote with master-to-dev tooling sync when production needs it.',
  })
  assert.equal(branchPolicy('content/en/reference/api/python/generated.md', contract).owner, 'dev-published-state')
  assert.equal(branchPolicy('content/en/reference/api/python/python/python.md', contract).owner, 'master-authoritative-exception')
  assert.equal(branchPolicy('deploy/contracts/localization-inputs.inventory.json', contract).owner, 'sync-candidate-derived')
  assert.equal(branchPolicy('content/en/reference/api/restful/restful/v2/control-plane/project-operations-v2/upgrade-project-v2.mdx', contract).owner, 'sync-candidate-derived')
  assert.equal(branchPolicy('generated/ja-JP/manifests/rest-derivation.json', contract).owner, 'sync-candidate-derived')
  assert.equal(branchPolicy('content/en/reference/api/restful/restful/restful.md', contract).owner, 'master-authoritative-exception')
})

test('selector maps shared contracts and recovery changes to focused, replay, and policy commands', () => {
  const selected = selectTests([
    'scripts/docs-workflow/publication-contracts.js',
    'scripts/docs-workflow/translation-recovery-planner.js',
  ])
  assert.deepEqual(selected.areas.map(area => area.id), [
    'shared-publication-contracts',
    'translation-recovery',
  ])
  assert.deepEqual(selected.branchPolicies.map(policy => policy.targetBranch), ['master', 'master'])
  for (const command of ['pnpm test:replay:all', 'pnpm test:translation', 'pnpm test:workflow-policy', 'git diff --check']) {
    assert.equal(selected.commands.includes(command), true, command)
  }
  assert.equal(selected.commands.includes('pnpm test:replay:recovery'), false)
})

test('selector maps grouped shared-docs onboarding inputs before the first page exists', () => {
  const inputs = [
    'shared-docs/guides/source.yaml',
    'config/guides/en/Variables.json',
    'shared-docs/guides/links.yaml',
    'config/guides/en/product-names.yaml',
    'shared-docs/guides/presentation/cloud-sdk-tabs.yaml',
    'shared-docs/guides/pages/delete-entities/page.yaml',
    'shared-docs/guides/pages/delete-entities/lock.yaml',
  ]
  for (const input of inputs) {
    const selected = selectTests([input])
    assert.deepEqual(selected.areas.map(area => area.id), ['shared-docs'], input)
    assert.equal(selected.branchPolicies[0].targetBranch, 'master', input)
    for (const command of ['pnpm test:shared-docs', 'pnpm typecheck', 'pnpm test:workflow-matrix', 'git diff --check']) {
      assert.equal(selected.commands.includes(command), true, `${input}: ${command}`)
    }
  }
  assert.throws(() => selectTests(['shared-docs-unrelated/source.yaml']), /no entry/u)
})

test('selector maps localized zh-CN Guides onboarding inputs before the first page exists', () => {
  const inputs = [
    'config/guides/zh-CN/Variables.json',
    'localized-docs/zh-CN/guides/pages/multi-tenancy/page.yaml',
    'localized-docs/zh-CN/guides/pages/multi-tenancy/source.md',
    'localized-docs/zh-CN/guides/pages/multi-tenancy/.baseline.json',
  ]
  for (const input of inputs) {
    const selected = selectTests([input])
    assert.deepEqual(selected.areas.map(area => area.id), ['localized-docs-content'], input)
    assert.equal(selected.branchPolicies[0].targetBranch, 'master', input)
    for (const command of [
      'pnpm docs-tooling localized-docs check --root localized-docs/zh-CN/guides',
      'pnpm test:workflow-matrix',
      'git diff --check',
    ]) {
      assert.equal(selected.commands.includes(command), true, `${input}: ${command}`)
    }
  }
})

test('localized publish rules select both Fetch handoff and Git TOC replay when changed alone', () => {
  const root = 'packages/docs-tooling/src/localized-docs'
  for (const file of [
    `${root}/core/config.ts`,
    `${root}/core/publish.ts`,
    `${root}/core/legacy-publish.ts`,
    `${root}/adapters/handoff/fetch-build.ts`,
    `${root}/adapters/handoff/routing.ts`,
    'packages/docs-tooling/src/toc/adapters/git-blobs.ts',
  ]) {
    const selected = selectTests([file])
    for (const command of [
      'pnpm test:replay:localized-pages',
      'pnpm test:replay:fetch',
      'pnpm test:replay:git-toc',
      'pnpm test:replay:pure-git-publish',
    ]) {
      assert.ok(selected.commands.includes(command), `${file}: ${command}`)
    }
    assert.ok(selected.commands.some(command => command.includes('guides-toc-control-plane.test.js')), file)
    assert.ok(selected.commands.some(command => command.includes('guides-localized-sources.test.js')), file)
  }
  assert.deepEqual(selectTests([`${root}/core/draft.ts`]).areas.map(area => area.id), ['localized-docs-core'])
})

test('selector maps shared MDX normalization to its regression and aggregate replay', () => {
  const selected = selectTests(['packages/docs-tooling/src/mdx/validate.cjs'])
  assert.deepEqual(selected.areas.map(area => area.id), ['shared-mdx-normalization'])
  assert.equal(selected.commands.includes('node packages/docs-tooling/src/mdx/validate.test.cjs'), true)
  assert.equal(selected.commands.includes('pnpm test:replay:all'), true)
  assert.equal(selected.commands.includes('pnpm test:workflow-policy'), true)
})

test('selector maps the MDX adapter surface to its export-contract test', () => {
  const selected = selectTests([
    'packages/docs-tooling/src/mdx/index.ts',
    'packages/docs-tooling/src/mdx/cli.test.ts',
  ])
  assert.deepEqual(selected.areas.map(area => area.id), ['mdx-validator-adapter'])
  assert.equal(selected.commands.includes('pnpm vitest run packages/docs-tooling/src/mdx/cli.test.ts'), true)
  assert.equal(selected.commands.includes('pnpm test:workflow-policy'), true)
  assert.equal(selected.commands.includes('pnpm test:replay:all'), false)
})

test('selector maps the shared upstream GitHub reader to its unit tests and every consuming lane suite', () => {
  // The reader sits under common/, next to the agent sandbox: before its own
  // entry, a change here selected the sandbox suite and none of the lanes
  // that read GitHub through it.
  const selected = selectTests(['packages/docs-tooling/src/reference/common/upstream/github.js'])
  assert.deepEqual(selected.areas.map(area => area.id), ['common-upstream-reader'])
  for (const command of [
    'node --test packages/docs-tooling/src/reference/common/upstream/github.test.js',
    'node --test packages/docs-tooling/src/reference/common/upstream/semver.test.js',
    'node --test packages/docs-tooling/src/reference/common/upstream/testing.test.js',
    'node --test scripts/rest-upstream/drift-watchdog.test.js',
    'node --test scripts/rest-upstream/dispatch-refresh.test.js',
    'node --test scripts/docs-workflow/dispatch-pr-validation.test.js',
    'node --test scripts/cli-upstream/drift-watchdog.test.js',
    'node --test packages/docs-tooling/src/reference/cli/upstream/cliUpstreamRefresh.test.js',
    'pnpm test:cli-upstream',
    'pnpm test:workflow-policy',
    'pnpm test:workflow-matrix',
    'git diff --check',
  ]) {
    assert.equal(selected.commands.includes(command), true, command)
  }
  assert.equal(selected.commands.includes('pnpm test:agent-sandbox'), false)
  assert.equal(branchPolicy('packages/docs-tooling/src/reference/common/upstream/github.js').targetBranch, 'master')
})

test('selector keeps the agent sandbox on its own subtree and maps the common/ CommonJS marker to both subtrees', () => {
  // cliProsePatch.js also lies under the cli/ fragments root, so that input
  // legitimately selects a second area; neither sandbox input may reach the
  // reader's entry.
  for (const input of ['packages/docs-tooling/src/reference/common/agentSandbox/manifest.js', 'packages/docs-tooling/src/reference/cli/agent/cliProsePatch.js']) {
    const selected = selectTests([input])
    assert.equal(selected.areas.some(area => area.id === 'agent-sandbox'), true, input)
    assert.equal(selected.areas.some(area => area.id === 'common-upstream-reader'), false, input)
    assert.equal(selected.commands.includes('pnpm test:agent-sandbox'), true, input)
    assert.equal(selected.commands.includes('pnpm test:cli-upstream'), false, input)
  }
  // Both subtrees are required from ESM parents, so the marker that keeps them
  // CommonJS belongs to both suites.
  const marker = selectTests(['packages/docs-tooling/src/reference/common/package.json'])
  assert.deepEqual(marker.areas.map(area => area.id), ['agent-sandbox', 'common-upstream-reader'])
  assert.equal(marker.commands.includes('pnpm test:agent-sandbox'), true)
  assert.equal(marker.commands.includes('pnpm test:cli-upstream'), true)
})

test('selector maps staged REST sidebar derivation to its inventory test', () => {
  const selected = selectTests(['packages/docs-tooling/src/reference/restSidebarDerivation.ts'])
  assert.deepEqual(selected.areas.map(area => area.id), ['rest-sidebar-language-inventory'])
  assert.equal(selected.commands.includes('pnpm vitest run packages/docs-tooling/src/reference/restSidebarDerivation.test.ts'), true)
  assert.equal(selected.commands.includes('pnpm test:rest-publication-contract'), true)
})

test('selector maps REST OpenAPI fragments to publication and integrated-spec checks', () => {
  const selected = selectTests([
    'packages/docs-tooling/src/reference/rest/meta/openapi/32-spark-job-v2.json',
    'packages/docs-tooling/src/reference/rest/meta/openapi/34-cloud-access-control-operations-v2.json',
  ])
  assert.deepEqual(selected.areas.map(area => area.id), ['rest-reference-fragments'])
  assert.equal(selected.commands.includes('pnpm test:rest-publication-contract'), true)
  assert.equal(selected.commands.includes('pnpm test:workflow-matrix'), true)
})

test('selector maps the REST zh title table to the same fragment checks', () => {
  const selected = selectTests(['packages/docs-tooling/src/reference/rest/meta/titles.json'])
  assert.deepEqual(selected.areas.map(area => area.id), ['rest-reference-fragments'])
  assert.equal(selected.commands.includes('pnpm test:rest-publication-contract'), true)
})

test('the rest-upstream refresh workflow executes the change-scoped selector union', () => {
  const yaml = require('js-yaml')
  const workflow = yaml.load(fs.readFileSync(path.join(repositoryRoot, '.github/workflows/rest-upstream-refresh.yml'), 'utf8'))
  const step = workflow.jobs.refresh.steps.find(candidate => candidate.name === 'Run the change-scoped test union')
  assert.notEqual(step, undefined)
  const script = step.run
  // The selector is invoked in JSON mode against the landed commit's changed paths.
  assert.match(script, /select-tests-for-changes\.js --json "\$\{changed_paths\[@\]\}"/u)
  // Every selected command is executed, not merely listed, and a failing one stops the step.
  assert.match(script, /eval "\$command"/u)
  // The two explicit gates survive so they never depend on matrix edits.
  assert.match(script, /pnpm test:rest-publication-contract/u)
  assert.match(script, /pnpm test:workflow-policy/u)
})

test('the rest-upstream refresh workflow asserts the release-track projections', () => {
  const yaml = require('js-yaml')
  const workflow = yaml.load(fs.readFileSync(path.join(repositoryRoot, '.github/workflows/rest-upstream-refresh.yml'), 'utf8'))
  // The track projections have no production consumer of their own (their
  // audience is milvus.io via web-content), so this dedicated step is the
  // watchdog that keeps the track path from breaking silently again
  // (zdoc#1032). It must not depend on matrix edits, so pin it here.
  const step = workflow.jobs.refresh.steps.find(candidate => candidate.name === 'Assert release-track projections (drift gate)')
  assert.notEqual(step, undefined)
  assert.match(step.run, /node --test scripts\/rest-upstream\/assert-track-projection\.test\.js/u)
})

test('selector maps REST reference rendering to its localized component regression', () => {
  const selected = selectTests([
    'packages/docs-ui/src/shared/components/RestSpecs/index.js',
    'packages/docs-ui/src/shared/components/RestSpecs/utils.js',
  ])
  assert.deepEqual(selected.areas.map(area => area.id), ['docs-ui-rest-specs'])
  assert.equal(selected.commands.includes('pnpm vitest run packages/docs-ui/src/shared/components/RestSpecs/utils.vitest.test.ts packages/docs-ui/src/shared/components/RestSpecs/index.test.tsx'), true)
  assert.equal(selected.commands.includes('pnpm test:workflow-matrix'), true)
})

test('docs-tooling runtime contract and owning manifest select the complete runtime checks', () => {
  for (const input of ['packages/docs-tooling/src/runtime-contract.test.ts', 'packages/docs-tooling/package.json']) {
    const selected = selectTests([input])
    assert.deepEqual(selected.areas.map(area => area.id), input.endsWith('package.json')
      ? ['docs-tooling-runtime-contract', 'dependency-manifests'] : ['docs-tooling-runtime-contract'])
    for (const command of ['pnpm exec vitest run packages/docs-tooling/src/runtime-contract.test.ts', 'pnpm test:typescript-runtime-boundary', 'pnpm test:workflow-matrix', 'git diff --check']) {
      assert.equal(selected.commands.includes(command), true, `${input}: ${command}`)
    }
    assert.equal(branchPolicy(input).targetBranch, 'master')
  }
})

test('selector maps dependency manifests and the lockfile to the replay toolchain gates', () => {
  const selected = selectTests(['pnpm-lock.yaml', 'packages/docs-tooling/package.json'])
  assert.deepEqual(selected.areas.map(area => area.id), ['docs-tooling-runtime-contract', 'dependency-manifests'])
  assert.equal(selected.commands.includes('pnpm exec vitest run packages/docs-tooling/src/runtime-contract.test.ts'), true)
  assert.equal(selected.commands.includes('pnpm test:replay:contract'), true)
  assert.equal(selected.commands.includes('pnpm test:replay:all'), true)
  assert.equal(selected.commands.includes('pnpm test:workflow-policy'), true)
})

test('workflow and replay infrastructure changes select structural and aggregate gates', () => {
  const selected = selectTests(['.github/workflows/replay-tests.yml', 'package.json'])
  assert.deepEqual(selected.areas.map(area => area.id), [
    'workflow-yaml', 'replay-infrastructure', 'grouped-vitest-harness', 'guides-feature-comparison',
  ])
  assert.equal(selected.commands.includes('pnpm test:replay:all'), true)
  assert.equal(selected.commands.includes('node --test deploy/contracts/fetch-translation-workflow.test.mjs deploy/contracts/site-validation-workflow.test.mjs deploy/contracts/master-tooling-sync-workflow.test.mjs'), true)
})

test('selector maps publication workflow design specifications to replay infrastructure checks', () => {
  const selected = selectTests(['.claude/specs/2026-09-07-guides-requested-fetch-workflow-design.md'])
  assert.deepEqual(selected.areas.map(area => area.id), ['replay-infrastructure', 'claude-local-workspace'])
  assert.equal(selected.commands.includes('pnpm test:replay:contract'), true)
  assert.equal(selected.commands.includes('pnpm test:replay:all'), true)
  assert.equal(selected.commands.includes('pnpm test:workflow-policy'), true)
})

test('release scope and real comparison paths select the fast PR checks and publisher replay', () => {
  for (const file of [
    'scripts/docs-workflow/replay-feature-guides-worker.js',
    'packages/docs-tooling/src/toc/core/incremental-plan.ts',
    'packages/docs-tooling/src/features/adapters/uat.ts',
    'packages/docs-tooling/src/features/testing/release-fixture.ts',
    '.github/workflows/replay-tests.yml',
  ]) {
    const selected = selectTests([file])
    assert.ok(selected.commands.includes('pnpm test:replay:feature-guides'), file)
    assert.ok(selected.commands.includes('pnpm exec vitest run packages/docs-tooling/src/runtime-contract.test.ts'), file)
    const publisher = selected.commands.includes('pnpm test:replay:all') ||
      selected.commands.includes('pnpm test:replay:pure-git-publish')
    assert.ok(publisher, file)
  }
})

test('selector rejects unsafe or unmapped paths so matrix gaps cannot pass silently', () => {
  for (const value of ['/tmp/file', '../escape', 'scripts\\file.js']) assert.throws(() => normalizeRepositoryPath(value), /repository-relative|normalized/u)
  assert.throws(() => selectTests(['unmapped/new-pipeline.js']), /no entry/u)
  assert.throws(() => selectTests([]), /At least one/u)
})

test('CLI accepts the pnpm argument separator and emits the selected command plan', () => {
  const result = spawnSync(process.execPath, [
    path.join(__dirname, 'select-tests-for-changes.js'),
    '--',
    'scripts/docs-workflow/translation-recovery-planner.js',
  ], {encoding: 'utf8'})
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /translation-recovery/u)
  assert.match(result.stdout, /pnpm test:replay:recovery/u)
})

test('Git affected-file mode resolves immutable commits without shell interpolation', () => {
  const head = resolveCommit('HEAD', repositoryRoot)
  assert.match(head, /^[0-9a-f]{40}$/u)
  assert.deepEqual(changedFilesBetween(head, head, repositoryRoot), [])
  assert.throws(() => resolveCommit('--upload-pack=unsafe', repositoryRoot), /unsafe/u)
})


test('selector explicitly maps shared aliases and independent regeneration to executable focused tests', () => {
  const aliases = selectTests(['packages/docs-tooling/src/lark/sharedPageAliases.js'])
  assert.ok(aliases.areas.some(area => area.id === 'shared-handoff-routing'))
  assert.ok(aliases.commands.some(command => command.includes('guides-shared-sources.test.js')))
  for (const file of ['scripts/docs-workflow/guides-shared-regeneration.js', 'scripts/docs-workflow/guides-shared-regeneration.test.js']) {
    const selected = selectTests([file])
    assert.ok(selected.commands.includes('node --test scripts/docs-workflow/guides-shared-regeneration.test.js'), file)
    assert.ok(selected.commands.includes('pnpm test:replay:shared-pages'), file)
  }
})


test('each manual Guides qualification or target Check YAML selects the dedicated shared Guides contracts', () => {
  for (const input of ['.github/workflows/shared-guides-validate.yml', '.github/workflows/shared-guides-finalize.yml']) {
    const selected = selectTests([input])
    assert.equal(selected.areas.some(entry => entry.id === 'shared-guides-upstream-update'), true, input)
    assert.equal(selected.commands.includes('pnpm test:shared-guides-update'), true, input)
    assert.equal(selected.commands.includes('pnpm test:shared-docs'), true, input)
  }
})

test('English UAT tools and their release inputs select the claim and observation gates', () => {
  for (const file of [
    'scripts/docs-workflow/feature-uat/claim.js',
    'scripts/docs-workflow/feature-uat/browse.js',
    'scripts/docs-workflow/feature-uat/inputs.js',
    'scripts/docs-workflow/feature-uat/observe.js',
    'scripts/docs-workflow/replay-feature-uat.test.js',
    'packages/docs-tooling/src/features/release.ts',
    'packages/docs-tooling/src/features/adapters/uat.ts',
    'packages/docs-tooling/src/features/adapters/github.ts',
  ]) {
    const selected = selectTests([file])
    assert.ok(selected.commands.includes('pnpm test:replay:feature-uat'), file)
    assert.ok(selected.commands.includes('pnpm test:replay:feature-guides') ||
      selected.commands.includes('pnpm test:replay:all'), file)
  }
})

test('read-only promotion inventory maps its adapters and tests to the master tooling gate', () => {
  for (const file of ['inventory.ts', 'sources.ts', 'outputs.ts', 'report.ts', 'testing/inventory.test.ts']) {
    const input = 'packages/docs-tooling/src/promotion/' + file
    const result = selectTests([input])
    assert.equal(branchPolicy(input).targetBranch, 'master')
    assert.ok(result.commands.includes('pnpm exec vitest run packages/docs-tooling/src/promotion/testing'), input)
    assert.ok(result.commands.includes('pnpm test:workflow-matrix'), input)
  }
})

test('channel inventory watchdog and issue publisher run the same isolated tests as the report', () => {
  const gate = 'pnpm exec vitest run packages/docs-tooling/src/promotion/testing'
  for (const file of ['.github/workflows/channel-promotion-watchdog.yml', 'scripts/docs-workflow/channel-promotion-watchdog.js',
    'scripts/docs-workflow/channel-promotion-issue.js', 'scripts/docs-workflow/channel-promotion-reports.js']) {
    const result = selectTests([file])
    assert.equal(branchPolicy(file).targetBranch, 'master')
    assert.ok(result.commands.includes(gate), file)
    assert.ok(result.commands.includes('pnpm test:workflow-policy'), file)
  }
})

test('group metadata under config/promotion selects inventory checks on master', () => {
  const file = 'config/promotion/groups/example.yaml'
  assert.equal(branchPolicy(file).targetBranch, 'master')
  assert.ok(selectTests([file]).commands.includes('pnpm exec vitest run packages/docs-tooling/src/promotion/testing'))
})
