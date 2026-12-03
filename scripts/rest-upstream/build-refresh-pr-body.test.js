const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {buildRefreshPrBody, loadRefreshBodyInputs, githubHeadingSlug} = require('./build-refresh-pr-body')

const UPSTREAM_COMMIT = '02f8c128205a124ef44d9cdb7dbf2b462aec56dc'
const RUN_ID = '46576113085'
const REPO = 'zilliztech/zdoc'

function minimalInputs(overrides = {}) {
  return {
    fullDiffMd: '# diff\n\n## `post /v2/demo` (demo.json)\n\n- entry one\n- entry two\n',
    diffDocument: null,
    applied: {
      changedFiles: [],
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
    opTitles: {},
    source: 'zilliz-cloud-control-plane',
    upstreamCommit: UPSTREAM_COMMIT,
    runId: RUN_ID,
    repository: REPO,
    ...overrides,
  }
}

// Returns the rendered lines of one `### <title>` section (up to the next `##` or `###`).
function section(body, title) {
  const lines = body.split('\n')
  const start = lines.indexOf(`### ${title}`)
  assert.notEqual(start, -1, `section "### ${title}" missing from the body`)
  let end = start + 1
  while (end < lines.length && !lines[end].startsWith('### ') && !lines[end].startsWith('## ')) end += 1
  return lines.slice(start + 1, end)
}

// Returns the inner lines of the `<details>` block whose `<summary>` starts with prefix.
function detailsBlock(body, summaryPrefix) {
  const lines = body.split('\n')
  const start = lines.findIndex(line => line.startsWith(`<summary>${summaryPrefix}`))
  assert.notEqual(start, -1, `<details> block "${summaryPrefix}" missing from the body`)
  assert.equal(lines[start - 1], '<details>', '<summary> must immediately follow <details>')
  assert.equal(lines[start + 1], '', 'GFM requires a blank line after </summary>')
  const end = lines.indexOf('</details>', start + 1)
  assert.notEqual(end, -1, `unclosed <details> for "${summaryPrefix}"`)
  return lines.slice(start + 2, end)
}

// Verifies structural GFM invariants: balanced non-nested <details>, blank line
// after every </summary>, clean heading hierarchy, and valid TL;DR anchors.
function assertBodyIntegrity(body) {
  assert.equal(body.includes('undefined'), false, 'no undefined leaked into the rendered body')
  const lines = body.split('\n')
  let depth = 0
  let inCodeFence = false
  const h2Headings = []
  const h3Slugs = new Set()
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.startsWith('```')) {
      inCodeFence = !inCodeFence
      continue
    }
    if (inCodeFence) continue
    assert.equal(line.startsWith('# '), false, `H1 heading pollutes PR outline: ${line}`)
    if (line.startsWith('## ')) h2Headings.push(line)
    if (line.startsWith('### ')) h3Slugs.add(githubHeadingSlug(line.slice(4)))
    if (line === '<details>') {
      depth += 1
      assert.equal(depth, 1, `nested <details> detected at line ${i + 1}`)
    } else if (line === '</details>') {
      depth -= 1
      assert.equal(depth, 0, `unmatched </details> at line ${i + 1}`)
    } else if (line.startsWith('<summary>') && line.endsWith('</summary>')) {
      assert.equal(lines[i + 1], '', `missing blank line after </summary> at line ${i + 1}`)
    }
  }
  assert.equal(inCodeFence, false, 'unclosed code fence')
  assert.equal(depth, 0, 'unclosed <details> tag')
  assert.equal(h2Headings.length, 3, `expected exactly 3 H2 headings (title, Decisions required, Automatic stage reports), got: ${h2Headings.join(' | ')}`)
  assert.equal(h2Headings[1], '## Decisions required (adjudicate before merge)')
  assert.equal(h2Headings[2], '## Automatic stage reports (reference)')

  // Every TL;DR Jump link must resolve to an existing visible H3 heading.
  const jumpMatches = [...body.matchAll(/\[Review\]\(#([^)]+)\)/gu)]
  for (const match of jumpMatches) {
    assert.equal(h3Slugs.has(match[1]), true, `broken TL;DR anchor #${match[1]}`)
  }
}

function pendingEntry(i) {
  return {
    id: `pending-${i}`,
    opKey: `post /v2/ops/op-${i}`,
    field: 'data',
    reason: 'required-relaxation',
    droppedLocalFields: i % 2 === 0 ? ['minimum', 'count(minimum)', 'plan', 'members[](email)'] : [],
  }
}

test('pending confirmations past their keep render endpoint parent + indented field bullets + one overflow note (run 46576113085 regression)', () => {
  const opTitles = {'post /v2/ops/op-0': 'Create Op Zero', 'post /v2/ops/op-1': 'Create Op One'}
  const inputs = minimalInputs({
    opTitles,
    assembleReports: {
      ...minimalInputs().assembleReports,
      pendingConfirmation: Array.from({length: 23}, (_, i) => pendingEntry(i)),
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const sec = section(body, 'Pending confirmations (mirror would retire a required member)')
  const topBullets = sec.filter(line => line.startsWith('- '))
  assert.equal(topBullets.length, 21, '20 endpoint parent bullets plus exactly one overflow note')
  assert.equal(topBullets[0], '- `POST /v2/ops/op-0` (Create Op Zero)')
  assert.equal(topBullets[1], '- `POST /v2/ops/op-1` (Create Op One)')
  assert.equal(sec.includes('  - `data` — `required-relaxation`'), true)
  assert.equal(sec.includes('    - Would drop constraints (2): `minimum`, `count(minimum)`'), true)
  assert.equal(sec.includes('    - Would drop required (2): `plan`, `members[](email)`'), true)
  assert.equal(topBullets[20], `- … (3 more in [run artifact \`rest-upstream-refresh-${RUN_ID}\`](https://github.com/${REPO}/actions/runs/${RUN_ID}))`)
})

test('unplaced additions past their keep render 1 endpoint per line + indented field bullet + one overflow note', () => {
  const inputs = minimalInputs({
    opTitles: {'post /v2/things/thing-0': 'Create Thing'},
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
  assertBodyIntegrity(body)
  const sec = section(body, 'Unplaced additions (need a scenario-tab decision)')
  const topBullets = sec.filter(line => line.startsWith('- '))
  assert.equal(topBullets.length, 31, '30 endpoint bullets plus one overflow note')
  assert.equal(topBullets[0], '- `POST /v2/things/thing-0` (Create Thing)')
  assert.equal(sec.includes('  - `input` — candidate tabs: `Basic` | `Dedicated`'), true)
  assert.match(topBullets[30], /^- … \(1 more in \[run artifact/u)
})

test('description drift splits substantive per-endpoint Markdown tables from collapsed template copy groups', () => {
  const inputs = minimalInputs({
    opTitles: {
      'delete /v2/roles/{roleId}': 'Delete Cloud Role',
      'get /v2/drift-1': 'Get Drift One',
    },
    assembleReports: {
      ...minimalInputs().assembleReports,
      descriptionDrift: [
        {
          id: 'upstream-modified|delete /v2/roles/{roleId}|34.json|operation||||summary|',
          opKey: 'delete /v2/roles/{roleId}',
          scope: 'operation',
          branch: null,
          field: null,
          before: 'Delete Cloud Role',
          after: 'Delete ACL | Role',
          templateProse: false,
        },
        {
          id: 'upstream-modified|delete /v2/roles/{roleId}|34.json|parameter|||roleId:path|description|',
          opKey: 'delete /v2/roles/{roleId}',
          scope: 'parameter',
          branch: null,
          field: 'roleId:path',
          before: 'The role ID.\nSecond line.',
          after: 'ACL role ID.',
          templateProse: false,
        },
        ...Array.from({length: 42}, (_, i) => ({
          id: `drift-sub-${i}`,
          opKey: `get /v2/drift-${i + 1}`,
          scope: 'data',
          branch: null,
          field: 'description',
          before: `local prose ${i}`,
          after: `upstream prose ${i}`,
          templateProse: false,
        })),
        ...Array.from({length: 5}, (_, i) => ({
          id: `drift-tpl-${i}`,
          opKey: `get /v2/tpl-${i}`,
          scope: 'response',
          branch: 'success',
          field: 'code',
          before: 'Response code.',
          after: 'Business response code; 0 indicates success.',
          templateProse: true,
        })),
      ],
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const sec = section(body, 'Description drift (harvest manually — never auto-adopted)')
  const secText = sec.join('\n')
  assert.equal(secText.includes('**`DELETE /v2/roles/{roleId}` (Delete Cloud Role)**'), true)
  assert.equal(secText.includes('| Field | Local (current) | Upstream |'), true)
  assert.equal(secText.includes('| `summary` | Delete Cloud Role | Delete ACL \\| Role |'), true)
  assert.equal(secText.includes('| `roleId` (path) | The role ID. Second line. | ACL role ID. |'), true)
  // 44 substantive total, cap 40 -> 4 more overflow note
  assert.match(secText, /- … \(4 more in \[run artifact/u)
  // Template copy collapsed in <details>
  const tplBlock = detailsBlock(body, 'Template copy drift (5 entries')
  assert.equal(tplBlock.some(line => line.includes('Business response code; 0 indicates success.') && line.includes('| 5 |')), true)
})

test('new upstream operations, degraded entries, and stale/deviated adjudications are promoted into Decisions required', () => {
  const decidedAt = '2026-11-25T00:00:00Z'
  const inputs = minimalInputs({
    opTitles: {
      'post /v2/apiKeys': 'Create API Key',
      'delete /v2/apiKeys/{apiKeyId}': 'Delete API Key',
      'post /v2/clusters/createDedicated': 'Create Dedicated Cluster',
      'post /v2/roles': 'Create Role',
    },
    applied: {
      ...minimalInputs().applied,
      changedFiles: ['22-cluster-operations-v2.json'],
      appliedLog: [
        {diffEntryId: 'e1', kind: 'mirror', targetFragment: '22-cluster-operations-v2.json'},
        {diffEntryId: 'e2', kind: 'ledgerDraft'},
        {diffEntryId: 'e3', kind: 'title'},
      ],
      ledgerDrafts: [
        {
          diffEntryId: 'upstream-added|post /v2/apiKeys||operation||||operation-absent-in-fragments|',
          opKey: 'post /v2/apiKeys',
          classification: 'deferred',
          reason: 'New upstream operation post /v2/apiKeys; operation field absent from fragments — needs placement review',
        },
        {
          diffEntryId: 'upstream-added|delete /v2/apiKeys/{apiKeyId}||operation||||operation-absent-in-fragments|',
          opKey: 'delete /v2/apiKeys/{apiKeyId}',
          classification: 'deferred',
          reason: 'Custom triage note: replaces /v2/api-keys',
        },
      ],
    },
    translateReport: {
      translatedEntries: 6,
      translatedNodes: 27,
      degraded: [
        {
          diffEntryId: 'upstream-added-field|post /v2/clusters/createDedicated|22-cluster-operations-v2.json|requestBody|||version|field-uncovered|',
          reason: 'model returned incomplete translations',
        },
        {
          diffEntryId: 'upstream-modified|post /v2/clusters/createDedicated|22-cluster-operations-v2.json|requestBody|||bucketInfo|schema|mirror',
          reason: 'model returned incomplete translations',
        },
      ],
    },
    describeReport: {
      describedNodes: 5,
      describedEntries: 2,
      grounding: {upstreamCommentsUsed: 1, referencesUsed: 4, priorAdjudicationsUsed: 1},
      degraded: [
        {
          diffEntryId: 'upstream-added-field|post /v2/clusters/createDedicated|22-cluster-operations-v2.json|requestBody|||tier|field-uncovered|',
          path: 'requestBody.tier',
          reason: 'no grounding comment',
        },
      ],
    },
    decisions: [
      {id: 'd-0', action: 'adopt', diffEntryId: 'entry-aligned', adjudication: 'zilliz-cloud-control-plane|post /v2/roles|requestBody||data'},
      {id: 'd-1', action: 'skip', diffEntryId: 'entry-deviated', adjudication: 'deferred:post /v2/roles:policies', deviationReason: 'recorded literals no longer hold upstream'},
    ],
    report: {
      summary: {
        candidates: 2,
        adjudications: {
          details: {
            'zilliz-cloud-control-plane|post /v2/roles|requestBody||data': {decidedAt, pr: 1477},
            'deferred:post /v2/roles:policies': {decidedAt, pr: 1477},
            'stale:post /v2/roles:cuSize': {decidedAt, pr: 1477},
          },
          stale: ['stale:post /v2/roles:cuSize'],
        },
      },
      batches: [],
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)

  const decisionsStart = body.indexOf('## Decisions required (adjudicate before merge)')
  const autoStart = body.indexOf('## Automatic stage reports (reference)')
  assert.ok(decisionsStart > 0 && autoStart > decisionsStart)

  // Promoted sections appear BEFORE Automatic stage reports
  const newOpsIdx = body.indexOf('### New upstream operations (landed as deferred — adjudicate before merge)')
  const degradedIdx = body.indexOf('### Degraded entries requiring manual action')
  const staleIdx = body.indexOf('### Stale adjudications and stance deviations')
  assert.ok(newOpsIdx > decisionsStart && newOpsIdx < autoStart)
  assert.ok(degradedIdx > decisionsStart && degradedIdx < autoStart)
  assert.ok(staleIdx > decisionsStart && staleIdx < autoStart)

  // New upstream ops: 1 endpoint per line with title, boilerplate stripped, custom kept
  const newOpsText = section(body, 'New upstream operations (landed as deferred — adjudicate before merge)').join('\n')
  assert.equal(newOpsText.includes('  - `POST /v2/apiKeys` (Create API Key) — `deferred`'), true)
  assert.equal(newOpsText.includes('needs placement review'), false, 'boilerplate reason suppressed')
  assert.equal(newOpsText.includes('  - `DELETE /v2/apiKeys/{apiKeyId}` (Delete API Key) — `deferred` — Custom triage note: replaces /v2/api-keys'), true)

  // Degraded entries: endpoint parent + indented field bullets
  const degradedText = section(body, 'Degraded entries requiring manual action').join('\n')
  assert.equal(degradedText.includes('- `POST /v2/clusters/createDedicated` (Create Dedicated Cluster) — `22-cluster-operations-v2.json`'), true)
  assert.equal(degradedText.includes('  - `requestBody.version` — model returned incomplete translations'), true)
  assert.equal(degradedText.includes('  - `requestBody.bucketInfo` — model returned incomplete translations'), true)
  assert.equal(degradedText.includes('  - `requestBody.tier` — no grounding comment'), true)

  // Stale & deviations grouped under endpoint; aligned stays in Automatic stage reports
  const staleText = section(body, 'Stale adjudications and stance deviations').join('\n')
  assert.equal(staleText.includes('- `POST /v2/roles` (Create Role)'), true)
  assert.equal(staleText.includes('  - `cuSize` — **STALE**'), true)
  assert.equal(staleText.includes('  - `policies` — **DEVIATION** → `skip`'), true)
  const alignedBlock = detailsBlock(body, 'Prior adjudications aligned (1)')
  assert.equal(alignedBlock.some(line => line.includes('- `POST /v2/roles` (Create Role)')), true)
  assert.equal(alignedBlock.some(line => line.includes('  - `requestBody.data` → `adopt`')), true)

  // TL;DR buckets non-fragment applied entries cleanly as (ledger) and (titles)
  assert.equal(body.includes('| `22-cluster-operations-v2.json` | 1 | mirror: 1 |'), true)
  assert.equal(body.includes('| `(ledger)` | 1 | ledgerDraft: 1 |'), true)
  assert.equal(body.includes('| `(titles)` | 1 | title: 1 |'), true)
})

test('retirements group by kind with plain-English glosses and 1 endpoint per line + field sub-bullets', () => {
  const inputs = minimalInputs({
    opTitles: {
      'get /v2/jobs': 'List Jobs',
      'post /v2/roles': 'Create Role',
    },
    assembleReports: {
      ...minimalInputs().assembleReports,
      deletions: [
        {id: 'd1', opKey: 'post /v2/roles', field: 'maxLength', kind: 'mirror-retired-local'},
        {id: 'd2', opKey: 'get /v2/jobs', field: 'Accept:header', kind: 'param-absent-upstream'},
        {id: 'd3', opKey: 'get /v2/jobs', field: 'clusterId:query', kind: 'param-absent-upstream'},
        ...Array.from({length: 40}, (_, i) => ({
          id: `f-${i}`,
          opKey: `post /v2/op-${i}`,
          field: `field_${i}`,
          kind: 'field-absent-upstream',
        })),
      ],
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const secText = section(body, 'Retirements to confirm (fields/params the upstream no longer has)').join('\n')
  assert.equal(secText.includes('#### Mirror retired local constraints or fields (`mirror-retired-local`) — 1'), true)
  assert.equal(secText.includes('#### Parameters absent upstream (`param-absent-upstream`) — 2'), true)
  assert.equal(secText.includes('- `GET /v2/jobs` (List Jobs)\n  - `Accept` (header)\n  - `clusterId` (query)'), true)
  assert.match(secText, /- … \(3 more in \[run artifact/u)
})

test('unresolvable subtrees deduplicate repeated scenario branches under one endpoint bullet', () => {
  const inputs = minimalInputs({
    opTitles: {'post /v2/vectordb/collections/create': 'Create Collection'},
    assembleReports: {
      ...minimalInputs().assembleReports,
      unresolvableSubtrees: [
        {id: 'u1', opKey: 'post /v2/vectordb/collections/create', field: 'schema', category: 'upstream-modified', requiresConfirmation: null},
        {id: 'u2', opKey: 'post /v2/vectordb/collections/create', field: 'schema', category: 'upstream-modified', requiresConfirmation: null},
      ],
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const secText = section(body, 'Unresolvable subtrees (recursive upstream schemas — handle by hand)').join('\n')
  assert.equal(secText.includes('- `POST /v2/vectordb/collections/create` (Create Collection)\n  - `schema` — `upstream-modified` (2 scenario branches)'), true)
})

test('cross-track items aggregate by (opKey, owner) and filter cross-track skips out of actionable skips', () => {
  const crossSkipId = 'upstream-modified|post /v2/vectordb/jobs/import/list|11-import-operations-v2.json|requestBody||||required-array-missing-upstream|'
  const inputs = minimalInputs({
    source: 'milvus-data-plane',
    opTitles: {'post /v2/vectordb/jobs/import/create': 'Create Import Job', 'post /v2/vectordb/jobs/import/list': 'List Import Jobs'},
    decisions: [
      {id: 's0', action: 'skip', diffEntryId: crossSkipId, reason: 'ambiguous required-array change'},
      {id: 's1', action: 'skip', diffEntryId: 'upstream-modified|post /v2/vectordb/entities/search|04-vector.json|requestBody|||limit|required|', reason: 'upstream relaxed limit'},
    ],
    assembleReports: {
      ...minimalInputs().assembleReports,
      crossTrackDeletions: [
        {id: 'c1', opKey: 'post /v2/vectordb/jobs/import/create', field: 'clusterId', kind: 'field-absent-upstream', ledgerSource: 'zilliz-cloud-control-plane'},
        {id: 'c2', opKey: 'post /v2/vectordb/jobs/import/create', field: 'clusterId', kind: 'field-absent-upstream', ledgerSource: 'zilliz-cloud-control-plane'},
        {id: 'c3', opKey: 'post /v2/vectordb/jobs/import/create', field: 'projectId', kind: 'field-absent-upstream', ledgerSource: 'zilliz-cloud-control-plane'},
      ],
      crossTrackRequiredArrays: [
        {id: crossSkipId, opKey: 'post /v2/vectordb/jobs/import/list', scope: 'requestBody', ledgerSource: 'zilliz-cloud-control-plane'},
      ],
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const crossBlock = detailsBlock(body, 'Cross-track items (3 retirements, 1 required-array drifts').join('\n')
  assert.equal(crossBlock.includes('- `POST /v2/vectordb/jobs/import/create` (Create Import Job) — ledger owner: `zilliz-cloud-control-plane`'), true)
  assert.equal(crossBlock.includes('  - `clusterId` (`field-absent-upstream` ×2 branches)'), true)
  assert.equal(crossBlock.includes('  - `projectId` (`field-absent-upstream`)'), true)
  const divBlock = detailsBlock(body, 'Applier log & decision divergences (0 applied, 1 actionable skips, 0 rejected)').join('\n')
  assert.equal(divBlock.includes('- `POST /v2/vectordb/entities/search` — `04-vector.json`'), true)
  assert.equal(divBlock.includes('1 additional skip(s) belong to cross-track operations'), true)
})

test('lifecycle sections render compact pointers and overflow into one note each', () => {
  const retired = Array.from({length: 35}, (_, i) => ({
    fragment: '04-vector-operations-v2.json',
    jsonPointer: `/paths/~1v2~1vectordb~1entities~1insert/post/requestBody/content/application~1json/schema/properties/f${i}`,
    retiredBy: 'mirror',
  }))
  const inherited = Array.from({length: 35}, (_, i) => ({
    pointer: `/paths/~1v2~1vectordb~1entities~1search/post/requestBody/content/application~1json/schema/properties/chains/items/properties/p${i}`,
    addedAt: '3.0.x',
    lastModified: null,
  }))
  const inputs = minimalInputs({
    opTitles: {
      'post /v2/vectordb/entities/insert': 'Insert Entities',
      'post /v2/vectordb/entities/search': 'Search',
    },
    applied: {...minimalInputs().applied, inheritedLifecycle: inherited},
    retireReport: {retired, added: []},
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const lcBlock = detailsBlock(body, 'Lifecycle evidence & inherited attributions (35 retired, 0 added, 35 inherited)').join('\n')
  assert.equal(lcBlock.includes('- `POST /v2/vectordb/entities/insert` (Insert Entities)'), true)
  assert.equal(lcBlock.includes('  - `requestBody` → `f0` — `04-vector-operations-v2.json`, retired by `mirror`'), true)
  assert.equal(lcBlock.includes('- `POST /v2/vectordb/entities/search` (Search)'), true)
  assert.equal(lcBlock.includes('  - `requestBody` → `chains[].p0` — added-at `3.0.x` / last-modified `null`'), true)
  const overflowLines = lcBlock.split('\n').filter(line => line.startsWith('- … (5 more'))
  assert.equal(overflowLines.length, 2, 'one overflow note for retired and one for inherited')
})

test('lock-only run renders a concise 2-item checklist and empty-decision summary', () => {
  const body = buildRefreshPrBody(minimalInputs({repository: null}))
  assertBodyIntegrity(body)
  assert.equal(body.includes('Lock-only pin bump'), true)
  const checklist = section(body, 'Review checklist').filter(line => line.startsWith('- [ ] '))
  assert.equal(checklist.length, 2)
  assert.equal(body.includes('> No decisions required this round — all categories are empty.'), true)
  assert.equal(body.includes(`run artifact \`rest-upstream-refresh-${RUN_ID}\``), true)
})

test('structured diff.json renders actionable entries with upstreamValidation and summarizes accounted-for categories', () => {
  const diffDocument = {
    source: 'milvus-data-plane',
    upstreamPin: UPSTREAM_COMMIT,
    entries: [
      {
        id: 'upstream-added|post /v2/vectordb/snapshots/create||operation||||operation-absent-in-fragments|',
        category: 'upstream-added',
        opKey: 'post /v2/vectordb/snapshots/create',
        scope: 'operation',
        ledgerStatus: 'pending',
        change: {kind: 'operation-absent-in-fragments', before: null, after: null},
        upstreamValidation: ['validate: name is required'],
        lifecycle: {'x-added-at': '3.0.x'},
      },
      {
        id: 'zdoc-only|post /v2/vectordb/users/create|13.json|requestBody|||password|constraint|format',
        category: 'zdoc-only',
        opKey: 'post /v2/vectordb/users/create',
        scope: 'requestBody',
        field: 'password',
        change: {kind: 'constraint', key: 'format', before: 'password', after: null},
      },
      {
        id: 'fragment-only|get /v1/vector/collections|02.json|operation||||operation-absent-upstream|',
        category: 'fragment-only',
        opKey: 'get /v1/vector/collections',
        scope: 'operation',
        ledgerStatus: 'classified',
        change: {kind: 'operation-absent-upstream', before: null, after: null},
      },
    ],
  }
  const body = buildRefreshPrBody(minimalInputs({
    source: 'milvus-data-plane',
    diffDocument,
    opTitles: {'post /v2/vectordb/snapshots/create': 'createSnapshot'},
  }))
  assertBodyIntegrity(body)
  const diffBlock = detailsBlock(body, 'Diff details (1 actionable of 3 total').join('\n')
  assert.equal(diffBlock.includes('- `POST /v2/vectordb/snapshots/create` (createSnapshot)'), true)
  assert.equal(diffBlock.includes('upstream validation: "validate: name is required"'), true)
  assert.equal(diffBlock.includes('lifecycle suggestion: x-added-at="3.0.x"'), true)
  assert.equal(diffBlock.includes('upstream-added|post /v2/vectordb/snapshots/create'), false, 'raw pipe id omitted from human diff view')
  assert.equal(diffBlock.includes('| `zdoc-only` (intentional local docs) | 1 |'), true)
  assert.equal(diffBlock.includes('| `fragment-only` (already classified in ledger) | 1 |'), true)
})

test('oversized diff truncates inside the body budget without breaking <details> tags or trailing diagnostics', () => {
  const longLine = 'x'.repeat(400)
  const inputs = minimalInputs({
    fullDiffMd: Array.from({length: 400}, (_, i) => `${longLine} ${i}`).join('\n'),
    applied: {
      ...minimalInputs().applied,
      overrides: [{id: 'ov-1', overrideReason: 'reviewed'}],
      normalizations: [{id: 'norm-1'}],
      unaddressedDiffEntries: Array.from({length: 35}, (_, i) => `zdoc-only|post /v2/op-${i}|f.json|requestBody|||a|constraint|min`),
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  assert.equal(body.length < 62000, true, `body stays under GitHub cap (got ${body.length})`)
  assert.match(body, /Report truncated at \d+ of \d+ characters/u)
  assert.equal(body.includes('### Review checklist'), true)
  const diagBlock = detailsBlock(body, 'Raw applier diagnostics JSON (1 overrides, 1 normalizations, 35 unaddressed)').join('\n')
  const jsonStart = diagBlock.indexOf('```json\n')
  const jsonEnd = diagBlock.indexOf('\n```', jsonStart + 7)
  const parsed = JSON.parse(diagBlock.slice(jsonStart + 7, jsonEnd))
  assert.equal(parsed.overrides.length, 1)
  assert.equal(parsed.normalizations.length, 1)
  assert.equal(parsed.unaddressedDiffEntries.length, 30)
  assert.equal('ledgerDrafts' in parsed, false, 'ledgerDrafts not duplicated in raw diagnostics JSON')
  assert.equal(body.includes('**Unaddressed diff remainder:** 35 (`zdoc-only`: 35).'), true)
})

test('loadRefreshBodyInputs reads diff.json, fragment titles, upstream spec/skeleton titles, and defaults optional reports', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'refresh-pr-body-'))
  try {
    const stagingDir = path.join(root, 'rest-upstream-staging')
    const appliedDir = path.join(root, 'rest-upstream-applied')
    fs.mkdirSync(path.join(stagingDir, 'diff'), {recursive: true})
    fs.mkdirSync(path.join(stagingDir, 'fragments'), {recursive: true})
    fs.mkdirSync(appliedDir, {recursive: true})
    fs.writeFileSync(path.join(stagingDir, 'diff', 'diff.md'), '# diff\n')
    fs.writeFileSync(path.join(stagingDir, 'diff', 'diff.json'), JSON.stringify({source: 's', entries: []}))
    fs.writeFileSync(path.join(stagingDir, 'fragments', '22-clusters.json'), JSON.stringify({
      paths: {'/v2/ops/op-0': {post: {summary: 'Create Op Zero'}}},
    }))
    fs.writeFileSync(path.join(root, 'upstream-spec.json'), JSON.stringify({
      paths: {
        '/v2/ops/op-0': {post: {summary: 'Upstream Title Should Not Override Fragment'}},
        '/v2/new-op': {get: {summary: 'List New Things'}},
      },
    }))
    fs.writeFileSync(path.join(root, 'upstream-skeleton.json'), JSON.stringify({
      operations: [{method: 'post', path: '/v2/vectordb/snap', handler: 'createSnap'}],
    }))
    const assembleFixture = {...minimalInputs().assembleReports, pendingConfirmation: [pendingEntry(0)]}
    fs.writeFileSync(path.join(stagingDir, 'assemble-reports.json'), JSON.stringify(assembleFixture))
    fs.writeFileSync(path.join(stagingDir, 'decisions.jsonl'), '{"id":"adopt-0","action":"adopt"}\n{"id":"skip-0","action":"skip","diffEntryId":"entry-0","reason":"r"}\n')
    fs.writeFileSync(path.join(appliedDir, 'applied.json'), JSON.stringify({
      ...minimalInputs().applied,
      ledgerDrafts: [{opKey: 'get /v2/new-op', classification: 'deferred'}],
    }))
    const loaded = loadRefreshBodyInputs({root, stagingDir: path.basename(stagingDir), appliedDir: path.basename(appliedDir)})
    assert.equal(loaded.fullDiffMd, '# diff\n')
    assert.deepEqual(loaded.diffDocument, {source: 's', entries: []})
    assert.equal(loaded.opTitles['post /v2/ops/op-0'], 'Create Op Zero', 'local fragment title wins over upstream spec')
    assert.equal(loaded.opTitles['get /v2/new-op'], 'List New Things', 'upstream spec fills newly added op title')
    assert.equal(loaded.opTitles['post /v2/vectordb/snap'], 'createSnap', 'skeleton handler fills newly added data-plane op')
    assert.equal(loaded.report, null)
    const body = buildRefreshPrBody({...loaded, source: 's', upstreamCommit: UPSTREAM_COMMIT, runId: RUN_ID, repository: REPO})
    assertBodyIntegrity(body)
    assert.equal(body.includes('- `POST /v2/ops/op-0` (Create Op Zero)'), true)
    assert.equal(body.includes('  - `GET /v2/new-op` (List New Things) — `deferred`'), true)
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})
