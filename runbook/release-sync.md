# Observe dev publications

The **observe dev to release** workflow runs on protected master after a
tooling sync, Fetch or Translation publisher completes. The read-only observer and
optional release writer share the production queue. Neither job runs a site
build, starts Translation or deploys a site. Jenkins settings are unchanged.

## Read a decision

Open the Actions summary or download the 30-day
`release-observation-<run-id>-<attempt>` artifact. Its JSON records the source
runs, checked publications, baseline, proposed target and observed dev tip.
A failed check records the reason when the observer can run.

- **supplied-runs-only** means there was no release branch in the checkout.
  The oldest verified source base scopes this simulation. Earlier gaps are
  outside its scope. Do not use the simulation as bootstrap approval.
- **release** compares the supplied publications to the checked-out tracking
  ref for release. A later dev tip never substitutes for the verified target.
- **fast-forward** proposes the contiguous verified steps. **already-covered**
  has no new steps. **no-write** has no source writes or release baseline.
- **blocked** means evidence is missing, conflicting or unsupported. Inspect
  the source jobs and the last trusted commit before trying again. Do not
  retry a production writer to clear an unknown remote state.

A tooling merge without a Guides artifact needs explicit skipped upload
evidence. The observer checks the merged PR against the unique first-parent
merge and validated candidate. A missing artifact after a successful upload
blocks observation. A successful Guides-only publication needs its receipt
and already synchronized tooling. A skipped upload after a confirmed no-op
does not advance any branch.

The validated PR head can be the tooling merge itself or that merge followed
by one reconciliation commit. The observer checks the recorded master, dev
baseline and merge SHAs. The extra commit may only add or update the
localization inventory and the two Reference manifests listed in
[`RECONCILE_DERIVED_PATHS`](../scripts/docs-workflow/regenerate-sync-candidate.js).
Site validation must cover the final PR head, and the dev merge must have
the same tree. If these checks fail, inspect the candidate and the validation
run before replaying the interval.

## Replay a missing interval

