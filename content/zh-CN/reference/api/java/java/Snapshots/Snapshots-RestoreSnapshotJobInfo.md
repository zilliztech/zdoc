---
title: "RestoreSnapshotJobInfo | Java"
slug: /java/java/Snapshots-RestoreSnapshotJobInfo
sidebar_label: "RestoreSnapshotJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "描述一个由 `listRestoreSnapshotJobs()` 和 `getRestoreSnapshotState()` 返回的快照恢复任务。 | Java"
type: origin
token: shared-Snapshots-RestoreSnapshotJobInfo
displayed_sidebar: javaSidebar

---

# RestoreSnapshotJobInfo

描述一个由 `listRestoreSnapshotJobs()` 和 `getRestoreSnapshotState()` 返回的快照恢复任务。

```java
class io.milvus.v2.service.snapshot.response.RestoreSnapshotJobInfo
```

**方法：**

- **getJobId()** （*Long*）

    恢复任务的 ID。

- **getSnapshotName()** （*String*）

    正在恢复的快照的名称。

- **getDbName()** （*String*）

    该快照所属的 Database 的名称。

- **getCollectionName()** （*String*）

    正在恢复的 Collection 的名称。

- **getState()** （*String*）

    恢复状态。取值为 `RestoreSnapshotJobInfo.STATE_*` 常量之一：`RestoreSnapshotNone`、`RestoreSnapshotPending`、`RestoreSnapshotExecuting`、`RestoreSnapshotCompleted` 或 `RestoreSnapshotFailed`。

- **getProgress()** （*Integer*）

    恢复进度百分比。

- **getReason()** （*String*）

    恢复失败时的失败原因。

- **getStartTime()** （*Long*）

    恢复任务的开始时间戳。

- **getTimeCost()** （*Long*）

    恢复任务的耗时。

## 示例\{#example}

```java
for (RestoreSnapshotJobInfo job : resp.getJobInfos()) {
    System.out.println(job.getJobId() + ": " + job.getState() + ", " + job.getProgress() + "%");
}
```
