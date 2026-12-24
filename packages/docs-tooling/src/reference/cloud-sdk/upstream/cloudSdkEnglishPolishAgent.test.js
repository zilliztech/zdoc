'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {loadLaneConfig, laneConfigPath} = require('../../common/upstream/lane-config')
const {sha256Text} = require('../cloudSdkFragments')
const {
  ENGLISH_POLISH_STAGE,
  parseEnglishPolishResponse,
  renderEnglishPolishReportMarkdown,
  renderEnglishPolishSection,
  resolveEnglishPolishSettings,
  runEnglishPolishStage,
} = require('./cloudSdkEnglishPolishAgent')
const {buildEnglishPolishCandidates} = require('./cloudSdkEnglishPolishCandidates')
const {loadEnglishProposals, promoteEnglishProposals, writeEnglishProposalDocument} = require('./cloudSdkEnglishProposals')
const {validateEnglishPolishDecision, validateEnglishPolishText} = require('./cloudSdkEnglishPolishValidator')
const {META_DIR, copyMeta} = require('./fixtures/minimalSdkFixture')

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

function stagedFixture(prefix = 'cloud-sdk-polish-') {
  const root = tempDir(prefix)
  const metaDir = path.join(root, 'meta')
  copyMeta(metaDir)
  return {root, metaDir}
}