In Actions, select **observe dev to release**, **Run workflow** and **master**.
Enter one to ten comma-separated original source run IDs without spaces.
Use the tooling sync run, Fetch run or Translation publisher. A Translation
producer, PR number or Git SHA cannot stand in for a publisher. Include every
writer across the interval. The observer deduplicates IDs and orders the
steps by commit ancestry. Use the [local rehearsal](../README.md#rehearse-a-release-branch-update-locally)
to check a longer interval or supply a trusted historical baseline.

Source evidence can expire sooner than the report. A report cannot replace
expired original evidence. Recovery publishers, reruns, incomplete Fetch
reconciliation evidence and unverified intervening writes require separate
investigation.

## Enable protected writes

Leave the repository variable `RELEASE_SYNC_MODE` unset or set to `observe`
until the gates below are verified. Unknown modes fail closed. Manual
dispatch defaults to `operation=observe` even when writes are enabled.
Reruns cannot write. Use a fresh dispatch to check a gap.

The observer has read permissions only. The separate `advance <sha>` job
uses the built-in `GITHUB_TOKEN` with Actions read, contents write and
statuses write. It needs no private key or personal token. Other workflows
can use the same GitHub Actions identity. The status rule reduces accidental
pushes, but it cannot grant exclusive access to this job. Review changes to
workflows with write permissions and restrict direct pushes operationally.

1. Protect `master`. Limit the `release-sync` environment to the exact
   `master` branch and exclude tags. Keep approvals outside the shared queue.
2. Configure two active repository branch rulesets targeting only
   `refs/heads/release`, with no exclusions or bypass actors. One must
   prevent deletion and non-fast-forward updates. The other must require
   `zdoc/release-ready` from GitHub Actions (integration ID `15368`) for
   **creation and updates**. Do not require a PR or restrict creation or
   updates to an App. Disable strict branch freshness and linear history
   requirements so verified dev merge commits remain eligible.
3. As an administrator, run the read-only audit from trusted master.

   ```sh
   node scripts/docs-workflow/release-sync-push.js --audit-rules
   ```

   Copy the full `id@timestamp` values from `check` and `guard` into the
   environment variables `RELEASE_CHECK_RULESET` and
   `RELEASE_GUARD_RULESET` respectively. The job token may lack visibility
   into bypass lists. Re-audit after every edit before updating the pins.
4. Before enabling writes, test the effective policy on an isolated GitHub
   fixture with the same permissions. Check that a missing or unrelated
   status blocks creation and updates, the job token can publish a status
   with the required source and push the verified SHA, and deletion and
   non-fast-forward updates remain blocked. Include commits changing
   workflow files. Local bare Git tests cannot establish these permissions.
   If any check fails, stay in observation mode and investigate.

### Initialize once

First confirm that creating or updating `release` cannot trigger an automatic
deployment through Jenkins or other integrations. Review history before
the supplied interval for unfinished writers, unverified repairs and
unexplained commits. Record the approver, source runs and exact dev SHA
outside the workflow. A supplied-runs-only report cannot verify earlier
history.

Set `RELEASE_SYNC_INITIAL_SHA` in the **environment** to the approved full
dev SHA. Set the **repository** variable `RELEASE_SYNC_MODE` to `initialize`.
On master, dispatch the workflow with `operation=initialize` and the verified
source run IDs ending at that SHA. Automatic events remain read-only during
initialization. An existing branch, mismatched SHA or missing evidence stops
creation. Check the write artifact and run the preflight below after the
workflow completes. Remove the initial SHA approval and switch to `observe`
until ready for the first advance.

### Advance and verify

Set the repository mode to `write` for automatic advancement. The observer
checks the existing release proof even for already-covered events. The
writer verifies the previous release again, the contiguous first-parent
interval, pinned rules and current master, dev and release refs. It marks
the verified target with `zdoc/release-ready`, rechecks refs and workflow
enablement, makes one ordinary push to `refs/heads/release` and reads back
the branch. The push receipt must show the expected creation or the exact
old and new SHA. An up-to-date response is ambiguous and stops the writer.
The selected commit can precede the current dev tip. For gaps,
first dispatch `observe` with the missing IDs and review the result, then
dispatch `write` with those IDs. Neither accepts a target SHA.

A ready status alone only records pre-push verification. Before an English
UAT build, compare the actual checked-out commit to the approved SHA and
run the following command **from trusted master** with Node, GitHub CLI
and read access to contents, Actions and commit statuses. Set
`BUILD_CHECKOUT` to the build directory and `EXPECTED_SHA` to the full SHA
approved for UAT.

```sh
set -eu
ACTUAL_SHA=$(git -C "$BUILD_CHECKOUT" rev-parse --verify HEAD)
test "$ACTUAL_SHA" = "$EXPECTED_SHA"
node scripts/docs-workflow/release-sync-push.js --verify-release "$ACTUAL_SHA"
```

Require exit code zero and build the same pinned commit. The command checks
the remote ref before and after verifying the status creator, original
successful workflow attempt on master and successful writer step in the
job named for that SHA. Missing history, a failed job or a moved branch
blocks the build. Retain its run ID, SHA, `release-` image tag and immutable
digest with the UAT record. After acceptance, production must reuse that
digest. Jenkins and the publish bot still require separate configuration
to select release and enforce this preflight.

### Verify a release build in English UAT

Use a trusted master checkout and the same read-only GitHub access as the
preflight. Obtain `EXPECTED_SHA` independently from the release owner's
approval. Pass `--jenkins-build "$NUMBER" --release-sha "$EXPECTED_SHA"` to
the [feature check](feature-release.md#check-the-candidate-after-deployment)
or the [Guides CLI](shared-guides-generation.md#operator-overrides). The
Jenkins reader checks the live release ref and successful writer again on
each read. A moved ref, unavailable GitHub history or changed writer stops
the check. Keep the archived evidence for investigation and obtain a new
approval for a different commit.

Configure the external systems before using this path.

1. **Jenkins** must pin the approved release commit, record the actual checkout
   and run the preflight above before building. Use a protected job and archive
   exactly one root `output.json`. Keep the existing job, build, stage and
   image fields. Add a `release_sync` object with `approved_sha` from the
   protected input, `checkout_sha` from the build checkout and numeric
   `run_id` from the successful verifier's `runId`. Both SHAs, `zdoc_sha`
   and `images.oversea.revision` must equal the approved 40-character SHA.
   Set `build_from_branch` to the string `"true"` and `release_source` to
   `branch:release@` followed by its first nine characters. Retain the
   existing `branch:dev@` format without `release_sync` for dev builds.
2. **Jenkins and Harbor** must retain the `release-` tag in `image_tag` and
   `images.oversea.source_image`. Select `oversea` and only the UAT environment.
   Require a successful `uat-en` stage and matching source and UAT deployment
   digests. The source reference needs an image name and the recorded tag.
   The optional UAT `deployment_image` may use a different repository or tag.
   Any explicit `@sha256` digest in either reference must match the recorded
   digest. Leave production unselected with a null deployment digest.
   Confirm the same immutable digest in Harbor and the live UAT rollout.
   A pinned archive alone cannot establish what is serving now.
3. **The publish bot** must preserve the approval, writer run, checkout,
   Jenkins identity and accepted digest. After separate approval, promote
   that digest through the existing production checks and compare the
   deployed digest. Never rebuild from a branch for this step.

These CLI checks do not change the hosted workflow, grant deployment
authority or verify the Chinese site. Test the external setup with a real
numbered build before enabling it. Keep dev evidence and release evidence
separate even when their commits match.

### Stop and recover

Set the repository mode to `off` to skip new observations. **For an emergency
stop, also disable the workflow in Actions**. Repository variables can
already be captured by queued runs. The writer checks the live workflow
state before marking the commit and again before pushing. A push already
in progress may finish. Leave the workflow disabled until queued and
running attempts have drained or been accounted for.

Inspect the remote ref, Actions summary and 30-day
`release-write-<run-id>-<attempt>` artifact for the actor, source IDs,
target, status ID and available remote readings. Treat a missing write
result, `REMOTE_STATE_UNKNOWN` or a branch without a successful matching
run as a stop. Reconcile that exact interval and resolve any evidence gap
before resuming. Never force-push, rewind or retry blindly. Restore
`observe` before re-enabling the workflow and check a fresh report.
