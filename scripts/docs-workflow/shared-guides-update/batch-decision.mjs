// Display only. This module never supplies inputs to settlement or the writer.
import {createHash} from 'node:crypto'
import {z} from 'zod'

const oid = z.string().regex(/^[0-9a-f]{40}$/)
const digest = z.string().regex(/^[0-9a-f]{64}$/)
const page = z.string().max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const manual = z.enum(['guides', 'guides-byoc'])
const code = z.string().max(128).regex(/^[A-Z][A-Z0-9_]*$/)
const seeds = z.array(z.string().regex(/^(?:pr:[1-9][0-9]{0,14}|commit:[a-f0-9]{40})$/))
// Only publish repository-relative documentation and configuration paths.
const file = z.string().max(512).regex(/^(?:site\/en|shared-docs\/guides|config\/guides\/en)\/[a-zA-Z0-9_.\/-]+$/)
  .refine(path => path.split('/').every(part => part && part !== '..' && part !== '.')).catch(null)
const journal = z.object({
  kind: z.literal('guides-batch-decision-v1'),
  base: z.object({origin: z.object({kind: z.literal('observed'), purpose: z.literal('isolated-candidate')}),
    session: digest, pins: z.object({master: oid, dev: oid, source: oid})}),
  checkedPages: z.int().positive(),
  globalReasons: z.array(code),
  groups: z.array(z.object({
    selected: z.boolean(), seeds,
    pages: z.array(z.object({pageId: page, disposition: z.enum(['advance', 'noop', 'held']), reasons: z.array(code)})).min(1),
    dependencies: z.array(z.object({from: page, to: page, manual})),
  })),
  locations: z.array(z.object({
    pageId: page, code, scope: z.enum(['batch', 'page']), version: z.enum(['current', 'target', 'both', 'endpoint', 'history']),
    commit: oid.optional(), manual: manual.optional(), file: file.optional(), line: z.int().nonnegative().optional(), evidence: digest,
  })),
  warnings: z.array(z.object({pageId: page, code, evidence: digest, commits: z.array(oid).min(1)})).default([]),
  paths: z.array(z.object({scope: z.enum(['batch', 'group']).default('batch'), pageIds: z.array(page), seeds, paths: z.array(file), commits: z.array(oid), reasons: z.array(code)})),
})

const derived = new Set(['CONTENT_OBSERVATION_INCOMPLETE', 'MANUAL_RENDER_UNAVAILABLE', 'INTERMEDIATE_OBSERVATION_INCOMPLETE'])
const intervalSymptoms = new Set(['INCOMPLETE_SOURCE_INTERVAL', 'SOURCE_INTERVAL_UNPROVEN', 'UNKNOWN_COMMIT_ASSOCIATION'])
function action(reason) {
  switch (reason) {
    case 'PRODUCT_NAME_FOUND': return 'Review the product wording and Cloud adaptation.'
    case 'ANCHOR_NOT_FOUND':
    case 'EFFECTIVE_ANCHOR_UNRESOLVED': return 'Check the linked heading and Cloud anchor mapping.'
    case 'TRANSFORM_TARGET_NOT_FOUND': return 'Check the named block against the upstream source.'
    case 'ADAPT_MDX_INVALID': return 'Inspect the Markdown and code fences at this revision.'
    case 'CONFIG_SOURCE_NOT_FOUND': return 'Check the configured source path at this revision.'
    case 'ADOPTION_DEPENDENCY_UNPROVEN': return 'Check incoming links and pending anchor changes in related pages.'
    case 'PR_CHANGED_PATH_UNVERIFIED':
    case 'PR_PATH_REQUIRES_COLLECTOR': return 'Compare the upstream PR, intermediate commits and merge.'
    default: return 'Inspect the decision evidence before retrying.'
  }
}

