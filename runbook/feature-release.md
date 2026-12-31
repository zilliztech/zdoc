# Review a single English Cloud Guides feature

Keep the [release channels](release-channel-gating.md) for the two reader views.
A declaration in `releases/features/<id>.yaml` controls which feature blocks appear in those views.
One declaration can affect several pages and both Cloud and BYOC.
This pilot supports declarations with exactly `sites: [en]` and one additive body
block per affected page. It stops for TOC bindings, including `retired_by`,
successor chains, removals, replacements and features without visible targets.
Use manual review for those cases.

Run `pnpm --silent docs-tooling feature-release` in a trusted tooling checkout with the exact Git objects available locally.
Keep the candidate as Git objects. Never run its scripts, read its configuration as operator policy or load its credentials.
Use a GitHub CLI session with read access to the upstream PR, Actions run and artifact.
The `feature-release` commands are read-only. A separate opt-in helper
writes a reservation to a private directory. None of these commands triggers
Jenkins, merges a PR or publishes content.

## Prepare a change and check the review

Set `PATCH_FILE` to an unused private temporary file, `BASE` to the full protected master commit, `HEAD_SHA` to the full proposed commit,
`FEATURE` to the feature ID and `PR` to the upstream PR number.

```bash
pnpm --silent docs-tooling feature-release plan --base "$BASE" --feature "$FEATURE" --to current --patch > "$PATCH_FILE"
git apply --check "$PATCH_FILE"
pnpm --silent docs-tooling feature-release compare --base "$BASE" --head "$HEAD_SHA"
pnpm --silent docs-tooling feature-release review --pr "$PR"
```

Use a clean checkout at the base for the patch check. Omit `--patch` for a JSON plan.
Review the patch in a separate master PR. Keep the normal branch protections and required CI.
Only a plain top-level stage change in one declaration qualifies for the single-feature path.
The comparison also reports direct additions to current, previews, edits, withdrawals,
deletions and unambiguous ID renames. Ambiguous renames appear as deletions and additions.
Route other changes through manual review. A comparison alone cannot verify approval.

Set `ZDOC_FEATURE_LEAD_IDS` in the trusted operator environment to comma-separated GitHub
numeric user IDs for documentation leads. The review check reads all review pages twice.
It requires an open, non-draft PR against the current protected master and an independent
lead approval for the exact head. A change request, dismissed or stale approval, moving
base or missing reviewer policy must be resolved before proceeding. Recheck after every
change. Keep the human decision separate from deployment verification.

## Rehearse an English UAT event

Set `RUN` to the successful Git-based Guides publication run and `STAGE` to the
published stage (`next` or `current`). `CLAIMS` names a JSON array of previously claimed
`site:full-result-sha` keys. Use `[]` only for an empty rehearsal ledger.

```bash
pnpm --silent docs-tooling feature-release event --run "$RUN" --feature "$FEATURE" --stage "$STAGE" --claims "$CLAIMS"
```

The tool authenticates the sync run, job and retained ZIP, checks Git ancestry and
published English outputs, and reads the branch tips again. Each source reference
must match its Cloud publication record, page receipt and every target file.
For a publication with separate English and Chinese commits, the English commit
proves the content and the final result SHA identifies the deployable revision.
A duplicate key, changed branch or unverifiable receipt stops the rehearsal.

`would-request-english-uat` is a simulation. The tool never updates the ledger.
Use the existing manual Jenkins procedure when authorized.

## Reserve one English UAT request

Use this separate helper only on a trusted internal runner or in an isolated
rehearsal. It records one reservation on disk. It has no Jenkins client, cannot
enqueue a build and never sends approval. Keep scheduled dispatch disabled
until the release team has authorized the integration.

- Use a trusted checkout at `TOOLING`. Run in the trusted Git repository with
  the exact objects for the publication. The repository can be bare.
- Prepare `LEDGER` as an existing, canonical absolute directory outside both
  checkouts. The runner must own it with mode `0700` on durable storage that
  supports exclusive file creation and file and directory sync. Every runner
  for this site must see the same ledger. Keep the parent path trusted and
  stable. A per-build workspace cannot prevent duplicates across runs.
