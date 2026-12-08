---
title: "CreateSnapshot() | C++"
slug: /cpp/cpp/Snapshots-CreateSnapshot
sidebar_label: "CreateSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作为 Collection 创建快照。请在执行破坏性维护或进行恢复测试之前使用此操作。 | C++"
type: docx
token: S39Pd8SZ6oQ5dbxXS40cptWRnSf
sidebar_position: 1
keywords: 
  - 异常检测
  - sentence transformers
  - 推荐系统
  - 信息检索
  - zilliz
  - zilliz cloud
  - 云
  - CreateSnapshot()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateSnapshot()

此操作为 Collection 创建快照。请在执行破坏性维护或进行恢复测试之前使用此操作。

```cpp
Status CreateSnapshot(const CreateSnapshotRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::CreateSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithDescription("before quarterly reindex")
    .WithCompactionProtectionSeconds(3600);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置包含该 Collection 的 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。

- `WithCollectionName(const std::string& collection_name)`

    设置要创建快照的 Collection。

- `SetCollectionName(const std::string& collection_name)`

    设置目标 Collection 名称。

- `WithSnapshotName(const std::string& snapshot_name)`

    设置要创建的快照名称。

- `SetSnapshotName(const std::string& snapshot_name)`

    设置目标快照名称。

- `WithDescription(const std::string& description)`

    设置可选的快照描述。

- `SetDescription(const std::string& description)`

    设置快照描述。

- `WithCompactionProtectionSeconds(int64_t seconds)`

    设置 Compaction 保留快照所需数据的时长。

- `SetCompactionProtectionSeconds(int64_t seconds)`

    设置 Compaction 保护窗口的时长，单位为秒。

**返回：**

*[Status](./Client-Status)*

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

auto request = milvus::CreateSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithDescription("before quarterly reindex")
    .WithCompactionProtectionSeconds(3600);
status = client->CreateSnapshot(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
