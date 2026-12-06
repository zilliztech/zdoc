---
title: "get_collection_stats() | Rust"
slug: /rust/rust/Collections-get_collection_stats
sidebar_label: "get_collection_stats()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "返回 Collection 的统计信息，例如行数。 | Rust"
type: origin
token: shared-Collections-get_collection_stats
displayed_sidebar: rustSidebar

---

# get_collection_stats()

返回 Collection 的统计信息，例如行数。

```rust
pub async fn get_collection_stats(&self, request: GetCollectionStatsRequest) -> Result<GetCollectionStatsResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetCollectionStatsRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要检查的 Collection 的名称。必填。

**返回类型：**

*Result\<GetCollectionStatsResponse\>*

**返回值：**

包含 Collection 统计信息的 **GetCollectionStatsResponse**。如果操作失败，则返回 `Error`。

```rust
GetCollectionStatsResponse
    name() // -> &str
    row_count() // -> Option<i64>
    statistics() // -> &HashMap<String, String>
```

**方法：**

<NextChannel action="exclude">

- `name()` （*&str*） -

    统计信息所描述的 Collection 的名称。

- `row_count()` （*Option&lt;i64&gt;*） -

    服务器报告的行数（如果存在）。

- `statistics()` （*&HashMap&lt;String, String&gt;*） -

    完整的键值统计信息映射，包含服务器报告的行数（如果存在）。

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    统计信息所描述的 Collection 的名称。

- `row_count()` (*Option&lt;i64&gt;*)

    服务器报告的行数（如果存在）。

- `statistics()` (*&HashMap&lt;String, String&gt;*)

    完整的键值统计信息映射，包含服务器报告的行数（如果存在）。

</NextChannel>

## 示例\{#example}

```rust
let request = GetCollectionStatsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.get_collection_stats(request).await?;
println!("row count: {:?}", resp.row_count());
```
