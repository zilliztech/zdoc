---
title: "get_collection_stats() | Rust"
slug: /rust/rust/Collections-get_collection_stats
sidebar_label: "get_collection_stats()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションの統計情報（行数など）を返します。 | Rust"
type: origin
token: shared-Collections-get_collection_stats
displayed_sidebar: rustSidebar

---

# get_collection_stats()

コレクションの統計情報（行数など）を返します。

```rust
pub async fn get_collection_stats(&self, request: GetCollectionStatsRequest) -> Result<GetCollectionStatsResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetCollectionStatsRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトデータベースを使用します。

- `collection_name: String`

    検査対象のコレクションの名前です。必須です。

**戻り値の型：**

*Result\<GetCollectionStatsResponse\>*

**戻り値：**

コレクションの統計情報を含む **GetCollectionStatsResponse** を返します。操作が失敗した場合は `Error` を返します。

```rust
GetCollectionStatsResponse
    name() // -> &str
    row_count() // -> Option<i64>
    statistics() // -> &HashMap<String, String>
```

**メソッド：**

<NextChannel action="exclude">

- `name()` (*&str*) -

    統計情報の対象となるコレクションの名前です。

- `row_count()` (*Option&lt;i64&gt;*) -

    存在する場合は、サーバーから報告された行数です。

- `statistics()` (*&HashMap&lt;String, String&gt;*) -

    完全なキーと値の統計情報マップです。存在する場合は、サーバーから報告された行数も含まれます。

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    統計情報の対象となるコレクションの名前です。

- `row_count()` (*Option&lt;i64&gt;*)

    存在する場合は、サーバーから報告された行数です。

- `statistics()` (*&HashMap&lt;String, String&gt;*)

    完全なキーと値の統計情報マップです。存在する場合は、サーバーから報告された行数も含まれます。

</NextChannel>

## 例\{#example}

```rust
let request = GetCollectionStatsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.get_collection_stats(request).await?;
println!("row count: {:?}", resp.row_count());
```
