---
title: "refresh_load() | Rust"
slug: /rust/rust/Collections-refresh_load
sidebar_label: "refresh_load()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "刷新查询节点上已加载的 Collection 或其 Partition。 | Rust"
type: origin
token: shared-Collections-refresh_load
displayed_sidebar: rustSidebar

---

# refresh_load()

刷新查询节点上已加载的 Collection 或其 Partition。

```rust
pub async fn refresh_load(&self, request: RefreshLoadRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = RefreshLoadRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要刷新的 Collection 名称。必填。

- `sync: bool`

    是否轮询直至刷新后的加载完成。该值默认为 `true`。

- `timeout_ms: i64`

    刷新等待的总超时时间，单位为毫秒；小于或等于 0 的值表示无限期等待。该值默认为 `60000`。

**返回类型：**

*Result\<()\>*

**返回：**

返回一个表示成功的空结果。当新数据或索引发生更改，且必须更新现有已加载视图时，请使用此方法。如果操作失败，则返回 `Error`。

## 示例\{#example}

```rust
let request = RefreshLoadRequest::builder()
    .collection_name("books")
    .build()?;
client.refresh_load(request).await?;
```
