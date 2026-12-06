---
title: "list_indexes() | Rust"
slug: /rust/rust/Management-list_indexes
sidebar_label: "list_indexes()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "返回 Collection 上索引的名称。 | Rust"
type: origin
token: shared-Management-list_indexes
displayed_sidebar: rustSidebar

---

# list_indexes()

返回 Collection 上索引的名称。

```rust
pub async fn list_indexes(&self, request: ListIndexesRequest) -> Result<ListIndexesResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListIndexesRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要列出其索引的 Collection 名称。此项为必需。

- `field_name: String`

    已建立索引的字段名称；将结果筛选为该字段上的索引。

- `index_name: String`

    要定位的索引名称。

- `timestamp: u64`

    用于定位某一时间点索引元数据的时间戳（单位为微秒）。

**返回类型：**

*Result\<ListIndexesResponse\>*

**返回：**

一个包含索引名称和描述的 **ListIndexesResponse**。如果操作失败，则返回 `Error`。

```rust
ListIndexesResponse
    index_names() // -> &[String]
    indexes() // -> &[IndexDesc]
```

**方法：**

<NextChannel action="exclude">

- `index_names()` (*&[String]*) -

    索引的名称。

- `indexes()` (*&[IndexDesc]*) -

    索引描述。请参见 [IndexDesc](./Management-IndexDesc)。

</NextChannel>

<NextChannel action="include">

- `index_names()` (*&[String]*)

    索引的名称。

- `indexes()` (*&[IndexDesc]*)

    索引描述。请参见 [IndexDesc](./Management-IndexDesc)。

</NextChannel>

## 示例\{#example}

```rust
let request = ListIndexesRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_indexes(request).await?;
for name in resp.index_names() {
    println!("index: {}", name);
}
```
