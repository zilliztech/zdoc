---
title: "list_snapshots() | Rust"
slug: /rust/rust/Snapshots-list_snapshots
sidebar_label: "list_snapshots()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists snapshot names for a collection, or for the whole database when the collection name is omitted. | Rust"
type: origin
token: shared-Snapshots-list_snapshots
displayed_sidebar: rustSidebar

---

# list_snapshots()

Lists snapshot names for a collection, or for the whole database when the collection name is omitted.

```rust
pub async fn list_snapshots(&self, request: ListSnapshotsRequest) -> Result<ListSnapshotsResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = ListSnapshotsRequest::builder()
    .collection_name("books")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection whose snapshots are listed. When empty, all snapshots in the database are returned.

**RETURN TYPE:**

*Result\<ListSnapshotsResponse\>*

**RETURNS:**

A **ListSnapshotsResponse** containing the names of the snapshots. Returns an `Error` if the operation fails.

```rust
ListSnapshotsResponse
    snapshots() // -> &[String]
```

**METHODS:**

<NextChannel action="exclude">

- `snapshots()` (*&[String]*) -

    The names of the snapshots.

</NextChannel>

<NextChannel action="include">

- `snapshots()` (*&[String]*)

    The names of the snapshots.

</NextChannel>

## Example\{#example}

```rust
let request = ListSnapshotsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_snapshots(request).await?;
for name in resp.snapshots() {
    println!("snapshot: {name}");
}
```
