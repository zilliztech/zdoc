---
title: "drop_function_field() | Rust"
slug: /rust/rust/Collections-drop_function_field
sidebar_label: "drop_function_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从 Collection 中删除函数及其输出字段。 | Rust"
type: origin
token: shared-Collections-drop_function_field
displayed_sidebar: rustSidebar

---

# drop_function_field()

从 Collection 中删除函数及其输出字段。

```rust
pub async fn drop_function_field(&self, request: DropFunctionFieldRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropFunctionFieldRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    拥有该函数的 Collection 的名称。必需。

- `function_name: String`

    要删除的函数的名称。其输出字段会随该函数一起删除。必需。

**返回类型：**

*Result\<()\>*

**返回：**

返回表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropFunctionFieldRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
client.drop_function_field(request).await?;
```
