---
title: "RefreshExternalCollectionJobInfo | Java"
slug: /java/java/Collections-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`listRefreshExternalCollectionJobs()` および `getRefreshExternalCollectionProgress()` から返される、外部コレクションのリフレッシュジョブ 1 件について説明します。 | Java"
type: origin
token: shared-Collections-RefreshExternalCollectionJobInfo
displayed_sidebar: javaSidebar

---

# RefreshExternalCollectionJobInfo

`listRefreshExternalCollectionJobs()` および `getRefreshExternalCollectionProgress()` から返される、外部コレクションのリフレッシュジョブ 1 件について説明します。

```java
class io.milvus.v2.service.utility.response.RefreshExternalCollectionJobInfo
```

**メソッド：**

- **getJobId()** (*long*)

    リフレッシュジョブの ID です。

- **getCollectionName()** (*String*)

    リフレッシュ対象の外部コレクションの名前です。

- **getState()** (*String*)

    リフレッシュジョブの状態です。取り得る値は `RefreshPending`、`RefreshInProgress`、`RefreshCompleted`、`RefreshFailed` です。リフレッシュジョブは `RefreshInProgress` から `RefreshCompleted` または `RefreshFailed` に遷移します。

- **getProgress()** (*int*)

    リフレッシュの進捗率です。

- **getReason()** (*String*)

    リフレッシュが失敗した場合の失敗理由です。

- **getExternalSource()** (*String*)

    コレクションのリフレッシュ元となる外部ソースです。

- **getExternalSpec()** (*String*)

    コレクションの外部仕様です。

- **getStartTime()** (*long*)

    リフレッシュジョブの開始タイムスタンプです。

- **getEndTime()** (*long*)

    リフレッシュジョブの終了タイムスタンプです。

## 例\{#example}

```java
for (RefreshExternalCollectionJobInfo job : resp.getJobInfos()) {
    System.out.println(job.getJobId() + ": " + job.getState() + ", " + job.getProgress() + "%");
}
```
