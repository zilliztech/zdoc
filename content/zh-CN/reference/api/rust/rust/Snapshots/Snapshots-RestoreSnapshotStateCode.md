---
title: "RestoreSnapshotStateCode | Rust"
slug: /rust/rust/Snapshots-RestoreSnapshotStateCode
sidebar_label: "RestoreSnapshotStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举表示快照恢复任务的状态。 | Rust"
type: origin
token: shared-Snapshots-RestoreSnapshotStateCode
displayed_sidebar: rustSidebar

---

# RestoreSnapshotStateCode

此枚举表示快照恢复任务的状态。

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

## 示例\{#example}

```rust
use milvus::v2::prelude::*;

let request = GetRestoreSnapshotStateRequest::builder()
    .job_id(job_id)
    .build()?;
let resp = client.get_restore_snapshot_state(request).await?;
match resp.job_info().get_state() {
    RestoreSnapshotStateCode::Completed => println!("restore completed"),
    RestoreSnapshotStateCode::Failed => println!("restore failed: {}", resp.job_info().get_reason()),
    _ => println!("restore in progress"),
}
```
