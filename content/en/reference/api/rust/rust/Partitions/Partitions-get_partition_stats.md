---
title: "get_partition_stats() | Rust"
slug: /rust/rust/Partitions-get_partition_stats
sidebar_label: "get_partition_stats()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Returns server-reported statistics for a partition, including its row count. | Rust"
type: origin
token: shared-Partitions-get_partition_stats
displayed_sidebar: rustSidebar

---

# get_partition_stats()

Returns server-reported statistics for a partition, including its row count.

```rust
pub async fn get_partition_stats(
    &self,
    request: GetPartitionStatsRequest,
) -> Result<GetPartitionStatsResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = GetPartitionStatsRequest::builder()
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

*Result\<GetPartitionStatsResponse\>*

**RETURNS:**

A **GetPartitionStatsResponse** containing the partition statistics. Returns an `Error` if the operation fails.

```rust
GetPartitionStatsResponse
    name() // -> &str
    row_count() // -> Option<i64>
    statistics() // -> &HashMap<String, String>
```

**METHODS:**

<NextChannel action="exclude">

- `name()` (*&str*) -

    The name of the partition the statistics describe.

- `row_count()` (*Option&lt;i64&gt;*) -

    The server-reported row count, when present.

- `statistics()` (*&HashMap&lt;String, String&gt;*) -

    The full key-value statistics map, including the server-reported row count when present.

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    The name of the partition the statistics describe.

- `row_count()` (*Option&lt;i64&gt;*)

    The server-reported row count, when present.

- `statistics()` (*&HashMap&lt;String, String&gt;*)

    The full key-value statistics map, including the server-reported row count when present.

</NextChannel>

## Example\{#example}

```rust
let request = GetPartitionStatsRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
let resp = client.get_partition_stats(request).await?;
println!("row_count: {:?}", resp.row_count());
```
