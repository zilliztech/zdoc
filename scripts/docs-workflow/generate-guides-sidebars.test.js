'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const Module = require('node:module')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const pluginPath = require.resolve('../../packages/docs-tooling/src/lark/index.js')
const { generateSidebarTargets, writeSidebarPairTransactional } = require('../../packages/docs-tooling/src/lark/index.js')
const { extractSidebarCategory, generateGuidesSidebars, parseArgs, sidebarOutputs } = require('./generate-guides-sidebars')

function manualFixture(root = '.') {
  const guidesStage = 'tmp/docs-tooling/en/guides'
  const byocStage = 'tmp/docs-tooling/en/guides-byoc'
  return {
    root: 'root-token',
    base: 'base-token:*',
    sourceType: 'wiki',
    displayedSidebar: 'default',
    docSourceDir: path.join(root, 'sources'),
    contentRoot: `${guidesStage}/content/en/guides`,
    sidebarPath: `${guidesStage}/generated/en/sidebars/guides.sidebar.js`,
    targets: {
      zilliz: {
        saas: { outputDir: `${guidesStage}/content/en/guides/tutorials`, contentRoot: `${guidesStage}/content/en/guides`, imageDir: 'static/img' },
        paas: {
          outputDir: `${byocStage}/content/en/byoc/tutorials`,
          contentRoot: `${byocStage}/content/en/byoc`,
          imageDir: 'static/img',
          sidebarPath: `${byocStage}/generated/en/sidebars/guides-byoc.sidebar.js`,
        },
      },
    },
  }
}

function validHelperOptions(overrides = {}) {
  return {
    manualName: 'guides',
    manual: manualFixture(),
    targetNames: ['zilliz.saas', 'zilliz.paas'],
    sourceIndex: Object.freeze({
      id: 'shared-index',
      find() {},
      findAnyToken() {},
      findBaseSourceMeta() {},
    }),
    sidebarOnly: true,
    skipSourceDown: true,
    offline: true,
    mediaManifest: 'packages/docs-tooling/src/lark/meta/media-cache/guides.json',
    linkShim: null,
    mediaResolver: Object.freeze({ id: 'media' }),
    ...overrides,
  }
}

test('generateSidebarTargets creates distinct writers sharing one index and writes exact sidebar paths', async () => {
  const writers = []
  const writes = []
  const options = validHelperOptions({
    writerFactory(...args) {
      const writer = {
        args,
        mutable: [],
        destroyed: false,
        async generate_sidebar(outputDir, contentRoot) {
          this.mutable.push(args[5])
          return [{ target: args[5], outputDir, contentRoot }]
        },
        destroy() { this.destroyed = true },
      }
      writers.push(writer)
      return writer
    },
    async writeSidebarPair(outputs) {
      writes.push(...outputs)
    },
  })

  await generateSidebarTargets(options)

  assert.equal(writers.length, 2)
  assert.notEqual(writers[0], writers[1])
  assert.equal(writers[0].args[10], options.sourceIndex)
  assert.equal(writers[1].args[10], options.sourceIndex)
  assert.notEqual(writers[0].mutable, writers[1].mutable)
  assert.deepEqual(writers.map(writer => writer.args[5]), ['zilliz.saas', 'zilliz.paas'])
  assert.deepEqual(writes.map(write => write.sidebarPath), [
    'tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js',
    'tmp/docs-tooling/en/guides-byoc/generated/en/sidebars/guides-byoc.sidebar.js',
  ])
  assert.deepEqual(writes.map(write => write.sidebarItems[0].contentRoot), [
    'tmp/docs-tooling/en/guides/content/en/guides',
    'tmp/docs-tooling/en/guides-byoc/content/en/byoc',
  ])
  assert.deepEqual(writers.map(writer => writer.destroyed), [true, true])
})

test('generateSidebarTargets rejects invalid target sets and use outside combined Guides offline sidebar mode', async t => {
  const cases = [
    ['duplicate target', { targetNames: ['zilliz.saas', 'zilliz.saas'] }],
    ['unknown target', { targetNames: ['zilliz.saas', 'milvus'] }],
    ['missing pair member', { targetNames: ['zilliz.saas'] }],
    ['non-Guides manual', { manualName: 'python' }],
    ['non-sidebar mode', { sidebarOnly: false }],
    ['source fetching enabled', { skipSourceDown: false }],
    ['online mode', { offline: false }],
    ['missing media manifest', { mediaManifest: null }],
    ['incremental plan mode', { incrementalPlanOnly: true }],
  ]
  for (const [name, overrides] of cases) {
    await t.test(name, async () => {
      await assert.rejects(() => generateSidebarTargets(validHelperOptions({
        writerFactory() { throw new Error('writer must not be created') },
        writeSidebarPair() {},
        ...overrides,
      })), /sidebarTargets|Guides|offline|skipSourceDown|mediaManifest|target|incremental/i)
    })
  }
})

test('generateSidebarTargets destroys every created writer on generation and write failures', async t => {
  for (const failure of ['generate', 'write']) {
    await t.test(failure, async () => {
      const writers = []
      let generated = 0
      const options = validHelperOptions({
        writerFactory() {
          const writer = {
            destroyCount: 0,
            async generate_sidebar() {
              generated += 1
              if (failure === 'generate' && generated === 1) throw new Error('generation failed')
              return []
            },
            destroy() { this.destroyCount += 1 },
          }
          writers.push(writer)
          return writer
        },
        async writeSidebarPair() {
          if (failure === 'write' && writers.length === 2) throw new Error('write failed')
        },
      })

      await assert.rejects(
        () => generateSidebarTargets(options),
        failure === 'generate' ? /generation failed/ : /write failed/,
      )
      assert.equal(writers.length, 2)
      assert.deepEqual(writers.map(writer => writer.destroyCount), [1, 1])
    })
  }
})

test('generateSidebarTargets requires the complete immutable source index API', async () => {
  await assert.rejects(() => generateSidebarTargets(validHelperOptions({
    sourceIndex: Object.freeze({ find() {}, findAnyToken() {} }),
    writerFactory() { throw new Error('writer must not be created') },
    writeSidebarPair() {},
  })), /source index.*findBaseSourceMeta|findBaseSourceMeta.*source index/i)
})

