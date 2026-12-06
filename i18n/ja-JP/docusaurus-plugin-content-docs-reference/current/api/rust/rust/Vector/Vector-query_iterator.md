---
title: "query_iterator() | Rust"
slug: /rust/rust/Vector-query_iterator
sidebar_label: "query_iterator()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "クエリ結果を上限付きのバッチで取得するイテレーターを作成します。 | Rust"
type: origin
token: shared-Vector-query_iterator
displayed_sidebar: rustSidebar

---

# query_iterator()

クエリ結果を上限付きのバッチで取得するイテレーターを作成します。

```rust
pub async fn query_iterator(&self, request: QueryIteratorRequest) -> Result<QueryIterator>
```

## リクエスト構文\{#request-syntax}

```rust
let request = QueryIteratorRequest::builder()
    .query(
        QueryRequest::builder()
            .collection_name("books")
            .filter("id > 0")
            .output_fields(["id", "title"])
            .build()?,
    )
    .batch_size(100)
    .limit(10)
    .build()?;
let mut iterator = client.query_iterator(request).await?;
```

**リクエストのフィールド:**

- `query: QueryRequest`

    コレクション、フィルター、出力フィールド、および行レベルのセキュリティ設定を定義する `QueryRequest` です。クエリイテレーターは、主キー ID、`order_by_fields`、`group_by_fields` を受け入れません。必須です。

- `batch_size: usize`

    `next()` 呼び出しごとに返される行数です。デフォルトは `1000` です。`element_filter` イテレーターの場合、ページの上限は一致した要素数になります。

- `reduce_stop_for_best: bool`

    最良の結果が見つかった時点で、イテレーターがページの取得を停止するかどうかです。デフォルトは `true` です。

- `limit: Option<i64>`

    停止するまでに反復する行の最大数（省略可能）です。`None` の場合、一致するすべての行を反復します。`element_filter` イテレーターの場合、上限は一致した要素数をカウントします（pymilvus と同様）。それ以外の場合は、結果の行数/entities. をカウントします。

- `cursor: Option<QueryCursor>`

    再開可能な主キーカーソルで、MVCC スナップショットを固定し、キャプチャした位置からページネーションを再開します。再開には、`QueryIterator::cursor` から取得したカーソルのみを使用してください。

**戻り値の型:**

*Result\<QueryIterator\>*

**戻り値:**

クエリ結果をバッチ単位でページングするために使用する **QueryIterator** です。操作が失敗した場合は `Error` を返します。

```rust
QueryIterator
    next() // -> Result<Option<response::dql::QueryResponse>>
    close() // -> Result<()>
    cursor() // -> Option<QueryCursor>
```

**メソッド:**

<NextChannel action="exclude">

- `next()` (*Result&lt;Option&lt;response::dql::QueryResponse&gt;&gt;*) -

    クエリ結果の次のバッチを取得し、使い切った場合は `None` を返します。

- `close()` (*Result&lt;()&gt;*) -

    イテレーターを閉じ、サーバーリソースを解放します。

- `cursor()` (*Option&lt;QueryCursor&gt;*) -

    現在のカーソル位置（存在する場合）です。

    - `get_session_ts()` (*u64*) -

        カーソルのセッションタイムスタンプです。

    - `get_pk()` (*&QueryCursorPk*) -

        最後に返された行の主キーです。指定可能な値は次の通りです:

        - **Int64(i64)** - 主キーは Int64 値です。

        - **VarChar(String)** - 主キーは VarChar 文字列値です。

    - `get_last_element_offset()` (*Option&lt;i64&gt;*) -

        最後に返された要素のオフセット（存在する場合）です。

</NextChannel>

<NextChannel action="include">

- `next()` (*Result&lt;Option&lt;response::dql::QueryResponse&gt;&gt;*)

    クエリ結果の次のバッチを取得し、使い切った場合は `None` を返します。

- `close()` (*Result&lt;()&gt;*)

    イテレーターを閉じ、サーバーリソースを解放します。

- `cursor()` (*Option&lt;QueryCursor&gt;*)

    現在のカーソル位置（存在する場合）です。

    - `get_session_ts()` (*u64*)

        カーソルのセッションタイムスタンプです。

    - `get_pk()` (*&QueryCursorPk*)

        最後に返された行の主キーです。指定可能な値は次の通りです:

        - **Int64(i64)**

            主キーは Int64 値です。

        - **VarChar(String)**

            主キーは VarChar 文字列値です。

    - `get_last_element_offset()` (*Option&lt;i64&gt;*)

        最後に返された要素のオフセット（存在する場合）です。

</NextChannel>

## 例\{#example}

```rust
let request = QueryIteratorRequest::builder()
    .query(
        QueryRequest::builder()
            .collection_name("books")
            .filter("id > 0")
            .output_fields(["id", "title"])
            .build()?,
    )
    .batch_size(100)
    .limit(10)
    .build()?;
let mut iterator = client.query_iterator(request).await?;
while let Some(batch) = iterator.next().await? {
    println!("got {} rows", batch.results().get_row_count());
}
```
