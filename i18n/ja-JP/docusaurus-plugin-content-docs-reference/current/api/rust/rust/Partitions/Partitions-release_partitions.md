---
title: "release_partitions() | Rust"
slug: /rust/rust/Partitions-release_partitions
sidebar_label: "release_partitions()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "データを保持したまま、選択したパーティションをクエリノードのメモリから解放します。 | Rust"
type: origin
token: shared-Partitions-release_partitions
displayed_sidebar: rustSidebar

---

# release_partitions()

データを保持したまま、選択したパーティションをクエリノードのメモリから解放します。

```rust
pub async fn release_partitions(
    &self,
    request: ReleasePartitionsRequest,
) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ReleasePartitionsRequest::builder()
    .collection_name("quick_setup")
    .partition_names(["partitionA", "partitionB"])
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    コレクションの名前です。必須です。

- `partition_names: Vec<String>`

    解放するパーティションの名前です。1 つ以上の値を含める必要があります。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = ReleasePartitionsRequest::builder()
    .collection_name("quick_setup")
    .partition_names(["partitionA", "partitionB"])
    .build()?;
client.release_partitions(request).await?;
```
