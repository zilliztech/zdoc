---
title: "DescribeSnapshot() | C++"
slug: /cpp/cpp/Snapshots-DescribeSnapshot
sidebar_label: "DescribeSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作描述快照。在恢复或清理前，请使用它查看快照元数据。 | C++"
type: docx
token: MjnKdyOXkoKD3exC7rUcXSCMnxe
sidebar_position: 2
keywords: 
  - 向量搜索
  - knn 算法
  - HNSW
  - 什么是非结构化数据
  - zilliz
  - zilliz cloud
  - 云
  - DescribeSnapshot()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeSnapshot()

此操作描述快照。在恢复或清理前，请使用它查看快照元数据。

```cpp
Status DescribeSnapshot(const DescribeSnapshotRequest& request, DescribeSnapshotResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::DescribeSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617");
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

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，用于指示操作是否成功。快照元数据包含在 response 对象中。

- **response** (*DescribeSnapshotResponse*)

    - **CollectionName** (*const std::string&*)

        获取快照所属的 Collection。

    - **CreateTs** (*int64_t*)

        获取快照的创建时间戳。

    - **Description** (*const std::string&*)

        获取快照描述。

    - **Name** (*const std::string&*)

        获取快照名称。

    - **PartitionNames** (*const std::vector&lt;std::string&gt;&*)

        获取快照覆盖的 Partition 名称。

    - **S3Location** (*const std::string&*)

        获取快照的 S3 存储位置。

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

auto request = milvus::DescribeSnapshotRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book")
    .WithSnapshotName("snapshot_20260617");
milvus::DescribeSnapshotResponse response;
status = client->DescribeSnapshot(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
