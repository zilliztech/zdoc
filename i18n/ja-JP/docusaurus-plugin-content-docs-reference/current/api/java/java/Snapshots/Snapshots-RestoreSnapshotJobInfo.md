---
title: "RestoreSnapshotJobInfo | Java"
slug: /java/java/Snapshots-RestoreSnapshotJobInfo
sidebar_label: "RestoreSnapshotJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`listRestoreSnapshotJobs()` および `getRestoreSnapshotState()` から返される、スナップショット復元ジョブ 1 件について説明します。 | Java"
type: origin
token: shared-Snapshots-RestoreSnapshotJobInfo
displayed_sidebar: javaSidebar

---

# RestoreSnapshotJobInfo

`listRestoreSnapshotJobs()` および `getRestoreSnapshotState()` から返される、スナップショット復元ジョブ 1 件について説明します。

```java
class io.milvus.v2.service.snapshot.response.RestoreSnapshotJobInfo
```

**メソッド：**

- **getJobId()** (*Long*)

    復元ジョブの ID です。

- **getSnapshotName()** (*String*)

    復元対象のスナップショットの名前です。

- **getDbName()** (*String*)

    スナップショットが属するデータベースの名前です。

- **getCollectionName()** (*String*)

    復元対象のコレクションの名前です。

- **getState()** (*String*)

    復元状態です。`RestoreSnapshotJobInfo.STATE_*` 定数（`RestoreSnapshotNone`、`RestoreSnapshotPending`、`RestoreSnapshotExecuting`、`RestoreSnapshotCompleted`、または `RestoreSnapshotFailed`）のいずれかです。

- **getProgress()** (*Integer*)

    復元の進捗率です。

- **getReason()** (*String*)

    復元に失敗した場合の失敗理由です。

- **getStartTime()** (*Long*)

    復元ジョブの開始タイムスタンプです。

- **getTimeCost()** (*Long*)

    復元ジョブの経過時間です。

## 例\{#example}

```java
for (RestoreSnapshotJobInfo job : resp.getJobInfos()) {
    System.out.println(job.getJobId() + ": " + job.getState() + ", " + job.getProgress() + "%");
}
```
