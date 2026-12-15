---
title: "refresh_external_collection() | Rust"
slug: /rust/rust/Collections-refresh_external_collection
sidebar_label: "refresh_external_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "外部データソースから外部コレクションを更新します。 | Rust"
type: origin
token: shared-Collections-refresh_external_collection
displayed_sidebar: rustSidebar

---

# refresh_external_collection()

外部コレクションを外部データソースから更新します。

```rust
pub async fn refresh_external_collection(&self, request: RefreshExternalCollectionRequest) -> Result<RefreshExternalCollectionResponse>
```

この操作は非同期で実行され、[GetRefreshExternalCollectionProgress](./Collections-get_refresh_external_collection_progress) を通じてポーリングできるジョブ ID を返します。

## リクエスト構文\{#request-syntax}

```rust
let request = RefreshExternalCollectionRequest::builder()
    .collection_name("books")
    .external_source("data_source")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトデータベースを使用します。

- `collection_name: String`

    更新する外部コレクションの名前です。必須です。

- `external_source: String`

    更新元となる外部ソース URI です。

    `external_source` と `external_spec` は、両方を指定するか、両方とも省略してください。両方を省略した場合、更新では永続化されたソースと仕様が再利用されます。

- `external_spec: Option<serde_json::Value>`

    オプションの外部ソース仕様（JSON オブジェクト）です。

    仕様には、`format` などの副次的なパラメーターが含まれます。`format` に指定できる値は、`parquet`、`vortex`、`lance-table`、`iceberg-table`、`milvus-table` です。`milvus-table` の場合は、`external_source` に Milvus スナップショットメタデータの JSON パス（例：`s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`）を設定します。

**戻り値の型：**

*Result\<RefreshExternalCollectionResponse\>*

**戻り値：**

更新ジョブの ID を含む **RefreshExternalCollectionResponse** です。操作が失敗した場合は、`Error` を返します。

```rust
RefreshExternalCollectionResponse
    job_id() // -> i64
```

**メソッド：**

- `job_id()` (*i64*)

    更新ジョブの ID です。

## 例\{#example}

```rust
let request = RefreshExternalCollectionRequest::builder()
    .collection_name("books")
    .external_source("data_source")
    .build()?;
let resp = client.refresh_external_collection(request).await?;
println!("job_id: {}", resp.job_id());
```
