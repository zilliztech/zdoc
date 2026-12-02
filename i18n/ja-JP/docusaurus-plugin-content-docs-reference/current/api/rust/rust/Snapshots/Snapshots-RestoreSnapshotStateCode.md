---
title: "RestoreSnapshotStateCode | Rust"
slug: /rust/rust/Snapshots-RestoreSnapshotStateCode
sidebar_label: "RestoreSnapshotStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、スナップショット復元ジョブの状態を表します。 | Rust"
type: origin
token: shared-Snapshots-RestoreSnapshotStateCode
displayed_sidebar: rustSidebar

---

# RestoreSnapshotStateCode

この列挙型は、スナップショット復元ジョブの状態を表します。

```rust
pub enum RestoreSnapshotStateCode {
    Unknown,
    Pending,
    Executing,
    Completed,
    Failed,
}
```

**定数：**

- **Unknown**

    復元状態が不明です。これがデフォルトです。

- **Pending**

    復元タスクは作成されていますが、まだ実行を開始していません。

- **Executing**

    復元タスクは実行中です。

- **Completed**

    復元タスクは正常に完了しました。

- **Failed**

    復元タスクは失敗しました。

## 例\{#example}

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
