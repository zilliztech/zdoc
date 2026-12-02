---
title: "add_collection_function() | Rust"
slug: /rust/rust/Collections-add_collection_function
sidebar_label: "add_collection_function()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "向现有 Collection 添加函数。 | Rust"
type: origin
token: shared-Collections-add_collection_function
displayed_sidebar: rustSidebar

---

# add_collection_function()

向现有 Collection 添加函数。

```rust
pub async fn add_collection_function(&self, request: AddCollectionFunctionRequest) -> Result<()>
```

此请求类型已**弃用**：Milvus 3.0 及更高版本不支持单独添加函数。请改用 `AddFunctionFieldRequest`。

## 请求语法\{#request-syntax}

```rust
let request = AddCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25),
    )
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要变更的 Collection 名称。必填。

- `function: Option<Function>`

    要添加的函数，包括其名称和类型。必填。请参见 [Function](./Function-Function)。

**返回类型：**

*Result\<()\>*

**返回值：**

返回空结果表示成功。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AddCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25),
    )
    .build()?;
client.add_collection_function(request).await?;
```
