---
title: "commit_import() | Rust"
slug: /rust/rust/DataImport-commit_import
sidebar_label: "commit_import()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "一括インポートジョブのすべてのデータファイルがアップロードされ、フラッシュされた後に、そのジョブをコミットします。 | Rust"
type: origin
token: shared-DataImport-commit_import
displayed_sidebar: rustSidebar

---

# commit_import()

一括インポートジョブのすべてのデータファイルがアップロードされ、フラッシュされた後に、そのジョブをコミットします。

```rust
pub async fn commit_import(&self, request: DescribeImportRequest) -> Result<BulkImportResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DescribeImportRequest::builder()
    .job_id("job-1")
    .build()?;
```

**リクエストフィールド：**

- `database_name: String`

    コレクションを保持するデータベースの名前です。

- `job_id: String`

    コミットするインポートジョブの ID です。必須です。

- `cluster_id: String`

    **Zilliz Cloud のみ。** 対象デプロイのクラスター ID です。`project_id` および `region_id` と組み合わせることはできません。

- `project_id: String`

    **Zilliz Cloud のみ。** 対象デプロイのプロジェクト ID です。`region_id` と一緒に指定する必要があります。

- `region_id: String`

    **Zilliz Cloud のみ。** 対象デプロイのリージョン ID です。`project_id` と一緒に指定する必要があります。

**戻り値の型：**

*Result\<BulkImportResponse\>*

**戻り値：**

一括インポートエンドポイントのレスポンスを含む **[BulkImportResponse](./DataImport-BulkImportResponse)** オブジェクトです。操作が失敗した場合は `Error` を返します。そのメソッドについては、[BulkImportResponse](./DataImport-BulkImportResponse) を参照してください。

## 例\{#example}

```rust
let request = DescribeImportRequest::builder()
    .job_id("job-1")
    .build()?;
let resp = bulk.commit_import(request).await?;
```
