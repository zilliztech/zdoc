---
title: "list_restore_snapshot_jobs() | Rust"
slug: /rust/rust/Snapshots-list_restore_snapshot_jobs
sidebar_label: "list_restore_snapshot_jobs()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出 Collection 的恢复快照作业；省略 Collection 名称时，则列出整个 Database 的恢复快照作业。 | Rust"
type: origin
token: shared-Snapshots-list_restore_snapshot_jobs
displayed_sidebar: rustSidebar

---

# list_restore_snapshot_jobs()

列出 Collection 的恢复快照作业；省略 Collection 名称时，则列出整个 Database 的恢复快照作业。

```rust
pub async fn list_restore_snapshot_jobs(&self, request: ListRestoreSnapshotJobsRequest) -> Result<ListRestoreSnapshotJobsResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListRestoreSnapshotJobsRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要列出恢复作业的 Collection 的名称。为空时，将返回 Database 中所有 Collection 的恢复作业。

**返回类型：**

*Result\<ListRestoreSnapshotJobsResponse\>*

**返回：**

**ListRestoreSnapshotJobsResponse** 包含恢复作业。如果操作失败，则返回 `Error`。

```rust
ListRestoreSnapshotJobsResponse
    jobs() // -> &[RestoreSnapshotJobInfo]
```

**方法：**

<NextChannel action="exclude">

- `jobs()` （*&[RestoreSnapshotJobInfo]*） -

    恢复作业。请参见 [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo)。

</NextChannel>

<NextChannel action="include">

- `jobs()` (*&[RestoreSnapshotJobInfo]*)

    恢复作业。请参见 [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo)。

</NextChannel>

## 示例\{#example}

```rust
let request = ListRestoreSnapshotJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_restore_snapshot_jobs(request).await?;
for job in resp.jobs() {
    println!("job {}: {:?}", job.get_job_id(), job.get_state());
}
```
