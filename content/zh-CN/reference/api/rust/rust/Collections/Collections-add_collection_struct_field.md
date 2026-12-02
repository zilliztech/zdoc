---
title: "add_collection_struct_field() | Rust"
slug: /rust/rust/Collections-add_collection_struct_field
sidebar_label: "add_collection_struct_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "向现有 Collection 添加 struct（结构体数组）字段。 | Rust"
type: origin
token: shared-Collections-add_collection_struct_field
displayed_sidebar: rustSidebar

---

# add_collection_struct_field()

向现有 Collection 添加 struct（结构体数组）字段。

```rust
pub async fn add_collection_struct_field(&self, request: AddCollectionStructFieldRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AddCollectionStructFieldRequest::builder()
    .collection_name("books")
    .struct_field(
        StructFieldSchema::new()
            .name("events")
            .max_capacity(16)
            .nullable(true)
            .type_param("mmap.enabled", "true")
            .add_field(
                FieldSchema::new()
                    .name("embedding")
                    .data_type(DataType::FloatVector)
                    .dimension(128),
            ),
    )
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要更改的 Collection 名称。必填。

- `struct_field: Option<StructFieldSchema>`

    用于描述新 struct 字段的 [StructFieldSchema](./Collections-StructFieldSchema)。向现有 Collection 添加 struct 字段需要 `nullable(true)`。必填。

    Struct 字段还接受通过 `type_param()` 传入的类型参数，例如 `mmap.enabled` 和 `warmup`。使用 `type_params()` 提供映射时，现有键将保留。

**返回类型：**

*Result\<()\>*

**返回值：**

返回一个指示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AddCollectionStructFieldRequest::builder()
    .collection_name("books")
    .struct_field(
        StructFieldSchema::new()
            .name("events")
            .max_capacity(16)
            .nullable(true)
            .type_param("mmap.enabled", "true")
            .add_field(
                FieldSchema::new()
                    .name("embedding")
                    .data_type(DataType::FloatVector)
                    .dimension(128),
            ),
    )
    .build()?;
client.add_collection_struct_field(request).await?;
```
