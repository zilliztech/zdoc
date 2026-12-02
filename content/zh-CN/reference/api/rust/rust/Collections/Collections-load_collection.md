---
title: "load_collection() | Rust"
slug: /rust/rust/Collections-load_collection
sidebar_label: "load_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "将 Collection 数据加载到查询节点内存中。 | Rust"
type: origin
token: shared-Collections-load_collection
displayed_sidebar: rustSidebar

---

# load_collection()

将 Collection 数据加载到查询节点内存中。

```rust
pub async fn load_collection(&self, request: LoadCollectionRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = LoadCollectionRequest::builder()
    .collection_name("books")
    .replica_number(1)
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要加载的 Collection 名称。必需。

- `sync: bool`

    是否在返回前等待加载完成。该值默认为 `true`。当该值为 `false` 时，该方法会在加载请求被接受后返回。

- `replica_number: i32`

    要加载的副本数。该值默认为 `1`。

- `timeout_ms: i64`

    加载等待的总超时时间，单位为毫秒；小于或等于零的值表示无限期等待。该值默认为 `60000`。

- `refresh: bool`

    是否刷新已加载的视图。该值默认为 `false`。

- `load_fields: Vec<String>`

    要加载的字段子集。

- `skip_load_dynamic_field: bool`

    是否跳过加载动态字段。该值默认为 `false`。

- `resource_groups: Vec<String>`

    承载已加载副本的资源组。

- `load_priority: Option<String>`

    作为 `load_priority` 加载参数传递的加载优先级，例如 `low`。

**返回类型：**

*Result\<()\>*

**返回：**

返回一个表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = LoadCollectionRequest::builder()
    .collection_name("books")
    .replica_number(1)
    .build()?;
client.load_collection(request).await?;
```
