---
title: "has_partition() | Rust"
slug: /rust/rust/Partitions-has_partition
sidebar_label: "has_partition()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "检查 Collection 中是否存在具名 Partition。 | Rust"
type: origin
token: shared-Partitions-has_partition
displayed_sidebar: rustSidebar

---

# has_partition()

检查 Collection 中是否存在具名 Partition。

```rust
pub async fn has_partition(
    &self,
    request: HasPartitionRequest,
) -> Result<HasPartitionResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = HasPartitionRequest::builder()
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

*Result\<HasPartitionResponse\>*

**返回：**

一个 **HasPartitionResponse**，指示 Partition 是否存在。如果操作失败，则返回 `Error`。

```rust
HasPartitionResponse
    exists() // -> bool
```

**方法：**

<NextChannel action="exclude">

- `exists()`（*bool*）-

    Partition 是否存在。

</NextChannel>

<NextChannel action="include">

- `exists()` (*bool*)

    Partition 是否存在。

</NextChannel>

## 示例\{#example}

```rust
let request = HasPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
let resp = client.has_partition(request).await?;
println!("exists: {}", resp.exists());
```
