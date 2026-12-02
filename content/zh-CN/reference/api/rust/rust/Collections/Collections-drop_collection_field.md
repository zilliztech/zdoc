---
title: "drop_collection_field() | Rust"
slug: /rust/rust/Collections-drop_collection_field
sidebar_label: "drop_collection_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从 Collection 中删除字段。 | Rust"
type: origin
token: shared-Collections-drop_collection_field
displayed_sidebar: rustSidebar

---

# drop_collection_field()

从 Collection 中删除字段。

```rust
pub async fn drop_collection_field(&self, request: DropCollectionFieldRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropCollectionFieldRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要修改的 Collection 的名称。必需。

- `field_name: Option<String>`

    要删除的字段的名称。必须恰好指定 `field_name` 或 `field_id` 中的一个。结构体子字段通过带方括号的 `struct[sub]` 路径删除，例如 `clips[note]`；父结构体和子字段必须为 C 风格标识符。

- `field_id: Option<i64>`

    要删除字段的 ID。必须恰好指定 `field_name` 或 `field_id` 中的一个。

**返回类型：**

*Result\<()\>*

**返回：**

返回表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropCollectionFieldRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .build()?;
client.drop_collection_field(request).await?;
```
