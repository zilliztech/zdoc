---
title: "list_import_jobs() | Rust"
slug: /rust/rust/DataImport-list_import_jobs
sidebar_label: "list_import_jobs()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "対象のデプロイメントから参照できる一括インポートジョブを一覧表示します。 | Rust"
type: origin
token: shared-DataImport-list_import_jobs
displayed_sidebar: rustSidebar

---

# list_import_jobs()

対象のデプロイメントから参照できる一括インポートジョブを一覧表示します。

```rust
pub async fn list_import_jobs(&self, request: ListImportJobsRequest) -> Result<BulkImportResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListImportJobsRequest::builder()
    .collection_name("books")
    .page_size(10)
    .current_page(1)
    .build()?;
```

**リクエストフィールド:**

- `database_name: String`

    コレクションを保持するデータベースの名前です。

- `collection_name: String`

    ジョブを絞り込む対象のコレクションの名前です。

- `cluster_id: String`

    **Zilliz Cloud のみ。** 対象のデプロイメントのクラスター ID です。`project_id` および `region_id` と組み合わせることはできません。

- `project_id: String`

    **Zilliz Cloud のみ。** 対象のデプロイメントのプロジェクト ID です。`region_id` と一緒に指定する必要があります。

- `region_id: String`

    **Zilliz Cloud のみ。** 対象のデプロイメントのリージョン ID です。`project_id` と一緒に指定する必要があります。

- `page_size: u32`

    1 ページあたりのジョブ数です。0 より大きい必要があります。デフォルトは `10` です。

- `current_page: u32`

    返すページ番号です。`1` から始まります。0 より大きい必要があります。デフォルトは `1` です。

**戻り値の型:**

*Result\<BulkImportResponse\>*

**戻り値:**

一括インポートエンドポイントのレスポンスを含む **[BulkImportResponse](./DataImport-BulkImportResponse)** オブジェクトです。操作が失敗した場合は `Error` を返します。そのメソッドについては、[BulkImportResponse](./DataImport-BulkImportResponse) を参照してください。

## 例\{#example}

```rust
let request = ListImportJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = bulk.list_import_jobs(request).await?;
```
