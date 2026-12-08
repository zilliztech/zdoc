---
title: "GetPartitionStatistics() | C++"
slug: /cpp/cpp/Partitions-GetPartitionStatistics
sidebar_label: "GetPartitionStatistics()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会获取 Partition 统计信息。 | C++"
type: docx
token: LaPcdArhDo6aGnxpX8Oc5azCnCe
sidebar_position: 3
keywords: 
  - 开源向量 Database
  - 开源向量 db
  - 向量 Database 示例
  - RAG 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - GetPartitionStatistics()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetPartitionStatistics()

此操作会获取 Partition 统计信息。

```cpp
Status GetPartitionStatistics(const GetPartitionStatsRequest& request, GetPartitionStatsResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = GetPartitionStatsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionName(partition_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果该值为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置 Database 名称。如果该值为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithPartitionName(const std::string& partition_name)`

    设置 Partition 的名称。

- `SetPartitionName(const std::string& partition_name)`

    设置 Partition 名称。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。Partition 统计信息包含在响应对象中。

- **response** (*GetPartitionStatsResponse*)

    - **Stats** (*const PartitionStat&*)

        获取 Partition 统计信息。以下成员属于 `PartitionStat`。

        - **Name** (*const std::string&*)

            获取 Partition 名称。

        - **RowCount** (*uint64_t*)

            返回此 Partition 的行数。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 进行报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以了解失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::GetPartitionStatsResponse response;
status = client->GetPartitionStatistics(
    milvus::GetPartitionStatsRequest()
        .WithCollectionName("my_collection")
        .WithPartitionName("my_partition"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Row count: " << response.Stats().RowCount() << std::endl;
```
