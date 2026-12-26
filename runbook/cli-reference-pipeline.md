# CLI reference pipeline

Operator reference for the generated zilliz-cli reference (one of the
cloud-only reference lanes: REST, CLI, Terraform, cloud-sdk): the daily upstream
loop (`watchdog → dispatch → refresh → Draft PR`), how to read its evidence, how
to stop it, and how to run one pin bump by hand. Product boundary, fragment
contract, extractor, and generator details live in
[`packages/docs-tooling/src/reference/cli/README.md`](../packages/docs-tooling/src/reference/cli/README.md);
the shared loop contract is design 14 (`design/14-shared-cloud-reference-upstream-loop.md`
in the design repository) and design 13 §6.

## What runs on its own

| Workflow | Trigger | What it does |
|---|---|---|
| `cli-upstream-drift-watchdog.yml` | daily `43 4 * * *` UTC + manual | Reads the public mirror's release tags, compares them with the lock's pin, writes report v2 and a dispatch plan, and dispatches the refresh workflow for a newer published release. |
| `cli-upstream-refresh.yml` | dispatch only (by the watchdog or by hand) | Resolves the target release to its monorepo version-bump commit, re-extracts the Click skeleton, reconciles fragments against that skeleton, installs inventory + skeleton, writes the lock last, and opens a Draft PR against `master` when review is needed. |

