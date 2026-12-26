# Cloud SDK reference pipeline

Operator reference for the generated zilliz-sdk (Python) reference (one of the
cloud-only reference lanes: REST, CLI, Terraform, cloud-sdk): the daily
upstream loop (`watchdog → dispatch → refresh → Draft PR`), how to review and
absorb a refresh PR, and how to stop the loop. Fragment contract, generator,
extractor, and parity gate details live in
[`packages/docs-tooling/src/reference/cloud-sdk/README.md`](../packages/docs-tooling/src/reference/cloud-sdk/README.md);
the shared loop contract is design 14 (`design/14-shared-cloud-reference-upstream-loop.md`
in the design repository) and design 15. The dispatch-plan reasons are the
shared closed vocabulary documented in
[CLI reference pipeline § Plan reasons](cli-reference-pipeline.md#plan-reasons).

The upstream is the `vdc/zilliz-cloud-sdk` directory of the private
`zilliztech/zilliz-cloud` monorepo. The annotated `zilliz-sdk-v<x.y.z>` tags
are applied automatically on PyPI publish, so a release maps to exactly one
commit and the lock pins that commit.

## What runs on its own

| Workflow | Trigger | What it does |
|---|---|---|
| `cloud-sdk-upstream-drift-watchdog.yml` | daily `57 5 * * *` UTC (disjoint from REST `17 4`, CLI `43 4` and Terraform `31 5`) + manual | Runs the lane suite, compares the newest **stable** `zilliz-sdk-v*` release with the lock's pin, writes a dispatch plan, dispatches one refresh run on drift, and re-runs the vendored extractor on the pinned commit to prove the committed skeleton is reproducible. |
| `cloud-sdk-upstream-refresh.yml` | dispatch only (by the watchdog or by hand) | Sparse-checks out the target commit, re-runs the extractor, diffs the skeleton semantically, regenerates the fragments and the inventory with the curated layer mirrored back, and opens one Draft PR against `master`. Pending English review or translations stay on that Draft PR; merge waits until the publication contract passes. |
| `cloud-sdk-english-curation.yml` | dispatch only (optional, default off) | Runs the shared-runtime English prose polish agent stage (`proposals`/`apply`, default `off`), writes run artifacts + `english-curation.md`, and in `apply` mode opens a Draft PR carrying only the non-reviewed `meta/i18n/en.proposals.json` channel and canonical `decisions.jsonl` results for human review. |

Unlike the Terraform lane there is no verified no-op refresh: the skeleton's
`source` block names the release and commit, so it moves with every bump. A
newer stable release is **always** a PR; a pin that is already current is a
no-op that opens nothing.

"Automatic" ends at the Draft PR: nothing merges without a reviewed PR. Drift
is data, not a job failure (design 14 §3.3) — a green watchdog with drift in
its step summary is the normal new-release signal; a **red** watchdog means
the scan, the dispatch, or the skeleton reproducibility gate failed.

The refresh PR is authored by `github-actions[bot]` (built-in
`GITHUB_TOKEN`), so it triggers no `pull_request` workflows on its own; the
refresh workflow dispatches site-validation, shared-docs-validate, and
localized-docs-validate explicitly after creating the PR. A green validation
on such a PR comes from those dispatched runs.

## Reading the daily evidence

The watchdog uploads `cloud-sdk-upstream-drift-<run_id>` (14 days) and appends
the same `.md` files to the step summary:

- `watchdog-report.json` / `.md` — drift is `{kind: "new-release", from, to}`.
  Pre-releases are report info only and never dispatch. Tag listing
  truncation is surfaced as report data (`pinTag.state: "unverified"`) —
  verify that a target release exists before trusting a plan built on a
  truncated scan. The scan is also the only step that can see a moved pin tag:
  it compares the pin tag's commit from the tag listing with the lock and
  fails as `CLOUD_SDK_UPSTREAM_PIN_TAG_MOVED` (re-pointed) or
  `CLOUD_SDK_UPSTREAM_PIN_TAG_MISSING` (deleted).
- `dispatch-plan.json` / `.md` — the shared plan v2 and reason vocabulary
  (`drift-with-no-open-refresh-pr`, `no-drift`, `open-refresh-pr`,
  `recent-refresh-failure`, `already-refreshed-at-target`,
  `unverified-no-token`, `dispatch-failed`).
- `skeleton-verify.json` / `.md` — the reproducibility gate: the pinned commit
  is checked out by SHA, the vendored reflection+AST extractor runs in a clean
  Python environment, and the committed skeleton must match byte-for-byte. It
  fetches by SHA, so a moved tag does not show up here (the scan reports it).

Each fragment is independent: a scan failure leaves no watchdog report, but
the reproducibility gate still runs and its evidence still reaches the
summary.

## Reviewing and absorbing a refresh PR

The PR moves the lane's meta tree in one commit — the lock, the skeleton,
every fragment it touched (`meta/landing.json`, `meta/categories.json`,
`meta/fragments/` shared markdown, `meta/services/**.json` — client hub
pages and method pages) and
`meta/fragment-inventory.json` — and its body
**is** `refresh-plan.md` from the run artifact. Mechanical fields (params,
HTTP triples, pagination, iter pairing, returns, REST anchors) are copied from
the new skeleton and gated by parity, so the review is about what changed
upstream and about the curated layer. Reviewers can record seeded-page
`accept` with the short commands in
[cloud-only PR adjudication](cloud-only-pr-adjudication.md); `reject`/`defer`
fail closed because coverage requires every seeded hub and method page:

1. **Read the skeleton diff** (`+added / ~changed / -removed` for services,
   methods and REST anchors). It decides everything below. A removed service
   or method must be an intended upstream removal. The refresh drops overlay
   and provenance keys for those removed pages before translation; surviving
   reviewed English stays in place, and new pages stay untranslated until
   they have reviewed English.
2. **Curate the seeded summaries, descriptions and examples.** A new client's
   hub page and its method pages, and a new method page on a surviving
   client, carry the first line of the upstream docstring; the bootstrap also
   seeds a mechanical example and default per-parameter descriptions. Review
   that seeded prose — the upstream docstrings carry no structured parameter
   documentation. Shared transport kwargs stay in
   `meta/fragments/transport-parameters.md`.
3. **Place new pages.** Surviving pages keep their committed title, sidebar
   `order` and summary; new pages are numbered after the last surviving one.
   The sidebar groups pages by plane and client and sorts within each group,
   so a new client lands last in its plane's category and a new method page
   last in its client's. Move one with `order` **and the matching
   `fragment-inventory.json` entry** in the same PR if it belongs elsewhere —
   the publication contract fails with `CLOUD_SDK_INVENTORY_MISMATCH` when an
   inventory entry differs from its fragment, order included.
4. **Re-read the flagged summaries.** A surviving page or method whose
   upstream docstring changed keeps its reviewed wording and is listed under
   "preserved summaries whose upstream docstring changed" — decide whether the
   wording still fits; the refresh does not re-seed it.
5. **Changed methods**: read the params / http / pagination rows of the
   affected pages.
6. **Gate the result**: `pnpm test:cloud-sdk-publication-contract`,
   `pnpm test:cloud-sdk-upstream`, and `git diff --check`.
   A Draft PR may open while English review or translations are still pending.
   Do not merge until those pending keys are resolved and the publication
   contract passes on the PR head.

The published pages, sidebar and derivation manifest are dev-owned
publication state: the refresh only proves that they generate (a page/sidebar/
manifest smoke gate runs in a scratch directory), and the master→dev sync
regenerates them.

### Release channel

The manual is staged whole on NEXT: every fragment carries the per-page gate
`nextChannel: "include"`, and a pin bump never flips a channel — surviving
pages get back exactly the gate they had, and new pages take the manual's
current gate. Promotion to CURRENT is a reviewed master PR that deletes the
field from every fragment **and** drops it from the `required` list of
`contracts/cloud-sdk-page-fragment.schema.json` in the same change (the gate
resolver already treats an absent gate as "no gate", but the schema lists the
field as required, so deleting it alone fails the contract), then re-runs
`node scripts/generate-reference-presentation.js`.

## Stopping and rearming

- **Stop dispatching, keep planning**: set the repository variable
  `CLOUD_SDK_UPSTREAM_AUTO_REFRESH_DISABLED` to any value. The dispatch plan
  is still computed and uploaded; a notice explains the suppression.
- **Stop everything**: disable the watchdog workflow. The refresh workflow is
  dispatch-only and cannot start on its own.
- **Tokens**: the scan and the reproducibility gate read the private monorepo
  with `CLOUD_SDK_UPSTREAM_GITHUB_TOKEN`, falling back to
  `REST_UPSTREAM_GITHUB_TOKEN` and then `PRODUCT_DOC_LINKS_GITHUB_TOKEN`
  (each a `contents:read` token on `zilliztech/zilliz-cloud`); the watchdog's
  dispatch step rides the shared `REST_UPSTREAM_REFRESH_PAT` (the job itself
  holds only `contents: read`). Without the PAT the plan stays unverified and
  nothing is dispatched.
- **Single flight**: an open `cloud-sdk-upstream-refresh/zilliz-sdk-<7-40 hex>`
  PR blocks the next dispatch (`open-refresh-pr`). Merge or close it to
  rearm. A refresh run that failed recently holds the next dispatch for 24
  hours (`recent-refresh-failure`).

## Running one refresh by hand

Use this when a dispatch was skipped, the kill switch was on, or a release
needs an immediate bump:

```bash
gh workflow run cloud-sdk-upstream-refresh.yml \
  -f source=zilliz-sdk \
  -f release=0.1.4 \
  -f base_ref=master \
  -f draft_pr=true
```

`release` empty means the newest stable release; `base_ref` must be `master`
and `source` must equal the lock's source id — the workflow validates both
before the upstream commit is checked out. A pre-release, an unknown version
and a version older than the pin are each refused. The gate job refuses when
an open refresh PR already exists.

To see the plan locally without opening a PR (read-only; exits 1 when a newer
release is available and 2 on a failure):

```bash
CLOUD_SDK_UPSTREAM_GITHUB_TOKEN=… node scripts/cloud-sdk-upstream/refresh.js \
  --out tmp/cloud-sdk-upstream-refresh
```

This needs a Python environment with
`packages/docs-tooling/src/reference/cloud-sdk/python/requirements.txt`
installed and a `contents:read` token on the private monorepo; pass the token
through the environment only, never on the command line. `--apply` rewrites
the meta tree in place on the current branch — use it in a scratch worktree,
then review the result exactly as you would a refresh PR.

### The agent describe + triage stage

The refresh carries an optional, advisory agent stage (plan
`.claude/plans/2026-12-19-cloud-sdk-upstream-refresh-agent-integration.md`).
It runs between the narrative mirror and the staged gates and only ever
touches nodes the refresh itself produced: new client hubs, new methods, new
visible parameters — plus report-only proposals for preserved summaries whose
upstream docstring changed. Existing audited prose, shared fragments
(`meta/fragments/`, including the transport parameters) and plumbing
parameters are never touched; only `summary`, `example` and per-parameter
`description` on new pages can be written, and every model line must pass the
closed decision contract, the prose grounding rules and the strict Python AST
example gate before the deterministic applier writes it. Any failure degrades
that item to the seeder default; the refresh itself never fails on the agent
stage — only a mechanical drift of the staged tree
(`CLOUD_SDK_AGENT_MECHANICAL_DRIFT`) or a wiring error does.

Modes (dispatch input `agent_mode`; `default` follows the repo variable
`CLOUD_SDK_UPSTREAM_AGENT_MODE`; unset or `off` disables the stage and keeps
every byte identical to a run without it):

- `proposals` — the model drafts and triages, nothing is written; the plan's
  "Agent stage" section lists adopted-as-proposal / needs-human / degraded
  per item. This is the pilot mode.
- `apply` — validated `document` verdicts are written onto the new nodes; the
  PR body gains a checklist line telling the reviewer to re-read the Adopted
  list.

The gateway rides the exact provisioned chain of the REST refresh
(`AGENTIC_PROVIDER_API_KEY`/`DEEPSEEK_API_KEY` secret,
`REST_UPSTREAM_AGENT_MODEL` and `REST_UPSTREAM_AGENT_BASE_URL` variables);
`agent_model` overrides the model for one dispatch only. A missing key or
variable is a `::warning::` and a fully degraded stage — the pin bump still
opens its PR. Re-dispatch cheaply by replaying a recorded run:
`--agent-decisions tmp/cloud-sdk-upstream-refresh/agent-decisions.jsonl`
re-validates the recorded decisions at zero cost and needs no gateway wiring;
the replay input file is never overwritten.

The per-run item cap defaults to 60 (`agent_max_items` dispatch input overrides
the `CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS` repository variable; an invalid,
non-positive or multi-line value warns and falls back to the lane default). A
candidate table larger than the cap never silently skips the whole stage:
`process-partial-with-pending` processes the deterministic prefix in stable
candidate order and lists every remaining candidate as `pending-over-cap` in
`agent-report.json` and the PR body; `pending-only` is the explicit alternative
policy. Long-term final outcomes (`accepted`/`rejected`/`deferred`/
`needs_human`/`applied` with candidate id, input hash, actor, scope and
reason/evidence) are appended to the canonical repository store
`packages/docs-tooling/src/reference/cloud-sdk/meta/upstream/decisions.jsonl`
and travel with the reviewed refresh PR. Raw `agent-candidates.json`,
`agent-report.json`, `agent-decisions.jsonl` and
`describe-triage.proposals.json` are short-term run artifacts only; they are
never committed. `proposals` mode writes those artifacts and the PR body
review section without touching page prose.

To rehearse locally without touching `meta/` (free without gateway wiring; a
PAID model run when wired — report the intent first):

```bash
node scripts/cloud-sdk-upstream/describe-triage.js --rehearse \
  --out tmp/cloud-sdk-agent-rehearsal --max-items 60
```

Reviewing an agent PR: read the "Agent stage" section of the plan — Adopted
entries are model-drafted, validated prose that a human still reviews before
merge; Proposals are rewording suggestions for preserved summaries (never
applied); Needs human and Degraded items keep their seeder defaults and are
the reviewer's curation queue. A green run with everything degraded is a
configuration signal, not a content failure.

## English prose curation (optional, default off)

The optional English polish stage (`packages/docs-tooling/src/reference/cloud-sdk/upstream/cloudSdkEnglishPolishAgent.js`)
rides the shared runtime/provider chain and covers every narrative field
except examples: page summaries, method/hub docstrings and visible parameter
descriptions. It never touches `title`/`h1`/`sidebarLabel`, examples,
synopsis, static labels, the mechanical fragment `docstring` field, shared
transport prose (`meta/fragments/transport-parameters.md`) or generated
pages. Its default mode is `off` (lane config + repo variable
`CLOUD_SDK_ENGLISH_POLISH_MODE`); `proposals`/`apply` make model calls only
when the gateway is configured (the D6 `AGENTIC_PROVIDER_API_KEY`/`DEEPSEEK_API_KEY`
and `REST_UPSTREAM_AGENT_MODEL`/`REST_UPSTREAM_AGENT_BASE_URL` chain).
For standalone curation, an explicit item cap also allows up to one batch
per requested item. The deadline and budget still apply. If a run stops
early, review and promote accepted proposals, then resume with
`new-or-changed`. Retries preserve deferred and rejected decisions in the
audit log. Run the overlay workflow in free report mode and check
`pendingEnglishReview` in each locale's JSON report before paid apply.
Any remaining unreviewed English blocks the entire translation stage.

Item caps follow `CLOUD_SDK_ENGLISH_POLISH_MAX_ITEMS` / `max_items` (default
60; over-cap items are explicit `pending-over-cap` pending entries),
`CLOUD_SDK_ENGLISH_POLISH_CANDIDATE_SET` / `candidate_set` selects
`new-or-changed` (unreviewed or stale reviewed fields) or `backfill`
(re-polish reviewed fields too), and `CLOUD_SDK_ENGLISH_POLISH_PATHS` /
`paths` limits a batch to slugs, mounts, method identities or candidate ids
(for example a pilot client hub and its methods). Replay with
`--agent-decisions` re-validates a recorded `agent-decisions.jsonl` at zero
model calls and never overwrites the input artifact.

The agent is proposal-only. Its deterministic validator rejects stale source
hashes, invented numbers/identifiers/endpoints/parameters/defaults, dropped
code spans or links, placeholders, markdown headings and MDX hazards; it
cannot emit `reviewed`. `apply` writes only the isolated staged tree's
non-reviewed `meta/i18n/en.proposals.json` (`provenance: agent_proposed`) and
appends final outcomes to canonical `meta/upstream/decisions.jsonl`; the
renderer, parity gate and derivation manifest ignore the proposal channel, so
generated pages/sidebars/manifests stay byte-identical until a human review
PR explicitly promotes entries into reviewed `meta/i18n/en.json`
(`provenance: reviewed`) via:

```bash
node scripts/cloud-sdk-upstream/english-polish.js --meta packages/docs-tooling/src/reference/cloud-sdk/meta --promote
```

Dispatch the curation workflow by hand (default off; empty/unset runs exit
without model calls or writes):

```bash
gh workflow run cloud-sdk-english-curation.yml \
  -f mode=proposals \
  -f candidate_set=new-or-changed \
  -f paths=notebooks#clone \
  -f max_items=10
```

`apply` opens a Draft PR (never auto-merged) containing only the proposal
channel and decision results after `pnpm test:cloud-sdk-publication-contract`
and `pnpm test:cloud-sdk-upstream` pass; reviewing it is the human gate, and
promoting proposals into `en.json` is a separate explicit human action.
The PR body carries a two-step review recipe: approve the current commit via
**Files changed → Review changes → Approve** (a reviewer with write
permission) or request changes — the checkboxes in the body are display-only
and never execute anything. Because the PR carries the
`cloud-sdk-english-curation` label, the exact-head **write review approval**
check (`write-review-approval.yml`, plan H.3) stays red until such an approval
exists on the current head commit; a new commit invalidates the approval and
re-runs the check. Long-term final outcomes (`applied`/`accepted`/`rejected`/`deferred` with
candidate id, input hash, actor, scope, reason/evidence and field identity —
never raw proposal text) live in `meta/upstream/decisions.jsonl`; short-term
`agent-candidates.json`, `agent-report.json`, `agent-decisions.jsonl`,
`english-polish.proposals.json` and `english-curation.md` stay in the
`cloud-sdk-english-curation-<run_id>` run artifact.

## Chinese publication

The reference publishes zh-CN from the same fragments; `meta/i18n/zh-CN.json`
is the prose overlay (`summaries` keyed by page slug, covering every page
including method pages; a legacy `methodSummaries` section is ignored per D8).
`cloudSdkGen` fails closed with
`CLOUD_SDK_TRANSLATION_MISSING` when the overlay file is absent and
`CLOUD_SDK_TRANSLATION_INCOMPLETE` when any page summary is missing.
`fetch-docs.yml` runs `publish_cloud-sdk_zh-CN` (`source/cloud-sdk-zh-CN`), and
the master→dev sync regenerates the zh pages, sidebar and derivation manifest
alongside the English ones. A refresh that adds a page or method needs its zh
summary in `meta/i18n/zh-CN.json` in the same PR; the shared translation stage
completes missing or changed `summaries[slug]` keys in the staged overlay
(reviewed entries preserved, provenance sidecar recorded), the refresh staging
smoke generates both `en` and `zh-CN` when translations are complete, and
`stage`/`publish` fail closed on any pending summary key
(`CLOUD_SDK_TRANSLATION_PENDING`). `apply` still installs the mechanical pin
bump and the refresh workflow opens a Draft PR; merge and publication stay
fail-closed until the pending keys are filled. `report` mode writes nothing
and lists the exact pending keys in `translation-pending.json`.

The offline P3b contract (PR-7) extends the overlay beyond `summaries` to
curated docstrings, per-parameter descriptions keyed by stable
method/parameter identity and the shared `transportParameters` prose for both
`zh-CN` and `ja-JP`. The lane uses `translation.overlay.scope: full` and translates only merged reviewed English.
Any missing curation or `seed`/`agent_proposed` entries are reported as
`pending-english-review` and block `stage`/`publish`. `apply` still opens a
Draft PR so review can finish on that PR. Translation
provenance is section-keyed with `sourceHash`/`sourceKind` stale detection;
pending artifacts carry per-section counts, and multi-locale runs also write
`translation-pending.ja-JP.json`. The staging smoke generates `en`, `zh-CN`
and `ja-JP` when full scope is enabled. The English publication owns the Japanese
output. Generating pages from committed translations makes no model calls.

### P3b production enablement (PR-8)

The committed lane already uses `translation.overlay.scope: full`, so a
refresh translates zh-CN + ja-JP for every full-scope field whose English
source is reviewed. The P3b enablement switch remains **off unless explicitly
configured**. Three layers, highest precedence first: the `--p3b-translation
true` refresh flag, the `CLOUD_SDK_P3B_TRANSLATION_ENABLED` variable (workflow
var or env), and the lane config `translation.p3b.enabled`. An enabled switch
still requires an explicit per-run budget before paid translation; an explicit
`--translation-scope summaries` together with the switch is a conflict error.
With the switch off, the lane still uses its configured full scope.
`stage`/`publish` still fail closed on `pending-english-review` or any missing
translation key; `apply` still opens the Draft PR.

Per-run controls (lane config `translation.p3b`, env vars
`CLOUD_SDK_P3B_TRANSLATION_*`, or the matching CLI flags):

- `max_items` — deterministic per-run item cap; over the cap processes a
  deterministic prefix and lists the rest as pending
  (`process-partial-with-pending`).
- `budget_usd` — per-run USD cost cap through the shared D6 account
  (`AGENTIC_PROVIDER_API_KEY`/`DEEPSEEK_API_KEY` chain; no new credentials).
  There is no committed budget: a real paid run must set one explicitly for
  that dispatch, and tests/CI never authorize cost.
- `deadline_ms`, `max_concurrency`, `retry_attempts`, `retry_delay_ms`,
  `overflow` — shared runtime execution caps; every degrade lands in the
  pending artifact and the fail-closed gate.
- `pilot.sections` / `pilot.page_slugs` — the deterministic in-scope subset
  shared with the generator completeness gate. A pilot run translates (and
  requires) exactly the declared subset; out-of-scope fields keep their
  already-published localized bytes (or render their English source when no
  translation exists yet). `examples`, titles and static labels are never
  valid pilot sections (H.12/H.16).
- `--translation-replay <artifact>` — re-validate a recorded translation
  decisions JSONL artifact at zero cost (`--agent-decisions` equivalent);
  replay never overwrites its input artifact.

The workflow (`cloud-sdk-upstream-refresh.yml`) exposes the switch and the
caps as validated dispatch inputs; invalid values warn and fall back to the
lane config instead of reaching the CLI.

#### ja-JP publication activation

ja-JP output rides the English site publication (the CLI-lane
docusaurus-i18n model): while `translation.overlay.scope: full` is committed,
`publish-group --site en --group cloud-sdk` also generates
`i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cloud-sdk` and
`generated/ja-JP/manifests/cloud-sdk-derivation.json`, both gated by the same
fail-closed completeness check. Keep the following settings together in a single reviewed PR whenever changing publication.

1. Verify the full-scope translation report has no pending keys for either locale.
2. Keep `translation.overlay.scope: full` and `translation.publication_locales: [zh-CN, ja-JP]` in the lane config.
3. Include both paths in the cloud-sdk Japanese group in `scripts/docs-workflow/sync-derived-paths.js` and in `candidateDerivedPaths` in `deploy/contracts/master-tooling-sync.json`.
4. Run `pnpm check:sync-policy`, `pnpm test:cloud-sdk-publication-contract` and `pnpm test:cloud-sdk-upstream`. Validate both sites with the lane's publish-group commands and verify the Japanese pages and manifest after master→dev sync.

## When the watchdog fails

1. Read `gh run view <run_id> --log-failed` for the failing step.
2. **Scan failure** (`CLOUD_SDK_UPSTREAM_LOCK_INVALID` on a malformed lock,
   `CLOUD_SDK_UPSTREAM_GITHUB_API_FAILED` on a token or API failure, no
   stable release tags, or the pin tag having been re-pointed or deleted):
   real errors — fix the cause and re-run; do not "fix" the report. A moved
   pin tag is never absorbed silently: move the pin through a reviewed
   change once the tag is stable again.
3. **Reproducibility-gate failure**: the committed skeleton is not
   byte-identical to the re-extracted pinned source
   (`CLOUD_SDK_SKELETON_STALE`). Re-run locally with
   `node packages/docs-tooling/src/reference/cloud-sdk/upstream/cloudSdkSkeleton.js --lock packages/docs-tooling/src/reference/cloud-sdk/meta/upstream/cloud-sdk-upstream-lock.json --out tmp/cloud-sdk-verify`
   (add `--python-bin` for a venv interpreter), then move the baseline only
   through a reviewed change that moves the lock and the skeleton together.
   Never hand-edit the skeleton.
4. **Dispatch failure**: the plan still uploads and names the reason; check
   the PAT and re-run after fixing.

## When the refresh run fails

The refresh job uploads `cloud-sdk-upstream-refresh-<run_id>` (14 days) with
whatever the resolve step managed to write, including the extracted target
skeleton, and appends `refresh-plan.md` to the step summary when one exists.

- **Before the checkout**: `CLOUD_SDK_UPSTREAM_BASELINE_INCONSISTENT` means
  the committed skeleton names another commit than the lock. The two must
  move together; reconcile them in a reviewed change first.
- **At the checkout or extraction** (`CLOUD_SDK_UPSTREAM_CHECKOUT_FAILED`,
  `CLOUD_SDK_UPSTREAM_PIN_MISMATCH`,
  `CLOUD_SDK_UPSTREAM_EXTRACT_SOURCE_MISMATCH`): the target tag no longer
  resolves to the commit the plan named, or the vendored extractor cannot read
  the release's source layout. A re-pointed tag is never absorbed silently;
  re-dispatch once the tag is stable, and treat an extractor failure on a new
  layout as a tooling fix, not a refresh.
- **Before the install, on the staged tree**
  (`CLOUD_SDK_INVENTORY_MISMATCH`): the mirrored fragments and the mirrored
  inventory disagree — a tooling bug in the mirror, not a content fix. The
  committed `master` tree is untouched.
- **In the lane suite, before anything runs** ("the refresh fixture scenario
  assumes the committed skeleton still carries …"): the refresh fixture's
  scenario inputs (`alerts`, `models`, `models.credentials`, `acl`,
  `list_acl_groups`) are gone from the committed skeleton. The workflow stops
  before staging and opens no PR. Update the scenario mounts in
  `packages/docs-tooling/src/reference/cloud-sdk/upstream/cloudSdkUpstreamRefresh.test.js`
  on a reviewed master PR; nothing else is wrong.
- **At parity or the generation smoke gate** (and at the workflow's
  publication-contract step, which runs on the installed tree before the
  commit): the staged or installed tree is inconsistent with the new skeleton
  or the fragment contracts. Nothing was committed; fix the tooling, not the
  skeleton.
- **At the staging step**: the refresh wrote outside the lane's meta tree, a
  fragment is ignored by `.gitignore` and would be missing from the commit, or
  the diff has a whitespace error. Each refusal names the files; fix the
  cause (an ignore rule, a tooling bug) rather than bypassing the step.

In every failed case the committed `master` tree is untouched: a run only
pushes a branch after the staging step, and it never targets `dev`.
