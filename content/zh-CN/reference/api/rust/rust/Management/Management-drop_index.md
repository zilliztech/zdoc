---
title: "drop_index() | Rust"
slug: /rust/rust/Management-drop_index
sidebar_label: "drop_index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从 Collection 中删除索引。 | Rust"
type: origin
token: shared-Management-drop_index
displayed_sidebar: rustSidebar

---

# drop_index()

从 Collection 中删除索引。

```rust
pub async fn drop_index(&self, request: DropIndexRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropIndexRequest::builder()
    .collection_name("books")
    .field_name("embedding")
    .index_name("embedding_idx")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要删除索引的 Collection 名称。必需。

- `field_name: String`

    已建立索引的字段名称。

- `index_name: String`

    要删除的索引名称。为空时，将删除 `field_name` 上的索引。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`，失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropIndexRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .build()?;
client.drop_index(request).await?;
```
