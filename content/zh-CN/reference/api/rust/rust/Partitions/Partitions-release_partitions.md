---
title: "release_partitions() | Rust"
slug: /rust/rust/Partitions-release_partitions
sidebar_label: "release_partitions()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从 query-node 内存中释放选定的 Partition，且不删除其数据。 | Rust"
type: origin
token: shared-Partitions-release_partitions
displayed_sidebar: rustSidebar

---

# release_partitions()

从 query-node 内存中释放选定的 Partition，且不删除其数据。

```rust
pub async fn release_partitions(
    &self,
    request: ReleasePartitionsRequest,
) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = ReleasePartitionsRequest::builder()
    .collection_name("quick_setup")
    .partition_names(["partitionA", "partitionB"])
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    Collection 的名称。必填。

- `partition_names: Vec<String>`

    要释放的 Partition 名称。必须至少包含一个值。必填。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`，失败时返回 `Error`。

## 示例\{#example}

```rust
let request = ReleasePartitionsRequest::builder()
    .collection_name("quick_setup")
    .partition_names(["partitionA", "partitionB"])
    .build()?;
client.release_partitions(request).await?;
```
