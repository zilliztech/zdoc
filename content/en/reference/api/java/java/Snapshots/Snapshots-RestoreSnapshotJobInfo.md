---
title: "RestoreSnapshotJobInfo | Java"
slug: /java/java/Snapshots-RestoreSnapshotJobInfo
sidebar_label: "RestoreSnapshotJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Describes one snapshot-restore job, as returned by `listRestoreSnapshotJobs()` and `getRestoreSnapshotState()`. | Java"
type: origin
token: shared-Snapshots-RestoreSnapshotJobInfo
displayed_sidebar: javaSidebar

---

# RestoreSnapshotJobInfo

Describes one snapshot-restore job, as returned by `listRestoreSnapshotJobs()` and `getRestoreSnapshotState()`.

```java
class io.milvus.v2.service.snapshot.response.RestoreSnapshotJobInfo
```

**METHODS:**

- **getJobId()** (*Long*)

    The ID of the restore job.

- **getSnapshotName()** (*String*)

    The name of the snapshot being restored.

- **getDbName()** (*String*)

    The name of the database the snapshot belongs to.

- **getCollectionName()** (*String*)

    The name of the collection being restored.

- **getState()** (*String*)

    The restore state. One of the `RestoreSnapshotJobInfo.STATE_*` constants: `RestoreSnapshotNone`, `RestoreSnapshotPending`, `RestoreSnapshotExecuting`, `RestoreSnapshotCompleted`, or `RestoreSnapshotFailed`.

- **getProgress()** (*Integer*)

    The restore progress percentage.

- **getReason()** (*String*)

    The failure reason when the restore failed.

- **getStartTime()** (*Long*)

    The start timestamp of the restore job.

- **getTimeCost()** (*Long*)

    The elapsed time of the restore job.

## Example\{#example}

```java
for (RestoreSnapshotJobInfo job : resp.getJobInfos()) {
    System.out.println(job.getJobId() + ": " + job.getState() + ", " + job.getProgress() + "%");
}
```
