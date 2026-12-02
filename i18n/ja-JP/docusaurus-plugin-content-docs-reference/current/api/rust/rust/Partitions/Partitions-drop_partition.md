---
title: "drop_partition() | Rust"
slug: /rust/rust/Partitions-drop_partition
sidebar_label: "drop_partition()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "パーティションと、それに関連するインデックスおよびセグメントデータを削除します。 | Rust"
type: origin
token: shared-Partitions-drop_partition
displayed_sidebar: rustSidebar

---

# drop_partition()

パーティションと、それに関連するインデックスおよびセグメントデータを削除します。

```rust
pub async fn drop_partition(
    &self,
    request: DropPartitionRequest,
) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    コレクションの名前です。必須です。

- `partition_name: String`

    パーティションの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を返し、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = DropPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
client.drop_partition(request).await?;
```
