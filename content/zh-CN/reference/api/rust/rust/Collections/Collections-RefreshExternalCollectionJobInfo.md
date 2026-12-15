---
title: "RefreshExternalCollectionJobInfo | Rust"
slug: /rust/rust/Collections-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "由 `list_refresh_external_collection_jobs()` 和 `get_refresh_external_collection_progress()` 返回的外部 Collection 刷新作业信息。 | Rust"
type: origin
token: shared-Collections-RefreshExternalCollectionJobInfo
displayed_sidebar: rustSidebar

---

# RefreshExternalCollectionJobInfo

由 `list_refresh_external_collection_jobs()` 和 `get_refresh_external_collection_progress()` 返回的外部 Collection 刷新作业信息。

**方法：**

- `get_job_id()` (*i64*)

    刷新作业标识符。

- `get_collection_name()` (*&str*)

    正在刷新的 Collection 名称。

- `get_state()` (*RefreshExternalCollectionStateCode*)

    刷新作业的当前状态。

    此枚举表示外部 Collection 刷新作业的状态。刷新作业会从 `InProgress` 转换到 `Completed` 或 `Failed`。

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

- `get_progress()` (*i32*)

    刷新进度百分比（0 到 100）。

- `get_reason()` (*&str*)

    刷新作业的失败原因；作业尚未失败时为空。

- `get_external_source()` (*&str*)

    外部数据源，例如 S3 路径。

- `get_external_spec()` (*&str*)

    服务器报告的详细外部规范。

- `get_start_time()` (*u64*)

    刷新作业的开始时间戳。

- `get_end_time()` (*u64*)

    刷新作业的结束时间戳。

## 示例\{#example}

```rust
use milvus::v2::prelude::*;

let request = ListRefreshExternalCollectionJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_refresh_external_collection_jobs(request).await?;
for job in resp.jobs() {
    println!("{}: {:?} ({}%)", job.get_collection_name(), job.get_state(), job.get_progress());
}
```