- Supply `CLAIMS` as the trusted snapshot of any existing reservations, including
  manual requests outside the ledger. Reconcile those before enabling the job.
  Use a separate empty directory and `[]` for an isolated rehearsal only.

```bash
node "$TOOLING/scripts/docs-workflow/feature-uat/claim.js" \
  --run "$RUN" --feature "$FEATURE" --stage "$STAGE" \
  --claims "$CLAIMS" --ledger "$LEDGER"
```

The tool runs the authenticated `event` check, reserves `en:<final-result-sha>`
exclusively, then repeats the check. It emits `claimed` with the full SHA only
when both checks agree. All features in the same site image share the reservation.
Check each feature's pages separately. A hold exits 2. Errors exit 1. Never use
a previous command's output as permission to enqueue a job.

If a reservation already exists, the process stops or the branch changes,
keep the file even if empty. Check the queue, build and actual deployment with
the release owner before deciding how to recover. Never expire a reservation
on a timer. If storage is lost, suspend requests until reconciled.

An authorized dispatcher would still need to serialize deployments including
rollbacks, verify the expected full revision before enqueue and again before
deployment, and restrict the target to English UAT. If a moving branch cannot
be pinned or verified, keep manual deployment. Never pass PR scripts or
candidate-supplied command lines to a privileged runner.

## Check the candidate after deployment

```bash
pnpm --silent docs-tooling feature-release uat --run "$RUN" --feature "$FEATURE" --stage "$STAGE" --views "$VIEWS"
```

Omit `--views` to inspect the required targets. Use one trusted read path.

- With `GUIDES_UAT_BOT_ID` set by the operator, the default check reads the latest
  English UAT deployment and status from the dedicated GitHub deployment publisher.
