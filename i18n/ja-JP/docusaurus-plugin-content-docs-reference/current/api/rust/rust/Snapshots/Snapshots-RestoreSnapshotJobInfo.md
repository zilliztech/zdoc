---
title: "RestoreSnapshotJobInfo | Rust"
slug: /rust/rust/Snapshots-RestoreSnapshotJobInfo
sidebar_label: "RestoreSnapshotJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`list_restore_snapshot_jobs()` および `get_restore_snapshot_state()` によって返される、スナップショット復元ジョブの情報です。 | Rust"
type: origin
token: shared-Snapshots-RestoreSnapshotJobInfo
displayed_sidebar: rustSidebar

---

# RestoreSnapshotJobInfo

`list_restore_snapshot_jobs()` および `get_restore_snapshot_state()` によって返される、スナップショット復元ジョブの情報です。

**メソッド:**

<NextChannel action="exclude">

- `get_job_id()` (*i64*) -

    復元ジョブの識別子です。

- `get_snapshot_name()` (*&str*) -

    復元するスナップショットの名前です。

- `get_database_name()` (*&str*) -

    スナップショットが属するデータベースの名前です。

- `get_collection_name()` (*&str*) -

    復元するコレクションの名前です。

- `get_state()` (*RestoreSnapshotStateCode*) -

    復元ジョブの現在の状態です。詳細については、[RestoreSnapshotStateCode](./Snapshots-RestoreSnapshotStateCode) を参照してください。

- `get_progress()` (*i32*) -

    復元の進行状況（0〜100%）です。

- `get_reason()` (*&str*) -

    復元ジョブの失敗理由です。ジョブが失敗していない場合は空です。

- `get_start_time()` (*u64*) -

    復元ジョブの開始タイムスタンプです。

- `get_time_cost()` (*u64*) -

    復元ジョブの経過時間です。

</NextChannel>

<NextChannel action="include">

- `get_job_id()` (*i64*)

    復元ジョブの識別子です。

- `get_snapshot_name()` (*&str*)

    復元するスナップショットの名前です。

- `get_database_name()` (*&str*)

    スナップショットが属するデータベースの名前です。

- `get_collection_name()` (*&str*)

    復元するコレクションの名前です。

- `get_state()` (*RestoreSnapshotStateCode*)

    復元ジョブの現在の状態です。詳細については、[RestoreSnapshotStateCode](./Snapshots-RestoreSnapshotStateCode) を参照してください。

- `get_progress()` (*i32*)

    復元の進行状況（0〜100%）です。

- `get_reason()` (*&str*)

    復元ジョブの失敗理由です。ジョブが失敗していない場合は空です。

- `get_start_time()` (*u64*)

    復元ジョブの開始タイムスタンプです。

- `get_time_cost()` (*u64*)

    復元ジョブの経過時間です。

</NextChannel>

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
