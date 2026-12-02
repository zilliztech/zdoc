---
title: "add_function_field() | Rust"
slug: /rust/rust/Collections-add_function_field
sidebar_label: "add_function_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "向现有 Collection 添加函数及其输出字段和绑定的索引。 | Rust"
type: origin
token: shared-Collections-add_function_field
displayed_sidebar: rustSidebar

---

# add_function_field()

向现有 Collection 添加函数及其输出字段和绑定的索引。

```rust
pub async fn add_function_field(&self, request: AddFunctionFieldRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AddFunctionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("title_vector")
            .data_type(DataType::SparseFloatVector),
    )
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_input_field("title")
            .add_output_field("title_vector"),
    )
    .index(
        IndexParam::new()
            .index_name("title_vector_idx")
            .index_type(IndexType::SparseInvertedIndex),
    )
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要更改的 Collection 名称。必填。

- `field: Option<FieldSchema>`

    函数输出字段的 Schema。仅可向现有 Collection 添加 `SparseFloatVector`（用于 BM25）和 `BinaryVector`（用于 MinHash）输出字段。必填。请参见 [FieldSchema](./Collections-FieldSchema)。

- `function: Option<Function>`

    函数定义，包括其名称和类型。必填。请参见 [Function](./Function-Function)。

- `index: Option<IndexParam>`

    绑定到输出字段的索引，并显式指定索引类型。绑定的索引必须指向输出字段。必填。请参见 [IndexParam](./Collections-IndexParam)。

**返回类型：**

*Result\<()\>*

**返回值：**

返回空结果表示成功。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AddFunctionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("title_vector")
            .data_type(DataType::SparseFloatVector),
    )
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_input_field("title")
            .add_output_field("title_vector"),
    )
    .index(
        IndexParam::new()
            .index_name("title_vector_idx")
            .index_type(IndexType::SparseInvertedIndex),
    )
    .build()?;
client.add_function_field(request).await?;
```
