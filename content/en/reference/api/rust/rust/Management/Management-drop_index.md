---
title: "drop_index() | Rust"
slug: /rust/rust/Management-drop_index
sidebar_label: "drop_index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops an index from a collection. | Rust"
type: origin
token: shared-Management-drop_index
displayed_sidebar: rustSidebar

---

# drop_index()

Drops an index from a collection.

```rust
pub async fn drop_index(&self, request: DropIndexRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropIndexRequest::builder()
    .collection_name("books")
    .field_name("embedding")
    .index_name("embedding_idx")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection whose index to drop. Required.

- `field_name: String`

    Name of the indexed field.

- `index_name: String`

    Name of the index to drop. When empty, the index on `field_name` is dropped.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success, or an `Error` on failure.

## Example\{#example}

```rust
let request = DropIndexRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .build()?;
client.drop_index(request).await?;
```
