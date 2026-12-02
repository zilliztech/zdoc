---
title: "create_snapshot() | Rust"
slug: /rust/rust/Snapshots-create_snapshot
sidebar_label: "create_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのスナップショットを作成します。 | Rust"
type: origin
token: shared-Snapshots-create_snapshot
displayed_sidebar: rustSidebar

---

# create_snapshot()

コレクションのスナップショットを作成します。

```rust
pub async fn create_snapshot(&self, request: CreateSnapshotRequest) -> Result<()>
```

`compaction_protection_seconds` は、指定された期間、参照先のセグメントを Compaction から保護します。`0` を指定すると保護が無効になります。

## リクエスト構文\{#request-syntax}

```rust
let request = CreateSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    スナップショットを作成するコレクションの名前です。必須です。

- `snapshot_name: String`

    作成するスナップショットの名前です。必須です。

- `description: String`

    スナップショットの説明です。

- `compaction_protection_seconds: i64`

    参照先のセグメントを Compaction から保護する期間（秒）です。`0` を指定すると保護が無効になります。負の値は指定できません。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を返します。失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = CreateSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .compaction_protection_seconds(3600)
    .build()?;
client.create_snapshot(request).await?;
```
