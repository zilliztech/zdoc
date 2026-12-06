---
title: "get_restore_snapshot_state() | Rust"
slug: /rust/rust/Snapshots-get_restore_snapshot_state
sidebar_label: "get_restore_snapshot_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "检索恢复快照作业的状态和进度。 | Rust"
type: origin
token: shared-Snapshots-get_restore_snapshot_state
displayed_sidebar: rustSidebar

---

# get_restore_snapshot_state()

检索恢复快照作业的状态和进度。

```rust
pub async fn get_restore_snapshot_state(&self, request: GetRestoreSnapshotStateRequest) -> Result<GetRestoreSnapshotStateResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetRestoreSnapshotStateRequest::builder()
    .job_id(job_id)
    .build()?;
```

**请求字段：**

- `job_id: i64`

    恢复作业的标识符，由 [RestoreSnapshot](./Snapshots-restore_snapshot) 返回。该值必须大于零。

**返回类型：**

*Result\<GetRestoreSnapshotStateResponse\>*

**返回：**

包含恢复作业信息的 **GetRestoreSnapshotStateResponse**。如果操作失败，则返回 `Error`。

```rust
GetRestoreSnapshotStateResponse
    job_info() // -> &RestoreSnapshotJobInfo
```

**方法：**

<NextChannel action="exclude">

- `job_info()` （*&RestoreSnapshotJobInfo*） -

    恢复作业信息。请参见 [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo)。

</NextChannel>

<NextChannel action="include">

- `job_info()` (*&RestoreSnapshotJobInfo*)

    恢复作业信息。请参见 [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo)。

</NextChannel>

## 示例\{#example}

```rust
let request = GetRestoreSnapshotStateRequest::builder()
    .job_id(job_id)
    .build()?;
let resp = client.get_restore_snapshot_state(request).await?;
println!("state: {:?}, progress: {}", resp.job_info().get_state(), resp.job_info().get_progress());
```
