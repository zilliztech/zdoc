---
title: "pin_snapshot_data() | Rust"
slug: /rust/rust/Snapshots-pin_snapshot_data
sidebar_label: "pin_snapshot_data()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "スナップショットが参照するデータをピン留めし、回収されないようにします。 | Rust"
type: origin
token: shared-Snapshots-pin_snapshot_data
displayed_sidebar: rustSidebar

---

# pin_snapshot_data()

スナップショットが参照するデータをピン留めし、回収されないようにします。

```rust
pub async fn pin_snapshot_data(&self, request: PinSnapshotDataRequest) -> Result<PinSnapshotDataResponse>
```

`ttl_seconds` が `0` の場合は、ピンが期限切れになることはありません。それ以外の場合は、指定した秒数後に自動的に期限切れになります。返されたピン ID は、[UnpinSnapshotData](./Snapshots-unpin_snapshot_data) に渡します。

## リクエスト構文\{#request-syntax}

```rust
let request = PinSnapshotDataRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .ttl_seconds(3600)
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    スナップショットを所有するコレクションの名前です。必須です。

- `snapshot_name: String`

    データをピン留めするスナップショットの名前です。必須です。

- `ttl_seconds: i64`

    ピンが自動的に期限切れになるまでの有効期間（秒）です。`0` を指定すると、ピンは期限切れになりません。負の値を指定することはできません。

**戻り値の型：**

*Result\<PinSnapshotDataResponse\>*

**戻り値：**

ピンの ID を含む **PinSnapshotDataResponse** です。操作に失敗した場合は `Error` を返します。

```rust
PinSnapshotDataResponse
    pin_id() // -> i64
```

**メソッド：**

<NextChannel action="exclude">

- `pin_id()` (*i64*) -

    ピンの ID です。

</NextChannel>

<NextChannel action="include">

- `pin_id()` (*i64*)

    ピンの ID です。

</NextChannel>

## 例\{#example}

```rust
let request = PinSnapshotDataRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .ttl_seconds(3600)
    .build()?;
let resp = client.pin_snapshot_data(request).await?;
println!("pin_id: {}", resp.pin_id());
```
