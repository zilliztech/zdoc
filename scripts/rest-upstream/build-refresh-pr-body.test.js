const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {buildRefreshPrBody, loadRefreshBodyInputs} = require('./build-refresh-pr-body')

const UPSTREAM_COMMIT = '02f8c128205a124ef44d9cdb7dbf2b462aec56dc'
const RUN_ID = '46576113085'

function minimalInputs(overrides = {}) {
  return {
    fullDiffMd: '# diff\n\n- entry one\n- entry two\n',
    applied: {
      unaddressedDiffEntries: [],
      overrides: [],
      normalizations: [],
      ledgerDrafts: [],
      appliedLog: [],
      inheritedLifecycle: [],
    },
    decisions: [],
    report: null,
    assembleReports: {
      descriptionDrift: [],
      deletions: [],
      crossTrackDeletions: [],
      crossTrackRequiredArrays: [],
      unplaced: [],
      pendingConfirmation: [],
      unresolvableSubtrees: [],
      placementsApplied: [],
      rejectedPlacements: [],
      reorganizations: [],
      missingDescriptions: [],
    },
    describeReport: null,
    translateReport: null,
    retireReport: null,
    source: 'zilliz-cloud-control-plane',
    upstreamCommit: UPSTREAM_COMMIT,
    runId: RUN_ID,
    ...overrides,
  }
}

// Returns the rendered lines of one `### <title>` section (everything from
// the title line up to the next heading).
function section(body, title) {
  const lines = body.split('\n')
  const start = lines.indexOf(`### ${title}`)
  assert.notEqual(start, -1, `section "### ${title}" missing from the body`)
  let end = start + 1
  while (end < lines.length && !lines[end].startsWith('### ') && !lines[end].startsWith('## ')) end += 1
  return lines.slice(start + 1, end)
}

function pendingEntry(i) {
  return {
    id: `pending-${i}`,
    opKey: `post /v2/ops/op-${i}`,
    field: 'data',
    reason: 'required-relaxation',
    droppedLocalFields: i % 2 === 0 ? ['minimum', 'maximum'] : [],
  }
}

test('pending confirmations past their keep render entries plus one overflow note (run 46576113085 regression)', () => {
  const inputs = minimalInputs({
    assembleReports: {
      ...minimalInputs().assembleReports,
      pendingConfirmation: Array.from({length: 23}, (_, i) => pendingEntry(i)),
    },
  })
  const body = buildRefreshPrBody(inputs)
  const lines = section(body, 'Pending confirmations (mirror would retire a required member)')
    .filter(line => line.startsWith('- '))
  assert.equal(lines.length, 21, '20 kept entries plus exactly one overflow note')
  assert.match(lines[0], /^- `post \/v2\/ops\/op-0` `data` — required-relaxation; retires: minimum, maximum$/u)
  assert.match(lines[1], /^- `post \/v2\/ops\/op-1` `data` — required-relaxation$/u)
  assert.equal(lines[20], '- … (3 more in the run artifact)')
  assert.equal(body.includes('undefined'), false, 'no undefined leaked into the rendered body')
})

test('unplaced additions past their keep keep the tabs line and do not crash on branchLabels', () => {
  const inputs = minimalInputs({
    assembleReports: {
      ...minimalInputs().assembleReports,
      unplaced: Array.from({length: 31}, (_, i) => ({
        id: `unplaced-${i}`,
        opKey: `post /v2/things/thing-${i}`,
        field: 'input',
        branchLabels: ['Basic', 'Dedicated'],
      })),
    },
  })
  const body = buildRefreshPrBody(inputs)
  const lines = section(body, 'Unplaced additions (need a scenario-tab decision)')
    .filter(line => line.startsWith('- '))
  assert.equal(lines.length, 31, '30 kept entries plus exactly one overflow note')
  assert.match(lines[0], /^- `post \/v2\/things\/thing-0` `input` — tabs: Basic \| Dedicated$/u)
  assert.equal(lines[30], '- … (1 more in the run artifact)')
  assert.equal(body.includes('undefined'), false, 'no undefined leaked into the rendered body')
})

