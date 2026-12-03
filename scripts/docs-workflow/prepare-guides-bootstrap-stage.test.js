'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const { prepareGuidesBootstrapStage } = require('./prepare-guides-bootstrap-stage')

function write(root, relative, contents) {
  const target = path.join(root, relative)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, contents)
}

function fixture() {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-bootstrap-stage-'))
  const decision = path.join(workspace, 'decision.json')
  const matrix = path.join(workspace, 'matrix.json')
  write(workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/home.md', 'home')
  write(workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/legacy.md', 'legacy')
  write(workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/legacy.md', 'legacy')
  fs.writeFileSync(decision, JSON.stringify({ mode: 'regenerate', baselineDescriptorPresent: false, tableCount: 2 }))
  fs.writeFileSync(matrix, JSON.stringify({ include: [
    { site: 'zh-CN', target: 'zilliz.saas', table_slug: 'management', cleanup: false },
    { site: 'zh-CN', target: 'zilliz.paas', table_slug: 'management', cleanup: false },
  ] }))
  return { workspace, decision, matrix }
}

test('Chinese first bootstrap clears seeded Guides output while preserving the owned home page', () => {
  const f = fixture()
  const result = prepareGuidesBootstrapStage({ site: 'zh-CN', workspace: f.workspace, decisionFile: f.decision, matrixFile: f.matrix })

  assert.equal(result.cleaned, true)
  assert.equal(fs.readFileSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/home.md'), 'utf8'), 'home')
  assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/legacy.md')), false)
  assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/legacy.md')), false)
})

test('existing descriptor and English assembly are unchanged', () => {
  for (const [site, baselineDescriptorPresent] of [['zh-CN', true], ['en', false]]) {
    const f = fixture()
    const decision = JSON.parse(fs.readFileSync(f.decision, 'utf8'))
    decision.baselineDescriptorPresent = baselineDescriptorPresent
    fs.writeFileSync(f.decision, JSON.stringify(decision))
    const result = prepareGuidesBootstrapStage({ site, workspace: f.workspace, decisionFile: f.decision, matrixFile: f.matrix })
    assert.equal(result.cleaned, false)
    assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/legacy.md')), true)
  }
})

test('Chinese bootstrap never clears seeded output when no table renders are planned', () => {
  const f = fixture()
  fs.writeFileSync(f.decision, JSON.stringify({ mode: 'regenerate', baselineDescriptorPresent: false, tableCount: 0 }))
  fs.writeFileSync(f.matrix, JSON.stringify({ include: [] }))

  const result = prepareGuidesBootstrapStage({ site: 'zh-CN', workspace: f.workspace, decisionFile: f.decision, matrixFile: f.matrix })

  assert.equal(result.cleaned, false)
  assert.equal(result.reason, 'no-table-renders')
  assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/legacy.md')), true)
  assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/legacy.md')), true)
})

test('Chinese bootstrap skips clearing seeded output when baseline already has a Chinese Guides snapshot', () => {
  const f = fixture()
  const baselineRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-bootstrap-baseline-'))
  write(baselineRoot, 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json', '{"schema_version":3}\n')

  const result = prepareGuidesBootstrapStage({
    site: 'zh-CN',
    workspace: f.workspace,
    decisionFile: f.decision,
    matrixFile: f.matrix,
    baselineRoot,
    baselineSnapshot: 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json',
  })

  assert.equal(result.cleaned, false)
  assert.equal(result.reason, 'baseline-snapshot-present')
  assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/legacy.md')), true)
  assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/legacy.md')), true)
})

test('Chinese bootstrap still clears seeded output when baselineRoot has no Chinese Guides snapshot yet', () => {
  const f = fixture()
  const baselineRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-bootstrap-empty-baseline-'))

  const result = prepareGuidesBootstrapStage({
    site: 'zh-CN',
    workspace: f.workspace,
    decisionFile: f.decision,
    matrixFile: f.matrix,
    baselineRoot,
    baselineSnapshot: 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json',
  })

  assert.equal(result.cleaned, true)
  assert.equal(result.reason, 'first-bootstrap')
  assert.equal(fs.readFileSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/home.md'), 'utf8'), 'home')
  assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/legacy.md')), false)
  assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides-byoc/content/zh-CN/byoc/tutorials/legacy.md')), false)
})

test('Chinese bootstrap fails closed on missing baselineRoot, symlinks, path traversal, or non-regular snapshot target', () => {
  const f = fixture()
  const missingRoot = path.join(os.tmpdir(), `guides-bootstrap-missing-${Date.now()}`)
  assert.throws(
    () => prepareGuidesBootstrapStage({ site: 'zh-CN', workspace: f.workspace, decisionFile: f.decision, matrixFile: f.matrix, baselineRoot: missingRoot }),
    /baseline root is unavailable/,
  )

  const realRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-bootstrap-real-'))
  const symlinkRoot = path.join(os.tmpdir(), `guides-bootstrap-sym-${Date.now()}`)
  fs.symlinkSync(realRoot, symlinkRoot)
  try {
    assert.throws(
      () => prepareGuidesBootstrapStage({ site: 'zh-CN', workspace: f.workspace, decisionFile: f.decision, matrixFile: f.matrix, baselineRoot: symlinkRoot }),
      /must be a real directory/,
    )
    assert.throws(
      () => prepareGuidesBootstrapStage({ site: 'zh-CN', workspace: f.workspace, decisionFile: f.decision, matrixFile: f.matrix, baselineRoot: realRoot, baselineSnapshot: '../escape.json' }),
      /safe relative path/,
    )
    // Directory at snapshot path must fail closed
    const dirTarget = path.join(realRoot, 'packages/docs-tooling/src/lark/meta/snapshots/guides-zh-CN-uat-last-success.json')
    fs.mkdirSync(dirTarget, { recursive: true })
    assert.throws(
      () => prepareGuidesBootstrapStage({ site: 'zh-CN', workspace: f.workspace, decisionFile: f.decision, matrixFile: f.matrix, baselineRoot: realRoot }),
      /must be a regular file/,
    )
    fs.rmSync(dirTarget, { recursive: true, force: true })
    // Symlink at snapshot path must fail closed
    const externalFile = path.join(realRoot, 'outside.json')
    fs.writeFileSync(externalFile, '{}')
    fs.symlinkSync(externalFile, dirTarget)
    assert.throws(
      () => prepareGuidesBootstrapStage({ site: 'zh-CN', workspace: f.workspace, decisionFile: f.decision, matrixFile: f.matrix, baselineRoot: realRoot }),
      /must not traverse symlinks/,
    )
    // Seeded output remains untouched after all fail-closed rejections
    assert.equal(fs.existsSync(path.join(f.workspace, 'tmp/docs-tooling/zh-CN/guides/content/zh-CN/guides/tutorials/legacy.md')), true)
  } finally {
    fs.rmSync(symlinkRoot, { force: true })
    fs.rmSync(realRoot, { recursive: true, force: true })
  }
})
