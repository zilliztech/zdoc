---
title: "describe_index() | Rust"
slug: /rust/rust/Management-describe_index
sidebar_label: "describe_index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "返回 Collection 上索引的配置和构建状态。 | Rust"
type: origin
token: shared-Management-describe_index
displayed_sidebar: rustSidebar

---

# describe_index()

返回 Collection 上索引的配置和构建状态。

```rust
pub async fn describe_index(&self, request: DescribeIndexRequest) -> Result<DescribeIndexResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = DescribeIndexRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要描述其索引的 Collection 名称。此项为必需。

- `field_name: String`

    已建立索引的字段名称；将结果筛选为该字段上的索引。

- `index_name: String`

    要描述的索引名称。为空时，返回 Collection 上的所有索引。

- `timestamp: u64`

    用于定位某一时间点索引元数据的时间戳（单位为微秒）。

**返回类型：**

*Result\<DescribeIndexResponse\>*

**返回：**

一个包含索引描述的 **DescribeIndexResponse**。如果操作失败，则返回 `Error`。

```rust
DescribeIndexResponse
    indexes() // -> &[IndexDesc]
```

**方法：**

<NextChannel action="exclude">

- `indexes()` (*&[IndexDesc]*) -

    索引描述。请参见 [IndexDesc](./Management-IndexDesc)。

</NextChannel>

<NextChannel action="include">

- `indexes()` (*&[IndexDesc]*)

    索引描述。请参见 [IndexDesc](./Management-IndexDesc)。

</NextChannel>

## 示例\{#example}

```rust
let request = DescribeIndexRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .build()?;
let resp = client.describe_index(request).await?;
for desc in resp.indexes() {
    println!("state: {:?}", desc.get_state());
}
```
