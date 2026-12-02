---
title: "drop_collection() | Rust"
slug: /rust/rust/Collections-drop_collection
sidebar_label: "drop_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "删除 Collection 及其 Partition、索引和已存储的 Segment。 | Rust"
type: origin
token: shared-Collections-drop_collection
displayed_sidebar: rustSidebar

---

# drop_collection()

删除 Collection 及其 Partition、索引和已存储的 Segment。

```rust
pub async fn drop_collection(&self, request: DropCollectionRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要删除的 Collection 名称。必填。

**返回类型：**

*Result\<()\>*

**返回值：**

返回空结果表示成功。此操作具有破坏性且无法撤销。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropCollectionRequest::builder()
    .collection_name("books")
    .build()?;
client.drop_collection(request).await?;
```
