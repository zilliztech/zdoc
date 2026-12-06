---
title: "has_partition() | Rust"
slug: /rust/rust/Partitions-has_partition
sidebar_label: "has_partition()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "名前付きパーティションがコレクション内に存在するかどうかを確認します。 | Rust"
type: origin
token: shared-Partitions-has_partition
displayed_sidebar: rustSidebar

---

# has_partition()

名前付きパーティションがコレクション内に存在するかどうかを確認します。

```rust
pub async fn has_partition(
    &self,
    request: HasPartitionRequest,
) -> Result<HasPartitionResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = HasPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
```

**リクエストフィールド:**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    コレクションの名前です。必須です。

- `partition_name: String`

    パーティションの名前です。必須です。

**戻り値の型:**

*Result\<HasPartitionResponse\>*

**戻り値:**

**HasPartitionResponse** は、パーティションが存在するかどうかを示します。操作が失敗した場合は、`Error` を返します。

```rust
HasPartitionResponse
    exists() // -> bool
```

**メソッド:**

<NextChannel action="exclude">

- `exists()` (*bool*) -

    パーティションが存在するかどうか。

</NextChannel>

<NextChannel action="include">

- `exists()` (*bool*)

    パーティションが存在するかどうか。

</NextChannel>

## 例\{#example}

```rust
let request = HasPartitionRequest::builder()
    .collection_name("quick_setup")
    .partition_name("partitionA")
    .build()?;
let resp = client.has_partition(request).await?;
println!("exists: {}", resp.exists());
```
