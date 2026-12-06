---
title: "BulkImportResponse | Rust"
slug: /rust/rust/DataImport-BulkImportResponse
sidebar_label: "BulkImportResponse"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Milvus の一括インポート REST エンドポイントが返すエンベロープです。サーバーの `code`/`message` と、エンドポイント固有の `data` ペイロードが含まれます。`bulk_import()`、`abort_import()`、`commit_import()`、`get_import_progress()`、`list_import_jobs()` はすべて、この同じレスポンス型を返します。 | Rust"
type: origin
token: shared-DataImport-BulkImportResponse
displayed_sidebar: rustSidebar

---

# BulkImportResponse

Milvus の一括インポート REST エンドポイントが返すエンベロープです。サーバーの `code`/`message` と、エンドポイント固有の `data` ペイロードが含まれます。`bulk_import()`、`abort_import()`、`commit_import()`、`get_import_progress()`、`list_import_jobs()` はすべて、この同じレスポンス型を返します。

```rust
pub struct BulkImportResponse
```

**メソッド：**

<NextChannel action="exclude">

- `code()` (*i64*) -

    レスポンスのステータスコードです。

- `message()` (*&str*) -

    レスポンスのメッセージです。

- `data()` (*&Value*) -

    未加工のレスポンスデータペイロードです。

- `get_data_field()` (*Option&lt;&Value&gt;*) -

    存在する場合、レスポンスデータ内の名前付きフィールドです。

- `job_id()` (*Option&lt;&str&gt;*) -

    存在する場合、エンドポイントから報告されるジョブ ID です。

- `state()` (*Option&lt;&str&gt;*) -

    存在する場合、エンドポイントから報告されるジョブ状態です。

- `progress()` (*Option&lt;i64&gt;*) -

    存在する場合、エンドポイントから報告されるジョブの進捗状況です。

- `reason()` (*Option&lt;&str&gt;*) -

    存在する場合、エンドポイントから報告される失敗理由です。

</NextChannel>

<NextChannel action="include">

- `code()` (*i64*)

    レスポンスのステータスコードです。

- `message()` (*&str*)

    レスポンスのメッセージです。

- `data()` (*&Value*)

    未加工のレスポンスデータペイロードです。

- `get_data_field()` (*Option&lt;&Value&gt;*)

    存在する場合、レスポンスデータ内の名前付きフィールドです。

- `job_id()` (*Option&lt;&str&gt;*)

    存在する場合、エンドポイントから報告されるジョブ ID です。

- `state()` (*Option&lt;&str&gt;*)

    存在する場合、エンドポイントから報告されるジョブ状態です。

- `progress()` (*Option&lt;i64&gt;*)

    存在する場合、エンドポイントから報告されるジョブの進捗状況です。

- `reason()` (*Option&lt;&str&gt;*)

    存在する場合、エンドポイントから報告される失敗理由です。

</NextChannel>

## 例\{#example}

```rust
let resp = bulk.bulk_import(
    BulkImportRequest::builder()
        .collection_name("my_collection")
        .files(vec![["/tmp/data.json".to_string()]])
        .build()?,
).await?;
println!("job: {:?}, state: {:?}", resp.job_id(), resp.state());
```
