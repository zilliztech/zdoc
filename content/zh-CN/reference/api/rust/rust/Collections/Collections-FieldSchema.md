---
title: "FieldSchema | Rust"
slug: /rust/rust/Collections-FieldSchema
sidebar_label: "FieldSchema"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Collection 字段的 Schema 定义。 | Rust"
type: origin
token: shared-Collections-FieldSchema
displayed_sidebar: rustSidebar

---

# FieldSchema

Collection 字段的 Schema 定义。

```rust
pub struct FieldSchema
```

**参数：**

- `field_id: i64`

    字段 ID，由服务器分配。

- `name: String`

    字段名称。

- `description: String`

    字段描述。

- `data_type: DataType`

    字段的数据类型。请参见 [DataType](./Collections-DataType)。

- `element_type: Option<DataType>`

    `Array` 字段的元素数据类型。请参见 [DataType](./Collections-DataType)。

- `is_primary_key: bool`

    该字段是否为 Collection 的主键。

- `auto_id: bool`

    主键值是否由 Milvus 自动生成。

- `is_partition_key: bool`

    该字段是否为 Collection 的 Partition 键。

- `is_clustering_key: bool`

    该字段是否为 Collection 的聚簇键。

- `nullable: bool`

    该字段是否接受 null 值。

- `element_nullable: bool`

    该字段的元素是否可以为 null。支持 struct array 字段的 Array 子字段：此设置允许各个内部数组值为 null。本身为数组的 struct 子字段使用 `element_nullable` 指定内部值，并使用 `nullable` 指定整个内部数组。

- `is_dynamic: bool`

    该字段是否为动态（未定义）字段。

- `is_function_output: bool`

    该字段是否为 Collection 函数的输出。

- `default_value: Option<DefaultValue>`

    插入不包含此字段的行时使用的默认值。

- `type_params: HashMap<String, String>`

    字段级类型参数，例如 `max_length`、`dimension` 或 `max_capacity`。

- `index_params: HashMap<String, String>`

    字段级索引参数，例如 `index_type` 或 `metric_type`。

- `external_field: String`

    当字段由外部源提供后端支持时使用的外部字段名称。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用 SDK 默认值初始化的值。
- `name(value)` / `set_name(value)` / `get_name()` - 设置或返回字段名称。
- `description(value)` / `set_description(value)` / `get_description()` - 设置或返回描述。
- `data_type(value)` / `set_data_type(value)` / `get_data_type()` - 设置或返回数据类型。
- `element_type(value)` / `set_element_type(value)` / `get_element_type()` - 设置或返回元素类型。
- `primary_key(value)` / `set_primary_key(value)` / `is_primary_key()` - 设置或返回该字段是否为主键。
- `auto_id(value)` / `set_auto_id(value)` / `is_auto_id()` - 设置或返回主键是否自动生成。
- `partition_key(value)` / `set_partition_key(value)` / `is_partition_key()` - 设置或返回该字段是否为 Partition 键。
- `clustering_key(value)` / `set_clustering_key(value)` / `is_clustering_key()` - 设置或返回该字段是否为聚簇键。
- `nullable(value)` / `set_nullable(value)` / `is_nullable()` - 设置或返回该字段是否接受 null 值。
- `element_nullable(value)` / `set_element_nullable(value)` / `is_element_nullable()` - 设置或返回该字段的元素是否可以为 null。
- `default_value(value)` / `set_default_value(value)` / `get_default_value()` - 设置或返回默认值。
- `type_params(value)` / `set_type_params(value)` / `get_type_params()` - 设置或返回类型参数。
- `index_params(value)` / `set_index_params(value)` / `get_index_params()` - 设置或返回索引参数。
- `external_field(value)` / `set_external_field(value)` / `get_external_field()` - 设置或返回外部字段名称。
- `get_field_id()` - 返回字段 ID。
- `is_dynamic()` - 返回该字段是否为动态字段。
- `is_function_output()` - 返回该字段是否为函数输出。
- `dimension(value)` / `set_dimension(value)` / `get_dimension()` - 设置或返回向量维度。
- `max_length(value)` / `set_max_length(value)` / `get_max_length()` - 设置或返回 `VarChar` 字段的最大长度。
- `max_capacity(value)` / `set_max_capacity(value)` / `get_max_capacity()` - 设置或返回 `Array` 字段的最大容量。
- `enable_analyzer(value)` / `set_enable_analyzer(value)` / `is_analyzer_enabled()` - 设置或返回是否启用 Analyzer。
- `enable_match(value)` / `set_enable_match(value)` / `is_match_enabled()` - 设置或返回是否启用 BM25 匹配。
- `analyzer_params(value)` / `set_analyzer_params(value)` / `get_analyzer_params()` - 设置或返回 Analyzer 参数。
- `multi_analyzer_params(value)` / `set_multi_analyzer_params(value)` / `get_multi_analyzer_params()` - 设置或返回 multi-Analyzer 参数。
- `type_param(key, value)` - 设置一个类型参数。
- `index_param(key, value)` - 设置一个索引参数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用 SDK 默认值初始化的值。

