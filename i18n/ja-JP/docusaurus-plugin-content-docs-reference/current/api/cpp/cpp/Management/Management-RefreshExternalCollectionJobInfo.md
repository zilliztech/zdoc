---
title: "RefreshExternalCollectionJobInfo | C++"
slug: /cpp/cpp/Management-RefreshExternalCollectionJobInfo
sidebar_label: "RefreshExternalCollectionJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このクラスは、`ListRefreshExternalCollectionJobs()` と `GetRefreshExternalCollectionProgress()` から返される、外部コレクションのリフレッシュジョブに関する情報を保持します。各フィールドには、対応する `Set*()` セッターがあります。 | C++"
type: origin
token: shared-Management-RefreshExternalCollectionJobInfo
displayed_sidebar: cppSidebar

---

# RefreshExternalCollectionJobInfo

このクラスは、`ListRefreshExternalCollectionJobs()` と `GetRefreshExternalCollectionProgress()` から返される、外部コレクションのリフレッシュジョブに関する情報を保持します。各フィールドには、対応する `Set*()` セッターがあります。

**メソッド:**

- `int64_t JobID() const`

    リフレッシュジョブの識別子です。

- `const std::string& CollectionName() const`

    リフレッシュ対象のコレクションの名前です。

- `RefreshExternalCollectionStateCode State() const`

    リフレッシュジョブの現在の状態です。[RefreshExternalCollectionStateCode](./Management-RefreshExternalCollectionStateCode) を参照してください。

- `int32_t Progress() const`

    リフレッシュの進行状況をパーセント（0〜100）で示します。

- `const std::string& Reason() const`

    リフレッシュジョブの失敗理由です。ジョブが失敗していない場合は空です。

- `const std::string& ExternalSource() const`

    外部データソースです（S3 パスなど）。

- `uint64_t StartTime() const`

    リフレッシュジョブの開始タイムスタンプです。

- `uint64_t EndTime() const`

    リフレッシュジョブの終了タイムスタンプです。

- `const nlohmann::json& ExternalSpec() const`

    コレクションの外部仕様です。

## 例\{#example}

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
