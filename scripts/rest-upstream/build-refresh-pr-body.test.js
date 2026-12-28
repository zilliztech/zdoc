const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {buildRefreshPrBody, loadRefreshBodyInputs, githubHeadingSlug, HARD_BODY_CAP} = require('./build-refresh-pr-body')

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
    titlesReport: null,
    opTitles: {},
    source: 'zilliz-cloud-control-plane',
    upstreamCommit: UPSTREAM_COMMIT,
    runId: RUN_ID,
    repository: REPO,
    ...overrides,
  }
}

function section(body, title) {
  const lines = body.split('\n')
  const start = lines.indexOf(`### ${title}`)
  assert.notEqual(start, -1, `section "### ${title}" missing from the body`)
  let end = start + 1
  while (end < lines.length && !lines[end].startsWith('### ') && !lines[end].startsWith('## ')) end += 1
  return lines.slice(start + 1, end)
}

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

function assertBodyIntegrity(body) {
  assert.equal(body.includes('undefined'), false, 'no undefined leaked into the rendered body')
  assert.equal(body.length <= HARD_BODY_CAP, true, `body exceeded hard cap (${body.length} > ${HARD_BODY_CAP})`)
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
  assert.equal(h2Headings.length, 4, `expected exactly 4 H2 headings, got: ${h2Headings.join(' | ')}`)
  assert.equal(h2Headings[1], '## How to adjudicate')
  assert.equal(h2Headings[2], '## Decisions required (adjudicate before merge)')
  assert.equal(h2Headings[3], '## Automatic stage reports (reference)')

  const howToSection = body.slice(
    body.indexOf('## How to adjudicate'),
    body.indexOf('## Decisions required (adjudicate before merge)'),
  )
  if (howToSection.includes('No adjudicable items in this candidate')) {
    // An empty candidate has no command target: the how-to must report status and
    // point at the review sections, and must not teach any adjudication command.
    assert.equal(howToSection.includes('**Status:**'), true, 'empty how-to reports the status line')
    assert.equal(howToSection.includes('```'), false, 'empty how-to has no copyable command fence')
    assert.equal(howToSection.includes('<id>'), false, 'empty how-to lists no per-item commands')
    assert.equal(howToSection.includes('accept all'), false, 'empty how-to lists no accept-all command')
  } else {
    assert.equal(body.includes('Editing this pull request body does nothing'), true, 'how-to states the inert-body rule')
    assert.equal(body.includes('/adjudicate defer all'), true, 'how-to pre-fills the REST report-mode default')
    assert.equal(body.includes('/adjudicate reject <id> reason="why"'), true, 'how-to lists the reject command')
    assert.equal(body.includes('invalidates earlier replies'), true, 'how-to states the exact-head rule')
  }

  const jumpMatches = [...body.matchAll(/\[Review\]\(#([^)]+)\)/gu)]
  for (const match of jumpMatches) {
    assert.equal(h3Slugs.has(match[1]), true, `broken TL;DR anchor #${match[1]}`)
  }
}

function pendingEntry(i) {
  return {
    id: `upstream-modified|post /v2/ops/op-${i}|22.json|requestBody|||data|schema|mirror`,
    opKey: `post /v2/ops/op-${i}`,
    scope: 'requestBody',
    field: 'data',
    reason: 'required-relaxation',
    droppedLocalFields: i % 2 === 0
      ? ['minimum', 'default', 'nullable', 'deprecated', 'count(minimum)', 'plan', 'members[](email)']
      : [],
  }
}

test('githubHeadingSlug matches GitHub anchor rules including punctuation and underscores', () => {
  assert.equal(
    githubHeadingSlug('New upstream operations (landed as deferred — adjudicate before merge)'),
    'new-upstream-operations-landed-as-deferred--adjudicate-before-merge',
  )
  assert.equal(
    githubHeadingSlug('Retirements to confirm (fields/params the upstream no longer has)'),
    'retirements-to-confirm-fieldsparams-the-upstream-no-longer-has',
  )
  assert.equal(
    githubHeadingSlug('Description drift (harvest manually — never auto-adopted)'),
    'description-drift-harvest-manually--never-auto-adopted',
  )
  assert.equal(githubHeadingSlug('foo_bar heading'), 'foo_bar-heading')
})

test('pending confirmations past their keep render endpoint parent + indented field bullets + accurate constraint split + one overflow note (run 46576113085 regression)', () => {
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
  assert.equal(sec.includes('  - `requestBody.data` — `required-relaxation`'), true)
  assert.equal(sec.includes('    - Would drop constraints (5): `minimum`, `default`, `nullable`, `deprecated`, `count(minimum)`'), true)
  assert.equal(sec.includes('    - Would drop local fields / required members (2): `plan`, `members[](email)`'), true)
  assert.equal(topBullets[20], `- … (3 more in [run artifact \`rest-upstream-refresh-${RUN_ID}\`](https://github.com/${REPO}/actions/runs/${RUN_ID}))`)
})

test('unplaced additions past their keep render 1 endpoint per line + indented field bullet with responseStatus + one overflow note', () => {
  const inputs = minimalInputs({
    opTitles: {'post /v2/things/thing-0': 'Create Thing'},
    assembleReports: {
      ...minimalInputs().assembleReports,
      unplaced: Array.from({length: 31}, (_, i) => ({
        id: `upstream-added-field|post /v2/things/thing-${i}|f.json|response||200|input|field-uncovered|`,
        opKey: `post /v2/things/thing-${i}`,
        scope: 'response',
        responseStatus: '200',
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
  assert.equal(sec.includes('  - `response.input` (status 200) — candidate tabs: `Basic` | `Dedicated`'), true)
  assert.match(topBullets[30], /^- … \(1 more in \[run artifact/u)
})

test('description drift escapes HTML tags, closes truncated backticks, preserves scope/status, and escapes template copy fields', () => {
  const longBacktickProse = `${'a'.repeat(235)} \`code_span_cut_midway\` trailing`
  const inputs = minimalInputs({
    opTitles: {
      'delete /v2/roles/{roleId}': 'Delete Cloud Role',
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
          before: 'Delete Cloud Role <include target="zilliz">only</include>',
          after: 'Delete ACL | Role <details><summary>bad</summary></details>',
          templateProse: false,
        },
        {
          id: 'upstream-modified|delete /v2/roles/{roleId}|34.json|response||200|data|description|',
          opKey: 'delete /v2/roles/{roleId}',
          scope: 'response',
          branch: 'success',
          field: 'data',
          before: longBacktickProse,
          after: 'Upstream payload.',
          templateProse: false,
        },
        {
          id: 'upstream-modified|delete /v2/roles/{roleId}|34.json|parameter|||Authorization:header#0|description|',
          opKey: 'delete /v2/roles/{roleId}',
          scope: 'parameter',
          branch: null,
          field: 'Authorization:header#0',
          before: 'Bearer token.',
          after: 'Auth header.',
          templateProse: false,
        },
        ...Array.from({length: 5}, (_, i) => ({
          id: `drift-tpl-${i}`,
          opKey: `get /v2/tpl-${i}`,
          scope: 'response',
          branch: 'A | B\nC',
          field: 'code',
          before: 'Response code.',
          after: 'Business response code; 0 indicates success. <details></details>',
          templateProse: true,
        })),
      ],
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const secText = section(body, 'Description drift (harvest manually — never auto-adopted)').join('\n')
  assert.equal(secText.includes('**`DELETE /v2/roles/{roleId}` (Delete Cloud Role)**'), true)
  assert.equal(secText.includes('&lt;include target="zilliz"&gt;only&lt;/include&gt;'), true, 'HTML tags escaped instead of stripped')
  assert.equal(secText.includes('&lt;details&gt;&lt;summary&gt;bad&lt;/summary&gt;&lt;/details&gt;'), true, 'embedded details escaped')
  assert.equal(secText.includes('| `response.data` (status 200, success) |'), true, 'scope and responseStatus preserved')
  assert.equal(secText.includes('| `Authorization` (header, #0) |'), true, 'duplicated parameter copy index formatted')
  // Check truncated backtick row has balanced backticks and exact 3 columns
  const longRow = secText.split('\n').find(line => line.includes('`response.data` (status 200, success)'))
  assert.ok(longRow)
  assert.equal((longRow.match(/`/gu) ?? []).length % 2, 0, 'truncated code span backticks stay balanced')
  // Template copy table escapes pipes/newlines in Sample fields and HTML in wording
  const tplBlock = detailsBlock(body, 'Template copy drift (5 entries').join('\n')
  assert.equal(tplBlock.includes('&lt;details&gt;&lt;/details&gt;'), true)
  assert.equal(tplBlock.includes('A \\| B C'), true, 'branch pipe/newline escaped in Sample fields column')
})

test('new upstream operations, real describeReport.degraded root/nested paths, and stale/deviated adjudications are promoted into Decisions required', () => {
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
          reason: 'Custom triage note:\nreplaces /v2/api-keys',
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
      ],
    },
    describeReport: {
      describedNodes: 5,
      describedEntries: 2,
      grounding: {upstreamCommentsUsed: 1, referencesUsed: 4, priorAdjudicationsUsed: 1},
      degraded: [
        // Real describe-additions.js shapes: "" for root node, relative "region" for nested node.
        {
          diffEntryId: 'upstream-added-field|post /v2/clusters/createDedicated|22-cluster-operations-v2.json|requestBody|Dedicated||tier|field-uncovered|',
          path: '',
          reason: 'no grounding comment',
        },
        {
          diffEntryId: 'upstream-modified|post /v2/clusters/createDedicated|22-cluster-operations-v2.json|requestBody|||bucketInfo|schema|mirror',
          path: 'region',
          reason: 'model dropped path',
        },
      ],
    },
    decisions: [
      {id: 'd-0', action: 'adopt', diffEntryId: 'entry-aligned', adjudication: 'zilliz-cloud-control-plane|post /v2/roles|requestBody||writeCondition.op'},
      {id: 'd-1', action: 'skip', diffEntryId: 'entry-deviated', adjudication: 'deferred:post /v2/roles:policies', deviationReason: 'recorded literals\nno longer hold'},
    ],
    report: {
      summary: {
        candidates: 2,
        adjudications: {
          details: {
            'zilliz-cloud-control-plane|post /v2/roles|requestBody||writeCondition.op': {decidedAt, pr: 1477},
            'deferred:post /v2/roles:policies': {decidedAt, pr: 1477},
            'stale:post /v2/roles:cuSize': {decidedAt: null, pr: undefined},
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

  const newOpsText = section(body, 'New upstream operations (landed as deferred — adjudicate before merge)').join('\n')
  assert.equal(newOpsText.includes('  - `POST /v2/apiKeys` (Create API Key) — `deferred`'), true)
  assert.equal(newOpsText.includes('needs placement review'), false)
  assert.equal(newOpsText.includes('  - `DELETE /v2/apiKeys/{apiKeyId}` (Delete API Key) — `deferred` — Custom triage note: replaces /v2/api-keys'), true)

  const degradedText = section(body, 'Degraded entries requiring manual action').join('\n')
  assert.equal(degradedText.includes('``'), false, 'no broken double-backticks on root describeReport.degraded entry')
  assert.equal(degradedText.includes('  - `requestBody.tier` (Dedicated) — no grounding comment'), true)
  assert.equal(degradedText.includes('  - `requestBody.bucketInfo` → `region` — model dropped path'), true)

  const staleText = section(body, 'Stale adjudications and stance deviations').join('\n')
  assert.equal(staleText.includes('(decided unknown, adjudications.json)'), true, 'partial priorMeta degrades safely without undefined or a placeholder PR')
  assert.equal(staleText.includes('recorded literals no longer hold'), true, 'multiline deviationReason normalized to single line')

  const alignedBlock = detailsBlock(body, 'Prior adjudications aligned (1)')
  assert.equal(alignedBlock.some(line => line.includes('  - `requestBody.writeCondition.op` → `adopt`')), true, 'dotted field retains requestBody scope prefix')
})

test('retirements resolve mirror-retired-local parent field and report true per-kind totals plus omitted kinds when truncated', () => {
  const inputs = minimalInputs({
    opTitles: {
      'post /v2/roles': 'Create Role',
      'get /v2/jobs': 'List Jobs',
    },
    assembleReports: {
      ...minimalInputs().assembleReports,
      deletions: [
        {
          id: 'upstream-modified|post /v2/roles|34.json|requestBody|Custom||roleName|schema|mirror',
          opKey: 'post /v2/roles',
          scope: 'requestBody',
          field: 'maxLength',
          kind: 'mirror-retired-local',
        },
        ...Array.from({length: 41}, (_, i) => ({
          id: `zdoc-only|post /v2/op-${i}|f.json|requestBody|||field_${i}|field-absent-upstream|`,
          opKey: `post /v2/op-${i}`,
          scope: 'requestBody',
          field: `field_${i}`,
          kind: 'field-absent-upstream',
        })),
        {
          id: 'zdoc-only|get /v2/jobs|32.json|parameter|||Accept:header|param-absent-upstream|',
          opKey: 'get /v2/jobs',
          scope: 'parameter',
          field: 'Accept:header',
          kind: 'param-absent-upstream',
        },
      ],
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const secText = section(body, 'Retirements to confirm (fields/params the upstream no longer has)').join('\n')
  assert.equal(secText.includes('  - `requestBody.roleName` (Custom) → `maxLength`'), true, 'mirror-retired-local shows mirrored parent field and branch')
  assert.equal(secText.includes('#### Fields absent upstream (`field-absent-upstream`) — 41 (39 shown)'), true, 'true per-kind total shown when truncated')
  assert.equal(secText.includes('omitted kinds: param-absent-upstream: 1'), true, 'omitted kind named in overflow note')
})

test('unresolvable subtrees deduplicate repeated scenario branches under one endpoint bullet', () => {
  const inputs = minimalInputs({
    opTitles: {'post /v2/vectordb/collections/create': 'Create Collection'},
    assembleReports: {
      ...minimalInputs().assembleReports,
      unresolvableSubtrees: [
        {id: 'u1', opKey: 'post /v2/vectordb/collections/create', scope: 'requestBody', field: 'schema', category: 'upstream-modified', requiresConfirmation: null},
        {id: 'u2', opKey: 'post /v2/vectordb/collections/create', scope: 'requestBody', field: 'schema', category: 'upstream-modified', requiresConfirmation: null},
      ],
    },
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const secText = section(body, 'Unresolvable subtrees (recursive upstream schemas — handle by hand)').join('\n')
  assert.equal(secText.includes('- `POST /v2/vectordb/collections/create` (Create Collection)\n  - `requestBody.schema` — `upstream-modified` (2 scenario branches)'), true)
})

test('cross-track items aggregate by (opKey, owner) and filter cross-track skips out of actionable skips', () => {
  const crossSkipId = 'upstream-modified|post /v2/vectordb/jobs/import/list|11-import-operations-v2.json|requestBody||||required-array-missing-upstream|'
  const inputs = minimalInputs({
    source: 'milvus-data-plane',
    opTitles: {'post /v2/vectordb/jobs/import/create': 'Create Import Job', 'post /v2/vectordb/jobs/import/list': 'List Import Jobs'},
    decisions: [
      {id: 's0', action: 'skip', diffEntryId: crossSkipId, reason: 'ambiguous required-array change'},
      {id: 's1', action: 'skip', diffEntryId: 'upstream-modified|post /v2/vectordb/entities/search|04-vector.json|requestBody|||limit|required|', reason: 'upstream relaxed\nlimit'},
    ],
    assembleReports: {
      ...minimalInputs().assembleReports,
      crossTrackDeletions: [
        {id: 'c1', opKey: 'post /v2/vectordb/jobs/import/create', scope: 'requestBody', field: 'clusterId', kind: 'field-absent-upstream', ledgerSource: 'zilliz-cloud-control-plane'},
        {id: 'c2', opKey: 'post /v2/vectordb/jobs/import/create', scope: 'requestBody', field: 'clusterId', kind: 'field-absent-upstream', ledgerSource: 'zilliz-cloud-control-plane'},
        {id: 'c3', opKey: 'post /v2/vectordb/jobs/import/create', scope: 'requestBody', field: 'projectId', kind: 'field-absent-upstream', ledgerSource: 'zilliz-cloud-control-plane'},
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
  assert.equal(crossBlock.includes('  - `requestBody.clusterId` (`field-absent-upstream` ×2 branches)'), true)
  const divBlock = detailsBlock(body, 'Applier log & decision divergences (0 applied, 1 actionable skips, 0 rejected)').join('\n')
  assert.equal(divBlock.includes('upstream relaxed limit'), true, 'multiline skip reason normalized')
  assert.equal(divBlock.includes('1 additional skip(s) belong to cross-track operations'), true)
})

test('lifecycle sections render compact pointers, trigger checklist on added-only, and overflow into one note each', () => {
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
    applied: {...minimalInputs().applied, appliedLog: [{diffEntryId: 'e1', kind: 'mirror', targetFragment: '04.json'}], inheritedLifecycle: inherited},
    retireReport: {retired, added: []},
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const lcBlock = detailsBlock(body, 'Lifecycle evidence & inherited attributions (35 retired, 0 added, 35 inherited)').join('\n')
  assert.equal(lcBlock.includes('  - `requestBody` → `f0` — `04-vector-operations-v2.json`, retired by `mirror`'), true)
  assert.equal(lcBlock.includes('  - `requestBody` → `chains[].p0` — added-at `3.0.x` / last-modified `null`'), true)
  const overflowLines = lcBlock.split('\n').filter(line => line.startsWith('- … (5 more'))
  assert.equal(overflowLines.length, 2)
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

test('structured diff.json summarizes param-uncovered concisely, preserves requiredMembership and upstreamValidation', () => {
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
        id: 'upstream-added-param|get /v2/clusters|22.json|parameter|||pageSize:query|param-uncovered|',
        category: 'upstream-added-param',
        opKey: 'get /v2/clusters',
        fragment: '22.json',
        scope: 'parameter',
        field: 'pageSize:query',
        change: {
          kind: 'param-uncovered',
          before: null,
          after: {name: 'pageSize', in: 'query', required: false, description: 'Very long raw parameter description that should not be dumped as raw JSON', schema: {type: 'integer'}},
        },
      },
      {
        id: 'upstream-modified|post /v2/clusters|22.json|requestBody|||cuSize|schema|mirror',
        category: 'upstream-modified',
        opKey: 'post /v2/clusters',
        fragment: '22.json',
        scope: 'requestBody',
        field: 'cuSize',
        change: {kind: 'schema', after: {type: 'integer'}},
        requiredMembership: true,
      },
      {
        id: 'zdoc-only|post /v2/vectordb/users/create|13.json|requestBody|||password|constraint|format',
        category: 'zdoc-only',
        opKey: 'post /v2/vectordb/users/create',
        scope: 'requestBody',
        field: 'password',
        change: {kind: 'constraint', key: 'format', before: 'password', after: null},
      },
    ],
  }
  const body = buildRefreshPrBody(minimalInputs({
    source: 'milvus-data-plane',
    diffDocument,
    opTitles: {'post /v2/vectordb/snapshots/create': 'createSnapshot'},
  }))
  assertBodyIntegrity(body)
  const diffBlock = detailsBlock(body, 'Diff details (3 actionable of 4 total').join('\n')
  assert.equal(diffBlock.includes('added parameter (query, required=false, type="integer")'), true)
  assert.equal(diffBlock.includes('Very long raw parameter description'), false, 'raw param JSON not dumped inline')
  assert.equal(diffBlock.includes('requiredMembership=true'), true)
  assert.equal(diffBlock.includes('upstream validation: "validate: name is required"'), true)
  assert.equal(diffBlock.includes('lifecycle suggestion: x-added-at="3.0.x"'), true)
  assert.equal(diffBlock.includes('| `zdoc-only` (intentional local docs) | 1 |'), true)
})

test('mid-code-fence truncation in fallback diff.md closes the fence cleanly before </details>', () => {
  const fencedDiff = [
    '# diff',
    '',
    '```json',
    ...Array.from({length: 300}, (_, i) => `  "line_${i}": "${'x'.repeat(250)}",`),
    '```',
  ].join('\n')
  const body = buildRefreshPrBody(minimalInputs({fullDiffMd: fencedDiff}))
  assertBodyIntegrity(body)
  assert.match(body, /Report truncated to fit GitHub's PR body limit/u)
})

test('full-cap stress payload stays strictly under GitHub 65536 cap with balanced GFM tags', () => {
  const longProse = `${'Local prose wording with `code` and <include target="zilliz">tag</include>. '.repeat(5)}`
  const inputs = minimalInputs({
    fullDiffMd: Array.from({length: 300}, (_, i) => `- diff line ${i} ${'z'.repeat(250)}`).join('\n'),
    applied: {
      changedFiles: Array.from({length: 10}, (_, i) => `${i}-ops.json`),
      appliedLog: Array.from({length: 80}, (_, i) => ({diffEntryId: `a-${i}`, kind: 'mirror', targetFragment: `${i % 10}-ops.json`})),
      overrides: Array.from({length: 40}, (_, i) => ({id: `ov-${i}`, overrideReason: 'r'.repeat(200)})),
      normalizations: Array.from({length: 40}, (_, i) => ({id: `norm-${i}`, detail: 'n'.repeat(200)})),
      ledgerDrafts: Array.from({length: 60}, (_, i) => ({opKey: `post /v2/grp${i % 6}/op-${i}`, classification: 'deferred', reason: 'custom reason'})),
      inheritedLifecycle: Array.from({length: 50}, (_, i) => ({pointer: `/paths/~1v2~1op-${i}/post/requestBody/content/application~1json/schema/properties/p${i}`, addedAt: '3.0.x', lastModified: '3.0.x'})),
      unaddressedDiffEntries: Array.from({length: 200}, (_, i) => `zdoc-only|post /v2/op-${i}|f.json|requestBody|||field_${i}|constraint|min`),
    },
    decisions: [
      ...Array.from({length: 40}, (_, i) => ({id: `sk-${i}`, action: 'skip', diffEntryId: `upstream-modified|post /v2/sk-${i}|f.json|requestBody|||f${i}|required|`, reason: 'skip reason '.repeat(10)})),
      ...Array.from({length: 30}, (_, i) => ({id: `dev-${i}`, action: 'skip', diffEntryId: `dev-entry-${i}`, adjudication: `src|post /v2/dev-${i}|requestBody||f${i}`, deviationReason: 'deviation '.repeat(10)})),
      ...Array.from({length: 40}, (_, i) => ({id: `al-${i}`, action: 'adopt', diffEntryId: `al-entry-${i}`, adjudication: `src|post /v2/al-${i}|requestBody||f${i}`})),
    ],
    report: {
      summary: {
        candidates: 150,
        adjudications: {
          details: {},
          stale: Array.from({length: 30}, (_, i) => `src|post /v2/stale-${i}|requestBody||f${i}`),
        },
      },
      batches: [{fragment: '22.json', rejected: Array.from({length: 20}, (_, i) => ({reason: `rej-${i} ${'r'.repeat(80)}`}))}],
    },
    assembleReports: {
      descriptionDrift: Array.from({length: 60}, (_, i) => ({
        id: `upstream-modified|get /v2/dr-${i}|f.json|requestBody|||field_${i}|description|`,
        opKey: `get /v2/dr-${i}`,
        scope: 'requestBody',
        field: `field_${i}`,
        before: longProse,
        after: longProse,
        templateProse: false,
      })),
      deletions: Array.from({length: 60}, (_, i) => ({id: `del-${i}`, opKey: `post /v2/del-${i}`, scope: 'requestBody', field: `f_${i}`, kind: 'field-absent-upstream'})),
      crossTrackDeletions: Array.from({length: 50}, (_, i) => ({id: `ct-${i}`, opKey: `post /v2/ct-${i}`, scope: 'requestBody', field: `f_${i}`, kind: 'field-absent-upstream', ledgerSource: 'other'})),
      crossTrackRequiredArrays: Array.from({length: 50}, (_, i) => ({id: `ctr-${i}`, opKey: `post /v2/ctr-${i}`, scope: 'requestBody', ledgerSource: 'other'})),
      unplaced: Array.from({length: 40}, (_, i) => ({id: `up-${i}`, opKey: `post /v2/up-${i}`, scope: 'requestBody', field: `f_${i}`, branchLabels: ['A', 'B', 'C']})),
      pendingConfirmation: Array.from({length: 30}, (_, i) => ({
        id: `pc-${i}`,
        opKey: `post /v2/pc-${i}`,
        scope: 'requestBody',
        field: `data_${i}`,
        reason: 'required-relaxation',
        droppedLocalFields: Array.from({length: 30}, (_, j) => j % 2 === 0 ? `f${j}(minimum)` : `req_${j}`),
      })),
      unresolvableSubtrees: Array.from({length: 30}, (_, i) => ({id: `ur-${i}`, opKey: `post /v2/ur-${i}`, scope: 'requestBody', field: `s_${i}`, category: 'upstream-modified'})),
      placementsApplied: [],
      rejectedPlacements: [],
      reorganizations: Array.from({length: 30}, (_, i) => ({opKey: `post /v2/re-${i}`, scope: 'requestBody', action: 'split', reason: 'split '.repeat(20)})),
      missingDescriptions: [],
    },
    describeReport: {
      describedNodes: 10,
      describedEntries: 5,
      grounding: {},
      degraded: Array.from({length: 30}, (_, i) => ({diffEntryId: `upstream-added-field|post /v2/dd-${i}|f.json|requestBody|||f${i}|field-uncovered|`, path: '', reason: 'no comment'})),
    },
    translateReport: {
      translatedEntries: 10,
      translatedNodes: 20,
      degraded: Array.from({length: 30}, (_, i) => ({diffEntryId: `upstream-added-field|post /v2/td-${i}|f.json|requestBody|||f${i}|field-uncovered|`, reason: 'incomplete'})),
    },
    retireReport: {
      retired: Array.from({length: 40}, (_, i) => ({fragment: '04.json', jsonPointer: `/paths/~1v2~1r-${i}/post/requestBody/content/application~1json/schema/properties/f${i}`, retiredBy: 'mirror'})),
      added: Array.from({length: 40}, (_, i) => ({fragment: '04.json', jsonPointer: `/paths/~1v2~1a-${i}/post/requestBody/content/application~1json/schema/properties/f${i}`, addedBy: 'mirror'})),
    },
    titlesReport: (() => {
      const proposals = Array.from({length: 60}, (_, i) => ({
        key: `titles|post /v2/tp-${i}`,
        file: '22.json',
        method: 'post',
        url: `/v2/tp-${i}`,
        zhTitle: `标题 ${i}`,
        slug: `tp-${i}`,
        source: 'model',
      }))
      return titlesProposalFixture({
        missing: proposals.length,
        pages: 500,
        proposals,
        writtenTitles: proposals.map(({zhTitle, slug}) => ({zhTitle, slug})),
        writtenFragments: proposals.map(({file, method, url}) => `${file} ${method.toUpperCase()} ${url}`),
      })
    })(),
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  assert.equal(body.length <= 60000, true, `stress body should respect default BODY_BUDGET (got ${body.length})`)
})

test('loadRefreshBodyInputs reads diff.json, fragment titles, upstream-spec.yaml, and upstream-skeleton.json', () => {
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
    // Test the real workflow filename `upstream-spec.yaml` (rest-upstream-refresh.yml:170)
    fs.writeFileSync(path.join(root, 'upstream-spec.yaml'), [
      'openapi: 3.0.3',
      'info:',
      '  title: Control Plane',
      '  version: "2.0"',
      'paths:',
      '  /v2/ops/op-0:',
      '    post:',
      '      summary: Upstream Title Should Not Override Fragment',
      '  /v2/new-op:',
      '    get:',
      '      summary: List New Things',
    ].join('\n'))
    fs.writeFileSync(path.join(root, 'upstream-skeleton.json'), JSON.stringify({
      operations: [{method: 'post', path: '/v2/vectordb/snap', handler: 'createSnap'}],
    }))
    const assembleFixture = {...minimalInputs().assembleReports, pendingConfirmation: [pendingEntry(0)]}
    fs.writeFileSync(path.join(stagingDir, 'assemble-reports.json'), JSON.stringify(assembleFixture))
    fs.writeFileSync(path.join(stagingDir, 'decisions.jsonl'), '{"id":"adopt-0","action":"adopt"}\n{"id":"skip-0","action":"skip","diffEntryId":"entry-0","reason":"r"}\n')
    fs.writeFileSync(path.join(stagingDir, 'titles-proposals-report.json'), JSON.stringify({
      mode: 'apply',
      scope: 'titles',
      pages: 3,
      missing: 1,
      conflicts: [],
      deterministicProposals: [],
      modelProposals: [],
      writtenTitles: [{zhTitle: '新建集群', slug: 'create-cluster'}],
      writtenFragments: [],
      complete: true,
      pending: {schemaVersion: '1.0', lane: 'rest', locale: 'zh-CN', scope: 'titles', complete: true, counts: {total: 3, pending: 0, missing: 0, changed: 0, seed: 0, complete: 3}, pending: []},
      proposals: [{key: 'titles|post /v2/clusters/create', file: '22-clusters.json', method: 'post', url: '/v2/clusters/create', zhTitle: '新建集群', slug: 'create-cluster', source: 'model'}],
    }))
    fs.writeFileSync(path.join(appliedDir, 'applied.json'), JSON.stringify({
      ...minimalInputs().applied,
      ledgerDrafts: [{opKey: 'get /v2/new-op', classification: 'deferred'}],
    }))
    const loaded = loadRefreshBodyInputs({root, stagingDir: path.basename(stagingDir), appliedDir: path.basename(appliedDir)})
    assert.equal(loaded.fullDiffMd, '# diff\n')
    assert.deepEqual(loaded.diffDocument, {source: 's', entries: []})
    assert.equal(loaded.opTitles['post /v2/ops/op-0'], 'Create Op Zero', 'local fragment title wins over upstream-spec.yaml')
    assert.equal(loaded.opTitles['get /v2/new-op'], 'List New Things', 'upstream-spec.yaml fills newly added op title')
    assert.equal(loaded.opTitles['post /v2/vectordb/snap'], 'createSnap', 'skeleton handler fills newly added data-plane op')
    assert.equal(loaded.report, null)
    assert.equal(loaded.titlesReport?.proposals?.length, 1, 'the staged titles-proposals report is loaded for the PR body')
    const body = buildRefreshPrBody({...loaded, source: 's', upstreamCommit: UPSTREAM_COMMIT, runId: RUN_ID, repository: REPO})
    assertBodyIntegrity(body)
    assert.equal(body.includes('- `POST /v2/ops/op-0` (Create Op Zero)'), true)
    assert.equal(body.includes('  - `GET /v2/new-op` (List New Things) — `deferred`'), true)
    assert.equal(body.includes('| `POST /v2/clusters/create` | `22-clusters.json` | 新建集群 | `create-cluster` | `model` | `landed` (merging approves) |'), true, 'staged titles report renders through the real loader path')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('renders the freshness delta and the settled-outside sections', () => {
    const body = buildRefreshPrBody(minimalInputs({
        diffDocument: {entries: [], delta: {previousPin: '99ee664ed2fb218199bbcc7af83b43c0f936e22c', new: 3, standing: 7}},
        assembleReports: {
            ...minimalInputs().assembleReports,
            specDivergences: [{id: 'zdoc-only|post /v2/x|01-things-v2.json|response||201|201|response-absent-upstream|',
                opKey: 'post /v2/x', fragment: '01-things-v2.json', scope: 'response', responseStatus: '201', field: '201',
                category: 'zdoc-only', change: {kind: 'response-absent-upstream'},
                divergences: [{key: 'k', facts: ['HttpStatus.CREATED'], upstreamIssue: 'https://github.com/zilliztech/zilliz-cloud/issues/12106'}]}],
            externalOperations: [{opKey: 'get /v2/y', fragment: '02-acl-v2.json', entries: 5, fresh: 2, standing: 3,
                byKind: {description: 4, schema: 1}, ledgerDecidedAt: '2026-10-28'}],
        },
    }))
    assert.match(body, /This round's delta: \*\*3\*\* new, 7 standing \(previous pin `99ee664`\)/)
    const divergences = section(body, 'Known upstream divergences (local truth wins — no action)')
    assert.ok(divergences.some(line => line.includes('status `201`')), 'status entries render as a status descriptor')
    assert.ok(divergences.some(line => line.includes('issues/12106')))
    const external = section(body, 'External operations now documented upstream (reconcile once)')
    assert.ok(external.some(line => line.includes('`GET /v2/y`') || line.includes('get /v2/y')), 'external operation row missing')
    assert.ok(external.some(line => line.includes('2 new') && line.includes('3 standing')))
})

test('both REST sources require complete standing evidence and no decisions to skip review', () => {
  const {restQuiet} = require('../../packages/docs-tooling/src/reference/common/upstream/noop')
  for (const source of ['milvus-data-plane', 'zilliz-cloud-control-plane']) {
    const summary = {}
    buildRefreshPrBody(minimalInputs({source, summary}))
    const inputs = {
      report: {source, upstreamPin: 'new', summary: {rejectedLines: 0}},
      describeReport: {degraded: []}, translateReport: {degraded: []},
      applied: {changedFiles: [], appliedLog: [], titleLog: [], ledgerDrafts: []},
      diffDocument: {source, upstreamPin: 'new', entries: [{freshness: 'standing'}],
        delta: {previousPin: 'old', new: 0, standing: 1}},
    }
    const quiet = () => restQuiet(inputs, summary, 'old', source, 'new')
    assert.equal(quiet(), true)
    summary.openCategoryCount++
    assert.equal(quiet(), false)
    const descriptions = {}
    buildRefreshPrBody(minimalInputs({source, summary: descriptions, assembleReports: {
      descriptionDrift: [{id: 'a', opKey: 'get /items', before: 'a', after: 'b', freshness: 'standing'}],
    }}))
    assert.equal(restQuiet(inputs, descriptions, 'old', source, 'new', true), true)
    assert.equal(restQuiet(inputs, descriptions, 'old', source, 'new', false), false)
    assert.equal(restQuiet(inputs, summary, 'old', source, 'new', true), false)
    summary.openCategoryCount--
    inputs.diffDocument.delta.new++
    assert.equal(quiet(), false)
    inputs.diffDocument.delta.new--
    inputs.translateReport.degraded.push({})
    assert.equal(quiet(), false)
    inputs.translateReport.degraded = []
    delete inputs.diffDocument.delta
    assert.equal(quiet(), false)
  }
})

// ---- PR-13: zh-CN titles.json proposal visibility in the refresh PR body ----

function titlesProposalFixture(overrides = {}) {
  return {
    mode: 'apply',
    scope: 'titles',
    pages: 50,
    missing: 0,
    conflicts: [],
    deterministicProposals: [],
    modelProposals: [],
    writtenTitles: [],
    writtenFragments: [],
    complete: true,
    pending: {
      schemaVersion: '1.0',
      lane: 'rest',
      locale: 'zh-CN',
      scope: 'titles',
      complete: true,
      counts: {total: 50, pending: 0, missing: 0, changed: 0, seed: 0, complete: 50},
      pending: [],
    },
    ...overrides,
  }
}

test('zero missing titles mappings render no proposals section and only the checked-empty label', () => {
  const titlesReport = titlesProposalFixture({pages: 42})
  const summary = {}
  const body = buildRefreshPrBody(minimalInputs({titlesReport, summary}))
  assertBodyIntegrity(body)
  assert.equal(body.includes('titles.json` proposals'), false, 'no proposal section when nothing is missing')
  assert.equal(body.includes('zh-CN title proposal(s)'), false, 'no verdict callout when nothing is missing')
  assert.equal(summary.openCategoryCount, 0, 'zero-proposal titles report adds no decision category')
  assert.equal(body.includes('> No decisions required this round — all categories are empty.'), true)
  // With any other decision section present, the explicit zero label proves the titles check ran.
  const withLedgerDraft = minimalInputs({
    titlesReport,
    applied: {
      ...minimalInputs().applied,
      ledgerDrafts: [{opKey: 'post /v2/new', classification: 'deferred', reason: 'New upstream operation post /v2/new; operation field absent from fragments — needs placement review'}],
    },
  })
  const otherBody = buildRefreshPrBody(withLedgerDraft)
  assertBodyIntegrity(otherBody)
  assert.equal(otherBody.includes('zh-CN titles.json mappings (0 missing across 42 pages)'), true, 'empty label records the checked-clean titles pass')
  assert.equal(otherBody.includes('| zh-CN titles.json proposals |'), false)
})

test('landed titles proposals render identity, mapping, source, status, write-back count, callout, and checklist item', () => {
  const titlesReport = titlesProposalFixture({
    missing: 2,
    proposals: [
      {key: 'titles|post /v2/ops/create-op', file: '22-cluster-operations-v2.json', method: 'post', url: '/v2/ops/create-op', zhTitle: '创建操作', slug: 'create-op', source: 'deterministic'},
      {key: 'titles|get /v2/ops/list', file: '22-cluster-operations-v2.json', method: 'get', url: '/v2/ops/list', zhTitle: '列出操作', slug: 'list-ops', source: 'model'},
    ],
    modelProposals: [{key: 'titles|get /v2/ops/list', file: '22-cluster-operations-v2.json', method: 'get', url: '/v2/ops/list', zhTitle: '列出操作', slug: 'list-ops', source: 'model'}],
    writtenTitles: [
      {zhTitle: '创建操作', slug: 'create-op'},
      {zhTitle: '列出操作', slug: 'list-ops'},
    ],
    writtenFragments: ['22-cluster-operations-v2.json GET /v2/ops/list'],
  })
  const inputs = minimalInputs({
    opTitles: {'post /v2/ops/create-op': 'Create Op', 'get /v2/ops/list': 'List Ops'},
    applied: {...minimalInputs().applied, appliedLog: [{diffEntryId: 'e1', kind: 'mirror', targetFragment: '22-cluster-operations-v2.json'}]},
    titlesReport,
  })
  const body = buildRefreshPrBody(inputs)
  assertBodyIntegrity(body)
  const secText = section(body, 'zh-CN `titles.json` proposals (merging this PR approves them)').join('\n')
  assert.equal(secText.includes('| `POST /v2/ops/create-op` (Create Op) | `22-cluster-operations-v2.json` | 创建操作 | `create-op` | `deterministic` | `landed` (merging approves) |'), true)
  assert.equal(secText.includes('| `GET /v2/ops/list` (List Ops) | `22-cluster-operations-v2.json` | 列出操作 | `list-ops` | `model` | `landed` (merging approves) |'), true)
  assert.equal(secText.includes('merging the PR is the human approval of every mapping'), true)
  assert.equal(secText.includes('wrote the matching `x-i18n.zh-CN.summary` into **1** fragment operation(s)'), true, 'fragment write-back count surfaced')
  assert.equal(body.includes('**2** zh-CN title proposal(s)'), true, 'verdict callout counts the proposals')
  assert.equal(body.includes('| zh-CN titles.json proposals | 2 |'), true, 'at-a-glance row carries the count and jump link')
  assert.equal(section(body, 'Review checklist').join('\n').includes('- [ ] The zh-CN `titles.json` proposal mappings above are correct'), true, 'checklist asks the reviewer to confirm the mappings')
  assert.equal(body.includes('Full titles proposal listing'), false, 'small set renders inline without a collapsed listing')
})

test('large titles proposal sets cap the visible table, collapse the tail under details, and link the run artifact', () => {
  const proposals = Array.from({length: 205}, (_, i) => ({
    key: `titles|post /v2/ops/op-${i}`,
    file: '22-ops.json',
    method: 'post',
    url: `/v2/ops/op-${i}`,
    zhTitle: `操作 ${i}`,
    slug: `op-${i}`,
    source: i % 2 === 0 ? 'deterministic' : 'model',
  }))
  const titlesReport = titlesProposalFixture({
    missing: proposals.length,
    proposals,
    writtenTitles: proposals.map(({zhTitle, slug}) => ({zhTitle, slug})),
  })
  const body = buildRefreshPrBody(minimalInputs({titlesReport}))
  assertBodyIntegrity(body)
  const sec = section(body, 'zh-CN `titles.json` proposals (merging this PR approves them)')
  const detailsStart = sec.findIndex(line => line === '<details>')
  const visiblePart = detailsStart === -1 ? sec : sec.slice(0, detailsStart)
  const secText = sec.join('\n')
  const visibleRows = visiblePart.filter(line => /^\| `POST /u.test(line))
  assert.equal(visibleRows.length, 40, 'visible table capped at LIMITS.titlesProposals')
  assert.equal(visiblePart.join('\n').includes('`op-40`'), false, 'entries beyond the keep stay out of the visible table')
  assert.equal(secText.includes('- … (165 more proposal(s) in [run artifact'), true, 'visible overflow note links the run artifact')
  const fullListing = detailsBlock(body, 'Full titles proposal listing (205 entries)').join('\n')
  assert.equal(fullListing.includes('`op-40`'), true, 'collapsed listing carries the tail entries')
  assert.equal(fullListing.includes('`op-199`'), true, 'collapsed listing renders up to its own keep')
  assert.equal(fullListing.includes('`op-204`'), false, 'collapsed listing itself stays capped')
  assert.equal(fullListing.includes('- … (5 more proposal(s) in [run artifact'), true, 'collapsed listing overflow also points at the artifact')
})

test('titles proposal cells escape pipes, HTML, and newlines, balance code spans, and conflicts render escaped', () => {
  const riskyTitle = '创建 | 删除 <script>alert(1)</script> `odd\n第二行'
  const titlesReport = titlesProposalFixture({
    missing: 2,
    proposals: [
      {key: 'titles|post /v2/ops/risky', file: '22.json', method: 'post', url: '/v2/ops/risky', zhTitle: riskyTitle, slug: 'create-ops', source: 'model'},
    ],
    writtenTitles: [{zhTitle: riskyTitle, slug: 'create-ops'}],
    conflicts: [
      {zhTitle: '冲突 <em>标题</em>', detail: '"冲突 <em>标题</em>" would map to both "a" (post /x) and "b" (post /y) | decide the mapping by hand'},
    ],
    complete: false,
  })
  const body = buildRefreshPrBody(minimalInputs({titlesReport}))
  assertBodyIntegrity(body)
  assert.equal(body.includes('<script>'), false, 'raw HTML never reaches the PR body')
  assert.equal(body.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true, 'HTML escaped, not stripped')
  const secText = section(body, 'zh-CN `titles.json` proposals (merging this PR approves them)').join('\n')
  assert.equal(secText.includes('创建 \\| 删除'), true, 'pipe escaped inside the table cell')
  assert.equal(secText.includes('第二行'), true, 'newline collapsed so the row stays one line')
  const row = secText.split('\n').find(line => line.includes('`create-ops`'))
  assert.ok(row)
  assert.equal((row.match(/`/gu) ?? []).length % 2, 0, 'odd backtick count in the zh title stays balanced')
  assert.equal(secText.includes('#### zh title conflicts — never auto-resolved (1)'), true, 'conflicts render under their own sub-heading')
  assert.equal(body.includes('&lt;em&gt;标题&lt;/em&gt;'), true, 'conflict detail HTML escaped')
  assert.equal(secText.includes('(post /y) \\| decide the mapping by hand'), true, 'conflict detail pipe escaped')
})

test('report-mode titles runs render pending statuses, the untranslated remainder, and zero-write wording', () => {
  const titlesReport = titlesProposalFixture({
    mode: 'report',
    missing: 2,
    deterministicProposals: [
      {key: 'titles|post /v2/ops/known', file: '22.json', method: 'post', url: '/v2/ops/known', zhTitle: '已知操作', slug: 'known-op', source: 'deterministic'},
    ],
    complete: false,
  })
  const body = buildRefreshPrBody(minimalInputs({titlesReport}))
  assertBodyIntegrity(body)
  const secText = section(body, 'zh-CN `titles.json` proposals (merging this PR approves them)').join('\n')
  assert.equal(secText.includes('This run was `report` mode: nothing was written'), true)
  assert.equal(secText.includes('`pending` (not written)'), true, 'report-mode entries never claim to be landed')
  assert.equal(secText.includes('`landed`'), false)
  assert.equal(secText.includes('**1** untranslated operation(s) still need a shared-stage model proposal'), true, 'remainder without a zh summary is explicit')
  assert.equal(secText.includes('`titles-pending.json` only'), true, 'untranslated remainder points at the pending artifact')
  assert.equal(section(body, 'Review checklist').join('\n').includes('merging this PR approves every mapping'), false, 'report mode wrote nothing, so no approval checklist item')
})

test('loadRefreshBodyInputs defaults titlesReport to null when the stage did not run', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'refresh-pr-body-notitles-'))
  try {
    const stagingDir = path.join(root, 'rest-upstream-staging')
    const appliedDir = path.join(root, 'rest-upstream-applied')
    fs.mkdirSync(path.join(stagingDir, 'diff'), {recursive: true})
    fs.mkdirSync(appliedDir, {recursive: true})
    fs.writeFileSync(path.join(stagingDir, 'diff', 'diff.md'), '# diff\n')
    fs.writeFileSync(path.join(appliedDir, 'applied.json'), JSON.stringify(minimalInputs().applied))
    const loaded = loadRefreshBodyInputs({root, stagingDir: path.basename(stagingDir), appliedDir: path.basename(appliedDir)})
    assert.equal(loaded.titlesReport, null, 'report-mode runs and older artifacts keep rendering without a titles section')
  } finally {
    fs.rmSync(root, {recursive: true, force: true})
  }
})

test('oversized titles proposal tables fall back to an artifact pointer inside the caller budget', () => {
  const proposals = Array.from({length: 45}, (_, i) => ({
    key: `titles|post /v2/ops/op-${i}`,
    file: '22.json',
    method: 'post',
    url: `/v2/ops/op-${i}`,
    zhTitle: `操作 ${'很长的标题'.repeat(30)} ${i}`,
    slug: `op-${i}`,
    source: 'model',
  }))
  const titlesReport = titlesProposalFixture({
    missing: proposals.length,
    proposals,
    writtenTitles: proposals.map(({zhTitle, slug}) => ({zhTitle, slug})),
  })
  const body = buildRefreshPrBody(minimalInputs({titlesReport, bodyBudget: 4000}))
  assert.equal(body.length <= 4000, true, `body respects the caller budget (got ${body.length})`)
  assert.equal(body.includes("Proposal table omitted to stay within GitHub's PR body limit"), true, 'compact fallback replaces the table when over budget')
  assert.equal(body.includes('titles-proposals-report.json'), true, 'fallback points at the retained artifact report')
  assertBodyIntegrity(body)
})
