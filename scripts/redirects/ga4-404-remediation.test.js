'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  SCHEMA_VERSION,
  buildRunReportRequest,
  fetchPropertyRows,
  loadGa4Report,
  loadLedger,
  loadMapping,
  parseArgs,
  run,
} = require('./ga4-404-remediation.js')

// Tests inject an empty gate-route set: the collector reads the dev branch
// (fixture tests in gate-routes.test.js cover that derivation), while these
// suites exercise the batch contract itself.
const NO_GATE_SOURCES = () => new Set()
const {mapLimit} = require('./pipeline.js')
const {loadReportEntries} = require('./triage-agent.js')

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const RUN_REPORT_URL = 'https://analyticsdata.googleapis.com/v1beta/properties'

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

const SNAPSHOT = {
  schemaVersion: 1,
  source: 'https://docs.zilliz.com/sitemap.xml',
  capturedAt: '2026-11-08',
  refresh: 'curl -s https://docs.zilliz.com/sitemap.xml | grep -o \'<loc>[^<]*</loc>\' | sort -u',
  allowlist: {},
  routes: [
    '/docs/home',
    '/reference/go/go/v2-Vector-HybridSearch',
    '/reference/cli/cli/overview',
  ],
}

const CONF = `server {
    location = /docs/home { return 301 /docs/index; }

    error_page 404 /404.html;
}
`

function writeFixture(dir, name, content) {
  const filePath = path.join(dir, name)
  fs.writeFileSync(filePath, content)
  return filePath
}

function ga4Row(path, country, events, users) {
  return {dimensionValues: [{value: path}, {value: country}], metricValues: [{value: String(events)}, {value: String(users)}]}
}

// A stub fetch that answers both the OAuth token exchange and runReport.
function ga4StubFetch(pages) {
  let call = 0
  return async (url, init = {}) => {
    if (url === TOKEN_URL) return {ok: true, status: 200, json: async () => ({access_token: 'tok'})}
    if (url.startsWith(RUN_REPORT_URL)) {
      call += 1
      return {ok: true, status: 200, json: async () => ({rows: pages[Math.min(call - 1, pages.length - 1)] ?? []})}
    }
    throw new Error(`unexpected fetch: ${url} ${init.method ?? 'GET'}`)
  }
}

// --- argument parsing and request building ---------------------------------------

test('parseArgs reads strict flag pairs plus boolean flags', () => {
  const values = parseArgs(['--credentials', 'sa.json', '--output-dir', 'tmp/out', '--days', '7', '--no-probe', '--write-conf'])
  assert.equal(values.credentials, 'sa.json')
  assert.equal(values['output-dir'], 'tmp/out')
  assert.equal(values.days, '7')
  assert.equal(values['no-probe'], true)
  assert.equal(values['write-conf'], true)
  assert.throws(() => parseArgs(['--unknown', 'x']), /Usage:/)
  assert.throws(() => parseArgs(['--credentials']), /Usage:/)
})

test('buildRunReportRequest targets page_not_found on one host with country and activeUsers', () => {
  const request = buildRunReportRequest({days: 7, host: 'docs.zilliz.com'})
  assert.deepEqual(request.dimensions.map(dimension => dimension.name), ['pagePath', 'country'])
  assert.deepEqual(request.metrics.map(metric => metric.name), ['eventCount', 'activeUsers'])
  assert.equal(request.dateRanges[0].startDate, '6daysAgo')
  const expressions = request.dimensionFilter.andGroup.expressions
  assert.equal(expressions[0].filter.fieldName, 'eventName')
  assert.equal(expressions[0].filter.stringFilter.value, 'page_not_found')
  assert.equal(expressions[1].filter.fieldName, 'hostName')
  assert.equal(expressions[1].filter.stringFilter.value, 'docs.zilliz.com')
  // limit/offset are applied per page at the call site, not in the base request.
  assert.equal(request.limit, undefined)
})

