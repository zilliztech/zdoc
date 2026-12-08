---
title: "DropPartition() | C++"
slug: /cpp/cpp/Partitions-DropPartition
sidebar_label: "DropPartition()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作将删除 Partition 及其索引和 Segment。 | C++"
type: docx
token: SBLUdI6Wworo1oxrfAOcnH7jnFd
sidebar_position: 2
keywords: 
  - AI Agent
  - semantic search
  - Anomaly Detection
  - sentence transformers
  - zilliz
  - zilliz cloud
  - cloud
  - DropPartition()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropPartition()

此操作将删除 Partition 及其索引和 Segment。

```cpp
Status DropPartition(const DropPartitionRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DropPartitionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionName(partition_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若未指定，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若该名称为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithPartitionName(const std::string& partition_name)`

    设置 Partition 名称。

- `SetPartitionName(const std::string& partition_name)`

    设置 Partition 名称。

**返回值：**

*[Status](./Client-Status)*

检查 `status.IsOk()` 以确认操作成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参阅 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->DropPartition(
    milvus::DropPartitionRequest()
        .WithCollectionName(collection_name)
        .WithPartitionName(partition_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
