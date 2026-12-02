---
title: "create_index() | Rust"
slug: /rust/rust/Management-create_index
sidebar_label: "create_index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Creates an index on the specified vector field of a collection. | Rust"
type: origin
token: shared-Management-create_index
displayed_sidebar: rustSidebar

---

# create_index()

Creates an index on the specified vector field of a collection.

```rust
pub async fn create_index(&self, request: CreateIndexRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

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

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to index. Required.

- `index_params: Vec<IndexParam>`

    Index configurations, one per vector field to index. Each `IndexParam` names the field, the index implementation, the metric type, and optional extra parameters. At least one is required. Use `index_param()` to add one. See [IndexParam](./Collections-IndexParam).

- `sync: bool`

    Whether to wait for the index build to finish before returning. Defaults to `true`.

- `timeout_ms: i64`

    Timeout in milliseconds applied while waiting for the index build. A value less than or equal to zero waits indefinitely. Defaults to `60000`.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success, or an `Error` on failure.

## Example\{#example}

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
