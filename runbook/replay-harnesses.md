# Replay harnesses and real-artifact evidence

Deep-dive evidence procedures behind the replay suites listed in the
[README runbook](../README.md#replay-harnesses). The suite list and the stable
package scripts stay in the README; this page carries the long-form evidence
modes. Use the [docs-workflow code-to-test matrix](../.claude/specs/2026-08-31-docs-workflow-code-test-matrix.md)
to map changed files to focused tests, replay harnesses, and broader gates.

## Full local evidence mode for shared Fetch publication

Before accepting shared Fetch publication changes, additionally run the full local evidence mode:

```bash
node scripts/docs-workflow/replay-shared-pages.js \
  --evidence-root /absolute/path/to/shared-pages-evidence \
  --legacy-baseline --site \
  --site-baseline-repository /absolute/path/to/local-retained-replay-repository \
  --site-baseline-sha <exact-successful-local-replay-commit>
```

`--legacy-baseline` executes the exact pre-WP9 implementation at
`5cbe28d2ade931d242b4443547002c6670cf0c92` against the same fixed-time ordinary
Feishu inputs, including an anchored Base ref. It compares every emitted
content/sidebar/snapshot blob and source file, and fails if that commit is
unavailable locally. The PR suite uses only current code and does not claim
this historical comparison. To compare a newer locally available upstream commit,
use `--comparison-baseline-sha <exact-40-character-commit>`; this also enables
exact comparison. If that commit contains `shared-docs/guides`, both lanes copy
its actual inactive configuration tree unchanged (and separately corrupt one
inactive page for the malformed case). The evidence records the consumed tree
and every configuration file's SHA256. For the onboarded Delete Entities case,
the reviewed baseline is `ecad317f6ce55270bdcc5be49f5f7d6becbf7d8a` (#861).
This never fetches history or generates from that real upstream content.
`--site` requires an installed Google Chrome and
linked workspace dependencies. Supply a local repository and exact successful
retained replay commit; the mode restores its complete generated state with
the supported exact restore command, then overlays synthetic shared outputs
and regenerates/tracks the localization inventory. It builds this isolated site with
`pnpm build:en` (including Japanese), then uses an isolated browser profile to
serve the assembled site, switch Python/Java Tabs, follow a body link and Base ref,
and check headings, edit URLs and decoded images served from the fixture store. It contacts no
Feishu or image-store service. Coordinate this memory-intensive mode with
other site builds. The site fixture uses CURRENT pages with identical current/next
locks and an ungated heading initially below the viewport, matching the pilot's
shape. Acceptance requires actual ref navigation to bring that heading into view;
it does not manually scroll or require an arbitrary pixel alignment. NEXT channel
preservation remains covered by the focused replay. The separately preserved
NEXT-heading timing probe is an existing deferred site-UI issue, not this gate.

The command preserves `shared-pages-report.json`, `shared-site-build.log`,
`shared-site-browser.json`, screenshots, the synthetic source/assembly roots,
and its local bare remote. Temporary historical source and site checkouts
are restricted to `.claude/worktrees/`. The report explicitly labels these
fixtures as synthetic regression evidence. Keep the site checkout until the
browser evidence has been reviewed; remove only that clean task-owned copy.
The separate retained-artifact replay below is still required.

These hermetic suites are regression harnesses; they do not replace a real retained-artifact replay. For a recovery change, prepare an isolated snapshot root containing `run.json`, `attempt.json`, `jobs.json`, `artifacts-unique.json`, `artifact-directories.json`, and the mapped artifact directories, then run:

```bash
node scripts/docs-workflow/replay-recovery-plan.js \
  --snapshot-root "$ZDOC_RECOVERY_SNAPSHOT" \
  --output-root "$ZDOC_RECOVERY_OUTPUT" \
  --repository zilliztech/zdoc \
  --execution-tooling-sha "$ZDOC_RECOVERY_TOOLING_SHA" \
  --target-baseline-sha "$ZDOC_RECOVERY_TARGET_SHA" \
  --publish false
```

The snapshot and output roots must be distinct absolute paths below the platform's system temporary directory (or the safe root explicitly set with `ZDOC_RECOVERY_REPLAY_SAFE_ROOT`), and the output root must be empty. The harness authenticates the original retained identity, never pushes Git state, never invokes paid Translation, and writes fault injection to a separate overlay. Use `--simulate-failure` only for synthetic regression scenarios, for example `translation/ja-JP/guides,translation/zh-CN-reference/python`. Preserve the generated `recovery-plan.json`, selection SHA, target baseline, recovery units, rejected units, retained-file count, and source-candidate count as merge evidence.

## Replay the requested Guides workflow against real retained artifacts

`pnpm test:replay:requested` runs hermetically against a committed real-data slice. Before enabling or changing `publish=true` behavior in `fetch-guides-requested.yml`, additionally replay the complete retained artifacts of a recent successful Fetch run:

1. Pick a successful `fetch lark docs` run on `dev`, note its run ID, attempt, `masterSha`, and `devBaselineSha` from the checkpoint manifest.
2. Download the retained `guides-sources-en-<run>` artifact, the `docs-checkpoint-guides-en-<run>` artifact, and the Guides table artifacts for the run's affected tables into an isolated evidence root (never the real `origin`), recording each artifact ID and `sha256` in a `manifest.txt` line format `<id> <name> <sha256>`.
3. Extract `guides-source.tar` and the checkpoint/table archives below `artifacts/` in that root and write a `real-context.json` describing the run identity, the baseline snapshot path (from `git show <devBaselineSha>:packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json`), the candidate snapshot path, the source directory, the site root token, and the table artifact manifest directories.
4. Run `REPLAY_REQUESTED_GUIDES_ROOT=<evidence-root> pnpm test:replay:requested`. The harness verifies every recorded digest, preflights the checkpoint archive, replays the stable-table, outline-change, cross-table-move, and closure-external-conflict scenarios, and proves the ordinary automatic planner still detects the external change after a blocked requested run.
5. Preserve the generated `replay-report.json` (run identity, artifact digests, checkpoint file count, per-scenario plan/receipt hashes, isolation results) as the merge and rollout evidence.

## Localized Chinese Guides isolated bare-remote replay

`pnpm test:replay:localized-pages` runs hermetically against an isolated temporary local bare Git remote (never touching real `origin` or `dev`) and exercises all eight localized zh-CN Guides handoff scenarios: cold publish and warm zero-drift reuse, Git Chinese source updates with unchanged Feishu records (and dirty-worktree isolation), single-page failure fallback with healthy sibling publication, ownership violations (`OWNERSHIP_REVERTED`, cross-site `OWNERSHIP_PATH_MISMATCH`, duplicate `<page-id>`), Feishu `record_id` change immunity (`recOLD -> recNEW`) for both normal publish and fallback, rename/deletion protection, reviewed NEXT channel Promote (and `PROMOTE_EN_MISMATCH` guard), and strict `content/zh-CN/guides/` write-boundary isolation.

To capture a standalone JSON evidence report for review or rollout sign-off:

```bash
node scripts/docs-workflow/replay-localized-pages.js \
  --evidence-root /absolute/path/to/localized-pages-evidence
```

Preserve the generated `localized-pages-replay-report.json` alongside `pnpm build:zh-CN` verification output.

## Cloud-only Guides isolated bare-remote replay

`pnpm test:replay:cloud-pages` runs hermetically against an isolated temporary local bare Git remote (never touching real `origin` or `dev`) using the committed repository assets (`packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json`, `config/guides/{en,zh-CN}/Variables.json`, `config/guides/en/product-names.yaml`, `shared-docs/guides/presentation/cloud-sdk-tabs.yaml`) and exercises all eight Cloud-only Guides scenarios:

1. Cold EN Cloud publish and warm zero-drift reuse (plus `record_id` drift reuse updating `last_seen_record_id`).
2. Mixed `cloud-docs/` `source.md` + Feishu Bitable atomic publication while ignoring dirty uncommitted worktree edits.
3. Localized `cloud_page` mode (`en_source.cloud_page` + ZH `Variables.json` + NEXT channel Promote + `PROMOTE_EN_MISMATCH` guard).
4. Localized `zh_only` mode (`ZH_ONLY_PAGE_HAS_BASELINE` rejection + isolated ZH output without touching EN).
5. Single-page failure fallback by `page_url` while healthy siblings publish cleanly.
6. Zero-local-image / external allowlist / URL reachability / SHA-drift image gates (`CLOUD_LOCAL_IMAGE_FORBIDDEN`, `CLOUD_UNTRUSTED_IMAGE_URL`, `CLOUD_ORPHANED_LOCAL_IMAGE`, and CDN hash updates).
7. Ownership, duplicate-route conflict (`CLOUD_FEISHU_DUPLICATE`), WP14 write-guard (`OWNERSHIP_REVERTED`, `OWNERSHIP_PATH_MISMATCH`, `OWNERSHIP_WRITE_DENIED`), and deletion/rename safety gates.
8. Real retained `guides-uat-last-success.json` checkpoint preflight and strict EN/ZH write-boundary isolation.

To capture a standalone JSON evidence report for review or rollout sign-off:

```bash
node scripts/docs-workflow/replay-cloud-pages.js \
  --evidence-root /absolute/path/to/cloud-pages-evidence
```

When verifying externally downloaded checkpoint artifacts, optionally pass `--retained-checkpoint-root /absolute/path/to/downloaded-checkpoints` so the harness runs `preflightCheckpointArchive` over every checkpoint `checkpoint.tar.gz` + `manifest.json` and records its verification digest inside `cloud-pages-replay-report.json`. Preserve the generated `cloud-pages-replay-report.json` alongside `pnpm build:en` and `pnpm build:zh-CN` verification output.


## Sync candidate red on `Validate tooling consistency` (real-asset drift)

A master-to-dev sync candidate fails site validation when `pnpm test:replay` inside the `Validate tooling consistency` job fails - most commonly `replay-cloud-pages` scenario CD-WP6-8 asserting non-zero routing errors over the retained snapshot's head. The hermetic suites read dev-owned real assets from the checkout (`guides-uat-last-success.json` above), so this signature means a fetch publish changed the retained snapshot's head composition on dev into a route shape the fixture does not seed or route. It has recurred: 2026-12-14 (cloud-cut-over records, fixed by seeding `cloud-docs/` pages) and 2026-12-16 (shared-docs page records).

Drift is caught before sync by three surfaces, and the PR-side check is blocking by design: every merge must leave master's harness compatible with the dev tip's data, so the next PR never inherits a broken combination.

- PR CI's `dev compatibility` job routes the dev tip's snapshot with the PR harness; any failure blocks the merge, and the error message attributes it against master's harness on the same bytes (PR-caused vs dev drift).
- The guides fetch lane itself is the write-side gate: `_assemble-guides.yml` runs `Pre-write real-asset replay canary` (the CD-WP6-8 canary over the promoted snapshot bytes) before the checkpoint artifact is created, so a fetch publish whose data the current harness cannot route fails the assemble job closed and never reaches dev. en-site guides publishes only; the focused suite measures roughly 70s locally, so budget one to two minutes on the runner.
- The scheduled replay workflow replays the aggregate against the dev tip daily (`replay-tests.yml` -> `dev_real_asset_replay`, 03:23 UTC), mirroring the drift on the dev side.

During a drift window all merges freeze until the harness fix lands on master. The fix PR passes this check (the fixed harness routes the drifted snapshot); the sync then carries it to dev and reopens the gate. Both failing messages name the remedy: a PR-attributable break is fixed in the PR, a drift is fixed by a harness PR on master.

Diagnosis recipe:

1. Reproduce locally with the failing bytes: copy the dev tip's `packages/docs-tooling/src/lark/meta/snapshots/guides-uat-last-success.json` over the checkout copy and run `pnpm test:replay:cloud-pages`.
2. Read the real-head routing canary in `replay-cloud-pages.test.js` (scenario CD-WP6-8) and its harness twin at the top of `runAllReplayScenarios` in `replay-cloud-pages.js`: both route a 30-record head window with production-parity shared-page availability (`pinnedSharedPages` over the fixture master seeded from the real checkout).
3. Fix the shape at the fixture/production-parity layer - never by weakening the zero-error assertion or hard-coding the failing records. If the new shape needs a routing lane the fixture cannot seed, end the canary at routing and leave the deeper stage to its owning suite, and record why in the scenario comment.
