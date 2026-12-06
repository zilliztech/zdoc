---
title: "get_collection_stats() | Rust"
slug: /rust/rust/Collections-get_collection_stats
sidebar_label: "get_collection_stats()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Returns statistics for a collection, such as the row count. | Rust"
type: origin
token: shared-Collections-get_collection_stats
displayed_sidebar: rustSidebar

---

# get_collection_stats()

Returns statistics for a collection, such as the row count.

```rust
pub async fn get_collection_stats(&self, request: GetCollectionStatsRequest) -> Result<GetCollectionStatsResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = GetCollectionStatsRequest::builder()
    .collection_name("books")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to inspect. Required.

**RETURN TYPE:**

*Result\<GetCollectionStatsResponse\>*

**RETURNS:**

A **GetCollectionStatsResponse** containing the collection statistics. Returns an `Error` if the operation fails.

```rust
GetCollectionStatsResponse
    name() // -> &str
    row_count() // -> Option<i64>
    statistics() // -> &HashMap<String, String>
```

**METHODS:**

<NextChannel action="exclude">

- `name()` (*&str*) -

    The name of the collection the statistics describe.

- `row_count()` (*Option&lt;i64&gt;*) -

    The server-reported row count, when present.

- `statistics()` (*&HashMap&lt;String, String&gt;*) -

    The full key-value statistics map, including the server-reported row count when present.

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    The name of the collection the statistics describe.

- `row_count()` (*Option&lt;i64&gt;*)

    The server-reported row count, when present.

- `statistics()` (*&HashMap&lt;String, String&gt;*)

    The full key-value statistics map, including the server-reported row count when present.

</NextChannel>

## Example\{#example}

```rust
let request = GetCollectionStatsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.get_collection_stats(request).await?;
println!("row count: {:?}", resp.row_count());
```