test('description drift past its keep renders prose lines, the shown-count note, and the overflow note', () => {
  const inputs = minimalInputs({
    assembleReports: {
      ...minimalInputs().assembleReports,
      descriptionDrift: Array.from({length: 45}, (_, i) => ({
        id: `drift-${i}`,
        opKey: `get /v2/drift-${i}`,
        scope: 'data',
        branch: null,
        field: 'description',
        before: `local prose ${i}`,
        after: `upstream prose ${i}`,
        templateProse: i % 5 === 0,
      })),
    },
  })
  const body = buildRefreshPrBody(inputs)
  const lines = section(body, 'Description drift (harvest manually — never auto-adopted)')
    .filter(line => line.startsWith('- '))
  assert.equal(lines.length, 42, 'count line + 40 kept entries + one overflow note')
  assert.match(lines[0], /^- 45 upstream description\/summary drift\(s\) \(first 40 shown\); entries tagged \[template copy\] repeat shared upstream wording and are usually noise\.$/u)
  assert.match(lines[1], /^- \[template copy\] `get \/v2\/drift-0` `description`: "local prose 0" → "upstream prose 0"$/u)
  assert.match(lines[2], /^- `get \/v2\/drift-1` `description`: "local prose 1" → "upstream prose 1"$/u)
  assert.equal(lines[41], '- … (5 more in the run artifact)')
  assert.equal(body.includes('undefined'), false, 'no undefined leaked into the rendered body')
})

test('lists within their keep render fully and empty decision lists fall back to - none', () => {
  const inputs = minimalInputs({
    assembleReports: {
      ...minimalInputs().assembleReports,
      pendingConfirmation: [pendingEntry(0)],
      deletions: [{id: 'del-0', opKey: 'get /v2/gone', field: 'limit', kind: 'param'}],
    },
  })
  const body = buildRefreshPrBody(inputs)
  assert.deepEqual(
    section(body, 'Retirements to confirm (fields/params the upstream no longer has)').filter(line => line.startsWith('- ')),
    ['- `get /v2/gone` `limit` (param)'],
  )
  const pendingLines = section(body, 'Pending confirmations (mirror would retire a required member)')
    .filter(line => line.startsWith('- '))
  // pendingEntry(0) carries droppedLocalFields, so the retires clause renders.
  assert.deepEqual(pendingLines, ['- `post /v2/ops/op-0` `data` — required-relaxation; retires: minimum, maximum'])
  assert.equal(section(body, 'Unplaced additions (need a scenario-tab decision)').includes('- none'), true)
  assert.equal(section(body, 'Cross-track retirements (ledger attributes the operation to another source — keep the fields, no action here)').includes('- none'), true)
  assert.equal(section(body, 'Cross-track required-array drift (ledger attributes the operation to another source — keep the required arrays, no action here)').includes('- none'), true)
  assert.equal(section(body, 'Prior adjudications applied (stance aligned; deviations listed)').includes('- none'), true)
  assert.equal(body.includes('- … ('), false, 'no overflow note when nothing overflows')
})

test('cross-track required-array drift past its keep renders entries plus one overflow note', () => {
  const inputs = minimalInputs({
    assembleReports: {
      ...minimalInputs().assembleReports,
      crossTrackRequiredArrays: Array.from({length: 41}, (_, i) => ({
        id: `cta-${i}`,
        opKey: `get /v2/ops/op-${i}`,
        scope: 'data',
        ledgerSource: 'milvus',
      })),
    },
  })
  const body = buildRefreshPrBody(inputs)
  const lines = section(body, 'Cross-track required-array drift (ledger attributes the operation to another source — keep the required arrays, no action here)')
    .filter(line => line.startsWith('- '))
  assert.equal(lines.length, 41, '40 kept entries plus exactly one overflow note')
  assert.match(lines[0], /^- `get \/v2\/ops\/op-0` `data` — ledger owner: milvus$/u)
  assert.equal(lines[40], '- … (1 more in the run artifact)')
  assert.equal(body.includes('undefined'), false, 'no undefined leaked into the rendered body')
})

test('prior adjudications render aligned stances, deviations, and stale keys with per-key provenance', () => {
  const decidedAt = '2026-11-25T00:00:00Z'
  const inputs = minimalInputs({
    decisions: [
      {id: 'd-0', action: 'adopt', diffEntryId: 'entry-aligned', adjudication: 'ledger:post /v2/roles:data'},
      {id: 'd-1', action: 'skip', diffEntryId: 'entry-deviated', adjudication: 'deferred:post /v2/roles:policies', deviationReason: 'recorded literals no longer hold upstream'},
      {id: 'd-2', action: 'adopt', diffEntryId: 'entry-unattributed'},
    ],
    report: {
      summary: {
        candidates: 3,
        adjudications: {
          details: {
            'ledger:post /v2/roles:data': {decidedAt, pr: 1477},
            'deferred:post /v2/roles:policies': {decidedAt, pr: 1477},
          },
          stale: ['stale:post /v2/roles:cuSize'],
        },
      },
      batches: [],
    },
  })
  const body = buildRefreshPrBody(inputs)
  const lines = section(body, 'Prior adjudications applied (stance aligned; deviations listed)').filter(line => line.startsWith('- '))
  assert.deepEqual(lines, [
    '- `entry-aligned` → adopt, aligned with `ledger:post /v2/roles:data` (decided 2026-11-25T00:00:00Z, PR #1477)',
    '- `entry-deviated` — DEVIATION from `deferred:post /v2/roles:policies` (decided 2026-11-25T00:00:00Z, PR #1477): recorded literals no longer hold upstream',
    '- `stale:post /v2/roles:cuSize` went STALE this round — the recorded literals no longer hold in the upstream payload; re-adjudicated above or still waiting in Decisions required',
  ])
})

