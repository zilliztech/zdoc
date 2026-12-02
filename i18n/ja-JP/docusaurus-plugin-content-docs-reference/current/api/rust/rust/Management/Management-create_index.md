---
title: "create_index() | Rust"
slug: /rust/rust/Management-create_index
sidebar_label: "create_index()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションの指定したベクトルフィールドにインデックスを作成します。 | Rust"
type: origin
token: shared-Management-create_index
displayed_sidebar: rustSidebar

---

# create_index()

コレクションの指定したベクトルフィールドにインデックスを作成します。

```rust
pub async fn create_index(&self, request: CreateIndexRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = CreateIndexRequest::builder()
    .collection_name("books")
    .index_params(vec![
        IndexParam::new()
            .field_name("embedding")
            .index_name("embedding_idx")
            .index_type(IndexType::AutoIndex)
            .metric_type(MetricType::Cosine),
    ])
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    インデックスを作成する対象のコレクションの名前です。必須です。

- `index_params: Vec<IndexParam>`

    インデックス構成です。インデックスを作成するベクトルフィールドごとに 1 つ指定します。各 `IndexParam` では、フィールド、インデックスの実装、メトリクスタイプ、およびオプションの追加パラメーターを指定します。少なくとも 1 つ指定する必要があります。追加するには `index_param()` を使用します。詳細は [IndexParam](./Collections-IndexParam) を参照してください。

- `sync: bool`

    戻る前にインデックスの構築が完了するまで待機するかどうかです。デフォルトは `true` です。

- `timeout_ms: i64`

    インデックスの構築を待機している間に適用されるタイムアウト（ミリ秒）です。0 以下の値を指定すると、無期限に待機します。デフォルトは `60000` です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を返し、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = CreateIndexRequest::builder()
    .collection_name("books")
    .index_params(vec![
        IndexParam::new()
            .field_name("embedding")
            .index_name("embedding_idx")
            .index_type(IndexType::AutoIndex)
            .metric_type(MetricType::Cosine),
    ])
    .build()?;
client.create_index(request).await?;
```
