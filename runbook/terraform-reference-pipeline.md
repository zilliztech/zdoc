# Terraform reference pipeline

Operator reference for the generated Terraform provider reference (one of the
cloud-only reference lanes: REST, CLI, Terraform, cloud-sdk): the daily
upstream loop (`watchdog → dispatch → refresh → Draft PR`), how to review and
absorb a refresh PR (including the UAT3 validation checklist it carries), and
how to stop the loop. Fragment contract, generator, skeleton projection, and
parity gate details live in
[`packages/docs-tooling/src/reference/terraform/README.md`](../packages/docs-tooling/src/reference/terraform/README.md);
the shared loop contract is design 14 (`design/14-shared-cloud-reference-upstream-loop.md`
in the design repository) and design 13 §4/§6. The dispatch-plan reasons are
the shared closed vocabulary documented in
[CLI reference pipeline § Plan reasons](cli-reference-pipeline.md#plan-reasons).

## What runs on its own

| Workflow | Trigger | What it does |
|---|---|---|
| `terraform-upstream-drift-watchdog.yml` | daily `31 5 * * *` UTC (disjoint from REST `17 4` and CLI `43 4`) + manual | Compares the newest **stable** `zilliztech/terraform-provider-zillizcloud` release with the lock's pin, writes a dispatch plan, dispatches one refresh run on drift, and re-extracts the pinned schema to prove the committed skeleton is reproducible. |
| `terraform-upstream-refresh.yml` | dispatch only (by the watchdog or by hand) | Re-resolves the target release through the checksum-anchored offline extraction, reconciles fragments against the new schema, installs inventory + skeleton, writes the lock last, and opens a Draft PR against `master` when review is needed. |

When the full provider skeleton is unchanged and release discovery was complete,
the refresh retains its evidence and skips the PR. The reviewed pin stays
in place. See [verified no-op refreshes](rest-reference-pipeline.md#verified-no-op-refreshes).

"Automatic" ends at the Draft PR: nothing merges and no fragment changes
without a reviewed PR. Drift is data, not a job failure (design 14 §3.3) — a
green watchdog with drift in its step summary is the normal new-release
signal; a **red** watchdog means the scan, the dispatch, or the skeleton
reproducibility gate failed.

Two lane specifics worth knowing before reading the evidence:

- The terraform CLI (pinned `1.15.8`, wrapper off) is the extraction toolchain
  (design 13 D9): the watchdog and refresh workflows install it; the build
  chain never does. Local extraction therefore needs a terraform binary even
  though generation does not.
- The refresh PR is authored by `github-actions[bot]` (built-in
  `GITHUB_TOKEN`), so it triggers no `pull_request` workflows on its own; the
  refresh workflow dispatches site-validation, shared-docs-validate, and
  localized-docs-validate explicitly after creating the PR. A green validation
  on such a PR comes from those dispatched runs.

## Reading the daily evidence

The watchdog uploads `terraform-upstream-drift-<run_id>` (14 days) and appends
the same `.md` files to the step summary:

- `watchdog-report.json` / `.md` — report v2 with `lane: "terraform"`; drift
  is `{kind: "new-release", from, to}`. Release candidates (`v0.6.48-rc1`) are
  report info only and never dispatch (design 13 D10: stable only). Tag
  listing truncation is surfaced as report data — verify a target release
  exists before trusting a plan built on a truncated scan.
- `dispatch-plan.json` / `.md` — shared plan v2 and reason vocabulary
  (`drift-with-no-open-refresh-pr`, `no-drift`, `open-refresh-pr`,
  `recent-refresh-failure`, `verified-noop`, `already-refreshed-at-target`,
  `unverified-no-token`, `dispatch-failed`).
- `skeleton-verify.md` — the reproducibility gate's evidence: the pinned
  release is downloaded (~30 MB), both checksum anchors are verified
  (SHA256SUMS file against the lock, platform zip against the SUMS entry), and
  `terraform providers schema -json` runs offline through a `dev_overrides`
  config; the committed skeleton must match byte-for-byte.

## Reviewing and absorbing a refresh PR

The PR moves the provider fragments, examples, `fragment-inventory.json`,
`meta/upstream/terraform-upstream-skeleton.json` and
`meta/upstream/terraform-upstream-lock.json` in one commit (lock last). Its
body **is** `refresh-plan.md` from the run artifact: the skeleton diff, the
narrative layer (preserved / seeded / removed pages, per-locale pending
overlay keys — zh-CN always, ja-JP when enabled) and, when resources were
added or changed, the UAT3 validation checklist.
Reviewers can record seeded-page `accept` with the short commands in
[cloud-only PR adjudication](cloud-only-pr-adjudication.md); `reject`/`defer`
fail closed because skeleton coverage requires every seeded page. Absorption
is not a rubber-stamp merge; work through:

1. **Read the diff and narrative sections** (`+added / ~changed / -removed`
   for resources and data sources, plus seeded pages). Surviving pages keep
   reviewed titles, order, summaries, examples, import snippets and
   `nextChannel`.
2. **Curate seeded pages.** New pages are mechanically seeded from the schema
   and, when needed, from the tagged provider docs/examples. The shared
   translation stage fills missing zh-CN overlay keys in the same staged tree.
3. **Feed the zh overlay in the same PR.** Attribute descriptions are keyed
   by the stable `<page-slug>#<attribute-path>` identity
   (`identityDescriptions: true`, PR-9/H13), not the English source string,
   so two contexts that share a description can carry different translations
   and an English edit no longer orphans its translation; the English source
   stays bound per key through the provenance sidecar's `sourceHash`, so an
   edited description flips its key back to pending. Legacy string-key
   overlays stay readable and migrate to the identity format on the first
   `stage`/`apply` run. The shared translation stage completes missing or
   changed zh-CN keys into the staged overlay (existing reviewed values
   kept, removed keys cleaned) while `report` mode lists pending keys in
   `translation-pending.json` and `stage`/`apply`/`publish` fail closed. A
   committed overlay that is still incomplete after generation fails closed
   with `TERRAFORM_TRANSLATION_INCOMPLETE`; that is the designed guardrail, not
   a build bug — do not weaken the keying. Examples/import code blocks and
   the generator's static section labels are locale-invariant. The committed
   lane config enables ja-JP, so the same staged tree also completes the
   ja overlay (`translation-pending.ja-JP.json` lists its pending keys, and
   the aggregate gate fails closed while any enabled locale is incomplete) —
   each locale keeps its own pending list and completeness gate (H14).
4. **Gate the schema face**: `node scripts/verify-terraform-schema-parity.mjs`
   (add `--schema <providers schema -json>` to re-derive the skeleton first, so
   a stale baseline cannot pass), then `pnpm test:terraform-publication-contract`
   and `pnpm test:terraform-upstream`, and `git diff --check`.

### ja-JP publication (PR-11, enabled)

The committed lane config lists `ja-JP` in both `translation.locales` and
`translation.publication_locales`, and `meta/i18n/ja-JP.json` plus
`ja-JP.provenance.json` are present. ja rides the same identity-key model as
zh-CN (H13), the same shared translation stage in the same refresh/PR (H14),
and the same fail-closed gates: a missing, changed or invalid ja overlay key
blocks `stage`/`apply`/`publish` with the exact pending keys. Generated ja
pages land in the Docusaurus i18n tree
(`i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform`,
like REST/CLI) and own `generated/ja-JP/manifests/terraform-derivation.json`.
The English site publication and the sync candidate generate them while the
gate is on — `translation.publication_locales` in this lane's `lane.yaml` is
the declaration every layer reads (the sync phases derive from it via
`scripts/docs-workflow/sync-derived-paths.js`; the refresh translation stage
still keys off `translation.locales`). The generator gate itself is
`terraformJaPublicationEnabled`, which is true only while
`translation.locales` contains `ja-JP`.

Keep these declarations together:

1. a complete, reviewed `meta/i18n/ja-JP.json` + `ja-JP.provenance.json`,
2. `translation.locales: [zh-CN, ja-JP]` (translation stage) **and**
   `translation.publication_locales: [zh-CN, ja-JP]` (sync publication) in
   `lane.yaml`, and
3. the two ja entries (`generated/ja-JP/manifests/terraform-derivation.json`,
   `i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform`)
   under `candidateDerivedPaths` in
   `deploy/contracts/master-tooling-sync.json`, together with the three gate
   surfaces that pin the same universe — the workflow-contract expected list
   (`deploy/contracts/master-tooling-sync-workflow.test.mjs`), the fetch-group
   ownership pin (`packages/docs-tooling/src/workflows/groups.test.ts`, the
   en terraform group gains the ja manifest through
   `terraformJaPublicationEnabled`), and the candidate-regeneration fixtures
   (`scripts/docs-workflow/regenerate-sync-candidate.test.js`,
   `LIVE_DECLARATIONS` + phase lists). `pnpm check:sync-policy` alone cannot
   see these; the sync candidate's focused validation re-runs them and fails
   closed before dev is touched.

`pnpm check:sync-policy` fails the PR when 2 and 3 disagree in either
direction, and the sync candidate re-checks it at merge time
(`assertPhasesMatchContract` compares the contract against the
publication-gated regeneration phases) instead of building a tree that
misses (or invents) ja outputs.

Removing `ja-JP` from `translation.locales` returns the generator to the
zh-CN-only path. An enabled-but-incomplete ja overlay still fails closed:
the refresh `report` lists every missing ja key, `stage`/`apply` fail closed,
and the generator rejects ja generation with
`TERRAFORM_TRANSLATION_MISSING: ja-JP`.

### Standalone overlay translation (no bump required)

Lane translation normally runs only inside a refresh apply, which requires a
new provider release: when the pin is already current, the refresh returns
`status: current` before any translation runs. The dispatch-only
`terraform-translate-overlay.yml` workflow runs the shared standalone runner
(`scripts/reference-upstream/translate-overlay.js` with the terraform adapter)
against the **committed** meta tree instead, so translation work that became
ready after the last bump (the ja-JP first run) is not stranded on the next
release.

- **Free dry run** (no model calls, no repo writes): dispatch
  `terraform-translate-overlay.yml` with `mode=report`. The run summary and
  the `terraform-translate-overlay-<run_id>` artifact carry the exact pending
  keys (`run-report.json`/`run-report.md`).
- **Paid run**: dispatch with `mode=apply` (caps: `max_items` default 600 is
  the hard item ceiling; `budget_usd` default 5 binds as a conservative
  per-item planning estimate at 0.005 USD/item — the shared gateway returns
  no usage metrics, so the cap trips on the estimate, and a smaller explicit
  cap still bounds spend; the kill switch
  `vars.TERRAFORM_TRANSLATE_OVERLAY_DISABLED=true` disables the workflow). A
  complete run delivers ONLY `meta/i18n/ja-JP.json` +
  `i18n/ja-JP.provenance.json` into a Draft PR (branch
  `terraform-translate-overlay/<run_id>`); an incomplete run (budget-
  exhausted, deadline, invalid translation) fails closed, writes nothing into
  the lane tree, and retains its evidence. The workflow never merges; a human
  merges the Draft PR.
- **Keep publication lockstep**: ja-JP is already enabled. A later overlay
  repair still has to leave `translation.locales`,
  `translation.publication_locales`, and the contract ja paths in agreement
  (`check:sync-policy` enforces the lockstep).

The runner core is lane-parametric (`--lane` over the four cloud-only lanes);
other lanes register adapters only when they have a real stranded-translation
need (cloud-sdk P3b rides the same core when its first reviewed-English batch
lands).

### Optional prose-patch agent stage

The refresh also carries an advisory prose-patch agent stage over the shared
runtime/provider, default `off`: the workflow exposes `agent_mode` and
`agent_max_items` inputs over repository variables
`TERRAFORM_UPSTREAM_AGENT_MODE` and `TERRAFORM_UPSTREAM_AGENT_MAX_ITEMS` on the
shared D6 provider chain (`AGENTIC_PROVIDER_API_KEY`/`DEEPSEEK_API_KEY`,
`REST_UPSTREAM_AGENT_MODEL`/`REST_UPSTREAM_AGENT_BASE_URL`). Only existing page
summaries and attribute/block descriptions inside the isolated staged tree are
writable; proposals write nothing, apply feeds the zh-CN overlay stage, and
failures degrade per item. Short-term artifacts (`agent-candidates.json`,
`agent-report.json`, `agent-decisions.jsonl`, `prose-patch.proposals.json`) stay
in the 14-day refresh evidence; final applied/rejected decisions append to the
canonical `packages/docs-tooling/src/reference/terraform/meta/upstream/decisions.jsonl`
store (D3/D4). Replay a recorded run offline with `--agent-decisions <artifact>`
without overwriting the input.

### The description↔validator drift class

Pages mirror schema descriptions, and a description can lag the provider's own
Go validators — the fragment and the page then "match the schema" while
misdocumenting accepted values. The 2026-12-14 L1 probes found three such
cases (filed upstream as
[zilliztech/terraform-provider-zillizcloud#250](https://github.com/zilliztech/terraform-provider-zillizcloud/issues/250):
`cu_type` documents 3 values where the validator accepts 4 (+`Extended-capacity`);
`plan` documents 3 where the validator accepts 5 (+`Free`, +`BusinessCritical`);
`host_address` does not document the `/v2` base-URL suffix requirement). When a
refresh touches an attribute with an enum description, spot-check the
description against the validator (`stringvalidator.OneOf` in the provider
source at the pinned tag) before trusting either side; a mismatch is an
upstream issue, not a local fragment edit.

## UAT3 validation checklist (behavior-level probes)

The refresh PR renders three checkboxes when resources are added or changed;
the 2026-12-14 run is the working recipe (design 13 §4.4.1). BYOC-class
resources stay **not verifiable** in UAT3 — the org's non-BYOC rejection
(`Error[87016]`) is the boundary proof, so they get schema comparison and
upstream examples only.

Ladder:

- **L0** — data-source smoke: `terraform plan` reads only (project, regions,
  cluster versions), cross-checked against raw REST probes. GET-only, no
  lifecycle.
- **L1** — plan-time validation probes: a missing required attribute (the
  rejection must name exactly the documented required set) and an
  out-of-enum value (the rejection must list the accepted set). This is where
  description↔validator drift surfaces.
- **L2** — minimal apply + destroy in a UAT3 window.

Hard rules, learned from that run:

- **Credentials**: use only the `ZILLIZ_UAT3_API_KEY` / `ZILLIZ_UAT3_PROJECT` /
  `ZILLIZ_UAT3_CONTROL_PLANE` trio from the repository `.env`, injected via
  `TF_VAR_*`. Never print values; never fall back to `ZILLIZ_PROD_*` /
  `ZILLIZ_CN_PROD_*`. Record pre-existing resources before any apply and never
  touch them.
- **`host_address` needs the full base URL including `/v2`.** The provider
  assigns the override directly as its base URL (default templates already end
  in `/v2`); a bare host makes every endpoint 404 with an empty body, which
  reads like an auth failure but is a URL-shape failure (upstream #250,
  finding 3).
- **L2 teardown is ruled by `describe`, not by the destroy command.** The
  provider's destroy returns in ~1 second (API acceptance) while the server
  tears the cluster down asynchronously (~6 minutes, `DELETING` → not-found).
  Acceptance = describe reaches its terminal state **and** the list count is
  zero. Any cleanup/verification script that trusts the destroy exit code
  alone will race the teardown.
- **Hygiene**: keep probe workspaces plan-only where possible; after an apply,
  delete the terraform state files (they hold plaintext credentials) and scrub
  credentials from logs. The `rest_probe.py` helper from the
  `control-plane-verify` skill scrubs by default.

## Stopping and rearming

- **Stop dispatching, keep planning**: set the repository variable
  `TERRAFORM_UPSTREAM_AUTO_REFRESH_DISABLED` to any value. The dispatch plan
  is still computed and uploaded; a notice explains the suppression.
- **Stop everything**: disable the watchdog workflow. The refresh workflow is
  dispatch-only and cannot start on its own.
- **Tokens**: the scan uses `TERRAFORM_UPSTREAM_GITHUB_TOKEN`; the watchdog's
  dispatch step rides the shared `REST_UPSTREAM_REFRESH_PAT` (the job itself
  holds only `contents: read`). Without the PAT the plan stays unverified
  (`unverified-no-token`) and nothing is dispatched.
- **Single flight**: an open `terraform-upstream-refresh/zillizcloud-provider-<7-40 hex>`
  branch blocks the next dispatch (`open-refresh-pr`). Merge or close it to
  rearm.

## Running one refresh by hand

Use this when a dispatch was skipped, the kill switch was on, or a release
needs an immediate bump:

```bash
gh workflow run terraform-upstream-refresh.yml \
  -f source=zillizcloud-provider \
  -f release=0.6.48 \
  -f base_ref=master \
  -f draft_pr=true
```

`release` empty means the newest stable release; `base_ref` must be `master`
and `source` must equal the lock's source id — the workflow validates both
before any download. The gate refuses when an open refresh PR already exists.

## When the watchdog fails

1. Read `gh run view <run_id> --log-failed` for the failing step.
2. **Scan failure** (`TERRAFORM_UPSTREAM_LOCK_INVALID` on a malformed lock, an
   API/token failure, no stable release tags): real errors — fix the cause and
   re-run; do not "fix" the report.
3. **Reproducibility-gate failure**: the committed skeleton is not
   byte-identical to the re-extracted pinned schema (`TERRAFORM_SKELETON_STALE`
   family). Re-run locally with
   `node packages/docs-tooling/src/reference/terraform/upstream/verifyTerraformSkeleton.js --lock packages/docs-tooling/src/reference/terraform/meta/upstream/terraform-upstream-lock.json --out tmp/tf-verify`,
   then move the baseline only through a reviewed refresh (the lock and the
   skeleton must move together). Never hand-edit the skeleton.
4. **Dispatch failure**: the plan still uploads and names the reason; check
   the PAT and re-run after fixing.
