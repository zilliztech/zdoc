# Reference overlay translation runner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dispatch-only standalone runner that translates the current committed state of a cloud-only reference lane on demand (no upstream bump required), terraform-first, sharing one lane-parametric core.

**Architecture:** Thin core CLI (`scripts/reference-upstream/translate-overlay.js`) with a static per-lane adapter registry; each adapter reuses its lane's existing translation module (`runTerraformTranslation`) on committed fragments. Model execution, validation, budget accounting, provenance and pending artifacts stay in the shared translation stage; the runner only bypasses the bump coupling and adds workflow-level safety.

**Tech Stack:** Node.js (`node --test`), shared stage `packages/docs-tooling/src/reference/common/upstream/*`, GitHub Actions workflow, `validate-workflow-policy.js` pins, `scripts/docs-workflow/test-matrix.json`.

**Spec:** `.claude/specs/2026-12-23-reference-translate-overlay-design.md`

## Global Constraints

- CI and PR test runs never produce model calls: every test injects a fake `createClient`/client; nothing reads real secrets in tests.
- Fail-closed everywhere: an incomplete apply writes nothing into the lane meta tree (overlay + provenance are written only on a complete apply).
- The mechanism PR keeps every publication target byte-identical: `packages/docs-tooling/src/reference/terraform/lane.yaml` is untouched by Tasks 1–4 (the ja flip is a separate later PR).
- Follow repo script style: `'use strict'`, `fail(code, message)` error pattern with `error.code`, `node --test` assertions via `node:assert/strict`, `writeJsonAtomic` semantics for repo writes.
- `pnpm test:workflow-policy` must pass with new pins; `pnpm test:for-change -- <changed paths>` must return a command for every changed path (unmapped path = matrix gap fixed in this PR).
- English copy in user-facing workflow text follows the existing workflows' tone (curation workflow is the model).

## Review Focus

1. A paid run fires without an explicit choice → default workflow mode must be `report` (zero model calls). Pinned by Task 3 Step 1 (default-mode assertions).
2. A budget- or item-truncated run leaves a half-written overlay → adapter writes repo files only when `run.translationsComplete === true`. Pinned by Task 2 Step 1 (incomplete-apply test).
3. A ja run contaminates the zh overlay or another locale's artifacts → byte-identity assertion on `zh-CN.json` + provenance across a ja run. Pinned by Task 2 Step 1.
4. Delivery escapes `packages/docs-tooling/src/reference/terraform/meta/i18n/` → workflow path-scoped guard + policy pin. Pinned by Task 3 Step 1.
5. An unsupported lane or locale reaches a model call → core guard rejects before any adapter run. Pinned by Task 1 Step 1.

---

### Task 1: Shared core runner

**Files:**
- Create: `scripts/reference-upstream/translate-overlay.js`
- Test: `scripts/reference-upstream/translate-overlay.test.js`

