---
title: "refresh_external_collection() | Rust"
slug: /rust/rust/Collections-refresh_external_collection
sidebar_label: "refresh_external_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从外部数据源刷新外部 Collection。 | Rust"
type: origin
token: shared-Collections-refresh_external_collection
displayed_sidebar: rustSidebar

---

# refresh_external_collection()

从外部数据源刷新外部 Collection。

```rust
pub async fn refresh_external_collection(&self, request: RefreshExternalCollectionRequest) -> Result<RefreshExternalCollectionResponse>
```

此操作为异步操作，并返回一个任务 ID，您可以通过 [GetRefreshExternalCollectionProgress](./Collections-get_refresh_external_collection_progress) 轮询该任务。

## 请求语法\{#request-syntax}

```rust
let request = RefreshExternalCollectionRequest::builder()
    .collection_name("books")
    .external_source("data_source")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要刷新的外部 Collection 的名称。为必填项。

- `external_source: String`

    用于刷新的外部数据源 URI。

    请同时提供 `external_source` 和 `external_spec`，或两者都不提供；如果两者都不提供，则刷新会复用已持久化的数据源和规范。

- `external_spec: Option<serde_json::Value>`

    可选的 JSON 对象形式的外部数据源规范。

    该规范包含 `format` 等次要参数。`format` 的可能取值为 `parquet`、`vortex`、`lance-table`、`iceberg-table` 和 `milvus-table`。对于 `milvus-table`，请将 `external_source` 设置为 Milvus 快照元数据 JSON 路径，例如 `s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`。

**返回类型：**

*Result\<RefreshExternalCollectionResponse\>*

**返回：**

一个包含刷新任务 ID 的 **RefreshExternalCollectionResponse**。如果操作失败，则返回 `Error`。

```rust
RefreshExternalCollectionResponse
    job_id() // -> i64
```

**方法：**

- `job_id()` (*i64*)

    刷新任务的 ID。

## 示例\{#example}

```rust
let request = RefreshExternalCollectionRequest::builder()
    .collection_name("books")
    .external_source("data_source")
    .build()?;
let resp = client.refresh_external_collection(request).await?;
println!("job_id: {}", resp.job_id());
```
