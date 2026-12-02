---
title: "drop_snapshot() | Rust"
slug: /rust/rust/Snapshots-drop_snapshot
sidebar_label: "drop_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのスナップショットを削除します。 | Rust"
type: origin
token: shared-Snapshots-drop_snapshot
displayed_sidebar: rustSidebar

---

# drop_snapshot()

コレクションのスナップショットを削除します。

```rust
pub async fn drop_snapshot(&self, request: DropSnapshotRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
```

**リクエストフィールド:**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトデータベースを使用します。

- `collection_name: String`

    スナップショットを所有するコレクションの名前です。必須です。

- `snapshot_name: String`

    削除するスナップショットの名前です。必須です。

**戻り値の型:**

*Result\<()\>*

**戻り値:**

成功時は `Ok(())` を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
client.drop_snapshot(request).await?;
```