test('fetchPropertyRows paginates until a short page and maps every dimension', async () => {
  const page = Array.from({length: 250}, (_, index) => ga4Row(`/docs/p${index}`, 'United States', 2, 1))
  const fetchImpl = ga4StubFetch([page, [ga4Row('/docs/tail', '(not set)', 3, 0)]])
  const rows = await fetchPropertyRows(fetchImpl, 'tok', '123', {days: 7, host: 'docs.zilliz.com'})
  assert.equal(rows.length, 251)
  assert.deepEqual(rows[0], {path: '/docs/p0', country: 'United States', events: 2, users: 1})
  assert.deepEqual(rows[250], {path: '/docs/tail', country: '(not set)', events: 3, users: 0})

  const failing = async () => ({ok: false, status: 403, text: async () => 'forbidden'})
  await assert.rejects(() => fetchPropertyRows(failing, 'tok', '123', {days: 7, host: 'docs.zilliz.com'}), /runReport for 123 failed: HTTP 403/)
})

// --- input file contracts ----------------------------------------------------------

test('ledger, ga4 report, and mapping loaders enforce schema_version and shape', () => {
  const dir = makeTempDir('ga4-rem-inputs-')
  try {
    const ledgerPath = writeFixture(dir, 'ledger.json', JSON.stringify({schema_version: SCHEMA_VERSION, entries: [{from: '/docs/a', status: 'declined'}]}))
    const ledger = loadLedger(ledgerPath)
    assert.equal(ledger.map.get('/docs/a').status, 'declined')
    assert.equal(loadLedger(undefined).map.size, 0)

    const badLedger = writeFixture(dir, 'bad-ledger.json', JSON.stringify({schema_version: SCHEMA_VERSION, entries: [{from: '/docs/a', status: 'maybe'}]}))
    assert.throws(() => loadLedger(badLedger), /unknown status/)

    const reportPath = writeFixture(dir, 'rows.json', JSON.stringify({schema_version: SCHEMA_VERSION, sites: [{site: 'en', rows: [{path: '/docs/x', country: '', events: 1, users: 1}]}]}))
    const report = loadGa4Report(reportPath)
    assert.equal(report.rows.length, 1)
    assert.throws(() => loadGa4Report(writeFixture(dir, 'no-en.json', JSON.stringify({schema_version: SCHEMA_VERSION, sites: [{site: 'zh-CN', rows: []}]}))), /no en site rows/)

    const mappingPath = writeFixture(dir, 'mapping.json', JSON.stringify({schema_version: SCHEMA_VERSION, mappings: [{from: '/a', to: '/docs/home'}], declined: []}))
    assert.equal(loadMapping(mappingPath).mappings.length, 1)
    assert.throws(() => loadMapping(writeFixture(dir, 'bad-mapping.json', JSON.stringify({schema_version: 2, mappings: []}))), /schema_version/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

// --- run(): direct / triage over replayed GA4 rows ---------------------------------

function replayEnv(dir) {
  const rowsPath = writeFixture(dir, 'ga4-rows.json', JSON.stringify({
    schema_version: SCHEMA_VERSION,
    generated_at: '2026-11-08T00:00:00.000Z',
    days: 7,
    sites: [{
      site: 'en', property_id: '123', host: 'docs.zilliz.com',
      rows: [
        {path: '/reference/go/v2-Vector-HybridSearch', country: 'United States', events: 5, users: 2},
        {path: '/docs/mystery', country: 'United States', events: 2, users: 1},
        {path: '/docs/crawler', country: '(not set)', events: 9, users: 0},
      ],
    }],
  }))
  const confPath = writeFixture(dir, 'nginx.conf', CONF)
  const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
  return {rowsPath, confPath, snapshotPath}
}

test('run() direct mode classifies replayed rows and emits the full artifact set', async () => {
  const dir = makeTempDir('ga4-rem-direct-')
  const outDir = path.join(dir, 'out')
  try {
    const {rowsPath, confPath, snapshotPath} = replayEnv(dir)
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--ga4-report', rowsPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir, '--mode', 'direct', '--no-probe'],
    })
    assert.equal(result.status, 'success')
    assert.deepEqual(result.stats, {rows: 3, paths: 3, candidates: 2, filtered: 1, batch_selected: 2, direct: 1, triage: 1, exempt: 0})

    // rules.conf goes through the shared generator: en rule then ja twin.
    const rulesConf = fs.readFileSync(result.rules_conf_path, 'utf8')
    assert.match(rulesConf, /# GA4 404 remediation \d{4}-\d{2}-\d{2} \(GA4 window 7d ending/)
    assert.match(rulesConf, /    location = \/reference\/go\/v2-Vector-HybridSearch \{ return 301 \/reference\/go\/go\/v2-Vector-HybridSearch; \}/)
    assert.match(rulesConf, /    location = \/ja-JP\/reference\/go\/v2-Vector-HybridSearch \{ return 301 \/ja-JP\/reference\/go\/go\/v2-Vector-HybridSearch; \}/)

    const report = JSON.parse(fs.readFileSync(result.report_path, 'utf8'))
    assert.equal(report.schema_version, SCHEMA_VERSION)
    assert.equal(report.stats.direct, 1)
    assert.equal(report.direct[0].ladder, 'sdk-double-segment')
    assert.equal(report.filtered[0].path, '/docs/crawler')
    assert.match(report.filtered[0].reason, /crawler-only traffic/)
    assert.equal(report.triage[0].path, '/docs/mystery')

    // Producer→consumer contract pin: report.json triage entries carry `path`
    // while the triage comment carries `from`; the propose agent's loader must
    // keep accepting the producer shape or the scheduled proposal job dies on
    // every batch (seen live: run 43551367118).
    assert.deepEqual(loadReportEntries(result.report_path).map(entry => entry.from), ['/docs/mystery'])

    const proposal = fs.readFileSync(result.proposal_path, 'utf8')
    assert.match(proposal, /# GA4 404 remediation proposal/)
    assert.match(proposal, /Deterministic rules: 1/)
    assert.match(proposal, /\/docs\/crawler/)

    const triage = fs.readFileSync(result.triage_path, 'utf8')
    assert.match(triage, /<!-- ga4-404-triage:v1 -->/)
    assert.match(triage, /<!-- ga4-404-triage-data begin/)
    assert.match(triage, /<!-- ga4-404-triage-data end -->/)
    const payload = JSON.parse(triage.match(/```json\n([\s\S]*?)\n```/)[1])
    assert.equal(payload.schema_version, SCHEMA_VERSION)
    assert.equal(payload.entries[0].from, '/docs/mystery')

    // The replay artifact itself was not rewritten on replay.
    assert.equal(result.rows_path, undefined)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('run() direct mode fetches live GA4 data when credentials are provided', async () => {
  const dir = makeTempDir('ga4-rem-live-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    // The JWT exchange signs the service-account key, so the fixture needs a
    // real RSA private key (same trick as scripts/ga4-search-404-report.test.js).
    const {privateKey} = require('node:crypto').generateKeyPairSync('rsa', {modulusLength: 2048})
    const credentialsPath = writeFixture(dir, 'sa.json', JSON.stringify({client_email: 'sa@example.iam.gserviceaccount.com', private_key: privateKey.export({type: 'pkcs8', format: 'pem'}).toString()}))
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, fetchImpl: ga4StubFetch([[ga4Row('/reference/go/v2-Vector-HybridSearch', 'United States', 5, 2)]]),
      env: {GA4_PROPERTY_ID_EN: '123'},
      argv: ['--credentials', credentialsPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir, '--no-probe'],
    })
    assert.equal(result.stats.rows, 1)
    assert.equal(result.stats.direct, 1)
    // Live mode persists the raw rows so the next run can replay them.
    const rows = JSON.parse(fs.readFileSync(result.rows_path, 'utf8'))
    assert.equal(rows.sites[0].site, 'en')
    assert.equal(rows.sites[0].rows.length, 1)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('run() triage mode emits only the triage block and the report', async () => {
  const dir = makeTempDir('ga4-rem-triage-')
  const outDir = path.join(dir, 'out')
  try {
    const {rowsPath, confPath, snapshotPath} = replayEnv(dir)
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--ga4-report', rowsPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir, '--mode', 'triage', '--no-probe'],
    })
    assert.ok(result.triage_path)
    assert.equal(result.rules_conf_path, undefined)
    assert.equal(result.proposal_path, undefined)
    assert.ok(fs.existsSync(result.report_path))
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('run() refuses direct/triage runs without GA4 input and rejects conflicting inputs', async () => {
  const dir = makeTempDir('ga4-rem-guard-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    await assert.rejects(() => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--output-dir', outDir, '--conf', confPath, '--snapshot', snapshotPath]}), /--credentials \(live\) or --ga4-report \(replay\)/)
    const {rowsPath} = replayEnv(dir)
    await assert.rejects(() => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--ga4-report', rowsPath, '--credentials', 'sa.json', '--output-dir', outDir, '--no-probe']}), /mutually exclusive/)
    await assert.rejects(() => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--output-dir', outDir, '--mode', 'bogus']}), /--mode must be one of/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('run() --write-conf splices the generated block into a copy of the conf', async () => {
  const dir = makeTempDir('ga4-rem-writeconf-')
  const outDir = path.join(dir, 'out')
  try {
    const {rowsPath} = replayEnv(dir)
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--ga4-report', rowsPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir, '--no-probe', '--write-conf'],
    })
    const conf = fs.readFileSync(confPath, 'utf8')
    const batchStart = conf.indexOf('# GA4 404 remediation')
    const anchorIndex = conf.indexOf('error_page 404 /404.html;')
    assert.ok(batchStart > -1 && batchStart < anchorIndex)
    assert.match(conf, /location = \/reference\/go\/v2-Vector-HybridSearch \{ return 301 \/reference\/go\/go\/v2-Vector-HybridSearch; \}\n    location = \/ja-JP\/reference\/go\/v2-Vector-HybridSearch/)
    assert.match(conf, /v2-Vector-HybridSearch; \}\n\n    error_page 404 \/404\.html;/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

// --- run(): apply -----------------------------------------------------------------

test('run() apply mode validates the mapping through the same generator and emits the ledger', async () => {
  const dir = makeTempDir('ga4-rem-apply-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    const ledgerPath = writeFixture(dir, 'ledger.json', JSON.stringify({schema_version: SCHEMA_VERSION, entries: [{from: '/docs/prior', status: 'denylist'}]}))
    const mappingPath = writeFixture(dir, 'mapping.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/manual', to: '/docs/home', note: 'renamed guide'}],
      declined: [{from: '/docs/mystery', note: 'one-off external link'}],
      denylist: [{from: '/docs/spam', note: 'never redirect'}],
    }))
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', mappingPath, '--ledger', ledgerPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir],
    })
    assert.equal(result.rules, 1)
    const rulesConf = fs.readFileSync(result.rules_conf_path, 'utf8')
    assert.match(rulesConf, /location = \/docs\/manual \{ return 301 \/docs\/home; \}/)
    assert.match(rulesConf, /location = \/ja-JP\/docs\/manual \{ return 301 \/ja-JP\/docs\/home; \}/)
    const ledger = JSON.parse(fs.readFileSync(result.ledger_path, 'utf8'))
    assert.equal(ledger.entries.length, 4)
    assert.ok(ledger.entries.some(entry => entry.from === '/docs/manual' && entry.status === 'fixed' && entry.to === '/docs/home'))
    assert.ok(ledger.entries.some(entry => entry.from === '/docs/prior' && entry.status === 'denylist'))
    assert.ok(ledger.entries.some(entry => entry.from === '/docs/mystery' && entry.status === 'declined'))
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('run() apply mode refuses a mapping whose source sits on a gate route', async () => {
  // zdoc-release #172: a redirect for a NEXT-channel page collides with the
  // runtime gate's 404 location and nginx refuses to start. The generator
  // must reject the batch before anything is written.
  const dir = makeTempDir('ga4-rem-gate-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    const ledgerPath = writeFixture(dir, 'ledger.json', JSON.stringify({schema_version: SCHEMA_VERSION, entries: []}))
    const mappingPath = writeFixture(dir, 'mapping.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/staged-page', to: '/docs/home', note: 'wrongly redirected staged page'}],
    }))
    await assert.rejects(
      run({
        collectGateSourcesImpl: () => new Set(['/docs/staged-page', '/docs/staged-page/', '/ja-JP/docs/staged-page', '/ja-JP/docs/staged-page/']),
        argv: ['--mode', 'apply', '--mapping', mappingPath, '--ledger', ledgerPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir],
      }),
      /source sits on a release-channel gate route/,
    )
    // Nothing was written: no output ledger, and the conf is untouched.
    assert.equal(fs.existsSync(path.join(outDir, 'ledger.json')), false)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('run() apply mode accepts a triage reply file through the same generator', async () => {
  const dir = makeTempDir('ga4-rem-replyfile-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    const replyPath = writeFixture(dir, 'comment.md', [
      'Human preamble.',
      '<!-- ga4-404-reply-data begin; the JSON between these markers is the machine-readable protocol -->',
      '```json',
      JSON.stringify({schema_version: SCHEMA_VERSION, mappings: [{from: '/docs/manual', to: '/docs/home'}]}),
      '```',
      '<!-- ga4-404-reply-data end -->',
      'Trailing prose.',
    ].join('\n'))
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--reply-file', replyPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir],
    })
    assert.equal(result.rules, 1)
    assert.match(fs.readFileSync(result.rules_conf_path, 'utf8'), /location = \/docs\/manual \{ return 301 \/docs\/home; \}/)
    // Malformed replies are rejected with the parser's reason, fail-closed.
    const badReply = writeFixture(dir, 'bad-comment.md', 'a plain comment with no reply block')
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--reply-file', badReply, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /reply rejected: no ga4-404-reply-data block found/,
    )
    // --mapping and --reply-file are mutually exclusive.
    const otherMapping = writeFixture(dir, 'other-mapping.json', JSON.stringify({schema_version: SCHEMA_VERSION, mappings: [{from: '/docs/second', to: '/docs/home'}]}))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', otherMapping, '--reply-file', replyPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /mutually exclusive/,
    )
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('run() apply mode refuses to flip a recorded ledger decision but stays retry-idempotent', async () => {
  const dir = makeTempDir('ga4-rem-ledgergate-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    const ledgerPath = writeFixture(dir, 'ledger.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      entries: [
        {from: '/docs/fixed-path', status: 'fixed', to: '/docs/home', decided_at: '2026-11-01T00:00:00.000Z'},
        {from: '/docs/declined-path', status: 'declined', decided_at: '2026-11-01T00:00:00.000Z'},
      ],
    }))
    // Re-submitting the identical fixed decision is an idempotent retry...
    const retryPath = writeFixture(dir, 'retry.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/fixed-path', to: '/docs/home'}],
    }))
    const retry = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', retryPath, '--ledger', ledgerPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]})
    assert.equal(retry.rules, 1)
    // ...but flipping the target or the status is rejected fail-closed.
    const flipPath = writeFixture(dir, 'flip.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/fixed-path', to: '/reference/cli/cli/overview'}],
    }))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', flipPath, '--ledger', ledgerPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /path already decided in the ledger \(status fixed, to \/docs\/home\): \/docs\/fixed-path/,
    )
    const denylistPath = writeFixture(dir, 'denylist.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/declined-path', to: '/docs/home'}],
    }))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', denylistPath, '--ledger', ledgerPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /path already decided in the ledger \(status declined\): \/docs\/declined-path/,
    )
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('mapLimit caps in-flight workers and resolves in item order', async () => {
  let startedCount = 0
  let peak = 0
  const parked = new Map() // item -> resolve gate
  const tick = () => new Promise(resolve => setImmediate(resolve))
  const work = mapLimit(['a', 'b', 'c', 'd'], 2, async item => {
    startedCount += 1
    peak = Math.max(peak, startedCount)
    await new Promise(resolve => parked.set(item, resolve))
    startedCount -= 1
    return item.toUpperCase()
  })
  const release = item => {
    parked.get(item)()
    parked.delete(item)
  }
  // Two lanes start and then park on their gates; the remaining items wait.
  await tick()
  await tick()
  assert.equal(startedCount, 2)
  assert.deepEqual([...parked.keys()].sort(), ['a', 'b'])
  await tick()
  assert.equal(startedCount, 2, 'mapLimit must not exceed the concurrency cap')
  release('b') // lane 2 finishes 'b' and immediately picks up 'c'
  await tick()
  await tick()
  assert.equal(startedCount, 2, 'a finished lane immediately picks up the next item')
  assert.deepEqual([...parked.keys()].sort(), ['a', 'c'])
  release('a') // lane 1 finishes 'a' and picks up 'd'
  await tick()
  await tick()
  assert.deepEqual([...parked.keys()].sort(), ['c', 'd'])
  release('c')
  release('d')
  const results = await work
  assert.deepEqual(results, ['A', 'B', 'C', 'D'], 'results restore the original item order')
  assert.equal(peak, 2)
  await assert.rejects(() => mapLimit([1], 0, async () => 1), /positive integer/)
})

