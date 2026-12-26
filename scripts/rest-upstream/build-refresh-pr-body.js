#!/usr/bin/env node
'use strict'

// Builds the PR body for the rest-upstream-refresh workflow. Extracted from
// the "Open the refresh pull request" step of
// .github/workflows/rest-upstream-refresh.yml (which now just invokes this
// module) so the formatting and overflow behavior are unit-testable; the step
// keeps the PAT push and `gh pr create`. Read-only over the run's staged
// evidence: RUNNER_TEMP/STAGING holds the diff/decision/assemble reports and
// touched fragment copies, RUNNER_TEMP/APPLIED holds the applied change set
// report, and RUNNER_TEMP may also hold the fetched upstream spec or skeleton
// used to resolve titles for newly added upstream operations.
//
// Overflow discipline (run 46576113085 regression): every report list can
// exceed its display keep. Slice real entries with `head(list, keep)` BEFORE
// mapping/grouping, and render the overflow note as its own line AFTER the
// mapped entries — never inject a sentinel string into a data list.
//
// Budget & GFM discipline: GitHub caps a PR body at 65536 characters. We
// enforce a hard ceiling (`HARD_BODY_CAP = 65000`, default `BODY_BUDGET =
// 60000`). The elastic diff section truncates strictly inside its `<details>`
// wrapper (closing any open code fence before appending the truncation notice),
// and if the remaining sections alone exceed the cap, lower-priority blocks
// are shed progressively to artifact pointers so `gh pr create` never fails.

const fs = require('node:fs')
const path = require('node:path')
const {
  makeItem,
  renderItemsFromReport,
} = require('../../packages/docs-tooling/src/reference/common/upstream/cloud-only-adjudication')

const BODY_BUDGET = 60000
const HARD_BODY_CAP = 65000

const LIMITS = {
  ledgerDrafts: 40,
  titlesProposals: 40,
  titlesProposalsFull: 200,
  titlesConflicts: 20,
  degraded: 20,
  staleAdjudications: 20,
  deviatedDecisions: 20,
  pendingConfirmation: 20,
  specDivergences: 40,
  externalOperations: 40,
  droppedFieldsPerEntry: 12,
  deletions: 40,
  unresolvableSubtrees: 20,
  unplaced: 30,
  reorganizations: 20,
  descriptionDrift: 40,
  templateGroups: 15,
  crossTrackDeletions: 40,
  crossTrackRequiredArrays: 40,
  retiredLifecycle: 30,
  addedLifecycle: 30,
  inheritedLifecycle: 30,
  skips: 30,
  rejected: 10,
  alignedDecisions: 30,
  overrides: 15,
  normalizations: 15,
  unaddressed: 30,
}

const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace'])
const PROSE_CHANGE_KINDS = new Set(['description', 'summary'])
const BOILERPLATE_LEDGER_REASON = /^New upstream operation .+; operation field absent from fragments — needs placement review$/u
// Matches mirror.js SCALAR_CONSTRAINT_KEYS plus standard OpenAPI schema
// constraint keywords emitted into `droppedLocalFields`.
const SCHEMA_CONSTRAINT_KEYWORDS = new Set([
  'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum',
  'minLength', 'maxLength', 'pattern', 'format', 'enum',
  'minItems', 'maxItems', 'uniqueItems', 'multipleOf',
  'minProperties', 'maxProperties',
  'default', 'nullable', 'deprecated',
])

const RETIREMENT_KIND_META = [
  {
    kind: 'mirror-retired-local',
    heading: 'Mirror retired local constraints or fields (`mirror-retired-local`)',
    gloss: 'The structural mirror rebuilt a subtree to match upstream and dropped a local constraint or inner field.',
  },
  {
    kind: 'param-absent-upstream',
    heading: 'Parameters absent upstream (`param-absent-upstream`)',
    gloss: 'Query, path, or header parameters documented locally are no longer declared upstream.',
  },
  {
    kind: 'field-absent-upstream',
    heading: 'Fields absent upstream (`field-absent-upstream`)',
    gloss: 'Request or response fields documented locally are no longer present in the upstream schema.',
  },
]

function emptyAssembleReports() {
  return {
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
    adjudicationDeviations: [],
    specDivergences: [],
    externalOperations: [],
  }
}

function collectTitlesFromOpenApiDoc(doc, target, overwrite = false) {
  if (!doc || typeof doc !== 'object' || !doc.paths || typeof doc.paths !== 'object') return
  for (const [endpoint, pathItem] of Object.entries(doc.paths)) {
    if (!pathItem || typeof pathItem !== 'object') continue
    for (const [method, operation] of Object.entries(pathItem)) {
      const lower = method.toLowerCase()
      if (!HTTP_METHODS.has(lower) || !operation || typeof operation !== 'object') continue
      const summary = typeof operation.summary === 'string' ? operation.summary.trim() : ''
      if (!summary) continue
      const opKey = `${lower} ${endpoint}`
      if (overwrite || !target[opKey]) target[opKey] = summary
    }
  }
}

function collectTitlesFromJsonDir(dirPath, target, overwrite = false) {
  if (!dirPath || !fs.existsSync(dirPath)) return
  let entries
  try {
    entries = fs.readdirSync(dirPath).filter(name => name.endsWith('.json')).sort()
  } catch {
    return
  }
  for (const name of entries) {
    try {
      const doc = JSON.parse(fs.readFileSync(path.join(dirPath, name), 'utf8'))
      collectTitlesFromOpenApiDoc(doc, target, overwrite)
    } catch {
      // Non-fragment JSON (e.g., applied.json, titles.json) is ignored safely.
    }
  }
}

function collectTitlesFromUpstreamArtifacts(root, target) {
  if (!root || !fs.existsSync(root)) return
  for (const ext of ['.json', '.yaml', '.yml']) {
    const specPath = path.join(root, `upstream-spec${ext}`)
    if (!fs.existsSync(specPath)) continue
    try {
      let specDoc
      if (ext === '.json') {
        specDoc = JSON.parse(fs.readFileSync(specPath, 'utf8'))
      } else {
        const {loadSpecFile} = require(path.join(__dirname, '..', '..', 'packages', 'docs-tooling', 'src', 'reference', 'rest', 'upstreamDiff', 'cli'))
        specDoc = loadSpecFile(specPath).document
      }
      collectTitlesFromOpenApiDoc(specDoc, target, false)
    } catch {
      // Best-effort title enrichment must never fail PR body generation.
    }
  }
  const skeletonPath = path.join(root, 'upstream-skeleton.json')
  if (fs.existsSync(skeletonPath)) {
    try {
      const skeleton = JSON.parse(fs.readFileSync(skeletonPath, 'utf8'))
      for (const op of skeleton?.operations ?? []) {
        if (!op || typeof op.method !== 'string' || typeof op.path !== 'string') continue
        const opKey = `${op.method.toLowerCase()} ${op.path}`
        const title = typeof op.summary === 'string' && op.summary.trim()
          ? op.summary.trim()
          : (typeof op.handler === 'string' && op.handler.trim() ? op.handler.trim() : '')
        if (title && !target[opKey]) target[opKey] = title
      }
    } catch {
      // Best-effort title enrichment must never fail PR body generation.
    }
  }
}

// Loads the run's staged evidence the way the workflow step did. Optional
// reports default to the pre-stage empty shapes so an older run still renders.
function loadRefreshBodyInputs({root, stagingDir, appliedDir}) {
  const join = (...parts) => path.join(root, ...parts)
  const readJson = (...parts) => JSON.parse(fs.readFileSync(join(...parts), 'utf8'))
  const fullDiffMd = fs.readFileSync(join(stagingDir, 'diff', 'diff.md'), 'utf8')
  const diffJsonPath = join(stagingDir, 'diff', 'diff.json')
  const diffDocument = fs.existsSync(diffJsonPath) ? readJson(stagingDir, 'diff', 'diff.json') : null
  const applied = readJson(appliedDir, 'applied.json')
  const decisionsPath = join(stagingDir, 'decisions.jsonl')
  const decisions = fs.existsSync(decisionsPath)
    ? fs.readFileSync(decisionsPath, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
    : []
  const report = fs.existsSync(join(stagingDir, 'decision-report.json'))
    ? readJson(stagingDir, 'decision-report.json')
    : null
  const assembleReports = fs.existsSync(join(stagingDir, 'assemble-reports.json'))
    ? {...emptyAssembleReports(), ...readJson(stagingDir, 'assemble-reports.json')}
    : emptyAssembleReports()
  const describeReport = fs.existsSync(join(stagingDir, 'describe-report.json'))
    ? readJson(stagingDir, 'describe-report.json')
    : null
  const translateReport = fs.existsSync(join(stagingDir, 'translate-report.json'))
    ? readJson(stagingDir, 'translate-report.json')
    : null
  const retireReport = fs.existsSync(join(appliedDir, 'lifecycle-evidence-retirements.json'))
    ? readJson(appliedDir, 'lifecycle-evidence-retirements.json')
    : null
  // PR-9 (H13) titles proposals report, staged by the land step when it ran
  // scripts/rest-upstream/titles-proposals.js (write modes only). Optional so
  // report-mode runs and older artifacts still render.
  const titlesReport = fs.existsSync(join(stagingDir, 'titles-proposals-report.json'))
    ? readJson(stagingDir, 'titles-proposals-report.json')
    : null
  const opTitles = {}
  // Prefer local fragment summaries (post-apply overrides staged), then fill
  // newly added upstream operations from the fetched spec or Go skeleton.
  collectTitlesFromJsonDir(join(stagingDir, 'fragments'), opTitles, true)
  collectTitlesFromJsonDir(join(appliedDir), opTitles, true)
  collectTitlesFromUpstreamArtifacts(root, opTitles)
  return {
    fullDiffMd,
    diffDocument,
    applied,
    decisions,
    report,
    assembleReports,
    describeReport,
    translateReport,
    retireReport,
    titlesReport,
    opTitles,
  }
}

function head(list, keep) {
  return list.slice(0, keep)
}

function sanitizeInline(value, fallback = '') {
  if (value === null || value === undefined) return fallback
  const text = String(value).replace(/\r?\n/gu, ' ').replace(/\s+/gu, ' ').trim()
  return text || fallback
}

function githubHeadingSlug(heading) {
  return String(heading)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/ /g, '-')
}

function formatArtifactRef(runId, repository) {
  if (runId && repository) {
    return `[run artifact \`rest-upstream-refresh-${runId}\`](https://github.com/${repository}/actions/runs/${runId})`
  }
  if (runId) return `run artifact \`rest-upstream-refresh-${runId}\``
  return 'the run artifact'
}

function overflowNote(total, shown, runId, repository, noun = 'more', extra = '') {
  if (total <= shown) return []
  return [`- … (${total - shown} ${noun} in ${formatArtifactRef(runId, repository)}${extra})`]
}

function normalizeOpKey(opKey) {
  if (typeof opKey !== 'string') return ''
  const match = /^([a-zA-Z]+)\s+(\S.*)$/u.exec(opKey.trim())
  if (!match) return opKey.trim()
  return `${match[1].toLowerCase()} ${match[2]}`
}

function formatOpKey(opKey) {
  if (typeof opKey !== 'string') return String(opKey ?? '')
  const match = /^([a-zA-Z]+)\s+(\S.*)$/u.exec(opKey.trim())
  if (!match) return opKey.trim()
  return `${match[1].toUpperCase()} ${match[2]}`
}

function lookupOpTitle(opKey, opTitles) {
  if (!opKey || !opTitles) return null
  const normalized = normalizeOpKey(opKey)
  const raw = opTitles[opKey] ?? opTitles[normalized] ?? opTitles[formatOpKey(opKey)]
  return typeof raw === 'string' && raw.trim() ? sanitizeInline(raw) : null
}

