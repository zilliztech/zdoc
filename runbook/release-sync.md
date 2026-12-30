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
until observation agrees with real publications. Use `off` to skip new jobs.
Unknown modes fail closed. Manual dispatch defaults to `operation=observe`
even when writes are enabled. Use a new dispatch to check a gap. Reruns
cannot write.

### Prepare access outside the queue

1. Verify that Jenkins and any GitHub integrations will not trigger a
   deployment when `release` is created or updated. Confirm the initial
   source runs and the exact final dev SHA. Check that no unfinished writer,
   unverified repair or unexplained commit is included. Record approval
   separately. A report scoped to the supplied runs cannot prove those facts.
2. Install a dedicated GitHub App on this repository only. Grant Contents
   write, Workflows write for commits changing Actions files, Variables
   read for the live switches, and the implicit Metadata read. The token
   inherits the App permissions. Do not use a general-purpose installation.
   Test the same controls in isolation before enabling writes here.
3. Create two active repository branch rulesets matching only
   `refs/heads/release`, with no exclusions. Group creation and update
   restrictions together. Only this App may bypass them, in Always mode.
   Group deletion and non-fast-forward restrictions separately, with an
   empty bypass list. Never exempt the App from these safety rules.
   Existing dev merge commits require non-linear history.
4. With maintainer access, audit both rulesets using the numeric App ID.
   Repeat after changes. The live job checks effective rule IDs, types and last update times.
   Only a maintainer can independently audit the bypass lists.

   ```sh
   node scripts/docs-workflow/release-sync-push.js --audit-rules "$RELEASE_APP_ID"
   ```

5. Configure the `release-sync` Actions environment for the exact master
   branch only, with no tag access. Keep approvals outside the production
   queue. Store the App private key only as the environment secret
   `RELEASE_APP_PRIVATE_KEY`. Set `RELEASE_APP_CLIENT_ID` and the audited
   `RELEASE_WRITER_RULESET` and `RELEASE_GUARD_RULESET` environment variables
   from the client ID and the command's `writer` and `guard` fields.
   Copy each full `id@timestamp` value. Edits require a new audit before
   writes can resume.
   Verify other workflows and Jenkins cannot write to the branch.

### Initialize once

Set repository variable `RELEASE_SYNC_INITIAL_SHA` to the approved full dev
SHA. Set the **repository** variable `RELEASE_SYNC_MODE` to `initialize`.
On master, dispatch the workflow with `operation=initialize` and the verified
source run IDs ending at that SHA. Automatic events remain read-only during
initialization. An existing branch, mismatched SHA or missing evidence stops
creation. Verify the `release-write-<run-id>-<attempt>` artifact and check
the remote branch independently. Remove the initial SHA approval and switch
to `observe` until ready for the first advance.

### Advance and recover

Set the repository mode to `write` for automatic advancement. The observer
must prove a complete interval from the existing release branch. The
separate writer receives only the verified interval, checks the first-parent
chain, rulesets, live master, dev, release and repository switch, then makes
one ordinary push to `refs/heads/release`. The selected commit can precede
the current dev tip. Already covered events skip the writer. An absent
branch blocks advancement. For a gap, first dispatch `observe` with all
missing source IDs, then dispatch `write` with the same IDs after reviewing
the decision. Neither operation accepts a target SHA.

The write summary and 30-day artifact include the actor, source IDs, expected
commits, decision, timestamp and available remote readings. If a push or
read-back is uncertain, treat a missing write result or `REMOTE_STATE_UNKNOWN`
as a stop. Set mode to `off`, inspect the remote and audit trail, reconcile
the exact interval, and only then re-enable observation. Never force-push,
rewind or retry a writer blindly. An in-flight push can finish after the
switch changes.

Keep Jenkins on its existing settings through the first verified advance.
For English UAT, confirm the selected branch, actual checkout SHA,
`release-` image tag and immutable digest. Verify production selection
against the same successful UAT record without deploying. The publish bot
currently selects dev for UAT. Switching that caller is a separate change.
