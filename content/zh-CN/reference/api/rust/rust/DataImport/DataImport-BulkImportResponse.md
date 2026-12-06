---
title: "BulkImportResponse | Rust"
slug: /rust/rust/DataImport-BulkImportResponse
sidebar_label: "BulkImportResponse"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Milvus 批量导入 REST Endpoint 返回的信封：服务器 `code`/`message`，以及 Endpoint 特定的 `data` 载荷。`bulk_import()`、`abort_import()`、`commit_import()`、`get_import_progress()` 和 `list_import_jobs()` 均返回此相同的响应类型。 | Rust"
type: origin
token: shared-DataImport-BulkImportResponse
displayed_sidebar: rustSidebar

---

# BulkImportResponse

Milvus 批量导入 REST Endpoint 返回的信封：服务器 `code`/`message`，以及 Endpoint 特定的 `data` 载荷。`bulk_import()`、`abort_import()`、`commit_import()`、`get_import_progress()` 和 `list_import_jobs()` 均返回此相同的响应类型。

```rust
pub struct BulkImportResponse
```

**方法：**

<NextChannel action="exclude">

- `code()` （*i64*） -

    响应状态码。

- `message()` （*&str*） -

    响应消息。

- `data()` （*&Value*） -

    原始的响应数据载荷。

- `get_data_field()` （*Option&lt;&Value&gt;*） -

    响应数据中的命名字段（如果存在）。

- `job_id()` （*Option&lt;&str&gt;*） -

    Endpoint 报告的作业 ID（如果存在）。

- `state()` （*Option&lt;&str&gt;*） -

    Endpoint 报告的作业状态（如果存在）。

- `progress()` （*Option&lt;i64&gt;*） -

    Endpoint 报告的作业进度（如果存在）。

- `reason()` （*Option&lt;&str&gt;*） -

    Endpoint 报告的失败原因（如果存在）。

</NextChannel>

<NextChannel action="include">

- `code()` (*i64*)

    响应状态码。

- `message()` (*&str*)

    响应消息。

- `data()` (*&Value*)

    原始的响应数据载荷。

- `get_data_field()` (*Option&lt;&Value&gt;*)

    响应数据中的命名字段（如果存在）。

- `job_id()` (*Option&lt;&str&gt;*)

    Endpoint 报告的作业 ID（如果存在）。

- `state()` (*Option&lt;&str&gt;*)

    Endpoint 报告的作业状态（如果存在）。

- `progress()` (*Option&lt;i64&gt;*)

    Endpoint 报告的作业进度（如果存在）。

- `reason()` (*Option&lt;&str&gt;*)

    Endpoint 报告的失败原因（如果存在）。

</NextChannel>

## 示例\{#example}

```rust
let resp = bulk.bulk_import(
    BulkImportRequest::builder()
        .collection_name("my_collection")
        .files(vec![["/tmp/data.json".to_string()]])
        .build()?,
).await?;
println!("job: {:?}, state: {:?}", resp.job_id(), resp.state());
```
