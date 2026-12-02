---
title: "load_collection() | Rust"
slug: /rust/rust/Collections-load_collection
sidebar_label: "load_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのデータを query-node のメモリにロードします。 | Rust"
type: origin
token: shared-Collections-load_collection
displayed_sidebar: rustSidebar

---

# load_collection()

コレクションのデータを query-node のメモリにロードします。

```rust
pub async fn load_collection(&self, request: LoadCollectionRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = LoadCollectionRequest::builder()
    .collection_name("books")
    .replica_number(1)
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `collection_name: String`

    ロードするコレクションの名前です。必須です。

- `sync: bool`

    戻る前にロードの完了を待機するかどうかです。デフォルトは `true` です。`false` の場合、ロードリクエストが受け入れられた後にメソッドが戻ります。

- `replica_number: i32`

    ロードするレプリカの数です。デフォルトは `1` です。

- `timeout_ms: i64`

    ロード全体の待機タイムアウトです（ミリ秒単位）。0 以下の値は無期限に待機します。デフォルトは `60000` です。

- `refresh: bool`

    ロードされたビューを更新するかどうかです。デフォルトは `false` です。

- `load_fields: Vec<String>`

    ロードするフィールドのサブセットです。

- `skip_load_dynamic_field: bool`

    動的フィールドのロードをスキップするかどうかです。デフォルトは `false` です。

- `resource_groups: Vec<String>`

    ロードされたレプリカをホストするリソースグループです。

- `load_priority: Option<String>`

    `low` など、`load_priority` ロードパラメーターとして転送されるロード優先度です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = LoadCollectionRequest::builder()
    .collection_name("books")
    .replica_number(1)
    .build()?;
client.load_collection(request).await?;
```
