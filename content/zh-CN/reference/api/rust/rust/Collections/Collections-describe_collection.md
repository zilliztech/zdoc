---
title: "describe_collection() | Rust"
slug: /rust/rust/Collections-describe_collection
sidebar_label: "describe_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "描述 Collection 的 Schema 和属性。 | Rust"
type: origin
token: shared-Collections-describe_collection
displayed_sidebar: rustSidebar

---

# describe_collection()

描述 Collection 的 Schema 和属性。

```rust
pub async fn describe_collection(&self, request: DescribeCollectionRequest) -> Result<DescribeCollectionResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = DescribeCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要描述的 Collection 的名称。必需。

**返回类型：**

*Result\<DescribeCollectionResponse\>*

**返回：**

**DescribeCollectionResponse**，包含指定 Collection 的描述。如果操作失败，则返回 `Error`。

```rust
DescribeCollectionResponse
    description() // -> &CollectionDesc
```

**方法：**

<NextChannel action="exclude">

- `description()` （*&CollectionDesc*） -

    Collection 的描述，包括其 Schema、分片、Partition、别名、一致性级别和属性。请参见 [CollectionDesc](./Collections-CollectionDesc)。

</NextChannel>

<NextChannel action="include">

- `description()` (*&CollectionDesc*)

    Collection 的描述，包括其 Schema、分片、Partition、别名、一致性级别和属性。请参见 [CollectionDesc](./Collections-CollectionDesc)。

</NextChannel>

## 示例\{#example}

```rust
let request = DescribeCollectionRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.describe_collection(request).await?;
println!("name: {}", resp.description().get_collection_name());
```
