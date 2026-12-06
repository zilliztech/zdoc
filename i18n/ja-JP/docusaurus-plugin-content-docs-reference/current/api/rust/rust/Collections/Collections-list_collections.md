---
title: "list_collections() | Rust"
slug: /rust/rust/Collections-list_collections
sidebar_label: "list_collections()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "選択したデータベース内のコレクションを一覧表示します。 | Rust"
type: origin
token: shared-Collections-list_collections
displayed_sidebar: rustSidebar

---

# list_collections()

選択したデータベース内のコレクションを一覧表示します。

```rust
pub async fn list_collections(&self, request: ListCollectionsRequest) -> Result<ListCollectionsResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListCollectionsRequest::builder()
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `only_loaded: bool`

    現在メモリにロードされているコレクションのみを一覧表示するかどうかを指定します。デフォルトは `false` で、すべてのコレクションを一覧表示します。

**戻り値の型：**

*Result\<ListCollectionsResponse\>*

**戻り値：**

コレクションの名前と情報を含む **ListCollectionsResponse** を返します。操作が失敗した場合は、`Error` を返します。

```rust
ListCollectionsResponse
    collection_names() // -> &[String]
    collections() // -> &[CollectionInfo]
```

**メソッド：**

<NextChannel action="exclude">

- `collection_names()` (*&[String]*) -

    コレクションの名前です。

- `collections()` (*&[CollectionInfo]*) -

    各コレクションの詳細情報です。

    - `get_name()` (*&str*) -

        コレクションの名前です。

    - `get_id()` (*i64*) -

        コレクションの ID です。

    - `get_created_timestamp()` (*u64*) -

        コレクションの作成タイムスタンプです。

    - `get_created_utc_timestamp()` (*u64*) -

        コレクションの UTC 作成タイムスタンプです。

    - `get_query_service_available()` (*Option&lt;bool&gt;*) -

        クエリサービスが利用可能かどうかを示します。

    - `get_shard_count()` (*Option&lt;i32&gt;*) -

        コレクション内のシャード数です。

</NextChannel>

<NextChannel action="include">

- `collection_names()` (*&[String]*)

    コレクションの名前です。

- `collections()` (*&[CollectionInfo]*)

    各コレクションの詳細情報です。

    - `get_name()` (*&str*)

        コレクションの名前です。

    - `get_id()` (*i64*)

        コレクションの ID です。

    - `get_created_timestamp()` (*u64*)

        コレクションの作成タイムスタンプです。

    - `get_created_utc_timestamp()` (*u64*)

        コレクションの UTC 作成タイムスタンプです。

    - `get_query_service_available()` (*Option&lt;bool&gt;*)

        クエリサービスが利用可能かどうかを示します。

    - `get_shard_count()` (*Option&lt;i32&gt;*)

        コレクション内のシャード数です。

</NextChannel>

## 例\{#example}

```rust
let request = ListCollectionsRequest::builder()
    .build()?;
let resp = client.list_collections(request).await?;
for name in resp.collection_names() {
    println!("collection: {name}");
}
```
