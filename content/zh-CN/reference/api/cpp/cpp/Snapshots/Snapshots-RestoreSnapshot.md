---
title: "RestoreSnapshot() | C++"
slug: /cpp/cpp/Snapshots-RestoreSnapshot
sidebar_label: "RestoreSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作将快照恢复至目标 Collection。您可以使用该方法创建恢复后的 Collection，而不会覆盖源 Collection。 | C++"
type: docx
token: Ym8fdBWGqobHIhx9NkHcwpmonce
sidebar_position: 8
keywords: 
  - 音频相似性搜索
  - 弹性向量 Database
  - Pinecone 对比 Milvus
  - Chroma 对比 Milvus
  - zilliz
  - zilliz cloud
  - cloud
  - RestoreSnapshot()
  - cppv30
displayed_sidebar: cppSidebar

---

# RestoreSnapshot()

此操作将快照恢复至目标 Collection。您可以使用该方法创建恢复后的 Collection，而不会覆盖源 Collection。

```cpp
Status RestoreSnapshot(const RestoreSnapshotRequest& request, RestoreSnapshotResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::RestoreSnapshotRequest()
    .WithSnapshotName("snapshot_20260617")
    .WithSourceDatabaseName("default")
    .WithSourceCollectionName("book")
    .WithTargetDatabaseName("default")
    .WithTargetCollectionName("book_restored");
```

**请求方法：**

- `WithSnapshotName(const std::string& snapshot_name)`

    设置要恢复的快照。

- `SetSnapshotName(const std::string& snapshot_name)`

    设置要恢复的快照名称。

- `WithSourceDatabaseName(const std::string& db_name)`

    设置源 Database。

- `SetSourceDatabaseName(const std::string& db_name)`

    设置源 Database 名称。

- `WithSourceCollectionName(const std::string& collection_name)`

    设置源 Collection。

- `SetSourceCollectionName(const std::string& collection_name)`

    设置源 Collection 名称。

- `WithTargetDatabaseName(const std::string& db_name)`

    设置目标 Database。

- `SetTargetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。

- `WithTargetCollectionName(const std::string& collection_name)`

    设置目标 Collection。

- `SetTargetCollectionName(const std::string& collection_name)`

    设置目标 Collection 名称。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。响应对象中会携带恢复任务 ID。

- **response** (*RestoreSnapshotResponse*)

    - **JobID** (*int64_t*)

        获取恢复任务标识符。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::RestoreSnapshotRequest()
    .WithSnapshotName("snapshot_20260617")
    .WithSourceDatabaseName("default")
    .WithSourceCollectionName("book")
    .WithTargetDatabaseName("default")
    .WithTargetCollectionName("book_restored");
milvus::RestoreSnapshotResponse response;
status = client->RestoreSnapshot(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