test('run() apply mode refuses empty replies, denylisted probe paths, and never touches the conf for ledger-only replies', async () => {
  const dir = makeTempDir('ga4-rem-applyguard2-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    // Empty decisions: rejected with an actionable reason.
    const emptyPath = writeFixture(dir, 'empty.json', JSON.stringify({schema_version: SCHEMA_VERSION, mappings: [], declined: [], denylist: []}))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', emptyPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /contains no decisions/,
    )
    // Watchdog e2e probe paths can never receive a rule through any entry point.
    const probePath = writeFixture(dir, 'probe.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/ga4-e2e-test-404', to: '/docs/home'}],
    }))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', probePath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /source is on the remediation denylist \(watchdog probe path\): \/docs\/ga4-e2e-test-404/,
    )
    // A declined-only reply updates the ledger and leaves the conf untouched
    // even with --write-conf.
    const declinedOnly = writeFixture(dir, 'declined.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      declined: [{from: '/docs/one-off', note: 'typo'}],
    }))
    const confBefore = fs.readFileSync(confPath, 'utf8')
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', declinedOnly, '--ledger', writeFixture(dir, 'ledger.json', JSON.stringify({schema_version: SCHEMA_VERSION, entries: []})), '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir, '--write-conf']})
    assert.equal(result.rules, 0)
    assert.equal(fs.readFileSync(confPath, 'utf8'), confBefore)
    assert.ok(fs.readFileSync(result.ledger_path, 'utf8').includes('"declined"'))
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('run() apply mode requires --mapping and merges ledger decisions idempotently', async () => {
  const dir = makeTempDir('ga4-rem-applyguard-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /apply mode requires --mapping/,
    )

    const mappingPath = writeFixture(dir, 'mapping.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/manual', to: '/docs/home'}],
    }))
    const base = ['--mode', 'apply', '--mapping', mappingPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]
    await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: base, nowMs: 1_700_000_000_000})
    await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: base, nowMs: 1_700_000_100_000})
    const ledger = JSON.parse(fs.readFileSync(path.join(outDir, 'ledger.json'), 'utf8'))
    const manualEntries = ledger.entries.filter(entry => entry.from === '/docs/manual')
    assert.equal(manualEntries.length, 1, 're-applying the same mapping must update, not duplicate')
    assert.equal(manualEntries[0].decided_at, new Date(1_700_000_100_000).toISOString())
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('run() apply mode rejects mappings that violate the conf contract', async () => {
  const dir = makeTempDir('ga4-rem-applybad-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    // Duplicate source: /docs/home already has an exact rule in CONF.
    const mappingPath = writeFixture(dir, 'mapping.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/home', to: '/reference/cli/cli/overview'}],
    }))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', mappingPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /source already has an exact rule in the conf: \/docs\/home/,
    )
    // Unresolved target.
    const badTargetPath = writeFixture(dir, 'mapping-bad-target.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/manual', to: '/docs/does-not-exist'}],
    }))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', badTargetPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /unresolved target for \/docs\/manual/,
    )
    // GA4 inputs are meaningless in apply mode.
    await assert.rejects(() => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--credentials', 'sa.json', '--output-dir', outDir]}), /does not take GA4 inputs/)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

// --- apply mode --site (the product-doc-links loop's multi-site dialect) --------

const ZH_SNAPSHOT = {
  schemaVersion: 1,
  source: 'https://docs.zilliz.com.cn/sitemap.xml',
  capturedAt: '2026-11-23',
  refresh: 'curl',
  allowlist: {},
  routes: ['/docs/live-zh'],
}

const ZH_CONF = `server {
    error_page 404 /404.html;
}
`

test('apply --site zh-CN derives no twin and records site-tagged ledger entries', async () => {
  const dir = makeTempDir('ga4-rem-zhapply-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'zh.conf', ZH_CONF)
    const snapshotPath = writeFixture(dir, 'zh-snapshot.json', JSON.stringify(ZH_SNAPSHOT))
    const ledgerPath = writeFixture(dir, 'ledger.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      entries: [{from: '/docs/byoc/configure-vpc', site: 'zh-CN', status: 'denylist', note: 'intl-only', decided_at: '2026-11-23T00:00:00.000Z'}],
    }))
    const mappingPath = writeFixture(dir, 'mapping.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/retired-zh', to: '/docs/live-zh'}],
    }))
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--site', 'zh-CN', '--mapping', mappingPath, '--ledger', ledgerPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir, '--write-conf'],
    })
    assert.equal(result.rules, 1)
    const rulesConf = fs.readFileSync(result.rules_conf_path, 'utf8')
    assert.match(rulesConf, /location = \/docs\/retired-zh \{ return 301 \/docs\/live-zh; \}/)
    assert.doesNotMatch(rulesConf, /ja-JP/)
    // The zh conf gains the rule; the ledger keeps the seeded entry and adds
    // the site-tagged fixed decision.
    assert.match(fs.readFileSync(confPath, 'utf8'), /location = \/docs\/retired-zh \{ return 301 \/docs\/live-zh; \}/)
    const ledger = JSON.parse(fs.readFileSync(result.ledger_path, 'utf8'))
    const fixed = ledger.entries.find(entry => entry.from === '/docs/retired-zh')
    assert.equal(fixed.site, 'zh-CN')
    assert.equal(fixed.status, 'fixed')
    assert.ok(ledger.entries.some(entry => entry.from === '/docs/byoc/configure-vpc' && entry.site === 'zh-CN'))
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('apply --site zh-CN retry with the identical decision stays idempotent', async () => {
  const dir = makeTempDir('ga4-rem-zhretry-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'zh.conf', ZH_CONF)
    const snapshotPath = writeFixture(dir, 'zh-snapshot.json', JSON.stringify(ZH_SNAPSHOT))
    const ledgerPath = writeFixture(dir, 'ledger.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      entries: [{from: '/docs/retired-zh', site: 'zh-CN', status: 'fixed', to: '/docs/live-zh', decided_at: '2026-11-01T00:00:00.000Z'}],
    }))
    const mappingPath = writeFixture(dir, 'mapping.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/retired-zh', to: '/docs/live-zh'}],
    }))
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--site', 'zh-CN', '--mapping', mappingPath, '--ledger', ledgerPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir],
    })
    const ledger = JSON.parse(fs.readFileSync(result.ledger_path, 'utf8'))
    assert.equal(ledger.entries.filter(entry => entry.from === '/docs/retired-zh').length, 1)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('apply --site zh-CN requires an explicit conf and snapshot pairing', async () => {
  await assert.rejects(
    () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--site', 'zh-CN', '--output-dir', '/tmp/ga4-zh-pairing-out']}),
    /requires explicit --conf and --snapshot/,
  )
})

