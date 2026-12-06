---
title: "has_collection() | Rust"
slug: /rust/rust/Collections-has_collection
sidebar_label: "has_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Checks whether a collection exists in the request's database. | Rust"
type: origin
token: shared-Collections-has_collection
displayed_sidebar: rustSidebar

---

# has_collection()

Checks whether a collection exists in the request's database.

```rust
pub async fn has_collection(&self, request: HasCollectionRequest) -> Result<HasCollectionResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = HasCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to check. Required.

**RETURN TYPE:**

*Result\<HasCollectionResponse\>*

**RETURNS:**

A **HasCollectionResponse** indicating whether the collection exists. Returns an `Error` if the operation fails.

```rust
HasCollectionResponse
    exists() // -> bool
```

**METHODS:**

<NextChannel action="exclude">

- `exists()` (*bool*) -

    Whether the collection exists.

</NextChannel>

<NextChannel action="include">

- `exists()` (*bool*)

    Whether the collection exists.

</NextChannel>

## Example\{#example}

```rust
let request = HasCollectionRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.has_collection(request).await?;
println!("exists: {}", resp.exists());
```
