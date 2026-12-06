---
title: "list_snapshots() | Rust"
slug: /rust/rust/Snapshots-list_snapshots
sidebar_label: "list_snapshots()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのスナップショット名を一覧表示します。コレクション名を省略した場合は、データベース全体のスナップショット名を一覧表示します。 | Rust"
type: origin
token: shared-Snapshots-list_snapshots
displayed_sidebar: rustSidebar

---

# list_snapshots()

コレクションのスナップショット名を一覧表示します。コレクション名を省略した場合は、データベース全体のスナップショット名を一覧表示します。

```rust
pub async fn list_snapshots(&self, request: ListSnapshotsRequest) -> Result<ListSnapshotsResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListSnapshotsRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトデータベースを使用します。

- `collection_name: String`

    スナップショットが一覧表示されるコレクションの名前です。空の場合は、データベース内のすべてのスナップショットが返されます。

**戻り値の型：**

*Result\<ListSnapshotsResponse\>*

**戻り値：**

スナップショットの名前を含む **ListSnapshotsResponse** です。操作に失敗した場合は `Error` を返します。

```rust
ListSnapshotsResponse
    snapshots() // -> &[String]
```

**メソッド：**

<NextChannel action="exclude">

- `snapshots()` (*&[String]*) -

    スナップショットの名前です。

</NextChannel>

<NextChannel action="include">

- `snapshots()` (*&[String]*)

    スナップショットの名前です。

</NextChannel>

## 例\{#example}

```rust
let request = ListSnapshotsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_snapshots(request).await?;
for name in resp.snapshots() {
    println!("snapshot: {name}");
}
```
