---
title: "unpin_snapshot_data() | Rust"
slug: /rust/rust/Snapshots-unpin_snapshot_data
sidebar_label: "unpin_snapshot_data()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "PinSnapshotData によって作成されたスナップショットデータピンを解放します。 | Rust"
type: origin
token: shared-Snapshots-unpin_snapshot_data
displayed_sidebar: rustSidebar

---

# unpin_snapshot_data()

[PinSnapshotData](./Snapshots-pin_snapshot_data) によって作成されたスナップショットデータピンを解放します。

```rust
pub async fn unpin_snapshot_data(&self, request: UnpinSnapshotDataRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = UnpinSnapshotDataRequest::builder()
    .pin_id(pin_id)
    .build()?;
```

**リクエストフィールド：**

- `pin_id: i64`

    [PinSnapshotData](./Snapshots-pin_snapshot_data) から返される、解放するデータピンの識別子です。0 より大きい必要があります。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を返し、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = UnpinSnapshotDataRequest::builder()
    .pin_id(pin_id)
    .build()?;
client.unpin_snapshot_data(request).await?;
```
