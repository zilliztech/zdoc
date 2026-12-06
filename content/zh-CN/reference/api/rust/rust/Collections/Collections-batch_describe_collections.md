---
title: "batch_describe_collections() | Rust"
slug: /rust/rust/Collections-batch_describe_collections
sidebar_label: "batch_describe_collections()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在一次调用中描述多个 Collection。 | Rust"
type: origin
token: shared-Collections-batch_describe_collections
displayed_sidebar: rustSidebar

---

# batch_describe_collections()

在一次调用中描述多个 Collection。

```rust
pub async fn batch_describe_collections(&self, request: BatchDescribeCollectionsRequest) -> Result<BatchDescribeCollectionsResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = BatchDescribeCollectionsRequest::builder()
    .collection_names(["books", "articles"])
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_names: Vec<String>`

    要描述的 Collection 名称。使用 `collection_name()` 添加一个。

- `collection_ids: Vec<i64>`

    要描述的 Collection ID，作为名称的替代方式。使用 `collection_id()` 添加一个；每个 ID 必须为正数。

**返回类型：**

*Result\<BatchDescribeCollectionsResponse\>*

**返回：**

一个 **BatchDescribeCollectionsResponse**，其中包含这些 Collection 的描述。如果操作失败，则返回 `Error`。

```rust
BatchDescribeCollectionsResponse
    descriptions() // -> &[CollectionDesc]
```

**方法：**

<NextChannel action="exclude">

- `descriptions()` (*&[CollectionDesc]*) -

    这些 Collection 的描述。请参见 [CollectionDesc](./Collections-CollectionDesc)。

</NextChannel>

<NextChannel action="include">

- `descriptions()` (*&[CollectionDesc]*)

    这些 Collection 的描述。请参见 [CollectionDesc](./Collections-CollectionDesc)。

</NextChannel>

## 示例\{#example}

```rust
let request = BatchDescribeCollectionsRequest::builder()
    .collection_names(["books", "articles"])
    .build()?;
let resp = client.batch_describe_collections(request).await?;
for desc in resp.descriptions() {
    println!("name: {}", desc.get_collection_name());
}
```