function treeDigest(root) {
  const entries = {}
  const walk = (directory, relative = '') => {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
      const childRelative = relative ? `${relative}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(path.join(directory, entry.name), childRelative)
      else entries[childRelative] = sha256Text(fs.readFileSync(path.join(directory, entry.name)))
    }
  }
  walk(root)
  return entries
}

function jsonlLine(decision) {
  return `${JSON.stringify(decision)}\n`
}

function validDecisionFor(candidate, text = `Curated ${candidate.kind}: ${candidate.seedText}`) {
  return {
    id: candidate.id,
    kind: candidate.kind,
    sourceHash: candidate.sourceHash,
    text,
    evidence: [{source: 'identity'}],
    confidence: 0.9,
    reason: 'grounded rewrite from candidate facts',
  }
}

function fakeClient({calls = [], decide = null} = {}) {
  return {
    model: 'fake-polish-model',
    async decide({user}) {
      calls.push(user)
      if (decide) return decide({user})
      const payload = JSON.parse(user)
      return JSON.stringify({decisions: payload.items.map(item => validDecisionFor(item))})
    },
  }
}

test('cloud-sdk lane config declares the English polish stage/curation defaults and default off', () => {
  const config = loadLaneConfig(laneConfigPath('cloud-sdk'), {expectedId: 'cloud-sdk'})
  const stage = config.agent.stages.find(entry => entry.id === 'english-polish')
  assert.ok(stage)
  assert.equal(stage.mode_var, 'CLOUD_SDK_ENGLISH_POLISH_MODE')
  assert.equal(stage.limits_var, 'CLOUD_SDK_ENGLISH_POLISH_MAX_ITEMS')
  assert.equal(config.curation.english.stage, 'english-polish')
  assert.equal(config.curation.english.workflow, 'cloud-sdk-english-curation.yml')
  assert.equal(config.curation.english.mode, 'off')
  assert.equal(config.curation.english.candidate_set, 'new-or-changed')
  assert.equal(config.curation.english.proposal_overlay.file.endsWith('meta/i18n/en.proposals.json'), true)
  const settings = resolveEnglishPolishSettings({env: {}})
  assert.equal(settings.mode, 'off')
  assert.equal(settings.candidateSet, 'new-or-changed')
  assert.deepEqual(settings.paths, [])
  const envSettings = resolveEnglishPolishSettings({
    env: {
      CLOUD_SDK_ENGLISH_POLISH_MODE: 'proposals',
      CLOUD_SDK_ENGLISH_POLISH_MAX_ITEMS: '7',
      CLOUD_SDK_ENGLISH_POLISH_CANDIDATE_SET: 'backfill',
      CLOUD_SDK_ENGLISH_POLISH_PATHS: 'notebooks,/cloud-sdk/services/acl',
    },
  })
  assert.equal(envSettings.mode, 'proposals')
  assert.equal(envSettings.limits.maxItems, 7)
  assert.equal(envSettings.candidateSet, 'backfill')
  assert.deepEqual(envSettings.paths, ['notebooks', '/cloud-sdk/services/acl'])
  assert.throws(() => resolveEnglishPolishSettings({env: {CLOUD_SDK_ENGLISH_POLISH_MODE: 'always'}}), /MODE_INVALID|AGENT_SCOPE_MODE_INVALID/)
  assert.throws(() => resolveEnglishPolishSettings({env: {}, candidateSet: 'everything'}), /CLOUD_SDK_ENGLISH_POLISH_SELECTION_INVALID/)
  assert.throws(() => resolveEnglishPolishSettings({env: {}, paths: ['bad path!']}), /CLOUD_SDK_ENGLISH_POLISH_PATHS_INVALID/)
})

test('candidates cover summaries, hub/method docstrings and visible params; never examples/titles/plumbing', () => {
  const built = buildEnglishPolishCandidates({metaDir: META_DIR})
  const ids = built.candidates.map(candidate => candidate.id)
  assert.ok(ids.includes('summary:/cloud-sdk'))
  assert.ok(ids.includes('summary:/cloud-sdk/services/notebooks'))
  assert.ok(ids.includes('summary:/cloud-sdk/services/notebooks/clone'))
  assert.ok(ids.includes('docstring:notebooks'))
  assert.ok(ids.includes('docstring:notebooks#clone'))
  assert.ok(ids.includes('param:notebooks#clone.folder_id'))
  assert.equal(ids.some(id => id.includes('example') || id.includes('title')), false)
  assert.equal(ids.includes('param:notebooks#clone.extra_query'), false, 'plumbing params are never candidates')
  assert.equal(ids.some(id => id === 'docstring:index'), false, 'landing docstrings are generator-owned')
  const clone = built.candidateById.get('docstring:notebooks#clone')
  assert.equal(clone.kind, 'docstring')
  assert.equal(clone.sourceHash, sha256Text(clone.seedText))
  assert.equal(clone.origin, 'uncovered')
  assert.match(clone.facts.method.signature, /clone\(/)
  assert.equal(JSON.stringify(clone).includes('from zilliz_sdk'), false, 'examples are never sent to the model')
  const param = built.candidateById.get('param:notebooks#clone.folder_id')
  assert.equal(param.param, 'folder_id')
  assert.equal(param.method, 'clone')

  const targetIds = ['summary:/cloud-sdk/services/notebooks', 'docstring:notebooks#clone', 'param:notebooks#clone.folder_id']
  const selected = buildEnglishPolishCandidates({metaDir: META_DIR, paths: targetIds.join(',')})
  assert.deepEqual(selected.candidates.map(item => item.id).sort(), targetIds.sort())
  assert.throws(() => buildEnglishPolishCandidates({metaDir: META_DIR, paths: ['param:../secret']}), /PATHS_INVALID/)
  const pinned = buildEnglishPolishCandidates({metaDir: META_DIR, paths: ['notebooks#clone']})
  assert.ok(pinned.candidates.length > 0)
  assert.ok(pinned.candidates.every(candidate => candidate.identity === 'notebooks#clone'))
  const client = buildEnglishPolishCandidates({metaDir: META_DIR, paths: ['notebooks']})
  assert.ok(client.candidates.some(candidate => candidate.kind === 'summary' && candidate.identity === 'notebooks'))
  assert.ok(client.candidates.some(candidate => candidate.identity === 'notebooks#clone'))
  assert.equal(client.candidates.some(candidate => candidate.identity.startsWith('acl')), false)
  assert.throws(() => buildEnglishPolishCandidates({metaDir: META_DIR, paths: ['../secret']}), /PATHS_INVALID/)
})

test('candidate origin distinguishes unreviewed, reviewed (backfill only) and stale reviewed sources', () => {
  const {root, metaDir} = stagedFixture()
  try {
    const pages = require('../cloudSdkFragments').loadPages(metaDir).pages
    const hub = pages.find(page => page.slug === '/cloud-sdk/services/notebooks')
    const reviewedOverlay = {
      schemaVersion: '1.0',
      locale: 'en',
      summaries: {
        [hub.slug]: {text: 'Reviewed notebook summary.', sourceHash: sha256Text(hub.summary), provenance: 'reviewed'},
      },
    }
    fs.mkdirSync(path.join(metaDir, 'i18n'), {recursive: true})
    fs.writeFileSync(path.join(metaDir, 'i18n', 'en.json'), `${JSON.stringify(reviewedOverlay, null, 2)}\n`)
    const fresh = buildEnglishPolishCandidates({metaDir, selection: 'new-or-changed'})
    assert.equal(fresh.candidateById.has(`summary:${hub.slug}`), false, 'reviewed summaries are excluded from new-or-changed')
    const backfill = buildEnglishPolishCandidates({metaDir, selection: 'backfill'})
    const candidate = backfill.candidateById.get(`summary:${hub.slug}`)
    assert.equal(candidate.origin, 'reviewed')
    assert.equal(candidate.reviewedText, 'Reviewed notebook summary.')
    // A stale reviewed entry (source changed) is offered as a changed candidate.
    reviewedOverlay.summaries[hub.slug].sourceHash = '0'.repeat(64)
    fs.writeFileSync(path.join(metaDir, 'i18n', 'en.json'), `${JSON.stringify(reviewedOverlay, null, 2)}\n`)
    const stale = buildEnglishPolishCandidates({metaDir, selection: 'new-or-changed'})
    const changed = stale.candidateById.get(`summary:${hub.slug}`)
    assert.equal(changed.origin, 'changed')
    assert.equal(changed.reviewedText, 'Reviewed notebook summary.')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('off is the default: no client calls, no reads/writes and no artifacts', async () => {
  const {root, metaDir} = stagedFixture()
  try {
    const before = treeDigest(metaDir)
    const artifactDir = tempDir('cloud-sdk-polish-off-')
    let calls = 0
    const result = await runEnglishPolishStage({
      stagedMeta: metaDir,
      committedMeta: metaDir,
      env: {},
      client: {model: 'must-not-call', decide() { calls += 1; throw new Error('must not call') }},
      artifactDir,
    })
    assert.equal(result.mode, 'off')
    assert.equal(result.report, null)
    assert.equal(calls, 0)
    assert.deepEqual(treeDigest(metaDir), before)
    assert.deepEqual(fs.readdirSync(artifactDir), [])
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('proposals mode makes no tree writes and lists proposals/pending; proposals are never reviewed', async () => {
  const {root, metaDir} = stagedFixture()
  try {
    const before = treeDigest(metaDir)
    const artifactDir = tempDir('cloud-sdk-polish-proposals-')
    const calls = []
    const result = await runEnglishPolishStage({
      stagedMeta: metaDir,
      committedMeta: metaDir,
      env: {CLOUD_SDK_ENGLISH_POLISH_MODE: 'proposals'},
      paths: ['notebooks#clone'],
      client: fakeClient({calls}),
      artifactDir,
    })
    assert.equal(result.mode, 'proposals')
    assert.equal(result.report.status, 'proposals')
    assert.equal(calls.length, 1)
    assert.equal(result.report.counts.accepted > 0, true)
    assert.equal(result.report.counts.applied, 0)
    assert.equal(result.proposalOverlayPath, null)
    assert.equal(result.decisionStore, null)
    assert.deepEqual(treeDigest(metaDir), before, 'proposals mode never writes the staged tree')
    assert.equal(fs.existsSync(path.join(metaDir, 'i18n', 'en.proposals.json')), false)
    const files = fs.readdirSync(artifactDir).sort()
    assert.deepEqual(files, ['agent-candidates.json', 'agent-decisions.jsonl', 'agent-report.json', 'english-polish.proposals.json'])
    const reportJson = JSON.parse(fs.readFileSync(path.join(artifactDir, 'agent-report.json'), 'utf8'))
    assert.equal(reportJson.mode, 'proposals')
    assert.equal(JSON.stringify(reportJson).includes('"reviewed"'), false)
    const markdown = renderEnglishPolishReportMarkdown({report: result.report, generatedAt: '2026-12-21T00:00:00.000Z'})
    assert.match(markdown, /### English curation proposals \(agent_proposed — NOT reviewed\)/)
    assert.match(markdown, /#### Proposed \(proposal channel only/)
    assert.equal(markdown.includes('"reviewed"'), false)
    assert.doesNotMatch(markdown, /example|sidebar_label|title:/)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('apply writes only the staged non-reviewed proposal channel and canonical decisions; source tree untouched', async () => {
  const {root, metaDir} = stagedFixture()
  try {
    const sourceBefore = treeDigest(metaDir)
    const fragmentBefore = treeDigest(path.join(metaDir, 'services'))
    const artifactDir = tempDir('cloud-sdk-polish-apply-')
    const calls = []
    const result = await runEnglishPolishStage({
      stagedMeta: metaDir,
      committedMeta: metaDir,
      env: {},
      mode: 'apply',
      paths: ['notebooks#clone'],
      client: fakeClient({calls}),
      artifactDir,
      generatedAt: '2026-12-21T00:00:00.000Z',
    })
    assert.equal(result.mode, 'apply')
    assert.equal(result.report.status, 'apply')
    assert.equal(result.proposalOverlayPath, 'i18n/en.proposals.json')
    assert.equal(calls.length, 1)
    const proposalText = fs.readFileSync(path.join(metaDir, 'i18n', 'en.proposals.json'), 'utf8')
    assert.equal(proposalText.includes('"provenance": "agent_proposed"'), true)
    assert.equal(proposalText.includes('"reviewed"'), false)
    assert.equal(fs.existsSync(path.join(metaDir, 'i18n', 'en.json')), false, 'apply never creates reviewed en.json')
    assert.deepEqual(treeDigest(path.join(metaDir, 'services')), fragmentBefore, 'fragments/mechanical docstring are untouched')
    const proposals = loadEnglishProposals(metaDir)
    assert.ok(proposals.proposals.summaries['/cloud-sdk/services/notebooks/clone'])
    assert.ok(proposals.proposals.docstrings['notebooks#clone'])
    assert.ok(proposals.proposals.paramDescriptions['notebooks#clone'].folder_id)
    for (const entry of Object.values(proposals.proposals.summaries)) assert.equal(entry.provenance, 'agent_proposed')
    for (const entry of Object.values(proposals.proposals.docstrings)) assert.equal(entry.provenance, 'agent_proposed')
    for (const params of Object.values(proposals.proposals.paramDescriptions)) {
      for (const entry of Object.values(params)) assert.equal(entry.provenance, 'agent_proposed')
    }
    // The decision store is canonical and records only final outcomes, no proposal text.
    const storeText = fs.readFileSync(path.join(metaDir, 'upstream', 'decisions.jsonl'), 'utf8')
    const records = storeText.trim().split('\n').map(line => JSON.parse(line))
    const polishRecords = records.filter(record => record.stage === 'english-polish')
    assert.equal(polishRecords.length, result.report.counts.items)
    assert.ok(polishRecords.some(record => record.outcome === 'applied'))
    for (const record of polishRecords) {
      assert.equal(record.lane, 'cloud-sdk')
      assert.equal(record.scope, 'zilliz-sdk')
      assert.equal(record.actor.type, 'agent')
      assert.equal(record.actor.id, 'fake-polish-model')
      assert.equal(record.details.kind, 'english_polish')
      assert.equal(record.details.provenance, 'agent_proposed')
      assert.equal(JSON.stringify(record).includes('Curated '), false, 'raw proposal text stays in artifacts/proposal channel')
    }
    assert.equal(result.decisionStore.appended, polishRecords.length)
    assert.equal(fs.existsSync(path.join(metaDir, 'i18n', 'en.proposals.json')), true)
    assert.equal(fs.existsSync(path.join(artifactDir, 'english-polish.proposals.json')), true)
    // Only the staged tree changed; the fixture/source tree was copied elsewhere in this test
    // (metaDir is the staged tree here; verify the proposal/decisions change set only).
    const changed = Object.keys(treeDigest(metaDir)).filter(file => treeDigest(metaDir)[file] !== sourceBefore[file])
    assert.deepEqual(changed.sort(), ['i18n/en.proposals.json', 'upstream/decisions.jsonl'])
    assert.equal(renderEnglishPolishSection({report: result.report, decisionStore: result.decisionStore}).join('\n').includes('pending'), true)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('validator rejects invented facts, unknown identifiers/params, bad MDX, placeholders and provenance overrides', () => {
  const built = buildEnglishPolishCandidates({metaDir: META_DIR})
  const summary = built.candidateById.get('summary:/cloud-sdk/services/notebooks')
  const docstring = built.candidateById.get('docstring:notebooks#clone')
  const param = built.candidateById.get('param:notebooks#clone.folder_id')
  const httpSummary = built.candidateById.get('summary:/cloud-sdk/services/acl/list_acl_groups')

  assert.equal(validateEnglishPolishText({text: 'Manages notebook resources in the region control plane.', candidate: summary}).ok, true)
  const reject = (candidate, text, pattern, label) => {
    const result = validateEnglishPolishText({text, candidate})
    assert.equal(result.ok, false, label)
    assert.match(result.reason, pattern, label)
  }
  const quoted = {...docstring, seedText: 'Set `folder_id=""`.'}
  assert.equal(validateEnglishPolishText({text: 'Use `folder_id=""` to keep the folder.', candidate: quoted}).ok, true)
  reject(quoted, 'Use `folder_id=""` or `folder_id="invented"`.', /unknown-identifier/, 'extra ungrounded code')
  reject(summary, 'Manages region notebooks with 3 replicas.', /invented-number: 3/, 'invented number')
  reject(summary, 'Manages notebooks through GET requests.', /unknown-http-method: GET/, 'invented HTTP method')
  const {method, path: endpoint} = httpSummary.facts.method.http
  for (const prefix of ['', method + ' ']) {
    assert.equal(validateEnglishPolishText({text: `List groups via ${prefix}${endpoint}.`, candidate: httpSummary}).ok, true)
    reject(httpSummary, `List groups via ${prefix}${endpoint}.extra.`, /invented-endpoint/, 'invented suffix')
  }
  const classRef = {...validDecisionFor(summary, 'Manages notebook resources in the region control plane.'), evidence: [{source: 'identity', ref: 'page.clientClass'}]}
  assert.equal(validateEnglishPolishDecision(classRef, summary).ok, true)
  const withoutClass = {...summary, facts: {...summary.facts, page: {...summary.facts.page, clientClass: null}}}
  assert.match(validateEnglishPolishDecision(classRef, withoutClass).reason, /evidence-identity-unknown/)
  reject(httpSummary, 'List SCIM groups through GET /v2/invented.', /invented-endpoint: GET \/v2\/invented/, 'invented endpoint on an HTTP method')
  reject(param, 'Uses `unknown_param` to select the destination folder.', /unknown-identifier: unknown_param/, 'invented identifier')
  reject(param, 'Uses unknown_param to select the destination folder.', /unknown-identifier: unknown_param/, 'invented snake_case identifier')
  reject(param, 'Uses folderId to select the destination Notebook folder.', /unknown-identifier: folderId/, 'invented camelCase identifier')
  reject(summary, 'Manages `broken notebooks in the region control plane.', /mdx:.*unbalanced inline code span/, 'unbalanced code span')
  reject(summary, 'TODO manage notebooks in the region control plane.', /placeholder/, 'placeholder')
  reject(summary, 'Manages notebooks in the region control plane {{name}}.', /placeholder/, 'template marker')
  reject(summary, 'Region notebook control-plane client.', /same-as-seed/, 'unchanged seed')
  reject(docstring, "Keep the source Notebook's folder when no destination is supplied.", /code-span-dropped: folder_id/, 'dropped code span')
  reject(summary, 'Manages <Tabs> notebooks in the region control plane.', /mdx:.*raw JSX/, 'raw JSX')
  reject(summary, 'Manages <Tabs> notebooks in the region control plane.', /mdx:.*raw JSX/, 'raw JSX')

  // Doc-internal reference links: destinations are navigation, not factual
  // claims — they are exempt from the endpoint scan, must stay under the
  // docs roots, and their link text still needs grounding (2026-12-23).
  const linkedCandidate = {
    kind: 'summary',
    facts: {summary: 'Request temporary upload credentials via POST /v2/volumes/apply.'},
    seedText: 'Request temporary upload credentials via POST /v2/volumes/apply.',
  }
  assert.equal(validateEnglishPolishText({
    text: 'Obtains upload credentials through [POST /v2/volumes/apply](/reference/restful/apply-for-volume-upload-credentials-v2).',
    candidate: linkedCandidate,
  }).ok, true, 'grounded link text with a /reference destination is accepted')
  assert.equal(validateEnglishPolishText({
    text: 'See [the REST reference](/docs/reference/restful/apply-for-volume-upload-credentials-v2) for details.',
    candidate: linkedCandidate,
  }).ok, true, 'a /docs destination is accepted without grounding')
  reject(linkedCandidate, 'See [the API docs](/invented/restful/x).', /invalid-link: \/invented/, 'relative links outside the docs roots are rejected')
  reject(linkedCandidate, 'See [the API docs](https://example.com/v2/volumes/apply).', /unknown-url: https:\/\/example\.com/, 'ungrounded external URLs are still rejected')
  assert.equal(validateEnglishPolishText({
    text: 'See [POST /v2/invented/path](/reference/restful/apply-for-volume-upload-credentials-v2).',
    candidate: linkedCandidate,
  }).ok, false, 'ungrounded link TEXT is still drift even when the destination is allowed')
  reject(summary, '# Manage notebooks in the region control plane.', /markdown-heading/, 'markdown heading')

  const validDecision = validDecisionFor(summary, 'Manages notebook resources in the region control plane.')
  assert.equal(validateEnglishPolishDecision(validDecision, summary).ok, true)
  assert.equal(validateEnglishPolishDecision({...validDecision, provenance: 'reviewed'}, summary).reason.startsWith('schema:'), true)
  assert.equal(validateEnglishPolishDecision({...validDecision, sourceHash: '0'.repeat(64)}, summary).reason, 'source-hash-mismatch')
  assert.equal(validateEnglishPolishDecision({...validDecision, kind: 'docstring'}, summary).reason, 'kind-mismatch')
  assert.equal(validateEnglishPolishDecision({...validDecision, evidence: [{source: 'http'}]}, summary).reason, 'evidence-http-unavailable')
  const paramDecision = validDecisionFor(param, 'Identifier of the destination Notebook folder.')
  assert.equal(validateEnglishPolishDecision({...paramDecision, evidence: [{source: 'parameter', ref: 'folder_id'}]}, param).ok, true)
  assert.equal(validateEnglishPolishDecision({...paramDecision, evidence: [{source: 'parameter', ref: 'nope'}]}, param).ok, false)
})

