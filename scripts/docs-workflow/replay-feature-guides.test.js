'use strict'

const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const ts = require('typescript')
const { loadTypeScript } = require('../lib/load-typescript')
const { compareReports, steps } = require('./replay-feature-guides-compare')
const { verifyReferenceHistory } = require('./replay-feature-guides')
const root = path.resolve(__dirname, '../..')
const { FEATURE_RELEASE_TOOL_PATHS, SHARED_DOCS_TOOL_PATHS, REFERENCE_REVIEW_COMPANIONS, planGuidesIncrementalPublish } = loadTypeScript(
  path.join(root, 'packages/docs-tooling/src/toc/core/incremental-plan.ts'))
const tools = new Set(FEATURE_RELEASE_TOOL_PATHS)
const review = 'packages/docs-tooling/src/shared-docs/core/cloud-adjudication.ts'
const prose = 'packages/docs-tooling/src/shared-docs/README.md'
const state = 'scripts/lib/cloud-adjudication-state.js'
const manual = 'scripts/lib/shared-docs-manual-adjudication.js'

const cli = 'packages/docs-tooling/src/cli-main.ts'
const compiler = /^packages\/docs-tooling\/src\/(?:features|cloud-docs|toc|shared-docs|localized-docs|mdx|markdown|manuals|lark|workflows)\//
const publisher = /^scripts\/docs-workflow\/(?:guides-|pure-git-guides-publish|master-tooling-sync-guides|generate-guides-sidebars)/
const manualWorkflows = ['adjudicate-proposals', 'cloud-pages-propose', 'cloud-pages-register', 'cloud-pages-stage',
  'manual-cloud-propose', 'manual-revival-decide', 'manual-stage-cloud-patches'].map(name => 'scripts/docs-workflow/shared-docs-' + name)
