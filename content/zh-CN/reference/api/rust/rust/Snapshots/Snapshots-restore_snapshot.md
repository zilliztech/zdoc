---
title: "restore_snapshot() | Rust"
slug: /rust/rust/Snapshots-restore_snapshot
sidebar_label: "restore_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "将快照恢复到新的 Collection。 | Rust"
type: origin
token: shared-Snapshots-restore_snapshot
displayed_sidebar: rustSidebar

---

# restore_snapshot()

将快照恢复到新的 Collection。

```rust
pub async fn restore_snapshot(&self, request: RestoreSnapshotRequest) -> Result<RestoreSnapshotResponse>
```

目标 Collection 必须尚不存在。返回的任务 ID 可通过 [GetRestoreSnapshotState](./Snapshots-get_restore_snapshot_state) 跟踪异步恢复。

## 请求语法\{#request-syntax}

```rust
let request = RestoreSnapshotRequest::builder()
    .snapshot_name("snapshot_1")
    .source_collection_name("books")
    .target_collection_name("books_restored")
    .build()?;
```

**请求字段：**

- `snapshot_name: String`

    要恢复的快照的名称。必填。

- `source_database_name: Option<String>`

    拥有源 Collection 的 Database 的名称；为空时使用默认 Database。

- `source_collection_name: String`

    该快照所来自的 Collection 的名称。必填。

- `target_database_name: Option<String>`

    用于创建恢复后 Collection 的 Database 的名称；为空时使用默认 Database。

- `target_collection_name: String`

    要创建的新 Collection 的名称。必须尚不存在。必填。

**返回类型：**

*Result\<RestoreSnapshotResponse\>*

**返回：**

包含恢复任务 ID 的 **RestoreSnapshotResponse**。如果操作失败，则返回 `Error`。

```rust
RestoreSnapshotResponse
    job_id() // -> i64
```

**方法：**

<NextChannel action="exclude">

- `job_id()` （*i64*） -

    恢复任务的 ID。

</NextChannel>

<NextChannel action="include">

- `job_id()` (*i64*)

    恢复任务的 ID。

</NextChannel>

## 示例\{#example}

```rust
let request = RestoreSnapshotRequest::builder()
    .snapshot_name("snapshot_1")
    .source_collection_name("books")
    .target_collection_name("books_restored")
    .build()?;
let resp = client.restore_snapshot(request).await?;
println!("job_id: {}", resp.job_id());
```
