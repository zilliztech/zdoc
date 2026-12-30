# Observe dev publications

The **observe dev to release** workflow runs on protected master after a
tooling sync, Fetch or Translation publisher completes. It uses the shared
production queue for a short read-only check. It does not run a build, start
Translation, create a branch or deploy a site. Jenkins settings are unchanged.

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

The repository variable `RELEASE_SYNC_MODE` defaults to read-only observation.
Use `off` to skip new jobs or `observe` to resume. Other values fail closed.
After a pause, manually check the intervening source runs. No mode grants
write access.
