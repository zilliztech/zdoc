---
title: "describe_snapshot() | Rust"
slug: /rust/rust/Snapshots-describe_snapshot
sidebar_label: "describe_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Describes a snapshot of a collection. | Rust"
type: origin
token: shared-Snapshots-describe_snapshot
displayed_sidebar: rustSidebar

---

# describe_snapshot()

Describes a snapshot of a collection.

```rust
pub async fn describe_snapshot(&self, request: DescribeSnapshotRequest) -> Result<DescribeSnapshotResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = DescribeSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection that owns the snapshot. Required.

- `snapshot_name: String`

    Name of the snapshot to describe. Required.

**RETURN TYPE:**

*Result\<DescribeSnapshotResponse\>*

**RETURNS:**

A **DescribeSnapshotResponse** containing the snapshot details. Returns an `Error` if the operation fails.

```rust
DescribeSnapshotResponse
    name() // -> &str
    description() // -> &str
    collection_name() // -> &str
    partition_names() // -> &[String]
    create_ts() // -> i64
    s3_location() // -> &str
```

**METHODS:**

<NextChannel action="exclude">

- `name()` (*&str*) -

    The name of the snapshot.

- `description()` (*&str*) -

    The description of the snapshot.

- `collection_name()` (*&str*) -

    The collection the snapshot was taken from.

- `partition_names()` (*&[String]*) -

    The partitions covered by the snapshot.

- `create_ts()` (*i64*) -

    The timestamp when the snapshot was created.

- `s3_location()` (*&str*) -

    The S3 location of the snapshot data.

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    The name of the snapshot.

- `description()` (*&str*)

    The description of the snapshot.

- `collection_name()` (*&str*)

    The collection the snapshot was taken from.

- `partition_names()` (*&[String]*)

    The partitions covered by the snapshot.

- `create_ts()` (*i64*)

    The timestamp when the snapshot was created.

- `s3_location()` (*&str*)

    The S3 location of the snapshot data.

</NextChannel>

## Example\{#example}

```rust
let request = DescribeSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
let resp = client.describe_snapshot(request).await?;
println!("created at {}", resp.create_ts());
```