function formatEndpoint(opKey, opTitles, suffix = '') {
  const title = lookupOpTitle(opKey, opTitles)
  const base = title ? `\`${formatOpKey(opKey)}\` (${title})` : `\`${formatOpKey(opKey)}\``
  return suffix ? `${base}${suffix}` : base
}

function parseDiffEntryId(id) {
  if (typeof id !== 'string') return null
  const parts = id.split('|')
  if (parts.length < 9) return null
  return {
    category: parts[0],
    opKey: parts[1],
    fragment: parts[2],
    scope: parts[3],
    branch: parts[4],
    responseStatus: parts[5],
    field: parts[6],
    changeKind: parts[7],
    changeKey: parts.slice(8).join('|'),
  }
}

function parseAdjudicationKey(key) {
  if (typeof key !== 'string') return null
  const pipeParts = key.split('|')
  if (pipeParts.length >= 5) {
    return {
      source: pipeParts[0],
      opKey: pipeParts[1],
      scope: pipeParts[2],
      branch: pipeParts[3],
      fieldPath: pipeParts.slice(4).join('|'),
    }
  }
  const colonParts = key.split(':')
  if (colonParts.length >= 3 && /^[a-zA-Z]+\s+\//u.test(colonParts[1])) {
    return {
      source: colonParts[0],
      opKey: colonParts[1],
      scope: '',
      branch: '',
      fieldPath: colonParts.slice(2).join(':'),
    }
  }
  return null
}

