---
title: "RefreshExternalCollectionJobInfo | Rust"
slug: /rust/rust/Management-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "由 `list_refresh_external_collection_jobs()` 和 `get_refresh_external_collection_progress()` 返回的外部 Collection 刷新任务的信息。 | Rust"
type: origin
token: shared-Management-RefreshExternalCollectionJobInfo
displayed_sidebar: rustSidebar

---

# RefreshExternalCollectionJobInfo

由 `list_refresh_external_collection_jobs()` 和 `get_refresh_external_collection_progress()` 返回的外部 Collection 刷新任务的信息。

**方法：**

<NextChannel action="exclude">

- `get_job_id()`（i64）-

    刷新任务的标识符。

- `get_collection_name()`（&str）-

    正在刷新的 Collection 的名称。

- `get_state()`（RefreshExternalCollectionStateCode）-

    刷新任务的当前状态。请参见 [RefreshExternalCollectionStateCode](./Management-RefreshExternalCollectionStateCode)。

- `get_progress()`（i32）-

    刷新进度，以百分比表示（0 到 100）。

- `get_reason()`（&str）-

    刷新任务的失败原因，任务尚未失败时为空。

- `get_external_source()`（&str）-

    外部数据源，例如 S3 路径。

- `get_external_spec()`（&str）-

    服务器报告的详细外部规格。

- `get_start_time()`（u64）-

    刷新任务的开始时间戳。

- `get_end_time()`（u64）-

    刷新任务的结束时间戳。

</NextChannel>

<NextChannel action="include">

- `get_job_id()` (*i64*)

    刷新任务的标识符。

- `get_collection_name()` (*&str*)

    正在刷新的 Collection 的名称。

- `get_state()` (*RefreshExternalCollectionStateCode*)

    刷新任务的当前状态。请参见 [RefreshExternalCollectionStateCode](./Management-RefreshExternalCollectionStateCode)。

- `get_progress()` (*i32*)

    刷新进度，以百分比表示（0 到 100）。

- `get_reason()` (*&str*)

    刷新任务的失败原因，任务尚未失败时为空。

- `get_external_source()` (*&str*)

    外部数据源，例如 S3 路径。

- `get_external_spec()` (*&str*)

    服务器报告的详细外部规格。

- `get_start_time()` (*u64*)

    刷新任务的开始时间戳。

- `get_end_time()` (*u64*)

    刷新任务的结束时间戳。

</NextChannel>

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
