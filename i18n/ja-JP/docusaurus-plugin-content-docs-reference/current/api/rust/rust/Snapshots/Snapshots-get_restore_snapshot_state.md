---
title: "get_restore_snapshot_state() | Rust"
slug: /rust/rust/Snapshots-get_restore_snapshot_state
sidebar_label: "get_restore_snapshot_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "スナップショット復元ジョブの状態と進行状況を取得します。 | Rust"
type: origin
token: shared-Snapshots-get_restore_snapshot_state
displayed_sidebar: rustSidebar

---

# get_restore_snapshot_state()

スナップショット復元ジョブの状態と進行状況を取得します。

```rust
pub async fn get_restore_snapshot_state(&self, request: GetRestoreSnapshotStateRequest) -> Result<GetRestoreSnapshotStateResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetRestoreSnapshotStateRequest::builder()
    .job_id(job_id)
    .build()?;
```

**リクエストフィールド：**

- `job_id: i64`

    [RestoreSnapshot](./Snapshots-restore_snapshot) から返される復元ジョブの識別子です。0 より大きい値である必要があります。

**戻り値の型：**

*Result\<GetRestoreSnapshotStateResponse\>*

**戻り値：**

復元ジョブ情報を含む **GetRestoreSnapshotStateResponse** です。操作に失敗した場合は `Error` を返します。

```rust
GetRestoreSnapshotStateResponse
    job_info() // -> &RestoreSnapshotJobInfo
```

**メソッド：**

<NextChannel action="exclude">

- `job_info()` (*&RestoreSnapshotJobInfo*) -

    復元ジョブの情報です。[RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo) を参照してください。

</NextChannel>

<NextChannel action="include">

- `job_info()` (*&RestoreSnapshotJobInfo*)

    復元ジョブの情報です。[RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo) を参照してください。

</NextChannel>

## 例\{#example}

```rust
let request = GetRestoreSnapshotStateRequest::builder()
    .job_id(job_id)
    .build()?;
let resp = client.get_restore_snapshot_state(request).await?;
println!("state: {:?}, progress: {}", resp.job_info().get_state(), resp.job_info().get_progress());
```
