---
title: "RestoreSnapshotJobInfo | C++"
slug: /cpp/cpp/Snapshots-RestoreSnapshotJobInfo
sidebar_label: "RestoreSnapshotJobInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このクラスは、`ListRestoreSnapshotJobs()` および `GetRestoreSnapshotState()` から返されるスナップショット復元ジョブの情報を保持します。各フィールドには、対応する `Set*()` セッターがあります。 | C++"
type: origin
token: shared-Snapshots-RestoreSnapshotJobInfo
displayed_sidebar: cppSidebar

---

# RestoreSnapshotJobInfo

このクラスは、`ListRestoreSnapshotJobs()` および `GetRestoreSnapshotState()` から返されるスナップショット復元ジョブの情報を保持します。各フィールドには、対応する `Set*()` セッターがあります。

```cpp
const RestoreSnapshotJobInfo& job = response.JobInfo();
```

**メソッド：**

- `int64_t JobID() const`

    復元ジョブの識別子です。

- `const std::string& SnapshotName() const`

    復元中のスナップショットの名前です。

- `const std::string& DatabaseName() const`

    スナップショットが属するデータベースの名前です。

- `const std::string& CollectionName() const`

    復元中のコレクションの名前です。

- `RestoreSnapshotStateCode State() const`

    復元ジョブの現在の状態です。[RestoreSnapshotStateCode](./Snapshots-RestoreSnapshotStateCode) を参照してください。

- `int32_t Progress() const`

    パーセント（0〜100）で表した復元の進行状況です。

- `const std::string& Reason() const`

    復元ジョブの失敗理由です。ジョブが失敗していない場合は空です。

- `uint64_t StartTime() const`

    復元ジョブの開始タイムスタンプです。

- `uint64_t TimeCost() const`

    復元ジョブの経過時間です。

## 例\{#example}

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
