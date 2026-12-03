---
title: "StructFieldSchema | Rust"
slug: /rust/rust/Collections-StructFieldSchema
sidebar_label: "StructFieldSchema"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于结构体（嵌套）Collection 字段的 Schema 定义，包含以 `FieldSchema` 条目定义的子字段。 | Rust"
type: origin
token: shared-Collections-StructFieldSchema
displayed_sidebar: rustSidebar

---

# StructFieldSchema

用于结构体（嵌套）Collection 字段的 Schema 定义，包含以 `FieldSchema` 条目定义的子字段。

```rust
pub struct StructFieldSchema
```

**参数：**

<NextChannel action="exclude">

- `name: String`

    结构体字段的名称。

- `description: String`

    结构体字段的说明。

- `max_capacity: u32`

    结构体字段可容纳的最大子字段数。

- `fields: Vec<FieldSchema>`

    结构体的子字段。参见 [FieldSchema](./Collections-FieldSchema)。子字段本身可以是 `Array` 字段，此时可设置 `element_nullable(true)`，以允许内部值为 null。

- `nullable: bool`

    结构体字段是否接受 null 值。

- `type_params: HashMap<String, String>`

    结构体级类型参数，例如 `mmap.enabled` 或 `warmup`。

</NextChannel>

<NextChannel action="include">

- `name: String`

    结构体字段的名称。

- `description: String`

    结构体字段的说明。

- `max_capacity: u32`

    结构体字段可容纳的最大子字段数。

- `fields: Vec<FieldSchema>`

    结构体的子字段。参见 [FieldSchema](./Collections-FieldSchema)。子字段本身可以是 `Array` 字段，此时可设置 `element_nullable(true)`，以允许内部值为 null。

- `nullable: bool`

    结构体字段是否接受 null 值。

- `type_params: HashMap<String, String>`

    结构体级类型参数，例如 `mmap.enabled` 或 `warmup`。

- `external_field: String`

    外部字段映射名称。对于外部 Collection，此名称会将结构体字段映射到外部数据源中指定名称的源 Struct 列；服务器会在该列中匹配每个子字段的名称。未设置时为空。

</NextChannel>

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `name(value)` / `set_name(value)` / `get_name()` - 设置或返回结构体字段名称。
- `description(value)` / `set_description(value)` / `get_description()` - 设置或返回说明。
- `max_capacity(value)` / `set_max_capacity(value)` / `get_max_capacity()` - 设置或返回最大容量。
- `fields(value)` / `set_fields(value)` / `get_fields()` - 设置或返回子字段。
- `add_field(field)` - 向现有值中添加一个子字段。
- `nullable(value)` / `set_nullable(value)` / `is_nullable()` - 设置或返回结构体字段是否接受 null 值。
- `type_params(value)` / `set_type_params(value)` / `get_type_params()` - 设置或返回类型参数。
- `type_param(key, value)` - 设置一个类型参数。

</NextChannel>

<NextChannel action="include">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `name(value)` / `set_name(value)` / `get_name()` - 设置或返回结构体字段名称。
- `description(value)` / `set_description(value)` / `get_description()` - 设置或返回说明。
- `max_capacity(value)` / `set_max_capacity(value)` / `get_max_capacity()` - 设置或返回最大容量。
- `fields(value)` / `set_fields(value)` / `get_fields()` - 设置或返回子字段。
- `add_field(field)` - 向现有值中添加一个子字段。
- `nullable(value)` / `set_nullable(value)` / `is_nullable()` - 设置或返回结构体字段是否接受 null 值。
- `type_params(value)` / `set_type_params(value)` / `get_type_params()` - 设置或返回类型参数。
- `type_param(key, value)` - 设置一个类型参数。
- `external_field(value)` / `set_external_field(value)` / `get_external_field()` - 设置或返回外部字段映射名称。

</NextChannel>

## 示例\{#example}

```rust
let struct_field = StructFieldSchema::new()
    .name("address")
    .add_field(FieldSchema::new().name("city").data_type(DataType::VarChar).max_length(128))
    .add_field(FieldSchema::new().name("zip").data_type(DataType::Int64))
    .add_field(
        FieldSchema::new()
            .name("tags")
            .data_type(DataType::Array)
            .element_type(DataType::VarChar)
            .max_capacity(8)
            .element_nullable(true),
    )
    .type_param("mmap.enabled", "true");

let schema = CollectionSchema::new()
    .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
    .add_struct_field(struct_field);

let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(schema)
    .build()?;
client.create_collection(request).await?;
```
