---
title: "release_collection() | Rust"
slug: /rust/rust/Collections-release_collection
sidebar_label: "release_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从查询节点释放 Collection 已加载的数据，同时保留其定义。 | Rust"
type: origin
token: shared-Collections-release_collection
displayed_sidebar: rustSidebar

---

# release_collection()

从查询节点释放 Collection 已加载的数据，同时保留其定义。

```rust
pub async fn release_collection(&self, request: ReleaseCollectionRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = ReleaseCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要释放的 Collection 名称。必填。

**返回类型：**

*Result\<()\>*

**返回值：**

返回表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = ReleaseCollectionRequest::builder()
    .collection_name("books")
    .build()?;
client.release_collection(request).await?;
```
