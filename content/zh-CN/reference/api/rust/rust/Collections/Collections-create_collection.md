---
title: "create_collection() | Rust"
slug: /rust/rust/Collections-create_collection
sidebar_label: "create_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "创建 Collection，并可选创建其索引和加载状态。 | Rust"
type: origin
token: shared-Collections-create_collection
displayed_sidebar: rustSidebar

---

# create_collection()

创建 Collection，并可选创建其索引和加载状态。

```rust
pub async fn create_collection(&self, request: impl Into<CreateCollectionRequest>) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(
        CollectionSchema::new()
            .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
            .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(4)),
    )
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要创建的 Collection 的名称。必需。

- `description: Option<String>`

    Collection 的可选描述。

- `schema: Option<CollectionSchema>`

    Collection 的 Schema，包括其字段。必须恰好包含一个主键字段。必需。请参见 [CollectionSchema](./Collections-CollectionSchema)。

    结构体字段通过 [StructFieldSchema](./Collections-StructFieldSchema) 配置；对于 `mmap.enabled` 和 `warmup` 等结构体级参数，请使用 `type_param()`。

- `num_partitions: i64`

    要创建的 Partition 数量。该值默认为 `0`。

- `num_shards: i32`

    Collection 的分片数量。该值默认为 `1`。

- `consistency_level: ConsistencyLevel`

    Collection 上读取操作的默认一致性级别。该值默认为 `Bounded`。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `index_params: Vec<IndexParam>`

    与 Collection 一同创建的索引参数。使用 `index_param()` 添加一个索引参数。请参见 [IndexParam](./Collections-IndexParam)。

- `properties: HashMap<String, String>`

    Collection 属性，例如 TTL 设置。

### 简单 Collection 请求语法\{#simple-collection-request-syntax}

```rust
let request = CreateSimpleCollectionRequest::builder()
    .collection_name("quick_setup")
    .dimension(128)
    .metric_type(MetricType::Cosine)
    .build()?;
```

`CreateSimpleCollectionRequest` 会在分发前转换为 `CreateCollectionRequest`，因此会传递给同一个 `create_collection` 方法。

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要创建的 Collection 的名称。必需。

- `dimension: u32`

    浮点向量字段的维度。必须大于 0。

- `primary_field: String`

    主键字段的名称。该值默认为 `id`。

- `primary_field_type: DataType`

    主键的数据类型；必须为 `Int64` 或 `VarChar`。该值默认为 `Int64`。请参见 [DataType](./Collections-DataType)。

- `id_type: Option<String>`

    主键类型的原始别名：`int` 映射到 `Int64`，`string` 或 `str` 映射到 `VarChar`。

- `max_length: u32`

    `VarChar` 主键的最大长度。该值默认为 `65535`。

- `vector_field: String`

    浮点向量字段的名称。该值默认为 `vector`。

- `auto_id: bool`

    主键是否自动生成。该值默认为 `false`。

- `enable_dynamic_field: bool`

    是否启用动态字段。该值默认为 `true`。

- `consistency_level: ConsistencyLevel`

    Collection 上读取操作的默认一致性级别。该值默认为 `Bounded`。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `metric_type: MetricType`

    在向量字段上创建的 AutoIndex 所使用的度量类型。该值默认为 `Cosine`。请参见 [MetricType](./Management-MetricType)。

- `num_shards: i32`

    Collection 的分片数量。该值默认为 `1`。

- `num_partitions: i64`

    要创建的 Partition 数量。该值默认为 `0`。

- `properties: HashMap<String, String>`

    Collection 属性。

- `description: Option<String>`

    Collection 的可选描述。

**返回类型：**

*Result\<()\>*

**返回值：**

返回一个表示成功的空结果。如果提供了索引参数，索引创建和加载会作为异步后续操作继续进行。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(
        CollectionSchema::new()
            .add_field(FieldSchema::new().name("id").data_type(DataType::Int64).primary_key(true))
            .add_field(FieldSchema::new().name("embedding").data_type(DataType::FloatVector).dimension(4)),
    )
    .build()?;
client.create_collection(request).await?;
```
