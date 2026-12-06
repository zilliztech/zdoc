---
title: "list_restore_snapshot_jobs() | Rust"
slug: /rust/rust/Snapshots-list_restore_snapshot_jobs
sidebar_label: "list_restore_snapshot_jobs()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのスナップショット復元ジョブを一覧表示します。コレクション名を省略した場合は、データベース全体のスナップショット復元ジョブを一覧表示します。 | Rust"
type: origin
token: shared-Snapshots-list_restore_snapshot_jobs
displayed_sidebar: rustSidebar

---

# list_restore_snapshot_jobs()

コレクションのスナップショット復元ジョブを一覧表示します。コレクション名を省略した場合は、データベース全体のスナップショット復元ジョブを一覧表示します。

```rust
pub async fn list_restore_snapshot_jobs(&self, request: ListRestoreSnapshotJobsRequest) -> Result<ListRestoreSnapshotJobsResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListRestoreSnapshotJobsRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `collection_name: String`

    復元ジョブを一覧表示するコレクションの名前です。空の場合は、データベース内のすべてのコレクションの復元ジョブが返されます。

**戻り値の型：**

*Result\<ListRestoreSnapshotJobsResponse\>*

**戻り値：**

復元ジョブを含む **ListRestoreSnapshotJobsResponse** です。操作に失敗した場合は、`Error` を返します。

```rust
ListRestoreSnapshotJobsResponse
    jobs() // -> &[RestoreSnapshotJobInfo]
```

**メソッド：**

<NextChannel action="exclude">

- `jobs()` (*&[RestoreSnapshotJobInfo]*) -

    復元ジョブです。[RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo) を参照してください。

</NextChannel>

<NextChannel action="include">

- `jobs()` (*&[RestoreSnapshotJobInfo]*)

    復元ジョブです。[RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo) を参照してください。

</NextChannel>

## 例\{#example}

```rust
let request = ListRestoreSnapshotJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_restore_snapshot_jobs(request).await?;
for job in resp.jobs() {
    println!("job {}: {:?}", job.get_job_id(), job.get_state());
}
```
