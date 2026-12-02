---
title: "create_partition() | Rust"
slug: /rust/rust/Partitions-create_partition
sidebar_label: "create_partition()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在现有 Collection 中创建具名 Partition。 | Rust"
type: origin
token: shared-Partitions-create_partition
displayed_sidebar: rustSidebar

---

# create_partition()

在现有 Collection 中创建具名 Partition。

```rust
pub async fn create_partition(
    &self,
    request: CreatePartitionRequest,
) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = CreatePartitionRequest::builder()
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

*Result\<()\>*

**返回值：**

成功时返回 `Ok(())`，失败时返回 `Error`。

## 示例\{#example}

```rust
let request = CreatePartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
client.create_partition(request).await?;
```
