---
title: "list_collections() | Rust"
slug: /rust/rust/Collections-list_collections
sidebar_label: "list_collections()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出所选 Database 中的 Collection。 | Rust"
type: origin
token: shared-Collections-list_collections
displayed_sidebar: rustSidebar

---

# list_collections()

列出所选 Database 中的 Collection。

```rust
pub async fn list_collections(&self, request: ListCollectionsRequest) -> Result<ListCollectionsResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListCollectionsRequest::builder()
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `only_loaded: bool`

    是否仅列出当前已加载到内存中的 Collection。该值默认为 `false`，即列出所有 Collection。

**返回类型：**

*Result\<ListCollectionsResponse\>*

**返回：**

**ListCollectionsResponse**，包含 Collection 的名称和信息。如果操作失败，则返回 `Error`。

```rust
ListCollectionsResponse
    collection_names() // -> &[String]
    collections() // -> &[CollectionInfo]
```

**方法：**

<NextChannel action="exclude">

- `collection_names()` （*&[String]*） -

    Collection 的名称。

- `collections()` （*&[CollectionInfo]*） -

    每个 Collection 的详细信息。

    - `get_name()` （*&str*） -

        Collection 的名称。

    - `get_id()` （*i64*） -

        Collection 的 ID。

    - `get_created_timestamp()` （*u64*） -

        Collection 的创建时间戳。

    - `get_created_utc_timestamp()` （*u64*） -

        Collection 的 UTC 创建时间戳。

    - `get_query_service_available()` （*Option&lt;bool&gt;*） -

        查询服务是否可用。

    - `get_shard_count()` （*Option&lt;i32&gt;*） -

        Collection 中的分片数。

</NextChannel>

<NextChannel action="include">

- `collection_names()` (*&[String]*)

    Collection 的名称。

- `collections()` (*&[CollectionInfo]*)

    每个 Collection 的详细信息。

    - `get_name()` (*&str*)

        Collection 的名称。

    - `get_id()` (*i64*)

        Collection 的 ID。

    - `get_created_timestamp()` (*u64*)

        Collection 的创建时间戳。

    - `get_created_utc_timestamp()` (*u64*)

        Collection 的 UTC 创建时间戳。

    - `get_query_service_available()` (*Option&lt;bool&gt;*)

        查询服务是否可用。

    - `get_shard_count()` (*Option&lt;i32&gt;*)

        Collection 中的分片数。

</NextChannel>

## 示例\{#example}

```rust
let request = ListCollectionsRequest::builder()
    .build()?;
let resp = client.list_collections(request).await?;
for name in resp.collection_names() {
    println!("collection: {name}");
}
```
