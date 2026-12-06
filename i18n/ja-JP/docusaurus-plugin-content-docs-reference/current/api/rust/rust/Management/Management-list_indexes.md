---
title: "list_indexes() | Rust"
slug: /rust/rust/Management-list_indexes
sidebar_label: "list_indexes()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのインデックスの名前を返します。 | Rust"
type: origin
token: shared-Management-list_indexes
displayed_sidebar: rustSidebar

---

# list_indexes()

コレクションのインデックスの名前を返します。

```rust
pub async fn list_indexes(&self, request: ListIndexesRequest) -> Result<ListIndexesResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListIndexesRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    インデックスを一覧表示するコレクションの名前です。必須です。

- `field_name: String`

    インデックス対象のフィールドの名前です。結果をこのフィールドのインデックスに絞り込みます。

- `index_name: String`

    特定するインデックスの名前です。

- `timestamp: u64`

    ある時点のインデックスメタデータを特定するために使用するタイムスタンプ（マイクロ秒）です。

**戻り値の型：**

*Result\<ListIndexesResponse\>*

**戻り値：**

インデックスの名前と説明を含む **ListIndexesResponse** です。操作に失敗した場合は、`Error` を返します。

```rust
ListIndexesResponse
    index_names() // -> &[String]
    indexes() // -> &[IndexDesc]
```

**メソッド：**

<NextChannel action="exclude">

- `index_names()` (*&[String]*) -

    インデックスの名前です。

- `indexes()` (*&[IndexDesc]*) -

    インデックスの説明です。詳細は、[IndexDesc](./Management-IndexDesc) を参照してください。

</NextChannel>

<NextChannel action="include">

- `index_names()` (*&[String]*)

    インデックスの名前です。

- `indexes()` (*&[IndexDesc]*)

    インデックスの説明です。詳細は、[IndexDesc](./Management-IndexDesc) を参照してください。

</NextChannel>

## 例\{#example}

```rust
let request = ListIndexesRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_indexes(request).await?;
for name in resp.index_names() {
    println!("index: {}", name);
}
```
