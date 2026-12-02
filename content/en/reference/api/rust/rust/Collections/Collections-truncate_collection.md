---
title: "truncate_collection() | Rust"
slug: /rust/rust/Collections-truncate_collection
sidebar_label: "truncate_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Removes all entities from a collection. | Rust"
type: origin
token: shared-Collections-truncate_collection
displayed_sidebar: rustSidebar

---

# truncate_collection()

Removes all entities from a collection.

```rust
pub async fn truncate_collection(&self, request: TruncateCollectionRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = TruncateCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to truncate. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = TruncateCollectionRequest::builder()
    .collection_name("books")
    .build()?;
client.truncate_collection(request).await?;
```
