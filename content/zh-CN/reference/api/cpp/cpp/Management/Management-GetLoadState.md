---
title: "GetLoadState() | C++"
slug: /cpp/cpp/Management-GetLoadState
sidebar_label: "GetLoadState()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作获取 Collection 或 Partition 的加载状态。 | C++"
type: docx
token: Vs0rdbqzcoC2ODxjnR3cN1imnPd
sidebar_position: 12
keywords: 
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - Annoy 向量搜索
  - Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - GetLoadState()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetLoadState()

此操作获取 Collection 或 Partition 的加载状态。

```cpp
Status GetLoadState(const GetLoadStateRequest& request, GetLoadStateResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = GetLoadStateRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果为空，则应用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    设置 Partition 名称。此参数为可选项；设置后，此操作将返回指定 Partition 的加载状态。如果为空，此操作将返回指定 Collection 的加载状态。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    设置 Partition 名称，以获取该 Partition 的加载状态。如果 Partition 名称列表为空，则获取 Collection 的加载状态。

- `AddPartitionName(const std::string& partition_name)`

    添加一个 Partition 名称，以获取其加载状态。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。加载状态和加载进度包含在 response 对象中。

- **response** (*GetLoadStateResponse*)

    - **Progress** (*int64_t*)

        获取加载进度的百分比值。

    - **State** (*LoadState*)

        获取加载状态。


LoadState 成员：

**常量：**

- **LOAD_STATE_NOT_EXIST** (0)

    Collection 或 Partition 不存在。

- **LOAD_STATE_NOT_LOAD** (1)

    Collection 或 Partition 存在，但尚未加载到查询节点内存中。搜索前请调用 `LoadCollection()` 或 `LoadPartitions()`。

- **LOAD_STATE_LOADING** (2)

    Collection 或 Partition 当前正在加载到查询节点内存中。请等待状态转换为 `LOAD_STATE_LOADED`。

- **LOAD_STATE_LOADED** (3)

    已完全加载，可用于 `Search()` 和 `Query()` 操作。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::GetLoadStateResponse load_response;
status = client->GetLoadState(
    milvus::GetLoadStateRequest()
        .WithDatabaseName(db_name)
        .WithCollectionName(collection_name),
    load_response
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "\tCollection load state: " << std::to_string(load_response.State()) << std::endl;
```
