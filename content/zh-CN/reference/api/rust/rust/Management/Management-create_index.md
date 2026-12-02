---
title: "create_index() | Rust"
slug: /rust/rust/Management-create_index
sidebar_label: "create_index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在 Collection 的指定向量字段上创建索引。 | Rust"
type: origin
token: shared-Management-create_index
displayed_sidebar: rustSidebar

---

# create_index()

在 Collection 的指定向量字段上创建索引。

```rust
pub async fn create_index(&self, request: CreateIndexRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = CreateIndexRequest::builder()
    .collection_name("books")
    .index_params(vec![
        IndexParam::new()
            .field_name("embedding")
            .index_name("embedding_idx")
            .index_type(IndexType::AutoIndex)
            .metric_type(MetricType::Cosine),
    ])
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要创建索引的 Collection 名称。必需。

- `index_params: Vec<IndexParam>`

    索引配置，每个待索引向量字段对应一项。每个 `IndexParam` 指定字段、索引实现、度量类型及可选的额外参数。至少需要一项。使用 `index_param()` 添加一项。请参见 [IndexParam](./Collections-IndexParam)。

- `sync: bool`

    返回前是否等待索引构建完成。该值默认为 `true`。

- `timeout_ms: i64`

    等待索引构建时应用的超时时间，单位为毫秒。小于或等于零的值表示无限等待。该值默认为 `60000`。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`，失败时返回 `Error`。

## 示例\{#example}

```rust
let request = CreateIndexRequest::builder()
    .collection_name("books")
    .index_params(vec![
        IndexParam::new()
            .field_name("embedding")
            .index_name("embedding_idx")
            .index_type(IndexType::AutoIndex)
            .metric_type(MetricType::Cosine),
    ])
    .build()?;
client.create_index(request).await?;
```
