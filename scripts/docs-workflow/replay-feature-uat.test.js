'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { claim } = require('./feature-uat/claim')
const { prepare, measure } = require('./feature-uat/observe')
async function observe(input, labels, read) { return measure(prepare(input, labels), read) }
const { origin, visit } = require('./feature-uat/browse')
const { readJson, flags } = require('./feature-uat/inputs')

const sha = '1'.repeat(40)
const image = 'sha256:' + '2'.repeat(64)
const key = 'en:' + sha
const targets = ['limits', 'create'].flatMap(page => ['guides', 'guides-byoc'].map(manual => ({
  page, manual, applies: page !== 'limits' || manual === 'guides', sha256: '4'.repeat(64),
})))
const candidate = {
  id: 'alpha', stage: 'next', site: 'en', master: 'f'.repeat(40), sourceSha: sha, enCommit: 'a'.repeat(40),
  run: 42, artifact: 44, digest: 'sha256:' + '7'.repeat(64), targets,
}
const request = { feature: 'alpha', stage: 'next', run: '42' }
const event = () => structuredClone({ candidate, key, reasons: [], decision: 'would-request-english-uat' })
const held = () => structuredClone({ candidate, key, reasons: ['page-checks-required'], decision: 'hold',
  deployment: { sourceSha: sha, buildNumber: '25', finalDeployedDigest: image } })
const markers = { limits: 'This paragraph is limited', create: 'This paragraph is public' }

function scratch(t) {
  // Some local replay runners put TMPDIR inside the tooling tree. A
  // reservation must always be external, including in that configuration.
  const tmp = fs.realpathSync(os.tmpdir())
  const root = path.resolve(__dirname, '../..')
  const parent = tmp === root || tmp.startsWith(root + path.sep) ? os.homedir() : tmp
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(parent, '.zdoc-feature-uat-')))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('an English claim is scoped to the final site revision, not the feature, job or English commit', t => {
  const dir = scratch(t)
  let calls = 0
  const result = claim(dir, request, () => { calls++; return event() })
  assert.equal(calls, 2)
  assert.deepEqual(result, { decision: 'claimed', key, site: 'en', environment: 'uat', sourceSha: sha })
  const sibling = event()
  sibling.candidate.id = 'beta'
  sibling.candidate.run++
  assert.equal(claim(dir, { ...request, run: '43', feature: 'beta' }, () => sibling).decision, 'hold')
  const files = fs.readdirSync(dir)
  assert.equal(files.length, 1)
  const record = readJson(path.join(dir, files[0]))
  assert.equal(record.key, key)
  assert.equal(record.run, 42)
  assert.equal(record.artifact, 44)
})

test('only one process obtains a claim across a restart and concurrent applicants', async t => {
  const dir = scratch(t)
  const program = 'const [file, dir, request, event] = process.argv.slice(1);' +
    'const value = require(file).claim(dir, JSON.parse(request), () => JSON.parse(event));' +
    'process.stdout.write(value.decision)'
  const run = async () => {
    const proc = spawn(process.execPath, ['-e', program, require.resolve('./feature-uat/claim'),
      dir, JSON.stringify(request), JSON.stringify(event())], { stdio: ['ignore', 'pipe', 'inherit'] })
    let result = ''
    proc.stdout.on('data', value => { result += value })
    const [code] = await once(proc, 'close')
    assert.equal(code, 0)
    return result
  }
  assert.deepEqual((await Promise.all([run(), run(), run(), run()])).sort(), ['claimed', 'hold', 'hold', 'hold'])
  assert.equal(await run(), 'hold')
})

