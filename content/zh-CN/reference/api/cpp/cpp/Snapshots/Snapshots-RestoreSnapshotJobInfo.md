---
title: "RestoreSnapshotJobInfo | C++"
slug: /cpp/cpp/Snapshots-RestoreSnapshotJobInfo
sidebar_label: "RestoreSnapshotJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此类包含快照恢复作业的信息，由 `ListRestoreSnapshotJobs()` 和 `GetRestoreSnapshotState()` 返回。每个字段都有对应的 `Set*()` 设置方法。 | C++"
type: origin
token: shared-Snapshots-RestoreSnapshotJobInfo
displayed_sidebar: cppSidebar

---

# RestoreSnapshotJobInfo

此类包含快照恢复作业的信息，由 `ListRestoreSnapshotJobs()` 和 `GetRestoreSnapshotState()` 返回。每个字段都有对应的 `Set*()` 设置方法。

```cpp
const RestoreSnapshotJobInfo& job = response.JobInfo();
```

**方法：**

- `int64_t JobID() const`

    恢复作业标识符。

- `const std::string& SnapshotName() const`

    正在恢复的快照名称。

- `const std::string& DatabaseName() const`

    快照所属的 Database 名称。

- `const std::string& CollectionName() const`

    正在恢复的 Collection 名称。

- `RestoreSnapshotStateCode State() const`

    恢复作业的当前状态。请参见 [RestoreSnapshotStateCode](./Snapshots-RestoreSnapshotStateCode)。

- `int32_t Progress() const`

    恢复进度，以百分比表示（0 到 100）。

- `const std::string& Reason() const`

    恢复作业的失败原因；作业尚未失败时为空。

- `uint64_t StartTime() const`

    恢复作业的开始时间戳。

- `uint64_t TimeCost() const`

    恢复作业经过的时间。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>
using namespace milvus;

// ListRestoreSnapshotJobs() returns one job-info object per restore job
auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

ListRestoreSnapshotJobsResponse response;
auto status = client->ListRestoreSnapshotJobs(
    ListRestoreSnapshotJobsRequest().WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& job : response.Jobs()) {
    std::cout << "job " << job.JobID()
              << " state=" << static_cast<int>(job.State())
              << " progress=" << job.Progress() << std::endl;
}
```
