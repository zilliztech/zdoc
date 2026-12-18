---
title: "RefreshExternalCollectionJobInfo | Java"
slug: /java/java/Collections-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Describes one external-collection refresh job, as returned by `listRefreshExternalCollectionJobs()` and `getRefreshExternalCollectionProgress()`. | Java"
type: origin
token: shared-Collections-RefreshExternalCollectionJobInfo
displayed_sidebar: javaSidebar

---

# RefreshExternalCollectionJobInfo

Describes one external-collection refresh job, as returned by `listRefreshExternalCollectionJobs()` and `getRefreshExternalCollectionProgress()`.

```java
class io.milvus.v2.service.utility.response.RefreshExternalCollectionJobInfo
```

**METHODS:**

- **getJobId()** (*long*)

    The ID of the refresh job.

- **getCollectionName()** (*String*)

    The name of the external collection being refreshed.

- **getState()** (*String*)

    The refresh job state. Possible values are `RefreshPending`, `RefreshInProgress`, `RefreshCompleted`, and `RefreshFailed`. A refresh job transitions from `RefreshInProgress` to `RefreshCompleted` or `RefreshFailed`.

- **getProgress()** (*int*)

    The refresh progress percentage.

- **getReason()** (*String*)

    The failure reason when the refresh failed.

- **getExternalSource()** (*String*)

    The external source the collection is refreshed from.

- **getExternalSpec()** (*String*)

    The external specification of the collection.

- **getStartTime()** (*long*)

    The start timestamp of the refresh job.

- **getEndTime()** (*long*)

    The end timestamp of the refresh job.

## Example\{#example}

```java
for (RefreshExternalCollectionJobInfo job : resp.getJobInfos()) {
    System.out.println(job.getJobId() + ": " + job.getState() + ", " + job.getProgress() + "%");
}
```
