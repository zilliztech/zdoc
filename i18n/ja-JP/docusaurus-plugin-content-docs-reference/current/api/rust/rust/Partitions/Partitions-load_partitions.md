---
title: "load_partitions() | Rust"
slug: /rust/rust/Partitions-load_partitions
sidebar_label: "load_partitions()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "選択したパーティションをクエリノードのメモリにロードします。同期リクエストは完了するまでロード状態をポーリングし、非同期リクエストはサーバーがロード操作を受理した時点で戻ります。 | Rust"
type: origin
token: shared-Partitions-load_partitions
displayed_sidebar: rustSidebar

---

# load_partitions()

選択したパーティションをクエリノードのメモリにロードします。同期リクエストは完了するまでロード状態をポーリングし、非同期リクエストはサーバーがロード操作を受理した時点で戻ります。

```rust
pub async fn load_partitions(
    &self,
    mut request: LoadPartitionsRequest,
) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = LoadPartitionsRequest::builder()
    .collection_name("quick_setup")
    .partition_names(["partitionA", "partitionB"])
    .sync(true)
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    コレクションの名前です。必須です。

- `partition_names: Vec<String>`

    ロードするパーティションの名前です。1 つ以上の値を含める必要があります。必須です。

- `sync: bool`

    パーティションが完全にロードされるまで待ってから戻るかどうか。デフォルトは `true` です。

- `replica_number: i32`

    作成するレプリカ数です。0 より大きい必要があります。デフォルトは `1` です。

- `timeout_ms: i64`

    ロード全体の待機タイムアウト（ミリ秒）です。0 以下の値は無期限に待機します。デフォルトは `60000` です。

- `refresh: bool`

    一括インポートインターフェースから新しく生成されたセグメントをロードするかどうか。デフォルトは `false` です。

- `load_fields: Vec<String>`

    ロードするフィールドの名前です。

- `skip_load_dynamic_field: bool`

    動的フィールドのロードをスキップするかどうか。デフォルトは `false` です。

- `resource_groups: Vec<String>`

    パーティションをロードするリソースグループです。空の場合はデフォルトのリソースグループが使用されます。

- `load_priority: Option<String>`

    `load_priority` ロードパラメーターとして転送されるロード優先度です。たとえば、`"low"` を指定すると、デフォルトより低い優先度が使用されます。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = LoadPartitionsRequest::builder()
    .collection_name("quick_setup")
    .partition_names(["partitionA", "partitionB"])
    .build()?;
client.load_partitions(request).await?;
```
