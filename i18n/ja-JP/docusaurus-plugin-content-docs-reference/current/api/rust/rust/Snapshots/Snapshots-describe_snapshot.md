---
title: "describe_snapshot() | Rust"
slug: /rust/rust/Snapshots-describe_snapshot
sidebar_label: "describe_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのスナップショットを説明します。 | Rust"
type: origin
token: shared-Snapshots-describe_snapshot
displayed_sidebar: rustSidebar

---

# describe_snapshot()

コレクションのスナップショットを説明します。

```rust
pub async fn describe_snapshot(&self, request: DescribeSnapshotRequest) -> Result<DescribeSnapshotResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DescribeSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象のデータベースの名前。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    スナップショットを所有するコレクションの名前です。必須です。

- `snapshot_name: String`

    説明するスナップショットの名前です。必須です。

**戻り値の型：**

*Result\<DescribeSnapshotResponse\>*

**戻り値：**

スナップショットの詳細を含む **DescribeSnapshotResponse** です。操作に失敗した場合は `Error` を返します。

```rust
DescribeSnapshotResponse
    name() // -> &str
    description() // -> &str
    collection_name() // -> &str
    partition_names() // -> &[String]
    create_ts() // -> i64
    s3_location() // -> &str
```

**メソッド：**

<NextChannel action="exclude">

- `name()` (*&str*) -

    スナップショットの名前です。

- `description()` (*&str*) -

    スナップショットの説明です。

- `collection_name()` (*&str*) -

    スナップショットの取得元のコレクションです。

- `partition_names()` (*&[String]*) -

    スナップショットの対象となるパーティションです。

- `create_ts()` (*i64*) -

    スナップショットが作成されたときのタイムスタンプです。

- `s3_location()` (*&str*) -

    スナップショットデータの S3 ロケーションです。

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    スナップショットの名前です。

- `description()` (*&str*)

    スナップショットの説明です。

- `collection_name()` (*&str*)

    スナップショットの取得元のコレクションです。

- `partition_names()` (*&[String]*)

    スナップショットの対象となるパーティションです。

- `create_ts()` (*i64*)

    スナップショットが作成されたときのタイムスタンプです。

- `s3_location()` (*&str*)

    スナップショットデータの S3 ロケーションです。

</NextChannel>

## 例\{#example}

```rust
let request = DescribeSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
let resp = client.describe_snapshot(request).await?;
println!("created at {}", resp.create_ts());
```
