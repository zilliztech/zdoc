# Handoff rebaseline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When a dispatched translation task's target head moved after handoff, `prepare` re-baselines automatically if the movement cannot affect any unit's target content, and still fails closed when it can.

**Architecture:** New zero-dep CLI `translation-handoff-revalidate.js` classifies `expected..current` changed paths against per-unit target subtrees; `translate-codex.yml` invokes it on the mismatch branch; rebaseline re-stamps `targetBaselineSha` in the handoff JSON (handoff + units) and proceeds; genuine drift keeps the pinned `Target branch moved after handoff` failure.

**Tech Stack:** Node.js builtins only in the new script; bash/node step edit in `translate-codex.yml`; node:test suites; workflow-policy/anti-drift pins.

**Spec:** `.claude/specs/2026-12-23-handoff-rebaseline-design.md` (addendum to the locale-policy lockstep spec)

## Global Constraints

- `translation-handoff-revalidate.js` requires only node builtins (runs in the prepare job; keep fixture compatibility).
- Recovery runs (`recovery_bundle_artifact_name` present) keep strict equality — never rebaselined.
- The literal `Target branch moved after handoff` stays in `translate-codex.yml` on the genuine-drift path (`validate-workflow-policy.js:3065` pin).
- English-source paths are never drift (source commits are fetched by SHA).
- Every commit `git commit -s`; PR to `master`; merge only on green CI.

## Review Focus

1. Path classification correctness — a changed path under a unit's target subtree must be drift for that unit; tooling/other-group paths must not fail a unit.
2. `guides` zh target exclusion — `locale: all` selects guides as ja-JP only (`selection.js targetsFor`); a `content/zh-CN/docs` change must not fail the guides unit.
3. Re-stamp completeness — every `targetBaselineSha` occurrence (handoff + all units) must move together or `translation-handoff.js` identity checks fail at run time.
4. Recovery-mode strictness — the rebaseline branch must be unreachable when a recovery bundle is present.
5. Policy pins — `validate-workflow-policy.js` and `translation-recovery-workflow.test.js` source-shape assertions must stay green with the new step shape.

---

### Task 1: `translation-handoff-revalidate.js` — classification + rebaseline

**Files:**
- Create: `scripts/docs-workflow/translation-handoff-revalidate.js`
- Test: `scripts/docs-workflow/translation-handoff-revalidate.test.js`

**Interfaces:**
- Produces:
  - `CONTENT_DIR_BY_GROUP` — `{node: 'nodejs', cpp: 'cpp', python: 'python', java: 'java', go: 'go', rust: 'rust'}`
  - `unitTargetRoots(unit)` → `string[]` — `ja-JP/guides` → `['i18n/ja-JP/docusaurus-plugin-content-docs/current']`; `ja-JP/<group>` → `['i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/<dir>']`; `zh-CN-reference/<group>` → `['content/zh-CN/reference/api/<dir>']`
  - `classifyMovement({handoff, changedPaths})` → `{rebaseline: boolean, drifted: [{path, units: ['target/group']}]}` — a path is drift for every unit whose target roots contain it
  - `rebaselineHandoff(handoff, newSha)` → handoff object with handoff-level + all unit-level `targetBaselineSha` set to `newSha` (asserts all units shared the old value first)
  - CLI: `node translation-handoff-revalidate.js --handoff-json-file P --expected-sha S1 --current-sha S2 --repository R` → prints JSON `{action: 'rebaseline'|'fail', rebasedHandoff?, drift?}`; computes changed paths via `git -C R diff --name-only S1..S2`

- [ ] **Step 1: Write failing tests** — committed declarations live fixtures; cases: (a) all-changed irrelevant (tooling commit, README, other-group reference content) → rebaseline with re-stamped handoff; (b) changed path inside `i18n/ja-JP/docusaurus-plugin-content-docs/current/...` → fail naming `ja-JP/guides`; (c) changed path inside `content/zh-CN/reference/api/java/...` → fail naming `zh-CN-reference/java`; (d) mixed → fail listing all drifted; (e) `content/en/...` changes alone → rebaseline; (f) `rebaselineHandoff` re-stamps handoff + every unit and throws on heterogeneous old baselines; (g) CLI JSON output shape via spawnSync on a temp git repo (two commits).
- [ ] **Step 2: Run to verify failure** (`Cannot find module './translation-handoff-revalidate'`).
- [ ] **Step 3: Implement** the module.
- [ ] **Step 4: Run to verify pass**; grep for third-party requires (must be none).
- [ ] **Step 5: Commit** — `git commit -s -m "feat(translation): classify handoff target movement against unit target subtrees"`.

