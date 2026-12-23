# Reference overlay translation runner (shared core, terraform-first) — design

- Date: 2026-12-23
- Status: approved (approach B picked in conversation)
- Consumers: terraform ja-JP backfill now (决策 2); cloud-sdk P3b later (决策 3 batch 1)

## Intent

Lane translation for the four cloud-only generated-reference lanes (`rest`, `cli`,
`terraform`, `cloud-sdk`) runs only inside a lane refresh's apply phase, which is
coupled to an upstream release bump. When the pin is already current, refresh
returns `status: current` before any translation runs, so translation work that
became ready after the last bump is stranded until the next upstream release
(terraform ja-JP today; cloud-sdk P3b would be stranded the same way).

This design adds a dispatch-only standalone runner that translates the *current
committed* lane state on demand, bypassing the bump coupling, with the same
fail-closed gates, budget caps and provenance as the in-refresh translation.

## Goals

- Shared lane-parametric core CLI with a static per-lane adapter registry;
  lane eligibility reuses the shared stage guard (`CLOUD_ONLY_LANE_IDS`).
- First (and only) registered adapter: terraform — drives
  `runTerraformTranslation` directly on committed fragments for a requested
  locale (`zh-CN` backfill or `ja-JP` first run).
- Dispatch-only workflow `terraform-translate-overlay.yml`:
  default mode `report` (lists pending keys, zero model calls); explicit
  `apply` for the paid run; `budget_usd` + `max_items` inputs; single-flight;
  Draft-PR delivery scoped to `packages/docs-tooling/src/reference/terraform/meta/i18n/`;
  never auto-merges.
- Fail-closed: an incomplete run exits non-zero, retains the pending artifact
  and run report as evidence, and produces no PR.
- The terraform ja activation flip (lane.yaml `translation.locales` +
  `translation.publication_locales` + `translation.overlay.files`, checked by
  `check:sync-policy` lockstep) is a separate human-approved PR after the
  overlay lands — the runner PR itself keeps every publication target
  byte-identical.

## Non-goals

- No change to refresh semantics: bump-driven translation stays exactly as-is.
- No cli/rest adapters (cli zh+ja is complete per refresh; rest is
  delta-driven; no stranded backlog).
- No cloud-sdk adapter in this PR (lands with 决策 3 batch 1 on the same core).
- No auto-merge of paid output; no vars-gated default paid mode.

## Approaches considered

- **A. Terraform-only runner** — rejected: cloud-sdk P3b (决策 3) is the
  imminent second consumer; a lane-specific runner would duplicate workflow,
  script, tests and workflow-policy pins within weeks.
- **B. Shared core + terraform adapter (chosen)** — the hard parts (model
  execution, batching, validation, cache, provenance, budget accounting,
  pending artifact) already live in the lane-generic shared stage
  (`common/upstream/translation-stage.js`, `agent-runtime`); each lane only
  owns key collection and write-back. The standalone runner is a thin
  trigger-bypass around that existing surface.
- **C. Wire all four lanes now** — rejected: cli/rest have no real need today;
  speculative adapters violate the repo's no-mechanism-without-consumer style.

## Design

### File layout

- `scripts/reference-upstream/translate-overlay.js` — core CLI:
  `--lane <id> --locale <lc> --mode report|apply --budget-usd N --max-items N
  --out-dir DIR [--meta-root DIR]`. Static adapter registry
  (`{terraform: require('../terraform-upstream/translate-overlay-adapter.js')}`);
  builds the shared gateway client exactly like the refresh CLI
  (`translation: {env: process.env, createClient: wiring => createGatewayClient({...wiring, fetchImpl})}`);
  passes `totalBudgetUsd` and `limits.maxItems` through to the stage's existing
  enforcement; writes `run-report.json` + `run-report.md` evidence into
  `--out-dir`; exits non-zero on `TRANSLATION_INCOMPLETE` while still retaining
  the pending artifact.
- `scripts/terraform-upstream/translate-overlay-adapter.js` — terraform
  binding: loads committed pages via `loadPages` (`terraformFragments.js`),
  loads the locale's existing overlay + provenance when present (ja first run:
  none → all keys missing), runs `runTerraformTranslation({mode, locale, ...})`,
  and on a complete apply writes `meta/i18n/<locale>.json` +
  `i18n/<locale>.provenance.json` atomically. Refuses locales outside
  `TERRAFORM_TRANSLATION_LOCALES`; never touches other locales' artifacts.
