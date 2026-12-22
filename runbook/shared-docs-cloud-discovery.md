# Shared-docs cloud discovery

Discovery is the step before both cloud-content proposal layers. Layer 1 only sees pages with
declared `transforms`, and layer 2 only sees `cloud-source.yaml` watchers; a new SDK has neither,
so without discovery it can never produce a cloud proposal. This lane answers "what does this SDK
expose that Zilliz Cloud only has?" and, for an unconfigured group, opens the smallest config PR
that makes the answer visible to layer 2.

## What it scans

- **Upstream pages** at the group's `lock.next` pin: the full page body plus `manual.yaml`
  metadata, through the shared `cloud-param-lexicon.yaml`. Pages already excluded, transformed or
  registered as `cloud_pages` are not candidates.
- **SDK source** at the default-branch HEAD (recorded as a full SHA): files carrying any marker
  pattern declared in the group's `lane.yaml` `capabilities.markers` (case-insensitive) are the
  high-precision signal. All six groups configure `Zilliz Cloud only`, `Zilliz Cloud-only`, and
  Java's `@zillizCloudOnly` annotation. The marker's file identity, the declarations in the file
  and the module name produce the semantic anchors. Files selected by `capabilities.lexicon`
  `test_file_globs`/`excludes` or the shared generated-path globs (`**/*.pb.ts`, generated protocol
  bindings) are skipped before scanning, and the Rust `rust-cfg-test` adapter masks inline
  `#[cfg(test)]` modules while preserving line numbers, so tests never create cloud candidates.
  A file that merely contains cloud-looking identifiers shows up in the lexicon-gap list instead;
  it never enters a config proposal by itself.
- **Lexicon gaps**: identifiers the scanner does not classify yet, for a human to add to
  `packages/docs-tooling/src/shared-docs/core/cloud-param-lexicon.yaml` through a reviewed PR.

### Exited groups and monorepo SDKs

- A group holding `cloud-state.yaml` with `status: exited` is still scanned and reported, but its
  config proposal is suppressed and the report carries the state file's recorded reason. Re-entry
  is a human edit of that file (delete it or set `status: adopted`); the discovery lane never
  re-proposes an exited group on its own.
- A group whose SDK lives inside a monorepo is scanned through its subtree only:
  `sdkSourceSubpathFor` names the subtree (`go` → `milvus-io/milvus`, subtree `client/`, because the
  standalone `milvus-sdk-go` repository is deprecated), the discovery workflow sparse-checkouts just
  that subtree, and the scan applies its caps to the subtree listing. Watchers written for such a
  group carry monorepo-relative paths.

The report is read-only. If a scan changes any of the group's files (including `lane.yaml`), the
command fails; it writes only into `--out`. The JSON report and Markdown carry explicit truncation
accounting: page/surface/lexicon-gap omitted counts, file caps, skipped-file breakdown and the
`truncated` flag, so a capped scan is never read as an all-clear.

