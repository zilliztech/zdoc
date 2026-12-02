---
title: "RefreshExternalCollectionStateCode | Rust"
slug: /rust/rust/Management-RefreshExternalCollectionStateCode
sidebar_label: "RefreshExternalCollectionStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举表示外部 Collection 刷新任务的状态。刷新任务会从 `InProgress` 转换为 `Completed` 或 `Failed`。 | Rust"
type: origin
token: shared-Management-RefreshExternalCollectionStateCode
displayed_sidebar: rustSidebar

---

# RefreshExternalCollectionStateCode

此枚举表示外部 Collection 刷新任务的状态。刷新任务会从 `InProgress` 转换为 `Completed` 或 `Failed`。

```rust
pub enum RefreshExternalCollectionStateCode {
    Unknown,
    Pending,
    InProgress,
    Completed,
    Failed,
}
```

**常量：**

- **Unknown**

    刷新状态未知。这是默认状态。

- **Pending**

    刷新任务已创建，但尚未开始运行。

- **InProgress**

    刷新任务正在运行。

- **Completed**

    刷新任务已成功完成。

- **Failed**

    刷新任务失败。

## 示例\{#example}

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
