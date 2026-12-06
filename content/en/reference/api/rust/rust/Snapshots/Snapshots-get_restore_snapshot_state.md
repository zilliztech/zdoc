---
title: "get_restore_snapshot_state() | Rust"
slug: /rust/rust/Snapshots-get_restore_snapshot_state
sidebar_label: "get_restore_snapshot_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Retrieves the state and progress of a restore-snapshot job. | Rust"
type: origin
token: shared-Snapshots-get_restore_snapshot_state
displayed_sidebar: rustSidebar

---

# get_restore_snapshot_state()

Retrieves the state and progress of a restore-snapshot job.

```rust
pub async fn get_restore_snapshot_state(&self, request: GetRestoreSnapshotStateRequest) -> Result<GetRestoreSnapshotStateResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = GetRestoreSnapshotStateRequest::builder()
    .job_id(job_id)
    .build()?;
```

**REQUEST FIELDS:**

- `job_id: i64`

    Identifier of the restore job, as returned by [RestoreSnapshot](./Snapshots-restore_snapshot). Must be greater than zero.

**RETURN TYPE:**

*Result\<GetRestoreSnapshotStateResponse\>*

**RETURNS:**

A **GetRestoreSnapshotStateResponse** containing the restore job information. Returns an `Error` if the operation fails.

```rust
GetRestoreSnapshotStateResponse
    job_info() // -> &RestoreSnapshotJobInfo
```

**METHODS:**

<NextChannel action="exclude">

- `job_info()` (*&RestoreSnapshotJobInfo*) -

    The restore job information. See [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo).

</NextChannel>

<NextChannel action="include">

- `job_info()` (*&RestoreSnapshotJobInfo*)

    The restore job information. See [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo).

</NextChannel>

## Example\{#example}

```rust
let request = GetRestoreSnapshotStateRequest::builder()
    .job_id(job_id)
    .build()?;
let resp = client.get_restore_snapshot_state(request).await?;
println!("state: {:?}, progress: {}", resp.job_info().get_state(), resp.job_info().get_progress());
```