test('retired/added/inherited/degraded sections overflow into exactly one note each', () => {
  const retired = Array.from({length: 35}, (_, i) => ({
    fragment: '22-cluster-operations-v2.json',
    jsonPointer: `/paths/~1v2~1ops-${i}`,
    retiredBy: 'mirror of /v2/ops',
  }))
  const inherited = Array.from({length: 35}, (_, i) => ({
    pointer: `/paths/~1v2~1ops-${i}`,
    addedAt: '2.6.x',
    lastModified: null,
  }))
  const degraded = Array.from({length: 25}, (_, i) => ({
    diffEntryId: `entry-${i}`,
    path: '/paths/~1v2~1ops',
    reason: 'no grounding comment',
  }))
  const inputs = minimalInputs({
    applied: {...minimalInputs().applied, inheritedLifecycle: inherited},
    assembleReports: {...minimalInputs().assembleReports, missingDescriptions: [{}]},
    retireReport: {retired, added: []},
    describeReport: {describedNodes: 30, describedEntries: 3, grounding: {upstreamCommentsUsed: 2, referencesUsed: 1}, degraded},
  })
  const body = buildRefreshPrBody(inputs)
  const retiredLines = section(body, 'Retired lifecycle-evidence elements (rewritten away by mirrored subtrees)')
    .filter(line => line.startsWith('- '))
  assert.equal(retiredLines.length, 31, '30 kept + one overflow note (previously the sentinel was ALSO mapped into garbage)')
  assert.equal(retiredLines[30], '- … (5 more in the run artifact)')
  const inheritedLines = section(body, 'Inherited lifecycle attributions (new nodes written into milvus-managed subtrees)')
    .filter(line => line.startsWith('- '))
  assert.equal(inheritedLines.length, 32, 'summary + 30 kept + one overflow note')
  assert.match(inheritedLines[30], /^- `\/paths\/~1v2~1ops-29` — added-at 2\.6\.x \/ last-modified null$/u)
  assert.equal(inheritedLines[31], '- … (5 more in the run artifact)')
  const degradedLines = section(body, 'Descriptions (model-drafted for prose-less added/mirrored nodes)')
    .filter(line => line.startsWith('- '))
  assert.equal(degradedLines.length, 23, '2 summary lines + 20 kept + one overflow note')
  assert.equal(degradedLines[22], '- … (5 more in the run artifact)')
})

test('the diff report is the elastic part: oversized reports truncate against the body budget', () => {
  const longLine = 'x'.repeat(400)
  const inputs = minimalInputs({fullDiffMd: Array.from({length: 400}, (_, i) => `${longLine} ${i}`).join('\n')})
  const body = buildRefreshPrBody(inputs)
  assert.match(body, new RegExp(`> Report truncated at \\d+ of ${inputs.fullDiffMd.length} characters — the complete per-entry report is in the run artifact \`rest-upstream-refresh-${RUN_ID}\` \\(diff/diff\\.md\\)\\.`))
  assert.equal(body.length < 62000, true, `body stays under the GitHub cap (got ${body.length})`)
  assert.equal(body.includes('Human review checklist:'), true, 'the head of the body survives truncation')
  assert.equal(body.includes('"overrides"'), true, 'the tail of the body survives truncation')
})

