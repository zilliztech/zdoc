---
title: "search_iterator() | Rust"
slug: /rust/rust/Vector-search_iterator
sidebar_label: "search_iterator()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "サーバーの検索トークンと 1 つの MVCC セッションタイムスタンプをページ間で保持しながら、検索結果をバッチ単位で取得するイテレーターを作成します。 | Rust"
type: origin
token: shared-Vector-search_iterator
displayed_sidebar: rustSidebar

---

# search_iterator()

サーバーの検索トークンと 1 つの MVCC セッションタイムスタンプをページ間で保持しながら、検索結果をバッチ単位で取得するイテレーターを作成します。

```rust
pub async fn search_iterator(&self, request: SearchIteratorRequest) -> Result<SearchIterator>
```

## リクエスト構文\{#request-syntax}

```rust
let request = SearchIteratorRequest::builder()
    .search(
        SearchRequest::builder()
            .collection_name("books")
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .limit(1000)
            .build()?,
    )
    .batch_size(100)
    .build()?;
let mut iterator = client.search_iterator(request).await?;
```

**リクエストフィールド：**

- `search: SearchRequest`

    コレクション、ベクトルフィールド、クエリベクトルを定義する `SearchRequest` です。検索イテレーターはプライマリキー ID および `order_by_fields` をサポートしていません。必須です。

- `batch_size: usize`

    `next()` 呼び出しごとに返されるヒット数です。デフォルトは `1000` です。

- `limit: Option<usize>`

    停止するまでに反復するヒットの総数（任意）です。

- `external_filter_func: Option<SearchIteratorFilter>`

    検索ヒットの各ページで呼び出されるクライアント側のコールバックです。このコールバックでは、`SingleResult::filter_rows()` を使用して行をその場で間引くことができます。`Ok(())` を返すと反復が継続され、`Err` を返すと反復が中止されます。フィルタリング後に空になったページはスキップされます。

ラップされた `SearchRequest` は、イテレーターで使用される行レベルセキュリティの `rls_principal` および `skip_rls` 設定を保持します。

**戻り値の型：**

*Result\<SearchIterator\>*

**戻り値：**

検索結果をバッチ単位でページングするために使用される **SearchIterator** です。操作に失敗すると `Error` を返します。

```rust
SearchIterator
    next() // -> Result<Option<response::dql::SearchResponse>>
    close() // -> Result<()>
```

**メソッド：**

<NextChannel action="exclude">

- `next()` (*Result&lt;Option&lt;response::dql::SearchResponse&gt;&gt;*) -

    検索結果の次のバッチを取得します。結果を使い切った場合は `None` を返します。

- `close()` (*Result&lt;()&gt;*) -

    イテレーターを閉じ、サーバーリソースを解放します。

</NextChannel>

<NextChannel action="include">

- `next()` (*Result&lt;Option&lt;response::dql::SearchResponse&gt;&gt;*)

    検索結果の次のバッチを取得します。結果を使い切った場合は `None` を返します。

- `close()` (*Result&lt;()&gt;*)

    イテレーターを閉じ、サーバーリソースを解放します。

</NextChannel>

## 例\{#example}

```rust
let request = SearchIteratorRequest::builder()
    .search(
        SearchRequest::builder()
            .collection_name("books")
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .limit(1000)
            .build()?,
    )
    .batch_size(100)
    .build()?;
let mut iterator = client.search_iterator(request).await?;
while let Some(batch) = iterator.next().await? {
    println!("got {} hits", batch.results().len());
}
```
