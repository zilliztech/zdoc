---
title: "ListPartitions() | C++"
slug: /cpp/cpp/Partitions-ListPartitions
sidebar_label: "ListPartitions()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会列出 Collection 中的 Partition。 | C++"
type: docx
token: PwncdGtEvoxsajxmubhc5O6anqc
sidebar_position: 5
keywords: 
  - knn
  - Image Search
  - LLMs
  - Machine Learning
  - zilliz
  - zilliz cloud
  - cloud
  - ListPartitions()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListPartitions()

此操作用于列出 Collection 中的所有 Partition。

```cpp
Status ListPartitions(const ListPartitionsRequest& request, ListPartitionsResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = ListPartitionsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若未指定，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置 Database 名称。如果 Database 名称为空，则列出默认 Database 中的 Collection。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，用于指示操作是否成功。Partition 列表及其简要信息包含在响应对象中。

- **response** (*ListPartitionsResponse*)

    - **PartitionInfos** (*const std::vector&lt;PartitionInfo&gt;&*)

        获取 Partition 信息。每个条目都是一个 `PartitionInfo`，包含以下成员。

        - **Name** (*std::string*)

            此 Partition 的名称。

        - **Id** (*int64_t*)

            此 Partition 的内部 ID。

        - **CreatedUtcTimestamp** (*uint64_t*)

            根据 created_timestamp 计算的 UTC 时间戳。

        - **InMemoryPercentage** (*int64_t*)

            **已弃用。** 始终返回 `0`。使用 `GetLoadState()` 获取加载状态。

        - **Loaded** (*bool*)

            **已弃用。** 始终返回 `false`。使用 `GetLoadState()` 获取加载状态。

    - **PartitionsNames** (*const std::vector&lt;std::string&gt;&*)

        获取 Partition 名称。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListPartitionsResponse resp_list_part;
status = client->ListPartitions(
    milvus::ListPartitionsRequest().WithDatabaseName(db_name).WithCollectionName(collection_name), resp_list_part);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "\nPartitions of " << collection_name << ":" << std::endl;
for (auto& info : resp_list_part.PartitionInfos()) {
    std::cout << "\t" << info.Name() << std::endl;
}
```
