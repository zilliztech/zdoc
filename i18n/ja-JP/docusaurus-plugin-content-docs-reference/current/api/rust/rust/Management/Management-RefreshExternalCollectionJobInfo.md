---
title: "RefreshExternalCollectionJobInfo | Rust"
slug: /rust/rust/Management-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`list_refresh_external_collection_jobs()` および `get_refresh_external_collection_progress()` によって返される、外部コレクション更新ジョブの情報です。 | Rust"
type: origin
token: shared-Management-RefreshExternalCollectionJobInfo
displayed_sidebar: rustSidebar

---

# RefreshExternalCollectionJobInfo

`list_refresh_external_collection_jobs()` および `get_refresh_external_collection_progress()` によって返される、外部コレクション更新ジョブの情報です。

**メソッド:**

<NextChannel action="exclude">

- `get_job_id()` (*i64*) -

    更新ジョブの識別子です。

- `get_collection_name()` (*&str*) -

    更新対象のコレクションの名前です。

- `get_state()` (*RefreshExternalCollectionStateCode*) -

    更新ジョブの現在の状態です。詳細については、[RefreshExternalCollectionStateCode](./Management-RefreshExternalCollectionStateCode) を参照してください。

- `get_progress()` (*i32*) -

    更新の進行状況をパーセントで示します（0～100）。

- `get_reason()` (*&str*) -

    更新ジョブの失敗理由です。ジョブが失敗していない場合は空です。

- `get_external_source()` (*&str*) -

    外部データソースです（例：S3 パス）。

- `get_external_spec()` (*&str*) -

    サーバーによって報告される詳細な外部仕様です。

- `get_start_time()` (*u64*) -

    更新ジョブの開始タイムスタンプです。

- `get_end_time()` (*u64*) -

    更新ジョブの終了タイムスタンプです。

</NextChannel>

<NextChannel action="include">

- `get_job_id()` (*i64*)

    更新ジョブの識別子です。

- `get_collection_name()` (*&str*)

    更新対象のコレクションの名前です。

- `get_state()` (*RefreshExternalCollectionStateCode*)

    更新ジョブの現在の状態です。詳細については、[RefreshExternalCollectionStateCode](./Management-RefreshExternalCollectionStateCode) を参照してください。

- `get_progress()` (*i32*)

    更新の進行状況をパーセントで示します（0～100）。

- `get_reason()` (*&str*)

    更新ジョブの失敗理由です。ジョブが失敗していない場合は空です。

- `get_external_source()` (*&str*)

    外部データソースです（例：S3 パス）。

- `get_external_spec()` (*&str*)

    サーバーによって報告される詳細な外部仕様です。

- `get_start_time()` (*u64*)

    更新ジョブの開始タイムスタンプです。

- `get_end_time()` (*u64*)

    更新ジョブの終了タイムスタンプです。

</NextChannel>

## 例\{#example}

```rust
use milvus::v2::prelude::*;

let request = ListRefreshExternalCollectionJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_refresh_external_collection_jobs(request).await?;
for job in resp.jobs() {
    println!("{}: {:?} ({}%)", job.get_collection_name(), job.get_state(), job.get_progress());
}
```
