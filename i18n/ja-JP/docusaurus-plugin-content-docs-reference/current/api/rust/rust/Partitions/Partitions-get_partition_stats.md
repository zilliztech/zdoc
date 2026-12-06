---
title: "get_partition_stats() | Rust"
slug: /rust/rust/Partitions-get_partition_stats
sidebar_label: "get_partition_stats()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "パーティションの行数を含む、サーバーが報告した統計情報を返します。 | Rust"
type: origin
token: shared-Partitions-get_partition_stats
displayed_sidebar: rustSidebar

---

# get_partition_stats()

パーティションの行数を含む、サーバーが報告した統計情報を返します。

```rust
pub async fn get_partition_stats(
    &self,
    request: GetPartitionStatsRequest,
) -> Result<GetPartitionStatsResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetPartitionStatsRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象のデータベースの名前。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    コレクションの名前。必須です。

- `partition_name: String`

    パーティションの名前。必須です。

**戻り値の型：**

*Result\<GetPartitionStatsResponse\>*

**戻り値：**

パーティションの統計情報を含む **GetPartitionStatsResponse** です。操作に失敗した場合は `Error` を返します。

```rust
GetPartitionStatsResponse
    name() // -> &str
    row_count() // -> Option<i64>
    statistics() // -> &HashMap<String, String>
```

**メソッド：**

<NextChannel action="exclude">

- `name()` (*&str*) -

    統計情報の対象となるパーティションの名前です。

- `row_count()` (*Option&lt;i64&gt;*) -

    存在する場合は、サーバーが報告した行数です。

- `statistics()` (*&HashMap&lt;String, String&gt;*) -

    キーと値の統計情報を完全に含むマップです。存在する場合は、サーバーが報告した行数も含まれます。

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    統計情報の対象となるパーティションの名前です。

- `row_count()` (*Option&lt;i64&gt;*)

    存在する場合は、サーバーが報告した行数です。

- `statistics()` (*&HashMap&lt;String, String&gt;*)

    キーと値の統計情報を完全に含むマップです。存在する場合は、サーバーが報告した行数も含まれます。

</NextChannel>

## 例\{#example}

```rust
let request = GetPartitionStatsRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
let resp = client.get_partition_stats(request).await?;
println!("row_count: {:?}", resp.row_count());
```
