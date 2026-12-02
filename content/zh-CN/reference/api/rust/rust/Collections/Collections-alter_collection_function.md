---
title: "alter_collection_function() | Rust"
slug: /rust/rust/Collections-alter_collection_function
sidebar_label: "alter_collection_function()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "修改附加到 Collection Schema 的函数。 | Rust"
type: origin
token: shared-Collections-alter_collection_function
displayed_sidebar: rustSidebar

---

# alter_collection_function()

修改附加到 Collection Schema 的函数。

```rust
pub async fn alter_collection_function(&self, request: AlterCollectionFunctionRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AlterCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_output_field("title_vector"),
    )
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    拥有该函数的 Collection 名称。必填。

- `function: Option<Function>`

    更新后的函数定义。必填。请参见 [Function](./Function-Function)。

**返回类型：**

*Result\<()\>*

**返回值：**

返回空结果表示成功。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AlterCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_output_field("title_vector"),
    )
    .build()?;
client.alter_collection_function(request).await?;
```
