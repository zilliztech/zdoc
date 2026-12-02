---
title: "get_import_progress() | Rust"
slug: /rust/rust/DataImport-get_import_progress
sidebar_label: "get_import_progress()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "1つの一括インポートジョブの現在の状態と進行状況を取得します。 | Rust"
type: origin
token: shared-DataImport-get_import_progress
displayed_sidebar: rustSidebar

---

# get_import_progress()

1つの一括インポートジョブの現在の状態と進行状況を取得します。

`DescribeImportRequest` は `GetImportProgressRequest` のエイリアスです。ファイナライズする同じジョブを指定するには、[CommitImport](./DataImport-commit_import) および [AbortImport](./DataImport-abort_import) と一緒に使用します。

```rust
pub async fn get_import_progress(&self, request: GetImportProgressRequest) -> Result<BulkImportResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetImportProgressRequest::builder()
    .job_id("job-1")
    .build()?;
```

**リクエストフィールド：**

- `database_name: String`

    コレクションを保持するデータベースの名前です。

- `job_id: String`

    インポートジョブの ID です。必須です。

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
let request = GetImportProgressRequest::builder()
    .job_id("job-1")
    .build()?;
let resp = bulk.get_import_progress(request).await?;
println!("state: {:?}, progress: {:?}", resp.state(), resp.progress());
```
