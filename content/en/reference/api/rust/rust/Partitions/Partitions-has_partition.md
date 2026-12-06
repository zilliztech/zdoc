---
title: "has_partition() | Rust"
slug: /rust/rust/Partitions-has_partition
sidebar_label: "has_partition()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Checks whether a named partition exists in a collection. | Rust"
type: origin
token: shared-Partitions-has_partition
displayed_sidebar: rustSidebar

---

# has_partition()

Checks whether a named partition exists in a collection.

```rust
pub async fn has_partition(
    &self,
    request: HasPartitionRequest,
) -> Result<HasPartitionResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = HasPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection. Required.

- `partition_name: String`

    Name of the partition. Required.

**RETURN TYPE:**

*Result\<HasPartitionResponse\>*

**RETURNS:**

A **HasPartitionResponse** indicating whether the partition exists. Returns an `Error` if the operation fails.

```rust
HasPartitionResponse
    exists() // -> bool
```

**METHODS:**

<NextChannel action="exclude">

- `exists()` (*bool*) -

    Whether the partition exists.

</NextChannel>

<NextChannel action="include">

- `exists()` (*bool*)

    Whether the partition exists.

</NextChannel>

## Example\{#example}

```rust
let request = HasPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
let resp = client.has_partition(request).await?;
println!("exists: {}", resp.exists());
```