function formatFieldDescriptor(field, scope = '', branch = '', responseStatus = '') {
  if (field) {
    const paramMatch = /^([^:]+):(path|query|header|cookie)(?:#(\d+))?$/u.exec(field)
    if (paramMatch) {
      const [, name, location, copyIdx] = paramMatch
      return copyIdx !== undefined ? `\`${name}\` (${location}, #${copyIdx})` : `\`${name}\` (${location})`
    }
  }
  const parts = []
  if (field) {
    const qualified = scope && scope !== 'parameter' && scope !== 'operation' && !field.startsWith(`${scope}.`)
      ? `${scope}.${field}`
      : field
    parts.push(`\`${qualified}\``)
  } else if (scope) {
    parts.push(`\`${scope}\``)
  } else {
    parts.push('`(operation)`')
  }
  const quals = []
  if (responseStatus) quals.push(`status ${responseStatus}`)
  if (branch) quals.push(sanitizeInline(branch))
  if (quals.length) parts.push(`(${quals.join(', ')})`)
  return parts.join(' ')
}

function escapeTableCell(value, maxLength = 240, {escapeHtml = true} = {}) {
  if (value === null || value === undefined) return '*(none)*'
  let text = typeof value === 'string' ? value : JSON.stringify(value)
  text = text.replace(/\r?\n/gu, ' ').replace(/\s+/gu, ' ').trim()
  if (text.length > maxLength) text = `${text.slice(0, maxLength - 1)}…`
  if ((text.match(/`/gu) ?? []).length % 2 === 1) text += '`'
  if (escapeHtml) text = text.replace(/</gu, '&lt;').replace(/>/gu, '&gt;')
  return text.replace(/\|/gu, '\\|')
}

function resourceGroupOf(opKey) {
  const normalized = normalizeOpKey(opKey)
  const space = normalized.indexOf(' ')
  const endpoint = space >= 0 ? normalized.slice(space + 1) : normalized
  const segments = endpoint.split('/').filter(Boolean)
  if (segments.length >= 2 && /^v\d+$/u.test(segments[0])) {
    if (segments[1] === 'vectordb' && segments.length >= 3) {
      return `/${segments[0]}/${segments[1]}/${segments[2]}`
    }
    return `/${segments[0]}/${segments[1]}`
  }
  return segments.length ? `/${segments[0]}` : '(other)'
}

function groupByInOrder(items, keyFn) {
  const map = new Map()
  for (const item of items) {
    const key = keyFn(item)
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(item)
  }
  return map
}

function wrapDetails(summary, innerLines) {
  const body = Array.isArray(innerLines) ? innerLines.join('\n') : String(innerLines)
  return [
    '<details>',
    `<summary>${summary}</summary>`,
    '',
    body,
    '',
    '</details>',
  ]
}

function decodePointerToken(token) {
  return token.replace(/~1/gu, '/').replace(/~0/gu, '~')
}

function compactSchemaTail(tokens) {
  const parts = []
  let i = 0
  while (i < tokens.length) {
    const tok = tokens[i]
    if (tok === 'properties' && i + 1 < tokens.length) {
      parts.push(parts.length ? `.${tokens[i + 1]}` : tokens[i + 1])
      i += 2
      continue
    }
    if (tok === 'items') {
      parts.push('[]')
      i += 1
      continue
    }
    if ((tok === 'oneOf' || tok === 'anyOf' || tok === 'allOf') && i + 1 < tokens.length) {
      parts.push(`[${tok}#${tokens[i + 1]}]`)
      i += 2
      continue
    }
    if (tok === 'additionalProperties') {
      parts.push('.*')
      i += 1
      continue
    }
    parts.push(parts.length ? `.${tok}` : tok)
    i += 1
  }
  return parts.join('') || '(root)'
}

function parseOpenApiPointer(pointer) {
  if (typeof pointer !== 'string' || !pointer.startsWith('/paths/')) return null
  const rawTokens = pointer.slice(1).split('/').map(decodePointerToken)
  if (rawTokens.length < 3 || rawTokens[0] !== 'paths') return null
  const endpoint = rawTokens[1]
  const method = rawTokens[2].toLowerCase()
  if (!HTTP_METHODS.has(method)) return null
  const opKey = `${method} ${endpoint}`
  const rest = rawTokens.slice(3)
  if (rest.length === 0) return {opKey, scope: 'operation', fieldPath: '(operation)'}
  if (rest[0] === 'requestBody') {
    const schemaIdx = rest.indexOf('schema')
    const tail = schemaIdx >= 0 ? rest.slice(schemaIdx + 1) : rest.slice(1)
    return {opKey, scope: 'requestBody', fieldPath: compactSchemaTail(tail)}
  }
  if (rest[0] === 'responses' && rest.length >= 2) {
    const status = rest[1]
    const schemaIdx = rest.indexOf('schema')
    const tail = schemaIdx >= 0 ? rest.slice(schemaIdx + 1) : rest.slice(2)
    return {opKey, scope: `response ${status}`, fieldPath: compactSchemaTail(tail)}
  }
  if (rest[0] === 'parameters') {
    return {opKey, scope: 'parameter', fieldPath: rest.slice(1).join('.') || '(parameters)'}
  }
  return {opKey, scope: rest[0], fieldPath: compactSchemaTail(rest.slice(1))}
}

function splitDroppedFields(droppedLocalFields) {
  const constraints = []
  const fieldsOrRequired = []
  for (const item of droppedLocalFields ?? []) {
    if (SCHEMA_CONSTRAINT_KEYWORDS.has(item)) {
      constraints.push(item)
      continue
    }
    const parenMatch = /\(([^()]+)\)$/u.exec(item)
    if (parenMatch && SCHEMA_CONSTRAINT_KEYWORDS.has(parenMatch[1])) constraints.push(item)
    else fieldsOrRequired.push(item)
  }
  return {constraints, fieldsOrRequired}
}

function formatCappedCodeList(items, limit) {
  const shown = head(items, limit).map(item => `\`${item}\``)
  if (items.length > limit) shown.push(`… (+${items.length - limit} more)`)
  return shown.join(', ')
}

function summarizeSubtree(subtree) {
  if (!subtree || typeof subtree !== 'object') return JSON.stringify(subtree)
  const names = subtree.properties ? Object.keys(subtree.properties) : []
  const parts = [`type=${JSON.stringify(subtree.type ?? null)}`]
  if (names.length) parts.push(`properties=[${names.join(', ')}]`)
  if (subtree.items) parts.push(`items=${summarizeSubtree(subtree.items)}`)
  return parts.join(' ')
}

function demoteHeadings(markdown) {
  return String(markdown).split('\n').map(line => {
    const match = /^(#{1,3})\s+(.*)$/u.exec(line)
    if (!match) return line
    return `**${match[2]}**`
  }).join('\n')
}

function truncateMarkdownSafely(text, budget, notice) {
  if (text.length <= budget) return text
  const fenceCloseReserve = 6 // "\n```\n\n"
  const innerBudget = budget - notice.length - fenceCloseReserve
  if (innerBudget <= 0) return notice
  const kept = []
  let used = 0
  let inCodeFence = false
  for (const line of text.split('\n')) {
    if (used + line.length + 1 > innerBudget) break
    kept.push(line)
    used += line.length + 1
    if (/^```/u.test(line.trimStart())) inCodeFence = !inCodeFence
  }
  const parts = []
  if (kept.length > 0) parts.push(kept.join('\n'))
  if (inCodeFence) parts.push('```')
  parts.push('', notice)
  return parts.join('\n').trimStart()
}

function renderDiffFromStructured(diffDocument, {crossTrackIds, opTitles}) {
  const accountedCounts = new Map()
  const bumpAccounted = label => accountedCounts.set(label, (accountedCounts.get(label) ?? 0) + 1)
  const actionable = []

  for (const entry of diffDocument.entries ?? []) {
    if (entry.category === 'zdoc-only') {
      bumpAccounted('`zdoc-only` (intentional local docs)')
      continue
    }
    if (entry.ledgerStatus === 'classified') {
      bumpAccounted(`\`${entry.category}\` (already classified in ledger)`)
      continue
    }
    if (PROSE_CHANGE_KINDS.has(entry.change?.kind)) {
      bumpAccounted('Description/summary drift (see Description drift above)')
      continue
    }
    if (crossTrackIds.has(entry.id)) {
      bumpAccounted('Cross-track owned (see Cross-track items above)')
      continue
    }
    actionable.push(entry)
  }

  const lines = []
  if (actionable.length === 0) {
    lines.push('No unarchived actionable diff entries remain outside the sections above.')
  } else {
    lines.push(`Showing **${actionable.length}** actionable diff entr(ies) (excluding \`zdoc-only\`, ledger-\`classified\`, prose-only, and cross-track items):`, '')
    const byOp = groupByInOrder(actionable, entry => entry.opKey)
    for (const opKey of [...byOp.keys()].sort()) {
      const entries = byOp.get(opKey)
      const fragment = entries.find(entry => entry.fragment)?.fragment
      const suffix = fragment ? ` — \`${fragment}\`` : ''
      lines.push(`- ${formatEndpoint(opKey, opTitles, suffix)}`)
      for (const entry of entries) {
        const fieldLabel = formatFieldDescriptor(entry.field, entry.scope, entry.branch, entry.responseStatus)
        const change = entry.change ?? {}
        let detail
        if (change.kind === 'schema') {
          detail = `schema mirror (${summarizeSubtree(change.after)})`
            + (entry.droppedLocalFields?.length ? `; drops: ${formatCappedCodeList(entry.droppedLocalFields, LIMITS.droppedFieldsPerEntry)}` : '')
            + (entry.requiredMembership !== undefined && entry.requiredMembership !== null ? `; requiredMembership=${JSON.stringify(entry.requiredMembership)}` : '')
        } else if (change.kind === 'field-uncovered' && change.after && typeof change.after === 'object') {
          detail = `added field (${summarizeSubtree(change.after)})`
        } else if (change.kind === 'param-uncovered' && change.after && typeof change.after === 'object') {
          const schemaSummary = change.after.schema ? `, ${summarizeSubtree(change.after.schema)}` : ''
          detail = `added parameter (${change.after.in ?? 'unknown'}, required=${Boolean(change.after.required)}${schemaSummary})`
        } else if (change.key) {
          detail = `${change.kind} \`${change.key}\`: ${JSON.stringify(change.before)} → ${JSON.stringify(change.after)}`
        } else if ((change.before !== null && change.before !== undefined) || (change.after !== null && change.after !== undefined)) {
          detail = `${change.kind}: ${JSON.stringify(change.before)} → ${JSON.stringify(change.after)}`
        } else {
          detail = change.kind || 'changed'
        }
        const flags = [
          entry.requiresConfirmation ? `confirm with R&D (${entry.requiresConfirmation})` : null,
          entry.unresolvableSubtree ? 'recursive upstream subtree' : null,
        ].filter(Boolean)
        lines.push(`  - ${fieldLabel} (**${entry.category}**): ${detail}${flags.length ? ` [${flags.join('; ')}]` : ''}`)
        for (const validationLine of entry.upstreamValidation ?? []) {
          lines.push(`    - upstream validation: ${JSON.stringify(validationLine)}`)
        }
        if (entry.lifecycle) {
          const suggested = ['x-added-at', 'x-last-modified', 'x-deprecated-since']
            .filter(key => key in entry.lifecycle)
            .map(key => `${key}=${JSON.stringify(entry.lifecycle[key])}`)
            .join(' ')
          if (suggested) lines.push(`    - lifecycle suggestion: ${suggested}`)
        }
      }
    }
  }

  if (accountedCounts.size > 0) {
    lines.push('', '**Accounted-for entries omitted from the inline list above:**', '')
    lines.push('| Category | Count |', '|---|---:|')
    for (const [label, count] of [...accountedCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
      lines.push(`| ${label} | ${count} |`)
    }
  }

  return {
    markdown: lines.join('\n'),
    actionableCount: actionable.length,
    totalCount: (diffDocument.entries ?? []).length,
  }
}

function summarizeAppliedTargets(appliedLog) {
  const byTarget = new Map()
  for (const entry of appliedLog ?? []) {
    let target
    if (entry.targetFragment) target = `\`${entry.targetFragment}\``
    else if (entry.kind === 'ledgerDraft') target = '`(ledger)`'
    else if (entry.kind === 'title') target = '`(titles)`'
    else target = '`(other)`'
    if (!byTarget.has(target)) byTarget.set(target, {total: 0, kinds: new Map()})
    const bucket = byTarget.get(target)
    bucket.total += 1
    const kind = entry.kind || 'update'
    bucket.kinds.set(kind, (bucket.kinds.get(kind) ?? 0) + 1)
  }
  return [...byTarget.entries()].sort((a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0]))
}

function summarizeUnaddressedCategories(unaddressedDiffEntries) {
  const counts = new Map()
  for (const item of unaddressedDiffEntries ?? []) {
    const id = typeof item === 'string' ? item : (item && typeof item.id === 'string' ? item.id : '')
    const parsed = parseDiffEntryId(id)
    const category = parsed ? parsed.category : 'other'
    counts.set(category, (counts.get(category) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

function buildDynamicChecklist({
  upstreamCommit,
  applied,
  assembleReports,
  describeReport,
  translateReport,
  retireReport,
  titlesReport = null,
  staleCount,
  deviationCount,
}) {
  const appliedLog = applied.appliedLog ?? []
  const changedFiles = applied.changedFiles ?? []
  const ledgerDrafts = applied.ledgerDrafts ?? []
  const overrides = applied.overrides ?? []
  const inheritedLifecycle = applied.inheritedLifecycle ?? []
  const touchedFragments = changedFiles.length > 0
    ? changedFiles.length
    : new Set(appliedLog.map(entry => entry.targetFragment).filter(Boolean)).size
  const isLockOnly = appliedLog.length === 0 && touchedFragments === 0

  if (isLockOnly) {
    const lockOnlyItems = [
      `- [ ] Confirm the lock pin is bumped to \`${upstreamCommit}\` in this commit (lock-only verification round).`,
    ]
    if ((titlesReport?.proposals?.length ?? 0) > 0) {
      lockOnlyItems.push('- [ ] The zh-CN `titles.json` proposal mappings above are correct — merging this PR approves every mapping and any model-proposed `x-i18n.zh-CN.summary` write-back.')
    }
    lockOnlyItems.push('- [ ] Review any open items under **Decisions required** and the unaddressed remainder before merging.')
    return lockOnlyItems
  }

  const items = []
  items.push(`- [ ] Lock pin is bumped to \`${upstreamCommit}\` in the same commit (atomic adoption).`)
  if (touchedFragments > 0) {
    items.push('- [ ] Mirrored/added field subtrees match the upstream API change and preserve local prose, links, and `x-*` attributes (no denylist terms).')
  }
  if (ledgerDrafts.length > 0 || appliedLog.some(entry => entry.kind === 'title')) {
    items.push('- [ ] New upstream operations (`ledger.json` drafts) are adjudicated (adopt / reject / keep deferred) and any adopted operations carry a zh-CN `titles.json` mapping; no operation was removed.')
  }
  if ((titlesReport?.proposals?.length ?? 0) > 0) {
    items.push('- [ ] The zh-CN `titles.json` proposal mappings above are correct — merging this PR approves every mapping and any model-proposed `x-i18n.zh-CN.summary` write-back.')
  }
  if ((translateReport?.translatedEntries ?? 0) > 0 || (translateReport?.degraded?.length ?? 0) > 0) {
    items.push('- [ ] Machine translations (`zh-CN` / `ja-JP`) read naturally (upstream-copied `zh-CN` is API-truth) and degraded translation entries are handled manually.')
  }
  if ((describeReport?.describedNodes ?? 0) > 0 || (describeReport?.degraded?.length ?? 0) > 0) {
    items.push('- [ ] Model-drafted field descriptions make only evidence-backed claims and degraded nodes are described manually.')
  }
  if ((assembleReports.deletions?.length ?? 0) > 0) {
    items.push('- [ ] Retired fields/params listed under **Retirements to confirm** are genuinely gone upstream before deleting them.')
  }
  if ((assembleReports.pendingConfirmation?.length ?? 0) > 0) {
    items.push('- [ ] Required/constraint relaxations under **Pending confirmations** are verified with R&D or live wire behavior.')
  }
  if (overrides.length > 0) {
    items.push('- [ ] Entries flagged `requiresConfirmation` that were applied carry a valid `overrideReason`.')
  }
  if ((assembleReports.unresolvableSubtrees?.length ?? 0) > 0) {
    items.push('- [ ] Recursive-subtree entries under **Unresolvable subtrees** receive a hand-written fragment update or explicit defer.')
  }
  if ((assembleReports.placementsApplied?.length ?? 0) > 0 || (assembleReports.unplaced?.length ?? 0) > 0) {
    items.push('- [ ] Scenario-tab placements (`oneOf` / `anyOf`) place each new field under the semantically right tab(s).')
  }
  if ((retireReport?.retired?.length ?? 0) > 0 || (retireReport?.added?.length ?? 0) > 0) {
    items.push('- [ ] Retired/relocated lifecycle-evidence elements all sit inside mirrored/added subtrees.')
  }
  if (inheritedLifecycle.length > 0) {
    items.push('- [ ] Inherited lifecycle attributions attribute the right release track to each newly added node.')
  }
  if (staleCount > 0 || deviationCount > 0) {
    items.push('- [ ] Stale prior adjudications and stance deviations are re-verified and updated in `adjudications.json` if needed.')
  }
  return items
}

function buildRefreshPrBody({
  fullDiffMd,
  diffDocument = null,
  applied,
  decisions = [],
  report = null,
  assembleReports: rawAssembleReports = null,
  describeReport = null,
  translateReport = null,
  retireReport = null,
  titlesReport = null,
  opTitles = {},
  source,
  upstreamCommit,
  runId,
  repository = null,
  bodyBudget = BODY_BUDGET,
  summary = null,
}) {
  const effectiveCap = Math.min(bodyBudget, HARD_BODY_CAP)
  const artifactRef = formatArtifactRef(runId, repository)
  const assembleReports = {...emptyAssembleReports(), ...(rawAssembleReports ?? {})}
  const appliedLog = applied.appliedLog ?? []
  const changedFiles = applied.changedFiles ?? []
  const overrides = applied.overrides ?? []
  const normalizations = applied.normalizations ?? []
  const ledgerDrafts = applied.ledgerDrafts ?? []
  const inheritedLifecycle = applied.inheritedLifecycle ?? []
  const unaddressedDiffEntries = applied.unaddressedDiffEntries ?? []

  const priorDetails = report?.summary?.adjudications?.details ?? {}
  const priorMeta = key => {
    const info = priorDetails[key]
    if (!info) return ''
    const date = typeof info.decidedAt === 'string' && info.decidedAt.trim()
      ? info.decidedAt.slice(0, 10)
      : 'unknown'
    const ref = Number.isInteger(info.pr)
      ? `PR #${info.pr}`
      : (info.upstreamIssue ? info.upstreamIssue : 'adjudications.json')
    return ` (decided ${date}, ${ref})`
  }

  const crossTrackDeletions = assembleReports.crossTrackDeletions ?? []
  const crossTrackRequiredArrays = assembleReports.crossTrackRequiredArrays ?? []
  const crossTrackIds = new Set([
    ...crossTrackDeletions.map(entry => entry.id),
    ...crossTrackRequiredArrays.map(entry => entry.id),
  ].filter(Boolean))

  const allSkips = decisions.filter(decision => decision.action === 'skip')
  const actionableSkips = allSkips.filter(skip => !crossTrackIds.has(skip.diffEntryId))
  const crossTrackSkips = allSkips.filter(skip => crossTrackIds.has(skip.diffEntryId))
  const rejectedLines = (report?.batches ?? []).flatMap(batch =>
    (batch.rejected ?? []).map(entry => ({fragment: batch.fragment, reason: entry.reason})))

  const translatedDegraded = translateReport?.degraded ?? []
  const describedDegraded = describeReport?.degraded ?? []
  const totalDegraded = translatedDegraded.length + describedDegraded.length

  // PR-13: PR-9 (H13) lands zh-CN `titles.json` proposals in the refresh
  // commit and reports them only through the run artifact. Render them in the
  // PR body so the reviewer sees exactly what merging approves. This is
  // read-only over the staged `titles-proposals-report.json` — the artifact
  // (plus `titles-pending.json`) stays the full audit source, write modes
  // still fail closed on conflicts, and report mode still makes zero paid
  // calls.
  const titlesEntries = (titlesReport?.proposals?.length ?? 0) > 0
    ? titlesReport.proposals
    : (titlesReport?.deterministicProposals ?? [])
  const titlesConflicts = titlesReport?.conflicts ?? []
  const titlesMissingCount = titlesReport?.missing ?? titlesEntries.length
  const titlesPagesChecked = titlesReport?.pages ?? null
  const titlesWrittenKeys = new Set((titlesReport?.writtenTitles ?? [])
    .map(entry => `${entry.zhTitle}\u0000${entry.slug}`))
  const titlesReportOnly = Boolean(titlesReport) && (titlesReport.mode ?? 'report') === 'report'
  const titlesFragmentWrites = titlesReport?.writtenFragments?.length ?? 0
  const titlesUntranslated = Math.max(titlesMissingCount - titlesEntries.length, 0)

  const deviatedDecisions = decisions.filter(decision => decision.adjudication !== undefined && decision.deviationReason !== undefined)
  const alignedDecisions = decisions.filter(decision => decision.adjudication !== undefined && decision.deviationReason === undefined)
  const staleAdjudications = report?.summary?.adjudications?.stale ?? []
  const staleAndDeviationCount = deviatedDecisions.length + staleAdjudications.length

  const allDescriptionDrift = assembleReports.descriptionDrift ?? []
  const substantiveDrift = allDescriptionDrift.filter(entry => !entry.templateProse)
  const templateDrift = allDescriptionDrift.filter(entry => entry.templateProse)

  const deletions = assembleReports.deletions ?? []
  const pendingConfirmation = assembleReports.pendingConfirmation ?? []
  const unresolvableSubtrees = assembleReports.unresolvableSubtrees ?? []
  const unplaced = assembleReports.unplaced ?? []
  const reorganizations = assembleReports.reorganizations ?? []
  // 2026-12-06: drift settled outside the decision lane. `specDivergences`
  // carries entries a fresh `spec-divergence` adjudication already resolved on
  // the wire-truth side; `externalOperations` collapses the bootstrapped
  // `external` operations the upstream spec now documents into one row each.
  const specDivergences = assembleReports.specDivergences ?? []
  const externalOperations = assembleReports.externalOperations ?? []
  // Freshness (2026-12-06): the diff compares the whole upstream tree, so every
  // round re-reports standing differences. Entries annotated from a second diff
  // at the previous pin say which of them this round actually moved.
  const freshnessOf = entry => (entry?.freshness === 'new' ? 'new' : entry?.freshness === 'standing' ? 'standing' : null)
  const freshCount = list => list.filter(entry => freshnessOf(entry) === 'new').length
  const freshTag = entry => (freshnessOf(entry) === 'new' ? ' **[new]**' : '')
  const freshNote = list => {
    if (!list.some(entry => freshnessOf(entry) !== null)) return ''
    const fresh = freshCount(list)
    return ` — **${fresh} new this round**, ${list.length - fresh} standing`
  }

  // ---- Build Decisions required subsections ----
  const decisionHeadings = {
    newOps: 'New upstream operations (landed as deferred — adjudicate before merge)',
    degraded: 'Degraded entries requiring manual action',
    stale: 'Stale adjudications and stance deviations',
    pending: 'Pending confirmations (mirror would retire a required member)',
    retirements: 'Retirements to confirm (fields/params the upstream no longer has)',
    unresolvable: 'Unresolvable subtrees (recursive upstream schemas — handle by hand)',
    unplaced: 'Unplaced additions (need a scenario-tab decision)',
    reorg: 'Branch reorganization proposals (reported, never executed)',
    descriptionDrift: 'Description drift (harvest manually — never auto-adopted)',
  }

  const decisionSummaryRows = []
  const decisionSections = [] // { key, text, compactFallback? }
  const emptyDecisionLabels = []

  // 1. New upstream operations (ledgerDrafts)
  if (ledgerDrafts.length > 0) {
    decisionSummaryRows.push({
      label: 'New upstream operations (landed as `deferred`)',
      count: ledgerDrafts.length,
      heading: decisionHeadings.newOps,
    })
    const shown = head(ledgerDrafts, LIMITS.ledgerDrafts)
    const byGroup = groupByInOrder(shown, entry => resourceGroupOf(entry.opKey || entry.id || ''))
    const secLines = [
      `### ${decisionHeadings.newOps}`,
      '',
      `**${ledgerDrafts.length}** new upstream operation(s) were conservatively landed as \`deferred\` in \`ledger.json\`. Decide whether to adopt, reject, or keep each deferred in a follow-up commit on this branch.`,
      '',
    ]
    for (const group of [...byGroup.keys()].sort()) {
      const items = byGroup.get(group)
      secLines.push(`- **\`${group}\`** (${items.length})`)
      for (const item of items) {
        const opKey = item.opKey || item.id || '(unknown)'
        const classification = item.classification || 'deferred'
        const rawReason = sanitizeInline(item.reason)
        const customReason = rawReason && !BOILERPLATE_LEDGER_REASON.test(rawReason)
          ? ` — ${rawReason}`
          : ''
        secLines.push(`  - ${formatEndpoint(opKey, opTitles)} — \`${classification}\`${customReason}`)
      }
    }
    secLines.push(...overflowNote(ledgerDrafts.length, shown.length, runId, repository))
    decisionSections.push({key: 'newOps', text: secLines.join('\n')})
  } else {
    emptyDecisionLabels.push('New upstream operations (0)')
  }

  // 1b. zh-CN titles.json proposals (PR-9 landed them; PR-13 makes them
  // readable here instead of artifact-only).
  if (titlesEntries.length > 0 || titlesConflicts.length > 0) {
    const heading = 'zh-CN `titles.json` proposals (merging this PR approves them)'
    const pagesNote = titlesPagesChecked !== null ? ` of **${titlesPagesChecked}** zh page(s) checked` : ''
    decisionSummaryRows.push({
      label: titlesEntries.length > 0 ? 'zh-CN titles.json proposals' : 'zh-CN titles.json conflicts (decide by hand)',
      count: titlesEntries.length + titlesConflicts.length,
      heading,
    })
    const secLines = [
      `### ${heading}`,
      '',
      `**${titlesMissingCount}** operation(s)${pagesNote} lack a \`titles.json\` zh title mapping. ` + (titlesReportOnly
        ? 'This run was `report` mode: nothing was written, so the entries below stay pending.'
        : 'The proposals below are landed in this refresh commit — merging the PR is the human approval of every mapping.'),
      '',
    ]
    const renderProposalTable = keep => {
      const shown = head(titlesEntries, keep)
      const lines = [
        '| Operation | Fragment | Proposed zh title | Slug | Source | Status |',
        '|---|---|---|---|---|---|',
        ...shown.map(entry => {
          const opKey = `${entry.method} ${entry.url}`
          const landed = !titlesReportOnly && titlesWrittenKeys.has(`${entry.zhTitle}\u0000${entry.slug}`)
          const cells = [
            escapeTableCell(formatEndpoint(opKey, opTitles)),
            escapeTableCell(`\`${sanitizeInline(entry.file, '(unknown fragment)')}\``),
            escapeTableCell(entry.zhTitle, 120),
            escapeTableCell(`\`${sanitizeInline(entry.slug, '(no slug)')}\``),
            `\`${entry.source === 'deterministic' ? 'deterministic' : 'model'}\``,
            landed ? '`landed` (merging approves)' : '`pending` (not written)',
          ]
          return `| ${cells.join(' | ')} |`
        }),
      ]
      lines.push(...overflowNote(titlesEntries.length, shown.length, runId, repository, 'more proposal(s)'))
      return lines
    }
    secLines.push(...renderProposalTable(LIMITS.titlesProposals))
    if (titlesReportOnly && titlesUntranslated > 0) {
      secLines.push('', `- **${titlesUntranslated}** untranslated operation(s) still need a shared-stage model proposal; \`report\` mode makes zero paid calls, so they remain listed in \`titles-pending.json\` only.`)
    }
    if (titlesFragmentWrites > 0) {
      secLines.push('', `- Model-proposed titles also wrote the matching \`x-i18n.zh-CN.summary\` into **${titlesFragmentWrites}** fragment operation(s) in this commit, so the zh page title resolves to the mapping.`)
    }
    if (titlesConflicts.length > 0) {
      const shownConflicts = head(titlesConflicts, LIMITS.titlesConflicts)
      secLines.push('', `#### zh title conflicts — never auto-resolved (${titlesConflicts.length})`, '')
      for (const conflict of shownConflicts) {
        secLines.push(`- ${escapeTableCell(conflict.detail, 200)}`)
      }
      secLines.push(...overflowNote(titlesConflicts.length, shownConflicts.length, runId, repository, 'more conflict(s)'))
    }
    if (titlesEntries.length > LIMITS.titlesProposals) {
      secLines.push('', ...wrapDetails(
        `Full titles proposal listing (${titlesEntries.length} entries)`,
        renderProposalTable(LIMITS.titlesProposalsFull).join('\n'),
      ))
    }
    decisionSections.push({
      key: 'titles',
      text: secLines.join('\n').trimEnd(),
      compactFallback: [
        `### ${heading}`,
        '',
        `**${titlesMissingCount}** operation(s) lack a \`titles.json\` zh title mapping${titlesConflicts.length > 0 ? ` and **${titlesConflicts.length}** conflict(s) need a hand decision` : ''}; ${titlesReportOnly ? 'report mode wrote nothing and the proposals stay pending' : 'the proposal mappings are landed in this commit — merging approves them'}.`,
        `> Proposal table omitted to stay within GitHub's PR body limit — see ${artifactRef} (\`titles-proposals-report.json\`).`,
      ].join('\n').trimEnd(),
    })
  } else if (titlesReport) {
    emptyDecisionLabels.push(`zh-CN titles.json mappings (0 missing across ${titlesPagesChecked ?? 'n/a'} pages)`)
  }

  // 2. Degraded entries (translation + description)
  if (totalDegraded > 0) {
    decisionSummaryRows.push({
      label: 'Degraded entries (not applied / undescribed)',
      count: totalDegraded,
      heading: decisionHeadings.degraded,
    })
    const secLines = [
      `### ${decisionHeadings.degraded}`,
      '',
      `**${totalDegraded}** entr(ies) failed automated translation or description drafting and need manual completion before merge.`,
      '',
    ]
    if (translatedDegraded.length > 0) {
      const shown = head(translatedDegraded, LIMITS.degraded)
      secLines.push(`#### Translation degraded — NOT applied (${translatedDegraded.length})`, '')
      const grouped = groupByInOrder(shown, entry => {
        const parsed = parseDiffEntryId(entry.diffEntryId)
        return parsed ? `${parsed.opKey}||${parsed.fragment}` : `(unparsed)||${entry.diffEntryId}`
      })
      for (const [groupKey, items] of grouped) {
        const [opKey, fragment] = groupKey.split('||')
        if (opKey === '(unparsed)') {
          for (const item of items) {
            secLines.push(`- \`${item.diffEntryId}\` — ${sanitizeInline(item.reason, '(no reason recorded)')}`)
          }
        } else {
          const suffix = fragment ? ` — \`${fragment}\`` : ''
          secLines.push(`- ${formatEndpoint(opKey, opTitles, suffix)}`)
          for (const item of items) {
            const parsed = parseDiffEntryId(item.diffEntryId)
            const fieldDesc = formatFieldDescriptor(parsed.field, parsed.scope, parsed.branch, parsed.responseStatus)
            secLines.push(`  - ${fieldDesc} — ${sanitizeInline(item.reason, '(no reason recorded)')}`)
          }
        }
      }
      secLines.push(...overflowNote(translatedDegraded.length, shown.length, runId, repository), '')
    }
    if (describedDegraded.length > 0) {
      const shown = head(describedDegraded, LIMITS.degraded)
      secLines.push(`#### Description degraded — landed undescribed (${describedDegraded.length})`, '')
      const grouped = groupByInOrder(shown, entry => {
        const parsed = parseDiffEntryId(entry.diffEntryId)
        return parsed ? `${parsed.opKey}||${parsed.fragment}` : '(unparsed)'
      })
      for (const [groupKey, items] of grouped) {
        if (groupKey === '(unparsed)') {
          for (const item of items) {
            secLines.push(`- \`${item.diffEntryId}\``)
            secLines.push(`  - \`${item.path || '(root)'}\` — ${sanitizeInline(item.reason, '(no reason recorded)')}`)
          }
        } else {
          const [opKey, fragment] = groupKey.split('||')
          const suffix = fragment ? ` — \`${fragment}\`` : ''
          secLines.push(`- ${formatEndpoint(opKey, opTitles, suffix)}`)
          for (const item of items) {
            const parsed = parseDiffEntryId(item.diffEntryId)
            const fieldDesc = formatFieldDescriptor(parsed.field, parsed.scope, parsed.branch, parsed.responseStatus)
            const target = item.path ? `${fieldDesc} → \`${item.path}\`` : fieldDesc
            secLines.push(`  - ${target} — ${sanitizeInline(item.reason, '(no reason recorded)')}`)
          }
        }
      }
      secLines.push(...overflowNote(describedDegraded.length, shown.length, runId, repository))
    }
    decisionSections.push({key: 'degraded', text: secLines.join('\n').trimEnd()})
  } else {
    emptyDecisionLabels.push('Degraded entries (0)')
  }

  // 3. Stale adjudications and stance deviations
  if (staleAndDeviationCount > 0) {
    decisionSummaryRows.push({
      label: 'Stale adjudications & stance deviations',
      count: staleAndDeviationCount,
      heading: decisionHeadings.stale,
    })
    const shownStale = head(staleAdjudications, LIMITS.staleAdjudications)
    const shownDeviations = head(deviatedDecisions, LIMITS.deviatedDecisions)
    const secLines = [
      `### ${decisionHeadings.stale}`,
      '',
      'Recorded facts in `adjudications.json` either went **STALE** (cited upstream literals no longer hold) or the decision stage emitted a **DEVIATION**. Re-verify before merge.',
      '',
    ]
    const groupedItems = []
    for (const key of shownStale) {
      const parsed = parseAdjudicationKey(key)
      groupedItems.push({
        opKey: parsed?.opKey || null,
        fieldLabel: parsed?.fieldPath ? formatFieldDescriptor(parsed.fieldPath, parsed.scope, parsed.branch) : `\`${key}\``,
        detail: `**STALE** (\`${key}\`${priorMeta(key)}): recorded literals no longer hold in the upstream payload; re-adjudicate and update \`adjudications.json\``,
      })
    }
    for (const decision of shownDeviations) {
      const parsedAdj = parseAdjudicationKey(decision.adjudication)
      const parsedDiff = parseDiffEntryId(decision.diffEntryId)
      const opKey = parsedAdj?.opKey || parsedDiff?.opKey || null
      const fieldLabel = parsedAdj?.fieldPath
        ? formatFieldDescriptor(parsedAdj.fieldPath, parsedAdj.scope, parsedAdj.branch)
        : (parsedDiff ? formatFieldDescriptor(parsedDiff.field, parsedDiff.scope, parsedDiff.branch, parsedDiff.responseStatus) : `\`${decision.diffEntryId}\``)
      groupedItems.push({
        opKey,
        fieldLabel,
        detail: `**DEVIATION** → \`${decision.action}\` (from \`${decision.adjudication}\`${priorMeta(decision.adjudication)}): ${sanitizeInline(decision.deviationReason)}`,
      })
    }
    const byOp = groupByInOrder(groupedItems, item => item.opKey || '(other)')
    for (const [opKey, items] of byOp) {
      if (opKey === '(other)') {
        for (const item of items) secLines.push(`- ${item.fieldLabel} — ${item.detail}`)
      } else {
        secLines.push(`- ${formatEndpoint(opKey, opTitles)}`)
        for (const item of items) secLines.push(`  - ${item.fieldLabel} — ${item.detail}`)
      }
    }
    secLines.push(...overflowNote(staleAdjudications.length, shownStale.length, runId, repository, 'more stale adjudication(s)'))
    secLines.push(...overflowNote(deviatedDecisions.length, shownDeviations.length, runId, repository, 'more deviation(s)'))
    decisionSections.push({key: 'stale', text: secLines.join('\n')})
  } else {
    emptyDecisionLabels.push('Stale adjudications & deviations (0)')
  }

  // 4. Pending confirmations
  if (pendingConfirmation.length > 0) {
    decisionSummaryRows.push({
      label: 'Pending confirmations (required/constraint relaxation)',
      count: pendingConfirmation.length,
      heading: decisionHeadings.pending,
    })
    const shown = head(pendingConfirmation, LIMITS.pendingConfirmation)
    const secLines = [
      `### ${decisionHeadings.pending}`,
      '',
      `**${pendingConfirmation.length}** mirrored field(s) were held back because adopting upstream would relax or drop required members or constraints. Confirm with R&D before applying manually.${freshNote(pendingConfirmation)}`,
      '',
    ]
    const byOp = groupByInOrder(shown, entry => entry.opKey)
    for (const [opKey, entries] of byOp) {
      secLines.push(`- ${formatEndpoint(opKey, opTitles)}`)
      for (const entry of entries) {
        const parsedId = parseDiffEntryId(entry.id)
        const fieldDesc = formatFieldDescriptor(entry.field, entry.scope, entry.branch || parsedId?.branch || '', entry.responseStatus || parsedId?.responseStatus || '')
        secLines.push(`  - ${fieldDesc}${freshTag(entry)} — \`${entry.reason}\``)
        const {constraints, fieldsOrRequired} = splitDroppedFields(entry.droppedLocalFields)
        if (constraints.length > 0) {
          secLines.push(`    - Would drop constraints (${constraints.length}): ${formatCappedCodeList(constraints, LIMITS.droppedFieldsPerEntry)}`)
        }
        if (fieldsOrRequired.length > 0) {
          secLines.push(`    - Would drop local fields / required members (${fieldsOrRequired.length}): ${formatCappedCodeList(fieldsOrRequired, LIMITS.droppedFieldsPerEntry)}`)
        }
      }
    }
    secLines.push(...overflowNote(pendingConfirmation.length, shown.length, runId, repository))
    decisionSections.push({key: 'pending', text: secLines.join('\n')})
  } else {
    emptyDecisionLabels.push('Pending confirmations (0)')
  }

  // 5. Retirements to confirm
  if (deletions.length > 0) {
    decisionSummaryRows.push({
      label: 'Retirements to confirm',
      count: deletions.length,
      heading: decisionHeadings.retirements,
    })
    const totalByKind = groupByInOrder(deletions, entry => entry.kind || 'other')
    const shown = head(deletions, LIMITS.deletions)
    const shownByKind = groupByInOrder(shown, entry => entry.kind || 'other')
    const secLines = [
      `### ${decisionHeadings.retirements}`,
      '',
      `**${deletions.length}** local field(s)/parameter(s) are absent upstream. Verify each is genuinely removed in production before deleting (a container rename reports inner fields as absent; \`mirror-retired-local\` can be a constraint-only loss).${freshNote(deletions)}`,
      '',
    ]
    const orderedKinds = [
      ...RETIREMENT_KIND_META.filter(meta => shownByKind.has(meta.kind)),
      ...[...shownByKind.keys()]
        .filter(kind => !RETIREMENT_KIND_META.some(meta => meta.kind === kind))
        .map(kind => ({kind, heading: `Other retirements (\`${kind}\`)`, gloss: null})),
    ]
    for (const meta of orderedKinds) {
      const entries = shownByKind.get(meta.kind)
      const totalForKind = totalByKind.get(meta.kind)?.length ?? entries.length
      const countNote = entries.length < totalForKind ? `${totalForKind} (${entries.length} shown)` : `${totalForKind}`
      secLines.push(`#### ${meta.heading} — ${countNote}`, '')
      if (meta.gloss) secLines.push(meta.gloss, '')
      const byOp = groupByInOrder(entries, entry => entry.opKey)
      for (const [opKey, opEntries] of byOp) {
        secLines.push(`- ${formatEndpoint(opKey, opTitles)}`)
        for (const entry of opEntries) {
          const parsedId = parseDiffEntryId(entry.id)
          const branch = entry.branch || parsedId?.branch || ''
          const status = entry.responseStatus || parsedId?.responseStatus || ''
          if (entry.kind === 'mirror-retired-local' && parsedId?.field && parsedId.field !== entry.field) {
            const parentDesc = formatFieldDescriptor(parsedId.field, entry.scope, branch, status)
            secLines.push(`  - ${parentDesc} → \`${entry.field}\`${freshTag(entry)}`)
          } else {
            secLines.push(`  - ${formatFieldDescriptor(entry.field, entry.scope, branch, status)}${freshTag(entry)}`)
          }
        }
      }
      secLines.push('')
    }
    const omittedKinds = [...totalByKind.keys()]
      .filter(kind => !shownByKind.has(kind))
      .map(kind => `${kind}: ${totalByKind.get(kind).length}`)
    const extraOmitted = omittedKinds.length ? `; omitted kinds: ${omittedKinds.join(', ')}` : ''
    const overflow = overflowNote(deletions.length, shown.length, runId, repository, 'more', extraOmitted)
    if (overflow.length) secLines.push(...overflow)
    decisionSections.push({key: 'retirements', text: secLines.join('\n').trimEnd()})
  } else {
    emptyDecisionLabels.push('Retirements to confirm (0)')
  }

  // 6. Unresolvable subtrees
  if (unresolvableSubtrees.length > 0) {
    decisionSummaryRows.push({
      label: 'Unresolvable subtrees (recursive schemas)',
      count: unresolvableSubtrees.length,
      heading: decisionHeadings.unresolvable,
    })
    const shown = head(unresolvableSubtrees, LIMITS.unresolvableSubtrees)
    const secLines = [
      `### ${decisionHeadings.unresolvable}`,
      '',
      `**${unresolvableSubtrees.length}** entr(ies) carry a self-referential upstream schema (nested struct fields, sub-aggregations); no finite mirror value exists, so nothing was written automatically.`,
      '',
    ]
    const byOp = groupByInOrder(shown, entry => entry.opKey)
    for (const [opKey, entries] of byOp) {
      secLines.push(`- ${formatEndpoint(opKey, opTitles)}`)
      const byFieldSig = groupByInOrder(entries, entry => `${entry.field || ''}|${entry.scope || ''}|${entry.category || ''}|${entry.requiresConfirmation || ''}`)
      for (const groupEntries of byFieldSig.values()) {
        const sample = groupEntries[0]
        const fieldDesc = formatFieldDescriptor(sample.field, sample.scope)
        const branches = [...new Set(groupEntries.map(entry => entry.branch).filter(Boolean))]
        const branchNote = branches.length
          ? ` (branches: ${branches.join(', ')})`
          : (groupEntries.length > 1 ? ` (${groupEntries.length} scenario branches)` : '')
        const flags = [sample.category, sample.requiresConfirmation].filter(Boolean).map(flag => `\`${flag}\``).join(', ')
        secLines.push(`  - ${fieldDesc} — ${flags}${branchNote}`)
      }
    }
    secLines.push(...overflowNote(unresolvableSubtrees.length, shown.length, runId, repository))
    decisionSections.push({key: 'unresolvable', text: secLines.join('\n')})
  } else {
    emptyDecisionLabels.push('Unresolvable subtrees (0)')
  }

  // 7. Unplaced additions
  if (unplaced.length > 0) {
    decisionSummaryRows.push({
      label: 'Unplaced additions (pick scenario tab)',
      count: unplaced.length,
      heading: decisionHeadings.unplaced,
    })
    const shown = head(unplaced, LIMITS.unplaced)
    const secLines = [
      `### ${decisionHeadings.unplaced}`,
      '',
      `**${unplaced.length}** new upstream field(s) could not be assigned to a \`oneOf\`/\`anyOf\` scenario tab automatically.`,
      '',
    ]
    const byOp = groupByInOrder(shown, entry => entry.opKey)
    for (const [opKey, entries] of byOp) {
      secLines.push(`- ${formatEndpoint(opKey, opTitles)}`)
      for (const entry of entries) {
        const parsedId = parseDiffEntryId(entry.id)
        const status = entry.responseStatus || parsedId?.responseStatus || ''
        const tabs = (entry.branchLabels ?? []).map(label => `\`${sanitizeInline(label)}\``).join(' | ')
        secLines.push(`  - ${formatFieldDescriptor(entry.field, entry.scope, '', status)} — candidate tabs: ${tabs || '(none)'}`)
      }
    }
    secLines.push(...overflowNote(unplaced.length, shown.length, runId, repository))
    decisionSections.push({key: 'unplaced', text: secLines.join('\n')})
  } else {
    emptyDecisionLabels.push('Unplaced additions (0)')
  }

  // 8. Branch reorganization proposals
  if (reorganizations.length > 0) {
    decisionSummaryRows.push({
      label: 'Branch reorganization proposals',
      count: reorganizations.length,
      heading: decisionHeadings.reorg,
    })
    const shown = head(reorganizations, LIMITS.reorganizations)
    const secLines = [
      `### ${decisionHeadings.reorg}`,
      '',
    ]
    const byOp = groupByInOrder(shown, entry => entry.opKey)
    for (const [opKey, entries] of byOp) {
      secLines.push(`- ${formatEndpoint(opKey, opTitles)}`)
      for (const entry of entries) {
        secLines.push(`  - \`${entry.scope}\` — **${entry.action}**: ${sanitizeInline(entry.reason)}`)
      }
    }
    secLines.push(...overflowNote(reorganizations.length, shown.length, runId, repository))
    decisionSections.push({key: 'reorg', text: secLines.join('\n')})
  } else {
    emptyDecisionLabels.push('Branch reorganization proposals (0)')
  }

  // 9. Description drift (substantive per-endpoint tables + collapsed template copy)
  if (allDescriptionDrift.length > 0) {
    decisionSummaryRows.push({
      label: substantiveDrift.length > 0
        ? `Description drift (${substantiveDrift.length} substantive, ${templateDrift.length} template copy)`
        : `Description drift (${templateDrift.length} template copy only)`,
      count: allDescriptionDrift.length,
      heading: decisionHeadings.descriptionDrift,
    })
    const headerLines = [
      `### ${decisionHeadings.descriptionDrift}`,
      '',
      `**${allDescriptionDrift.length}** upstream description/summary drift(s) total (**${substantiveDrift.length}** substantive, **${templateDrift.length}** repeated template copy). Descriptions stay local and are never auto-adopted.`,
      '',
    ]
    const secLines = [...headerLines]
    if (substantiveDrift.length > 0) {
      const shown = head(substantiveDrift, LIMITS.descriptionDrift)
      secLines.push(`#### Substantive prose drift (${substantiveDrift.length}${substantiveDrift.length > shown.length ? `, first ${shown.length} shown` : ''}${freshNote(substantiveDrift)})`, '')
      const byOp = groupByInOrder(shown, entry => entry.opKey)
      for (const [opKey, entries] of byOp) {
        secLines.push(`**${formatEndpoint(opKey, opTitles)}**`, '')
        secLines.push('| Field | Local (current) | Upstream |', '|---|---|---|')
        for (const entry of entries) {
          const parsedId = parseDiffEntryId(entry.id)
          const proseKind = parsedId?.changeKind || entry.scope || 'operation'
          const status = entry.responseStatus || parsedId?.responseStatus || ''
          const fieldLabel = entry.field
            ? formatFieldDescriptor(entry.field, entry.scope, entry.branch, status)
            : `\`${proseKind}\`${entry.branch ? ` (${sanitizeInline(entry.branch)})` : ''}`
          secLines.push(`| ${escapeTableCell(`${fieldLabel}${freshTag(entry)}`, 120)} | ${escapeTableCell(entry.before)} | ${escapeTableCell(entry.after)} |`)
        }
        secLines.push('')
      }
      const overflow = overflowNote(substantiveDrift.length, shown.length, runId, repository)
      if (overflow.length) secLines.push(...overflow, '')
    }
    if (templateDrift.length > 0) {
      const byAfter = groupByInOrder(templateDrift, entry => typeof entry.after === 'string' ? entry.after : JSON.stringify(entry.after))
      const sortedGroups = [...byAfter.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
      const shownGroups = head(sortedGroups, LIMITS.templateGroups)
      const tableLines = [
        '| Repeated upstream wording | Count | Sample fields |',
        '|---|---:|---|',
        ...shownGroups.map(([wording, items]) => {
          const fields = [...new Set(items.map(item =>
            item.field ? formatFieldDescriptor(item.field, '', item.branch) : '`operation`'))].slice(0, 4).join(', ')
          return `| ${escapeTableCell(wording, 160)} | ${items.length} | ${escapeTableCell(fields, 200)} |`
        }),
      ]
      if (sortedGroups.length > shownGroups.length) {
        const remainingCount = sortedGroups.slice(shownGroups.length).reduce((sum, [, items]) => sum + items.length, 0)
        tableLines.push('', `- … (${sortedGroups.length - shownGroups.length} more repeated wording group(s), ${remainingCount} entr(ies), in ${artifactRef})`)
      }
      const entryWord = templateDrift.length === 1 ? 'entry' : 'entries'
      secLines.push(...wrapDetails(`Template copy drift (${templateDrift.length} ${entryWord} — shared upstream boilerplate, usually noise)`, tableLines))
    }
    decisionSections.push({
      key: 'descriptionDrift',
      text: secLines.join('\n').trimEnd(),
      compactFallback: [
        ...headerLines,
        `> Detailed description-drift tables omitted to stay within GitHub's PR body limit — see ${artifactRef} (\`assemble-reports.json\`).`,
      ].join('\n').trimEnd(),
    })
  } else {
    emptyDecisionLabels.push('Description drift (0)')
  }

  // ---- Settled outside the decision lane (2026-12-06) ----
  // Two report-only surfaces that replace hundreds of daily field questions:
  // wire-truth divergences already recorded in adjudications.json, and the
  // one-per-operation reconciliation of bootstrapped `external` operations.
  const informationalSections = []
  if (specDivergences.length > 0) {
    const heading = 'Known upstream divergences (local truth wins — no action)'
    const shown = head(specDivergences, LIMITS.specDivergences)
    const secLines = [
      `### ${heading}`,
      '',
      `**${specDivergences.length}** drift entr(ies) are settled by \`adjudications.json\` \`spec-divergence\` facts: the upstream spec is wrong or incomplete and the handler/issue is the authority. Nothing is written and nothing is re-asked; each upstream issue below tracks the spec fix.`,
      '',
    ]
    const byOp = groupByInOrder(shown, entry => entry.opKey)
    for (const [opKey, entries] of byOp) {
      secLines.push(`- ${formatEndpoint(opKey, opTitles)}`)
      for (const entry of entries) {
        const parsedId = parseDiffEntryId(entry.id)
        const scopeStatus = entry.responseStatus || parsedId?.responseStatus || ''
        const statusOnly = entry.scope === 'response' && entry.field && entry.field === scopeStatus
        const fieldDesc = statusOnly
          ? `status \`${scopeStatus}\``
          : entry.field
            ? formatFieldDescriptor(entry.field, entry.scope, entry.branch || '', scopeStatus)
            : `\`${entry.scope}\`${scopeStatus ? ` (${scopeStatus})` : ''}`
        const facts = [...new Set((entry.divergences ?? []).flatMap(item => item.facts ?? []))]
        const issue = (entry.divergences ?? []).find(item => item.upstreamIssue)?.upstreamIssue
        secLines.push(`  - ${fieldDesc} — \`${entry.change?.kind ?? entry.category}\`; ${facts.join('; ')}${issue ? ` — ${issue}` : ''}`)
      }
    }
    secLines.push(...overflowNote(specDivergences.length, shown.length, runId, repository))
    informationalSections.push({key: 'specDivergences', text: secLines.join('\n'), heading})
  }

  if (externalOperations.length > 0) {
    const heading = 'External operations now documented upstream (reconcile once)'
    const totalEntries = externalOperations.reduce((sum, row) => sum + (row.entries ?? 0), 0)
    const shown = head(externalOperations, LIMITS.externalOperations)
    const secLines = [
      `### ${heading}`,
      '',
      `**${externalOperations.length}** operation(s) were bootstrapped as \`external\` before the upstream spec covered them; the upstream now describes them differently, and **${totalEntries}** drift entr(ies) are collapsed here instead of being re-asked field by field. Each is ONE decision:`,
      '',
      '- **Adopt the upstream shape** — flip the ledger entry to `adopted`; the normal mirror lanes reconcile it on the next round.',
      '- **Keep the hand-authored shape** — record `spec-divergence` adjudications for the fields that matter; they move to the section above.',
      '',
    ]
    for (const row of shown) {
      const kinds = Object.entries(row.byKind ?? {})
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 4)
        .map(([kind, count]) => `${kind}: ${count}`)
        .join(', ')
      const fresh = row.fresh ? ` — **${row.fresh} new**, ${row.standing ?? 0} standing` : ''
      secLines.push(`- ${formatEndpoint(row.opKey, opTitles)} — ${row.entries} drift entr(ies) (${kinds})${fresh}`)
    }
    secLines.push(...overflowNote(externalOperations.length, shown.length, runId, repository))
    informationalSections.push({key: 'externalOperations', text: secLines.join('\n'), heading})
  }

  // ---- Build Automatic stage reports (reference) collapsed blocks ----
  const referenceBlocks = []
  const emptyReferenceLabels = []

  // Ref 1: Cross-track items
  const crossTrackTotal = crossTrackDeletions.length + crossTrackRequiredArrays.length
  if (crossTrackTotal > 0) {
    const inner = []
    if (crossTrackDeletions.length > 0) {
      const shown = head(crossTrackDeletions, LIMITS.crossTrackDeletions)
      inner.push(`**Cross-track retirements (${crossTrackDeletions.length})** — ledger attributes these operations to another source; keep the fields, no action here:`, '')
      const byOpOwner = groupByInOrder(shown, entry => `${entry.opKey}||${entry.ledgerSource}`)
      for (const [key, items] of byOpOwner) {
        const [opKey, owner] = key.split('||')
        inner.push(`- ${formatEndpoint(opKey, opTitles)} — ledger owner: \`${owner}\``)
        const byField = groupByInOrder(items, item => {
          const parsedId = parseDiffEntryId(item.id)
          return `${item.field || ''}|${item.kind || ''}|${parsedId?.field || ''}`
        })
        for (const fieldItems of byField.values()) {
          const sample = fieldItems[0]
          const parsedId = parseDiffEntryId(sample.id)
          const repeat = fieldItems.length > 1 ? ` ×${fieldItems.length} branches` : ''
          const fieldText = sample.kind === 'mirror-retired-local' && parsedId?.field && parsedId.field !== sample.field
            ? `${formatFieldDescriptor(parsedId.field, sample.scope, '', parsedId.responseStatus)} → \`${sample.field}\``
            : formatFieldDescriptor(sample.field, sample.scope, '', parsedId?.responseStatus || '')
          inner.push(`  - ${fieldText} (\`${sample.kind}\`${repeat})`)
        }
      }
      inner.push(...overflowNote(crossTrackDeletions.length, shown.length, runId, repository), '')
    }
    if (crossTrackRequiredArrays.length > 0) {
      const shown = head(crossTrackRequiredArrays, LIMITS.crossTrackRequiredArrays)
      inner.push(`**Cross-track required-array drift (${crossTrackRequiredArrays.length})** — ledger attributes these operations to another source; keep the required arrays, no action here:`, '')
      const byOpOwner = groupByInOrder(shown, entry => `${entry.opKey}||${entry.ledgerSource}`)
      for (const [key, items] of byOpOwner) {
        const [opKey, owner] = key.split('||')
        inner.push(`- ${formatEndpoint(opKey, opTitles)} — ledger owner: \`${owner}\``)
        const scopes = [...new Set(items.map(item => item.scope || 'requestBody'))]
        for (const scope of scopes) {
          inner.push(`  - \`${scope}\``)
        }
      }
      inner.push(...overflowNote(crossTrackRequiredArrays.length, shown.length, runId, repository))
    }
    referenceBlocks.push(wrapDetails(
      `Cross-track items (${crossTrackDeletions.length} retirements, ${crossTrackRequiredArrays.length} required-array drifts — owned by another source)`,
      inner.join('\n').trimEnd(),
    ).join('\n'))
  } else {
    emptyReferenceLabels.push('Cross-track items (0)')
  }

  // Ref 2: Lifecycle evidence & inherited attributions
  const retiredLifecycle = retireReport?.retired ?? []
  const addedLifecycle = retireReport?.added ?? []
  const lifecycleTotal = retiredLifecycle.length + addedLifecycle.length + inheritedLifecycle.length
  if (lifecycleTotal > 0) {
    const inner = []
    const renderPointerGroup = (items, getPointer, formatItemDetail) => {
      const parsedItems = items.map(item => ({item, parsed: parseOpenApiPointer(getPointer(item))}))
      const byOp = groupByInOrder(parsedItems, entry => entry.parsed ? entry.parsed.opKey : '(raw)')
      for (const [opKey, group] of byOp) {
        if (opKey === '(raw)') {
          for (const {item} of group) inner.push(`- \`${getPointer(item)}\` — ${formatItemDetail(item, null)}`)
        } else {
          inner.push(`- ${formatEndpoint(opKey, opTitles)}`)
          for (const {item, parsed} of group) {
            inner.push(`  - \`${parsed.scope}\` → \`${parsed.fieldPath}\` — ${formatItemDetail(item, parsed)}`)
          }
        }
      }
    }

    if (retiredLifecycle.length > 0) {
      const shown = head(retiredLifecycle, LIMITS.retiredLifecycle)
      inner.push(`**Retired lifecycle-evidence elements (${retiredLifecycle.length})** — rewritten away by mirrored subtrees:`, '')
      renderPointerGroup(shown, item => item.jsonPointer, item => `\`${item.fragment}\`, retired by \`${item.retiredBy}\``)
      inner.push(...overflowNote(retiredLifecycle.length, shown.length, runId, repository), '')
    }
    if (addedLifecycle.length > 0) {
      const shown = head(addedLifecycle, LIMITS.addedLifecycle)
      inner.push(`**Added lifecycle-evidence elements (${addedLifecycle.length})** — relocated inside rewritten subtrees:`, '')
      renderPointerGroup(shown, item => item.jsonPointer, item => `\`${item.fragment}\`, added by \`${item.addedBy}\``)
      inner.push(...overflowNote(addedLifecycle.length, shown.length, runId, repository), '')
    }
    if (inheritedLifecycle.length > 0) {
      const shown = head(inheritedLifecycle, LIMITS.inheritedLifecycle)
      inner.push(
        `**Inherited lifecycle attributions (${inheritedLifecycle.length})** — new schema nodes inherited the nearest surviving ancestor's \`x-added-at\`/\`x-last-modified\` so milvus release-track projections stay complete:`,
        '',
      )
      renderPointerGroup(shown, item => item.pointer, item => `added-at \`${item.addedAt ?? 'null'}\` / last-modified \`${item.lastModified ?? 'null'}\``)
      inner.push(...overflowNote(inheritedLifecycle.length, shown.length, runId, repository))
    }
    referenceBlocks.push(wrapDetails(
      `Lifecycle evidence & inherited attributions (${retiredLifecycle.length} retired, ${addedLifecycle.length} added, ${inheritedLifecycle.length} inherited)`,
      inner.join('\n').trimEnd(),
    ).join('\n'))
  } else {
    emptyReferenceLabels.push('Lifecycle evidence & inherited attributions (0)')
  }

  // Ref 3: Descriptions & Translations stats
  if (describeReport || translateReport) {
    const inner = []
    if (describeReport) {
      inner.push(
        `- **Descriptions:** ${describeReport.describedNodes} node(s) drafted across ${describeReport.describedEntries} entr(ies), grounded on ${(describeReport.grounding ?? {}).upstreamCommentsUsed ?? 0} upstream Go comment(s), ${(describeReport.grounding ?? {}).referencesUsed ?? 0} fragment reference(s), and ${(describeReport.grounding ?? {}).priorAdjudicationsUsed ?? 0} prior-adjudication entr(ies).`,
        `- Prose-less assembled values before describe stage: ${(assembleReports.missingDescriptions ?? []).length}; degraded: ${describedDegraded.length}${describedDegraded.length ? ' (listed under **Decisions required** above)' : ''}.`,
      )
    }
    if (translateReport) {
      inner.push(
        `- **Translations:** ${translateReport.translatedEntries} change-set entr(ies) completed (${translateReport.translatedNodes} prose node(s)); degraded: ${translatedDegraded.length}${translatedDegraded.length ? ' — NOT applied (listed under **Decisions required** above)' : ''}.`,
      )
    }
    referenceBlocks.push(wrapDetails(
      `Descriptions & translations (${describeReport?.describedNodes ?? 0} drafted, ${translateReport?.translatedEntries ?? 0} translated, ${totalDegraded} degraded)`,
      inner,
    ).join('\n'))
  } else {
    emptyReferenceLabels.push('Descriptions & translations (no stage reports)')
  }

  // Ref 4: Applier log & Decision divergences
  {
    const adoptCount = decisions.filter(decision => decision.action === 'adopt').length
    const ledgerCount = decisions.filter(decision => decision.action === 'ledger').length
    const inner = [
      '**Applier log:**',
      `- applied entries: ${appliedLog.length}`,
      `- placements applied: ${(assembleReports.placementsApplied ?? []).length}; rejected placement lines: ${(assembleReports.rejectedPlacements ?? []).length}`,
      `- overrides: ${overrides.length}${overrides.length ? ' (inspect raw diagnostics JSON below)' : ''}`,
      `- normalized required arrays: ${normalizations.length}${normalizations.length ? ' (rebuilt from schema membership ± cited field)' : ''}`,
      `- ledger drafts: ${ledgerDrafts.length}`,
      `- unaddressed diff entries: ${unaddressedDiffEntries.length}${unaddressedDiffEntries.length > LIMITS.unaddressed ? ` (first ${LIMITS.unaddressed} in raw diagnostics JSON)` : ''}`,
      '',
      '**Decision stage:**',
      `- candidates: ${report?.summary?.candidates ?? 'n/a'}; stances: ${decisions.length} (${adoptCount} adopt, ${allSkips.length} explicit skip, ${ledgerCount} ledger proposal)`,
      `- model output lines rejected by citation/contract gates: ${rejectedLines.length}`,
    ]
    if (actionableSkips.length > 0) {
      const shown = head(actionableSkips, LIMITS.skips)
      inner.push('', `**Explicit skips (${actionableSkips.length}):**`, '')
      const byOp = groupByInOrder(shown, skip => {
        const parsed = parseDiffEntryId(skip.diffEntryId)
        return parsed ? `${parsed.opKey}||${parsed.fragment}` : '(raw)'
      })
      for (const [groupKey, items] of byOp) {
        if (groupKey === '(raw)') {
          for (const skip of items) {
            const skipReason = sanitizeInline(skip.reason ?? skip.deviationReason, '(no reason recorded)')
            inner.push(`- \`${skip.diffEntryId ?? skip.id ?? '(unknown)'}\` — ${skipReason}`)
          }
        } else {
          const [opKey, fragment] = groupKey.split('||')
          const suffix = fragment ? ` — \`${fragment}\`` : ''
          inner.push(`- ${formatEndpoint(opKey, opTitles, suffix)}`)
          for (const skip of items) {
            const parsed = parseDiffEntryId(skip.diffEntryId)
            const fieldDesc = formatFieldDescriptor(parsed.field, parsed.scope, parsed.branch, parsed.responseStatus)
            const skipReason = sanitizeInline(skip.reason ?? skip.deviationReason, '(no reason recorded)')
            inner.push(`  - ${fieldDesc} (\`${parsed.changeKind}\`) — ${skipReason}`)
          }
        }
      }
      inner.push(...overflowNote(actionableSkips.length, shown.length, runId, repository, 'more skip(s)'))
    }
    if (crossTrackSkips.length > 0) {
      inner.push('', `- *(${crossTrackSkips.length} additional skip(s) belong to cross-track operations already accounted for in Cross-track items above.)*`)
    }
    if (rejectedLines.length > 0) {
      const shown = head(rejectedLines, LIMITS.rejected)
      inner.push('', `**Rejected model output lines (${rejectedLines.length}):**`, '')
      for (const rejected of shown) {
        inner.push(`- \`${rejected.fragment}\` — ${sanitizeInline(rejected.reason, '(no reason recorded)')}`)
      }
      inner.push(...overflowNote(rejectedLines.length, shown.length, runId, repository, 'more rejected line(s)'))
    }
    referenceBlocks.push(wrapDetails(
      `Applier log & decision divergences (${appliedLog.length} applied, ${actionableSkips.length} actionable skips, ${rejectedLines.length} rejected)`,
      inner,
    ).join('\n'))
  }

  // Ref 5: Prior adjudications aligned
  if (alignedDecisions.length > 0) {
    const shown = head(alignedDecisions, LIMITS.alignedDecisions)
    const inner = []
    const byOp = groupByInOrder(shown, decision => {
      const parsedAdj = parseAdjudicationKey(decision.adjudication)
      const parsedDiff = parseDiffEntryId(decision.diffEntryId)
      return parsedAdj?.opKey || parsedDiff?.opKey || '(raw)'
    })
    for (const [opKey, items] of byOp) {
      if (opKey === '(raw)') {
        for (const decision of items) {
          inner.push(`- \`${decision.diffEntryId}\` → \`${decision.action}\`, aligned with \`${decision.adjudication}\`${priorMeta(decision.adjudication)}`)
        }
      } else {
        inner.push(`- ${formatEndpoint(opKey, opTitles)}`)
        for (const decision of items) {
          const parsedAdj = parseAdjudicationKey(decision.adjudication)
          const fieldLabel = parsedAdj?.fieldPath
            ? formatFieldDescriptor(parsedAdj.fieldPath, parsedAdj.scope, parsedAdj.branch)
            : `\`${decision.diffEntryId}\``
          inner.push(`  - ${fieldLabel} → \`${decision.action}\`, aligned with \`${decision.adjudication}\`${priorMeta(decision.adjudication)}`)
        }
      }
    }
    inner.push(...overflowNote(alignedDecisions.length, shown.length, runId, repository))
    referenceBlocks.push(wrapDetails(
      `Prior adjudications aligned (${alignedDecisions.length})`,
      inner,
    ).join('\n'))
  } else {
    emptyReferenceLabels.push('Prior adjudications aligned (0)')
  }

  // Ref 6: Elastic diff report (structured from diff.json when available, fallback to demoted diff.md)
  const diffView = diffDocument
    ? renderDiffFromStructured(diffDocument, {crossTrackIds, opTitles})
    : {markdown: demoteHeadings(fullDiffMd || ''), actionableCount: null, totalCount: null}
  const diffSummaryLabel = diffView.actionableCount !== null
    ? `Diff details (${diffView.actionableCount} actionable of ${diffView.totalCount} total; full report in run artifact)`
    : 'Diff details (full report in run artifact)'

  // Ref 7: Compact raw applier diagnostics JSON (all lists capped; omits ledgerDrafts since promoted above)
  const overridesShown = head(overrides, LIMITS.overrides)
  const normalizationsShown = head(normalizations, LIMITS.normalizations)
  const unaddressedShown = head(unaddressedDiffEntries, LIMITS.unaddressed)
  const hasDiagnosticsJson = overridesShown.length > 0 || normalizationsShown.length > 0 || unaddressedShown.length > 0
  const diagnosticsBlock = hasDiagnosticsJson
    ? wrapDetails(
        `Raw applier diagnostics JSON (${overrides.length} overrides, ${normalizations.length} normalizations, ${unaddressedDiffEntries.length} unaddressed)`,
        [
          '```json',
          JSON.stringify({overrides: overridesShown, normalizations: normalizationsShown, unaddressedDiffEntries: unaddressedShown}, null, 2),
          '```',
        ],
      ).join('\n')
    : null

  // ---- Assemble TL;DR header ----
  const shortCommit = typeof upstreamCommit === 'string' ? upstreamCommit.slice(0, 7) : String(upstreamCommit ?? '')
  const touchedFragmentCount = changedFiles.length > 0
    ? changedFiles.length
    : new Set(appliedLog.map(entry => entry.targetFragment).filter(Boolean)).size
  const isLockOnly = appliedLog.length === 0 && touchedFragmentCount === 0
  const openCategoryCount = decisionSummaryRows.length
  if (summary) Object.assign(summary, {
    isLockOnly,
    openCategoryCount,
    standingDescriptionsOnly: decisionSections.length === 1 && decisionSections[0].key === 'descriptionDrift' &&
      allDescriptionDrift.every(entry => entry.freshness === 'standing'),
  })

  let verdictLine
  if (isLockOnly) {
    verdictLine = openCategoryCount > 0
      ? `> **Summary:** Lock-only pin bump to \`${shortCommit}\` (no fragment files changed). **${openCategoryCount}** decision category(ies) still have items to review before merge.`
      : `> **Summary:** Lock-only pin bump to \`${shortCommit}\` — verified against upstream HEAD with no fragment edits and no open decisions.`
  } else {
    const callouts = []
    if (ledgerDrafts.length > 0) callouts.push(`**${ledgerDrafts.length}** new upstream operation(s)`)
    if (titlesEntries.length > 0) callouts.push(`**${titlesEntries.length}** zh-CN title proposal(s)`)
    if (totalDegraded > 0) callouts.push(`**${totalDegraded}** degraded entr(ies)`)
    if (staleAndDeviationCount > 0) callouts.push(`**${staleAndDeviationCount}** stale/deviated adjudication(s)`)
    const calloutText = callouts.length ? ` (including ${callouts.join(', ')})` : ''
    const scopeText = touchedFragmentCount > 0
      ? `across **${touchedFragmentCount}** fragment file(s)`
      : '(ledger/metadata only)'
    verdictLine = `> **Summary:** Applied **${appliedLog.length}** change(s) ${scopeText} and bumped lock pin to \`${shortCommit}\`. **${openCategoryCount}** decision category(ies) need review before merge${calloutText}.`
  }

  const atAGlanceLines = ['### At a glance', '']
  if (decisionSummaryRows.length > 0) {
    atAGlanceLines.push('**Needs your decision:**', '', '| Category | Count | Jump |', '|---|---:|---|')
    for (const row of decisionSummaryRows) {
      atAGlanceLines.push(`| ${row.label} | ${row.count} | [Review](#${githubHeadingSlug(row.heading)}) |`)
    }
    atAGlanceLines.push('')
  } else {
    atAGlanceLines.push('**Needs your decision:** none — all decision categories are empty this round.', '')
  }
  // This round vs standing stock: the diff compares the whole upstream tree,
  // so only a second diff at the previous pin can say what actually moved.
  if (diffDocument?.delta) {
    const previous = String(diffDocument.delta.previousPin ?? '').slice(0, 7)
    atAGlanceLines.push(`_This round's delta: **${diffDocument.delta.new}** new, ${diffDocument.delta.standing} standing (previous pin \`${previous}\`)._`, '')
  }
  if (specDivergences.length > 0 || externalOperations.length > 0) {
    const parts = []
    if (specDivergences.length > 0) parts.push(`**${specDivergences.length}** entr(ies) settled as known upstream divergences (local truth wins)`)
    if (externalOperations.length > 0) parts.push(`**${externalOperations.length}** external operation(s) collapsed to one reconciliation each`)
    atAGlanceLines.push(`**Settled outside the decision lane:** ${parts.join('; ')} — see below.`, '')
  }

  const appliedTargets = summarizeAppliedTargets(appliedLog)
  if (appliedTargets.length > 0) {
    atAGlanceLines.push('**Applied automatically:**', '', '| Target | Changes | Breakdown |', '|---|---:|---|')
    for (const [target, info] of appliedTargets) {
      const breakdown = [...info.kinds.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([kind, count]) => `${kind}: ${count}`)
        .join(', ')
      atAGlanceLines.push(`| ${target} | ${info.total} | ${breakdown} |`)
    }
    atAGlanceLines.push('')
  } else {
    atAGlanceLines.push('**Applied automatically:** none (lock pin bump only).', '')
  }

  const unaddressedSummary = summarizeUnaddressedCategories(unaddressedDiffEntries)
  if (unaddressedSummary.length > 0) {
    const breakdown = unaddressedSummary.map(([category, count]) => `\`${category}\`: ${count}`).join(', ')
    atAGlanceLines.push(`**Unaddressed diff remainder:** ${unaddressedDiffEntries.length} (${breakdown}).`, '')
  }

  atAGlanceLines.push(`*Full upstream commit: \`${upstreamCommit}\` · Artifact: ${artifactRef}*`)

  const checklistLines = buildDynamicChecklist({
    upstreamCommit,
    applied,
    assembleReports,
    describeReport,
    translateReport,
    retireReport,
    titlesReport,
    staleCount: staleAdjudications.length,
    deviationCount: deviatedDecisions.length,
  })

  const buildDocument = ({activeDecisionSections, activeRefBlocks, activeDiagnostics, diffBody, activeInformationalSections = informationalSections}) => {
    const docLines = [
      `## REST upstream refresh — ${source} @ ${shortCommit}`,
      '',
      verdictLine,
      '',
      ...atAGlanceLines,
      '',
      renderItemsFromReport({
        lane: 'rest',
        source,
        items: ledgerDrafts.map(entry => makeItem({
          lane: 'rest',
          kind: 'new-operation',
          naturalKey: entry.opKey || entry.id || '(unknown)',
          mode: 'report',
          summary: entry.reason || 'deferred',
        })),
      }).trimEnd(),
      '',
      '### Review checklist',
      '',
      ...checklistLines,
      '',
      '## Decisions required (adjudicate before merge)',
      '',
      ...(activeDecisionSections.length > 0
        ? [activeDecisionSections.map(sec => sec.text).join('\n\n')]
        : ['> No decisions required this round — all categories are empty.']),
      ...(activeDecisionSections.length > 0 && emptyDecisionLabels.length > 0
        ? ['', `> No items this round: ${emptyDecisionLabels.join(', ')}.`]
        : []),
      '',
      ...(activeInformationalSections.length > 0
        ? ['## Settled outside the decision lane (report only)', '', ...activeInformationalSections.flatMap(sec => [sec.text, ''])]
        : []),
      '## Automatic stage reports (reference)',
      '',
      ...activeRefBlocks.flatMap(block => [block, '']),
      '<details>',
      `<summary>${diffSummaryLabel}</summary>`,
      '',
      diffBody,
      '',
      '</details>',
      ...(activeDiagnostics ? ['', activeDiagnostics] : []),
      ...(emptyReferenceLabels.length > 0 ? ['', `> Empty reference reports: ${emptyReferenceLabels.join(', ')}.`] : []),
      '',
    ]
    return docLines.join('\n')
  }

  // Progressive budget fitting: start with full sections and shrink the
  // elastic diff first; if the non-diff sections alone exceed `effectiveCap`,
  // progressively shed lower-priority blocks to artifact pointers so the body
  // never breaches GitHub's 65536-character cap.
  let activeDecisionSections = decisionSections
  let activeRefBlocks = referenceBlocks
  let activeDiagnostics = diagnosticsBlock
  let activeInformationalSections = informationalSections

  const fitDiffIntoBudget = () => {
    const placeholder = '@@DIFF_REPORT@@'
    const shell = buildDocument({activeDecisionSections, activeRefBlocks, activeDiagnostics, activeInformationalSections, diffBody: placeholder})
    const reserved = shell.length - placeholder.length
    const remaining = effectiveCap - reserved
    if (remaining <= 0) return {fits: false, body: null, remaining}
    const truncNotice = `> Report truncated to fit GitHub's PR body limit — the complete per-entry report is in ${artifactRef} (\`diff/diff.md\`).`
    const diffBody = diffView.markdown.length <= remaining
      ? diffView.markdown
      : truncateMarkdownSafely(diffView.markdown, remaining, truncNotice)
    const body = buildDocument({activeDecisionSections, activeRefBlocks, activeDiagnostics, activeInformationalSections, diffBody})
    return {fits: body.length <= effectiveCap, body, remaining}
  }

  let attempt = fitDiffIntoBudget()
  if (!attempt.fits && activeDiagnostics) {
    activeDiagnostics = `> Raw applier diagnostics JSON omitted to stay within GitHub's PR body limit — see ${artifactRef} (\`applied.json\`).`
    attempt = fitDiffIntoBudget()
  }
  if (!attempt.fits && activeRefBlocks.length > 0) {
    activeRefBlocks = [`> Detailed automatic stage reports omitted to stay within GitHub's PR body limit — see ${artifactRef}.`]
    attempt = fitDiffIntoBudget()
  }
  if (!attempt.fits && activeDecisionSections.some(sec => sec.compactFallback)) {
    activeDecisionSections = activeDecisionSections.map(sec => (
      sec.compactFallback ? {...sec, text: sec.compactFallback} : sec
    ))
    attempt = fitDiffIntoBudget()
  }
  if (attempt.fits) return attempt.body

  // Ultimate fallback: compact diff notice + safe trim of decision sections if
  // even shed reference blocks still exceed a very tight caller budget.
  const minimalDiff = `> Diff details omitted to stay within GitHub's PR body limit — see ${artifactRef} (\`diff/diff.md\`).`
  let body = buildDocument({activeDecisionSections, activeRefBlocks, activeDiagnostics, diffBody: minimalDiff})
  if (body.length > effectiveCap && activeInformationalSections.length > 0) {
    activeInformationalSections = [{
      key: 'settled',
      heading: 'Settled outside the decision lane',
      text: `### Settled outside the decision lane\n\n> Settled-lane sections omitted to stay within GitHub's PR body limit — see ${artifactRef} (\`assemble-reports.json\`).`,
    }]
    body = buildDocument({activeDecisionSections, activeRefBlocks, activeDiagnostics, activeInformationalSections, diffBody: minimalDiff})
  }
  if (body.length > effectiveCap) {
    const trimmedSections = activeDecisionSections.map(sec => {
      const headingLine = sec.text.split('\n')[0]
      return {
        ...sec,
        text: `${headingLine}\n\n> Section condensed to stay within GitHub's PR body limit — see ${artifactRef}.`,
      }
    })
    body = buildDocument({activeDecisionSections: trimmedSections, activeRefBlocks, activeDiagnostics, diffBody: minimalDiff})
  }
  return body
}

function main() {
  const root = process.env.RUNNER_TEMP
  const stagingDir = process.env.STAGING
  const appliedDir = process.env.APPLIED
  if (!root || !stagingDir || !appliedDir) {
    throw new Error('RUNNER_TEMP, STAGING and APPLIED must be set (the refresh workflow provides them)')
  }
  const inputs = loadRefreshBodyInputs({root, stagingDir, appliedDir})
  process.stdout.write(buildRefreshPrBody({
    ...inputs,
    source: process.env.SOURCE,
    upstreamCommit: process.env.UPSTREAM_COMMIT,
    runId: process.env.GITHUB_RUN_ID,
    repository: process.env.GITHUB_REPOSITORY || null,
  }))
}

if (require.main === module) main()

module.exports = {
  buildRefreshPrBody,
  loadRefreshBodyInputs,
  githubHeadingSlug,
  parseDiffEntryId,
  parseAdjudicationKey,
  parseOpenApiPointer,
  escapeTableCell,
  splitDroppedFields,
  LIMITS,
  HARD_BODY_CAP,
}