Only files with the explicit marker can produce a config proposal. An SDK that encodes Cloud-only
surface without that phrase (the node SDK's module families, for example) reports page candidates
and lexicon gaps only; its `cloud-source.yaml` stays a human-authored surface. A future SDK can
adopt the marker convention to opt into automatic proposals, or a human can point a watcher at its
modules after reading the report.

## Running it

Local, against checkouts you already have:

```bash
pnpm docs-tooling shared-docs cloud-discover \
  --shared-docs shared-docs/rust \
  --repo /path/to/web-content \
  --source-repo /path/to/milvus-sdk-rust \
  --source-track main \
  --source-repository milvus-io/milvus-sdk-rust \
  --out /tmp/rust-discovery \
  --emit-config
```

- `--repo` is a docs checkout containing the group's `lock.yaml` pins; a blobless clone is enough.
- `--source-repo` is the SDK checkout; `--source-ref` defaults to `HEAD`. The report records the
  resolved commit and marks it `unpinned` because no `cloud-source.lock.yaml` exists yet.
- `--source-repository` is the `owner/repo` slug written into the proposal. It defaults to the
  registry convention (`sdkRepositoryFor`), so the scheduled lane does not pass it.
- `--emit-config` writes `proposed/cloud-source.yaml` and `proposed/cloud-source.lock.yaml` under
  `--out`. It never writes the group.

Scheduled / on demand:

```bash
gh workflow run shared-docs-cloud-discovery.yml -f group=rust -f open_pr=false
```

`open_pr=false` is the safe first look: the job uploads the report and opens nothing. The default
`open_pr=true` opens one Draft PR per group that has a proposal and no existing config; an open
discovery PR for the same group suppresses a second one until it merges or closes.

## Reading the report

`cloud-discovery.md` has four sections:

1. **Page candidates** — upstream pages whose prose carries cloud vocabulary but that no configured
   surface owns. For a page that exists upstream the actionable path is a `manual.yaml` transform or
   an upstream edit; registering it as a `cloud_pages` entry would collide with the upstream
   identity (`CONFIG_SLUG_DUPLICATE`).
2. **Source surfaces** — one row per SDK file with the explicit marker. `already-documented` means
   the declaration already appears in an upstream page; `new-cloud-page` means no page names it.
3. **Lexicon gaps** — review candidates for the lexicon, never an automatic edit.
4. **Proposed config** — the exact YAML a PR would add, plus `file:line` anchor evidence.

## Reviewing the config PR

The Draft PR adds exactly two files:

- `shared-docs/<group>/cloud-source.yaml`: one source (repository, default branch, the smallest
  common scope) and one watcher per new page, with the semantic anchors the lexicon proved in the
  same files and `discovery: true`.
- `shared-docs/<group>/cloud-source.lock.yaml`: each watcher pinned to the exact SDK commit the
  scan read — or, for a group with no config yet, a **bootstrap pin** before the watched files
  existed. The first layer-2 refresh then diffs the whole surface and can draft the page
  immediately; after a staged page the pin advances to the reviewed head. Those bootstrap
  watchers are **path-only**: `symbols` are omitted because the layer-2 anchor gate probes at the
  pin, where the files do not exist yet, so the first draft is attributed by `paths` (T2). A
  reviewer can add anchors in a later change once the files exist at a pin. The workflow keeps
  the SDK history (blobs on demand) only for unconfigured groups; a configured group is cloned at
  its head. If history is unavailable (a shallow boundary, or a file introduced by the root
  commit), the pin falls back to the scanned head and the first draft waits for the next change
  to those files.

It adds **no** page body, no `content/` file and no `manual.yaml` registration. Merging it means
"watch this surface". The next layer-2 refresh drafts the page as `new_page: true`, proves it in a
sandbox, and puts the draft in a refresh PR under `content/`; a human still decides the published
slug and registers the page in `manual.yaml` (or replies `accept` to the PR's adjudication block
and the executor inserts the registration). Closing the PR is a complete reject: nothing else
changed.

Before relying on the lane, the config test parses `shared-docs/<group>/cloud-source.yaml`,
`cloud-source.lock.yaml`, `manual.yaml`, `source.yaml`, `Variables.json` and the group's
`lane.yaml` over every real group (all six manual cloud-source groups). It runs the parser,
lock-shape, canonical-order and watcher-binding checks, verifies D2 `upstream_contribution`
policy and D7 registered-page coverage (every registered cloud page must have a watcher or an
explicit `{owner, reason}` allowlist entry, and stale allowlist entries fail), and exercises
cloud discovery read-only, manual build-input loading with `--require-registered-content`, and
cloud-pages staging in `report` mode with zero writes for every group.
The typed identity check rejects an unregistered watcher page only when its derived page ID or
publish path collides with a registered cloud page (`CLOUD_SOURCE_PAGE_IDENTITY_COLLISION`);
novel unregistered pages remain allowed so layer 2 can still draft them under D4.

Two guards keep a drafted new page from becoming a silent orphan. The validating build runs with
`--require-registered-content`, so `content/` may only hold files `cloud_pages` or `transforms`
declare and a branch with an unregistered new page cannot merge green. If one still merges, the
`shared-docs-cloud-pages-register` workflow reads the committed `cloud-pages-adjudication.json`
after the merge and opens a registration PR with the missing `cloud_pages` entries (same file
name, same channel; it never edits `content/`). Merging that PR is what lets the next publication
include the page.

If the proposed page path is wrong for product reasons, edit the `cloud_pages` keys in the PR before
merging. The logical path becomes the page identity, so a rename after merge is a different page.

## Adjudicating a candidate PR (PR-5 surfaces)

The adjudication reply has two equivalent surfaces, one engine:

- **Short commands (preferred).** The PR body's "How to adjudicate" section opens with a status
  line (changes / pending additions / advisory findings / pages not proposed) and the copyable
  default: `/adjudicate accept all` in staging mode (the bytes are already in the PR) or
  `/adjudicate defer all` in report mode (posting it unchanged publishes nothing). Per-item
  forms: `/adjudicate accept <id>[,<id>…]`, `/adjudicate reject <id>[,<id>…] reason="why"`,
  `/adjudicate defer <id>[,<id>…]`. An `accept` of a new page pre-fills the host-derived
  `content_file` (the published slug) and the `next` channel; explicit
  `content_file=<name.md>` / `channel=current|next|retire-in-next` override them, and whitelisted
  metadata can be overridden inline (`description="…"`, `keywords="a,b"`, `sidebar_position=7`).
- **Canonical JSON block.** The same block as before, in the collapsible "Decision block"
  section — the audit-compatible format the commands parse into.

Both bind to the exact proposal revision and head automatically: a human never copies a hash,
and any new commit invalidates earlier replies (copy the current command or block again). The
executor refuses a whole comment on any unknown id, duplicate id, unknown or over-privileged
option, missing reject reason, or a comment that carries both a block and commands; a
metadata override merges over the item's `metadata_draft`, and an `accept` with neither stays
pending. Editing the PR body — including any checkbox — does nothing: the executor reads PR
comments only.

### Exact-head write-review approval gate (H.3)

Shared-docs candidate PRs (lane branches `shared-docs-update|promote/<group>-<hash>`,
`shared-docs-cloud-pages/<group>[-multi]-<hash>`, or the `shared-docs-lane` label) and cloud-sdk
English curation PRs (the `cloud-sdk-english-curation` label) additionally carry the
**write review approval** check (`write-review-approval.yml`): the current head commit must have
at least one APPROVED review from a real user who is not the PR author and holds
write/admin/maintain permission. Any new
push invalidates older approvals and the check fails until the new head is re-approved; a
CHANGES_REQUESTED review at the current head from such a reviewer also fails with its own
reason. Unrelated PRs report `not-required` and pass, so the check can be added to the master
branch protection as a required status check without touching anything else. Bot-authored lane
PRs (which receive no `pull_request` runs) get the check dispatched by
`dispatch-pr-validation.js`; a submitted or dismissed review re-runs it automatically. This gate
is additive — comment commands, the validation checks and the human merge button work exactly as
before, and nothing merges automatically.

### Issue surfaces and labels (read-only)

Issues exist only where no candidate PR can carry the request: a blocked removal (the lane
files one open issue per group, updated in place with the new run link), upstream marker
requests without a candidate PR, and cross-group placement suggestions. Every issue body states
explicitly that it is a notification only — issue activity never triggers a write. Titles are
stable so runs dedupe by exact title. Candidate PRs carry the `awaiting-adjudication` label
(alongside the lane label) as a non-blocking status/filter; it never substitutes for the gates
above.

## Group onboarding status

Current layer coverage for the shared-docs manuals (reviewed 2026-12-21):

| Group | Layer 0 discovery | Layer 1 transforms | Layer 2 cloud pages | Notes |
| --- | --- | --- | --- | --- |
| `node` | marker-gap report only | yes (`manual.yaml` `transforms`) | yes (`cloud-source.yaml`, 12 watchers: 10 `discovery: true`, 2 `discovery: false`) | 3 transformed upstream pages; cloud pages registered in `manual.yaml`; migrated `decisions.jsonl` beside read-only legacy `ledger.json` and `cloud-pages-adjudication.json`. |
| `cpp` | source surfaces reported (`discovery: true`) | none | yes (`cloud-source.yaml`, 6 watchers: all `discovery: true`) | D7 session watchers `Client/Session.md` (`MilvusClientV2.h`) and `Client/MilvusClientV2Session.md` (`MilvusClientV2Session.h`), plus cloud-only import request pages; migrated `decisions.jsonl` beside read-only legacy `cloud-pages-adjudication.json`. |
| `python` | marker-gap report only | none | yes (`cloud-source.yaml`, 6 watchers: all `discovery: false`) | `client-session` binds `MilvusClient/Client/session.md`; lock is kept in canonical order; no legacy decision files. |
| `java` | `@zillizCloudOnly` source surfaces (`capabilities.markers`) | none | yes (`cloud-source.yaml`, 12 watchers: all `discovery: false`) | 12 registered cloud pages tracked from `milvus-io/milvus-sdk-java`; no legacy decision files. |
| `go` | marker-gap report only | none | yes (`cloud-source.yaml`, 2 watchers: all `discovery: false`) | Monorepo subtree `milvus-io/milvus` `client/`; hand-authored pages `Client/session.md` and `DataImport/CloudBulkImport.md`; `_test.go` excluded from lexicon discovery; no legacy decision files. |
| `rust` | source surfaces reported (`rust-cfg-test` masks inline tests) | yes (`Client/ConnectConfig.md`) | yes (`cloud-source.yaml`, 1 watcher: `discovery: false`) | Re-entered after `Client/MilvusClientV2Session.md` became a registered cloud page; no `cloud-state.yaml` exit entry remains; migrated `decisions.jsonl` beside read-only legacy `ledger.json`. |
| `guides` | n/a (no SDK repository) | n/a | n/a | Guides use the separate cloud Guides lane. |

An SDK without `Zilliz Cloud only` / `Zilliz Cloud-only` / `@zillizCloudOnly` source markers stays
hand-authored (`discovery: false`) until the marker convention is adopted upstream; source markers
feed the discovery report, not a config rewrite for an already configured group. Cloud-only pages
live in `shared-docs/<group>/content/`; they are not contributed to the open-source `web-content`
repository.

### Shared-docs decision store (D4)

Each group's `lane.yaml` names its canonical append-only store
`shared-docs/<group>/decisions.jsonl` and the read-only legacy files it supersedes
(`ledger.json`, `cloud-proposals-adjudication.json`, `cloud-pages-adjudication.json`). L1/L2
stages dual-read canonical plus legacy records; new decisions are written only to the canonical
store, and the legacy files stay frozen read-only. `node`, `cpp` and `rust` carry deterministic
migrations from their existing legacy files; `python`, `java` and `go` have no legacy decision
data and keep no empty store. The config contract checks each committed store against the
reproducible migration plan and verifies absolute/relative group paths dual-read identically.
Preview with `node scripts/docs-workflow/migrate-decisions.js --shared-docs shared-docs/<group>`
(dry-run) and write only with `--write`; never hand-edit migrated records or re-run a migration
over a conflicting store.

## Failure modes

- **No SDK repository known**: the group has no `sdkRepositoryFor` answer (`guides`) or the group is
  not registered; the matrix job skips it.
- **SDK clone or ref unavailable**: that group's job fails alone (`fail-fast: false`); other groups
  continue, and the artifact is retained.
- **Pins unreadable**: page presence degrades to `unknown`, so no config proposal is emitted for a
  page whose absence is unproven.
- **Scan cap reached**: the report sets `truncated` and reports omitted candidate/proposal counts
  plus skipped-file counts; treat it as "not an all-clear", not as "no cloud surfaces".
- **A validation dispatch fails after the PR is opened**: the PR exists, but a bot-authored PR
  gets no native `pull_request` runs. Re-run
  `node scripts/docs-workflow/dispatch-pr-validation.js --pr <number> --repo <owner/repo> --execute`
  and the `localized-docs-validate.yml` dispatch. Do not re-dispatch the discovery job: the
  single-flight gate skips it, and a job re-run would attempt a second push.
- **The delivery token cannot write**: the report is retained and the step fails loudly; nothing
  is pushed.

## Delivery identity

The config PR is opened with the built-in `GITHUB_TOKEN`, so its author is
`github-actions[bot]` — the same identity as the translation and REST refresh lanes. A
bot-authored PR triggers no `pull_request` workflows, so the delivery step dispatches
`site-validation`, `shared-docs-validate` and `localized-docs-validate` explicitly. This lane
only reads public SDK repositories; a private SDK would need its own read-only credential (D9),
never the delivery token.

## Upstream marker delivery (H.9, D2)

A `propose_upstream_marker` advisory never writes upstream by itself. The loop is:

1. A shared-docs candidate PR carries the advisory item with its validated marker request
   (`repository`, upstream `.md` `file`, `anchor_heading`, `proposed_block_id`,
   `transform_draft`). A human accepts it with the normal PR-comment adjudication command;
   the executor records the canonical decision (actor `human`, outcome `accepted`) **with the
   marker request in `details`** and the apply job queues the dispatch-only
   `shared-docs-deliver-marker-pr.yml` workflow for that exact candidate branch.
2. The delivery workflow replans from the canonical decision store alone (never from the
   comment or the dispatch payload), re-checks the human-approval gate, resolves the upstream
   repository from the group's credential-free `source.yaml`, and clones it anonymously.
3. Approved, still-pending markers of one upstream repository are batched onto **one**
   deterministic branch/PR: `cloud-marker/<block-id>` for a single marker,
   `cloud-marker/batch-<sha10>` for several. The diff whitelist admits only the paired
   `<!-- doc:block:start/end id="..." -->` lines at their declared anchors — validated across
   the whole batch before anything is staged.
4. Only the deliver step holds `UPSTREAM_MARKER_PAT` (a dedicated minimal upstream-write PAT
   provided by the user). No PAT → the run fails closed: no branch, no push, no PR. The PR is
   a **Draft** with the `cloud-marker` label; this automation never merges it.
5. Durable state (upstream PR URL/head, batch identity, `rejected` records and their
   notification records) lives in the retained `shared-docs-marker-state-<group>` artifact
   (90 days) and is merged back into the next run; nothing is ever committed to this
   repository's branches by the delivery workflow.
6. An upstream PR closed without merging is recorded `rejected` (`no_auto_reopen`) and one
   deduplicated issue notifies the user (`[shared-docs] upstream marker PR closed unmerged:
   <repo> <block-id>`); the notification is recorded in the state, so later runs never repost
   it. A rejected marker is never re-planned, reopened or re-pushed — if the marker is still
   wanted, handle it upstream manually or record a **new** human-approved decision.
7. After the upstream PR merges, the local transform still waits for the group's pin to catch
   up to the merge commit with the marker present at that pin (`markerTransformGate`); the
   delivery workflow does not apply any local transform.

Operators can run the same flow by hand:
`node scripts/docs-workflow/shared-docs-deliver-marker-pr.js --shared-docs shared-docs/<group> --all-approved`
plans (no token needed); add `--repo <upstream checkout> --execute --token-env UPSTREAM_MARKER_PAT`
to deliver, `--refresh-open-state` to reconcile upstream PR states, and `--notify-rejected` to
post the deduplicated closed-unmerged issues. There is no Agent `revise` step (H.8): only
deterministic approved markers are delivered.

Two operational edges to know:

- The apply job dispatches `shared-docs-deliver-marker-pr.yml` **on the candidate branch ref**,
  because the canonical decision lives on that branch until the PR merges. A candidate branch
  cut before the delivery workflow existed cannot dispatch (the file is not on the ref); the
  apply run fails loudly at the dispatch step. Deliver manually with the CLI (or rebase the
  candidate branch on master and re-run the dispatch step).
- The delivery workflow requires the `UPSTREAM_MARKER_PAT` repository secret (a dedicated,
  minimal upstream-write PAT provided by the user). Every other step — planning, upstream PR
  state refresh, evidence retention, issue notification — runs on the read-only repository
  token, so an unconfigured secret is a clean fail-closed stop with no upstream side effects.

## Boundaries

- Discovery never writes `manual.yaml`, `content/`, an authored `cloud-source.yaml`, the lexicon,
  or `lane.yaml`.
- The model is not involved: the scan and the config bytes are deterministic, so a proposal can be
  reproduced from the report.
- An already-configured group is reported, never rewritten. Its config is a human-owned surface.
- D2 policy is declared in `capabilities.upstream_contribution`: `content: disabled` means cloud-only
  content, pages or fragments are never written to upstream `web-content`; `markers.mode: propose-pr`
  requires `marker_only: true`, `approval: required` and `draft_pr: true`. The manual-update lanes
  only emit advisory `propose_upstream_marker` requests (including host-composed audit candidates)
  and never open an upstream PR automatically. The only upstream write is the approved,
  marker-only Draft PR delivery in
  [Upstream marker delivery](#upstream-marker-delivery-h9-d2).
