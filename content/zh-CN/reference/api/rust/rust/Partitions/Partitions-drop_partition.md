---
title: "drop_partition() | Rust"
slug: /rust/rust/Partitions-drop_partition
sidebar_label: "drop_partition()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "删除 Partition 及其关联的索引和 Segment 数据。 | Rust"
type: origin
token: shared-Partitions-drop_partition
displayed_sidebar: rustSidebar

---

# drop_partition()

删除 Partition 及其关联的索引和 Segment 数据。

```rust
pub async fn drop_partition(
    &self,
    request: DropPartitionRequest,
) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    Collection 的名称。必需。

- `partition_name: String`

    Partition 的名称。必需。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`，失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
client.drop_partition(request).await?;
```
