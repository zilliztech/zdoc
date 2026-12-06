---
title: "RestoreSnapshotJobInfo | Rust"
slug: /rust/rust/Snapshots-RestoreSnapshotJobInfo
sidebar_label: "RestoreSnapshotJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Information of a snapshot restore job, as returned by `list_restore_snapshot_jobs()` and `get_restore_snapshot_state()`. | Rust"
type: origin
token: shared-Snapshots-RestoreSnapshotJobInfo
displayed_sidebar: rustSidebar

---

# RestoreSnapshotJobInfo

Information of a snapshot restore job, as returned by `list_restore_snapshot_jobs()` and `get_restore_snapshot_state()`.

**METHODS:**

<NextChannel action="exclude">

- `get_job_id()` (*i64*) -

    The restore job identifier.

- `get_snapshot_name()` (*&str*) -

    The name of the snapshot being restored.

- `get_database_name()` (*&str*) -

    The name of the database the snapshot belongs to.

- `get_collection_name()` (*&str*) -

    The name of the collection being restored.

- `get_state()` (*RestoreSnapshotStateCode*) -

    The current state of the restore job. See [RestoreSnapshotStateCode](./Snapshots-RestoreSnapshotStateCode).

- `get_progress()` (*i32*) -

    The restore progress in percent (0 to 100).

- `get_reason()` (*&str*) -

    The failure reason of the restore job, empty when the job has not failed.

- `get_start_time()` (*u64*) -

    The start timestamp of the restore job.

- `get_time_cost()` (*u64*) -

    The elapsed time of the restore job.

</NextChannel>

<NextChannel action="include">

- `get_job_id()` (*i64*)

    The restore job identifier.

- `get_snapshot_name()` (*&str*)

    The name of the snapshot being restored.

- `get_database_name()` (*&str*)

    The name of the database the snapshot belongs to.

- `get_collection_name()` (*&str*)

    The name of the collection being restored.

- `get_state()` (*RestoreSnapshotStateCode*)

    The current state of the restore job. See [RestoreSnapshotStateCode](./Snapshots-RestoreSnapshotStateCode).

- `get_progress()` (*i32*)

    The restore progress in percent (0 to 100).

- `get_reason()` (*&str*)

    The failure reason of the restore job, empty when the job has not failed.

- `get_start_time()` (*u64*)

    The start timestamp of the restore job.

- `get_time_cost()` (*u64*)

    The elapsed time of the restore job.

</NextChannel>

## Example\{#example}

```rust
use milvus::v2::prelude::*;

let request = ListRestoreSnapshotJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_restore_snapshot_jobs(request).await?;
for job in resp.jobs() {
    println!("{}: {:?}", job.get_snapshot_name(), job.get_state());
}
```
