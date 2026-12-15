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

- `get_job_id()` (*i64*)

    恢复作业的标识符。

- `get_snapshot_name()` (*&str*)

    正在恢复的快照的名称。

- `get_database_name()` (*&str*)

    快照所属 Database 的名称。

- `get_collection_name()` (*&str*)

    正在恢复的 Collection 的名称。

- `get_state()` (*RestoreSnapshotStateCode*)

    恢复作业的当前状态。

    此枚举表示快照恢复作业的状态。

    ```rust
    pub enum RestoreSnapshotStateCode {
        Unknown,
        Pending,
        Executing,
        Completed,
        Failed,
    }
    ```

    **常量：**

    - **Unknown**

        恢复状态未知。这是默认值。

    - **Pending**

        恢复任务已创建，但尚未开始运行。

    - **Executing**

        恢复任务正在运行。

    - **Completed**

        恢复任务已成功完成。

    - **Failed**

        恢复任务失败。

- `get_progress()` (*i32*)

    恢复进度，以百分比表示（0 到 100）。

- `get_reason()` (*&str*)

    恢复作业的失败原因，作业尚未失败时为空。

- `get_start_time()` (*u64*)

    恢复作业的开始时间戳。

- `get_time_cost()` (*u64*)

    恢复作业的耗时。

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