### Task 2: wire the rebaseline into `translate-codex.yml`

**Files:**
- Modify: `.github/workflows/translate-codex.yml` (handoff step, ~line 159-161)
- Test: `scripts/docs-workflow/translation-recovery-workflow.test.js` (source-shape assertions)

**Interfaces:**
- Consumes: Task 1 CLI.
- Produces: on mismatch → revalidate → `rebaseline` continues with the moved head (handoff JSON on disk re-stamped; `TARGET_BRANCH_SHA` = moved head); `fail` prints the pinned literal + per-unit drift lines and exits 1.

- [ ] **Step 1: Update the failing source-shape test** — add: the step must contain the revalidate invocation, and the pinned literal must only appear on the fail path.
- [ ] **Step 2: Run to verify failure.**
- [ ] **Step 3: Implement** the step edit: on mismatch, `node scripts/docs-workflow/translation-handoff-revalidate.js --handoff-json-file "$HANDOFF_PATH" --expected-sha "$EXPECTED_TARGET_SHA" --current-sha "$target_branch_sha" --repository "$GITHUB_WORKSPACE" > "$RUNNER_TEMP/handoff-revalidate.json"`; read `action`; `rebaseline` → overwrite `$HANDOFF_PATH` with `rebasedHandoff`, keep `target_branch_sha` (moved head); `fail` → print `Target branch moved after handoff: expected …, got …` + drift lines, exit 1. Guard: if `RECOVERY_BUNDLE_ARTIFACT_NAME` is non-empty, skip revalidation and fail as today.
- [ ] **Step 4: Run** the updated tests + `pnpm exec actionlint .github/workflows/translate-codex.yml`.
- [ ] **Step 5: Commit** — `git commit -s -m "feat(translation): rebaseline the dispatched handoff when the target movement is irrelevant"`.

### Task 3: policy + anti-drift pins

**Files:**
- Modify: `scripts/validate-workflow-policy.js` (translate-codex required patterns)
- Test: workflow-policy suite itself.

**Interfaces:**
- Produces: a required pattern asserting the revalidate invocation exists and the fail path keeps the pinned literal; a required pattern asserting rebaseline is skipped when a recovery bundle is present.

- [ ] **Step 1: Add the required patterns** to the translate-codex block.
- [ ] **Step 2: Run** `pnpm test:workflow-policy` → PASS (the workflow edit from Task 2 satisfies them).
- [ ] **Step 3: Commit** — `git commit -s -m "test(workflow-policy): pin the handoff rebaseline guard shape"`.

### Task 4: matrices + runbook

**Files:**
- Modify: `scripts/docs-workflow/test-matrix.json` (+ the translation area entry: add `scripts/docs-workflow/translation-handoff-revalidate*`), `.claude/specs/2026-08-31-docs-workflow-code-test-matrix.md` (row update).
- Modify: `README.md` translation-operations area or `runbook/` translation page — document the rebaseline behavior and its fail-closed boundary.

- [ ] **Step 1: Edits.** **Step 2:** `pnpm test:for-change -- <changed paths>` union green (no matrix gap). **Step 3: Commit** — `git commit -s -m "docs(translation): document the handoff rebaseline guard"`.

### Task 5: full gates + PR + post-merge

- [ ] **Step 1:** full `test:for-change` union, `pnpm test:workflow-policy`, `pnpm test:translation`, `pnpm typecheck`, actionlint, `git diff --check`.
- [ ] **Step 2:** push, PR to `master`, CI green, merge (`--squash --delete-branch`).
- [ ] **Step 3:** verify the next sync/dispatch cycle: the dispatched translate task's prepare passes even if dev moves in-window (acceptance; watch one hourly cycle).
