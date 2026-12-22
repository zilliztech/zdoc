'use strict'

const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const ts = require('typescript')
const { loadTypeScript } = require('../lib/load-typescript')
const { compareReports, steps } = require('./replay-feature-guides-compare')
const root = path.resolve(__dirname, '../..')
const { FEATURE_RELEASE_TOOL_PATHS, planGuidesIncrementalPublish } = loadTypeScript(
  path.join(root, 'packages/docs-tooling/src/toc/core/incremental-plan.ts'))
const tools = new Set(FEATURE_RELEASE_TOOL_PATHS)
const cli = 'packages/docs-tooling/src/cli-main.ts'
const compiler = /^packages\/docs-tooling\/src\/(?:features|cloud-docs|toc|shared-docs|localized-docs|mdx|markdown|manuals)\//

// Check literals as well as import declarations. The CJS adapters also use
// loadTypeScript(path.join(__dirname, ...)) and require.resolve(...).
function checkImports(file, source) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest)
  const bad = []
  function visit(node) {
    if (file === 'packages/docs-tooling/src/toc/core/incremental-plan.ts' &&
        ts.isVariableDeclaration(node) && node.name.getText(ast) === 'FEATURE_RELEASE_TOOL_PATHS') return
    if (ts.isStringLiteralLike(node)) {
      const relative = node.text.replace(/\.[cm]?[jt]s$/, '') + '.ts'
      const target = path.posix.join(path.posix.dirname(file), relative)
      if (tools.has(target) || tools.has(relative)) bad.push(node.text)
    }
    if (ts.isCallExpression(node) && compiler.test(file)) {
      const loader = node.expression.getText(ast)
      if (['import', 'require', 'require.resolve', 'loadTypeScript'].includes(loader)) {
        const arg = node.arguments[0]
        const pinnedPath = arg && ts.isCallExpression(arg) && /^path\.(join|resolve)$/.test(arg.expression.getText(ast)) &&
          arg.arguments.length > 1 && arg.arguments.slice(1).every(ts.isStringLiteralLike)
        const localeLoader = file === 'packages/docs-tooling/src/localized-docs/adapters/contract.ts' &&
          node.getText(ast) === 'require(contractLoaderPath)' && source.includes("join(repoRoot, 'scripts/translation/localeContract.js')")
        if (!arg || (!ts.isStringLiteralLike(arg) && !pinnedPath && !localeLoader)) bad.push(node.getText(ast))
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(ast)
  return bad
}

test('only the CLI, its release tools and tests may consume the six release-only modules', () => {
  const files = execFileSync('git', ['ls-files', '-z', '--', 'packages', 'scripts', 'apps'], {
    cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  }).split('\0')
  assert.equal(tools.size, 6)
  for (const file of tools) {
    assert.ok(files.includes(file), file)
    assert.equal(planGuidesIncrementalPublish({ changedPaths: [file] }).route, 'tooling-only')
  }
  const failures = []
  for (const file of files) {
    if (file === cli || tools.has(file) || !/\.[cm]?[jt]sx?$/.test(file) ||
        /(?:\.(test|spec)\.[cm]?[jt]sx?$|\/(?:testing|__tests__|dist)\/)/.test(file)) continue
    const source = fs.readFileSync(path.join(root, file), 'utf8')
    if (!compiler.test(file) && !source.includes('features/')) continue
    for (const name of checkImports(file, source)) failures.push([file, name])
  }
  assert.deepEqual(failures, [])
})

test('guard catches compiler back-edges and unresolved dynamic dependencies', () => {
  for (const source of [
    "export * from './adapters/pilot'", "import './release.ts'", "require.resolve('./adapters/review.js')",
    "import('./adapters/uat')", "require('./adapters/github')", 'import(variable)',
    "loadTypeScript(path.join(__dirname, './adapters/release'))",
  ]) assert.ok(checkImports('packages/docs-tooling/src/features/parser.ts', source).length, source)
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
        'validation.en.build': 4, 'validation.zh-CN.build': 5 },
      cloudHits: Number(candidate), shared: Number(candidate),
      localized: candidate ? { reused: 1, compiled: 0, outputsChanged: 0, ms: 4 } : null,
    }
  })
  return { lane, identity, results }
}

test('comparison requires two complete bound reports and both directions including fallback and route gates', () => {
  const full = report('full')
  const check = other => compareReports(full, other, { dev: full.identity.dev, run: '10', attempt: 1 })
  assert.equal(check(report('incremental')).length, 3)
  for (const change of [
    x => { x.lane = 'full' }, x => { x.identity.run = '9' }, x => { x.identity.attempt++ },
    x => { x.results.pop() }, x => { x.results[2] = x.results[1] }, x => { x.results[1].cloudHits = 0 },
    x => { x.results[1].shared = 0 }, x => { x.results[1].localized.outputsChanged++ },
    x => { x.results[1].proof.validation = 'f'.repeat(40) }, x => { x.results[2].proof.tree = 'e'.repeat(40) },
    x => { delete x.results[1].proof.routes['ja-JP'] }, x => { delete x.results[2].timing['validation.zh-CN.build'] },
  ]) {
    const other = report('incremental')
    change(other)
    assert.throws(() => check(other), String(change))
  }
})