- `.github/workflows/terraform-translate-overlay.yml` — dispatch-only; inputs
  `mode` (`report|apply`, default `report`), `budget_usd` (default `5`),
  `max_items` (default `600`); `concurrency.group: terraform-translate-overlay`;
  D6 account chain env (`AGENTIC_PROVIDER_API_KEY` /
  `REST_UPSTREAM_AGENT_BASE_URL` indirection, same as refresh/curation); vars
  kill switch `TERRAFORM_TRANSLATE_OVERLAY_DISABLED`; path-scoped delivery
  guard → branch `terraform-translate-overlay/<run_id>` → Draft PR with the run
  report body + labels → validation dispatches → evidence artifact upload.
- Tests: `scripts/reference-upstream/translate-overlay.test.js`,
  `scripts/terraform-upstream/translate-overlay-adapter.test.js`,
  `scripts/terraform-upstream/translate-overlay-workflow.test.js` (yaml
  structure assertions, `refresh-workflow.test.js` style), plus
  workflow-policy pins in `scripts/validate-workflow-policy.js`.
- Matrix + docs: `scripts/docs-workflow/test-matrix.json` entries for every new
  path, the human-readable matrix spec row, and a README runbook paragraph.

### Sequencing after the mechanism PR merges

1. Dispatch `mode=report` (free) → confirm the pending key count
   (~47 summaries + ~450 attribute descriptions) and estimated cost.
2. Dispatch `mode=apply` with the approved budget → Draft PR carrying
   `meta/i18n/ja-JP.json` + `ja-JP.provenance.json` (provenance `translated`;
   same semantics as the zh overlay, no separate human translation review).
3. Merge the overlay PR.
4. Flip PR: lane.yaml `translation.locales` += `ja-JP`,
   `translation.publication_locales` += `ja-JP`, `translation.overlay.files`
   += the ja overlay path; `check:sync-policy` mechanically enforces the
   lockstep (ja publication paths are already listed dormant in lane.yaml
   ownership). Merge → terraform publishes zh+ja.
5. Later: cloud-sdk adapter binding lands with 决策 3 batch 1 (same core).

### Safety

- Workflow-policy pins: dispatch-only trigger surface, single-flight
  concurrency, default `report` (no paid call without an explicit choice),
  secrets indirection for the account chain, Draft-PR delivery without
  auto-merge, path-scoped delivery guard, kill-switch var honored.
- CI and PR test runs never produce model calls (tests inject fake clients).
- Budget/item caps are enforced by the stage's existing accounting
  (`totalBudgetUsd`, `limits.maxItems`). The shared gateway client returns no
  usage metrics in this wiring, so the budget cap binds through a
  conservative per-item planning estimate (0.005 USD/item, shipped by the
  runner and recorded in every run report); `max_items` stays the hard item
  ceiling. The workflow inputs are pass-through with conservative defaults
  sized to complete the ~500-key ja run in one pass (a budget- or
  item-truncated run fails closed and would be retried, not partially
  written).

## Rulings (ledger)

- R1: Workflow default mode is `report` (free); the paid `apply` is an explicit
  dispatch choice, not a vars-gated default.
- R2: `budget_usd` / `max_items` are workflow inputs with conservative defaults
  (5 USD / 600 items); enforcement lives in the shared stage, the workflow only
  passes them through. Because the shared gateway returns no usage metrics,
  the budget cap binds via the runner's conservative per-item planning
  estimate (0.005 USD/item, recorded in the run report); `max_items` is the
  hard ceiling.
- R3: Delivery is Draft-PR only and path-scoped to terraform meta `i18n/`;
  merging is human.
- R4: lane.yaml is untouched in the mechanism PR; the activation flip is a
  separate PR whose three-surface lockstep is enforced by `check:sync-policy`.
- R5: The adapter registry is a static require map; adding a lane means an
  adapter file, one require line, and a (paid) workflow. No dynamic discovery.
- R6: Cross-run cache persistence for a failed partial run is out of scope; a
  truncated run fails closed with no overlay write. Caps are sized so the ja
  run completes in one pass.
