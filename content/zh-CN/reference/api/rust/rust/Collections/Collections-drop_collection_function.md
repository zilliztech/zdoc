---
title: "drop_collection_function() | Rust"
slug: /rust/rust/Collections-drop_collection_function
sidebar_label: "drop_collection_function()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从 Collection Schema 中删除函数。 | Rust"
type: origin
token: shared-Collections-drop_collection_function
displayed_sidebar: rustSidebar

---

# drop_collection_function()

从 Collection Schema 中删除函数。

```rust
pub async fn drop_collection_function(&self, request: DropCollectionFunctionRequest) -> Result<()>
```

此请求类型已**弃用**：Milvus 3.0 及更高版本不支持单独删除函数。请改用 `DropFunctionFieldRequest`。

## 请求语法\{#request-syntax}

```rust
let request = DropCollectionFunctionRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    拥有该函数的 Collection 名称。必需。

- `function_name: String`

    要删除的函数的名称。必需。

**返回类型：**

*Result\<()\>*

**返回值：**

返回表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropCollectionFunctionRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
client.drop_collection_function(request).await?;
```
