---
title: "PinSnapshotData() | C++"
slug: /cpp/cpp/Snapshots-PinSnapshotData
sidebar_label: "PinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会在存活时间（TTL）窗口内固定快照数据。可使用此操作在恢复或外部复制工作流期间确保快照数据持续可用。 | C++"
type: docx
token: Yblkdh1ynoi4Igxu4wac3Jdvn1g
sidebar_position: 7
keywords: 
  - 异常检测
  - sentence transformers
  - 推荐系统
  - 信息检索
  - zilliz
  - zilliz cloud
  - 云
  - PinSnapshotData()
  - cppv30
displayed_sidebar: cppSidebar

---

# PinSnapshotData()

此操作会在存活时间（TTL）窗口内固定快照数据。在恢复或外部复制工作流期间，您可以使用该操作确保快照数据持续可用。

```cpp
Status PinSnapshotData(const PinSnapshotDataRequest& request, PinSnapshotDataResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::PinSnapshotDataRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithTtlSeconds(86400);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置 Database 名称。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置目标 Collection 名称。

- `WithSnapshotName(const std::string& snapshot_name)`

    设置快照名称。

- `SetSnapshotName(const std::string& snapshot_name)`

    设置目标快照名称。

- `WithTtlSeconds(int64_t ttl_seconds)`

    设置快照数据应保持固定状态的时长。

- `SetTtlSeconds(int64_t ttl_seconds)`

    设置 pin 的 TTL，单位为秒。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。pin ID 包含在响应对象中。

- **response** (*PinSnapshotDataResponse*)

    - **PinID** (*int64_t*)

        获取已固定数据的 pin 标识符。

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

auto request = milvus::PinSnapshotDataRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617")
    .WithTtlSeconds(86400);
milvus::PinSnapshotDataResponse response;
status = client->PinSnapshotData(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
