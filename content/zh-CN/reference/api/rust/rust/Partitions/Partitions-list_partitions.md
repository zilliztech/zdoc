---
title: "list_partitions() | Rust"
slug: /rust/rust/Partitions-list_partitions
sidebar_label: "list_partitions()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出为 Collection 定义的 Partition。 | Rust"
type: origin
token: shared-Partitions-list_partitions
displayed_sidebar: rustSidebar

---

# list_partitions()

列出为 Collection 定义的 Partition。

```rust
pub async fn list_partitions(
    &self,
    request: ListPartitionsRequest,
) -> Result<ListPartitionsResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListPartitionsRequest::builder()
    .collection_name("quick_setup")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；该值为空时使用默认 Database。

- `collection_name: String`

    Collection 的名称。必填。

**返回类型：**

*Result\<ListPartitionsResponse\>*

**返回：**

返回包含 Partition 名称和信息的 **ListPartitionsResponse**。如果操作失败，则返回 `Error`。

```rust
ListPartitionsResponse
    partition_names() // -> &[String]
    partitions() // -> &[PartitionInfo]
```

**方法：**

<NextChannel action="exclude">

- `partition_names()` (*&[String]*) -

    Partition 的名称。

- `partitions()` (*&[PartitionInfo]*) -

    每个 Partition 的详细信息。

    - `get_name()` (*&str*) -

        Partition 的名称。

    - `get_id()` (*i64*) -

        Partition 的 ID。

    - `get_created_timestamp()` (*u64*) -

        Partition 的创建时间戳。

    - `get_created_utc_timestamp()` (*u64*) -

        Partition 的 UTC 创建时间戳。

    - `get_in_memory_percentage()` (*i64*) -

        Partition 数据加载到内存中的百分比。

    - `is_loaded()` (*bool*) -

        Partition 是否已加载。

</NextChannel>

<NextChannel action="include">

- `partition_names()` (*&[String]*)

    Partition 的名称。

- `partitions()` (*&[PartitionInfo]*)

    每个 Partition 的详细信息。

    - `get_name()` (*&str*)

        Partition 的名称。

    - `get_id()` (*i64*)

        Partition 的 ID。

    - `get_created_timestamp()` (*u64*)

        Partition 的创建时间戳。

    - `get_created_utc_timestamp()` (*u64*)

        Partition 的 UTC 创建时间戳。

    - `get_in_memory_percentage()` (*i64*)

        Partition 数据加载到内存中的百分比。

    - `is_loaded()` (*bool*)

        Partition 是否已加载。

</NextChannel>

## 示例\{#example}

```rust
let request = ListPartitionsRequest::builder()
    .collection_name("quick_setup")
    .build()?;
let resp = client.list_partitions(request).await?;
println!("partitions: {:?}", resp.partition_names());
```