test('holds and mismatched identity cannot claim, and uncertainty after registration never releases the key', t => {
  const dir = scratch(t)
  for (const why of ['duplicate', 'dev-moved', 'master-moved']) {
    const result = claim(dir, request, () => ({ ...event(), decision: 'hold', reasons: [why] }))
    assert.deepEqual(result.reasons, [why])
  }
  for (const changed of [{ id: 'other' }, { site: 'zh-CN' }, { run: 1 }, { stage: 'current' },
    { sourceSha: '0'.repeat(40) }, { sourceSha: '../tmp' }, { targets: [] }]) {
    assert.throws(() => claim(dir, request, () => ({ ...event(), candidate: { ...candidate, ...changed } })))
  }
  assert.throws(() => claim(dir, request, () => ({ ...event(), key: 'en:' + candidate.enCommit })))
  assert.deepEqual(fs.readdirSync(dir), [])
  for (const change of ['drift', 'failure', 'already-claimed']) {
    const ledger = scratch(t)
    let first = true
    assert.throws(() => claim(ledger, request, () => {
      if (first) { first = false; return event() }
      if (change === 'failure') throw new Error('unavailable')
      if (change === 'already-claimed') return { ...event(), decision: 'hold', reasons: ['duplicate'] }
      return { ...event(), candidate: { ...candidate, artifact: 45 } }
    }))
    assert.equal(claim(ledger, request, event).decision, 'hold')
  }
})

test('unsafe storage, a symlink, a partial record or an occupied key cannot become a new claim', t => {
  const dir = scratch(t)
  const link = path.join(scratch(t), 'linked')
  fs.symlinkSync(dir, link)
  assert.throws(() => claim(link, request, event))
  assert.throws(() => claim(process.cwd(), request, event))
  for (const mode of [0o755, 0o300, 0o500]) {
    fs.chmodSync(dir, mode)
    try {
      assert.throws(() => claim(dir, request, event), /outside both checkouts/)
    } finally {
      fs.chmodSync(dir, 0o700)
    }
    assert.deepEqual(fs.readdirSync(dir), [])
  }
  claim(dir, request, event)
  const recorded = path.join(dir, fs.readdirSync(dir)[0])
  fs.truncateSync(recorded)
  assert.equal(claim(dir, request, event).decision, 'hold')
  assert.equal(fs.statSync(recorded).size, 0)
})

test('the browser receives only complete requests that need page checks, never pinned or stale holds', async () => {
  const base = held()
  for (const input of [
    event(), { ...base, reasons: [] }, { ...base, decision: 'manual-confirmation-required' },
    ...['confirm-current-build-in-jenkins', 'deployment-changed', 'dev-moved', 'no-trusted-uat-evidence']
      .map(why => ({ ...base, reasons: [why, ...base.reasons] })),
    { ...base, key: 'en:' + candidate.enCommit }, { ...base, deployment: undefined },
    { ...base, deployment: { ...base.deployment, sourceSha: candidate.enCommit } },
    { ...base, deployment: { ...base.deployment, finalDeployedDigest: 'latest' } },
    { ...base, candidate: { ...candidate, targets: [targets[0], targets[0]] } },
    { ...base, candidate: { ...candidate, targets: [{ ...targets[0], page: '../other' }] } },
  ]) {
    let visited = false
    await assert.rejects(observe(input, markers, async () => { visited = true }))
    assert.equal(visited, false)
  }
  for (const invalid of [{}, { ...markers, other: 'unrelated' }, { ...markers, limits: ' \n' }]) {
    await assert.rejects(observe(base, invalid, async () => 0))
  }
})

test('the same two pages can be promoted and withdrawn, including the filtered manual', async () => {
  for (const stage of ['next', 'current', 'next']) {
    const input = held()
    input.candidate.stage = stage
    const views = await observe(input, markers, async ({ page, manual, view, marker }) => {
      assert.equal(marker, markers[page])
      return Number((view === 'next' || stage === 'current') && (page !== 'limits' || manual !== 'guides-byoc'))
    })
    assert.equal(views.feature, candidate.id)
    assert.equal(views.stage, stage)
    assert.equal(views.buildNumber, '25')
    assert.equal(views.builtDigest, image)
    assert.equal(views.deployedDigest, image)
    assert.equal(views.sourceSha, sha)
    assert.equal(views.checks.length, 8)
    assert.equal(views.checks.filter(row => row.observed === 1).length, stage === 'next' ? 3 : 6)
    assert.ok(views.checks.every(row => row.observed === row.expected))
  }
  const failed = await observe(held(), markers, async () => 2)
  assert.ok(failed.checks.some(row => row.observed !== row.expected))
})

