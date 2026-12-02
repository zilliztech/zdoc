---
title: "drop_snapshot() | Rust"
slug: /rust/rust/Snapshots-drop_snapshot
sidebar_label: "drop_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops a snapshot of a collection. | Rust"
type: origin
token: shared-Snapshots-drop_snapshot
displayed_sidebar: rustSidebar

---

# drop_snapshot()

Drops a snapshot of a collection.

```rust
pub async fn drop_snapshot(&self, request: DropSnapshotRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropSnapshotRequest::builder()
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

    Name of the snapshot to drop. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = DropSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
client.drop_snapshot(request).await?;
```
