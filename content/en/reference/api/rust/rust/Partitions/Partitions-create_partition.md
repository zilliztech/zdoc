---
title: "create_partition() | Rust"
slug: /rust/rust/Partitions-create_partition
sidebar_label: "create_partition()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Creates a named partition in an existing collection. | Rust"
type: origin
token: shared-Partitions-create_partition
displayed_sidebar: rustSidebar

---

# create_partition()

Creates a named partition in an existing collection.

```rust
pub async fn create_partition(
    &self,
    request: CreatePartitionRequest,
) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = CreatePartitionRequest::builder()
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

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success, or `Error` on failure.

## Example\{#example}

```rust
let request = CreatePartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
client.create_partition(request).await?;
```
