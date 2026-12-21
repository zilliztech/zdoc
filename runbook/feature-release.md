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
All commands below are read-only apart from shell redirection to a local file.
They neither trigger Jenkins nor merge, publish or release content.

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
A future internal dispatcher must atomically claim the key in durable storage and
recheck freshness before triggering a job. Leave automatic triggering off during
this pilot. Use the existing manual Jenkins procedure when authorized.

## Check the candidate after deployment

```bash
pnpm --silent docs-tooling feature-release uat --run "$RUN" --feature "$FEATURE" --stage "$STAGE" --views "$VIEWS"
```

Omit `--views` to inspect the required targets. Use one trusted read path.

- With `GUIDES_UAT_BOT_ID` set by the operator, the default check reads the latest
  English UAT deployment and status from the dedicated GitHub deployment publisher.
- `--jenkins-build NUMBER` uses the existing read-only Jenkins preview configuration.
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

## Interpret the result and withdraw safely

Exit 1 indicates invalid or unverifiable inputs. Exit 2 means `hold`.
Stop in both cases and inspect the reason. Exit 0 reports a plan, a comparison,
a simulated request or `manual-confirmation-required`. No result grants production approval.

After a stage change, wait for a fresh publication and a fresh English UAT check.
An earlier next build cannot stand in for a current candidate. Any separately
approved production rollout must use the exact image verified for that candidate.
To withdraw the feature, run the same plan with `--to next` against the new base,
then repeat review, publication and UAT checks. Retain all other features and
follow the existing production rollback procedure for a deployed incident.
