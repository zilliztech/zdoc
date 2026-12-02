---
title: "release_collection() | Rust"
slug: /rust/rust/Collections-release_collection
sidebar_label: "release_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Releases a collection's loaded data from query nodes while retaining its definition. | Rust"
type: origin
token: shared-Collections-release_collection
displayed_sidebar: rustSidebar

---

# release_collection()

Releases a collection's loaded data from query nodes while retaining its definition.

```rust
pub async fn release_collection(&self, request: ReleaseCollectionRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = ReleaseCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to release. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = ReleaseCollectionRequest::builder()
    .collection_name("books")
    .build()?;
client.release_collection(request).await?;
```
