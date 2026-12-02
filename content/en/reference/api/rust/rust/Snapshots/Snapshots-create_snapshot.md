---
title: "create_snapshot() | Rust"
slug: /rust/rust/Snapshots-create_snapshot
sidebar_label: "create_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Creates a snapshot of a collection. | Rust"
type: origin
token: shared-Snapshots-create_snapshot
displayed_sidebar: rustSidebar

---

# create_snapshot()

Creates a snapshot of a collection.

```rust
pub async fn create_snapshot(&self, request: CreateSnapshotRequest) -> Result<()>
```

`compaction_protection_seconds` protects the referenced segments from compaction for the given duration; `0` disables the protection.

## Request Syntax\{#request-syntax}

```rust
let request = CreateSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to snapshot. Required.

- `snapshot_name: String`

    Name of the snapshot to create. Required.

- `description: String`

    Description of the snapshot.

- `compaction_protection_seconds: i64`

    Number of seconds the referenced segments are protected from compaction; `0` disables the protection. Must not be negative.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = CreateSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .compaction_protection_seconds(3600)
    .build()?;
client.create_snapshot(request).await?;
```
