---
title: "restore_snapshot() | Rust"
slug: /rust/rust/Snapshots-restore_snapshot
sidebar_label: "restore_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "スナップショットを新しいコレクションに復元します。 | Rust"
type: origin
token: shared-Snapshots-restore_snapshot
displayed_sidebar: rustSidebar

---

# restore_snapshot()

スナップショットを新しいコレクションに復元します。

```rust
pub async fn restore_snapshot(&self, request: RestoreSnapshotRequest) -> Result<RestoreSnapshotResponse>
```

ターゲットコレクションは存在してはいけません。返されるジョブ ID は、[GetRestoreSnapshotState](./Snapshots-get_restore_snapshot_state) を通じて非同期復元を追跡します。

## リクエスト構文\{#request-syntax}

```rust
let request = RestoreSnapshotRequest::builder()
    .snapshot_name("snapshot_1")
    .source_collection_name("books")
    .target_collection_name("books_restored")
    .build()?;
```

**リクエストフィールド：**

- `snapshot_name: String`

    復元するスナップショットの名前です。必須です。

- `source_database_name: Option<String>`

    ソースコレクションを所有するデータベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `source_collection_name: String`

    スナップショットの取得元コレクションの名前です。必須です。

- `target_database_name: Option<String>`

    復元されたコレクションの作成先となるデータベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `target_collection_name: String`

    作成する新しいコレクションの名前です。既に存在していてはいけません。必須です。

**戻り値の型：**

*Result\<RestoreSnapshotResponse\>*

**戻り値：**

復元ジョブの ID を含む **RestoreSnapshotResponse** です。操作が失敗した場合は、`Error` を返します。

```rust
RestoreSnapshotResponse
    job_id() // -> i64
```

**メソッド：**

<NextChannel action="exclude">

- `job_id()` (*i64*) -

    復元ジョブの ID です。

</NextChannel>

<NextChannel action="include">

- `job_id()` (*i64*)

    復元ジョブの ID です。

</NextChannel>

## 例\{#example}

```rust
let request = RestoreSnapshotRequest::builder()
    .snapshot_name("snapshot_1")
    .source_collection_name("books")
    .target_collection_name("books_restored")
    .build()?;
let resp = client.restore_snapshot(request).await?;
println!("job_id: {}", resp.job_id());
```
