---
title: "IndexParam | Rust"
slug: /rust/rust/Collections-IndexParam
sidebar_label: "IndexParam"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此结构体保存用于为字段创建索引的参数。 | Rust"
type: origin
token: shared-Collections-IndexParam
displayed_sidebar: rustSidebar

---

# IndexParam

此结构体保存用于为字段创建索引的参数。

```rust
pub struct IndexParam
```

**参数：**

- `field_name: String`

    要为其创建索引的字段名称。

- `index_name: String`

    索引的名称。

- `index_type: IndexType`

    要使用的索引实现。该值默认为 `IndexType::Invalid`。请参见 [IndexType](./Management-IndexType)。

- `metric_type: Option<MetricType>`

    用于索引的距离或相似度度量。请参见 [MetricType](./Management-MetricType)。

- `extra_params: HashMap<String, String>`

    其他索引参数，例如 HNSW 的 `M` 或 `efConstruction`。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `field_name(value)` / `set_field_name(value)` / `get_field_name()` - 设置或返回字段名称。
- `index_name(value)` / `set_index_name(value)` / `get_index_name()` - 设置或返回索引名称。
- `index_type(value)` / `set_index_type(value)` / `get_index_type()` - 设置或返回索引类型。
- `metric_type(value)` / `set_metric_type(value)` / `get_metric_type()` - 设置或返回度量类型。
- `extra_params(value)` / `set_extra_params(value)` / `get_extra_params()` - 设置或返回额外参数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `field_name(value)` / `set_field_name(value)` / `get_field_name()`

    设置或返回字段名称。

- `index_name(value)` / `set_index_name(value)` / `get_index_name()`

    设置或返回索引名称。

- `index_type(value)` / `set_index_type(value)` / `get_index_type()`

    设置或返回索引类型。

- `metric_type(value)` / `set_metric_type(value)` / `get_metric_type()`

    设置或返回度量类型。

- `extra_params(value)` / `set_extra_params(value)` / `get_extra_params()`

    设置或返回额外参数。

</NextChannel>

## 示例\{#example}

```rust
let index = IndexParam::new()
    .field_name("embedding")
    .index_type(IndexType::Hnsw)
    .metric_type(MetricType::Cosine)
    .extra_params(HashMap::from([("M".to_owned(), "16".to_owned())]));

let request = CreateIndexRequest::builder()
    .collection_name("books")
    .index_params(vec![index])
    .build()?;
client.create_index(request).await?;
```
