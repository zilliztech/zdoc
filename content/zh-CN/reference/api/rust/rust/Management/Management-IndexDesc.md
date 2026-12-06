---
title: "IndexDesc | Rust"
slug: /rust/rust/Management-IndexDesc
sidebar_label: "IndexDesc"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此结构描述由 describe 或 list index 操作返回的现有索引的配置和状态。 | Rust"
type: origin
token: shared-Management-IndexDesc
displayed_sidebar: rustSidebar

---

# IndexDesc

此结构描述由 describe 或 list index 操作返回的现有索引的配置和状态。

```rust
pub struct IndexDesc
```

**参数：**

- `index_name: String`

    索引的名称。

- `index_id: i64`

    索引的 ID。

- `field_name: String`

    建立索引的字段的名称。

- `index_type: IndexType`

    所使用的索引实现。默认为 `IndexType::Invalid`。请参见 [IndexType](./Management-IndexType)。

- `metric_type: MetricType`

    所使用的距离或相似度度量。默认为 `MetricType::Default`。请参见 [MetricType](./Management-MetricType)。

- `extra_params: HashMap<String, String>`

    附加的索引参数。

- `indexed_rows: i64`

    已建立索引的行数。

- `total_rows: i64`

    要建立索引的行总数。

- `pending_rows: i64`

    等待建立索引的行数。

- `state: IndexStateCode`

    索引的构建状态。默认为 `IndexStateCode::None`。

    此枚举表示索引的构建状态，该状态在每个 [IndexDesc](./Management-IndexDesc) 中返回。

    ```rust
    pub enum IndexStateCode {
        None,
        Unissued,
        InProgress,
        Finished,
        Failed,
        Retry,
    }
    ```

    **常量：**

    - **None**

        尚未为该字段创建任何索引。这是默认值。

    - **Unissued**

        索引构建任务已创建，但尚未开始运行。

    - **InProgress**

        索引构建目前正在进行中。

    - **Finished**

        索引构建已成功完成。

    - **Failed**

        索引构建失败。

    - **Retry**

        索引构建失败，但将会重试。

- `failure_reason: String`

    索引构建失败时的失败原因。

- `min_version: i32`

    与该索引兼容的最低 Milvus 版本。

- `max_version: i32`

    与该索引兼容的最高 Milvus 版本。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `index_name(value)` / `set_index_name(value)` / `get_index_name()` - 设置或返回索引名称。
- `index_id(value)` / `set_index_id(value)` / `get_index_id()` - 设置或返回索引 ID。
- `field_name(value)` / `set_field_name(value)` / `get_field_name()` - 设置或返回字段名称。
- `index_type(value)` / `set_index_type(value)` / `get_index_type()` - 设置或返回索引类型。
- `metric_type(value)` / `set_metric_type(value)` / `get_metric_type()` - 设置或返回度量类型。
- `extra_params(value)` / `set_extra_params(value)` / `get_extra_params()` - 设置或返回附加参数。
- `indexed_rows(value)` / `set_indexed_rows(value)` / `get_indexed_rows()` - 设置或返回已建立索引的行数。
- `total_rows(value)` / `set_total_rows(value)` / `get_total_rows()` - 设置或返回行总数。
- `pending_rows(value)` / `set_pending_rows(value)` / `get_pending_rows()` - 设置或返回等待建立索引的行数。
- `state(value)` / `set_state(value)` / `get_state()` - 设置或返回构建状态。
- `failure_reason(value)` / `set_failure_reason(value)` / `get_failure_reason()` - 设置或返回失败原因。
- `min_version(value)` / `set_min_version(value)` / `get_min_version()` - 设置或返回最低版本。
- `max_version(value)` / `set_max_version(value)` / `get_max_version()` - 设置或返回最高版本。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `index_name(value)` / `set_index_name(value)` / `get_index_name()`

    设置或返回索引名称。

- `index_id(value)` / `set_index_id(value)` / `get_index_id()`

    设置或返回索引 ID。

- `field_name(value)` / `set_field_name(value)` / `get_field_name()`

    设置或返回字段名称。

- `index_type(value)` / `set_index_type(value)` / `get_index_type()`

    设置或返回索引类型。

- `metric_type(value)` / `set_metric_type(value)` / `get_metric_type()`

    设置或返回度量类型。

- `extra_params(value)` / `set_extra_params(value)` / `get_extra_params()`

    设置或返回附加参数。

- `indexed_rows(value)` / `set_indexed_rows(value)` / `get_indexed_rows()`

    设置或返回已建立索引的行数。

- `total_rows(value)` / `set_total_rows(value)` / `get_total_rows()`

    设置或返回行总数。

- `pending_rows(value)` / `set_pending_rows(value)` / `get_pending_rows()`

    设置或返回等待建立索引的行数。

- `state(value)` / `set_state(value)` / `get_state()`

    设置或返回构建状态。

- `failure_reason(value)` / `set_failure_reason(value)` / `get_failure_reason()`

    设置或返回失败原因。

- `min_version(value)` / `set_min_version(value)` / `get_min_version()`

    设置或返回最低版本。

- `max_version(value)` / `set_max_version(value)` / `get_max_version()`

    设置或返回最高版本。

</NextChannel>

## 示例\{#example}

```rust
let request = DescribeIndexRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .build()?;
let resp = client.describe_index(request).await?;
for desc in resp.indexes() {
    println!("state: {:?}", desc.get_state());
}
```
