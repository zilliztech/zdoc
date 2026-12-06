---
title: "get_partition_stats() | Rust"
slug: /rust/rust/Partitions-get_partition_stats
sidebar_label: "get_partition_stats()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "返回服务器报告的 Partition 统计信息，包括其行数。 | Rust"
type: origin
token: shared-Partitions-get_partition_stats
displayed_sidebar: rustSidebar

---

# get_partition_stats()

返回服务器报告的 Partition 统计信息，包括其行数。

```rust
pub async fn get_partition_stats(
    &self,
    request: GetPartitionStatsRequest,
) -> Result<GetPartitionStatsResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetPartitionStatsRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    Collection 的名称。必填。

- `partition_name: String`

    Partition 的名称。必填。

**返回类型：**

*Result\<GetPartitionStatsResponse\>*

**返回：**

返回包含 Partition 统计信息的 **GetPartitionStatsResponse**。如果操作失败，则返回 `Error`。

```rust
GetPartitionStatsResponse
    name() // -> &str
    row_count() // -> Option<i64>
    statistics() // -> &HashMap<String, String>
```

**方法：**

<NextChannel action="exclude">

- `name()` (*&str*) -

    统计信息所描述的 Partition 名称。

- `row_count()` (*Option&lt;i64&gt;*) -

    服务器报告的行数（如存在）。

- `statistics()` (*&HashMap&lt;String, String&gt;*) -

    完整的键值统计信息映射，包括存在时由服务器报告的行数。

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    统计信息所描述的 Partition 名称。

- `row_count()` (*Option&lt;i64&gt;*)

    服务器报告的行数（如存在）。

- `statistics()` (*&HashMap&lt;String, String&gt;*)

    完整的键值统计信息映射，包括存在时由服务器报告的行数。

</NextChannel>

## 示例\{#example}

```rust
let request = GetPartitionStatsRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
let resp = client.get_partition_stats(request).await?;
println!("row_count: {:?}", resp.row_count());
```
