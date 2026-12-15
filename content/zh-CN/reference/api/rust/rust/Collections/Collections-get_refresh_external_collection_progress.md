---
title: "get_refresh_external_collection_progress() | Rust"
slug: /rust/rust/Collections-get_refresh_external_collection_progress
sidebar_label: "get_refresh_external_collection_progress()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "获取外部 Collection 刷新作业的状态和进度。 | Rust"
type: origin
token: shared-Collections-get_refresh_external_collection_progress
displayed_sidebar: rustSidebar

---

# get_refresh_external_collection_progress()

获取外部 Collection 刷新作业的状态和进度。

```rust
pub async fn get_refresh_external_collection_progress(&self, request: GetRefreshExternalCollectionProgressRequest) -> Result<GetRefreshExternalCollectionProgressResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetRefreshExternalCollectionProgressRequest::builder()
    .job_id(job_id)
    .build()?;
```

**请求字段：**

- `job_id: i64`

    刷新作业的标识符，由 [RefreshExternalCollection](./Collections-refresh_external_collection) 返回。必须大于零。

**返回类型：**

*Result\<GetRefreshExternalCollectionProgressResponse\>*

**返回：**

一个包含刷新作业信息的 **GetRefreshExternalCollectionProgressResponse**。如果操作失败，则返回 `Error`。

```rust
GetRefreshExternalCollectionProgressResponse
    job_info() // -> &RefreshExternalCollectionJobInfo
```

**方法：**

- `job_info()` (*&RefreshExternalCollectionJobInfo*)

    刷新作业信息。请参见 [RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo)。

## 示例\{#example}

```rust
let request = GetRefreshExternalCollectionProgressRequest::builder()
    .job_id(job_id)
    .build()?;
let resp = client.get_refresh_external_collection_progress(request).await?;
println!("state: {:?}", resp.job_info().get_state());
```