export function projectDecision(raw, master, plan, summary) {
  const {kind, base, checkedPages, globalReasons, groups, locations, paths, warnings} = journal.parse(raw)
  const {pins} = base
  if (pins.master !== master || (plan && (base.session !== plan.session || pins.dev !== plan.devSha || pins.source !== plan.sourceSha)))
    throw Error('Decision pins differ')
  const counts = {ready: 0, held: 0, unchanged: 0}
  const seen = new Set()
  let selected = null
  const roster = groups.map(({pages, seeds, dependencies, selected: chosen}) => {
    for (const {pageId} of pages) {
      if (seen.has(pageId)) throw Error('Duplicate page')
      seen.add(pageId)
    }
    const id = createHash('sha256').update(JSON.stringify(pages.map(p => p.pageId).sort())).digest('hex')
    const advances = pages.filter(p => p.disposition === 'advance').length
    if (pages.some(p => (p.disposition === 'held') !== (p.reasons.length > 0))) throw Error('Inconsistent disposition')
    const status = pages.some(p => p.disposition === 'held') ? 'held' : advances ? 'ready' : 'unchanged'
    counts[status]++
    if (chosen) {
      if (selected || globalReasons.length || status === 'held') throw Error('Inconsistent selection')
      if (summary.pageCount !== undefined && (pages.length !== summary.pageCount || advances !== summary.changeCount))
        throw Error('Candidate counts differ')
      selected = {id, basis: advances >= 2 ? 'multiple edits' : !advances ? 'no changes' :
        pages.length > 1 ? 'multi-page group' : 'first eligible edit'}
    }
    return {id, status, pages, seeds, dependencies}
  })
  if (seen.size > checkedPages || (!selected && summary.pageCount !== undefined)) throw Error('Invalid group coverage')
  const reasonsByPage = new Map(groups.flatMap(g => g.pages.map(p => [p.pageId, p.reasons])))
  const findings = locations.map(row => ({...row, nextStep: action(row.code),
    relatedReasons: (reasonsByPage.get(row.pageId) ?? []).filter(r => derived.has(r) &&
      (row.version === 'history') === (r === 'INTERMEDIATE_OBSERVATION_INCOMPLETE'))}))
  const pathFindings = paths.map(row => ({...row, paths: row.paths.filter(Boolean), nextStep: action(row.reasons[0])}))
  return {kind, phase: 'closure', pins, checkedPages, globalReasons, counts, selected, groups: roster, findings, pathFindings, warnings}
}

function locationLink(item, master) {
  if (!item.commit) return item.version
  const label = item.commit.slice(0, 8)
  const upstream = 'https://github.com/milvus-io/milvus-docs/'
  let link = '[' + label + '](' + upstream + 'commit/' + item.commit + ')'
  if (item.file && item.code !== 'CONFIG_SOURCE_NOT_FOUND') {
    const path = item.file + (item.line ? '#L' + item.line : '')
    link = item.file.startsWith('site/en/')
      ? '[' + label + '](' + upstream + 'blob/' + item.commit + '/' + path + ')'
      : label + ' [config](https://github.com/zilliztech/zdoc/blob/' + master + '/' + path + ')'
  }
  return [item.version, link, item.manual].filter(Boolean).join(' ')
}

function preview(values, limit) {
  return values.slice(0, limit).join(', ') + (values.length > limit ? ' (+' + (values.length - limit) + ' more)' : '')
}

