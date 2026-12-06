---
title: "refresh_external_collection() | Rust"
slug: /rust/rust/Management-refresh_external_collection
sidebar_label: "refresh_external_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "外部データソースから外部コレクションをリフレッシュします。 | Rust"
type: origin
token: shared-Management-refresh_external_collection
displayed_sidebar: rustSidebar

---

# refresh_external_collection()

外部データソースから外部コレクションをリフレッシュします。

```rust
pub async fn refresh_external_collection(&self, request: RefreshExternalCollectionRequest) -> Result<RefreshExternalCollectionResponse>
```

この操作は非同期で実行され、[GetRefreshExternalCollectionProgress](./Management-get_refresh_external_collection_progress) を通じてポーリングできるジョブ ID を返します。

## リクエスト構文\{#request-syntax}

```rust
let request = RefreshExternalCollectionRequest::builder()
    .collection_name("books")
    .external_source("data_source")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `collection_name: String`

    リフレッシュする外部コレクションの名前です。必須です。

- `external_source: String`

    リフレッシュ元の外部ソース URI です。

    `external_source` と `external_spec` は両方指定するか、両方とも省略してください。両方とも省略した場合、リフレッシュでは永続化されたソースと仕様が再利用されます。

- `external_spec: Option<serde_json::Value>`

    オプションの外部ソース仕様を JSON オブジェクトとして指定します。

    仕様には、`format` などのセカンダリパラメーターが含まれます。`format` に指定できる値は `parquet`、`vortex`、`lance-table`、`iceberg-table`、`milvus-table` です。`milvus-table` の場合は、`external_source` に Milvus スナップショットのメタデータ JSON パスを設定します（例：`s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`）。

**戻り値の型：**

*Result\<RefreshExternalCollectionResponse\>*

**戻り値：**

リフレッシュジョブの ID を含む **RefreshExternalCollectionResponse** です。操作に失敗した場合は、`Error` を返します。

```rust
RefreshExternalCollectionResponse
    job_id() // -> i64
```

**メソッド：**

<NextChannel action="exclude">

- `job_id()` (*i64*) -

    リフレッシュジョブの ID です。

</NextChannel>

<NextChannel action="include">

- `job_id()` (*i64*)

    リフレッシュジョブの ID です。

</NextChannel>

## 例\{#example}

```rust
let request = RefreshExternalCollectionRequest::builder()
    .collection_name("books")
    .external_source("data_source")
    .build()?;
let resp = client.refresh_external_collection(request).await?;
println!("job_id: {}", resp.job_id());
```