test('origins, duplicate options, symlinks and ambiguous input files fail closed', t => {
  for (const value of ['http://docs.test', 'https://a.test/docs', 'https://user@a.test',
    'https://a.test?view=next', 'javascript:alert(1)', 'file:///tmp/test', 'http://127.0.0.1.example.org']) {
    assert.throws(() => origin(value))
  }
  for (const value of ['https://a.test', 'http://127.0.0.1:4567']) assert.equal(origin(value), value)
  assert.throws(() => flags(['--a', '1', '--a', '2'], ['a', 'b']))
  assert.throws(() => flags(['--a', 'abc', '--prod'], ['a']))
  const parent = scratch(t)
  const file = path.join(parent, 'data.json')
  fs.writeFileSync(file, '{"a":1,"a":2}')
  assert.throws(() => readJson(file))
  fs.writeFileSync(file, '{}')
  fs.symlinkSync(file, file + '.lnk')
  assert.throws(() => readJson(file + '.lnk'))
})

test('the real release checker accepts complete observations and detects leaks and stale builds', async () => {
  const { loadTypeScript } = require('../lib/load-typescript')
  const { inspectUat } = loadTypeScript(path.resolve(__dirname,
    '../../packages/docs-tooling/src/features/adapters/uat.ts'))
  const publication = { candidate, tips: { master: candidate.master, dev: sha }, recheck: async () => {} }
  const deployment = async () => ({
    github: { deploymentId: 22, statusId: 5, botId: 7 },
    record: { site: 'en', sourceRepository: 'zdoc', mode: 'rebuild', environment: 'uat', status: 'succeeded',
      jenkinsBuildIdentity: 'vdc-jenkins/english-uat/25', sourceSha: sha, finalDeployedDigest: image },
  })
  const input = await inspectUat(publication, deployment)
  const views = await observe(input, markers, async row =>
    Number(row.view === 'next' && (row.page !== 'limits' || row.manual === 'guides')))
  const verify = data => inspectUat(publication, deployment, data)
  assert.equal((await verify(views)).decision, 'manual-confirmation-required')
  assert.deepEqual((await verify({ ...views, buildNumber: '26' })).reasons, ['observation-mismatch'])
  assert.deepEqual((await verify({ ...views, checks: views.checks.slice(1) })).reasons, ['missing-page-check'])
  views.checks.find(row => row.expected === 0).observed = 1
  assert.deepEqual((await verify(views)).reasons, ['page-check-failed'])
})

test('explicit pinned diagnostics retain the independent Jenkins hold', async () => {
  const request = held()
  request.reasons.unshift('confirm-current-build-in-jenkins')
  assert.throws(() => prepare(request, markers))
  assert.throws(() => prepare(request, markers, '24'))
  assert.throws(() => prepare(held(), markers, '25'))
  const plan = prepare(request, markers, '25')
  assert.equal(plan.pinned, true)
  assert.equal(prepare(held(), markers).pinned, false)
  request.reasons.push('deployment-changed')
  assert.throws(() => prepare(request, markers, '25'))
})

test('only pinned page diagnostics carry a release writer and exact Jenkins archive identity', async () => {
  const request = held()
  const release = { runId: 321, imageTag: 'release-uat', archiveSha256: 'c'.repeat(64) }
  request.deployment.release = release
  assert.throws(() => prepare(request, markers), /pinned Jenkins build/)
  request.reasons.unshift('confirm-current-build-in-jenkins')
  const views = await measure(prepare(request, markers, '25'), async () => 0)
  assert.deepEqual(views.release, release)
  for (const invalid of [{ runId: 0 }, { imageTag: 'dev-uat' }, { archiveSha256: 'abc' }]) {
    request.deployment.release = { ...release, ...invalid }
    assert.throws(() => prepare(request, markers, '25'))
  }
})