test('invalid model decisions degrade per item and never reach the proposal channel', async () => {
  const {root, metaDir} = stagedFixture()
  try {
    const artifactDir = tempDir('cloud-sdk-polish-invalid-')
    const result = await runEnglishPolishStage({
      stagedMeta: metaDir,
      committedMeta: metaDir,
      env: {},
      mode: 'apply',
      paths: ['notebooks#clone'],
      client: fakeClient({
        decide({user}) {
          const payload = JSON.parse(user)
          const items = payload.items
          const decisions = items.map((item, index) => {
            if (index === 0) return {...validDecisionFor(item), text: `${item.kind} with 999 invented facts.`}
            if (index === 1) return {...validDecisionFor(item), provenance: 'reviewed'}
            return validDecisionFor(item)
          })
          return JSON.stringify({decisions})
        },
      }),
      artifactDir,
    })
    assert.equal(result.report.counts.rejected >= 2, true)
    assert.equal(result.report.counts.pending >= 2, true)
    assert.equal(result.report.counts.accepted, result.report.counts.items - 2)
    assert.ok(result.report.results.pending.every(entry => entry.reason === 'validation-failed'))
    const proposalText = fs.readFileSync(path.join(metaDir, 'i18n', 'en.proposals.json'), 'utf8')
    assert.equal(proposalText.includes('"reviewed"'), false)
    assert.equal(proposalText.includes('999 invented'), false)
    const doc = JSON.parse(proposalText)
    assert.equal(Object.values(doc.proposals.summaries).some(entry => entry.text.includes('999')), false)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('missing key, timeout, over-cap overflow and budget limits degrade/pend explicitly', async () => {
  const {root, metaDir} = stagedFixture()
  try {
    const before = treeDigest(metaDir)
    const degraded = await runEnglishPolishStage({
      stagedMeta: metaDir,
      committedMeta: metaDir,
      env: {},
      mode: 'proposals',
      paths: ['notebooks#clone'],
    })
    assert.equal(degraded.report.status, 'degraded')
    assert.equal(degraded.report.counts.calls, 0)
    assert.ok(degraded.report.results.pending.every(entry => entry.reason === 'missing-provider-key'))
    assert.deepEqual(treeDigest(metaDir), before)

    let ticks = 0
    const timedOut = await runEnglishPolishStage({
      stagedMeta: metaDir,
      committedMeta: metaDir,
      env: {},
      mode: 'proposals',
      paths: ['notebooks#clone'],
      limits: {deadlineMs: 100, callTimeoutMs: 5, attempts: 1},
      client: {model: 'slow-fake', decide: () => new Promise(() => {})},
      now: () => {
        ticks += 1
        return ticks
      },
    })
    assert.equal(timedOut.report.counts.calls, 1)
    assert.equal(timedOut.report.deadline.exhausted, true)
    assert.ok(timedOut.report.results.pending.every(entry => entry.reason === 'deadline'))
    assert.deepEqual(treeDigest(metaDir), before)

    const full = buildEnglishPolishCandidates({metaDir, paths: ['notebooks#clone']})
    const calls = []
    const capped = await runEnglishPolishStage({
      stagedMeta: metaDir,
      committedMeta: metaDir,
      env: {},
      mode: 'proposals',
      paths: ['notebooks#clone'],
      limits: {maxItems: 1},
      client: fakeClient({calls}),
      artifactDir: tempDir('cloud-sdk-polish-cap-'),
    })
    assert.equal(calls.length, 1)
    assert.equal(capped.report.counts.accepted, 1)
    assert.equal(capped.report.counts.pending, full.counts.total - 1)
    assert.ok(capped.report.results.pending.every(entry => entry.reason === 'pending-over-cap'))
    assert.equal(JSON.parse(fs.readFileSync(path.join(path.dirname(capped.artifactFiles.report), 'agent-candidates.json'), 'utf8')).truncation.truncated, true)

    const budget = await runEnglishPolishStage({
      stagedMeta: metaDir,
      committedMeta: metaDir,
      env: {},
      mode: 'proposals',
      paths: ['notebooks#clone'],
      limits: {maxCostUsd: 0},
      client: fakeClient({calls: []}),
    })
    assert.equal(budget.report.counts.calls, 0)
    assert.ok(budget.report.results.pending.every(entry => entry.reason === 'budget-exhausted'))
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('replay re-validates offline with zero calls, reproduces the staged proposal and never overwrites its input', async () => {
  const first = stagedFixture('cloud-sdk-polish-replay-first-')
  const second = stagedFixture('cloud-sdk-polish-replay-second-')
  try {
    const firstArtifacts = tempDir('cloud-sdk-polish-replay-first-artifacts-')
    const firstResult = await runEnglishPolishStage({
      stagedMeta: first.metaDir,
      committedMeta: first.metaDir,
      env: {},
      mode: 'apply',
      paths: ['notebooks#clone'],
      client: fakeClient({}),
      artifactDir: firstArtifacts,
      generatedAt: '2026-12-21T00:00:00.000Z',
    })
    assert.equal(firstResult.report.counts.calls, 1)
    const recording = path.join(firstArtifacts, 'agent-decisions.jsonl')
    const recordedText = fs.readFileSync(recording, 'utf8')
    assert.ok(recordedText.trim().length > 0)
    const replayInput = path.join(tempDir('cloud-sdk-polish-replay-input-'), 'agent-decisions.jsonl')
    fs.copyFileSync(recording, replayInput)
    const beforeReplayInput = fs.readFileSync(replayInput, 'utf8')
    let called = 0
    const replayArtifacts = tempDir('cloud-sdk-polish-replay-artifacts-')
    const secondResult = await runEnglishPolishStage({
      stagedMeta: second.metaDir,
      committedMeta: second.metaDir,
      env: {},
      mode: 'apply',
      paths: ['notebooks#clone'],
      client: {model: 'fake-polish-model', decide() { called += 1; throw new Error('replay must not call') }},
      replayDecisionsPath: replayInput,
      artifactDir: replayArtifacts,
      generatedAt: '2026-12-21T00:00:00.000Z',
    })
    assert.equal(called, 0)
    assert.equal(secondResult.report.replayed, true)
    assert.equal(secondResult.report.replay.used, true)
    assert.equal(secondResult.report.counts.calls, 0)
    assert.equal(fs.readFileSync(replayInput, 'utf8'), beforeReplayInput, 'replay input artifact is never overwritten')
    assert.deepEqual(
      treeDigest(path.join(second.metaDir, 'i18n')),
      treeDigest(path.join(first.metaDir, 'i18n')),
      'replay reproduces the same staged proposal channel',
    )
    assert.deepEqual(
      fs.readFileSync(path.join(second.metaDir, 'upstream', 'decisions.jsonl'), 'utf8'),
      fs.readFileSync(path.join(first.metaDir, 'upstream', 'decisions.jsonl'), 'utf8'),
      'replay reproduces the same canonical decision results',
    )

    // Replay whose target artifact would overwrite the recorded decisions file:
    // the stage refuses and rolls back every staged write.
    const third = stagedFixture('cloud-sdk-polish-replay-rollback-')
    try {
      const thirdBefore = treeDigest(third.metaDir)
      const targetArtifacts = tempDir('cloud-sdk-polish-replay-target-')
      const targetDecisions = path.join(targetArtifacts, 'agent-decisions.jsonl')
      fs.copyFileSync(recording, targetDecisions)
      await assert.rejects(
        () => runEnglishPolishStage({
          stagedMeta: third.metaDir,
          committedMeta: third.metaDir,
          env: {},
          mode: 'apply',
          paths: ['notebooks#clone'],
          replayDecisionsPath: targetDecisions,
          artifactDir: targetArtifacts,
        }),
        /AGENT_RUNTIME_REPLAY_OVERWRITE/,
      )
      assert.deepEqual(treeDigest(third.metaDir), thirdBefore, 'failed artifact write leaves no partial staged apply')
    } finally {
      fs.rmSync(third.root, {recursive: true, force: true})
    }
  } finally {
    fs.rmSync(first.root, {recursive: true, force: true})
    fs.rmSync(second.root, {recursive: true, force: true})
  }
})

test('promotion is explicit, re-validates facts and writes reviewed en.json; agent never invokes it', async () => {
  const {root, metaDir} = stagedFixture()
  try {
    const artifacts = tempDir('cloud-sdk-polish-promote-')
    const result = await runEnglishPolishStage({
      stagedMeta: metaDir,
      committedMeta: metaDir,
      env: {},
      mode: 'apply',
      paths: ['notebooks#clone'],
      client: fakeClient({}),
      artifactDir: artifacts,
    })
    assert.equal(result.proposalOverlayPath, 'i18n/en.proposals.json')
    assert.equal(fs.existsSync(path.join(metaDir, 'i18n', 'en.json')), false, 'apply alone never marks anything reviewed')
    const proposal = loadEnglishProposals(metaDir)
    assert.ok(proposal.proposals.summaries['/cloud-sdk/services/notebooks/clone'])
    const promoted = promoteEnglishProposals({metaDir})
    assert.equal(promoted.changed, true)
    assert.equal(promoted.remaining, 0)
    assert.ok(promoted.promoted.includes('summary:/cloud-sdk/services/notebooks/clone'))
    const reviewed = JSON.parse(fs.readFileSync(path.join(metaDir, 'i18n', 'en.json'), 'utf8'))
    assert.equal(reviewed.summaries['/cloud-sdk/services/notebooks/clone'].provenance, 'reviewed')
    assert.equal(reviewed.docstrings['notebooks#clone'].provenance, 'reviewed')
    assert.equal(reviewed.paramDescriptions['notebooks#clone'].folder_id.provenance, 'reviewed')
    assert.equal(fs.existsSync(path.join(metaDir, 'i18n', 'en.proposals.json')), false)
    const {loadEnglishOverlay, loadPages, resolvePageProse} = require('../cloudSdkFragments')
    const {pages} = loadPages(metaDir)
    const loaded = loadEnglishOverlay(metaDir, {pages})
    assert.ok(loaded)
    const method = pages.find(page => page.slug === '/cloud-sdk/services/notebooks/clone')
    const prose = resolvePageProse(method, 'en', {englishOverlay: loaded})
    assert.equal(prose.sources.summary, 'reviewed')
    assert.equal(prose.sources.docstring, 'reviewed')
    assert.equal(prose.paramDescriptions.folder_id.startsWith('Curated paramDescription:'), true)
    // Promotion again is a no-op; a hostile proposal cannot be promoted.
    assert.equal(promoteEnglishProposals({metaDir}).promoted.length, 0)
    const badText = 'Manages notebooks with 42 unsupported replicas.'
    const badProposal = {
      schemaVersion: '1.0',
      locale: 'en',
      proposals: {
        summaries: {'/cloud-sdk/services/notebooks': {text: badText, sourceHash: sha256Text('Region notebook control-plane client.'), provenance: 'agent_proposed'}},
        docstrings: {},
        paramDescriptions: {},
      },
    }
    writeEnglishProposalDocument(metaDir, badProposal.proposals, {pages})
    assert.throws(() => promoteEnglishProposals({metaDir}), /CLOUD_SDK_EN_PROMOTION_VALIDATION/)
    assert.equal(fs.existsSync(path.join(metaDir, 'i18n', 'en.proposals.json')), true, 'failed promotion leaves the proposal file intact')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('parseEnglishPolishResponse accepts object/array/JSONL and reports malformed lines', () => {
  const decision = {id: 'summary:x'}
  assert.deepEqual(parseEnglishPolishResponse(JSON.stringify({decisions: [decision]})).decisions.length, 1)
  assert.deepEqual(parseEnglishPolishResponse(JSON.stringify([decision])).decisions.length, 1)
  assert.deepEqual(parseEnglishPolishResponse(JSON.stringify(decision)).decisions.length, 1)
  const lines = parseEnglishPolishResponse(`${JSON.stringify(decision)}\nnot-json\n`)
  assert.equal(lines.decisions.length, 1)
  assert.equal(lines.rejected[0].reason, 'malformed-json-line')
  assert.throws(() => parseEnglishPolishResponse('   '), /RESPONSE_EMPTY/)
  assert.equal(ENGLISH_POLISH_STAGE.id, 'english-polish')
})