- `--jenkins-build NUMBER` reads a dev rebuild with the read-only Jenkins
  preview configuration. For a [verified release rebuild](release-sync.md#verify-a-release-build-in-english-uat),
  add `--release-sha "$EXPECTED_SHA"` to both checks. The approved SHA must
  match the publication candidate. The existing master and dev tip checks
  still apply.
- `--uat-build vdc-jenkins/english-uat/NUMBER` reads the protected release evidence
  mount. Keep the checkout and the directory containing observations separate from that mount.

A pinned build can be historical. The latter two paths always hold for independent
confirmation of the current deployment in Jenkins. If there is no trusted reader,
keep the manual UAT check. Never supply credentials or build archives as page observations.

`VIEWS` names a JSON file with the following fields. The two rows illustrate one
page and manual. Replace the sample identities with observed values and include
both views of **every** target returned by the command.

```json
{
  "feature": "sample",
  "stage": "next",
  "sourceSha": "1111111111111111111111111111111111111111",
  "buildNumber": "42",
  "builtDigest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "deployedDigest": "sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "checks": [
    {"page": "sample-page", "manual": "guides", "view": "next", "expected": 1, "observed": 1},
    {"page": "sample-page", "manual": "guides", "view": "current", "expected": 0, "observed": 0}
  ]
}
```

Count a distinctive marker in the new text on the rendered page. Use exactly
one occurrence where visible and zero where hidden. Verify links and
layout manually. A preview marker appears only in next. After promotion it appears
in both views. An excluded manual must show zero in both. Observations must agree
with the selected build, digest, feature and computed visibility. They cannot prove
that a deployment occurred. Keep this check to English Cloud body changes with
distinctive visible markers. Review navigation, assets and other sites separately.

## Collect page observations

Run the trusted `uat` check without `--views` first and save its JSON to
`REQUEST`. A ready-to-measure request exits 2 with only `page-checks-required`.
Read the reasons before proceeding. A missing record, changed commit, old image
or any other unresolved issue stops collection. The pinned diagnostic below
is the only exception.

Give the isolated browser runner the request and `MARKERS`, a JSON object with
one distinctive, visible phrase for each target page. For the StructArray pilot:

```json
{
  "external-collection-limits": "If the source collection has StructArray fields",
  "use-collection-from-a-dedicated-cluster-as-data-source": "If the source collection has StructArray fields"
}
```

Use a runner with the pinned Playwright Chromium installed, no credentials or
persistent browser profile, and network access limited to the two approved
origins. Provide `CURRENT_ORIGIN` and `NEXT_ORIGIN` as distinct HTTPS origins
with no trailing slash. Both must serve **the same candidate** in their
respective channels. Do not point the current view at the existing production
site. For an isolated rehearsal, two `http://127.0.0.1` origins on different
ports can serve a local build. Use a fresh output path for each measurement.

```bash
node "$TOOLING/scripts/docs-workflow/feature-uat/observe.js" \
  --request "$REQUEST" --markers "$MARKERS" \
  --current "$CURRENT_ORIGIN" --next "$NEXT_ORIGIN" > "$VIEWS"
```

The collector verifies the initial HTTP document and the hydrated English article, including
the URL, canonical path, Docusaurus document ID, manual and runtime channel
(`current` or `next`, matching `deploy/runtime/40-zdoc-env.sh`). It expects the
last segment of the document ID to match the page slug. The initial document
and hydrated page must contain body text. Choose phrases in the visible Markdown
body, outside the title, breadcrumbs and footer. The collector folds whitespace
before counting literal matches.
Review custom routes, dynamic content, links and layout manually.
A mismatch exits 2 and preserves the observed counts. An invalid request or
browser failure exits 1. Exit 0 means the counts matched.

For a **diagnostic** on a pinned Jenkins build or historical archive, the first
check must report exactly `confirm-current-build-in-jenkins` and
`page-checks-required`. Add `--pinned-build "$NUMBER"` to the collector with
the same build number. Even a match exits 2. Verify the current deployment
independently with the release owner. For release builds the collector
copies `deployment.release` into `VIEWS` as `release`. Keep the writer run ID,
image tag and archive hash unchanged. Collect fresh views for a new build.

Return only the observations to the trusted runner. Repeat the original `uat`
command with `--views "$VIEWS"` and the same evidence source. Never accept
a browser report as deployment evidence. If the environment could have changed
during collection, discard the observations and repeat under a deployment lock
or use a release system that can verify an unchanged rollout identity.

## Interpret the result and withdraw safely

For `feature-release`, exit 1 indicates invalid or unverifiable inputs. Exit 2 means `hold`.
Stop in both cases and inspect the reason. Exit 0 reports a plan, a comparison,
a simulated request or `manual-confirmation-required`. No result grants production approval.

After a stage change, wait for a fresh publication and a fresh English UAT check.
An earlier next build cannot stand in for a current candidate. Any separately
approved production rollout must use the exact image verified for that candidate.
To withdraw the feature, run the same plan with `--to next` against the new base,
then repeat review, publication and UAT checks. Retain all other features and
follow the existing production rollback procedure for a deployed incident.

## Audit English hotfixes and channel syntax

Run the read-only audit with two full local commit IDs. Use the merge base of
the change as `BASE` and the proposed commit as `HEAD_SHA`. The base must be an
ancestor of the head. For a snapshot, pass the same commit twice.

```bash
pnpm --silent docs-tooling feature-release audit --base "$BASE" --head "$HEAD_SHA"
pnpm --silent docs-tooling feature-release audit --base "$HEAD_SHA" --head "$HEAD_SHA" --inventory-only
```

- `inventory.pagesScanned` counts English Cloud Guides sources. `inventory.pages`
  lists only pages with Feature blocks, active NextChannel markup or effective
  fenced-code directives. The surface list describes page context for review.
  Confirm ownership with the author before moving any existing markup.
- `inventory.navigation` lists explicit English Guides TOC bindings separately.
  A page-level channel can remain useful after the body uses Feature blocks.
- `hotfix.warnings` identifies the file, source line, section anchor and pending
  feature IDs to check. For `current-only`, review the named pending text for a
  matching correction. If A is already current, edits to its `Next` branch may
  require a change to a pending successor B. For `ambiguous`, compare the
  affected blocks manually. Copies, moves and competing edits can change which
  text belongs together. A change on both sides still needs human review.

Warnings are advisory and exit 0. The inventory-only form sets `hotfix.checked`
to `false`. A nonzero exit means the audit could not read or validate its inputs.
Resolve that error before relying on the inventory. The audit never edits
content, removes declarations, posts a review or permits a release.
