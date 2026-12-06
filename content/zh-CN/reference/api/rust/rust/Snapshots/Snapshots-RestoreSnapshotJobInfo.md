---
title: "RestoreSnapshotJobInfo | Rust"
slug: /rust/rust/Snapshots-RestoreSnapshotJobInfo
sidebar_label: "RestoreSnapshotJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "由 `list_restore_snapshot_jobs()` 和 `get_restore_snapshot_state()` 返回的快照恢复作业的信息。 | Rust"
type: origin
token: shared-Snapshots-RestoreSnapshotJobInfo
displayed_sidebar: rustSidebar

---

# RestoreSnapshotJobInfo

由 `list_restore_snapshot_jobs()` 和 `get_restore_snapshot_state()` 返回的快照恢复作业的信息。

**方法：**

<NextChannel action="exclude">

- `get_job_id()`（*i64*） -

    恢复作业的标识符。

- `get_snapshot_name()`（*&str*） -

    正在恢复的快照的名称。

- `get_database_name()`（*&str*） -

    快照所属 Database 的名称。

- `get_collection_name()`（*&str*） -

    正在恢复的 Collection 的名称。

- `get_state()`（*RestoreSnapshotStateCode*） -

    恢复作业的当前状态。请参见 [RestoreSnapshotStateCode](./Snapshots-RestoreSnapshotStateCode)。

- `get_progress()`（*i32*） -

    恢复进度，以百分比表示（0 到 100）。

- `get_reason()`（*&str*） -

    恢复作业的失败原因，作业尚未失败时为空。

- `get_start_time()`（*u64*） -

    恢复作业的开始时间戳。

- `get_time_cost()`（*u64*） -

    恢复作业的耗时。

</NextChannel>

<NextChannel action="include">

- `get_job_id()` (*i64*)

    恢复作业的标识符。

- `get_snapshot_name()` (*&str*)

    正在恢复的快照的名称。

- `get_database_name()` (*&str*)

    快照所属 Database 的名称。

- `get_collection_name()` (*&str*)

    正在恢复的 Collection 的名称。

- `get_state()` (*RestoreSnapshotStateCode*)

    恢复作业的当前状态。请参见 [RestoreSnapshotStateCode](./Snapshots-RestoreSnapshotStateCode)。

- `get_progress()` (*i32*)

    恢复进度，以百分比表示（0 到 100）。

- `get_reason()` (*&str*)

    恢复作业的失败原因，作业尚未失败时为空。

- `get_start_time()` (*u64*)

    恢复作业的开始时间戳。

- `get_time_cost()` (*u64*)

    恢复作业的耗时。

</NextChannel>

## 示例\{#example}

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
