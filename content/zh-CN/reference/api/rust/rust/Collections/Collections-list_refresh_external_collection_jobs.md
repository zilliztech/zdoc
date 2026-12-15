---
title: "list_refresh_external_collection_jobs() | Rust"
slug: /rust/rust/Collections-list_refresh_external_collection_jobs
sidebar_label: "list_refresh_external_collection_jobs()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出 Collection 的外部 Collection 刷新作业；省略 Collection 名称时，则列出整个 Database 的此类作业。 | Rust"
type: origin
token: shared-Collections-list_refresh_external_collection_jobs
displayed_sidebar: rustSidebar

---

# list_refresh_external_collection_jobs()

列出 Collection 的外部 Collection 刷新作业；省略 Collection 名称时，则列出整个 Database 的此类作业。

```rust
pub async fn list_refresh_external_collection_jobs(&self, request: ListRefreshExternalCollectionJobsRequest) -> Result<ListRefreshExternalCollectionJobsResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListRefreshExternalCollectionJobsRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要列出刷新作业的 Collection 的名称。为空时，将返回 Database 中所有 Collection 的刷新作业。

**返回类型：**

*Result\<ListRefreshExternalCollectionJobsResponse\>*

**返回：**

**ListRefreshExternalCollectionJobsResponse** 包含刷新作业。如果操作失败，则返回 `Error`。

```rust
ListRefreshExternalCollectionJobsResponse
    jobs() // -> &[RefreshExternalCollectionJobInfo]
```

**方法：**

- `jobs()` (*&[RefreshExternalCollectionJobInfo]*)

    刷新作业。请参见 [RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo)。

## 示例\{#example}

```rust
let request = ListRefreshExternalCollectionJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_refresh_external_collection_jobs(request).await?;
for job in resp.jobs() {
    println!("job {}: {:?}", job.get_job_id(), job.get_state());
}
```
