# Handoff rebaseline design addendum (2026-12-23, approach A)

Parent spec: `.claude/specs/2026-12-23-sync-locale-policy-lockstep-design.md`.
Incident: dispatch `51229105662` (02:32 UTC) pinned dev `c35137eabe`; the same
post-merge fetch chain's later group publish landed `f0a83cd8cb` (02:38); the
translate task's `prepare` failed closed at 02:42 ("Target branch moved after
handoff"). Zero cost, but the batch was stranded and recovered only by the next
hourly cycle. Under merge cadence this is structural: the opportunistic
dispatch fires mid-chain, while the chain keeps advancing dev.

## Decision (approach A, as approved)

`translate-codex.yml`'s handoff step keeps the strict-equality fast path but, on
a moved target head, runs a **semantic re-validation** before failing:

- `scripts/docs-workflow/translation-handoff-revalidate.js` (new) diffs
  `expected..current` and classifies each changed path against the handoff's
  per-unit **target subtrees** (what the translation writes):
  - `zh-CN-reference/<group>` → `content/zh-CN/reference/api/<contentDir(group)>/**`
  - `ja-JP/guides` → `i18n/ja-JP/docusaurus-plugin-content-docs/current/**`
  - `ja-JP/<group>` → `i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/<contentDir(group)>/**`
- English-source changes are **irrelevant by construction**: prepare explicitly
  fetches `sourceBaselineSha`/`sourceCheckpointSha` and the translation reads
  the English content from those pinned commits.
- Verdict `rebaseline`: no changed path hits any unit's target subtree → the
  step re-stamps `targetBaselineSha` (handoff level + every unit) to the moved
  head, proceeds with `TARGET_BRANCH_SHA` = moved head, and logs the rebaseline
  (`REBASELINED target baseline <old> -> <new>; drifted-by paths: ...`).
- Verdict `fail`: any changed path inside a unit's target subtree → fail closed
  with the pinned message `Target branch moved after handoff: ...` (the
  workflow-policy pin at validate-workflow-policy.js keeps matching), listing
  the drifted paths per unit.

## Why this is safe

- Standard (non-recovery) handoffs rebuild each unit's reconciliation plan
  client-side in `translation-handoff.js` (`emptyPlan` bound to the handed
  `targetBaselineSha`); there is no dispatch-time plan artifact to re-authenticate
  in the rebaseline path. **Recovery runs keep the strict equality** — an
  authenticated recovery bundle is never rebaselined by this mechanism
  (`recovery_bundle_artifact_name` present → mismatch still fails).
- The English source side was already pinned by commit SHAs at dispatch, so
  head movement cannot change what gets translated.
- Downstream jobs consume only the re-stamped baseline through the existing
  outputs; nothing else changes.

## Non-goals

- Recovery-run rebaselining (fail closed, as today).
- Regenerating dispatch-time reconciliation plans with non-empty operations
  (fail closed; re-planning is the next hourly cycle's job).
- Queue-aware opportunistic dispatch (approach B — declined).

## Builder notes

- The revalidate script runs in the prepare job where workspace deps exist; it
  may reuse the registry-derived group→contentDir mapping via the existing
  loader, but must keep working with `--no-global-search-paths`-style isolated
  checkouts used by fixtures (inject the diff result and the path mapping in
  tests).
- `validate-workflow-policy.js` pins `Target branch moved after handoff` — keep
  that literal on the genuine-drift path.
- `translation-recovery-workflow.test.js` asserts the same source shape — update
  in lockstep with the workflow edit.