test('apply without --site keeps the GA4 ledger dialect byte-identical', async () => {
  const dir = makeTempDir('ga4-rem-legacyapply-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    const mappingPath = writeFixture(dir, 'mapping.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/manual', to: '/docs/home'}],
    }))
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', mappingPath, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir],
    })
    const ledger = JSON.parse(fs.readFileSync(result.ledger_path, 'utf8'))
    for (const entry of ledger.entries) {
      assert.equal(entry.site, undefined, 'the GA4 ledger must stay siteless')
      assert.ok(!ledger.entries.some(candidate => candidate.from === entry.from && candidate.site))
    }
    const enTagged = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--site', 'en', '--mapping', writeFixture(dir, 'mapping2.json', JSON.stringify({schema_version: SCHEMA_VERSION, mappings: [{from: '/docs/other', to: '/docs/home'}]})), '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', path.join(dir, 'out2')],
    })
    const enLedger = JSON.parse(fs.readFileSync(enTagged.ledger_path, 'utf8'))
    assert.ok(enLedger.entries.some(entry => entry.from === '/docs/other' && entry.site === 'en'))
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('apply refuses a ledger dialect mismatch instead of writing unreadable keys', async () => {
  const dir = makeTempDir('ga4-rem-dialect-')
  const outDir = path.join(dir, 'out')
  try {
    const confPath = writeFixture(dir, 'nginx.conf', CONF)
    const snapshotPath = writeFixture(dir, 'snapshot.json', JSON.stringify(SNAPSHOT))
    // A site-tagged ledger under the untagged GA4 dialect: the decision keys
    // would be unreadable to every lane lookup.
    const taggedLedger = writeFixture(dir, 'ledger-tagged.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      entries: [{from: '/docs/x', site: 'zh-CN', status: 'declined', decided_at: '2026-11-23T00:00:00.000Z'}],
    }))
    const mappingPath = writeFixture(dir, 'mapping.json', JSON.stringify({schema_version: SCHEMA_VERSION, declined: [{from: '/docs/y'}]}))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--mapping', mappingPath, '--ledger', taggedLedger, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /pass --site en\|zh-CN to match it/,
    )
    // The untagged GA4 dialect under an explicit --site: the inverse mismatch.
    const untaggedLedger = writeFixture(dir, 'ledger-untagged.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      entries: [{from: '/docs/prior', status: 'denylist'}],
    }))
    await assert.rejects(
      () => run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--site', 'en', '--mapping', mappingPath, '--ledger', untaggedLedger, '--conf', confPath, '--snapshot', snapshotPath, '--output-dir', outDir]}),
      /requires a site-tagged ledger/,
    )
    // Cross-lane decisions stay independent: a zh decision does not collide
    // with a recorded en decision for the same path.
    const multiLedger = writeFixture(dir, 'ledger-multi.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      entries: [{from: '/docs/both', site: 'en', status: 'fixed', to: '/docs/home', decided_at: '2026-11-01T00:00:00.000Z'}],
    }))
    const zhMapping = writeFixture(dir, 'zh-mapping.json', JSON.stringify({
      schema_version: SCHEMA_VERSION,
      mappings: [{from: '/docs/both', to: '/docs/home'}],
    }))
    const zhSnapshot = writeFixture(dir, 'zh-snapshot.json', JSON.stringify({schemaVersion: 1, source: '', capturedAt: '', refresh: '', allowlist: {}, routes: ['/docs/home']}))
    const zhConf = writeFixture(dir, 'zh.conf', ZH_CONF)
    const result = await run({collectGateSourcesImpl: NO_GATE_SOURCES, argv: ['--mode', 'apply', '--site', 'zh-CN', '--mapping', zhMapping, '--ledger', multiLedger, '--conf', zhConf, '--snapshot', zhSnapshot, '--output-dir', outDir],
    })
    const ledger = JSON.parse(fs.readFileSync(result.ledger_path, 'utf8'))
    assert.ok(ledger.entries.some(entry => entry.site === 'en' && entry.from === '/docs/both'))
    assert.ok(ledger.entries.some(entry => entry.site === 'zh-CN' && entry.from === '/docs/both'))
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})
