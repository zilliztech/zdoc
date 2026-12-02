---
title: "truncate_collection() | Rust"
slug: /rust/rust/Collections-truncate_collection
sidebar_label: "truncate_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从 Collection 中移除所有 Entity。 | Rust"
type: origin
token: shared-Collections-truncate_collection
displayed_sidebar: rustSidebar

---

# truncate_collection()

从 Collection 中移除所有 Entity。

```rust
pub async fn truncate_collection(&self, request: TruncateCollectionRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = TruncateCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**参数：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要截断的 Collection 的名称。必需。

**返回类型：**

*Result\<()\>*

**返回：**

返回表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = TruncateCollectionRequest::builder()
    .collection_name("books")
    .build()?;
client.truncate_collection(request).await?;
```
