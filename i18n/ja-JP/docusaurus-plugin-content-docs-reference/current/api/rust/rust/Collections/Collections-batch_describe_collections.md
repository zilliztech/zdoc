---
title: "batch_describe_collections() | Rust"
slug: /rust/rust/Collections-batch_describe_collections
sidebar_label: "batch_describe_collections()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "1 回の呼び出しで複数のコレクションの説明を取得します。 | Rust"
type: origin
token: shared-Collections-batch_describe_collections
displayed_sidebar: rustSidebar

---

# batch_describe_collections()

1 回の呼び出しで複数のコレクションの説明を取得します。

```rust
pub async fn batch_describe_collections(&self, request: BatchDescribeCollectionsRequest) -> Result<BatchDescribeCollectionsResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = BatchDescribeCollectionsRequest::builder()
    .collection_names(["books", "articles"])
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_names: Vec<String>`

    説明するコレクションの名前です。1つ追加するには、`collection_name()` を使用します。

- `collection_ids: Vec<i64>`

    説明するコレクションの ID です。名前の代わりに使用できます。1つ追加するには、`collection_id()` を使用します。各 ID は正の値である必要があります。

**戻り値の型：**

*Result\<BatchDescribeCollectionsResponse\>*

**戻り値：**

コレクションの説明を含む **BatchDescribeCollectionsResponse** です。操作が失敗した場合は、`Error` を返します。

```rust
BatchDescribeCollectionsResponse
    descriptions() // -> &[CollectionDesc]
```

**メソッド：**

<NextChannel action="exclude">

- `descriptions()` (*&[CollectionDesc]*) -

    コレクションの説明です。[CollectionDesc](./Collections-CollectionDesc) を参照してください。

</NextChannel>

<NextChannel action="include">

- `descriptions()` (*&[CollectionDesc]*)

    コレクションの説明です。[CollectionDesc](./Collections-CollectionDesc) を参照してください。

</NextChannel>

## 例\{#example}

```rust
let request = BatchDescribeCollectionsRequest::builder()
    .collection_names(["books", "articles"])
    .build()?;
let resp = client.batch_describe_collections(request).await?;
for desc in resp.descriptions() {
    println!("name: {}", desc.get_collection_name());
}
```
