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
  const directory = path.posix.dirname(file)
  const check = target => {
    if (tools.has(target.replace(/\.[cm]?[jt]s$/, '') + '.ts')) bad.push(target)
  }
  function staticPath(call) {
    if (!ts.isCallExpression(call) || !/^path\.(join|resolve)$/.test(call.expression.getText(ast))) return false
    const [anchor, ...segments] = call.arguments
    if (!anchor || !segments.length || !segments.every(ts.isStringLiteralLike)) return false
    const tooling = file === 'packages/docs-tooling/src/shared-docs/adapters/initial-validation.cjs' &&
      anchor.getText(ast) === 'tooling' && source.includes("const tooling = path.resolve(__dirname, '../../../../..')")
    if (!tooling && anchor.getText(ast) !== '__dirname') return false
    check(path.posix.join(tooling ? '' : directory, ...segments.map(item => item.text)))
    return true
  }
  function visit(node) {
    if (file === 'packages/docs-tooling/src/toc/core/incremental-plan.ts' &&
        ts.isVariableDeclaration(node) && node.name.getText(ast) === 'FEATURE_RELEASE_TOOL_PATHS') return
    if (ts.isStringLiteralLike(node)) {
      check(path.posix.join(directory, node.text))
      check(node.text)
    }
    if (ts.isCallExpression(node) && !compiler.test(file)) staticPath(node)
    if (ts.isCallExpression(node) && compiler.test(file)) {
      const loader = node.expression.getText(ast)
      if (['import', 'require', 'require.resolve', 'loadTypeScript'].includes(loader)) {
        const arg = node.arguments[0]
        const localeLoader = file === 'packages/docs-tooling/src/localized-docs/adapters/contract.ts' &&
          node.getText(ast) === 'require(contractLoaderPath)' && source.includes("join(repoRoot, 'scripts/translation/localeContract.js')")
        if (!arg || (!ts.isStringLiteralLike(arg) && !staticPath(arg) && !localeLoader)) bad.push(node.getText(ast))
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
    if (!compiler.test(file) && !source.includes('features')) continue
    for (const name of checkImports(file, source)) failures.push([file, name])
  }
  assert.deepEqual(failures, [])
})

test('guard catches compiler back-edges and unresolved dynamic dependencies', () => {
  for (const source of [
    "export * from './adapters/pilot'", "import './release.ts'", "require.resolve('./adapters/review.js')",
    "import('./adapters/uat')", "require('./adapters/github')", 'import(variable)',
    "loadTypeScript(path.join(__dirname, './adapters/release'))",
    "require(path.resolve(__dirname, 'adapters', 'pilot.ts'))",
    "loadTypeScript(path.join(__dirname, 'adapters', 'release.ts'))",
    "loadTypeScript(path.join(dynamicDir, 'release.ts'))",
  ]) assert.ok(checkImports('packages/docs-tooling/src/features/parser.ts', source).length, source)
  assert.ok(checkImports('packages/docs-tooling/src/other/module.ts',
    "require(path.join(__dirname, '..', 'features', 'release.ts'))").length)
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
