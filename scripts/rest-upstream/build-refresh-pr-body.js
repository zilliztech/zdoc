#!/usr/bin/env node
'use strict'

// Builds the PR body for the rest-upstream-refresh workflow. Extracted from
// the "Open the refresh pull request" step of
// .github/workflows/rest-upstream-refresh.yml (which now just invokes this
// module) so the overflow behavior is unit-testable; the step keeps the PAT
// push and `gh pr create`. Read-only over the run's staged evidence:
// RUNNER_TEMP/STAGING holds the decision/assemble reports, RUNNER_TEMP/APPLIED
// holds the applied change set report.
//
// Overflow discipline (run 46576113085 regression): every report list can
// exceed its display keep. The overflow note is rendered as its own line
// AFTER the mapped entries — never injected into the list. The previous
// builder pushed a plain-string sentinel into the displayed list, so a list
// past its keep crashed the per-entry renderers (`entry.droppedLocalFields`
// read off the sentinel string; `entry.branchLabels.join` one section later)
// and turned the other truncated sections into `- undefined: …` garbage —
// with 23 pending confirmations and 432 description drifts, that run applied
// and gated the whole change set and then died before opening the PR.

const fs = require('node:fs')
const path = require('node:path')

const BODY_BUDGET = 60000

// Loads the run's staged evidence the way the workflow step did. Optional
// reports default to the pre-stage empty shapes so an older run still
// renders.
function loadRefreshBodyInputs({root, stagingDir, appliedDir}) {
  const join = (...parts) => path.join(root, ...parts)
  const readJson = (...parts) => JSON.parse(fs.readFileSync(join(...parts), 'utf8'))
  const fullDiffMd = fs.readFileSync(join(stagingDir, 'diff', 'diff.md'), 'utf8')
  const applied = readJson(appliedDir, 'applied.json')
  // Decision-stage evidence (decisions-first pipeline): the stance
  // list and the per-batch report drive the divergence review.
  const decisionsPath = join(stagingDir, 'decisions.jsonl')
  const decisions = fs.existsSync(decisionsPath)
    ? fs.readFileSync(decisionsPath, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
    : []
  const report = fs.existsSync(join(stagingDir, 'decision-report.json'))
    ? readJson(stagingDir, 'decision-report.json')
    : null
  // 2026-10-30 merge-model reports: prose harvest, retirement review,
  // unplaced additions, pending confirmations, translations. The
  // 2026-11-16 assembler split retirement review by ledger source
  // attribution: `crossTrackDeletions` holds fields whose operation
  // another source owns, so this refresh never asks this PR's
  // reviewer to confirm (or silently retire) them.
  const assembleReports = fs.existsSync(join(stagingDir, 'assemble-reports.json'))
    ? readJson(stagingDir, 'assemble-reports.json')
    : {descriptionDrift: [], deletions: [], crossTrackDeletions: [], unplaced: [], pendingConfirmation: [], unresolvableSubtrees: [], placementsApplied: [], rejectedPlacements: [], reorganizations: [], missingDescriptions: []}
  const describeReport = fs.existsSync(join(stagingDir, 'describe-report.json'))
    ? readJson(stagingDir, 'describe-report.json')
    : null
  const translateReport = fs.existsSync(join(stagingDir, 'translate-report.json'))
    ? readJson(stagingDir, 'translate-report.json')
    : null
  const retireReport = fs.existsSync(join(appliedDir, 'lifecycle-evidence-retirements.json'))
    ? readJson(appliedDir, 'lifecycle-evidence-retirements.json')
    : null
  return {fullDiffMd, applied, decisions, report, assembleReports, describeReport, translateReport, retireReport}
}

function buildRefreshPrBody({fullDiffMd, applied, decisions, report, assembleReports, describeReport, translateReport, retireReport, source, upstreamCommit, runId, bodyBudget = BODY_BUDGET}) {
  const skips = decisions.filter(decision => decision.action === 'skip')
  const rejectedLines = (report?.batches ?? []).flatMap(batch => batch.rejected.map(entry => ({fragment: batch.fragment, reason: entry.reason})))
  const skipKeep = 30
  const skipShown = skips.slice(0, skipKeep)
  const rejectedKeep = 10
  const rejectedShown = rejectedLines.slice(0, rejectedKeep)
  // GitHub caps a PR body at 65536 characters; a two-day drift easily
  // exceeds it with the full per-entry report. Keep the head of the
  // report inside a budget and point at the run artifact for the rest.
  // Large drifts overflow in TWO places — the per-entry diff report and
  // the unaddressed entry id list — so the body is assembled with a
  // total budget: unaddressed ids keep their head, and the diff report
  // gets whatever budget remains. Everything else stays in full.
  const truncateLines = (text, budget) => {
    if (text.length <= budget) return text
    const kept = []
    let used = 0
    for (const line of text.split("\n")) {
      if (used + line.length + 1 > budget) break
      kept.push(line)
      used += line.length + 1
    }
    return `${kept.join("\n")}\n\n> Report truncated at ${used} of ${text.length} characters — the complete per-entry report is in the run artifact \`rest-upstream-refresh-${runId}\` (diff/diff.md).`
  }
  // head keeps only real entries for the per-entry renderers; each renderer
  // appends the overflow note itself (see the module header for the
  // regression this split fixes).
  const head = (list, keep) => list.slice(0, keep)
  const overflowNote = (list, keep) => list.length > keep
    ? [`- … (${list.length - keep} more in the run artifact)`]
    : []
  const unaddressedKeep = 30
  const unaddressedShown = head(applied.unaddressedDiffEntries, unaddressedKeep)
  const unaddressedNote = applied.unaddressedDiffEntries.length > unaddressedKeep
    ? ` (first ${unaddressedKeep} shown)` : ''
  const descriptionKeep = 40
  const descriptionShown = head(assembleReports.descriptionDrift, descriptionKeep)
  const deletionsShown = head(assembleReports.deletions, 40)
  const crossTrackShown = head(assembleReports.crossTrackDeletions ?? [], 40)
  const crossTrackRequiredArraysShown = head(assembleReports.crossTrackRequiredArrays ?? [], 40)
  const unplacedShown = head(assembleReports.unplaced, 30)
  const pendingShown = head(assembleReports.pendingConfirmation, 20)
  const proseLine = entry => `- ${entry.templateProse ? '[template copy] ' : ''}\`${entry.opKey}\`${entry.field ? ` \`${entry.field}\`` : ''}${entry.branch ? ` (${entry.branch})` : ''}: ${JSON.stringify(entry.before)} → ${JSON.stringify(entry.after)}`
  // Per-key provenance from the decide report (2026-11-25 review
  // condition 4): the reviewer sees decidedAt and the evidence PR next
  // to every applied, deviated, or stale key, not just the key string.
  const priorDetails = report?.summary?.adjudications?.details ?? {}
  const priorMeta = key => priorDetails[key] ? ` (decided ${priorDetails[key].decidedAt}, PR #${priorDetails[key].pr})` : ''
  const lines = [
    `## REST upstream refresh — ${source} @ ${upstreamCommit}`,
    '',
    'The change set was assembled deterministically (the model never wrote a path or a value):',
    'structure mirrors and additions come from the diff\'s own upstream subtrees, descriptions',
    'stay local, and every introduced prose node carries zh-CN + ja-JP. Human review checklist:',
    '',
    '- [ ] mirrored field subtrees: structure matches the upstream API change; local prose/links survived',
    '- [ ] fields the mirror retires (see deletions list) are genuinely gone upstream',
    '- [ ] machine translations (zh/ja) read correctly; upstream-copied zh is API-truth',
    '- [ ] model-drafted field descriptions (see Descriptions section) make only evidence-backed claims',
    '- [ ] scenario-tab placements are semantically right (which tab documents the new field)',
    '- [ ] `x-*` attributes: zero unexpected diff outside new/mirrored subtrees',
    '- [ ] retired lifecycle-evidence elements (if any) all sit inside mirrored/added subtrees',
    '- [ ] no internal-field denylist term in any changed value',
    `- [ ] the lock pin is bumped to ${upstreamCommit} in the same commit (atomic adoption)`,
    '- [ ] entries flagged `requiresConfirmation` that were applied carry an override reason',
    '- [ ] recursive-subtree entries (unresolvable list) get a hand-written fragment update or an explicit defer',
    '- [ ] inherited lifecycle attributions (see that section) attribute the right track release to each new node',
    '- [ ] new operations carry a zh-CN titles.json mapping; no operation was removed',
    '',
    'Sections are grouped: **Decisions required** first, automatic stage reports as reference.',
    '',
    '## Decisions required (adjudicate before merge)',
    '',
    '### Description drift (harvest manually — never auto-adopted)', '',
    `- ${assembleReports.descriptionDrift.length} upstream description/summary drift(s)${assembleReports.descriptionDrift.length > descriptionShown.length ? ` (first ${descriptionShown.length} shown)` : ''}; entries tagged [template copy] repeat shared upstream wording and are usually noise.`,
    ...descriptionShown.map(proseLine),
    ...overflowNote(assembleReports.descriptionDrift, descriptionKeep),
    '',
    '### Retirements to confirm (fields/params the upstream no longer has)', '',
    deletionsShown.length
      ? [...deletionsShown.map(entry => `- \`${entry.opKey}\`${entry.field ? ` \`${entry.field}\`` : ''} (${entry.kind})`), ...overflowNote(assembleReports.deletions, 40)].join('\n')
      : '- none',
    '',
    '### Pending confirmations (mirror would retire a required member)', '',
    pendingShown.length
      ? [...pendingShown.map(entry => `- \`${entry.opKey}\` \`${entry.field}\` — ${entry.reason}${entry.droppedLocalFields.length ? `; retires: ${entry.droppedLocalFields.join(', ')}` : ''}`), ...overflowNote(assembleReports.pendingConfirmation, 20)].join('\n')
      : '- none',
    '',
    '### Unresolvable subtrees (recursive upstream schemas — handle by hand)', '',
    (assembleReports.unresolvableSubtrees ?? []).length
      ? [
          `- ${assembleReports.unresolvableSubtrees.length} entr(ies) carry a self-referential upstream schema (nested struct fields, sub-aggregations); no finite mirror value exists, so nothing was written for them.`,
          ...assembleReports.unresolvableSubtrees.slice(0, 20).map(entry => `- \`${entry.opKey}\`${entry.field ? ` \`${entry.field}\`` : ''} (${entry.category}${entry.requiresConfirmation ? `, ${entry.requiresConfirmation}` : ''})`),
          ...(assembleReports.unresolvableSubtrees.length > 20 ? [`- … (${assembleReports.unresolvableSubtrees.length - 20} more in the run artifact)`] : []),
        ].join('\n')
      : '- none',
    '',
    '### Unplaced additions (need a scenario-tab decision)', '',
    unplacedShown.length
      ? [...unplacedShown.map(entry => `- \`${entry.opKey}\` \`${entry.field}\` — tabs: ${entry.branchLabels.join(' | ')}`), ...overflowNote(assembleReports.unplaced, 30)].join('\n')
      : '- none',
    '',
    '### Branch reorganization proposals (reported, never executed)', '',
    assembleReports.reorganizations.length ? assembleReports.reorganizations.map(entry => `- ${entry.action} \`${entry.opKey}\` ${entry.scope}: ${entry.reason}`).join('\n') : '- none',
    '',
    '## Automatic stage reports (reference)',
    '',
    '### Cross-track retirements (ledger attributes the operation to another source — keep the fields, no action here)', '',
    crossTrackShown.length
      ? [...crossTrackShown.map(entry => `- \`${entry.opKey}\`${entry.field ? ` \`${entry.field}\`` : ''} (${entry.kind}) — ledger owner: ${entry.ledgerSource}`), ...overflowNote(assembleReports.crossTrackDeletions ?? [], 40)].join('\n')
      : '- none',
    '',
    '### Cross-track required-array drift (ledger attributes the operation to another source — keep the required arrays, no action here)', '',
    crossTrackRequiredArraysShown.length
      ? [...crossTrackRequiredArraysShown.map(entry => `- \`${entry.opKey}\` \`${entry.scope}\` — ledger owner: ${entry.ledgerSource}`), ...overflowNote(assembleReports.crossTrackRequiredArrays ?? [], 40)].join('\n')
      : '- none',
    '',
    '### Retired lifecycle-evidence elements (rewritten away by mirrored subtrees)', '',
    retireReport && retireReport.retired.length
      ? [...head(retireReport.retired, 30).map(item => `- \`${item.fragment}:${item.jsonPointer}\` — retired by \`${item.retiredBy}\``), ...overflowNote(retireReport.retired, 30)].join('\n')
      : '- none',
    '',
    '### Added lifecycle-evidence elements (fragment content relocated inside rewritten subtrees)', '',
    retireReport && (retireReport.added ?? []).length
      ? [...head(retireReport.added, 30).map(item => `- \`${item.fragment}:${item.jsonPointer}\` — added by \`${item.addedBy}\``), ...overflowNote(retireReport.added ?? [], 30)].join('\n')
      : '- none',
    '',
    '### Inherited lifecycle attributions (new nodes written into milvus-managed subtrees)', '',
    (applied.inheritedLifecycle ?? []).length
      ? [
          `- ${(applied.inheritedLifecycle ?? []).length} schema node(s) the fragment never had inherited the nearest surviving ancestor's x-added-at/x-last-modified/x-deprecated-since, so the milvus release-track projections stay complete. No product version is invented; the milvus-side diff adjudicates server truth on its own cadence.`,
          ...head(applied.inheritedLifecycle ?? [], 30).map(item => `- \`${item.pointer}\` — added-at ${item.addedAt ?? 'null'} / last-modified ${item.lastModified ?? 'null'}`),
          ...overflowNote(applied.inheritedLifecycle ?? [], 30),
        ].join('\n')
      : '- none',
    '',
    '### Descriptions (model-drafted for prose-less added/mirrored nodes)', '',
    describeReport
      ? [
          `- ${describeReport.describedNodes} node(s) drafted across ${describeReport.describedEntries} entr(ies), grounded on ${(describeReport.grounding ?? {}).upstreamCommentsUsed ?? 0} upstream Go comment(s), ${(describeReport.grounding ?? {}).referencesUsed ?? 0} fragment reference(s), and ${(describeReport.grounding ?? {}).priorAdjudicationsUsed ?? 0} prior-adjudication entr(ies).`,
          `- ${assembleReports.missingDescriptions.length} assembled value(s) had prose-less nodes before this stage; ${describeReport.degraded.length} node(s) degraded to human review and landed undescribed.`,
        ].join('\n')
      : '- no describe report (no prose-less nodes or older run)',
    ...head(describeReport?.degraded ?? [], 20).map(entry => `- degraded: \`${entry.diffEntryId}\` \`${entry.path}\` — ${entry.reason}`),
    ...overflowNote(describeReport?.degraded ?? [], 20),
    '',
    '### Translations', '',
    translateReport
      ? `- ${translateReport.translatedEntries} change-set entr(ies) completed (${translateReport.translatedNodes} prose node(s)); ${translateReport.degraded.length} degraded to human review${translateReport.degraded.length ? ' — those entries were NOT applied' : ''}`
      : '- no translation report (no mirror/addition entries or older run)',
    ...head(translateReport?.degraded ?? [], 20).map(entry => `- degraded: \`${entry.diffEntryId}\` — ${entry.reason}`),
    ...overflowNote(translateReport?.degraded ?? [], 20),
    '',
    '### Applier log', '',
    `- applied entries: ${applied.appliedLog.length}`,
    `- placements applied: ${assembleReports.placementsApplied.length}; rejected placement lines: ${assembleReports.rejectedPlacements.length}`,
    `- overrides: ${applied.overrides.length}${applied.overrides.length ? ' — review each overrideReason below' : ''}`,
    `- normalized required arrays: ${(applied.normalizations ?? []).length}${(applied.normalizations ?? []).length ? ' — the applier rebuilt each array from the schema membership ± the cited field; the submitted arrays were advisory (details below)' : ''}`,
    `- ledger drafts: ${applied.ledgerDrafts.length}`,
    `- unaddressed diff entries: ${applied.unaddressedDiffEntries.length}${unaddressedNote}`,
    '',
    '### Decision divergences', '',
    `- candidates: ${report?.summary?.candidates ?? 'n/a'}; stances: ${decisions.length} (${decisions.filter(decision => decision.action === 'adopt').length} adopt, ${skips.length} explicit skip, ${decisions.filter(decision => decision.action === 'ledger').length} ledger proposal)`,
    `- model output lines rejected by the citation/contract gates: ${rejectedLines.length}${rejectedShown.length ? ` — first ${rejectedShown.length} below` : ''}`,
    ...skipShown.map(skip => `- skip: \`${skip.diffEntryId}\` — ${skip.reason}`),
    ...(skips.length > skipShown.length ? [`- … ${skips.length - skipShown.length} more skip(s) in the run artifact`] : []),
    ...rejectedShown.map(rejected => `- rejected (${rejected.fragment}): ${rejected.reason}`),
    ...(rejectedLines.length > rejectedShown.length ? [`- … ${rejectedLines.length - rejectedShown.length} more rejected line(s) in the run artifact`] : []),
    '',
    '### Prior adjudications applied (stance aligned; deviations listed)', '',
    decisions.some(decision => decision.adjudication !== undefined) || (report?.summary?.adjudications?.stale?.length ?? 0) > 0
      ? [
          ...decisions.filter(decision => decision.adjudication !== undefined).map(decision => decision.deviationReason !== undefined
            ? `- \`${decision.diffEntryId}\` — DEVIATION from \`${decision.adjudication}\`${priorMeta(decision.adjudication)}: ${decision.deviationReason}`
            : `- \`${decision.diffEntryId}\` → ${decision.action}, aligned with \`${decision.adjudication}\`${priorMeta(decision.adjudication)}`),
          ...(report?.summary?.adjudications?.stale ?? []).map(key => `- \`${key}\`${priorMeta(key)} went STALE this round — the recorded literals no longer hold in the upstream payload; re-adjudicated above or still waiting in Decisions required`),
        ].join('\n')
      : '- none',
    '',
    '### Diff report', '',
    '@@DIFF_REPORT@@',
    '```json',
    JSON.stringify({overrides: applied.overrides, normalizations: applied.normalizations ?? [], ledgerDrafts: applied.ledgerDrafts, unaddressedDiffEntries: unaddressedShown}, null, 2),
    '```',
    '',
  ]
  // The diff report is the only elastic part: split the line array on
  // the placeholder, shrink the report into the budget the rest of the
  // body leaves (floor 2000 so the summary always survives), and write
  // the body once. No back-reference into an already-built string.
  const reportAt = lines.indexOf('@@DIFF_REPORT@@')
  if (reportAt < 0) throw new Error('diff report placeholder missing from the body outline')
  const headText = lines.slice(0, reportAt).join('\n')
  const tail = lines.slice(reportAt + 1).join('\n')
  const reserved = headText.length + tail.length + 2
  const diffBudget = Math.max(bodyBudget - reserved, 2000)
  const diffMd = truncateLines(fullDiffMd, diffBudget)
  return `${headText}\n${diffMd}\n${tail}`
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
  }))
}

if (require.main === module) main()

module.exports = {buildRefreshPrBody, loadRefreshBodyInputs}
