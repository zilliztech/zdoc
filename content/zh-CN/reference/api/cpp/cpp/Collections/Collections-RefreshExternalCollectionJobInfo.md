---
title: "RefreshExternalCollectionJobInfo | C++"
slug: /cpp/cpp/Collections-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此类保存外部 Collection 刷新任务的信息，这些信息由 `ListRefreshExternalCollectionJobs()` 和 `GetRefreshExternalCollectionProgress()` 返回。每个字段都有一个对应的 `Set*()` setter。 | C++"
type: origin
token: shared-Collections-RefreshExternalCollectionJobInfo
displayed_sidebar: cppSidebar

---

# RefreshExternalCollectionJobInfo

此类保存外部 Collection 刷新任务的信息，这些信息由 `ListRefreshExternalCollectionJobs()` 和 `GetRefreshExternalCollectionProgress()` 返回。每个字段都有一个对应的 `Set*()` setter。

**方法：**

- `int64_t JobID() const`

    刷新任务的标识符。

- `const std::string& CollectionName() const`

    正在刷新的 Collection 的名称。

- `RefreshExternalCollectionStateCode State() const`

    刷新任务的当前状态。请参见 [RefreshExternalCollectionStateCode](./Collections-RefreshExternalCollectionStateCode)。

- `int32_t Progress() const`

    刷新进度，以百分比表示（0 到 100）。

- `const std::string& Reason() const`

    刷新任务的失败原因；如果任务未失败，则为空。

- `const std::string& ExternalSource() const`

    外部数据源，例如 S3 路径。

- `uint64_t StartTime() const`

    刷新任务的开始时间戳。

- `uint64_t EndTime() const`

    刷新任务的结束时间戳。

- `const nlohmann::json& ExternalSpec() const`

    Collection 的外部规范。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <iostream>
using namespace milvus;

// ListRefreshExternalCollectionJobs() returns one job-info object per job
auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

ListRefreshExternalCollectionJobsResponse response;
auto status = client->ListRefreshExternalCollectionJobs(
    ListRefreshExternalCollectionJobsRequest().WithCollectionName("my_collection"),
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