test('the diff report json block parses and keeps the unaddressed head inside its keep', () => {
  const inputs = minimalInputs({
    applied: {
      ...minimalInputs().applied,
      unaddressedDiffEntries: Array.from({length: 35}, (_, i) => ({id: `unaddressed-${i}`})),
      overrides: [{id: 'ov-1', overrideReason: 'reviewed'}],
      normalizations: [{id: 'norm-1'}],
      ledgerDrafts: [{id: 'led-1'}],
    },
  })
  const body = buildRefreshPrBody(inputs)
  const jsonStart = body.indexOf('```json\n')
  assert.notEqual(jsonStart, -1)
  const jsonEnd = body.indexOf('\n```', jsonStart + 7)
  assert.notEqual(jsonEnd, -1)
  const parsed = JSON.parse(body.slice(jsonStart + 7, jsonEnd))
  assert.equal(parsed.overrides.length, 1)
  assert.equal(parsed.normalizations.length, 1)
  assert.equal(parsed.ledgerDrafts.length, 1)
  assert.equal(parsed.unaddressedDiffEntries.length, 30, 'unaddressed list keeps its head inside the JSON block')
  assert.match(body, /- unaddressed diff entries: 35 \(first 30 shown\)/u)
})

test('decision divergences render stances, skips, and rejected lines with their own overflow notes', () => {
  const decisions = [
    ...Array.from({length: 35}, (_, i) => ({id: `skip-${i}`, action: 'skip', diffEntryId: `entry-${i}`, reason: 'covered by ledger'})),
    {id: 'adopt-0', action: 'adopt'},
    {id: 'led-0', action: 'ledger'},
  ]
  const inputs = minimalInputs({
    decisions,
    report: {
      summary: {candidates: 40},
      batches: [
        {fragment: '22-cluster-operations-v2.json', rejected: [{reason: 'citation missing'}, {reason: 'contract mismatch'}]},
        {fragment: '09-role-operations-v2.json', rejected: []},
      ],
    },
  })
  const body = buildRefreshPrBody(inputs)
  const lines = section(body, 'Decision divergences').filter(line => line.startsWith('- '))
  assert.match(lines[0], /^- candidates: 40; stances: 37 \(1 adopt, 35 explicit skip, 1 ledger proposal\)$/u)
  assert.match(lines[1], /^- model output lines rejected by the citation\/contract gates: 2 — first 2 below$/u)
  assert.equal(lines[2], '- skip: `entry-0` — covered by ledger')
  assert.equal(lines[32], '- … 5 more skip(s) in the run artifact')
  assert.equal(lines[33], '- rejected (22-cluster-operations-v2.json): citation missing')
  assert.equal(lines[34], '- rejected (22-cluster-operations-v2.json): contract mismatch')
})

test('loadRefreshBodyInputs reads the staged evidence tree and defaults the optional reports', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'refresh-pr-body-'))
  try {
    const stagingDir = path.join(root, 'rest-upstream-staging')
    const appliedDir = path.join(root, 'rest-upstream-applied')
    fs.mkdirSync(path.join(stagingDir, 'diff'), {recursive: true})
    fs.mkdirSync(appliedDir, {recursive: true})
    fs.writeFileSync(path.join(stagingDir, 'diff', 'diff.md'), '# diff\n')
    // Full report shape — the assembler always emits every report key
    // (upstreamDiff/assembler.js initializes them), and the builder reads
    // the same lists the workflow step did.
    const assembleFixture = {...minimalInputs().assembleReports, pendingConfirmation: [pendingEntry(0)]}
    fs.writeFileSync(path.join(stagingDir, 'assemble-reports.json'), JSON.stringify(assembleFixture))
    fs.writeFileSync(path.join(stagingDir, 'decisions.jsonl'), '{"id":"adopt-0","action":"adopt"}\n{"id":"skip-0","action":"skip"}\n')
    fs.writeFileSync(path.join(appliedDir, 'applied.json'), JSON.stringify(minimalInputs().applied))
    const loaded = loadRefreshBodyInputs({root, stagingDir: path.basename(stagingDir), appliedDir: path.basename(appliedDir)})
    assert.equal(loaded.fullDiffMd, '# diff\n')
    assert.equal(loaded.decisions.length, 2)
    assert.equal(loaded.assembleReports.pendingConfirmation.length, 1)
    assert.equal(loaded.report, null, 'decision-report.json absent defaults to null')
    assert.equal(loaded.describeReport, null)
    assert.equal(loaded.translateReport, null)
    assert.equal(loaded.retireReport, null)
    const body = buildRefreshPrBody({...loaded, source: 's', upstreamCommit: UPSTREAM_COMMIT, runId: RUN_ID})
    assert.equal(body.includes('- `post /v2/ops/op-0` `data` — required-relaxation'), true)
    assert.equal(body.includes('stances: 2 (1 adopt, 1 explicit skip, 0 ledger proposal)'), true)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})
