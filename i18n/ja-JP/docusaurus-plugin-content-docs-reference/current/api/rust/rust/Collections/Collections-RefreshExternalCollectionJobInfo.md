---
title: "RefreshExternalCollectionJobInfo | Rust"
slug: /rust/rust/Collections-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`list_refresh_external_collection_jobs()` および `get_refresh_external_collection_progress()` から返される、外部コレクションのリフレッシュジョブの情報です。 | Rust"
type: origin
token: shared-Collections-RefreshExternalCollectionJobInfo
displayed_sidebar: rustSidebar

---

# RefreshExternalCollectionJobInfo

`list_refresh_external_collection_jobs()` および `get_refresh_external_collection_progress()` から返される、外部コレクションのリフレッシュジョブの情報です。

**メソッド:**

- `get_job_id()` (*i64*)

    リフレッシュジョブの識別子です。

- `get_collection_name()` (*&str*)

    リフレッシュ対象のコレクションの名前です。

- `get_state()` (*RefreshExternalCollectionStateCode*)

    リフレッシュジョブの現在の状態です。

    この列挙型は、外部コレクションのリフレッシュジョブの状態を表します。リフレッシュジョブは `InProgress` から `Completed` または `Failed` に遷移します。

    ```rust
    pub enum RefreshExternalCollectionStateCode {
        Unknown,
        Pending,
        InProgress,
        Completed,
        Failed,
    }
    ```

    **定数:**

    - **Unknown**

        リフレッシュ状態は不明です。これがデフォルトです。

    - **Pending**

        リフレッシュタスクは作成されていますが、まだ実行を開始していません。

    - **InProgress**

        リフレッシュタスクは実行中です。

    - **Completed**

        リフレッシュタスクは正常に完了しました。

    - **Failed**

        リフレッシュタスクは失敗しました。

- `get_progress()` (*i32*)

    リフレッシュの進行状況をパーセント（0〜100）で示します。

- `get_reason()` (*&str*)

    リフレッシュジョブの失敗理由です。ジョブが失敗していない場合は空です。

- `get_external_source()` (*&str*)

    外部データソースです（S3 パスなど）。

- `get_external_spec()` (*&str*)

    サーバーから報告される詳細な外部仕様です。

- `get_start_time()` (*u64*)

    リフレッシュジョブの開始タイムスタンプです。

- `get_end_time()` (*u64*)

    リフレッシュジョブの終了タイムスタンプです。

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