**Interfaces:**
- Consumes: `assertCloudOnlyLane`, `SUPPORTED_LOCALES` from `packages/docs-tooling/src/reference/common/upstream/translation-stage.js`; adapter modules registered in a static require map (`terraform` → `../terraform-upstream/translate-overlay-adapter.js`, created in Task 2; registry lookup must fail with `OVERLAY_ADAPTER_UNREGISTERED` before Task 2 lands).
- Produces (used by Task 2's adapter contract and the CLI):
  - `parseOverlayArgs(argv)` → `{lane, locale, mode, budgetUsd, maxItems, metaRoot, outDir, help}`; flags `--lane --locale --mode --budget-usd --max-items --meta-root --out-dir`; defaults `mode='report'`, `budgetUsd=5`, `maxItems=600`, `metaRoot=null` (adapter default), `outDir=null`.
  - `runOverlayTranslation({lane, locale, mode, budgetUsd, maxItems, metaRoot, outDir, env, createClient, now})` → `{lane, locale, mode, status, pendingCount, pending, writtenPaths, report}` where `status ∈ 'reported'|'complete'|'incomplete'` and `report = {schemaVersion:'1.0', lane, locale, mode, status, pendingCount, budgetUsd, maxItems, generatedAt, writtenPaths}`.
  - `main(argv)` → exit code: `0` on `reported`/`complete`, `1` on `incomplete`, `2` on usage/adapter errors.
- Adapter contract every registered module must satisfy (Task 2 implements it for terraform): named export `runLaneOverlay({locale, mode, metaRoot, translation})` → `{lane, locale, mode, status, pendingCount, pending, writtenPaths, overlay?, provenance?}`; `translation` carries `{env, createClient, totalBudgetUsd, limits:{maxItems}}` verbatim from the core.
- Evidence: `runOverlayTranslation` always writes `run-report.json` and `run-report.md` into `outDir` (created recursively), including on `incomplete`, before throwing/returning.

- [ ] **Step 1: Write the failing test** — `node --test scripts/reference-upstream/translate-overlay.test.js` asserting:
  - guard: `runOverlayTranslation({lane:'guides', ...})` rejects with code `TRANSLATION_STAGE_LANE_UNSUPPORTED` before any adapter lookup or client construction (fake `createClient` must stay uncalled — assert via a throwing fake);
  - guard: `locale:'fr-FR'` rejects with code `OVERLAY_LOCALE_UNSUPPORTED`; `mode:'publish'` rejects with code `OVERLAY_MODE_UNSUPPORTED` (runner exposes only `report|apply`);
  - registry: `{lane:'cloud-sdk'}` rejects with code `OVERLAY_ADAPTER_UNREGISTERED` (nothing registered yet);
  - passthrough: with a stub adapter injected into the registry (test-only registration of `terraform`), `runOverlayTranslation` receives `translation.totalBudgetUsd === 5` and `translation.limits.maxItems === 600` defaults; explicit `budgetUsd:3, maxItems:120` overrides;
  - evidence: after a stub run with `status:'incomplete'`, `outDir/run-report.json` exists with `status:'incomplete'` and `pendingCount` matching the stub; `run-report.md` contains the status line;
  - `parseOverlayArgs` defaults and rejection of negative/zero `--budget-usd`, non-integer `--max-items`, missing `--out-dir` in `main`.
- [ ] **Step 2: Run test to verify it fails** — `node --test scripts/reference-upstream/translate-overlay.test.js` → module-not-found / assertion failures.
- [ ] **Step 3: Implement `scripts/reference-upstream/translate-overlay.js`** — arg parsing, static registry `{terraform: require('../terraform-upstream/translate-overlay-adapter.js')}` (require inside `runOverlayTranslation`'s registry resolution so Task 1 is runnable before the adapter file exists: wrap in a lazy require guarded by registry membership), guard chain (lane → locale → mode → adapter), adapter invocation with the passthrough contract, evidence writing, `main` exit mapping. Markdown report: one status block (lane/locale/mode/status/pending count/budget/written paths) + pending key list when present.
- [ ] **Step 4: Run test to verify it passes** — `node --test scripts/reference-upstream/translate-overlay.test.js` → PASS.
- [ ] **Step 5: Commit** — `feat(reference): shared standalone overlay translation runner core`

### Task 2: Terraform adapter

**Files:**
- Create: `scripts/terraform-upstream/translate-overlay-adapter.js`
- Test: `scripts/terraform-upstream/translate-overlay-adapter.test.js`

**Interfaces:**
- Consumes: `loadPages` from `packages/docs-tooling/src/reference/terraform/terraformFragments.js` (call `loadPages(metaRoot)`, use `.pages`); `runTerraformTranslation`, `readProvenanceFile`, `provenancePathFor`, `TERRAFORM_TRANSLATION_LOCALES` from `.../terraform/upstream/terraformTranslation.js`. Mirrors the reconcile call site `terraformFragmentReconcile.js` (~lines 422–443): `runTerraformTranslation({pages, translations: existing, provenanceState, mode, changedKeys: [], locale, ...translationOptions})`; completeness = `run.translationsComplete`.
- Produces: `runLaneOverlay({locale, mode, metaRoot, translation})` per the Task 1 contract; repo writes via atomic JSON writes to `metaRoot/i18n/<locale>.json` (overlay) and `provenancePathFor(metaRoot, locale)` (provenance), only when `mode==='apply' && run.translationsComplete`; `writtenPaths` lists both repo-relative paths.
- Test fixture: reuse the minimal committed terraform meta tree pattern from `terraformFragmentReconcile.test.js` (its stage-root builders); copy into a temp dir per test.

- [ ] **Step 1: Write the failing test** — `node --test scripts/terraform-upstream/translate-overlay-adapter.test.js` asserting, with a fake client returning valid translations (single-line, token-preserving):
  - report mode: `status:'reported'`, `pendingCount` equals missing ja keys in the fixture, zero files written, fake client never called;
  - apply + complete: overlay + provenance written at `meta/i18n/ja-JP.json` and `i18n/ja-JP.provenance.json`, `writtenPaths` exact, overlay has `identityDescriptions: true` and `locale:'ja-JP'`, provenance entries carry `sourceHash`;
  - apply + incomplete (fake client returns fewer translations than pending): nothing written into the fixture meta tree, `status:'incomplete'`, `pendingCount > 0`;
  - locale isolation: after a ja apply, `meta/i18n/zh-CN.json` and `i18n/zh-CN.provenance.json` are byte-identical to their pre-run bytes;
  - guard: `locale:'fr-FR'` rejects with code `TERRAFORM_TRANSLATION_LOCALE_UNSUPPORTED`; zh-CN runs pass `translations` loaded from the existing zh overlay (fixture pre-seeded) so existing reviewed keys are not re-translated (`pendingCount` counts only missing).
- [ ] **Step 2: Run test to verify it fails** — module not found.
- [ ] **Step 3: Implement the adapter** — load pages/translations/provenance, call `runTerraformTranslation`, write-on-complete semantics, locale guard, return contract. No lock/skeleton/other-locale writes.
- [ ] **Step 4: Run test to verify it passes** — PASS.
- [ ] **Step 5: Commit** — `feat(terraform): committed-state overlay translation adapter`

### Task 3: Dispatch-only workflow + contract test

**Files:**
- Create: `.github/workflows/terraform-translate-overlay.yml`
- Test: `scripts/terraform-upstream/translate-overlay-workflow.test.js`

**Interfaces:**
- Consumes: `node scripts/reference-upstream/translate-overlay.js --lane terraform --locale ja-JP --mode <mode> --budget-usd <n> --max-items <n> --out-dir tmp/terraform-translate-overlay`.
- Produces: workflow `terraform-translate-overlay.yml` modeled on `cloud-sdk-english-curation.yml` + `terraform-upstream-refresh.yml`.

- [ ] **Step 1: Write the failing test** — yaml assertions (style of `refresh-workflow.test.js`):
  - trigger is `workflow_dispatch` only, with inputs `mode` (choice `report|apply`, default `report`), `budget_usd` (string, default `'5'`), `max_items` (string, default `'600'`);
  - `concurrency.group === 'terraform-translate-overlay'`, `cancel-in-progress === false`;
  - mode-resolution step: kill switch `vars.TERRAFORM_TRANSLATE_OVERLAY_DISABLED === 'true'` short-circuits to a no-model skip; `apply` requires explicit input (no vars default);
  - env on the run step: `AGENTIC_PROVIDER_API_KEY: ${{ secrets.AGENTIC_PROVIDER_API_KEY || secrets.DEEPSEEK_API_KEY }}`, `REST_UPSTREAM_AGENT_BASE_URL: ${{ vars.REST_UPSTREAM_AGENT_BASE_URL || vars.AGENTIC_BASE_URL || vars.DEEPSEEK_BASE_URL }}`;
  - delivery guard step: fails when `git status --porcelain` shows changes outside `packages/docs-tooling/src/reference/terraform/meta/i18n/`;
  - Draft PR step: branch `terraform-translate-overlay/<run_id>`, `--draft`, labels `terraform-translate-overlay` + `awaiting-adjudication`, no merge/auto-merge commands anywhere in the file;
  - evidence artifact upload (`always()`, retention like curation) + validation dispatch via `scripts/docs-workflow/dispatch-pr-validation.js` + `localized-docs-validate.yml`.
- [ ] **Step 2: Run test to verify it fails** — file missing.
- [ ] **Step 3: Implement the workflow** — job `translate-overlay` on `ubuntu-latest`, timeout ~60m; steps: resolve mode/caps → checkout → setup pnpm (`pnpm install --frozen-lockfile`) → run core CLI (`report` needs no secrets; `apply` uses the D6 chain) → path-scoped delivery guard → commit+push+Draft PR (only `changed == 'true'`) → validations dispatch → artifact upload → step summary.
- [ ] **Step 4: Run test to verify it passes** — `node --test scripts/terraform-upstream/translate-overlay-workflow.test.js` → PASS; also `npx actionlint .github/workflows/terraform-translate-overlay.yml` (or the repo's actionlint invocation) → no new findings.
- [ ] **Step 5: Commit** — `ci(terraform): dispatch-only overlay translation workflow`

### Task 4: Policy pins, test matrix, runbook

**Files:**
- Modify: `scripts/validate-workflow-policy.js` (add pins for the new workflow)
- Modify: `scripts/docs-workflow/test-matrix.json` (entries for `scripts/reference-upstream/*`, `scripts/terraform-upstream/translate-overlay*`, `.github/workflows/terraform-translate-overlay.yml`)
- Modify: `.claude/specs/2026-08-31-docs-workflow-code-test-matrix.md` (matrix row for the new surfaces)
- Modify: `README.md` (runbook paragraph under the reference/terraform upstream section: how to dispatch report/apply, what the Draft PR contains, that the flip is a separate PR)
- Test: existing `pnpm test:workflow-policy` + `node --test scripts/docs-workflow/select-tests-for-changes.test.js`

**Interfaces:**
- Consumes: pin patterns already used for `cloud-sdk-english-curation.yml` / `terraform-upstream-refresh.yml` in `validate-workflow-policy.js`.

- [ ] **Step 1: Add policy pins** — for `terraform-translate-overlay.yml`: dispatch-only trigger surface, single-flight concurrency group, default `report` mode (no vars-gated paid default), Draft-PR delivery without merge commands, kill-switch var honored, D6 secrets indirection.
- [ ] **Step 2: Add matrix entries** — one entry per new path mapping to its focused command (`node --test ...`), mirroring how `scripts/terraform-upstream/*` entries map today; no path left unmapped.
- [ ] **Step 3: Update the matrix spec + README** — spec row naming the surfaces and commands; README paragraph with the two dispatch commands and the flip sequencing note.
- [ ] **Step 4: Run the gates** — `pnpm test:workflow-policy` → PASS; `node --test scripts/docs-workflow/select-tests-for-changes.test.js` → PASS.
- [ ] **Step 5: Commit** — `chore(workflow-policy): pin terraform overlay translation workflow + matrix rows`

### Task 5: Full gates and PR

**Files:** none new (verification + push)

- [ ] **Step 1: Union the gates** — `pnpm test:for-change -- scripts/reference-upstream scripts/terraform-upstream .github/workflows/terraform-translate-overlay.yml scripts/validate-workflow-policy.js scripts/docs-workflow/test-matrix.json README.md .claude/specs/2026-12-23-reference-translate-overlay-design.md .claude/plans/2026-12-23-reference-translate-overlay-plan.md` → confirm no unmapped path.
- [ ] **Step 2: Run the returned commands** — all PASS; `git diff --check` clean.
- [ ] **Step 3: Push and open the PR** — base `master`; body links the design spec + plan; chain CI green → merge → triggered sync green (established post-merge flow).
- [ ] **Step 4: Fresh review** — reviewer on the merged branch diff; Critical/Important → TDD fix PR; Minor → ledger notes.

### Task 6: Paid run + flip (post-merge operations, not code)

- [ ] **Step 1: Free dry run** — dispatch `mode=report` → confirm pending key count (~47 summaries + ~450 attribute descriptions) and estimated cost from the run report.
- [ ] **Step 2: Paid run** — dispatch `mode=apply`, `budget_usd=5`, `max_items=600` → Draft PR with `meta/i18n/ja-JP.json` + `ja-JP.provenance.json`.
- [ ] **Step 3: Merge the overlay PR** (human merge, no auto-merge).
- [ ] **Step 4: Flip PR** — lane.yaml `translation.locales` += `ja-JP`, `translation.publication_locales` += `ja-JP`, `translation.overlay.files` += the ja overlay path; `check:sync-policy` + `pnpm test:terraform-publication-contract` enforce lockstep (ja ownership paths already listed dormant in lane.yaml). Merge → terraform publishes zh+ja.
- [ ] **Step 5: Verify** — triggered sync green; ja pages + derivation manifest present in the sync candidate.
