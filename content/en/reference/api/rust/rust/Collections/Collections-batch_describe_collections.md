---
title: "batch_describe_collections() | Rust"
slug: /rust/rust/Collections-batch_describe_collections
sidebar_label: "batch_describe_collections()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Describes multiple collections in a single call. | Rust"
type: origin
token: shared-Collections-batch_describe_collections
displayed_sidebar: rustSidebar

---

# batch_describe_collections()

Describes multiple collections in a single call.

```rust
pub async fn batch_describe_collections(&self, request: BatchDescribeCollectionsRequest) -> Result<BatchDescribeCollectionsResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = BatchDescribeCollectionsRequest::builder()
    .collection_names(["books", "articles"])
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_names: Vec<String>`

    Names of the collections to describe. Use `collection_name()` to add one.

- `collection_ids: Vec<i64>`

    Collection IDs to describe, as an alternative to names. Use `collection_id()` to add one; each ID must be positive.

**RETURN TYPE:**

*Result\<BatchDescribeCollectionsResponse\>*

**RETURNS:**

A **BatchDescribeCollectionsResponse** containing the descriptions of the collections. Returns an `Error` if the operation fails.

```rust
BatchDescribeCollectionsResponse
    descriptions() // -> &[CollectionDesc]
```

**METHODS:**

<NextChannel action="exclude">

- `descriptions()` (*&[CollectionDesc]*) -

    The descriptions of the collections. See [CollectionDesc](./Collections-CollectionDesc).

</NextChannel>

<NextChannel action="include">

- `descriptions()` (*&[CollectionDesc]*)

    The descriptions of the collections. See [CollectionDesc](./Collections-CollectionDesc).

</NextChannel>

## Example\{#example}

```rust
let request = BatchDescribeCollectionsRequest::builder()
    .collection_names(["books", "articles"])
    .build()?;
let resp = client.batch_describe_collections(request).await?;
for desc in resp.descriptions() {
    println!("name: {}", desc.get_collection_name());
}
```
