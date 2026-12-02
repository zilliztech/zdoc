---
title: "drop_partition() | Rust"
slug: /rust/rust/Partitions-drop_partition
sidebar_label: "drop_partition()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops a partition and its associated index and segment data. | Rust"
type: origin
token: shared-Partitions-drop_partition
displayed_sidebar: rustSidebar

---

# drop_partition()

Drops a partition and its associated index and segment data.

```rust
pub async fn drop_partition(
    &self,
    request: DropPartitionRequest,
) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropPartitionRequest::builder()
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
let request = DropPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
client.drop_partition(request).await?;
```
