---
title: "add_collection_field() | Rust"
slug: /rust/rust/Collections-add_collection_field
sidebar_label: "add_collection_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "向现有 Collection 添加字段。 | Rust"
type: origin
token: shared-Collections-add_collection_field
displayed_sidebar: rustSidebar

---

# add_collection_field()

向现有 Collection 添加字段。

```rust
pub async fn add_collection_field(&self, request: AddCollectionFieldRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AddCollectionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("vector")
            .data_type(DataType::FloatVector)
            .dimension(128)
            .nullable(true),
    )
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要更改的 Collection 名称。必填。

- `field: Option<FieldSchema>`

    用于描述新字段的 `FieldSchema`。向现有 Collection 添加向量字段需要 `nullable(true)`。必填。请参见 [FieldSchema](./Collections-FieldSchema)。

    Struct 子字段通过字段名中带方括号的 `struct[sub]` 路径添加，例如 `clips[note]`；父 Struct 和子字段必须是 C 风格标识符。嵌套 Array 子字段会设置 `element_type`，并可设置 `element_nullable(true)`。添加子字段时绝不会回退到旧版 add-field RPC，与 pymilvus 保持一致。

**返回类型：**

*Result\<()\>*

**返回：**

返回一个表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AddCollectionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("vector")
            .data_type(DataType::FloatVector)
            .dimension(128)
            .nullable(true),
    )
    .build()?;
client.add_collection_field(request).await?;

let sub_field = AddCollectionFieldRequest::builder()
    .collection_name("books")
    .field(
        FieldSchema::new()
            .name("clips[note]")
            .data_type(DataType::VarChar)
            .max_length(64)
            .nullable(true),
    )
    .build()?;
client.add_collection_field(sub_field).await?;
```