function sidebarPair() {
  return [
    { sidebarPath: 'tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js', sidebarItems: [{ id: 'saas' }] },
    { sidebarPath: 'tmp/docs-tooling/en/guides-byoc/generated/en/sidebars/guides-byoc.sidebar.js', sidebarItems: [{ id: 'paas' }] },
  ]
}

function sidebarFiles(workspace) {
  return sidebarPair().map(output => path.join(workspace, output.sidebarPath))
}

function transactionResidue(workspace) {
  return [...new Set(sidebarFiles(workspace).map(file => path.dirname(file)))]
    .flatMap(dir => fs.existsSync(dir)
      ? fs.readdirSync(dir).filter(name => name.includes('.tmp-') || name.includes('.backup-'))
      : [])
}

function captureThrown(operation) {
  try {
    operation()
  } catch (error) {
    return error
  }
  assert.fail('Expected operation to throw')
}

function errorText(error) {
  const nested = error instanceof AggregateError ? error.errors.map(errorText) : []
  return [error.message, ...nested].join('\n')
}

test('transactional sidebar pair writes exact bytes and replaces both existing files without residue', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-pair-'))
  const files = sidebarFiles(workspace)
  for (const file of files) fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(files[0], 'old saas')
  fs.writeFileSync(files[1], 'old paas')
  try {
    writeSidebarPairTransactional({ workspace, outputs: sidebarPair() })
    assert.equal(fs.readFileSync(files[0], 'utf8'), 'module.exports = [\n  {\n    "id": "saas"\n  }\n]\n')
    assert.equal(fs.readFileSync(files[1], 'utf8'), 'module.exports = [\n  {\n    "id": "paas"\n  }\n]\n')
    assert.deepEqual(transactionResidue(workspace), [])
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('transactional sidebar pair rolls back both originals on staged write and second commit failures', async t => {
  for (const failure of ['stage', 'commit']) {
    await t.test(failure, () => {
      const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-pair-rollback-'))
      const files = sidebarFiles(workspace)
      for (const file of files) fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(files[0], 'old saas')
      fs.writeFileSync(files[1], 'old paas')
      let writeCalls = 0
      let renameCalls = 0
      const fsImpl = new Proxy(fs, {
        get(target, property) {
          if (property === 'writeFileSync') return function (...args) {
            writeCalls += 1
            if (failure === 'stage' && writeCalls === 2) throw new Error('second staged write failed')
            return target.writeFileSync(...args)
          }
          if (property === 'renameSync') return function (...args) {
            renameCalls += 1
            if (failure === 'commit' && renameCalls === 4) throw new Error('second commit rename failed')
            return target.renameSync(...args)
          }
          return target[property]
        },
      })
      try {
        assert.throws(
          () => writeSidebarPairTransactional({ workspace, outputs: sidebarPair(), fsImpl }),
          failure === 'stage' ? /second staged write failed/ : /second commit rename failed/,
        )
        assert.equal(fs.readFileSync(files[0], 'utf8'), 'old saas')
        assert.equal(fs.readFileSync(files[1], 'utf8'), 'old paas')
        assert.deepEqual(transactionResidue(workspace), [])
      } finally {
        fs.rmSync(workspace, { recursive: true, force: true })
      }
    })
  }
})

test('transactional sidebar pair preserves committed outputs when backup cleanup fails', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-pair-cleanup-'))
  const files = sidebarFiles(workspace)
  for (const file of files) fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(files[0], 'old saas')
  fs.writeFileSync(files[1], 'old paas')
  let backupRemovals = 0
  let survivingBackup
  const fsImpl = new Proxy(fs, {
    get(target, property) {
      if (property === 'rmSync') return function (targetPath, options) {
        if (targetPath.includes('.backup-')) {
          backupRemovals += 1
          if (backupRemovals === 2) {
            survivingBackup = targetPath
            throw new Error(`injected backup cleanup failure: ${targetPath}`)
          }
        }
        return target.rmSync(targetPath, options)
      }
      return target[property]
    },
  })
  try {
    const error = captureThrown(() => writeSidebarPairTransactional({ workspace, outputs: sidebarPair(), fsImpl }))
    assert.match(errorText(error), /backup cleanup failure/)
    assert.match(errorText(error), new RegExp(survivingBackup.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.equal(fs.readFileSync(files[0], 'utf8').includes('"id": "saas"'), true)
    assert.equal(fs.readFileSync(files[1], 'utf8').includes('"id": "paas"'), true)
    assert.equal(fs.existsSync(survivingBackup), true)
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('transactional sidebar pair aggregates primary and rollback rename failures without deleting the backup', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-pair-recovery-'))
  const files = sidebarFiles(workspace)
  for (const file of files) fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(files[0], 'old saas')
  fs.writeFileSync(files[1], 'old paas')
  let commitRenames = 0
  let failedBackup
  const fsImpl = new Proxy(fs, {
    get(target, property) {
      if (property === 'renameSync') return function (source, destination) {
        if (source.includes('.tmp-')) {
          commitRenames += 1
          if (commitRenames === 2) throw new Error(`injected second commit failure: ${source} -> ${destination}`)
        }
        if (source.includes('guides.sidebar.js.backup-') && destination.endsWith('/tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js')) {
          failedBackup = source
          throw new Error(`injected rollback rename failure: ${source} -> ${destination}`)
        }
        return target.renameSync(source, destination)
      }
      return target[property]
    },
  })
  try {
    const error = captureThrown(() => writeSidebarPairTransactional({ workspace, outputs: sidebarPair(), fsImpl }))
    assert.equal(error instanceof AggregateError, true, errorText(error))
    assert.match(errorText(error), /second commit failure/)
    assert.match(errorText(error), /rollback rename failure/)
    assert.match(errorText(error), new RegExp(files[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.equal(fs.existsSync(failedBackup), true)
    assert.equal(fs.readFileSync(files[1], 'utf8'), 'old paas')
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('transactional sidebar pair reports staged cleanup residue with its exact path', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-pair-temp-cleanup-'))
  let writes = 0
  let residuePath
  const fsImpl = new Proxy(fs, {
    get(target, property) {
      if (property === 'writeFileSync') return function (...args) {
        writes += 1
        if (writes === 2) throw new Error('injected staged write failure')
        return target.writeFileSync(...args)
      }
      if (property === 'rmSync') return function (targetPath, options) {
        if (!residuePath && targetPath.includes('.tmp-')) {
          residuePath = targetPath
          throw new Error(`injected temp cleanup failure: ${targetPath}`)
        }
        return target.rmSync(targetPath, options)
      }
      return target[property]
    },
  })
  try {
    const error = captureThrown(() => writeSidebarPairTransactional({ workspace, outputs: sidebarPair(), fsImpl }))
    assert.equal(error instanceof AggregateError, true, errorText(error))
    assert.match(errorText(error), /staged write failure/)
    assert.match(errorText(error), /temp cleanup failure/)
    assert.match(errorText(error), new RegExp(residuePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.equal(fs.existsSync(residuePath), true)
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('transactional sidebar pair rejects a replaced output parent during staging', () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-pair-parent-race-'))
  const files = sidebarFiles(workspace)
  const generated = path.dirname(files[0])
  const displaced = `${generated}.displaced`
  for (const file of files) fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(files[0], 'old saas')
  fs.writeFileSync(files[1], 'old paas')
  let swapped = false
  const fsImpl = new Proxy(fs, {
    get(target, property) {
      if (property === 'openSync') return function (...args) {
        if (!swapped) {
          swapped = true
          target.renameSync(generated, displaced)
          target.mkdirSync(generated)
        }
        return target.openSync(...args)
      }
      return target[property]
    },
  })
  try {
    const error = captureThrown(() => writeSidebarPairTransactional({ workspace, outputs: sidebarPair(), fsImpl }))
    assert.match(errorText(error), /directory.*identity|identity.*directory/i)
    assert.match(errorText(error), /recover|residue/i)
    assert.equal(fs.existsSync(path.join(generated, 'guides.sidebar.js')), false)
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('transactional sidebar pair rejects symlink final files and symlink ancestors', async t => {
  await t.test('final file', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-pair-symlink-'))
    const files = sidebarFiles(workspace)
    for (const file of files) fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(path.join(workspace, 'target.js'), 'target')
    fs.symlinkSync(path.join(workspace, 'target.js'), files[0])
    try {
      assert.throws(() => writeSidebarPairTransactional({ workspace, outputs: sidebarPair() }), /symlink/i)
    } finally {
      fs.rmSync(workspace, { recursive: true, force: true })
    }
  })

  await t.test('ancestor directory', () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-pair-parent-symlink-'))
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'sidebar-pair-outside-'))
    fs.mkdirSync(path.join(workspace, 'tmp'))
    fs.symlinkSync(outside, path.join(workspace, 'tmp/docs-tooling'))
    try {
      assert.throws(() => writeSidebarPairTransactional({ workspace, outputs: sidebarPair() }), /symlink/i)
    } finally {
      fs.rmSync(workspace, { recursive: true, force: true })
      fs.rmSync(outside, { recursive: true, force: true })
    }
  })
})

test('existing docToken action keeps writer arguments and fetch/write_subtree flow when sidebarTargets is absent', async () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-doc-token-regression-'))
  const sourceDir = path.join(workspace, 'sources')
  const outputDir = path.join(workspace, 'docs/tutorials')
  const imageDir = path.join(workspace, 'static/img')
  const events = []
  const writerArgs = []
  const originalLoad = Module._load
  const originalRepoBranch = process.env.REPO_BRANCH
  const beforeSigint = new Set(process.listeners('SIGINT'))
  const beforeSigterm = new Set(process.listeners('SIGTERM'))

  class FakeScraper {
    constructor(...args) { events.push(['scraper', ...args]) }
    async fetch(...args) { events.push(['fetch', ...args]) }
  }
  class FakeWriter {
    constructor(...args) { writerArgs.push(args) }
    async write_subtree(...args) { events.push(['write_subtree', ...args]) }
    destroy() { events.push(['destroy']) }
  }

  Module._load = function mockedLoad(request, parent, isMain) {
    if (parent?.filename === pluginPath && request === './larkDocScraper.js') return FakeScraper
    if (parent?.filename === pluginPath && request === './larkDocWriter.js') return FakeWriter
    if (parent?.filename === pluginPath && request === './larkSourceIndex') return {
      load() { events.push(['index-load']); throw new Error('docToken must not load an index') },
    }
    return originalLoad.call(this, request, parent, isMain)
  }
  delete require.cache[pluginPath]

  try {
    const plugin = require(pluginPath)
    let action
    const cli = {
      command() { return this },
      option() { return this },
      action(callback) { action = callback; return this },
    }
    plugin({}, { guides: {
      ...manualFixture(workspace),
      docSourceDir: sourceDir,
      targets: { zilliz: { saas: { outputDir, imageDir } } },
    } }).extendCli(cli)

    await action({
      manual: 'guides', pubTarget: 'zilliz.saas', docToken: 'leaf-token',
      skipSourceDown: false, skipImageDown: true, uploadToS3: true, linkShim: 'shim.json',
    })

    assert.equal(writerArgs.length, 1)
    // The compatibility path retains the explicit sourceIndex slot; docToken mode supplies null.
    assert.equal(writerArgs[0].length, 11)
    assert.deepEqual(writerArgs[0], [
      'root-token', 'base-token:*', 'default', sourceDir, imageDir,
      'zilliz.saas', true, true, 'shim.json', null, null,
    ])
    assert.ok(events.some(event => event[0] === 'fetch' && event[1] === true && event[2] === 'leaf-token'))
    assert.ok(events.some(event => event[0] === 'write_subtree' && event[1] === outputDir && event[2] === 'leaf-token'))
    assert.equal(events.filter(event => event[0] === 'destroy').length, 1)
    assert.equal(events.some(event => event[0] === 'index-load'), false)
  } finally {
    Module._load = originalLoad
    delete require.cache[pluginPath]
    for (const listener of process.listeners('SIGINT')) if (!beforeSigint.has(listener)) process.removeListener('SIGINT', listener)
    for (const listener of process.listeners('SIGTERM')) if (!beforeSigterm.has(listener)) process.removeListener('SIGTERM', listener)
    if (originalRepoBranch === undefined) delete process.env.REPO_BRANCH
    else process.env.REPO_BRANCH = originalRepoBranch
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('combined action keeps validation and canonical audit flags on the path to both sidebar writes', { concurrency: false }, async () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-combined-action-'))
  const previousCwd = process.cwd()
  const originalLoad = Module._load
  const originalRepoBranch = process.env.REPO_BRANCH
  const events = []

  class FakeScraper {
    constructor() { this.records = null; events.push(['scraper']) }
    async validate_content_links() { events.push(['validate-links']) }
    async __base() { this.records = []; events.push(['base']) }
  }
  class FakeWriter {
    constructor(...args) { this.target = args[5]; events.push(['writer', this.target, args[10]]) }
    async generate_sidebar() { events.push(['generate', this.target]); return [{ target: this.target }] }
    destroy() { events.push(['destroy', this.target]) }
  }
  const sharedIndex = Object.freeze({ find() {}, findAnyToken() {}, findBaseSourceMeta() {} })

  Module._load = function mockedLoad(request, parent, isMain) {
    if (parent?.filename === pluginPath && request === './larkDocScraper.js') return FakeScraper
    if (parent?.filename === pluginPath && request === './larkDocWriter.js') return FakeWriter
    if (parent?.filename === pluginPath && request === './larkSourceIndex') return {
      load(sourceDir) { events.push(['index-load', sourceDir]); return sharedIndex },
    }
    if (parent?.filename === pluginPath && request === './offlineMediaResolver') return {
      createOfflineMediaResolver() { events.push(['media-resolver']); return Object.freeze({}) },
    }
    if (parent?.filename === pluginPath && request === './canonicalLinkAuditor') return {
      runCanonicalLinkAudit() {
        events.push(['canonical-audit'])
        return { report: {}, paths: { markdownPath: 'audit.md' } }
      },
    }
    return originalLoad.call(this, request, parent, isMain)
  }
  delete require.cache[pluginPath]

  try {
    process.chdir(workspace)
    const plugin = require(pluginPath)
    let action
    const cli = {
      command() { return this }, option() { return this },
      action(callback) { action = callback; return this },
    }
    plugin({}, { guides: manualFixture(workspace) }).extendCli(cli)
    await action({
      manual: 'guides', sidebarOnly: true, sidebarTargets: 'zilliz.saas,zilliz.paas',
      skipSourceDown: true, offline: true, mediaManifest: 'manifest.json',
      validateLinks: true, auditCanonicalLinks: true,
    })

    assert.equal(events.filter(event => event[0] === 'validate-links').length, 1)
    assert.equal(events.filter(event => event[0] === 'canonical-audit').length, 1)
    assert.equal(events.filter(event => event[0] === 'index-load').length, 1)
    assert.deepEqual(events.filter(event => event[0] === 'generate').map(event => event[1]), ['zilliz.saas', 'zilliz.paas'])
    assert.equal(events.filter(event => event[0] === 'destroy').length, 2)
    assert.equal(fs.readFileSync(path.join(workspace, 'tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js'), 'utf8'),
      'module.exports = [\n  {\n    "target": "zilliz.saas"\n  }\n]\n')
    assert.equal(fs.readFileSync(path.join(workspace, 'tmp/docs-tooling/en/guides-byoc/generated/en/sidebars/guides-byoc.sidebar.js'), 'utf8'),
      'module.exports = [\n  {\n    "target": "zilliz.paas"\n  }\n]\n')

    const eventCount = events.length
    fs.rmSync(path.join(workspace, 'config'), { recursive: true, force: true })
    await assert.rejects(() => action({
      manual: 'guides', sidebarOnly: true, sidebarTargets: 'zilliz.saas,zilliz.paas',
      skipSourceDown: true, offline: true, mediaManifest: 'manifest.json', incrementalPlanOnly: true,
    }), /incrementalPlanOnly.*sidebarTargets|sidebarTargets.*incrementalPlanOnly/i)
    assert.equal(events.length, eventCount)
    assert.equal(fs.existsSync(path.join(workspace, 'config')), false)
  } finally {
    process.chdir(previousCwd)
    Module._load = originalLoad
    delete require.cache[pluginPath]
    if (originalRepoBranch === undefined) delete process.env.REPO_BRANCH
    else process.env.REPO_BRANCH = originalRepoBranch
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

function wrapperFixture() {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'generate-guides-sidebars-'))
  const mediaManifest = 'packages/docs-tooling/src/lark/meta/media-cache/guides.json'
  fs.mkdirSync(path.join(workspace, path.dirname(mediaManifest)), { recursive: true })
  fs.writeFileSync(path.join(workspace, mediaManifest), '{}')
  return { workspace, mediaManifest }
}

function writeSidebarOutputs(workspace) {
  for (const output of ['tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js', 'tmp/docs-tooling/en/guides-byoc/generated/en/sidebars/guides-byoc.sidebar.js']) {
    fs.mkdirSync(path.join(workspace, path.dirname(output)), { recursive: true })
    fs.writeFileSync(path.join(workspace, output), 'module.exports = []\n')
  }
}

test('extractSidebarCategory returns one exact category and rejects missing or duplicate keys', () => {
  const tools = { type: 'category', key: 'category:tutorials/tools', label: '工具', items: [] }
  assert.deepEqual(extractSidebarCategory([{ type: 'category', key: 'root', items: [tools] }], tools.key), [tools])
  assert.throws(() => extractSidebarCategory([], tools.key), /exactly one.*found 0/i)
  assert.throws(() => extractSidebarCategory([tools, { ...tools }], tools.key), /exactly one.*found 2/i)
})

test('Chinese wrapper derives the Tools sidebar from the generated Cloud sidebar', () => {
  const fixture = wrapperFixture()
  const outputs = sidebarOutputs('zh-CN')
  try {
    generateGuidesSidebars({
      ...fixture,
      site: 'zh-CN',
      spawnSync() {
        for (const output of outputs.slice(0, 2)) {
          fs.mkdirSync(path.join(fixture.workspace, path.dirname(output)), { recursive: true })
        }
        fs.writeFileSync(path.join(fixture.workspace, outputs[0]), "module.exports = [{type:'category',key:'category:tutorials/tools',label:'工具',items:[]}]\n")
        fs.writeFileSync(path.join(fixture.workspace, outputs[1]), 'module.exports = []\n')
        return { status: 0, signal: null }
      },
    })
    delete require.cache[require.resolve(path.join(fixture.workspace, outputs[2]))]
    assert.deepEqual(require(path.join(fixture.workspace, outputs[2])), [{
      type: 'category', key: 'category:tutorials/tools', label: '工具', items: [],
    }])
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('wrapper spawns the exact combined Guides command and validates both outputs', () => {
  const fixture = wrapperFixture()
  let command
  try {
    generateGuidesSidebars({
      ...fixture,
      spawnSync(bin, args, options) {
        command = { bin, args, options }
        writeSidebarOutputs(fixture.workspace)
        return { status: 0, signal: null }
      },
    })
    assert.equal(command.bin, process.execPath)
    assert.deepEqual(command.args, [
      path.join(fixture.workspace, 'packages/docs-tooling/src/lark/standalone-cli.js'),
      'fetch-lark-docs',
      '--manual', 'guides',
      '--sidebarOnly',
      '--skipSourceDown',
      '--offline',
      '--sidebarTargets', 'zilliz.saas,zilliz.paas',
      '--mediaManifest', fixture.mediaManifest,
    ])
    assert.equal(command.options.cwd, fixture.workspace)
    assert.equal(command.options.shell, undefined)
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('wrapper CLI accepts exactly one --media-manifest value', () => {
  assert.deepEqual(parseArgs(['--media-manifest', 'packages/docs-tooling/src/lark/meta/media-cache/guides.json']), {
    mediaManifest: 'packages/docs-tooling/src/lark/meta/media-cache/guides.json',
  })
  for (const argv of [
    [],
    ['--media-manifest'],
    ['--unknown', 'value'],
    ['--media-manifest', 'a', '--media-manifest', 'b'],
    ['--media-manifest', 'a', 'extra'],
  ]) assert.throws(() => parseArgs(argv), /media-manifest|argument|duplicate|unknown/i)
})

test('wrapper rejects unsafe or non-regular media manifest paths', () => {
  const fixture = wrapperFixture()
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'generate-guides-outside-'))
  const symlink = path.join(fixture.workspace, 'manifest-link.json')
  fs.symlinkSync(path.join(fixture.workspace, fixture.mediaManifest), symlink)
  try {
    for (const mediaManifest of [
      path.join(fixture.workspace, fixture.mediaManifest),
      '../outside.json',
      'missing.json',
      'manifest-link.json',
    ]) {
      assert.throws(() => generateGuidesSidebars({
        workspace: fixture.workspace, mediaManifest, spawnSync() { throw new Error('must not spawn') },
      }), /relative|unsafe|regular|symlink|exist/i)
    }
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
    fs.rmSync(outside, { recursive: true, force: true })
  }
})

test('wrapper propagates child start, signal, and nonzero failures', () => {
  for (const result of [
    { error: new Error('spawn failed'), status: null, signal: null },
    { status: null, signal: 'SIGTERM' },
    { status: 7, signal: null },
  ]) {
    const fixture = wrapperFixture()
    try {
      assert.throws(() => generateGuidesSidebars({ ...fixture, spawnSync() { return result } }), /spawn|signal|status|failed/i)
    } finally {
      fs.rmSync(fixture.workspace, { recursive: true, force: true })
    }
  }
})

test('wrapper requires both sidebar outputs to be regular non-symlink files after success', () => {
  for (const invalidOutput of ['missing', 'directory', 'symlink']) {
    const fixture = wrapperFixture()
    try {
      assert.throws(() => generateGuidesSidebars({
        ...fixture,
        spawnSync() {
          writeSidebarOutputs(fixture.workspace)
          const target = path.join(fixture.workspace, 'tmp/docs-tooling/en/guides-byoc/generated/en/sidebars/guides-byoc.sidebar.js')
          if (invalidOutput === 'missing') fs.rmSync(target)
          if (invalidOutput === 'directory') {
            fs.rmSync(target)
            fs.mkdirSync(target)
          }
          if (invalidOutput === 'symlink') {
            fs.rmSync(target)
            fs.symlinkSync(path.join(fixture.workspace, 'tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js'), target)
          }
          return { status: 0, signal: null }
        },
      }), /sidebar|regular|symlink|missing/i)
    } finally {
      fs.rmSync(fixture.workspace, { recursive: true, force: true })
    }
  }
})

test('wrapper rejects a symlink sidebar output ancestor before spawn', () => {
  const fixture = wrapperFixture()
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'wrapper-sidebar-parent-'))
  fs.mkdirSync(path.join(fixture.workspace, 'tmp'))
  fs.symlinkSync(outside, path.join(fixture.workspace, 'tmp/docs-tooling'))
  try {
    assert.throws(() => generateGuidesSidebars({
      ...fixture,
      spawnSync() { throw new Error('must not spawn') },
    }), /ancestor.*symlink|symlink.*ancestor/i)
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
    fs.rmSync(outside, { recursive: true, force: true })
  }
})

function writeOriginalSidebars(workspace) {
  const outputs = ['tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js', 'tmp/docs-tooling/en/guides-byoc/generated/en/sidebars/guides-byoc.sidebar.js']
  for (const output of outputs) fs.mkdirSync(path.dirname(path.join(workspace, output)), { recursive: true })
  fs.writeFileSync(path.join(workspace, outputs[0]), 'original saas')
  fs.writeFileSync(path.join(workspace, outputs[1]), 'original paas')
  return outputs.map(output => path.join(workspace, output))
}

function assertOriginalSidebars(files) {
  assert.equal(fs.readFileSync(files[0], 'utf8'), 'original saas')
  assert.equal(fs.readFileSync(files[1], 'utf8'), 'original paas')
}

function wrapperResidue(workspace) {
  return [...new Set(sidebarFiles(workspace).map(file => path.dirname(file)))]
    .flatMap(dir => fs.existsSync(dir) ? fs.readdirSync(dir).filter(name => name.includes('.backup-')) : [])
}

test('wrapper zero-exit no-op and one-output children fail and restore quarantined originals', async t => {
  for (const mode of ['no-op', 'one-output']) {
    await t.test(mode, () => {
      const fixture = wrapperFixture()
      const files = writeOriginalSidebars(fixture.workspace)
      try {
        assert.throws(() => generateGuidesSidebars({
          ...fixture,
          spawnSync() {
            if (mode === 'one-output') fs.writeFileSync(files[0], 'fresh saas')
            return { status: 0, signal: null }
          },
        }), /sidebar|fresh|missing/i)
        assertOriginalSidebars(files)
        assert.deepEqual(wrapperResidue(fixture.workspace), [])
      } finally {
        fs.rmSync(fixture.workspace, { recursive: true, force: true })
      }
    })
  }
})

test('wrapper child failure after creating outputs restores both originals', () => {
  const fixture = wrapperFixture()
  const files = writeOriginalSidebars(fixture.workspace)
  try {
    assert.throws(() => generateGuidesSidebars({
      ...fixture,
      spawnSync() {
        fs.writeFileSync(files[0], 'fresh saas')
        fs.writeFileSync(files[1], 'fresh paas')
        return { status: 9, signal: null }
      },
    }), /status 9/)
    assertOriginalSidebars(files)
    assert.deepEqual(wrapperResidue(fixture.workspace), [])
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('wrapper manifest replacement or byte change during spawn fails and restores originals', async t => {
  for (const mode of ['replace', 'change']) {
    await t.test(mode, () => {
      const fixture = wrapperFixture()
      const files = writeOriginalSidebars(fixture.workspace)
      const manifestPath = path.join(fixture.workspace, fixture.mediaManifest)
      try {
        assert.throws(() => generateGuidesSidebars({
          ...fixture,
          spawnSync() {
            fs.writeFileSync(files[0], 'fresh saas')
            fs.writeFileSync(files[1], 'fresh paas')
            if (mode === 'replace') {
              fs.rmSync(manifestPath)
              fs.writeFileSync(manifestPath, '{"replacement":true}')
            } else {
              fs.writeFileSync(manifestPath, '{"changed":true}')
            }
            return { status: 0, signal: null }
          },
        }), /manifest.*changed|identity|hash/i)
        assertOriginalSidebars(files)
        assert.deepEqual(wrapperResidue(fixture.workspace), [])
      } finally {
        fs.rmSync(fixture.workspace, { recursive: true, force: true })
      }
    })
  }
})

test('wrapper successful fresh pair replaces originals and removes quarantine backups', () => {
  const fixture = wrapperFixture()
  const files = writeOriginalSidebars(fixture.workspace)
  try {
    generateGuidesSidebars({
      ...fixture,
      spawnSync() {
        fs.writeFileSync(files[0], 'fresh saas')
        fs.writeFileSync(files[1], 'fresh paas')
        return { status: 0, signal: null }
      },
    })
    assert.equal(fs.readFileSync(files[0], 'utf8'), 'fresh saas')
    assert.equal(fs.readFileSync(files[1], 'utf8'), 'fresh paas')
    assert.deepEqual(wrapperResidue(fixture.workspace), [])
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('wrapper preserves a committed fresh pair when quarantine backup cleanup fails', () => {
  const fixture = wrapperFixture()
  const files = writeOriginalSidebars(fixture.workspace)
  let backupRemovals = 0
  let survivingBackup
  const fsImpl = new Proxy(fs, {
    get(target, property) {
      if (property === 'rmSync') return function (targetPath, options) {
        if (targetPath.includes('.backup-')) {
          backupRemovals += 1
          if (backupRemovals === 2) {
            survivingBackup = targetPath
            throw new Error(`injected wrapper backup cleanup failure: ${targetPath}`)
          }
        }
        return target.rmSync(targetPath, options)
      }
      return target[property]
    },
  })
  try {
    const error = captureThrown(() => generateGuidesSidebars({
      ...fixture,
      fsImpl,
      spawnSync() {
        fs.writeFileSync(files[0], 'fresh saas')
        fs.writeFileSync(files[1], 'fresh paas')
        return { status: 0, signal: null }
      },
    }))
    assert.match(errorText(error), /wrapper backup cleanup failure/)
    assert.match(errorText(error), new RegExp(survivingBackup.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.equal(fs.readFileSync(files[0], 'utf8'), 'fresh saas')
    assert.equal(fs.readFileSync(files[1], 'utf8'), 'fresh paas')
    assert.equal(fs.existsSync(survivingBackup), true)
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('wrapper aggregates child and restore rename failures while preserving the backup', () => {
  const fixture = wrapperFixture()
  const files = writeOriginalSidebars(fixture.workspace)
  let failedBackup
  const fsImpl = new Proxy(fs, {
    get(target, property) {
      if (property === 'renameSync') return function (source, destination) {
        if (source.includes('guides.sidebar.js.backup-') && destination.endsWith('/tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js')) {
          failedBackup = source
          throw new Error(`injected wrapper restore rename failure: ${source} -> ${destination}`)
        }
        return target.renameSync(source, destination)
      }
      return target[property]
    },
  })
  try {
    const error = captureThrown(() => generateGuidesSidebars({
      ...fixture,
      fsImpl,
      spawnSync() {
        fs.writeFileSync(files[0], 'fresh saas')
        fs.writeFileSync(files[1], 'fresh paas')
        return { status: 9, signal: null }
      },
    }))
    assert.equal(error instanceof AggregateError, true, errorText(error))
    assert.match(errorText(error), /status 9/)
    assert.match(errorText(error), /restore rename failure/)
    assert.match(errorText(error), new RegExp(files[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    assert.equal(fs.existsSync(failedBackup), true)
    assert.equal(fs.readFileSync(files[1], 'utf8'), 'original paas')
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('wrapper reports fresh-output cleanup residue with its exact path', () => {
  const fixture = wrapperFixture()
  const files = writeOriginalSidebars(fixture.workspace)
  let cleanupFailureInjected = false
  const fsImpl = new Proxy(fs, {
    get(target, property) {
      if (property === 'rmSync') return function (targetPath, options) {
        if (!cleanupFailureInjected && targetPath.endsWith('/tmp/docs-tooling/en/guides/generated/en/sidebars/guides.sidebar.js')) {
          cleanupFailureInjected = true
          throw new Error(`injected fresh output cleanup failure: ${targetPath}`)
        }
        return target.rmSync(targetPath, options)
      }
      return target[property]
    },
  })
  try {
    const error = captureThrown(() => generateGuidesSidebars({
      ...fixture,
      fsImpl,
      spawnSync() {
        fs.writeFileSync(files[0], 'fresh saas')
        fs.writeFileSync(files[1], 'fresh paas')
        return { status: 6, signal: null }
      },
    }))
    assert.equal(error instanceof AggregateError, true, errorText(error))
    assert.match(errorText(error), /status 6/)
    assert.match(errorText(error), /fresh output cleanup failure/)
    assert.match(errorText(error), new RegExp(files[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('wrapper rejects a replaced output parent and reports recovery debt', () => {
  const fixture = wrapperFixture()
  const files = writeOriginalSidebars(fixture.workspace)
  const generated = path.dirname(files[0])
  const displaced = `${generated}.displaced`
  try {
    const error = captureThrown(() => generateGuidesSidebars({
      ...fixture,
      spawnSync() {
        fs.renameSync(generated, displaced)
        fs.mkdirSync(generated)
        fs.writeFileSync(files[0], 'fresh saas')
        fs.writeFileSync(files[1], 'fresh paas')
        return { status: 0, signal: null }
      },
    }))
    assert.match(errorText(error), /directory.*identity|identity.*directory/i)
    assert.match(errorText(error), /recover|restore|residue|debt/i)
    assert.equal(fs.readFileSync(files[0], 'utf8'), 'fresh saas')
    assert.equal(fs.readFileSync(files[1], 'utf8'), 'original paas')
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('wrapper passes --cloudBundle only on EN when the cloud bundle directory exists and includes cloud-pages in sidebars', () => {
  const cloudBundle = require('../../packages/docs-tooling/src/lark/cloudPageBundle')
  const fixture = wrapperFixture()
  try {
    fs.mkdirSync(path.join(fixture.workspace, cloudBundle.ROOT), { recursive: true })
    let enArgs = null
    generateGuidesSidebars({
      ...fixture,
      site: 'en',
      spawnSync(_bin, args) {
        enArgs = args
        writeSidebarOutputs(fixture.workspace)
        return { status: 0, signal: null }
      },
    })
    assert.equal(enArgs.includes('--cloudBundle'), true)
    assert.equal(enArgs[enArgs.indexOf('--cloudBundle') + 1], cloudBundle.ROOT)

    let zhArgs = null
    const zhOutputs = sidebarOutputs('zh-CN')
    generateGuidesSidebars({
      ...fixture,
      site: 'zh-CN',
      spawnSync(_bin, args) {
        zhArgs = args
        for (const out of zhOutputs.slice(0, 2)) {
          fs.mkdirSync(path.join(fixture.workspace, path.dirname(out)), { recursive: true })
        }
        fs.writeFileSync(path.join(fixture.workspace, zhOutputs[0]), "module.exports = [{type:'category',key:'category:tutorials/tools',label:'工具',items:[]}]\n")
        fs.writeFileSync(path.join(fixture.workspace, zhOutputs[1]), 'module.exports = []\n')
        return { status: 0, signal: null }
      },
    })
    assert.equal(zhArgs.includes('--cloudBundle'), false)
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('LarkDocWriter includes cloud-page entries in EN guides and guides-byoc sidebars using publish[].path and active.json links', async () => {
  const { execFileSync } = require('node:child_process')
  const cloudBundle = require('../../packages/docs-tooling/src/lark/cloudPageBundle')
  const DocScraper = require('../../packages/docs-tooling/src/lark/larkDocScraper')
  const DocWriter = require('../../packages/docs-tooling/src/lark/larkDocWriter')
  const LarkSourceIndex = require('../../packages/docs-tooling/src/lark/larkSourceIndex')
  const { createSourceSnapshot } = require('../../packages/docs-tooling/src/lark/sourceSnapshot')
  const { createRoutingContext } = require('../../packages/docs-tooling/src/lark/sharedPageRouting')

  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-sidebar-writer-'))
  try {
    const git = args => execFileSync('git', ['-C', workspace, ...args], { encoding: 'utf8' }).trim()
    git(['init', '-b', 'master'])
    git(['config', 'user.email', 'test@example.com'])
    git(['config', 'user.name', 'Test'])

    const sourceDir = path.join(workspace, 'packages/docs-tooling/src/lark/meta/sources/guides')
    fs.mkdirSync(sourceDir, { recursive: true })
    const rootToken = 'root-token'
    fs.writeFileSync(path.join(sourceDir, `${rootToken}.json`), JSON.stringify({ node_token: rootToken, children: [] }))
    fs.mkdirSync(path.join(workspace, 'config/guides/en'), { recursive: true })
    fs.writeFileSync(path.join(workspace, 'config/guides/en/Variables.json'), '{}')
    fs.mkdirSync(path.join(workspace, 'cloud-docs/guides/pages/cross-cloud'), { recursive: true })
    fs.writeFileSync(
      path.join(workspace, 'cloud-docs/guides/pages/cross-cloud/page.yaml'),
      'schema_version: 1\npublish:\n  - manual: guides\n    path: get-started/cross-cloud\n  - manual: guides-byoc\n    path: tutorials/development/cross-cloud\n',
    )
    fs.writeFileSync(
      path.join(workspace, 'cloud-docs/guides/pages/cross-cloud/source.md'),
      '---\ntitle: Cross Cloud\nsummary: Cross cloud guide\n---\n\n# Cross Cloud\n\nBody.\n',
    )
    git(['add', '.'])
    git(['commit', '-m', 'init'])
    const sha = git(['rev-parse', 'HEAD'])

    const cloudUrl = 'https://github.com/zilliztech/zdoc/tree/master/cloud-docs/guides/pages/cross-cloud'
    const tables = [{ table_id: 'tbl-dev', name: 'Development' }]
    const records = [{
      record_id: 'rec-cloud',
      base_table_id: 'tbl-dev',
      base_table_name: 'Development',
      base_record_index: 0,
      fields: {
        Docs: { text: 'Cross Cloud', link: cloudUrl },
        Slug: 'cross-cloud',
        Labels: 'Cross Cloud',
        'Placement Type': 'canonical',
        Progress: 'Draft',
      },
    }]
    const routingContext = createRoutingContext({
      site: 'en',
      records,
      tables,
      repositoryRoot: workspace,
      baselineRoot: workspace,
      masterCommit: sha,
      availablePages: [],
    })
    const scraper = new DocScraper(rootToken, 'base:*', 'wiki', sourceDir)
    scraper.records = records
    scraper.base_tables = tables
    scraper.routingContext = routingContext
    const navRoot = scraper.__virtual_source({ nodeToken: rootToken, parentToken: null, title: 'Root', slug: 'root', children: [] })
    scraper.doc_sources = new Map([[rootToken, navRoot]])
    fs.writeFileSync(path.join(sourceDir, `${rootToken}.json`), JSON.stringify(navRoot))
    await scraper.__apply_base_navigation()

    const snapshot = createSourceSnapshot({ manualName: 'guides', buildEnv: 'uat', docSourceDir: sourceDir, baseAppToken: 'app-1', records, routingContext })
    const snapshotPath = path.join(workspace, 'packages/docs-tooling/src/lark/meta/reports/guides-source-snapshot-candidate.json')
    fs.mkdirSync(path.dirname(snapshotPath), { recursive: true })
    fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2))

    const { generateCloudSources } = require('./guides-cloud-sources')
    await generateCloudSources({
      workspace,
      baselineRoot: workspace,
      masterSha: sha,
      devBaselineSha: sha,
      snapshotPath,
      runId: 'sidebar-test',
    })
    const handoff = cloudBundle.loadBundle(path.join(workspace, cloudBundle.ROOT), { masterSha: sha, devBaselineSha: sha })
    const sourceIndex = LarkSourceIndex.load(sourceDir)

    const saasWriter = new DocWriter(rootToken, 'base:*', 'default', sourceDir, null, 'zilliz.saas', true, false, null, null, sourceIndex)
    saasWriter.cloudBundle = handoff
    saasWriter.cloudWorkspace = workspace
    const saasContentRoot = path.join(workspace, 'tmp/docs-tooling/en/guides/content/en/guides')
    const saasOutDir = path.join(saasContentRoot, 'tutorials')
    fs.mkdirSync(saasOutDir, { recursive: true })
    const saasSidebar = await saasWriter.generate_sidebar(saasOutDir, saasContentRoot)
    saasWriter.destroy()

    const byocWriter = new DocWriter(rootToken, 'base:*', 'default', sourceDir, null, 'zilliz.paas', true, false, null, null, sourceIndex)
    byocWriter.cloudBundle = handoff
    byocWriter.cloudWorkspace = workspace
    const byocContentRoot = path.join(workspace, 'tmp/docs-tooling/en/guides-byoc/content/en/byoc')
    const byocOutDir = path.join(byocContentRoot, 'tutorials')
    fs.mkdirSync(byocOutDir, { recursive: true })
    const byocSidebar = await byocWriter.generate_sidebar(byocOutDir, byocContentRoot)
    byocWriter.destroy()

    assert.equal(JSON.stringify(saasSidebar).includes('"get-started/cross-cloud"'), true)
    assert.equal(JSON.stringify(byocSidebar).includes('"tutorials/development/cross-cloud"'), true)
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true })
  }
})

test('manifest open aggregates a read failure with descriptor close failure', () => {
  const fixture = wrapperFixture()
  const { openManifestIdentity } = require('./generate-guides-sidebars')
  const fsImpl = new Proxy(fs, {
    get(target, property) {
      if (property === 'fstatSync') return function () { throw new Error('injected manifest read failure') }
      if (property === 'closeSync') return function () { throw new Error('injected manifest close failure') }
      return target[property]
    },
  })
  try {
    const error = captureThrown(() => openManifestIdentity(fixture.workspace, fixture.mediaManifest, fsImpl))
    assert.equal(error instanceof AggregateError, true)
    assert.match(errorText(error), /manifest read failure/)
    assert.match(errorText(error), /manifest close failure/)
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})

test('manifest verification preserves identity failure when closing its descriptor also fails', () => {
  const fixture = wrapperFixture()
  let closeCalls = 0
  const fsImpl = new Proxy(fs, {
    get(target, property) {
      if (property === 'closeSync') return function (descriptor) {
        closeCalls += 1
        if (closeCalls === 1) throw new Error('injected verification descriptor close failure')
        return target.closeSync(descriptor)
      }
      return target[property]
    },
  })
  try {
    const error = captureThrown(() => generateGuidesSidebars({
      ...fixture,
      fsImpl,
      spawnSync() {
        writeSidebarOutputs(fixture.workspace)
        fs.writeFileSync(path.join(fixture.workspace, fixture.mediaManifest), '{"changed":true}')
        return { status: 0, signal: null }
      },
    }))
    assert.equal(error instanceof AggregateError, true)
    assert.match(errorText(error), /manifest.*changed|identity|hash/i)
    assert.match(errorText(error), /verification descriptor close failure/)
  } finally {
    fs.rmSync(fixture.workspace, { recursive: true, force: true })
  }
})
