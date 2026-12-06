---
title: "CollectionDesc | Rust"
slug: /rust/rust/Collections-CollectionDesc
sidebar_label: "CollectionDesc"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "该结构体描述 Collection 的 Schema 和元数据，这些内容由 describe collection 操作返回。 | Rust"
type: origin
token: shared-Collections-CollectionDesc
displayed_sidebar: rustSidebar

---

# CollectionDesc

该结构体描述 Collection 的 Schema 和元数据，这些内容由 describe collection 操作返回。

```rust
pub struct CollectionDesc
```

**参数：**

- `database_name: String`

    包含该 Collection 的 Database 名称。

- `collection_name: String`

    Collection 的名称。

- `description: String`

    Collection 的描述。

- `num_partitions: i64`

    Collection 中的 Partition 数量。

- `field_names: Vec<String>`

    Collection Schema 中所有字段的名称。

- `vector_field_names: Vec<String>`

    Collection Schema 中所有向量字段的名称。

- `primary_field_name: String`

    主键字段的名称。

- `enable_dynamic_field: bool`

    是否启用动态字段。该值默认为 `true`。

- `auto_id: bool`

    主键是否自动生成。该值默认为 `false`。

- `num_shards: i64`

    分片数量。该值默认为 `1`。

- `schema: CollectionSchema`

    Collection 的 Schema。请参见 [CollectionSchema](./Collections-CollectionSchema)。

- `collection_id: i64`

    Collection 的 ID。

- `aliases: Vec<String>`

    Collection 的别名。

- `created_time: u64`

    Collection 的创建时间戳。

- `created_utc_time: u64`

    Collection 的 UTC 创建时间戳。

- `update_time: u64`

    Collection 的最后更新时间戳。

- `consistency_level: ConsistencyLevel`

    Collection 的默认一致性级别。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `properties: HashMap<String, String>`

    Collection 属性。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `database_name(value)` / `set_database_name(value)` / `get_database_name()` - 设置或返回 Database 名称。
- `collection_name(value)` / `set_collection_name(value)` / `get_collection_name()` - 设置或返回 Collection 名称。
- `description(value)` / `set_description(value)` / `get_description()` - 设置或返回描述。
- `num_partitions(value)` / `set_num_partitions(value)` / `get_num_partitions()` - 设置或返回 Partition 数量。
- `field_names(value)` / `set_field_names(value)` / `get_field_names()` - 设置或返回字段名称。
- `add_field_name(value)` - 追加字段名称。
- `vector_field_names(value)` / `set_vector_field_names(value)` / `get_vector_field_names()` - 设置或返回向量字段名称。
- `add_vector_field_name(value)` - 追加向量字段名称。
- `primary_field_name(value)` / `set_primary_field_name(value)` / `get_primary_field_name()` - 设置或返回主键字段名称。
- `enable_dynamic_field(value)` / `set_enable_dynamic_field(value)` / `is_dynamic_field_enabled()` - 设置或返回是否启用动态字段。
- `auto_id(value)` / `set_auto_id(value)` / `get_auto_id()` - 设置或返回主键是否自动生成。
- `num_shards(value)` / `set_num_shards(value)` / `get_num_shards()` - 设置或返回分片数量。
- `schema(value)` / `set_schema(value)` / `get_schema()` - 设置或返回 Collection 的 Schema。
- `collection_id(value)` / `set_collection_id(value)` / `get_collection_id()` - 设置或返回 Collection ID。
- `aliases(value)` / `set_aliases(value)` / `get_aliases()` - 设置或返回别名。
- `add_alias(value)` - 追加别名。
- `created_time(value)` / `set_created_time(value)` / `get_created_time()` - 设置或返回创建时间戳。
- `created_utc_time(value)` / `set_created_utc_time(value)` / `get_created_utc_time()` - 设置或返回 UTC 创建时间戳。
- `update_time(value)` / `set_update_time(value)` / `get_update_time()` - 设置或返回更新时间戳。
- `consistency_level(value)` / `set_consistency_level(value)` / `get_consistency_level()` - 设置或返回一致性级别。
- `consistency_level_name()` - 以字符串形式返回一致性级别。
- `properties(value)` / `set_properties(value)` / `get_properties()` - 设置或返回属性。
- `get_external_source()` - 返回底层 Schema 的外部源。
- `get_external_spec()` - 返回底层 Schema 的外部规范。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `database_name(value)` / `set_database_name(value)` / `get_database_name()`

    设置或返回 Database 名称。

- `collection_name(value)` / `set_collection_name(value)` / `get_collection_name()`

    设置或返回 Collection 名称。

- `description(value)` / `set_description(value)` / `get_description()`

    设置或返回描述。

- `num_partitions(value)` / `set_num_partitions(value)` / `get_num_partitions()`

    设置或返回 Partition 数量。

- `field_names(value)` / `set_field_names(value)` / `get_field_names()`

    设置或返回字段名称。

- `add_field_name(value)`

    追加字段名称。

- `vector_field_names(value)` / `set_vector_field_names(value)` / `get_vector_field_names()`

    设置或返回向量字段名称。

- `add_vector_field_name(value)`

    追加向量字段名称。

- `primary_field_name(value)` / `set_primary_field_name(value)` / `get_primary_field_name()`

    设置或返回主键字段名称。

- `enable_dynamic_field(value)` / `set_enable_dynamic_field(value)` / `is_dynamic_field_enabled()`

    设置或返回是否启用动态字段。

- `auto_id(value)` / `set_auto_id(value)` / `get_auto_id()`

    设置或返回主键是否自动生成。

- `num_shards(value)` / `set_num_shards(value)` / `get_num_shards()`

    设置或返回分片数量。

- `schema(value)` / `set_schema(value)` / `get_schema()`

    设置或返回 Collection 的 Schema。

- `collection_id(value)` / `set_collection_id(value)` / `get_collection_id()`

    设置或返回 Collection ID。

- `aliases(value)` / `set_aliases(value)` / `get_aliases()`

    设置或返回别名。

- `add_alias(value)`

    追加别名。

- `created_time(value)` / `set_created_time(value)` / `get_created_time()`

    设置或返回创建时间戳。

- `created_utc_time(value)` / `set_created_utc_time(value)` / `get_created_utc_time()`

    设置或返回 UTC 创建时间戳。

- `update_time(value)` / `set_update_time(value)` / `get_update_time()`

    设置或返回更新时间戳。

- `consistency_level(value)` / `set_consistency_level(value)` / `get_consistency_level()`

    设置或返回一致性级别。

- `consistency_level_name()`

    以字符串形式返回一致性级别。

- `properties(value)` / `set_properties(value)` / `get_properties()`

    设置或返回属性。

- `get_external_source()`

    返回底层 Schema 的外部源。

- `get_external_spec()`

    返回底层 Schema 的外部规范。

</NextChannel>

## 示例\{#example}

```rust
let request = DescribeCollectionRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.describe_collection(request).await?;
let desc = resp.description();
println!("{}", desc.get_collection_name());
```
