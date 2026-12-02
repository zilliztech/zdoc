---
title: "drop_collection() | Rust"
slug: /rust/rust/Collections-drop_collection
sidebar_label: "drop_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops a collection together with its partitions, indexes, and stored segments. | Rust"
type: origin
token: shared-Collections-drop_collection
displayed_sidebar: rustSidebar

---

# drop_collection()

Drops a collection together with its partitions, indexes, and stored segments.

```rust
pub async fn drop_collection(&self, request: DropCollectionRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to drop. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. This operation is destructive and cannot be undone. Returns `Error` on failure.

## Example\{#example}

```rust
let request = DropCollectionRequest::builder()
    .collection_name("books")
    .build()?;
client.drop_collection(request).await?;
```
