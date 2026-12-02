---
title: "create_partition() | Rust"
slug: /rust/rust/Partitions-create_partition
sidebar_label: "create_partition()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存のコレクションに名前付きパーティションを作成します。 | Rust"
type: origin
token: shared-Partitions-create_partition
displayed_sidebar: rustSidebar

---

# create_partition()

既存のコレクションに名前付きパーティションを作成します。

```rust
pub async fn create_partition(
    &self,
    request: CreatePartitionRequest,
) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = CreatePartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
```

**リクエストフィールド:**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。

- `collection_name: String`

    コレクションの名前です。必須です。

- `partition_name: String`

    パーティションの名前です。必須です。

**戻り値の型:**

*Result\<()\>*

**戻り値:**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = CreatePartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
client.create_partition(request).await?;
```