When the CLI command tree is unchanged apart from source commit and release, and the gap report has no outstanding drift,
the refresh retains its evidence and skips the PR. The reviewed pin stays
in place. See [verified no-op refreshes](rest-reference-pipeline.md#verified-no-op-refreshes).

"Automatic" ends at the Draft PR: nothing merges, nothing adopts a pin, and no
fragment changes without a reviewed PR. The CLI lane has no Feishu card (the
step summary and the artifact are the surface).

## Reading the daily evidence

The watchdog uploads `cli-upstream-drift-<run_id>` (14 days) containing:

- `watchdog-report.json` / `.md` — report v2: `schemaVersion: "2.0"`,
  `lane: "cli"`, ISO `generatedOn`, one `sources[]` entry with `pin`, `head`
  (the mirror tag commit or `null`), `status` (`no-drift` / `drift`), `drift`
  only when drifting (`{kind: "new-release", from, to}`), and the lane's
  release facts under `details` (`pinRelease`, `latestRelease`,
  `unreleasedChanges`, `latestTrackedRefCommit`).
- `dispatch-plan.json` / `.md` — plan v2: `schemaVersion: 2`, `lane: "cli"`,
  `verification: full|partial`, and one row per source with `dispatchable` plus
  a closed-vocabulary `reason`.
- `gap/gap-report.json` / `.md` — the deterministic skeleton-vs-fragments gap
  list from the reproducibility gate.

The same `.md` files are appended to the run's step summary. Drift does **not**
turn the job red (design/14 §3.3): read the report and the plan instead of the
check mark. A red watchdog means the scan, the dispatch, or the skeleton
verification failed — that is the error signal.

### Plan reasons

| reason | Meaning and next step |
|---|---|
| `drift-with-no-open-refresh-pr` | Dispatchable; the refresh workflow was requested (unless this is a dry run). |
| `no-drift` | Pin equals the newest published release. |
| `open-refresh-pr` | Single flight: an open `cli-upstream-refresh/<slug>-<7-40 hex>` PR exists. Merge or close it to rearm. |
| `recent-refresh-failure` | Some refresh run failed within 24 hours. Inspect it; the next daily cycle retries. |
| `verified-noop` | A matching successful refresh already verified this release. |
| `already-refreshed-at-target` | TOCTOU: the master lock already pins the target release (a refresh PR merged inside the scan-to-execute window). |
| `unverified-no-token` | No PAT: the plan is `verification: partial` and nothing is dispatched. |
| `dispatch-failed` | `gh workflow run` failed; the plan keeps the partial evidence and the job fails. |

## Stopping and rearming

- **Stop dispatching, keep planning**: set repository variable
  `CLI_UPSTREAM_AUTO_REFRESH_DISABLED` to any value. The plan is still computed
  and uploaded; a notice explains the suppression.
- **Stop everything**: disable the watchdog workflow. The refresh workflow is
  dispatch-only, so it cannot start on its own.
- **No PAT**: `REST_UPSTREAM_REFRESH_PAT` is the shared secret (read only by the
  watchdog's dispatch step). Without it the plan stays unverified and nothing is
  dispatched; the scan still reports. The refresh PR itself is delivered with the
  built-in `GITHUB_TOKEN` (author `github-actions[bot]`).
- **Credentials for the scan**: `CLI_UPSTREAM_GITHUB_TOKEN`, falling back to
  `REST_UPSTREAM_GITHUB_TOKEN` then `PRODUCT_DOC_LINKS_GITHUB_TOKEN` (all
  `contents:read` on `zilliztech/zilliz-cloud`); the public tag read uses the
  workflow token.

## Running one refresh by hand

Use this when a dispatch was skipped, the kill switch was on, or a release
needs an immediate bump:

```bash
gh workflow run cli-upstream-refresh.yml \
  -f source=zilliz-cli \
  -f release=2.0.5 \
  -f base_ref=master \
  -f draft_pr=true
```

`release` empty means the newest published release. `source` must equal the
lock's source id and `base_ref` must be `master`; the workflow validates both
before any paid stage. The gate refuses when an open refresh PR already exists.
The resulting PR moves the command fragments, `fragment-inventory.json`,
`cli-upstream-skeleton.json` and `cli-upstream-lock.json` together (lock last)
and carries the gap report plus the narrative/pending-translation list, which
is the triage input for review. Reviewers adjudicate seeded and hidden
commands with the short commands in
[cloud-only PR adjudication](cloud-only-pr-adjudication.md). Hidden commands stay ledger-gated, and a new
command whose group has no existing category mapping fails closed.

Missing or changed zh-CN `x-i18n` keys are completed in the same refresh/PR by
the shared translation stage into the staged fragments; existing reviewed
values are kept, and `CLI_UPSTREAM_AGENT_*` does not control translation. The
refresh CLI's `--mode report|stage|apply|publish` (and `--agent-mode`,
`--agent-max-items`, `--agent-decisions` for local runs) maps to the lane
contract: `report` lists pending keys per locale in
`translation-pending.json` (`translation-pending.ja-JP.json` for the ja-JP
gate) without writing or calling a model, while `stage`/`apply`/`publish`
fail closed per locale. PR-9 (H14): ja-JP is translated by the shared stage
in the same batch — the mechanical English seed written for brand-new
commands stays `provenance: seed`, never counts as reviewed in any locale,
and is re-translated in the same run instead of surviving the refresh. A
per-key provenance sidecar (`meta/upstream/i18n-provenance.json`, installed
with the meta tree) binds each translated key to its English `sourceHash`,
so English prose that changes outside a reconciliation run flips its key to
`changed` and is re-translated even without explicit `changedKeys`.
`title`/`h1`/`sidebarLabel` are command names and `synopsis`/`examples` are
command grammar: all stay locale-invariant (H13/H16).

### The optional prose-patch agent stage

The refresh carries an optional, advisory prose-patch agent stage over the
shared runtime/provider, default `off`: the workflow exposes `agent_mode` and
`agent_max_items` inputs over repository variables
`CLI_UPSTREAM_AGENT_MODE` and `CLI_UPSTREAM_AGENT_MAX_ITEMS` on the shared D6
provider chain (`AGENTIC_PROVIDER_API_KEY`/`DEEPSEEK_API_KEY`,
`REST_UPSTREAM_AGENT_MODEL`/`REST_UPSTREAM_AGENT_BASE_URL`). Only existing
command summaries and option descriptions inside the isolated staged tree are
writable; proposals write nothing, apply feeds the zh-CN translation stage,
and every failure degrades per item. Short-term artifacts
(`agent-candidates.json`, `agent-report.json`, `agent-decisions.jsonl`,
`prose-patch.proposals.json`) stay in the 14-day refresh evidence; final
applied/rejected decisions append to the canonical
`packages/docs-tooling/src/reference/cli/meta/upstream/decisions.jsonl` store
while legacy `ledger.json` remains read-only for dual-read (D3/D4). Replay a
recorded run offline with `--agent-decisions <artifact>`; the input is never
overwritten.

## When the watchdog fails

1. Read `gh run view <run_id> --log-failed` for the failing step.
2. **Scan failure**: a missing/insufficient token (`CLI_UPSTREAM_WATCHDOG_TOKEN_MISSING`,
   `CLI_UPSTREAM_GITHUB_API_FAILED`), a deleted pin commit
   (`CLI_UPSTREAM_PIN_MISSING`), or no `zilliz-v<semver>` tag on the mirror
   (`CLI_UPSTREAM_NO_RELEASES`). These are real errors — fix the cause and
   re-run; do not "fix" the report.
3. **Verify-skeleton failure**: the committed baseline is not reproducible from
   the pin. Re-extract with
   `node packages/docs-tooling/src/reference/cli/upstream/cliUpstreamGap.js --verify-skeleton`,
   then either regenerate the baseline through a reviewed refresh or repair the
   extractor; never hand-edit the skeleton.
4. **Dispatch failure**: the plan still uploads (it is written before and after
   every dispatch). The reason row and the `gh` stderr in the log name the
   cause; re-run after fixing the PAT/permissions.

## Rollout note

A green watchdog with a `no-drift` plan proves the wiring but not the dispatch
path: the first real automatic dispatch happens on the first daily cycle after
a new `zilliz-v*` release is published. Verify that cycle by reading
`dispatch-plan.json` (`dispatchable: true`, `dispatched: true`) and the
resulting `cli-upstream-refresh` PR — not by assuming the green check means a PR
was opened.