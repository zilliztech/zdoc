---
title: "RefreshExternalCollectionStateCode | Rust"
slug: /rust/rust/Management-RefreshExternalCollectionStateCode
sidebar_label: "RefreshExternalCollectionStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、外部コレクション更新ジョブの状態を表します。更新ジョブは `InProgress` から `Completed` または `Failed` に遷移します。 | Rust"
type: origin
token: shared-Management-RefreshExternalCollectionStateCode
displayed_sidebar: rustSidebar

---

# RefreshExternalCollectionStateCode

この列挙型は、外部コレクション更新ジョブの状態を表します。更新ジョブは `InProgress` から `Completed` または `Failed` に遷移します。

```rust
pub enum RefreshExternalCollectionStateCode {
    Unknown,
    Pending,
    InProgress,
    Completed,
    Failed,
}
```

**定数：**

- **Unknown**

    更新状態は不明です。これがデフォルトです。

- **Pending**

    更新タスクは作成されていますが、実行はまだ開始されていません。

- **InProgress**

    更新タスクは実行中です。

- **Completed**

    更新タスクは正常に完了しました。

- **Failed**

    更新タスクは失敗しました。

## 例\{#example}

```rust
use milvus::v2::prelude::*;

let request = GetRefreshExternalCollectionProgressRequest::builder()
    .job_id(job_id)
    .build()?;
let resp = client.get_refresh_external_collection_progress(request).await?;
match resp.job_info().get_state() {
    RefreshExternalCollectionStateCode::Completed => println!("refresh completed"),
    RefreshExternalCollectionStateCode::Failed => println!("refresh failed: {}", resp.job_info().get_reason()),
    _ => println!("refresh in progress"),
}
```
