---
title: "unpin_snapshot_data() | Rust"
slug: /rust/rust/Snapshots-unpin_snapshot_data
sidebar_label: "unpin_snapshot_data()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Releases a snapshot data pin created by PinSnapshotData. | Rust"
type: origin
token: shared-Snapshots-unpin_snapshot_data
displayed_sidebar: rustSidebar

---

# unpin_snapshot_data()

Releases a snapshot data pin created by [PinSnapshotData](./Snapshots-pin_snapshot_data).

```rust
pub async fn unpin_snapshot_data(&self, request: UnpinSnapshotDataRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = UnpinSnapshotDataRequest::builder()
    .pin_id(pin_id)
    .build()?;
```

**REQUEST FIELDS:**

- `pin_id: i64`

    Identifier of the data pin to release, as returned by [PinSnapshotData](./Snapshots-pin_snapshot_data). Must be greater than zero.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = UnpinSnapshotDataRequest::builder()
    .pin_id(pin_id)
    .build()?;
client.unpin_snapshot_data(request).await?;
```
