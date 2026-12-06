---
title: "refresh_external_collection() | Rust"
slug: /rust/rust/Management-refresh_external_collection
sidebar_label: "refresh_external_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从外部数据源刷新外部 Collection。 | Rust"
type: origin
token: shared-Management-refresh_external_collection
displayed_sidebar: rustSidebar

---

# refresh_external_collection()

从外部数据源刷新外部 Collection。

```rust
pub async fn refresh_external_collection(&self, request: RefreshExternalCollectionRequest) -> Result<RefreshExternalCollectionResponse>
```

此操作为异步操作，并会返回一个作业 ID，可通过 [GetRefreshExternalCollectionProgress](./Management-get_refresh_external_collection_progress) 轮询。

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

    要刷新的外部 Collection 的名称。必填。

- `external_source: String`

    要从中刷新的外部源 URI。

    请同时提供 `external_source` 和 `external_spec`，或同时省略两者；两者均省略时，刷新操作会复用已持久化的源和规范。

- `external_spec: Option<serde_json::Value>`

    可选的外部源规范，形式为 JSON 对象。

    该规范包含 `format` 等次要参数。`format` 的可选值为 `parquet`、`vortex`、`lance-table`、`iceberg-table` 和 `milvus-table`。对于 `milvus-table`，请将 `external_source` 设置为 Milvus 快照元数据 JSON 路径，例如 `s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`。

**返回类型：**

*Result\<RefreshExternalCollectionResponse\>*

**返回值：**

**RefreshExternalCollectionResponse**，其中包含刷新作业的 ID。如果操作失败，则返回 `Error`。

```rust
RefreshExternalCollectionResponse
    job_id() // -> i64
```

**方法：**

<NextChannel action="exclude">

- `job_id()` (*i64*) -

    刷新作业的 ID。

</NextChannel>

<NextChannel action="include">

- `job_id()` (*i64*)

    刷新作业的 ID。

</NextChannel>

## 示例\{#example}

```rust
let request = RefreshExternalCollectionRequest::builder()
    .collection_name("books")
    .external_source("data_source")
    .build()?;
let resp = client.refresh_external_collection(request).await?;
println!("job_id: {}", resp.job_id());
```