export function formatPreparation(report, readOnly) {
  const {diagnostics: details, status} = report
  const lines = ['## Shared Guides batch preparation', '']
  if (status === 'held') lines.push('**Held.** No Draft handoff was prepared.')
  if (status === 'no-group') lines.push('**No group qualified.**')
  if (status === 'unchanged') lines.push('**Unchanged.** The verified group needs no edits.')
  if (status === 'prepared') lines.push('**Prepared** ' + report.changeCount + ' lock changes. ' +
    (readOnly ? 'Check the handoff before requesting a Draft.' : 'Check the writer job for the Draft result.'))
  if (readOnly) lines.push('', 'Read-only run. No Draft was requested.')
  else if (status !== 'prepared') lines.push('', 'Draft creation skipped.')
  // The final array also contains every local symptom when selection failed.
  // Show it separately only for early stops or a later qualification failure.
  if (report.reasons?.length && (!details || details.selected))
    lines.push('', 'Final reasons: ' + preview(report.reasons.map(r => '`' + r + '`'), 10))
  if (!details) {
    const progress = report.measurements?.materialFailure ?? report.lastProgress
    lines.push('', 'Group breakdown unavailable. Group counts and selection are unknown.')
    if (report.measurements) lines.push('', 'Measured pages: ' + report.measurements.pages.length)
    if (progress) lines.push('', 'Last reported phase: `' + progress.phase + '`' + (progress.pageId ? ' on `' + progress.pageId + '`' : ''))
    if (status === 'held') lines.push('', action(report.reasons?.[0]))
  } else {
    const {counts, globalReasons, selected, groups, findings, pathFindings} = details
    lines.push('', '| Checked pages | Groups | Locally ready | Held | Unchanged |', '|---:|---:|---:|---:|---:|',
      `| ${details.checkedPages} | ${groups.length} | ${counts.ready} | ${counts.held} | ${counts.unchanged} |`)
    if (globalReasons.length) {
      lines.push('', '**Batch blockers.** ' + (counts.ready ? 'Some groups passed locally. ' : '') +
        'No group was selected. ' + preview(globalReasons.map(r => '`' + r + '`'), 8))
    } else if (selected) {
      const group = groups.find(g => g.id === selected.id)
      lines.push('', '**Selected at closure** (' + selected.basis + '): ' +
        preview(group.pages.map(p => '`' + p.pageId + '` (' + p.disposition + ')'), 8))
    } else {
      lines.push('', 'No group selected.')
      if (report.reasons?.length) lines.push('', 'Reasons: ' + preview(report.reasons.map(r => '`' + r + '`'), 8))
    }

    if (details.warnings?.length) {
      const count = details.warnings.reduce((total, row) => total + row.commits.length, 0)
      lines.push('', count + ' historical warnings. See the decision artifact for page IDs, commits and evidence.')
    }

    // Show one example per page and cause before repeating locations across manuals.
    const rows = new Map()
    function add(id, reason, location, priority) {
      const key = id + '/' + reason
      if (!rows.has(key)) rows.set(key, {id, reason, location, priority})
    }
    for (const item of findings) {
      add(item.pageId, item.code, locationLink(item, details.pins.master), item.scope === 'batch' ? 0 : item.version === 'target' ? 2 : 3)
    }
    for (const clue of pathFindings) {
      const links = clue.seeds.map(seed => seed.startsWith('pr:') ?
        '[#' + seed.slice(3) + '](https://github.com/milvus-io/milvus-docs/pull/' + seed.slice(3) + ')' : seed)
      for (const id of clue.pageIds) for (const reason of clue.reasons)
        add(id, reason, preview(links, 2) + (clue.scope === 'group' ? ' (group held)' : ' (batch held)'), 1)
    }
    for (const group of groups) for (const p of group.pages) {
      const primary = p.reasons.filter(r => !derived.has(r) &&
        !(intervalSymptoms.has(r) && p.reasons.includes('PR_CHANGED_PATH_UNVERIFIED')))
      for (const reason of primary.length ? primary : p.reasons) add(p.pageId, reason, 'group', 4)
    }
    // Reserve space for distinct causes before showing more pages for the same cause.
    const first = new Map(), rest = []
    for (const row of [...rows.values()].sort((a,b) => a.priority - b.priority)) {
      if (first.has(row.reason)) rest.push(row)
      else first.set(row.reason, row)
    }
    const issues = [...first.values(), ...rest]
    if (issues.length) {
      lines.push('', '| Page | Where | Reason | Next step |', '|---|---|---|---|')
      for (const {id, reason, location} of issues.slice(0, 12))
        lines.push(`| \`${id}\` | ${location} | \`${reason}\` | ${action(reason)} |`)
      if (issues.length > 12) lines.push('', (issues.length - 12) + ' more page/reason pairs in the decision artifact.')
    }
  }
  lines.push('', 'See `summary.json` in the `shared-guides-batch-decision` artifact for details.')
  return lines.join('\n') + '\n'
}
