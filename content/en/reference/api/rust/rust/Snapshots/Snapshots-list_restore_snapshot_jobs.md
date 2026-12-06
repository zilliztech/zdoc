---
title: "list_restore_snapshot_jobs() | Rust"
slug: /rust/rust/Snapshots-list_restore_snapshot_jobs
sidebar_label: "list_restore_snapshot_jobs()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists restore-snapshot jobs for a collection, or for the whole database when the collection name is omitted. | Rust"
type: origin
token: shared-Snapshots-list_restore_snapshot_jobs
displayed_sidebar: rustSidebar

---

# list_restore_snapshot_jobs()

Lists restore-snapshot jobs for a collection, or for the whole database when the collection name is omitted.

```rust
pub async fn list_restore_snapshot_jobs(&self, request: ListRestoreSnapshotJobsRequest) -> Result<ListRestoreSnapshotJobsResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = ListRestoreSnapshotJobsRequest::builder()
    .collection_name("books")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection whose restore jobs are listed. When empty, restore jobs of all collections in the database are returned.

**RETURN TYPE:**

*Result\<ListRestoreSnapshotJobsResponse\>*

**RETURNS:**

A **ListRestoreSnapshotJobsResponse** containing the restore jobs. Returns an `Error` if the operation fails.

```rust
ListRestoreSnapshotJobsResponse
    jobs() // -> &[RestoreSnapshotJobInfo]
```

**METHODS:**

<NextChannel action="exclude">

- `jobs()` (*&[RestoreSnapshotJobInfo]*) -

    The restore jobs. See [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo).

</NextChannel>

<NextChannel action="include">

- `jobs()` (*&[RestoreSnapshotJobInfo]*)

    The restore jobs. See [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo).

</NextChannel>

## Example\{#example}

```rust
let request = ListRestoreSnapshotJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_restore_snapshot_jobs(request).await?;
for job in resp.jobs() {
    println!("job {}: {:?}", job.get_job_id(), job.get_state());
}
```