- `name(value)` / `set_name(value)` / `get_name()`

    设置或返回字段名称。

- `description(value)` / `set_description(value)` / `get_description()`

    设置或返回描述。

- `data_type(value)` / `set_data_type(value)` / `get_data_type()`

    设置或返回数据类型。

- `element_type(value)` / `set_element_type(value)` / `get_element_type()`

    设置或返回元素类型。

- `primary_key(value)` / `set_primary_key(value)` / `is_primary_key()`

    设置或返回该字段是否为主键。

- `auto_id(value)` / `set_auto_id(value)` / `is_auto_id()`

    设置或返回主键是否自动生成。

- `partition_key(value)` / `set_partition_key(value)` / `is_partition_key()`

    设置或返回该字段是否为 Partition 键。

- `clustering_key(value)` / `set_clustering_key(value)` / `is_clustering_key()`

    设置或返回该字段是否为聚簇键。

- `nullable(value)` / `set_nullable(value)` / `is_nullable()`

    设置或返回该字段是否接受 null 值。

- `element_nullable(value)` / `set_element_nullable(value)` / `is_element_nullable()`

    设置或返回该字段的元素是否可以为 null。

- `default_value(value)` / `set_default_value(value)` / `get_default_value()`

    设置或返回默认值。

- `type_params(value)` / `set_type_params(value)` / `get_type_params()`

    设置或返回类型参数。

- `index_params(value)` / `set_index_params(value)` / `get_index_params()`

    设置或返回索引参数。

- `external_field(value)` / `set_external_field(value)` / `get_external_field()`

    设置或返回外部字段名称。

- `get_field_id()`

    返回字段 ID。

- `is_dynamic()`

    返回该字段是否为动态字段。

- `is_function_output()`

    返回该字段是否为函数输出。

- `dimension(value)` / `set_dimension(value)` / `get_dimension()`

    设置或返回向量维度。

- `max_length(value)` / `set_max_length(value)` / `get_max_length()`

    设置或返回 `VarChar` 字段的最大长度。

- `max_capacity(value)` / `set_max_capacity(value)` / `get_max_capacity()`

    设置或返回 `Array` 字段的最大容量。

- `enable_analyzer(value)` / `set_enable_analyzer(value)` / `is_analyzer_enabled()`

    设置或返回是否启用 Analyzer。

- `enable_match(value)` / `set_enable_match(value)` / `is_match_enabled()`

    设置或返回是否启用 BM25 匹配。

- `analyzer_params(value)` / `set_analyzer_params(value)` / `get_analyzer_params()`

    设置或返回 Analyzer 参数。

- `multi_analyzer_params(value)` / `set_multi_analyzer_params(value)` / `get_multi_analyzer_params()`

    设置或返回 multi-Analyzer 参数。

- `type_param(key, value)`

    设置一个类型参数。

- `index_param(key, value)`

    设置一个索引参数。

</NextChannel>

## 示例\{#example}

```rust
let field = FieldSchema::new()
    .name("id")
    .data_type(DataType::Int64)
    .primary_key(true)
    .auto_id(true);

let schema = CollectionSchema::new()
    .add_field(field)
    .add_field(
        FieldSchema::new()
            .name("embedding")
            .data_type(DataType::FloatVector)
            .dimension(4),
    )
    .add_field(
        FieldSchema::new()
            .name("tags")
            .data_type(DataType::Array)
            .element_type(DataType::VarChar)
            .max_capacity(8)
            .max_length(16)
            .nullable(true)
            .element_nullable(true),
    );

let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(schema)
    .build()?;
client.create_collection(request).await?;
```