const manualEdges = new Set([
  state + ' -> ' + review, manual + ' -> ' + review,
  ...manualWorkflows.map(file => file + '.js -> ' + state),
  'scripts/docs-workflow/shared-docs-manual-stage-cloud-patches.js -> ' + manual,
  'scripts/docs-workflow/shared-docs-manual-revival-decide.js -> ' + manual,
])
const pathLists = new Map([
  ['packages/docs-tooling/src/toc/core/incremental-plan.ts', 'SHARED_DOCS_TOOL_PATHS'],
  ['packages/docs-tooling/src/lark/sharedPageRenderIdentity.js', 'SHARED_DOCS_TOOL_PATHS'],
  ['packages/docs-tooling/src/shared-docs/adapters/updates/fetch-producer-profile.ts', 'NON_GUIDES_FETCH_EXACT'],
  ['packages/docs-tooling/src/shared-docs/adapters/updates/batch-github.ts', 'batchMasterExcludedExact'],
  ['scripts/docs-workflow/shared-guides-update/discover.mjs', 'batchMasterExcludedExact'],
])
const moduleKey = target => target.replace(/[?#].*$/, '').replace(/\.[cm]?[jt]s$/, '')
const manualModules = new Map([review, prose, state, manual].map(file => [moduleKey(file), file]))

// The publisher loads generated sidebars and two fixed modules through variables.
// Do not allow an unknown dynamic import to bypass the dependency check.
function knownLoader(file, node, ast, source) {
  const call = node.getText(ast)
  const scope = ts.findAncestor(node, ts.isFunctionDeclaration)?.name?.text
  if (file === 'packages/docs-tooling/src/localized-docs/adapters/contract.ts') {
    return scope === 'loadLocalizedContractSupport' && call === 'require(contractLoaderPath)' &&
      source.includes("join(repoRoot, 'scripts/translation/localeContract.js')")
  }
  if (file === 'scripts/docs-workflow/pure-git-guides-publish.js') {
    return (scope === 'loadWriteProvenance' && call === 'import(moduleUrl)' &&
      source.includes("const moduleUrl = pathToFileURL(path.resolve(__dirname, '../build/write-provenance.mjs')).href")) ||
      (scope === 'freshLoadSidebar' && call === 'require(resolved)' &&
        source.includes('const resolved = path.resolve(filePath)'))
  }
  if (file === 'scripts/docs-workflow/generate-guides-sidebars.js') {
    return scope === 'writeChineseToolsSidebar' && ['require.resolve(guidesFile)', 'require(guidesFile)'].includes(call) &&
      source.includes('const guidesFile = requireRepoRelativeRegularFile(workspace, guidesSidebarPath,')
  }
  return file === 'scripts/docs-workflow/guides-toc-shadow-compare.js' &&
    scope === 'loadShadowCompareCommand' && call === 'loadTypeScript(SHADOW_COMPARE_MODULE_PATH)' &&
    source.includes('../../packages/docs-tooling/src/toc/commands/shadow-compare.ts')
}

// Keep the Feature literal guard. For manual tooling, distinguish actual imports
// and file reads from path lists in the planner, render engine and producer policy.
function checkImports(file, source, observed = new Set()) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  const bad = []
  const pathAliases = new Set()
  const directory = path.posix.dirname(file)
  const runtime = compiler.test(file) || publisher.test(file) || file.startsWith('packages/publication-adapters/src/') ||
    file === 'packages/docs-ui/src/shared/utils/docHeadingTags.ts'
  const check = (target, policyLiteral = false) => {
    const key = moduleKey(target)
    if (file !== cli && !tools.has(file) && tools.has(key + '.ts')) bad.push(target)
    if (runtime && manualWorkflows.includes(key)) bad.push(target)
    if (policyLiteral || !manualModules.has(key)) return
    const edge = file + ' -> ' + manualModules.get(key)
    if (manualEdges.has(edge)) observed.add(edge)
    else bad.push(target)
  }
  function staticPath(call, readBase) {
    if (!ts.isCallExpression(call) || !/^path\.(join|resolve)$/.test(call.expression.getText(ast))) return
    const [anchor, ...segments] = call.arguments
    if (!anchor || !segments.every(ts.isStringLiteralLike)) return
    const parts = segments.map(item => item.text)
    const name = anchor.getText(ast)
    if (readBase !== undefined) {
      if (ts.isStringLiteralLike(anchor)) return path.posix.join(readBase, anchor.text, ...parts)
      if (name === 'process.cwd()') return path.posix.join(readBase, ...parts)
    }
    if (!segments.length) return
    const tooling = file === 'packages/docs-tooling/src/shared-docs/adapters/initial-validation.cjs' &&
      name === 'tooling' && source.includes("const tooling = path.resolve(__dirname, '../../../../..')")
    const repo = name === 'REPOSITORY_ROOT' && source.includes("const REPOSITORY_ROOT = path.resolve(__dirname, '..', '..')")
    const base = tooling ? '.' : repo ? path.posix.join(directory, '../..') :
      name === '__dirname' ? directory : staticPath(anchor, readBase)
    if (base !== undefined) return path.posix.join(base, ...parts)
  }
  function visit(node) {
    if (file === 'packages/docs-tooling/src/toc/core/incremental-plan.ts' &&
        ts.isVariableDeclaration(node) && node.name.getText(ast) === 'FEATURE_RELEASE_TOOL_PATHS') return
    if ((ts.isImportSpecifier(node) || ts.isBindingElement(node)) &&
        ['join', 'resolve'].includes(node.propertyName?.text)) pathAliases.add(node.name.text)
    if (ts.isStringLiteralLike(node)) {
      // Only bare entries of these exact path lists describe policy. Imports
      // nested inside their declarations are still runtime dependencies.
      const declaration = ts.isArrayLiteralExpression(node.parent) && ts.findAncestor(node.parent, ts.isVariableDeclaration)
      const policyLiteral = declaration && declaration.name.getText(ast) === pathLists.get(file)
      check(path.posix.join(directory, node.text), policyLiteral)
      check(path.posix.normalize(node.text), policyLiteral)
    }
    if (ts.isCallExpression(node)) {
      const loader = node.expression.getText(ast)
      if (/(?:^|\.)(?:join|resolve)$/.test(loader) || pathAliases.has(loader)) {
        // A dynamic workspace can still have a literal repository-relative
        // suffix. Check it for reads only. Never resolve a loader by guessing.
        const targets = new Set([staticPath(node, '.'), staticPath(node, directory)])
        const start = node.arguments.findLastIndex(arg => !ts.isStringLiteralLike(arg)) + 1
        const tail = node.arguments.slice(start).map(arg => arg.text)
        if (tail.length) {
          targets.add(path.posix.join('.', ...tail))
          targets.add(path.posix.join(directory, ...tail))
        }
        for (const target of targets) if (target) check(target)
      }
      if (!tools.has(file) && runtime &&
          ['import', 'require', 'require.resolve', 'loadTypeScript'].includes(loader)) {
        const arg = node.arguments[0]
        if (!arg || (!ts.isStringLiteralLike(arg) && !staticPath(arg) && !knownLoader(file, node, ast, source))) {
          bad.push(node.getText(ast))
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(ast)
  return bad
}

test('reference preflight rejects shallow or incomplete dev inputs before generating Guides', () => {
  const dev = 'a'.repeat(40)
  const en = { sourceCommit: 'b'.repeat(40) }
  const zh = { records: [en, { sourceCommit: 'c'.repeat(40) }] }
  const seen = []
  const runGit = (cwd, cmd, flag, object) => {
    assert.equal(cwd, 'data.git')
    if (cmd === 'rev-parse') return 'false'
    assert.equal(cmd, 'cat-file')
    if (flag === 'blob') {
      assert.ok(object.startsWith(dev + ':generated/'))
      return JSON.stringify(object.includes('/en/') ? en : zh)
    }
    if (object.endsWith(':content/en/reference')) return 'tree'
    seen.push(object)
    return 'commit'
  }
  const check = () => verifyReferenceHistory('data.git', dev, runGit)
  assert.throws(() => verifyReferenceHistory('data.git', dev, () => 'true'), /full dev history/)
  assert.equal(check(), 2)
  assert.deepEqual(seen, [en.sourceCommit, zh.records[1].sourceCommit])
  zh.pendingRecords = [{ sourceCommit: 'd'.repeat(40) }]
  zh.languageExcludedRecords = [{ sourceCommit: 'e'.repeat(40) }]
  assert.equal(check(), 4)
  assert.throws(() => verifyReferenceHistory('data.git', dev, (...args) =>
    args[3] === en.sourceCommit + ':content/en/reference' ? 'missing' : runGit(...args)), /missing/)
  zh.records.push({ sourceCommit: 'HEAD' })
  assert.throws(check, /HEAD/)
})

test('tracked production sources keep the Feature CLI modules and manual adapters outside Guides', () => {
  const files = execFileSync('git', ['ls-files', '-z', '--', 'packages', 'scripts', 'apps'], {
    cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  }).split('\0')
  assert.deepEqual(FEATURE_RELEASE_TOOL_PATHS, ['release.ts', 'hotfix.ts', 'adapters/audit.ts',
    'adapters/github.ts', 'adapters/pilot.ts',
    'adapters/release.ts', 'adapters/review.ts', 'adapters/uat.ts'].map(file => 'packages/docs-tooling/src/features/' + file))
  for (const file of tools) {
    assert.ok(files.includes(file), file)
    assert.equal(planGuidesIncrementalPublish({ changedPaths: [file] }).route, 'tooling-only')
  }
  const failures = []
  const observed = new Set()
  for (const file of files) {
    if (!/\.[cm]?[jt]sx?$/.test(file) ||
        /(?:\.(test|spec)\.[cm]?[jt]sx?$|\/(?:testing|__tests__|dist)\/)/.test(file)) continue
    const source = fs.readFileSync(path.join(root, file), 'utf8')
    for (const name of checkImports(file, source, observed)) failures.push([file, name])
  }
  assert.deepEqual(failures, [])
  assert.deepEqual(observed, manualEdges)
})

test('guard catches compiler back-edges and unresolved dynamic dependencies', () => {
  for (const source of [
    "export * from './adapters/pilot'", "import './release.ts'", "require.resolve('./adapters/review.js')",
    "import('./adapters/uat')", "require('./adapters/github')", 'import(variable)',
    "loadTypeScript(path.join(__dirname, './adapters/release'))",
    "require(path.resolve(__dirname, 'adapters', 'pilot.ts'))",
    "loadTypeScript(path.join(__dirname, 'adapters', 'release.ts'))",
    "loadTypeScript(path.join(dynamicDir, 'release.ts'))",
    "require(path.join('./adapters', 'pilot.ts'))",
    "require(path.resolve(process.cwd(), variable, 'pilot.ts'))",
    "require(path.resolve(process.cwd(), 'adapters', 'unknown.ts'))",
    "require(path.join('adapters', 'unknown.ts'))",
  ]) assert.ok(checkImports('packages/docs-tooling/src/features/parser.ts', source).length, source)
  assert.ok(checkImports('packages/docs-tooling/src/other/module.ts',
    "require(path.join(__dirname, '..', 'features', 'release.ts'))").length)
})

test('the planner and engine exempt exactly the same two files already outside the Guides producer profile', () => {
  const engine = require('../../packages/docs-tooling/src/lark/sharedPageRenderIdentity')
  const { isNonGuidesFetchProfilePath } = loadTypeScript(
    path.join(root, 'packages/docs-tooling/src/shared-docs/adapters/updates/fetch-producer-profile.ts'))
  assert.deepEqual(SHARED_DOCS_TOOL_PATHS, [review, prose])
  assert.deepEqual(engine.SHARED_DOCS_TOOL_PATHS, SHARED_DOCS_TOOL_PATHS)
  for (const file of SHARED_DOCS_TOOL_PATHS) {
    assert.equal(isNonGuidesFetchProfilePath(file, 'blob'), true, file)
    assert.equal(planGuidesIncrementalPublish({ changedPaths: [file] }).route, 'tooling-only')
    assert.deepEqual(engine.productionEngineFiles([{ path: file }]), [])
  }
  for (const file of REFERENCE_REVIEW_COMPANIONS) {
    assert.equal(isNonGuidesFetchProfilePath(file, 'blob'), true, file)
    assert.equal(planGuidesIncrementalPublish({ changedPaths: [review, file] }).route, 'tooling-only', file)
  }
  for (const file of ['scripts/rest-upstream/build-refresh-pr-body.js',
    'packages/docs-tooling/src/reference/terraform/upstream/terraformUpstreamRefresh.js']) {
    assert.equal(isNonGuidesFetchProfilePath(file, 'blob'), false, file)
    assert.equal(planGuidesIncrementalPublish({ changedPaths: [review, file] }).en.rebuildAll, true, file)
  }
  const neighbor = 'packages/docs-tooling/src/shared-docs/core/cloud-next.ts'
  assert.equal(isNonGuidesFetchProfilePath(neighbor, 'blob'), true)
  assert.deepEqual(planGuidesIncrementalPublish({ changedPaths: [neighbor] }).compilerKernelPaths, [neighbor])
  assert.deepEqual(engine.productionEngineFiles([{ path: neighbor }]), [{ path: neighbor }])
})

test('publisher reads cannot assemble exempt paths from literals, the working directory or a dynamic root', () => {
  const file = 'scripts/docs-workflow/pure-git-guides-publish.js'
  const missed = []
  for (const target of [review, prose, state, manual]) {
    const dir = path.posix.dirname(target)
    const name = path.posix.basename(target)
    const relative = path.posix.relative(path.posix.dirname(file), dir)
    const parts = target.split('/').map(segment => JSON.stringify(segment)).join(', ')
    const sources = [`fs.readFileSync('./${target}')`, `const input = './${dir}/./${name}'; readFile(input)`]
    for (const method of ['join', 'resolve']) {
      for (const base of [`'${dir}'`, `'./${dir}'`, `process.cwd(), '${dir}'`, `'${relative}'`,
        `workspace, '${dir}'`, `buildWorktree, './${dir}'`]) {
        sources.push(`fs.readFileSync(path.${method}(${base}, '${name}'))`)
      }
      sources.push(
        `const p = require('node:path'); fs.readFileSync(p.${method}(buildWorktree, ${parts}))`,
        `const { ${method}: compose } = require('path'); readFileSync(compose(root, checkout, ${parts}))`,
        `import { ${method} } from 'node:path'; readFileSync(${method}(workspace, ${parts}))`,
        `import { ${method} as ${method}Path } from 'node:path'; readFile(${method}Path(root, ${parts}))`,
      )
      assert.ok(checkImports(file, `require(path.${method}(workspace, 'ordinary', 'file.js'))`).length)
      assert.deepEqual(checkImports(file, `fs.readFileSync(path.${method}(workspace, '${dir}', '${name}.bak'))`), [])
    }
    for (const source of sources) if (!checkImports(file, source).includes(target)) missed.push(source)
  }
  assert.deepEqual(missed, [])
})

test('the compiler and publishers cannot load manual adjudication, its adapters or tooling prose', () => {
  for (const file of ['packages/docs-tooling/src/shared-docs/core/compile.ts',
    'packages/docs-tooling/src/lark/sharedPageFetch.js', 'scripts/docs-workflow/pure-git-guides-publish.js',
    'scripts/docs-workflow/guides-shared-sources.js', 'scripts/docs-workflow/master-tooling-sync-guides.js']) {
    for (const target of [review, prose, state, manual]) {
      const relative = './' + path.posix.relative(path.posix.dirname(file), target)
      const short = relative.replace(/\.[jt]s$/, '')
      const parts = relative.split('/').map(segment => JSON.stringify(segment)).join(', ')
      for (const source of [
        "import '" + relative + "'", "export * from '" + short + "'", "require('" + short + "')",
        "require.resolve('" + relative + "')", "import('" + relative + "')", "loadTypeScript('" + relative + "')",
        'loadTypeScript(path.join(__dirname, ' + parts + '))', 'require(path.resolve(__dirname, ' + parts + '))',
        'fs.readFileSync(path.join(__dirname, ' + parts + '))',
        "const input = '" + relative + "'; fs.readFileSync(input)",
      ]) assert.ok(checkImports(file, source).length, file + ' ' + source)
    }
    for (const source of ['import(variable)', 'require(variable)', 'loadTypeScript(path.join(dynamicDir, name))']) {
      assert.ok(checkImports(file, source).length, file + ' ' + source)
    }
  }
  assert.ok(checkImports('scripts/docs-workflow/pure-git-guides-publish.js',
    "require('./shared-docs-cloud-pages-stage')").length)
  assert.deepEqual(checkImports('packages/docs-tooling/src/toc/core/incremental-plan.ts',
    'const SHARED_DOCS_TOOL_PATHS = Object.freeze(' + JSON.stringify([review, prose]) + ')'), [])
})

test('CLI, ordinary content, translations and compiler changes keep distinct rebuild scopes', () => {
  const plan = (...paths) => planGuidesIncrementalPublish({ changedPaths: [cli, ...tools, ...paths] })
  assert.equal(plan().route, 'tooling-only')
  const mixed = plan(...Array.from({ length: 18 }, (_, i) =>
    'localized-docs/zh-CN/guides/pages/translation-' + i + '/.baseline.json'))
  assert.equal(mixed.en.affected, false)
  assert.equal(mixed.zh.localizedPages.length, 18)
  assert.equal(mixed.zh.rebuildAll, false)
  const body = plan('cloud-docs/guides/pages/one/source.md')
  assert.deepEqual(body.en.cloudPages, ['one'])
  assert.equal(body.zh.affected, false)
  for (const file of ['packages/docs-tooling/src/features/adapters/catalog.ts', 'releases/features/new.yaml']) {
    const kernel = plan(file)
    assert.ok(kernel.en.rebuildAll && kernel.zh.rebuildAll && kernel.en.needsUpstreamMilvusRepo)
  }
})

function report(lane) {
  const sha = n => String(n).repeat(40)
  const digest = 'c'.repeat(64)
  const identity = { head: sha(1), source: sha(2), dev: sha(3), tree: sha(4), baseline: sha(5), run: '10', attempt: 1 }
  const results = steps.map((step, index) => {
    const candidate = lane === 'incremental' && index > 0
    return {
      step, totalMs: 100,
      proof: {
        master: sha(0), dev: sha(5 + index), final: sha(6 + index), tree: sha(1), enTree: sha(2),
        english: sha(index === 1 ? 3 : 4), chinese: sha(5), counts: { shared: 1, cloud: 3, localized: 1 },
        toc: { en: digest, 'zh-CN': digest }, validation: sha(1), views: 8,
        routes: { en: digest, 'ja-JP': digest, 'zh-CN': digest },
      },
      timing: { 'en.shared-generate': 1, 'en.cloud-generate': 2, 'zh-CN.prepare-and-build': 3,
        'en.assembly': 1, composition: 1, restore: 1, seal: 1,
        'validation.en.build': 4, 'validation.zh-CN.build': 5, 'validation.en.links': 1, 'validation.zh-CN.links': 1 },
      cloudHits: Number(candidate), shared: Number(candidate),
      sharedReasons: candidate ? { candidate: 1 } : {},
      localized: candidate ? { reused: 1, compiled: 0, outputsChanged: 0, receiptsChanged: 1, ms: 4 } : null,
    }
  })
  return { lane, identity, results }
}

test('comparison requires two complete bound reports and both directions including fallback and route gates', () => {
  const full = report('full')
  const check = other => compareReports(full, other, { dev: full.identity.dev, run: '10', attempt: 1 })
  assert.deepEqual(check(report('incremental')).map(row => row.incrementalMs), [100, 96, 96])
  for (const change of [
    x => { x.lane = 'full' }, x => { x.identity.run = '9' }, x => { x.identity.attempt++ },
    x => { x.results.pop() }, x => { x.results[2] = x.results[1] }, x => { x.results[1].cloudHits = 0 },
    x => { x.results[1].shared = 0 }, x => { x.results[1].localized.outputsChanged++ },
    x => { Object.assign(x.results[1].localized, { reused: -1, compiled: 2 }) },
    x => { x.results[1].localized.ms = 'n/a' }, x => { delete x.results[2].localized.receiptsChanged },
    x => { x.results[1].sharedReasons.images = 1 }, x => { delete x.results[1].sharedReasons },
    x => { delete x.results[2].timing['validation.en.links'] },
    x => { x.results[1].proof.validation = 'f'.repeat(40) }, x => { x.results[2].proof.tree = 'e'.repeat(40) },
    x => { delete x.results[1].proof.routes['ja-JP'] }, x => { delete x.results[2].timing['validation.zh-CN.build'] },
  ]) {
    const other = report('incremental')
    change(other)
    assert.throws(() => check(other), String(change))
  }
})