test('rendered checks reject a redirect, wrong site, manual, channel, missing body and client failure', async () => {
  const url = 'https://uat.example/docs/limits'
  const row = { page: 'limits', manual: 'guides', view: 'current', marker: 'New content' }
  const served = '<html lang="en" class="plugin-id-default docs-doc-id-folder/limits"><head>' +
    '<link rel="canonical" href="https://docs.zilliz.com/docs/limits"><title>Page | Cloud | Site</title>' +
    '</head><body><main><article><nav>Home</nav><div class="theme-doc-markdown">' +
    '<header><h1>Page</h1></header><p>Text</p></div><footer>Vote</footer></article></main></body></html>'
  async function sample({ address = url, lang = 'en', status = 200, title = 'Page | Cloud | Site',
    view = 'current', expectedView = 'current', classes = 'plugin-id-default docs-doc-id-folder/limits',
    canonical = 'https://docs.zilliz.com/docs/limits',
    document = served, bodyCount = 1, networkFault,
    text = 'New  \n content. New content.', error = false } = {}) {
    let closed = false
    const page = {
      on: (name, handle) => { if (error && name === 'pageerror') handle() },
      setDefaultTimeout() {},
      goto: async to => { assert.equal(to, url); return { status: () => status, url: () => address, text: async () => document } },
      url: () => address, title: async () => title,
      waitForFunction: async (fn, expected, options) => {
        assert.equal(options.timeout, 20000)
        if (view !== expected) throw new Error('Missing runtime channel')
      },
      locator: selector => {
        if (selector === 'html') return { getAttribute: async attr => attr === 'lang' ? lang : classes }
        if (selector === 'link[rel=canonical]') return { getAttribute: async () => canonical }
        assert.equal(selector, 'html[data-has-hydrated=true] main article > .theme-doc-markdown')
        return {
          count: async () => bodyCount,
          locator: child => {
            if (child === 'h1') return { waitFor: async () => {} }
            assert.equal(child, ':scope > :not(header, h1, nav, footer, script, style):visible')
            return { allInnerTexts: async () => text ? [text] : [] }
          },
        }
      },
    }
    const rejectPrivate = async () => { throw new Error('private-url-and-headers') }
    const context = {
      async routeWebSocket(pattern, handle) {
        if (networkFault === 'socket') await handle({ close: rejectPrivate })
      },
      async route(pattern, handle) {
        if (!networkFault || networkFault === 'socket') return
        const fetch = async () => ({ status: () => 200 })
        await handle({
          request: () => ({ method: () => networkFault === 'abort' ? 'POST' : 'GET',
            url: () => url, isNavigationRequest: () => true }),
          fetch: networkFault === 'fetch' ? rejectPrivate : fetch,
          fulfill: networkFault === 'fulfill' ? rejectPrivate : async () => {},
          abort: rejectPrivate,
        })
      },
      newPage: async () => page, close: () => { closed = true },
    }
    try {
      return await visit({ newContext: async () => context }, 'https://uat.example', { ...row, view: expectedView })
    } finally {
      assert.ok(closed)
    }
  }
  for (const networkFault of ['fetch', 'fulfill', 'abort', 'socket']) {
    await assert.rejects(sample({ networkFault }), { message: 'Unexpected rendered article' })
  }
  assert.equal(await sample(), 2)
  assert.equal(await sample({ view: 'next', expectedView: 'next' }), 2)
  assert.equal(await sample({ text: 'Previous version' }), 0)
  for (const fault of [{ address: url + '?other' }, { lang: 'ja-JP' }, { title: 'Page | BYOC | Site' },
    { document: served.replace('folder/limits', 'folder/create') },
    { bodyCount: 0 }, { bodyCount: 2 },
    { document: served.replace('<p>Text</p>', ''), text: 'Other text' },
    { document: served.replace('theme-doc-markdown', 'placeholder') },
    { document: '<html>empty fallback</html>', text: 'Previous version' },
    { view: 'next' }, { view: 'CURRENT' }, { view: null }, { text: '' }, { error: true }, { status: 404 },
    { canonical: 'https://docs.zilliz.com/docs/create' }, { classes: 'plugin-id-default docs-doc-id-folder/create' },
    { classes: 'plugin-id-default docs-doc-id-other-limits', text: 'No mention' },
    { classes: 'plugin-id-byoc docs-doc-id-folder/limits' },
    { classes: 'plugin-id-default docs-doc-id-limits docs-doc-id-create' }]) await assert.rejects(sample(fault))
})
