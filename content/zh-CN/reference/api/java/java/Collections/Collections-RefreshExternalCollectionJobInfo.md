---
title: "RefreshExternalCollectionJobInfo | Java"
slug: /java/java/Collections-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "描述 `listRefreshExternalCollectionJobs()` 和 `getRefreshExternalCollectionProgress()` 返回的一个外部 Collection 刷新任务。 | Java"
type: origin
token: shared-Collections-RefreshExternalCollectionJobInfo
displayed_sidebar: javaSidebar

---

# RefreshExternalCollectionJobInfo

描述一个外部 Collection 刷新任务，该任务由 `listRefreshExternalCollectionJobs()` 和 `getRefreshExternalCollectionProgress()` 返回。

```java
class io.milvus.v2.service.utility.response.RefreshExternalCollectionJobInfo
```

**方法：**

- **getJobId()** （*long*）

    刷新任务的 ID。

- **getCollectionName()** （*String*）

    正在刷新的外部 Collection 的名称。

- **getState()** （*String*）

    刷新任务的状态。可能值为 `RefreshPending`、`RefreshInProgress`、`RefreshCompleted` 和 `RefreshFailed`。刷新任务会从 `RefreshInProgress` 转换为 `RefreshCompleted` 或 `RefreshFailed`。

- **getProgress()** （*int*）

    刷新进度的百分比。

- **getReason()** （*String*）

    刷新失败时的原因。

- **getExternalSource()** （*String*）

    用于刷新 Collection 的外部源。

- **getExternalSpec()** （*String*）

    Collection 的外部规范。

- **getStartTime()** （*long*）

    刷新任务的开始时间戳。

- **getEndTime()** （*long*）

    刷新任务的结束时间戳。

## 示例\{#example}

```java
for (RefreshExternalCollectionJobInfo job : resp.getJobInfos()) {
    System.out.println(job.getJobId() + ": " + job.getState() + ", " + job.getProgress() + "%");
}
```
