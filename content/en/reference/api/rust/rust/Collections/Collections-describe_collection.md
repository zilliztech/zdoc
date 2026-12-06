---
title: "describe_collection() | Rust"
slug: /rust/rust/Collections-describe_collection
sidebar_label: "describe_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Describes the schema and properties of a collection. | Rust"
type: origin
token: shared-Collections-describe_collection
displayed_sidebar: rustSidebar

---

# describe_collection()

Describes the schema and properties of a collection.

```rust
pub async fn describe_collection(&self, request: DescribeCollectionRequest) -> Result<DescribeCollectionResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = DescribeCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to describe. Required.

**RETURN TYPE:**

*Result\<DescribeCollectionResponse\>*

**RETURNS:**

A **DescribeCollectionResponse** containing the description of the specified collection. Returns an `Error` if the operation fails.

```rust
DescribeCollectionResponse
    description() // -> &CollectionDesc
```

**METHODS:**

<NextChannel action="exclude">

- `description()` (*&CollectionDesc*) -

    The collection description, including its schema, shards, partitions, aliases, consistency level, and properties. See [CollectionDesc](./Collections-CollectionDesc).

</NextChannel>

<NextChannel action="include">

- `description()` (*&CollectionDesc*)

    The collection description, including its schema, shards, partitions, aliases, consistency level, and properties. See [CollectionDesc](./Collections-CollectionDesc).

</NextChannel>

## Example\{#example}

```rust
let request = DescribeCollectionRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.describe_collection(request).await?;
println!("name: {}", resp.description().get_collection_name());
```
