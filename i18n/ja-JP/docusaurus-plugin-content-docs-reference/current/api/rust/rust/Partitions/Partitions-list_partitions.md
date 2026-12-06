---
title: "list_partitions() | Rust"
slug: /rust/rust/Partitions-list_partitions
sidebar_label: "list_partitions()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションに定義されているパーティションを一覧表示します。 | Rust"
type: origin
token: shared-Partitions-list_partitions
displayed_sidebar: rustSidebar

---

# list_partitions()

コレクションに定義されているパーティションを一覧表示します。

```rust
pub async fn list_partitions(
    &self,
    request: ListPartitionsRequest,
) -> Result<ListPartitionsResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListPartitionsRequest::builder()
    .collection_name("quick_setup")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    コレクションの名前。必須です。

**戻り値の型：**

*Result\<ListPartitionsResponse\>*

**戻り値：**

パーティションの名前と情報を含む **ListPartitionsResponse** です。操作に失敗した場合は `Error` を返します。

```rust
ListPartitionsResponse
    partition_names() // -> &[String]
    partitions() // -> &[PartitionInfo]
```

**メソッド：**

<NextChannel action="exclude">

- `partition_names()` (*&[String]*) -

    パーティションの名前。

- `partitions()` (*&[PartitionInfo]*) -

    各パーティションの詳細情報。

    - `get_name()` (*&str*) -

        パーティションの名前。

    - `get_id()` (*i64*) -

        パーティションの ID。

    - `get_created_timestamp()` (*u64*) -

        パーティションの作成タイムスタンプ。

    - `get_created_utc_timestamp()` (*u64*) -

        パーティションの UTC 作成タイムスタンプ。

    - `get_in_memory_percentage()` (*i64*) -

        メモリにロードされているパーティションのデータの割合。

    - `is_loaded()` (*bool*) -

        パーティションがロード済みかどうか。

</NextChannel>

<NextChannel action="include">

- `partition_names()` (*&[String]*)

    パーティションの名前。

- `partitions()` (*&[PartitionInfo]*)

    各パーティションの詳細情報。

    - `get_name()` (*&str*)

        パーティションの名前。

    - `get_id()` (*i64*)

        パーティションの ID。

    - `get_created_timestamp()` (*u64*)

        パーティションの作成タイムスタンプ。

    - `get_created_utc_timestamp()` (*u64*)

        パーティションの UTC 作成タイムスタンプ。

    - `get_in_memory_percentage()` (*i64*)

        メモリにロードされているパーティションのデータの割合。

    - `is_loaded()` (*bool*)

        パーティションがロード済みかどうか。

</NextChannel>

## 例\{#example}

```rust
let request = ListPartitionsRequest::builder()
    .collection_name("quick_setup")
    .build()?;
let resp = client.list_partitions(request).await?;
println!("partitions: {:?}", resp.partition_names());
```
