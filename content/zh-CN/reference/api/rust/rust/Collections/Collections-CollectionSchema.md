---
title: "CollectionSchema | Rust"
slug: /rust/rust/Collections-CollectionSchema
sidebar_label: "CollectionSchema"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Collection 的 Schema 定义，包括其字段、结构体字段和函数。 | Rust"
type: origin
token: shared-Collections-CollectionSchema
displayed_sidebar: rustSidebar

---

# CollectionSchema

Collection 的 Schema 定义，包括其字段、结构体字段和函数。

```rust
pub struct CollectionSchema
```

**参数：**

- `description: String`

    Collection 的描述。

- `enable_dynamic_field: bool`

    是否启用动态字段。该值默认为 `true`。

- `schema_version: i32`

    由服务器分配的 Schema 版本。

- `fields: Vec<FieldSchema>`

    Collection 的标量字段和向量字段。请参见 [FieldSchema](./Collections-FieldSchema)。

- `struct_fields: Vec<StructFieldSchema>`

    Collection 的结构体（嵌套）字段。请参见 [StructFieldSchema](./Collections-StructFieldSchema)。

- `functions: Vec<Function>`

    Collection 的函数，例如 BM25 或文本嵌入函数。请参见 [Function](./Function-Function)。

- `properties: HashMap<String, String>`

    Collection 级别的属性，例如 TTL 设置。

- `external_source: String`

    支撑 Collection 的外部源的名称。

- `external_spec: Option<serde_json::Value>`

    当 Collection 由外部源支撑时，外部源规格。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `description(value)` / `set_description(value)` / `get_description()` - 设置或返回描述。
- `enable_dynamic_field(value)` / `set_enable_dynamic_field(value)` / `is_dynamic_field_enabled()` - 设置或返回是否启用动态字段。
- `get_schema_version()` - 返回 Schema 版本。
- `fields(value)` / `set_fields(value)` / `get_fields()` - 设置或返回字段。
- `struct_fields(value)` / `set_struct_fields(value)` / `get_struct_fields()` - 设置或返回结构体字段。
- `functions(value)` / `set_functions(value)` / `get_functions()` - 设置或返回函数。
- `properties(value)` / `set_properties(value)` / `get_properties()` - 设置或返回属性。
- `add_field(field)` - 向现有值中添加一个字段。
- `add_struct_field(field)` - 向现有值中添加一个结构体字段。
- `add_function(function)` - 向现有值中添加一个函数。
- `property(key, value)` - 设置一个属性。
- `external_source(value)` / `set_external_source(value)` / `get_external_source()` - 设置或返回外部源名称。
- `external_spec(value)` / `set_external_spec(value)` / `get_external_spec()` - 设置或返回外部源规格。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `description(value)` / `set_description(value)` / `get_description()`

    设置或返回描述。

- `enable_dynamic_field(value)` / `set_enable_dynamic_field(value)` / `is_dynamic_field_enabled()`

    设置或返回是否启用动态字段。

- `get_schema_version()`

    返回 Schema 版本。

- `fields(value)` / `set_fields(value)` / `get_fields()`

    设置或返回字段。

- `struct_fields(value)` / `set_struct_fields(value)` / `get_struct_fields()`

    设置或返回结构体字段。

- `functions(value)` / `set_functions(value)` / `get_functions()`

    设置或返回函数。

- `properties(value)` / `set_properties(value)` / `get_properties()`

    设置或返回属性。

- `add_field(field)`

    向现有值中添加一个字段。

- `add_struct_field(field)`

    向现有值中添加一个结构体字段。

- `add_function(function)`

    向现有值中添加一个函数。

- `property(key, value)`

    设置一个属性。

- `external_source(value)` / `set_external_source(value)` / `get_external_source()`

    设置或返回外部源名称。

- `external_spec(value)` / `set_external_spec(value)` / `get_external_spec()`

    设置或返回外部源规格。

</NextChannel>

## 示例\{#example}

```rust
let schema = CollectionSchema::new()
    .description("a collection of books")
    .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
    .add_field(FieldSchema::new().name("title").data_type(DataType::VarChar).max_length(256))
    .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(4));

let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(schema)
    .build()?;
client.create_collection(request).await?;
```
