---
title: "load_partitions() | Rust"
slug: /rust/rust/Partitions-load_partitions
sidebar_label: "load_partitions()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "将所选 Partition 加载到查询节点内存中。同步请求会轮询加载状态，直至加载完成；异步请求在服务器接受加载操作后即返回。 | Rust"
type: origin
token: shared-Partitions-load_partitions
displayed_sidebar: rustSidebar

---

# load_partitions()

将所选 Partition 加载到查询节点内存中。同步请求会轮询加载状态，直至加载完成；异步请求在服务器接受加载操作后即返回。

```rust
pub async fn load_partitions(
    &self,
    mut request: LoadPartitionsRequest,
) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = LoadPartitionsRequest::builder()
    .collection_name("quick_setup")
    .partition_names(["partitionA", "partitionB"])
    .sync(true)
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；该值为空时使用默认 Database。

- `collection_name: String`

    Collection 的名称。必填。

- `partition_names: Vec<String>`

    要加载的 Partition 的名称。必须至少包含一个值。必填。

- `sync: bool`

    返回前是否等待 Partition 完全加载。该值默认为 `true`。

- `replica_number: i32`

    要创建的副本数。必须大于零。该值默认为 `1`。

- `timeout_ms: i64`

    整体加载等待超时，单位为毫秒。该值小于或等于零时表示无限等待。该值默认为 `60000`。

- `refresh: bool`

    是否加载批量导入接口新生成的 Segment。该值默认为 `false`。

- `load_fields: Vec<String>`

    要加载的字段的名称。

- `skip_load_dynamic_field: bool`

    是否跳过加载动态字段。该值默认为 `false`。

- `resource_groups: Vec<String>`

    Partition 加载到的资源组；该值为空时使用默认资源组。

- `load_priority: Option<String>`

    作为 `load_priority` 加载参数传递的加载优先级；例如，`"low"` 表示使用比默认值更低的优先级。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`，失败时返回 `Error`。

## 示例\{#example}

```rust
let request = LoadPartitionsRequest::builder()
    .collection_name("quick_setup")
    .partition_names(["partitionA", "partitionB"])
    .build()?;
client.load_partitions(request).await?;
```
