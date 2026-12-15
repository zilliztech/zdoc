---
title: "list_refresh_external_collection_jobs() | Rust"
slug: /rust/rust/Collections-list_refresh_external_collection_jobs
sidebar_label: "list_refresh_external_collection_jobs()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションの外部コレクションリフレッシュジョブを一覧表示します。コレクション名を省略した場合は、データベース全体の外部コレクションリフレッシュジョブを一覧表示します。 | Rust"
type: origin
token: shared-Collections-list_refresh_external_collection_jobs
displayed_sidebar: rustSidebar

---

# list_refresh_external_collection_jobs()

コレクションの外部コレクションリフレッシュジョブを一覧表示します。コレクション名を省略した場合は、データベース全体の外部コレクションリフレッシュジョブを一覧表示します。

```rust
pub async fn list_refresh_external_collection_jobs(&self, request: ListRefreshExternalCollectionJobsRequest) -> Result<ListRefreshExternalCollectionJobsResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListRefreshExternalCollectionJobsRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド:**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    リフレッシュジョブを一覧表示するコレクションの名前です。空の場合は、データベース内のすべてのコレクションのリフレッシュジョブが返されます。

**戻り値の型:**

*Result\<ListRefreshExternalCollectionJobsResponse\>*

**戻り値:**

リフレッシュジョブを含む **ListRefreshExternalCollectionJobsResponse** を返します。操作に失敗した場合は、`Error` を返します。

```rust
ListRefreshExternalCollectionJobsResponse
    jobs() // -> &[RefreshExternalCollectionJobInfo]
```

**メソッド:**

- `jobs()` (*&[RefreshExternalCollectionJobInfo]*)

    リフレッシュジョブです。詳細は、[RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo) を参照してください。

## 例\{#example}

```rust
let request = ListRefreshExternalCollectionJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_refresh_external_collection_jobs(request).await?;
for job in resp.jobs() {
    println!("job {}: {:?}", job.get_job_id(), job.get_state());
}
```
