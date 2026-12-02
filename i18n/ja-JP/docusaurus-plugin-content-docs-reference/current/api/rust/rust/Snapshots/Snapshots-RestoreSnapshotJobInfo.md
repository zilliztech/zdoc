---
title: "RestoreSnapshotJobInfo | Rust"
slug: /rust/rust/Snapshots-RestoreSnapshotJobInfo
sidebar_label: "RestoreSnapshotJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`list_restore_snapshot_jobs()` および `get_restore_snapshot_state()` から返されるスナップショット復元ジョブの情報です。 | Rust"
type: origin
token: shared-Snapshots-RestoreSnapshotJobInfo
displayed_sidebar: rustSidebar

---

# RestoreSnapshotJobInfo

`list_restore_snapshot_jobs()` および `get_restore_snapshot_state()` から返されるスナップショット復元ジョブの情報です。

**メソッド:**

- `get_job_id()` (*i64*) -

    復元ジョブの識別子です。

- `get_snapshot_name()` (*&str*) -

    復元対象のスナップショットの名前です。

- `get_database_name()` (*&str*) -

    スナップショットが属するデータベースの名前です。

- `get_collection_name()` (*&str*) -

    復元対象のコレクションの名前です。

- `get_state()` (*RestoreSnapshotStateCode*) -

    復元ジョブの現在の状態です。[RestoreSnapshotStateCode](./Snapshots-RestoreSnapshotStateCode) を参照してください。

- `get_progress()` (*i32*) -

    復元の進行状況をパーセントで示します（0～100）。

- `get_reason()` (*&str*) -

    復元ジョブの失敗理由です。ジョブが失敗していない場合は空です。

- `get_start_time()` (*u64*) -

    復元ジョブの開始タイムスタンプです。

- `get_time_cost()` (*u64*) -

    復元ジョブの経過時間です。

## 例\{#example}

```rust
use milvus::v2::prelude::*;

let request = ListRestoreSnapshotJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_restore_snapshot_jobs(request).await?;
for job in resp.jobs() {
    println!("{}: {:?}", job.get_snapshot_name(), job.get_state());
}
```
